// The page's locale comes from <html lang>, set at build time for /, /zh/, /fr/ and /es/.
import { makeT, toLocale, localePath } from '../core/i18n/index.ts';

export const locale = toLocale(document.documentElement.lang);
export const t = makeT(locale);
export const lpath = (p: string) => localePath(locale, p);
