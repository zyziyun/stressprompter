// When the X follow card may show. Plain TypeScript, no DOM.
export const XCARD_KEY = 'xcard:dismissed';
export const X_URL = 'https://x.com/Wendy_YunZi';
/** A prompter session shorter than this is a peek, not real use. */
export const MIN_SESSION_MS = 8000;
/** Never in the first seconds on the page. */
export const MIN_PAGE_MS = 5000;

export interface XcardState { dismissed: boolean; pageMs: number; sessionMs: number; }

/** Show after a real prompter session ends, unless the visitor already closed or used the card. */
export function shouldShowXcard(s: XcardState): boolean {
  return !s.dismissed && s.pageMs >= MIN_PAGE_MS && s.sessionMs >= MIN_SESSION_MS;
}

interface Rect { left: number; top: number; right: number; bottom: number; }
export const overlaps = (a: Rect, b: Rect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
