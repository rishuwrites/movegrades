import React from 'react';
import {
  Archive,
  BarChart3,
  BookOpen,
  Cpu,
  Gamepad2,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Swords,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { UI_STRINGS, useLang } from '../i18n/LanguageContext';

const FEATURES = [
  {
    icon: Cpu,
    title: 'Offline Stockfish 19 Engine',
    desc: 'Bundled single-threaded Stockfish 19 lite-single WASM (~1.8 MB). Runs locally in browsers and Android with zero server uploads and zero COOP/COEP header requirements.',
    to: '/settings',
  },
  {
    icon: BarChart3,
    title: 'MoveGrades Accuracy & 10 Move Classes',
    desc: 'Grades every move from Brilliant (!!) to Blunder (??) using our documented Expected Points formula and criticality weighting, plus Estimated Game Ratings.',
    to: '/how-it-works',
  },
  {
    icon: Archive,
    title: 'Blunder Bank (SM-2 Spaced Repetition)',
    desc: 'Every mistake and blunder is saved locally for interactive retry drills scheduled with SM-2 intervals so you stop repeating the same tactical errors.',
    to: '/mistakes',
  },
  {
    icon: Sparkles,
    title: 'Brilliant Bank & Coach Notes',
    desc: 'Keep your best sacrifices and only-moves in one collection with concise human-readable explanations and engine principal variations.',
    to: '/brilliants',
  },
  {
    icon: BookOpen,
    title: 'Local ECO Opening Explorer',
    desc: '482 opening lines matched offline against your games with phase-by-phase accuracy breakdowns across Opening, Middlegame, and Endgame.',
    to: '/openings',
  },
  {
    icon: Share2,
    title: '9:16 Share Cards, PGN & Markdown Export',
    desc: 'Generate vertical 1080×1920 PNG review cards for Reels/Shorts/WhatsApp, annotated PGN with NAGs and evals, and Markdown study reports.',
    to: '/analyze',
  },
  {
    icon: Swords,
    title: 'Play vs Stockfish & Board Editor',
    desc: 'Practice openings or endgames offline against configurable engine depth, or set up any FEN position and analyze it instantly.',
    to: '/play',
  },
  {
    icon: Gamepad2,
    title: 'Domination Arcade & Android App',
    desc: 'Sharpen board visualization with arcade drills on web or install the offline-first Android APK directly with SHA-256 verification.',
    to: '/domination',
  },
];

export const FeaturesView: React.FC = () => {
  const { lang } = useLang();
  const t = UI_STRINGS[lang];
  return (
  <div className="mx-auto max-w-5xl space-y-6">
    <section className="rounded-3xl border border-borderSubtle bg-surface p-6 sm:p-8">
      <div className="inline-flex items-center gap-2 rounded-full bg-gold/15 px-3 py-1 text-xs font-bold text-gold">
        <ShieldCheck className="h-3.5 w-3.5" />
        {t.featuresBadge}
      </div>
      <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-4xl">
        {t.featuresTitleLead} <span className="text-gold">{t.featuresTitleGold}</span>
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">{t.featuresSubtitle}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          to="/"
          className="rounded-xl bg-gold px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-yellow-300"
        >
          Try Live PGN Demo
        </Link>
        <Link
          to="/download"
          className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-4 py-2.5 text-xs font-bold text-slate-100 hover:border-gold/40"
        >
          <Smartphone className="h-4 w-4 text-gold" />
          Get Android APK
        </Link>
      </div>
    </section>

    <div className="grid gap-4 sm:grid-cols-2">
      {FEATURES.map(({ icon: Icon, title, desc, to }) => (
        <Link
          key={title}
          to={to}
          className="group rounded-2xl border border-borderSubtle bg-surface p-5 transition-colors hover:border-gold/40"
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-gold/15 text-gold">
            <Icon className="h-5 w-5" />
          </div>
          <h2 className="text-base font-bold text-white group-hover:text-gold">{title}</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{desc}</p>
        </Link>
      ))}
    </div>

    <section className="space-y-4 rounded-3xl border border-borderSubtle bg-surface p-5 sm:p-6">
      <div>
        <h2 className="text-lg font-bold text-white">Real Android Screenshots (Redmi 13 5G)</h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Captured directly from MoveGrades Android v1.0.0 on a Redmi 13 5G (1080×2460). Labels
          updated in website-v2 (CAPS2 → MoveGrades Accuracy, Chess.com Green/Cream → Classic Green,
          More → Settings) ship in the next release.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
        {[
          {
            file: 'redmi-home.webp',
            label: 'Home',
            alt: 'MoveGrades v1.0.0 Home screen on Redmi 13 5G showing offline Stockfish 19 stats',
          },
          {
            file: 'redmi-import.webp',
            label: 'Import',
            alt: 'MoveGrades v1.0.0 Universal Game Import screen with depth selector and linked profiles',
          },
          {
            file: 'redmi-analyze.webp',
            label: 'Game Review',
            alt: 'MoveGrades v1.0.0 Game Review board with coach note and evaluation bar on Redmi 13 5G',
          },
          {
            file: 'redmi-mistakes.webp',
            label: 'Blunder Bank',
            alt: 'MoveGrades v1.0.0 Blunder Bank SM-2 puzzle screen on Redmi 13 5G',
          },
          {
            file: 'redmi-settings.webp',
            label: 'Settings',
            alt: 'MoveGrades v1.0.0 Settings screen showing Stockfish 19 lite-single WASM engine status',
          },
        ].map((shot) => (
          <figure
            key={shot.file}
            className="overflow-hidden rounded-2xl border border-borderSubtle bg-elevated"
          >
            <img
              src={`${import.meta.env.BASE_URL}screenshots/${shot.file}`}
              alt={shot.alt}
              width={540}
              height={1107}
              loading="lazy"
              className="w-full object-cover"
            />
            <figcaption className="px-2 py-1.5 text-center text-[11px] font-semibold text-slate-300">
              {shot.label}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  </div>
  );
};
