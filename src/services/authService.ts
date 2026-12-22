import { Capacitor } from '@capacitor/core';
import {
  User,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';
import {
  BlunderBankItem,
  BrilliantBankItem,
  GameAnalysis,
  LinkedProfiles,
  UserPreferences,
} from '../types/chess';
import { storageService } from './storageService';

export interface AuthState {
  configured: boolean;
  user: User | null;
  loading: boolean;
}

class AuthService {
  public subscribe(cb: (user: User | null) => void): () => void {
    if (!auth) {
      cb(null);
      return () => {};
    }
    return onAuthStateChanged(auth, cb);
  }

  public getCurrentUser(): User | null {
    return auth?.currentUser ?? null;
  }

  public async signInWithGoogle(): Promise<User | null> {
    if (!auth || !isFirebaseConfigured) {
      throw new Error(
        'Cloud sync is not configured in this build yet. Add Firebase Web keys in .env or continue as Guest.',
      );
    }

    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    if (Capacitor.isNativePlatform()) {
      await signInWithRedirect(auth, provider);
      return auth.currentUser;
    }

    const cred = await signInWithPopup(auth, provider);
    await this.syncAll(cred.user);
    return cred.user;
  }

  public async signUpWithEmail(email: string, password: string, displayName?: string): Promise<User> {
    if (!auth || !isFirebaseConfigured) {
      throw new Error(
        'Cloud sync is not configured in this build yet. Add Firebase Web keys in .env or continue as Guest.',
      );
    }
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (displayName?.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
    await sendEmailVerification(cred.user).catch(() => {});
    await this.syncAll(cred.user);
    return cred.user;
  }

  public async signInWithEmail(email: string, password: string): Promise<User> {
    if (!auth || !isFirebaseConfigured) {
      throw new Error(
        'Cloud sync is not configured in this build yet. Add Firebase Web keys in .env or continue as Guest.',
      );
    }
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await this.syncAll(cred.user);
    return cred.user;
  }

  public async resendVerification(): Promise<void> {
    if (!auth?.currentUser) throw new Error('No signed-in user.');
    await sendEmailVerification(auth.currentUser);
  }

  public async resetPassword(email: string): Promise<void> {
    if (!auth || !isFirebaseConfigured) {
      throw new Error(
        'Cloud sync is not configured in this build yet. Add Firebase Web keys in .env or continue as Guest.',
      );
    }
    await sendPasswordResetEmail(auth, email.trim());
  }

  public async signOutUser(): Promise<void> {
    if (!auth) return;
    await signOut(auth);
  }

  /**
   * Conflict-safe bidirectional sync between local IndexedDB/localStorage and users/{uid}/...
   */
  public async syncAll(userOverride?: User | null): Promise<number> {
    const user = userOverride ?? auth?.currentUser;
    if (!user || !db || !isFirebaseConfigured) {
      return storageService.getLastSyncAt() ?? 0;
    }

    const uid = user.uid;
    const profileRef = doc(db, 'users', uid);

    const localPrefs = storageService.getPreferences();
    const localProfiles = storageService.getLinkedProfiles();
    const localBlunders = storageService.getBlunderBank();
    const localBrilliants = storageService.getBrilliantBank();
    const localGames = await storageService.listAnalyses();

    // 1. Merge profile & preferences
    const snap = await getDoc(profileRef);
    let mergedPrefs: UserPreferences = localPrefs;
    let mergedProfiles: LinkedProfiles = localProfiles;

    if (snap.exists()) {
      const data = snap.data() as {
        preferences?: Partial<UserPreferences>;
        linkedProfiles?: Partial<LinkedProfiles>;
      };
      if (data.preferences) {
        mergedPrefs = { ...data.preferences, ...localPrefs };
      }
      if (data.linkedProfiles) {
        mergedProfiles = {
          chessComUsername:
            localProfiles.chessComUsername || data.linkedProfiles.chessComUsername || '',
          lichessUsername:
            localProfiles.lichessUsername || data.linkedProfiles.lichessUsername || '',
          chessComAvatar: localProfiles.chessComAvatar || data.linkedProfiles.chessComAvatar,
          chessComRapid: localProfiles.chessComRapid ?? data.linkedProfiles.chessComRapid,
          chessComBlitz: localProfiles.chessComBlitz ?? data.linkedProfiles.chessComBlitz,
          chessComBullet: localProfiles.chessComBullet ?? data.linkedProfiles.chessComBullet,
          lichessRapid: localProfiles.lichessRapid ?? data.linkedProfiles.lichessRapid,
          lichessBlitz: localProfiles.lichessBlitz ?? data.linkedProfiles.lichessBlitz,
          lichessBullet: localProfiles.lichessBullet ?? data.linkedProfiles.lichessBullet,
          lastFetchedAt: Math.max(
            localProfiles.lastFetchedAt ?? 0,
            data.linkedProfiles.lastFetchedAt ?? 0,
          ),
        };
      }
    }

    storageService.savePreferences(mergedPrefs);
    storageService.saveLinkedProfiles(mergedProfiles);

    const now = Date.now();
    await setDoc(
      profileRef,
      {
        uid,
        email: user.email ?? null,
        displayName: user.displayName ?? null,
        preferences: mergedPrefs,
        linkedProfiles: mergedProfiles,
        updatedAt: now,
      },
      { merge: true },
    );

    // 2. Conflict-safe merge Blunder Bank
    const blundersCol = collection(db, 'users', uid, 'blunders');
    const remoteBlundersSnap = await getDocs(blundersCol);
    const blunderMap = new Map<string, BlunderBankItem>();
    remoteBlundersSnap.forEach((d) => {
      blunderMap.set(d.id, d.data() as BlunderBankItem);
    });
    for (const item of localBlunders) {
      const existing = blunderMap.get(item.id);
      if (!existing || (item.lastReviewedAt ?? 0) >= (existing.lastReviewedAt ?? 0)) {
        blunderMap.set(item.id, item);
      }
    }
    const mergedBlunders = Array.from(blunderMap.values());
    storageService.saveBlunderBank(mergedBlunders);
    for (const item of mergedBlunders) {
      await setDoc(doc(db, 'users', uid, 'blunders', item.id), item, { merge: true });
    }

    // 3. Conflict-safe merge Brilliant Bank
    const brilliantsCol = collection(db, 'users', uid, 'brilliants');
    const remoteBrilliantsSnap = await getDocs(brilliantsCol);
    const brilliantMap = new Map<string, BrilliantBankItem>();
    remoteBrilliantsSnap.forEach((d) => {
      brilliantMap.set(d.id, d.data() as BrilliantBankItem);
    });
    for (const item of localBrilliants) {
      const existing = brilliantMap.get(item.id);
      if (!existing || (item.lastReviewedAt ?? 0) >= (existing.lastReviewedAt ?? 0)) {
        brilliantMap.set(item.id, item);
      }
    }
    const mergedBrilliants = Array.from(brilliantMap.values());
    storageService.saveBrilliantBank(mergedBrilliants);
    for (const item of mergedBrilliants) {
      await setDoc(doc(db, 'users', uid, 'brilliants', item.id), item, { merge: true });
    }

    // 4. Conflict-safe merge Games metadata/analyses
    const gamesCol = collection(db, 'users', uid, 'games');
    const remoteGamesSnap = await getDocs(gamesCol);
    const gameMap = new Map<string, GameAnalysis>();
    remoteGamesSnap.forEach((d) => {
      gameMap.set(d.id, d.data() as GameAnalysis);
    });
    for (const g of localGames) {
      const existing = gameMap.get(g.game.id);
      if (!existing || g.analyzedAt >= existing.analyzedAt) {
        gameMap.set(g.game.id, g);
        await storageService.saveAnalysis(g);
      }
    }
    for (const [id, g] of gameMap.entries()) {
      await storageService.saveAnalysis(g);
      if (localGames.some((lg) => lg.game.id === id)) {
        await setDoc(doc(db, 'users', uid, 'games', id), g, { merge: true });
      }
    }

    storageService.setLastSyncAt(now);
    return now;
  }

  public async deleteAccountAndCloudData(): Promise<void> {
    const user = auth?.currentUser;
    if (user && db && isFirebaseConfigured) {
      const uid = user.uid;
      const gamesSnap = await getDocs(collection(db, 'users', uid, 'games'));
      for (const d of gamesSnap.docs) await deleteDoc(d.ref);
      const blundersSnap = await getDocs(collection(db, 'users', uid, 'blunders'));
      for (const d of blundersSnap.docs) await deleteDoc(d.ref);
      const brilliantsSnap = await getDocs(collection(db, 'users', uid, 'brilliants'));
      for (const d of brilliantsSnap.docs) await deleteDoc(d.ref);
      await deleteDoc(doc(db, 'users', uid));
      await deleteUser(user);
    }
    await storageService.clearAllLocalData();
  }
}

export const authService = new AuthService();
