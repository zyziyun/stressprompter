import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'node:path';
import { config } from './src/core/config.ts';
import { LOCALES } from './src/core/i18n/index.ts';
import { renderLocale } from './scripts/i18n-html.ts';
import { light } from './src/core/tokens.ts';

const PAGES: Record<string, string> = { 'index.html': '/', 'privacy.html': '/privacy', 'licenses.html': '/licenses' };

export default defineConfig({
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        privacy: resolve(import.meta.dirname, 'privacy.html'),
        licenses: resolve(import.meta.dirname, 'licenses.html'),
      },
    },
  },
  plugins: [
    {
      // One place for the site and repo URLs: src/config.ts.
      name: 'site-urls',
      transformIndexHtml: (html) => html.replaceAll('%SITE%', config.siteUrl).replaceAll('%REPO%', config.repoUrl).replaceAll('%THEME%', light.paper),
    },
    {
      // Dev server: serve /, /zh/, /fr/, /es/ and the static pages filled with the right locale.
      name: 'i18n-dev',
      apply: 'serve',
      transformIndexHtml: (html, ctx) => {
        const m = /^\/(zh|fr|es)(\/.*)?$/.exec(ctx.originalUrl?.split('?')[0] ?? '/');
        const locale = (m?.[1] ?? 'en') as (typeof LOCALES)[number];
        const file = ctx.path.replace(/^\//, '');
        return renderLocale(html, locale, PAGES[file] ?? '/');
      },
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          const m = /^\/(zh|fr|es)(\/[^?]*)?(\?.*)?$/.exec(req.url ?? '');
          if (m && !/\.(?!html)\w+$/.test(m[2] ?? '')) req.url = (m[2] && m[2] !== '/' ? m[2] : '/index.html') + (m[3] ?? '');
          // Clean URLs, as Cloudflare Pages serves them: /privacy is privacy.html.
          req.url = (req.url ?? '').replace(/^\/(privacy|licenses)(?=$|\?)/, '/$1.html');
          next();
        });
      },
    },
    {
      // Build: one copy of each page per locale. English stays at the root.
      name: 'i18n-build',
      apply: 'build',
      enforce: 'post',
      generateBundle(_opts, bundle) {
        for (const [file, enPath] of Object.entries(PAGES)) {
          const asset = bundle[file];
          if (!asset || asset.type !== 'asset') continue;
          const html = String(asset.source);
          for (const l of LOCALES) {
            const out = renderLocale(html, l, enPath);
            if (l === 'en') asset.source = out;
            else this.emitFile({ type: 'asset', fileName: `${l}/${file}`, source: out });
          }
        }
      },
    },
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      includeAssets: ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'StressPrompter',
        short_name: 'StressPrompter',
        description: 'A teleprompter that marks word stress for non-native English speakers.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: light.paper,
        theme_color: light.paper,
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,txt,webmanifest}'],
        globIgnores: ['og.png', 'words/**', '*/words/**', '*/privacy.html', '*/licenses.html'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: '/index.html',
        // Only the English home page falls back to the cached app; /zh/, /fr/ and /es/ are precached as their own pages.
        navigateFallbackAllowlist: [/^\/(\?.*)?$/],
        navigateFallbackDenylist: [/^\/words\//, /^\/privacy/, /^\/licenses/, /^\/404/, /^\/health/, /^\/_vercel/],
      },
    }),
  ],
});
