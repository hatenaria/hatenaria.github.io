// しゃかいの しま：3年「学校のまわり」の 方位と 地図記号（東京書籍 3年 P.10〜11・14〜15・18〜19・22〜23）
// ・四方位（P.11 方位じしんと 地図の 方位：地図は ふつう 北を 上に して 表す）
// ・八方位（P.23）
// ・地図記号と もとに なった もの（P.15・P.18〜19）
import { KIGO, kigoUrl } from './kigo.js';
import { learnedUpTo } from '../../common/kanji-grade.js';

const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const D4 = ['北', '東', '南', '西'];
const D8 = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];
const DY = { 北: 'きた', 南: 'みなみ', 東: 'ひがし', 西: 'にし', 北東: 'ほくとう', 北西: 'ほくせい', 南東: 'なんとう', 南西: 'なんせい' };
const dR = (d) => `{${d}|${DY[d]}}`;
const POS = { 北: [150, 52], 北東: [242, 62], 東: [250, 150], 南東: [242, 238], 南: [150, 248], 南西: [58, 238], 西: [50, 150], 北西: [58, 62] };
// 地図を まわした とき（発展）：北が 右／下／左
const ROT = { 0: 0, 90: 90, 180: 180, 270: 270 };

export const TAGS = {
  'sh.houi4': { label: '4つの 方位（東西南北）', ruby: '4つの {方位|ほうい}（{東西南北|とうざいなんぼく}）', grade: 3 },
  'sh.houi8': { label: '8つの 方位', ruby: '8つの {方位|ほうい}', grade: 3 },
  'sh.kigo.tatemono': { label: '地図記号（たて物）', ruby: '{地図記号|ちずきごう}（たて{物|もの}）', grade: 3 },
  'sh.kigo.tochi': { label: '地図記号（田・畑・鉄道など）', ruby: '{地図記号|ちずきごう}（{田|た}・{畑|はたけ}・{鉄道|てつどう}など）', grade: 3 },
  'sh.chizu.yomi': { label: '方位と 記号で 地図を 読む', ruby: '{方位|ほうい}と {記号|きごう}で {地図|ちず}を {読|よ}む', grade: 3 },
};

// ---------- 地図の 絵（SVG） ----------
const FONT = "'Hiragino Maru Gothic ProN','BIZ UDPGothic','Noto Sans JP',sans-serif";
function sym(k, x, y, s = 46) {
  const inner = k.svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return `<g transform="translate(${x - s / 2} ${y - s / 2}) scale(${s / 100})"><rect x="2" y="2" width="96" height="96" rx="10" fill="#fff" stroke="#bbb" stroke-width="3"/><g fill="none" stroke="#222" stroke-width="7">${inner}</g></g>`;
}
/** 方位記号（教科書と 同じく 北を 矢じるしで しめす）。rot：北の 向き（0＝上） */
function northMark(x, y, rot = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 22V-22M0 -22L-7 -8M0 -22L7 -8" stroke="#222" stroke-width="3" fill="none"/><text x="0" y="-27" text-anchor="middle" font-size="14" font-weight="700" fill="#222" transform="rotate(${-rot} 0 -32)" font-family="${FONT}">北</text></g>`;
}
/** places：[{ k:記号, d:方位, name:表示する 名前（なければ 記号だけ） }]、rot：地図の 北の 向き */
function mapSvg(places, rot = 0, opt = {}) {
  const rotPos = (d) => { const [x, y] = POS[d], a = (rot * Math.PI) / 180, dx = x - 150, dy = y - 150; return [150 + dx * Math.cos(a) - dy * Math.sin(a), 150 + dx * Math.sin(a) + dy * Math.cos(a)]; };
  let g = `<rect x="0" y="0" width="300" height="300" rx="14" fill="#f6f2e6"/>`;
  // 道（地図の 中の 道は 東西・南北に 走る）
  g += `<g stroke="#e3d8bf" stroke-width="14" stroke-linecap="round"><path d="M150 16V284M16 150H284" transform="rotate(${rot} 150 150)"/></g>`;
  g += `<g stroke="#ece3cd" stroke-width="7"><path d="M60 16V284M240 16V284M16 60H284M16 240H284" transform="rotate(${rot} 150 150)"/></g>`;
  g += sym(KIGO.find((k) => k.id === 'gakko'), 150, 150, 50);
  g += `<text x="150" y="${150 + 40}" text-anchor="middle" font-size="13" font-weight="700" fill="#5a3a22" font-family="${FONT}" stroke="#f6f2e6" stroke-width="4" paint-order="stroke">学校</text>`;
  for (const p of places) {
    const [x, y] = rotPos(p.d);
    g += sym(p.k, x, y, 44);
    if (p.name) g += `<text x="${x}" y="${y + 36}" text-anchor="middle" font-size="12" font-weight="700" fill="#5a3a22" font-family="${FONT}" stroke="#f6f2e6" stroke-width="4" paint-order="stroke">${p.name}</text>`;
  }
  g += northMark(opt.nx ?? 276, opt.ny ?? 40, rot);
  return `<div class="sh-map sm"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" role="img" aria-label="学校の まわりの 地図">${g}</svg></div>`;
}
const TATE = KIGO.filter((k) => k.kind === 'tatemono' && k.id !== 'gakko');
// 地図の 中の 名前（3年で まだ 習って いない 字が あれば ひらがな）
const L3 = learnedUpTo(3);
const plainName = (k) => k.ruby.replace(/\{([^|{}]+)\|([^{}]+)\}/g, (m, w, y) => ([...w].every((c) => L3.has(c)) ? w : y));

/** 問題を 1つ つくる（o：{ R, rnd, avoid, adv }） */
export function makeQuestion(tag, o) {
  const { rnd } = o;
  if (tag === 'sh.houi4' || tag === 'sh.houi8') {
    const dirs = tag === 'sh.houi4' ? D4 : D8;
    const ks = shuffle(TATE, rnd).slice(0, dirs.length);
    const places = dirs.map((d, i) => ({ k: ks[i], d, name: plainName(ks[i]) }));
    // 八方位は ななめの 方位を 中心に 聞く
    const ask = tag === 'sh.houi8' ? pick(places.filter((p) => p.d.length === 2), rnd) : pick(places, rnd);
    const rot = o.adv ? pick([90, 180, 270], rnd) : 0;
    const hints = rot
      ? ['{方位|ほうい}{記号|きごう}の 矢じるしが さして いる ほうが {北|きた}だよ。', `{北|きた}が わかったら、{右|みぎ}{回|まわ}りに {北|きた}→{東|ひがし}→{南|みなみ}→{西|にし}だよ。`]
      : tag === 'sh.houi4'
        ? ['{地図|ちず}は ふつう、{北|きた}を {上|うえ}に して かくよ。', '{上|うえ}が {北|きた}、{下|した}が {南|みなみ}、{右|みぎ}が {東|ひがし}、{左|ひだり}が {西|にし}だよ。']
        : ['{北|きた}と {東|ひがし}の あいだは「{北東|ほくとう}」、{南|みなみ}と {西|にし}の あいだは「{南西|なんせい}」と いうよ。', 'まず {北|きた}か {南|みなみ}か を 見て、つぎに {東|ひがし}か {西|にし}か を 見よう。'];
    return { tag, id: `sh3-${tag.slice(3)}-${ask.k.id}-${ask.d}${rot ? '-r' + rot : ''}`, kind: 'choice', retry: true,
      prompt: `{学校|がっこう}から 見て、${ask.k.ruby}は どの {方位|ほうい}に あるかな？`,
      media: { html: mapSvg(places, rot) }, options: dirs.map(dR), answer: dirs.indexOf(ask.d), hints };
  }
  if (tag === 'sh.kigo.tatemono' || tag === 'sh.kigo.tochi') {
    const pool = tag === 'sh.kigo.tatemono' ? KIGO.filter((k) => k.kind === 'tatemono') : KIGO.filter((k) => k.kind !== 'tatemono');
    const avail = pool.filter((k) => !o.avoid?.has(k.id));
    const k = pick(avail.length ? avail : pool, rnd); o.avoid?.add(k.id);
    const others = shuffle(pool.filter((x) => x.id !== k.id), rnd).slice(0, 3);
    if (others.length < 3) others.push(...shuffle(KIGO.filter((x) => x.id !== k.id && !others.includes(x)), rnd).slice(0, 3 - others.length));
    const opts = shuffle([k, ...others], rnd);
    const expl = `${k.ruby}の {記号|きごう}は、${k.expl}`;
    // 覚えて 答える 問題なので、まちがえたら すぐ 解説と 答え（13-1 の 例外）
    if (o.adv || rnd() < 0.5) {
      return { tag, id: `sh3-kigo-${k.id}-n`, kind: 'choice', retry: false, prompt: `${k.ruby}の {地図記号|ちずきごう}は どれかな？`,
        options: opts.map((x) => ({ img: kigoUrl(x), alt: '地図記号' })), answer: opts.indexOf(k), expl, hints: [k.expl.replace(/だよ。$/, 'だよ。')] };
    }
    return { tag, id: `sh3-kigo-${k.id}-s`, kind: 'choice', retry: false, prompt: 'この {地図記号|ちずきごう}は {何|なに}を 表して いるかな？',
      media: { img: kigoUrl(k), alt: '地図記号' }, options: opts.map((x) => x.ruby), answer: opts.indexOf(k), expl, hints: [k.expl] };
  }
  if (tag === 'sh.chizu.yomi') {
    // 記号だけの 地図（名前は かかない）。方位と 記号を あわせて 読む
    const ks = shuffle(KIGO.filter((k) => k.kind === 'tatemono' && k.id !== 'gakko'), rnd).slice(0, 8);
    const places = D8.map((d, i) => ({ k: ks[i], d }));
    const rot = o.adv ? pick([90, 270], rnd) : 0;
    if (rnd() < 0.5) {
      const ask = pick(places, rnd);
      const opts = shuffle([ask.k, ...shuffle(ks.filter((k) => k !== ask.k), rnd).slice(0, 3)], rnd);
      return { tag, id: `sh3-yomi-${ask.d}-${ask.k.id}`, kind: 'choice', retry: true,
        prompt: `{学校|がっこう}の ${dR(ask.d)}に ある たて{物|もの}は {何|なに}かな？`, media: { html: mapSvg(places, rot) },
        options: opts.map((x) => x.ruby), answer: opts.indexOf(ask.k), expl: `${dR(ask.d)}に ある {記号|きごう}は、${ask.k.ruby}だね。`,
        hints: [`まず {学校|がっこう}から ${dR(ask.d)}の ほうを 見よう。`, `その {記号|きごう}は、${ask.k.expl}`] };
    }
    const ask = pick(places, rnd);
    return { tag, id: `sh3-yomi-${ask.k.id}-${ask.d}`, kind: 'choice', retry: true,
      prompt: `{地図|ちず}の 中の ${ask.k.ruby}は、{学校|がっこう}から 見て どの {方位|ほうい}かな？`, media: { html: mapSvg(places, rot) },
      options: D8.map(dR), answer: D8.indexOf(ask.d), expl: `${ask.k.ruby}は、{学校|がっこう}の ${dR(ask.d)}だね。`,
      hints: [`${ask.k.ruby}の {記号|きごう}は、${ask.k.expl}`, rot ? '{方位|ほうい}{記号|きごう}の 矢じるしが {北|きた}だよ。' : '{上|うえ}が {北|きた}だよ。{北|きた}と {東|ひがし}の あいだは {北東|ほくとう}。'] };
  }
  throw new Error('しらない タグ ' + tag);
}
