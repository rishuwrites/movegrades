import React, { useState } from 'react';
import { Chess, Color, PieceSymbol, Square } from 'chess.js';
import { Activity, Copy, Eraser, RotateCcw, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getPieceCode, getPieceDataUri, PieceCode } from '../assets/pieces/staunton';
import { BOARD_THEMES } from '../config/themes';
import { useApp } from '../context/useApp';
import { analyzeGameWithStockfish } from '../services/analysisService';
import { parseFenToGameMetadata } from '../services/importService';
import { stockfishService } from '../services/stockfishService';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const PALETTE: PieceCode[] = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'];

export const EditorView: React.FC = () => {
  const { preferences, refreshAnalyses, setActiveAnalysis } = useApp();
  const navigate = useNavigate();

  const [fen, setFen] = useState('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  const [selectedTool, setSelectedTool] = useState<PieceCode | 'erase'>('wQ');
  const [evalOutput, setEvalOutput] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const theme = BOARD_THEMES[preferences.boardTheme];

  const getBoard = () => {
    const c = new Chess();
    try {
      c.load(fen, { skipValidation: true });
    } catch {
      // Fallback empty
    }
    return c;
  };

  const chess = getBoard();
  const grid = chess.board();

  const handleSquareTap = (sq: string) => {
    const c = getBoard();
    if (selectedTool === 'erase') {
      c.remove(sq as Square);
    } else {
      const color = selectedTool[0] as Color;
      const type = selectedTool[1].toLowerCase() as PieceSymbol;
      c.put({ color, type }, sq as Square);
    }
    setFen(c.fen());
  };

  const handleQuickEval = async () => {
    setBusy(true);
    try {
      const res = await stockfishService.analyzePosition(fen, 12, 3);
      const top = res.lines[0];
      if (top) {
        setEvalOutput(
          `Best: ${top.pvSan.slice(0, 4).join(' ')} (${top.mate !== null ? `M${top.mate}` : (top.cp / 100).toFixed(2)})`,
        );
      }
    } catch (err) {
      setEvalOutput(err instanceof Error ? err.message : 'Invalid FEN for Stockfish');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenInStudio = async () => {
    setBusy(true);
    try {
      const meta = parseFenToGameMetadata(fen, 'Board Editor Position');
      const res = await analyzeGameWithStockfish(meta, 11);
      await refreshAnalyses();
      setActiveAnalysis(res);
      navigate('/analyze');
    } catch (err) {
      setEvalOutput(err instanceof Error ? err.message : 'Ensure both Kings are on the board.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Live Board Editor</h1>
        <p className="text-xs text-slate-400">
          Set up any custom position, inspect Stockfish 19 lines, or launch directly into Studio
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col items-center lg:col-span-6">
          <div className="aspect-square w-full max-w-[500px] overflow-hidden rounded-xl border border-borderSubtle shadow-card">
            <div className="grid h-full w-full grid-cols-8 grid-rows-8">
              {Array.from({ length: 64 }).map((_, idx) => {
                const r = Math.floor(idx / 8);
                const c = idx % 8;
                const isLight = (r + c) % 2 === 0;
                const sqName = `${FILES[c]}${8 - r}`;
                const piece = grid[r][c];
                return (
                  <button
                    key={sqName}
                    type="button"
                    onClick={() => handleSquareTap(sqName)}
                    style={{ backgroundColor: isLight ? theme.light : theme.dark }}
                    className="relative flex items-center justify-center"
                  >
                    {piece && (
                      <img
                        src={getPieceDataUri(getPieceCode(piece.color, piece.type))}
                        alt={sqName}
                        className="h-[82%] w-[82%]"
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
            <h2 className="text-sm font-bold text-white">Piece Palette</h2>
            <div className="grid grid-cols-6 gap-2">
              {PALETTE.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setSelectedTool(code)}
                  className={`flex h-12 items-center justify-center rounded-xl border transition-all ${
                    selectedTool === code
                      ? 'border-gold bg-gold/20'
                      : 'border-borderSubtle bg-elevated hover:border-slate-500'
                  }`}
                >
                  <img src={getPieceDataUri(code)} alt={code} className="h-9 w-9" />
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedTool('erase')}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                  selectedTool === 'erase'
                    ? 'border-blunder bg-blunder/20 text-blunder'
                    : 'border-borderSubtle bg-elevated text-slate-200'
                }`}
              >
                <Eraser className="h-4 w-4" />
                Eraser
              </button>
              <button
                type="button"
                onClick={() => setFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-bold text-slate-200"
              >
                <RotateCcw className="h-4 w-4" />
                Starting Pos
              </button>
              <button
                type="button"
                onClick={() => setFen('4k3/8/8/8/8/8/8/4K3 w - - 0 1')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-bold text-slate-200"
              >
                <Trash2 className="h-4 w-4" />
                Kings Only
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-400">FEN String</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={fen}
                  onChange={(e) => setFen(e.target.value)}
                  className="flex-1 rounded-xl border border-borderSubtle bg-elevated px-3 py-2 font-mono text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => void navigator.clipboard.writeText(fen)}
                  className="rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-gold"
                  aria-label="Copy FEN"
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleQuickEval()}
                className="rounded-xl border border-gold/40 bg-gold/15 px-4 py-2.5 text-xs font-bold text-gold"
              >
                {busy ? 'Evaluating...' : 'Quick Stockfish Eval'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleOpenInStudio()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gold px-4 py-2.5 text-xs font-bold text-slate-950"
              >
                <Activity className="h-4 w-4" />
                Open in Studio
              </button>
            </div>

            {evalOutput && (
              <div className="rounded-xl border border-best/30 bg-best/10 p-3 font-mono text-xs text-best">
                {evalOutput}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
