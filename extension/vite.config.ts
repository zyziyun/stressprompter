// Builds the Chrome extension into dist-extension/: side panel, service worker,
// manifest, icons and the same CMU dictionary file the site ships.
import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';

const root = import.meta.dirname;
const repo = resolve(root, '..');
const out = resolve(repo, 'dist-extension');

export default defineConfig({
  root,
  base: './',
  publicDir: resolve(root, 'public'),
  build: {
    outDir: out,
    emptyOutDir: true,
    target: 'es2022',
    modulePreload: false,
    rollupOptions: {
      input: { panel: resolve(root, 'panel.html'), background: resolve(root, 'src/background.ts') },
      output: { entryFileNames: (c) => (c.name === 'background' ? 'background.js' : 'assets/[name]-[hash].js') },
    },
  },
  plugins: [
    {
      name: 'copy-shared-assets',
      apply: 'build',
      closeBundle() {
        mkdirSync(`${out}/dict`, { recursive: true });
        mkdirSync(`${out}/icons`, { recursive: true });
        for (const f of readdirSync(`${repo}/public/dict`)) copyFileSync(`${repo}/public/dict/${f}`, `${out}/dict/${f}`);
        for (const f of ['favicon-32.png', 'icon-192.png', 'icon-512.png']) copyFileSync(`${repo}/public/${f}`, `${out}/icons/${f}`);
      },
    },
  ],
});
