import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { Dictionary, analyzeWord } from '../../src/core/lib/stress.ts';
import { parseArpabet } from '../../src/core/lib/phonemes.ts';
import { splitWord, guessSplit } from '../../src/core/lib/syllabify.ts';

const cmu = new Map<string, string>();
for (const line of readFileSync('data/cmudict/cmudict.dict', 'utf8').split('\n')) {
  const m = /^([a-z']+) ([^#]+)/.exec(line);
  if (m && !cmu.has(m[1])) cmu.set(m[1], m[2]);
}
const split = (w: string) => splitWord(w, parseArpabet(cmu.get(w)!))?.join('|');

describe('splitWord lines letters up with CMU syllables', () => {
  it.each([
    ['develop', 'de|vel|op'],
    ['component', 'com|po|nent'],
    ['technology', 'tech|nol|o|gy'],
    ['analysis', 'a|nal|y|sis'],
    ['photography', 'pho|tog|ra|phy'],
    ['parameter', 'pa|ram|e|ter'],
    ['create', 'cre|ate'],
    ['idea', 'i|de|a'],
    ['table', 'ta|ble'],
    ['language', 'lan|guage'],
    ['pronunciation', 'pro|nun|ci|a|tion'],
    ['application', 'ap|pli|ca|tion'],
    ['hotel', 'ho|tel'],
    ['wanted', 'wan|ted'],
    ['embedding', 'em|bed|ding'],
    ['inference', 'in|fe|rence'],
    ['prism', 'pris|m'],
  ])('%s -> %s', (w, want) => {
    expect(split(w)).toBe(want);
  });

  it('keeps the original casing', () => {
    expect(splitWord('Develop', parseArpabet(cmu.get('develop')!))).toEqual(['De', 'vel', 'op']);
  });

  it('returns the whole word for one syllable', () => {
    expect(splitWord('cache', parseArpabet(cmu.get('cache')!))).toEqual(['cache']);
  });

  it('lines up at least 97% of multi-syllable dictionary words', () => {
    let multi = 0;
    let ok = 0;
    for (const [w, pron] of cmu) {
      const ph = parseArpabet(pron);
      if (ph.filter((p) => p.stress >= 0).length < 2) continue;
      multi++;
      const s = splitWord(w, ph);
      if (s && s.join('') === w) ok++;
    }
    expect(ok / multi).toBeGreaterThan(0.97);
  });
});

describe('guessSplit for unknown words', () => {
  it('splits by vowel groups and drops a silent e', () => {
    expect(guessSplit('frobnicate')).toEqual(['frob', 'ni', 'cate']);
    expect(guessSplit('zork')).toEqual(['zork']);
  });
});

describe('glides before suffixes', () => {
  it.each([
    ['deploying', 'de|ploy|ing'], ['employing', 'em|ploy|ing'], ['reviewing', 're|view|ing'], ['playing', 'play|ing'],
    ['studying', 'stud|y|ing'], ['copying', 'cop|y|ing'],
  ])('%s splits as %s', (w, want) => {
    const file = readdirSync('public/dict').find((f) => f.startsWith('cmu-'))!;
    const d = new Dictionary(readFileSync(`public/dict/${file}`, 'utf8'));
    expect(analyzeWord(w, d).chunks.join('|')).toBe(want);
  });
});
