import React, { useMemo, useState } from 'react';
import { Award, Gamepad2, RotateCcw } from 'lucide-react';
import { getPieceCode, getPieceDataUri } from '../assets/pieces/staunton';
import { BOARD_THEMES } from '../config/themes';
import { useApp } from '../context/useApp';
import { soundService } from '../services/soundService';

type ChallengePiece = 'N' | 'Q' | 'B' | 'R' | 'K';

const CHALLENGES: Record<ChallengePiece, { label: string; par: number; desc: string }> = {
  Q: { label: 'Queens', par: 5, desc: 'Guard all 64 squares with 5 Queens.' },
  R: { label: 'Rooks', par: 8, desc: 'Guard all 64 squares with 8 Rooks.' },
  B: { label: 'Bishops', par: 8, desc: 'Guard all 64 squares with 8 Bishops.' },
  N: { label: 'Knights', par: 12, desc: 'Guard all 64 squares with 12 Knights.' },
  K: { label: 'Kings', par: 9, desc: 'Guard all 64 squares with 9 Kings.' },
};

function computeAttackedSquares(
  placed: Set<string>,
  piece: ChallengePiece,
): Set<string> {
  const guarded = new Set<string>();
  const dirsDiag = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  const dirsOrtho = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const knightSteps = [
    [2, 1],
    [2, -1],
    [-2, 1],
    [-2, -1],
    [1, 2],
    [1, -2],
    [-1, 2],
    [-1, -2],
  ];

  for (const key of placed) {
    const [r, c] = key.split(',').map(Number);
    guarded.add(key);

    if (piece === 'N') {
      for (const [dr, dc] of knightSteps) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) guarded.add(`${nr},${nc}`);
      }
    } else if (piece === 'K') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) guarded.add(`${nr},${nc}`);
        }
      }
    } else {
      const dirs =
        piece === 'Q' ? [...dirsDiag, ...dirsOrtho] : piece === 'B' ? dirsDiag : dirsOrtho;
      for (const [dr, dc] of dirs) {
        let nr = r + dr;
        let nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          guarded.add(`${nr},${nc}`);
          if (placed.has(`${nr},${nc}`)) break;
          nr += dr;
          nc += dc;
        }
      }
    }
  }
  return guarded;
}

export const DominationView: React.FC = () => {
  const { preferences } = useApp();
  const [piece, setPiece] = useState<ChallengePiece>('Q');
  const [placed, setPlaced] = useState<Set<string>>(() => new Set());
  const theme = BOARD_THEMES[preferences.boardTheme];

  const guarded = useMemo(() => computeAttackedSquares(placed, piece), [placed, piece]);
  const isComplete = guarded.size === 64;
  const info = CHALLENGES[piece];

  const toggleSquare = (r: number, c: number) => {
    const key = `${r},${c}`;
    setPlaced((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      const nextGuarded = computeAttackedSquares(next, piece);
      void soundService.play(nextGuarded.size === 64 ? 'brilliant' : 'move');
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Board Domination Arcade</h1>
        <p className="text-xs text-slate-400">
          Offline puzzle challenge: guard every single square on the board using minimal pieces
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col items-center lg:col-span-6">
          <div className="aspect-square w-full max-w-[500px] overflow-hidden rounded-xl border border-borderSubtle shadow-card">
            <div className="grid h-full w-full grid-cols-8 grid-rows-8">
              {Array.from({ length: 64 }).map((_, idx) => {
                const r = Math.floor(idx / 8);
                const c = idx % 8;
                const key = `${r},${c}`;
                const isLight = (r + c) % 2 === 0;
                const hasPiece = placed.has(key);
                const isGuarded = guarded.has(key);

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleSquare(r, c)}
                    style={{ backgroundColor: isLight ? theme.light : theme.dark }}
                    className="relative flex items-center justify-center"
                  >
                    {isGuarded && !hasPiece && (
                      <div className="pointer-events-none absolute inset-0 bg-[#2ED573]/30" />
                    )}
                    {hasPiece && (
                      <img
                        src={getPieceDataUri(getPieceCode('w', piece))}
                        alt={piece}
                        className="z-10 h-[82%] w-[82%]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-2xl border border-borderSubtle bg-surface p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Gamepad2 className="h-5 w-5 text-gold" />
              <h2 className="text-base font-bold text-white">Select Piece Challenge</h2>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {(Object.keys(CHALLENGES) as ChallengePiece[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setPiece(p);
                    setPlaced(new Set());
                  }}
                  className={`flex flex-col items-center rounded-xl border p-2.5 text-xs font-bold ${
                    piece === p
                      ? 'border-gold bg-gold/15 text-gold'
                      : 'border-borderSubtle bg-elevated text-slate-300'
                  }`}
                >
                  <img
                    src={getPieceDataUri(getPieceCode('w', p))}
                    alt={CHALLENGES[p].label}
                    className="h-8 w-8"
                  />
                  <span className="mt-1">{CHALLENGES[p].label}</span>
                </button>
              ))}
            </div>

            <p className="text-xs text-slate-300">{info.desc}</p>

            <div className="grid grid-cols-3 gap-3 rounded-xl bg-elevated p-4 text-center font-mono">
              <div>
                <div className="text-[11px] text-slate-400">Guarded</div>
                <div className="text-xl font-extrabold text-best">{guarded.size} / 64</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Placed</div>
                <div className="text-xl font-extrabold text-gold">{placed.size}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Target Par</div>
                <div className="text-xl font-extrabold text-white">{info.par}</div>
              </div>
            </div>

            {isComplete && (
              <div className="rounded-xl border border-best/40 bg-best/15 p-3.5 text-xs font-bold text-best">
                <Award className="mr-1.5 inline h-4 w-4" />
                All 64 squares dominated using {placed.size} {info.label} (Par: {info.par})!
              </div>
            )}

            <button
              type="button"
              onClick={() => setPlaced(new Set())}
              className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-4 py-2 text-xs font-bold text-slate-200"
            >
              <RotateCcw className="h-4 w-4" />
              Clear Board
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
