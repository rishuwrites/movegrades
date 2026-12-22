import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Archive,
  ArrowRight,
  BarChart3,
  BookOpen,
  Cpu,
  Crown,
  Download,
  Gamepad2,
  Play,
  Shield,
  Smartphone,
  Sparkles,
  Swords,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AdBanner } from '../components/AdBanner';
import { LinkedProfilesCard } from '../components/LinkedProfilesCard';
import { useApp } from '../context/useApp';
import { DEMO_GAMES } from '../data/demoGames';
import { adService } from '../services/adService';
import { DEPTH_PRESETS, analyzeGameWithStockfish } from '../services/analysisService';
import { fetchChessComGamesMultiArchive } from '../services/importService';
import { parsePgnToGameMetadata } from '../services/importService';
import { GameAnalysis, GameMetadata } from '../types/chess';

const SAMPLE_DEMO_PGN = `[Event "MoveGrades Quick Demo"]
[White "Demo White"]
[Black "Demo Black"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Bd2 Bxd2+ 8. Nbxd2 d5 9. exd5 Nxd5 10. Qb3 Nce7 11. O-O O-O 12. Rfe1 c6 13. Ne4 Qb6 14. Nc5 Qxb3 15. Bxb3 b6 16. Nd3 1-0`;

export const HomeView: React.FC = () => {
  const {
    analyses,
    blunderBank,
    brilliantBank,
    nowTs,
    setActiveAnalysis,
    refreshAnalyses,
    preferences,
  } = useApp();
  const navigate = useNavigate();
  const [loadedGames, setLoadedGames] = useState<GameMetadata[]>([]);
  const [loadingMagnus, setLoadingMagnus] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [progressText, setProgressText] = useState('');
  const [demoPgn, setDemoPgn] = useState(SAMPLE_DEMO_PGN);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [demoResult, setDemoResult] = useState<GameAnalysis | null>(null);

  const handleRunLiveDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    setDemoError(null);
    setDemoResult(null);
    if (!demoPgn.trim()) {
      setDemoError('Paste a valid PGN to run the in-browser demo.');
      return;
    }
    let meta: GameMetadata;
    try {
      meta = parsePgnToGameMetadata(demoPgn.trim(), 'demo');
    } catch {
      setDemoError('Could not parse that PGN. Check move syntax and try again.');
      return;
    }
    setAnalyzingId('live-demo');
    setProgressText('Loading Stockfish 19...');
    try {
      const result = await analyzeGameWithStockfish(meta, 8, (p) => {
        setProgressText(`Move ${p.completedPlies}/${p.totalPlies} (${p.currentMoveSan})`);
      });
      await refreshAnalyses();
      setActiveAnalysis(result);
      setDemoResult(result);
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Demo analysis failed.');
    } finally {
      setAnalyzingId(null);
      setProgressText('');
    }
  };

  const dueBlunders = blunderBank.filter((b) => b.nextReviewAt <= nowTs).length;

  const handleLoadMagnus = async () => {
    setLoadingMagnus(true);
    try {
      const games = await fetchChessComGamesMultiArchive('MagnusCarlsen', 10, true);
      setLoadedGames(games);
    } finally {
      setLoadingMagnus(false);
    }
  };

  const startReview = async (game: GameMetadata) => {
    setAnalyzingId(game.id);
    setProgressText('Starting Stockfish 19...');
    try {
      const depth = DEPTH_PRESETS[preferences.defaultDepth].depth;
      const result = await analyzeGameWithStockfish(game, depth, (p) => {
        setProgressText(`Move ${p.completedPlies}/${p.totalPlies} (${p.currentMoveSan})`);
      });
      await refreshAnalyses();
      setActiveAnalysis(result);
      void adService.maybeShowInterstitial(
        preferences.adFreePro,
        preferences.consentStatus,
        'review-complete',
      );
      navigate('/analyze');
    } finally {
      setAnalyzingId(null);
      setProgressText('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-borderSubtle bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-xs font-bold text-gold">
              <Cpu className="h-3.5 w-3.5" />
              100% Offline Stockfish 19 WASM • Zero Paywalls
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              Every Move Graded. <span className="text-gold">Instantly.</span>
            </h1>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              Analyze your Chess.com, Lichess, or PGN games locally on your device. Uncover
              brilliancies, turn blunders into spaced-repetition drills, and export 9:16 review
              cards.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/import"
                className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-bold text-slate-950 shadow-glowGold hover:bg-yellow-300"
              >
                <Download className="h-4 w-4" />
                Import &amp; Grade Game
              </Link>
              {!Capacitor.isNativePlatform() && (
                <Link
                  to="/download"
                  className="inline-flex items-center gap-2 rounded-xl border border-borderSubtle bg-elevated px-4 py-2.5 text-sm font-semibold text-slate-100 hover:border-gold/40"
                >
                  <Smartphone className="h-4 w-4 text-gold" />
                  Get Android App
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-borderSubtle bg-elevated p-4">
              <div className="text-xs font-semibold text-slate-400">Reviewed Games</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-white">
                {analyses.length}
              </div>
            </div>
            <div className="rounded-2xl border border-borderSubtle bg-elevated p-4">
              <div className="text-xs font-semibold text-slate-400">Due Blunders</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-blunder">
                {dueBlunders}
              </div>
            </div>
            <div className="rounded-2xl border border-borderSubtle bg-elevated p-4">
              <div className="text-xs font-semibold text-slate-400">Brilliant Bank</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-brilliant">
                {brilliantBank.length}
              </div>
            </div>
            <div className="rounded-2xl border border-borderSubtle bg-elevated p-4">
              <div className="text-xs font-semibold text-slate-400">Engine</div>
              <div className="mt-1 flex items-center gap-1 font-mono text-sm font-bold text-best">
                <Shield className="h-4 w-4" /> Stockfish 19
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live In-Browser PGN Demo */}
      <section className="rounded-3xl border border-gold/25 bg-surface p-5 sm:p-6">
        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-white sm:text-lg">
              Try It Live — Paste a PGN &amp; Get a Review
            </h2>
            <p className="text-xs text-slate-400">
              Runs Stockfish 19 (depth 8) right in your browser. Zero uploads, zero sign-up needed.
            </p>
          </div>
          <Link to="/how-it-works" className="text-xs font-semibold text-gold hover:underline">
            How scoring works →
          </Link>
        </div>

        <form onSubmit={(e) => void handleRunLiveDemo(e)} className="space-y-3">
          <label htmlFor="home-live-pgn" className="sr-only">
            Paste PGN for live in-browser review
          </label>
          <textarea
            id="home-live-pgn"
            rows={4}
            value={demoPgn}
            onChange={(e) => setDemoPgn(e.target.value)}
            placeholder="1. e4 e5 2. Nf3 Nc6 ..."
            className="w-full rounded-xl border border-borderSubtle bg-elevated p-3 font-mono text-xs text-slate-100 focus:border-gold focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={analyzingId !== null}
              className="inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" />
              {analyzingId === 'live-demo' ? progressText : 'Grade PGN Offline'}
            </button>
            <button
              type="button"
              onClick={() => {
                setDemoPgn(SAMPLE_DEMO_PGN);
                setDemoError(null);
              }}
              className="rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-gold/40"
            >
              Reset Sample Game
            </button>
          </div>
        </form>

        {demoError && <p className="mt-2.5 text-xs font-semibold text-blunder">{demoError}</p>}

        {demoResult && (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-best/30 bg-elevated p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1 text-xs">
              <div className="font-bold text-white">
                {demoResult.game.white} vs {demoResult.game.black} ({demoResult.game.result})
              </div>
              <div className="flex flex-wrap gap-3 font-mono text-[11px] text-slate-300">
                <span>
                  White: <strong className="text-best">{demoResult.summary.whiteAccuracy.toFixed(1)}%</strong>{' '}
                  (Est. {demoResult.summary.whiteEstimatedElo})
                </span>
                <span>
                  Black: <strong className="text-gold">{demoResult.summary.blackAccuracy.toFixed(1)}%</strong>{' '}
                  (Est. {demoResult.summary.blackEstimatedElo})
                </span>
                <span>Plies: {demoResult.moves.length}</span>
              </div>
            </div>
            <Link
              to="/analyze"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-best px-4 py-2 text-xs font-bold text-slate-950 hover:opacity-90"
            >
              Open Full Review <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </section>

      {/* MagnusCarlsen Chess.com Showcase & 100-Game CAPS2 Benchmark */}
      <section className="flex flex-col gap-4 rounded-2xl border border-gold/30 bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
            <Crown className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">
              MagnusCarlsen • Live MoveGrades Accuracy Comparison
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Load public games or benchmark 100–200 games to compare MoveGrades Accuracy estimates
              against publicly reported game accuracy scores.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loadingMagnus}
            onClick={() => void handleLoadMagnus()}
            className="rounded-xl bg-gold px-4 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-60"
          >
            {loadingMagnus ? 'Loading...' : 'Load MagnusCarlsen'}
          </button>
          <Link
            to="/benchmark"
            className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-4 py-2 text-xs font-bold text-slate-100 hover:border-gold/40"
          >
            <BarChart3 className="h-4 w-4 text-gold" />
            100–200 Game Benchmark
          </Link>
        </div>
      </section>

      {/* Linked Profiles & One-Tap Latest Games */}
      <LinkedProfilesCard onGamesLoaded={setLoadedGames} />

      {loadedGames.length > 0 && (
        <section className="rounded-2xl border border-gold/30 bg-surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Latest Games from Your Linked Profiles</h2>
            <span className="text-xs text-slate-400">{loadedGames.length} loaded</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {loadedGames.slice(0, 6).map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between rounded-xl border border-borderSubtle bg-elevated p-3"
              >
                <div className="min-w-0 pr-3">
                  <div className="truncate text-sm font-bold text-slate-100">
                    {g.white} vs {g.black}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 font-mono text-xs text-slate-400">
                    <span>{g.result}</span>
                    <span>•</span>
                    <span className="capitalize">{g.source}</span>
                    {g.timeControl && <span>• {g.timeControl}</span>}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={analyzingId !== null}
                  onClick={() => void startReview(g)}
                  className="shrink-0 rounded-xl bg-gold px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-50"
                >
                  {analyzingId === g.id ? progressText : 'Review'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Offline Demo Games */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Instant Offline Demo Games</h2>
            <p className="text-xs text-slate-400">
              Bundled locally — analyze right now with zero internet connection
            </p>
          </div>
          <Link to="/import" className="text-xs font-bold text-gold hover:underline">
            All import options →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {DEMO_GAMES.map((game) => (
            <div
              key={game.id}
              className="flex flex-col justify-between rounded-2xl border border-borderSubtle bg-surface p-5 transition-colors hover:border-gold/40"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-mono font-bold text-gold">{game.eco}</span>
                  <span className="rounded-md bg-elevated px-2 py-0.5 font-mono text-[11px] font-bold text-slate-200">
                    {game.result}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-bold text-white">
                  {game.white} vs {game.black}
                </h3>
                <p className="mt-1 text-xs text-slate-400">{game.openingName}</p>
              </div>

              <button
                type="button"
                disabled={analyzingId !== null}
                onClick={() => void startReview(game)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-elevated py-2.5 text-xs font-bold text-gold hover:bg-gold hover:text-slate-950 disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" />
                {analyzingId === game.id ? progressText : 'Analyze Offline Now'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Analyzed Archive + Feature Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-borderSubtle bg-surface p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Recent Game Reviews</h2>
            <Link to="/analyze" className="text-xs font-semibold text-gold hover:underline">
              Open Studio
            </Link>
          </div>
          {analyses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-borderSubtle p-6 text-center text-xs text-slate-400">
              No analyzed games saved yet. Click any Offline Demo Game above or import a PGN to get
              started!
            </div>
          ) : (
            <div className="space-y-2.5">
              {analyses.slice(0, 5).map((a) => (
                <button
                  key={a.game.id}
                  type="button"
                  onClick={() => {
                    setActiveAnalysis(a);
                    navigate('/analyze');
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-borderSubtle bg-elevated p-3 text-left hover:border-gold/40"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-white">
                      {a.game.white} vs {a.game.black}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      {a.game.openingName || 'Chess Game'} • Depth {a.depth}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 pl-3">
                    <div className="text-right font-mono text-xs">
                      <div className="text-best">{a.summary.whiteAccuracy.toFixed(1)}% W</div>
                      <div className="text-slate-300">{a.summary.blackAccuracy.toFixed(1)}% B</div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="grid gap-3">
          <Link
            to="/mistakes"
            className="flex items-center justify-between rounded-2xl border border-borderSubtle bg-surface p-4 hover:border-gold/40"
          >
            <div className="flex items-center gap-3">
              <Archive className="h-5 w-5 text-blunder" />
              <div>
                <div className="text-sm font-bold text-white">My Blunder Bank</div>
                <div className="text-xs text-slate-400">SM-2 Spaced Repetition Drills</div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>
          <Link
            to="/brilliants"
            className="flex items-center justify-between rounded-2xl border border-borderSubtle bg-surface p-4 hover:border-brilliant/40"
          >
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-brilliant" />
              <div>
                <div className="text-sm font-bold text-white">Brilliant Bank (!! &amp; !)</div>
                <div className="text-xs text-slate-400">Replay sacrifices &amp; great moves</div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>
          <Link
            to="/openings"
            className="flex items-center justify-between rounded-2xl border border-borderSubtle bg-surface p-4 hover:border-gold/40"
          >
            <div className="flex items-center gap-3">
              <BookOpen className="h-5 w-5 text-brilliant" />
              <div>
                <div className="text-sm font-bold text-white">Openings &amp; Stats</div>
                <div className="text-xs text-slate-400">300+ ECO Explorer &amp; Win Rates</div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>
          <Link
            to="/play"
            className="flex items-center justify-between rounded-2xl border border-borderSubtle bg-surface p-4 hover:border-gold/40"
          >
            <div className="flex items-center gap-3">
              <Swords className="h-5 w-5 text-best" />
              <div>
                <div className="text-sm font-bold text-white">Play vs Stockfish 19</div>
                <div className="text-xs text-slate-400">Skill 0–20 + Pass &amp; Play</div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>
          <Link
            to="/domination"
            className="flex items-center justify-between rounded-2xl border border-borderSubtle bg-surface p-4 hover:border-gold/40"
          >
            <div className="flex items-center gap-3">
              <Gamepad2 className="h-5 w-5 text-gold" />
              <div>
                <div className="text-sm font-bold text-white">Board Domination Arcade</div>
                <div className="text-xs text-slate-400">Guard all 64 squares offline</div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>
        </section>
      </div>

      <AdBanner placement="home" />
    </div>
  );
};
