import { config } from '../config.ts';
import { store } from '../lib/storage.ts';
import { verifyCode } from '../lib/license.ts';
import { track } from '../lib/analytics.ts';
import { esc } from './render.ts';
import type { AppContext } from '../app/context.ts';

/** The Pro dialog: what Pro adds, checkout link and license code entry. */
export function setupProDialog(ctx: AppContext, dialog: HTMLDialogElement) {
  function open(reason = ''): void {
    const pro = ctx.isPro();
    const buy = config.paypalUrl
      ? `<a class="primary" href="${esc(config.paypalUrl)}" target="_blank" rel="noopener">Pay ${config.proPrice} with PayPal</a>`
      : `<p class="muted">Pro checkout opens soon. Until then, every Pro feature is listed here so you know what is coming.</p>`;
    const contact = config.licenseContactEmail
      ? `After paying, you get a license code by email from ${esc(config.licenseContactEmail)}, usually within a day.`
      : config.paypalUrl ? 'After paying, you get a license code by email.' : '';
    dialog.innerHTML = `
      <form method="dialog" class="d-body">
        <h2 id="pro-title">${pro ? 'You have Pro. Thank you.' : `StressPrompter Pro, ${config.proPrice} once`}</h2>
        ${reason ? `<p class="d-reason">${esc(reason)}</p>` : ''}
        <ul class="d-list">
          <li><b>Export PDF</b> of your marked script, ready to print or put on a tablet</li>
          <li><b>Drill sheet</b> of your pitfall words with syllables, IPA and practice lines</li>
          <li><b>My words</b>: add your own name, your product or your team's jargon</li>
          <li><b>${config.proRecentScripts} recent scripts</b> instead of ${config.freeRecentScripts}</li>
          <li>No ads, ever</li>
        </ul>
        ${pro ? '' : `<p class="d-small">No account and no subscription. ${contact} The code is checked inside your browser.</p>${buy}
        <label class="d-code">Have a license code?
          <input type="text" name="code" autocomplete="off" spellcheck="false" placeholder="SP1-…" aria-describedby="pro-msg" />
        </label>
        <p class="d-msg" id="pro-msg" role="status"></p>`}
        <div class="d-actions">
          ${pro ? '' : '<button type="button" class="ghost" data-d="unlock">Unlock</button>'}
          <button type="submit" class="ghost">Close</button>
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
        msg.textContent = 'Pro is on. Thank you for supporting StressPrompter.';
        track('pro_unlock');
        ctx.refresh();
      } else {
        msg.textContent = 'That code did not check out. Copy the whole code from the email, starting with SP1.';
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
        <h2 id="custom-title">My words</h2>
        <p class="d-small">Teach StressPrompter words it doesn't know, like your name or your product. Write how to say it with dashes between syllables and the stressed part in capitals.</p>
        <ul class="d-words">${list.map((c, i) => `<li><b>${esc(c.word)}</b> <span>${esc(c.say)}</span> <button type="button" class="ghost" data-rm="${i}">Remove</button></li>`).join('') || '<li class="muted">No words yet.</li>'}</ul>
        <div class="d-row">
          <label>Word <input name="word" required autocomplete="off" placeholder="Ziyun" /></label>
          <label>Say it as <input name="say" required autocomplete="off" placeholder="ZEE-yoon" pattern=".*[A-Z].*" title="Put the stressed part in capitals" /></label>
          <button type="button" class="ghost" data-add>Add</button>
        </div>
        <div class="d-actions"><button type="submit" class="ghost">Done</button></div>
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
