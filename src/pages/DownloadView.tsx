import React, { useEffect, useState } from 'react';
import { SITE_CONFIG } from '../config/site';
import { Check, CheckCircle2, Copy, Cpu, Download, ShieldCheck, Smartphone } from 'lucide-react';

interface VersionManifest {
  version: string;
  versionCode: number;
  apkUrl: string;
  apkSize?: string;
  sha256?: string;
  notes: string;
}

export const DownloadView: React.FC = () => {
  const [manifest, setManifest] = useState<VersionManifest>({
    version: '1.0.0',
    versionCode: 1,
    apkUrl: 'https://github.com/rishuwrites/movegrades/releases/latest/download/movegrades-v1.0.0.apk',
    apkSize: '9.69 MB (10,164,815 bytes)',
    sha256: 'b6347e2a1b2f409cc8bcc1095e49922ccd9ad659f55548057e8c7f5cdd1640ea',
    notes: 'Initial public release — Offline Stockfish 19 Engine',
  });

  const [copiedHash, setCopiedHash] = useState(false);

  const handleCopyHash = async () => {
    const hash =
      manifest.sha256 || 'b6347e2a1b2f409cc8bcc1095e49922ccd9ad659f55548057e8c7f5cdd1640ea';
    try {
      await navigator.clipboard.writeText(hash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}version.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: VersionManifest | null) => {
        if (d) setManifest(d);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-3xl border border-borderSubtle bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-xs font-bold text-gold">
              <Smartphone className="h-3.5 w-3.5" />
              Direct Android APK • No Play Store Required
            </span>
            <h1 className="text-3xl font-extrabold text-white">
              MoveGrades for Android <span className="font-mono text-gold">v{manifest.version}</span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300">
              Full offline Stockfish 19 (lite-single WASM) bundled inside the app. Analyze games on
              flights, trains, or tournaments with zero internet and zero subscriptions.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={manifest.apkUrl || '#'}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-3 text-sm font-bold text-slate-950 shadow-glowGold hover:bg-yellow-300"
              >
                <Download className="h-4 w-4" />
                Download movegrades-v{manifest.version}.apk
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-borderSubtle bg-elevated p-4 font-mono text-xs space-y-2 md:w-80">
            <div className="flex justify-between">
              <span className="text-slate-400">Package ID</span>
              <span className="text-slate-100">com.movegrades.app</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Version</span>
              <span className="text-gold">{manifest.version} (code {manifest.versionCode})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">APK Size</span>
              <span className="text-slate-100" id="apk-size-value">
                {manifest.apkSize || '9.69 MB (10,164,815 bytes)'}
              </span>
            </div>
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">SHA-256 Checksum</span>
                <button
                  type="button"
                  onClick={() => void handleCopyHash()}
                  className="inline-flex items-center gap-1 rounded bg-surface px-1.5 py-0.5 text-[10px] font-bold text-slate-200 hover:text-gold"
                >
                  {copiedHash ? (
                    <>
                      <Check className="h-3 w-3 text-best" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy
                    </>
                  )}
                </button>
              </div>
              <div className="mt-1 break-all text-[10px] text-best" id="apk-sha256-value">
                {manifest.sha256 ||
                  'b6347e2a1b2f409cc8bcc1095e49922ccd9ad659f55548057e8c7f5cdd1640ea'}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-borderSubtle bg-surface p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Cpu className="h-5 w-5 text-gold" />
            Offline Stockfish 19 Highlights
          </div>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-best" />
              Single-threaded Stockfish 19 lite-single WASM (~1.8 MB) embedded natively
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-best" />
              Swipe left/right on the board to step through moves with haptic cues
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-best" />
              Automatic non-blocking update check against {SITE_CONFIG.updateUrl.replace(/^https?:\/\//i, '')}
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-gold/30 bg-surface p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-gold">
            <ShieldCheck className="h-5 w-5" />
            Quick Android Install Tip
          </div>
          <p className="text-xs leading-relaxed text-slate-300">
            If Android asks, tap <strong>&ldquo;Install anyway&rdquo;</strong> — Play Protect flags
            direct APKs from new developers until enough installs accumulate. You can verify the
            exact SHA-256 checksum above before installing.
          </p>
        </div>
      </div>
    </div>
  );
};
