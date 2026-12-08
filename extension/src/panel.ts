// Side panel: the site's analyze + renderTokens on text from the page, the same
// word of the day as dist/word-of-day.json, and pitfall words in chrome.storage.local.
import { DICT_FILE } from '../../src/core/data/dict-file.ts';
import { dailyWord } from '../../src/core/data/daily.ts';
import { slugOf } from '../../src/core/data/terms.ts';
import { config } from '../../src/core/config.ts';
import { Dictionary, analyze, type Token, type WordInfo } from '../../src/core/lib/stress.ts';
import { createStore, type KeyValue } from '../../src/core/storage.ts';
import { renderTokens, chunksHtml, esc } from '../../src/ui/render.ts';
import { selectionFromTab, type SelectionResult } from './selection.ts';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const SITE = config.siteUrl;
const MAX_CHARS = 20000;

// ---------- storage: the site's store on top of chrome.storage.local ----------

const cache = new Map<string, string>(Object.entries(await chrome.storage.local.get(null)).map(([k, v]) => [k, String(v)]));
const kv: KeyValue = {
  getItem: (k) => cache.get(k) ?? null,
  setItem: (k, v) => { cache.set(k, v); void chrome.storage.local.set({ [k]: v }); },
};
const store = createStore(kv);
const markAll = () => cache.get('ext.markAll') === '1';

// ---------- dictionary ----------

const dict = new Dictionary();
let tokens: Token[] = [];
let selected = -1;

const status = (msg: string) => { $('#status').textContent = msg; };
const mine = () => new Set(store.pitfalls().map((p) => p.key));
const firstWord = (text: string) => analyze(text, dict).find((t): t is WordInfo => t.kind === 'word');

// ---------- word of the day ----------

function renderDaily(): void {
  const d = dailyWord(new Date(), SITE, (w) => firstWord(w)?.ipa ?? '');
  const info = firstWord(d.word);
  $('#daily').innerHTML = `
    <p class="dw-word">${info ? chunksHtml(info) : esc(d.word)}</p>
    <p class="dw-say"><b>${esc(d.say)}</b>${d.ipa ? ` <span class="ipa">/${esc(d.ipa)}/</span>` : ''}</p>
    ${d.wrong ? `<p class="dw-wrong">Not <s>${esc(d.wrong)}</s></p>` : ''}
    ${d.example ? `<p class="dw-ex">${esc(d.example)}</p>` : ''}
    <p class="links"><a href="${esc(d.page)}" target="_blank" rel="noopener">How to say it</a><a href="${esc(d.practice)}" target="_blank" rel="noopener">Practice it</a></p>`;
}

// ---------- marked text ----------

function refresh(): void {
  const text = $<HTMLTextAreaElement>('#input').value.slice(0, MAX_CHARS);
  tokens = analyze(text, dict, { custom: store.custom() });
  $('#out').innerHTML = text.trim() ? renderTokens(tokens, { sayHints: true, mine: mine(), markAll: markAll() }) : '';
  $('#out').classList.toggle('empty', !text.trim());
  showDetail(selected);
}

function showDetail(i: number): void {
  const t = tokens[i];
  const box = $('#detail');
  if (!t || t.kind !== 'word') { box.hidden = true; selected = -1; return; }
  selected = i;
  for (const el of document.querySelectorAll('.w.sel')) el.classList.remove('sel');
  document.querySelector(`.w[data-i="${i}"]`)?.classList.add('sel');
  const saved = mine().has(t.key);
  const stressed = t.primary >= 0 && t.chunks.length > 1 ? `Stress on <b>${esc(t.chunks[t.primary])}</b>` : '';
  const page = t.term ? `<a href="${SITE}/words/${slugOf(t.term.word)}/" target="_blank" rel="noopener">How to say it</a>` : '';
  const guess = t.source === 'guess' ? '<span class="muted">Not in the dictionary, this is a guess.</span>' : '';
  box.innerHTML = `
    <p class="dt-word">${chunksHtml(t)}</p>
    <p>${[t.say ? `<b>${esc(t.say)}</b>` : stressed, t.ipa ? `<span class="ipa">/${esc(t.ipa)}/</span>` : ''].filter(Boolean).join(' ')}</p>
    ${t.term?.note ? `<p class="muted">${esc(t.term.note)}</p>` : guess}
    <p class="row"><button type="button" class="ghost" id="save" aria-pressed="${saved}">${saved ? 'Saved to pitfalls' : 'Save to pitfalls'}</button>${page}</p>`;
  box.hidden = false;
}

function renderPits(): void {
  const list = store.pitfalls();
  $('#pit-empty').hidden = list.length > 0;
  $('#pits').innerHTML = list.map((p) => {
    const info = firstWord(p.text);
    return `<li class="chip"><span>${info ? chunksHtml(info) : esc(p.text)}</span>${info?.say ? `<small>${esc(info.say)}</small>` : ''}<button type="button" data-remove="${esc(p.key)}" aria-label="Remove ${esc(p.text)}">×</button></li>`;
  }).join('');
}

function toggleSaved(t: WordInfo): void {
  const list = store.pitfalls();
  store.savePitfalls(list.some((p) => p.key === t.key) ? list.filter((p) => p.key !== t.key) : [...list, { key: t.key, text: t.text }]);
  renderPits();
  refresh();
}

// ---------- incoming text ----------

const REASONS: Record<Exclude<SelectionResult, { ok: true }>['reason'], string> = {
  empty: 'Nothing is selected on the page. Select some text first.',
  docs: 'Google Docs draws text on a canvas, so the selection cannot be read. Copy it and paste it here.',
  blocked: 'This page does not allow extensions to read it. Copy the text and paste it here.',
};

function receive(r: SelectionResult): void {
  if (!r.ok) { status(REASONS[r.reason]); return; }
  const text = r.text.length > MAX_CHARS ? r.text.slice(0, MAX_CHARS) : r.text;
  $<HTMLTextAreaElement>('#input').value = text;
  selected = -1;
  status(r.text.length > MAX_CHARS ? `Showing the first ${MAX_CHARS.toLocaleString('en')} characters.` : '');
  refresh();
}

async function grab(): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  receive(await selectionFromTab(tab));
}

async function takePending(): Promise<void> {
  const { pending } = await chrome.storage.session.get('pending') as { pending?: SelectionResult & { at: number } };
  if (!pending || Date.now() - pending.at > 60_000) return;
  await chrome.storage.session.set({ pending: null });
  receive(pending);
}

// ---------- events ----------

let timer = 0;
$('#input').addEventListener('input', () => { clearTimeout(timer); timer = window.setTimeout(refresh, 150); });
$('#grab').addEventListener('click', () => void grab());
$<HTMLInputElement>('#mark-all').checked = markAll();
$('#mark-all').addEventListener('change', (e) => { kv.setItem('ext.markAll', (e.target as HTMLInputElement).checked ? '1' : '0'); refresh(); });
$('#out').addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('.w');
  if (el) showDetail(Number(el.dataset.i));
});
$('#out').addEventListener('keydown', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('.w');
  if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); showDetail(Number(el.dataset.i)); }
});
$('#detail').addEventListener('click', (e) => {
  const t = tokens[selected];
  if ((e.target as HTMLElement).closest('#save') && t?.kind === 'word') toggleSaved(t);
});
$('#pits').addEventListener('click', (e) => {
  const key = (e.target as HTMLElement).closest<HTMLElement>('[data-remove]')?.dataset.remove;
  if (!key) return;
  store.savePitfalls(store.pitfalls().filter((p) => p.key !== key));
  renderPits();
  refresh();
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'session' && changes.pending?.newValue) void takePending();
});

// ---------- boot ----------

status('Loading the dictionary...');
renderDaily();
try {
  const res = await fetch(DICT_FILE);
  if (!res.ok) throw new Error(String(res.status));
  dict.load(await res.text());
  status('');
  document.body.dataset.dict = 'ready';
} catch {
  status('The dictionary did not load. Tech terms still work.');
}
renderDaily();
renderPits();
refresh();
await takePending();
