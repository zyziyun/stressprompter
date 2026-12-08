import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { Dictionary, analyze, analyzeWord, guessReading, guessPartOfSpeech, tokenize, type WordInfo } from '../../src/lib/stress.ts';
import { parseArpabet, toIPA } from '../../src/lib/phonemes.ts';
import { renderTokens } from '../../src/ui/render.ts';

let dict: Dictionary;
beforeAll(() => {
  const file = readdirSync('public/dict').find((f: string) => f.startsWith('cmu-'))!;
  dict = new Dictionary(readFileSync(`public/dict/${file}`, 'utf8'));
});

const marked = (w: WordInfo) => w.chunks.map((c, i) => (i === w.primary ? c.toUpperCase() : c)).join('·');
const word = (text: string) => analyzeWord(text, dict);

describe('dictionary words', () => {
  it('marks the stressed syllable', () => {
    expect(marked(word('develop'))).toBe('de·VEL·op');
    expect(marked(word('hierarchy'))).toBe('HI·e·rar·chy');
    expect(marked(word('photography'))).toBe('pho·TOG·ra·phy');
    expect(word('develop').source).toBe('cmu');
  });
  it('uses the last primary when CMU gives two', () => {
    expect(marked(word('engineer'))).toBe('en·gi·NEER');
  });
  it('keeps casing and punctuation outside the word', () => {
    const t = analyze('Develop, then deploy.', dict).filter((x): x is WordInfo => x.kind === 'word');
    expect(t.map((x) => x.text)).toEqual(['Develop', 'then', 'deploy']);
    expect(marked(t[0])).toBe('De·VEL·op'.replace('De', 'De'));
  });
  it('does not mark one-syllable words', () => {
    expect(word('cat').primary).toBe(-1);
  });
  it('handles possessives on known words', () => {
    const w = word("Python's");
    expect(w.chunks.join('')).toBe("Python's");
    expect(w.source).toBe('term' === w.source ? 'term' : 'cmu');
  });
  it('makes IPA with a stress mark', () => {
    expect(word('develop').ipa).toBe('dɪˈvɛləp');
    expect(toIPA(parseArpabet('D AH0 T AH0'))).toBe('dətə');
  });
});

describe('curated tech terms', () => {
  it('uses the curated respelling for names the dictionary lacks', () => {
    const k = word('Kubernetes');
    expect(k.source).toBe('term');
    expect(marked(k)).toBe('Ku·ber·NET·es');
    expect(k.say).toBe('koo-ber-NET-eez');
    expect(k.hearable).toBe(false);
  });
  it('shows a respelling above names whose spelling does not map', () => {
    const n = word('Nginx');
    expect(n.ruby).toBe(true);
    expect(n.say).toBe('en-jin-EKS');
    expect(n.chunks).toEqual(['Nginx']);
  });
  it('overrides the CMU reading when the tech meaning differs', () => {
    expect(marked(word('Boolean'))).toBe('BOO·le·an');
    expect(marked(word('Intel'))).toBe('IN·tel');
  });
  it('matches terms written with dots or hyphens as one token', () => {
    const toks = tokenize('We use Wi-Fi and DALL-E daily.').filter((t) => t.word).map((t) => t.text);
    expect(toks).toContain('Wi-Fi');
    expect(toks).toContain('DALL-E');
  });
  it('adds notes to everyday words people often stress wrong', () => {
    const d = word('develop');
    expect(d.term?.note).toMatch(/second syllable/);
  });
});

describe('initialisms', () => {
  it('stresses the last letter', () => {
    const a = word('API');
    expect(a.source).toBe('initialism');
    expect(marked(a)).toBe('A·P·I');
    expect(marked(word('GPUs'))).toBe('G·P·US');
  });
  it('leaves real all-caps words to the dictionary', () => {
    expect(word('NASA').source).toBe('cmu');
  });
});

describe('words not in any list', () => {
  it('guesses and says so', () => {
    const g = word('frobnication');
    expect(g.source).toBe('guess');
    expect(marked(g)).toBe('frob·ni·CA·tion');
  });
  it('uses suffix rules', () => {
    expect(guessReading('zorbify').primary).toBe(0);
    expect(guessReading('blorgic').chunks.length).toBe(2);
  });
});

describe('noun and verb pairs', () => {
  it('guesses from the words around them', () => {
    expect(guessPartOfSpeech('to', 'the')).toBe('verb');
    expect(guessPartOfSpeech('the', 'is')).toBe('noun');
    expect(guessPartOfSpeech(undefined, 'your')).toBe('verb');
  });
  it('marks REcord and reCORD', () => {
    const noun = analyze('The record is old.', dict).find((t): t is WordInfo => t.kind === 'word' && t.key === 'record')!;
    const verb = analyze('We record every request.', dict).find((t): t is WordInfo => t.kind === 'word' && t.key === 'record')!;
    expect(marked(noun)).toBe('REC·ord');
    expect(marked(verb)).toBe('re·CORD');
    expect(noun.pair?.guessed).toBe(true);
  });
  it('respects a saved choice', () => {
    const t = analyze('The record is old.', dict, { choices: { 'record#1': 'verb' } }).find((x): x is WordInfo => x.kind === 'word' && x.key === 'record')!;
    expect(t.pair?.chosen).toBe('verb');
    expect(t.pair?.guessed).toBe(false);
  });
});

describe('custom words', () => {
  it('shows your own respelling', () => {
    const t = analyze('Hi, I am Ziyun.', dict, { custom: [{ word: 'Ziyun', say: 'ZEE-yoon' }] }).find((x): x is WordInfo => x.kind === 'word' && x.key === 'ziyun')!;
    expect(t.source).toBe('custom');
    expect(t.say).toBe('ZEE-yoon');
  });
});

describe('rendering', () => {
  it('wraps the stressed syllable and keeps the text intact', () => {
    const html = renderTokens(analyze('Develop <b>it</b>\nnow', dict), { sayHints: true, mine: new Set() });
    expect(html).toContain('<span class="sy p">vel</span>');
    expect(html).toContain('<br>');
    const text = html.replace(/<rt>.*?<\/rt>/g, '').replace(/<br>/g, '\n').replace(/<[^>]+>/g, '');
    expect(text.replace(/&lt;/g, '<').replace(/&gt;/g, '>')).toBe('Develop <b>it</b>\nnow');
  });
  it('adds ruby respellings only when hints are on', () => {
    const on = renderTokens(analyze('Nginx', dict), { sayHints: true, mine: new Set() });
    const off = renderTokens(analyze('Nginx', dict), { sayHints: false, mine: new Set() });
    expect(on).toContain('<rt>en-jin-EKS</rt>');
    expect(off).not.toContain('<rt>');
  });
  it('numbers words in order for the prompter', () => {
    const html = renderTokens(analyze('one two three', dict), { sayHints: true, mine: new Set() });
    expect(html.match(/data-n="(\d+)"/g)).toEqual(['data-n="0"', 'data-n="1"', 'data-n="2"']);
  });
});
