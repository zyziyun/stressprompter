import { UNVERIFIED } from '../data/unverified.ts';
// Turns script text into tokens with stress information.
// Pure logic: no DOM, so it runs in unit tests and in the browser.

import { decodePhones, stressPattern, toIPA, type Phone } from './phonemes.ts';
import { splitWord, guessSplit } from './syllabify.ts';
import { TERMS, type Term } from '../data/terms.ts';
import { PAIR_DEFAULT } from '../data/heteronyms.ts';

export type Source = 'term' | 'cmu' | 'guess' | 'initialism' | 'custom' | 'unverified';

export interface Reading {
  chunks: string[]; // concatenation equals the token text
  primary: number; // index into chunks, -1 when nothing to mark
  secondary: number[];
  ipa: string;
}

export interface WordInfo extends Reading {
  kind: 'word';
  text: string;
  key: string; // lowercase lookup key
  source: Source;
  syllables: number;
  say?: string; // respelling such as koo-ber-NET-eez
  ruby?: boolean; // show the respelling above the word
  term?: Term;
  /** Base word the reading was built from: embeddings -> embedding. */
  derivedFrom?: string;
  pair?: { noun: Reading; verb: Reading; chosen: 'noun' | 'verb'; guessed: boolean };
  hearable: boolean; // browser voice is likely to say it right
}

export interface Gap { kind: 'gap'; text: string }
export type Token = WordInfo | Gap;

export interface CustomWord { word: string; say: string }

export class Dictionary {
  private map = new Map<string, string>();
  constructor(text = '') { if (text) this.load(text); }
  load(text: string): void {
    for (const line of text.split('\n')) {
      const tab = line.indexOf('\t');
      if (tab > 0) this.map.set(line.slice(0, tab), line.slice(tab + 1));
    }
  }
  get size(): number { return this.map.size; }
  has(w: string): boolean { return this.map.has(w); }
  /** One or two phone lists (two for noun/verb pairs). */
  lookup(w: string): Phone[][] | null {
    const code = this.map.get(w);
    return code ? code.split('|').map(decodePhones) : null;
  }
}

// ---------- curated terms ----------

const termIndex = new Map<string, Term>();
for (const t of TERMS) {
  termIndex.set(t.word.toLowerCase(), t);
  for (const m of t.match ?? []) termIndex.set(m.toLowerCase(), t);
}
/** Terms whose spelling has dots, digits or hyphens: matched before normal words. */
const SPECIAL = [...termIndex.keys()].filter((k) => /[^a-z']/.test(k)).sort((a, b) => b.length - a.length);
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SPECIAL_RE = SPECIAL.map(escapeRe).join('|');
const TOKEN_RE = new RegExp(
  `(${SPECIAL_RE})(?![A-Za-z0-9])|([A-Za-z][A-Za-z'’]*)|((?:(?!(?:${SPECIAL_RE})(?![A-Za-z0-9]))[^A-Za-z])+)`,
  'gi',
);

export function findTerm(word: string): Term | undefined {
  return termIndex.get(word.toLowerCase().replace(/’/g, "'"));
}

// ---------- readings ----------

function readingFromPhones(text: string, phones: Phone[]): Reading {
  const pattern = stressPattern(phones);
  const ipa = toIPA(phones);
  if (pattern.length < 2) return { chunks: [text], primary: -1, secondary: [], ipa };
  const chunks = splitWord(text, phones);
  // A few CMU entries carry two primary stresses (EH1 N JH AH0 N IH1 R for
  // engineer). The last one is the main beat in almost every such word.
  const primary = pattern.lastIndexOf(1);
  const secondary = pattern.flatMap((s, i) => (s === 2 || (s === 1 && i !== primary) ? [i] : []));
  if (!chunks) {
    // Letters could not be lined up with sounds. Mark nothing inline rather
    // than a whole-word block; the card still shows the IPA.
    return { chunks: [text], primary: -1, secondary: [], ipa };
  }
  return { chunks, primary, secondary, ipa };
}

/** Respelling like "koo-ber-NET-eez": index of the capitalised part. */
export function sayStress(say: string): { parts: string[]; primary: number } {
  const parts = say.split(/[- ]/).filter(Boolean);
  return { parts, primary: parts.findIndex((p) => p === p.toUpperCase() && /[A-Z]/.test(p)) };
}

function readingFromTerm(text: string, t: Term): Reading {
  if (t.syl) {
    // Line the curated chunks up with the actual token, keeping its casing.
    const chunks: string[] = [];
    let at = 0;
    for (const c of t.syl) { chunks.push(text.slice(at, at + c.length)); at += c.length; }
    if (at < text.length) chunks[chunks.length - 1] += text.slice(at);
    if (chunks.join('') === text && chunks.every((c) => c.length > 0)) {
      return { chunks, primary: t.stress, secondary: [], ipa: t.ipa };
    }
  }
  return { chunks: [text], primary: t.syl ? 0 : -1, secondary: [], ipa: t.ipa };
}

const LETTER_IPA: Record<string, string> = {
  a: 'eɪ', b: 'bi', c: 'si', d: 'di', e: 'i', f: 'ɛf', g: 'dʒi', h: 'eɪtʃ', i: 'aɪ', j: 'dʒeɪ', k: 'keɪ', l: 'ɛl', m: 'ɛm',
  n: 'ɛn', o: 'oʊ', p: 'pi', q: 'kju', r: 'ɑɹ', s: 'ɛs', t: 'ti', u: 'ju', v: 'vi', w: 'dʌbəlju', x: 'ɛks', y: 'waɪ', z: 'zi',
};

function initialism(text: string): Reading {
  const plural = /[A-Z]{2,}s$/.test(text);
  const letters = (plural ? text.slice(0, -1) : text).split('');
  const chunks = letters.slice();
  if (plural) chunks[chunks.length - 1] += 's';
  const ipa = letters.map((l, i) => (i === letters.length - 1 ? 'ˈ' : '') + LETTER_IPA[l.toLowerCase()]).join('') + (plural ? 'z' : '');
  return { chunks, primary: chunks.length - 1, secondary: [], ipa: ipa.replace('ˈˈ', 'ˈ') };
}

const STRESS_BEFORE = ['tion', 'sion', 'cian', 'ic', 'ical', 'ial', 'ian', 'ious', 'eous', 'uous', 'ity', 'ify', 'ency', 'ancy', 'ient', 'ience'];
const STRESS_ON = ['ee', 'eer', 'ese', 'ette', 'oon', 'esque', 'ique'];

/** Rule-based guess for words the dictionary does not know. */
export function guessReading(text: string): Reading {
  const chunks = guessSplit(text);
  const n = chunks.length;
  if (n < 2) return { chunks, primary: -1, secondary: [], ipa: '' };
  const lower = text.toLowerCase();
  let primary = n === 2 ? 0 : n - 3;
  if (STRESS_ON.some((s) => lower.endsWith(s))) primary = n - 1;
  else {
    const suf = STRESS_BEFORE.find((s) => lower.endsWith(s));
    if (suf) {
      // Count how many chunks the suffix covers (ity covers two: i-ty).
      const covers = suf === 'ity' || suf === 'ify' || suf === 'ical' || suf === 'ency' || suf === 'ancy' ? 2 : 1;
      primary = Math.max(0, n - 1 - covers);
    }
  }
  return { chunks, primary, secondary: [], ipa: '' };
}

// ---------- context for noun/verb pairs ----------

const VERB_BEFORE = new Set(['to', 'will', 'would', 'can', 'could', 'should', 'must', 'may', 'might', 'shall', 'i', 'we', 'you', 'they', "don't", "doesn't", "didn't", "won't", "can't", 'please', "let's", 'and', 'or', 'not', 'never', 'always', 'also', 'just']);
const NOUN_BEFORE = new Set(['a', 'an', 'the', 'this', 'that', 'these', 'those', 'my', 'your', 'our', 'his', 'her', 'their', 'its', 'every', 'each', 'no', 'any', 'some', 'one', 'new', 'first', 'last', 'big', 'good', 'great', 'side', 'world', 'of', 'in', 'on', 'for', 'with', 'from', 'by']);
const OBJECT_AFTER = new Set(['the', 'a', 'an', 'your', 'my', 'our', 'their', 'his', 'her', 'its', 'this', 'that', 'these', 'those', 'it', 'them', 'me', 'us', 'you', 'him', 'everything', 'something']);

export function guessPartOfSpeech(prev: string | undefined, next: string | undefined): 'noun' | 'verb' {
  const p = prev?.toLowerCase();
  const n = next?.toLowerCase();
  if (p && NOUN_BEFORE.has(p)) return 'noun';
  if (p && VERB_BEFORE.has(p)) return 'verb';
  if (n && OBJECT_AFTER.has(n)) return 'verb';
  return 'noun';
}

// ---------- main entry ----------

export interface AnalyzeOptions {
  custom?: CustomWord[];
  /** Overrides for noun/verb pairs, keyed by `${key}#${occurrence}`. */
  choices?: Record<string, 'noun' | 'verb'>;
}

// Short all-caps words that are initialisms even though CMU lists a word
// with the same letters (AI, IT, OS...). Other caps words that CMU knows,
// like THE or AND in a shouted line, are read as words.
const CAPS_WORDS = new Set(['IT', 'US', 'AM']);
const INITIALISMS = new Set(['AI', 'ML', 'UI', 'UX', 'OS', 'IT', 'PR', 'QA', 'ID', 'IO', 'CI', 'CD', 'DB', 'VM', 'IP', 'US', 'UK', 'EU', 'TV', 'PC', 'AR', 'VR', 'HR', 'PM', 'AM', 'SA', 'SE', 'FAQ', 'CEO', 'CTO', 'CFO', 'CPU', 'GPU', 'TPU', 'RAM', 'SDK', 'API', 'URL', 'CSS', 'HTML', 'HTTP', 'HTTPS', 'AWS', 'GCP', 'LLM', 'NLP', 'RAG', 'MCP', 'SSO', 'MVP', 'SaaS']);

const SUFFIXES = ["'s", 'ings', 'ers', 'ing', 'izes', 'ize', 'er', 'ed', 'es', 's', "'"];
const PREFIXES = ['multi', 'micro', 'inter', 'mis', 'de', 'under', 'over', 'auto', 'non', 'pre', 'sub', 'un', 're', 'co'];
const VOICELESS_END = /[ptkf]$|th$/;

function suffixIPA(suf: string, stem: string): string {
  const s = stem.toLowerCase();
  if (suf === 'ing' || suf === 'ings') return suf === 'ing' ? 'ɪŋ' : 'ɪŋz';
  if (suf === 'er' || suf === 'ers') return suf === 'er' ? 'ɚ' : 'ɚz';
  if (suf === 'ed') return /[td]$/.test(s) ? 'ɪd' : VOICELESS_END.test(s) ? 't' : 'd';
  if (suf === 'es') return 'ɪz';
  if (suf === 'ize' || suf === 'izes') return suf === 'ize' ? 'aɪz' : 'aɪzɪz';
  if (suf === "'") return '';
  return VOICELESS_END.test(s.replace(/e$/, '')) ? 's' : 'z';
}

/** embeddings -> embedding + s, tokenizers -> tokenizer + s, running -> run + ing. */
function fromSuffix(text: string, norm: string, dict: Dictionary, custom: Map<string, CustomWord> | undefined, depth: number): WordInfo | null {
  const lower = norm.toLowerCase();
  // Collect every base the endings allow, then use the longest one that is known:
  // embeddings is embedding + s, not embed + dings.
  const cands: { suf: string; base: string; stemLen: number }[] = [];
  for (const suf of SUFFIXES) {
    if (!lower.endsWith(suf) || lower.length - suf.length < 2) continue;
    const stemLen = text.length - suf.length;
    const stem = text.slice(0, stemLen);
    cands.push({ suf, base: stem, stemLen });
    if (/^(ing|ings|er|ers|ed)$/.test(suf)) cands.push({ suf, base: stem + 'e', stemLen });
    if (/^(ing|ings|er|ers|ed)$/.test(suf) && /([bdgmnprt])\1$/i.test(stem)) cands.push({ suf, base: stem.slice(0, -1), stemLen: stemLen - 1 });
    if (suf === 'es' && /i$/i.test(stem)) cands.push({ suf, base: stem.slice(0, -1) + 'y', stemLen: stemLen - 1 });
  }
  cands.sort((a, b) => b.stemLen - a.stemLen);
  for (const { suf, base: b, stemLen } of cands) {
    const info = analyzeWord(b, dict, custom, depth + 1);
    if (info.source === 'guess' || info.source === 'initialism') continue;
    const cuts: number[] = [];
    let at = 0;
    for (const c of info.chunks.slice(0, -1)) { at += c.length; if (at < stemLen) cuts.push(at); }
    const chunks: string[] = [];
    let from = 0;
    for (const c of cuts) { chunks.push(text.slice(from, c)); from = c; }
    chunks.push(text.slice(from, stemLen));
    const stemLower = b.toLowerCase().replace(/e$/, '');
    const syllabic = /^(ing|ings|er|ers|ize|izes)$/.test(suf) || (suf === 'ed' && /[td]$/.test(stemLower)) || (suf === 'es' && /(s|x|z|ch|sh)$/.test(stemLower));
    if (syllabic) chunks.push(text.slice(stemLen));
    else chunks[chunks.length - 1] += text.slice(stemLen);
    let primary = info.primary;
    if (primary < 0 && syllabic && info.syllables === 1) primary = 0;
    if (primary >= chunks.length) primary = chunks.length - 1;
    return {
      ...info,
      text,
      key: lower,
      chunks,
      primary,
      secondary: info.secondary.filter((i) => i < chunks.length),
      syllables: info.syllables + (syllabic ? 1 : 0),
      ipa: info.ipa ? info.ipa + suffixIPA(suf, b) : '',
      pair: undefined,
      ruby: info.ruby,
      derivedFrom: info.derivedFrom ?? b,
    };
  }
  return null;
}

/** refactor -> re + factor, multimodal -> multi + modal. Prefixes are unstressed. */
function fromPrefix(text: string, norm: string, dict: Dictionary, custom: Map<string, CustomWord> | undefined, depth: number): WordInfo | null {
  const lower = norm.toLowerCase();
  for (const pre of PREFIXES) {
    if (!lower.startsWith(pre) || lower.length - pre.length < 3) continue;
    const rest = analyzeWord(text.slice(pre.length), dict, custom, depth + 1);
    if (rest.source === 'guess' || rest.source === 'initialism' || rest.source === 'custom') continue;
    const head = guessSplit(text.slice(0, pre.length));
    const restPrimary = rest.primary >= 0 ? rest.primary : 0;
    return {
      ...rest,
      text,
      key: lower,
      chunks: [...head, ...rest.chunks],
      primary: head.length + restPrimary,
      secondary: [],
      syllables: head.length + rest.syllables,
      ipa: '',
      ruby: false,
      say: undefined,
      term: undefined,
      pair: undefined,
      derivedFrom: rest.derivedFrom ?? rest.text,
    };
  }
  return null;
}

/** ByteDance-style names: read each capitalized part, stress the first part as in English compounds. */
function fromCamelCase(text: string, dict: Dictionary, custom: Map<string, CustomWord> | undefined, depth: number): WordInfo | null {
  if (!/^[A-Z]?[a-z]+(?:[A-Z][a-z]+)+$/.test(text)) return null;
  const parts = text.match(/[A-Z]?[a-z]+/g)!;
  const infos = parts.map((p) => analyzeWord(p, dict, custom, depth + 1));
  if (infos.some((i) => i.source !== 'cmu')) return null;
  const chunks = infos.flatMap((i) => (i.chunks.length ? i.chunks : [i.text]));
  const first = infos[0];
  return {
    kind: 'word', text, key: text.toLowerCase(), chunks, primary: Math.max(0, first.primary), secondary: [],
    ipa: infos.every((i) => i.ipa) ? infos.map((i) => i.ipa.replace(/ˈ/g, '')).join('').replace(/^/, 'ˈ') : '',
    source: 'cmu', syllables: infos.reduce((n, i) => n + i.syllables, 0), hearable: true, derivedFrom: parts.join(' + '),
  };
}

/** Use the curated split for dictionary terms when it agrees with CMU's syllable count. */
function curatedChunks(text: string, t: Term | undefined, syllables: number): string[] | null {
  if (!t?.syl || t.syl.length !== syllables) return null;
  const chunks: string[] = [];
  let at = 0;
  for (const c of t.syl) { chunks.push(text.slice(at, at + c.length)); at += c.length; }
  if (at !== text.length || chunks.some((c) => !c)) return null;
  return chunks;
}

export function analyzeWord(text: string, dict: Dictionary, custom?: Map<string, CustomWord>, depth = 0): WordInfo {
  const norm = text.replace(/’/g, "'");
  const key = norm.toLowerCase();
  const base = { kind: 'word' as const, text, key };

  const c = custom?.get(key);
  if (c) {
    const { parts, primary } = sayStress(c.say);
    return { ...base, chunks: [text], primary: primary >= 0 ? 0 : -1, secondary: [], ipa: '', source: 'custom', syllables: parts.length, say: c.say, ruby: true, hearable: false };
  }

  const term = findTerm(norm);
  if (term && term.conf !== 'dictionary') {
    const r = readingFromTerm(text, term);
    return { ...base, ...r, source: 'term', syllables: sayStress(term.say).parts.length, say: term.say, ruby: !term.syl || !!term.ruby, term, hearable: false };
  }

  if (UNVERIFIED.has(key) && !(term && term.conf === 'dictionary')) {
    return { ...base, chunks: [text], primary: -1, secondary: [], ipa: '', source: 'unverified', syllables: 1, hearable: false };
  }

  const isCaps = /^[A-Z]{2,5}s?$/.test(text) && !/^[A-Z]s$/.test(text);
  const looked = dict.lookup(key);
  if (isCaps) {
    const letters = text.replace(/s$/, '');
    if (INITIALISMS.has(text) || INITIALISMS.has(letters) || (!looked && !dict.has(letters.toLowerCase()))) {
      const r = initialism(text);
      return { ...base, ...r, source: 'initialism', syllables: r.chunks.length, hearable: true };
    }
  }

  if (looked) {
    const readings = looked.map((ph) => readingFromPhones(text, ph));
    const syllables = stressPattern(looked[0]).length;
    const curated = curatedChunks(text, term, syllables);
    if (curated) readings[0] = { ...readings[0], chunks: curated };
    else if (/^[A-Z]?[a-z]+(?:[A-Z][a-z]+)+$/.test(text) && depth < 2) {
      // LinkedIn, YouTube: when the capitals line up with the syllables, split there.
      const parts = text.match(/[A-Z]?[a-z]+/g)!;
      const split = parts.flatMap((p) => analyzeWord(p, dict, custom, depth + 1).chunks);
      if (split.length === syllables && split.join('') === text) readings.forEach((r) => (r.chunks = split));
    }
    const info: WordInfo = { ...base, ...readings[0], source: 'cmu', syllables, hearable: true, term };
    if (term) info.say = term.say;
    if (readings.length === 2) info.pair = { noun: readings[0], verb: readings[1], chosen: 'noun', guessed: true };
    return info;
  }

  if (depth < 2) {
    const derived = fromSuffix(text, norm, dict, custom, depth) ?? fromPrefix(text, norm, dict, custom, depth);
    if (derived) return derived;
    const compound = fromCamelCase(text, dict, custom, depth);
    if (compound) return compound;
  }

  const r = guessReading(text);
  return { ...base, ...r, source: 'guess', syllables: r.chunks.length, hearable: true };
}

export function tokenize(text: string): { word: boolean; text: string }[] {
  const out: { word: boolean; text: string }[] = [];
  TOKEN_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TOKEN_RE.exec(text))) {
    if (m[1] || m[2]) out.push({ word: true, text: m[0] });
    else out.push({ word: false, text: m[0] });
  }
  return out;
}

export function analyze(text: string, dict: Dictionary, opts: AnalyzeOptions = {}): Token[] {
  const custom = new Map((opts.custom ?? []).map((c) => [c.word.toLowerCase(), c]));
  const raw = tokenize(text);
  const tokens: Token[] = [];
  const seen = new Map<string, number>();
  const wordAt = (i: number, dir: 1 | -1): string | undefined => {
    for (let j = i + dir; j >= 0 && j < raw.length; j += dir) {
      if (raw[j].word) return raw[j].text;
      if (/[.!?;:\n]/.test(raw[j].text)) return undefined; // stop at sentence or line breaks
    }
    return undefined;
  };
  const isCapsWord = (w?: string) => !!w && /^[A-Z]{2,}$/.test(w) && !INITIALISMS.has(w) && dict.has(w.toLowerCase());
  const capsContext = (i: number) => isCapsWord(wordAt(i, -1)) || isCapsWord(wordAt(i, 1));
  raw.forEach((r, i) => {
    if (!r.word) { tokens.push({ kind: 'gap', text: r.text }); return; }
    let info = analyzeWord(r.text, dict, custom);
    if (CAPS_WORDS.has(r.text) && capsContext(i)) {
      // IT, US and AM inside ALL CAPS text are the plain words, not letters.
      info = { ...analyzeWord(r.text.toLowerCase(), dict, custom), text: r.text, chunks: [r.text] };
    }
    if (info.pair) {
      const n = (seen.get(info.key) ?? 0) + 1;
      seen.set(info.key, n);
      const choice = opts.choices?.[`${info.key}#${n}`];
      const chosen = choice ?? PAIR_DEFAULT[info.key] ?? guessPartOfSpeech(wordAt(i, -1), wordAt(i, 1));
      const reading = chosen === 'noun' ? info.pair.noun : info.pair.verb;
      Object.assign(info, reading);
      info.pair = { ...info.pair, chosen, guessed: !choice };
    }
    tokens.push(info);
  });
  return tokens;
}

export function pairKey(tokens: Token[], index: number): string {
  const t = tokens[index] as WordInfo;
  let n = 0;
  for (let i = 0; i <= index; i++) {
    const x = tokens[i];
    if (x.kind === 'word' && x.key === t.key && x.pair) n++;
  }
  return `${t.key}#${n}`;
}

export function countWords(tokens: Token[]): number {
  return tokens.filter((t) => t.kind === 'word').length;
}
