import {
  BlunderBankItem,
  BrilliantBankItem,
  GameAnalysis,
  LinkedProfiles,
  UserPreferences,
} from '../types/chess';
import { BACKUP_SCHEMA_VERSION, ValidatedBackupPayload } from '../utils/backupValidator';

const DB_NAME = 'movegrades_db';
const DB_VERSION = 1;
const STORE_GAMES = 'analyses';

const PREFS_KEY = 'mg_preferences_v1';
const PROFILES_KEY = 'mg_linked_profiles_v1';
const BLUNDERS_KEY = 'mg_blunder_bank_v1';
const BRILLIANTS_KEY = 'mg_brilliant_bank_v1';
const LAST_SYNC_KEY = 'mg_last_sync_v1';

export const DEFAULT_PREFERENCES: UserPreferences = {
  darkMode: true,
  boardTheme: 'classic-wood',
  soundEnabled: true,
  hapticsEnabled: true,
  showArrows: true,
  showMoveBadges: true,
  adFreePro: false,
  proDepthUnlockedUntil: 0,
  consentStatus: 'unset',
  defaultDepth: 'fast',
};

export const DEFAULT_PROFILES: LinkedProfiles = {
  chessComUsername: '',
  lichessUsername: '',
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_GAMES)) {
        db.createObjectStore(STORE_GAMES, { keyPath: 'game.id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export const storageService = {
  getPreferences(): UserPreferences {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return { ...DEFAULT_PREFERENCES };
      return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_PREFERENCES };
    }
  },

  savePreferences(prefs: UserPreferences): void {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  },

  getLinkedProfiles(): LinkedProfiles {
    try {
      const raw = localStorage.getItem(PROFILES_KEY);
      if (!raw) return { ...DEFAULT_PROFILES };
      return { ...DEFAULT_PROFILES, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_PROFILES };
    }
  },

  saveLinkedProfiles(profiles: LinkedProfiles): void {
    try {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
    } catch {
      // Ignore
    }
  },

  getBlunderBank(): BlunderBankItem[] {
    try {
      const raw = localStorage.getItem(BLUNDERS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  saveBlunderBank(items: BlunderBankItem[]): void {
    try {
      localStorage.setItem(BLUNDERS_KEY, JSON.stringify(items));
    } catch {
      // Ignore
    }
  },

  getBrilliantBank(): BrilliantBankItem[] {
    try {
      const raw = localStorage.getItem(BRILLIANTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  saveBrilliantBank(items: BrilliantBankItem[]): void {
    try {
      localStorage.setItem(BRILLIANTS_KEY, JSON.stringify(items));
    } catch {
      // Ignore
    }
  },

  getLastSyncAt(): number | null {
    try {
      const raw = localStorage.getItem(LAST_SYNC_KEY);
      return raw ? Number(raw) : null;
    } catch {
      return null;
    }
  },

  setLastSyncAt(ts: number): void {
    try {
      localStorage.setItem(LAST_SYNC_KEY, String(ts));
    } catch {
      // Ignore
    }
  },

  async listAnalyses(): Promise<GameAnalysis[]> {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_GAMES, 'readonly');
        const store = tx.objectStore(STORE_GAMES);
        const req = store.getAll();
        req.onsuccess = () => {
          const list = (req.result as GameAnalysis[]) ?? [];
          list.sort((a, b) => b.analyzedAt - a.analyzedAt);
          resolve(list);
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      try {
        const raw = localStorage.getItem('mg_analyses_fallback_v1');
        return raw ? (JSON.parse(raw) as GameAnalysis[]) : [];
      } catch {
        return [];
      }
    }
  },

  async getAnalysis(gameId: string): Promise<GameAnalysis | null> {
    const all = await this.listAnalyses();
    return all.find((g) => g.game.id === gameId) ?? null;
  },

  async saveAnalysis(analysis: GameAnalysis): Promise<void> {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_GAMES, 'readwrite');
        tx.objectStore(STORE_GAMES).put(analysis);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      const list = await this.listAnalyses();
      const idx = list.findIndex((g) => g.game.id === analysis.game.id);
      if (idx >= 0) list[idx] = analysis;
      else list.unshift(analysis);
      localStorage.setItem('mg_analyses_fallback_v1', JSON.stringify(list.slice(0, 25)));
    }
  },

  async deleteAnalysis(gameId: string): Promise<void> {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_GAMES, 'readwrite');
        tx.objectStore(STORE_GAMES).delete(gameId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      const list = (await this.listAnalyses()).filter((g) => g.game.id !== gameId);
      localStorage.setItem('mg_analyses_fallback_v1', JSON.stringify(list));
    }
  },

  async exportAllUserData(): Promise<string> {
    const analyses = await this.listAnalyses();
    const payload = {
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      app: 'MoveGrades',
      preferences: this.getPreferences(),
      linkedProfiles: this.getLinkedProfiles(),
      blunderBank: this.getBlunderBank(),
      brilliantBank: this.getBrilliantBank(),
      analyses,
    };
    return JSON.stringify(payload, null, 2);
  },

  async restoreUserData(
    backup: ValidatedBackupPayload,
    mode: 'merge' | 'replace',
  ): Promise<{ analyses: number; blunders: number; brilliants: number }> {
    if (mode === 'replace') {
      await this.clearAllLocalData();
    }

    const mergedPrefs: UserPreferences = {
      ...DEFAULT_PREFERENCES,
      ...(mode === 'merge' ? this.getPreferences() : {}),
      ...(backup.preferences as Partial<UserPreferences>),
    };
    this.savePreferences(mergedPrefs);

    const existingProfiles = this.getLinkedProfiles();
    const mergedProfiles: LinkedProfiles =
      mode === 'replace'
        ? { ...backup.linkedProfiles }
        : {
            chessComUsername:
              backup.linkedProfiles.chessComUsername || existingProfiles.chessComUsername,
            lichessUsername:
              backup.linkedProfiles.lichessUsername || existingProfiles.lichessUsername,
          };
    this.saveLinkedProfiles(mergedProfiles);

    const mergeById = <T extends { id: string }>(existing: T[], incoming: T[]): T[] => {
      if (mode === 'replace') return incoming;
      const map = new Map<string, T>();
      for (const item of existing) map.set(item.id, item);
      for (const item of incoming) map.set(item.id, item);
      return Array.from(map.values());
    };

    const nextBlunders = mergeById<BlunderBankItem>(
      this.getBlunderBank(),
      backup.blunderBank as unknown as BlunderBankItem[],
    );
    this.saveBlunderBank(nextBlunders);

    const nextBrilliants = mergeById<BrilliantBankItem>(
      this.getBrilliantBank(),
      backup.brilliantBank as unknown as BrilliantBankItem[],
    );
    this.saveBrilliantBank(nextBrilliants);

    const incomingAnalyses = backup.analyses as unknown as GameAnalysis[];
    for (const analysis of incomingAnalyses) {
      await this.saveAnalysis(analysis);
    }

    const totalAnalyses = (await this.listAnalyses()).length;
    return {
      analyses: totalAnalyses,
      blunders: nextBlunders.length,
      brilliants: nextBrilliants.length,
    };
  },

  async clearAllLocalData(): Promise<void> {
    localStorage.removeItem(PREFS_KEY);
    localStorage.removeItem(PROFILES_KEY);
    localStorage.removeItem(BLUNDERS_KEY);
    localStorage.removeItem(BRILLIANTS_KEY);
    localStorage.removeItem(LAST_SYNC_KEY);
    localStorage.removeItem('mg_analyses_fallback_v1');
    try {
      const db = await openDb();
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_GAMES, 'readwrite');
        tx.objectStore(STORE_GAMES).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Ignore
    }
  },
};
