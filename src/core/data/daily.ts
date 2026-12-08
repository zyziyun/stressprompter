// Word of the day, shared by the Chrome side panel, the build's word-of-day.json
// and any future home-screen widget. Platform-free and deterministic: the same UTC
// date gives the same word everywhere, with no repeats inside one pass of the list.
import { TERMS, slugOf, type Term } from './terms.ts';
import { EXAMPLES } from './examples.ts';

const DAY_MS = 86_400_000;
/** Day 0 of the rotation. */
export const EPOCH = Date.UTC(2026, 0, 1);

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** A step coprime to n, so day * step mod n visits every index once per n days. */
function stride(n: number): number {
  let s = Math.max(1, Math.round(n * 0.618));
  while (gcd(s, n) !== 1) s++;
  return s;
}

export function dayNumber(date: Date): number {
  return Math.floor((date.getTime() - EPOCH) / DAY_MS);
}

export function termOfDay(date: Date, terms: readonly Term[] = TERMS): Term {
  const n = terms.length;
  const d = dayNumber(date);
  return terms[(((d * stride(n)) % n) + n) % n];
}

export interface DailyWord {
  date: string;
  word: string;
  slug: string;
  syllables: string[] | null;
  stress: number;
  say: string;
  ipa: string;
  wrong: string | null;
  example: string | null;
  page: string;
  practice: string;
}

/** `ipaFor` fills IPA for dictionary terms, whose IPA comes from CMU rather than the list. */
export type IpaFor = (word: string) => string;

export function dailyWord(date: Date, site: string, ipaFor?: IpaFor): DailyWord {
  const t = termOfDay(date);
  const slug = slugOf(t.word);
  return {
    date: date.toISOString().slice(0, 10),
    word: t.word,
    slug,
    syllables: t.syl,
    stress: t.stress,
    say: t.say,
    ipa: t.ipa || ipaFor?.(t.word) || '',
    wrong: t.wrong ?? null,
    example: EXAMPLES[t.word] ?? null,
    page: `${site}/words/${slug}/`,
    practice: `${site}/?practice=${encodeURIComponent(slug)}`,
  };
}

/** Today plus the next days, for static files a widget can read without a server. */
export function dailySchedule(from: Date, days: number, site: string, ipaFor?: IpaFor): DailyWord[] {
  const start = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate());
  return Array.from({ length: days }, (_, i) => dailyWord(new Date(start + i * DAY_MS), site, ipaFor));
}
