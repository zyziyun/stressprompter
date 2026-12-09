import { XCARD_KEY, X_URL, shouldShowXcard, overlaps } from '../core/lib/xcard.ts';
import { t } from './i18n.ts';
import { track } from './analytics.ts';

const X_LOGO = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.8-6.3L6.4 22H3.3l7.3-8.3L1 2h6.3l4.4 5.8L18.9 2Zm-1.1 18.1h1.7L6.3 3.8H4.5l13.3 16.3Z"/></svg>';

const dismissed = () => { try { return localStorage.getItem(XCARD_KEY) === '1'; } catch { return false; } };
const remember = () => { try { localStorage.setItem(XCARD_KEY, '1'); } catch { /* private mode */ } };

/** The follow-on-X card. It shows once a real prompter session ends, never on first paint. */
export function setupXcard(anchor: HTMLElement, avoid: () => HTMLElement[]) {
  const loadedAt = performance.now();
  let el: HTMLElement | null = null;

  function build(): HTMLElement {
    const box = document.createElement('aside');
    box.id = 'xcard'; box.className = 'xcard';
    box.setAttribute('aria-labelledby', 'xcard-head');
    box.innerHTML = `
      <button type="button" class="xcard-close" aria-label="${t('xcard.close')}">×</button>
      <div class="xcard-who">
        <img src="/x_avatar_160.jpg" srcset="/x_avatar_160.jpg 1x, /x_avatar_400.jpg 2.5x" width="44" height="44" alt="" />
        <div><p class="xcard-name">@Wendy_YunZi</p><p class="xcard-bio">Software engineer, for now</p></div>
      </div>
      <p class="xcard-head" id="xcard-head">${t('xcard.head')}</p>
      <p class="xcard-body">${t('xcard.body')}</p>
      <a class="xcard-follow" href="${X_URL}" target="_blank" rel="noopener">${X_LOGO}<span>${t('xcard.follow')}</span></a>`;
    const close = () => { remember(); hide(); };
    box.querySelector('.xcard-close')!.addEventListener('click', () => { close(); track('xcard_close'); });
    box.querySelector('.xcard-follow')!.addEventListener('click', () => { remember(); track('xcard_follow'); setTimeout(hide, 0); });
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    return box;
  }

  function place(box: HTMLElement): void {
    // Float in the corner only where it covers nothing that matters; otherwise sit inline after the workspace.
    box.classList.remove('xcard-inline', 'xcard-float');
    box.classList.add('xcard-float');
    document.body.appendChild(box);
    const r = box.getBoundingClientRect();
    const blocked = window.innerWidth < 720 || avoid().some((n) => n.offsetParent !== null && overlaps(r, n.getBoundingClientRect()));
    if (blocked) {
      box.classList.replace('xcard-float', 'xcard-inline');
      anchor.after(box);
    }
  }

  function hide(): void { el?.remove(); el = null; }

  return {
    /** Call when a prompter session ends, with how long it ran. */
    sessionEnded(sessionMs: number): void {
      if (el || !shouldShowXcard({ dismissed: dismissed(), pageMs: performance.now() - loadedAt, sessionMs })) return;
      el = build();
      place(el);
      track('xcard_show');
    },
    get element() { return el; },
  };
}
