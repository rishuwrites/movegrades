import React from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/site';

export const TermsView: React.FC = () => (
  <div className="mx-auto max-w-3xl space-y-5 rounded-3xl border border-borderSubtle bg-surface p-6 sm:p-8">
    <div>
      <span className="font-mono text-xs font-bold text-gold">
        {SITE_CONFIG.siteDisplay}/terms
      </span>
      <h1 className="mt-1 text-2xl font-extrabold text-white">Terms of Service</h1>
      <p className="mt-1 text-xs text-slate-400">Last Updated: December 2026</p>
    </div>

    <div className="space-y-4 text-xs leading-relaxed text-slate-300">
      <section>
        <h2 className="text-sm font-bold text-white">1. Acceptance of Terms</h2>
        <p className="mt-1">
          By accessing MoveGrades on the web ({SITE_CONFIG.siteUrl}) or via the MoveGrades Android
          application ({SITE_CONFIG.androidPackageId}), you agree to these Terms of Service and our{' '}
          <Link to="/privacy" className="text-gold underline">
            Privacy Policy
          </Link>
          .
        </p>
      </section>
      <section>
        <h2 className="text-sm font-bold text-white">2. Fair Play &amp; Educational Use</h2>
        <p className="mt-1">
          MoveGrades is built strictly for post-game review, study, and offline practice against
          Stockfish. Do not use engine analysis tools during live rated games on Chess.com, Lichess,
          or any tournament platform.
        </p>
      </section>
      <section>
        <h2 className="text-sm font-bold text-white">3. Estimates &amp; Accuracy Disclaimer</h2>
        <p className="mt-1">
          MoveGrades Accuracy scores and Estimated Game Ratings are mathematical heuristics computed
          locally from Stockfish evaluations. They are estimates for personal study only and are not
          official FIDE, USCF, Chess.com, or Lichess ratings or accuracy scores.
        </p>
      </section>
      <section>
        <h2 className="text-sm font-bold text-white">
          4. Open-Source Engine &amp; Third-Party Credits
        </h2>
        <p className="mt-1">
          Chess engine evaluation is powered by{' '}
          <a
            href="https://github.com/official-stockfish/Stockfish"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gold underline"
          >
            Stockfish 19
          </a>{' '}
          (GPL-3.0) via{' '}
          <a
            href="https://github.com/nmrugg/stockfish.js"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gold underline"
          >
            stockfish.js
          </a>
          . Full dependency notices are maintained in{' '}
          <a
            href={`${SITE_CONFIG.repoUrl}/blob/main/THIRD_PARTY_NOTICES.md`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gold underline"
          >
            THIRD_PARTY_NOTICES.md
          </a>
          . Public game imports call Chess.com and Lichess public APIs directly from your device
          when you request them online; MoveGrades is not affiliated with or endorsed by either
          platform.
        </p>
      </section>
      <section>
        <h2 className="text-sm font-bold text-white">5. Disclaimer of Warranty</h2>
        <p className="mt-1">
          MoveGrades is provided &ldquo;as is&rdquo; without warranties of any kind. Local data is
          stored on your device unless you opt into Cloud Sync. You are responsible for backing up
          important exported data before uninstalling or switching devices.
        </p>
      </section>
    </div>
  </div>
);
