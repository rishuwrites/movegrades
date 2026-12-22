import React from 'react';
import { CLASSIFICATION_META } from '../config/themes';
import { AnalyzedMove } from '../types/chess';

interface EvalGraphProps {
  moves: AnalyzedMove[];
  currentPly: number;
  onSelectPly: (ply: number) => void;
}

export const EvalGraph: React.FC<EvalGraphProps> = ({ moves, currentPly, onSelectPly }) => {
  if (moves.length === 0) return null;

  const width = 600;
  const height = 110;
  const mid = height / 2;

  const points = [
    { x: 0, y: mid, ply: 0, move: null as AnalyzedMove | null },
    ...moves.map((m, i) => {
      const x = ((i + 1) / moves.length) * width;
      const y = height - (m.winProbAfter / 100) * height;
      return { x, y, ply: m.ply, move: m };
    }),
  ];

  const areaPath = [
    `M 0 ${mid}`,
    ...points.slice(1).map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`),
    `L ${width} ${height} L 0 ${height} Z`,
  ].join(' ');

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const activePoint = points[Math.min(currentPly, points.length - 1)];

  return (
    <div className="rounded-xl border border-borderSubtle bg-surface p-2.5">
      <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-400">
        <span>Evaluation Advantage Graph</span>
        <span className="font-mono text-slate-300">
          Ply {currentPly}/{moves.length}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-24 w-full cursor-pointer overflow-hidden rounded-lg bg-[#141821]"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          const ply = Math.round(ratio * moves.length);
          onSelectPly(ply);
        }}
      >
        {/* Midline (0.00 eval) */}
        <line x1="0" y1={mid} x2={width} y2={mid} stroke="rgba(148,163,184,0.28)" strokeDasharray="4 4" />

        {/* White advantage fill */}
        <path d={areaPath} fill="rgba(248, 250, 252, 0.16)" />

        {/* Main curve */}
        <path d={linePath} fill="none" stroke="#F5C518" strokeWidth="2.4" />

        {/* Key blunder / brilliant dots */}
        {points.slice(1).map((p) => {
          if (!p.move) return null;
          const c = p.move.classification;
          if (c !== 'brilliant' && c !== 'great' && c !== 'mistake' && c !== 'blunder') {
            return null;
          }
          return (
            <circle
              key={p.ply}
              cx={p.x}
              cy={p.y}
              r={4}
              fill={CLASSIFICATION_META[c].color}
              stroke="#0D0F14"
              strokeWidth="1.2"
            />
          );
        })}

        {/* Active ply cursor */}
        {activePoint && (
          <>
            <line
              x1={activePoint.x}
              y1="0"
              x2={activePoint.x}
              y2={height}
              stroke="#F5C518"
              strokeWidth="1.5"
              strokeOpacity="0.6"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="5.5"
              fill="#F5C518"
              stroke="#0D0F14"
              strokeWidth="2"
            />
          </>
        )}
      </svg>
    </div>
  );
};
