import React, { useState } from 'react';
import {
  BarChart3,
  Cpu,
  Download,
  FileUp,
  Globe,
  Link2,
  Play,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AdBanner } from '../components/AdBanner';
import { LinkedProfilesCard } from '../components/LinkedProfilesCard';
import { useApp } from '../context/useApp';
import { DEMO_GAMES } from '../data/demoGames';
import { adService } from '../services/adService';
import { DEPTH_PRESETS, analyzeGameWithStockfish } from '../services/analysisService';
import {
  fetchChessComGameByUrl,
  fetchChessComGames,
  fetchLichessGameByUrl,
  fetchLichessGames,
  parseFenToGameMetadata,
  parsePgnToGameMetadata,
} from '../services/importService';
import { DepthPreset, GameMetadata } from '../types/chess';

type ImportTab = 'chesscom' | 'lichess' | 'manual' | 'demos';

export const ImportView: React.FC = () => {
  const {
    preferences,
    updatePreferences,
    unlockProDepthForHours,
    nowTs,
    linkedProfiles,
    refreshAnalyses,
    setActiveAnalysis,
  } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<ImportTab>('chesscom');
  const [depthPreset, setDepthPreset] = useState<DepthPreset>(preferences.defaultDepth);

  // Chess.com state
  const now = new Date();
  const [ccUser, setCcUser] = useState(linkedProfiles.chessComUsername || '');
  const [ccYear, setCcYear] = useState(now.getFullYear());
  const [ccMonth, setCcMonth] = useState(now.getMonth() + 1);
  const [ccTimeClass, setCcTimeClass] = useState<'all' | 'bullet' | 'blitz' | 'rapid' | 'daily'>(
    'all',
  );
  const [ccGameUrl, setCcGameUrl] = useState('');

  // Lichess state
  const [liUser, setLiUser] = useState(linkedProfiles.lichessUsername || '');
  const [liPerf, setLiPerf] = useState<'all' | 'bullet' | 'blitz' | 'rapid' | 'classical'>('all');
  const [liRated, setLiRated] = useState<'all' | 'true' | 'false'>('all');
  const [liGameUrl, setLiGameUrl] = useState('');

  // Manual state
  const [pgnInput, setPgnInput] = useState('');
  const [fenInput, setFenInput] = useState('');

  // Results & Progress
  const [fetchedGames, setFetchedGames] = useState<GameMetadata[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [progressText, setProgressText] = useState('');

  const proUnlocked =
    preferences.adFreePro || preferences.proDepthUnlockedUntil > nowTs;

  const handleSelectDepth = async (preset: DepthPreset) => {
    if (preset === 'pro' && !proUnlocked) {
      const ok = await adService.showRewardedAd(preferences.consentStatus);
      if (ok) {
        unlockProDepthForHours(2);
        setDepthPreset('pro');
      }
      return;
    }
    setDepthPreset(preset);
    updatePreferences({ defaultDepth: preset });
  };

  const runAnalysis = async (game: GameMetadata) => {
    setError(null);
    setAnalyzingId(game.id);
    setProgressText('Initializing Stockfish 19...');
    try {
      const depth = DEPTH_PRESETS[depthPreset].depth;
      const result = await analyzeGameWithStockfish(game, depth, (p) => {
        setProgressText(`Ply ${p.completedPlies}/${p.totalPlies} • ${p.currentMoveSan}`);
      });
      await refreshAnalyses();
      setActiveAnalysis(result);
      void adService.maybeShowInterstitial(
        preferences.adFreePro,
        preferences.consentStatus,
        'review-complete',
      );
      navigate('/analyze');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Game analysis failed.');
    } finally {
      setAnalyzingId(null);
      setProgressText('');
    }
  };

  const handleFetchChessCom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoadingList(true);
    try {
      const games = await fetchChessComGames({
        username: ccUser,
        year: ccYear,
        month: ccMonth,
        timeClass: ccTimeClass,
      });
      setFetchedGames(games);
      if (games.length === 0) setError('No standard games matched that month/filter.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Chess.com fetch failed.');
    } finally {
      setLoadingList(false);
    }
  };

  const handleChessComUrl = async () => {
    if (!ccGameUrl.trim()) return;
    setError(null);
    setLoadingList(true);
    try {
      const game = await fetchChessComGameByUrl(ccGameUrl);
      await runAnalysis(game);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load Chess.com game URL.');
    } finally {
      setLoadingList(false);
    }
  };

  const handleFetchLichess = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoadingList(true);
    try {
      const games = await fetchLichessGames({
        username: liUser,
        perfType: liPerf,
        rated: liRated,
        max: 25,
      });
      setFetchedGames(games);
      if (games.length === 0) setError('No Lichess games matched that filter.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lichess fetch failed.');
    } finally {
      setLoadingList(false);
    }
  };

  const handleLichessUrl = async () => {
    if (!liGameUrl.trim()) return;
    setError(null);
    setLoadingList(true);
    try {
      const game = await fetchLichessGameByUrl(liGameUrl);
      await runAnalysis(game);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load Lichess game URL.');
    } finally {
      setLoadingList(false);
    }
  };

  const handleManualPgn = async () => {
    if (!pgnInput.trim()) return;
    setError(null);
    try {
      const game = parsePgnToGameMetadata(pgnInput, 'pgn');
      await runAnalysis(game);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid PGN text.');
    }
  };

  const handleManualFen = async () => {
    if (!fenInput.trim()) return;
    setError(null);
    try {
      const game = parseFenToGameMetadata(fenInput);
      await runAnalysis(game);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid FEN string.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);
    const parsed: GameMetadata[] = [];
    for (const file of Array.from(files)) {
      const text = await file.text();
      const chunks = text
        .split(/\n\s*\n(?=\[Event\s)/g)
        .map((c) => c.trim())
        .filter(Boolean);
      for (const chunk of chunks) {
        try {
          parsed.push(parsePgnToGameMetadata(chunk, 'pgn'));
        } catch {
          // Skip invalid chunk
        }
      }
    }
    if (parsed.length === 1) {
      await runAnalysis(parsed[0]);
    } else if (parsed.length > 1) {
      setFetchedGames(parsed);
    } else {
      setError('No valid PGN games found in uploaded file(s).');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Universal Game Import</h1>
          <p className="text-xs text-slate-400">
            Import from Chess.com, Lichess, PGN/FEN, or launch bundled offline demos
          </p>
        </div>
      </div>

      {/* Depth Selector */}
      <section className="rounded-2xl border border-borderSubtle bg-surface p-4">
        <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
          <Cpu className="h-4 w-4 text-gold" />
          Review Depth Selector
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {(['fast', 'deep', 'pro'] as DepthPreset[]).map((preset) => {
            const info = DEPTH_PRESETS[preset];
            const active = depthPreset === preset;
            const locked = preset === 'pro' && !proUnlocked;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => void handleSelectDepth(preset)}
                className={`flex flex-col rounded-xl border p-3 text-left transition-all ${
                  active
                    ? 'border-gold bg-gold/12'
                    : 'border-borderSubtle bg-elevated hover:border-slate-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">{info.label}</span>
                  {locked && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold/20 px-2 py-0.5 text-[10px] font-bold text-gold">
                      <Sparkles className="h-3 w-3" /> Unlock Ad
                    </span>
                  )}
                </div>
                <span className="mt-1 text-xs text-slate-400">
                  {locked ? 'Watch short ad to unlock Depth 18 (or toggle Ad-Free Pro)' : info.desc}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <LinkedProfilesCard onGamesLoaded={setFetchedGames} compact />

      {/* Source Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['chesscom', 'Chess.com API', Globe],
            ['lichess', 'Lichess API & URL', Link2],
            ['manual', 'Paste PGN / FEN / File', Upload],
            ['demos', '3 Offline Demos', Play],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              tab === id
                ? 'bg-gold text-slate-950'
                : 'border border-borderSubtle bg-surface text-slate-300 hover:bg-elevated'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <section className="rounded-2xl border border-borderSubtle bg-surface p-5">
        {tab === 'chesscom' && (
          <div className="space-y-5">
            <form onSubmit={handleFetchChessCom} className="grid gap-3 sm:grid-cols-5">
              <div className="sm:col-span-2">
                <label
                  htmlFor="import-cc-username"
                  className="mb-1 block text-xs font-semibold text-slate-400"
                >
                  Username
                </label>
                <input
                  id="import-cc-username"
                  type="text"
                  required
                  value={ccUser}
                  onChange={(e) => setCcUser(e.target.value)}
                  placeholder="e.g. hikaru"
                  className="w-full rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-white focus:border-gold focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="import-cc-year"
                  className="mb-1 block text-xs font-semibold text-slate-400"
                >
                  Year
                </label>
                <input
                  id="import-cc-year"
                  type="number"
                  value={ccYear}
                  onChange={(e) => setCcYear(Number(e.target.value))}
                  className="w-full rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="import-cc-month"
                  className="mb-1 block text-xs font-semibold text-slate-400"
                >
                  Month
                </label>
                <select
                  id="import-cc-month"
                  value={ccMonth}
                  onChange={(e) => setCcMonth(Number(e.target.value))}
                  className="w-full rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-white"
                >
                  {Array.from({ length: 12 }).map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {String(i + 1).padStart(2, '0')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="import-cc-time-class"
                  className="mb-1 block text-xs font-semibold text-slate-400"
                >
                  Time Control
                </label>
                <select
                  id="import-cc-time-class"
                  value={ccTimeClass}
                  onChange={(e) => setCcTimeClass(e.target.value as typeof ccTimeClass)}
                  className="w-full rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-white"
                >
                  <option value="all">All</option>
                  <option value="bullet">Bullet</option>
                  <option value="blitz">Blitz</option>
                  <option value="rapid">Rapid</option>
                  <option value="daily">Daily</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:col-span-5">
                <button
                  type="submit"
                  disabled={loadingList}
                  className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  {loadingList ? 'Fetching Chess.com...' : 'Fetch Chess.com Games'}
                </button>
                <button
                  type="button"
                  onClick={() => setCcUser('MagnusCarlsen')}
                  className="rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2.5 text-xs font-bold text-gold hover:border-gold/40"
                >
                  Preset: MagnusCarlsen
                </button>
                <Link
                  to="/benchmark"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:border-gold/40"
                >
                  <BarChart3 className="h-3.5 w-3.5 text-gold" />
                  100–200 Game Benchmark
                </Link>
              </div>
            </form>

            <div className="border-t border-borderSubtle pt-4">
              <label
                htmlFor="import-cc-game-url"
                className="mb-1.5 block text-xs font-semibold text-slate-400"
              >
                Or Paste Any Chess.com Game URL / Live ID
              </label>
              <div className="flex gap-2">
                <input
                  id="import-cc-game-url"
                  type="text"
                  value={ccGameUrl}
                  onChange={(e) => setCcGameUrl(e.target.value)}
                  placeholder="https://www.chess.com/game/live/123456789"
                  className="flex-1 rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-white"
                />
                <button
                  type="button"
                  disabled={loadingList || analyzingId !== null}
                  onClick={() => void handleChessComUrl()}
                  className="rounded-xl bg-elevated px-4 py-2 text-xs font-bold text-gold hover:bg-gold hover:text-slate-950"
                >
                  Load &amp; Grade
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'lichess' && (
          <div className="space-y-5">
            <form onSubmit={handleFetchLichess} className="grid gap-3 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="import-li-username"
                  className="mb-1 block text-xs font-semibold text-slate-400"
                >
                  Lichess Username
                </label>
                <input
                  id="import-li-username"
                  type="text"
                  required
                  value={liUser}
                  onChange={(e) => setLiUser(e.target.value)}
                  placeholder="e.g. DrNykterstein"
                  className="w-full rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="import-li-speed"
                  className="mb-1 block text-xs font-semibold text-slate-400"
                >
                  Speed
                </label>
                <select
                  id="import-li-speed"
                  value={liPerf}
                  onChange={(e) => setLiPerf(e.target.value as typeof liPerf)}
                  className="w-full rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-white"
                >
                  <option value="all">All</option>
                  <option value="bullet">Bullet</option>
                  <option value="blitz">Blitz</option>
                  <option value="rapid">Rapid</option>
                  <option value="classical">Classical</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="import-li-rated"
                  className="mb-1 block text-xs font-semibold text-slate-400"
                >
                  Rated
                </label>
                <select
                  id="import-li-rated"
                  value={liRated}
                  onChange={(e) => setLiRated(e.target.value as typeof liRated)}
                  className="w-full rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-white"
                >
                  <option value="all">All</option>
                  <option value="true">Rated Only</option>
                  <option value="false">Casual Only</option>
                </select>
              </div>
              <div className="sm:col-span-4">
                <button
                  type="submit"
                  disabled={loadingList}
                  className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-xs font-bold text-slate-950"
                >
                  <Download className="h-4 w-4" />
                  {loadingList ? 'Streaming NDJSON...' : 'Fetch Lichess Games'}
                </button>
              </div>
            </form>

            <div className="border-t border-borderSubtle pt-4">
              <label
                htmlFor="import-li-game-url"
                className="mb-1.5 block text-xs font-semibold text-slate-400"
              >
                Or Paste Any Lichess Game URL / ID
              </label>
              <div className="flex gap-2">
                <input
                  id="import-li-game-url"
                  type="text"
                  value={liGameUrl}
                  onChange={(e) => setLiGameUrl(e.target.value)}
                  placeholder="https://lichess.org/abcdefgh"
                  className="flex-1 rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-sm text-white"
                />
                <button
                  type="button"
                  disabled={loadingList || analyzingId !== null}
                  onClick={() => void handleLichessUrl()}
                  className="rounded-xl bg-elevated px-4 py-2 text-xs font-bold text-gold hover:bg-gold hover:text-slate-950"
                >
                  Load &amp; Grade
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'manual' && (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <label htmlFor="import-manual-pgn" className="block text-xs font-bold text-slate-300">
                Paste PGN
              </label>
              <textarea
                id="import-manual-pgn"
                rows={7}
                value={pgnInput}
                onChange={(e) => setPgnInput(e.target.value)}
                placeholder={'[White "Player 1"]\n[Black "Player 2"]\n\n1. e4 e5 2. Nf3 Nc6 ...'}
                className="w-full rounded-xl border border-borderSubtle bg-elevated p-3 font-mono text-xs text-slate-100 focus:border-gold focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!pgnInput.trim() || analyzingId !== null}
                  onClick={() => void handleManualPgn()}
                  className="rounded-xl bg-gold px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-50"
                >
                  {analyzingId ? progressText : 'Analyze PGN'}
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-gold/40">
                  <FileUp className="h-4 w-4 text-gold" />
                  Upload .pgn File(s)
                  <input
                    type="file"
                    accept=".pgn,.txt"
                    multiple
                    onChange={(e) => void handleFileUpload(e)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-3">
              <label htmlFor="import-manual-fen" className="block text-xs font-bold text-slate-300">
                Or Paste FEN Position
              </label>
              <input
                id="import-manual-fen"
                type="text"
                value={fenInput}
                onChange={(e) => setFenInput(e.target.value)}
                placeholder="rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
                className="w-full rounded-xl border border-borderSubtle bg-elevated px-3 py-2.5 font-mono text-xs text-slate-100 focus:border-gold focus:outline-none"
              />
              <button
                type="button"
                disabled={!fenInput.trim() || analyzingId !== null}
                onClick={() => void handleManualFen()}
                className="rounded-xl border border-borderSubtle bg-elevated px-4 py-2 text-xs font-bold text-gold hover:bg-gold hover:text-slate-950 disabled:opacity-50"
              >
                Load FEN in Studio
              </button>
            </div>
          </div>
        )}

        {tab === 'demos' && (
          <div className="grid gap-4 md:grid-cols-3">
            {DEMO_GAMES.map((g) => (
              <div
                key={g.id}
                className="flex flex-col justify-between rounded-xl border border-borderSubtle bg-elevated p-4"
              >
                <div>
                  <span className="font-mono text-xs font-bold text-gold">{g.eco}</span>
                  <h2 className="mt-1 text-sm font-bold text-white">
                    {g.white} vs {g.black}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">{g.openingName}</p>
                </div>
                <button
                  type="button"
                  disabled={analyzingId !== null}
                  onClick={() => void runAnalysis(g)}
                  className="mt-4 rounded-xl bg-gold py-2 text-xs font-bold text-slate-950 disabled:opacity-50"
                >
                  {analyzingId === g.id ? progressText : 'Analyze Offline'}
                </button>
              </div>
            ))}
          </div>
        )}

        {error && <p className="mt-4 text-xs font-semibold text-blunder">{error}</p>}
      </section>

      {/* Fetched Games List */}
      {fetchedGames.length > 0 && (
        <section className="rounded-2xl border border-borderSubtle bg-surface p-5">
          <h2 className="mb-3 text-base font-bold text-white">
            Imported Games ({fetchedGames.length})
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {fetchedGames.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between rounded-xl border border-borderSubtle bg-elevated p-3.5"
              >
                <div className="min-w-0 pr-3">
                  <div className="truncate text-sm font-bold text-white">
                    {g.white} ({g.whiteElo ?? '?'}) vs {g.black} ({g.blackElo ?? '?'})
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-slate-400">
                    {g.result} • {g.openingName || g.timeControl || g.source}
                    {g.officialAccuracies?.white !== undefined && (
                      <span className="ml-2 text-best">
                        • Chess.com CAPS: {g.officialAccuracies.white.toFixed(1)}% /{' '}
                        {g.officialAccuracies.black?.toFixed(1) ?? '-'}%
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={analyzingId !== null}
                  onClick={() => void runAnalysis(g)}
                  className="shrink-0 rounded-xl bg-gold px-3.5 py-2 text-xs font-bold text-slate-950 disabled:opacity-50"
                >
                  {analyzingId === g.id ? progressText : 'Grade'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <AdBanner placement="import" />
    </div>
  );
};
