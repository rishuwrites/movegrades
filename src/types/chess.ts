export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder';

export type BoardThemeId =
  | 'classic-wood'
  | 'chesscom-green'
  | 'tournament-slate'
  | 'burgundy-gold'
  | 'midnight-blue';

export type DepthPreset = 'fast' | 'deep' | 'pro';

export interface EngineLine {
  multipv: number;
  pvUci: string[];
  pvSan: string[];
  cp: number; // White-perspective centipawns
  mate: number | null; // White-perspective mate in N (+ white mates, - black mates)
  depth: number;
}

export interface AnalyzedMove {
  ply: number; // 1-based ply index
  moveNumber: number;
  color: 'w' | 'b';
  san: string;
  uci: string;
  from: string;
  to: string;
  promotion?: string;
  fenBefore: string;
  fenAfter: string;
  evalBeforeCp: number;
  evalBeforeMate: number | null;
  evalAfterCp: number;
  evalAfterMate: number | null;
  winProbBefore: number; // White win % [0..100]
  winProbAfter: number; // White win % [0..100]
  moverWinProbLoss: number; // >= 0
  expectedPointsBefore: number; // Mover EP [0..1]
  expectedPointsAfter: number; // Mover EP [0..1]
  expectedPointsLoss: number; // Mover EPL [0..1]
  classification: MoveClassification;
  bestMoveUci: string;
  bestMoveSan: string;
  topLines: EngineLine[];
  coachHeadline: string;
  coachComment: string;
  openingName?: string;
  eco?: string;
  isCapture: boolean;
  isCheck: boolean;
  isCastle: boolean;
  isPromotion: boolean;
}

export interface PhaseAccuracy {
  opening: number | null;
  middlegame: number | null;
  endgame: number | null;
}

export type ClassificationCounts = Record<MoveClassification, number>;

export interface GameSummaryStats {
  whiteAccuracy: number;
  blackAccuracy: number;
  whiteEstimatedElo: number;
  blackEstimatedElo: number;
  whitePhases: PhaseAccuracy;
  blackPhases: PhaseAccuracy;
  whiteCounts: ClassificationCounts;
  blackCounts: ClassificationCounts;
  turningPointPly: number | null;
}

export interface GameMetadata {
  id: string;
  source: 'demo' | 'chesscom' | 'lichess' | 'pgn' | 'fen' | 'editor' | 'play';
  white: string;
  black: string;
  whiteElo?: number;
  blackElo?: number;
  result: string;
  date?: string;
  timeControl?: string;
  event?: string;
  url?: string;
  eco?: string;
  openingName?: string;
  pgn: string;
  initialFen?: string;
  officialAccuracies?: { white?: number; black?: number };
  createdAt: number;
}

export interface GameAnalysis {
  game: GameMetadata;
  depth: number;
  analyzedAt: number;
  moves: AnalyzedMove[];
  summary: GameSummaryStats;
}

export interface BlunderBankItem {
  id: string;
  gameId: string;
  gameTitle: string;
  fenBefore: string;
  playedMoveSan: string;
  playedMoveUci: string;
  bestMoveSan: string;
  bestMoveUci: string;
  classification: 'inaccuracy' | 'mistake' | 'miss' | 'blunder';
  color: 'w' | 'b';
  ply: number;
  coachComment: string;
  evalDropLabel: string;
  // SM-2 Spaced Repetition fields
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number;
  lastReviewedAt?: number;
  solvedCount: number;
  createdAt: number;
}

export interface BrilliantBankItem {
  id: string;
  gameId: string;
  gameTitle: string;
  fenBefore: string;
  bestMoveSan: string;
  bestMoveUci: string;
  classification: 'brilliant' | 'great';
  color: 'w' | 'b';
  ply: number;
  coachHeadline: string;
  coachComment: string;
  evalLabel: string;
  // SM-2 Spaced Repetition fields
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number;
  lastReviewedAt?: number;
  solvedCount: number;
  createdAt: number;
}

export interface LinkedProfiles {
  chessComUsername: string;
  lichessUsername: string;
  chessComAvatar?: string;
  chessComRapid?: number;
  chessComBlitz?: number;
  chessComBullet?: number;
  lichessRapid?: number;
  lichessBlitz?: number;
  lichessBullet?: number;
  lastFetchedAt?: number;
}

export interface UserPreferences {
  darkMode: boolean;
  boardTheme: BoardThemeId;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  showArrows: boolean;
  showMoveBadges: boolean;
  adFreePro: boolean;
  proDepthUnlockedUntil: number;
  consentStatus: 'unset' | 'accepted' | 'essential';
  defaultDepth: DepthPreset;
}

export interface OpeningEntry {
  eco: string;
  name: string;
  moves: string; // space-separated SAN moves
  pgn: string;
  fen: string;
}
