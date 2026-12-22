import { createContext, useContext } from 'react';
import { User } from 'firebase/auth';
import {
  BlunderBankItem,
  BrilliantBankItem,
  GameAnalysis,
  LinkedProfiles,
  UserPreferences,
} from '../types/chess';

export interface AppContextValue {
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  unlockProDepthForHours: (hours: number) => void;
  linkedProfiles: LinkedProfiles;
  updateLinkedProfiles: (patch: Partial<LinkedProfiles>) => void;
  analyses: GameAnalysis[];
  activeAnalysis: GameAnalysis | null;
  setActiveAnalysis: (a: GameAnalysis | null) => void;
  refreshAnalyses: () => Promise<void>;
  blunderBank: BlunderBankItem[];
  refreshBlunderBank: () => void;
  brilliantBank: BrilliantBankItem[];
  refreshBrilliantBank: () => void;
  nowTs: number;
  user: User | null;
  firebaseReady: boolean;
  lastSyncAt: number | null;
  syncing: boolean;
  syncNow: () => Promise<void>;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
