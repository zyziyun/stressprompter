import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'node:path';
import { config } from './src/core/config.ts';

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
      transformIndexHtml: (html) => html.replaceAll('%SITE%', config.siteUrl).replaceAll('%REPO%', config.repoUrl),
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
        background_color: '#f9f9f8',
        theme_color: '#f9f9f8',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,txt,webmanifest}'],
        globIgnores: ['og.png', 'words/**'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/words\//, /^\/privacy/, /^\/licenses/, /^\/404/, /^\/health/, /^\/_vercel/],
      },
    }),
  ],
});
