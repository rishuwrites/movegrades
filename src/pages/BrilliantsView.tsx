import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, Sparkles, Trash2 } from 'lucide-react';
import { ChessBoard } from '../components/ChessBoard';
import { useApp } from '../context/useApp';
import { brilliantService } from '../services/brilliantService';
import { soundService } from '../services/soundService';

type BrilliantFilter = 'all' | 'due' | 'brilliant' | 'great';

export const BrilliantsView: React.FC = () => {
  const { brilliantBank, refreshBrilliantBank, preferences, nowTs } = useApp();
  const [filterMode, setFilterMode] = useState<BrilliantFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<'idle' | 'solved' | 'wrong'>('idle');
  const [hintShown, setHintShown] = useState(false);

  const visibleItems = useMemo(() => {
    if (filterMode === 'due') return brilliantBank.filter((b) => b.nextReviewAt <= nowTs);
    if (filterMode === 'brilliant')
      return brilliantBank.filter((b) => b.classification === 'brilliant');
    if (filterMode === 'great') return brilliantBank.filter((b) => b.classification === 'great');
    return brilliantBank;
  }, [brilliantBank, filterMode, nowTs]);

  const activeItem = visibleItems.find((i) => i.id === selectedId) ?? visibleItems[0] ?? null;

  const handleMove = (from: string, to: string, promotion?: string) => {
    if (!activeItem) return false;
    const uci = `${from}${to}${promotion || ''}`;
    if (uci.toLowerCase() === activeItem.bestMoveUci.toLowerCase()) {
      setFeedback('solved');
      void soundService.play('brilliant');
      brilliantService.recordReview(activeItem.id, hintShown ? 3 : 5);
      refreshBrilliantBank();
      return true;
    }
    setFeedback('wrong');
    void soundService.play('blunder');
    brilliantService.recordReview(activeItem.id, 1);
    refreshBrilliantBank();
    return false;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Brilliant Bank (!! &amp; !)</h1>
          <p className="text-xs text-slate-400">
            Collect and replay every Brilliant sacrifice and Great turning-point move from your
            reviews
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['all', `All (${brilliantBank.length})`],
              ['due', `Due (${brilliantBank.filter((b) => b.nextReviewAt <= nowTs).length})`],
              [
                'brilliant',
                `!! Brilliant (${brilliantBank.filter((b) => b.classification === 'brilliant').length})`,
              ],
              [
                'great',
                `! Great (${brilliantBank.filter((b) => b.classification === 'great').length})`,
              ],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilterMode(id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                filterMode === id
                  ? 'bg-brilliant text-slate-950'
                  : 'border border-borderSubtle bg-surface text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {!activeItem ? (
        <div className="rounded-3xl border border-borderSubtle bg-surface p-10 text-center">
          <Sparkles className="mx-auto mb-3 h-10 w-10 text-brilliant" />
          <h2 className="text-lg font-bold text-white">No Brilliant or Great Moves Saved Yet</h2>
          <p className="mt-1 text-xs text-slate-400">
            Review tactical games (including the Opera Game, Fried Liver Demo, or MagnusCarlsen’s
            games) to automatically capture !! Brilliant and ! Great moves here.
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
                        color: '#48DBFB',
                      },
                    ]
                  : []
              }
              onMove={handleMove}
            />
          </div>

          <div className="space-y-4 lg:col-span-6">
            <div className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5">
              <div className="flex items-center justify-between">
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-xs font-extrabold ${
                    activeItem.classification === 'brilliant'
                      ? 'bg-brilliant/20 text-brilliant'
                      : 'bg-great/20 text-great'
                  }`}
                >
                  {activeItem.classification === 'brilliant' ? '!! BRILLIANT' : '! GREAT'} •{' '}
                  {activeItem.evalLabel}
                </span>
                <span className="font-mono text-xs text-slate-400">
                  Solved {activeItem.solvedCount}× • Next: {activeItem.intervalDays}d
                </span>
              </div>

              <h2 className="text-base font-bold text-white">
                {activeItem.gameTitle} — Spot the winning shot for{' '}
                {activeItem.color === 'w' ? 'White' : 'Black'}
              </h2>

              {feedback === 'solved' && (
                <div className="rounded-xl border border-brilliant/40 bg-brilliant/15 p-3 text-xs text-slate-100">
                  <div className="font-bold text-brilliant">
                    <CheckCircle2 className="mr-1.5 inline h-4 w-4" />
                    {activeItem.coachHeadline}
                  </div>
                  <p className="mt-1 text-slate-300">{activeItem.coachComment}</p>
                </div>
              )}
              {feedback === 'wrong' && (
                <div className="rounded-xl border border-blunder/40 bg-blunder/15 p-3 text-xs font-semibold text-blunder">
                  Not the sharpest tactical shot! Try again or reveal the Hint arrow.
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setHintShown(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2 text-xs font-bold text-slate-200"
                >
                  <HelpCircle className="h-4 w-4 text-brilliant" />
                  Hint Arrow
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brilliant px-4 py-2 text-xs font-bold text-slate-950"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Next Puzzle
                </button>
                <button
                  type="button"
                  onClick={() => {
                    brilliantService.removeItem(activeItem.id);
                    refreshBrilliantBank();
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
                      ? 'border-brilliant bg-brilliant/12'
                      : 'border-transparent bg-elevated'
                  }`}
                >
                  <span className="truncate font-semibold text-slate-200">{item.gameTitle}</span>
                  <span
                    className={`shrink-0 font-mono font-extrabold ${
                      item.classification === 'brilliant' ? 'text-brilliant' : 'text-great'
                    }`}
                  >
                    {item.classification === 'brilliant' ? '!!' : '!'} {item.evalLabel}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
