import './styles.css';
import { config } from './config.ts';
import { DICT_FILE } from './data/dict-file.ts';
import { SAMPLE_SCRIPT } from './data/sample.ts';
import { Dictionary, analyze, pairKey, countWords, type Token, type WordInfo } from './lib/stress.ts';
import { formatDuration } from './lib/follow.ts';
import { store, newId, titleOf, type ScriptDoc, type Settings } from './lib/storage.ts';
import { verifyCode } from './lib/license.ts';
import { renderTokens, esc, chunksHtml } from './ui/render.ts';
import { Prompter } from './ui/prompter.ts';
import { printMarked, printDrill } from './ui/print.ts';
import { track } from './lib/analytics.ts';
import { PAIR_LABELS } from './data/heteronyms.ts';

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;

const input = $<HTMLTextAreaElement>('#script-input');
const marked = $('#marked');
const stats = $('#stats');
const card = $('#card');
const dictStatus = $('#dict-status');
const wpmInput = $<HTMLInputElement>('#target-wpm');

const dict = new Dictionary();
let dictReady = false;
let settings: Settings = store.settings();
let doc: ScriptDoc = store.current() ?? { id: newId(), title: '', text: '', updated: Date.now() };
let tokens: Token[] = [];
let isPro = false;
let openCardIndex = -1;

// ---------- Pro ----------

async function checkPro(): Promise<void> {
  const code = store.license();
  isPro = !!code && (await verifyCode(code, config.licensePublicKey));
  document.body.classList.toggle('is-pro', isPro);
  if (isPro) $('#ad-slot').hidden = true;
}

const recentLimit = () => (isPro ? config.proRecentScripts : config.freeRecentScripts);

// ---------- rendering ----------

function mineSet(): Set<string> {
  return new Set(store.pitfalls().map((p) => p.key));
}

function refresh(): void {
  const text = input.value;
  const empty = !text.trim();
  $('#empty-state').hidden = !empty;
  if (empty) {
    marked.querySelector('.marked-body')?.remove();
    stats.textContent = '';
    tokens = [];
    return;
  }
  tokens = analyze(text, dict, { custom: isPro ? store.custom() : [], choices: store.choices(doc.id) });
  let body = marked.querySelector<HTMLDivElement>('.marked-body');
  if (!body) {
    body = document.createElement('div');
    body.className = 'marked-body';
    marked.appendChild(body);
  }
  body.innerHTML = renderTokens(tokens, { sayHints: settings.sayHints, mine: mineSet(), markAll: settings.markAll });
  marked.classList.toggle('dots', settings.dots);
  marked.classList.toggle('ipa-hover', settings.ipaHover);
  const words = tokens.filter((t): t is WordInfo => t.kind === 'word');
  const n = words.length;
  const terms = new Set(words.filter((w) => w.source === 'term').map((w) => w.key)).size;
  const pairs = words.filter((w) => w.pair).length;
  const guesses = words.filter((w) => w.source === 'guess' && w.syllables > 1).length;
  const parts = [`${n} word${n === 1 ? '' : 's'}`, `about ${formatDuration(n, settings.wpm)} at ${settings.wpm} wpm`];
  if (terms) parts.push(`${terms} tech name${terms === 1 ? '' : 's'}`);
  if (pairs) parts.push(`${pairs} noun/verb word${pairs === 1 ? '' : 's'}`);
  if (guesses && dictReady) parts.push(`${guesses} guess${guesses === 1 ? '' : 'es'}`);
  stats.textContent = parts.join(' · ');
}

let saveTimer = 0;
function flushSave(): void {
  clearTimeout(saveTimer);
  if (doc.text === input.value) return;
  doc = { ...doc, text: input.value, title: titleOf(input.value), updated: Date.now() };
  store.saveCurrent(doc);
  store.upsertRecent(doc, recentLimit());
}
function scheduleSave(): void {
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(flushSave, 600);
}
// Don't lose the last keystrokes when the tab closes or goes to the background.
window.addEventListener('pagehide', flushSave);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });

let renderTimer = 0;
input.addEventListener('input', () => {
  clearTimeout(renderTimer);
  renderTimer = window.setTimeout(refresh, input.value.length > 20000 ? 400 : 120);
  hideCard();
  scheduleSave();
});

// ---------- word card ----------

const SOURCE_LABEL: Record<string, string> = {
  cmu: 'CMU Pronouncing Dictionary',
  guess: 'Not in the dictionary. The stress is a guess from the spelling.',
  initialism: 'Said letter by letter, with the stress on the last letter.',
  custom: 'From your own word list.',
};
const CONF_LABEL: Record<string, string> = {
  official: 'Official: the project or company says this',
  reference: 'Reference: from a published source with IPA',
  usage: 'Usage varies: no official answer',
  dictionary: 'CMU Pronouncing Dictionary',
};

function showCard(index: number, anchor: HTMLElement): void {
  const t = tokens[index];
  if (!t || t.kind !== 'word') return;
  openCardIndex = index;
  const mine = mineSet().has(t.key);
  const syl = t.chunks.length > 1
    ? t.chunks.map((c, i) => `<span class="${i === t.primary ? 'p' : ''}">${esc(c)}</span>`).join('<i>·</i>')
    : `<span class="${t.primary === 0 ? 'p' : ''}">${esc(t.text)}</span>`;
  let source = '';
  if (t.term && t.term.conf !== 'dictionary') {
    const host = new URL(t.term.src).hostname.replace(/^www\./, '');
    source = `${esc(CONF_LABEL[t.term.conf])}. Source: <a href="${esc(t.term.src)}" target="_blank" rel="noopener">${esc(host)}</a>`;
  } else source = esc(SOURCE_LABEL[t.source] ?? '');
  if (t.derivedFrom && t.derivedFrom.toLowerCase() !== t.key) source += ` Built from <b>${esc(t.derivedFrom)}</b>.`;
  const labels = PAIR_LABELS[t.key] ?? ['noun', 'verb'];
  const pair = t.pair
    ? `<div class="c-pair" role="group" aria-label="Choose the reading">
        <button type="button" data-c="noun" aria-pressed="${t.pair.chosen === 'noun'}">${chunksHtml({ ...t, ...t.pair.noun })} <small>${esc(labels[0])}</small></button>
        <button type="button" data-c="verb" aria-pressed="${t.pair.chosen === 'verb'}">${chunksHtml({ ...t, ...t.pair.verb })} <small>${esc(labels[1])}</small></button>
      </div><p class="c-small">${t.pair.guessed ? 'Picked from the words around it. Tap the right one to lock it in.' : 'You chose this reading.'}</p>`
    : '';
  const canHear = t.hearable && 'speechSynthesis' in window;
  card.innerHTML = `
    <button type="button" class="c-close" data-c="close" aria-label="Close">×</button>
    <p class="c-word" id="card-word">${syl}</p>
    ${t.say ? `<p class="c-say">Say it: <b>${esc(t.say)}</b></p>` : ''}
    ${t.ipa ? `<p class="c-ipa">/${esc(t.ipa)}/</p>` : ''}
    ${t.term?.note ? `<p class="c-note">${esc(t.term.note)}</p>` : ''}
    ${pair}
    <p class="c-src">${source}</p>
    <div class="c-actions">
      ${canHear ? '<button type="button" data-c="hear">Hear it</button>' : t.say ? '<span class="c-small">Browser voices often get names like this wrong, so follow the respelling.</span>' : ''}
      <button type="button" data-c="pit">${mine ? 'Remove from pitfalls' : 'Add to my pitfalls'}</button>
    </div>`;
  card.hidden = false;
  document.body.classList.add('card-open');
  const r = anchor.getBoundingClientRect();
  const cw = Math.min(340, window.innerWidth - 24);
  card.style.width = `${cw}px`;
  const left = Math.max(12, Math.min(window.innerWidth - cw - 12, r.left + r.width / 2 - cw / 2));
  card.style.left = `${left + window.scrollX}px`;
  const below = r.bottom + 10 + window.scrollY;
  card.style.top = `${below}px`;
  const ch = card.offsetHeight;
  if (r.bottom + ch + 20 > window.innerHeight && r.top - ch - 10 > 0) card.style.top = `${r.top - ch - 10 + window.scrollY}px`;
  (card.querySelector('[data-c="hear"], [data-c="pit"]') as HTMLElement | null)?.focus({ preventScroll: true });
}

function hideCard(): void {
  if (card.hidden) return;
  card.hidden = true;
  document.body.classList.remove('card-open');
  const back = marked.querySelector<HTMLElement>(`[data-i="${openCardIndex}"]`);
  openCardIndex = -1;
  back?.focus?.({ preventScroll: true });
}

marked.addEventListener('click', (e) => {
  const w = (e.target as HTMLElement).closest<HTMLElement>('.w[data-i]');
  if (!w || !marked.contains(w)) return;
  const i = Number(w.dataset.i);
  if (openCardIndex === i && !card.hidden) { hideCard(); return; }
  showCard(i, w);
});
marked.addEventListener('keydown', (e) => {
  const w = (e.target as HTMLElement).closest<HTMLElement>('.w[data-i]');
  if (w && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); showCard(Number(w.dataset.i), w); }
});
// Make words reachable by keyboard without 2,000 tab stops: arrow keys move between words.
marked.addEventListener('focus', () => {
  if (document.activeElement === marked) {
    const first = marked.querySelector<HTMLElement>('.marked-body .w');
    if (first) { first.tabIndex = 0; }
  }
});
marked.addEventListener('keydown', (e) => {
  if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
  const all = Array.from(marked.querySelectorAll<HTMLElement>('.marked-body .w'));
  if (!all.length) return;
  const cur = (e.target as HTMLElement).closest<HTMLElement>('.w');
  let idx = cur ? all.indexOf(cur) : -1;
  idx = e.key === 'ArrowRight' ? Math.min(all.length - 1, idx + 1) : Math.max(0, idx - 1);
  all.forEach((w) => (w.tabIndex = -1));
  all[idx].tabIndex = 0;
  all[idx].focus();
  e.preventDefault();
});

card.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-c]');
  if (!b) return;
  const t = tokens[openCardIndex] as WordInfo | undefined;
  if (!t) return;
  const action = b.dataset.c;
  if (action === 'close') hideCard();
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
    store.savePitfalls(has ? list.filter((p) => p.key !== t.key) : [...list, { key: t.key, text: t.text }]);
    renderPitfalls();
    const idx = openCardIndex;
    refresh();
    const anchor = marked.querySelector<HTMLElement>(`[data-i="${idx}"]`);
    if (anchor) showCard(idx, anchor);
  } else if (action === 'noun' || action === 'verb') {
    const choices = store.choices(doc.id);
    choices[pairKey(tokens, openCardIndex)] = action;
    store.saveChoices(doc.id, choices);
    const idx = openCardIndex;
    refresh();
    const anchor = marked.querySelector<HTMLElement>(`[data-i="${idx}"]`);
    if (anchor) showCard(idx, anchor);
  }
});

document.addEventListener('click', (e) => {
  if (card.hidden) return;
  const t = e.target as HTMLElement;
  if (!card.contains(t) && !t.closest('.marked .w')) hideCard();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !card.hidden) hideCard();
});

// ---------- pitfalls ----------

function renderPitfalls(): void {
  const list = store.pitfalls();
  const ul = $('#pitfall-list');
  $('#pitfall-empty').hidden = list.length > 0;
  ul.innerHTML = list
    .map((p) => {
      const info = analyze(p.text, dict).find((t): t is WordInfo => t.kind === 'word');
      const shown = info ? chunksHtml(info) : esc(p.text);
      return `<li class="chip"><span class="chip-word">${shown}</span>${info?.say ? `<small>${esc(info.say)}</small>` : ''}<button type="button" data-remove="${esc(p.key)}" aria-label="Remove ${esc(p.text)}">×</button></li>`;
    })
    .join('');
}
$('#pitfall-list').addEventListener('click', (e) => {
  const key = (e.target as HTMLElement).closest<HTMLElement>('[data-remove]')?.dataset.remove;
  if (!key) return;
  store.savePitfalls(store.pitfalls().filter((p) => p.key !== key));
  renderPitfalls();
  refresh();
});

// ---------- recent scripts ----------

const recentMenu = $('#recent-menu');
const recentBtn = $('[data-action="toggle-recent"]');
function renderRecent(): void {
  const list = store.recent();
  if (!list.length) {
    recentMenu.innerHTML = '<p class="menu-empty">Scripts you write are kept here, on this device only.</p>';
    return;
  }
  recentMenu.innerHTML =
    list
      .map((d) => `<div class="menu-item"><button type="button" data-open="${d.id}"><b>${esc(d.title)}</b><small>${new Date(d.updated).toLocaleString()}</small></button><button type="button" class="menu-del" data-del="${d.id}" aria-label="Delete ${esc(d.title)}">Delete</button></div>`)
      .join('') +
    (isPro ? '' : `<p class="menu-empty">Free keeps your last ${config.freeRecentScripts} scripts. <button type="button" class="inline-btn" data-action="open-pro">Pro keeps ${config.proRecentScripts}</button>.</p>`);
}
function setRecentOpen(open: boolean): void {
  recentMenu.hidden = !open;
  recentBtn.setAttribute('aria-expanded', String(open));
  if (open) renderRecent();
}
recentMenu.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const openId = t.closest<HTMLElement>('[data-open]')?.dataset.open;
  const delId = t.closest<HTMLElement>('[data-del]')?.dataset.del;
  if (openId) {
    const d = store.recent().find((x) => x.id === openId);
    if (d) loadDoc(d);
    setRecentOpen(false);
  } else if (delId) {
    store.deleteRecent(delId);
    renderRecent();
  }
});
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (!recentMenu.hidden && !t.closest('.menu-wrap')) setRecentOpen(false);
});

function loadDoc(d: ScriptDoc): void {
  doc = d;
  input.value = d.text;
  store.saveCurrent(doc);
  refresh();
}

// ---------- settings ----------

function bindToggle(id: string, key: 'dots' | 'ipaHover' | 'sayHints' | 'markAll'): void {
  const el = $<HTMLInputElement>(id);
  el.checked = settings[key];
  el.addEventListener('change', () => {
    settings = { ...settings, [key]: el.checked };
    store.saveSettings(settings);
    refresh();
  });
}
bindToggle('#opt-dots', 'dots');
bindToggle('#opt-all', 'markAll');
bindToggle('#opt-ipa', 'ipaHover');
bindToggle('#opt-say', 'sayHints');
wpmInput.value = String(settings.wpm);
wpmInput.addEventListener('change', () => {
  const v = Math.max(60, Math.min(260, Number(wpmInput.value) || 140));
  wpmInput.value = String(v);
  settings = { ...settings, wpm: v };
  store.saveSettings(settings);
  refresh();
});

// ---------- dialogs ----------

const proDialog = $<HTMLDialogElement>('#pro-dialog');
function openPro(reason = ''): void {
  const buy = config.paypalUrl
    ? `<a class="primary" href="${esc(config.paypalUrl)}" target="_blank" rel="noopener">Pay ${config.proPrice} with PayPal</a>`
    : `<p class="muted">Pro checkout opens soon. Until then, every Pro feature is listed here so you know what is coming.</p>`;
  const contact = config.licenseContactEmail
    ? `After paying, you get a license code by email from ${esc(config.licenseContactEmail)}, usually within a day.`
    : config.paypalUrl ? 'After paying, you get a license code by email.' : '';
  proDialog.innerHTML = `
    <form method="dialog" class="d-body">
      <h2 id="pro-title">${isPro ? 'You have Pro. Thank you.' : `StressPrompter Pro, ${config.proPrice} once`}</h2>
      ${reason ? `<p class="d-reason">${esc(reason)}</p>` : ''}
      <ul class="d-list">
        <li><b>Export PDF</b> of your marked script, ready to print or put on a tablet</li>
        <li><b>Drill sheet</b> of your pitfall words with syllables, IPA and practice lines</li>
        <li><b>My words</b>: add your own name, your product or your team's jargon</li>
        <li><b>${config.proRecentScripts} recent scripts</b> instead of ${config.freeRecentScripts}</li>
        <li>No ads, ever</li>
      </ul>
      ${isPro ? '' : `<p class="d-small">No account and no subscription. ${contact} The code is checked inside your browser.</p>${buy}
      <label class="d-code">Have a license code?
        <input type="text" name="code" autocomplete="off" spellcheck="false" placeholder="SP1-…" aria-describedby="pro-msg" />
      </label>
      <p class="d-msg" id="pro-msg" role="status"></p>`}
      <div class="d-actions">
        ${isPro ? '' : '<button type="button" class="ghost" data-d="unlock">Unlock</button>'}
        <button type="submit" class="ghost">Close</button>
      </div>
    </form>`;
  proDialog.showModal();
  track('pro_open');
}
proDialog.addEventListener('click', async (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-d="unlock"]');
  if (b) {
    const field = proDialog.querySelector<HTMLInputElement>('input[name="code"]')!;
    const msg = proDialog.querySelector<HTMLElement>('.d-msg')!;
    const ok = await verifyCode(field.value, config.licensePublicKey);
    if (ok) {
      store.saveLicense(field.value.trim());
      await checkPro();
      msg.textContent = 'Pro is on. Thank you for supporting StressPrompter.';
      track('pro_unlock');
      refresh();
    } else {
      msg.textContent = 'That code did not check out. Copy the whole code from the email, starting with SP1.';
      field.setAttribute('aria-invalid', 'true');
      field.focus();
    }
  }
  if (e.target === proDialog) proDialog.close();
});

const customDialog = $<HTMLDialogElement>('#custom-dialog');
function openCustom(): void {
  const list = store.custom();
  customDialog.innerHTML = `
    <form method="dialog" class="d-body" id="custom-form">
      <h2 id="custom-title">My words</h2>
      <p class="d-small">Teach StressPrompter words it doesn't know, like your name or your product. Write how to say it with dashes between syllables and the stressed part in capitals.</p>
      <ul class="d-words">${list.map((c, i) => `<li><b>${esc(c.word)}</b> <span>${esc(c.say)}</span> <button type="button" class="ghost" data-rm="${i}">Remove</button></li>`).join('') || '<li class="muted">No words yet.</li>'}</ul>
      <div class="d-row">
        <label>Word <input name="word" required autocomplete="off" placeholder="Ziyun" /></label>
        <label>Say it as <input name="say" required autocomplete="off" placeholder="ZEE-yoon" pattern=".*[A-Z].*" title="Put the stressed part in capitals" /></label>
        <button type="button" class="ghost" data-add>Add</button>
      </div>
      <div class="d-actions"><button type="submit" class="ghost">Done</button></div>
    </form>`;
  customDialog.showModal();
}
customDialog.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t === customDialog) { customDialog.close(); return; }
  const rm = t.closest<HTMLElement>('[data-rm]')?.dataset.rm;
  if (rm !== undefined) {
    const list = store.custom();
    list.splice(Number(rm), 1);
    store.saveCustom(list);
    openCustom();
    refresh();
  }
  if (t.closest('[data-add]')) {
    const f = customDialog.querySelector<HTMLFormElement>('#custom-form')!;
    const word = (f.elements.namedItem('word') as HTMLInputElement).value.trim();
    const say = (f.elements.namedItem('say') as HTMLInputElement).value.trim();
    if (!word || !/[A-Z]/.test(say) || /\s/.test(word)) { f.reportValidity(); return; }
    store.saveCustom([...store.custom().filter((c) => c.word.toLowerCase() !== word.toLowerCase()), { word, say }]);
    openCustom();
    refresh();
  }
});
customDialog.addEventListener('close', () => customDialog.replaceChildren());

// ---------- actions ----------

let prompter: Prompter | null = null;
function startPrompter(): void {
  if (!input.value.trim()) {
    input.focus();
    stats.textContent = 'Paste or type a script first.';
    return;
  }
  hideCard();
  clearTimeout(renderTimer);
  refresh();
  flushSave();
  prompter = new Prompter({
    tokens,
    settings,
    mine: mineSet(),
    onSettings: (s) => { settings = s; store.saveSettings(s); wpmInput.value = String(s.wpm); },
    onClose: () => { prompter = null; refresh(); },
  });
  prompter.open();
  track('prompter_start', { words: countWords(tokens) });
}

document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')?.dataset.action;
  if (!a) return;
  switch (a) {
    case 'sample':
      if (input.value.trim() && input.value !== SAMPLE_SCRIPT) doc = { id: newId(), title: '', text: '', updated: Date.now() };
      input.value = SAMPLE_SCRIPT;
      doc = { ...doc, text: SAMPLE_SCRIPT, title: 'Sample script', updated: Date.now() };
      store.saveCurrent(doc);
      refresh();
      track('sample');
      break;
    case 'new':
      doc = { id: newId(), title: '', text: '', updated: Date.now() };
      input.value = '';
      store.saveCurrent(doc);
      refresh();
      input.focus();
      break;
    case 'toggle-recent':
      setRecentOpen(Boolean(recentMenu.hidden));
      break;
    case 'start':
      startPrompter();
      break;
    case 'open-pro':
      setRecentOpen(false);
      openPro();
      break;
    case 'export-pdf':
      if (!input.value.trim()) { stats.textContent = 'Paste or type a script first.'; break; }
      if (!isPro) { openPro('Export PDF is part of Pro.'); break; }
      clearTimeout(renderTimer);
      refresh();
      printMarked(tokens, titleOf(input.value));
      track('export_pdf');
      break;
    case 'export-drill':
      if (!isPro) { openPro('The drill sheet is part of Pro.'); break; }
      if (!store.pitfalls().length) { openPitfallHint(); break; }
      printDrill(store.pitfalls().map((p) => analyze(p.text, dict).find((t): t is WordInfo => t.kind === 'word')!).filter(Boolean));
      track('export_drill');
      break;
    case 'open-custom':
      if (!isPro) { openPro('My words is part of Pro.'); break; }
      openCustom();
      break;
  }
});

function openPitfallHint(): void {
  $('#pitfall-empty').hidden = false;
  $('#pitfall-empty').classList.add('nudge');
  setTimeout(() => $('#pitfall-empty').classList.remove('nudge'), 1200);
}

document.addEventListener('keydown', (e) => {
  if (prompter) return;
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); startPrompter(); }
});

// ---------- support link, ads ----------

const adsOn = (): boolean => Boolean(config.adsenseClient) && Boolean(config.adsenseSlot) && !isPro;

function setupMoney(): void {
  const support = $<HTMLAnchorElement>('#support-link');
  if (config.paypalUrl) {
    support.href = config.paypalUrl;
    support.textContent = 'Support';
  } else {
    support.href = config.repoUrl;
  }
  document.querySelectorAll('[data-price]').forEach((el) => (el.textContent = config.proPrice));
  if (config.adsenseClient && config.adsenseSlot && !isPro) {
    const slot = $('#ad-slot');
    slot.hidden = false;
    slot.innerHTML = `<p class="ad-label">Advertisement</p><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(config.adsenseClient)}" data-ad-slot="${esc(config.adsenseSlot)}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
    const s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(config.adsenseClient)}`;
    document.head.appendChild(s);
    ((window as unknown as { adsbygoogle: unknown[] }).adsbygoogle ||= []).push({});
  }
}

// ---------- boot ----------

async function loadDictionary(): Promise<void> {
  try {
    const res = await fetch(DICT_FILE);
    if (!res.ok) throw new Error(String(res.status));
    dict.load(await res.text());
    dictReady = true;
    dictStatus.hidden = true;
    refresh();
    renderPitfalls();
    document.body.dataset.dict = 'ready';
  } catch {
    dictStatus.textContent = 'The pronunciation dictionary did not load. Check your connection and reload. Tech names still work.';
    dictStatus.classList.add('error');
  }
}

async function boot(): Promise<void> {
  input.value = doc.text;
  await checkPro();
  setupMoney();
  refresh();
  renderPitfalls();
  void loadDictionary();
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    const { registerSW } = await import('virtual:pwa-register');
    registerSW({ immediate: true });
  }
}
void boot();
