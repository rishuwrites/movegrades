import React, { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { User } from 'firebase/auth';
import { isFirebaseConfigured } from '../config/firebase';
import { adService } from '../services/adService';
import { authService } from '../services/authService';
import { soundService } from '../services/soundService';
import { storageService } from '../services/storageService';
import {
  BlunderBankItem,
  BrilliantBankItem,
  GameAnalysis,
  LinkedProfiles,
  UserPreferences,
} from '../types/chess';
import { AppContext } from './useApp';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    storageService.getPreferences(),
  );
  const [linkedProfiles, setLinkedProfiles] = useState<LinkedProfiles>(() =>
    storageService.getLinkedProfiles(),
  );
  const [analyses, setAnalyses] = useState<GameAnalysis[]>([]);
  const [activeAnalysis, setActiveAnalysis] = useState<GameAnalysis | null>(null);
  const [blunderBank, setBlunderBank] = useState<BlunderBankItem[]>(() =>
    storageService.getBlunderBank(),
  );
  const [brilliantBank, setBrilliantBank] = useState<BrilliantBankItem[]>(() =>
    storageService.getBrilliantBank(),
  );
  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  const [user, setUser] = useState<User | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(() =>
    storageService.getLastSyncAt(),
  );
  const [syncing, setSyncing] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const applyAnalysesList = useCallback((list: GameAnalysis[]) => {
    setAnalyses(list);
    setActiveAnalysis((prev) => {
      if (prev) {
        const updated = list.find((item) => item.game.id === prev.game.id);
        return updated ?? prev;
      }
      return list[0] ?? null;
    });
  }, []);

  const refreshAnalyses = useCallback(async () => {
    const list = await storageService.listAnalyses();
    applyAnalysesList(list);
    setNowTs(Date.now());
  }, [applyAnalysesList]);

  const refreshBlunderBank = useCallback(() => {
    setBlunderBank(storageService.getBlunderBank());
    setNowTs(Date.now());
  }, []);

  const refreshBrilliantBank = useCallback(() => {
    setBrilliantBank(storageService.getBrilliantBank());
    setNowTs(Date.now());
  }, []);

  useEffect(() => {
    soundService.configure(preferences.soundEnabled, preferences.hapticsEnabled);
    const root = document.documentElement;
    if (preferences.darkMode) {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
  }, [preferences]);

  useEffect(() => {
    let active = true;
    void storageService.listAnalyses().then((list) => {
      if (active) applyAnalysesList(list);
    });
    void adService.initialize();
    if (Capacitor.isNativePlatform()) {
      void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
      void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
      void StatusBar.setBackgroundColor({ color: '#0D0F14' }).catch(() => {});
    }

    const timer = window.setInterval(() => setNowTs(Date.now()), 60000);
    const unsub = authService.subscribe((nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        void authService.syncAll(nextUser).then((ts) => {
          setLastSyncAt(ts);
          setPreferences(storageService.getPreferences());
          setLinkedProfiles(storageService.getLinkedProfiles());
          setBlunderBank(storageService.getBlunderBank());
          setBrilliantBank(storageService.getBrilliantBank());
          setNowTs(Date.now());
          void storageService.listAnalyses().then((list) => {
            if (active) applyAnalysesList(list);
          });
        });
      }
    });

    return () => {
      active = false;
      window.clearInterval(timer);
      unsub();
    };
  }, [applyAnalysesList]);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      storageService.savePreferences(next);
      return next;
    });
  }, []);

  const unlockProDepthForHours = useCallback((hours: number) => {
    const until = Date.now() + hours * 60 * 60 * 1000;
    setNowTs(Date.now());
    setPreferences((prev) => {
      const next: UserPreferences = {
        ...prev,
        proDepthUnlockedUntil: until,
        defaultDepth: 'pro',
      };
      storageService.savePreferences(next);
      return next;
    });
  }, []);

  const updateLinkedProfiles = useCallback((patch: Partial<LinkedProfiles>) => {
    setLinkedProfiles((prev) => {
      const next = { ...prev, ...patch };
      storageService.saveLinkedProfiles(next);
      return next;
    });
  }, []);

  const syncNow = useCallback(async () => {
    if (!user) return;
    setSyncing(true);
    try {
      const ts = await authService.syncAll(user);
      setLastSyncAt(ts);
      setPreferences(storageService.getPreferences());
      setLinkedProfiles(storageService.getLinkedProfiles());
      setBlunderBank(storageService.getBlunderBank());
      setBrilliantBank(storageService.getBrilliantBank());
      setNowTs(Date.now());
      await refreshAnalyses();
    } finally {
      setSyncing(false);
    }
  }, [user, refreshAnalyses]);

  return (
    <AppContext.Provider
      value={{
        preferences,
        updatePreferences,
        unlockProDepthForHours,
        linkedProfiles,
        updateLinkedProfiles,
        analyses,
        activeAnalysis,
        setActiveAnalysis,
        refreshAnalyses,
        blunderBank,
        refreshBlunderBank,
        brilliantBank,
        refreshBrilliantBank,
        nowTs,
        user,
        firebaseReady: isFirebaseConfigured,
        lastSyncAt,
        syncing,
        syncNow,
        authModalOpen,
        setAuthModalOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
