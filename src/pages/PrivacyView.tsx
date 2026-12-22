import React from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/site';

export const PrivacyView: React.FC = () => (
  <div className="mx-auto max-w-3xl space-y-5 rounded-3xl border border-borderSubtle bg-surface p-6 sm:p-8">
    <div>
      <span className="font-mono text-xs font-bold text-gold">{SITE_CONFIG.siteDisplay}/privacy</span>
      <h1 className="mt-1 text-2xl font-extrabold text-white">Privacy Policy</h1>
      <p className="mt-1 text-xs text-slate-400">Effective Date: December 2026</p>
    </div>

    <div className="space-y-4 text-sm leading-relaxed text-slate-300">
      <section>
        <h2 className="font-bold text-white">1. Local-First Stockfish Processing</h2>
        <p className="mt-1 text-xs text-slate-300">
          All chess position evaluation, move classification, and opening lookup run 100% locally on
          your device using bundled Stockfish 19 WebAssembly. Your PGNs and positions are never
          uploaded to third-party analysis servers.
        </p>
      </section>

      <section>
        <h2 className="font-bold text-white">2. Accounts &amp; Cloud Sync (Optional)</h2>
        <p className="mt-1 text-xs text-slate-300">
          You may use MoveGrades entirely offline without an account. If you choose to sign in via
          Google or Email/Password (powered by Firebase Authentication), we store your email,
          optional saved Chess.com/Lichess usernames, preferences, analyzed game records, and Blunder
          Bank SM-2 progress in Cloud Firestore under your private user ID (`users/&#123;uid&#125;`).
        </p>
      </section>

      <section>
        <h2 className="font-bold text-white">3. Advertising &amp; Cookies (Web AdSense / Android AdMob)</h2>
        <p className="mt-1 text-xs text-slate-300">
          When enabled, Google AdSense (Web) and Google AdMob (Android) may use cookies or mobile
          advertising identifiers to serve ads. Users in the EU/EEA and India are prompted with a
          consent banner before personalized ads load, and can choose non-personalized ads or enable
          the in-app Ad-Free toggle at any time.
        </p>
      </section>

      <section>
        <h2 className="font-bold text-white">4. Export &amp; Deletion Rights</h2>
        <p className="mt-1 text-xs text-slate-300">
          You can download all locally stored data as JSON or permanently delete your account and
          all cloud/local records anytime from{' '}
          <Link to="/settings" className="text-gold underline">
            Settings → Your Data &amp; Legal
          </Link>
          .
        </p>
      </section>
    </div>
  </div>
);
