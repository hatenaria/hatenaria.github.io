// 土地の 高さの 地図（国土地理院の 標高タイル・陰影起伏図を 加工して 作った 画像。2026-12-11）
// 画像は assets/chikei/*.webp。県境は 日本地図（地球地図日本・国土地理院）を 緯度・経度に もどして 重ねた。字・凡例は ここで 書く
const KF = "'Zen Maru Gothic','Hiragino Maru Gothic ProN','BIZ UDPGothic','Noto Sans JP',sans-serif";
const M = {"miyagi": {"w": 900, "h": 990, "sendai": [443.0, 588.3], "pts": {"岩手県": [646.7, 97.2], "山形県": [70.1, 463.2], "福島県": [242.5, 922.2], "秋田県": [215.6, 48.6], "宮城県": [485.0, 394.4], "太平洋": [727.5, 737.7]}, "stops": [0, 50, 200, 500, 1000, 1800], "cols": [[170, 210, 140], [200, 225, 150], [235, 225, 160], [215, 180, 120], [175, 125, 85], [140, 100, 80]], "kmpx": 0.1618716880274326}, "kamakura": {"w": 900, "h": 765, "hachiman": [498.0, 310.5], "umi": [240.0, 662.1], "stops": [0, 10, 30, 60, 100, 160], "cols": [[170, 210, 140], [205, 228, 155], [235, 225, 160], [215, 185, 125], [185, 140, 95], [150, 110, 80]], "kmpx": 0.007570743881445492}};
const rgb = (c) => `rgb(${c.join(',')})`;
const T = (x, y, t, sz = 30, fill = '#3d3328', st = '#fffdf5', anc = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anc}" font-family="${KF}" font-size="${sz}" font-weight="700" fill="${fill}" stroke="${st}" stroke-width="${(sz * 0.28).toFixed(1)}" paint-order="stroke">${t}</text>`;
function legend(m, x, y) {
  // 高い ほうを 上に
  let g = `<rect x="${x - 12}" y="${y - 48}" width="215" height="${m.stops.length * 42 + 60}" rx="12" fill="#fffdf5" opacity=".93"/>` + T(x + 95, y - 14, '土地の 高さ', 28);
  const n = m.stops.length;
  for (let i = n - 1, k = 0; i >= 0; i--, k++) {
    const yy = y + 4 + k * 42, lab = i === n - 1 ? `${m.stops[i]}m〜` : `${m.stops[i]}〜${m.stops[i + 1]}m`;
    g += `<rect x="${x}" y="${yy}" width="42" height="34" rx="5" fill="${rgb(m.cols[i])}" stroke="#8d8573" stroke-width="1.5"/>` + T(x + 52, yy + 27, lab, 24, '#3d3328', '#fffdf5', 'start');
  }
  return g;
}
const north = (x, y) => `<g transform="translate(${x},${y})"><circle r="38" fill="#fffdf5" opacity=".9"/><path d="M0,-30 L13,12 L0,4 L-13,12 Z" fill="#c0392b"/>${T(0, 33, '北', 22)}</g>`;
function scale(m, x, y, km, lab) {
  const w = km / m.kmpx;
  return `<g><rect x="${x - 8}" y="${y - 30}" width="${w + 16}" height="44" rx="8" fill="#fffdf5" opacity=".9"/><path d="M${x},${y - 8} V${y} H${x + w} V${y - 8}" fill="none" stroke="#3d3328" stroke-width="3"/>${T(x + w / 2, y - 12, lab, 24)}</g>`;
}
const src = (m) => T(m.w - 12, m.h - 12, '出典：国土地理院（標高タイル・陰影起伏図）を 加工', 17, '#3d3328', '#fffdf5', 'end');
const img = (name, m) => `<image href="assets/chikei/${name}.webp" x="0" y="0" width="${m.w}" height="${m.h}"/>`;
const wrap = (m, g, lab) => ({ html: `<div class="sh-map"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.w} ${m.h}" role="img" aria-label="${lab}">${g}</svg></div>` });

/** 4年 宮城県の 土地の 高さ（し4-421・424） */
export function miyagiChikei() {
  const m = M.miyagi, p = m.pts;
  let g = img('miyagi', m);
  for (const k of ['岩手県', '山形県', '福島県', '秋田県']) g += T(p[k][0], p[k][1], k, 40);
  g += T(p['宮城県'][0], p['宮城県'][1], '宮城県', 50, '#fff', '#b8322a') + T(740, 610, '太平洋', 48, '#2f6fb0');
  const [sx, sy] = m.sendai;
  g += `<circle cx="${sx}" cy="${sy}" r="12" fill="#fff" stroke="#222" stroke-width="4"/><circle cx="${sx}" cy="${sy}" r="4.5" fill="#222"/>` + T(sx + 18, sy + 13, '仙台市', 38, '#3d3328', '#fffdf5', 'start');
  g += legend(m, 680, 955 - m.stops.length * 42) + north(850, 52) + scale(m, 30, m.h - 50, 20, '20km') + src(m);
  return wrap(m, g, '宮城県の 土地の 高さの 地図');
}
/** 6年 鎌倉の まわりの 土地の 高さ（し6-377） */
export function kamakuraChikei() {
  const m = M.kamakura, [hx, hy] = m.hachiman, [ux, uy] = m.umi;
  let g = img('kamakura', m);
  g += `<circle cx="${hx}" cy="${hy}" r="10" fill="#c0392b" stroke="#fff" stroke-width="3"/>` + T(hx - 20, hy + 13, '鎌倉', 42, '#3d3328', '#fffdf5', 'end');
  g += T(ux, uy, '海', 52, '#2f6fb0');
  g += legend(m, 680, 66) + north(48, 48) + scale(m, 30, m.h - 50, 1, '1km') + src(m);
  return wrap(m, g, '鎌倉の まわりの 土地の 高さの 地図');
}
