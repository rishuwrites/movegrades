import React from 'react';
import { Compass, Download, Home, HelpCircle, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { UI_STRINGS, useLang } from '../i18n/LanguageContext';

export const NotFoundView: React.FC = () => {
  const { lang } = useLang();
  const t = UI_STRINGS[lang];
  return (
  <div className="mx-auto max-w-xl rounded-3xl border border-borderSubtle bg-surface p-8 text-center">
    <Compass className="mx-auto mb-3 h-12 w-12 text-gold" />
    <h1 className="text-2xl font-extrabold text-white">{t.notFoundTitle}</h1>
    <p className="mt-2 text-xs leading-relaxed text-slate-400">{t.notFoundBody}</p>
    <div className="mt-6 flex flex-wrap justify-center gap-2.5">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300"
      >
        <Home className="h-4 w-4" />
        {t.backHome}
      </Link>
      <Link
        to="/features"
        className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-4 py-2 text-xs font-semibold text-slate-100 hover:border-gold/40"
      >
        <Sparkles className="h-4 w-4 text-gold" />
        Features
      </Link>
      <Link
        to="/download"
        className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-4 py-2 text-xs font-semibold text-slate-100 hover:border-gold/40"
      >
        <Download className="h-4 w-4 text-gold" />
        Download APK
      </Link>
      <Link
        to="/faq"
        className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-elevated px-4 py-2 text-xs font-semibold text-slate-100 hover:border-gold/40"
      >
        <HelpCircle className="h-4 w-4 text-gold" />
        FAQ
      </Link>
    </div>
  </div>
  );
};
