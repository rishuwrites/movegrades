export const DEFAULT_SITE_URL = 'https://rishuwrites.github.io/movegrades';
export const DEFAULT_UPDATE_URL =
  'https://raw.githubusercontent.com/rishuwrites/movegrades/main/public/version.json';

function normalizeSiteUrl(raw: string | undefined): string {
  const value = (raw || '').trim();
  const base = value || DEFAULT_SITE_URL;
  return base.replace(/\/+$/, '');
}

const siteUrl = normalizeSiteUrl(import.meta.env.VITE_SITE_URL);
const customDomain = (import.meta.env.VITE_CUSTOM_DOMAIN || '').trim();

let siteHost = '';
try {
  siteHost = new URL(siteUrl).hostname.toLowerCase();
} catch {
  siteHost = new URL(DEFAULT_SITE_URL).hostname.toLowerCase();
}

export const SITE_CONFIG = {
  /** Full canonical origin + optional base path, no trailing slash. */
  siteUrl,
  /** Hostname derived from siteUrl (used for display & update host allow-list). */
  siteHost,
  /** Human-readable display label (host + optional path, no protocol). */
  siteDisplay: siteUrl.replace(/^https?:\/\//i, ''),
  /** Optional custom domain (only set once you own it). */
  customDomain,
  /** Update check manifest URL for Android builds. */
  updateUrl: (import.meta.env.VITE_UPDATE_URL || '').trim() || DEFAULT_UPDATE_URL,
  /** Canonical app package ID for Android builds. */
  androidPackageId: 'com.movegrades.app',
  /** Repo URL for source links, releases, and third-party notices. */
  repoUrl: 'https://github.com/rishuwrites/movegrades',
} as const;

export function sitePageUrl(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (clean === '/') return `${SITE_CONFIG.siteUrl}/`;
  return `${SITE_CONFIG.siteUrl}${clean}`;
}
