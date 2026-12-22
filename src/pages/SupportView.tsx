import React from 'react';
import { Bug, Code2, LifeBuoy, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/site';
import { UI_STRINGS, useLang } from '../i18n/LanguageContext';

export const SupportView: React.FC = () => {
  const { lang } = useLang();
  const t = UI_STRINGS[lang];
  return (
  <div className="mx-auto max-w-4xl space-y-6">
    <section className="rounded-3xl border border-borderSubtle bg-surface p-6 sm:p-8">
      <div className="inline-flex items-center gap-2 rounded-full bg-gold/15 px-3 py-1 text-xs font-bold text-gold">
        <LifeBuoy className="h-3.5 w-3.5" />
        {t.supportBadge}
      </div>
      <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">{t.supportTitle}</h1>
      <p className="mt-2 text-sm text-slate-300">{t.supportSubtitle}</p>
    </section>

    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Bug className="h-5 w-5 text-gold" />
          Report a Bug or Feature Request
        </div>
        <p className="text-xs leading-relaxed text-slate-300">
          Open an issue on GitHub with your device/browser model, MoveGrades version, and steps to
          reproduce. Please never post passwords, API keys, or private files.
        </p>
        <a
          href={`${SITE_CONFIG.repoUrl}/issues`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300"
        >
          Open GitHub Issues
        </a>
      </div>

      <div className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <ShieldCheck className="h-5 w-5 text-best" />
          Verify an Android APK Checksum
        </div>
        <p className="text-xs leading-relaxed text-slate-300">
          Compare your downloaded APK against the SHA-256 hash shown on the{' '}
          <Link to="/download" className="text-gold underline">
            Download page
          </Link>
          :
        </p>
        <div className="overflow-x-auto rounded-lg border border-borderSubtle bg-elevated p-2.5 font-mono text-[11px] text-slate-200">
          <div># Windows PowerShell</div>
          <div>Get-FileHash movegrades-v1.0.0.apk -Algorithm SHA256</div>
          <div className="mt-1.5"># macOS / Linux</div>
          <div>sha256sum movegrades-v1.0.0.apk</div>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5 md:col-span-2">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Code2 className="h-5 w-5 text-gold" />
          Quick Diagnostics &amp; Source Code
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-xs text-slate-300">
          <li>
            Engine not responding? Open{' '}
            <Link to="/settings" className="text-gold underline">
              Settings → Run Engine Check
            </Link>{' '}
            to verify Stockfish 19 replies with a depth 12 move offline.
          </li>
          <li>
            Switching phones or reinstalling Android APK? Use{' '}
            <Link to="/settings" className="text-gold underline">
              Export My Data (JSON)
            </Link>{' '}
            and <strong>Import / Restore Backup (JSON)</strong>.
          </li>
          <li>
            Full GPL-3.0 source code is published at{' '}
            <a
              href={SITE_CONFIG.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold underline"
            >
              {SITE_CONFIG.repoUrl}
            </a>
            .
          </li>
        </ul>
      </div>
    </div>
  </div>
  );
};
