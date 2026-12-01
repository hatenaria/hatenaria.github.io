// 書院造の 部屋の 図（東京書籍 6年 P.56「書院造の 部屋」の 写真に 名前が ある 5つ：違い棚・付け書院・ふすま・障子・たたみ）
// 写真は 使わず、一点透視の 図で 自作。消失点 (300,120)。左の かべ＝付け書院、おくの かべ＝違い棚と ふすま、右の かべ＝障子、ゆか＝たたみ
const VP = [300, 120];
// 左の かべの 点：x（0〜150）と 高さの わりあい f（0＝天井、1＝ゆか）
const L = (x, f) => { const t = 0.4 * x, b = 400 - 0.9333 * x; return [x, t + f * (b - t)]; };
const R = (x, f) => { const [, y] = L(600 - x, f); return [x, y]; };
const pts = (a) => a.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
const poly = (a, fill, sw = 1.6, extra = '') => `<polygon points="${pts(a)}" fill="${fill}" stroke="#5b4630" stroke-width="${sw}" stroke-linejoin="round"${extra}/>`;
const line = (a, b, w = 1.4, c = '#5b4630') => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${c}" stroke-width="${w}"/>`;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export const SHOIN_PARTS = [
  { id: 'tatami', name: 'たたみ', ruby: 'たたみ', expl: 'わらで つくった ゆか。{部屋|へや} {全体|ぜんたい}に しきつめるのが {書院造|しょいんづくり}の とくちょうだよ。' },
  { id: 'fusuma', name: 'ふすま', ruby: 'ふすま', expl: '{部屋|へや}を しきる、{紙|かみ}を はった {引|ひ}き{戸|ど}だよ。' },
  { id: 'chigaidana', name: '違い棚', ruby: '{違|ちが}い{棚|だな}', expl: '{高|たか}さを ずらした 2まいの {板|いた}の {棚|たな}だよ。' },
  { id: 'shoji', name: '障子', ruby: '{障子|しょうじ}', expl: '{木|き}の わくに うすい {紙|かみ}を はった {戸|と}。{光|ひかり}を とおすよ。' },
  { id: 'tsukeshoin', name: '付け書院', ruby: '{付|つ}け{書院|しょいん}', expl: 'まどの {前|まえ}に つくりつけた {机|つくえ}。ここで {読|よ}み{書|か}きを したよ。' },
];

/** 図の SVG。red：赤い わくで しめす 部分、tap：タップ用の id を つける */
export function shoinSvg({ red = null, tap = false } = {}) {
  const g = (id, body) => {
    const p = SHOIN_PARTS.find((x) => x.id === id);
    const hl = red === id ? ' class="sh-red"' : '';
    return tap ? `<g id="s-${id}" data-area="${p.name}"${hl}>${body}</g>` : `<g${hl}>${body}</g>`;
  };
  let s = '';
  // 天井・かべ
  s += poly([[0, 0], [600, 0], [450, 60], [150, 60]], '#d9c29a');
  for (let i = 1; i < 6; i++) s += line([100 * i, 0], lerp([100 * i, 0], VP, 0.5), 1, '#b99d70');
  s += poly([[150, 60], [450, 60], [450, 260], [150, 260]], '#efe3c6');
  s += poly([[0, 0], [150, 60], [150, 260], [0, 400]], '#e9dbb9');
  s += poly([[600, 0], [450, 60], [450, 260], [600, 400]], '#e9dbb9');
  // たたみ（へりは こい 緑）
  const fl = [[0, 400], [600, 400], [450, 260], [150, 260]];
  let t = poly(fl, '#d8cf8a', 2);
  const mid = (a, b) => lerp(a, b, 0.42);
  t += line(mid([0, 400], [150, 260]), mid([600, 400], [450, 260]), 5, '#3f5b3a');
  t += line([300, 400], [300, 260], 5, '#3f5b3a');
  t += line(lerp([0, 400], [150, 260], 0.75), lerp([600, 400], [450, 260], 0.75), 5, '#3f5b3a');
  t += line([150, 400], lerp([150, 400], VP, 0.5), 2, '#bfb36f') + line([450, 400], lerp([450, 400], VP, 0.5), 2, '#bfb36f');
  s += g('tatami', t);
  // 違い棚（おくの かべの 左）：くぼみ、2まいの ずれた 棚、つなぐ 小さな 柱、下に 小さな 戸だな
  let c = poly([[160, 75], [292, 75], [292, 255], [160, 255]], '#d6c39b', 1.6);
  c += poly([[168, 158], [238, 158], [238, 166], [168, 166]], '#8a5a35', 1.4);
  c += poly([[222, 128], [286, 128], [286, 136], [222, 136]], '#8a5a35', 1.4);
  c += poly([[229, 136], [233, 136], [233, 158], [229, 158]], '#8a5a35', 1);
  c += poly([[166, 214], [286, 214], [286, 253], [166, 253]], '#f5ecd6', 1.4) + line([226, 214], [226, 253]);
  c += `<circle cx="212" cy="234" r="2.5" fill="#5b4630"/><circle cx="240" cy="234" r="2.5" fill="#5b4630"/>`;
  s += g('chigaidana', c);
  // ふすま（おくの かべの 右）
  let f = '';
  for (const x of [302, 376]) {
    f += poly([[x, 70], [x + 72, 70], [x + 72, 256], [x, 256]], '#f7efda', 2);
    for (let k = 0; k < 3; k++) f += `<circle cx="${x + 20 + (k % 2) * 30}" cy="${105 + k * 45}" r="9" fill="none" stroke="#d6c08f" stroke-width="2"/>`;
    f += `<ellipse cx="${x === 302 ? x + 62 : x + 10}" cy="168" rx="3.5" ry="6" fill="#6b5233"/>`;
  }
  s += g('fusuma', f);
  // 付け書院（左の かべ）：つくえの 板と、その上の 小さな 障子の まど
  const x1 = 28, x2 = 122;
  let w = poly([L(x1, 0.30), L(x2, 0.30), L(x2, 0.62), L(x1, 0.62)], '#fbf8ef', 2);
  for (let k = 1; k < 5; k++) { const xx = x1 + (x2 - x1) * k / 5; w += line(L(xx, 0.30), L(xx, 0.62), 1.1, '#8c7550'); }
  for (let k = 1; k < 4; k++) { const ff = 0.30 + 0.32 * k / 4; w += line(L(x1, ff), L(x2, ff), 1.1, '#8c7550'); }
  const d1 = L(x1, 0.62), d2 = L(x2, 0.62);
  w += poly([d1, d2, [d2[0] + 16, d2[1] + 12], [d1[0] + 18, d1[1] + 16]], '#a86f3f', 1.6);
  w += poly([[d1[0] + 18, d1[1] + 16], [d2[0] + 16, d2[1] + 12], [d2[0] + 16, d2[1] + 18], [d1[0] + 18, d1[1] + 22]], '#7f5230', 1.2);
  s += g('tsukeshoin', w);
  // 障子（右の かべ）
  let sh = '';
  for (const [a, b] of [[468, 528], [528, 588]]) {
    sh += poly([R(a, 0.06), R(b, 0.06), R(b, 0.97), R(a, 0.97)], '#fbf8ef', 2);
    for (let k = 1; k < 4; k++) { const xx = a + (b - a) * k / 4; sh += line(R(xx, 0.06), R(xx, 0.97), 1.1, '#8c7550'); }
    for (let k = 1; k < 8; k++) { const ff = 0.06 + 0.91 * k / 8; sh += line(R(a, ff), R(b, ff), 1.1, '#8c7550'); }
  }
  s += g('shoji', sh);
  const css = '<style>.sh-red>*{stroke:#e0453a!important;stroke-width:4!important}</style>';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" role="img" aria-label="書院造の 部屋の 図">${css}${s}</svg>`;
}
