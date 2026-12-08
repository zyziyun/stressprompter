// After `vite build`: one static page per curated term, the /words/ index,
// sitemap.xml and robots.txt. Runs in Node with type stripping.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { TERMS, slugOf, type Term, type Category } from '../src/data/terms.ts';
import { Dictionary, analyzeWord, type WordInfo } from '../src/lib/stress.ts';

const SITE = 'https://stressprompter.vercel.app';
const dictFile = readdirSync('public/dict').find((f) => f.startsWith('cmu-'))!;
const dict = new Dictionary(readFileSync(`public/dict/${dictFile}`, 'utf8'));
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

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

const css = `
*{box-sizing:border-box}body{margin:0;background:#fbfaf7;color:#1f1d1a;font-family:ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;line-height:1.6}
a{color:inherit;text-underline-offset:3px}.top{max-width:860px;margin:0 auto;padding:16px 20px;display:flex;justify-content:space-between;gap:12px;align-items:center}
.brand{text-decoration:none;font-size:1.1rem}.brand b{color:#c2410c}.cta{background:#1f1d1a;color:#fff;text-decoration:none;padding:9px 16px;border-radius:9px;font-weight:600}
main{max-width:860px;margin:0 auto;padding:0 20px 60px}.crumb{font-size:.88rem;color:#57534e}h1{font-size:2rem;line-height:1.2;letter-spacing:-.02em;margin:8px 0 18px}
.big{font-size:clamp(2.6rem,9vw,4.4rem);line-height:1.2;margin:8px 0;letter-spacing:.01em;overflow-wrap:anywhere}.big .p{color:#c2410c;font-weight:800}.big i{color:#c9c3b9;font-style:normal;padding:0 .06em}
.say{font-size:1.4rem;color:#0e7490;font-weight:650;margin:0}.ipa{font-size:1.15rem;color:#57534e;margin:4px 0 0;font-family:"Charis SIL","Doulos SIL","Lucida Sans Unicode","Segoe UI",sans-serif}
.box{background:#fff;border:1px solid #e7e3dc;border-radius:14px;padding:22px;margin:18px 0}.note{font-size:1.08rem}.src{font-size:.92rem;color:#57534e}
.try{background:#fff1e6;border-radius:14px;padding:18px 22px;margin:22px 0}.try p{margin:0 0 10px}
ul.grid{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}ul.grid a{display:block;background:#fff;border:1px solid #e7e3dc;border-radius:10px;padding:10px 12px;text-decoration:none}
ul.grid a small{display:block;color:#0e7490;font-weight:600}h2{font-size:1.2rem;margin-top:30px}footer{max-width:860px;margin:0 auto;padding:20px;color:#57534e;font-size:.85rem;border-top:1px solid #e7e3dc}
`;

function layout(opts: { title: string; desc: string; path: string; body: string; jsonld?: object }): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(opts.title)}</title><meta name="description" content="${esc(opts.desc)}">
<link rel="canonical" href="${SITE}${opts.path}"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="article"><meta property="og:site_name" content="StressPrompter"><meta property="og:title" content="${esc(opts.title)}">
<meta property="og:description" content="${esc(opts.desc)}"><meta property="og:url" content="${SITE}${opts.path}"><meta property="og:image" content="${SITE}/og.png">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#fbfaf7">
${opts.jsonld ? `<script type="application/ld+json">${JSON.stringify(opts.jsonld)}</script>` : ''}
<style>${css}</style></head><body>
<header class="top"><a class="brand" href="/">Stress<b>Prompter</b></a><a class="cta" href="/">Open the prompter</a></header>
<main>${opts.body}</main>
<footer><p>Everyday word stress comes from the CMU Pronouncing Dictionary, Carnegie Mellon University, BSD-style license. Tech words link to their own sources. <a href="/licenses.html">Licenses</a> · <a href="/privacy.html">Privacy</a></p></footer>
</body></html>`;
}

function infoFor(t: Term): WordInfo {
  return analyzeWord(t.word, dict);
}

function sylHtml(w: WordInfo): string {
  if (w.chunks.length > 1) return w.chunks.map((c, i) => `<span class="${i === w.primary ? 'p' : ''}">${esc(c)}</span>`).join('<i>·</i>');
  return `<span>${esc(w.text)}</span>`;
}

const pages: string[] = ['/', '/words/', '/privacy.html', '/licenses.html'];
const byCat = new Map<Category, Term[]>();
for (const t of TERMS) {
  if (!byCat.has(t.cat)) byCat.set(t.cat, []);
  byCat.get(t.cat)!.push(t);
}

for (const t of TERMS) {
  const slug = slugOf(t.word);
  const w = infoFor(t);
  const ipa = w.ipa || t.ipa;
  const related = (byCat.get(t.cat) ?? []).filter((x) => x !== t).slice(0, 12);
  const title = `How to pronounce ${t.word}: ${t.say} | StressPrompter`;
  const desc = `${t.word} is said ${t.say}${ipa ? `, /${ipa}/` : ''}. ${t.note ?? 'See the stressed syllable, IPA and the source.'}`.slice(0, 300);
  const path = `/words/${slug}/`;
  const body = `<p class="crumb"><a href="/words/">Tech words</a> · ${esc(CAT[t.cat])}</p>
<h1>How to pronounce ${esc(t.word)}</h1>
<div class="box">
  <p class="big" aria-label="${esc(t.word)}, stressed syllable highlighted">${sylHtml(w)}</p>
  <p class="say">Say it: ${esc(t.say)}</p>
  ${ipa ? `<p class="ipa">/${esc(ipa)}/</p>` : ''}
</div>
${t.note ? `<p class="note">${esc(t.note)}</p>` : ''}
<p class="src">${esc(CONF[t.conf])}. Source: <a href="${esc(t.src)}" rel="noopener">${esc(new URL(t.src).hostname.replace(/^www\./, ''))}</a></p>
<div class="try"><p>Reading a script with ${esc(t.word)} in it? Paste it into StressPrompter and every long word shows its stress, with names like this one spelled out above the line.</p><a class="cta" href="/">Mark my script</a></div>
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
      },
    }),
  );
  pages.push(path);
}

const order: Category[] = ['tool', 'ai', 'company', 'cs', 'word'];
const indexBody = `<h1>How to pronounce tech words</h1>
<p>${TERMS.length} tech and AI words that non-native speakers, and plenty of native speakers, often say wrong. Each page shows the stressed syllable, a plain respelling, IPA and where the pronunciation comes from.</p>
${order
  .map((c) => `<h2>${esc(CAT[c])}</h2><ul class="grid">${(byCat.get(c) ?? []).map((t) => `<li><a href="/words/${slugOf(t.word)}/">${esc(t.word)}<small>${esc(t.say)}</small></a></li>`).join('')}</ul>`)
  .join('')}`;
mkdirSync('dist/words', { recursive: true });
writeFileSync(
  'dist/words/index.html',
  layout({
    title: 'How to pronounce tech words: Kubernetes, Nginx, Vite and more | StressPrompter',
    desc: `How to say ${TERMS.length} tech and AI words, with the stressed syllable, a respelling, IPA and a source for each.`,
    path: '/words/',
    body: indexBody,
    jsonld: { '@context': 'https://schema.org', '@type': 'DefinedTermSet', name: 'Tech word pronunciations', url: `${SITE}/words/` },
  }),
);

const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map((p) => `  <url><loc>${SITE}${p}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`,
);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`wrote ${TERMS.length} word pages, /words/, sitemap.xml with ${pages.length} URLs, robots.txt`);
