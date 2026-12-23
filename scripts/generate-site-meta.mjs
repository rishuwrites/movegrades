import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_SITE_URL = 'https://rishuwrites.github.io/movegrades';

export const SITEMAP_ROUTES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/features', changefreq: 'weekly', priority: '0.9' },
  { path: '/how-it-works', changefreq: 'monthly', priority: '0.8' },
  { path: '/import', changefreq: 'weekly', priority: '0.9' },
  { path: '/learn', changefreq: 'weekly', priority: '0.9' },
  { path: '/analyze', changefreq: 'weekly', priority: '0.9' },
  { path: '/mistakes', changefreq: 'weekly', priority: '0.8' },
  { path: '/brilliants', changefreq: 'weekly', priority: '0.8' },
  { path: '/benchmark', changefreq: 'weekly', priority: '0.8' },
  { path: '/openings', changefreq: 'weekly', priority: '0.8' },
  { path: '/play', changefreq: 'weekly', priority: '0.8' },
  { path: '/domination', changefreq: 'monthly', priority: '0.7' },
  { path: '/download', changefreq: 'weekly', priority: '0.9' },
  { path: '/faq', changefreq: 'monthly', priority: '0.7' },
  { path: '/support', changefreq: 'monthly', priority: '0.6' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.4' },
  { path: '/terms', changefreq: 'yearly', priority: '0.4' },
];

export function resolveSiteUrl(env = process.env) {
  const raw = (env.VITE_SITE_URL || '').trim() || DEFAULT_SITE_URL;
  return raw.replace(/\/+$/, '');
}

export function buildSitemapXml(siteUrl) {
  const urls = SITEMAP_ROUTES.map(
    (r) =>
      `  <url>\n    <loc>${siteUrl}${r.path}</loc>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`,
  ).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function buildRobotsTxt(siteUrl) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
}

export function buildManifestJson(siteUrl) {
  return JSON.stringify(
    {
      name: 'MoveGrades — Offline Chess Analysis Studio',
      short_name: 'MoveGrades',
      id: `${siteUrl}/`,
      description:
        'Every Move Graded. Instantly. 100% offline Stockfish 19 MoveGrades Accuracy chess analysis, coach commentary, Blunder & Brilliant Banks, and shareable review cards.',
      start_url: './',
      scope: './',
      display: 'standalone',
      background_color: '#0D0F14',
      theme_color: '#0D0F14',
      orientation: 'any',
      categories: ['games', 'education', 'sports'],
      icons: [
        {
          src: './icons/icon-192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any maskable',
        },
        {
          src: './icons/icon-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any maskable',
        },
        {
          src: './favicon.svg',
          sizes: 'any',
          type: 'image/svg+xml',
          purpose: 'any',
        },
      ],
    },
    null,
    2,
  ) + '\n';
}

export function generateDistSiteMeta(outDir, env = process.env) {
  const siteUrl = resolveSiteUrl(env);
  const customDomain = (env.VITE_CUSTOM_DOMAIN || '').trim();
  const absOut = path.resolve(outDir);

  fs.mkdirSync(absOut, { recursive: true });
  fs.writeFileSync(path.join(absOut, 'sitemap.xml'), buildSitemapXml(siteUrl), 'utf8');
  fs.writeFileSync(path.join(absOut, 'robots.txt'), buildRobotsTxt(siteUrl), 'utf8');
  fs.writeFileSync(path.join(absOut, 'manifest.json'), buildManifestJson(siteUrl), 'utf8');

  // Update ads.txt / app-ads.txt comment placeholders with active site URL
  const adsTxt = [
    `# MoveGrades ads.txt (${siteUrl}/ads.txt)`,
    '# Replace pub-0000000000000000 with your Google AdSense publisher ID before going live.',
    '# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0',
    '',
  ].join('\n');
  const appAdsTxt = [
    `# MoveGrades app-ads.txt (${siteUrl}/app-ads.txt)`,
    '# Replace pub-0000000000000000 with your Google AdMob publisher ID before going live.',
    '# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(absOut, 'ads.txt'), adsTxt, 'utf8');
  fs.writeFileSync(path.join(absOut, 'app-ads.txt'), appAdsTxt, 'utf8');

  // Create CNAME ONLY when VITE_CUSTOM_DOMAIN is explicitly set
  const cnamePath = path.join(absOut, 'CNAME');
  if (customDomain) {
    fs.writeFileSync(cnamePath, `${customDomain}\n`, 'utf8');
  } else if (fs.existsSync(cnamePath)) {
    fs.unlinkSync(cnamePath);
  }
}

// Allow running directly as CLI: node scripts/generate-site-meta.mjs [outDir]
if (import.meta.url === `file://${path.resolve(process.argv[1] || '').replace(/\\/g, '/')}`) {
  const target = process.argv[2] || 'dist';
  generateDistSiteMeta(target);
  console.log(`Generated site metadata in ${target} for ${resolveSiteUrl()}`);
}
