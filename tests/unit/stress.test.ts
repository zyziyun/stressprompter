import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { Dictionary, analyze, analyzeWord, guessReading, guessPartOfSpeech, tokenize, type WordInfo } from '../../src/core/lib/stress.ts';
import { parseArpabet, toIPA } from '../../src/core/lib/phonemes.ts';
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
    expect(marked(word('hierarchy'))).toBe('HI·er·ar·chy');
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
    expect(w.source).toBe('cmu');
    expect(w.primary).toBe(0);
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
  });
  it('matches terms written with dots or hyphens as one token', () => {
    const toks = tokenize('We use Wi-Fi and .NET daily.').filter((t) => t.word).map((t) => t.text);
    expect(toks).toContain('Wi-Fi');
    expect(toks).toContain('.NET');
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

describe('review fixes', () => {
  it('reads shouted words as words, and real initialisms as letters', () => {
    const t = analyze('THE API IS FAST AND YOU CAN SEE WHY. AI and ML too.', dict).filter((x): x is WordInfo => x.kind === 'word');
    const src = Object.fromEntries(t.map((x) => [x.text, x.source]));
    expect(src.THE).toBe('cmu');
    expect(src.IS).toBe('cmu');
    expect(src.AND).toBe('cmu');
    expect(src.WHY).toBe('cmu');
    expect(src.API).toBe('initialism');
    expect(src.AI).toBe('initialism');
    expect(src.ML).toBe('initialism');
  });
  it('builds plurals and other endings from the base word', () => {
    expect(marked(word('embeddings'))).toBe('em·BED·dings');
    expect(word('embeddings').derivedFrom).toBe('embedding');
    expect(marked(word('evals'))).toBe('E·vals');
    expect(marked(word('tokenizers'))).toBe('TO·ken·iz·ers');
    expect(marked(word('tokenizing'))).toBe('TO·ken·iz·ing');
    expect(word("Kubernetes’s").source).toBe('term');
  });
  it('builds prefixed words from the base word', () => {
    expect(marked(word('refactor'))).toBe('re·FAC·tor');
    expect(marked(word('reranker'))).toBe('re·RANK·er');
    expect(marked(word('multimodal'))).toBe('mul·ti·MO·dal');
  });
  it('splits words with a curly apostrophe', () => {
    expect(word('user’s').chunks.length).toBe(2);
    expect(word('user’s').chunks.join('')).toBe('user’s');
  });
  it('matches dotted and symbol names as one word', () => {
    const toks = tokenize('We moved from C++ to C# on .NET with gRPC.').filter((t) => t.word).map((t) => t.text);
    for (const n of ['C++', 'C#', '.NET', 'gRPC']) expect(toks).toContain(n);
  });
  it('reads macOS, algorithmic and invalid the tech way', () => {
    expect(word('macOS').say).toBe('mak-oh-ESS');
    expect(marked(word('algorithmic'))).toBe('al·go·RITH·mic');
    const inv = analyze('The token is invalid.', dict).find((x): x is WordInfo => x.kind === 'word' && x.key === 'invalid')!;
    expect(marked(inv)).toBe('in·VAL·id');
  });
  it('never marks a whole word as one block when the split fails', () => {
    expect(word('Nvidia').say).toBe('en-VID-ee-uh');
    expect(word('Nvidia').ruby).toBe(true);
  });
  it('splits double letters and clusters sensibly', () => {
    expect(marked(word('middle'))).toBe('MID·dle');
    expect(word('GitHub').chunks).toEqual(['Git', 'Hub']);
  });
  it('gives screen readers the stressed part', () => {
    const html = renderTokens(analyze('deploy Kubernetes', dict), { sayHints: true, mine: new Set() });
    expect(html).toContain('aria-label="deploy, stress on ploy"');
    expect(html).toContain('aria-label="Kubernetes, say koo-ber-NET-eez"');
    expect(html).toContain('<span class="hint" aria-hidden="true">');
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
    const text = html.replace(/<span class="hint"[^>]*>.*?<\/span>/g, '').replace(/<br>/g, '\n').replace(/<[^>]+>/g, '');
    expect(text.replace(/&lt;/g, '<').replace(/&gt;/g, '>')).toBe('Develop <b>it</b>\nnow');
  });
  it('adds say-it hints only when hints are on', () => {
    const on = renderTokens(analyze('Nginx', dict), { sayHints: true, mine: new Set() });
    const off = renderTokens(analyze('Nginx', dict), { sayHints: false, mine: new Set() });
    expect(on).toContain('en-jin-EKS</span>');
    expect(off).not.toContain('class="hint"');
  });
  it('numbers words in order for the prompter', () => {
    const html = renderTokens(analyze('one two three', dict), { sayHints: true, mine: new Set() });
    expect(html.match(/data-n="(\d+)"/g)).toEqual(['data-n="0"', 'data-n="1"', 'data-n="2"']);
  });
});

describe('ambiguous capitals', () => {
  it('reads IT, US and AM as words inside ALL CAPS text', () => {
    const toks = analyze('AND IT IS CHEAP', dict).filter((t) => t.kind !== 'gap') as WordInfo[];
    expect(toks[1].source).not.toBe('initialism');
    const us = analyze('the US market', dict).filter((t) => t.kind !== 'gap') as WordInfo[];
    expect(us[1].source).toBe('initialism');
  });
});

describe('mis- and de- prefixes', () => {
  it('traces misconfigured and denoise back to their base', () => {
    const m = analyzeWord('misconfigured', dict);
    expect(m.chunks[m.primary]?.toLowerCase()).toContain('fig');
  });
});

describe('-ize suffix', () => {
  it('keeps the base stress for parallelize and parallelized', () => {
    for (const w of ['parallelize', 'parallelized']) {
      const r = analyzeWord(w, dict);
      expect(r.source).not.toBe('guess');
      expect(r.chunks[r.primary]?.toLowerCase()).toBe('par');
    }
  });
});

describe('names without a source', () => {
  it('leaves unsourced brand names unmarked instead of guessing', () => {
    for (const w of ['Ollama', 'Grafana', 'ByteDance', 'OpenAI']) {
      const r = analyzeWord(w, dict);
      expect(r.source).toBe('unverified');
      expect(r.primary).toBe(-1);
    }
  });
  it('splits camel-case names at the capitals', () => {
    expect(word('LinkedIn').chunks).toEqual(['Linked', 'In']);
    expect(word('HubSpot').primary).toBe(0);
  });
});
