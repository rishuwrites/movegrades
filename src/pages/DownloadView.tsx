import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  History,
  ListChecks,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { UI_STRINGS, useLang } from '../i18n/LanguageContext';

interface VersionManifest {
  version: string;
  versionCode: number;
  apkUrl: string;
  apkSize?: string;
  sha256?: string;
  notes: string;
}

const CHANGELOG = [
  {
    version: '1.0.0',
    date: 'December 2026',
    status: 'Previous release',
    items: [
      'Bundled offline Stockfish 19 lite-single WASM (~1.8 MB)',
      '10 move classifications, MoveGrades Accuracy & coach commentary',
      'Blunder Bank (SM-2) & Brilliant Bank with interactive retry',
      '9:16 PNG Share Cards, annotated PGN & Markdown exports',
      'Custom Android icons, dark splash screen, and local-first storage',
    ],
  },
  {
    version: '1.0.1',
    date: 'December 2026',
    status: 'Latest release',
    items: [
      'Single-screen fixed (100dvh) ChessLens-style Game Review for mobile & laptop',
      'Hardened Android update checker (GitHub repo prefix allow-list + SHA-256 banner)',
      'Dynamic version reading via @capacitor/app + manual Check for App Update button',
      'Validated JSON Backup Import / Restore with Merge & Replace',
      'Accessibility & mobile navigation polish + Hindi UI for main pages',
    ],
  },
];

export const DownloadView: React.FC = () => {
  const { lang } = useLang();
  const t = UI_STRINGS[lang];
  const [manifest, setManifest] = useState<VersionManifest>({
    version: '1.0.0',
    versionCode: 1,
    apkUrl: 'https://github.com/rishuwrites/movegrades/releases/latest/download/movegrades-v1.0.0.apk',
    apkSize: '9.69 MB (10,164,815 bytes)',
    sha256: 'b6347e2a1b2f409cc8bcc1095e49922ccd9ad659f55548057e8c7f5cdd1640ea',
    notes: 'Initial public release — Offline Stockfish 19 Engine',
  });

  const [copiedHash, setCopiedHash] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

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

  useEffect(() => {
    if (!manifest.apkUrl) return;
    let cancelled = false;
    QRCode.toDataURL(manifest.apkUrl, {
      width: 180,
      margin: 2,
      color: { dark: '#0D0F14', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [manifest.apkUrl]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-3xl border border-borderSubtle bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-xs font-bold text-gold">
              <Smartphone className="h-3.5 w-3.5" />
              {t.downloadBadge}
            </span>
            <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
              MoveGrades for Android <span className="font-mono text-gold">v{manifest.version}</span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300">{t.downloadSubtitle}</p>

            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={manifest.apkUrl || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-3 text-sm font-bold text-slate-950 shadow-glowGold hover:bg-yellow-300"
              >
                <Download className="h-4 w-4" />
                Download movegrades-v{manifest.version}.apk
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-3 md:w-80">
            <div className="space-y-2 rounded-2xl border border-borderSubtle bg-elevated p-4 font-mono text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Package ID</span>
                <span className="text-slate-100">{SITE_CONFIG.androidPackageId}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Version</span>
                <span className="text-gold">
                  {manifest.version} (code {manifest.versionCode})
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">APK Size</span>
                <span className="text-right text-slate-100" id="apk-size-value">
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

            {qrDataUrl && (
              <div className="flex items-center gap-3 rounded-2xl border border-borderSubtle bg-elevated p-3">
                <img
                  src={qrDataUrl}
                  alt={`QR code linking to MoveGrades v${manifest.version} Android APK download`}
                  width={84}
                  height={84}
                  className="h-20 w-20 shrink-0 rounded-lg bg-white p-1"
                />
                <div className="text-xs leading-snug text-slate-300">
                  <div className="font-bold text-white">Scan on Phone</div>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Opens the official GitHub Releases download URL directly.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <ListChecks className="h-5 w-5 text-gold" />
            Install Steps (Android 6.0+)
          </div>
          <ol className="list-decimal space-y-2 pl-5 text-xs text-slate-300">
            <li>Tap the download button above (or scan the QR code on your Android phone).</li>
            <li>Optional: verify the SHA-256 checksum matches the hash listed above.</li>
            <li>Open the downloaded APK and allow &ldquo;Install unknown apps&rdquo; for your browser if prompted.</li>
            <li>If Play Protect warns about an unrecognized developer, tap <strong>&ldquo;Install anyway&rdquo;</strong>.</li>
          </ol>
        </div>

        <div className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Cpu className="h-5 w-5 text-gold" />
            Offline Highlights &amp; Security
          </div>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-best" />
              Single-threaded Stockfish 19 lite-single WASM (~1.8 MB) bundled inside
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-best" />
              JSON Export &amp; Import/Restore so your games survive reinstalls
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-gold" />
              Update check reads{' '}
              <span className="break-all font-mono text-[10px]">
                {SITE_CONFIG.updateUrl.replace(/^https?:\/\//i, '')}
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Real Device Screenshots */}
      <section className="space-y-3 rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold text-white">App Screenshots (Redmi 13 5G)</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Real captures from MoveGrades Android v1.0.0 running on a Redmi 13 5G (1080×2460).
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              file: 'redmi-home.webp',
              alt: 'MoveGrades v1.0.0 Home screen on Redmi 13 5G',
            },
            {
              file: 'redmi-analyze.webp',
              alt: 'MoveGrades v1.0.0 Game Review board on Redmi 13 5G',
            },
            {
              file: 'redmi-mistakes.webp',
              alt: 'MoveGrades v1.0.0 Blunder Bank puzzle drill on Redmi 13 5G',
            },
            {
              file: 'redmi-settings.webp',
              alt: 'MoveGrades v1.0.0 Settings and Stockfish 19 engine diagnostics on Redmi 13 5G',
            },
          ].map((shot) => (
            <img
              key={shot.file}
              src={`${import.meta.env.BASE_URL}screenshots/${shot.file}`}
              alt={shot.alt}
              width={540}
              height={1107}
              loading="lazy"
              className="w-full rounded-xl border border-borderSubtle object-cover"
            />
          ))}
        </div>
      </section>

      {/* Changelog */}
      <section className="space-y-4 rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6">
        <div className="flex items-center gap-2 text-base font-bold text-white">
          <History className="h-5 w-5 text-gold" />
          Changelog
        </div>
        <div className="space-y-4">
          {CHANGELOG.map((entry) => (
            <div key={entry.version} className="rounded-xl border border-borderSubtle bg-elevated p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-sm font-extrabold text-gold">v{entry.version}</div>
                <span className="text-[11px] font-semibold text-slate-400">
                  {entry.date} • {entry.status}
                </span>
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-300">
                {entry.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
