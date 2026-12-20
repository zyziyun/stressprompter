import { pairKey, type WordInfo } from '../core/lib/stress.ts';
import { store } from './store.ts';
import { track } from './analytics.ts';
import { PAIR_LABELS } from '../core/data/heteronyms.ts';
import { esc, chunksHtml } from './render.ts';
import { t as tr, locale } from './i18n.ts';
import type { MessageKey } from '../core/i18n/index.ts';
import { noteFor } from '../core/i18n/notes.ts';
import type { Term } from '../core/data/terms.ts';

const noteOf = (term: Term) => noteFor(locale, term);
import type { AppContext } from './context.ts';

const SOURCE_KEY: Record<string, MessageKey> = {
  cmu: 'src.cmu', guess: 'src.guess', initialism: 'src.initialism', custom: 'src.custom', unverified: 'src.unverified',
};

/** The pop-up card for one word: syllables, respelling, IPA, source, noun or verb, pitfalls. */
export function setupCard(ctx: AppContext, card: HTMLElement) {
  let openIndex = -1;

  function show(index: number, anchor: HTMLElement): void {
    const t = ctx.tokens()[index];
    if (!t || t.kind !== 'word') return;
    track('word_card');
    openIndex = index;
    const mine = ctx.mineSet().has(t.key);
    const syl = t.chunks.length > 1
      ? t.chunks.map((c, i) => `<span class="${i === t.primary ? 'p' : ''}">${esc(c)}</span>`).join('<i>·</i>')
      : `<span class="${t.primary === 0 ? 'p' : ''}">${esc(t.text)}</span>`;
    let source = '';
    if (t.term && t.term.conf !== 'dictionary') {
      const host = new URL(t.term.src).hostname.replace(/^www\./, '');
      source = `${esc(tr(`conf.${t.term.conf}` as MessageKey))}. ${tr('card.source')} <a href="${esc(t.term.src)}" target="_blank" rel="noopener">${esc(host)}</a>`;
    } else source = SOURCE_KEY[t.source] ? esc(tr(SOURCE_KEY[t.source])) : '';
    if (t.derivedFrom && t.derivedFrom.toLowerCase() !== t.key) source += ` ${tr('card.builtFrom', { word: esc(t.derivedFrom) })}`;
    const labels = PAIR_LABELS[t.key] ?? [tr('card.noun'), tr('card.verb')];
    const pair = t.pair
      ? `<div class="c-pair" role="group" aria-label="${esc(tr('card.chooseReading'))}">
          <button type="button" data-c="noun" aria-pressed="${t.pair.chosen === 'noun'}">${chunksHtml({ ...t, ...t.pair.noun })} <small>${esc(labels[0])}</small></button>
          <button type="button" data-c="verb" aria-pressed="${t.pair.chosen === 'verb'}">${chunksHtml({ ...t, ...t.pair.verb })} <small>${esc(labels[1])}</small></button>
        </div><p class="c-small">${t.pair.guessed ? tr('card.pairGuessed') : tr('card.pairChosen')}</p>`
      : '';
    const canHear = t.hearable && 'speechSynthesis' in window;
    card.innerHTML = `
      <button type="button" class="c-close" data-c="close" aria-label="${esc(tr('card.close'))}">×</button>
      <p class="c-word" id="card-word">${syl}</p>
      ${t.say ? `<p class="c-say">${tr('card.sayIt')} <b>${esc(t.say)}</b></p>` : ''}
      ${t.term?.wrong ? `<p class="c-wrong">${esc(tr('card.wrong', { wrong: t.term.wrong }))}</p>` : ''}
      ${t.ipa ? `<p class="c-ipa">/${esc(t.ipa)}/</p>` : ''}
      ${t.term?.note ? `<p class="c-note">${esc(noteOf(t.term))}</p>` : ''}
      ${pair}
      <p class="c-src">${source}</p>
      <div class="c-actions">
        ${canHear ? `<button type="button" data-c="hear">${tr('card.hear')}</button>` : t.say ? `<span class="c-small">${tr('card.noVoice')}</span>` : ''}
        <button type="button" data-c="pit">${mine ? tr('card.removePit') : tr('card.addPit')}</button>
      </div>`;
    card.hidden = false;
    document.body.classList.add('card-open');
    const r = anchor.getBoundingClientRect();
    const cw = Math.min(380, window.innerWidth - 24);
    card.style.width = `${cw}px`;
    const left = Math.max(12, Math.min(window.innerWidth - cw - 12, r.left + r.width / 2 - cw / 2));
    card.style.left = `${left + window.scrollX}px`;
    card.style.top = `${r.bottom + 10 + window.scrollY}px`;
    const ch = card.offsetHeight;
    if (r.bottom + ch + 20 > window.innerHeight && r.top - ch - 10 > 0) card.style.top = `${r.top - ch - 10 + window.scrollY}px`;
    (card.querySelector('[data-c="hear"], [data-c="pit"]') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  function hide(): void {
    if (card.hidden) return;
    card.hidden = true;
    document.body.classList.remove('card-open');
    const back = ctx.marked.querySelector<HTMLElement>(`[data-i="${openIndex}"]`);
    openIndex = -1;
    back?.focus?.({ preventScroll: true });
  }

  function reshow(idx: number): void {
    ctx.refresh();
    const anchor = ctx.marked.querySelector<HTMLElement>(`[data-i="${idx}"]`);
    if (anchor) show(idx, anchor);
  }

  const { marked } = ctx;
  marked.addEventListener('click', (e) => {
    const w = (e.target as HTMLElement).closest<HTMLElement>('.w[data-i]');
    if (!w || !marked.contains(w)) return;
    const i = Number(w.dataset.i);
    if (openIndex === i && !card.hidden) { hide(); return; }
    show(i, w);
  });
  // Words are reachable by keyboard without 2,000 tab stops: arrow keys move between words.
  marked.addEventListener('focus', () => {
    if (document.activeElement !== marked) return;
    const first = marked.querySelector<HTMLElement>('.marked-body .w');
    if (first) first.tabIndex = 0;
  });
  marked.addEventListener('keydown', (e) => {
    const w = (e.target as HTMLElement).closest<HTMLElement>('.w[data-i]');
    if (w && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); show(Number(w.dataset.i), w); return; }
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const all = Array.from(marked.querySelectorAll<HTMLElement>('.marked-body .w'));
    if (!all.length) return;
    let idx = w ? all.indexOf(w) : -1;
    idx = e.key === 'ArrowRight' ? Math.min(all.length - 1, idx + 1) : Math.max(0, idx - 1);
    all.forEach((x) => (x.tabIndex = -1));
    all[idx].tabIndex = 0;
    all[idx].focus();
    e.preventDefault();
  });

  card.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-c]');
    const tokens = ctx.tokens();
    const t = tokens[openIndex] as WordInfo | undefined;
    if (!b || !t) return;
    const action = b.dataset.c;
    if (action === 'close') hide();
    else if (action === 'hear') {
      const u = new SpeechSynthesisUtterance(t.text);
      u.lang = 'en-US';
      u.rate = 0.85;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
      track('hear');
    } else if (action === 'pit') {
      const list = store.pitfalls();
      const has = list.some((p) => p.key === t.key);
      if(!has)track('pitfall');
      store.savePitfalls(has ? list.filter((p) => p.key !== t.key) : [...list, { key: t.key, text: t.text }]);
      ctx.renderPitfalls();
      reshow(openIndex);
    } else if (action === 'noun' || action === 'verb') {
      const choices = store.choices(ctx.docId());
      choices[pairKey(tokens, openIndex)] = action;
      store.saveChoices(ctx.docId(), choices);
      reshow(openIndex);
    }
  });

  document.addEventListener('click', (e) => {
    if (card.hidden) return;
    const t = e.target as HTMLElement;
    if (!card.contains(t) && !t.closest('.marked .w')) hide();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !card.hidden) hide();
  });

  return { hide };
}
