// One analytics hook for the whole app. It does nothing unless the owner
// turns on Vercel Web Analytics in src/config.ts. No cookies, no script text.
import { config } from '../core/config.ts';

type VA = (event: 'event', data: { name: string; data?: Record<string, string | number> }) => void;

let loaded = false;
function load(): void {
  if (loaded || !config.vercelAnalytics || typeof document === 'undefined') return;
  loaded = true;
  const w = window as unknown as { va?: VA; vaq?: unknown[] };
  w.va = (...args: Parameters<VA>) => { (w.vaq ||= []).push(args); };
  const s = document.createElement('script');
  s.defer = true;
  s.src = '/_vercel/insights/script.js';
  document.head.appendChild(s);
}
load();

export function track(name: string, data?: Record<string, string | number>): void {
  if (!config.vercelAnalytics) return;
  (window as unknown as { va?: VA }).va?.('event', { name, data });
}
