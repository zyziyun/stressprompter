// Read the selection from the active tab. Needs activeTab, which Chrome grants when
// the user clicks the toolbar icon, uses the right-click menu or the shortcut.
// Google Docs draws text on a canvas, so its selection reads as empty: we say so.

export type SelectionResult = { ok: true; text: string } | { ok: false; reason: 'empty' | 'blocked' | 'docs' };

/** Runs inside the page. Must not close over anything. */
function readSelection(): string {
  return (window.getSelection()?.toString() ?? '').trim();
}

export function longest(parts: (string | undefined)[]): string {
  return parts.reduce<string>((a, b) => ((b ?? '').length > a.length ? (b ?? '') : a), '');
}

export async function selectionFromTab(tab: chrome.tabs.Tab | undefined): Promise<SelectionResult> {
  if (!tab?.id) return { ok: false, reason: 'blocked' };
  try {
    const frames = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: readSelection });
    const text = longest(frames.map((f) => f.result));
    if (text) return { ok: true, text };
    return { ok: false, reason: tab.url?.startsWith('https://docs.google.com/') ? 'docs' : 'empty' };
  } catch {
    return { ok: false, reason: 'blocked' };
  }
}
