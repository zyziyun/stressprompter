import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast, dark, light, toCss } from '../../src/core/tokens.ts';

describe('design tokens', () => {
  it('tokens.css is generated from core/tokens.ts', () => {
    expect(readFileSync('src/tokens.css', 'utf8')).toBe(toCss());
  });

  it('no stray hex colors in stylesheets', () => {
    for (const f of ['src/styles.css', 'src/page.css', 'src/word-page.css']) {
      expect(readFileSync(f, 'utf8').match(/#[0-9a-f]{3,8}\b|rgba?\(/gi), f).toBeNull();
    }
  });

  it.each([
    ['ink on paper', light.ink, light.paper, 4.5],
    ['ink-2 on paper', light['ink-2'], light.paper, 4.5],
    ['ink-2 on card', light['ink-2'], light.card, 4.5],
    ['stress on card', light.stress, light.card, 4.5],
    ['stress on stress-bg (bold marked text, 26px+)', light.stress, light['stress-bg'], 3],
    ['card on stress button', light.card, light.stress, 4.5],
    ['flag on flag-bg', light.flag, light['flag-bg'], 4.5],
    ['ok on ok-bg', light.ok, light['ok-bg'], 4.5],
    ['error on card', light.error, light.card, 4.5],
    ['line-strong border on card', light['line-strong'], light.card, 1.3],
    ['focus ring on paper', light.focus, light.paper, 2.0],
    ['guess on card (large type)', light.guess, light.card, 3],
    ['dark ink on bg', dark.ink, dark.bg, 4.5],
    ['dark ink-2 on panel', dark['ink-2'], dark.panel, 4.5],
    ['dark stress on bg', dark.stress, dark.bg, 4.5],
    ['dark say on bg', dark.say, dark.bg, 4.5],
    ['dark warn on panel', dark.warn, dark.panel, 4.5],
    ['dark muted on bg (UI)', dark.muted, dark.bg, 3],
  ])('%s meets %s:1', (_n, fg, bg, min) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(min);
  });
});
