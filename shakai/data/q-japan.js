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

// 東西南北（地図の 上が 北）
const DY = { 北: 'きた', 南: 'みなみ', 東: 'ひがし', 西: 'にし', 北東: 'ほくとう', 北西: 'ほくせい', 南東: 'なんとう', 南西: 'なんせい' };
const dirR = (d) => `{${d}|${DY[d]}}`;
function dirWord(dx, dy) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (ay > ax * 1.4) return dy < 0 ? '北' : '南';
  if (ax > ay * 1.4) return dx < 0 ? '西' : '東';
  return (dy < 0 ? '北' : '南') + (dx < 0 ? '西' : '東');
}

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
  const pool = PREFS.filter((p) => !o.avoid?.has(p.id));
  const p = pick(pool.length ? pool : PREFS, rnd);
  o.avoid?.add(p.id);
  const base = { tag, ref: p.id, retry: false }; // 13-1：覚えて 答える 問題は まちがえたら すぐ 解説と 答え

  if (tag === 'sh.ken.ichi') {
    // 地方を 見せて、その中から タップ（発展：日本ぜんたいから）
    const full = o.adv || p.id === '47';
    const list = full ? PREFS : regionPrefs(p.region).filter((x) => x.id !== '47');
    const vb = full ? [0, 0, 800, 650] : regionView(p.region);
    const rc = boxOf(regionPrefs(p.region)), c = [(rc[0] + rc[2]) / 2, (rc[1] + rc[3]) / 2];
    const hints = [`${regName(R, p.region)}に あるよ。`];
    if (regionPrefs(p.region).length > 2) hints.push(`${regName(R, p.region)}の {中|なか}で、${dirR(dirWord(p.cx - c[0], p.cy - c[1]))}の ほうに あるよ。`);
    return { ...base, id: `sh4-ichi-${p.id}${full ? 'f' : ''}`, kind: 'tap', width: 620, retry: true,
      prompt: `${prefName(R, p)}は どこかな？ {地図|ちず}で タップしよう。`,
      svg: mapSvg({ vb }), areas: list.map((x) => ({ ref: '#p' + x.id, label: x.name })), answer: list.indexOf(p), hints };
  }

  const media = { html: `<div class="sh-map">${mapSvg({ vb: p.id === '47' || o.wide ? [0, 0, 800, 650] : regionView(p.region), red: p.id })}</div>` };

  if (tag === 'sh.ken.na') {
    const hints = [`${regName(R, p.region)}に ある {都道府県|とどうふけん}だよ。`, `{読|よ}み{方|かた}は「${p.kana.slice(0, 2)}……」で はじまるよ。`];
    if (o.adv || o.form === 'text') {
      return { ...base, id: `sh4-na-${p.id}t`, kind: 'text', prompt: '{赤|あか}い ところの {都道府県|とどうふけん}の {名前|なまえ}を {書|か}こう。（{県|けん}・{府|ふ}・{都|と}・{道|どう}まで）',
        media, parts: p.parts, answer: [prefName(R, p), p.name], hints };
    }
    const others = shuffle(PREFS.filter((x) => x.region === p.region && x.id !== p.id), rnd).slice(0, 3);
    const more = shuffle(PREFS.filter((x) => x.id !== p.id && !others.includes(x)), rnd);
    while (others.length < 3) others.push(more.shift());
    const opts = shuffle([p, ...others], rnd);
    return { ...base, id: `sh4-na-${p.id}`, kind: 'choice', prompt: '{赤|あか}い ところの {都道府県|とどうふけん}は どれかな？', media,
      options: opts.map((x) => prefName(R, x)), answer: opts.indexOf(p), hints: hints.slice(0, 1) };
  }

  if (tag === 'sh.ken.chosho') {
    const same = p.cap.replace(/市$/, '') === p.name.replace(/[県府都道]$/, '') || p.id === '13';
    const hints = [same ? '{県|けん}の {名前|なまえ}と {同|おな}じ {名前|なまえ}の {市|し}だよ。' : '{県|けん}の {名前|なまえ}と ちがう {名前|なまえ}の {市|し}だよ。', `{読|よ}み{方|かた}は「${p.capKana.slice(0, 2)}……」で はじまるよ。`];
    const q = R('県庁所在地', 'けんちょうしょざいち');
    if (o.adv) {
      return { ...base, id: `sh4-cho-${p.id}t`, kind: 'text', prompt: `${prefName(R, p)}の ${q}を {書|か}こう。`, media,
        parts: p.capParts, answer: [capName(R, p), p.cap, p.cap.replace(/市$/, '')], hints };
    }
    const others = shuffle(PREFS.filter((x) => x.id !== p.id && x.region === p.region), rnd).slice(0, 3);
    const more = shuffle(PREFS.filter((x) => x.id !== p.id && !others.includes(x)), rnd);
    while (others.length < 3) others.push(more.shift());
    const opts = shuffle([p, ...others], rnd);
    return { ...base, id: `sh4-cho-${p.id}`, kind: 'choice', prompt: `{赤|あか}い ところは ${prefName(R, p)}。${q}は どこかな？`, media,
      options: opts.map((x) => capName(R, x)), answer: opts.indexOf(p), hints };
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
    const c = [(330 + 760) / 2, 330]; // 本州の まん中あたり
    return { tag, ref: q.id, retry: false, id: `sh4-chiho-${q.id}`, kind: 'choice', prompt: '{赤|あか}く ぬった {都道府県|とどうふけん}は、どの {地方|ちほう}に あるかな？', media: md,
      options: opts.map(name7), answer: opts.indexOf(r7(q.region)), noNumbers: false,
      hints: [`{日本|にっぽん}の ${dirR(dirWord(q.cx - c[0], q.cy - c[1]))}の ほうに あるね。`, `${prefName(R, q)}だよ。`] };
  }
  throw new Error('しらない タグ ' + tag);
}
