import React, { useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import { getPieceCode, getPieceDataUri, PieceCode } from '../assets/pieces/staunton';
import { BOARD_THEMES, CLASSIFICATION_META } from '../config/themes';
import { BoardThemeId, MoveClassification } from '../types/chess';

export interface BoardArrow {
  from: string;
  to: string;
  color: string;
  opacity?: number;
}

export interface MoveBadgeOverlay {
  square: string;
  classification: MoveClassification;
}

interface ChessBoardProps {
  fen: string;
  themeId: BoardThemeId;
  flipped?: boolean;
  interactive?: boolean;
  lastMove?: { from: string; to: string } | null;
  arrows?: BoardArrow[];
  badge?: MoveBadgeOverlay | null;
  customHighlights?: Record<string, string>;
  onMove?: (from: string, to: string, promotion?: string) => boolean | void;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  sizeClass?: string;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

function squareToCoords(square: string, flipped: boolean): { x: number; y: number } {
  const fileIdx = FILES.indexOf(square[0]);
  const rankIdx = 8 - parseInt(square[1], 10);
  const col = flipped ? 7 - fileIdx : fileIdx;
  const row = flipped ? 7 - rankIdx : rankIdx;
  return { x: col * 100 + 50, y: row * 100 + 50 };
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  themeId,
  flipped = false,
  interactive = false,
  lastMove = null,
  arrows = [],
  badge = null,
  customHighlights = {},
  onMove,
  onSwipeLeft,
  onSwipeRight,
  sizeClass = 'w-full max-w-[540px]',
}) => {
  const theme = BOARD_THEMES[themeId] ?? BOARD_THEMES['classic-wood'];
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
    color: 'w' | 'b';
  } | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const { boardGrid, legalTargets, kingInCheckSquare } = useMemo(() => {
    let chess: Chess;
    try {
      chess = new Chess(fen);
    } catch {
      chess = new Chess();
    }
    const targets = new Map<string, boolean>();
    if (interactive && selectedSquare) {
      try {
        const moves = chess.moves({ square: selectedSquare as Square, verbose: true });
        for (const m of moves) {
          targets.set(m.to, Boolean(m.captured));
        }
      } catch {
        // Ignore invalid square in custom FEN
      }
    }

    let checkSq: string | null = null;
    try {
      if (chess.inCheck()) {
        const turn = chess.turn();
        const grid = chess.board();
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = grid[r][c];
            if (p && p.type === 'k' && p.color === turn) {
              checkSq = `${FILES[c]}${8 - r}`;
            }
          }
        }
      }
    } catch {
      // Ignore incomplete FEN in board editor
    }

    return {
      chessInstance: chess,
      boardGrid: chess.board(),
      legalTargets: targets,
      kingInCheckSquare: checkSq,
    };
  }, [fen, interactive, selectedSquare]);

  const handleSquareClick = (sqName: string, pieceColor?: 'w' | 'b') => {
    if (!interactive || !onMove) return;

    if (selectedSquare && legalTargets.has(sqName)) {
      try {
        const chess = new Chess(fen);
        const movingPiece = chess.get(selectedSquare as Square);
        const isPawnPromo =
          movingPiece?.type === 'p' &&
          ((movingPiece.color === 'w' && sqName[1] === '8') ||
            (movingPiece.color === 'b' && sqName[1] === '1'));

        if (isPawnPromo && movingPiece) {
          setPendingPromotion({ from: selectedSquare, to: sqName, color: movingPiece.color });
          return;
        }
      } catch {
        // Fall through
      }

      onMove(selectedSquare, sqName);
      setSelectedSquare(null);
      return;
    }

    if (selectedSquare === sqName) {
      setSelectedSquare(null);
      return;
    }

    if (pieceColor) {
      try {
        const chess = new Chess(fen);
        if (chess.turn() === pieceColor) {
          setSelectedSquare(sqName);
          return;
        }
      } catch {
        setSelectedSquare(sqName);
        return;
      }
    }

    setSelectedSquare(null);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) onSwipeLeft?.();
      else onSwipeRight?.();
    }
  };

  const badgeMeta = badge ? CLASSIFICATION_META[badge.classification] : null;

  return (
    <div
      className={`relative aspect-square select-none overflow-hidden rounded-xl border border-borderSubtle shadow-card ${sizeClass}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="grid h-full w-full grid-cols-8 grid-rows-8">
        {Array.from({ length: 64 }).map((_, idx) => {
          const r = Math.floor(idx / 8);
          const c = idx % 8;
          const boardR = flipped ? 7 - r : r;
          const boardC = flipped ? 7 - c : c;
          const isLight = (boardR + boardC) % 2 === 0;
          const sqName = `${FILES[boardC]}${8 - boardR}`;
          const piece = boardGrid[boardR][boardC];
          const isLast = lastMove && (lastMove.from === sqName || lastMove.to === sqName);
          const isSelected = selectedSquare === sqName;
          const isTarget = legalTargets.has(sqName);
          const isCaptureTarget = legalTargets.get(sqName) === true;
          const customBg = customHighlights[sqName];

          return (
            <button
              key={sqName}
              type="button"
              aria-label={`Square ${sqName}`}
              onClick={() => handleSquareClick(sqName, piece?.color)}
              style={{ backgroundColor: isLight ? theme.light : theme.dark }}
              className="relative flex items-center justify-center focus:outline-none"
            >
              {isLast && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{ backgroundColor: theme.highlightLast }}
                />
              )}
              {isSelected && (
                <div className="pointer-events-none absolute inset-0 bg-gold/40 ring-2 ring-inset ring-gold" />
              )}
              {customBg && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{ backgroundColor: customBg }}
                />
              )}
              {kingInCheckSquare === sqName && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,71,87,0.85) 0%, rgba(255,71,87,0.18) 70%, transparent 100%)',
                  }}
                />
              )}

              {/* Coordinates */}
              {c === 0 && (
                <span
                  className="pointer-events-none absolute left-1 top-0.5 font-mono text-[10px] font-bold leading-none"
                  style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                >
                  {8 - boardR}
                </span>
              )}
              {r === 7 && (
                <span
                  className="pointer-events-none absolute bottom-0.5 right-1 font-mono text-[10px] font-bold leading-none"
                  style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                >
                  {FILES[boardC]}
                </span>
              )}

              {/* Legal target indicators */}
              {isTarget && !isCaptureTarget && (
                <span className="pointer-events-none z-10 h-3.5 w-3.5 rounded-full bg-black/25" />
              )}
              {isTarget && isCaptureTarget && (
                <span className="pointer-events-none absolute inset-1 z-10 rounded-full border-[4px] border-black/30" />
              )}

              {/* Piece SVG */}
              {piece && (
                <img
                  src={getPieceDataUri(getPieceCode(piece.color, piece.type))}
                  alt={`${piece.color}${piece.type}`}
                  draggable={false}
                  className="pointer-events-none z-10 h-[84%] w-[84%] transition-transform duration-150"
                />
              )}

              {/* Move Classification Badge */}
              {badge && badgeMeta && badge.square === sqName && (
                <span
                  style={{ backgroundColor: badgeMeta.color }}
                  className="pointer-events-none absolute right-0.5 top-0.5 z-20 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 font-mono text-[10px] font-extrabold text-slate-950 shadow-md"
                >
                  {badgeMeta.symbol}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* SVG Arrows Overlay */}
      {arrows.length > 0 && (
        <svg
          viewBox="0 0 800 800"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        >
          {arrows.map((arrow, idx) => {
            const start = squareToCoords(arrow.from, flipped);
            const end = squareToCoords(arrow.to, flipped);
            const dx = end.x - start.x;
            const dy = end.y - start.y;
            const len = Math.hypot(dx, dy);
            if (len < 1) return null;
            const ux = dx / len;
            const uy = dy / len;
            const headLen = 28;
            const shaftEndX = end.x - ux * (headLen * 0.72);
            const shaftEndY = end.y - uy * (headLen * 0.72);
            const perpX = -uy;
            const perpY = ux;
            const p1x = end.x;
            const p1y = end.y;
            const p2x = shaftEndX + perpX * 16;
            const p2y = shaftEndY + perpY * 16;
            const p3x = shaftEndX - perpX * 16;
            const p3y = shaftEndY - perpY * 16;

            return (
              <g key={`${arrow.from}-${arrow.to}-${idx}`} opacity={arrow.opacity ?? 0.84}>
                <line
                  x1={start.x}
                  y1={start.y}
                  x2={shaftEndX}
                  y2={shaftEndY}
                  stroke={arrow.color}
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <polygon points={`${p1x},${p1y} ${p2x},${p2y} ${p3x},${p3y}`} fill={arrow.color} />
              </g>
            );
          })}
        </svg>
      )}

      {/* Pawn Promotion Picker */}
      {pendingPromotion && onMove && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="flex gap-2 rounded-2xl border border-gold/40 bg-surface p-3 shadow-card">
            {(['q', 'r', 'b', 'n'] as const).map((promo) => {
              const code = `${pendingPromotion.color}${promo.toUpperCase()}` as PieceCode;
              return (
                <button
                  key={promo}
                  type="button"
                  onClick={() => {
                    onMove(pendingPromotion.from, pendingPromotion.to, promo);
                    setPendingPromotion(null);
                    setSelectedSquare(null);
                  }}
                  className="flex h-14 w-14 items-center justify-center rounded-xl bg-elevated hover:bg-gold/20"
                >
                  <img src={getPieceDataUri(code)} alt={promo} className="h-11 w-11" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
