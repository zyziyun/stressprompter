// Fills an HTML template with one locale: messages, lang, canonical path, hreflang,
// the language switcher and the redirect script. Used by vite.config.ts for the app
// pages and by build-pages.ts for word pages.
import { config } from '../src/core/config.ts';
import { LOCALE_TAGS, bootScript, fillTemplate, hreflangTags, langLinksHtml, localePath, makeT, switcherHtml, type Locale } from '../src/core/i18n/index.ts';

export function renderLocale(html: string, locale: Locale, enPath: string): string {
  const path = localePath(locale, enPath);
  const t = makeT(locale);
  return fillTemplate(html, locale)
    .replaceAll('{{LANG}}', LOCALE_TAGS[locale])
    .replaceAll('{{PATH}}', path)
    .replaceAll('{{HREFLANG}}', hreflangTags(config.siteUrl, enPath))
    .replaceAll('{{BOOT}}', bootScript(locale, locale === 'en' && enPath === '/'))
    .replaceAll('{{LANG_SWITCH}}', switcherHtml(locale, enPath, t('nav.language')))
    .replaceAll('{{LANG_LINKS}}', langLinksHtml(locale, enPath));
}
