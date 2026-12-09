import { describe, it, expect } from 'vitest';
import { shouldShowXcard, overlaps, MIN_SESSION_MS, MIN_PAGE_MS, X_URL } from '../../src/core/lib/xcard.ts';

describe('X follow card trigger', () => {
  const used = { dismissed: false, pageMs: 60000, sessionMs: 20000 };
  it('shows after a real prompter session', () => expect(shouldShowXcard(used)).toBe(true));
  it('stays hidden on first paint and after a peek', () => {
    expect(shouldShowXcard({ ...used, pageMs: MIN_PAGE_MS - 1 })).toBe(false);
    expect(shouldShowXcard({ ...used, sessionMs: MIN_SESSION_MS - 1 })).toBe(false);
    expect(shouldShowXcard({ ...used, sessionMs: 0 })).toBe(false);
  });
  it('stays hidden once dismissed', () => expect(shouldShowXcard({ ...used, dismissed: true })).toBe(false));
  it('links to the X profile', () => expect(X_URL).toBe('https://x.com/Wendy_YunZi'));
  it('detects overlap', () => {
    expect(overlaps({ left: 0, top: 0, right: 10, bottom: 10 }, { left: 5, top: 5, right: 20, bottom: 20 })).toBe(true);
    expect(overlaps({ left: 0, top: 0, right: 10, bottom: 10 }, { left: 10, top: 0, right: 20, bottom: 10 })).toBe(false);
  });
});
