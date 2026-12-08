// Split a written word into syllable chunks that line up with a known
// syllable count, so the stressed chunk can be shown inline.
//
// The CMU dictionary gives phonemes, not spelling splits. This maps the
// spoken syllable count back onto letters with vowel-group rules, and uses
// the vowel quality of the stressed syllable to decide where a single
// consonant goes: de-VEL-op keeps the L because EH is a short vowel.

import type { Phone } from './phonemes.ts';

const VOWEL_LETTERS = new Set(['a', 'e', 'i', 'o', 'u', 'y']);
// Short vowels that normally close their syllable when stressed.
const CHECKED = new Set(['AE', 'EH', 'IH', 'AA', 'AH', 'UH']);
// Letter pairs inside a vowel run that are often two syllables, most likely first.
const HIATUS = ['io', 'ia', 'iu', 'eo', 'ua', 'uo', 'ue', 'oe', 'ie', 'ea', 'ui', 'ai', 'oi', 'eu', 'ao', 'oa', 'ee', 'oo', 'ei', 'ou', 'au', 'yi'];
const DIGRAPHS = ['tch', 'ch', 'sh', 'th', 'ph', 'wh', 'gh', 'ck', 'ng', 'qu', 'dg'];
const STAY_LEFT = new Set(['ck', 'ng', 'gh', 'tch', 'dg', 'x']);
const STRONG_ONSETS = new Set([
  'bl', 'br', 'cl', 'cr', 'dr', 'fl', 'fr', 'gl', 'gr', 'pl', 'pr', 'tr', 'wr',
  'thr', 'chr', 'shr', 'phr', 'str', 'spr', 'scr', 'spl', 'sch',
]);

interface Nucleus { start: number; end: number; syllabic?: boolean } // [start, end)

function isVowelAt(w: string, i: number): boolean {
  const c = w[i];
  if (c === 'y') {
    if (i === 0) return false;
    const next = w[i + 1];
    if (next === 'i' && isCons(w[i - 1])) return true; // stud-y-ing, cop-y-ing
    if (next && 'aeiou'.includes(next)) return false; // be-yond
    return true;
  }
  if (c === 'u') {
    const prev = w[i - 1];
    const next = w[i + 1];
    if (prev === 'q') return false; // qu acts as a consonant
    if (prev === 'g' && next && 'aeiouy'.includes(next) && i + 2 < w.length) return false; // guess, language
  }
  if (c === 'w') {
    const prev = w[i - 1];
    const next = w[i + 1];
    return !!prev && 'aeo'.includes(prev) && (!next || !'aeiouy'.includes(next));
  }
  return VOWEL_LETTERS.has(c);
}

function findNuclei(w: string): Nucleus[] {
  const out: Nucleus[] = [];
  let i = 0;
  while (i < w.length) {
    if (isVowelAt(w, i)) {
      const start = i;
      while (i < w.length && isVowelAt(w, i)) i++;
      out.push({ start, end: i });
    } else i++;
  }
  return out;
}

const isCons = (c: string | undefined) => !!c && /[a-z]/.test(c) && !'aeiouy'.includes(c);

/** Remove one nucleus that is most likely a silent e. Returns true if removed. */
function dropSilentE(w: string, nuc: Nucleus[], onlyLast: boolean): boolean {
  for (let k = nuc.length - 1; k >= 1; k--) {
    if (onlyLast && k !== nuc.length - 1) break;
    const n = nuc[k];
    if (n.end - n.start !== 1 || w[n.start] !== 'e') continue;
    const isLast = k === nuc.length - 1;
    const after = w.slice(n.end);
    if (isLast) {
      // Final e, or final -ed / -es / -er-less forms like "named", "makes".
      const ok = after === '' || after === 'd' || after === 's' || after === "'s";
      if (!ok) continue;
      // Syllabic -le as in "table" keeps its vowel.
      if (after === '' && w[n.start - 1] === 'l' && isCons(w[n.start - 2])) continue;
    } else if (!isCons(w[n.start - 1]) || !isCons(w[n.end])) continue;
    nuc.splice(k, 1);
    return true;
  }
  return false;
}

function splitHiatus(w: string, nuc: Nucleus[]): boolean {
  for (const pair of HIATUS) {
    for (let k = 0; k < nuc.length; k++) {
      const n = nuc[k];
      for (let i = n.start; i < n.end - 1; i++) {
        if (w.slice(i, i + 2) === pair) {
          // -tion, -cial, -sion, -gious: the i is not its own syllable.
          if (pair[0] === 'i' && 'tscgx'.includes(w[i - 1] ?? '') && 'nlusr'.includes(w[i + 2] ?? '')) continue;
          nuc.splice(k, 1, { start: n.start, end: i + 1 }, { start: i + 1, end: n.end });
          return true;
        }
      }
    }
  }
  return false;
}

function addSyllabicConsonant(w: string, nuc: Nucleus[]): boolean {
  // prism, rhythm, -ism: the m carries its own syllable.
  const m = /(s|th)m(s|'s)?$/.exec(w);
  if (m) {
    const at = w.length - m[0].length + m[1].length;
    if (!nuc.some((n) => n.start === at)) {
      nuc.push({ start: at, end: at + 1, syllabic: true });
      return true;
    }
  }
  // Final -le after a consonant whose e got lost to an -s or -d: "tables".
  const le = /[^aeiouy]l(e[sd]?|e's)$/.exec(w);
  if (le) {
    const at = w.length - le[0].length + 1;
    if (!nuc.some((n) => n.start <= at + 1 && n.end > at + 1)) {
      nuc.push({ start: at + 1, end: at + 2 });
      nuc.sort((a, b) => a.start - b.start);
      return true;
    }
  }
  return false;
}

function mergeClosest(nuc: Nucleus[]): void {
  // Merge the pair separated by the fewest letters, latest first.
  let best = nuc.length - 2;
  let gap = Infinity;
  for (let k = nuc.length - 2; k >= 0; k--) {
    const g = nuc[k + 1].start - nuc[k].end;
    if (g < gap) { gap = g; best = k; }
  }
  nuc.splice(best, 2, { start: nuc[best].start, end: nuc[best + 1].end });
}

/** Break a consonant cluster into units, keeping digraphs together. */
function consonantUnits(s: string): string[] {
  const units: string[] = [];
  let i = 0;
  while (i < s.length) {
    const d = DIGRAPHS.find((g) => s.startsWith(g, i));
    if (d) { units.push(d); i += d.length; } else { units.push(s[i]); i++; }
  }
  return units;
}

/** How many letters of the cluster go to the left syllable. */
function leftShare(cluster: string, leftStressedChecked: boolean, next = ''): number {
  if (cluster.length === 0) return 0;
  // gu and qu before a vowel start the next syllable: lan-guage, e-quip.
  if (/[gq]u$/.test(cluster) && cluster.length >= 2) {
    return cluster.length - 2 - (cluster.length > 2 ? 0 : 0);
  }
  // n + soft g is two sounds: en-gine, dan-ger.
  if (cluster === 'ng' && 'eiy'.includes(next)) return 1;
  const units = consonantUnits(cluster);
  if (units.length === 1) {
    const u = units[0];
    if (STAY_LEFT.has(u) || u === "'") return u.length;
    return leftStressedChecked ? u.length : 0;
  }
  // Double letters split down the middle: com-mit, hap-pen, ad-dress, mid-dle.
  if (units[0] === units[1] && units[0].length === 1) return 1;
  const last = units[units.length - 1];
  const prev = units[units.length - 2];
  // A stressed short vowel keeps one consonant: pho-TOG-ra-phy, in-crease, con-tro.
  if (leftStressedChecked) {
    if (units.length === 2) return units[0].length;
    if (STRONG_ONSETS.has(prev + last)) return cluster.length - (prev + last).length;
    return cluster.length - last.length;
  }
  const onset3 = units.length >= 3 ? units.slice(-3).join('') : '';
  if (STRONG_ONSETS.has(onset3) && units.length > 3) return cluster.length - onset3.length;
  if (STRONG_ONSETS.has(prev + last) && prev !== last && !STAY_LEFT.has(prev)) {
    return cluster.length - (prev + last).length;
  }
  return cluster.length - last.length;
}

function fitNuclei(w: string, n: number, eagerFinalE: boolean): Nucleus[] | null {
  const nuc = findNuclei(w);
  if (nuc.length === 0) return null;
  if (eagerFinalE && nuc.length >= n) dropSilentE(w, nuc, true);
  let guard = 0;
  while (nuc.length !== n && guard++ < 12) {
    if (nuc.length > n) {
      if (!dropSilentE(w, nuc, false)) mergeClosest(nuc);
    } else if (!addSyllabicConsonant(w, nuc) && !splitHiatus(w, nuc)) break;
  }
  return nuc.length === n ? nuc : null;
}


/** A glide after a vowel belongs to that vowel before a suffix: de-ploy-ing, re-view-ing, play-er. */
function keepGlides(chunks: string[]): string[] {
  for (let k = 1; k < chunks.length; k++) {
    const left = chunks[k - 1].toLowerCase();
    const right = chunks[k].toLowerCase();
    const glide = right[0];
    if ((glide === 'y' || glide === 'w') && /[aeou]$/.test(left) && /^[yw](ing|ings|ed|er|ers|able|al|ee|ees)$/.test(right)) {
      chunks[k - 1] += chunks[k][0];
      chunks[k] = chunks[k].slice(1);
    }
  }
  return chunks;
}

/**
 * Split `word` (original casing kept) into exactly `phones`' syllable count.
 * Returns null when the letters cannot be lined up sensibly.
 */
export function splitWord(word: string, phones: Phone[]): string[] | null {
  const vowels = phones.filter((p) => p.stress >= 0);
  const n = vowels.length;
  if (n <= 1) return [word];
  const w = word.toLowerCase().replace(/’/g, "'");
  if (!/^[a-z']+$/.test(w)) return null;

  // Final silent e first, so "create" becomes cre-ate rather than crea-te.
  // If that makes the count impossible to reach, retry without it.
  const nuc = fitNuclei(w, n, true) ?? fitNuclei(w, n, false);
  if (!nuc) return null;

  const cuts: number[] = [];
  for (let k = 0; k < n - 1; k++) {
    const cluster = w.slice(nuc[k].end, nuc[k + 1].start);
    const v = vowels[k];
    const closed = v.stress === 1 && CHECKED.has(v.p);
    const share = nuc[k + 1].syllabic ? cluster.length : leftShare(cluster, closed, w[nuc[k + 1].start]);
    cuts.push(nuc[k].end + share);
  }
  const chunks: string[] = [];
  let from = 0;
  for (const c of cuts) {
    chunks.push(word.slice(from, c));
    from = c;
  }
  chunks.push(word.slice(from));
  if (chunks.some((c) => c.length === 0)) return null;
  return keepGlides(chunks);
}

/**
 * Rough syllable split when there is no pronunciation, for guessed words.
 * Uses the same vowel-group rules without a target count.
 */
export function guessSplit(word: string): string[] {
  const w = word.toLowerCase().replace(/’/g, "'");
  if (!/^[a-z']+$/.test(w)) return [word];
  const nuc = findNuclei(w);
  if (nuc.length > 1) dropSilentE(w, nuc, true);
  if (nuc.length <= 1) return [word];
  const chunks: string[] = [];
  let from = 0;
  for (let k = 0; k < nuc.length - 1; k++) {
    const cluster = w.slice(nuc[k].end, nuc[k + 1].start);
    const c = nuc[k].end + leftShare(cluster, false, w[nuc[k + 1].start]);
    chunks.push(word.slice(from, c));
    from = c;
  }
  chunks.push(word.slice(from));
  return keepGlides(chunks.filter((c) => c.length > 0));
}
