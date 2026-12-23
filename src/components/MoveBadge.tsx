import React from 'react';
import { BookOpen, Check, Star, ThumbsUp, X } from 'lucide-react';
import { CLASSIFICATION_META } from '../config/themes';
import { MoveClassification } from '../types/chess';

interface MoveBadgeProps {
  classification: MoveClassification;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  ring?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<MoveBadgeProps['size']>, string> = {
  xs: 'h-4 w-4 text-[9px]',
  sm: 'h-5 w-5 text-[10px]',
  md: 'h-7 w-7 text-xs',
  lg: 'h-9 w-9 text-sm',
};

const ICON_CLASSES: Record<NonNullable<MoveBadgeProps['size']>, string> = {
  xs: 'h-2.5 w-2.5',
  sm: 'h-3 w-3',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
};

/**
 * Original MoveGrades circular SVG move-grade badge for all 10 classifications:
 * Brilliant, Great, Best, Excellent, Good, Book, Inaccuracy, Mistake, Miss, Blunder.
 */
export const MoveBadge: React.FC<MoveBadgeProps> = ({
  classification,
  size = 'sm',
  ring = false,
  className = '',
}) => {
  const meta = CLASSIFICATION_META[classification];
  const iconCls = ICON_CLASSES[size];

  let glyph: React.ReactNode;
  switch (classification) {
    case 'brilliant':
      glyph = <span className="font-sans font-black leading-none tracking-tighter">!!</span>;
      break;
    case 'great':
      glyph = <span className="font-sans font-black leading-none">!</span>;
      break;
    case 'best':
      glyph = <Star className={iconCls} fill="currentColor" strokeWidth={2} />;
      break;
    case 'excellent':
      glyph = <ThumbsUp className={iconCls} fill="currentColor" strokeWidth={1.8} />;
      break;
    case 'good':
      glyph = <Check className={iconCls} strokeWidth={3} />;
      break;
    case 'book':
      glyph = <BookOpen className={iconCls} strokeWidth={2.4} />;
      break;
    case 'inaccuracy':
      glyph = <span className="font-sans font-black leading-none tracking-tighter">?!</span>;
      break;
    case 'mistake':
      glyph = <span className="font-sans font-black leading-none">?</span>;
      break;
    case 'miss':
      glyph = <X className={iconCls} strokeWidth={3.2} />;
      break;
    case 'blunder':
      glyph = <span className="font-sans font-black leading-none tracking-tighter">??</span>;
      break;
  }

  return (
    <span
      title={meta.label}
      aria-label={meta.label}
      style={{ backgroundColor: meta.color }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full text-white shadow-sm ${
        ring ? 'ring-2 ring-white' : ''
      } ${SIZE_CLASSES[size]} ${className}`}
    >
      {glyph}
    </span>
  );
};
