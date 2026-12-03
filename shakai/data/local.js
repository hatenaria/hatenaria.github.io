// しゃかいの しま：地域の問題（先生が ホームの 先生用ページで 足す 問題。Island.localQuestions('shakai') で 受け取る）
// 1問の 形は ホームの 返事（2026-12-02）どおり：{ id:'ち4-012', subject, grade, unit, course, type, q, answer, wrong, hint, explain, draft }
// 島では 番号を つけない（GAS が つける）。単元に 結びつかない 問題（unit:'local'）は、学年ごとの「わたしたちの まち」に まとめる（ホーム 0.39.0 の お願い）。
// コースの ID は「単元ID#ち:コース名（ルビを とった 名前）」。
// ホームが まだ 対応して いない あいだは、?beta の ときだけ 下の ためしの データで 画面を 作る。

export const SAMPLE_LOCAL = [
  { id: 'ち4-001', subject: 'shakai', grade: 4, unit: 'shakai.g4.u07', course: 'ためし：ハテナ{村|むら}の {用水|ようすい}', type: 'choice', q: 'ハテナ{村|むら}の {用水路|ようすいろ}は、どこから {水|みず}を {引|ひ}いた？', answer: '{川|かわ}の {上流|じょうりゅう}', wrong: ['{海|うみ}', '{村|むら}の {井戸|いど}', '{雨|あめ}どい'], hint: '{上流|じょうりゅう}は {台地|だいち}より {高|たか}いよ。', explain: '{上流|じょうりゅう}から {水路|すいろ}で {水|みず}を {流|なが}すと、{台地|だいち}まで とどくよ。', draft: false },
  { id: 'ち4-002', subject: 'shakai', grade: 4, unit: 'shakai.g4.u07', course: 'ためし：ハテナ{村|むら}の {用水|ようすい}', type: 'multi', q: '{用水路|ようすいろ}が できて よく なった ことを ぜんぶ えらぼう。', answer: ['{田|た}が {広|ひろ}がった', '{米|こめ}が たくさん とれた'], wrong: ['{村|むら}の {人|ひと}が へった', '{川|かわ}が かれた'], hint: '「{前|まえ}」と「あと」を くらべよう。', explain: '{水|みず}が とどき、{田|た}が {広|ひろ}がって {米|こめ}が たくさん とれるように なったよ。', draft: false },
  { id: 'ち4-003', subject: 'shakai', grade: 4, unit: 'shakai.g4.u07', course: 'ためし：ハテナ{村|むら}の {用水|ようすい}', type: 'order', q: '{用水路|ようすいろ}が できるまでを {順番|じゅんばん}に ならべよう。', answer: ['{水|みず}が {足|た}りず こまる', '{計画|けいかく}を {立|た}てる', '{工事|こうじ}を する', '{田|た}が {広|ひろ}がる'], wrong: [], hint: 'こまりごとから はじまるよ。', explain: 'こまりごと → {計画|けいかく} → {工事|こうじ} → くらしの {変化|へんか} の {順|じゅん}だよ。', draft: false },
  { id: 'ち4-004', subject: 'shakai', grade: 4, unit: 'local', course: 'ためし：わたしたちの {市|し}', type: 'text', q: 'わたしたちの {市|し}の {市役所|しやくしょ}が ある {地区|ちく}の {名前|なまえ}を {書|か}こう。（ためしの {問題|もんだい}。こたえは「みなと」）', answer: ['みなと', 'みなと地区'], wrong: [], hint: 'ためしの {問題|もんだい}だよ。', explain: 'ためしの {問題|もんだい}です。', draft: true },
];

const TYPES = new Set(['choice', 'multi', 'order', 'text']);
const plainName = (s) => String(s).replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
const shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
// 文字で とどいた ときも 「／」で 分ける（order・multi・text の 別解）
const list = (x) => (Array.isArray(x) ? x : x == null || x === '' ? [] : String(x).split(/[／]/)).map((s) => String(s).trim()).filter(Boolean);
const DRAFT = '（じゅんびちゅう）';
/** '{用|よう}{水|すい}{路|ろ}' → [['用','よう'],['水','すい'],['路','ろ']]（ルビの ない 字は その 字だけ）。組が 2つ 未満なら null */
function toParts(s) {
  if (!s) return null;
  const parts = []; const re = /\{([^|{}]+)\|([^{}]+)\}|(.)/gs; let m;
  while ((m = re.exec(s))) { if (m[1]) parts.push([m[1], m[2]]); else if (m[3].trim()) parts.push([m[3], m[3]]); }
  return parts.filter((p) => p[0] !== p[1]).length >= 2 ? parts : null;
}

/** 問題の 形を たしかめる（こわれた 行は 出さない） */
function ok(q) {
  if (!q || typeof q !== 'object' || (q.subject && q.subject !== 'shakai') || !TYPES.has(q.type)) return false;
  if (!q.q || !q.course || !(q.grade >= 3 && q.grade <= 6)) return false;
  const a = list(q.answer), w = list(q.wrong);
  if (!a.length) return false;
  if (q.type === 'choice') return a.length === 1 && w.length >= 1;
  if (q.type === 'multi') return w.length >= 1;
  if (q.type === 'order') return a.length >= 2;
  return true;
}

/** 地域の問題を UNITS（コース）と 問題を つくる もの（GENS の 形）に する */
export function buildLocal(qs, UNITS) {
  const G = { TAGS: {}, Q: {}, makeQuestion, skip: [] }; // skip：形が ちがって 出さなかった 問題の id（?chk で 先生に 見せる）
  if (!Array.isArray(qs)) return G;
  for (let q of qs) {
    if (q && typeof q === 'object') q = { ...q, grade: Number(q.grade) }; // 学年が 文字で とどいても よい
    if (!ok(q)) { G.skip.push(String(q?.id ?? '?')); continue; }
    let u = UNITS.find((x) => x.id === q.unit && x.grade === q.grade);
    if (!u) {
      const gid = `shakai.g${q.grade}.local`;
      u = UNITS.find((x) => x.id === gid);
      if (!u) { u = { id: gid, grade: q.grade, place: 'nohara', strand: 'gendai', name: 'わたしたちの まち', ruby: 'わたしたちの まち', book: '先生が つくった 問題', local: true, courses: [] }; UNITS.push(u); }
    }
    const tag = `local.${u.id}.${plainName(q.course)}`;
    if (!G.TAGS[tag]) {
      G.TAGS[tag] = { label: plainName(q.course), ruby: q.course, grade: q.grade, local: true };
      G.Q[tag] = [];
      u.courses.push({ id: `${u.id}#ち:${plainName(q.course)}`.slice(0, 80), name: plainName(q.course), ruby: q.course, tags: [tag], extra: 'local' });
    }
    G.Q[tag].push(q);
  }
  // 中の 問題が ぜんぶ じゅんびちゅうの コースは、名前にも 印を つける
  for (const u of UNITS) for (const c of u.courses) if (c.extra === 'local' && G.Q[c.tags[0]].every((q) => q.draft)) { c.draft = true; c.ruby = c.ruby + ' ' + DRAFT; }
  return G;

  function makeQuestion(tag, o) {
    const { rnd } = o, L = G.Q[tag]; if (!L) throw new Error('しらない タグ ' + tag);
    const av = L.filter((x) => !o.avoid?.has('L' + x.id)); const q = pick(av.length ? av : L, rnd); o.avoid?.add('L' + q.id);
    const a = list(q.answer), w = list(q.wrong);
    const base = { tag, id: 'local-' + q.id, no: q.id, local: true, retry: true, prompt: (q.draft ? DRAFT + ' ' : '') + q.q, hints: q.hint ? [q.hint] : [], expl: q.explain || '' };
    if (q.type === 'choice') { const op = shuffle([a[0], ...w], rnd); return { ...base, kind: 'choice', options: op, answer: op.indexOf(a[0]) }; }
    if (q.type === 'multi') { const op = shuffle([...a, ...w], rnd); return { ...base, kind: 'multi', options: op, answer: a.map((x) => op.indexOf(x)) }; }
    if (q.type === 'order') return { ...base, kind: 'order', items: a };
    // 正解の ルビから「組」を つくる：{用|よう}{水|すい}{路|ろ} と 1字ずつ ルビが あれば「用水ろ」の ような まぜ書きも 正解（島の 都道府県と 同じ しくみ）
    const parts = toParts(a.find((x) => /\{[^|{}]+\|[^{}]+\}/.test(x)));
    return { ...base, kind: 'text', answer: a, ...(parts ? { parts } : {}) };
  }
}
