import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { TERMS, slugOf } from '../../src/core/data/terms.ts';
import { EXAMPLES } from '../../src/core/data/examples.ts';
import { UNVERIFIED } from '../../src/core/data/unverified.ts';
import { parseArpabet, stressPattern } from '../../src/core/lib/phonemes.ts';

const cmu = new Map<string, string>();
for (const line of readFileSync('data/cmudict/cmudict.dict', 'utf8').split('\n')) {
  const m = /^([a-z']+) ([^#]+)/.exec(line);
  if (m && !cmu.has(m[1])) cmu.set(m[1], m[2]);
}
const sayParts = (s: string) => s.split(/[- ]/).filter(Boolean);
const capsIndex = (s: string) => sayParts(s).findIndex((p) => p === p.toUpperCase() && /[A-Z]/.test(p));

describe('curated term list', () => {
  it('stays between 250 and 400 entries', () => {
    expect(TERMS.length).toBeLessThanOrEqual(400);
    expect(TERMS.length).toBeGreaterThanOrEqual(250);
  });

  it.each(TERMS.map((t) => [t.word, t] as const))('%s has a source, a confidence label and one stressed part', (_w, t) => {
    expect(['dictionary', 'official', 'reference', 'usage']).toContain(t.conf);
    expect(t.src).toMatch(/^https:\/\//);
    expect(capsIndex(t.say)).toBeGreaterThanOrEqual(0);
    expect(sayParts(t.say).filter((p) => p === p.toUpperCase() && /[A-Z]/.test(p))).toHaveLength(1);
    if (t.conf !== 'dictionary') expect(t.ipa).not.toBe('');
    if (t.conf === 'official') expect(t.src).not.toMatch(/wikipedia\.org/);
    if (t.conf === 'dictionary') expect(t.src).toBe('https://github.com/cmusphinx/cmudict');
  });

  it('has unique words and slugs', () => {
    const slugs = TERMS.map((t) => slugOf(t.word));
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('spells syllables that rebuild the word', () => {
    for (const t of TERMS) {
      if (!t.syl) continue;
      expect(t.syl.join('').toLowerCase(), t.word).toBe(t.word.toLowerCase());
      if (t.conf !== 'dictionary') expect(t.syl.length, t.word).toBe(sayParts(t.say).length);
    }
  });

  it('agrees with CMU on every entry labeled dictionary', () => {
    const bad: string[] = [];
    for (const t of TERMS.filter((x) => x.conf === 'dictionary')) {
      const pron = cmu.get(t.word.toLowerCase());
      if (!pron) { bad.push(`${t.word}: not in CMU`); continue; }
      const pat = stressPattern(parseArpabet(pron));
      const primary = pat.lastIndexOf(1);
      if (pat.length !== sayParts(t.say).length || primary !== capsIndex(t.say)) {
        bad.push(`${t.word}: CMU ${pat.join('')} vs ${t.say}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('has one example sentence per term and none left over', () => {
    const words = new Set(TERMS.map((t) => t.word));
    for (const t of TERMS) expect(EXAMPLES[t.word]?.trim(), t.word).toBeTruthy();
    expect(Object.keys(EXAMPLES).filter((w) => !words.has(w))).toEqual([]);
  });

  it('uses each term inside its own example, without em-dashes', () => {
    for (const t of TERMS) {
      const ex = EXAMPLES[t.word] ?? '';
      expect(ex.toLowerCase(), t.word).toContain(t.word.toLowerCase());
      expect(ex, t.word).not.toMatch(/[\u2014\u2013]/);
    }
  });

  it('keeps wrong versions different from the right one and stressed once', () => {
    for (const t of TERMS.filter((x) => x.wrong !== undefined)) {
      const w = t.wrong!;
      expect(w, t.word).not.toBe('');
      expect(w, t.word).not.toBe(t.say);
      expect(sayParts(w).filter((p) => p === p.toUpperCase() && /[A-Z]/.test(p)), t.word).toHaveLength(1);
    }
  });

  it('dates every added entry as an ISO day', () => {
    for (const t of TERMS.filter((x) => x.added !== undefined)) expect(t.added, t.word).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('does not list a curated term as unverified', () => {
    const clash = TERMS.filter((t) => UNVERIFIED.has(t.word.toLowerCase())).map((t) => t.word);
    expect(clash).toEqual([]);
  });

  it('keeps notes free of em-dashes', () => {
    for (const t of TERMS) if (t.note) expect(t.note, t.word).not.toMatch(/[\u2014\u2013]/);
  });
});

