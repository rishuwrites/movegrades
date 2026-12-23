import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowLeft,
  ArrowLeftRight,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  FileText,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  Play,
  Printer,
  RotateCcw,
  Settings,
  Sparkles,
  Star,
  Target,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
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
      <div className="flex h-full items-center justify-center p-4">
        <div className="w-full max-w-lg rounded-3xl border border-borderSubtle bg-surface p-8 text-center">
          <Target className="mx-auto mb-3 h-12 w-12 text-gold" />
          <h1 className="text-xl font-extrabold text-white">No Game Loaded in Studio</h1>
          <p className="mt-2 text-sm text-slate-400">
            Import a game from Chess.com, Lichess, or PGN — or analyze Paul Morphy’s Opera Game
            offline in one tap.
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
            <Link
              to="/"
              className="rounded-xl border border-borderSubtle bg-elevated px-5 py-2.5 text-sm font-semibold text-slate-300"
            >
              Home
            </Link>
          </div>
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
  const [sheetOpen, setSheetOpen] = useState(false);
  const [previewFen, setPreviewFen] = useState<string | null>(null);
  const [forceBestArrow, setForceBestArrow] = useState(false);
  const [keyMomentsOnly, setKeyMomentsOnly] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Share Card Modal
  const [shareCardUrl, setShareCardUrl] = useState<string | null>(null);
  const [generatingCard, setGeneratingCard] = useState(false);

  // Retry Mistakes Mode
  const [retryActive, setRetryActive] = useState(false);
  const [retryIdx, setRetryIdx] = useState(0);
  const [retryFeedback, setRetryFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [retryHintShown, setRetryHintShown] = useState(false);

  // Dynamic board square measurement so the ENTIRE review screen fits in 100dvh
  const stageRef = useRef<HTMLDivElement | null>(null);
  const stripActiveRef = useRef<HTMLButtonElement | null>(null);
  const [boardPx, setBoardPx] = useState(320);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      // Leave room for vertical eval bar (28px) + gap (6px) + both player bars (64px)
      const maxW = Math.max(200, rect.width - 38);
      const maxH = Math.max(200, rect.height - 68);
      setBoardPx(Math.floor(Math.min(maxW, maxH, 680)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => {
    stripActiveRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [ply]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }, []);

  const currentMove = useMemo(() => {
    if (!analysis || ply <= 0) return null;
    return analysis.moves[ply - 1] ?? null;
  }, [analysis, ply]);

  const mistakeMoves = useMemo(
    () =>
      analysis.moves.filter(
        (m) =>
          m.classification === 'inaccuracy' ||
          m.classification === 'mistake' ||
          m.classification === 'miss' ||
          m.classification === 'blunder',
      ),
    [analysis.moves],
  );

  const movePairs = useMemo(() => {
    const pairs: Array<{ moveNumber: number; white?: AnalyzedMove; black?: AnalyzedMove }> = [];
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
      setRetryActive(false);
      setForceBestArrow(false);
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

  const handlePlayLine = useCallback((pvUci: string[], baseFen: string) => {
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
  }, []);

  const handleShowFollowUp = () => {
    if (previewFen) {
      setPreviewFen(null);
      return;
    }
    const line = currentMove?.topLines[0];
    if (line && line.pvUci.length > 0 && currentMove) {
      handlePlayLine(line.pvUci, currentMove.fenBefore);
      showToast(`Previewing: ${line.pvSan.slice(0, 4).join(' ')}`);
    } else {
      showToast('No follow-up line available here.');
    }
  };

  const handleToggleBest = () => {
    if (!currentMove?.bestMoveUci) {
      showToast('No best-move arrow for this position.');
      return;
    }
    setPreviewFen(null);
    setForceBestArrow((v) => !v);
    showToast(
      !forceBestArrow
        ? `Best move: ${currentMove.bestMoveSan}`
        : 'Best-move arrow hidden',
    );
  };

  const handleStartRetry = () => {
    if (mistakeMoves.length === 0) {
      showToast('No mistakes found in this game!');
      return;
    }
    if (retryActive) {
      setRetryActive(false);
      return;
    }
    const idx = currentMove ? mistakeMoves.findIndex((m) => m.ply === currentMove.ply) : -1;
    setRetryIdx(idx >= 0 ? idx : 0);
    setRetryFeedback('idle');
    setRetryHintShown(false);
    setPreviewFen(null);
    setRetryActive(true);
    setStudioTab('retry');
  };

  const handleNextAction = () => {
    if (retryActive) {
      const nextIdx = (retryIdx + 1) % mistakeMoves.length;
      setRetryIdx(nextIdx);
      setRetryFeedback('idle');
      setRetryHintShown(false);
      return;
    }
    if (ply < analysis.moves.length) {
      stepTo(ply + 1);
    } else {
      setSheetOpen(true);
      setStudioTab('summary');
    }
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
      else if (e.key === 'Escape') {
        setSheetOpen(false);
        setPreviewFen(null);
        setRetryActive(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ply, stepTo, analysis.moves.length]);

  const displayFen =
    retryActive && activeRetryMove
      ? activeRetryMove.fenBefore
      : previewFen ??
        currentMove?.fenAfter ??
        analysis.game.initialFen ??
        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const evalCp = retryActive && activeRetryMove
    ? activeRetryMove.evalBeforeCp
    : currentMove
      ? currentMove.evalAfterCp
      : 20;
  const evalMate = retryActive && activeRetryMove
    ? activeRetryMove.evalBeforeMate
    : currentMove
      ? currentMove.evalAfterMate
      : null;

  const boardArrows: BoardArrow[] = [];
  if ((preferences.showArrows || forceBestArrow) && !retryActive && currentMove && !previewFen) {
    if (
      currentMove.bestMoveUci &&
      currentMove.bestMoveUci.length >= 4 &&
      (forceBestArrow || currentMove.uci !== currentMove.bestMoveUci)
    ) {
      boardArrows.push({
        from: currentMove.bestMoveUci.slice(0, 2),
        to: currentMove.bestMoveUci.slice(2, 4),
        color: '#2ED573',
      });
    }
    if (
      !forceBestArrow &&
      (currentMove.classification === 'blunder' ||
        currentMove.classification === 'mistake' ||
        currentMove.classification === 'miss')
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
    retryActive &&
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
    preferences.showMoveBadges && !retryActive && currentMove && !previewFen
      ? { square: currentMove.to, classification: currentMove.classification }
      : null;

  const topLines = currentMove?.topLines ?? analysis.moves[0]?.topLines ?? [];
  const evalLabel = formatEvalLabel(evalCp, evalMate);

  const topPlayer = flipped
    ? {
        name: analysis.game.white,
        elo: analysis.game.whiteElo,
        acc: analysis.summary.whiteAccuracy,
        isWhite: true,
      }
    : {
        name: analysis.game.black,
        elo: analysis.game.blackElo,
        acc: analysis.summary.blackAccuracy,
        isWhite: false,
      };
  const botPlayer = flipped
    ? {
        name: analysis.game.black,
        elo: analysis.game.blackElo,
        acc: analysis.summary.blackAccuracy,
        isWhite: false,
      }
    : {
        name: analysis.game.white,
        elo: analysis.game.whiteElo,
        acc: analysis.summary.whiteAccuracy,
        isWhite: true,
      };

  const renderPanelContent = () => (
    <div className="flex h-full min-h-0 flex-col">
      {/* Tab bar */}
      <div className="grid shrink-0 grid-cols-4 gap-1 border-b border-borderSubtle p-2">
        {(
          [
            ['summary', 'Summary'],
            ['moves', 'Moves'],
            ['lines', 'Lines'],
            ['retry', `Retry (${mistakeMoves.length})`],
          ] as Array<[StudioTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setStudioTab(id);
              if (id === 'retry' && mistakeMoves.length > 0) {
                setRetryActive(true);
              } else {
                setRetryActive(false);
              }
            }}
            className={`rounded-lg py-1.5 text-xs font-bold transition-colors ${
              studioTab === id
                ? 'bg-gold text-slate-950'
                : 'bg-elevated text-slate-300 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Scrollable internal body */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {studioTab === 'summary' && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-borderSubtle bg-elevated p-3 text-center">
                <div className="truncate text-xs font-bold text-slate-200">
                  {analysis.game.white}
                </div>
                <div className="mt-1.5 inline-flex rounded-lg bg-white px-3 py-1 font-mono text-xl font-extrabold text-slate-950">
                  {analysis.summary.whiteAccuracy.toFixed(1)}
                </div>
                <div className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-bold text-gold">
                  <Award className="h-3 w-3 shrink-0" />
                  Est. {analysis.summary.whiteEstimatedElo}
                </div>
                {analysis.game.officialAccuracies?.white !== undefined && (
                  <div className="mt-0.5 font-mono text-[10px] text-best">
                    Public Ref: {analysis.game.officialAccuracies.white.toFixed(1)}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-borderSubtle bg-elevated p-3 text-center">
                <div className="truncate text-xs font-bold text-slate-200">
                  {analysis.game.black}
                </div>
                <div className="mt-1.5 inline-flex rounded-lg bg-[#0D0F14] px-3 py-1 font-mono text-xl font-extrabold text-white ring-1 ring-slate-600">
                  {analysis.summary.blackAccuracy.toFixed(1)}
                </div>
                <div className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-bold text-gold">
                  <Award className="h-3 w-3 shrink-0" />
                  Est. {analysis.summary.blackEstimatedElo}
                </div>
                {analysis.game.officialAccuracies?.black !== undefined && (
                  <div className="mt-0.5 font-mono text-[10px] text-best">
                    Public Ref: {analysis.game.officialAccuracies.black.toFixed(1)}
                  </div>
                )}
              </div>
            </div>

            <EvalGraph
              moves={analysis.moves}
              currentPly={ply}
              onSelectPly={(nextPly) => {
                stepTo(nextPly);
                setSheetOpen(false);
              }}
            />

            <div className="rounded-xl border border-borderSubtle bg-elevated p-3">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Phase Grades (MoveGrades Accuracy)
              </div>
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
                {(['opening', 'middlegame', 'endgame'] as const).map((phase) => {
                  const wg = phaseLetterGrade(analysis.summary.whitePhases[phase]);
                  const bg = phaseLetterGrade(analysis.summary.blackPhases[phase]);
                  return (
                    <div key={phase} className="rounded-lg bg-surface p-2">
                      <div className="capitalize text-slate-400">{phase}</div>
                      <div className="mt-1 flex justify-around font-bold">
                        <span className={wg.colorClass}>W {wg.letter}</span>
                        <span className={bg.colorClass}>B {bg.letter}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-borderSubtle bg-elevated p-3">
              <div className="mb-2 grid grid-cols-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>Move Class</span>
                <span className="text-center">White</span>
                <span className="text-center">Black</span>
              </div>
              <div className="space-y-1">
                {CLASSIFICATION_ORDER.map((c) => {
                  const meta = CLASSIFICATION_META[c];
                  return (
                    <div
                      key={c}
                      className="grid grid-cols-3 items-center rounded-md px-1.5 py-0.5 text-xs"
                    >
                      <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                        <span
                          className="inline-flex h-4 w-4 items-center justify-center rounded-full font-mono text-[9px] font-bold text-slate-950"
                          style={{ backgroundColor: meta.color }}
                        >
                          {meta.symbol}
                        </span>
                        {meta.label}
                      </span>
                      <span className="text-center font-mono font-bold text-slate-100">
                        {analysis.summary.whiteCounts[c]}
                      </span>
                      <span className="text-center font-mono font-bold text-slate-100">
                        {analysis.summary.blackCounts[c]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={generatingCard}
                onClick={() => void handleExportCard()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gold py-2 text-xs font-bold text-slate-950"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                {generatingCard ? 'Rendering...' : '9:16 Share Card'}
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadTextFile(
                    `movegrades-${analysis.game.id}.pgn`,
                    buildAnnotatedPgn(analysis),
                    'application/x-chess-pgn',
                  );
                  showToast('Exported annotated PGN');
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated py-2 text-xs font-bold text-slate-100"
              >
                <Download className="h-3.5 w-3.5 text-gold" />
                PGN
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadTextFile(
                    `movegrades-${analysis.game.id}.md`,
                    buildMarkdownReport(analysis),
                    'text/markdown',
                  );
                  showToast('Exported Markdown report');
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated py-2 text-xs font-bold text-slate-100"
              >
                <FileText className="h-3.5 w-3.5 text-gold" />
                Report (.md)
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated py-2 text-xs font-bold text-slate-100"
              >
                <Printer className="h-3.5 w-3.5 text-gold" />
                Print / PDF
              </button>
            </div>
          </>
        )}

        {studioTab === 'moves' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-300">
                Move List ({analysis.moves.length} plies)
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
                {keyMomentsOnly ? 'Key Moments Only ✓' : 'Key Moments Filter'}
              </button>
            </div>
            <div className="divide-y divide-borderSubtle rounded-xl border border-borderSubtle bg-elevated">
              {movePairs
                .filter(
                  (p) =>
                    !keyMomentsOnly ||
                    (p.white && isKeyMoment(p.white)) ||
                    (p.black && isKeyMoment(p.black)),
                )
                .map((pair) => (
                  <div
                    key={pair.moveNumber}
                    className="grid grid-cols-[36px_1fr_1fr] items-center gap-1 px-2 py-1 text-xs"
                  >
                    <span className="font-mono text-slate-400">{pair.moveNumber}.</span>
                    {[pair.white, pair.black].map((m, idx) =>
                      m ? (
                        <button
                          key={m.ply}
                          type="button"
                          onClick={() => {
                            stepTo(m.ply);
                            setSheetOpen(false);
                          }}
                          className={`flex items-center justify-between rounded-md px-2 py-1 text-left font-mono font-bold ${
                            ply === m.ply
                              ? 'bg-gold text-slate-950'
                              : 'text-slate-100 hover:bg-surface'
                          }`}
                        >
                          <span>{m.san}</span>
                          <span
                            className="text-[10px]"
                            style={{
                              color:
                                ply === m.ply
                                  ? '#0F172A'
                                  : CLASSIFICATION_META[m.classification].color,
                            }}
                          >
                            {CLASSIFICATION_META[m.classification].symbol}
                          </span>
                        </button>
                      ) : (
                        <span key={idx} />
                      ),
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        {studioTab === 'lines' && (
          <div className="space-y-2.5">
            {topLines.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No MultiPV lines recorded for this ply.
              </p>
            ) : (
              topLines.map((line) => (
                <div
                  key={line.multipv}
                  className="flex items-start justify-between gap-2 rounded-xl border border-borderSubtle bg-elevated p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] font-bold text-gold">
                        {formatEvalLabel(line.cp, line.mate)}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        Line #{line.multipv} • d{line.depth}
                      </span>
                    </div>
                    <p className="mt-1 break-words font-mono text-xs text-slate-200">
                      {line.pvSan.slice(0, 6).join(' ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handlePlayLine(
                        line.pvUci,
                        currentMove?.fenBefore ??
                          analysis.game.initialFen ??
                          'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
                      );
                      setSheetOpen(false);
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-gold px-2.5 py-1.5 text-[11px] font-bold text-slate-950"
                  >
                    <Play className="h-3 w-3" />
                    Show
                  </button>
                </div>
              ))
            )}
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(displayFen);
                showToast('Copied FEN to clipboard');
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated py-2 text-xs font-semibold text-slate-200"
            >
              <Copy className="h-3.5 w-3.5 text-gold" />
              Copy Position FEN
            </button>
          </div>
        )}

        {studioTab === 'retry' && (
          <div className="space-y-3">
            {mistakeMoves.length === 0 || !activeRetryMove ? (
              <div className="py-6 text-center">
                <CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-best" />
                <div className="text-sm font-bold text-white">Zero Mistakes Found!</div>
                <p className="mt-1 text-xs text-slate-400">
                  No inaccuracies, mistakes, or blunders were flagged in this game.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-gold">
                      Mistake {retryIdx + 1} of {mistakeMoves.length}
                    </div>
                    <div className="text-sm font-bold text-white">
                      Best move for {activeRetryMove.color === 'w' ? 'White' : 'Black'}?
                    </div>
                  </div>
                  <span
                    style={{ color: CLASSIFICATION_META[activeRetryMove.classification].color }}
                    className="font-mono text-xs font-extrabold"
                  >
                    {activeRetryMove.san} ({CLASSIFICATION_META[activeRetryMove.classification].symbol})
                  </span>
                </div>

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
                    onClick={() => {
                      setRetryActive(true);
                      setRetryHintShown(true);
                      setSheetOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-xs font-bold text-slate-200"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-gold" />
                    Hint Arrow
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRetryFeedback('idle');
                      setRetryHintShown(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3 py-2 text-xs font-bold text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRetryActive(true);
                      setRetryIdx((i) => (i + 1) % mistakeMoves.length);
                      setRetryFeedback('idle');
                      setRetryHintShown(false);
                    }}
                    className="ml-auto rounded-xl bg-gold px-3.5 py-2 text-xs font-bold text-slate-950"
                  >
                    Next →
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      {/* Slim Appbar (ChessLens style) */}
      <header className="no-print flex h-12 shrink-0 items-center gap-1.5 border-b border-borderSubtle bg-surface px-2.5 sm:px-4">
        <Link
          to="/import"
          aria-label="Back to Import Games"
          className="rounded-lg p-1.5 text-slate-200 hover:bg-elevated"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0 flex-1">
          {analyses.length > 1 ? (
            <select
              aria-label="Switch reviewed game"
              value={analysis.game.id}
              onChange={(e) => {
                const found = analyses.find((a) => a.game.id === e.target.value);
                if (found) setActiveAnalysis(found);
              }}
              className="w-full max-w-xs truncate rounded-lg border border-borderSubtle bg-elevated px-2 py-1 text-xs font-bold text-white"
            >
              {analyses.map((a) => (
                <option key={a.game.id} value={a.game.id}>
                  {a.game.white} vs {a.game.black} ({a.game.result})
                </option>
              ))}
            </select>
          ) : (
            <h1 className="truncate text-sm font-extrabold text-white">
              Game Review{' '}
              <span className="hidden font-mono text-[11px] font-semibold text-slate-400 sm:inline">
                • Stockfish 19 d{analysis.depth}
              </span>
            </h1>
          )}
        </div>

        <button
          type="button"
          aria-label="Flip board"
          onClick={() => setFlipped((f) => !f)}
          className="rounded-lg p-1.5 text-slate-200 hover:bg-elevated"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Export 9:16 Share Card"
          disabled={generatingCard}
          onClick={() => void handleExportCard()}
          className="rounded-lg p-1.5 text-gold hover:bg-elevated"
        >
          <ImageIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Open Summary and Move List"
          onClick={() => {
            setStudioTab('summary');
            setSheetOpen(true);
          }}
          className="rounded-lg p-1.5 text-slate-200 hover:bg-elevated lg:hidden"
        >
          <BarChart3 className="h-5 w-5" />
        </button>
        <Link
          to="/settings"
          aria-label="Settings"
          className="rounded-lg p-1.5 text-slate-200 hover:bg-elevated"
        >
          <Settings className="h-4 w-4" />
        </Link>
      </header>

      {/* Single-Screen Fixed Body */}
      <div className="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px]">
        {/* Left: Fixed Review Stage (mobile + laptop) */}
        <section className="flex h-full min-h-0 flex-col justify-between overflow-hidden bg-canvas px-2 py-1.5 sm:px-4">
          {/* Coach Banner (compact, above board) */}
          <div className="mb-1 flex shrink-0 items-center gap-2.5 rounded-xl border border-borderSubtle bg-surface px-2.5 py-2">
            {retryActive && activeRetryMove ? (
              <>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gold/20 text-gold">
                  <RotateCcw className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-extrabold text-white">
                    {retryFeedback === 'correct'
                      ? `Correct! ${activeRetryMove.bestMoveSan} is best`
                      : retryFeedback === 'wrong'
                        ? 'Try another move or tap Best/Hint'
                        : `Retry: find best move for ${activeRetryMove.color === 'w' ? 'White' : 'Black'}`}
                  </div>
                  <div className="truncate text-[11px] text-slate-400">
                    Mistake {retryIdx + 1}/{mistakeMoves.length} • Game played{' '}
                    {activeRetryMove.san}
                  </div>
                </div>
              </>
            ) : currentMove ? (
              <>
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-black text-slate-950"
                  style={{
                    backgroundColor: CLASSIFICATION_META[currentMove.classification].color,
                  }}
                >
                  {CLASSIFICATION_META[currentMove.classification].symbol}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-extrabold text-white">
                      {previewFen ? 'Previewing engine line' : currentMove.coachHeadline}
                    </span>
                    <span className="shrink-0 rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold">
                      {evalLabel}
                    </span>
                  </div>
                  <div className="truncate text-[11px] text-slate-300">
                    {previewFen
                      ? 'Tap Show or step moves to return to the game.'
                      : currentMove.coachComment}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-gold">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-extrabold text-white">
                    {analysis.game.white} vs {analysis.game.black} ({analysis.game.result})
                  </div>
                  <div className="truncate text-[11px] text-slate-400">
                    {analysis.game.openingName || 'Starting position'} • Tap Next to review
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Centered Board Group: Top Player + Eval/Board + Bottom Player hugged tightly */}
          <div
            ref={stageRef}
            className="flex min-h-0 flex-1 items-center justify-center overflow-hidden py-0.5"
          >
            <div className="flex flex-col items-stretch">
              {/* Top Player Bar */}
              <div
                className="flex h-8 shrink-0 items-center justify-between gap-2 px-0.5 text-xs"
                style={{ width: `${boardPx + 34}px` }}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`h-5 w-5 shrink-0 rounded ${
                      topPlayer.isWhite
                        ? 'bg-white ring-1 ring-slate-300'
                        : 'bg-[#1F2430] ring-1 ring-slate-500'
                    }`}
                  />
                  <span className="truncate font-bold text-slate-100">{topPlayer.name}</span>
                  {topPlayer.elo && (
                    <span className="font-mono text-[11px] text-slate-400">({topPlayer.elo})</span>
                  )}
                </div>
                <span className="shrink-0 rounded bg-elevated px-2 py-0.5 font-mono text-[11px] font-bold text-slate-100">
                  {topPlayer.acc.toFixed(1)}%
                </span>
              </div>

              {/* Eval Bar + Square Board */}
              <div
                className="flex items-stretch gap-1.5"
                style={{ height: `${boardPx}px` }}
              >
                <EvalBar cp={evalCp} mate={evalMate} flipped={flipped} />
                <div
                  className="shrink-0"
                  style={{ width: `${boardPx}px`, height: `${boardPx}px` }}
                >
                  <ChessBoard
                    fen={displayFen}
                    themeId={preferences.boardTheme}
                    flipped={flipped}
                    interactive={retryActive}
                    lastMove={
                      !retryActive && currentMove && !previewFen
                        ? { from: currentMove.from, to: currentMove.to }
                        : null
                    }
                    arrows={boardArrows}
                    badge={badgeOverlay}
                    onMove={handleRetryBoardMove}
                    onSwipeLeft={() => stepTo(ply + 1)}
                    onSwipeRight={() => stepTo(ply - 1)}
                    sizeClass="w-full h-full"
                  />
                </div>
              </div>

              {/* Bottom Player Bar */}
              <div
                className="flex h-8 shrink-0 items-center justify-between gap-2 px-0.5 text-xs"
                style={{ width: `${boardPx + 34}px` }}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`h-5 w-5 shrink-0 rounded ${
                      botPlayer.isWhite
                        ? 'bg-white ring-1 ring-slate-300'
                        : 'bg-[#1F2430] ring-1 ring-slate-500'
                    }`}
                  />
                  <span className="truncate font-bold text-slate-100">{botPlayer.name}</span>
                  {botPlayer.elo && (
                    <span className="font-mono text-[11px] text-slate-400">({botPlayer.elo})</span>
                  )}
                </div>
                <span className="shrink-0 rounded bg-elevated px-2 py-0.5 font-mono text-[11px] font-bold text-gold">
                  {botPlayer.acc.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {/* Horizontal Move Strip (ChessLens style) */}
          <div className="mt-1 flex h-9 shrink-0 items-center gap-1 rounded-xl border border-borderSubtle bg-surface px-1">
            <button
              type="button"
              aria-label="Previous move"
              disabled={ply <= 0}
              onClick={() => stepTo(ply - 1)}
              className="rounded-lg p-1 text-slate-200 hover:bg-elevated disabled:opacity-35"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto whitespace-nowrap px-1">
              {analysis.moves.map((m) => {
                const active = ply === m.ply && !retryActive;
                return (
                  <React.Fragment key={m.ply}>
                    {m.color === 'w' && (
                      <span className="pl-1.5 pr-0.5 font-mono text-[11px] text-slate-500">
                        {m.moveNumber}.
                      </span>
                    )}
                    <button
                      ref={active ? stripActiveRef : null}
                      type="button"
                      onClick={() => stepTo(m.ply)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 font-mono text-xs font-bold ${
                        active
                          ? 'border-b-2 border-gold bg-elevated text-white'
                          : 'text-slate-300 hover:bg-elevated'
                      }`}
                    >
                      <span>{m.san}</span>
                      {(m.classification === 'brilliant' ||
                        m.classification === 'great' ||
                        m.classification === 'inaccuracy' ||
                        m.classification === 'mistake' ||
                        m.classification === 'miss' ||
                        m.classification === 'blunder') && (
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: CLASSIFICATION_META[m.classification].color,
                          }}
                        />
                      )}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
            <button
              type="button"
              aria-label="Next move"
              disabled={ply >= analysis.moves.length}
              onClick={() => stepTo(ply + 1)}
              className="rounded-lg p-1 text-slate-200 hover:bg-elevated disabled:opacity-35"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* 4 Compact Action Buttons (Show / Best / Retry / Next) */}
          <div className="mt-1.5 grid h-12 shrink-0 grid-cols-4 gap-1.5 pb-[env(safe-area-inset-bottom)]">
            <button
              type="button"
              onClick={handleShowFollowUp}
              className={`flex flex-col items-center justify-center rounded-xl border text-[11px] font-bold ${
                previewFen
                  ? 'border-gold bg-gold/15 text-gold'
                  : 'border-borderSubtle bg-surface text-slate-200 hover:bg-elevated'
              }`}
            >
              <Eye className="h-4 w-4" />
              <span>{previewFen ? 'Back' : 'Show'}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleBest}
              className={`flex flex-col items-center justify-center rounded-xl border text-[11px] font-bold ${
                forceBestArrow
                  ? 'border-best bg-best/15 text-best'
                  : 'border-borderSubtle bg-surface text-slate-200 hover:bg-elevated'
              }`}
            >
              <Star className="h-4 w-4" />
              <span>Best</span>
            </button>
            <button
              type="button"
              onClick={handleStartRetry}
              className={`flex flex-col items-center justify-center rounded-xl border text-[11px] font-bold ${
                retryActive
                  ? 'border-gold bg-gold/15 text-gold'
                  : 'border-borderSubtle bg-surface text-slate-200 hover:bg-elevated'
              }`}
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={handleNextAction}
              className="flex flex-col items-center justify-center rounded-xl bg-gold text-[11px] font-extrabold text-slate-950 hover:bg-yellow-300"
            >
              <ChevronRight className="h-4 w-4" />
              <span>
                {retryActive
                  ? 'Next'
                  : ply < analysis.moves.length
                    ? 'Next'
                    : 'Summary'}
              </span>
            </button>
          </div>
        </section>

        {/* Right: Desktop Internal-Scroll Panel */}
        <aside className="hidden min-h-0 flex-col border-l border-borderSubtle bg-surface lg:flex">
          {renderPanelContent()}
        </aside>
      </div>

      {/* Mobile Slide-Up Summary Sheet */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 lg:hidden">
          <div className="flex h-[84dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border-t border-borderSubtle bg-surface">
            <div className="flex shrink-0 items-center justify-between border-b border-borderSubtle px-4 py-2.5">
              <span className="text-sm font-extrabold text-white">Review Details</span>
              <button
                type="button"
                aria-label="Close summary sheet"
                onClick={() => setSheetOpen(false)}
                className="rounded-lg bg-elevated p-1 text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1">{renderPanelContent()}</div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="pointer-events-none fixed bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-full bg-gold px-4 py-1.5 text-xs font-bold text-slate-950 shadow-card">
          {toast}
        </div>
      )}

      {/* 9:16 Share Card Modal */}
      {shareCardUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative flex max-h-[92vh] w-full max-w-md flex-col items-center rounded-2xl border border-borderSubtle bg-surface p-5 shadow-card">
            <button
              type="button"
              aria-label="Close share card modal"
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
