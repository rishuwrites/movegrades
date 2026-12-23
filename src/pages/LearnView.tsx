import React, { useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  Award,
  CheckCircle2,
  Eye,
  GraduationCap,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { BoardArrow, ChessBoard } from '../components/ChessBoard';
import { useApp } from '../context/useApp';
import {
  LEARN_LESSONS,
  LEARN_TRACKS,
  LearnLesson,
  LearnTrackId,
} from '../data/lessons';
import { useLang } from '../i18n/LanguageContext';
import { soundService } from '../services/soundService';

const LEARN_STORAGE_KEY = 'mg_learn_progress_v1';

interface LearnProgress {
  completedIds: string[];
  xp: number;
}

function loadProgress(): LearnProgress {
  try {
    const raw = localStorage.getItem(LEARN_STORAGE_KEY);
    if (!raw) return { completedIds: [], xp: 0 };
    const parsed = JSON.parse(raw) as Partial<LearnProgress>;
    return {
      completedIds: Array.isArray(parsed.completedIds)
        ? parsed.completedIds.filter((id): id is string => typeof id === 'string')
        : [],
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? parsed.xp : 0,
    };
  } catch {
    return { completedIds: [], xp: 0 };
  }
}

function saveProgress(progress: LearnProgress): void {
  try {
    localStorage.setItem(LEARN_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors
  }
}

export const LearnView: React.FC = () => {
  const { preferences } = useApp();
  const { lang } = useLang();

  const [progress, setProgress] = useState<LearnProgress>(() => loadProgress());
  const [selectedTrack, setSelectedTrack] = useState<'all' | LearnTrackId>('all');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [boardFen, setBoardFen] = useState<string>('');
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showHint, setShowHint] = useState(false);
  const [flipped, setFlipped] = useState(false);

  const activeLesson = useMemo(
    () => (activeLessonId ? LEARN_LESSONS.find((l) => l.id === activeLessonId) ?? null : null),
    [activeLessonId],
  );

  const completedSet = useMemo(() => new Set(progress.completedIds), [progress.completedIds]);
  const pctDone = Math.round((completedSet.size / LEARN_LESSONS.length) * 100);

  const nextUnfinishedLesson = useMemo(
    () => LEARN_LESSONS.find((l) => !completedSet.has(l.id)) ?? LEARN_LESSONS[0],
    [completedSet],
  );

  const filteredTracks = useMemo(
    () => (selectedTrack === 'all' ? LEARN_TRACKS : LEARN_TRACKS.filter((t) => t.id === selectedTrack)),
    [selectedTrack],
  );

  const openLesson = (lesson: LearnLesson) => {
    setActiveLessonId(lesson.id);
    setBoardFen(lesson.fen);
    setLastMove(null);
    setFeedback('idle');
    setShowHint(false);
    setFlipped(lesson.sideToMove === 'b');
  };

  const handleCloseLesson = () => {
    setActiveLessonId(null);
    setFeedback('idle');
    setShowHint(false);
    setLastMove(null);
  };

  const markComplete = (lesson: LearnLesson) => {
    if (completedSet.has(lesson.id)) return;
    const next: LearnProgress = {
      completedIds: [...progress.completedIds, lesson.id],
      xp: progress.xp + lesson.xp,
    };
    setProgress(next);
    saveProgress(next);
  };

  const handleMove = (from: string, to: string, promotion?: string): boolean => {
    if (!activeLesson || feedback === 'correct') return false;
    const uci = `${from}${to}${promotion || ''}`.toLowerCase();
    const chess = new Chess(activeLesson.fen);
    let moved;
    try {
      moved = chess.move({ from, to, promotion });
    } catch {
      return false;
    }

    if (activeLesson.acceptedUci.includes(uci)) {
      setBoardFen(chess.fen());
      setLastMove({ from, to });
      setFeedback('correct');
      setShowHint(false);
      markComplete(activeLesson);
      void soundService.play(chess.isCheckmate() || moved.san.includes('#') ? 'brilliant' : 'check');
      return true;
    }

    setFeedback('wrong');
    void soundService.play('blunder');
    return false;
  };

  const handleRevealSolution = () => {
    if (!activeLesson) return;
    const uci = activeLesson.acceptedUci[0];
    const chess = new Chess(activeLesson.fen);
    try {
      const moved = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.length > 4 ? uci[4] : undefined,
      });
      setBoardFen(chess.fen());
      setLastMove({ from: moved.from, to: moved.to });
      setFeedback('correct');
      setShowHint(false);
      void soundService.play('move');
    } catch {
      // Ignore
    }
  };

  const handleReset = () => {
    if (!activeLesson) return;
    setBoardFen(activeLesson.fen);
    setLastMove(null);
    setFeedback('idle');
    setShowHint(false);
  };

  const handleNextLesson = () => {
    if (!activeLesson) return;
    const idx = LEARN_LESSONS.findIndex((l) => l.id === activeLesson.id);
    const next = LEARN_LESSONS[(idx + 1) % LEARN_LESSONS.length];
    openLesson(next);
  };

  // --- INTERACTIVE LESSON PLAYER ---
  if (activeLesson) {
    const track = LEARN_TRACKS.find((t) => t.id === activeLesson.track);
    const lessonIdx = LEARN_LESSONS.findIndex((l) => l.id === activeLesson.id);
    const isCompleted = completedSet.has(activeLesson.id);

    const arrows: BoardArrow[] = [];
    const customHighlights: Record<string, string> = {};
    if (showHint && feedback !== 'correct' && activeLesson.hintSquares.length >= 2) {
      arrows.push({
        from: activeLesson.hintSquares[0],
        to: activeLesson.hintSquares[1],
        color: '#2ED573',
      });
      customHighlights[activeLesson.hintSquares[0]] = 'rgba(46, 213, 115, 0.35)';
    }

    return (
      <div className="mx-auto max-w-5xl space-y-4">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-borderSubtle bg-surface px-4 py-3">
          <button
            type="button"
            onClick={handleCloseLesson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3 py-1.5 text-xs font-bold text-slate-100 hover:border-gold/40"
          >
            <ArrowLeft className="h-4 w-4" />
            {lang === 'hi' ? 'सभी पाठ' : 'All Lessons'}
          </button>

          <div className="min-w-0 text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-gold">
              {track?.title} • Lesson {lessonIdx + 1}/{LEARN_LESSONS.length}
            </div>
            <h1 className="truncate text-sm font-extrabold text-white sm:text-base">
              {activeLesson.title}
            </h1>
          </div>

          <button
            type="button"
            aria-label="Flip board"
            onClick={() => setFlipped((f) => !f)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3 py-1.5 text-xs font-bold text-slate-100 hover:border-gold/40"
          >
            <ArrowLeftRight className="h-4 w-4" />
            <span className="hidden sm:inline">Flip</span>
          </button>
        </div>

        {/* Two-Column Lesson Stage */}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,520px)_1fr] lg:items-start">
          <div className="flex flex-col items-center">
            <ChessBoard
              fen={boardFen || activeLesson.fen}
              themeId={preferences.boardTheme}
              flipped={flipped}
              interactive={feedback !== 'correct'}
              lastMove={lastMove}
              arrows={arrows}
              customHighlights={customHighlights}
              onMove={handleMove}
              sizeClass="w-full max-w-[500px]"
            />
            <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-400">
              <span
                className={`h-3 w-3 rounded-sm ${
                  activeLesson.sideToMove === 'w' ? 'bg-white' : 'bg-[#1E2430] ring-1 ring-slate-500'
                }`}
              />
              <span>
                {activeLesson.sideToMove === 'w' ? 'White to move' : 'Black to move'} • Tap a piece,
                then tap its destination square
              </span>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-borderSubtle bg-surface p-5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-gold">
                {activeLesson.concept}
              </span>
              <span className="rounded-full bg-elevated px-2.5 py-0.5 text-slate-200">
                {activeLesson.difficulty}
              </span>
              <span className="rounded-full bg-best/15 px-2.5 py-0.5 font-mono text-best">
                +{activeLesson.xp} XP
              </span>
              {isCompleted && (
                <span className="inline-flex items-center gap-1 rounded-full bg-best/15 px-2.5 py-0.5 text-best">
                  <CheckCircle2 className="h-3 w-3" /> Completed
                </span>
              )}
            </div>

            <p className="text-sm leading-relaxed text-slate-200">{activeLesson.instruction}</p>

            {showHint && feedback !== 'correct' && (
              <div className="rounded-xl border border-gold/40 bg-gold/10 p-3 text-xs text-slate-100">
                <strong className="text-gold">Hint:</strong> {activeLesson.hint}
              </div>
            )}

            {feedback === 'correct' && (
              <div className="space-y-1.5 rounded-xl border border-best/40 bg-best/15 p-3.5 text-xs text-slate-100">
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-best">
                  <Sparkles className="h-4 w-4" />
                  Correct! ({activeLesson.bestSan})
                </div>
                <p className="leading-relaxed text-slate-200">{activeLesson.successNote}</p>
              </div>
            )}

            {feedback === 'wrong' && (
              <div className="rounded-xl border border-blunder/40 bg-blunder/15 p-3.5 text-xs text-blunder">
                <strong>Not quite — try again!</strong> {activeLesson.wrongNote}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {feedback !== 'correct' && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowHint(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-bold text-slate-100 hover:border-gold/40"
                  >
                    <HelpCircle className="h-4 w-4 text-gold" />
                    Hint
                  </button>
                  <button
                    type="button"
                    onClick={handleRevealSolution}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-gold/40"
                  >
                    <Eye className="h-4 w-4 text-slate-300" />
                    Show Move
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-gold/40"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
              <button
                type="button"
                onClick={handleNextLesson}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300"
              >
                {feedback === 'correct' ? 'Next Lesson' : 'Skip'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- ACADEMY HUB VIEW ---
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="rounded-3xl border border-borderSubtle bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-gold/15 px-3 py-1 text-xs font-bold text-gold">
              <GraduationCap className="h-3.5 w-3.5" />
              {lang === 'hi' ? 'इंटरएक्टिव ऑफ़लाइन अकादमी' : 'Interactive Offline Chess Academy'}
            </div>
            <h1 className="text-2xl font-extrabold text-white sm:text-4xl">
              {lang === 'hi' ? 'शतरंज सीखें — ' : 'Learn Chess by '}
              <span className="text-gold">{lang === 'hi' ? 'खेलते हुए' : 'Playing'}</span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300">
              {lang === 'hi'
                ? '18 मौलिक इंटरएक्टिव पाठ — बुनियादी नियम, टैक्टिक्स, ओपनिंग सिद्धांत और एंडगेम। सीधे बोर्ड पर चाल चलें और तुरंत फ़ीडबैक पाएं।'
                : '18 original interactive lessons across Fundamentals, Tactics, Opening Principles, and Endgames. Make every move on the board with instant coaching feedback — 100% offline.'}
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => openLesson(nextUnfinishedLesson)}
                className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-bold text-slate-950 shadow-glowGold hover:bg-yellow-300"
              >
                <Play className="h-4 w-4" />
                {completedSet.size === 0
                  ? lang === 'hi'
                    ? 'पहला पाठ शुरू करें'
                    : 'Start First Lesson'
                  : completedSet.size === LEARN_LESSONS.length
                    ? 'Replay Academy'
                    : `Continue: ${nextUnfinishedLesson.title}`}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 lg:w-80">
            <div className="rounded-2xl border border-borderSubtle bg-elevated p-3.5 text-center">
              <div className="text-[11px] font-semibold text-slate-400">Completed</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-white">
                {completedSet.size}/{LEARN_LESSONS.length}
              </div>
            </div>
            <div className="rounded-2xl border border-borderSubtle bg-elevated p-3.5 text-center">
              <div className="text-[11px] font-semibold text-slate-400">XP Earned</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-gold">{progress.xp}</div>
            </div>
            <div className="rounded-2xl border border-borderSubtle bg-elevated p-3.5 text-center">
              <div className="text-[11px] font-semibold text-slate-400">Progress</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-best">{pctDone}%</div>
            </div>
            <div className="col-span-3 h-2 overflow-hidden rounded-full bg-elevated">
              <div
                className="h-full rounded-full bg-gold transition-all duration-300"
                style={{ width: `${pctDone}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Track Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', 'All Tracks'],
            ...LEARN_TRACKS.map((t) => [t.id, t.title] as const),
          ] as Array<['all' | LearnTrackId, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSelectedTrack(id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
              selectedTrack === id
                ? 'bg-gold text-slate-950'
                : 'border border-borderSubtle bg-surface text-slate-300 hover:border-gold/40 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tracks & Lesson Cards */}
      <div className="space-y-6">
        {filteredTracks.map((track) => {
          const trackLessons = LEARN_LESSONS.filter((l) => l.track === track.id);
          const trackDone = trackLessons.filter((l) => completedSet.has(l.id)).length;
          return (
            <section
              key={track.id}
              className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: track.color }}
                    />
                    <h2 className="text-lg font-bold text-white">{track.title}</h2>
                    <span className="rounded-md bg-elevated px-2 py-0.5 text-[10px] font-bold text-slate-300">
                      {track.level}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">{track.subtitle}</p>
                </div>
                <span className="font-mono text-xs font-bold text-gold">
                  {trackDone}/{trackLessons.length} done
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {trackLessons.map((lesson) => {
                  const done = completedSet.has(lesson.id);
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => openLesson(lesson)}
                      className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                        done
                          ? 'border-best/40 bg-best/5 hover:border-best'
                          : 'border-borderSubtle bg-elevated hover:border-gold/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className="font-mono text-slate-400">#{lesson.order}</span>
                          <span className="flex items-center gap-1 font-mono text-gold">
                            <Award className="h-3 w-3" />+{lesson.xp} XP
                          </span>
                        </div>
                        <div className="mt-1.5 text-sm font-bold text-white group-hover:text-gold">
                          {lesson.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{lesson.concept}</div>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-xs font-bold">
                        {done ? (
                          <span className="inline-flex items-center gap-1 text-best">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                          </span>
                        ) : (
                          <span className="text-gold">Start Lesson →</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
