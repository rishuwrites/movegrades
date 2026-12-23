import React from 'react';
import { cpToWhiteWinProb } from '../services/analysisService';
import { formatEvalLabel } from '../services/stockfishService';

interface EvalBarProps {
  cp: number;
  mate: number | null;
  flipped?: boolean;
  orientation?: 'vertical' | 'horizontal';
}

export const EvalBar: React.FC<EvalBarProps> = ({
  cp,
  mate,
  flipped = false,
  orientation = 'vertical',
}) => {
  const whitePercent = cpToWhiteWinProb(cp, mate);
  const label = formatEvalLabel(cp, mate);
  const compactLabel =
    mate !== null
      ? `M${Math.abs(mate)}`
      : `${cp >= 0 ? '' : '-'}${Math.abs(cp / 100).toFixed(Math.abs(cp / 100) >= 10 ? 0 : 1)}`;
  const whiteLeading = whitePercent >= 50;

  if (orientation === 'horizontal') {
    const leftPct = flipped ? 100 - whitePercent : whitePercent;
    return (
      <div className="relative flex h-6 w-full overflow-hidden rounded-lg border border-borderSubtle bg-[#1B1F2A]">
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${leftPct}%`,
            backgroundColor: flipped ? '#1B1F2A' : '#F8FAFC',
          }}
        />
        <div
          className="h-full flex-1 transition-all duration-300"
          style={{
            backgroundColor: flipped ? '#F8FAFC' : '#1B1F2A',
          }}
        />
        <span
          className={`pointer-events-none absolute inset-y-0 flex items-center px-2 font-mono text-[11px] font-bold ${
            whiteLeading ? 'left-1 text-slate-950' : 'right-1 text-slate-100'
          }`}
        >
          {label}
        </span>
      </div>
    );
  }

  return (
    <div className="relative flex h-full min-h-0 w-6 shrink-0 flex-col overflow-hidden rounded-md border border-borderSubtle bg-[#1B1F2A] sm:w-7">
      <div
        className="w-full transition-all duration-300"
        style={{
          height: `${flipped ? whitePercent : 100 - whitePercent}%`,
          backgroundColor: flipped ? '#F8FAFC' : '#1B1F2A',
        }}
      />
      <div
        className="w-full flex-1 transition-all duration-300"
        style={{
          backgroundColor: flipped ? '#1B1F2A' : '#F8FAFC',
        }}
      />
      <span
        className={`pointer-events-none absolute left-0 right-0 text-center font-mono text-[9px] font-extrabold leading-none ${
          whiteLeading
            ? flipped
              ? 'top-1.5 text-slate-950'
              : 'bottom-1.5 text-slate-950'
            : flipped
              ? 'bottom-1.5 text-slate-100'
              : 'top-1.5 text-slate-100'
        }`}
      >
        {compactLabel}
      </span>
    </div>
  );
};
