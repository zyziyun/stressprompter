// Curated tech and AI words, written for StressPrompter.
//
// Every entry carries a confidence label and a source link:
//   dictionary  the word is in the CMU dictionary; a unit test checks that the
//               respelling's capitalised part matches CMU's primary stress.
//   official    the project or company says how to say it, at `src`.
//   reference   a reference work with IPA or a respelling, at `src`.
//   usage       speakers differ and no authority exists; `src` documents the variants.
// Entries whose source could not be confirmed are removed, not guessed.
//
// `wrong` holds a well known wrong version as a respelling, only where the note or
// the source shows the mistake is common. `added` dates entries added after the first 150.
// Nothing here is copied from other pronunciation lists.

/** Date every source link in this list was last opened and checked by hand. */
export const TERMS_CHECKED = '2026-12-08';

export type Confidence = 'dictionary' | 'official' | 'reference' | 'usage';
export type Category = 'tool' | 'company' | 'ai' | 'cs' | 'word';

export interface Term {
  word: string;
  match?: string[];
  /** Spelling split into syllables, or null when the spelling does not map to sounds (Nginx). */
  syl: string[] | null;
  /** Index into syl of the stressed syllable. */
  stress: number;
  /** Respelling with the stressed part in capitals: koo-ber-NET-eez. */
  say: string;
  ipa: string;
  conf: Confidence;
  src: string;
  cat: Category;
  note?: string;
  /** Show the respelling above the word even though syl exists. */
  ruby?: boolean;
  /** A common wrong way to say it, as a respelling. Only set when the mistake is well known. */
  wrong?: string;
  /** ISO date the entry was added, for entries added after the first release. */
  added?: string;
}

const CMU = 'https://github.com/cmusphinx/cmudict';
const wiki = (t: string) => `https://en.wikipedia.org/wiki/${t}`;
const mw = (t: string) => `https://www.merriam-webster.com/dictionary/${t}`;
const wkt = (t: string) => `https://en.wiktionary.org/wiki/${t}`;

const ADDED = '2026-12-08';
/** Extra fields for an entry added on ADDED, with an optional common wrong version. */
const added = (wrong?: string, more?: Partial<Term>): Partial<Term> => ({ added: ADDED, ...(wrong ? { wrong } : {}), ...more });

type Row = [word: string, syl: string | null, say: string, ipa: string, conf: Confidence, src: string, cat: Category, note?: string, extra?: Partial<Term>];

// syl uses | between syllables; the stressed one is found from the capitals in `say`.
const ROWS: Row[] = [
  // ---- tools, languages, platforms ----
  ['Kubernetes', 'Ku|ber|net|es', 'koo-ber-NET-eez', 'ˌkuːbərˈnɛtiːz', 'reference', wiki('Kubernetes'), 'tool', 'Many people say koo-ber-NET-iss. Either way the stress is on NET.', { ruby: true, wrong: 'KOO-ber-neets' }],
  ['Nginx', null, 'en-jin-EKS', 'ˌɛndʒɪnˈɛks', 'official', 'https://nginx.org/en/', 'tool', 'Said like "engine x".', { wrong: 'en-JINKS' }],
  ['Vite', null, 'VEET', 'vit', 'official', 'https://vite.dev/guide/', 'tool', 'French for "quick". Rhymes with street, not with bite.', { wrong: 'VYTE' }],
  ['Vue', null, 'VYOO', 'vju', 'official', 'https://vuejs.org/guide/introduction.html', 'tool', 'Said exactly like the word "view".'],
  ['Django', null, 'JANG-oh', 'ˈdʒæŋɡoʊ', 'official', 'https://docs.djangoproject.com/en/stable/faq/general/', 'tool', 'The D is silent.', { wrong: 'dee-JANG-oh' }],
  ['Redis', 'Re|dis', 'RED-iss', 'ˈrɛdɪs', 'reference', wiki('Redis'), 'tool', 'Short e, as in "red".'],
  ['MySQL', null, 'my-ess-kyoo-EL', 'ˌmaɪˌɛsˌkjuːˈɛl', 'official', 'https://dev.mysql.com/doc/refman/8.4/en/what-is-mysql.html', 'tool', 'The official way is "My S Q L". "My sequel" is also common.'],
  ['PostgreSQL', null, 'POHST-gres-kyoo-el', 'ˈpoʊstɡrɛsˌkjuːˌɛl', 'reference', wiki('PostgreSQL'), 'tool', 'Most people just say Postgres.'],
  ['Postgres', 'Post|gres', 'POHST-gres', 'ˈpoʊstɡrɛs', 'reference', wiki('PostgreSQL'), 'tool', 'Long o, as in "post".'],
  ['SQLite', null, 'ess-kyoo-el-ITE', 'ˌɛsˌkjuːˌɛlˈaɪt', 'reference', wiki('SQLite'), 'tool', 'Also said "sequel-ite".'],
  ['SQL', null, 'ess-kyoo-EL', 'ˌɛsˌkjuːˈɛl', 'usage', wiki('SQL'), 'cs', 'Both "S Q L" and "sequel" are widely used.'],
  ['Linux', 'Li|nux', 'LIN-uks', 'ˈlɪnʊks', 'reference', wiki('Linux'), 'tool', 'Short i, as in "linen".'],
  ['Ubuntu', 'U|bun|tu', 'oo-BOON-too', 'ʊˈbʊntuː', 'reference', wiki('Ubuntu'), 'tool'],
  ['Debian', 'De|bi|an', 'DEB-ee-un', 'ˈdɛbiən', 'dictionary', CMU, 'tool'],
  ['Jupyter', 'Ju|py|ter', 'JOO-pih-ter', 'ˈdʒuːpɪtər', 'reference', wiki('Project_Jupyter'), 'tool', 'Said like the planet Jupiter.'],
  ['Kotlin', 'Kot|lin', 'KOT-lin', 'ˈkɒtlɪn', 'reference', wiki('Kotlin_(programming_language)'), 'tool'],
  ['Haskell', 'Has|kell', 'HAS-kul', 'ˈhæskəl', 'dictionary', CMU, 'tool'],
  ['Erlang', 'Er|lang', 'UR-lang', 'ˈɜːrlæŋ', 'reference', wiki('Erlang_(programming_language)'), 'tool'],
  ['Elixir', 'E|lix|ir', 'ih-LIK-ser', 'ɪˈlɪksər', 'dictionary', CMU, 'tool'],
  ['Kafka', 'Kaf|ka', 'KAHF-kuh', 'ˈkɑfkə', 'dictionary', CMU, 'tool'],
  ['Hadoop', 'Ha|doop', 'huh-DOOP', 'həˈduːp', 'reference', wiki('Apache_Hadoop'), 'tool'],
  ['Apache', 'A|pa|che', 'uh-PATCH-ee', 'əˈpætʃi', 'dictionary', CMU, 'tool'],
  ['Prometheus', 'Pro|me|the|us', 'pruh-MEE-thee-us', 'prəˈmiːθiəs', 'dictionary', CMU, 'tool'],
  ['Jenkins', 'Jen|kins', 'JENG-kinz', 'ˈdʒɛŋkɪnz', 'dictionary', CMU, 'tool'],
  ['Maven', 'Ma|ven', 'MAY-vun', 'ˈmeɪvən', 'dictionary', CMU, 'tool'],
  ['Svelte', null, 'SVELT', 'svɛlt', 'dictionary', CMU, 'tool', 'One syllable. Rhymes with "felt".'],
  ['Deno', 'De|no', 'DEE-noh', 'ˈdiːnoʊ', 'dictionary', CMU, 'tool'],
  ['Python', 'Py|thon', 'PIE-thon', 'ˈpaɪθɑn', 'dictionary', CMU, 'tool', 'The th is soft, as in "think", not a t.', { wrong: 'PIE-tun' }],
  ['JavaScript', 'Ja|va|Script', 'JAH-vuh-skript', 'ˈdʒɑvəˌskrɪpt', 'dictionary', CMU, 'tool', 'Stress on JA. The first a is long, as in "father".', { match: ['javascript'] }],
  ['GitHub', 'Git|Hub', 'GIT-hub', 'ˈɡɪthʌb', 'dictionary', CMU, 'tool', 'Hard g, as in "get".'],
  ['Android', 'An|droid', 'AN-droyd', 'ˈændrɔɪd', 'dictionary', CMU, 'tool'],
  ['Emacs', 'E|macs', 'EE-maks', 'ˈiːmæks', 'dictionary', CMU, 'tool'],
  ['Clojure', null, 'KLOH-zher', 'ˈkloʊʒər', 'official', 'https://groups.google.com/d/msg/clojure/4uDxeOS8pwY/UHiYp7p1a3YJ', 'tool', 'Said exactly like the word "closure".'],
  ['Scala', 'Sca|la', 'SKAH-lah', 'ˈskɑːlɑː', 'reference', wiki('Scala_(programming_language)'), 'tool'],
  ['Lua', 'Lu|a', 'LOO-uh', 'ˈluːə', 'reference', wiki('Lua'), 'tool', 'Portuguese for "moon". Two syllables.'],
  ['Nagios', 'Na|gi|os', 'NAH-gee-ohs', 'ˈnɑːɡiːoʊs', 'reference', wiki('Nagios'), 'tool'],
  ['etcd', null, 'ET-see-dee', 'ˈɛtsiːdiː', 'official', 'https://etcd.io/docs/v3.5/faq/', 'tool', 'Said "et-see-dee", from the Unix /etc folder plus d for distributed.'],
  ['kubectl', null, 'kyoob-kun-TROHL', 'ˌkjuːbkənˈtroʊl', 'official', 'https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.9.md', 'tool', 'The project calls "cube control" the canonical way. "Cube cuddle" and "cube C T L" are also heard.'],
  ['Ceph', null, 'SEF', 'sɛf', 'reference', wiki('Ceph_(software)'), 'tool'],
  ['Arduino', 'Ar|dui|no', 'ar-DWEE-noh', 'ɑːrˈdwiːnoʊ', 'reference', wiki('Arduino'), 'tool', 'Usually said as three syllables: ar-DWEE-noh.'],
  ['Qt', null, 'KYOOT', 'kjuːt', 'reference', wiki('Qt_(software)'), 'tool', 'Said like the word "cute".', { wrong: 'kyoo-TEE' }],
  ['LaTeX', null, 'LAH-tek', 'ˈlɑːtɛk', 'reference', wiki('LaTeX'), 'tool', 'The X is a Greek chi, so it ends in a k sound, not "latex" like gloves.', { wrong: 'LAY-teks' }],
  ['GNOME', null, 'guh-NOHM', 'ɡəˈnoʊm', 'reference', wiki('GNOME'), 'tool', 'The project says guh-NOME. Plain "nome" is also heard.'],
  ['GNU', null, 'GNOO', 'ɡnuː', 'official', 'https://www.gnu.org/gnu/pronunciation.html', 'tool', 'One syllable. Say the hard g, then "noo".'],
  ['GIMP', null, 'GIMP', 'ɡɪmp', 'reference', wiki('GIMP'), 'tool', 'Hard g.'],
  ['Wi-Fi', 'Wi-|Fi', 'WHY-fy', 'ˈwaɪfaɪ', 'reference', wiki('Wi-Fi'), 'tool', undefined, { match: ['wifi'] }],
  ['sudo', null, 'SOO-doo', 'ˈsuːduː', 'usage', wiki('Sudo'), 'cs', 'From "superuser do", so SOO-doo. SOO-doh is also common.'],
  ['Istio', 'Is|ti|o', 'IST-ee-oh', 'ˈɪstioʊ', 'official', 'https://tetrate.io/blog/how-istio-got-its-name', 'tool'],
  ['Azure', 'A|zure', 'AZH-er', 'ˈæʒər', 'dictionary', CMU, 'company', 'Stress the first syllable. The z sounds like the s in "measure".', { wrong: 'uh-ZHOOR' }],

  // ---- companies ----
  ['Nvidia', 'N|vid|i|a', 'en-VID-ee-uh', 'ɛnˈvɪdiə', 'reference', wiki('Nvidia'), 'company', 'Starts with "en". The stress is on VID.', { ruby: true, wrong: 'nuh-VID-ee-uh' }],
  ['Huawei', null, 'HWAH-way', 'ˈhwɑːweɪ', 'reference', wiki('Huawei'), 'company', 'Not "hoo-a-wei". Two syllables.', { wrong: 'hoo-uh-WAY' }],
  ['Xiaomi', null, 'SHAO-mee', 'ˈʃaʊmi', 'reference', wiki('Xiaomi'), 'company', 'Xiao sounds like "shao", rhyming with "now".', { wrong: 'zee-OW-mee' }],
  ['Qualcomm', 'Qual|comm', 'KWAHL-kom', 'ˈkwɑlkɑm', 'dictionary', CMU, 'company'],
  ['Adobe', 'A|do|be', 'uh-DOH-bee', 'əˈdoʊbi', 'dictionary', CMU, 'company', 'Three syllables. The final e is said.', { wrong: 'uh-DOHB' }],
  ['Palantir', 'Pa|lan|tir', 'PAL-un-teer', 'ˈpælənˌtɪər', 'reference', wiki('Palantir_Technologies'), 'company'],
  ['Safari', 'Sa|fa|ri', 'suh-FAR-ee', 'səˈfɑri', 'dictionary', CMU, 'tool'],
  ['Alibaba', 'A|li|ba|ba', 'al-ih-BAH-buh', 'ˌælɪˈbɑːbə', 'reference', wiki('Alibaba_Group'), 'company'],
  ['Cohere', 'Co|here', 'koh-HEER', 'koʊˈhɪər', 'reference', mw('cohere'), 'company', 'Same as the English word "cohere".'],

  // ---- AI ----
  ['Anthropic', 'An|thro|pic', 'an-THROP-ik', 'ænˈθrɑpɪk', 'reference', mw('anthropic'), 'ai', 'Stress on THROP. Th as in "think".', { wrong: 'AN-thruh-pik' }],
  ['Claude', null, 'KLAWD', 'klɔd', 'dictionary', CMU, 'ai', 'One syllable. Rhymes with "flawed".'],
  ['Gemini', 'Ge|mi|ni', 'JEM-ih-nye', 'ˈdʒɛmɪnaɪ', 'dictionary', CMU, 'ai', 'Soft g as in "gem". Google says JEM-ih-nye; JEM-ih-nee is also heard.'],
  ['Llama', 'Lla|ma', 'LAH-muh', 'ˈlɑːmə', 'dictionary', CMU, 'ai', 'The double l is a plain l.'],
  ['NumPy', 'Num|Py', 'NUM-pie', 'ˈnʌmpaɪ', 'reference', wiki('NumPy'), 'ai', 'Rhymes with "pie", not "pea".', { wrong: 'NUM-pee' }],
  ['SciPy', 'Sci|Py', 'SIGH-pie', 'ˈsaɪpaɪ', 'official', 'https://docs.scipy.org/doc/scipy/', 'ai', 'Said "sigh pie".'],
  ['pandas', 'pan|das', 'PAN-duz', 'ˈpændəz', 'dictionary', CMU, 'ai'],
  ['ONNX', null, 'ON-iks', 'ˈɒnɪks', 'reference', wiki('Open_Neural_Network_Exchange'), 'ai', 'Said like the stone "onyx".'],
  ['Weaviate', null, 'WEE-vee-ate', 'ˈwiːvieɪt', 'official', 'https://docs.weaviate.io/weaviate', 'ai'],
  ['Qdrant', null, 'KWAH-drunt', 'ˈkwɑːdrənt', 'official', 'https://github.com/qdrant/qdrant', 'ai', 'Said like "quadrant".'],
  ['Perplexity', 'Per|plex|i|ty', 'per-PLEK-sih-tee', 'pərˈplɛksəti', 'dictionary', CMU, 'ai'],
  ['Copilot', 'Co|pi|lot', 'KOH-pie-lut', 'ˈkoʊpaɪlət', 'dictionary', CMU, 'ai'],

  // ---- CS terms with surprises ----
  ['GIF', null, 'GIF', 'ɡɪf', 'usage', wiki('GIF'), 'cs', 'Hard g as in "gift" is most common. Its creator said "jif". Both are accepted.'],
  ['JSON', null, 'JAY-sun', 'ˈdʒeɪsən', 'reference', wiki('JSON'), 'cs', 'Said like the name Jason.'],
  ['YAML', 'YA|ML', 'YAM-ul', 'ˈjæməl', 'reference', wiki('YAML'), 'cs', 'Rhymes with "camel".'],
  ['Jira', 'Ji|ra', 'JEE-ruh', 'ˈdʒiːrə', 'reference', wiki('Jira_(software)'), 'tool'],
  ['regex', 'reg|ex', 'REJ-eks', 'ˈrɛdʒɛks', 'usage', 'https://en.wiktionary.org/wiki/regex', 'cs', 'Soft g, from "regular". REG-eks with a hard g is also heard.'],
  ['tuple', 'tu|ple', 'TOO-pul', 'ˈtuːpəl', 'usage', 'https://en.wiktionary.org/wiki/tuple', 'cs', 'TOO-pul and TUP-ul are both common.'],
  ['char', null, 'CHAR', 'tʃɑːr', 'usage', 'https://en.wiktionary.org/wiki/char', 'cs', 'Said "char" as in charcoal, "care" or "car". All are common.'],
  ['cache', null, 'KASH', 'kæʃ', 'dictionary', CMU, 'cs', 'One syllable, same as "cash". Not "catch" and not "ca-shay".', { wrong: 'kash-AY' }],
  ['queue', null, 'KYOO', 'kju', 'dictionary', CMU, 'cs', 'Same as the letter Q. The ueue is silent.', { wrong: 'KYOO-ee' }],
  ['schema', 'sche|ma', 'SKEE-muh', 'ˈskiːmə', 'dictionary', CMU, 'cs', 'Sch is a k sound.', { wrong: 'SHEE-muh' }],
  ['suite', null, 'SWEET', 'swit', 'dictionary', CMU, 'cs', 'Same as "sweet". Not "suit".', { wrong: 'SOOT' }],
  ['data', 'da|ta', 'DAY-tuh', 'ˈdeɪtə', 'dictionary', CMU, 'cs', 'DAY-tuh is most common in the US. DAT-uh is also fine.'],
  ['router', 'rout|er', 'ROW-ter', 'ˈraʊtər', 'dictionary', CMU, 'cs', 'In US networking, ROW-ter rhymes with "outer". ROO-ter is British.'],
  ['Boolean', 'Boo|le|an', 'BOO-lee-un', 'ˈbuːliən', 'reference', mw('Boolean'), 'cs', 'Named after George Boole. Stress the first syllable.', { wrong: 'boo-LEE-un' }],
  ['epoch', 'ep|och', 'EP-uk', 'ˈɛpək', 'dictionary', CMU, 'ai', 'EP-uk in the US, EE-pok in the UK.'],
  ['cosine', 'co|sine', 'KOH-sine', 'ˈkoʊsaɪn', 'reference', mw('cosine'), 'ai'],
  ['Euclidean', 'Eu|clid|e|an', 'yoo-KLID-ee-un', 'juˈklɪdiən', 'reference', mw('Euclidean'), 'ai'],
  ['Gaussian', 'Gauss|i|an', 'GOW-see-un', 'ˈɡaʊsiən', 'dictionary', CMU, 'ai', 'Gauss rhymes with "house".'],
  ['Bayesian', 'Bayes|ian', 'BAY-zhun', 'ˈbeɪʒən', 'dictionary', CMU, 'ai'],
  ['Markov', 'Mar|kov', 'MAR-kof', 'ˈmɑrkɔf', 'dictionary', CMU, 'ai'],
  ['Dijkstra', 'Dijk|stra', 'DIKE-struh', 'ˈdaɪkstrə', 'reference', wiki('Edsger_W._Dijkstra'), 'cs', 'The ij sounds like the i in "bike".'],
  ['Fibonacci', 'Fi|bo|nac|ci', 'fib-uh-NAH-chee', 'ˌfɪbəˈnɑtʃi', 'dictionary', CMU, 'cs'],
  ['Turing', 'Tur|ing', 'TOOR-ing', 'ˈtʊrɪŋ', 'dictionary', CMU, 'cs'],
  ['lambda', 'lamb|da', 'LAM-duh', 'ˈlæmdə', 'dictionary', CMU, 'cs', 'The b is silent.', { wrong: 'LAM-buh-duh' }],

  // ---- everyday tech words people often stress wrong ----
  ['develop', 'de|vel|op', 'dih-VEL-up', '', 'dictionary', CMU, 'word', 'Stress the second syllable. Not DE-ve-lop.', { wrong: 'DEV-uh-lup' }],
  ['component', 'com|po|nent', 'kum-POH-nent', '', 'dictionary', CMU, 'word', 'Stress the middle. Not COM-po-nent.', { wrong: 'KOM-poh-nent' }],
  ['determine', 'de|ter|mine', 'dih-TUR-min', '', 'dictionary', CMU, 'word', 'The ending is "min", not "mine".', { wrong: 'dih-TUR-mine' }],
  ['technology', 'tech|nol|o|gy', 'tek-NOL-uh-jee', '', 'dictionary', CMU, 'word'],
  ['analysis', 'a|nal|y|sis', 'uh-NAL-uh-sis', '', 'dictionary', CMU, 'word', 'Analysis stresses NAL, but analyze stresses AN.', { wrong: 'AN-uh-lih-sis' }],
  ['analyze', 'an|a|lyze', 'AN-uh-lyze', '', 'dictionary', CMU, 'word'],
  ['analytics', 'an|a|lyt|ics', 'an-uh-LIT-iks', '', 'dictionary', CMU, 'word', 'The stress moves again: an-a-LYT-ics.'],
  ['hierarchy', 'hi|er|ar|chy', 'HY-er-ar-kee', '', 'dictionary', CMU, 'word', 'Stress the first syllable. The ch is a k.', { wrong: 'hy-RAR-kee' }],
  ['deprecated', 'dep|re|cat|ed', 'DEP-ruh-kay-tid', '', 'dictionary', CMU, 'word', 'Not "depreciated", which is about money.', { wrong: 'dih-PREE-shee-ay-tid' }],
  ['algorithm', 'al|go|rith|m', 'AL-guh-rith-um', '', 'dictionary', CMU, 'word'],
  ['architecture', 'ar|chi|tec|ture', 'AR-kih-tek-cher', '', 'dictionary', CMU, 'word', 'Ch is a k sound.', { wrong: 'AR-chih-tek-cher' }],
  ['asynchronous', 'a|syn|chro|nous', 'ay-SING-kruh-nus', '', 'dictionary', CMU, 'word'],
  ['authentication', 'au|then|ti|ca|tion', 'aw-then-tih-KAY-shun', '', 'dictionary', CMU, 'word'],
  ['infrastructure', 'in|fra|struc|ture', 'in-fruh-STRUK-cher', '', 'dictionary', CMU, 'word', 'CMU puts the main beat on STRUC. Many speakers also lean on IN.'],
  ['integer', 'in|te|ger', 'IN-tuh-jer', '', 'dictionary', CMU, 'word', 'Soft g, as in "gem".', { wrong: 'IN-tuh-gur' }],
  ['parameter', 'pa|ram|e|ter', 'puh-RAM-uh-ter', '', 'dictionary', CMU, 'word', 'Stress RAM, not the first or last syllable.', { wrong: 'PAIR-uh-mee-ter' }],
  ['inference', 'in|fer|ence', 'IN-fer-ens', '', 'dictionary', CMU, 'word', 'Inference stresses IN, but infer stresses FER.', { wrong: 'in-FUR-ens' }],
  ['embedding', 'em|bed|ding', 'em-BED-ing', '', 'dictionary', CMU, 'word'],
  ['generative', 'gen|er|a|tive', 'JEN-er-uh-tiv', '', 'dictionary', CMU, 'word', 'Stress the first syllable. Not gen-er-A-tive.', { wrong: 'jen-er-AY-tiv' }],
  ['retrieval', 're|trie|val', 'rih-TREE-vul', '', 'dictionary', CMU, 'word'],
  ['latency', 'la|ten|cy', 'LAY-ten-see', '', 'dictionary', CMU, 'word', 'Long a, as in "late".'],
  ['heuristic', 'heu|ris|tic', 'hyoo-RIS-tik', '', 'dictionary', CMU, 'word'],
  ['stochastic', 'sto|chas|tic', 'stuh-KAS-tik', '', 'dictionary', CMU, 'word', 'Ch is a k sound.', { wrong: 'stoh-CHAS-tik' }],
  ['deterministic', 'de|ter|min|is|tic', 'dih-tur-mih-NIS-tik', '', 'dictionary', CMU, 'word'],
  ['hallucination', 'hal|lu|ci|na|tion', 'huh-loo-sih-NAY-shun', '', 'dictionary', CMU, 'word'],
  ['orchestration', 'or|ches|tra|tion', 'or-kuh-STRAY-shun', '', 'dictionary', CMU, 'word', 'Ch is a k sound.', { wrong: 'or-ches-TRAY-shun' }],
  ['evaluation', 'e|val|u|a|tion', 'ih-val-yoo-AY-shun', '', 'dictionary', CMU, 'word'],
  ['photography', 'pho|tog|ra|phy', 'fuh-TOG-ruh-fee', '', 'dictionary', CMU, 'word', 'Photo stresses PHO, photography stresses TOG.', { wrong: 'FOH-toh-graf-ee' }],
  ['career', 'ca|reer', 'kuh-REER', '', 'dictionary', CMU, 'word', 'Stress the second syllable. Not CA-reer.', { wrong: 'KAIR-eer' }],
  ['hotel', 'ho|tel', 'hoh-TEL', '', 'dictionary', CMU, 'word', 'Stress the second syllable.', { wrong: 'HOH-tel' }],
  ['engineer', 'en|gi|neer', 'en-juh-NEER', '', 'dictionary', CMU, 'word', 'The beat is on the last syllable.'],
  ['guarantee', 'guar|an|tee', 'gehr-un-TEE', '', 'dictionary', CMU, 'word'],
  ['comfortable', 'com|for|ta|ble', 'KUM-fer-tuh-bul', '', 'dictionary', CMU, 'word', 'Often said in three syllables: KUMF-ter-bul.', { wrong: 'kum-FOR-tuh-bul' }],
  ['interesting', 'in|ter|est|ing', 'IN-trest-ing', '', 'dictionary', CMU, 'word', 'Stress the first syllable. Often three syllables: IN-trest-ing.'],
  ['colleague', 'col|league', 'KOL-eeg', '', 'dictionary', CMU, 'word', 'Two syllables, stress the first.', { wrong: 'kuh-LEEG' }],
  ['contribute', 'con|trib|ute', 'kun-TRIB-yoot', '', 'dictionary', CMU, 'word', 'Stress TRIB, not CON.', { wrong: 'KON-trib-yoot' }],
  ['distribute', 'dis|trib|ute', 'dih-STRIB-yoot', '', 'dictionary', CMU, 'word', 'Stress TRIB, not DIS.', { wrong: 'DIS-trib-yoot' }],
  ['entrepreneur', 'en|tre|pre|neur', 'on-truh-pruh-NUR', '', 'dictionary', CMU, 'word', 'The beat is on the last syllable.'],
  ['academic', 'ac|a|dem|ic', 'ak-uh-DEM-ik', '', 'dictionary', CMU, 'word', 'Academy stresses CAD, academic stresses DEM.', { wrong: 'uh-KAD-uh-mik' }],
  ['demonstrate', 'dem|on|strate', 'DEM-un-strayt', '', 'dictionary', CMU, 'word', 'Stress the first syllable. Not de-MON-strate.', { wrong: 'dih-MON-strayt' }],
  ['specific', 'spe|cif|ic', 'spuh-SIF-ik', '', 'dictionary', CMU, 'word'],
  ['specify', 'spec|i|fy', 'SPES-uh-fy', '', 'dictionary', CMU, 'word', 'Specific stresses CIF, specify stresses SPEC.', { wrong: 'spuh-SIF-eye' }],
  ['paradigm', 'par|a|digm', 'PEHR-uh-dime', '', 'dictionary', CMU, 'word', 'The g is silent. Ends like "dime".', { wrong: 'PAIR-uh-dig-um' }],
  ['schedule', 'sched|ule', 'SKEJ-ool', '', 'dictionary', CMU, 'word', 'SKEJ-ool in the US, SHED-yool in the UK.'],
  ['facade', 'fa|cade', 'fuh-SAHD', '', 'dictionary', CMU, 'word', 'The c is an s sound. Two syllables.', { wrong: 'fuh-KAYD' }],

  // ---- added after build review: common AI and dev words ----
  ['macOS', null, 'mak-oh-ESS', 'ˌmækoʊˈɛs', 'reference', 'https://en.wiktionary.org/wiki/macOS', 'tool', 'Mac, then the letters O S.'],
  ['.NET', null, 'dot-NET', 'ˌdɑtˈnɛt', 'reference', wiki('.NET'), 'tool', 'Said "dot net".'],
  ['C++', null, 'SEE-plus-plus', 'ˈsiːplʌsplʌs', 'reference', wiki('C%2B%2B'), 'tool', 'Said "C plus plus".'],
  ['C#', null, 'see-SHARP', 'ˌsiːˈʃɑːrp', 'reference', wiki('C_Sharp_(programming_language)'), 'tool', 'Said "C sharp", like the musical note.'],
  ['gRPC', null, 'jee-ar-pee-SEE', 'ˌdʒiːˌɑːrˌpiːˈsiː', 'official', 'https://grpc.io/docs/what-is-grpc/faq/', 'tool', 'Four letters: G R P C.'],
  ['PyPI', null, 'pie-pee-EYE', 'ˌpaɪˌpiːˈaɪ', 'official', 'https://pypi.org/help/', 'tool', 'Said "pie pea eye", which keeps it apart from PyPy.'],
  ['agentic', 'a|gen|tic', 'uh-JEN-tik', 'əˈdʒɛntɪk', 'reference', mw('agentic'), 'ai', 'Stress JEN. Agent stresses A, agentic moves it.', { wrong: 'AY-jen-tik' }],
  ['fine-tune', 'fine-|tune', 'fine-TOON', 'ˈfaɪnˈtuːn', 'reference', mw('fine-tune'), 'ai', 'Both parts are strong; the second is a little stronger.', { match: ['finetune'] }],
  ['eval', 'e|val', 'EE-val', 'ˈiːvæl', 'usage', 'https://en.wiktionary.org/wiki/eval', 'ai', 'Short for evaluation. Stress the first syllable: EE-val.'],
  ['tokenize', 'to|ken|ize', 'TOH-kuh-nize', 'ˈtoʊkəˌnaɪz', 'reference', mw('tokenize'), 'ai'],
  ['algorithmic', 'al|go|rith|mic', 'al-guh-RITH-mik', 'ˌælɡəˈrɪðmɪk', 'reference', mw('algorithmic'), 'word', 'Algorithm stresses AL, algorithmic moves the beat to RITH.', { wrong: 'AL-guh-rith-mik' }],
  // ---- added 2026-12-08: names that were unverified, now sourced ----
  ['Microsoft', 'Mi|cro|soft', 'MY-kroh-soft', 'ˈmaɪkroʊˌsɔft', 'reference', wkt('Microsoft'), 'company', 'Stress the first syllable. Soft is lighter.', added()],
  ['Intel', 'In|tel', 'IN-tel', 'ˈɪntɛl', 'reference', wkt('Intel'), 'company', 'The company stresses IN. The slang word intel, as in information, often stresses TEL.', added('in-TEL')],
  ['TypeScript', 'Type|Script', 'TYPE-skript', 'ˈtaɪpskrɪpt', 'reference', wkt('TypeScript'), 'tool', 'Stress TYPE, like JavaScript stresses JA.', added()],
  ['ChatGPT', null, 'chat-jee-pee-TEE', 'ˈtʃætˌdʒiːpiːˈtiː', 'reference', wkt('ChatGPT'), 'ai', 'Chat, then the letters G P T.', added()],
  ['npm', null, 'en-pee-EM', 'ˌɛnpiːˈɛm', 'reference', wkt('npm'), 'tool', 'Said as three letters: N P M.', added()],
  ['CUDA', 'CU|DA', 'KOO-duh', 'ˈkuːdə', 'official', 'https://forums.developer.nvidia.com/t/cuda-2-1-faq-please-read-before-posting/6898', 'ai', 'Said as one word, not as letters. The Nvidia FAQ says koo-duh.', added('see-yoo-dee-AY')],
  ['CuPy', 'Cu|Py', 'KOO-pie', 'ˈkuːpaɪ', 'usage', 'https://github.com/cupy/cupy/issues/6060', 'ai', 'A thread on the CuPy repo says koo-pie, from CUDA plus Python.', added()],
  ['Qwen', null, 'KWEN', 'kwɛn', 'official', 'https://arxiv.org/abs/2309.16609', 'ai', 'The Qwen team gives /kwɛn/ and says it can vary. Some people say chwen, from the Chinese name Qianwen.', added()],
  ['Mistral', 'Mis|tral', 'mees-TRAHL', 'mistʁal', 'usage', wiki('Mistral_AI'), 'ai', 'A French name. French gives the last syllable the beat, and most English speakers copy that. The English word for the wind is MIS-trul.', added()],
  ['iOS', null, 'eye-oh-ESS', 'ˌaɪoʊˈɛs', 'reference', 'https://www.dictionary.com/e/abbreviations-spell-out/', 'tool', 'Three letters: I O S. Apple says it this way.', added('EYE-oss')],

  // ---- added 2026-12-08: tools, platforms, languages ----
  ['Spark', null, 'SPARK', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Rust', null, 'RUST', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Ray', null, 'RAY', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['Helm', null, 'HELM', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Zig', null, 'ZIG', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Bun', null, 'BUN', '', 'dictionary', CMU, 'tool', 'Same as the bread roll.', added()],
  ['Snowflake', 'Snow|flake', 'SNOH-flayk', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Triton', 'Tri|ton', 'TRY-tun', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['Argo', 'Ar|go', 'AR-goh', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Envoy', 'En|voy', 'EN-voy', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Hopper', 'Hop|per', 'HOP-er', '', 'dictionary', CMU, 'ai', 'Nvidia named the GPU after Grace Hopper.', added()],
  ['Blackwell', 'Black|well', 'BLAK-wel', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['Docker', 'Dock|er', 'DOK-er', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Puppet', 'Pup|pet', 'PUP-it', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Vagrant', 'Va|grant', 'VAY-grunt', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Nomad', 'No|mad', 'NOH-mad', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Consul', 'Con|sul', 'KON-sul', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Redux', 'Re|dux', 'REE-duks', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['React', 'Re|act', 'ree-AKT', '', 'dictionary', CMU, 'tool', 'Stress the second syllable, same as the verb.', added()],
  ['Angular', 'An|gu|lar', 'ANG-gyuh-ler', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Ember', 'Em|ber', 'EM-ber', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Flutter', 'Flut|ter', 'FLUT-er', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Ruby', 'Ru|by', 'ROO-bee', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Java', 'Ja|va', 'JAH-vuh', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Julia', 'Ju|lia', 'JOOL-yuh', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['COBOL', 'CO|BOL', 'KOH-bol', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Pascal', 'Pas|cal', 'pa-SKAL', '', 'dictionary', CMU, 'tool', 'CMU stresses the second syllable. PAS-kul is also common in the US.', added()],
  ['PHP', null, 'pee-aych-PEE', '', 'dictionary', CMU, 'tool', 'Three letters.', added()],
  ['Unix', 'U|nix', 'YOO-niks', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Solaris', 'So|lar|is', 'soh-LAIR-is', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Fedora', 'Fe|do|ra', 'fih-DOR-uh', '', 'dictionary', CMU, 'tool', 'Stress the middle, like the hat.', added('FED-er-uh')],
  ['Mercurial', 'Mer|cu|ri|al', 'mer-KYOOR-ee-ul', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Subversion', 'Sub|ver|sion', 'sub-VUR-zhun', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Postman', 'Post|man', 'POHST-mun', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Athena', 'A|the|na', 'uh-THEE-nuh', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Aurora', 'Au|ro|ra', 'uh-ROR-uh', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Dynamo', 'Dy|na|mo', 'DY-nuh-moh', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Cassandra', 'Cas|san|dra', 'kuh-SAN-druh', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Presto', 'Pres|to', 'PRES-toh', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Airflow', 'Air|flow', 'AIR-floh', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Prefect', 'Pre|fect', 'PREE-fekt', '', 'dictionary', CMU, 'tool', 'Not "perfect".', added('PUR-fekt')],
  ['Luigi', 'Lu|i|gi', 'loo-EE-jee', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Celery', 'Cel|er|y', 'SEL-er-ee', '', 'dictionary', CMU, 'tool', 'Same as the vegetable.', added('suh-LAIR-ee')],
  ['Pulsar', 'Pul|sar', 'PUL-sar', '', 'dictionary', CMU, 'tool', undefined, added()],
  ['Ethernet', 'Eth|er|net', 'EE-ther-net', '', 'dictionary', CMU, 'cs', 'Long e at the start, as in "ether".', added('ETH-er-net')],
  ['OCaml', null, 'oh-KAM-ul', 'oʊˈkæməl', 'reference', wiki('OCaml'), 'tool', 'O, then camel.', added()],
  ['Fortran', 'For|tran', 'FOR-tran', 'ˈfɔrtræn', 'reference', wiki('Fortran'), 'tool', undefined, added()],
  ['Godot', 'Go|dot', 'GOD-oh', 'ˈɡɒdoʊ', 'usage', wiki('Godot_(game_engine)'), 'tool', 'GOD-oh and guh-DOH are both used. The t is silent.', added('GOH-dot')],
  ['Gentoo', 'Gen|too', 'JEN-too', 'ˈdʒɛntuː', 'reference', wiki('Gentoo_Linux'), 'tool', 'Soft g, as in "gentle".', added()],
  ['Replit', 'Rep|lit', 'REP-lit', 'ˈrɛplɪt', 'reference', wiki('Replit'), 'ai', 'From REPL, the read eval print loop.', added()],
  ['daemon', 'dae|mon', 'DEE-mun', 'ˈdiːmən', 'usage', wkt('daemon'), 'cs', 'DEE-mun like "demon" is most common. DAY-mun is also heard.', added()],
  ['wiki', 'wi|ki', 'WIK-ee', 'ˈwɪki', 'usage', wkt('wiki'), 'cs', 'WIK-ee is most common. WEE-kee is also heard.', added()],

  // ---- added 2026-12-08: companies ----
  ['Amazon', 'Am|a|zon', 'AM-uh-zon', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Google', 'Goo|gle', 'GOO-gul', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Oracle', 'Or|a|cle', 'OR-uh-kul', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Samsung', 'Sam|sung', 'SAM-sung', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Sony', 'So|ny', 'SOH-nee', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Tesla', 'Tes|la', 'TES-luh', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Netflix', 'Net|flix', 'NET-fliks', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Uber', 'U|ber', 'YOO-ber', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Salesforce', 'Sales|force', 'SAYLZ-fors', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Cisco', 'Cis|co', 'SIS-koh', '', 'dictionary', CMU, 'company', undefined, added()],
  ['LinkedIn', 'Linked|In', 'LINK-din', '', 'dictionary', CMU, 'company', 'Two syllables. The ed is swallowed.', added()],
  ['YouTube', 'You|Tube', 'YOO-toob', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Reddit', 'Red|dit', 'RED-it', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Discord', 'Dis|cord', 'DIS-kord', '', 'dictionary', CMU, 'company', undefined, added()],
  ['PayPal', 'Pay|Pal', 'PAY-pal', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Notion', 'No|tion', 'NOH-shun', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Slack', null, 'SLAK', '', 'dictionary', CMU, 'company', undefined, added()],
  ['Baidu', 'Bai|du', 'BY-doo', 'ˈbaɪduː', 'reference', wiki('Baidu'), 'company', 'Bai rhymes with "buy".', added('bay-DOO')],
  ['Atlassian', 'At|las|si|an', 'at-LAS-ee-un', 'ətˈlæsiən', 'reference', wiki('Atlassian'), 'company', 'From Atlas. Stress LAS.', added('AT-luh-shun')],
  ['Lenovo', 'Le|no|vo', 'luh-NOH-voh', 'ləˈnoʊvoʊ', 'reference', wiki('Lenovo'), 'company', undefined, added()],
  ['Nokia', 'No|ki|a', 'NOH-kee-uh', 'ˈnoʊkiə', 'reference', wiki('Nokia'), 'company', 'Stress the first syllable.', added('noh-KEE-uh')],
  ['Porsche', 'Por|sche', 'POR-shuh', 'ˈpɔːrʃə', 'reference', wiki('Porsche'), 'company', 'Two syllables in German. One syllable, PORSH, is common in the US.', added()],
  ['Temu', 'Te|mu', 'TEM-oo', 'ˈtɛmuː', 'usage', wiki('Temu'), 'company', 'TEM-oo is the company way. TEE-moo is also heard.', added()],
  ['Shein', 'She|in', 'SHEE-in', 'ˈʃiːɪn', 'reference', wiki('Shein'), 'company', 'Two syllables, she plus in.', added('SHEEN')],
  ['Nike', 'Ni|ke', 'NY-kee', 'ˈnaɪki', 'reference', wiki('Nike,_Inc.'), 'company', 'Two syllables. The one syllable NYKE is a well known mistake.', added('NYKE')],
  ['IKEA', 'I|KE|A', 'eye-KEE-uh', 'aɪˈkiːə', 'reference', wiki('IKEA'), 'company', 'Stress KEE in English. Swedish puts it differently.', added()],
  ['Asus', 'A|sus', 'AY-soos', 'ˈeɪsuːs', 'usage', wiki('Asus'), 'company', 'AY-soos, ay-SOOS and ah-SOOS are all heard.', added()],
  ['Acer', 'A|cer', 'AY-ser', 'ˈeɪsər', 'reference', wiki('Acer_Inc.'), 'company', undefined, added('AY-ker')],
  ['Hyundai', 'Hyun|dai', 'HUN-day', 'ˈhʌndeɪ', 'usage', wiki('Hyundai_Motor_Company'), 'company', 'HUN-day in the US, HY-un-dye in the UK.', added()],
  ['Volkswagen', 'Volks|wa|gen', 'FOLKS-vah-gun', 'ˈfɔːlksvɑːɡən', 'usage', wiki('Volkswagen'), 'company', 'FOLKS-vah-gun follows German. VOHKS-wag-un is common in the US.', added()],

  // ---- added 2026-12-08: people and places tech creators name ----
  ['Altman', 'Alt|man', 'AWLT-mun', 'ˈɔːltmən', 'reference', wiki('Sam_Altman'), 'ai', undefined, added()],
  ['Nadella', 'Na|del|la', 'nuh-DEL-uh', 'nəˈdɛlə', 'reference', wiki('Satya_Nadella'), 'company', undefined, added()],
  ['Pichai', 'Pi|chai', 'pih-CHY', 'pɪˈtʃaɪ', 'reference', wiki('Sundar_Pichai'), 'company', 'Chai rhymes with "eye".', added('PITCH-eye')],
  ['Hassabis', 'Has|sa|bis', 'hah-SAH-bis', 'hɑːˈsɑːbɪs', 'reference', wiki('Demis_Hassabis'), 'ai', undefined, added()],
  ['LeCun', 'Le|Cun', 'luh-KUN', 'ləˈkʌn', 'reference', wiki('Yann_LeCun'), 'ai', undefined, added()],
  ['Torvalds', 'Tor|valds', 'TOR-vawldz', 'ˈtɔːrvɔːldz', 'reference', wiki('Linus_Torvalds'), 'tool', undefined, added()],
  ['Gelsinger', 'Gel|sing|er', 'GEL-sing-er', 'ˈɡɛlsɪŋɡɚ', 'reference', wiki('Pat_Gelsinger'), 'company', 'Hard g.', added()],
  ['Zuckerberg', 'Zuck|er|berg', 'ZUK-er-burg', 'ˈzʌkərbɜrɡ', 'reference', wiki('Mark_Zuckerberg'), 'company', undefined, added()],
  ['Bezos', 'Be|zos', 'BAY-zohs', 'ˈbeɪzoʊs', 'reference', wiki('Jeff_Bezos'), 'company', 'Be sounds like "bay".', added('BEE-zohs')],
  ['Elon', 'E|lon', 'EE-lon', 'ˈiːlɒn', 'reference', wiki('Elon_Musk'), 'company', undefined, added('ee-LON')],
  ['Beijing', 'Bei|jing', 'bay-JING', 'beɪˈdʒɪŋ', 'reference', wiki('Beijing'), 'word', 'The j is as in "jeep", not the s in "measure".', added('bay-ZHING')],
  ['Shenzhen', null, 'shun-JUN', 'ˌʃəːnˈtʃən', 'reference', wkt('Shenzhen'), 'word', 'Zh here is close to an English j.', added('shen-ZHEN')],
  ['Hangzhou', null, 'hahng-JOH', 'hɑːŋˈdʒoʊ', 'reference', wiki('Hangzhou'), 'word', 'Home of Alibaba. Zhou sounds like "joe".', added('hang-ZOO')],
  ['Yosemite', 'Yo|se|mi|te', 'yoh-SEM-ih-tee', 'joʊˈsɛmɪti', 'reference', wkt('Yosemite'), 'tool', 'Four syllables, also a macOS name.', added('YOH-suh-mite')],

  // ---- added 2026-12-08: acronyms said as words, and loanwords ----
  ['ASCII', 'AS|CII', 'ASK-ee', 'ˈæski', 'reference', wkt('ASCII'), 'cs', 'Said like "ask E".', added('ay-ess-see-eye-EYE')],
  ['SCSI', null, 'SKUZ-ee', 'ˈskʌzi', 'reference', wkt('SCSI'), 'cs', 'Said "scuzzy".', added()],
  ['WYSIWYG', null, 'WIZ-ee-wig', 'ˈwɪziˌwɪɡ', 'reference', wkt('WYSIWYG'), 'cs', 'What you see is what you get.', added()],
  ['SaaS', null, 'SASS', 'sæs', 'reference', wkt('SaaS'), 'cs', 'One syllable, like "sass".', added('ess-ay-ay-ESS')],
  ['CAPTCHA', 'CAPT|CHA', 'KAP-chuh', 'ˈkæptʃə', 'reference', wkt('CAPTCHA'), 'cs', undefined, added()],
  ['JPEG', 'J|PEG', 'JAY-peg', 'ˈdʒeɪpɛɡ', 'reference', wkt('JPEG'), 'cs', 'The letter J, then "peg".', added()],
  ['GUI', null, 'GOO-ee', 'ˈɡuːi', 'usage', wkt('GUI'), 'cs', 'GOO-ee is common. Saying the letters G U I is also fine.', added()],
  ['SATA', 'SA|TA', 'SAY-tuh', 'ˈseɪtə', 'usage', wkt('SATA'), 'cs', 'SAY-tuh and SAT-uh are both heard.', added()],
  ['URL', null, 'yoo-ar-EL', 'ˌjuːˌɑːrˈɛl', 'usage', wkt('URL'), 'cs', 'Most people say the letters. Some say "earl".', added()],
  ['Unicode', 'U|ni|code', 'YOO-nih-kohd', 'ˈjuːnɪˌkoʊd', 'reference', wkt('Unicode'), 'cs', undefined, added()],
  ['lidar', 'li|dar', 'LY-dar', 'ˈlaɪdɑːr', 'reference', wiki('Lidar'), 'ai', 'Rhymes with "radar".', added('LID-er')],
  ['kanban', 'kan|ban', 'KAHN-bahn', 'ˈkanban', 'reference', wkt('kanban'), 'word', undefined, added()],
  ['emoji', 'e|mo|ji', 'ih-MOH-jee', 'ɪˈmoʊdʒi', 'reference', wkt('emoji'), 'word', 'Stress MO.', added('EM-oh-jee')],
  ['segue', 'seg|ue', 'SEG-way', 'ˈsɛɡweɪ', 'reference', wkt('segue'), 'word', 'Two syllables, same as Segway.', added('SEEG')],
  ['niche', null, 'NITCH', 'nɪtʃ', 'usage', wkt('niche'), 'word', 'NITCH and NEESH are both standard in the US.', added()],
  ['cachet', 'ca|chet', 'ka-SHAY', 'kæˈʃeɪ', 'reference', wkt('cachet'), 'word', 'A different word from cache, which is just KASH.', added('KASH')],
  ['debris', 'de|bris', 'duh-BREE', 'dəˈbriː', 'reference', wkt('debris'), 'word', 'The s is silent. DEB-ree is British.', added('DEB-ris')],

  // ---- added 2026-12-08: everyday tech words people mis-stress ----
  ['development', 'de|vel|op|ment', 'dih-VEL-up-ment', '', 'dictionary', CMU, 'word', 'Same beat as develop: VEL.', added('DEV-el-op-ment')],
  ['developer', 'de|vel|op|er', 'dih-VEL-uh-per', '', 'dictionary', CMU, 'word', undefined, added('DEV-el-oh-per')],
  ['photographer', 'pho|tog|ra|pher', 'fuh-TOG-ruh-fer', '', 'dictionary', CMU, 'word', 'Like photography, the beat is on TOG.', added('FOH-toh-graf-er')],
  ['photograph', 'pho|to|graph', 'FOH-tuh-graf', '', 'dictionary', CMU, 'word', 'Photograph stresses PHO, photographer stresses TOG.', added()],
  ['analytic', 'an|a|lyt|ic', 'an-uh-LIT-ik', '', 'dictionary', CMU, 'word', undefined, added('AN-uh-lit-ik')],
  ['technique', 'tech|nique', 'tek-NEEK', '', 'dictionary', CMU, 'word', 'Stress the second syllable.', added('TEK-nik')],
  ['category', 'cat|e|go|ry', 'KAT-uh-gor-ee', '', 'dictionary', CMU, 'word', undefined, added('kuh-TEG-uh-ree')],
  ['recipe', 'rec|i|pe', 'RES-uh-pee', '', 'dictionary', CMU, 'word', 'Three syllables. The final e is said.', added('ree-SIPE')],
  ['epitome', 'e|pit|o|me', 'ih-PIT-uh-mee', '', 'dictionary', CMU, 'word', 'Four syllables. Saying EP-ih-tome is a known spelling mistake.', added('EP-ih-tohm')],
  ['hyperbole', 'hy|per|bo|le', 'hy-PUR-buh-lee', '', 'dictionary', CMU, 'word', 'Four syllables, stress PER.', added('HY-per-bohl')],
  ['genre', 'gen|re', 'ZHAHN-ruh', '', 'dictionary', CMU, 'word', 'Starts with the s sound in "measure".', added('JEN-er')],
  ['rapport', 'rap|port', 'ra-POR', '', 'dictionary', CMU, 'word', 'The t is silent.', added('ra-PORT')],
  ['mischievous', 'mis|chie|vous', 'MIS-chuh-vus', '', 'dictionary', CMU, 'word', 'Three syllables, stress MIS.', added('mis-CHEE-vee-us')],
  ['gigabyte', 'gi|ga|byte', 'GIG-uh-byte', '', 'dictionary', CMU, 'cs', 'Hard g at the start.', added()],
  ['archive', 'ar|chive', 'AR-kyve', '', 'dictionary', CMU, 'cs', 'Ch is a k sound.', added('AR-cheev')],
  ['preferable', 'pref|er|a|ble', 'PREF-er-uh-bul', '', 'dictionary', CMU, 'word', 'Prefer stresses FER, preferable moves it to PREF.', added('prih-FUR-uh-bul')],
  ['comparable', 'com|pa|ra|ble', 'KOM-per-uh-bul', '', 'dictionary', CMU, 'word', 'Compare stresses PARE, comparable stresses COM.', added('kum-PAIR-uh-bul')],
  ['admirable', 'ad|mi|ra|ble', 'AD-mer-uh-bul', '', 'dictionary', CMU, 'word', 'Admire stresses MIRE, admirable stresses AD.', added('ad-MY-ruh-bul')],
  ['polymorphism', 'pol|y|mor|phis|m', 'pol-ee-MOR-fiz-um', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['abstraction', 'ab|strac|tion', 'ab-STRAK-shun', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['iteration', 'it|er|a|tion', 'it-er-AY-shun', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['recursive', 're|cur|sive', 'rih-KUR-siv', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['concatenate', 'con|cat|e|nate', 'kun-KAT-uh-nayt', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['deprecate', 'dep|re|cate', 'DEP-ruh-kayt', '', 'dictionary', CMU, 'cs', undefined, added('dih-PREE-shee-ayt')],
  ['query', 'que|ry', 'KWEER-ee', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['entropy', 'en|tro|py', 'EN-truh-pee', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['gradient', 'gra|di|ent', 'GRAY-dee-unt', '', 'dictionary', CMU, 'ai', 'Three syllables.', added()],
  ['derivative', 'de|riv|a|tive', 'der-IV-uh-tiv', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['vector', 'vec|tor', 'VEK-ter', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['matrix', 'ma|trix', 'MAY-triks', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['tensor', 'ten|sor', 'TEN-ser', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['regression', 're|gres|sion', 'rih-GRESH-un', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['optimization', 'op|ti|mi|za|tion', 'op-tuh-muh-ZAY-shun', '', 'dictionary', CMU, 'ai', 'Optimize stresses OP, optimization stresses ZA.', added()],
  ['optimize', 'op|ti|mize', 'OP-tuh-myze', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['transformer', 'trans|form|er', 'trans-FOR-mer', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['diffusion', 'dif|fu|sion', 'dih-FYOO-zhun', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['throughput', 'through|put', 'THROO-poot', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['protocol', 'pro|to|col', 'PROH-tuh-kol', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['interface', 'in|ter|face', 'IN-ter-fays', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['initialize', 'i|ni|tial|ize', 'ih-NISH-uh-lyze', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['binary', 'bi|na|ry', 'BY-nuh-ree', '', 'dictionary', CMU, 'cs', 'Long i, as in "bike".', added()],
  ['prototype', 'pro|to|type', 'PROH-tuh-type', '', 'dictionary', CMU, 'word', undefined, added()],
  ['mobile', 'mo|bile', 'MOH-bul', '', 'dictionary', CMU, 'word', 'MOH-bul in the US, MOH-bile in the UK.', added()],
  ['privacy', 'pri|va|cy', 'PRY-vuh-see', '', 'dictionary', CMU, 'word', 'PRY in the US, PRIV in the UK.', added()],
  ['research', 're|search', 'rih-SURCH', '', 'dictionary', CMU, 'word', 'CMU stresses SEARCH. REE-surch is also common in the US.', added()],
  ['resource', 're|source', 'REE-sors', '', 'dictionary', CMU, 'word', undefined, added()],
  ['hypothesis', 'hy|poth|e|sis', 'hy-POTH-uh-sis', '', 'dictionary', CMU, 'word', undefined, added('HY-poh-thee-sis')],
  ['chaos', 'cha|os', 'KAY-os', '', 'dictionary', CMU, 'word', 'Ch is a k sound.', added('CHAY-os')],
  ['ubiquitous', 'u|biq|ui|tous', 'yoo-BIK-wih-tus', '', 'dictionary', CMU, 'word', undefined, added()],
  ['empirical', 'em|pir|i|cal', 'em-PEER-ih-kul', '', 'dictionary', CMU, 'word', undefined, added('EM-pir-ih-kul')],
  ['statistics', 'sta|tis|tics', 'stuh-TIS-tiks', '', 'dictionary', CMU, 'word', undefined, added()],
  ['probability', 'prob|a|bil|i|ty', 'prob-uh-BIL-uh-tee', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['probabilistic', 'prob|a|bil|is|tic', 'prob-uh-bih-LIS-tik', '', 'dictionary', CMU, 'ai', 'The beat moves again, to LIS.', added()],
  ['autonomous', 'au|ton|o|mous', 'aw-TON-uh-mus', '', 'dictionary', CMU, 'ai', undefined, added('AW-toh-noh-mus')],
  ['anomaly', 'a|nom|a|ly', 'uh-NOM-uh-lee', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['anonymous', 'a|non|y|mous', 'uh-NON-uh-mus', '', 'dictionary', CMU, 'word', undefined, added()],
  ['vocabulary', 'vo|cab|u|lar|y', 'voh-KAB-yuh-lair-ee', '', 'dictionary', CMU, 'word', undefined, added()],
  ['pronunciation', 'pro|nun|ci|a|tion', 'pruh-nun-see-AY-shun', '', 'dictionary', CMU, 'word', 'Nun, not noun. Pronounce has the ou, pronunciation does not.', added('pruh-nown-see-AY-shun')],
  ['variable', 'var|i|a|ble', 'VAIR-ee-uh-bul', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['compiler', 'com|pil|er', 'kum-PY-ler', '', 'dictionary', CMU, 'cs', undefined, added('KOM-pih-ler')],
  ['execute', 'ex|e|cute', 'EK-sih-kyoot', '', 'dictionary', CMU, 'cs', 'Execute stresses EX, but executive stresses ZEC.', added()],
  ['semantic', 'se|man|tic', 'sih-MAN-tik', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['integrate', 'in|te|grate', 'IN-tuh-grayt', '', 'dictionary', CMU, 'word', undefined, added('in-TEG-rayt')],
  ['repository', 're|pos|i|tor|y', 'rih-POZ-ih-tor-ee', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['directory', 'di|rec|to|ry', 'der-EK-ter-ee', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['dependency', 'de|pen|den|cy', 'dih-PEN-dun-see', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['efficient', 'ef|fi|cient', 'ih-FISH-unt', '', 'dictionary', CMU, 'word', undefined, added()],
  ['scalability', 'scal|a|bil|i|ty', 'skay-luh-BIL-ih-tee', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['reliability', 're|li|a|bil|i|ty', 'rih-ly-uh-BIL-uh-tee', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['vulnerable', 'vul|ner|a|ble', 'VUL-ner-uh-bul', '', 'dictionary', CMU, 'cs', undefined, added()],
  ['certificate', 'cer|tif|i|cate', 'ser-TIF-ih-kut', '', 'dictionary', CMU, 'cs', 'The noun ends in "kut", not "kate".', added()],
  ['ecosystem', 'e|co|sys|tem', 'EE-koh-sis-tum', '', 'dictionary', CMU, 'word', undefined, added()],
  ['strategic', 'stra|te|gic', 'struh-TEE-jik', '', 'dictionary', CMU, 'word', 'Strategy stresses STRAT, strategic stresses TE.', added('STRAT-uh-jik')],
  ['economic', 'ec|o|nom|ic', 'ek-uh-NOM-ik', '', 'dictionary', CMU, 'word', 'Economy stresses CON, economic stresses NOM.', added()],
  ['exponential', 'ex|po|nen|tial', 'ek-spoh-NEN-shul', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['logarithm', 'log|a|rith|m', 'LOG-uh-rith-um', '', 'dictionary', CMU, 'ai', undefined, added()],
  ['polynomial', 'pol|y|no|mi|al', 'pol-ee-NOH-mee-ul', '', 'dictionary', CMU, 'ai', undefined, added()],
];

export const TERMS: Term[] = ROWS.map(([word, syl, say, ipa, conf, src, cat, note, extra]) => {
  const parts = say.split(/[- ]/).filter(Boolean);
  const stressIdx = parts.findIndex((p) => p === p.toUpperCase() && /[A-Z]/.test(p));
  return {
    word,
    syl: syl ? syl.split('|') : null,
    stress: syl ? stressIdx : -1,
    say,
    ipa,
    conf,
    src,
    cat,
    ...(note ? { note } : {}),
    ...(extra ?? {}),
  };
});

export function slugOf(word: string): string {
  return word
    .toLowerCase()
    .replace(/\+/g, '-plus')
    .replace(/#/g, '-sharp')
    .replace(/^\./, 'dot-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
