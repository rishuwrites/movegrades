import { BoardThemeId, MoveClassification } from '../types/chess';

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  light: string;
  dark: string;
  highlightLast: string;
  coordLight: string;
  coordDark: string;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  'classic-wood': {
    id: 'classic-wood',
    name: 'Classic Wood',
    light: '#F0D9B5',
    dark: '#B58863',
    highlightLast: 'rgba(245, 197, 24, 0.42)',
    coordLight: '#916745',
    coordDark: '#F0D9B5',
  },
  'chesscom-green': {
    id: 'chesscom-green',
    name: 'Chess.com Green/Cream',
    light: '#EEEED2',
    dark: '#769656',
    highlightLast: 'rgba(246, 246, 105, 0.55)',
    coordLight: '#5C7940',
    coordDark: '#EEEED2',
  },
  'tournament-slate': {
    id: 'tournament-slate',
    name: 'Tournament Slate',
    light: '#DEE3E6',
    dark: '#8CA2AD',
    highlightLast: 'rgba(72, 219, 251, 0.42)',
    coordLight: '#586E7A',
    coordDark: '#DEE3E6',
  },
  'burgundy-gold': {
    id: 'burgundy-gold',
    name: 'Burgundy / Gold',
    light: '#F3E5AB',
    dark: '#7C2D36',
    highlightLast: 'rgba(245, 197, 24, 0.46)',
    coordLight: '#6B212A',
    coordDark: '#F3E5AB',
  },
  'midnight-blue': {
    id: 'midnight-blue',
    name: 'Midnight Blue',
    light: '#CBD5E1',
    dark: '#3B557A',
    highlightLast: 'rgba(92, 156, 230, 0.48)',
    coordLight: '#283C59',
    coordDark: '#CBD5E1',
  },
};

export interface ClassificationMeta {
  id: MoveClassification;
  label: string;
  symbol: string;
  color: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  description: string;
}

export const CLASSIFICATION_META: Record<MoveClassification, ClassificationMeta> = {
  brilliant: {
    id: 'brilliant',
    label: 'Brilliant',
    symbol: '!!',
    color: '#48DBFB',
    bgClass: 'bg-[#48DBFB]/15',
    textClass: 'text-[#48DBFB]',
    borderClass: 'border-[#48DBFB]/40',
    description: 'A daring, hard-to-find sacrifice or tactic that maintains or improves your edge.',
  },
  great: {
    id: 'great',
    label: 'Great',
    symbol: '!',
    color: '#5C9CE6',
    bgClass: 'bg-[#5C9CE6]/15',
    textClass: 'text-[#5C9CE6]',
    borderClass: 'border-[#5C9CE6]/40',
    description: 'The only strong move in a critical position that turns or preserves the game.',
  },
  best: {
    id: 'best',
    label: 'Best',
    symbol: '★',
    color: '#2ED573',
    bgClass: 'bg-[#2ED573]/15',
    textClass: 'text-[#2ED573]',
    borderClass: 'border-[#2ED573]/40',
    description: 'Stockfish’s #1 engine recommendation in this position.',
  },
  excellent: {
    id: 'excellent',
    label: 'Excellent',
    symbol: '✓',
    color: '#26DE81',
    bgClass: 'bg-[#26DE81]/12',
    textClass: 'text-[#26DE81]',
    borderClass: 'border-[#26DE81]/35',
    description: 'Virtually equal in strength to the engine’s top choice.',
  },
  good: {
    id: 'good',
    label: 'Good',
    symbol: '•',
    color: '#94A3B8',
    bgClass: 'bg-slate-400/15',
    textClass: 'text-slate-300',
    borderClass: 'border-slate-400/30',
    description: 'A solid, playable move with minimal evaluation loss.',
  },
  book: {
    id: 'book',
    label: 'Book',
    symbol: '📖',
    color: '#C79C6E',
    bgClass: 'bg-[#C79C6E]/15',
    textClass: 'text-[#C79C6E]',
    borderClass: 'border-[#C79C6E]/35',
    description: 'Standard opening theory from the local ECO opening book.',
  },
  inaccuracy: {
    id: 'inaccuracy',
    label: 'Inaccuracy',
    symbol: '?!',
    color: '#F7C948',
    bgClass: 'bg-[#F7C948]/15',
    textClass: 'text-[#F7C948]',
    borderClass: 'border-[#F7C948]/40',
    description: 'Slightly weakens your position; a sharper move was available.',
  },
  mistake: {
    id: 'mistake',
    label: 'Mistake',
    symbol: '?',
    color: '#FF9F43',
    bgClass: 'bg-[#FF9F43]/15',
    textClass: 'text-[#FF9F43]',
    borderClass: 'border-[#FF9F43]/40',
    description: 'A significant error that concedes clear advantage or counterplay.',
  },
  miss: {
    id: 'miss',
    label: 'Miss',
    symbol: '✕',
    color: '#FF6B6B',
    bgClass: 'bg-[#FF6B6B]/15',
    textClass: 'text-[#FF6B6B]',
    borderClass: 'border-[#FF6B6B]/40',
    description: 'Missed a winning tactic, checkmate, or decisive material gain.',
  },
  blunder: {
    id: 'blunder',
    label: 'Blunder',
    symbol: '??',
    color: '#FF4757',
    bgClass: 'bg-[#FF4757]/15',
    textClass: 'text-[#FF4757]',
    borderClass: 'border-[#FF4757]/40',
    description: 'A critical error that drops material, allows mate, or flips the game.',
  },
};

export const CLASSIFICATION_ORDER: MoveClassification[] = [
  'brilliant',
  'great',
  'best',
  'excellent',
  'good',
  'book',
  'inaccuracy',
  'mistake',
  'miss',
  'blunder',
];
