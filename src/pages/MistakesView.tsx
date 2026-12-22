import React, { useMemo, useState } from 'react';
import { Archive, CheckCircle2, HelpCircle, Sparkles, Trash2 } from 'lucide-react';
import { ChessBoard } from '../components/ChessBoard';
import { AdBanner } from '../components/AdBanner';
import { CLASSIFICATION_META } from '../config/themes';
import { useApp } from '../context/useApp';
import { adService } from '../services/adService';
import { blunderService } from '../services/blunderService';
import { soundService } from '../services/soundService';

export const MistakesView: React.FC = () => {
  const { blunderBank, refreshBlunderBank, preferences, nowTs } = useApp();
  const [filterMode, setFilterMode] = useState<'due' | 'all'>('due');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<'idle' | 'solved' | 'wrong'>('idle');
  const [hintShown, setHintShown] = useState(false);

  const visibleItems = useMemo(() => {
    return filterMode === 'due'
      ? blunderBank.filter((b) => b.nextReviewAt <= nowTs)
      : blunderBank;
  }, [blunderBank, filterMode, nowTs]);

  const activeItem =
    visibleItems.find((i) => i.id === selectedId) ?? visibleItems[0] ?? null;

  const handleMove = (from: string, to: string, promotion?: string) => {
    if (!activeItem) return false;
    const uci = `${from}${to}${promotion || ''}`;
    if (uci.toLowerCase() === activeItem.bestMoveUci.toLowerCase()) {
      setFeedback('solved');
      void soundService.play('brilliant');
      blunderService.recordReview(activeItem.id, hintShown ? 3 : 5);
      refreshBlunderBank();
      return true;
    }
    setFeedback('wrong');
    void soundService.play('blunder');
    blunderService.recordReview(activeItem.id, 1);
    refreshBlunderBank();
    return false;
  };

  const handleUnlockHint = async () => {
    if (!preferences.adFreePro) {
      await adService.showRewardedAd(preferences.consentStatus);
    }
    setHintShown(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">My Blunder Bank</h1>
          <p className="text-xs text-slate-400">
            SM-2 Spaced Repetition — automatically saves mistakes from every game review
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFilterMode('due')}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              filterMode === 'due'
                ? 'bg-gold text-slate-950'
                : 'border border-borderSubtle bg-surface text-slate-300'
            }`}
          >
            Due Now ({blunderBank.filter((b) => b.nextReviewAt <= nowTs).length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              filterMode === 'all'
                ? 'bg-gold text-slate-950'
                : 'border border-borderSubtle bg-surface text-slate-300'
            }`}
          >
            All Saved ({blunderBank.length})
          </button>
        </div>
      </div>

      {!activeItem ? (
        <div className="rounded-3xl border border-borderSubtle bg-surface p-10 text-center">
          <Archive className="mx-auto mb-3 h-10 w-10 text-gold" />
          <h2 className="text-lg font-bold text-white">
            {blunderBank.length === 0
              ? 'No Blunders Saved Yet'
              : 'All Due Drills Completed!'}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {blunderBank.length === 0
              ? 'Analyze any game in Import or Game Review to automatically populate your Blunder Bank.'
              : 'Switch to "All Saved" to practice upcoming reviews early.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col items-center space-y-3 lg:col-span-6">
            <ChessBoard
              fen={activeItem.fenBefore}
              themeId={preferences.boardTheme}
              flipped={activeItem.color === 'b'}
              interactive
              arrows={
                hintShown && activeItem.bestMoveUci.length >= 4
                  ? [
                      {
                        from: activeItem.bestMoveUci.slice(0, 2),
                        to: activeItem.bestMoveUci.slice(2, 4),
                        color: '#2ED573',
                      },
                    ]
                  : []
              }
              onMove={handleMove}
            />
          </div>

          <div className="space-y-4 lg:col-span-6">
            <div className="rounded-2xl border border-borderSubtle bg-surface p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span
                  style={{ color: CLASSIFICATION_META[activeItem.classification].color }}
                  className="font-mono text-xs font-extrabold uppercase"
                >
                  {CLASSIFICATION_META[activeItem.classification].symbol}{' '}
                  {CLASSIFICATION_META[activeItem.classification].label} • {activeItem.evalDropLabel}
                </span>
                <span className="font-mono text-xs text-slate-400">
                  Solved {activeItem.solvedCount}× • Next: {activeItem.intervalDays}d
                </span>
              </div>

              <h2 className="text-base font-bold text-white">
                {activeItem.gameTitle} — Play the Best Move for{' '}
                {activeItem.color === 'w' ? 'White' : 'Black'}
              </h2>
              <p className="text-xs text-slate-400">
                In the game you played{' '}
                <span className="font-mono font-bold text-blunder">{activeItem.playedMoveSan}</span>.
              </p>

              {feedback === 'solved' && (
                <div className="rounded-xl border border-best/40 bg-best/15 p-3 text-xs font-semibold text-best">
                  <CheckCircle2 className="mr-1.5 inline h-4 w-4" />
                  Correct! {activeItem.bestMoveSan} — scheduled via SM-2 spaced repetition.
                </div>
              )}
              {feedback === 'wrong' && (
                <div className="rounded-xl border border-blunder/40 bg-blunder/15 p-3 text-xs font-semibold text-blunder">
                  Not quite! Reset interval recorded — try again or use Coach Hint.
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void handleUnlockHint()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-bold text-slate-200"
                >
                  <HelpCircle className="h-4 w-4 text-gold" />
                  {preferences.adFreePro ? 'Coach Hint' : 'Get 1 Coach Hint'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const idx = visibleItems.findIndex((i) => i.id === activeItem.id);
                    const next = visibleItems[(idx + 1) % visibleItems.length];
                    setSelectedId(next?.id ?? null);
                    setFeedback('idle');
                    setHintShown(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-slate-950"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Next Drill
                </button>
                <button
                  type="button"
                  onClick={() => {
                    blunderService.removeItem(activeItem.id);
                    refreshBlunderBank();
                    setSelectedId(null);
                    setFeedback('idle');
                    setHintShown(false);
                  }}
                  className="ml-auto rounded-xl p-2 text-slate-400 hover:bg-elevated hover:text-blunder"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Drill List */}
            <div className="max-h-72 space-y-2 overflow-y-auto rounded-2xl border border-borderSubtle bg-surface p-4">
              {visibleItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setFeedback('idle');
                    setHintShown(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs ${
                    item.id === activeItem.id
                      ? 'border-gold bg-gold/12'
                      : 'border-transparent bg-elevated'
                  }`}
                >
                  <span className="truncate font-semibold text-slate-200">{item.gameTitle}</span>
                  <span className="shrink-0 font-mono text-blunder">{item.playedMoveSan}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <AdBanner placement="archive" />
    </div>
  );
};
