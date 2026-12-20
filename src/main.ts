import './styles.css';
import './studio.css';
import { config } from './core/config.ts';
import { DICT_FILE } from './core/data/dict-file.ts';
import { drills } from './core/data/rehearsal.ts';
import { SAMPLES } from './core/data/sample.ts';
import { EXAMPLES } from './core/data/examples.ts';
import { TERMS, slugOf } from './core/data/terms.ts';
import { Dictionary, analyze, countWords, type Token, type WordInfo } from './core/lib/stress.ts';
import { formatDuration } from './core/lib/follow.ts';
import { store, newId, titleOf, type ScriptDoc, type Settings } from './ui/store.ts';
import { verifyCode } from './core/lib/license.ts';
import { track } from './ui/analytics.ts';
import { renderTokens, esc, chunksHtml } from './ui/render.ts';
import { Prompter } from './ui/prompter.ts';
import { spaceHints } from './ui/hints.ts';
import { printMarked, printDrill } from './ui/print.ts';
import { setupCard } from './ui/card.ts';
import { setupRecent } from './ui/recent.ts';
import { setupProDialog, setupCustomDialog } from './ui/dialogs.ts';
import { setupMoney } from './ui/money.ts';
import { setupXcard } from './ui/xcard.ts';
import { $ } from './ui/dom.ts';
import { t } from './ui/i18n.ts';
import type { AppContext } from './ui/context.ts';

const input = $<HTMLTextAreaElement>('#script-input');
const marked = $('#marked');
const stats = $('#stats');
const dictStatus = $('#dict-status');
const wpmInput = $<HTMLInputElement>('#target-wpm');
const xcard = setupXcard($('.workspace'), () => [marked, $('#start-btn'), $('#card')]);

const dict = new Dictionary();
let dictReady = false;
let settings: Settings = store.settings();
let doc: ScriptDoc = store.current() ?? { id: newId(), title: '', text: '', updated: Date.now() };
let tokens: Token[] = [];
let isPro = false;

async function checkPro(): Promise<void> {
  const code = store.license();
  isPro = !!code && (await verifyCode(code, config.licensePublicKey));
  document.body.classList.toggle('is-pro', isPro);
  if (isPro) $('#ad-slot').hidden = true;
}

const mineSet = () => new Set(store.pitfalls().map((p) => p.key));

// ---------- rendering ----------

function refresh(): void {
  const text = input.value;
  const empty = !text.trim();
  $('#empty-state').hidden = !empty;
  if (empty) {
    marked.querySelector('.marked-body')?.remove();
    // Keep the "paste a script first" hint if the dictionary finishes loading after a click.
    if (stats.textContent !== t('stats.pasteFirst')) stats.textContent = '';
    tokens = [];
    updateStudio();
    return;
  }
  stats.classList.add('sr-only');
  tokens = analyze(text, dict, { custom: isPro ? store.custom() : [], choices: store.choices(doc.id) });
  let body = marked.querySelector<HTMLDivElement>('.marked-body');
  if (!body) {
    body = document.createElement('div');
    body.className = 'marked-body';
    marked.appendChild(body);
  }
  body.innerHTML = renderTokens(tokens, { sayHints: settings.sayHints, mine: mineSet(), markAll: settings.markAll, t });
  marked.classList.toggle('dots', settings.dots);
  marked.classList.toggle('ipa-hover', settings.ipaHover);
  spaceHints(body);
  updateStudio();
  if (document.activeElement === input) alignWord();
  stats.textContent = summary(tokens.filter((t): t is WordInfo => t.kind === 'word'));
}

function summary(words: WordInfo[]): string {
  const n = words.length;
  const terms = new Set(words.filter((w) => w.source === 'term').map((w) => w.key)).size;
  const pairs = words.filter((w) => w.pair).length;
  const guesses = words.filter((w) => w.source === 'guess' && w.syllables > 1).length;
  const parts = [t('stats.words', { n }), t('stats.time', { time: formatDuration(n, settings.wpm), wpm: settings.wpm })];
  if (terms) parts.push(t('stats.terms', { n: terms }));
  if (pairs) parts.push(t('stats.pairs', { n: pairs }));
  if (guesses && dictReady) parts.push(t('stats.guesses', { n: guesses }));
  return parts.join(' · ');
}

function renderPitfalls(): void {
  const list = store.pitfalls();
  $('#pitfall-empty').hidden = list.length > 0;
  $('#pitfall-list').innerHTML = list
    .map((p) => {
      const info = analyze(p.text, dict).find((t): t is WordInfo => t.kind === 'word');
      const shown = info ? chunksHtml(info) : esc(p.text);
      return `<li class="chip"><span class="chip-word">${shown}</span>${info?.say ? `<small>${esc(info.say)}</small>` : ''}<button type="button" data-remove="${esc(p.key)}" aria-label="${esc(t('pit.remove', { word: p.text }))}">×</button></li>`;
    })
    .join('');
}

// ---------- saving ----------

const recentLimit = () => (isPro ? config.proRecentScripts : config.freeRecentScripts);
let saveTimer = 0;
function flushSave(): void {
  clearTimeout(saveTimer);
  if (doc.text === input.value) return;
  doc = { ...doc, text: input.value, title: titleOf(input.value), updated: Date.now() };
  store.saveCurrent(doc);
  store.upsertRecent(doc, recentLimit());
}
// Don't lose the last keystrokes when the tab closes or goes to the background.
window.addEventListener('pagehide', flushSave);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushSave();
});

function loadDoc(d: ScriptDoc): void {
  flushSave();
  marked.scrollTop = 0;
  doc = d;
  mode(false);
  input.value = d.text;
  store.saveCurrent(doc);
  refresh();
}

// ---------- modules ----------

const ctx: AppContext = {
  dict,
  marked,
  tokens: () => tokens,
  docId: () => doc.id,
  isPro: () => isPro,
  refresh,
  mineSet,
  renderPitfalls,
  loadDoc,
  recheckPro: checkPro,
};
const card = setupCard(ctx, $('#card'));
const recent = setupRecent(ctx, $('#recent-menu'), $('[data-action="toggle-recent"]'));
const pro = setupProDialog(ctx, $<HTMLDialogElement>('#pro-dialog'));
const custom = setupCustomDialog(ctx, $<HTMLDialogElement>('#custom-dialog'));

let renderTimer = 0;
let replacingScript = false;
input.addEventListener('beforeinput', (e) => {
  replacingScript =
    (e as InputEvent).inputType === 'insertFromPaste' &&
    input.selectionStart === 0 &&
    input.selectionEnd === input.value.length;
});
input.addEventListener('input', () => {
  if(input.value.trim())track('input');
  // A new pasted script should be ready to read from the beginning. Leave partial edits untouched.
  if (replacingScript) {
    input.setSelectionRange(0, 0);
    input.scrollTop = marked.scrollTop = 0;
    // Some browsers scroll to the old paste caret after the input event.
    requestAnimationFrame(() => {
      if (input.selectionStart === 0 && input.selectionEnd === 0) {
        input.scrollTop = marked.scrollTop = 0;
      }
    });
  }
  replacingScript = false;
  clearTimeout(renderTimer);
  renderTimer = window.setTimeout(refresh, input.value.length > 20000 ? 400 : 120);
  card.hide();
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(flushSave, 600);
});

$('#pitfall-list').addEventListener('click', (e) => {
  const key = (e.target as HTMLElement).closest<HTMLElement>('[data-remove]')?.dataset.remove;
  if (!key) return;
  store.savePitfalls(store.pitfalls().filter((p) => p.key !== key));
  renderPitfalls();
  refresh();
});

// ---------- settings ----------

type Toggle = 'dots' | 'ipaHover' | 'sayHints' | 'markAll';
const TOGGLES: [string, Toggle][] = [
  ['#opt-dots', 'dots'],
  ['#opt-all', 'markAll'],
  ['#opt-ipa', 'ipaHover'],
  ['#opt-say', 'sayHints'],
];
for (const [id, key] of TOGGLES) {
  const el = $<HTMLInputElement>(id);
  el.checked = settings[key];
  el.addEventListener('change', () => {
    settings = { ...settings, [key]: el.checked };
    store.saveSettings(settings);
    refresh();
  });
}
wpmInput.value = String(settings.wpm);
wpmInput.addEventListener('change', () => {
  const v = Math.max(60, Math.min(260, Number(wpmInput.value) || 140));
  wpmInput.value = String(v);
  settings = { ...settings, wpm: v };
  store.saveSettings(settings);
  refresh();
});

const slider = $<HTMLInputElement>('#tempo');
const prefs = $<HTMLDetailsElement>('#prefs');
const mobile = matchMedia('(max-width: 760px)');
let mobileEdit = false,
  focusMode = settings.readingView;
const source = $('.source'),
  stage = $('.stage');
function layout() {
  const editOnly = mobile.matches && mobileEdit;
  const placeholder = t('ws.placeholder').replaceAll('&#10;', '\n');
  input.placeholder = mobile.matches ? placeholder.split('\n')[0] : placeholder;
  const samples = $('.samples');
  const dest = editOnly ? $('#quickSamples') : $('#empty-state');
  if (samples.parentElement !== dest) dest.append(samples);
  source.hidden = mobile.matches ? !mobileEdit : focusMode;
  stage.hidden = editOnly;
  $('.panels').classList.toggle('wide', source.hidden || stage.hidden);
  $('#read').setAttribute('aria-pressed', String(!editOnly));
  $('#edit').setAttribute('aria-pressed', String(editOnly));
  $('#focusmode').setAttribute('aria-pressed', String(focusMode));
  $('#focusmode span').textContent = focusMode ? t('ws.show') : t('ws.hide');
  if (!editOnly) requestAnimationFrame(() => spaceHints(marked));
}
function mode(editing: boolean) {
  mobileEdit = editing;
  if (editing && !mobile.matches && focusMode) {
    focusMode = false;
    settings = { ...settings, readingView: false };
    store.saveSettings(settings);
  }
  layout();
}
mobile.addEventListener('change', layout);
$('#focusmode').onclick = () => {
  focusMode = !focusMode;
  settings = { ...settings, readingView: focusMode };
  store.saveSettings(settings);
  layout();
};
$('#selectAll').onclick = () => {
  input.focus();
  input.select();
};
try {
  $('.welcome').hidden = localStorage.getItem('studio-v4-hint') === 'closed';
} catch {}
$('#dismiss').onclick = () => {
  $('.welcome').hidden = true;
  try {
    localStorage.setItem('studio-v4-hint', 'closed');
  } catch {}
};
$('#showIntro').onclick = () => {
  $('.welcome').hidden = false;
  prefs.open = false;
  try {
    localStorage.removeItem('studio-v4-hint');
  } catch {}
};
// Match the caret by token offset, including spaces and punctuation. The panes wrap differently.
function alignWord() {
  if (stage.hidden || !tokens.length) return;
  const caret = input.selectionDirection === 'backward' ? input.selectionStart : input.selectionEnd;
  if (caret === 0) {
    marked.scrollTop = 0;
    return;
  }
  let offset = 0,
    index = -1;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    offset += token.text.length;
    if (token.kind === 'word') index = i;
    if (offset >= caret && index >= 0) break;
  }
  const word = marked.querySelector<HTMLElement>('[data-i="' + index + '"]');
  if (!word) return;
  const top = word.getBoundingClientRect().top - marked.getBoundingClientRect().top;
  if (top < 32 || top + word.offsetHeight > marked.clientHeight - 20) marked.scrollTop += top - marked.clientHeight * 0.43;
}
input.addEventListener('scroll', () => {
  if (stage.hidden || source.hidden) return;
  const room = input.scrollHeight - input.clientHeight;
  if (room > 0) marked.scrollTop = ((marked.scrollHeight - marked.clientHeight) * input.scrollTop) / room;
});
input.addEventListener('keyup', (e) => {
  if (/^(Arrow|Home|End|Page)/.test(e.key)) alignWord();
});
input.addEventListener('click', alignWord);
$('.skip').onclick = () => mode(true);
$('#read').onclick = () => {
  if (!mobileEdit) return;
  clearTimeout(renderTimer);
  mode(false);
  refresh();
  alignWord();
};
$('#edit').onclick = () => {
  mode(true);
  input.focus();
};
slider.oninput = () => {
  wpmInput.value = slider.value;
  wpmInput.dispatchEvent(new Event('change'));
};
document.addEventListener('click', (e) => {
  if (!prefs.contains(e.target as Node)) prefs.open = false;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') prefs.open = false;
});
let zoom = 0;
function scale(by: number) {
  zoom = Math.max(-8, Math.min(20, zoom + by));
  $('.stage').style.setProperty('--zoom', zoom + 'px');
  spaceHints(marked);
}
$('#minus').onclick = () => scale(-2);
$('#plus').onclick = () => scale(2);
function updateStudio() {
  $('#quickSamples').hidden = !!input.value.trim();
  const n = countWords(tokens);
  if(n && !stage.hidden && dictReady)track('preview');
  $('#chars').textContent = t('studio.chars', { n: input.value.length });
  $('#sourceState').textContent = SAMPLES.some((s) => s.text === input.value)
    ? t('studio.sample')
    : input.value
      ? t('studio.device')
      : '';

  $('#elapsed').textContent = formatDuration(n, settings.wpm);
  $('#words').textContent = t('stats.words', { n });
  slider.value = String(settings.wpm);
  slider.style.setProperty('--percent', (settings.wpm - 60) / 2 + '%');
  const terms = $('#terms');
  terms.replaceChildren();
  const picks = new Map<string, number>();
  for (const pass of [0, 1])
    for (let i = 0; i < tokens.length && picks.size < 6; i++) {
      const w = tokens[i];
      if (w.kind !== 'word' || picks.has(w.key)) continue;
      if (pass === 0 ? !!(w.term || w.pair) : w.primary > 0 && w.syllables > 1) picks.set(w.key, i);
    }
  for (const i of picks.values()) {
    const w = tokens[i];
    if (w.kind !== 'word') continue;
    const b = document.createElement('button');
    b.textContent = w.text;
    b.onclick = (ev) => {
      ev.stopPropagation();
      mode(false);
      const el = marked.querySelector<HTMLElement>('[data-i="' + i + '"]');
      if (el) {
        el.scrollIntoView({ block: 'center' });
        el.click();
      }
    };
    terms.append(b);
  }
  $('.study').hidden = !picks.size;
}
// ---------- actions ----------

let prompter: Prompter | null = null;
function startPrompter(): void {
  if (!input.value.trim()) {
    mode(true);
    input.focus();
    stats.classList.remove('sr-only');
    stats.textContent = t('stats.pasteFirst');
    return;
  }
  card.hide();
  mode(false);
  clearTimeout(renderTimer);
  refresh();
  flushSave();
  const openedAt = performance.now();
  prompter = new Prompter({
    tokens,
    settings,
    mine: mineSet(),
    onSettings: (s) => {
      settings = s;
      store.saveSettings(s);
      wpmInput.value = String(s.wpm);
    },
    onClose: () => {
      prompter = null;
      refresh();
      xcard.sessionEnded(performance.now() - openedAt);
    },
  });
  prompter.open();
  track('prompter_start', { words: countWords(tokens) });
}

function loadSample(id?: string): void {
  const at = SAMPLES.findIndex((s) => s.text === input.value);
  const sample = SAMPLES.find((s) => s.id === id) ?? SAMPLES[(at + 1) % SAMPLES.length];
  if (input.value.trim() && at < 0) doc = { id: newId(), title: '', text: '', updated: Date.now() };
  marked.scrollTop = 0;
  input.value = sample.text;
  doc = { ...doc, text: sample.text, title: t('doc.sample', { title: sample.title }), updated: Date.now() };
  store.saveCurrent(doc);
  refresh();
  track('sample', { id: sample.id });
}

function nudgePitfalls(): void {
  const hint = $('#pitfall-empty');
  hint.hidden = false;
  hint.classList.add('nudge');
  setTimeout(() => hint.classList.remove('nudge'), 1200);
}

document.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
  switch (el?.dataset.action) {
    case 'sample':
      flushSave();
      loadSample(el.dataset.sample);
      mode(false);
      break;
    case 'new':
      flushSave();
      mode(true);
      doc = { id: newId(), title: '', text: '', updated: Date.now() };
      input.value = '';
      store.saveCurrent(doc);
      refresh();
      input.focus();
      break;
    case 'toggle-recent':
      recent.toggle();
      break;
    case 'reading-view':
      $('#focusmode').click();
      break;
    case 'start':
      startPrompter();
      break;
    case 'open-pro':
      recent.close();
      pro.open();
      break;
    case 'export-pdf':
      if (!input.value.trim()) {
        mode(true);
        input.focus();
        stats.classList.remove('sr-only');
        stats.textContent = t('stats.pasteFirst');
        break;
      }
      if (!isPro) {
        pro.open(t('pro.reasonPdf'));
        break;
      }
      clearTimeout(renderTimer);
      refresh();
      printMarked(tokens, titleOf(input.value));
      track('export_pdf');
      break;
    case 'practice-pitfalls': {
      const list = store.pitfalls();
      if (!list.length) {
        nudgePitfalls();
        break;
      }
      // Each word three times, then a sentence with it when the word has one.
      const text = list
        .map((p) => {
          const term = TERMS.find((x) => x.word.toLowerCase() === p.key || x.match?.includes(p.key));
          const line = `${p.text}. ${p.text}. ${p.text}.`;
          return term && EXAMPLES[term.word] ? `${line}\n${EXAMPLES[term.word]}` : line;
        })
        .join('\n\n');
      flushSave();
      doc = { id: newId(), title: t('doc.drill'), text, updated: Date.now() };
      input.value = text;
      store.saveCurrent(doc);
      refresh();
      track('practice_pitfalls', { words: list.length });
      startPrompter();
      break;
    }
    case 'export-drill':
      if (!isPro) {
        pro.open(t('pro.reasonDrill'));
        break;
      }
      if (!store.pitfalls().length) {
        nudgePitfalls();
        break;
      }
      printDrill(
        store
          .pitfalls()
          .map((p) => analyze(p.text, dict).find((t): t is WordInfo => t.kind === 'word')!)
          .filter(Boolean),
      );
      track('export_drill');
      break;
    case 'open-custom':
      if (!isPro) {
        pro.open(t('pro.reasonWords'));
        break;
      }
      custom.open();
      break;
  }
});

document.addEventListener('keydown', (e) => {
  if (prompter) return;
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    e.preventDefault();
    startPrompter();
  }
});

let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    const body = marked.querySelector<HTMLElement>('.marked-body');
    if (body) spaceHints(body);
  }, 120);
});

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
    dictStatus.textContent = t('dict.error');
    dictStatus.classList.add('error');
  }
}

/** Word pages link to /?practice=<slug>: open that term's example sentence as a new script. */
function practiceFromUrl(): void {
  const params = new URLSearchParams(location.search);
  const lesson = drills.find(d => d.id === params.get('lesson'));
  if (lesson) {
    history.replaceState(null, '', location.pathname);
    store.upsertRecent(doc, recentLimit());
    doc = { id: newId(), title: titleOf(lesson.text), text: lesson.text, updated: Date.now() };
    store.saveCurrent(doc);
    track('practice');
    return;
  }
  const slug = params.get('practice');
  if (!slug) return;
  const term = TERMS.find((t) => slugOf(t.word) === slug);
  history.replaceState(null, '', location.pathname);
  if (!term || !EXAMPLES[term.word]) return;
  const text = EXAMPLES[term.word];
  doc = { id: newId(), title: t('doc.practice', { word: term.word }), text, updated: Date.now() };
  store.saveCurrent(doc);
  track('practice', { word: term.word });
}

async function boot(): Promise<void> {
  await checkPro();
  practiceFromUrl();
  input.value = doc.text;
  document.querySelector('[data-listen]')?.addEventListener('click', () => {
    input.dataset.cue = drills.find(d => d.text === input.value.trim())?.cue ?? '';
  }, true);
  mode(!input.value.trim());
  setupMoney(isPro);
  refresh();
  renderPitfalls();
  void loadDictionary();
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    const { registerSW } = await import('virtual:pwa-register');
    registerSW({ immediate: true });
  }
}
void boot();
