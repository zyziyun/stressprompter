/**
 * Say-it hints sit above their word without widening it, so punctuation stays
 * next to the word. When two hints on one line would overlap, push the later
 * word right just enough to clear the earlier hint.
 */
export function spaceHints(root: HTMLElement): void {
  const words = Array.from(root.querySelectorAll<HTMLElement>('.w.hinted'));
  for (const w of words) w.style.marginLeft = '';
  let prev: DOMRect | null = null;
  for (const w of words) {
    const hint = w.querySelector<HTMLElement>('.hint');
    if (!hint) continue;
    let r = hint.getBoundingClientRect();
    if (prev && Math.abs(r.top - prev.top) < 4 && r.left < prev.right + 8) {
      w.style.marginLeft = `${prev.right + 8 - r.left}px`;
      r = hint.getBoundingClientRect();
    }
    prev = r;
  }
}
