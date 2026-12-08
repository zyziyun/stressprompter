// Words whose stress moves between the noun or adjective reading (stress
// early) and the verb reading (stress late). The two readings come from the
// CMU dictionary variants; this list only says which words to treat as pairs.
export const HETERONYMS = new Set([
  'address', 'combine', 'compound', 'conduct', 'conflict', 'console', 'content', 'contract', 'contrast',
  'convert', 'decrease', 'digest', 'discount', 'escort', 'export', 'extract', 'import',
  'increase', 'insult', 'object', 'perfect', 'permit', 'present', 'produce', 'progress', 'project',
  'protest', 'rebel', 'record', 'refund', 'research', 'subject', 'survey', 'suspect', 'transfer',
  'transport', 'update', 'upgrade', 'conscript', 'convict', 'defect', 'detail', 'exploit',
  'incline', 'invalid', 'object', 'overflow', 'override', 'rewrite', 'recall', 'reject',
  'segment', 'torment', 'misprint', 'conserve', 'contest', 'construct', 'consort',
  'decrease', 'frequent', 'implant', 'impact', 'insert', 'intern', 'outline', 'replay',
  'reset', 'retake', 'download', 'upload', 'downgrade', 'redo', 'refill', 'remake', 'rerun',
]);

/** Readings that are not noun/verb, shown in the word card instead. */
export const PAIR_LABELS: Record<string, [string, string]> = {
  invalid: ['noun: a person who is ill', 'adjective: not valid'],
};
/** Words where one reading is far more common in tech scripts. */
export const PAIR_DEFAULT: Record<string, 'noun' | 'verb'> = {
  invalid: 'verb',
};
