import React from 'react';
import { HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { UI_STRINGS, useLang } from '../i18n/LanguageContext';

const FAQ_ITEMS = [
  {
    q: 'Does MoveGrades really work 100% offline?',
    a: 'Yes. Stockfish 19 lite-single WASM (~1.8 MB), fonts, and the 482-line ECO opening database are bundled locally. You only need internet when importing games from Chess.com or Lichess, checking for Android APK updates, or using optional cloud sync.',
  },
  {
    q: 'Are my PGNs or games uploaded to any server for analysis?',
    a: 'No. Every position evaluation runs locally in your browser or Android WebView inside a Web Worker.',
  },
  {
    q: 'How is MoveGrades Accuracy calculated? Is it official?',
    a: 'No — it is MoveGrades’ own independent Expected Points formula (documented on our How It Works page). Estimated Game Ratings are also rough study estimates, not official FIDE/USCF/platform ratings.',
  },
  {
    q: 'Why does Play Protect warn when installing the direct Android APK?',
    a: 'Android Play Protect warns on side-loaded APKs from new developers not yet distributed through Google Play. Always verify the SHA-256 checksum on the Download page and only download from the official GitHub Releases URL.',
  },
  {
    q: 'How do I back up or move my games and Blunder Bank to another device?',
    a: 'Open Settings → Your Data & Legal → Export My Data (JSON). On your new device or after reinstalling, click Import / Restore Backup (JSON), inspect the preview counts, and choose Merge or Replace.',
  },
  {
    q: 'Why are Chess.com or Lichess imports sometimes blocked or failing?',
    a: 'Those requests go directly from your device to api.chess.com or lichess.org. Temporary rate limits, missing public games for the selected month, or Cloudflare challenges can block automated requests. You can always paste PGN directly or upload a .pgn file offline.',
  },
  {
    q: 'What licence is MoveGrades under, and are there ads?',
    a: 'MoveGrades is licensed under GNU GPL-3.0-or-later because it bundles Stockfish 19 (GPL-3.0). Production ads are currently disabled (Android uses Google test IDs only and Web AdSense is unconfigured).',
  },
];

export const FaqView: React.FC = () => {
  const { lang } = useLang();
  const t = UI_STRINGS[lang];
  return (
  <div className="mx-auto max-w-3xl space-y-6">
    <section className="rounded-3xl border border-borderSubtle bg-surface p-6 sm:p-8">
      <div className="inline-flex items-center gap-2 rounded-full bg-gold/15 px-3 py-1 text-xs font-bold text-gold">
        <HelpCircle className="h-3.5 w-3.5" />
        {t.faqBadge}
      </div>
      <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">{t.faqTitle}</h1>
      <p className="mt-1 text-xs text-slate-400">{t.faqSubtitle}</p>
    </section>

    <div className="space-y-3">
      {FAQ_ITEMS.map((item) => (
        <details
          key={item.q}
          className="group rounded-2xl border border-borderSubtle bg-surface p-4 sm:p-5"
        >
          <summary className="cursor-pointer list-none text-sm font-bold text-white group-open:text-gold">
            {item.q}
          </summary>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{item.a}</p>
        </details>
      ))}
    </div>

    <div className="rounded-2xl border border-borderSubtle bg-surface p-5 text-xs text-slate-300">
      Still stuck? Visit{' '}
      <Link to="/support" className="font-bold text-gold underline">
        Support
      </Link>{' '}
      or check{' '}
      <Link to="/how-it-works" className="font-bold text-gold underline">
        How It Works
      </Link>
      .
    </div>
  </div>
  );
};
