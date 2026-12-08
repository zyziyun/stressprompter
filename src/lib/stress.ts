// Turns script text into tokens with stress information.
// Pure logic: no DOM, so it runs in unit tests and in the browser.

import { decodePhones, stressPattern, toIPA, type Phone } from './phonemes.ts';
import { splitWord, guessSplit } from './syllabify.ts';
import { TERMS, type Term } from '../data/terms.ts';

export type Source = 'term' | 'cmu' | 'guess' | 'initialism' | 'custom';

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
const TOKEN_RE = new RegExp(
  `(${SPECIAL.map(escapeRe).join('|')})(?![A-Za-z0-9])|([A-Za-z][A-Za-z'’]*)|([^A-Za-z]+)`,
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
    // Letters could not be lined up with sounds: mark the whole word.
    return { chunks: [text], primary: 0, secondary: [], ipa };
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
  n: 'ɛn', o: 'oʊ', p: 'pi', q: 'kju', r: 'ɑɹ', s: 'ɛs', t: 'ti', u: 'ju', v: 'vi', w: 'ˈdʌbəlju', x: 'ɛks', y: 'waɪ', z: 'zi',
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

export function analyzeWord(text: string, dict: Dictionary, custom?: Map<string, CustomWord>): WordInfo {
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

  const isCaps = /^[A-Z]{2,5}s?$/.test(text) && !/^[A-Z]s$/.test(text);
  const looked = dict.lookup(key);
  if (isCaps && !(looked && text.length >= 4)) {
    const r = initialism(text);
    return { ...base, ...r, source: 'initialism', syllables: r.chunks.length, hearable: true };
  }

  if (looked) {
    const readings = looked.map((ph) => readingFromPhones(text, ph));
    const syllables = stressPattern(looked[0]).length;
    const info: WordInfo = { ...base, ...readings[0], source: 'cmu', syllables, hearable: true, term };
    if (term) info.say = term.say;
    if (readings.length === 2) info.pair = { noun: readings[0], verb: readings[1], chosen: 'noun', guessed: true };
    return info;
  }

  // Possessive or contraction on a known base: Python's, Kubernetes's.
  const poss = /^(.+?)('s|')$/i.exec(norm);
  if (poss) {
    const inner = analyzeWord(text.slice(0, poss[1].length), dict, custom);
    if (inner.source !== 'guess') {
      const tail = text.slice(poss[1].length);
      const chunks = inner.chunks.slice();
      chunks[chunks.length - 1] += tail;
      return { ...inner, text, key, chunks, pair: undefined };
    }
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
  raw.forEach((r, i) => {
    if (!r.word) { tokens.push({ kind: 'gap', text: r.text }); return; }
    const info = analyzeWord(r.text, dict, custom);
    if (info.pair) {
      const n = (seen.get(info.key) ?? 0) + 1;
      seen.set(info.key, n);
      const choice = opts.choices?.[`${info.key}#${n}`];
      const chosen = choice ?? guessPartOfSpeech(wordAt(i, -1), wordAt(i, 1));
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
