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

export const FeaturesView: React.FC = () => (
  <div className="mx-auto max-w-5xl space-y-6">
    <section className="rounded-3xl border border-borderSubtle bg-surface p-6 sm:p-8">
      <div className="inline-flex items-center gap-2 rounded-full bg-gold/15 px-3 py-1 text-xs font-bold text-gold">
        <ShieldCheck className="h-3.5 w-3.5" />
        100% Free &amp; Local-First • GPL-3.0
      </div>
      <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-4xl">
        Everything You Need to Review Chess Games <span className="text-gold">Offline</span>
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
        MoveGrades combines a bundled Stockfish 19 engine, transparent move grading, spaced
        repetition training, and clean exports — on Web and Android without forced logins or
        subscriptions.
      </p>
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
  </div>
);
