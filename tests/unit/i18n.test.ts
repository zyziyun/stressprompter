import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { en } from '../../src/core/i18n/en.ts';
import { LOCALES, MESSAGES, detectLocale, localePath, makeT, stripLocale, fillTemplate } from '../../src/core/i18n/index.ts';
import { hreflangTags } from '../../scripts/i18n-html.ts';
import { TERMS } from '../../src/core/data/terms.ts';
import { noteFor } from '../../src/core/i18n/notes.ts';

const tokens = (s: string) => [...s.matchAll(/\{\{@[^}]+\}\}|\{\w+\}|%REPO%|&#10;|<\/?[a-z]+[^>]*>/g)].map((m) => m[0]).sort();

describe('messages', () => {
  it.each(LOCALES)('%s has every key and no extra ones', (l) => {
    expect(Object.keys(MESSAGES[l]).sort()).toEqual(Object.keys(en).sort());
  });
  it.each(LOCALES.filter((l) => l !== 'en'))('%s keeps placeholders, links and tags', (l) => {
    for (const [k, v] of Object.entries(en)) {
      const tr = (MESSAGES[l] as Record<string, string>)[k];
      const want = tokens(v);
      const got = tokens(tr);
      // zh drops the plural pipe, so it may carry the {n} once instead of twice.
      expect(l === 'zh' ? [...new Set(got)] : got, `${l} ${k}`).toEqual(l === 'zh' ? [...new Set(want)] : want);
      expect(tr, `${l} ${k}`).not.toMatch(/—/);
    }
  });
  it('plural forms pick by count', () => {
    expect(makeT('en')('stats.words', { n: 1 })).toBe('1 word');
    expect(makeT('en')('stats.words', { n: 3 })).toBe('3 words');
    expect(makeT('fr')('stats.words', { n: 0 })).not.toContain('|');
    expect(makeT('zh')('stats.words', { n: 3 })).toContain('3');
  });
});

describe('paths', () => {
  it('English stays at the root, others get a prefix', () => {
    expect(localePath('en', '/words/vite/')).toBe('/words/vite/');
    expect(localePath('zh', '/words/vite/')).toBe('/zh/words/vite/');
    expect(localePath('fr', '/zh/privacy.html')).toBe('/fr/privacy.html');
    expect(stripLocale('/es/')).toBe('/');
  });
  it('browser languages map to a locale or nothing', () => {
    expect(detectLocale(['zh-CN', 'en'])).toBe('zh');
    expect(detectLocale(['de-DE', 'fr-CA'])).toBe('fr');
    expect(detectLocale(['de-DE'])).toBeNull();
  });
  it('hreflang lists all four plus x-default', () => {
    const h = hreflangTags('https://x.test', '/words/');
    expect(h.match(/hreflang=/g)).toHaveLength(5);
    expect(h).toContain('hreflang="x-default" href="https://x.test/words/"');
    expect(h).toContain('href="https://x.test/zh/words/"');
  });
});

describe('templates', () => {
  it.each(['index.html', 'privacy.html', 'licenses.html'])('%s has no user-facing English outside placeholders', (f) => {
    const html = readFileSync(f, 'utf8');
    for (const l of LOCALES) expect(fillTemplate(html, l)).not.toMatch(/\{\{[a-z]+\.[\w.]+\}\}/);
    const text = html
      .replace(/<script[\s\S]*?<\/script>|<pre[\s\S]*?<\/pre>|<figure[\s\S]*?<\/figure>|<p class="legend-example">[\s\S]*?<\/p>/g, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\{\{[^}]+\}\}/g, ' ');
    const words = text.match(/[A-Za-z][a-z]{2,}(?:[ ]+[a-z]{2,}){2,}/g) ?? [];
    expect(words).toEqual([]);
  });
});

describe('term notes', () => {
  it.each(['zh', 'fr', 'es'] as const)('%s note exists for every noted term', (l) => {
    const missing = TERMS.filter((t) => t.note && noteFor(l, t) === t.note).map((t) => t.word);
    expect(missing).toEqual([]);
  });
});
