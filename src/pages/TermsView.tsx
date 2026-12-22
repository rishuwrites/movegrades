import React from 'react';
import { SITE_CONFIG } from '../config/site';

export const TermsView: React.FC = () => (
  <div className="mx-auto max-w-3xl space-y-5 rounded-3xl border border-borderSubtle bg-surface p-6 sm:p-8">
    <div>
      <span className="font-mono text-xs font-bold text-gold">{SITE_CONFIG.siteDisplay}/terms</span>
      <h1 className="mt-1 text-2xl font-extrabold text-white">Terms of Service</h1>
      <p className="mt-1 text-xs text-slate-400">Last Updated: December 2026</p>
    </div>

    <div className="space-y-4 text-xs leading-relaxed text-slate-300">
      <section>
        <h2 className="text-sm font-bold text-white">1. Acceptance of Terms</h2>
        <p className="mt-1">
          By accessing MoveGrades on the web ({SITE_CONFIG.siteUrl}) or via the MoveGrades Android
          application (com.movegrades.app), you agree to these Terms of Service.
        </p>
      </section>
      <section>
        <h2 className="text-sm font-bold text-white">2. Fair Play &amp; Educational Use</h2>
        <p className="mt-1">
          MoveGrades is built strictly for post-game review, study, and offline training against
          Stockfish. You agree not to use engine analysis tools during live rated games on Chess.com,
          Lichess, or any tournament platform.
        </p>
      </section>
      <section>
        <h2 className="text-sm font-bold text-white">3. Open-Source Engine Notice</h2>
        <p className="mt-1">
          Chess engine evaluation is powered by Stockfish 19 (GPLv3). Public game imports rely on
          Chess.com and Lichess public APIs when you request them online.
        </p>
      </section>
      <section>
        <h2 className="text-sm font-bold text-white">4. Disclaimer of Warranty</h2>
        <p className="mt-1">
          MoveGrades is provided &ldquo;as is&rdquo; without warranties of any kind. Local data is
          stored on your device unless you opt into Cloud Sync.
        </p>
      </section>
    </div>
  </div>
);
