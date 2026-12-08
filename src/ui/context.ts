import type { Dictionary, Token } from '../core/lib/stress.ts';
import type { ScriptDoc } from './store.ts';

/** What the UI modules need from the app shell. Keeps them free of global state. */
export interface AppContext {
  dict: Dictionary;
  marked: HTMLElement;
  tokens(): Token[];
  docId(): string;
  isPro(): boolean;
  refresh(): void;
  mineSet(): Set<string>;
  renderPitfalls(): void;
  loadDoc(d: ScriptDoc): void;
  recheckPro(): Promise<void>;
}
