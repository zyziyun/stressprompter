// Fills an HTML template with one locale: messages, lang, canonical path, hreflang,
// the language switcher and the redirect script. Used by vite.config.ts for the app
// pages and by build-pages.ts for word pages.
import { config } from '../src/core/config.ts';
import { LANG_KEY, LOCALES, LOCALE_NAMES, LOCALE_TAGS, DEFAULT_LOCALE, fillTemplate, localePath, makeT, type Locale } from '../src/core/i18n/index.ts';
import { light } from '../src/core/tokens.ts';

export function renderLocale(html: string, locale: Locale, enPath: string): string {
  const path = localePath(locale, enPath);
  const t = makeT(locale);
  return fillTemplate(html, locale)
    .replaceAll('%THEME%', light.paper)
    .replaceAll('{{LANG}}', LOCALE_TAGS[locale])
    .replaceAll('{{PATH}}', path)
    .replaceAll('{{HREFLANG}}', hreflangTags(config.siteUrl, enPath))
    .replaceAll('{{BOOT}}', bootScript(locale, locale === 'en' && enPath === '/'))
    .replaceAll('{{LANG_SWITCH}}', switcherHtml(locale, enPath, t('nav.language')))
    .replaceAll('{{LANG_LINKS}}', langLinksHtml(locale, enPath));
}

/** hreflang links for every locale plus x-default. */
export function hreflangTags(site: string, path: string): string {
  return [
    ...LOCALES.map((l) => `<link rel="alternate" hreflang="${LOCALE_TAGS[l]}" href="${site}${localePath(l, path)}" />`),
    `<link rel="alternate" hreflang="x-default" href="${site}${localePath(DEFAULT_LOCALE, path)}" />`,
  ].join('\n  ');
}

/** The language switcher: a select that works with a tiny inline handler, plus no-JS links in the footer. */
export function switcherHtml(locale: Locale, path: string, label: string): string {
  const opts = LOCALES.map((l) => `<option value="${localePath(l, path)}" lang="${LOCALE_TAGS[l]}" data-l="${l}"${l === locale ? ' selected' : ''}>${LOCALE_NAMES[l]}</option>`).join('');
  return `<label class="lang-pick"><span class="sr-only">${label}</span><select aria-label="${label}" onchange="try{localStorage.setItem('${LANG_KEY}',this.selectedOptions[0].dataset.l)}catch(e){}location.href=this.value+location.search+location.hash">${opts}</select></label>`;
}

export function langLinksHtml(locale: Locale, path: string): string {
  return LOCALES.map((l) =>
    l === locale
      ? `<span lang="${LOCALE_TAGS[l]}" aria-current="true">${LOCALE_NAMES[l]}</span>`
      : `<a href="${localePath(l, path)}" lang="${LOCALE_TAGS[l]}" hreflang="${LOCALE_TAGS[l]}" onclick="try{localStorage.setItem('${LANG_KEY}','${l}')}catch(e){}">${LOCALE_NAMES[l]}</a>`,
  ).join(' · ');
}

/**
 * Inline head script. ?lang=xx on any page goes to that locale's version and remembers it.
 * A saved choice is followed on every page. On the English home page only, a visitor
 * with no saved choice gets their browser language.
 */
export function bootScript(locale: Locale, detect: boolean): string {
  return `<script>(function(){try{var L=${JSON.stringify(LOCALES)},K='${LANG_KEY}',cur='${locale}',u=new URL(location.href),q=u.searchParams.get('lang'),want=null;if(q&&L.indexOf(q)>=0){localStorage.setItem(K,q);want=q;u.searchParams.delete('lang');}else{var s=localStorage.getItem(K);if(s&&L.indexOf(s)>=0)want=s;else if(${detect ? 'true' : 'false'}){var ls=navigator.languages||[navigator.language||''];for(var i=0;i<ls.length;i++){var c=String(ls[i]).slice(0,2).toLowerCase();if(L.indexOf(c)>=0){want=c;break;}}}}if(want&&want!==cur){var p=u.pathname.replace(/^\\/(zh|fr|es)(?=\\/|$)/,'')||'/';location.replace((want==='en'?'':'/'+want)+p+u.search+u.hash);}else if(q){history.replaceState(null,'',u.pathname+u.search+u.hash);}}catch(e){}})();</script>`;
}
