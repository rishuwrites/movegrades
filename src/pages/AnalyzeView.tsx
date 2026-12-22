import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowLeftRight,
  Award,
  CheckCircle2,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FastForward,
  FileText,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  Play,
  Printer,
  RotateCcw,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdBanner } from '../components/AdBanner';
import { BoardArrow, ChessBoard } from '../components/ChessBoard';
import { EvalBar } from '../components/EvalBar';
import { EvalGraph } from '../components/EvalGraph';
import { CLASSIFICATION_META, CLASSIFICATION_ORDER } from '../config/themes';
import { useApp } from '../context/useApp';
import { DEMO_GAMES } from '../data/demoGames';
import { analyzeGameWithStockfish } from '../services/analysisService';
import {
  buildAnnotatedPgn,
  buildMarkdownReport,
  downloadTextFile,
  generateShareCardPng,
} from '../services/exportService';
import { SoundCue, soundService } from '../services/soundService';
import { formatEvalLabel } from '../services/stockfishService';
import { AnalyzedMove } from '../types/chess';

type StudioTab = 'summary' | 'moves' | 'lines' | 'retry';

function phaseLetterGrade(acc: number | null): { letter: string; colorClass: string } {
  if (acc === null) return { letter: '-', colorClass: 'text-slate-400' };
  if (acc >= 92) return { letter: 'A+', colorClass: 'text-[#48DBFB]' };
  if (acc >= 84) return { letter: 'A', colorClass: 'text-best' };
  if (acc >= 74) return { letter: 'B', colorClass: 'text-gold' };
  if (acc >= 62) return { letter: 'C', colorClass: 'text-mistake' };
  return { letter: 'D', colorClass: 'text-blunder' };
}

function isKeyMoment(m: AnalyzedMove): boolean {
  return (
    m.classification === 'brilliant' ||
    m.classification === 'great' ||
    m.classification === 'mistake' ||
    m.classification === 'miss' ||
    m.classification === 'blunder'
  );
}

export const AnalyzeView: React.FC = () => {
  const { analyses, activeAnalysis, setActiveAnalysis, refreshAnalyses, preferences } = useApp();
  const [loadingDemo, setLoadingDemo] = useState(false);

  const analysis = activeAnalysis ?? analyses[0] ?? null;

  const handleQuickAnalyzeDemo = async () => {
    setLoadingDemo(true);
    try {
      const res = await analyzeGameWithStockfish(DEMO_GAMES[0], 11);
      await refreshAnalyses();
      setActiveAnalysis(res);
    } finally {
      setLoadingDemo(false);
    }
  };

  if (!analysis) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-borderSubtle bg-surface p-8 text-center">
        <Target className="mx-auto mb-3 h-12 w-12 text-gold" />
        <h1 className="text-xl font-extrabold text-white">No Game Loaded in Studio</h1>
        <p className="mt-2 text-sm text-slate-400">
          Import a game from Chess.com, Lichess, or PGN — or analyze Paul Morphy’s Opera Game offline
          in one tap.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            disabled={loadingDemo}
            onClick={() => void handleQuickAnalyzeDemo()}
            className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-bold text-slate-950"
          >
            <Play className="h-4 w-4" />
            {loadingDemo ? 'Analyzing Opera Game...' : 'Analyze Demo Game Offline'}
          </button>
          <Link
            to="/import"
            className="rounded-xl border border-borderSubtle bg-elevated px-5 py-2.5 text-sm font-semibold text-slate-100"
          >
            Go to Import
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AnalyzeStudio
      key={analysis.game.id}
      analysis={analysis}
      analyses={analyses}
      setActiveAnalysis={setActiveAnalysis}
      preferences={preferences}
    />
  );
};

interface AnalyzeStudioProps {
  analysis: NonNullable<ReturnType<typeof useApp>['activeAnalysis']>;
  analyses: ReturnType<typeof useApp>['analyses'];
  setActiveAnalysis: ReturnType<typeof useApp>['setActiveAnalysis'];
  preferences: ReturnType<typeof useApp>['preferences'];
}

const AnalyzeStudio: React.FC<AnalyzeStudioProps> = ({
  analysis,
  analyses,
  setActiveAnalysis,
  preferences,
}) => {
  const [ply, setPly] = useState(() => (analysis.moves.length ? 1 : 0));
  const [flipped, setFlipped] = useState(false);
  const [studioTab, setStudioTab] = useState<StudioTab>('summary');
  const [previewFen, setPreviewFen] = useState<string | null>(null);
  const [keyMomentsOnly, setKeyMomentsOnly] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Share Card Modal
  const [shareCardUrl, setShareCardUrl] = useState<string | null>(null);
  const [generatingCard, setGeneratingCard] = useState(false);

  // Retry Mistakes Mode
  const [retryIdx, setRetryIdx] = useState(0);
  const [retryFeedback, setRetryFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [retryHintShown, setRetryHintShown] = useState(false);

  const currentMove = useMemo(() => {
    if (!analysis || ply <= 0) return null;
    return analysis.moves[ply - 1] ?? null;
  }, [analysis, ply]);

  const mistakeMoves = useMemo(() => {
    return analysis.moves.filter(
      (m) =>
        m.classification === 'inaccuracy' ||
        m.classification === 'mistake' ||
        m.classification === 'miss' ||
        m.classification === 'blunder',
    );
  }, [analysis.moves]);

  const movePairs = useMemo(() => {
    const pairs: Array<{
      moveNumber: number;
      white?: AnalyzedMove;
      black?: AnalyzedMove;
    }> = [];
    for (const m of analysis.moves) {
      let pair = pairs.find((p) => p.moveNumber === m.moveNumber);
      if (!pair) {
        pair = { moveNumber: m.moveNumber };
        pairs.push(pair);
      }
      if (m.color === 'w') pair.white = m;
      else pair.black = m;
    }
    return pairs;
  }, [analysis.moves]);

  const activeRetryMove = mistakeMoves[retryIdx] ?? null;

  const stepTo = useCallback(
    (nextPly: number) => {
      const clamped = Math.max(0, Math.min(analysis.moves.length, nextPly));
      setPreviewFen(null);
      setPly(clamped);

      const m = clamped > 0 ? analysis.moves[clamped - 1] : null;
      if (m) {
        let cue: SoundCue = 'move';
        if (m.classification === 'brilliant') cue = 'brilliant';
        else if (m.classification === 'blunder') cue = 'blunder';
        else if (m.isCheck) cue = 'check';
        else if (m.isCastle) cue = 'castle';
        else if (m.isPromotion) cue = 'promotion';
        else if (m.isCapture) cue = 'capture';
        void soundService.play(cue);
      }
    },
    [analysis.moves],
  );

  const jumpToNextKeyMove = () => {
    const next = analysis.moves.find((m) => m.ply > ply && isKeyMoment(m));
    if (next) {
      stepTo(next.ply);
    } else {
      const first = analysis.moves.find((m) => isKeyMoment(m));
      if (first) stepTo(first.ply);
    }
  };

  const launchRetryForCurrentMove = () => {
    if (!currentMove) return;
    const idx = mistakeMoves.findIndex((m) => m.ply === currentMove.ply);
    if (idx >= 0) {
      setRetryIdx(idx);
      setRetryFeedback('idle');
      setRetryHintShown(false);
      setStudioTab('retry');
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') stepTo(ply - 1);
      else if (e.key === 'ArrowRight') stepTo(ply + 1);
      else if (e.key === 'Home') stepTo(0);
      else if (e.key === 'End') stepTo(analysis.moves.length);
      else if (e.key.toLowerCase() === 'f') setFlipped((f) => !f);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ply, stepTo, analysis.moves.length]);

  const handlePlayLine = (pvUci: string[], baseFen: string) => {
    const chess = new Chess(baseFen);
    for (const uci of pvUci.slice(0, 5)) {
      try {
        chess.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci.length > 4 ? uci[4] : undefined,
        });
      } catch {
        break;
      }
    }
    setPreviewFen(chess.fen());
    void soundService.play('move');
  };

  const handleRetryBoardMove = (from: string, to: string, promotion?: string) => {
    if (!activeRetryMove) return false;
    const uci = `${from}${to}${promotion || ''}`;
    if (uci.toLowerCase() === activeRetryMove.bestMoveUci.toLowerCase()) {
      setRetryFeedback('correct');
      void soundService.play('brilliant');
      return true;
    }
    setRetryFeedback('wrong');
    void soundService.play('blunder');
    return false;
  };

  const handleExportCard = async () => {
    setGeneratingCard(true);
    try {
      const blob = await generateShareCardPng(analysis, preferences.boardTheme, flipped);
      const url = URL.createObjectURL(blob);
      setShareCardUrl(url);
    } finally {
      setGeneratingCard(false);
    }
  };

  const displayFen =
    studioTab === 'retry' && activeRetryMove
      ? activeRetryMove.fenBefore
      : previewFen ??
        currentMove?.fenAfter ??
        analysis.game.initialFen ??
        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const evalCp = currentMove ? currentMove.evalAfterCp : 20;
  const evalMate = currentMove ? currentMove.evalAfterMate : null;

  const boardArrows: BoardArrow[] = [];
  if (preferences.showArrows && studioTab !== 'retry' && currentMove && !previewFen) {
    if (
      currentMove.bestMoveUci &&
      currentMove.bestMoveUci.length >= 4 &&
      currentMove.uci !== currentMove.bestMoveUci
    ) {
      boardArrows.push({
        from: currentMove.bestMoveUci.slice(0, 2),
        to: currentMove.bestMoveUci.slice(2, 4),
        color: '#2ED573',
      });
    }
    if (
      currentMove.classification === 'blunder' ||
      currentMove.classification === 'mistake' ||
      currentMove.classification === 'miss'
    ) {
      boardArrows.push({
        from: currentMove.from,
        to: currentMove.to,
        color: '#FF4757',
        opacity: 0.72,
      });
    }
  }
  if (
    studioTab === 'retry' &&
    activeRetryMove &&
    retryHintShown &&
    activeRetryMove.bestMoveUci.length >= 4
  ) {
    boardArrows.push({
      from: activeRetryMove.bestMoveUci.slice(0, 2),
      to: activeRetryMove.bestMoveUci.slice(2, 4),
      color: '#2ED573',
    });
  }

  const badgeOverlay =
    preferences.showMoveBadges && studioTab !== 'retry' && currentMove && !previewFen
      ? { square: currentMove.to, classification: currentMove.classification }
      : null;

  const topLines = currentMove?.topLines ?? analysis.moves[0]?.topLines ?? [];
  const currentCanRetry = Boolean(
    currentMove &&
      (currentMove.classification === 'inaccuracy' ||
        currentMove.classification === 'mistake' ||
        currentMove.classification === 'miss' ||
        currentMove.classification === 'blunder'),
  );

  return (
    <div className="space-y-4">
      {/* Top Game Bar */}
      <div className="no-print flex flex-col gap-3 rounded-2xl border border-borderSubtle bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-lg font-extrabold text-white">
              {analysis.game.white} vs {analysis.game.black}
            </h1>
            <span className="rounded-md bg-elevated px-2 py-0.5 font-mono text-xs font-bold text-gold">
              {analysis.game.result}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {analysis.game.openingName || 'Chess Game'}{' '}
            {analysis.game.eco ? `(${analysis.game.eco})` : ''} • Stockfish 19 MoveGrades Accuracy
            (Depth{' '}
            {analysis.depth})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {analyses.length > 1 && (
            <select
              value={analysis.game.id}
              onChange={(e) => {
                const found = analyses.find((a) => a.game.id === e.target.value);
                if (found) setActiveAnalysis(found);
              }}
              className="rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-xs font-semibold text-slate-100"
            >
              {analyses.map((a) => (
                <option key={a.game.id} value={a.game.id}>
                  {a.game.white} vs {a.game.black} ({a.game.result})
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => {
              setStudioTab('moves');
              stepTo(1);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-best/40 bg-best/15 px-3 py-2 text-xs font-bold text-best hover:bg-best/25"
          >
            <Play className="h-3.5 w-3.5" />
            Start Review
          </button>

          <button
            type="button"
            disabled={generatingCard}
            onClick={() => void handleExportCard()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gold px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300"
          >
            <ImageIcon className="h-4 w-4" />
            {generatingCard ? 'Rendering...' : '9:16 Share Card'}
          </button>
        </div>
      </div>

      {/* Main 2-Column Chess.com-style Studio */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Coach Speech Bubble + Board + EvalBar + Controls */}
        <div className="space-y-3 lg:col-span-6">
          {/* Chess.com-style Coach Bar directly above the board */}
          {currentMove && studioTab !== 'retry' && (
            <div className="rounded-2xl border border-borderSubtle bg-surface p-3.5 shadow-card">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        style={{
                          backgroundColor: CLASSIFICATION_META[currentMove.classification].color,
                        }}
                        className="rounded-md px-2 py-0.5 font-mono text-xs font-extrabold text-slate-950"
                      >
                        {CLASSIFICATION_META[currentMove.classification].symbol}
                      </span>
                      <span className="text-sm font-extrabold text-white">
                        {currentMove.coachHeadline ||
                          `${currentMove.moveNumber}${currentMove.color === 'w' ? '.' : '...'} ${currentMove.san}`}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-300">
                      {formatEvalLabel(currentMove.evalAfterCp, currentMove.evalAfterMate)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {currentMove.coachComment}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {currentCanRetry && (
                      <button
                        type="button"
                        onClick={launchRetryForCurrentMove}
                        className="inline-flex items-center gap-1 rounded-lg bg-gold px-2.5 py-1 text-[11px] font-bold text-slate-950"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Retry Move
                      </button>
                    )}
                    {currentMove.topLines[0]?.pvUci.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          handlePlayLine(currentMove.topLines[0].pvUci, currentMove.fenBefore)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-borderSubtle bg-elevated px-2.5 py-1 text-[11px] font-bold text-best"
                      >
                        <Play className="h-3 w-3" />
                        Show Follow-Up
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Mobile Horizontal Eval Bar */}
          <div className="lg:hidden">
            <EvalBar cp={evalCp} mate={evalMate} flipped={flipped} orientation="horizontal" />
          </div>

          <div className="flex items-stretch justify-center gap-3">
            {/* Desktop Vertical Eval Bar */}
            <div className="hidden lg:flex">
              <EvalBar cp={evalCp} mate={evalMate} flipped={flipped} orientation="vertical" />
            </div>

            <div className="w-full max-w-[540px] space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                <span>
                  {flipped ? analysis.game.white : analysis.game.black} (
                  {flipped
                    ? `${analysis.summary.whiteAccuracy.toFixed(1)}%`
                    : `${analysis.summary.blackAccuracy.toFixed(1)}%`}
                  )
                </span>
                <span className="font-mono text-slate-400">
                  {flipped ? analysis.game.whiteElo ?? '' : analysis.game.blackElo ?? ''}
                </span>
              </div>

              <ChessBoard
                fen={displayFen}
                themeId={preferences.boardTheme}
                flipped={flipped}
                interactive={studioTab === 'retry'}
                lastMove={
                  studioTab !== 'retry' && currentMove && !previewFen
                    ? { from: currentMove.from, to: currentMove.to }
                    : null
                }
                arrows={boardArrows}
                badge={badgeOverlay}
                onMove={studioTab === 'retry' ? handleRetryBoardMove : undefined}
                onSwipeLeft={() => stepTo(ply + 1)}
                onSwipeRight={() => stepTo(ply - 1)}
              />

              <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                <span>
                  {flipped ? analysis.game.black : analysis.game.white} (
                  {flipped
                    ? `${analysis.summary.blackAccuracy.toFixed(1)}%`
                    : `${analysis.summary.whiteAccuracy.toFixed(1)}%`}
                  )
                </span>
                <span className="font-mono text-slate-400">
                  {flipped ? analysis.game.blackElo ?? '' : analysis.game.whiteElo ?? ''}
                </span>
              </div>
            </div>
          </div>

          {/* Board Controls */}
          <div className="no-print flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              aria-label="First move"
              onClick={() => stepTo(0)}
              className="rounded-xl border border-borderSubtle bg-surface p-2.5 text-slate-200 hover:bg-elevated"
            >
              <ChevronFirst className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Previous move"
              onClick={() => stepTo(ply - 1)}
              className="rounded-xl border border-borderSubtle bg-surface p-2.5 text-slate-200 hover:bg-elevated"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next move"
              onClick={() => stepTo(ply + 1)}
              className="rounded-xl border border-borderSubtle bg-surface p-2.5 text-slate-200 hover:bg-elevated"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Last move"
              onClick={() => stepTo(analysis.moves.length)}
              className="rounded-xl border border-borderSubtle bg-surface p-2.5 text-slate-200 hover:bg-elevated"
            >
              <ChevronLast className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={jumpToNextKeyMove}
              className="inline-flex items-center gap-1 rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-xs font-bold text-gold hover:bg-gold/20"
            >
              <FastForward className="h-3.5 w-3.5" />
              Next Key
            </button>
            <button
              type="button"
              aria-label="Flip board"
              onClick={() => setFlipped((f) => !f)}
              className="rounded-xl border border-borderSubtle bg-surface p-2.5 text-slate-200 hover:bg-elevated"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(displayFen);
                setToast('FEN copied to clipboard');
                setTimeout(() => setToast(null), 2000);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-borderSubtle bg-surface px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-elevated"
            >
              <Copy className="h-3.5 w-3.5 text-gold" />
              FEN
            </button>
          </div>

          {previewFen && (
            <div className="flex items-center justify-between rounded-xl border border-brilliant/40 bg-brilliant/10 px-4 py-2 text-xs text-brilliant">
              <span>Previewing Multi-PV engine continuation</span>
              <button
                type="button"
                onClick={() => setPreviewFen(null)}
                className="font-bold underline"
              >
                Back to Game
              </button>
            </div>
          )}

          <EvalGraph moves={analysis.moves} currentPly={ply} onSelectPly={stepTo} />
        </div>

        {/* Right Column: Chess.com Report Card + 2-Column Move Sheet + Lines + Retry */}
        <div className="space-y-4 lg:col-span-6">
          <div className="no-print flex flex-wrap gap-2">
            {(
              [
                ['summary', 'Game Report'],
                ['moves', 'Moves & Coach'],
                ['lines', 'Multi-PV Lines'],
                ['retry', `Retry Mistakes (${mistakeMoves.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setStudioTab(id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                  studioTab === id
                    ? 'bg-gold text-slate-950'
                    : 'border border-borderSubtle bg-surface text-slate-300 hover:bg-elevated'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {studioTab === 'summary' && (
            <div className="space-y-4 rounded-2xl border border-borderSubtle bg-surface p-5">
              {/* Accuracy & Estimated Game Rating Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-borderSubtle bg-elevated p-4 text-center">
                  <div className="text-xs font-bold text-slate-300 truncate">
                    {analysis.game.white}
                  </div>
                  <div className="mt-2 inline-flex rounded-xl bg-white px-4 py-1.5 font-mono text-2xl font-extrabold text-slate-950 shadow">
                    {analysis.summary.whiteAccuracy.toFixed(1)}
                  </div>
                  <div className="mt-2 flex items-center justify-center gap-1 text-xs font-bold text-gold">
                    <Award className="h-3.5 w-3.5" />
                    Estimated Game Rating: {analysis.summary.whiteEstimatedElo}
                  </div>
                  {analysis.game.officialAccuracies?.white !== undefined && (
                    <div className="mt-1 font-mono text-[11px] text-best">
                      Public Reference Accuracy: {analysis.game.officialAccuracies.white.toFixed(1)}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-borderSubtle bg-elevated p-4 text-center">
                  <div className="text-xs font-bold text-slate-300 truncate">
                    {analysis.game.black}
                  </div>
                  <div className="mt-2 inline-flex rounded-xl bg-[#0D0F14] px-4 py-1.5 font-mono text-2xl font-extrabold text-white ring-1 ring-slate-600">
                    {analysis.summary.blackAccuracy.toFixed(1)}
                  </div>
                  <div className="mt-2 flex items-center justify-center gap-1 text-xs font-bold text-gold">
                    <Award className="h-3.5 w-3.5" />
                    Estimated Game Rating: {analysis.summary.blackEstimatedElo}
                  </div>
                  {analysis.game.officialAccuracies?.black !== undefined && (
                    <div className="mt-1 font-mono text-[11px] text-best">
                      Public Reference Accuracy: {analysis.game.officialAccuracies.black.toFixed(1)}
                    </div>
                  )}
                </div>
              </div>

              {/* Phase Accuracy Breakdown with Letter Grades */}
              <div className="rounded-xl border border-borderSubtle bg-elevated p-4">
                <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Phase Performance (Opening / Middlegame / Endgame)
                </h3>
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                  {(['opening', 'middlegame', 'endgame'] as const).map((phase) => {
                    const wg = phaseLetterGrade(analysis.summary.whitePhases[phase]);
                    const bg = phaseLetterGrade(analysis.summary.blackPhases[phase]);
                    return (
                      <div key={phase} className="rounded-lg bg-surface p-2.5">
                        <div className="capitalize text-slate-400">{phase}</div>
                        <div className="mt-1 flex items-center justify-center gap-1.5 font-bold">
                          <span className="text-slate-300">W</span>
                          <span className={wg.colorClass}>{wg.letter}</span>
                          <span className="text-[10px] text-slate-500">
                            {analysis.summary.whitePhases[phase] ?? '-'}%
                          </span>
                        </div>
                        <div className="flex items-center justify-center gap-1.5 font-bold">
                          <span className="text-slate-300">B</span>
                          <span className={bg.colorClass}>{bg.letter}</span>
                          <span className="text-[10px] text-slate-500">
                            {analysis.summary.blackPhases[phase] ?? '-'}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 10 Classifications Table */}
              <div className="space-y-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Move Classifications (Expected Points Model)
                </h3>
                <div className="grid gap-1.5">
                  {CLASSIFICATION_ORDER.map((c) => {
                    const meta = CLASSIFICATION_META[c];
                    return (
                      <div
                        key={c}
                        className="flex items-center justify-between rounded-lg bg-elevated px-3 py-1.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            style={{ backgroundColor: meta.color }}
                            className="flex h-5 w-6 items-center justify-center rounded-md font-mono text-[11px] font-extrabold text-slate-950"
                          >
                            {meta.symbol}
                          </span>
                          <span className="font-semibold text-slate-200">{meta.label}</span>
                        </div>
                        <div className="flex gap-6 font-mono font-bold">
                          <span className="w-6 text-right text-slate-100">
                            {analysis.summary.whiteCounts[c]}
                          </span>
                          <span className="w-6 text-right text-slate-400">
                            {analysis.summary.blackCounts[c]}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Export Actions */}
              <div className="no-print flex flex-wrap gap-2 border-t border-borderSubtle pt-4">
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      `${analysis.game.id}.pgn`,
                      buildAnnotatedPgn(analysis),
                      'application/x-chess-pgn',
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-xs font-bold text-slate-200 hover:border-gold/40"
                >
                  <Download className="h-3.5 w-3.5 text-gold" />
                  Annotated PGN
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      `${analysis.game.id}.md`,
                      buildMarkdownReport(analysis),
                      'text/markdown',
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-xs font-bold text-slate-200 hover:border-gold/40"
                >
                  <FileText className="h-3.5 w-3.5 text-brilliant" />
                  Markdown
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-xs font-bold text-slate-200 hover:border-gold/40"
                >
                  <Printer className="h-3.5 w-3.5 text-best" />
                  Print / PDF
                </button>
              </div>

              <AdBanner placement="review" />
            </div>
          )}

          {studioTab === 'moves' && (
            <div className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {keyMomentsOnly ? 'Key Moments' : 'Chess.com Move Sheet'}
                </span>
                <button
                  type="button"
                  onClick={() => setKeyMomentsOnly((v) => !v)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    keyMomentsOnly
                      ? 'bg-gold text-slate-950'
                      : 'border border-borderSubtle bg-elevated text-slate-300'
                  }`}
                >
                  {keyMomentsOnly ? 'Show All Moves' : 'Key Moments Only'}
                </button>
              </div>

              {keyMomentsOnly ? (
                <div className="max-h-[540px] space-y-2 overflow-y-auto">
                  {analysis.moves.filter(isKeyMoment).map((m) => {
                    const meta = CLASSIFICATION_META[m.classification];
                    const active = m.ply === ply;
                    return (
                      <button
                        key={m.ply}
                        type="button"
                        onClick={() => stepTo(m.ply)}
                        className={`flex w-full items-start justify-between gap-3 rounded-xl border p-2.5 text-left ${
                          active
                            ? 'border-gold bg-gold/12'
                            : 'border-transparent bg-elevated hover:border-borderSubtle'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              style={{ backgroundColor: meta.color }}
                              className="rounded px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-slate-950"
                            >
                              {meta.symbol}
                            </span>
                            <span className="font-mono text-sm font-bold text-white">
                              {m.moveNumber}
                              {m.color === 'w' ? '.' : '...'} {m.san}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">{m.coachComment}</p>
                        </div>
                        <span className="shrink-0 font-mono text-xs text-slate-300">
                          {formatEvalLabel(m.evalAfterCp, m.evalAfterMate)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="max-h-[540px] space-y-1 overflow-y-auto">
                  {movePairs.map((pair) => (
                    <div
                      key={pair.moveNumber}
                      className="grid grid-cols-[40px_1fr_1fr] items-center gap-1.5 text-xs"
                    >
                      <span className="font-mono text-slate-500">{pair.moveNumber}.</span>
                      {[pair.white, pair.black].map((m, idx) =>
                        m ? (
                          <button
                            key={m.ply}
                            type="button"
                            onClick={() => stepTo(m.ply)}
                            className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 font-mono transition-colors ${
                              m.ply === ply
                                ? 'bg-gold/20 text-gold ring-1 ring-gold'
                                : 'bg-elevated text-slate-200 hover:bg-slate-700/70'
                            }`}
                          >
                            <span className="font-bold">{m.san}</span>
                            <span
                              style={{ color: CLASSIFICATION_META[m.classification].color }}
                              className="text-[11px] font-extrabold"
                            >
                              {CLASSIFICATION_META[m.classification].symbol}
                            </span>
                          </button>
                        ) : (
                          <div key={`empty-${pair.moveNumber}-${idx}`} />
                        ),
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {studioTab === 'lines' && (
            <div className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Top 3 Stockfish 19 Lines (Multi-PV)</h3>
                <span className="font-mono text-xs text-slate-400">
                  Depth {topLines[0]?.depth ?? analysis.depth}
                </span>
              </div>
              {topLines.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No engine lines available for terminal position.
                </p>
              ) : (
                topLines.map((line) => (
                  <div
                    key={line.multipv}
                    className="flex items-center justify-between gap-3 rounded-xl border border-borderSubtle bg-elevated p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-surface px-2 py-0.5 font-mono text-xs font-bold text-gold">
                          #{line.multipv}
                        </span>
                        <span className="font-mono text-sm font-extrabold text-best">
                          {formatEvalLabel(line.cp, line.mate)}
                        </span>
                      </div>
                      <p className="mt-1.5 truncate font-mono text-xs text-slate-200">
                        {line.pvSan.join(' ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handlePlayLine(
                          line.pvUci,
                          currentMove?.fenBefore ??
                            analysis.game.initialFen ??
                            'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
                        )
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gold px-3 py-1.5 text-xs font-bold text-slate-950"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Play Line
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {studioTab === 'retry' && (
            <div className="space-y-4 rounded-2xl border border-borderSubtle bg-surface p-5">
              {mistakeMoves.length === 0 || !activeRetryMove ? (
                <div className="py-6 text-center">
                  <CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-best" />
                  <h3 className="text-base font-bold text-white">Zero Mistakes Found!</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    No inaccuracies, mistakes, or blunders were flagged in this game.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-gold">
                        Mistake {retryIdx + 1} of {mistakeMoves.length}
                      </span>
                      <h3 className="text-base font-bold text-white">
                        Find the best move for {activeRetryMove.color === 'w' ? 'White' : 'Black'}!
                      </h3>
                    </div>
                    <span
                      style={{
                        color: CLASSIFICATION_META[activeRetryMove.classification].color,
                      }}
                      className="font-mono text-xs font-extrabold"
                    >
                      Game: {activeRetryMove.san} (
                      {CLASSIFICATION_META[activeRetryMove.classification].symbol})
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    Play the winning continuation directly on the board to the left.
                  </p>

                  {retryFeedback === 'correct' && (
                    <div className="rounded-xl border border-best/40 bg-best/15 p-3 text-xs font-semibold text-best">
                      <Sparkles className="mr-1.5 inline h-4 w-4" />
                      Spot on! {activeRetryMove.bestMoveSan} was Stockfish’s best move.
                    </div>
                  )}
                  {retryFeedback === 'wrong' && (
                    <div className="rounded-xl border border-blunder/40 bg-blunder/15 p-3 text-xs font-semibold text-blunder">
                      Not the strongest move. Try another candidate or tap Hint!
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setRetryHintShown(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-bold text-slate-200"
                    >
                      <HelpCircle className="h-4 w-4 text-gold" />
                      Show Hint Arrow
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRetryFeedback('idle');
                        setRetryHintShown(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-bold text-slate-200"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRetryIdx((i) => (i + 1) % mistakeMoves.length);
                        setRetryFeedback('idle');
                        setRetryHintShown(false);
                      }}
                      className="ml-auto rounded-xl bg-gold px-4 py-2 text-xs font-bold text-slate-950"
                    >
                      Next Mistake →
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 right-4 z-50 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-slate-950 shadow-card">
          {toast}
        </div>
      )}

      {/* 9:16 Share Card Modal */}
      {shareCardUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative flex max-h-[92vh] w-full max-w-md flex-col items-center rounded-2xl border border-borderSubtle bg-surface p-5 shadow-card">
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(shareCardUrl);
                setShareCardUrl(null);
              }}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-elevated hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="mb-3 text-sm font-bold text-white">9:16 Shareable Review Card</h2>
            <img
              src={shareCardUrl}
              alt="MoveGrades 9:16 Review Card"
              className="max-h-[66vh] rounded-xl border border-borderSubtle object-contain"
            />
            <a
              href={shareCardUrl}
              download={`movegrades-${analysis.game.id}-9x16.png`}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold py-2.5 text-sm font-bold text-slate-950"
            >
              <Download className="h-4 w-4" />
              Download PNG (1080×1920)
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
