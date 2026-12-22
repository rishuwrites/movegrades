import React, { useEffect, useState } from 'react';
import { Chess } from 'chess.js';
import { Activity, ArrowLeftRight, Cpu, RotateCcw, Swords, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ChessBoard } from '../components/ChessBoard';
import { useApp } from '../context/useApp';
import { analyzeGameWithStockfish } from '../services/analysisService';
import { parsePgnToGameMetadata } from '../services/importService';
import { soundService } from '../services/soundService';
import { stockfishService } from '../services/stockfishService';

export const PlayView: React.FC = () => {
  const { preferences, refreshAnalyses, setActiveAnalysis } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'bot' | 'pass'>('bot');
  const [skill, setSkill] = useState(8);
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [fen, setFen] = useState(() => new Chess().fen());
  const [pgn, setPgn] = useState('');
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [reviewing, setReviewing] = useState(false);

  const chessState = (() => {
    const c = new Chess(fen);
    return {
      turn: c.turn(),
      isGameOver: c.isGameOver(),
      statusText: c.isCheckmate()
        ? `Checkmate! ${c.turn() === 'w' ? 'Black' : 'White'} wins`
        : c.isDraw()
          ? 'Draw'
          : `${c.turn() === 'w' ? 'White' : 'Black'} to move`,
    };
  })();

  const botThinking = mode === 'bot' && !chessState.isGameOver && chessState.turn !== playerColor;

  const startNewGame = (newColor = playerColor, newMode = mode) => {
    const c = new Chess();
    setPlayerColor(newColor);
    setMode(newMode);
    setFen(c.fen());
    setPgn('');
    setLastMove(null);
  };

  useEffect(() => {
    const c = new Chess(fen);
    if (mode !== 'bot' || c.isGameOver() || c.turn() === playerColor) return;

    let cancelled = false;
    stockfishService
      .getBotMove(fen, skill, skill <= 5 ? 4 : skill <= 12 ? 7 : 10)
      .then((uci) => {
        if (cancelled || !uci || uci.length < 4) return;
        const game = new Chess();
        if (pgn) game.loadPgn(pgn);
        else game.load(fen);
        const move = game.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci.length > 4 ? uci[4] : undefined,
        });
        if (move) {
          setFen(game.fen());
          setPgn(game.pgn());
          setLastMove({ from: move.from, to: move.to });
          void soundService.play(
            game.isCheckmate()
              ? 'game-over'
              : game.inCheck()
                ? 'check'
                : move.captured
                  ? 'capture'
                  : 'move',
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fen, mode, playerColor, skill, pgn]);

  const handlePlayerMove = (from: string, to: string, promotion?: string) => {
    if (botThinking || chessState.isGameOver) return false;
    if (mode === 'bot' && chessState.turn !== playerColor) return false;

    const game = new Chess();
    if (pgn) game.loadPgn(pgn);
    else game.load(fen);

    try {
      const move = game.move({ from, to, promotion });
      if (!move) return false;
      setFen(game.fen());
      setPgn(game.pgn());
      setLastMove({ from: move.from, to: move.to });
      void soundService.play(
        game.isCheckmate()
          ? 'game-over'
          : game.inCheck()
            ? 'check'
            : move.captured
              ? 'capture'
              : 'move',
      );
      return true;
    } catch {
      return false;
    }
  };

  const handleReviewPlayedGame = async () => {
    if (!pgn.trim()) return;
    setReviewing(true);
    try {
      const meta = parsePgnToGameMetadata(pgn, 'play', {
        white: mode === 'bot' ? (playerColor === 'w' ? 'You' : `Stockfish (Lvl ${skill})`) : 'Player 1',
        black: mode === 'bot' ? (playerColor === 'b' ? 'You' : `Stockfish (Lvl ${skill})`) : 'Player 2',
      });
      const res = await analyzeGameWithStockfish(meta, 11);
      await refreshAnalyses();
      setActiveAnalysis(res);
      navigate('/analyze');
    } finally {
      setReviewing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Play vs Stockfish 19</h1>
        <p className="text-xs text-slate-400">
          Offline AI sparring (Skill 0–20) or local Pass-and-Play, with instant Game Review
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col items-center space-y-3 lg:col-span-6">
          <ChessBoard
            fen={fen}
            themeId={preferences.boardTheme}
            flipped={mode === 'bot' && playerColor === 'b'}
            interactive
            lastMove={lastMove}
            onMove={handlePlayerMove}
          />
        </div>

        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-2xl border border-borderSubtle bg-surface p-5 space-y-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => startNewGame(playerColor, 'bot')}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold ${
                  mode === 'bot' ? 'bg-gold text-slate-950' : 'bg-elevated text-slate-300'
                }`}
              >
                <Cpu className="h-4 w-4" />
                vs Stockfish 19
              </button>
              <button
                type="button"
                onClick={() => startNewGame('w', 'pass')}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold ${
                  mode === 'pass' ? 'bg-gold text-slate-950' : 'bg-elevated text-slate-300'
                }`}
              >
                <Users className="h-4 w-4" />
                Pass &amp; Play
              </button>
            </div>

            {mode === 'bot' && (
              <div className="space-y-3 rounded-xl border border-borderSubtle bg-elevated p-4">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-300">Stockfish Skill Level</span>
                  <span className="font-mono text-gold">{skill} / 20</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  value={skill}
                  onChange={(e) => setSkill(Number(e.target.value))}
                  className="w-full accent-[#F5C518]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => startNewGame('w', 'bot')}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                      playerColor === 'w' ? 'bg-white text-slate-950' : 'bg-surface text-slate-300'
                    }`}
                  >
                    Play White
                  </button>
                  <button
                    type="button"
                    onClick={() => startNewGame('b', 'bot')}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                      playerColor === 'b' ? 'bg-slate-950 text-gold ring-1 ring-gold' : 'bg-surface text-slate-300'
                    }`}
                  >
                    Play Black
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between rounded-xl bg-elevated px-4 py-3 text-sm font-bold">
              <span className="flex items-center gap-2 text-white">
                <Swords className="h-4 w-4 text-gold" />
                {botThinking ? 'Stockfish is thinking...' : chessState.statusText}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => startNewGame()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-4 py-2 text-xs font-bold text-slate-200"
              >
                <RotateCcw className="h-4 w-4" />
                New Game
              </button>
              <button
                type="button"
                onClick={() => setPlayerColor((c) => (c === 'w' ? 'b' : 'w'))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-4 py-2 text-xs font-bold text-slate-200"
              >
                <ArrowLeftRight className="h-4 w-4" />
                Swap Sides
              </button>
              <button
                type="button"
                disabled={!pgn.trim() || reviewing}
                onClick={() => void handleReviewPlayedGame()}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-50"
              >
                <Activity className="h-4 w-4" />
                {reviewing ? 'Grading...' : 'Review This Game'}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-borderSubtle bg-surface p-4">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Live PGN Notation
            </h3>
            <p className="min-h-[80px] font-mono text-xs leading-relaxed text-slate-300">
              {pgn || 'Make your opening move on the board...'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
