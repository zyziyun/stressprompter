// What the app remembers: scripts, settings, pitfalls, license. Platform-free:
// each shell passes its own key-value storage (localStorage on the web).

export interface KeyValue { getItem(key: string): string | null; setItem(key: string, value: string): void }

export interface ScriptDoc { id: string; title: string; text: string; updated: number }
export interface Pitfall { key: string; text: string }
export interface Settings {
  dots: boolean; ipaHover: boolean; sayHints: boolean; markAll: boolean; readingView: boolean;
  wpm: number; fontSize: number; mirror: boolean; mirrorV: boolean; readingLine: number; mode: 'fixed' | 'voice';
}

const K = {
  current: 'sp.current', recent: 'sp.recent', pitfalls: 'sp.pitfalls', settings: 'sp.settings',
  license: 'sp.license', custom: 'sp.custom', choices: 'sp.choices',
};

export const DEFAULT_SETTINGS: Settings = {
  dots: false, ipaHover: true, sayHints: true, markAll: false, readingView: false, wpm: 140, fontSize: 48, mirror: false, mirrorV: false, readingLine: 0.3, mode: 'fixed',
};

export function createStore(kv: KeyValue) {
  function read<T>(key: string, fallback: T): T {
    try {
      const raw = kv.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }
  function write(key: string, value: unknown): void {
    try { kv.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
  }

  return {
    settings: (): Settings => ({ ...DEFAULT_SETTINGS, ...read<Partial<Settings>>(K.settings, {}) }),
    saveSettings: (s: Settings) => write(K.settings, s),

    current: (): ScriptDoc | null => read<ScriptDoc | null>(K.current, null),
    saveCurrent: (d: ScriptDoc) => write(K.current, d),

    recent: (): ScriptDoc[] => read<ScriptDoc[]>(K.recent, []),
    upsertRecent(doc: ScriptDoc, limit: number): ScriptDoc[] {
      if (!doc.text.trim()) return this.recent();
      const list = [doc, ...this.recent().filter((d) => d.id !== doc.id)].slice(0, limit);
      write(K.recent, list);
      return list;
    },
    deleteRecent(id: string): ScriptDoc[] {
      const list = this.recent().filter((d) => d.id !== id);
      write(K.recent, list);
      return list;
    },

    pitfalls: (): Pitfall[] => read<Pitfall[]>(K.pitfalls, []),
    savePitfalls: (p: Pitfall[]) => write(K.pitfalls, p),

    license: (): string => read<string>(K.license, ''),
    saveLicense: (code: string) => write(K.license, code),

    custom: (): { word: string; say: string }[] => read(K.custom, []),
    saveCustom: (c: { word: string; say: string }[]) => write(K.custom, c),

    choices: (docId: string): Record<string, 'noun' | 'verb'> => read<Record<string, Record<string, 'noun' | 'verb'>>>(K.choices, {})[docId] ?? {},
    saveChoices(docId: string, c: Record<string, 'noun' | 'verb'>) {
      const all = read<Record<string, Record<string, 'noun' | 'verb'>>>(K.choices, {});
      all[docId] = c;
      write(K.choices, all);
    },
  };
}

export type Store = ReturnType<typeof createStore>;

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function titleOf(text: string): string {
  const first = text.trim().split('\n')[0] ?? '';
  const words = first.split(/\s+/).slice(0, 8).join(' ');
  return words.length > 0 ? (words.length < first.length ? words + '…' : words) : 'Untitled script';
}
