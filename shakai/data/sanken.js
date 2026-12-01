// 三権分立の 図（東京書籍 6年 政治・国際編「三権分立の しくみ」の 図と 同じ 関係を、自作の 図で 表す）
// 上＝国会（立法権）、左下＝内閣（行政権）、右下＝裁判所（司法権）、まん中＝国民。矢印の 文字は 出さない（問題の 答えに なるため）
const FONT = "'Zen Maru Gothic','Hiragino Maru Gothic ProN','BIZ UDPGothic','Noto Sans JP',sans-serif";
export const ORGANS = [
  { id: 'kokkai', name: '国会', ruby: '{国会|こっかい}', ken: '{立法権|りっぽうけん}', x: 300, y: 70, col: '#f2b0a0' },
  { id: 'naikaku', name: '内閣', ruby: '{内閣|ないかく}', ken: '{行政権|ぎょうせいけん}', x: 110, y: 330, col: '#a9d18e' },
  { id: 'saiban', name: '裁判所', ruby: '{裁判所|さいばんしょ}', ken: '{司法権|しほうけん}', x: 490, y: 330, col: '#9fc8e8' },
];
const KOKUMIN = { x: 300, y: 235 };
// 矢印（from → to）と その 意味（教科書の 図の 言葉）
export const ARROWS = [
  { id: 'a1', from: 'kokkai', to: 'naikaku', side: -1, txt: '{内閣総理大臣|ないかくそうりだいじん}の {指名|しめい}' },
  { id: 'a2', from: 'naikaku', to: 'kokkai', side: -1, txt: '{衆議院|しゅうぎいん}の {解散|かいさん}' },
  { id: 'a3', from: 'kokkai', to: 'saiban', side: 1, txt: '{弾劾裁判|だんがいさいばん}（{裁判官|さいばんかん}を やめさせるかどうかの {裁判|さいばん}）' },
  { id: 'a4', from: 'saiban', to: 'kokkai', side: 1, txt: '{法律|ほうりつ}が {憲法|けんぽう}に {違反|いはん}して いないかを {調|しら}べる' },
  { id: 'a5', from: 'naikaku', to: 'saiban', side: 1, txt: '{最高裁判所|さいこうさいばんしょ}の {長官|ちょうかん}の {指名|しめい}' },
  { id: 'a6', from: 'saiban', to: 'naikaku', side: 1, txt: '{政治|せいじ}が {憲法|けんぽう}に {違反|いはん}して いないかを {調|しら}べる' },
  { id: 'k1', from: 'kokumin', to: 'kokkai', txt: '{選挙|せんきょ}' },
  { id: 'k2', from: 'kokumin', to: 'naikaku', txt: '{世論|よろん}' },
  { id: 'k3', from: 'kokumin', to: 'saiban', txt: '{国民審査|こくみんしんさ}' },
];
const pos = (id) => (id === 'kokumin' ? KOKUMIN : ORGANS.find((o) => o.id === id));
const R = 62; // はこの 半径（まるい 角の 四角）
function arrowPath(a) {
  const p = pos(a.from), q = pos(a.to);
  let dx = q.x - p.x, dy = q.y - p.y; const L = Math.hypot(dx, dy); dx /= L; dy /= L;
  // 行きと 帰りを 左右に 分ける：2つの はこの 組で 決まる 向きに ずらす
  const [c1, c2] = [a.from, a.to].sort(), A = pos(c1), B = pos(c2);
  let ux = B.x - A.x, uy = B.y - A.y; const M = Math.hypot(ux, uy); ux /= M; uy /= M;
  const nx = -uy, ny = ux, off = a.from === 'kokumin' ? 0 : (a.from === c1 ? 14 : -14);
  // はこの ふちまでの きょり（四角の 半分の はば・高さから）
  const edge = (id) => (id === 'kokumin' ? 44 : Math.min(R * 1.35 / Math.max(Math.abs(dx), 1e-6), R * 0.72 / Math.max(Math.abs(dy), 1e-6)) + 8);
  const r1 = edge(a.from), r2 = edge(a.to) + 6;
  const x1 = p.x + dx * r1 + nx * off, y1 = p.y + dy * r1 + ny * off;
  const x2 = q.x - dx * r2 + nx * off, y2 = q.y - dy * r2 + ny * off;
  return { x1, y1, x2, y2, dx, dy, nx, ny };
}
/** red：赤く する 矢印、tap：はこに タップ用の id、ken：はこに「〇〇権」を 書く */
export function sankenSvg({ red = null, tap = false, ken = false } = {}) {
  const t = (s) => s.replace(/\{([^|}]+)\|[^}]+\}/g, '$1');
  let g = '<rect width="600" height="420" rx="18" fill="#fffdf5"/>';
  g += '<defs><marker id="ah" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" refX="10" refY="8" orient="auto"><path d="M0,0 L16,8 L0,16 Z" fill="#8a7356"/></marker><marker id="ahr" markerUnits="userSpaceOnUse" markerWidth="20" markerHeight="20" refX="12" refY="10" orient="auto"><path d="M0,0 L20,10 L0,20 Z" fill="#e0453a"/></marker></defs>';
  for (const a of ARROWS) {
    const { x1, y1, x2, y2 } = arrowPath(a), hot = red === a.id;
    g += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${hot ? '#e0453a' : '#b6a685'}" stroke-width="${hot ? 7 : 4}" marker-end="url(#${hot ? 'ahr' : 'ah'})" stroke-linecap="round"${a.from === 'kokumin' && !hot ? ' stroke-dasharray="2 9"' : ''}/>`;
  }
  g += `<circle cx="${KOKUMIN.x}" cy="${KOKUMIN.y}" r="38" fill="#ffe7a8" stroke="#c99a2e" stroke-width="3"/><text x="${KOKUMIN.x}" y="${KOKUMIN.y + 9}" text-anchor="middle" font-size="26" font-weight="900" fill="#6b4a14" font-family="${FONT}">国民</text>`;
  for (const o of ORGANS) {
    const box = `<rect x="${o.x - R * 1.35}" y="${o.y - R * 0.72}" width="${R * 2.7}" height="${R * 1.44}" rx="22" fill="${o.col}" stroke="#6d5a3a" stroke-width="3"/>`
      + `<text x="${o.x}" y="${o.y + (ken ? -2 : 11)}" text-anchor="middle" font-size="32" font-weight="900" fill="#3b2c1a" font-family="${FONT}">${o.name}</text>`
      + (ken ? `<text x="${o.x}" y="${o.y + 30}" text-anchor="middle" font-size="20" font-weight="700" fill="#3b2c1a" font-family="${FONT}">（${t(o.ken)}）</text>` : '');
    g += tap ? `<g id="sk-${o.id}" data-area="${o.name}">${box}</g>` : box;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" role="img" aria-label="三権分立の 図">${g}</svg>`;
}
