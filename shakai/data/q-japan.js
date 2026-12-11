// しゃかいの しま：4年「日本地図を広げて」（東京書籍 4年 P.10〜15）の 問題を つくる
// 47都道府県の 名前・位置・県庁所在地・地方。データは japan.js（先生の「都道府県マスター」から）
import { PREFS, REGIONS } from './japan.js';

const RK = Object.fromEntries(REGIONS);
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- 地図（SVG） ----------
let SVG = '';
/** japan.svg を 読みこむ（島を ひらく ときに 1回） */
export async function loadJapan(base = '') {
  if (SVG) return;
  const r = await fetch(base + 'assets/japan.svg?v=1');
  SVG = await r.text();
}
const ib = [24, 39.9, 300, 202.1]; // 沖縄・奄美の わく
function boxOf(list) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of list) { const b = p.bb; if (!b) continue; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
  return [x0, y0, x1, y1];
}
function fit(b, pad = 0.25) {
  const [x0, y0, x1, y1] = b, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  let W = Math.max(w * (1 + pad), 230), H = Math.max(h * (1 + pad), 190);
  const ar = 800 / 650; if (W / H > ar) H = W / ar; else W = H * ar;
  return [cx - W / 2, cy - H / 2, W, H].map((v) => Math.round(v * 10) / 10);
}
/** 地図の SVG の 文字（vb：見せる はんい、red：赤く ぬる 県の id、dim：うすく する 県 以外） */
export function mapSvg({ vb = [0, 0, 800, 650], red = null, only = null } = {}) {
  let s = SVG.replace(/viewBox="[^"]*"/, `viewBox="${vb.join(' ')}"`);
  // 出典は 見えて いる はんいの 左下に 出す（地図が 見えて いる あいだは つねに 見える）
  s = s.replace(/<text class="lbl" x="10" y="640">/, `<text class="lbl" x="${vb[0] + vb[2] * 0.015}" y="${vb[1] + vb[3] * 0.975}" style="font-size:${(vb[2] / 800 * 12).toFixed(1)}px">`);
  const css = [];
  if (red) css.push(`#p${red}{fill:#e0453a!important;stroke:#e0453a}`);
  if (only) css.push(`.pf:not(${only.map((id) => '#p' + id).join(',')}){fill:#e9e6dc;pointer-events:none}`);
  if (css.length) s = s.replace('</style>', css.join('') + '</style>');
  return s;
}
const regionPrefs = (r) => PREFS.filter((p) => p.region === r || (r === '北海道' && p.region === '東北'));
/** 地方の はんい（北海道は 東北と いっしょに 見せる。沖縄は わくの 中なので 九州は 地図ぜんたい） */
function regionView(r) {
  if (r === '九州') return fit(boxOf(PREFS.filter((p) => p.region === '九州' && p.id !== '47'))); // 沖縄は わくの 中なので のぞく
  return fit(boxOf(regionPrefs(r)));
}

// ---------- ことば（学年で ふりがな） ----------
/** ことばに 読みを つけて おく（{漢字|よみ}）。出す ときに app.js が 学年と ふりがなの 設定で ruby に するか きめる */
export const RW = (word, yomi) => `{${word}|${yomi}}`;
const regName = (R, r) => R(r + '地方', RK[r] + 'ちほう');
const prefName = (R, p) => R(p.name, p.kana);
const capName = (R, p) => R(p.cap, p.capKana);
// 教科書（東京書籍4年）の 7つの 地方の 名前（中国・四国地方を 1つに する）
const reg7Name = (R, r) => (r === '中国' || r === '四国' ? R('中国・四国地方', 'ちゅうごく・しこくちほう') : regName(R, r));
function hint1Ichi(R, p) {
  if (p.region === '中国') return '{中国|ちゅうごく}・{四国地方|しこくちほう}の {中|なか}で、{本州|ほんしゅう}に あるよ。';
  if (p.region === '四国') return '{中国|ちゅうごく}・{四国地方|しこくちほう}の {中|なか}で、{四国|しこく}に あるよ。';
  return `${regName(R, p.region)}に あるよ。`;
}
// 北海道の 県庁所在地の まちがいの 選択肢（北海道の 大きな 市）
const HOKKAIDO_X = [{ id: 'x1', cap: '函館市', capKana: 'はこだてし' }, { id: 'x2', cap: '旭川市', capKana: 'あさひかわし' }];
// 都道府県の 位置の ヒント2（地図で 1つずつ 確かめた 位置。方位は 地図の 上が 北）
const ICHI_H2 = {
  '01': '{日本|にっぽん}の いちばん {北|きた}に ある {大|おお}きな {島|しま}だよ。',
  '02': '{東北地方|とうほくちほう}の いちばん {北|きた}に あるよ。',
  '03': '{東北地方|とうほくちほう}の {北|きた}の ほうの、{太平洋|たいへいよう}がわに あるよ。',
  '04': '{東北地方|とうほくちほう}の {南|みなみ}の ほうの、{太平洋|たいへいよう}がわに あるよ。',
  '05': '{東北地方|とうほくちほう}の {北|きた}の ほうの、{日本海|にほんかい}がわに あるよ。',
  '06': '{東北地方|とうほくちほう}の {南|みなみ}の ほうの、{日本海|にほんかい}がわに あるよ。',
  '07': '{東北地方|とうほくちほう}の いちばん {南|みなみ}に あるよ。',
  '08': '{関東地方|かんとうちほう}の {北東|ほくとう}に あり、{太平洋|たいへいよう}に {面|めん}して いるよ。',
  '09': '{関東地方|かんとうちほう}の {北|きた}の ほうで、{群馬県|ぐんまけん}と {茨城県|いばらきけん}の あいだに あるよ。',
  '10': '{関東地方|かんとうちほう}の {北西|ほくせい}に あり、{海|うみ}に {面|めん}して いないよ。',
  '11': '{関東地方|かんとうちほう}の まん{中|なか}あたりで、{東京都|とうきょうと}の {北|きた}に あるよ。',
  '12': '{関東地方|かんとうちほう}の {東|ひがし}の ほうに あり、{太平洋|たいへいよう}と {東京湾|とうきょうわん}に {面|めん}して いるよ。',
  '13': '{関東地方|かんとうちほう}の {南|みなみ}の ほうで、{埼玉県|さいたまけん}と {神奈川県|かながわけん}の あいだに あるよ。',
  '14': '{関東地方|かんとうちほう}の {南西|なんせい}に あり、{海|うみ}に {面|めん}して いるよ。',
  '15': '{中部地方|ちゅうぶちほう}の {北東|ほくとう}に あり、{日本海|にほんかい}に {面|めん}した {細長|ほそなが}い {県|けん}だよ。',
  '16': '{中部地方|ちゅうぶちほう}の {北|きた}の {日本海|にほんかい}がわで、{新潟県|にいがたけん}と {石川県|いしかわけん}の あいだに あるよ。',
  '17': '{中部地方|ちゅうぶちほう}の {北西|ほくせい}に あり、{日本海|にほんかい}に つき{出|で}た {半島|はんとう}が あるよ。',
  '18': '{中部地方|ちゅうぶちほう}の いちばん {西|にし}に あり、{日本海|にほんかい}に {面|めん}して いるよ。',
  '19': '{中部地方|ちゅうぶちほう}の {東|ひがし}の はしで、{東京都|とうきょうと}の {西|にし}に あるよ。',
  '20': '{中部地方|ちゅうぶちほう}の まん{中|なか}あたりで、{海|うみ}に {面|めん}して いない {大|おお}きな {県|けん}だよ。',
  '21': '{中部地方|ちゅうぶちほう}の {西|にし}がわで、{海|うみ}に {面|めん}して いないよ。',
  '22': '{中部地方|ちゅうぶちほう}の {南東|なんとう}に あり、{太平洋|たいへいよう}に {面|めん}して いるよ。',
  '23': '{中部地方|ちゅうぶちほう}の {南西|なんせい}に あり、{海|うみ}に {面|めん}して いるよ。',
  '24': '{近畿地方|きんきちほう}の {東|ひがし}の ほうに あり、{海|うみ}に {面|めん}して いるよ。',
  '25': '{近畿地方|きんきちほう}の {北東|ほくとう}に あり、{大|おお}きな {湖|みずうみ}が あるよ。',
  '26': '{近畿地方|きんきちほう}の {北|きた}の ほうで、{滋賀県|しがけん}の {西|にし}に あるよ。',
  '27': '{近畿地方|きんきちほう}の {中|なか}で、{奈良県|ならけん}の {西|にし}に あり、{海|うみ}に {面|めん}して いるよ。',
  '28': '{近畿地方|きんきちほう}の いちばん {西|にし}に あり、{日本海|にほんかい}にも {瀬戸内海|せとないかい}にも {面|めん}して いるよ。',
  '29': '{近畿地方|きんきちほう}の まん{中|なか}あたりで、{海|うみ}に {面|めん}して いないよ。',
  '30': '{近畿地方|きんきちほう}の いちばん {南|みなみ}に あるよ。',
  '31': '{中国|ちゅうごく}・{四国地方|しこくちほう}の {本州|ほんしゅう}の {中|なか}で、{日本海|にほんかい}がわの {東|ひがし}の ほうに あるよ。',
  '32': '{中国|ちゅうごく}・{四国地方|しこくちほう}の {本州|ほんしゅう}の {中|なか}で、{日本海|にほんかい}がわの {西|にし}の ほうに あるよ。',
  '33': '{中国|ちゅうごく}・{四国地方|しこくちほう}の {本州|ほんしゅう}の {中|なか}で、{瀬戸内海|せとないかい}がわの {東|ひがし}の ほうに あるよ。',
  '34': '{中国|ちゅうごく}・{四国地方|しこくちほう}の {本州|ほんしゅう}の {中|なか}で、{瀬戸内海|せとないかい}がわの、{岡山県|おかやまけん}と {山口県|やまぐちけん}の あいだに あるよ。',
  '35': '{中国|ちゅうごく}・{四国地方|しこくちほう}の {本州|ほんしゅう}の {中|なか}で、いちばん {西|にし}に あるよ。',
  '36': '{四国|しこく}の {中|なか}で、{東|ひがし}の ほうに あるよ。',
  '37': '{四国|しこく}の {中|なか}で、{北東|ほくとう}の {瀬戸内海|せとないかい}がわに あるよ。',
  '38': '{四国|しこく}の {中|なか}で、{西|にし}の ほうに あるよ。',
  '39': '{四国|しこく}の {中|なか}で、{南|みなみ}の {太平洋|たいへいよう}がわに あるよ。',
  '40': '{九州地方|きゅうしゅうちほう}の {北|きた}の ほうで、{本州|ほんしゅう}に いちばん {近|ちか}いよ。',
  '41': '{九州地方|きゅうしゅうちほう}の {北西|ほくせい}に あり、{福岡県|ふくおかけん}と {長崎県|ながさきけん}の あいだに あるよ。',
  '42': '{九州地方|きゅうしゅうちほう}の {中|なか}で、いちばん {西|にし}の はしに あるよ。',
  '43': '{九州地方|きゅうしゅうちほう}の まん{中|なか}あたりの、{西|にし}がわに あるよ。',
  '44': '{九州地方|きゅうしゅうちほう}の {東|ひがし}がわで、{宮崎県|みやざきけん}の {北|きた}に あるよ。',
  '45': '{九州地方|きゅうしゅうちほう}の {南東|なんとう}に あり、{太平洋|たいへいよう}に {面|めん}して いるよ。',
  '46': '{九州地方|きゅうしゅうちほう}の {南|みなみ}の ほうで、{宮崎県|みやざきけん}の {西|にし}に あるよ。',
  '47': '{九州地方|きゅうしゅうちほう}の いちばん {南西|なんせい}の {島々|しまじま}だよ。{地図|ちず}の {左上|ひだりうえ}の わくの {中|なか}を {見|み}よう。',
};

// 東西南北（地図の 上が 北）
const DY = { 北: 'きた', 南: 'みなみ', 東: 'ひがし', 西: 'にし', 北東: 'ほくとう', 北西: 'ほくせい', 南東: 'なんとう', 南西: 'なんせい' };
const dirR = (d) => `{${d}|${DY[d]}}`;
function dirWord(dx, dy) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (ay > ax * 1.4) return dy < 0 ? '北' : '南';
  if (ax > ay * 1.4) return dx < 0 ? '西' : '東';
  return (dy < 0 ? '北' : '南') + (dx < 0 ? '西' : '東');
}

// ---------- 「都道府県の 名前を 書く」：まちがえやすい 字（先生の 判定 4年 形-01、2026-12-10） ----------
// 子どもが 本当に まちがえる 形（形の にた 字・同じ 読みの 字）。まちがいの 字も 実在の 字。
// 北海道・山口県・香川県は、よく ある まちがいの 形が 決められないので 出さない（id は 欠番に しない。表に 足せば 出る）
const NA_X = {
  '02': ['青林県'], '03': ['岩毛県'], '04': ['宮成県', '宮域県'], '05': ['科田県'], '06': ['山型県'], '07': ['福鳥県', '副島県'],
  '08': ['茨木県', '茨成県'], '09': ['析木県', '杤木県'], '10': ['郡馬県'], '11': ['崎玉県', '埼王県'], '12': ['干葉県'], '13': ['束京都'],
  '14': ['神名川県', '神奈河県'], '15': ['新瀉県'], '16': ['冨山県'], '17': ['右川県'], '18': ['副井県'], '19': ['山利県'],
  '20': ['永野県'], '21': ['岐埠県', '技阜県'], '22': ['静丘県', '清岡県'], '23': ['愛智県'], '24': ['三量県'], '25': ['磁賀県', '滋加県'],
  '26': ['京部府'], '27': ['大坂府'], '28': ['兵車県', '丘庫県'], '29': ['那良県'], '30': ['和可山県'], '31': ['島取県'], '32': ['鳥根県'],
  '33': ['丘山県'], '34': ['広鳥県'], '36': ['徳鳥県', '得島県'], '38': ['愛援県', '愛暖県'], '39': ['高智県'], '40': ['福丘県', '副岡県'],
  '41': ['左賀県', '佐加県'], '42': ['長埼県'], '43': ['態本県', '能本県'], '44': ['太分県'], '45': ['宮埼県'], '46': ['鹿見島県', '鹿児鳥県'],
  '47': ['仲縄県', '沖綱県'],
};
// 気を つける 字（正しい 名前の 中の 字）。表の まちがいの 形から きめた
const NA_K = Object.fromEntries(Object.entries(NA_X).map(([id, ws]) => { const p = PREFS.find((x) => x.id === id);
  return [id, [...new Set(ws.flatMap((w) => [...p.name].filter((c, i) => w.length === p.name.length ? w[i] !== c : !w.includes(c))))]]; }));

// ---------- タグ（チャレンジ ノート） ----------
export const TAGS = {
  'sh.ken.ichi': { label: '都道府県の 位置', ruby: '{都道府県|とどうふけん}の {位置|いち}', grade: 4 },
  'sh.ken.na': { label: '都道府県の 名前', ruby: '{都道府県|とどうふけん}の {名前|なまえ}', grade: 4 },
  'sh.ken.chosho': { label: '県ちょう所ざい地', ruby: '{県庁所在地|けんちょうしょざいち}', grade: 4 },
  'sh.ken.chiho': { label: '7つの 地方', ruby: '7つの {地方|ちほう}', grade: 4 },
};

/**
 * 問題を 1つ つくる。tag：つまずきの 種類、o：{ R（ふりがな）, rnd, avoid:Set（同じ 県を さける）, adv（発展）, form }
 * 東京書籍 4年 P.10〜15 の 都道府県カードと 同じく、名前・位置・県庁所在地・地方を 聞く
 */
export function makeQuestion(tag, o) {
  const { R, rnd } = o;
  // 先生の 判定（2026-12-10）：し4-212（sh4-cho-13 東京都の 都庁所在地を 選ぶ）は けした（欠番）。
  // 「都道府県の 名前を 書く」（sh4-na-*t）は まちがえやすい 字の 表（NA_X）に ある 都道府県だけ
  const skip = (p) => (tag === 'sh.ken.chosho' && !o.adv && p.id === '13') || (tag === 'sh.ken.na' && (o.adv || o.form === 'text') && !NA_X[p.id]);
  const all = PREFS.filter((p) => !skip(p));
  const pool = all.filter((p) => !o.avoid?.has(p.id));
  const p = pick(pool.length ? pool : all, rnd);
  o.avoid?.add(p.id);
  const base = { tag, ref: p.id, retry: false }; // 13-1：覚えて 答える 問題は まちがえたら すぐ 解説と 答え

  if (tag === 'sh.ken.ichi') {
    // 地方を 見せて、その中から タップ（発展：日本ぜんたいから）
    const full = o.adv || p.id === '47';
    const list = full ? PREFS : regionPrefs(p.region).filter((x) => x.id !== '47');
    const vb = full ? [0, 0, 800, 650] : regionView(p.region);
    const rc = boxOf(regionPrefs(p.region)), c = [(rc[0] + rc[2]) / 2, (rc[1] + rc[3]) / 2];
    // 校閲（2026-12-10）：方位を 自動で 計算すると まちがう（沖縄を「九州の 北」など）ので、地図で 確かめた 位置の 手がかりを 県ごとに 書く。
    // 北海道は 地方の 名前が 答えに なるので ヒントなし。中国・四国は 教科書の 7つの 地方に そろえる
    const hints = p.id === '01' ? [] : [hint1Ichi(R, p), ICHI_H2[p.id]].filter(Boolean);
    return { ...base, id: `sh4-ichi-${p.id}${full ? 'f' : ''}`, kind: 'tap', width: 620, retry: true,
      prompt: `${prefName(R, p)}は どこかな？ {地図|ちず}で タップしよう。`,
      svg: mapSvg({ vb }), areas: list.map((x) => ({ ref: '#p' + x.id, label: x.name })), answer: list.indexOf(p), hints,
      expl: `${prefName(R, p)}は、${ICHI_H2[p.id]}` };
  }

  const media = { html: `<div class="sh-map">${mapSvg({ vb: p.id === '47' || o.wide ? [0, 0, 800, 650] : regionView(p.region), red: p.id })}</div>` };

  if (tag === 'sh.ken.na') {
    // 校閲（2026-12-10）：4つの 選択肢が 同じ 地方なので 地方の ヒントは 手がかりに ならない。最初の 字を 教える ヒントは けす → ヒントなし
    const hints = [];
    const expl = `{赤|あか}い ところは ${prefName(R, p)}。${p.id === '01' ? ICHI_H2['01'] : reg7Name(R, p.region) + 'に あるよ。'}`;
    if (o.adv || o.form === 'text') {
      // 先生の 判定（4年 形-01、2026-12-10）：「名前を 書く」は、まちがえやすい 字との 2〜3択で 漢字を 正しく 書けるかを 見る（id は sh4-na-*t の まま）。
      // 読みは どれも 同じ（ふりがなは 正しい 読み）。字の 形だけで 選ぶ。ヒントは 答えを 言うので なし
      const opts = shuffle([p.name, ...NA_X[p.id]], rnd), key = NA_K[p.id];
      return { ...base, id: `sh4-na-${p.id}t`, kind: 'choice', prompt: '{赤|あか}い ところの {都道府県|とどうふけん}の {名前|なまえ}を、{正|ただ}しい {漢字|かんじ}で {書|か}いて いるのは どれかな？',
        media, options: opts.map((w) => R(w, p.kana)), answer: opts.indexOf(p.name), hints: [],
        expl: `{正|ただ}しくは ${prefName(R, p)}。${key.map((c) => `「${R(c, p.parts.find((x) => x[0] === c)[1])}」`).join('')}の {字|じ}の {形|かたち}に {気|き}を つけよう。` };
    }
    // 北海道は 同じ 地方に ほかが ないので、近い 東北の 3県に きめる（校閲 2026-12-10）
    const others = p.id === '01' ? PREFS.filter((x) => ['02', '03', '05'].includes(x.id)) : shuffle(PREFS.filter((x) => x.region === p.region && x.id !== p.id), rnd).slice(0, 3);
    const more = shuffle(PREFS.filter((x) => x.id !== p.id && !others.includes(x)), rnd);
    while (others.length < 3) others.push(more.shift());
    const opts = shuffle([p, ...others], rnd);
    return { ...base, id: `sh4-na-${p.id}`, kind: 'choice', prompt: '{赤|あか}い ところの {都道府県|とどうふけん}は どれかな？', media,
      options: opts.map((x) => prefName(R, x)), answer: opts.indexOf(p), hints, expl };
  }

  if (tag === 'sh.ken.chosho') {
    const same = p.cap.replace(/市$/, '') === p.name.replace(/[県府都道]$/, '') || p.id === '13';
    // 校閲（2026-12-10）：ヒントなし（「同じ／ちがう 名前の 市」は 答えか 手がかりに ならない）、問題文は「都道府県庁所在地」、解説を 1行 出す。
    // 先生の 判定（4年 形-03、2026-12-10）：県名と 同じ 名前の 28問は、問題文から 県名を 外す（地図の 位置から 県を 考え、市を 選ぶ 2だんの 問題）
    const C = same && !o.adv;
    const q = R('都道府県庁所在地', 'とどうふけんちょうしょざいち');
    const hints = [];
    const expl = `${prefName(R, p)}の ${q}は ${capName(R, p)}だよ。`;
    if (o.adv) {
      return { ...base, id: `sh4-cho-${p.id}t`, kind: 'text', prompt: `${prefName(R, p)}の ${q}を {書|か}こう。`, media,
        parts: p.capParts, answer: [capName(R, p), p.cap, p.cap.replace(/市$/, '')], hints, expl };
    }
    // まちがいの 選択肢に「東京」（市が つかない）を 入れない。北海道は 近い 市に きめる
    const okX = (x) => x.id !== p.id && x.id !== '13';
    const others = p.id === '01' ? [...HOKKAIDO_X, PREFS.find((x) => x.id === '02')] : shuffle(PREFS.filter((x) => okX(x) && x.region === p.region), rnd).slice(0, 3);
    const more = shuffle(PREFS.filter((x) => okX(x) && !others.includes(x)), rnd);
    while (others.length < 3) others.push(more.shift());
    const opts = shuffle([p, ...others], rnd);
    const res = { ...base, id: `sh4-cho-${p.id}`, kind: 'choice', prompt: `{赤|あか}い ところは ${prefName(R, p)}。${q}は どこかな？`, media,
      options: opts.map((x) => capName(R, x)), answer: opts.indexOf(p), hints, expl };
    if (C) res.prompt = `{赤|あか}い ところの ${q}は どこかな？`;
    return res;
  }

  if (tag === 'sh.ken.chiho') {
    // 北海道は 1つだけで 答えが 見えるので 出さない（都道府県マスターと 同じ）
    const pool2 = PREFS.filter((x) => x.region !== '北海道' && !o.avoid?.has(x.id + 'r'));
    const q = pick(pool2, rnd); o.avoid?.add(q.id + 'r');
    const md = { html: `<div class="sh-map">${mapSvg({ red: q.id })}</div>` };
    // 教科書（東京書籍4年）の 地方の 分け方は 7つ（中国・四国地方を 1つに する）
    const r7 = (r) => (r === '中国' || r === '四国' ? '中国・四国' : r);
    const opts = [...new Set(REGIONS.map((r) => r7(r[0])))];
    const name7 = (r) => (r === '中国・四国' ? R('中国・四国地方', 'ちゅうごく・しこくちほう') : regName(R, r));
    return { tag, ref: q.id, retry: false, id: `sh4-chiho-${q.id}`, kind: 'choice', prompt: '{赤|あか}く ぬった {都道府県|とどうふけん}は、どの {地方|ちほう}に あるかな？', media: md,
      options: opts.map(name7), answer: opts.indexOf(r7(q.region)), noNumbers: false,
      // 校閲（2026-12-10）：方位の ヒントは まちがいが あったので けし、県名の ヒントだけに する
      hints: [`${prefName(R, q)}だよ。`], expl: `${prefName(R, q)}は ${name7(r7(q.region))}に あるよ。` };
  }
  throw new Error('しらない タグ ' + tag);
}
