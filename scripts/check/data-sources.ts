// Weekly data check, run by .github/workflows/data-check.yml or by hand:
//   node scripts/check/data-sources.ts
// 1. Compares the pinned CMU dictionary commit in data/cmudict/SOURCE with upstream.
// 2. Fetches every tech word source URL and reports the ones that no longer answer.
// Exits 1 when something needs a human look.
// With --update, a newer CMU dictionary is downloaded into data/cmudict and the pin is moved;
// the workflow then rebuilds, runs the tests and opens a pull request. Nothing ships without review.
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { TERMS } from '../../src/core/data/terms.ts';

const [repo, pinned, pinnedDate] = readFileSync('data/cmudict/SOURCE', 'utf8').trim().split('\n');
const problems: string[] = [];

const headers: Record<string, string> = { 'user-agent': 'stressprompter-data-check' };
if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
const res = await fetch(`https://api.github.com/repos/${repo}/commits?path=cmudict.dict&per_page=1`, { headers });
if (res.ok) {
  const [latest] = (await res.json()) as { sha: string; commit: { committer: { date: string } } }[];
  const changed = latest.commit.committer.date.slice(0, 10);
  // The pin is a master commit; only a later commit that touches cmudict.dict means new data.
  if (changed > pinnedDate && process.argv.includes('--update')) {
    const raw = await fetch(`https://raw.githubusercontent.com/${repo}/${latest.sha}/cmudict.dict`);
    if (!raw.ok) problems.push(`Could not download cmudict.dict at ${latest.sha.slice(0, 8)}: ${raw.status}`);
    else {
      writeFileSync('data/cmudict/cmudict.dict', await raw.text());
      writeFileSync('data/cmudict/SOURCE', `${repo}\n${latest.sha.slice(0, 8)}\n${changed}\n`);
      if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `dict_updated=${changed}\n`);
      console.log(`Downloaded the CMU dict from ${changed} (${latest.sha.slice(0, 8)}). Run npm run dict and the tests.`);
    }
  } else if (changed > pinnedDate) problems.push(`CMU dict changed upstream on ${changed} in ${latest.sha.slice(0, 8)}; pinned ${pinned} from ${pinnedDate}. Update data/cmudict and run npm run dict.`);
  else console.log(`CMU dict is current: last upstream change ${changed}, pinned ${pinned} from ${pinnedDate}.`);
} else problems.push(`Could not reach GitHub for ${repo}: ${res.status}`);

const urls = [...new Set(TERMS.filter((t) => t.conf !== 'dictionary').map((t) => t.src))];
let ok = 0;
await Promise.all(
  urls.map(async (u) => {
    try {
      const r = await fetch(u, { method: 'GET', redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 stressprompter-data-check' }, signal: AbortSignal.timeout(20000) });
      // 403 and 429 mean the site blocks bots, not that the page is gone.
      if (r.ok || r.status === 403 || r.status === 429) ok++;
      else problems.push(`Source ${r.status}: ${u}`);
    } catch (e) {
      problems.push(`Source unreachable: ${u} (${(e as Error).name})`);
    }
  }),
);
console.log(`${ok} of ${urls.length} term sources answered.`);
if (problems.length) {
  console.log(problems.join('\n'));
  process.exit(1);
}
