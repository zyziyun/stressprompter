import { describe, it, expect } from 'vitest';
import { TERMS, slugOf } from '../../src/core/data/terms.ts';
import { EXAMPLES } from '../../src/core/data/examples.ts';
import { dailySchedule, dailyWord, dayNumber, termOfDay, EPOCH } from '../../src/core/data/daily.ts';
import { longest } from '../../extension/src/selection.ts';

const SITE = 'https://stressprompter.vercel.app';
const day = (i: number) => new Date(EPOCH + i * 86_400_000);

describe('word of the day', () => {
  it('is the same word all day in UTC', () => {
    const a = termOfDay(new Date('2026-12-08T00:00:00Z'));
    const b = termOfDay(new Date('2026-12-08T23:59:59Z'));
    expect(a).toBe(b);
    expect(termOfDay(new Date('2026-12-09T00:00:00Z'))).not.toBe(a);
  });

  it('shows every term once before any repeats', () => {
    const seen = new Set(Array.from({ length: TERMS.length }, (_, i) => termOfDay(day(i)).word));
    expect(seen.size).toBe(TERMS.length);
    expect(termOfDay(day(TERMS.length))).toBe(termOfDay(day(0)));
  });

  it('works for dates before the epoch', () => {
    expect(dayNumber(day(-3))).toBe(-3);
    expect(TERMS).toContain(termOfDay(day(-3)));
  });

  it('cycles a short list without gaps', () => {
    const list = TERMS.slice(0, 12);
    expect(new Set(Array.from({ length: 12 }, (_, i) => termOfDay(day(i), list))).size).toBe(12);
  });
});

describe('word-of-day.json entries', () => {
  const d = dailyWord(new Date('2026-12-08T12:00:00Z'), SITE);
  const t = TERMS.find((x) => x.word === d.word)!;

  it('carry the term fields a widget needs', () => {
    expect(d.date).toBe('2026-12-08');
    expect(d.say).toBe(t.say);
    expect(d.ipa).toBe(t.ipa);
    expect(dailyWord(new Date('2026-12-08T12:00:00Z'), SITE, () => 'kənˈtɹɪbjut').ipa).toBe(t.ipa || 'kənˈtɹɪbjut');
    expect(d.stress).toBe(t.stress);
    expect(d.syllables).toEqual(t.syl);
    expect(d.example).toBe(EXAMPLES[t.word] ?? null);
    expect(d.wrong).toBe(t.wrong ?? null);
  });

  it('link to the word page and the practice deep link', () => {
    expect(d.slug).toBe(slugOf(t.word));
    expect(d.page).toBe(`${SITE}/words/${d.slug}/`);
    expect(d.practice).toBe(`${SITE}/?practice=${encodeURIComponent(d.slug)}`);
  });

  it('give every term an example sentence and a slug', () => {
    for (const x of TERMS) {
      expect(EXAMPLES[x.word], x.word).toBeTruthy();
      expect(slugOf(x.word)).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it('fill IPA for dictionary terms from the dictionary when given one', () => {
    const cmuTerm = TERMS.findIndex((x) => !x.ipa);
    expect(cmuTerm).toBeGreaterThanOrEqual(0);
    const hits = dailySchedule(day(0), TERMS.length, SITE, (w) => `ipa:${w}`).filter((e) => e.ipa.startsWith('ipa:'));
    expect(hits.length).toBe(TERMS.filter((x) => !x.ipa).length);
  });

  it('schedule consecutive UTC dates, starting today', () => {
    const s = dailySchedule(new Date('2026-12-08T22:30:00-08:00'), 31, SITE);
    expect(s).toHaveLength(31);
    expect(s[0].date).toBe('2026-12-09');
    expect(s[1].date).toBe('2026-12-10');
    expect(s[30].date).toBe('2027-01-08');
    expect(new Set(s.map((x) => x.word)).size).toBe(31);
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });

  it('use no em-dashes in any widget text', () => {
    for (const e of dailySchedule(day(0), TERMS.length, SITE)) expect(`${e.say} ${e.example ?? ''}`).not.toMatch(/[—–]/);
  });
});

describe('extension selection', () => {
  it('keeps the longest frame selection', () => {
    expect(longest([undefined, 'ab', 'abcd', ''])).toBe('abcd');
    expect(longest([])).toBe('');
  });
});
