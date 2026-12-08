// The web shell's store: the shared core store backed by this browser's localStorage.
import { createStore } from '../core/storage.ts';

export { newId, titleOf, DEFAULT_SETTINGS, type ScriptDoc, type Settings, type Pitfall } from '../core/storage.ts';

const memory = new Map<string, string>();
const kv = typeof localStorage === 'undefined'
  ? { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => void memory.set(k, v) }
  : localStorage;

export const store = createStore(kv);
