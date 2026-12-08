// Curated tech and AI words, written for StressPrompter.
//
// Every entry carries a confidence label and a source link:
//   dictionary  the word is in the CMU dictionary; a unit test checks that the
//               respelling's capitalised part matches CMU's primary stress.
//   official    the project or company says how to say it, at `src`.
//   reference   a reference work with IPA or a respelling, at `src`.
//   usage       speakers differ and no authority exists; `src` documents the variants.
// Entries whose source could not be confirmed are removed, not guessed.
// Nothing here is copied from other pronunciation lists.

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
}

const CMU = 'https://github.com/cmusphinx/cmudict';
const wiki = (t: string) => `https://en.wikipedia.org/wiki/${t}`;
const mw = (t: string) => `https://www.merriam-webster.com/dictionary/${t}`;

type Row = [word: string, syl: string | null, say: string, ipa: string, conf: Confidence, src: string, cat: Category, note?: string, extra?: Partial<Term>];

// syl uses | between syllables; the stressed one is found from the capitals in `say`.
const ROWS: Row[] = [
  // ---- tools, languages, platforms ----
  ['Kubernetes', 'Ku|ber|net|es', 'koo-ber-NET-eez', 'ˌkuːbərˈnɛtiːz', 'reference', wiki('Kubernetes'), 'tool', 'Many people say koo-ber-NET-iss. Either way the stress is on NET.', { ruby: true }],
  ['Nginx', null, 'en-jin-EKS', 'ˌɛndʒɪnˈɛks', 'official', 'https://nginx.org/en/', 'tool', 'Said like "engine x".'],
  ['Vite', null, 'VEET', 'vit', 'official', 'https://vite.dev/guide/', 'tool', 'French for "quick". Rhymes with street, not with bite.'],
  ['Vue', null, 'VYOO', 'vju', 'official', 'https://vuejs.org/guide/introduction.html', 'tool', 'Said exactly like the word "view".'],
  ['Django', null, 'JANG-oh', 'ˈdʒæŋɡoʊ', 'official', 'https://docs.djangoproject.com/en/stable/faq/general/', 'tool', 'The D is silent.'],
  ['Redis', 'Re|dis', 'RED-iss', 'ˈrɛdɪs', 'reference', wiki('Redis'), 'tool', 'Short e, as in "red".'],
  ['MySQL', null, 'my-ess-kyoo-EL', 'ˌmaɪˌɛsˌkjuːˈɛl', 'official', 'https://dev.mysql.com/doc/refman/8.4/en/what-is-mysql.html', 'tool', 'The official way is "My S Q L". "My sequel" is also common.'],
  ['PostgreSQL', null, 'pohst-gres-kyoo-EL', 'ˈpoʊstɡrɛsˌkjuːˈɛl', 'official', 'https://wiki.postgresql.org/wiki/FAQ', 'tool', 'Most people just say Postgres.'],
  ['Postgres', 'Post|gres', 'POHST-gres', 'ˈpoʊstɡrɛs', 'official', 'https://wiki.postgresql.org/wiki/FAQ', 'tool', 'Long o, as in "post".'],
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
  ['Ansible', 'An|si|ble', 'AN-sih-bul', 'ˈænsɪbəl', 'reference', wiki('Ansible_(software)'), 'tool'],
  ['Grafana', 'Gra|fa|na', 'gruh-FAH-nuh', 'ɡrəˈfɑːnə', 'reference', wiki('Grafana'), 'tool'],
  ['Prometheus', 'Pro|me|the|us', 'pruh-MEE-thee-us', 'prəˈmiːθiəs', 'dictionary', CMU, 'tool'],
  ['Terraform', 'Ter|ra|form', 'TEHR-uh-form', 'ˈtɛrəfɔːrm', 'reference', wiki('Terraform_(software)'), 'tool'],
  ['Jenkins', 'Jen|kins', 'JENG-kinz', 'ˈdʒɛŋkɪnz', 'dictionary', CMU, 'tool'],
  ['Maven', 'Ma|ven', 'MAY-vun', 'ˈmeɪvən', 'dictionary', CMU, 'tool'],
  ['Gradle', 'Gra|dle', 'GRAY-dul', 'ˈɡreɪdəl', 'reference', wiki('Gradle'), 'tool'],
  ['Svelte', null, 'SVELT', 'svɛlt', 'dictionary', CMU, 'tool', 'One syllable. Rhymes with "felt".'],
  ['Deno', 'De|no', 'DEE-noh', 'ˈdiːnoʊ', 'dictionary', CMU, 'tool'],
  ['Python', 'Py|thon', 'PIE-thon', 'ˈpaɪθɑn', 'dictionary', CMU, 'tool', 'The th is soft, as in "think", not a t.'],
  ['JavaScript', 'Ja|va|Script', 'JAH-vuh-skript', 'ˈdʒɑvəˌskrɪpt', 'dictionary', CMU, 'tool', 'Stress on JA. The first a is long, as in "father".', { match: ['javascript'] }],
  ['TypeScript', 'Type|Script', 'TIPE-skript', 'ˈtaɪpˌskrɪpt', 'reference', wiki('TypeScript'), 'tool'],
  ['GitHub', 'Git|Hub', 'GIT-hub', 'ˈɡɪthʌb', 'dictionary', CMU, 'tool', 'Hard g, as in "get".'],
  ['GitLab', 'Git|Lab', 'GIT-lab', 'ˈɡɪtlæb', 'reference', wiki('GitLab'), 'tool'],
  ['Android', 'An|droid', 'AN-droyd', 'ˈændrɔɪd', 'dictionary', CMU, 'tool'],
  ['Emacs', 'E|macs', 'EE-maks', 'ˈiːmæks', 'dictionary', CMU, 'tool'],
  ['Clojure', null, 'KLOH-zher', 'ˈkloʊʒər', 'official', 'https://clojure.org/guides/faq', 'tool', 'Said exactly like the word "closure".'],
  ['Scala', 'Sca|la', 'SKAH-luh', 'ˈskɑːlə', 'reference', wiki('Scala_(programming_language)'), 'tool'],
  ['Lua', 'Lu|a', 'LOO-uh', 'ˈluːə', 'reference', wiki('Lua'), 'tool', 'Portuguese for "moon". Two syllables.'],
  ['Kibana', 'Ki|ba|na', 'kih-BAH-nuh', 'kɪˈbɑːnə', 'reference', wiki('Kibana'), 'tool'],
  ['Nagios', 'Na|gi|os', 'NAH-gee-ohs', 'ˈnɑːɡiːoʊs', 'reference', wiki('Nagios'), 'tool'],
  ['etcd', null, 'ET-see-dee', 'ˈɛtsiːdiː', 'official', 'https://etcd.io/docs/v3.5/faq/', 'tool', 'Said "et-see-dee", from the Unix /etc folder plus d for distributed.'],
  ['kubectl', null, 'koob-kun-TROHL', 'ˈkuːbkənˌtroʊl', 'usage', 'https://kubernetes.io/docs/reference/kubectl/', 'tool', 'No official answer. "Cube control", "cube C T L" and "cube cuddle" are all heard at conferences.'],
  ['Ceph', null, 'SEF', 'sɛf', 'reference', wiki('Ceph_(software)'), 'tool'],
  ['Heroku', 'He|ro|ku', 'heh-ROH-koo', 'hɛˈroʊkuː', 'reference', wiki('Heroku'), 'tool'],
  ['Arduino', 'Ar|dui|no', 'ar-DWEE-noh', 'ɑːrˈdwiːnoʊ', 'reference', wiki('Arduino'), 'tool', 'Usually said as three syllables: ar-DWEE-noh.'],
  ['QEMU', null, 'KEE-moo', 'ˈkiːmuː', 'usage', wiki('QEMU'), 'tool', 'Both "kee-moo" and "Q E M U" are common.'],
  ['Qt', null, 'KYOOT', 'kjuːt', 'reference', wiki('Qt_(software)'), 'tool', 'Said like the word "cute".'],
  ['LaTeX', null, 'LAH-tek', 'ˈlɑːtɛk', 'reference', wiki('LaTeX'), 'tool', 'The X is a Greek chi, so it ends in a k sound, not "latex" like gloves.'],
  ['GNOME', null, 'guh-NOHM', 'ɡəˈnoʊm', 'reference', wiki('GNOME'), 'tool', 'The project says guh-NOME. Plain "nome" is also heard.'],
  ['GNU', null, 'GNOO', 'ɡnuː', 'official', 'https://www.gnu.org/gnu/pronunciation.html', 'tool', 'One syllable. Say the hard g, then "noo".'],
  ['GIMP', null, 'GIMP', 'ɡɪmp', 'reference', wiki('GIMP'), 'tool', 'Hard g.'],
  ['Wi-Fi', 'Wi-|Fi', 'WHY-fy', 'ˈwaɪfaɪ', 'reference', wiki('Wi-Fi'), 'tool', undefined, { match: ['wifi'] }],
  ['sudo', null, 'SOO-doo', 'ˈsuːduː', 'usage', wiki('Sudo'), 'cs', 'From "superuser do", so SOO-doo. SOO-doh is also common.'],
  ['Xcode', null, 'EKS-kohd', 'ˈɛkskoʊd', 'reference', wiki('Xcode'), 'tool'],
  ['Vercel', 'Ver|cel', 'ver-SELL', 'vərˈsɛl', 'usage', wiki('Vercel'), 'company', 'Most people, including its founders in talks, stress the second syllable.'],
  ['Supabase', 'Su|pa|base', 'SOO-puh-bays', 'ˈsuːpəbeɪs', 'reference', wiki('Supabase'), 'company'],
  ['Figma', 'Fig|ma', 'FIG-muh', 'ˈfɪɡmə', 'reference', wiki('Figma'), 'company'],
  ['Canva', 'Can|va', 'KAN-vuh', 'ˈkænvə', 'reference', wiki('Canva'), 'company'],
  ['Istio', 'Is|ti|o', 'IST-ee-oh', 'ˈɪstioʊ', 'reference', wiki('Istio'), 'tool'],
  ['OAuth', null, 'OH-awth', 'ˈoʊɔːθ', 'reference', wiki('OAuth'), 'cs', 'Two parts: O, then "auth" with a th as in "think".'],
  ['WebAssembly', 'Web|As|sem|bly', 'web-uh-SEM-blee', 'ˌwɛbəˈsɛmbli', 'reference', wiki('WebAssembly'), 'cs'],
  ['Azure', 'A|zure', 'AZH-er', 'ˈæʒər', 'dictionary', CMU, 'company', 'Stress the first syllable. The z sounds like the s in "measure".'],

  // ---- companies ----
  ['Nvidia', 'N|vid|i|a', 'en-VID-ee-uh', 'ɛnˈvɪdiə', 'reference', wiki('Nvidia'), 'company', 'Starts with "en". The stress is on VID.', { ruby: true }],
  ['Huawei', null, 'HWAH-way', 'ˈhwɑːweɪ', 'reference', wiki('Huawei'), 'company', 'Not "hoo-a-wei". Two syllables.'],
  ['Xiaomi', null, 'SHAO-mee', 'ˈʃaʊmi', 'reference', wiki('Xiaomi'), 'company', 'Xiao sounds like "shao", rhyming with "now".'],
  ['Tencent', 'Ten|cent', 'TEN-sent', 'ˈtɛnsɛnt', 'reference', wiki('Tencent'), 'company'],
  ['Qualcomm', 'Qual|comm', 'KWAHL-kom', 'ˈkwɑlkɑm', 'dictionary', CMU, 'company'],
  ['Intel', 'In|tel', 'IN-tel', 'ˈɪntɛl', 'reference', wiki('Intel'), 'company', 'The company stresses the first syllable.'],
  ['Adobe', 'A|do|be', 'uh-DOH-bee', 'əˈdoʊbi', 'dictionary', CMU, 'company', 'Three syllables. The final e is said.'],
  ['Palantir', 'Pa|lan|tir', 'PAL-un-teer', 'ˈpælənˌtɪər', 'reference', wiki('Palantir_Technologies'), 'company'],
  ['Microsoft', 'Mi|cro|soft', 'MY-kroh-soft', 'ˈmaɪkroʊˌsɔft', 'reference', wiki('Microsoft'), 'company'],
  ['Safari', 'Sa|fa|ri', 'suh-FAR-ee', 'səˈfɑri', 'dictionary', CMU, 'tool'],
  ['ByteDance', 'Byte|Dance', 'BITE-dans', 'ˈbaɪtdæns', 'reference', wiki('ByteDance'), 'company'],
  ['Alibaba', 'A|li|ba|ba', 'AL-ih-bah-buh', 'ˈælɪbɑːbə', 'reference', wiki('Alibaba_Group'), 'company'],
  ['Kaggle', 'Kag|gle', 'KAG-ul', 'ˈkæɡəl', 'reference', wiki('Kaggle'), 'company'],
  ['Cerebras', 'Ce|re|bras', 'suh-REB-rus', 'səˈrɛbrəs', 'reference', wiki('Cerebras'), 'company'],
  ['Cohere', 'Co|here', 'koh-HEER', 'koʊˈhɪər', 'reference', mw('cohere'), 'company', 'Same as the English word "cohere".'],

  // ---- AI ----
  ['Anthropic', 'An|thro|pic', 'an-THROP-ik', 'ænˈθrɑpɪk', 'reference', mw('anthropic'), 'ai', 'Stress on THROP. Th as in "think".'],
  ['OpenAI', null, 'oh-pen-ay-EYE', 'ˌoʊpənˌeɪˈaɪ', 'reference', wiki('OpenAI'), 'ai', 'Open, then the letters A I. The beat lands on the final I.'],
  ['ChatGPT', null, 'chat-jee-pee-TEE', 'ˌtʃætˌdʒiːpiːˈtiː', 'reference', wiki('ChatGPT'), 'ai', 'Chat, then the letters G P T, with the beat on the T.'],
  ['Claude', null, 'KLAWD', 'klɔd', 'dictionary', CMU, 'ai', 'One syllable. Rhymes with "flawed".'],
  ['Gemini', 'Ge|mi|ni', 'JEM-ih-nye', 'ˈdʒɛmɪnaɪ', 'dictionary', CMU, 'ai', 'Soft g as in "gem". Google says JEM-ih-nye; JEM-ih-nee is also heard.'],
  ['Mistral', 'Mis|tral', 'mee-STRAHL', 'miˈstrɑːl', 'reference', wiki('Mistral_AI'), 'ai', 'The French company stresses the end: mee-STRAHL. The English word mistral is MIS-trul.', { ruby: true }],
  ['Llama', 'Lla|ma', 'LAH-muh', 'ˈlɑːmə', 'dictionary', CMU, 'ai', 'The double l is a plain l.'],
  ['Ollama', 'Ol|la|ma', 'oh-LAH-muh', 'oʊˈlɑːmə', 'usage', 'https://github.com/ollama/ollama', 'ai', 'No official answer. Most speakers rhyme it with llama.'],
  ['DeepSeek', 'Deep|Seek', 'DEEP-seek', 'ˈdiːpsiːk', 'reference', wiki('DeepSeek'), 'ai'],
  ['Qwen', null, 'CHWEN', 'tʃwɛn', 'reference', wiki('Qwen'), 'ai', 'From the Chinese name Tongyi Qianwen. Qw is close to "chw".'],
  ['PyTorch', 'Py|Torch', 'PIE-torch', 'ˈpaɪtɔːrtʃ', 'reference', wiki('PyTorch'), 'ai'],
  ['TensorFlow', 'Ten|sor|Flow', 'TEN-ser-floh', 'ˈtɛnsərfloʊ', 'reference', wiki('TensorFlow'), 'ai'],
  ['NumPy', 'Num|Py', 'NUM-pie', 'ˈnʌmpaɪ', 'official', 'https://numpy.org/doc/stable/user/absolute_beginners.html', 'ai', 'Rhymes with "pie", not "pea".'],
  ['SciPy', 'Sci|Py', 'SIGH-pie', 'ˈsaɪpaɪ', 'official', 'https://scipy.org/', 'ai', 'Said "sigh pie".'],
  ['pandas', 'pan|das', 'PAN-duz', 'ˈpændəz', 'dictionary', CMU, 'ai'],
  ['Matplotlib', 'Mat|plot|lib', 'MAT-plot-lib', 'ˈmætplɑtlɪb', 'reference', wiki('Matplotlib'), 'ai'],
  ['Keras', 'Ke|ras', 'KEHR-us', 'ˈkɛrəs', 'reference', wiki('Keras'), 'ai', 'From Greek for "horn". Not "kee-ras".'],
  ['LangChain', 'Lang|Chain', 'LANG-chayn', 'ˈlæŋtʃeɪn', 'reference', wiki('LangChain'), 'ai'],
  ['Pydantic', 'Py|dan|tic', 'pie-DAN-tik', 'paɪˈdæntɪk', 'reference', 'https://docs.pydantic.dev/latest/', 'ai'],
  ['CUDA', null, 'KOO-duh', 'ˈkuːdə', 'reference', wiki('CUDA'), 'ai'],
  ['ONNX', null, 'ON-iks', 'ˈɒnɪks', 'reference', wiki('Open_Neural_Network_Exchange'), 'ai', 'Said like the stone "onyx".'],
  ['LoRA', null, 'LOR-uh', 'ˈlɔːrə', 'usage', wiki('Fine-tuning_(deep_learning)'), 'ai', 'Most researchers say it like the name Laura. Some spell out L O R A.'],
  ['DALL-E', null, 'DAH-lee', 'ˈdɑːli', 'reference', wiki('DALL-E'), 'ai', 'A mix of Dalí and WALL-E. Said like "dolly".'],
  ['Midjourney', 'Mid|jour|ney', 'mid-JUR-nee', 'mɪdˈdʒɜːrni', 'reference', wiki('Midjourney'), 'ai'],
  ['Weaviate', null, 'WEE-vee-ate', 'ˈwiːvieɪt', 'reference', wiki('Weaviate'), 'ai'],
  ['Qdrant', null, 'KWAH-drunt', 'ˈkwɑːdrənt', 'official', 'https://qdrant.tech/documentation/faq/qdrant-fundamentals/', 'ai', 'Said like "quadrant".'],
  ['Groq', null, 'GROK', 'ɡrɑk', 'reference', wiki('Groq'), 'ai'],
  ['Perplexity', 'Per|plex|i|ty', 'per-PLEK-sih-tee', 'pərˈplɛksəti', 'dictionary', CMU, 'ai'],
  ['Copilot', 'Co|pi|lot', 'KOH-pie-lut', 'ˈkoʊpaɪlət', 'dictionary', CMU, 'ai'],
  ['Sora', 'So|ra', 'SOR-uh', 'ˈsɔːrə', 'reference', wiki('Sora_(text-to-video_model)'), 'ai'],

  // ---- CS terms with surprises ----
  ['GIF', null, 'GIF', 'ɡɪf', 'usage', wiki('GIF'), 'cs', 'Hard g as in "gift" is most common. Its creator said "jif". Both are accepted.'],
  ['JSON', null, 'JAY-sun', 'ˈdʒeɪsən', 'reference', wiki('JSON'), 'cs', 'Said like the name Jason.'],
  ['YAML', 'YA|ML', 'YAM-ul', 'ˈjæməl', 'reference', wiki('YAML'), 'cs', 'Rhymes with "camel".'],
  ['Jira', 'Ji|ra', 'JEER-uh', 'ˈdʒɪrə', 'reference', wiki('Jira_(software)'), 'tool'],
  ['regex', 'reg|ex', 'REJ-eks', 'ˈrɛdʒɛks', 'usage', wiki('Regular_expression'), 'cs', 'Soft g, from "regular". REG-eks with a hard g is also heard.'],
  ['tuple', 'tu|ple', 'TOO-pul', 'ˈtuːpəl', 'usage', wiki('Tuple'), 'cs', 'TOO-pul and TUP-ul are both common.'],
  ['char', null, 'CHAR', 'tʃɑːr', 'usage', wiki('Character_(computing)'), 'cs', 'Said "char" as in charcoal, "care" or "car". All are common.'],
  ['cache', null, 'KASH', 'kæʃ', 'dictionary', CMU, 'cs', 'One syllable, same as "cash". Not "catch" and not "ca-shay".'],
  ['queue', null, 'KYOO', 'kju', 'dictionary', CMU, 'cs', 'Same as the letter Q. The ueue is silent.'],
  ['schema', 'sche|ma', 'SKEE-muh', 'ˈskiːmə', 'dictionary', CMU, 'cs', 'Sch is a k sound.'],
  ['suite', null, 'SWEET', 'swit', 'dictionary', CMU, 'cs', 'Same as "sweet". Not "suit".'],
  ['data', 'da|ta', 'DAY-tuh', 'ˈdeɪtə', 'dictionary', CMU, 'cs', 'DAY-tuh is most common in the US. DAT-uh is also fine.'],
  ['router', 'rout|er', 'ROW-ter', 'ˈraʊtər', 'dictionary', CMU, 'cs', 'In US networking, ROW-ter rhymes with "outer". ROO-ter is British.'],
  ['Boolean', 'Boo|le|an', 'BOO-lee-un', 'ˈbuːliən', 'reference', mw('Boolean'), 'cs', 'Named after George Boole. Stress the first syllable.'],
  ['epoch', 'ep|och', 'EP-uk', 'ˈɛpək', 'dictionary', CMU, 'ai', 'EP-uk in the US, EE-pok in the UK.'],
  ['cosine', 'co|sine', 'KOH-sine', 'ˈkoʊsaɪn', 'reference', mw('cosine'), 'ai'],
  ['softmax', 'soft|max', 'SOFT-maks', 'ˈsɔftmæks', 'usage', wiki('Softmax_function'), 'ai'],
  ['Euclidean', 'Eu|clid|e|an', 'yoo-KLID-ee-un', 'juˈklɪdiən', 'reference', mw('Euclidean'), 'ai'],
  ['Gaussian', 'Gauss|i|an', 'GOW-see-un', 'ˈɡaʊsiən', 'dictionary', CMU, 'ai', 'Gauss rhymes with "house".'],
  ['Bayesian', 'Bayes|ian', 'BAY-zhun', 'ˈbeɪʒən', 'dictionary', CMU, 'ai'],
  ['Markov', 'Mar|kov', 'MAR-kof', 'ˈmɑrkɔf', 'dictionary', CMU, 'ai'],
  ['Dijkstra', 'Dijk|stra', 'DIKE-struh', 'ˈdaɪkstrə', 'reference', wiki('Edsger_W._Dijkstra'), 'cs', 'The ij sounds like the i in "bike".'],
  ['Fibonacci', 'Fi|bo|nac|ci', 'fib-uh-NAH-chee', 'ˌfɪbəˈnɑtʃi', 'dictionary', CMU, 'cs'],
  ['Turing', 'Tur|ing', 'TOOR-ing', 'ˈtʊrɪŋ', 'dictionary', CMU, 'cs'],
  ['lambda', 'lamb|da', 'LAM-duh', 'ˈlæmdə', 'dictionary', CMU, 'cs', 'The b is silent.'],

  // ---- everyday tech words people often stress wrong ----
  ['develop', 'de|vel|op', 'dih-VEL-up', '', 'dictionary', CMU, 'word', 'Stress the second syllable. Not DE-ve-lop.'],
  ['component', 'com|po|nent', 'kum-POH-nent', '', 'dictionary', CMU, 'word', 'Stress the middle. Not COM-po-nent.'],
  ['determine', 'de|ter|mine', 'dih-TUR-min', '', 'dictionary', CMU, 'word', 'The ending is "min", not "mine".'],
  ['technology', 'tech|nol|o|gy', 'tek-NOL-uh-jee', '', 'dictionary', CMU, 'word'],
  ['analysis', 'a|nal|y|sis', 'uh-NAL-uh-sis', '', 'dictionary', CMU, 'word', 'Analysis stresses NAL, but analyze stresses AN.'],
  ['analyze', 'an|a|lyze', 'AN-uh-lyze', '', 'dictionary', CMU, 'word'],
  ['analytics', 'an|a|lyt|ics', 'an-uh-LIT-iks', '', 'dictionary', CMU, 'word', 'The stress moves again: an-a-LYT-ics.'],
  ['hierarchy', 'hi|er|ar|chy', 'HY-er-ar-kee', '', 'dictionary', CMU, 'word', 'Stress the first syllable. The ch is a k.'],
  ['deprecated', 'dep|re|cat|ed', 'DEP-ruh-kay-tid', '', 'dictionary', CMU, 'word', 'Not "depreciated", which is about money.'],
  ['algorithm', 'al|go|rith|m', 'AL-guh-rith-um', '', 'dictionary', CMU, 'word'],
  ['architecture', 'ar|chi|tec|ture', 'AR-kih-tek-cher', '', 'dictionary', CMU, 'word', 'Ch is a k sound.'],
  ['asynchronous', 'a|syn|chro|nous', 'ay-SING-kruh-nus', '', 'dictionary', CMU, 'word'],
  ['authentication', 'au|then|ti|ca|tion', 'aw-then-tih-KAY-shun', '', 'dictionary', CMU, 'word'],
  ['infrastructure', 'in|fra|struc|ture', 'in-fruh-STRUK-cher', '', 'dictionary', CMU, 'word', 'CMU puts the main beat on STRUC. Many speakers also lean on IN.'],
  ['integer', 'in|te|ger', 'IN-tuh-jer', '', 'dictionary', CMU, 'word', 'Soft g, as in "gem".'],
  ['parameter', 'pa|ram|e|ter', 'puh-RAM-uh-ter', '', 'dictionary', CMU, 'word', 'Stress RAM, not the first or last syllable.'],
  ['inference', 'in|fer|ence', 'IN-fer-ens', '', 'dictionary', CMU, 'word', 'Inference stresses IN, but infer stresses FER.'],
  ['embedding', 'em|bed|ding', 'em-BED-ing', '', 'dictionary', CMU, 'word'],
  ['generative', 'gen|er|a|tive', 'JEN-er-uh-tiv', '', 'dictionary', CMU, 'word', 'Stress the first syllable. Not gen-er-A-tive.'],
  ['retrieval', 're|trie|val', 'rih-TREE-vul', '', 'dictionary', CMU, 'word'],
  ['latency', 'la|ten|cy', 'LAY-ten-see', '', 'dictionary', CMU, 'word', 'Long a, as in "late".'],
  ['heuristic', 'heu|ris|tic', 'hyoo-RIS-tik', '', 'dictionary', CMU, 'word'],
  ['stochastic', 'sto|chas|tic', 'stuh-KAS-tik', '', 'dictionary', CMU, 'word', 'Ch is a k sound.'],
  ['deterministic', 'de|ter|min|is|tic', 'dih-tur-mih-NIS-tik', '', 'dictionary', CMU, 'word'],
  ['hallucination', 'hal|lu|ci|na|tion', 'huh-loo-sih-NAY-shun', '', 'dictionary', CMU, 'word'],
  ['orchestration', 'or|ches|tra|tion', 'or-kuh-STRAY-shun', '', 'dictionary', CMU, 'word', 'Ch is a k sound.'],
  ['evaluation', 'e|val|u|a|tion', 'ih-val-yoo-AY-shun', '', 'dictionary', CMU, 'word'],
  ['photography', 'pho|tog|ra|phy', 'fuh-TOG-ruh-fee', '', 'dictionary', CMU, 'word', 'Photo stresses PHO, photography stresses TOG.'],
  ['career', 'ca|reer', 'kuh-REER', '', 'dictionary', CMU, 'word', 'Stress the second syllable. Not CA-reer.'],
  ['hotel', 'ho|tel', 'hoh-TEL', '', 'dictionary', CMU, 'word', 'Stress the second syllable.'],
  ['engineer', 'en|gi|neer', 'en-juh-NEER', '', 'dictionary', CMU, 'word', 'The beat is on the last syllable.'],
  ['guarantee', 'guar|an|tee', 'gehr-un-TEE', '', 'dictionary', CMU, 'word'],
  ['comfortable', 'com|for|ta|ble', 'KUM-fer-tuh-bul', '', 'dictionary', CMU, 'word', 'Often said in three syllables: KUMF-ter-bul.'],
  ['interesting', 'in|ter|est|ing', 'IN-trest-ing', '', 'dictionary', CMU, 'word', 'Stress the first syllable. Often three syllables: IN-trest-ing.'],
  ['colleague', 'col|league', 'KOL-eeg', '', 'dictionary', CMU, 'word', 'Two syllables, stress the first.'],
  ['contribute', 'con|trib|ute', 'kun-TRIB-yoot', '', 'dictionary', CMU, 'word', 'Stress TRIB, not CON.'],
  ['distribute', 'dis|trib|ute', 'dih-STRIB-yoot', '', 'dictionary', CMU, 'word', 'Stress TRIB, not DIS.'],
  ['entrepreneur', 'en|tre|pre|neur', 'on-truh-pruh-NUR', '', 'dictionary', CMU, 'word', 'The beat is on the last syllable.'],
  ['academic', 'ac|a|dem|ic', 'ak-uh-DEM-ik', '', 'dictionary', CMU, 'word', 'Academy stresses CAD, academic stresses DEM.'],
  ['demonstrate', 'dem|on|strate', 'DEM-un-strayt', '', 'dictionary', CMU, 'word', 'Stress the first syllable. Not de-MON-strate.'],
  ['specific', 'spe|cif|ic', 'spuh-SIF-ik', '', 'dictionary', CMU, 'word'],
  ['specify', 'spec|i|fy', 'SPES-uh-fy', '', 'dictionary', CMU, 'word', 'Specific stresses CIF, specify stresses SPEC.'],
  ['paradigm', 'par|a|digm', 'PEHR-uh-dime', '', 'dictionary', CMU, 'word', 'The g is silent. Ends like "dime".'],
  ['schedule', 'sched|ule', 'SKEJ-ool', '', 'dictionary', CMU, 'word', 'SKEJ-ool in the US, SHED-yool in the UK.'],
  ['facade', 'fa|cade', 'fuh-SAHD', '', 'dictionary', CMU, 'word', 'The c is an s sound. Two syllables.'],

  // ---- added after build review: common AI and dev words ----
  ['iOS', null, 'eye-oh-ESS', 'ˌaɪoʊˈɛs', 'reference', wiki('IOS'), 'tool', 'Said as three letters, I O S. Not like the Greek island.'],
  ['macOS', null, 'mak-oh-ESS', 'ˌmækoʊˈɛs', 'reference', wiki('MacOS'), 'tool', 'Mac, then the letters O S.'],
  ['Node.js', null, 'nohd-jay-ESS', 'ˌnoʊdˌdʒeɪˈɛs', 'reference', wiki('Node.js'), 'tool', 'Node, then the letters J S.'],
  ['Next.js', null, 'nekst-jay-ESS', 'ˌnɛkstˌdʒeɪˈɛs', 'reference', wiki('Next.js'), 'tool', 'Next, then the letters J S.'],
  ['.NET', null, 'dot-NET', 'ˌdɑtˈnɛt', 'official', 'https://dotnet.microsoft.com/en-us/learn/dotnet/what-is-dotnet', 'tool', 'Said "dot net".'],
  ['C++', null, 'see-plus-PLUS', 'ˌsiːplʌsˈplʌs', 'reference', wiki('C%2B%2B'), 'tool', 'Said "C plus plus".'],
  ['C#', null, 'see-SHARP', 'ˌsiːˈʃɑːrp', 'official', 'https://learn.microsoft.com/en-us/dotnet/csharp/tour-of-csharp/', 'tool', 'Said "C sharp", like the musical note.'],
  ['k8s', null, 'KAYTS', 'keɪts', 'usage', 'https://kubernetes.io/docs/concepts/overview/', 'tool', 'Short for Kubernetes: K, eight letters, s. Many people say "kates", many just say Kubernetes.'],
  ['gRPC', null, 'jee-ar-pee-SEE', 'ˌdʒiːˌɑːrˌpiːˈsiː', 'reference', wiki('GRPC'), 'tool', 'Four letters: G R P C.'],
  ['PyPI', null, 'pie-pee-EYE', 'ˌpaɪˌpiːˈaɪ', 'official', 'https://pypi.org/help/', 'tool', 'Said "pie pea eye", which keeps it apart from PyPy.'],
  ['npm', null, 'en-pee-EM', 'ˌɛnˌpiːˈɛm', 'reference', wiki('Npm'), 'tool', 'Three letters: N P M.'],
  ['MongoDB', null, 'MONG-goh-dee-bee', 'ˈmɑŋɡoʊˌdiːˌbiː', 'reference', wiki('MongoDB'), 'tool', 'Mongo, then the letters D B.'],
  ['GraphQL', null, 'GRAF-kyoo-el', 'ˈɡræfˌkjuːˌɛl', 'reference', wiki('GraphQL'), 'tool', 'Graph, then the letters Q L.'],
  ['agentic', 'a|gen|tic', 'ay-JEN-tik', 'eɪˈdʒɛntɪk', 'reference', mw('agentic'), 'ai', 'Stress JEN. Agent stresses A, agentic moves it.'],
  ['fine-tune', 'fine-|tune', 'fine-TOON', 'ˌfaɪnˈtuːn', 'reference', mw('fine-tune'), 'ai', 'Both parts are strong; the second is a little stronger.', { match: ['finetune'] }],
  ['eval', 'e|val', 'ee-VAL', 'iˈvæl', 'usage', wiki('Eval'), 'ai', 'Short for evaluation. Most people say ee-VAL; some say EE-val.'],
  ['tokenizer', 'to|ken|iz|er', 'TOH-kuh-nye-zer', 'ˈtoʊkəˌnaɪzər', 'reference', mw('tokenize'), 'ai', 'Built on token: stress stays on TO.'],
  ['tokenize', 'to|ken|ize', 'TOH-kuh-nize', 'ˈtoʊkəˌnaɪz', 'reference', mw('tokenize'), 'ai'],
  ['algorithmic', 'al|go|rith|mic', 'al-guh-RITH-mik', 'ˌælɡəˈrɪðmɪk', 'reference', mw('algorithmic'), 'word', 'Algorithm stresses AL, algorithmic moves the beat to RITH.'],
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
