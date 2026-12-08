import { config } from '../config.ts';
import { store } from '../lib/storage.ts';
import { esc } from './render.ts';
import type { AppContext } from '../app/context.ts';

/** The Recent menu: scripts kept on this device. */
export function setupRecent(ctx: AppContext, menu: HTMLElement, button: HTMLElement) {
  function render(): void {
    const list = store.recent();
    if (!list.length) {
      menu.innerHTML = '<p class="menu-empty">Scripts you write are kept here, on this device only.</p>';
      return;
    }
    menu.innerHTML =
      list
        .map((d) => `<div class="menu-item"><button type="button" data-open="${d.id}"><b>${esc(d.title)}</b><small>${new Date(d.updated).toLocaleString()}</small></button><button type="button" class="menu-del" data-del="${d.id}" aria-label="Delete ${esc(d.title)}">Delete</button></div>`)
        .join('') +
      (ctx.isPro() ? '' : `<p class="menu-empty">Free keeps your last ${config.freeRecentScripts} scripts. <button type="button" class="inline-btn" data-action="open-pro">Pro keeps ${config.proRecentScripts}</button>.</p>`);
  }
  function setOpen(open: boolean): void {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) render();
  }
  menu.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const openId = t.closest<HTMLElement>('[data-open]')?.dataset.open;
    const delId = t.closest<HTMLElement>('[data-del]')?.dataset.del;
    if (openId) {
      const d = store.recent().find((x) => x.id === openId);
      if (d) ctx.loadDoc(d);
      setOpen(false);
    } else if (delId) {
      store.deleteRecent(delId);
      render();
    }
  });
  document.addEventListener('click', (e) => {
    if (!menu.hidden && !(e.target as HTMLElement).closest('.menu-wrap')) setOpen(false);
  });
  return { toggle: () => setOpen(Boolean(menu.hidden)), close: () => setOpen(false) };
}
