export const DEFAULT_SITE_URL: string;
export const SITEMAP_ROUTES: Array<{ path: string; changefreq: string; priority: string }>;
export function resolveSiteUrl(env?: Record<string, string | undefined>): string;
export function buildSitemapXml(siteUrl: string): string;
export function buildRobotsTxt(siteUrl: string): string;
export function buildManifestJson(siteUrl: string): string;
export function generateDistSiteMeta(outDir: string, env?: Record<string, string | undefined>): void;
