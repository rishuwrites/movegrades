import React from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/site';

export const PrivacyView: React.FC = () => (
  <div className="mx-auto max-w-3xl space-y-5 rounded-3xl border border-borderSubtle bg-surface p-6 sm:p-8">
    <div>
      <span className="font-mono text-xs font-bold text-gold">
        {SITE_CONFIG.siteDisplay}/privacy
      </span>
      <h1 className="mt-1 text-2xl font-extrabold text-white">Privacy Policy</h1>
      <p className="mt-1 text-xs text-slate-400">
        Effective Date: December 2026 • Applies to MoveGrades Web ({SITE_CONFIG.siteUrl}) and
        Android ({SITE_CONFIG.androidPackageId})
      </p>
    </div>

    <div className="space-y-4 text-xs leading-relaxed text-slate-300">
      <section>
        <h2 className="text-sm font-bold text-white">1. Local-First Chess Analysis</h2>
        <p className="mt-1">
          All position evaluation, MoveGrades Accuracy calculations, move grading, opening lookup,
          and PNG/PGN exports run 100% locally in your browser or Android WebView using bundled
          Stockfish 19 WebAssembly. Your PGNs and board positions are never uploaded to MoveGrades
          servers for engine analysis.
        </p>
      </section>

      <section>
        <h2 className="text-sm font-bold text-white">2. Data Stored on Your Device</h2>
        <p className="mt-1">
          MoveGrades stores your data locally so the app works offline:
        </p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          <li>
            <strong>IndexedDB (<code>movegrades_db</code>):</strong> Saved game analyses and move
            evaluations.
          </li>
          <li>
            <strong>localStorage:</strong> Preferences (<code>mg_preferences_v1</code>), optional
            linked usernames (<code>mg_linked_profiles_v1</code>), Blunder Bank progress (
            <code>mg_blunder_bank_v1</code>), Brilliant Bank (<code>mg_brilliant_bank_v1</code>),
            last sync timestamp (<code>mg_last_sync_v1</code>), interstitial cooldown timestamp (
            <code>mg_last_interstitial_v1</code>), language preference (<code>mg_lang_v1</code>),
            Learn Academy progress (<code>mg_learn_progress_v1</code>), and analysis fallback cache (
            <code>mg_analyses_fallback_v1</code>).
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-sm font-bold text-white">
          3. Direct Third-Party Network Calls (When You Trigger Them)
        </h2>
        <p className="mt-1">
          Initial web page loads make zero external API or CDN requests (fonts and Stockfish 19 are
          self-hosted). External requests happen only in these cases:
        </p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          <li>
            <strong>Chess.com Public API (<code>api.chess.com</code>):</strong> Called directly from
            your device only when you verify a Chess.com username, load games, import a game URL, or
            run the accuracy benchmark.
          </li>
          <li>
            <strong>Lichess Public API (<code>lichess.org</code>):</strong> Called directly from
            your device only when you verify a Lichess username, load games, or import a game URL.
          </li>
          <li>
            <strong>Android Update Check:</strong> The Android app (not the website) fetches{' '}
            <code className="break-all">{SITE_CONFIG.updateUrl}</code> on launch to check for a
            newer APK version and validates that any download link uses HTTPS on an allow-listed
            host.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-sm font-bold text-white">4. Optional Accounts &amp; Cloud Sync</h2>
        <p className="mt-1">
          You can use MoveGrades entirely offline without an account. When Firebase credentials are
          configured and you choose to sign in via Google or Email/Password (Firebase
          Authentication), MoveGrades stores your account email, optional saved usernames,
          preferences, analyzed game summaries, and Blunder/Brilliant Bank progress in Google Cloud
          Firestore under your private user path (<code>users/&#123;uid&#125;</code>), restricted by
          Firestore Security Rules so only your account can access them. In unconfigured builds,
          Firebase is completely inactive and all data stays on your device.
        </p>
      </section>

      <section>
        <h2 className="text-sm font-bold text-white">
          5. Advertising Status &amp; Consent (Pre-Launch)
        </h2>
        <p className="mt-1">
          Live production advertising is <strong>not currently enabled</strong>. Android builds ship
          with Google Mobile Ads <strong>test ad IDs only</strong> (<code>useTestAds: true</code>),
          and web builds do not load Google AdSense unless a publisher client ID is explicitly
          configured. Before live ads are ever turned on, MoveGrades will require:
        </p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          <li>
            A compliant consent flow (such as Google UMP / CMP) for EEA/UK/Switzerland and India
            users before personalized ads or advertising IDs are used.
          </li>
          <li>
            Verified <code>ads.txt</code> and <code>app-ads.txt</code> files published on the
            production domain.
          </li>
          <li>
            Updated Google Play Data Safety declarations matching the exact SDKs enabled in the
            production build.
          </li>
        </ul>
        <p className="mt-1">
          You can choose non-personalized ads in the consent banner or turn off ad slots using the
          in-app Ad-Free toggle in Settings.
        </p>
      </section>

      <section>
        <h2 className="text-sm font-bold text-white">6. Export &amp; Deletion Rights</h2>
        <p className="mt-1">
          You can download all locally stored MoveGrades data as JSON or permanently delete your
          local data and (when signed in) your cloud account and Firestore records anytime from{' '}
          <Link to="/settings" className="text-gold underline">
            Settings → Your Data &amp; Legal
          </Link>
          .
        </p>
      </section>

      <section>
        <h2 className="text-sm font-bold text-white">7. Disclaimer</h2>
        <p className="mt-1">
          MoveGrades is an independent project and is not affiliated with, endorsed by, or sponsored
          by Chess.com or Lichess.
        </p>
      </section>
    </div>
  </div>
);
