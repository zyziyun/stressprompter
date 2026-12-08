import type { Token, WordInfo } from '../core/lib/stress.ts';
import { makeT, type T } from '../core/i18n/index.ts';

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export interface RenderOptions { sayHints: boolean; mine: Set<string>; markAll?: boolean; t?: T }
const EN = makeT('en');

/**
 * Smart marking skips two-syllable words stressed on the first syllable
 * (DA-ta, HAP-py). That is the default English pattern and the one people
 * rarely get wrong, so marking it only adds noise to the prompter.
 */
export function isTricky(t: WordInfo): boolean {
  if (t.source !== 'cmu') return true;
  if (t.term || t.pair) return true;
  return t.syllables >= 3 || t.primary > 0;
}

export function wordClasses(t: WordInfo, mine: Set<string>, markAll = true): string {
  const c = ['w'];
  if (!markAll && !isTricky(t)) c.push('quiet');
  if (t.primary >= 0 && t.chunks.length > 1) c.push('multi');
  if (t.source === 'term' || t.source === 'custom') c.push('term');
  if (t.term && t.term.conf === 'dictionary') c.push('flag');
  if (t.source === 'guess' && t.syllables > 1) c.push('guess');
  if (t.source === 'unverified') c.push('unverified');
  if (t.pair) c.push('pair', t.pair.chosen);
  if (mine.has(t.key)) c.push('mine');
  return c.join(' ');
}

export function chunksHtml(t: WordInfo): string {
  if (t.chunks.length === 1) {
    const whole = t.primary === 0 && (t.syllables > 1 || t.source === 'initialism');
    return `<span class="sy${whole ? ' p' : ''}">${esc(t.chunks[0])}</span>`;
  }
  return t.chunks
    .map((c, i) => `<span class="sy${i === t.primary ? ' p' : ''}${t.secondary.includes(i) ? ' s2' : ''}">${esc(c)}</span>`)
    .join('');
}

/** What a screen reader hears for a word: the word, then where the stress is. */
export function spokenLabel(t: WordInfo, quiet: boolean, tr: T = EN): string {
  if (t.say && (t.ruby || t.source === 'term')) return tr('aria.say', { word: t.text, say: t.say });
  if (!quiet && t.chunks.length > 1 && t.primary >= 0) return tr('aria.stress', { word: t.text, syl: t.chunks[t.primary] });
  return t.text;
}

/** Render analyzed tokens. Word elements carry data-i (token index) and data-n (word number). */
export function renderTokens(tokens: Token[], opts: RenderOptions): string {
  let html = '';
  let n = 0;
  tokens.forEach((t, i) => {
    if (t.kind === 'gap') {
      html += esc(t.text).replace(/\n[ \t]*\n\s*/g, '<span class="para"></span>').replace(/\n/g, '<br>');
      return;
    }
    const cls = wordClasses(t, opts.mine, opts.markAll ?? true);
    const ipa = t.ipa ? ` data-ipa="/${esc(t.ipa)}/"` : '';
    const label = spokenLabel(t, cls.includes('quiet'), opts.t);
    const attrs = `class="${cls}" data-i="${i}" data-n="${n++}"${ipa} role="button" tabindex="-1" aria-label="${esc(label)}"`;
    if (t.say && t.ruby && opts.sayHints) {
      html += `<span ${attrs.replace('class="', 'class="hinted ')}>${chunksHtml(t)}<span class="hint" aria-hidden="true">${esc(t.say)}</span></span>`;
    } else {
      html += `<span ${attrs}>${chunksHtml(t)}</span>`;
    }
  });
  return html;
}
