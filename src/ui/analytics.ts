// First-party counters receive only event names. Optional Vercel integration is disabled.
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
  if(typeof window!=='undefined') (window as Window & {spCount?:(name:string,once:boolean)=>void}).spCount?.(name,['input','preview','word_card'].includes(name));
  if (!config.vercelAnalytics) return;
  (window as unknown as { va?: VA }).va?.('event', { name, data });
}
