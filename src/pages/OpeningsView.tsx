import React, { useMemo, useState } from 'react';
import { BookOpen, Search, Trophy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ChessBoard } from '../components/ChessBoard';
import { useApp } from '../context/useApp';
import { analyzeGameWithStockfish } from '../services/analysisService';
import { parsePgnToGameMetadata } from '../services/importService';
import { openingService } from '../services/openingService';
import { OpeningEntry } from '../types/chess';

export const OpeningsView: React.FC = () => {
  const { analyses, preferences, linkedProfiles, refreshAnalyses, setActiveAnalysis } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedOpening, setSelectedOpening] = useState<OpeningEntry>(
    () => openingService.getAllOpenings()[0],
  );
  const [analyzing, setAnalyzing] = useState(false);

  const stats = useMemo(
    () =>
      openingService.computeOpeningStats(
        analyses,
        linkedProfiles.chessComUsername || linkedProfiles.lichessUsername,
      ),
    [analyses, linkedProfiles],
  );

  const filteredOpenings = useMemo(() => openingService.searchOpenings(query), [query]);

  const handleAnalyzeLine = async () => {
    setAnalyzing(true);
    try {
      const meta = parsePgnToGameMetadata(selectedOpening.pgn, 'pgn', {
        white: 'Theory Line',
        black: selectedOpening.name,
        eco: selectedOpening.eco,
        openingName: selectedOpening.name,
      });
      const res = await analyzeGameWithStockfish(meta, 11);
      await refreshAnalyses();
      setActiveAnalysis(res);
      navigate('/analyze');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Openings &amp; Stats Dashboard</h1>
        <p className="text-xs text-slate-400">
          Your opening win rates &amp; accuracy plus a 100% offline verified ECO explorer (
          {openingService.getAllOpenings().length} lines)
        </p>
      </div>

      {/* Personal Opening Stats */}
      <section className="rounded-2xl border border-borderSubtle bg-surface p-5">
        <div className="mb-3 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-gold" />
          <h2 className="text-base font-bold text-white">Your Opening Performance</h2>
        </div>
        {stats.length === 0 ? (
          <p className="text-xs text-slate-400">
            Analyze games to track win rate, average accuracy, and best/worst openings.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-borderSubtle text-slate-400">
                <tr>
                  <th className="py-2 pr-3">ECO</th>
                  <th className="py-2 pr-3">Opening</th>
                  <th className="py-2 pr-3 text-right">Games</th>
                  <th className="py-2 pr-3 text-right">Win %</th>
                  <th className="py-2 text-right">Avg Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle">
                {stats.map((s) => (
                  <tr key={`${s.eco}-${s.name}`}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-gold">{s.eco}</td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-100">{s.name}</td>
                    <td className="py-2.5 pr-3 text-right font-mono">{s.games}</td>
                    <td className="py-2.5 pr-3 text-right font-mono text-best">{s.winRate}%</td>
                    <td className="py-2.5 text-right font-mono text-brilliant">
                      {s.avgAccuracy}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ECO Explorer */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5 lg:col-span-7">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-gold" />
            <h2 className="text-base font-bold text-white">Local ECO Opening Explorer</h2>
          </div>

          <div className="relative">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by ECO (B90), name (Sicilian Najdorf), or moves (e4 c5)..."
              className="w-full rounded-xl border border-borderSubtle bg-elevated py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-gold focus:outline-none"
            />
          </div>

          <div className="max-h-[460px] space-y-1.5 overflow-y-auto pr-1">
            {filteredOpenings.slice(0, 120).map((o) => (
              <button
                key={`${o.eco}-${o.name}-${o.moves}`}
                type="button"
                onClick={() => setSelectedOpening(o)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                  selectedOpening.fen === o.fen && selectedOpening.name === o.name
                    ? 'border-gold bg-gold/12'
                    : 'border-transparent bg-elevated hover:border-borderSubtle'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-gold">{o.eco}</span>
                    <span className="truncate text-sm font-bold text-white">{o.name}</span>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">{o.moves}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-borderSubtle bg-surface p-5 lg:col-span-5">
          {selectedOpening && (
            <>
              <div>
                <span className="font-mono text-xs font-bold text-gold">{selectedOpening.eco}</span>
                <h3 className="text-lg font-extrabold text-white">{selectedOpening.name}</h3>
                <p className="mt-1 font-mono text-xs text-slate-400">{selectedOpening.moves}</p>
              </div>
              <ChessBoard
                fen={selectedOpening.fen}
                themeId={preferences.boardTheme}
                sizeClass="w-full max-w-[380px] mx-auto"
              />
              <button
                type="button"
                disabled={analyzing}
                onClick={() => void handleAnalyzeLine()}
                className="w-full rounded-xl bg-gold py-2.5 text-xs font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-60"
              >
                {analyzing ? 'Analyzing Opening Line...' : 'Review This Opening in Studio'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
