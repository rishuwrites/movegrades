import React, { useMemo, useRef, useState } from 'react';
import { BarChart3, Play, Square, Trophy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/useApp';
import {
  BenchmarkGameResult,
  analyzeGameWithStockfish,
  quickAccuracyBenchmarkGame,
} from '../services/analysisService';
import { fetchChessComGamesMultiArchive } from '../services/importService';
import { GameMetadata } from '../types/chess';

export const BenchmarkView: React.FC = () => {
  const { refreshAnalyses, setActiveAnalysis } = useApp();
  const navigate = useNavigate();

  const [username, setUsername] = useState('MagnusCarlsen');
  const [targetCount, setTargetCount] = useState<number>(100);
  const [depth, setDepth] = useState<number>(8);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<BenchmarkGameResult[]>([]);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const metrics = useMemo(() => {
    const diffs: number[] = [];
    for (const r of results) {
      if (r.diffWhite !== null) diffs.push(Math.abs(r.diffWhite));
      if (r.diffBlack !== null) diffs.push(Math.abs(r.diffBlack));
    }
    const mae = diffs.length
      ? Number((diffs.reduce((a, b) => a + b, 0) / diffs.length).toFixed(2))
      : null;
    const within5 = diffs.length
      ? Math.round((diffs.filter((d) => d <= 5).length / diffs.length) * 100)
      : null;
    return { mae, within5, sampleSides: diffs.length };
  }, [results]);

  const handleStartBenchmark = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResults([]);
    setRunning(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      setStatus(`Fetching up to ${targetCount} public games with reference accuracy for ${username}...`);
      const games = await fetchChessComGamesMultiArchive(
        username,
        targetCount,
        true,
        (loaded, url) => {
          setStatus(`Scanning Chess.com archives (${loaded}/${targetCount} found)... ${url.split('/').slice(-2).join('/')}`);
        },
      );

      if (games.length === 0) {
        setError('No public games with official Chess.com accuracies found for this user.');
        return;
      }

      for (let i = 0; i < games.length; i++) {
        if (ctrl.signal.aborted) break;
        const g = games[i];
        setStatus(`Benchmarking game ${i + 1}/${games.length}: ${g.white} vs ${g.black}...`);
        const res = await quickAccuracyBenchmarkGame(g, depth, ctrl.signal);
        setResults((prev) => [...prev, res]);
      }
      setStatus(`Completed ${games.length} Chess.com games at Depth ${depth}.`);
    } catch (err) {
      if (!ctrl.signal.aborted) {
        setError(err instanceof Error ? err.message : 'Benchmark failed.');
      }
    } finally {
      setRunning(false);
    }
  };

  const handleOpenFullReview = async (game: GameMetadata) => {
    setReviewingId(game.id);
    try {
      const full = await analyzeGameWithStockfish(game, 11);
      await refreshAnalyses();
      setActiveAnalysis(full);
      navigate('/analyze');
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">
          MoveGrades Accuracy Benchmark (100–200 Games)
        </h1>
        <p className="text-xs text-slate-400">
          Compare MoveGrades Accuracy (weighted Expected Points formula:{' '}
          <code className="font-mono text-gold">102 * exp(-0.082 * loss%) - 2</code> blended with a
          power mean) against public{' '}
          <code className="font-mono text-gold">accuracies</code> reported on Chess.com games.
          Scores are independent estimates.
        </p>
      </div>

      <form
        onSubmit={handleStartBenchmark}
        className="grid gap-3 rounded-2xl border border-borderSubtle bg-surface p-5 sm:grid-cols-4"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-400">
            Chess.com Username
          </label>
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-400">Games Target</label>
          <select
            value={targetCount}
            onChange={(e) => setTargetCount(Number(e.target.value))}
            className="w-full rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-white"
          >
            <option value={25}>25 Games (Quick)</option>
            <option value={100}>100 Games</option>
            <option value={150}>150 Games</option>
            <option value={200}>200 Games</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-400">
            Benchmark Depth
          </label>
          <select
            value={depth}
            onChange={(e) => setDepth(Number(e.target.value))}
            className="w-full rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-white"
          >
            <option value={6}>Depth 6 (Ultra Fast)</option>
            <option value={8}>Depth 8 (Balanced)</option>
            <option value={10}>Depth 10 (High Precision)</option>
          </select>
        </div>
        <div className="flex items-end gap-2">
          {!running ? (
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold py-2.5 text-xs font-bold text-slate-950 hover:bg-yellow-300"
            >
              <Play className="h-4 w-4" />
              Run Benchmark
            </button>
          ) : (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blunder py-2.5 text-xs font-bold text-white"
            >
              <Square className="h-3.5 w-3.5" />
              Stop
            </button>
          )}
        </div>
      </form>

      {status && (
        <div className="rounded-xl border border-borderSubtle bg-surface px-4 py-3 text-xs text-slate-300">
          {status}
        </div>
      )}
      {error && <p className="text-xs font-semibold text-blunder">{error}</p>}

      {results.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-borderSubtle bg-surface p-4">
              <div className="text-xs text-slate-400">Games Tested</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-white">
                {results.length}
              </div>
            </div>
            <div className="rounded-2xl border border-borderSubtle bg-surface p-4">
              <div className="text-xs text-slate-400">Player Sides Compared</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-gold">
                {metrics.sampleSides}
              </div>
            </div>
            <div className="rounded-2xl border border-borderSubtle bg-surface p-4">
              <div className="text-xs text-slate-400">Mean Abs Error (MAE)</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-best">
                {metrics.mae !== null ? `±${metrics.mae}%` : '-'}
              </div>
            </div>
            <div className="rounded-2xl border border-borderSubtle bg-surface p-4">
              <div className="text-xs text-slate-400">Within ±5% of Chess.com</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-brilliant">
                {metrics.within5 !== null ? `${metrics.within5}%` : '-'}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-borderSubtle bg-surface p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
              <BarChart3 className="h-4 w-4 text-gold" />
              Side-by-Side Comparison (MoveGrades Accuracy vs Public Reference)
            </div>
            <table className="w-full text-left text-[11px] sm:text-xs">
              <thead className="border-b border-borderSubtle text-slate-400">
                <tr>
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Match</th>
                  <th className="py-2 pr-2 text-right">Chess.com</th>
                  <th className="py-2 pr-2 text-right">MoveGrades</th>
                  <th className="py-2 pr-2 text-right">Δ</th>
                  <th className="py-2 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle">
                {results.map((r, i) => (
                  <tr key={r.game.id}>
                    <td className="py-2 pr-3 font-mono text-slate-500">{i + 1}</td>
                    <td className="py-2 pr-3">
                      <div className="font-bold text-slate-100">
                        {r.game.white} vs {r.game.black}
                      </div>
                      <div className="font-mono text-[11px] text-slate-400">
                        {r.game.result} • {r.plies} plies
                      </div>
                    </td>
                    <td className="py-2 pr-3 text-right font-mono text-slate-200">
                      {r.ccWhite?.toFixed(1) ?? '-'} / {r.ccBlack?.toFixed(1) ?? '-'}
                    </td>
                    <td className="py-2 pr-3 text-right font-mono font-bold text-gold">
                      {r.mgWhite.toFixed(1)} / {r.mgBlack.toFixed(1)}
                    </td>
                    <td className="py-2 pr-3 text-right font-mono text-best">
                      {r.diffWhite !== null ? `${r.diffWhite >= 0 ? '+' : ''}${r.diffWhite}` : '-'} /{' '}
                      {r.diffBlack !== null ? `${r.diffBlack >= 0 ? '+' : ''}${r.diffBlack}` : '-'}
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        disabled={reviewingId !== null}
                        onClick={() => void handleOpenFullReview(r.game)}
                        className="inline-flex items-center gap-1 rounded-lg bg-elevated px-2.5 py-1 text-[11px] font-bold text-gold hover:bg-gold hover:text-slate-950"
                      >
                        <Trophy className="h-3 w-3" />
                        {reviewingId === r.game.id ? 'Grading...' : 'Full Review'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
