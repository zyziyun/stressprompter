import { t } from './i18n.ts';
import { config } from '../core/config.ts';
import { $ } from './dom.ts';

/** Keep the workspace free of ad scripts. Public content placements are built separately. */
export function setupMoney(_isPro: boolean): void {
  const support = $<HTMLAnchorElement>('#support-link');
  if (config.paypalUrl) {
    support.href = config.paypalUrl;
    support.textContent = t('nav.support');
  } else {
    support.href = config.repoUrl;
  }
  document.querySelectorAll('[data-price]').forEach((el) => (el.textContent = config.proPrice));
}
