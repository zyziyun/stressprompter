// ARPAbet phonemes from the CMU Pronouncing Dictionary, a one-character
// encoding used in the shipped dictionary file, and ARPAbet to IPA.

export const VOWELS = ['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW'] as const;
export const CONSONANTS = ['B', 'CH', 'D', 'DH', 'F', 'G', 'HH', 'JH', 'K', 'L', 'M', 'N', 'NG', 'P', 'R', 'S', 'SH', 'T', 'TH', 'V', 'W', 'Y', 'Z', 'ZH'] as const;

const VOWEL_CHARS = 'a@^oWYeREiIOQuU';
const CONS_CHARS = 'bcdDfghjklmnNprsStTvwyzZ';

const encodeMap = new Map<string, string>();
const decodeMap = new Map<string, string>();
VOWELS.forEach((v, i) => { encodeMap.set(v, VOWEL_CHARS[i]); decodeMap.set(VOWEL_CHARS[i], v); });
CONSONANTS.forEach((c, i) => { encodeMap.set(c, CONS_CHARS[i]); decodeMap.set(CONS_CHARS[i], c); });

export interface Phone {
  p: string; // ARPAbet symbol without stress digit
  stress: -1 | 0 | 1 | 2; // -1 for consonants
}

export function isVowel(p: string): boolean {
  return (VOWELS as readonly string[]).includes(p);
}

/** Parse "D IH0 V EH1 L AH0 P" into phones. */
export function parseArpabet(s: string): Phone[] {
  return s.trim().split(/\s+/).map((tok) => {
    const m = /^([A-Z]+)([012])?$/.exec(tok);
    if (!m) throw new Error(`bad phoneme ${tok}`);
    return { p: m[1], stress: m[2] === undefined ? -1 : (Number(m[2]) as 0 | 1 | 2) };
  });
}

/** Vowels become their char plus a stress digit, consonants a single char. */
export function encodePhones(phones: Phone[]): string {
  let out = '';
  for (const ph of phones) {
    const c = encodeMap.get(ph.p);
    if (!c) throw new Error(`unknown phoneme ${ph.p}`);
    out += isVowel(ph.p) ? c + String(ph.stress) : c;
  }
  return out;
}

export function decodePhones(code: string): Phone[] {
  const out: Phone[] = [];
  for (let i = 0; i < code.length; i++) {
    const p = decodeMap.get(code[i]);
    if (!p) throw new Error(`bad code char ${code[i]}`);
    if (isVowel(p)) {
      out.push({ p, stress: Number(code[i + 1]) as 0 | 1 | 2 });
      i++;
    } else out.push({ p, stress: -1 });
  }
  return out;
}

/** Stress per syllable: 1 primary, 2 secondary, 0 none. */
export function stressPattern(phones: Phone[]): number[] {
  return phones.filter((ph) => ph.stress >= 0).map((ph) => ph.stress);
}

const IPA: Record<string, string> = {
  AA: 'ɑ', AE: 'æ', AO: 'ɔ', AW: 'aʊ', AY: 'aɪ', EH: 'ɛ', EY: 'eɪ', IH: 'ɪ', IY: 'i', OW: 'oʊ', OY: 'ɔɪ', UH: 'ʊ', UW: 'u',
  B: 'b', CH: 'tʃ', D: 'd', DH: 'ð', F: 'f', G: 'ɡ', HH: 'h', JH: 'dʒ', K: 'k', L: 'l', M: 'm', N: 'n', NG: 'ŋ', P: 'p',
  R: 'ɹ', S: 's', SH: 'ʃ', T: 't', TH: 'θ', V: 'v', W: 'w', Y: 'j', Z: 'z', ZH: 'ʒ',
};

// Two-consonant onsets that can start an English syllable, used to place the stress mark.
const ONSETS2 = new Set(['P R', 'P L', 'B R', 'B L', 'T R', 'D R', 'K R', 'K L', 'G R', 'G L', 'F R', 'F L', 'TH R', 'SH R', 'S P', 'S T', 'S K', 'S M', 'S N', 'S L', 'S W', 'T W', 'K W', 'D W', 'P Y', 'B Y', 'K Y', 'F Y', 'M Y', 'HH Y', 'V Y']);

/** Convert phones to a broad General American IPA string with ˈ and ˌ marks. */
export function toIPA(phones: Phone[]): string {
  const vowelIdx = phones.map((ph, i) => (ph.stress >= 0 ? i : -1)).filter((i) => i >= 0);
  const markAt = new Map<number, string>();
  vowelIdx.forEach((vi, k) => {
    const st = phones[vi].stress;
    if (st === 0 || vowelIdx.length < 2) return;
    const prevV = k === 0 ? -1 : vowelIdx[k - 1];
    // Consonants between previous vowel and this one.
    const cons = phones.slice(prevV + 1, vi).map((p) => p.p);
    let onset = 0;
    if (k === 0) onset = cons.length;
    else if (cons.length >= 3 && cons[cons.length - 3] === 'S' && ONSETS2.has(cons.slice(-2).join(' '))) onset = 3;
    else if (cons.length >= 2 && ONSETS2.has(cons.slice(-2).join(' '))) onset = 2;
    else if (cons.length >= 1 && cons[cons.length - 1] !== 'NG') onset = 1;
    markAt.set(vi - onset, st === 1 ? 'ˈ' : 'ˌ');
  });
  let out = '';
  phones.forEach((ph, i) => {
    const m = markAt.get(i);
    if (m) out += m;
    if (ph.p === 'AH') out += ph.stress === 0 ? 'ə' : 'ʌ';
    else if (ph.p === 'ER') out += ph.stress === 0 ? 'ɚ' : 'ɝ';
    else out += IPA[ph.p];
  });
  return out;
}
