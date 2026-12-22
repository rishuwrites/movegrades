import React from 'react';
import { AlertTriangle, Cpu, Info, Layers, Sigma } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CLASSIFICATION_META, CLASSIFICATION_ORDER } from '../config/themes';

export const HowItWorksView: React.FC = () => (
  <div className="mx-auto max-w-4xl space-y-6">
    <section className="rounded-3xl border border-borderSubtle bg-surface p-6 sm:p-8">
      <div className="inline-flex items-center gap-2 rounded-full bg-gold/15 px-3 py-1 text-xs font-bold text-gold">
        <Info className="h-3.5 w-3.5" />
        Transparent Methodology
      </div>
      <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
        How MoveGrades Analyzes &amp; Grades Moves
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        No black boxes or borrowed proprietary names. Here is the exact engine, maths, and set of
        limits behind every number shown in MoveGrades.
      </p>
    </section>

    <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-base font-bold text-white">
        <Cpu className="h-5 w-5 text-gold" />
        1. Local Stockfish 19 Engine
      </h2>
      <p className="text-xs leading-relaxed text-slate-300">
        MoveGrades runs <strong>Stockfish 19 lite-single WASM</strong> (~1.8 MB) inside a dedicated
        browser Web Worker. It never uploads your game to an external server. During full game
        review, the engine evaluates each position with MultiPV=3 so it can distinguish a forced
        only-move from multiple equivalent moves.
      </p>
    </section>

    <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-base font-bold text-white">
        <Sigma className="h-5 w-5 text-gold" />
        2. Win-Probability &amp; MoveGrades Accuracy Formula
      </h2>
      <p className="text-xs leading-relaxed text-slate-300">
        Raw centipawn scores are hard to compare across game phases (losing 100 cp at +0.0 hurts far
        more than at +8.0). MoveGrades converts Stockfish evaluations to Expected Points (win
        probability in <code>[0, 1]</code>), computes Expected Points Loss (<code>EPL</code>) for
        each move, and applies our own transparent formula:
      </p>
      <div className="overflow-x-auto rounded-xl border border-borderSubtle bg-elevated p-4 font-mono text-xs text-slate-100">
        <div>moveAcc = clamp(0, 100, 102.0 * exp(-0.082 * lossPct) - 2.0)</div>
        <div className="mt-1 text-slate-400">
          // lossPct = max(0, (epBefore - epAfter) * 100)
        </div>
        <div className="mt-2">
          weight = (epBefore &lt; 0.08 or epBefore &gt; 0.92) ? 0.35 : max(0.45, 1.4 - |epBefore -
          0.5| * 1.6)
        </div>
        <div className="mt-2">
          gameAccuracy = clamp(0, 100, 0.62 * weightedMean + 0.38 * weightedPowerMean(p = 0.35))
        </div>
      </div>
      <p className="text-xs leading-relaxed text-slate-400">
        Critical/balanced positions carry higher weight (up to 1.4×), while already-decided
        positions carry lower weight (0.35×). Blending a standard mean with a sub-linear power mean
        (<code>p = 0.35</code>) penalizes severe blunders more strongly than minor inaccuracies.
        Book moves are excluded from the pool when non-book moves exist.
      </p>
    </section>

    <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-base font-bold text-white">
        <Layers className="h-5 w-5 text-gold" />
        3. The 10 Move Classes
      </h2>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {CLASSIFICATION_ORDER.map((id) => {
          const meta = CLASSIFICATION_META[id];
          return (
            <div
              key={id}
              className="flex items-start gap-3 rounded-xl border border-borderSubtle bg-elevated p-3"
            >
              <span
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-extrabold ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
              >
                {meta.symbol}
              </span>
              <div>
                <div className="text-xs font-bold text-white">{meta.label}</div>
                <div className="mt-0.5 text-[11px] leading-snug text-slate-400">
                  {meta.description}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>

    <section className="space-y-3 rounded-2xl border border-mistake/40 bg-surface p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-base font-bold text-mistake">
        <AlertTriangle className="h-5 w-5" />
        4. Honest Limits &amp; Rating Estimate Caveat
      </h2>
      <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-300">
        <li>
          <strong>Estimated Game Rating</strong> is a rough heuristic combining MoveGrades Accuracy
          and optional player ratings from the PGN header. It is <strong>not</strong> an official
          FIDE, USCF, Chess.com, or Lichess rating.
        </li>
        <li>
          <strong>Depth tradeoff:</strong> Single-threaded WASM at depth 8–12 is fast for mobile and
          offline use, but can miss ultra-deep positional nuances or fortress draws that high-core
          desktop engines find at depth 24+.
        </li>
        <li>
          <strong>Not affiliated:</strong> MoveGrades Accuracy is an independent formula. Public
          benchmark comparisons against reported third-party accuracy values are informational only.
        </li>
      </ul>
      <div className="pt-2">
        <Link to="/benchmark" className="text-xs font-bold text-gold hover:underline">
          Open Accuracy Benchmark →
        </Link>
      </div>
    </section>
  </div>
);
