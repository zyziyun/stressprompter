// Print views for Pro exports. The browser's own "Save as PDF" makes the file,
// so nothing is uploaded anywhere.
import type { Token, WordInfo } from '../core/lib/stress.ts';
import { t, locale } from './i18n.ts';
import { noteFor } from '../core/i18n/notes.ts';
import { renderTokens, esc, chunksHtml } from './render.ts';

const root = () => document.getElementById('print-root') as HTMLDivElement;

function printNow(html: string, title: string): void {
  const r = root();
  r.innerHTML = html;
  const old = document.title;
  document.title = title;
  document.body.classList.add('printing');
  const done = () => {
    document.body.classList.remove('printing');
    document.title = old;
    r.innerHTML = '';
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  window.print();
  // Some browsers don't fire afterprint; clean up anyway.
  setTimeout(() => { if (document.body.classList.contains('printing')) done(); }, 60000);
}

export function printMarked(tokens: Token[], title: string): void {
  const words = tokens.filter((t): t is WordInfo => t.kind === 'word');
  const seen = new Set<string>();
  const notes = words.filter((w) => (w.source === 'term' || w.term) && !seen.has(w.key) && seen.add(w.key));
  const glossary = notes.length
    ? `<h2>${t('print.watch')}</h2><table class="pr-gloss"><thead><tr><th>${t('print.word')}</th><th>${t('print.say')}</th><th>${t('print.ipa')}</th><th>${t('print.note')}</th></tr></thead><tbody>${notes
        .map((w) => `<tr><td>${chunksHtml(w)}</td><td>${esc(w.say ?? '')}</td><td>${w.ipa ? `/${esc(w.ipa)}/` : ''}</td><td>${esc(w.term ? noteFor(locale, w.term) : '')}</td></tr>`)
        .join('')}</tbody></table>`
    : '';
  printNow(
    `<article class="pr-doc"><header><h1>${esc(title)}</h1><p>${words.length} words. Stressed syllables are bold and underlined. Marked with StressPrompter.</p></header>
      <div class="pr-text">${renderTokens(tokens, { sayHints: true, mine: new Set() })}</div>${glossary}</article>`,
    `${title} (marked)`,
  );
}

export function printDrill(words: WordInfo[]): void {
  printNow(
    `<article class="pr-doc"><header><h1>${t('print.drillTitle')}</h1><p>${t('print.drillIntro')}</p></header>
      <table class="pr-drill"><thead><tr><th>${t('print.word')}</th><th>${t('print.say')}</th><th>${t('print.ipa')}</th><th>${t('print.yours')}</th></tr></thead><tbody>${words
        .map((w) => `<tr><td>${chunksHtml(w)}</td><td>${esc(w.say ?? '')}</td><td>${w.ipa ? `/${esc(w.ipa)}/` : ''}</td><td class="pr-line"></td></tr>`)
        .join('')}</tbody></table></article>`,
    t('print.drillDoc'),
  );
}
