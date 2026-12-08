// Translated term notes. The respellings stay English; only the explanation is translated.
import type { Locale } from './index.ts';
import { notes as zh } from './notes/zh.ts';
import { notes as fr } from './notes/fr.ts';
import { notes as es } from './notes/es.ts';

const NOTES: Partial<Record<Locale, Record<string, string>>> = { zh, fr, es };

export function noteFor(locale: Locale, term: { word: string; note?: string }): string {
  return NOTES[locale]?.[term.word] ?? term.note ?? '';
}
