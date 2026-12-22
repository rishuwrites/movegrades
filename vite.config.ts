import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { generateDistSiteMeta, resolveSiteUrl } from './scripts/generate-site-meta.mjs';

export default defineConfig(({ mode }) => {
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), '') };
  const siteUrl = resolveSiteUrl(env);
  const configuredBase = (env.VITE_BASE_PATH || '').trim();

  return {
    ...(configuredBase ? { base: configuredBase } : {}),
    plugins: [
      react(),
      {
        name: 'movegrades-site-meta',
        transformIndexHtml(html) {
          return html.replaceAll('__SITE_URL__', siteUrl);
        },
        closeBundle() {
          generateDistSiteMeta('dist', env);
        },
      },
    ],
    build: {
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom'],
            chess: ['chess.js'],
            icons: ['lucide-react'],
          },
        },
      },
    },
    worker: {
      format: 'es',
    },
  };
});
