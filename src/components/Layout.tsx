import React, { useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  Activity,
  Archive,
  BarChart3,
  BookOpen,
  Cloud,
  Download,
  Gamepad2,
  GraduationCap,
  HelpCircle,
  Home,
  Info,
  Layers,
  LifeBuoy,
  Menu,
  PencilRuler,
  Settings,
  Smartphone,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import {
  ValidatedUpdateInfo,
  buildAllowedApkHosts,
  validateUpdateManifest,
} from '../utils/updateValidator';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useApp } from '../context/useApp';
import { UI_STRINGS, useLang } from '../i18n/LanguageContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/import', label: 'Import Games', icon: Download },
  { to: '/analyze', label: 'Game Review', icon: Activity },
  { to: '/learn', label: 'Learn', icon: GraduationCap },
  { to: '/mistakes', label: 'Blunder Bank', icon: Archive },
  { to: '/brilliants', label: 'Brilliant Bank', icon: Sparkles },
  { to: '/benchmark', label: 'Accuracy Benchmark', icon: BarChart3 },
  { to: '/openings', label: 'Openings & Stats', icon: BookOpen },
  { to: '/play', label: 'Play Stockfish', icon: Swords },
  { to: '/editor', label: 'Board Editor', icon: PencilRuler },
  { to: '/domination', label: 'Domination Arcade', icon: Gamepad2 },
  { to: '/features', label: 'Features', icon: Layers },
  { to: '/how-it-works', label: 'How It Works', icon: Info },
  { to: '/download', label: 'Get Android App', icon: Smartphone },
  { to: '/faq', label: 'FAQ', icon: HelpCircle },
  { to: '/support', label: 'Support', icon: LifeBuoy },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const MOBILE_TABS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/import', label: 'Import', icon: Download },
  { to: '/analyze', label: 'Analyze', icon: Activity },
  { to: '/mistakes', label: 'Mistakes', icon: Archive },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const FALLBACK_ANDROID_VERSION_CODE = 1;
const FALLBACK_APP_VERSION = '1.0.0';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, firebaseReady, setAuthModalOpen, blunderBank, brilliantBank, nowTs } = useApp();
  const { lang, toggleLang } = useLang();
  const t = UI_STRINGS[lang];
  const location = useLocation();
  const isFullScreenReview = location.pathname === '/analyze';
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [updateBanner, setUpdateBanner] = useState<ValidatedUpdateInfo | null>(null);
  const [appVersion, setAppVersion] = useState<string>(FALLBACK_APP_VERSION);

  const dueCount = blunderBank.filter((b) => b.nextReviewAt <= nowTs).length;
  const brilliantCount = brilliantBank.length;

  // Non-blocking Android in-app update check using native App.getInfo() + strict URL/host allow-list
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let cancelled = false;
    const allowedHosts = buildAllowedApkHosts(
      SITE_CONFIG.customDomain ? [SITE_CONFIG.customDomain] : [],
    );

    const checkForUpdates = async () => {
      let currentVersionCode = FALLBACK_ANDROID_VERSION_CODE;
      try {
        const info = await CapApp.getInfo();
        if (!cancelled && info.version) {
          setAppVersion(info.version);
        }
        const parsedBuild = Number.parseInt(String(info.build), 10);
        if (Number.isInteger(parsedBuild) && parsedBuild > 0) {
          currentVersionCode = parsedBuild;
        }
      } catch {
        // Safe fallback when App.getInfo() is unavailable
      }

      try {
        const res = await fetch(SITE_CONFIG.updateUrl, { cache: 'no-store' });
        if (!res.ok || cancelled) return;
        const data: unknown = await res.json();
        if (cancelled) return;
        const validated = validateUpdateManifest(data, currentVersionCode, allowedHosts);
        if (validated) {
          setUpdateBanner(validated);
        }
      } catch {
        // Silently skip when offline or when manifest fails validation
      }
    };

    void checkForUpdates();
    return () => {
      cancelled = true;
    };
  }, []);

  if (isFullScreenReview) {
    return (
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-canvas text-slate-100">
        {children}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-canvas text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 flex-col border-r border-borderSubtle bg-surface lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-borderSubtle px-5">
          <img
            src={`${import.meta.env.BASE_URL}logo-mark.svg`}
            alt="MoveGrades"
            className="h-9 w-9 rounded-lg"
          />
          <div>
            <div className="text-base font-extrabold tracking-tight text-white">
              Move<span className="text-gold">Grades</span>
            </div>
            <div className="text-[10px] font-medium text-slate-400">{t.tagline}</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-gold/15 text-gold'
                    : 'text-slate-300 hover:bg-elevated hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4" />
                {t.nav[to] ?? label}
              </span>
              {to === '/mistakes' && dueCount > 0 && (
                <span className="rounded-full bg-blunder px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                  {dueCount}
                </span>
              )}
              {to === '/brilliants' && brilliantCount > 0 && (
                <span className="rounded-full bg-brilliant px-2 py-0.5 font-mono text-[10px] font-bold text-slate-950">
                  {brilliantCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="space-y-3 border-t border-borderSubtle p-4">
          <button
            type="button"
            onClick={toggleLang}
            aria-label="Switch language between English and Hindi"
            className="flex w-full items-center justify-center rounded-xl border border-borderSubtle bg-elevated px-3 py-1.5 text-[11px] font-bold text-slate-200 hover:border-gold/40"
          >
            {lang === 'en' ? 'EN • हिन्दी में देखें' : 'हिन्दी • Switch to English'}
          </button>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="flex w-full items-center justify-between rounded-xl border border-borderSubtle bg-elevated px-3.5 py-2.5 text-left text-xs font-semibold hover:border-gold/40"
          >
            <span className="flex items-center gap-2 truncate">
              <Cloud className={`h-4 w-4 shrink-0 ${user ? 'text-best' : 'text-slate-400'}`} />
              <span className="truncate">
                {user
                  ? user.displayName || user.email || 'Synced Account'
                  : firebaseReady
                    ? 'Sign In (Gmail / Email)'
                    : 'Sign In / Guest Mode'}
              </span>
            </span>
          </button>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <Link to="/privacy" className="hover:text-gold">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-gold">
              Terms
            </Link>
            <span className="font-mono">v{appVersion}</span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-borderSubtle bg-surface/95 px-4 backdrop-blur-md lg:hidden">
          <Link to="/" className="flex items-center gap-2">
            <img
              src={`${import.meta.env.BASE_URL}logo-mark.svg`}
              alt="MoveGrades"
              className="h-8 w-8 rounded-lg"
            />
            <span className="text-base font-extrabold tracking-tight text-white">
              Move<span className="text-gold">Grades</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Switch language between English and Hindi"
              className="rounded-lg border border-borderSubtle bg-elevated px-2 py-1 text-[11px] font-bold text-slate-200 hover:border-gold/40"
            >
              {lang === 'en' ? 'हिं' : 'EN'}
            </button>
            <Link
              to="/download"
              className="hidden items-center gap-1 rounded-lg bg-gold/15 px-2.5 py-1.5 text-xs font-bold text-gold sm:inline-flex"
            >
              <Smartphone className="h-3.5 w-3.5" />
              APK
            </Link>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-borderSubtle bg-elevated px-2.5 py-1.5 text-xs font-semibold text-slate-200"
            >
              <Cloud className={`h-3.5 w-3.5 ${user ? 'text-best' : 'text-gold'}`} />
              {user ? 'Synced' : 'Account'}
            </button>
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-elevated"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Update Available Banner (Android only when newer version published) */}
        {updateBanner && (
          <div className="no-print flex flex-col gap-2 bg-gold/15 px-4 py-2.5 text-xs text-gold sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <span className="flex items-center gap-2 font-semibold">
                <Sparkles className="h-4 w-4 shrink-0" />
                Update Available: MoveGrades v{updateBanner.version} — {updateBanner.notes}
              </span>
              {updateBanner.sha256 && (
                <div className="break-all font-mono text-[10px] text-slate-300">
                  SHA-256: {updateBanner.sha256}
                </div>
              )}
            </div>
            <a
              href={updateBanner.apkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 rounded-lg bg-gold px-3 py-1.5 text-center font-bold text-slate-950"
            >
              Download APK
            </a>
          </div>
        )}

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="no-print fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-black/70" onClick={() => setDrawerOpen(false)} />
            <div className="relative z-10 flex w-72 flex-col bg-surface p-4 shadow-card">
              <div className="mb-4 flex items-center justify-between">
                <span className="font-extrabold text-white">
                  Move<span className="text-gold">Grades</span>
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-elevated"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 space-y-1 overflow-y-auto">
                {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                        isActive ? 'bg-gold/15 text-gold' : 'text-slate-300 hover:bg-elevated'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {t.nav[to] ?? label}
                  </NavLink>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-borderSubtle pt-3 text-xs text-slate-400">
                <Link to="/privacy">Privacy Policy</Link>
                <Link to="/terms">Terms</Link>
              </div>
            </div>
          </div>
        )}

        {/* Page Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 pb-24 sm:px-6 sm:py-6 lg:pb-8">
          {children}
        </main>

        {/* Web Footer */}
        <footer className="no-print hidden border-t border-borderSubtle bg-surface/50 px-6 py-4 text-xs text-slate-400 lg:flex lg:items-center lg:justify-between">
          <span>
            MoveGrades • Offline Stockfish 19 Chess Analysis Studio •{' '}
            <a href={SITE_CONFIG.siteUrl} className="text-gold hover:underline">
              {SITE_CONFIG.siteDisplay}
            </a>
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={SITE_CONFIG.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gold"
            >
              Source Code (GPL-3.0)
            </a>
            <Link to="/features" className="hover:text-gold">
              Features
            </Link>
            <Link to="/learn" className="hover:text-gold">
              Learn
            </Link>
            <Link to="/how-it-works" className="hover:text-gold">
              How It Works
            </Link>
            <Link to="/faq" className="hover:text-gold">
              FAQ
            </Link>
            <Link to="/support" className="hover:text-gold">
              Support
            </Link>
            <Link to="/download" className="hover:text-gold">
              Get Android App
            </Link>
            <Link to="/privacy" className="hover:text-gold">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-gold">
              Terms of Service
            </Link>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="no-print fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-borderSubtle bg-surface px-2 lg:hidden">
        {MOBILE_TABS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-semibold ${
                isActive ? 'text-gold' : 'text-slate-400'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
            {to === '/mistakes' && dueCount > 0 && (
              <span className="absolute right-1.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blunder px-1 font-mono text-[9px] font-bold text-white">
                {dueCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};
