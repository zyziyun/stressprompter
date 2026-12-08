import { config } from '../core/config.ts';
import { store } from './store.ts';
import { verifyCode } from '../core/lib/license.ts';
import { track } from './analytics.ts';
import { esc } from './render.ts';
import { t } from './i18n.ts';
import type { AppContext } from './context.ts';

/** The Pro dialog: what Pro adds, checkout link and license code entry. */
export function setupProDialog(ctx: AppContext, dialog: HTMLDialogElement) {
  function open(reason = ''): void {
    const pro = ctx.isPro();
    const buy = config.paypalUrl
      ? `<a class="primary" href="${esc(config.paypalUrl)}" target="_blank" rel="noopener">${t('pro.pay', { price: config.proPrice })}</a>`
      : `<p class="muted">${t('pro.soon')}</p>`;
    const contact = config.licenseContactEmail
      ? t('pro.contactEmail', { email: esc(config.licenseContactEmail) })
      : config.paypalUrl ? t('pro.contact') : '';
    dialog.innerHTML = `
      <form method="dialog" class="d-body">
        <h2 id="pro-title">${pro ? t('pro.have') : t('pro.title', { price: config.proPrice })}</h2>
        ${reason ? `<p class="d-reason">${esc(reason)}</p>` : ''}
        <ul class="d-list">
          <li>${t('pro.f1')}</li>
          <li>${t('pro.f2')}</li>
          <li>${t('pro.f3')}</li>
          <li>${t('pro.f4', { pro: config.proRecentScripts, free: config.freeRecentScripts })}</li>
          <li>${t('pro.f5')}</li>
        </ul>
        ${pro ? '' : `<p class="d-small">${t('pro.noAccount')} ${contact} ${t('pro.checked')}</p>${buy}
        <label class="d-code">${t('pro.codeLabel')}
          <input type="text" name="code" autocomplete="off" spellcheck="false" placeholder="SP1-…" aria-describedby="pro-msg" />
        </label>
        <p class="d-msg" id="pro-msg" role="status"></p>`}
        <div class="d-actions">
          ${pro ? '' : `<button type="button" class="ghost" data-d="unlock">${t('pro.unlock')}</button>`}
          <button type="submit" class="ghost">${t('pro.closeBtn')}</button>
        </div>
      </form>`;
    dialog.showModal();
    track('pro_open');
  }
  dialog.addEventListener('click', async (e) => {
    if ((e.target as HTMLElement).closest('[data-d="unlock"]')) {
      const field = dialog.querySelector<HTMLInputElement>('input[name="code"]')!;
      const msg = dialog.querySelector<HTMLElement>('.d-msg')!;
      if (await verifyCode(field.value, config.licensePublicKey)) {
        store.saveLicense(field.value.trim());
        await ctx.recheckPro();
        msg.textContent = t('pro.on');
        track('pro_unlock');
        ctx.refresh();
      } else {
        msg.textContent = t('pro.bad');
        field.setAttribute('aria-invalid', 'true');
        field.focus();
      }
    }
    if (e.target === dialog) dialog.close();
  });
  return { open };
}

/** My words: the user's own respellings, a Pro feature. */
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
