// しゃかいの しま：5年「世界の中の国土」（東京書籍 5年上 P.8〜15）
// ・六つの大陸と三つの海洋（P.8〜9）　・緯度と経度（P.9「ことば」）
// ・日本の東西南北のはし・国土の広がり（P.12〜13）　・日本の領土（P.14〜15）
// 事実は 教科書の 記述に あわせる。領土の 問題は 教科書の 表し方の まま、場所と 名前だけを 聞く。
import { WORLD, LAND, COUNTRIES } from './world-data.js';

const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const FONT = "'Hiragino Maru Gothic ProN','BIZ UDPGothic','Noto Sans JP',sans-serif";

export const TAGS = {
  'sh.tairiku': { label: '六つの 大陸', ruby: '{六|むっ}つの {大陸|たいりく}', grade: 5 },
  'sh.kaiyo': { label: '三つの 海洋', ruby: '{三|みっ}つの {海洋|かいよう}', grade: 5 },
  'sh.ido': { label: '緯度と 経度', ruby: '{緯度|いど}と {経度|けいど}', grade: 5 },
  'sh.nihon.ichi': { label: '日本の 位置と はしの 島', ruby: '{日本|にっぽん}の {位置|いち}と はしの {島|しま}', grade: 5 },
  'sh.ryodo': { label: '日本の 領土', ruby: '{日本|にっぽん}の {領土|りょうど}', grade: 5 },
  'sh.kuni': { label: '世界の 主な 国', ruby: '{世界|せかい}の {主|おも}な {国|くに}', grade: 5 },
};

// ---------- 地図 ----------
const { W, H, C0 } = WORLD;
const SEAM = C0 - 180;
const X = (lon) => (((lon - SEAM) % 360) + 360) % 360 * W / 360;
const Y = (lat) => (90 - lat) * H / 180;
export const CONT = [
  { id: 'eurasia', name: 'ユーラシア大陸', ruby: 'ユーラシア{大陸|たいりく}' },
  { id: 'africa', name: 'アフリカ大陸', ruby: 'アフリカ{大陸|たいりく}' },
  { id: 'namerica', name: '北アメリカ大陸', ruby: '{北|きた}アメリカ{大陸|たいりく}' },
  { id: 'samerica', name: '南アメリカ大陸', ruby: '{南|みなみ}アメリカ{大陸|たいりく}' },
  { id: 'australia', name: 'オーストラリア大陸', ruby: 'オーストラリア{大陸|たいりく}' },
  { id: 'antarctica', name: '南極大陸', ruby: '{南極|なんきょく}{大陸|たいりく}' },
];
// 海洋の 場所（★を おく 所。大西洋は 地図の 左右の はしに 分かれる）
const OCEAN = [
  { id: 'pacific', name: '太平洋', ruby: '{太平洋|たいへいよう}', at: [[-150, 10], [170, -20]] },
  { id: 'atlantic', name: '大西洋', ruby: '{大西洋|たいせいよう}', at: [[-40, 25], [-15, -25]] },
  { id: 'indian', name: 'インド洋', ruby: 'インド{洋|よう}', at: [[75, -20]] },
];
const COL = { eurasia: '#f2a35c', africa: '#9fcf6a', namerica: '#f0a7c8', samerica: '#e8d35a', australia: '#a99be0', antarctica: '#f4e27a', other: '#cfc7b4', japan: '#e0453a' };
/** 世界地図の SVG（hl：色を つける 大陸、tap：タップ用 に 大陸に id、grid：緯線・経線、marks：★） */
export function worldSvg({ color = true, grid = true, marks = [], lines = [], tapIds = false } = {}) {
  let g = `<rect width="${W}" height="${H}" fill="#cfe7f4"/>`;
  if (grid) {
    let gl = '';
    for (let lat = -80; lat <= 80; lat += 20) gl += `M0 ${Y(lat)}H${W}`;
    for (let lon = -180; lon < 180; lon += 20) { const x = X(lon); gl += `M${x.toFixed(1)} 0V${H}`; }
    g += `<path d="${gl}" stroke="#9cc3da" stroke-width="1" fill="none"/>`;
  }
  for (const k of ['other', ...CONT.map((c) => c.id), 'japan']) {
    const id = tapIds && k !== 'other' && k !== 'japan' ? ` id="w-${k}" data-area="${CONT.find((c) => c.id === k).name}"` : '';
    g += `<path${id} d="${LAND[k]}" fill="${color ? COL[k] : '#e9e2cf'}" stroke="#7d7768" stroke-width=".6" fill-rule="evenodd"/>`;
  }
  for (const l of lines) g += l === 'equator' ? `<path d="M0 ${Y(0)}H${W}" stroke="#e0453a" stroke-width="4"/>` : `<path d="M${X(0)} 0V${H}" stroke="#e0453a" stroke-width="4"/>`;
  for (const [lon, lat, t] of marks) g += `<g transform="translate(${X(lon)} ${Y(lat)})"><circle r="17" fill="#fff" stroke="#e0453a" stroke-width="4"/><text y="7" text-anchor="middle" font-size="20" font-weight="700" fill="#e0453a" font-family="${FONT}">${t || '★'}</text></g>`;
  g += `<text x="8" y="${H - 8}" font-size="12" fill="#556" font-family="${FONT}">Natural Earth の データを もとに 作成</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="世界地図">${g}</svg>`;
}
const media = (opt) => ({ html: `<div class="sh-map wide">${worldSvg(opt)}</div>` });

// ---------- 問題 ----------
const DIR = { 北: 'きた', 南: 'みなみ', 東: 'ひがし', 西: 'にし' };
// 日本の 東西南北の はし（教科書 P.12〜13）
const HASHI = [
  { d: '北', name: '択捉島', ruby: '{択捉島|えとろふとう}', pref: '{北海道|ほっかいどう}', ll: '{北緯|ほくい}45{度|ど}33{分|ふん}' },
  { d: '南', name: '沖ノ鳥島', ruby: '{沖ノ鳥島|おきのとりしま}', pref: '{東京都|とうきょうと}', ll: '{北緯|ほくい}20{度|ど}26{分|ふん}' },
  { d: '東', name: '南鳥島', ruby: '{南鳥島|みなみとりしま}', pref: '{東京都|とうきょうと}', ll: '{東経|とうけい}153{度|ど}59{分|ふん}' },
  { d: '西', name: '与那国島', ruby: '{与那国島|よなぐにじま}', pref: '{沖縄県|おきなわけん}', ll: '{東経|とうけい}122{度|ど}56{分|ふん}' },
];

// ---------- 世界の 主な 国（教科書 P.10〜11「世界の 主な 国々と 日本」の 地図に 出る 国） ----------
// where：どこに ある 国か（大陸と 海で 言う。州の 名前は 中学校で 学ぶので 使わない）
export const KUNI = [
  { id: 'CHN', name: '中華人民共和国（中国）', ruby: '{中華人民共和国|ちゅうかじんみんきょうわこく}（{中国|ちゅうごく}）', where: 'ユーラシア{大陸|たいりく}の {東|ひがし}に ある、{日本|にっぽん}の {近|ちか}くの {大|おお}きな {国|くに}' },
  { id: 'KOR', name: '大韓民国（韓国）', ruby: '{大韓民国|だいかんみんこく}（{韓国|かんこく}）', where: 'ユーラシア{大陸|たいりく}の {東|ひがし}の はしに ある、{日本|にっぽん}に いちばん {近|ちか}い {国|くに}の 1つ' },
  { id: 'PRK', name: '朝鮮民主主義人民共和国（北朝鮮）', ruby: '{朝鮮民主主義人民共和国|ちょうせんみんしゅしゅぎじんみんきょうわこく}（{北朝鮮|きたちょうせん}）', where: '{朝鮮半島|ちょうせんはんとう}の {北|きた}に あり、{日本海|にほんかい}を はさんで {日本|にっぽん}の {西|にし}に ある {国|くに}' }, // 校閲 2026-12-09：学習指導要領「近隣の諸国を含めて」
  { id: 'RUS', name: 'ロシア連邦（ロシア）', ruby: 'ロシア{連邦|れんぽう}（ロシア）', where: 'ユーラシア{大陸|たいりく}の {北|きた}に {広|ひろ}がる、{世界|せかい}で いちばん {面積|めんせき}の {大|おお}きな {国|くに}' },
  { id: 'IND', name: 'インド', ruby: 'インド', where: 'ユーラシア{大陸|たいりく}の {南|みなみ}に、{三角|さんかく}の {形|かたち}で つき{出|で}た {国|くに}' },
  { id: 'THA', name: 'タイ', ruby: 'タイ', where: 'ユーラシア{大陸|たいりく}の {南東|なんとう}に ある {国|くに}' },
  { id: 'PHL', name: 'フィリピン', ruby: 'フィリピン', where: '{日本|にっぽん}の {南|みなみ}の {海|うみ}に ある、たくさんの {島|しま}の {国|くに}' },
  { id: 'SAU', name: 'サウジアラビア', ruby: 'サウジアラビア', where: 'ユーラシア{大陸|たいりく}の {西|にし}の ほう、アフリカ{大陸|たいりく}の となりに ある {国|くに}' },
  { id: 'TUR', name: 'トルコ', ruby: 'トルコ', where: 'ユーラシア{大陸|たいりく}の {西|にし}の ほう、{海|うみ}を はさんで エジプトの {北|きた}に ある {国|くに}' },
  { id: 'GBR', name: 'イギリス', ruby: 'イギリス', where: 'ユーラシア{大陸|たいりく}の {西|にし}の {海|うみ}に ある {島国|しまぐに}' },
  { id: 'FRA', name: 'フランス', ruby: 'フランス', where: 'ユーラシア{大陸|たいりく}の {西|にし}の はしに ある {国|くに}' },
  { id: 'DEU', name: 'ドイツ', ruby: 'ドイツ', where: 'ユーラシア{大陸|たいりく}の {西|にし}の ほう、フランスの {東|ひがし}どなりに ある {国|くに}' },
  { id: 'EGY', name: 'エジプト', ruby: 'エジプト', where: 'アフリカ{大陸|たいりく}の {北東|ほくとう}の はしに ある {国|くに}' },
  { id: 'ZAF', name: '南アフリカ共和国', ruby: '{南|みなみ}アフリカ{共和国|きょうわこく}', where: 'ユーラシア{大陸|たいりく}の {南西|なんせい}に ある {大陸|たいりく}の、いちばん {南|みなみ}の はしの {国|くに}' },
  { id: 'USA', name: 'アメリカ合衆国（アメリカ）', ruby: 'アメリカ{合衆国|がっしゅうこく}（アメリカ）', where: '{太平洋|たいへいよう}を はさんで {日本|にっぽん}の {東|ひがし}に あり、カナダの {南|みなみ}どなりに ある {国|くに}' },
  { id: 'CAN', name: 'カナダ', ruby: 'カナダ', where: '{北|きた}アメリカ{大陸|たいりく}の {北|きた}に {広|ひろ}がる {国|くに}' },
  { id: 'BRA', name: 'ブラジル', ruby: 'ブラジル', where: '{南|みなみ}アメリカ{大陸|たいりく}で いちばん {大|おお}きな {国|くに}' },
  { id: 'AUS', name: 'オーストラリア', ruby: 'オーストラリア', where: '{日本|にっぽん}の {南|みなみ}、{赤道|せきどう}より {南|みなみ}に ある、{大陸|たいりく}が まるごと 1つに なった {国|くに}' },
  { id: 'NZL', name: 'ニュージーランド', ruby: 'ニュージーランド', where: 'オーストラリア{大陸|たいりく}の {南東|なんとう}の {海|うみ}に ある {島国|しまぐに}' },
];
const kc = (k) => COUNTRIES[k.id];
const dist = (a, b) => Math.hypot(kc(a).c[0] - kc(b).c[0], kc(a).c[1] - kc(b).c[1]);
/** 国の 地図。vb：見る はんい、red：赤く する 国、tap：タップ できる 国 */
function kuniSvg({ vb, red = null, tap = [] }) {
  const sw = vb[2] / 500; // 線の 太さを 見る はんいに あわせる
  // 日本は 赤く しない（「赤い 国は？」と まぎれないように）。少し こい 色で 見分けられる ように する
  let g = `<rect x="-50" y="-50" width="${W + 100}" height="${H + 100}" fill="#cfe7f4"/>`;
  for (const k of ['other', ...CONT.map((c) => c.id), 'japan']) g += `<path d="${LAND[k]}" fill="${k === 'japan' ? '#c9c1aa' : '#e2dccb'}" stroke="#9a937f" stroke-width="${sw * 0.8}" fill-rule="evenodd"/>`;
  for (const k of KUNI) {
    const c = kc(k), isTap = tap.includes(k), isRed = red === k;
    if (!isTap && !isRed) continue;
    const small = c.area < 140;
    const ring = small ? `<circle cx="${c.c[0]}" cy="${c.c[1]}" r="${sw * 14}" fill="${isRed ? 'rgba(224,69,58,.18)' : 'rgba(255,255,255,.01)'}" stroke="${isRed ? '#e0453a' : '#8a6f2a'}" stroke-width="${sw * 1.6}" stroke-dasharray="${isRed ? '' : sw * 4}"/>` : '';
    const body = `<path d="${c.d}" fill="${isRed ? '#e0453a' : '#f6d77a'}" stroke="#6d5a2a" stroke-width="${sw * 1.1}" fill-rule="evenodd"/>${ring}`;
    g += isTap ? `<g id="k-${k.id}" data-area="${k.name}">${body}</g>` : body;
  }
  g += `<text x="${vb[0] + vb[2] * 0.012}" y="${vb[1] + vb[3] * 0.97}" font-size="${sw * 12}" fill="#556" font-family="${FONT}">Natural Earth の データを もとに 作成</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map((v) => v.toFixed(1)).join(' ')}" role="img" aria-label="世界地図">${g}</svg>`;
}
/** 国の まわりを 見る はんい（よこ：たて＝2：1） */
function viewAround(k, minW) {
  const [x1, y1, x2, y2] = kc(k).bb;
  let w = Math.max(minW, (x2 - x1) * 2.2, (y2 - y1) * 4.4); w = Math.min(w, W);
  const h = w / 2, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  return [Math.min(Math.max(cx - w / 2, 0), W - w), Math.min(Math.max(cy - h / 2, 0), H - h), w, h];
}
const inView = (k, vb) => { const [x, y] = kc(k).c; return x > vb[0] + 4 && x < vb[0] + vb[2] - 4 && y > vb[1] + 4 && y < vb[1] + vb[3] - 4; };

/** 問題を 1つ つくる（o：{ rnd, avoid, adv }） */
export function makeQuestion(tag, o) {
  const { rnd } = o;
  if (tag === 'sh.tairiku') {
    const avail = CONT.filter((c) => !o.avoid?.has(c.id));
    const c = pick(avail.length ? avail : CONT, rnd); o.avoid?.add(c.id);
    if (o.adv || rnd() < 0.55) {
      return { tag, id: `sh5-tai-${c.id}-t`, kind: 'tap', width: 760, retry: true,
        prompt: `${c.ruby}は どこかな？ {地図|ちず}で タップしよう。`, svg: worldSvg({ color: false, tapIds: true }),
        areas: CONT.map((x) => ({ ref: '#w-' + x.id, label: x.name })), answer: CONT.indexOf(c),
        hints: [hintCont(c)], expl: `${c.ruby}だね。${hintCont(c)}` };
    }
    const lab = { eurasia: [80, 50], africa: [20, 5], namerica: [-100, 45], samerica: [-60, -15], australia: [134, -25], antarctica: [80, -78] }[c.id];
    const opts = shuffle([c, ...shuffle(CONT.filter((x) => x !== c), rnd).slice(0, 3)], rnd);
    return { tag, id: `sh5-tai-${c.id}-c`, kind: 'choice', retry: false, prompt: '★の {大陸|たいりく}の {名前|なまえ}は？',
      media: media({ marks: [[...lab]] }), options: opts.map((x) => x.ruby), answer: opts.indexOf(c), hints: [hintCont(c)], expl: `★は ${c.ruby}。${hintCont(c)}` };
  }
  if (tag === 'sh.kaiyo') {
    const avail = OCEAN.filter((c) => !o.avoid?.has(c.id));
    const oc = pick(avail.length ? avail : OCEAN, rnd); o.avoid?.add(oc.id);
    const at = pick(oc.at, rnd);
    return { tag, id: `sh5-kai-${oc.id}`, kind: 'choice', retry: false, prompt: '★の {海洋|かいよう}の {名前|なまえ}は？',
      media: media({ marks: [at] }), options: OCEAN.map((x) => x.ruby), answer: OCEAN.indexOf(oc),
      hints: [{ pacific: '{日本|にっぽん}の {東|ひがし}に {広|ひろ}がる、いちばん {大|おお}きな {海洋|かいよう}だよ。', atlantic: 'ヨーロッパ・アフリカと {南北|なんぼく}アメリカの あいだに ある {海洋|かいよう}だよ。', indian: 'アフリカと オーストラリアの あいだ、ユーラシア{大陸|たいりく}の {南|みなみ}の {海洋|かいよう}だよ。' }[oc.id]],
      expl: oc.id === 'pacific' ? '{太平洋|たいへいよう}は いちばん {大|おお}きな {海洋|かいよう}。{日本|にっぽん}の {東|ひがし}に あるよ。'
        : oc.id === 'atlantic' ? '{大西洋|たいせいよう}は、ヨーロッパ・アフリカと {南北|なんぼく}アメリカの あいだに あるよ。この {地図|ちず}では {左右|さゆう}の はしに {分|わ}かれて いるね。'
          : 'インド{洋|よう}は、アフリカと オーストラリアの あいだ、ユーラシア{大陸|たいりく}の {南|みなみ}に あるよ。' };
  }
  if (tag === 'sh.ido') {
    const items = [
      () => ({ id: 'sh5-ido-sekido', prompt: '{赤|あか}い {線|せん}は {何|なに}かな？', media: media({ color: true, lines: ['equator'] }), options: ['{赤道|せきどう}', '{経度|けいど}0{度|ど}の {線|せん}', '{北緯|ほくい}30{度|ど}の {線|せん}'], answer: 0, h: '',
        expl: '{緯度|いど} 0{度|ど}の {線|せん}を {赤道|せきどう}と いうよ。{赤道|せきどう}より {北|きた}が {北緯|ほくい}、{南|みなみ}が {南緯|なんい}。' }),
      () => ({ id: 'sh5-ido-honsho', prompt: '{赤|あか}い {線|せん}は、{経度|けいど}が {何度|なんど}の {線|せん}かな？', media: media({ color: true, lines: ['meridian'] }), options: ['0{度|ど}', '90{度|ど}', '180{度|ど}', '45{度|ど}'], answer: 0, h: '',
        expl: 'イギリスの {旧|きゅう}グリニッジ{天文台|てんもんだい}を {通|とお}る {線|せん}が {経度|けいど} 0{度|ど}。そこから {東|ひがし}が {東経|とうけい}、{西|にし}が {西経|せいけい}だよ。' }),
      () => ({ id: 'sh5-ido-kita90', prompt: '{北極|ほっきょく}の {緯度|いど}は？', options: ['{北緯|ほくい}90{度|ど}', '{北緯|ほくい}180{度|ど}', '{東経|とうけい}90{度|ど}', '{北緯|ほくい}0{度|ど}'], answer: 0, h: '{赤道|せきどう}から {北極|ほっきょく}までは、{地球|ちきゅう}を たてに 4{分|ぶん}の1{周|しゅう} した ところだよ。',
        expl: '{緯度|いど}は {赤道|せきどう}を 0{度|ど}に して、{南北|なんぼく}を それぞれ 90{度|ど}まで {分|わ}けて いるよ。' }),
      () => ({ id: 'sh5-ido-keido180', prompt: '{経度|けいど}は、0{度|ど}から {東西|とうざい}に それぞれ {何度|なんど}まで あるかな？', options: ['180{度|ど}', '90{度|ど}', '360{度|ど}', '100{度|ど}'], answer: 0, h: '{地球|ちきゅう}1{周|しゅう}を、{東|ひがし}と {西|にし}に {半分|はんぶん}ずつ {分|わ}けて いるよ。',
        expl: '{経度|けいど}は 0{度|ど}の {線|せん}から {東|ひがし}と {西|にし}に、それぞれ 180{度|ど}まで {分|わ}けて いるよ。' }),
      () => ({ id: 'sh5-ido-nihon', prompt: '{日本|にっぽん}の {位置|いち}を {表|あらわ}す ことばの {組|く}み{合|あ}わせは どれかな？', media: media({ marks: [[138, 36, '日']] }), options: ['{北緯|ほくい}と {東経|とうけい}', '{北緯|ほくい}と {西経|せいけい}', '{南緯|なんい}と {東経|とうけい}', '{南緯|なんい}と {西経|せいけい}'], answer: 0, h: '{日本|にっぽん}は、{赤道|せきどう}と {経度|けいど}0{度|ど}の {線|せん}から {見|み}て、どちらに あるかな。',
        expl: '{日本|にっぽん}は {赤道|せきどう}より {北|きた}（{北半球|きたはんきゅう}）、{経度|けいど}0{度|ど}より {東|ひがし}に あるので、{北緯|ほくい}と {東経|とうけい}で {表|あらわ}すよ。' }),
      () => ({ id: 'sh5-ido-tate', prompt: '{地図|ちず}や {地球儀|ちきゅうぎ}の {横|よこ}に {引|ひ}いた {線|せん}を {何|なん}と いうかな？', options: ['{緯線|いせん}', '{経線|けいせん}', '{国境|こっきょう}'], answer: 0, h: '{赤道|せきどう}も {横|よこ}の {線|せん}の 1つ。{赤道|せきどう}は {緯度|いど}0{度|ど}の {線|せん}だよ。',
        expl: '{横|よこ}の {線|せん}が {緯線|いせん}（{緯度|いど}を {表|あらわ}す）、たての {線|せん}が {経線|けいせん}（{経度|けいど}を {表|あらわ}す）だよ。' }),
    ];
    const pool = items.map((f, i) => i).filter((i) => !o.avoid?.has('ido' + i));
    const i = pick(pool.length ? pool : items.map((f, k) => k), rnd); o.avoid?.add('ido' + i);
    const q = items[i]();
    const { h, ...q2 } = q;
    return { tag, kind: 'choice', retry: false, shuffle: true, hints: h ? [h] : [], ...q2 };
  }
  if (tag === 'sh.nihon.ichi') {
    const items = [
      () => { const h = pick(HASHI, rnd); const opts = shuffle(HASHI, rnd);
        return { id: `sh5-hashi-${h.d}`, prompt: `{日本|にっぽん}の {${h.d}|${DIR[h.d]}}の はしの {島|しま}は どれかな？`, options: opts.map((x) => x.ruby), answer: opts.indexOf(h),
          expl: `{${h.d}|${DIR[h.d]}}の はしは ${h.ruby}（${h.pref}）。${h.ll}だよ。` }; },
      // sh5-hashi-r-（し5-022〜025）は 校閲で けした（欠番。残す方は sh5-hashi-）
      () => ({ id: 'sh5-ichi-eurasia', prompt: '{日本|にっぽん}は、ユーラシア{大陸|たいりく}の どちらに あるかな？', media: media({ marks: [[138, 36, '日']] }), options: ['{東|ひがし}', '{西|にし}', '{南|みなみ}', '{北|きた}'], answer: 0,
        expl: '{日本|にっぽん}は ユーラシア{大陸|たいりく}の {東|ひがし}、{太平洋|たいへいよう}の {西|にし}に あるよ。' }),
      () => ({ id: 'sh5-ichi-pacific', prompt: '{日本|にっぽん}は、{太平洋|たいへいよう}の どちらに あるかな？', media: media({ marks: [[138, 36, '日']] }), options: ['{西|にし}', '{東|ひがし}', '{南|みなみ}', '{北|きた}'], answer: 0,
        expl: '{日本|にっぽん}は ユーラシア{大陸|たいりく}の {東|ひがし}、{太平洋|たいへいよう}の {西|にし}に あるよ。' }),
      () => ({ id: 'sh5-shima4', prompt: '{日本|にっぽん}の {国土|こくど}を つくる {大|おお}きな 4つの {島|しま}に {入|はい}らない ものは どれかな？', options: ['{沖縄島|おきなわじま}', '{北海道|ほっかいどう}', '{本州|ほんしゅう}', '{九州|きゅうしゅう}'], answer: 0, shuffle: true,
        expl: '{大|おお}きな 4つの {島|しま}は、{北海道|ほっかいどう}・{本州|ほんしゅう}・{四国|しこく}・{九州|きゅうしゅう}。そのほか たくさんの {島|しま}が あるよ。' }),
      () => ({ id: 'sh5-shimakazu', prompt: '{日本|にっぽん}には、{島|しま}が いくつ ぐらい あるかな？', options: ['14000{以上|いじょう}', 'およそ 400', 'およそ 1400', '4つだけ'], answer: 0, shuffle: true,
        expl: '{日本|にっぽん}は、14000{以上|いじょう}の {島|しま}から なる {国|くに}だよ（2023{年|ねん}に {国土地理院|こくどちりいん}が {数|かぞ}え{直|なお}した {数|かず}）。' }),
    ];
    const pool = items.map((f, i) => i).filter((i) => !o.avoid?.has('ni' + i));
    const i = pick(pool.length ? pool : items.map((f, k) => k), rnd); o.avoid?.add('ni' + i);
    return { tag, kind: 'choice', retry: false, shuffle: true, hints: ['{教科書|きょうかしょ}の {日本|にっぽん}の {地図|ちず}を {思|おも}い{出|だ}そう。'], ...items[i]() };
  }
  if (tag === 'sh.ryodo') {
    const items = [
      () => ({ id: 'sh5-ryo-hoppo', kind: 'multi', prompt: '{北方領土|ほっぽうりょうど}を つくる {島|しま}を ぜんぶ えらぼう。',
        options: ['{択捉島|えとろふとう}', '{国後島|くなしりとう}', '{色丹島|しこたんとう}', '{歯舞群島|はぼまいぐんとう}', '{竹島|たけしま}', '{与那国島|よなぐにじま}'], answer: [0, 1, 2, 3], shuffle: true, hints: ['{北海道|ほっかいどう}の {北東|ほくとう}に つづく 4つの {島々|しまじま}だよ。'],
        expl: '{北方領土|ほっぽうりょうど}は、{北海道|ほっかいどう}の {北東|ほくとう}に つづく {歯舞群島|はぼまいぐんとう}・{色丹島|しこたんとう}・{国後島|くなしりとう}・{択捉島|えとろふとう}だよ。' }),
      () => ({ id: 'sh5-ryo-takeshima', kind: 'choice', prompt: '{竹島|たけしま}は、どの {県|けん}に ふくまれるかな？', options: ['{島根県|しまねけん}', '{鳥取県|とっとりけん}', '{長崎県|ながさきけん}', '{沖縄県|おきなわけん}'], answer: 0, shuffle: true, hints: ['{日本海|にほんかい}に ある {島|しま}だよ。'],
        expl: '{竹島|たけしま}は {日本海|にほんかい}に ある {島|しま}で、{島根県|しまねけん}に ふくまれるよ。' }),
      () => ({ id: 'sh5-ryo-senkaku', kind: 'choice', prompt: '{尖閣諸島|せんかくしょとう}は、どの {県|けん}に ふくまれるかな？', options: ['{沖縄県|おきなわけん}', '{鹿児島県|かごしまけん}', '{島根県|しまねけん}', '{東京都|とうきょうと}'], answer: 0, shuffle: true, hints: ['{台湾|たいわん}に {近|ちか}い、{東|ひがし}シナ{海|かい}の {島々|しまじま}だよ。'],
        expl: '{尖閣諸島|せんかくしょとう}は {東|ひがし}シナ{海|かい}に ある {島々|しまじま}で、{沖縄県|おきなわけん}に ふくまれるよ。' }),
      () => ({ id: 'sh5-ryo-ryokai', kind: 'choice', prompt: '{領土|りょうど}の {海岸|かいがん}から 12{海里|かいり}（{約|やく}22km）までの {海|うみ}を {何|なん}と いうかな？', options: ['{領海|りょうかい}', '{排他的経済水域|はいたてきけいざいすいいき}', '{領空|りょうくう}'], answer: 0, shuffle: true,
        expl: '{領土|りょうど}から 12{海里|かいり}までの {海|うみ}を {領海|りょうかい}、{領土|りょうど}と {領海|りょうかい}の {上空|じょうくう}を {領空|りょうくう}と いうよ。' }),
      () => ({ id: 'sh5-ryo-eez', kind: 'choice', prompt: '{自国|じこく}の {沿岸|えんがん}から 200{海里|かいり}までの、{天然資源|てんねんしげん}を {開発|かいはつ}する {権利|けんり}が {認|みと}められた {海|うみ}を {何|なん}と いうかな？', options: ['{排他的経済水域|はいたてきけいざいすいいき}', '{領海|りょうかい}', '{領空|りょうくう}'], answer: 0, shuffle: true,
        expl: '200{海里|かいり}（{約|やく}370km）までの {海|うみ}を {排他的経済水域|はいたてきけいざいすいいき}と いうよ。' }),
    ];
    const pool = items.map((f, i) => i).filter((i) => !o.avoid?.has('ry' + i));
    const i = pick(pool.length ? pool : items.map((f, k) => k), rnd); o.avoid?.add('ry' + i);
    return { tag, retry: false, hints: [], ...items[i]() };
  }
  if (tag === 'sh.kuni') {
    const avail = KUNI.filter((k) => !o.avoid?.has(k.id));
    const k = pick(avail.length ? avail : KUNI, rnd); o.avoid?.add(k.id);
    return kuniQ(k, o, tag, 'sh5-kuni-', KUNI);
  }
  throw new Error('しらない タグ ' + tag);
}
function hintCont(c) {
  return {
    eurasia: 'いちばん {大|おお}きな {大陸|たいりく}。{日本|にっぽん}の すぐ {西|にし}に あるよ。',
    africa: 'ユーラシア{大陸|たいりく}の {南西|なんせい}、{赤道|せきどう}を はさんで {南北|なんぼく}に {広|ひろ}がって いるよ。',
    namerica: '{太平洋|たいへいよう}を はさんで {日本|にっぽん}の {東|ひがし}、{北|きた}の ほうに あるよ。',
    samerica: '{北|きた}アメリカ{大陸|たいりく}の {南|みなみ}に つながって いるよ。',
    australia: '{日本|にっぽん}の {南|みなみ}、{赤道|せきどう}より {南|みなみ}に ある {大陸|たいりく}だよ。',
    antarctica: '{地図|ちず}の いちばん {下|した}に ある、{氷|こおり}に おおわれた {大陸|たいりく}だよ。',
  }[c.id];
}

/** 国の 位置の 問題（5年「世界の 主な 国」と 6年「日本と つながりの 深い 国々」で つかう）。pool：まぜる 国 */
export function kuniQ(k, o, tag, idp, pool) {
  const rnd = o.rnd;
    const hints = [`${k.where}だよ。`];
    const expl = `${k.ruby}だね。${k.where}だよ。`;
    if (o.adv || rnd() < 0.5) {
      // 地図で タップ（まわりの 国も えらべる）
      const vb = viewAround(k, o.adv ? 520 : 380);
      let tap = pool.filter((x) => inView(x, vb));
      if (tap.length < 3) tap = [...tap, ...pool.filter((x) => !tap.includes(x)).sort((a, b) => dist(a, k) - dist(b, k)).slice(0, 3 - tap.length)];
      if (!tap.includes(k)) tap.push(k);
      return { tag, id: `${idp}${k.id}-t`, kind: 'tap', width: 760, retry: true,
        prompt: `${k.ruby}は どこかな？ {黄色|きいろ}の {国|くに}から えらんで タップしよう。`, media: null,
        svg: kuniSvg({ vb, tap }), areas: tap.map((x) => ({ ref: '#k-' + x.id, label: x.ruby })), answer: tap.indexOf(k), hints, expl };
    }
    // 赤い 国の 名前を えらぶ（近くの 国を まぜる）
    const near = pool.filter((x) => x !== k).sort((a, b) => dist(a, k) - dist(b, k));
    const vb0 = viewAround(k, 420), cand = near.filter((x) => inView(x, vb0));
    for (const x of near) { if (cand.length >= 3) break; if (!cand.includes(x)) cand.push(x); }
    const others = shuffle(cand.slice(0, 5), rnd).slice(0, 3);
    const opts = shuffle([k, ...others], rnd);
    return { tag, id: `${idp}${k.id}`, kind: 'choice', retry: true, prompt: '{赤|あか}い {国|くに}は どこかな？',
      media: { html: `<div class="sh-map wide">${kuniSvg({ vb: vb0, red: k })}</div>` },
      options: opts.map((x) => x.ruby), answer: opts.indexOf(k), hints, expl };
}
