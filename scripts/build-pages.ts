// After `vite build`: one static page per curated term, the /words/ index, a 404 page,
// /health.json, sitemap.xml and robots.txt. Runs in Node with type stripping.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { config } from '../src/core/config.ts';
import { TERMS, TERMS_CHECKED, slugOf, type Term, type Category } from '../src/core/data/terms.ts';
import { EXAMPLES } from '../src/core/data/examples.ts';
import { Dictionary, analyze, analyzeWord, type WordInfo } from '../src/core/lib/stress.ts';
import { renderTokens } from '../src/ui/render.ts';

const SITE = config.siteUrl;
const dictFile = readdirSync('public/dict').find((f) => f.startsWith('cmu-'))!;
const dict = new Dictionary(readFileSync(`public/dict/${dictFile}`, 'utf8'));
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const minify = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{}:;,])\s*/g, '$1');
const css = minify(readFileSync('src/tokens.css', 'utf8') + readFileSync('src/word-page.css', 'utf8'));

/** Last commit date for some paths, or today when git history is not available (shallow builds). */
function changed(...paths: string[]): string {
  try {
    const d = execSync(`git log -1 --format=%cs -- ${paths.join(' ')}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  } catch { /* no git */ }
  return new Date().toISOString().slice(0, 10);
}

const CAT: Record<Category, string> = {
  tool: 'Tools and languages',
  company: 'Companies',
  ai: 'AI and machine learning',
  cs: 'Computer science terms',
  word: 'Everyday tech words people often stress wrong',
};
const CONF: Record<string, string> = {
  dictionary: 'From the CMU Pronouncing Dictionary',
  official: 'Official: the project or company says this',
  reference: 'From a published reference with IPA',
  usage: 'Usage varies. No official answer exists',
};

function layout(opts: { title: string; desc: string; path: string; body: string; jsonld?: object; noindex?: boolean }): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(opts.title)}</title><meta name="description" content="${esc(opts.desc)}">
${opts.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${opts.path}">`}<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="article"><meta property="og:site_name" content="StressPrompter"><meta property="og:title" content="${esc(opts.title)}">
<meta property="og:description" content="${esc(opts.desc)}"><meta property="og:url" content="${SITE}${opts.path}"><meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#f9f9f8">
${opts.jsonld ? `<script type="application/ld+json">${JSON.stringify(opts.jsonld)}</script>` : ''}
<style>${css}</style></head><body>
<header class="top"><a class="brand" href="/">Stress<b>Prompter</b></a><a class="cta" href="/">Open the prompter</a></header>
<main>${opts.body}</main>
<footer><p>Everyday word stress comes from the CMU Pronouncing Dictionary, Carnegie Mellon University, BSD-style license. Tech words link to their own sources.</p><p><a href="/words/">All tech words</a> · <a href="/licenses.html">Licenses</a> · <a href="/privacy.html">Privacy</a></p></footer>
</body></html>`;
}

function sylHtml(w: WordInfo): string {
  if (w.chunks.length > 1) return w.chunks.map((c, i) => `<span class="${i === w.primary ? 'p' : ''}">${esc(c)}</span>`).join('<i>·</i>');
  return `<span>${esc(w.text)}</span>`;
}

const termsDate = TERMS_CHECKED;
const pages: { path: string; lastmod: string }[] = [
  { path: '/', lastmod: changed('index.html', 'src') },
  { path: '/words/', lastmod: termsDate },
  { path: '/privacy.html', lastmod: changed('privacy.html') },
  { path: '/licenses.html', lastmod: changed('licenses.html') },
];
const byCat = new Map<Category, Term[]>();
for (const t of TERMS) {
  if (!byCat.has(t.cat)) byCat.set(t.cat, []);
  byCat.get(t.cat)!.push(t);
}

for (const t of TERMS) {
  const slug = slugOf(t.word);
  const w = analyzeWord(t.word, dict);
  const ipa = w.ipa || t.ipa;
  const related = (byCat.get(t.cat) ?? []).filter((x) => x !== t).slice(0, 12);
  const example = EXAMPLES[t.word];
  const exampleHtml = renderTokens(analyze(example, dict), { sayHints: true, mine: new Set(), markAll: false });
  const title = `How to pronounce ${t.word}: ${t.say} | StressPrompter`;
  const desc = `${t.word} is said ${t.say}${ipa ? `, /${ipa}/` : ''}. ${t.note ?? 'See the stressed syllable, IPA, an example sentence and the source.'}`.slice(0, 300);
  const path = `/words/${slug}/`;
  const host = new URL(t.src).hostname.replace(/^www\./, '');
  const body = `<p class="crumb"><a href="/words/">Tech words</a><span>·</span><span>${esc(CAT[t.cat])}</span></p>
<h1>How to pronounce ${esc(t.word)}</h1>
<div class="box">
  <p class="big" aria-label="${esc(t.word)}, stressed syllable underlined">${sylHtml(w)}</p>
  <p class="say">Say it: ${esc(t.say)}</p>
  ${ipa ? `<p class="ipa">/${esc(ipa)}/</p>` : ''}
</div>
${t.note ? `<p class="note">${esc(t.note)}</p>` : ''}
<p class="src">${esc(CONF[t.conf])}. Source: <a href="${esc(t.src)}" rel="noopener">${esc(host)}</a>. <span class="updated">Source checked ${termsDate}.</span></p>
<h2>Say it in a sentence</h2>
<p class="example">${exampleHtml}</p>
<div class="try"><p>Read this sentence in the prompter, or paste your own script with ${esc(t.word)} in it. Every long word shows its stress.</p><a class="cta" href="/?practice=${encodeURIComponent(slug)}">Practice this sentence</a></div>
${related.length ? `<h2>More ${esc(CAT[t.cat].toLowerCase())}</h2><ul class="grid">${related.map((r) => `<li><a href="/words/${slugOf(r.word)}/">${esc(r.word)}<small>${esc(r.say)}</small></a></li>`).join('')}</ul>` : ''}`;
  mkdirSync(`dist/words/${slug}`, { recursive: true });
  writeFileSync(
    `dist/words/${slug}/index.html`,
    layout({
      title,
      desc,
      path,
      body,
      jsonld: {
        '@context': 'https://schema.org',
        '@type': 'DefinedTerm',
        name: t.word,
        description: `Pronounced ${t.say}${ipa ? ` /${ipa}/` : ''}. ${t.note ?? ''}`.trim(),
        inDefinedTermSet: `${SITE}/words/`,
        url: `${SITE}${path}`,
        dateModified: termsDate,
      },
    }),
  );
  pages.push({ path, lastmod: termsDate });
}

const order: Category[] = ['tool', 'ai', 'company', 'cs', 'word'];
const indexBody = `<h1>How to pronounce tech words</h1>
<p>${TERMS.length} tech and AI words that non-native speakers, and plenty of native speakers, often say wrong. Each page shows the stressed syllable, a plain respelling, IPA, an example sentence and where the pronunciation comes from. A name is only listed when a source states how it is said.</p>
<p class="updated">Sources last checked ${termsDate}.</p>
${order
  .map((c) => `<h2>${esc(CAT[c])}</h2><ul class="grid">${(byCat.get(c) ?? []).map((t) => `<li><a href="/words/${slugOf(t.word)}/">${esc(t.word)}<small>${esc(t.say)}</small></a></li>`).join('')}</ul>`)
  .join('')}`;
mkdirSync('dist/words', { recursive: true });
writeFileSync(
  'dist/words/index.html',
  layout({
    title: 'How to pronounce tech words: Kubernetes, Nginx, Vite and more | StressPrompter',
    desc: `How to say ${TERMS.length} tech and AI words, with the stressed syllable, a respelling, IPA, an example and a source for each.`,
    path: '/words/',
    body: indexBody,
    jsonld: { '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: 'Tech word pronunciations', url: `${SITE}/words/`, dateModified: termsDate },
  }),
);

const picks = ['Kubernetes', 'Nginx', 'PostgreSQL', 'Vite', 'kubectl', 'Nvidia'].map((w) => TERMS.find((t) => t.word === w)).filter(Boolean) as Term[];
writeFileSync(
  'dist/404.html',
  layout({
    title: 'Page not found | StressPrompter',
    desc: 'This page does not exist.',
    path: '/404',
    noindex: true,
    body: `<h1>This page does not exist</h1><p>The link may be old, or a word page may have been removed because no source states how the name is said.</p>
<div class="try"><p>Paste your script and every long word shows its stress.</p><a class="cta" href="/">Open the prompter</a></div>
<h2>Popular tech words</h2><ul class="grid">${picks.map((t) => `<li><a href="/words/${slugOf(t.word)}/">${esc(t.word)}<small>${esc(t.say)}</small></a></li>`).join('')}</ul>`,
  }),
);

const built = new Date().toISOString();
let commit = process.env.VERCEL_GIT_COMMIT_SHA ?? '';
if (!commit) try { commit = execSync('git rev-parse --short HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* no git */ }
writeFileSync('dist/health.json', `${JSON.stringify({ status: 'ok', built, commit: commit.slice(0, 7), terms: TERMS.length, dictionary: dictFile, termsChecked: termsDate })}\n`);

writeFileSync(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map((p) => `  <url><loc>${SITE}${p.path}</loc><lastmod>${p.lastmod}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`,
);
// One static content source for other shells (mini program, native, desktop).
mkdirSync('dist/data', { recursive: true });
writeFileSync('dist/data/terms.json', `${JSON.stringify({ checked: TERMS_CHECKED, terms: TERMS.map((t) => ({ ...t, slug: slugOf(t.word), example: EXAMPLES[t.word] ?? null })) })}\n`);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`wrote ${TERMS.length} word pages, /words/, 404, health.json, sitemap.xml with ${pages.length} URLs, robots.txt`);
