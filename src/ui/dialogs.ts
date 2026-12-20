import { store } from './store.ts';
import { esc } from './render.ts';
import { t } from './i18n.ts';
import type { AppContext } from './context.ts';

export function setupCustomDialog(ctx: AppContext, dialog: HTMLDialogElement) {
  function open(): void {
    const list = store.custom();
    dialog.innerHTML = `
      <form method="dialog" class="d-body" id="custom-form">
        <h2 id="custom-title">${t('custom.title')}</h2>
        <p class="d-small">${t('custom.intro')}</p>
        <ul class="d-words">${list.map((c, i) => `<li><b>${esc(c.word)}</b> <span>${esc(c.say)}</span> <button type="button" class="ghost" data-rm="${i}">${t('custom.remove')}</button></li>`).join('') || `<li class="muted">${t('custom.none')}</li>`}</ul>
        <div class="d-row">
          <label>${t('custom.word')} <input name="word" required autocomplete="off" placeholder="Ziyun" /></label>
          <label>${t('custom.sayAs')} <input name="say" required autocomplete="off" placeholder="ZEE-yoon" pattern=".*[A-Z].*" title="${esc(t('custom.capsTitle'))}" /></label>
          <button type="button" class="ghost" data-add>${t('custom.add')}</button>
        </div>
        <div class="d-actions"><button type="submit" class="ghost">${t('custom.done')}</button></div>
      </form>`;
    dialog.showModal();
  }
  dialog.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t === dialog) { dialog.close(); return; }
    const rm = t.closest<HTMLElement>('[data-rm]')?.dataset.rm;
    if (rm !== undefined) {
      const list = store.custom();
      list.splice(Number(rm), 1);
      store.saveCustom(list);
      open();
      ctx.refresh();
    }
    if (t.closest('[data-add]')) {
      const f = dialog.querySelector<HTMLFormElement>('#custom-form')!;
      const word = (f.elements.namedItem('word') as HTMLInputElement).value.trim();
      const say = (f.elements.namedItem('say') as HTMLInputElement).value.trim();
      if (!word || !/[A-Z]/.test(say) || /\s/.test(word)) { f.reportValidity(); return; }
      store.saveCustom([...store.custom().filter((c) => c.word.toLowerCase() !== word.toLowerCase()), { word, say }]);
      open();
      ctx.refresh();
    }
  });
  dialog.addEventListener('close', () => dialog.replaceChildren());
  return { open };
}
