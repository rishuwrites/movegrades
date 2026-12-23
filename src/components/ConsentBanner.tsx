import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../context/useApp';

export const ConsentBanner: React.FC = () => {
  const { preferences, updatePreferences } = useApp();
  const location = useLocation();

  // Never cover the active chessboard during Game Review (ads are not shown on /analyze)
  if (
    preferences.consentStatus !== 'unset' ||
    preferences.adFreePro ||
    location.pathname === '/analyze'
  ) {
    return null;
  }

  return (
    <div className="no-print fixed bottom-20 left-3 right-3 z-40 mx-auto max-w-3xl rounded-2xl border border-borderSubtle bg-surface/95 p-4 shadow-card backdrop-blur-md md:bottom-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
          <div className="text-xs leading-relaxed text-slate-300">
            <p className="font-semibold text-slate-100">Privacy &amp; Ad Preferences (EU / India)</p>
            <p className="mt-0.5 text-slate-400">
              MoveGrades runs chess analysis 100% locally on your device. Choose whether optional
              AdSense/AdMob ads may use personalization cookies. See our{' '}
              <Link to="/privacy" className="text-gold underline">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => updatePreferences({ consentStatus: 'essential' })}
            className="rounded-lg border border-borderSubtle bg-elevated px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700/60"
          >
            Non-Personalized
          </button>
          <button
            type="button"
            onClick={() => updatePreferences({ consentStatus: 'accepted' })}
            className="rounded-lg bg-gold px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-yellow-300"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
};
