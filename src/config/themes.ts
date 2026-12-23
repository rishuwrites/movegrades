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
    name: 'Classic Green',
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
    color: '#1BADA6',
    bgClass: 'bg-[#1BADA6]/15',
    textClass: 'text-[#1BADA6]',
    borderClass: 'border-[#1BADA6]/40',
    description: 'A daring, hard-to-find sacrifice or tactic that maintains or improves your edge.',
  },
  great: {
    id: 'great',
    label: 'Great',
    symbol: '!',
    color: '#5C8BB0',
    bgClass: 'bg-[#5C8BB0]/15',
    textClass: 'text-[#5C8BB0]',
    borderClass: 'border-[#5C8BB0]/40',
    description: 'The only strong move in a critical position that turns or preserves the game.',
  },
  best: {
    id: 'best',
    label: 'Best',
    symbol: '★',
    color: '#81B64C',
    bgClass: 'bg-[#81B64C]/15',
    textClass: 'text-[#81B64C]',
    borderClass: 'border-[#81B64C]/40',
    description: 'Stockfish’s #1 engine recommendation in this position.',
  },
  excellent: {
    id: 'excellent',
    label: 'Excellent',
    symbol: '👍',
    color: '#96BC4B',
    bgClass: 'bg-[#96BC4B]/15',
    textClass: 'text-[#96BC4B]',
    borderClass: 'border-[#96BC4B]/35',
    description: 'Virtually equal in strength to the engine’s top choice.',
  },
  good: {
    id: 'good',
    label: 'Good',
    symbol: '✓',
    color: '#95AF8A',
    bgClass: 'bg-[#95AF8A]/15',
    textClass: 'text-[#95AF8A]',
    borderClass: 'border-[#95AF8A]/30',
    description: 'A solid, playable move with minimal evaluation loss.',
  },
  book: {
    id: 'book',
    label: 'Book',
    symbol: 'B',
    color: '#A88865',
    bgClass: 'bg-[#A88865]/15',
    textClass: 'text-[#A88865]',
    borderClass: 'border-[#A88865]/35',
    description: 'Standard opening theory from the local ECO opening book.',
  },
  inaccuracy: {
    id: 'inaccuracy',
    label: 'Inaccuracy',
    symbol: '?!',
    color: '#E6B422',
    bgClass: 'bg-[#E6B422]/15',
    textClass: 'text-[#E6B422]',
    borderClass: 'border-[#E6B422]/40',
    description: 'Slightly weakens your position; a sharper move was available.',
  },
  mistake: {
    id: 'mistake',
    label: 'Mistake',
    symbol: '?',
    color: '#E58F2A',
    bgClass: 'bg-[#E58F2A]/15',
    textClass: 'text-[#E58F2A]',
    borderClass: 'border-[#E58F2A]/40',
    description: 'A significant error that concedes clear advantage or counterplay.',
  },
  miss: {
    id: 'miss',
    label: 'Miss',
    symbol: '✕',
    color: '#FF7769',
    bgClass: 'bg-[#FF7769]/15',
    textClass: 'text-[#FF7769]',
    borderClass: 'border-[#FF7769]/40',
    description: 'Missed a winning tactic, checkmate, or decisive material gain.',
  },
  blunder: {
    id: 'blunder',
    label: 'Blunder',
    symbol: '??',
    color: '#FA412D',
    bgClass: 'bg-[#FA412D]/15',
    textClass: 'text-[#FA412D]',
    borderClass: 'border-[#FA412D]/40',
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
