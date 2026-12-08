import { config } from '../core/config.ts';
import { esc } from './render.ts';
import { t } from './i18n.ts';
import { $ } from './dom.ts';

/** Support link and the one ad slot. Ads never show for Pro or inside the prompter. */
export function setupMoney(isPro: boolean): void {
  const support = $<HTMLAnchorElement>('#support-link');
  if (config.paypalUrl) {
    support.href = config.paypalUrl;
    support.textContent = t('nav.support');
  } else {
    support.href = config.repoUrl;
  }
  document.querySelectorAll('[data-price]').forEach((el) => (el.textContent = config.proPrice));
  if (!config.adsenseClient || !config.adsenseSlot || isPro) return;
  const slot = $('#ad-slot');
  slot.hidden = false;
  slot.innerHTML = `<p class="ad-label">${t('ad.label')}</p><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(config.adsenseClient)}" data-ad-slot="${esc(config.adsenseSlot)}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
  const s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(config.adsenseClient)}`;
  document.head.appendChild(s);
  ((window as unknown as { adsbygoogle: unknown[] }).adsbygoogle ||= []).push({});
}
