// Locales, message lookup and locale-aware paths. Plain TypeScript, no DOM,
// so a mini program, native or desktop shell can import it as is.
import { en, type MessageKey, type Messages } from './en.ts';
import { zh } from './zh.ts';
import { fr } from './fr.ts';
import { es } from './es.ts';

export type { MessageKey, Messages };
export const LOCALES = ['en', 'zh', 'fr', 'es'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';
/** Each language named in itself, for the switcher. */
export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', zh: '中文', fr: 'Français', es: 'Español' };
/** BCP 47 tags for hreflang and html lang. */
export const LOCALE_TAGS: Record<Locale, string> = { en: 'en', zh: 'zh-Hans', fr: 'fr', es: 'es' };
export const MESSAGES: Record<Locale, Messages> = { en, zh, fr, es };
/** localStorage key for the language the visitor picked. */
export const LANG_KEY = 'sp-lang';

export const isLocale = (x: unknown): x is Locale => typeof x === 'string' && (LOCALES as readonly string[]).includes(x);

/** Locale from an html lang attribute or a tag like zh-CN. */
export function toLocale(tag: string | null | undefined): Locale {
  const base = (tag ?? '').toLowerCase().slice(0, 2);
  return isLocale(base) ? base : DEFAULT_LOCALE;
}

/** First supported language in a browser's preference list, or null. */
export function detectLocale(langs: readonly string[]): Locale | null {
  for (const l of langs) {
    const base = (l ?? '').toLowerCase().slice(0, 2);
    if (isLocale(base)) return base;
  }
  return null;
}

/** Path for a locale: English lives at the root, others under /zh/, /fr/, /es/. */
export function localePath(locale: Locale, path: string): string {
  const clean = stripLocale(path);
  return locale === DEFAULT_LOCALE ? clean : `/${locale}${clean}`;
}

/** Remove a leading /zh, /fr or /es from a path. */
export function stripLocale(path: string): string {
  const m = /^\/(zh|fr|es)(\/.*|$)/.exec(path);
  return m ? m[2] || '/' : path;
}

export function localeOfPath(path: string): Locale {
  const m = /^\/(zh|fr|es)(\/|$)/.exec(path);
  return m ? (m[1] as Locale) : DEFAULT_LOCALE;
}

function pluralIndex(locale: Locale, n: number): number {
  if (locale === 'zh') return 0;
  if (locale === 'fr') return n <= 1 ? 0 : 1;
  return n === 1 ? 0 : 1;
}

export type Vars = Record<string, string | number>;
export type T = (key: MessageKey, vars?: Vars) => string;

/** A translate function for one locale. Pass vars.n to pick singular or plural. */
export function makeT(locale: Locale): T {
  const m = MESSAGES[locale];
  return (key, vars) => {
    let s: string = m[key] ?? en[key] ?? key;
    if (s.includes('|') && vars && typeof vars.n === 'number') {
      const forms = s.split('|');
      s = forms[Math.min(pluralIndex(locale, vars.n), forms.length - 1)];
    }
    if (vars) s = s.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all));
    return s.replace(/\{\{@(\/[^}]*)\}\}/g, (_a, p: string) => localePath(locale, p));
  };
}

/** Replace {{key}} and {{@/path}} placeholders in an HTML template. */
export function fillTemplate(html: string, locale: Locale): string {
  const t = makeT(locale);
  return html
    .replace(/\{\{([a-zA-Z]+\.[\w.]+)\}\}/g, (all, k: string) => (k in en ? t(k as MessageKey) : all))
    .replace(/\{\{@(\/[^}]*)\}\}/g, (_a, p: string) => localePath(locale, p));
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
 * On the English home page only, a visitor with no saved choice gets their browser language.
 */
export function bootScript(locale: Locale, detect: boolean): string {
  return `<script>(function(){try{var L=${JSON.stringify(LOCALES)},K='${LANG_KEY}',cur='${locale}',u=new URL(location.href),q=u.searchParams.get('lang'),want=null;if(q&&L.indexOf(q)>=0){localStorage.setItem(K,q);want=q;u.searchParams.delete('lang');}else if(${detect ? 'true' : 'false'}){var s=localStorage.getItem(K);if(s&&L.indexOf(s)>=0)want=s;else{var ls=navigator.languages||[navigator.language||''];for(var i=0;i<ls.length;i++){var c=String(ls[i]).slice(0,2).toLowerCase();if(L.indexOf(c)>=0){want=c;break;}}}}if(want&&want!==cur){var p=u.pathname.replace(/^\\/(zh|fr|es)(?=\\/|$)/,'')||'/';location.replace((want==='en'?'':'/'+want)+p+u.search+u.hash);}else if(q){history.replaceState(null,'',u.pathname+u.search+u.hash);}}catch(e){}})();</script>`;
}
