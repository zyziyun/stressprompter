// After `vite build`: static word pages, topic pages and the word index in every locale,
// plus a 404 page, /health.json, sitemap.xml, robots.txt, data/terms.json and word-of-day.json.
// Runs in Node with type stripping.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { config } from '../src/core/config.ts';
import { TERMS, TERMS_CHECKED, slugOf, type Term, type Category } from '../src/core/data/terms.ts';
import { EXAMPLES } from '../src/core/data/examples.ts';
import { dailySchedule } from '../src/core/data/daily.ts';
import { Dictionary, analyze, analyzeWord, type WordInfo } from '../src/core/lib/stress.ts';
import { LOCALES, LOCALE_TAGS, makeT, localePath, type Locale, type MessageKey } from '../src/core/i18n/index.ts';
import { hreflangTags, switcherHtml, langLinksHtml, bootScript } from './i18n-html.ts';
import { light } from '../src/core/tokens.ts';
import { noteFor } from '../src/core/i18n/notes.ts';
import { renderTokens } from '../src/ui/render.ts';

import {copy,guide,paths as original} from './guides.ts';
import {lessons,lesson} from './rehearsal.ts';
import {drills} from '../src/core/data/rehearsal.ts';
const paths=[...original,...drills.map(d=>'/guides/'+d.id+'/')];
const guideTitle=(l:Locale,i:number)=>i<2?copy[l][i?9:1]:lessons[l][i-2][0];
import {placement,publisher} from './placements.ts';
const SITE = config.siteUrl;
const dictFile = readdirSync('public/dict').find((f) => f.startsWith('cmu-'))!;
const dict = new Dictionary(readFileSync(`public/dict/${dictFile}`, 'utf8'));
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const minify = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{}:;,])\s*/g, '$1');
const css = minify(readFileSync('src/tokens.css', 'utf8') + readFileSync('src/word-page.css', 'utf8'));
const suggestUrl = (word = '') => `${config.repoUrl}/issues/new?template=suggest-word.yml${word ? `&title=${encodeURIComponent(`Word: ${word}`)}` : ''}`;

/** Last commit date for some paths, or today when git history is not available (shallow builds). */
function changed(...paths: string[]): string {
  try {
    const d = execSync(`git log -1 --format=%cs -- ${paths.join(' ')}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  } catch { /* no git */ }
  return new Date().toISOString().slice(0, 10);
}

const ORDER: Category[] = ['tool', 'ai', 'company', 'cs', 'word'];
const CAT_SLUG: Record<Category, string> = { tool: 'tools', ai: 'ai', company: 'companies', cs: 'computer-science', word: 'everyday-words' };
const termsDate = TERMS_CHECKED;
const byCat = new Map<Category, Term[]>();
for (const t of TERMS) {
  if (!byCat.has(t.cat)) byCat.set(t.cat, []);
  byCat.get(t.cat)!.push(t);
}

type Extra = Term & { wrong?: string; added?: string };
const pages: { path: string; lastmod: string }[] = [
  { path: '/ios', lastmod: changed('public/ios.html') },
  { path: '/', lastmod: changed('index.html', 'src') },
  { path: '/privacy', lastmod: changed('privacy.html') },
  { path: '/licenses', lastmod: changed('licenses.html') },
];

function sylHtml(w: WordInfo): string {
  if (w.chunks.length > 1) return w.chunks.map((c, i) => `<span class="${i === w.primary ? 'p' : ''}">${esc(c)}</span>`).join('<i>·</i>');
  return `<span>${esc(w.text)}</span>`;
}

function write(path: string, html: string): void {
  const dir = `dist${path}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}index.html`, html);
}

for (const locale of LOCALES) {
  const t = makeT(locale);
  const L = (p: string) => localePath(locale, p);
  const cat = (c: Category) => t(`cat.${c}` as MessageKey);
  const grid = (list: Term[]) => `<ul class="grid">${list.map((x) => `<li><a href="${L(`/words/${slugOf(x.word)}/`)}">${esc(x.word)}<small>${esc(x.say)}</small></a></li>`).join('')}</ul>`;

  function layout(o: { title: string; desc: string; enPath: string; body: string; jsonld?: object; noindex?: boolean }): string {
    const path = L(o.enPath);
    const ad = placement(o.enPath, locale, t('ad.label'));
    const crumbs = [ {name:'StressPrompter',item:SITE+L('/')},
      ...(o.enPath.startsWith('/words/') && o.enPath!=='/words/' ? [{name:t('nav.words'),item:SITE+L('/words/')}] : []),
      {name:o.title.split(' | ')[0],item:SITE+path} ];
    const trail = JSON.stringify({'@context':'https://schema.org','@type':'BreadcrumbList',
      itemListElement:crumbs.map((x,i)=>({'@type':'ListItem',position:i+1,...x}))});
    const related = paths.map((p,i)=>p===o.enPath?'':'<a href="'+L(p)+'">'+esc(guideTitle(locale,i))+'</a>').join('');

    return `<!doctype html>
<html lang="${LOCALE_TAGS[locale]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${ad && publisher ? `<meta name="google-adsense-account" content="${publisher}">` : ''}
<title>${esc(o.title)}</title><meta name="description" content="${esc(o.desc)}">
${o.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${path}">\n${hreflangTags(SITE, o.enPath)}`}
${bootScript(locale, false)}
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="article"><meta property="og:site_name" content="StressPrompter"><meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}"><meta property="og:url" content="${SITE}${path}"><meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="${light.paper}">
${o.jsonld ? `<script type="application/ld+json">${JSON.stringify(o.jsonld)}</script>` : ''}
${o.noindex?'':'<script type="application/ld+json">'+trail+'</script>'}
<style>${css}</style></head><body>
<header class="top"><a class="brand" href="${L('/')}">Stress<b>Prompter</b></a><div class="top-r">${switcherHtml(locale, o.enPath, t('nav.language'))}<a class="cta" href="${L('/')}">${esc(t('wp.open'))}</a></div></header>
<main>${o.body}${o.noindex?'':`<nav class="related-reading" aria-label="${t('guide.label')}">${related}</nav>${ad}`}</main>
<footer><p>${esc(t('wp.foot'))}</p><p><a href="${L('/words/')}">${esc(t('wp.all'))}</a> · <a href="${L('/licenses')}">${esc(t('foot.licenses'))}</a> · <a href="${L('/privacy')}">${esc(t('foot.privacy'))}</a></p><p class="langs">${langLinksHtml(locale, o.enPath)}</p></footer>
${o.body.includes('data-listen')?'<script src="/listen.js" defer></script>':''}
<script src="/metrics.js" defer></script>
</body></html>`;
  }

  for(const [i,enPath] of paths.entries()){
    const title=guideTitle(locale,i),desc=i<2?copy[locale][i?10:2]:lessons[locale][i-2][1];
    write(L(enPath),layout({title:title+' | StressPrompter',desc,enPath,body:i<2?guide(locale,i,L):lesson(locale,i-2,L),
      jsonld:{'@context':'https://schema.org','@type':'Article',headline:title,description:desc,
        author:{'@type':'Organization',name:'StressPrompter',url:SITE+'/'},url:SITE+L(enPath),inLanguage:LOCALE_TAGS[locale],image:SITE+'/og.png'}}));
    pages.push({path:L(enPath),lastmod:i<2?changed('scripts/guides.ts'):changed('scripts/rehearsal.ts','src/core/data/rehearsal.ts')});
  }
  // ---- one page per term ----
  for (const term of TERMS as Extra[]) {
    const slug = slugOf(term.word);
    const w = analyzeWord(term.word, dict);
    const ipa = w.ipa || term.ipa;
    const note = noteFor(locale, term);
    const related = (byCat.get(term.cat) ?? []).filter((x) => x !== term).slice(0, 12);
    const exampleHtml = renderTokens(analyze(EXAMPLES[term.word], dict), { sayHints: true, mine: new Set(), markAll: false, t });
    const enPath = `/words/${slug}/`;
    const host = new URL(term.src).hostname.replace(/^www\./, '');
    const say = `${term.say}${ipa ? `, /${ipa}/` : ''}`;
    const body = `<p class="crumb"><a href="${L('/words/')}">${esc(t('nav.words'))}</a><span>·</span><a href="${L(`/words/topic/${CAT_SLUG[term.cat]}/`)}">${esc(cat(term.cat))}</a></p>
<h1>${esc(t('wp.h1', { word: term.word }))}</h1>
<div class="box">
  <p class="big" lang="en" aria-label="${esc(t('wp.bigLabel', { word: term.word }))}">${sylHtml(w)}</p>
  <p class="say">${esc(t('wp.sayIt', { say: term.say }))}</p>
  ${ipa ? `<p class="ipa">/${esc(ipa)}/</p>` : ''}
  ${term.wrong ? `<p class="wrong">${esc(t('wp.wrong', { wrong: term.wrong }))}</p>` : ''}
</div>
${note ? `<p class="note">${esc(note)}</p>` : ''}
<p class="src">${esc(t(`wconf.${term.conf}` as MessageKey))}. ${esc(t('card.source'))} <a href="${esc(term.src)}" rel="noopener">${esc(host)}</a>. <span class="updated">${esc(t('wp.checked', { date: termsDate }))}${term.added ? ` ${esc(t('wp.added', { date: term.added }))}` : ''}</span></p>
<h2>${esc(t('wp.sentence'))}</h2>
<p class="example" lang="en">${exampleHtml}</p>
<div class="try"><p>${esc(t('wp.try', { word: term.word }))}</p><a class="cta" href="${L('/')}?practice=${encodeURIComponent(slug)}">${esc(t('wp.practice'))}</a></div>
${related.length ? `<h2>${esc(t('wp.more', { cat: cat(term.cat) }))}</h2>${grid(related)}` : ''}
<p class="suggest">${t('wp.suggest', { url: esc(suggestUrl(term.word)) })}</p>`;
    write(L(enPath), layout({
      title: t('wp.title', { word: term.word, say: term.say }),
      desc: t('wp.desc', { word: term.word, say, note: note || t('wp.descFallback') }).slice(0, 300),
      enPath,
      body,
      jsonld: {
        '@context': 'https://schema.org', '@type': 'DefinedTerm', name: term.word, inLanguage: LOCALE_TAGS[locale],
        description: `${term.say}${ipa ? ` /${ipa}/` : ''}. ${note}`.trim(),
        inDefinedTermSet: `${SITE}${L('/words/')}`, url: `${SITE}${L(enPath)}`, dateModified: termsDate,
      },
    }));
    pages.push({ path: L(enPath), lastmod: termsDate });
  }

  // ---- topic pages ----
  for (const c of ORDER) {
    const list = byCat.get(c) ?? [];
    if (!list.length) continue;
    const enPath = `/words/topic/${CAT_SLUG[c]}/`;
    write(L(enPath), layout({
      title: `${cat(c)} | ${t('wp.indexH1')} | StressPrompter`,
      desc: t('wp.indexDesc', { n: list.length }),
      enPath,
      body: `<p class="crumb"><a href="${L('/words/')}">${esc(t('nav.words'))}</a></p><h1>${esc(cat(c))}</h1><p class="updated">${esc(t('wp.indexChecked', { date: termsDate }))}</p>${grid(list)}<p class="suggest">${t('wp.suggest', { url: esc(suggestUrl()) })}</p>`,
      jsonld: { '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: cat(c), url: `${SITE}${L(enPath)}`, inLanguage: LOCALE_TAGS[locale] },
    }));
    pages.push({ path: L(enPath), lastmod: termsDate });
  }

  // ---- index ----
  const indexBody = `<h1>${esc(t('wp.indexH1'))}</h1>
<p>${esc(t('wp.indexIntro', { n: TERMS.length }))}</p>
<p class="updated">${esc(t('wp.indexChecked', { date: termsDate }))}</p>
${ORDER.map((c) => `<h2><a href="${L(`/words/topic/${CAT_SLUG[c]}/`)}">${esc(cat(c))}</a></h2>${grid(byCat.get(c) ?? [])}`).join('')}
<p class="suggest">${t('wp.suggest', { url: esc(suggestUrl()) })}</p>`;
  write(L('/words/'), layout({
    title: t('wp.indexTitle'),
    desc: t('wp.indexDesc', { n: TERMS.length }),
    enPath: '/words/',
    body: indexBody,
    jsonld: { '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: t('wp.indexH1'), url: `${SITE}${L('/words/')}`, dateModified: termsDate, inLanguage: LOCALE_TAGS[locale] },
  }));
  pages.push({ path: L('/words/'), lastmod: termsDate });
  if (locale !== 'en') {
    pages.push({ path: L('/'), lastmod: changed('index.html', 'src') });
    pages.push({ path: L('/privacy'), lastmod: changed('privacy.html') });
    pages.push({ path: L('/licenses'), lastmod: changed('licenses.html') });
  }

  // ---- 404, English only: Vercel serves one /404.html for every path ----
  if (locale === 'en') {
    const picks = ['Kubernetes', 'Nginx', 'PostgreSQL', 'Vite', 'kubectl', 'Nvidia'].map((x) => TERMS.find((y) => y.word === x)).filter(Boolean) as Term[];
    writeFileSync('dist/404.html', layout({
      title: t('wp.nfTitle'), desc: t('wp.nfDesc'), enPath: '/404', noindex: true,
      body: `<h1>${esc(t('wp.nfH1'))}</h1><p>${esc(t('wp.nfText'))}</p>
<div class="try"><p>${esc(t('wp.nfTry'))}</p><a class="cta" href="/">${esc(t('wp.open'))}</a></div>
<h2>${esc(t('wp.popular'))}</h2>${grid(picks)}`,
    }));
  }
}

const built = new Date().toISOString();
let commit = process.env.VERCEL_GIT_COMMIT_SHA ?? '';
if (!commit) try { commit = execSync('git rev-parse --short HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* no git */ }
writeFileSync('dist/health.json', `${JSON.stringify({ status: 'ok', built, commit: commit.slice(0, 7), terms: TERMS.length, locales: LOCALES, dictionary: dictFile, termsChecked: termsDate })}\n`);

/** Sitemap with an xhtml:link alternate for every locale of every page. */
const alt = (path: string) => {
  if (path === '/ios') return '';
  const m = /^\/(zh|fr|es)(\/.*)$/.exec(path);
  const enPath = m ? m[2] : path;
  return [...LOCALES.map((l) => `<xhtml:link rel="alternate" hreflang="${LOCALE_TAGS[l]}" href="${SITE}${localePath(l as Locale, enPath)}"/>`), `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${enPath}"/>`].join('');
};
writeFileSync(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages
    .map((p) => `  <url><loc>${SITE}${p.path}</loc><lastmod>${p.lastmod}</lastmod>${alt(p.path)}</url>`)
    .join('\n')}\n</urlset>\n`,
);
// One static content source for other shells (mini program, native, desktop).
mkdirSync('dist/data', { recursive: true });
writeFileSync('dist/data/terms.json', `${JSON.stringify({ checked: TERMS_CHECKED, locales: LOCALES, terms: TERMS.map((x) => ({ ...x, slug: slugOf(x.word), example: EXAMPLES[x.word] ?? null, notes: Object.fromEntries(LOCALES.map((l) => [l, noteFor(l, x)])) })) })}\n`);
// Word of the day for home-screen widgets: today and the next 30 days, UTC dates.
const days = dailySchedule(new Date(), 31, SITE, (w) => analyzeWord(w, dict).ipa);
writeFileSync('dist/word-of-day.json', `${JSON.stringify({ generated: built, today: days[0], next: days.slice(1) })}\n`);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`wrote ${TERMS.length} word pages x ${LOCALES.length} locales, topic pages, indexes, 404, health.json, sitemap.xml with ${pages.length} URLs, robots.txt, data/terms.json, word-of-day.json`);

if(publisher){
  writeFileSync('dist/ads.txt','google.com, '+publisher.slice(3)+', DIRECT, f08c47fec0942fa0\n');
  for(const l of LOCALES){
    const file='dist'+localePath(l,'/')+'index.html';
    writeFileSync(file,readFileSync(file,'utf8').replace('</head>','<meta name="google-adsense-account" content="'+publisher+'"></head>'));
  }
}
writeFileSync('dist/llms.txt',['# StressPrompter','', '> English script rehearsal with word stress, technical pronunciations and an offline dictionary.','',...LOCALES.flatMap(l=>['## '+LOCALE_TAGS[l], ...['/', '/words/','/words/topic/ai/',...paths].map((p,i)=>'- ['+['StressPrompter',makeT(l)('nav.words'),copy[l][18],...paths.map((_,j)=>guideTitle(l,j))][i]+']('+SITE+localePath(l,p)+')'),''])].join('\n'));

const parts = LOCALES.map(locale=>{
 const name='sitemap-'+locale+'.xml';
 const entries=pages.filter(({path})=>(/^\/(zh|fr|es)\//.exec(path)?.[1]||'en')===locale);
 writeFileSync('dist/'+name,'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+entries.map(p=>'<url><loc>'+SITE+p.path+'</loc></url>').join('\n')+'</urlset>');
 return '<sitemap><loc>'+SITE+'/'+name+'</loc></sitemap>';
});
writeFileSync('dist/sitemap-index.xml','<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+parts.join('\n')+'</sitemapindex>');
