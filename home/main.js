// ホームアイランド v0.2
// 島を歩く・建物を調べる・掲示板・気球で島めぐり・島から戻ったときの「おかえり」

import * as store from '../common/store.js?v=0.80.1';
import * as books from '../common/books.js?v=0.80.1';
import { createHero, HAIRS, HAIR_COLORS, OUTFITS, ACCESSORIES, FACES, DEFAULTS, resolveHero } from '../common/hero/hero.js?v=0.80.1';
import * as classroom from '../common/classroom.js?v=0.80.1';
import { showPicker } from '../common/book-picker.js?v=0.80.1';
import { installFitText } from '../common/fit-text.js?v=0.80.1';
import { islandWhy as commonIslandWhy } from '../common/islands.js?v=0.80.1';
import { KAKERA_SHOP, NPC_QUESTS, QUEST_FALLBACK, QUEST_UNIT, PRICE_CUT_1, RIDES, NPCS, PETS, PET_COST, PET_MAX, PET_NAMES, PET_TRICKS, OBJECT_TYPES, DEFAULT_HOME, migrateHome, PATH_TILES, RESERVED, ISLANDS, SAMPLE_NOTICES, SUBJECT_LABELS, TEXTURES, ISLANDS_BG, MATERIALS, BUILDABLES, EXCHANGE_RATE, ROOM, ROOM_SMALL, ROOM_BIG, ROOM_HUGE, ROOM_EXPAND_COST, ROOM_EXPAND2_COST, WALL_DECOR, ROOM_WALLS, FURNITURE, DEFAULT_ROOM, CLASS_ROOM, CLASS_BG, CLASS_ITEMS, WARDROBE_KINDS, WARDROBE_COST, WARDROBE_PRICES, WARDROBE_FREE, WARDROBE_RELEASE, WARDROBE_SEASON, WARDROBE_REWARD, GACHA, PLANTS } from './data.js?v=0.80.1';

export const HOME_VERSION = '0.80.1';
installFitText(); // へんな 改行を なくす
const PREVIEW = !!window.GI_PREVIEW; // アーティファクトでの試作表示（島へは移動しない）

// 主人公の画像（仕様書2-4の規格：1コマ 384×512、足元 x=192, y=488。縮小した画像でも同じ比率で扱う）
const sprites = {}; // 建物の画像（読み込めたものだけ）
const tex = {};     // 地面の模様（読み込めたものだけ）
// 地面の模様を、地図といっしょに動くように貼る
function texFill(name, cx, cy, drift = 0) {
  const t = tex[name];
  if (!t) return false;
  if (!t.pat) t.pat = ctx.createPattern(t.img, 'repeat');
  const sc = TEXTURES[name].tiles * T / t.img.width;
  t.pat.setTransform(new DOMMatrix().translate(-cx + drift, -cy).scale(sc));
  ctx.fillStyle = t.pat;
  return true;
}
const DIR_COL = { down: 0, left: 1, right: 2, up: 3 };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const STEP_MS = 190;

// ------------------------------------------------------------------ 状態
let book = null;
let home = null;          // p1/home の中身
let wallet = null;
let cls = null;           // p1/class（なければ null）
let zoomed = false;
let T = 96;               // 1マスの大きさ（画面上の px）
const player = { x: 8, y: 7, dir: 'down', fx: 8, fy: 7, moving: false, from: null, t0: 0, step: 0 };
let heldDir = null;
let pathQueue = [];
let pendingInteract = null;
let modalOpen = false;
let heroParts = null; // 共通部品 /common/hero/ の主人公（体・髪・服を重ねる）

const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');

// ------------------------------------------------------------------ マップ
// 陸のマス（home.map.land）から作る。土地が増えたら refreshLand() を呼ぶ
let landSet = new Set(), landTiles = [], landBox = { x0: 0, y0: 0, x1: 0, y1: 0 };
function refreshLand() {
  landSet = new Set(home.map.land);
  landTiles = home.map.land.map((k) => k.split(',').map(Number));
  const xs = landTiles.map((t) => t[0]), ys = landTiles.map((t) => t[1]);
  landBox = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  coast = buildCoast();
}

// 海岸線：陸のマスをぼかした「陸らしさ」の値から、なめらかな輪郭を作る（マーチングスクエア法）
// 同じ値の線をいくつか取り出し、外側から 白い泡 → 浅瀬 → 砂浜 → 草地 の順に重ねる
let coast = null;
const COAST_LEVELS = { foam: .1, shallow: .2, sand: .33, grass: .5 };
function buildCoast() {
  const out = smoothShapes(landSet, landBox, .38, COAST_LEVELS);
  // 道も同じ方法で、角の丸い なめらかな形にする（少し内側の線を使って、道のふちを細くする）
  const pts = PATH_TILES.map(([x, y]) => `${x},${y}`);
  out.path = smoothShapes(new Set(pts), landBox, .22, { path: .56 }).path;
  return out;
}
// マスの集まり（set）をぼかして、指定した値の輪郭線を Path2D にする
function smoothShapes(set, box, sigma, levels) {
  const SS = 8, M = 2;                       // 1マスを8つに分けて計算。まわり2マスまで
  const ox = box.x0 - M, oy = box.y0 - M;
  const nx = (box.x1 - box.x0 + 1 + M * 2) * SS + 1, ny = (box.y1 - box.y0 + 1 + M * 2) * SS + 1;
  let f = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const tx = Math.floor(ox + (i + .5) / SS), ty = Math.floor(oy + (j + .5) / SS);
    f[j * nx + i] = set.has(`${tx},${ty}`) ? 1 : 0;
  }
  // ガウスぼかし（横 → 縦）
  const sig = sigma * SS, R = Math.ceil(sig * 3), k = [];
  let ks = 0; for (let d = -R; d <= R; d++) { const v = Math.exp(-(d * d) / (2 * sig * sig)); k.push(v); ks += v; }
  for (let d = 0; d < k.length; d++) k[d] /= ks;
  const tmp = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let a = 0; for (let d = -R; d <= R; d++) { const ii = i + d; if (ii >= 0 && ii < nx) a += f[j * nx + ii] * k[d + R]; } tmp[j * nx + i] = a;
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let a = 0; for (let d = -R; d <= R; d++) { const jj = j + d; if (jj >= 0 && jj < ny) a += tmp[jj * nx + i] * k[d + R]; } f[j * nx + i] = a;
  }
  const out = {};
  for (const [name, th] of Object.entries(levels)) out[name] = contourPath(f, nx, ny, th, ox, oy, SS);
  return out;
}
function contourPath(f, nx, ny, th, ox, oy, SS) {
  const pt = new Map(), link = new Map();
  const v = (i, j) => f[j * nx + i];
  const edgePoint = (key, i1, j1, i2, j2) => {
    if (!pt.has(key)) {
      const a = v(i1, j1), b = v(i2, j2), t = (th - a) / (b - a || 1e-6);
      pt.set(key, [ox + (i1 + (i2 - i1) * t + .5) / SS, oy + (j1 + (j2 - j1) * t + .5) / SS]);
    }
    return key;
  };
  const connect = (a, b) => { (link.get(a) || link.set(a, []).get(a)).push(b); (link.get(b) || link.set(b, []).get(b)).push(a); };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = (v(i, j) >= th ? 8 : 0) | (v(i + 1, j) >= th ? 4 : 0) | (v(i + 1, j + 1) >= th ? 2 : 0) | (v(i, j + 1) >= th ? 1 : 0);
    if (c === 0 || c === 15) continue;
    const T_ = () => edgePoint(`h${i},${j}`, i, j, i + 1, j), B = () => edgePoint(`h${i},${j + 1}`, i, j + 1, i + 1, j + 1);
    const L = () => edgePoint(`v${i},${j}`, i, j, i, j + 1), Rr = () => edgePoint(`v${i + 1},${j}`, i + 1, j, i + 1, j + 1);
    switch (c) {
      case 1: case 14: connect(L(), B()); break;
      case 2: case 13: connect(B(), Rr()); break;
      case 3: case 12: connect(L(), Rr()); break;
      case 4: case 11: connect(T_(), Rr()); break;
      case 6: case 9: connect(T_(), B()); break;
      case 7: case 8: connect(L(), T_()); break;
      case 5: connect(L(), T_()); connect(B(), Rr()); break;
      case 10: connect(L(), B()); connect(T_(), Rr()); break;
    }
  }
  const path = new Path2D(), seen = new Set();
  for (const start of link.keys()) {
    if (seen.has(start)) continue;
    let prev = null, cur = start, first = true;
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      const [x, y] = pt.get(cur);
      if (first) { path.moveTo(x, y); first = false; } else path.lineTo(x, y);
      const nb = link.get(cur).find((n) => n !== prev && !seen.has(n));
      prev = cur; cur = nb;
    }
    path.closePath();
  }
  return path;
}
function isWater(x, y) { return !landSet.has(`${x},${y}`); }
function objectAt(x, y) {
  return home.objects.find((o) => {
    const t = OBJECT_TYPES[o.type];
    return x >= o.x && x < o.x + t.w && y >= o.y && y < o.y + t.h;
  }) || null;
}
function walkable(x, y) {
  if (scene === 'room') return roomWalkable(x, y);
  if (isWater(x, y)) return false;
  if (isGate(x, y) || isMon(x, y)) return false;
  const o = objectAt(x, y);
  return !(o && OBJECT_TYPES[o.type].solid);
}
const pathSet = new Set(PATH_TILES.map(([x, y]) => `${x},${y}`));

// ------------------------------------------------------------------ 保存
// 0.70.5：古い 画面（ほかの タブ・ブラウザの「もどる」で 出た 前の 画面）が、あたらしい 中身を 古い 中身で 上書きしない（テストプレイ：あきちに たてた ものが 島から もどると 消えた）。
// home.rev を 保存の たびに 1 ふやし、保存する 前に しまって ある rev と くらべる。しまって ある 方が 新しければ 保存せずに 読みなおす。
let staleReloading = false;
function reloadStale() { if (staleReloading) return; staleReloading = true; location.reload(); }
async function saveHome() {
  if (visiting || staleReloading || home?._friend) return; // ともだちの しまを 見ている あいだは ほぞんしない（0.74.5：しるしの ある しまも）
  if (scene !== 'room') home.player = { x: player.x, y: player.y, dir: player.dir }; // へやの中では 島の 場所を そのままに
  let stale = false;
  await store.update(`${book.id}/home`, (cur) => {
    if (cur && (cur.rev || 0) > (home.rev || 0)) { stale = true; return cur; }
    home.rev = (home.rev || 0) + 1;
    return home;
  }, { fallback: null });
  if (stale) reloadStale();
}
async function checkStale() { // 画面に もどって きた とき：ほかで 新しく 保存されて いたら 読みなおす
  if (!book || !home || visiting || staleReloading) return;
  const cur = await store.get(`${book.id}/home`);
  if (cur && (cur.rev || 0) > (home.rev || 0)) return reloadStale();
  if (room) { const r = await store.get(`${book.id}/room`); if (r && (r.rev || 0) > (room.rev || 0)) reloadStale(); }
}
window.addEventListener('pageshow', (e) => { if (e.persisted) reloadStale(); }); // 「もどる」で 前の 画面が そのまま 出た とき
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkStale(); });
window.addEventListener('focus', () => { checkStale(); });
let saveTimer = null;
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(saveHome, 600); }

// ------------------------------------------------------------------ 移動
function tryStep(dir) {
  player.dir = dir;
  const [dx, dy] = DIRS[dir];
  const nx = player.x + dx, ny = player.y + dy;
  if (scene === 'room' && dir === 'down' && isDoor(player.x, player.y) && ny >= ROOM.rows) { exitRoom(); return false; }
  if (scene === 'island' && dir === 'up' && settings?.autoDoor) { // とびらに ふれたら はいる（せってい）
    const o = objectAt(nx, ny);
    if (o && o.type === 'house' && ny === o.y + OBJECT_TYPES.house.h - 1) { if (!visiting || visiting.hasRoom) enterRoom(); return false; }
  }
  if (!walkable(nx, ny)) return false;
  player.from = [player.x, player.y];
  player.x = nx; player.y = ny;
  player.moving = true; player.t0 = performance.now();
  player.step ^= 1;
  return true;
}

function findPath(sx, sy, gx, gy) {
  const key = (x, y) => `${x},${y}`;
  const prev = new Map([[key(sx, sy), null]]);
  const q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === gx && y === gy) break;
    for (const [d, [dx, dy]] of Object.entries(DIRS)) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (prev.has(k) || !walkable(nx, ny)) continue;
      prev.set(k, [x, y, d]);
      q.push([nx, ny]);
    }
  }
  if (!prev.has(key(gx, gy))) return null;
  const dirs = [];
  let cur = [gx, gy];
  while (true) {
    const p = prev.get(key(cur[0], cur[1]));
    if (!p) break;
    dirs.unshift(p[2]);
    cur = [p[0], p[1]];
  }
  return dirs;
}

// 建物の前（下の行）で、いちばん近いマス
function frontOf(o) {
  const t = OBJECT_TYPES[o.type];
  const cands = [];
  for (let x = o.x; x < o.x + t.w; x++) cands.push([x, o.y + t.h]);
  if (!t.solid) cands.push([o.x, o.y]); // あきちは中に入れる
  let best = null;
  for (const [x, y] of cands) {
    if (!walkable(x, y)) continue;
    const p = findPath(player.x, player.y, x, y);
    if (p && (!best || p.length < best.p.length)) best = { x, y, p };
  }
  return best;
}

function facingObject() {
  if (scene === 'room') return roomFacing();
  const [dx, dy] = DIRS[player.dir];
  if (isGate(player.x + dx, player.y + dy)) return GATE;
  const here = objectAt(player.x, player.y);
  const n = !editMode && npcAt(player.x + dx, player.y + dy);
  if (n) return { npc: n, type: '_npc' };
  const o = objectAt(player.x + dx, player.y + dy) || (here && !OBJECT_TYPES[here.type].solid ? here : null);
  return o && !OBJECT_TYPES[o.type].deco && !OBJECT_TYPES[o.type].ground ? o : null;
}

function update(now) {
  if (player.moving) {
    const k = Math.min(1, (now - player.t0) / STEP_MS);
    player.fx = player.from[0] + (player.x - player.from[0]) * k;
    player.fy = player.from[1] + (player.y - player.from[1]) * k;
    if (k >= 1) { player.moving = false; player.fx = player.x; player.fy = player.y; saveSoon(); }
  }
  if (!player.moving && !modalOpen && !editMode && !roomEdit) {
    if (heldDir) { pathQueue = []; pendingInteract = null; tryStep(heldDir); }
    else if (pathQueue.length) {
      const d = pathQueue.shift();
      if (!tryStep(d)) pathQueue = [];
    } else if (pendingInteract) {
      const o = pendingInteract; pendingInteract = null;
      if (scene === 'room') { if (roomFaceDir) player.dir = roomFaceDir; roomInteract(o); }
      else if (o.npc) { const s = o.npc; if (Math.abs(s.x - player.x) + Math.abs(s.y - player.y) <= 1) { player.dir = s.x > player.x ? 'right' : s.x < player.x ? 'left' : s.y < player.y ? 'up' : 'down'; npcTalk(s); } }
      else if (o.gate) { const g = gateTile(); player.dir = g && player.y === g[1] ? (player.x < g[0] ? 'right' : 'left') : 'up'; interact(o); }
      else { player.dir = (player.y >= o.y + OBJECT_TYPES[o.type].h) ? 'up' : player.dir; interact(o); }
    }
  }
}

// ------------------------------------------------------------------ 描画
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth, h = window.innerHeight;
  T = Math.max(56, Math.min(96, Math.floor(Math.min(w / 10, h / 7.5))));
  if (zoomed && landBox && scene !== 'room') { // 🔍 しま ぜんたい（v0.18.0）
    T = Math.max(16, Math.min(T, Math.floor(Math.min(w / (landBox.x1 - landBox.x0 + 3), (h - 60) / (landBox.y1 - landBox.y0 + 3)))));
  }
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function camera() {
  const w = window.innerWidth, h = window.innerHeight;
  // 島（陸）のまわり1マスまで（しまづくりの とちを ひろげる ときは4マスまで）を、画面に映す範囲にする
  const M = editMode?.kind === 'expand' ? 4 : 1;
  const left = (landBox.x0 - M) * T, top = (landBox.y0 - M) * T;
  const mw = (landBox.x1 - landBox.x0 + 1 + M * 2) * T, mh = (landBox.y1 - landBox.y0 + 1 + M * 2) * T;
  const f = editFocus() || [player.fx + .5, player.fy + .5];
  let cx = f[0] * T - w / 2;
  let cy = f[1] * T - h / 2;
  cx = mw <= w ? left + (mw - w) / 2 : Math.max(left, Math.min(left + mw - w, cx));
  cy = mh <= h ? top + (mh - h) / 2 : Math.max(top, Math.min(top + mh - h, cy));
  return [Math.round(cx), Math.round(cy)];
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// 海岸線の形（タイル単位の Path2D）を、画面の位置に合わせて塗る
function fillCoast(path, cx, cy, style) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const dpr = canvas.width / window.innerWidth;
  ctx.setTransform(dpr * T, 0, 0, dpr * T, -cx * dpr, -cy * dpr);
  ctx.clip(path, 'evenodd');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (style === 'grass') { if (!texFill('grass', cx, cy)) ctx.fillStyle = '#a9d98f'; }
  else if (style === 'path') { if (!texFill('path', cx, cy)) ctx.fillStyle = '#ecdcb4'; }
  else ctx.fillStyle = style;
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  ctx.restore();
}

function drawGround(now, cx, cy) {
  // 海
  if (!texFill('sea', cx, cy, (now / 120) % (TEXTURES.sea.tiles * T))) ctx.fillStyle = '#5ec3e8';
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  // 打ち寄せる波（白い泡）→ 浅瀬 → 砂浜 → 草地
  fillCoast(coast.foam, cx, cy, `rgba(255,255,255,${.45 + .2 * Math.sin(now / 700)})`);
  fillCoast(coast.shallow, cx, cy, 'rgba(170,232,244,.9)');
  fillCoast(coast.sand, cx, cy, '#f1dca5');
  fillCoast(coast.grass, cx, cy, 'grass');
  // 道（角の丸い なめらかな形）
  fillCoast(coast.path, cx, cy, 'path');
}

// 名札はあとでまとめて描く（主人公に重なる名札はうすくして、主人公が見えるようにする）
let labelQueue = null;
function drawLabel(text, x, y, color = '#3a3226') {
  if (photoMode) return; // 0.74.3：しゃしんには たてものの 名前を 入れない
  if (labelQueue) { labelQueue.push([text, x, y, color]); return; }
  drawLabelNow(text, x, y, color);
}
function drawLabelNow(text, x, y, color = '#3a3226', alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.font = `bold ${Math.round(T * .2)}px "Hiragino Maru Gothic ProN","BIZ UDPGothic",sans-serif`;
  const tw = ctx.measureText(text).width + T * .24;
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  roundRect(x - tw / 2, y - T * .17, tw, T * .34, T * .1); ctx.fill();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.globalAlpha = 1;
}

function drawSprite(o, t, px, py, img) {
  const W = t.w * T, H = t.h * T;
  const iw = t.sprite.w * T, ih = img.height * iw / img.width;
  ctx.fillStyle = 'rgba(40,60,30,.2)'; // 地面の影
  ctx.beginPath(); ctx.ellipse(px + W / 2, py + H - T * .08, W * .55, T * .32, 0, 0, 7); ctx.fill();
  ctx.drawImage(img, px + W / 2 - iw / 2, py + H - ih, iw, ih);
  if (!t.noLabel) drawLabel(t.name, px + W / 2, py + H - ih - T * .12);
  if (t.soon) drawLabel('じゅんびちゅう', px + W / 2, py + H - ih + T * .26, '#9a6a1c'); // 名前のすぐ下（入口をかくさない）
  return ih;
}

function drawUnreadBadge(cx, top, now) {
  const bob = Math.sin(now / 250) * 4;
  ctx.fillStyle = '#e8483b'; ctx.beginPath(); ctx.arc(cx, top - T * .22 + bob, T * .2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(T * .28)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('！', cx, top - T * .2 + bob);
}

function drawBuilding(o, t, px, py, now) {
  if ((o.plant || o.plantEmpty) && PLANTS.ready) { const im = plantSprite(o); if (im) return drawSprite(o, t, px, py, im); }
  if (t.sprite && sprites[o.type]) return drawSprite(o, t, px, py, sprites[o.type]);
  const W = t.w * T, H = t.h * T;
  // 影
  ctx.fillStyle = 'rgba(40,60,30,.18)';
  roundRect(px + T * .1, py + H * .35, W - T * .1, H * .7, T * .2); ctx.fill();
  // 壁
  const wallTop = py + H * .38;
  ctx.fillStyle = t.wall; roundRect(px + T * .12, wallTop, W - T * .24, H * .58, T * .08); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2; ctx.stroke();
  // 屋根
  ctx.fillStyle = t.roof;
  ctx.beginPath();
  ctx.moveTo(px + T * .02, wallTop + T * .06); ctx.lineTo(px + T * .3, py + T * .1);
  ctx.lineTo(px + W - T * .3, py + T * .1); ctx.lineTo(px + W - T * .02, wallTop + T * .06); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(px + T * .3, py + T * .1, W - T * .6, T * .08);
  // 入口
  ctx.fillStyle = '#8a5a3b';
  roundRect(px + W / 2 - T * .22, py + H - T * .62, T * .44, T * .56, T * .12); ctx.fill();
  // 窓
  ctx.fillStyle = '#bfe4f6';
  if (t.w >= 3) { roundRect(px + T * .45, wallTop + T * .25, T * .4, T * .34, 6); ctx.fill(); roundRect(px + W - T * .85, wallTop + T * .25, T * .4, T * .34, 6); ctx.fill(); }
  if (o.type === 'school') { // 時計
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px + W / 2, py + H * .28, T * .2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3a3226'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + W / 2, py + H * .28); ctx.lineTo(px + W / 2, py + H * .28 - T * .12); ctx.moveTo(px + W / 2, py + H * .28); ctx.lineTo(px + W / 2 + T * .09, py + H * .28); ctx.stroke();
  }
  drawLabel(t.name, px + W / 2, py + T * .05);
  if (t.soon) drawLabel('じゅんびちゅう', px + W / 2, py + H * .62, '#9a6a1c');
  if (o.type === 'school' && (hwOpenCount() > 0 || pollOpenCount() > 0 || thxNewCount() > 0)) drawUnreadBadge(px + W / 2 + T * .9, py - T * .1, now);
  if (o.type === 'todo' && missionReady()) drawUnreadBadge(px + W / 2 + T * .5, py - T * .1, now);
}

function drawBoard(o, px, py, now) {
  const t = OBJECT_TYPES.board;
  if (t.sprite && sprites.board) {
    const ih = drawSprite(o, t, px, py, sprites.board);
    if (unreadCount() > 0) drawUnreadBadge(px + T / 2, py + T - ih, now);
    return;
  }
  ctx.fillStyle = 'rgba(40,60,30,.18)'; roundRect(px + T * .15, py + T * .72, T * .7, T * .2, T * .1); ctx.fill();
  ctx.fillStyle = '#8a5a3b'; ctx.fillRect(px + T * .2, py + T * .45, T * .08, T * .4); ctx.fillRect(px + T * .72, py + T * .45, T * .08, T * .4);
  ctx.fillStyle = '#b07a4f'; roundRect(px + T * .08, py + T * .1, T * .84, T * .5, 8); ctx.fill();
  ctx.fillStyle = '#fffaf0'; roundRect(px + T * .16, py + T * .17, T * .68, T * .36, 5); ctx.fill();
  ctx.fillStyle = '#d6cbb5'; for (let i = 0; i < 3; i++) ctx.fillRect(px + T * .24, py + T * (.24 + i * .09), T * .52, 3);
  if (unreadCount() > 0) { // 未読の「！」
    const bob = Math.sin(now / 250) * 4;
    ctx.fillStyle = '#e8483b'; ctx.beginPath(); ctx.arc(px + T * .5, py - T * .18 + bob, T * .2, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(T * .28)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('！', px + T * .5, py - T * .16 + bob);
  }
}

// 0.71.0：のりものの 絵（つかう ときに 読む）
const rideImgs = {};
function rideSprite(id) {
  if (id === 'balloon') return sprites.balloonAir;
  if (!rideImgs[id]) { const im = new Image(); rideImgs[id] = { im, ok: false }; im.onload = () => { rideImgs[id].ok = true; }; im.src = RIDES[id].src; }
  return rideImgs[id].ok ? rideImgs[id].im : null;
}
function drawBalloon(o, t, px, py, now) {
  const W = t.w * T, H = t.h * T;
  // 0.74.3：ともだちの しまでも、のりばには じぶんの のりもの（じぶんが のって きた もの）。ともだちの ヘリが じぶんの ものに 見えて いた
  const myRide = visiting ? visiting.stash.home?.ride : home.ride;
  const rid = RIDES[myRide] ? myRide : 'balloon', air = rideSprite(rid) || sprites.balloonAir;
  if (sprites.balloon && air) {
    const pad = sprites.balloon;
    const pw = t.sprite.w * T, ph = pad.height * pw / pad.width;
    ctx.fillStyle = 'rgba(40,60,30,.2)';
    ctx.beginPath(); ctx.ellipse(px + W / 2, py + H - T * .08, W * .55, T * .3, 0, 0, 7); ctx.fill();
    const padTop = py + H - ph;
    ctx.drawImage(pad, px + W / 2 - pw / 2, padTop, pw, ph);
    const aw = (air === sprites.balloonAir && rid !== 'balloon' ? t.air.w : RIDES[rid].w) * T, ah = air.height * aw / air.width;
    const bob = Math.sin(now / 600) * T * .05 - T * .06; // 少し浮かんで、ゆっくり上下する
    const deckY = padTop + ph * t.air.deck;
    ctx.drawImage(air, px + W / 2 - aw / 2, deckY - ah + bob, aw, ah);
    drawLabel(t.name, px + W / 2, deckY - ah + bob - T * .14);
    return;
  }
  ctx.fillStyle = '#c9b48a'; roundRect(px + T * .1, py + H * .55, W - T * .2, H * .4, T * .2); ctx.fill(); // 発着台
  ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2; ctx.stroke();
  const bob = Math.sin(now / 600) * 5;
  const bx = px + W / 2, by = py + H * .25 + bob;
  ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bx - T * .3, by + T * .35); ctx.lineTo(bx - T * .18, by + T * .78); ctx.moveTo(bx + T * .3, by + T * .35); ctx.lineTo(bx + T * .18, by + T * .78); ctx.stroke();
  const colors = ['#f26b5b', '#ffd66b', '#5ec3e8', '#8fd17a'];
  for (let i = 0; i < 4; i++) { // 気球（たてじまの球）
    ctx.fillStyle = colors[i];
    ctx.beginPath(); ctx.ellipse(bx, by, T * .55 * (1 - i * .22), T * .6, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#a0703f'; roundRect(bx - T * .2, by + T * .74, T * .4, T * .26, 5); ctx.fill();
  drawLabel(t.name, bx, py + H * .82);
}

function drawPlaza(o, t, px, py, now) {
  // いまは 石だたみの まるい ひろば（絵ができたら さしかえる）
  const W = t.w * T, H = t.h * T, cx = px + W / 2, cy = py + H / 2;
  ctx.fillStyle = 'rgba(70,60,40,.12)'; ctx.beginPath(); ctx.ellipse(cx, cy + T * .06, W * .49, H * .44, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#efe3cc'; ctx.beginPath(); ctx.ellipse(cx, cy, W * .48, H * .42, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#d8c6a4'; ctx.lineWidth = T * .07; ctx.stroke();
  ctx.fillStyle = '#e4d3b2';
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * W * .32, cy + Math.sin(a) * H * .28, T * .12, T * .08, a, 0, 7); ctx.fill(); }
  if (!monImgs[monMonth()] && !treeTile()) { // まんなかの かざり（モニュメントが ないときだけ）
  ctx.fillStyle = '#f7c8d6'; ctx.beginPath(); ctx.ellipse(cx, cy, T * .32, T * .24, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff6d8'; ctx.font = `${Math.round(T * .3)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✦', cx, cy + 1); }
  if (!gateTile()) drawLabel('イベントひろば', cx, py + H * .9); // イベントの あいだは モニュメントの 上の ふだに 名前が 出る
}

function drawLot(o, t, px, py) {
  if (sprites.lot) { drawSprite(o, { ...t, sprite: t.sprite }, px, py, sprites.lot); return; }
  const W = t.w * T, H = t.h * T;
  ctx.fillStyle = 'rgba(160,120,70,.18)'; roundRect(px + T * .1, py + T * .1, W - T * .2, H - T * .2, T * .15); ctx.fill();
  ctx.setLineDash([10, 8]); ctx.strokeStyle = 'rgba(120,85,50,.55)'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#8a5a3b'; ctx.fillRect(px + W / 2 - 3, py + H * .35, 6, H * .3);
  drawLabel('あきち', px + W / 2, py + H * .35);
}

// v0.32.0：なまえの ふだ（ともだちの しまで、だれが だれか わかるように）と じぶんの いろ
const TAG_COLORS = { sky: { name: 'みずいろ', hex: '#4aa3df' }, red: { name: 'あか', hex: '#e5534b' }, orange: { name: 'オレンジ', hex: '#f0913a' }, yellow: { name: 'きいろ', hex: '#e2b21c' },
  green: { name: 'みどり', hex: '#4caf6a' }, pink: { name: 'ピンク', hex: '#ec7fb0' }, purple: { name: 'むらさき', hex: '#9b6fd6' }, brown: { name: 'ちゃいろ', hex: '#a9744f' } };
const tagColor = (id) => (TAG_COLORS[id] ? id : 'sky');
function drawNameTag(text, colorId, x, y) {
  const hex = TAG_COLORS[tagColor(colorId)].hex;
  ctx.font = `bold ${Math.round(T * .2)}px "Hiragino Maru Gothic ProN","BIZ UDPGothic",sans-serif`;
  const tw = ctx.measureText(text).width + T * .5, th = T * .36;
  ctx.fillStyle = 'rgba(255,255,255,.95)'; roundRect(x - tw / 2, y - th / 2, tw, th, th / 2); ctx.fill();
  ctx.lineWidth = Math.max(2, T * .05); ctx.strokeStyle = hex; ctx.stroke();
  ctx.fillStyle = hex; ctx.beginPath(); ctx.arc(x - tw / 2 + T * .17, y, T * .07, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a3226'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x + T * .08, y + 1);
}
let photoMode = false; // きねん しゃしんを とる あいだ（名前の ふだを 出さない）
let friendHero = null; // ともだちの しまに いる ともだち { parts, x, y, name, color }
function drawFriend(cx, cy) {
  const f = friendHero; if (!f) return;
  const px = (f.x + .5) * T - cx, py = (f.y + .92) * T - cy;
  ctx.fillStyle = 'rgba(30,50,20,.25)'; ctx.beginPath(); ctx.ellipse(px, py, T * .28, T * .1, 0, 0, 7); ctx.fill();
  if (f.parts) f.parts.draw(ctx, px, py, 'down', 0, T / 192);
}
// ------------------------------------------------------------------ 島の なかま（0.73.0。たてものを 建てると まわりを 歩く）
const npcImgs = {}, npcState = new Map();
function npcImg(type) {
  if (!npcImgs[type]) { const im = new Image(); npcImgs[type] = { im, ok: false }; im.onload = () => { npcImgs[type].ok = true; }; im.src = NPCS[type].src; }
  return npcImgs[type].ok ? npcImgs[type].im : null;
}
function npcFree(x, y, self) {
  if (!walkable(x, y) || (x === player.x && y === player.y)) return false;
  if (friendHero && x === friendHero.x && y === friendHero.y) return false;
  for (const s of npcState.values()) if (s !== self && Math.round(s.fx) === x && Math.round(s.fy) === y) return false;
  return true;
}
function npcAt(x, y) { for (const s of npcState.values()) if (Math.round(s.fx) === x && Math.round(s.fy) === y) return s; return null; }
const NPC_STEP = 700;
function npcsTick(now) {
  if (!quest && !questBusy && !visiting && book && !npcsTick.qt) { npcsTick.qt = 1; refreshQuest().finally(() => setTimeout(() => { npcsTick.qt = 0; }, 30000)); }
  const keep = new Set();
  for (const o of home.objects) {
    const def = NPCS[o.type]; if (!def) continue;
    const key = `${o.type}@${o.x},${o.y}`; keep.add(key);
    if (npcState.has(key)) continue;
    const t = OBJECT_TYPES[o.type], cand = [];
    for (let x = o.x - 1; x <= o.x + t.w; x++) for (let y = o.y + t.h; y <= o.y + t.h + 1; y++) if (npcFree(x, y, null)) cand.push([x, y]);
    if (!cand.length) continue;
    const [x, y] = cand[Math.floor(Math.random() * cand.length)];
    npcState.set(key, { key, def, o, hx: x, hy: y, x, y, fx: x, fy: y, from: [x, y], t0: 0, mode: 'stand', until: now + 1000 + Math.random() * 3000, face: Math.random() < .5 ? 'left' : 'right' });
  }
  for (const k of [...npcState.keys()]) if (!keep.has(k)) npcState.delete(k);
  for (const s of npcState.values()) {
    if (s.mode === 'walk') {
      const k = Math.min(1, (now - s.t0) / NPC_STEP);
      s.fx = s.from[0] + (s.x - s.from[0]) * k; s.fy = s.from[1] + (s.y - s.from[1]) * k;
      if (k < 1) continue;
      s.fx = s.x; s.fy = s.y; s.mode = 'stand'; s.until = now + 600 + Math.random() * 2500;
      continue;
    }
    if (now < s.until || (s.hold && now < s.hold)) continue;
    if (s.mode === 'wave') { s.mode = 'stand'; s.until = now + 1500; continue; }
    // となりの マスへ 1歩（もとの 場所から 2マス いない）
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => { const x = s.x + dx, y = s.y + dy; return Math.abs(x - s.hx) <= 2 && Math.abs(y - s.hy) <= 1 && npcFree(x, y, s); });
    if (!dirs.length || Math.random() < .25) { s.until = now + 1500 + Math.random() * 2500; continue; }
    const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)];
    s.from = [s.x, s.y]; s.x += dx; s.y += dy; s.t0 = now; s.mode = 'walk';
    if (dx) s.face = dx < 0 ? 'left' : 'right';
  }
}
function drawNpc(s, cx, cy, now) {
  const im = npcImg(s.o.type); if (!im) return;
  const cw = im.width / 4, ch = im.height;
  const frame = s.mode === 'walk' ? (Math.floor(now / 230) % 2) : s.mode === 'wave' ? 3 : 2;
  const px = (s.fx + .5) * T - cx, py = (s.fy + .92) * T - cy, sc = T / 192;
  ctx.fillStyle = 'rgba(30,50,20,.22)'; ctx.beginPath(); ctx.ellipse(px, py, T * .26, T * .09, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(px, 0);
  if (s.face === 'right' && frame !== 3) ctx.scale(-1, 1);
  ctx.drawImage(im, frame * cw, 0, cw, ch, -cw * sc / 2, py - 244 * sc, cw * sc, ch * sc);
  ctx.restore();
  if (questOn(s)) { // 0.76.0：おねがいの しるし（ひきうける まえは ❗、ひきうけたら 💬）
    const by = py - 258 * sc + Math.sin(now / 300) * 3, r = T * .2;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#f0a020'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, by, r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.font = `bold ${Math.round(r * 1.25)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e8590c'; ctx.fillText(quest.base == null ? '！' : '…', px, by + 1);
  }
}
// ------------------------------------------------------------------ 0.76.0：島の なかまの「おねがい」（1しゅうかんに 1つ）
let quest = null, questBusy = false;
const weekNo = (d = new Date()) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2024, 0, 1)) / 86400000 / 7); // 2024-01-01 は 月よう
const sumOf = (o, f) => Object.values(o || {}).reduce((a, v) => a + (Number(f(v)) || 0), 0);
async function questCount(kind) {
  const g = (k) => store.get(`${book.id}/${k}`);
  if (kind === 'star' || kind === 'twostar') {
    let n = 0, need = kind === 'star' ? 1 : 2;
    for (const k of await store.list(`${book.id}/progress/`)) { const m = await store.get(k); if (m && typeof m === 'object') for (const u of Object.values(m)) if ((Number(u?.star) || 0) >= need) n++; }
    return n;
  }
  if (kind === 'fish') return sumOf((await g('tsuri'))?.book, (v) => v?.count);
  if (kind === 'fishNew') return Object.keys((await g('tsuri'))?.book || {}).length;
  if (kind === 'cafe') return Number((await g('cafe'))?.clears) || 0;
  if (kind === 'tenbou') return sumOf(await g('tenbou'), (v) => v?.clears);
  if (kind === 'sky') return Object.keys((await g('sky'))?.found || {}).length;
  if (kind === 'lib') return Object.keys((await g('library'))?.read || {}).length;
  if (kind === 'lab') return sumOf((await g('lab'))?.clears, (v) => v);
  if (kind === 'mushi') return Number((await g('mushi'))?.right) || 0;
  if (kind === 'mushiNew') { const r = await g('mushi'); return Object.keys(r?.book || {}).length + Object.keys(r?.others || {}).length; }
  if (kind === 'tower') return Number((await g('tower'))?.total) || 0;
  return 0;
}
// その おねがいが いま できるか（ぜんぶ よんだ・見つけた 子には 出さない）
async function questOk(q, type) {
  try {
    if (q.kind === 'lib') { const L = await import('./library.js?v=0.80.1'); const o = home.objects.find((x) => x.type === 'b_library'); return L.unlocked(o?.builtAt) > await questCount('lib'); }
    if (q.kind === 'mushiNew') { const M = await import('./ikimono.js?v=0.80.1'); return M.MUSHI.length + M.OTHERS.length > await questCount('mushiNew'); }
    if (q.kind === 'fishNew') { const F = await import('./tsuri.js?v=0.80.1'); return F.FISH.length > await questCount('fishNew'); }
  } catch { return false; }
  return !!type;
}
async function refreshQuest() {
  if (questBusy || visiting || !book) return; questBusy = true;
  try {
    const wk = weekNo(), cur = await store.get(`${book.id}/quest`);
    if (cur && cur.week === wk) { quest = cur; return; }
    const types = Object.keys(NPC_QUESTS).filter((t) => home.objects.some((o) => o.type === t));
    if (!types.length) { quest = null; return; }
    const type = types[wk % types.length], list = NPC_QUESTS[type], i = Math.floor(wk / types.length) % list.length;
    const q = (await questOk(list[i], type)) ? list[i] : QUEST_FALLBACK;
    quest = { week: wk, type, kind: q.kind, n: q.n, ask: q.ask, base: null, done: false };
    await store.set(`${book.id}/quest`, quest);
  } catch (e) { logErr('quest ' + (e?.message || e)); } finally { questBusy = false; }
}
const questOn = (s) => !visiting && quest && !quest.done && quest.week === weekNo() && s.o.type === quest.type;
async function questTalk(s) {
  const def = s.def, q = quest, unit = QUEST_UNIT[q.kind] || 'つ';
  const ask = q.ask.replace(/([☆★])を/g, '$1\u2060を'); // 「☆」と「を」の あいだで 改行しない
  if (q.base == null) {
    return openModal((m) => {
      m.append(h('h2', {}, `❗ ${def.name}の おねがい`), h('p', { class: 'body' }, ask),
        h('p', { class: 'body small' }, 'できたら また はなしかけてね。ごほうびは 🔮 ふしぎの かけら 1こ。こんしゅう だけの おねがいだよ（やらなくても だいじょうぶ）。'),
        h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'later', onclick: closeModal }, 'あとで'),
          h('button', { class: 'btn go', 'data-act': 'accept', 'data-default': '', onclick: async () => {
            quest = { ...q, base: await questCount(q.kind) }; await store.set(`${book.id}/quest`, quest);
            message(def.name, 'ありがとう！ たのしみに まって いるね。');
          } }, 'ひきうける')));
    });
  }
  const got = (await questCount(q.kind)) - q.base;
  if (got < q.n) {
    const tip = def.lines[(s.n = ((s.n ?? -1) + 1) % def.lines.length)];
    return message(`${def.name}の おねがい`, `${ask}\nいま ${Math.max(0, got)}${unit}。あと ${q.n - Math.max(0, got)}${unit}！\n\n💡 ${tip}`);
  }
  quest = { ...q, done: true }; await store.set(`${book.id}/quest`, quest);
  wallet = await store.update(`${book.id}/wallet`, (w) => { const y = structuredClone(w || { coin: 0, materials: {} }); y.materials = y.materials || {}; y.materials[KK] = (y.materials[KK] || 0) + 1; return y; }, { fallback: { coin: 0, materials: {} } });
  renderHud();
  message(`${def.name}`, 'ありがとう！ おねがいを かなえて くれたね。\nおれいに 🔮 ふしぎの かけらを 1こ どうぞ。\n（こうかんじょの「🔮 かけら」で つかえるよ）');
}
function npcTalk(s) {
  s.mode = 'wave'; s.until = performance.now() + 2500; s.hold = 0;
  // おねがいが まだ きまって いない・週が かわった ときは、きめてから はなす
  if (!visiting && !questBusy && (!quest || quest.week !== weekNo())) { quest = null; return refreshQuest().then(() => npcSay(s)); }
  npcSay(s);
}
// 0.78.0：建物の 入口を「ロビー」に。その 建物の なかまが 出むかえて、こつを 1つ（今週の おねがいが あれば それ）を 話す
function lobby(m, type) {
  const def = NPCS[type]; if (!def) return;
  const kids = [...m.children].filter((c) => c.tagName !== 'H2' && !c.classList.contains('mclose'));
  const cv = h('canvas', { class: 'lb-npc', width: '192', height: '256', 'aria-hidden': 'true' });
  const im = new Image(); im.onload = () => { try { cv.getContext('2d').drawImage(im, im.width * 3 / 4, 0, im.width / 4, im.height, 0, 0, 192, 256); } catch {} }; im.src = def.src;
  const qOn = !visiting && quest && !quest.done && quest.week === weekNo() && quest.type === type;
  const say = qOn ? h('div', { class: 'lb-bubble q' }, h('b', {}, '❗ こんしゅうの おねがい'), h('span', {}, quest.ask.replace(/([☆★])を/g, '$1\u2060を')),
      h('button', { class: 'btn small go', type: 'button', 'data-act': 'lbquest', onclick: () => questTalk({ def, n: -1 }).catch((e) => logErr('lbquest ' + (e?.message || e))) }, quest.base == null ? 'おねがいを きく' : 'どうなったか 話す'))
    : h('div', { class: 'lb-bubble' }, '💡 ' + def.lines[Math.floor(Math.random() * def.lines.length)]);
  m.classList.add('lobby');
  m.append(h('div', { class: 'lb-body' }, h('div', { class: 'lb-side' }, say, cv, h('b', { class: 'lb-name' }, def.name)), h('div', { class: 'lb-main' }, ...kids)));
}
function npcSay(s) {
  if (questOn(s)) return questTalk(s).catch((e) => logErr('questTalk ' + (e?.message || e)));
  const line = s.def.lines[(s.n = ((s.n ?? Math.floor(Math.random() * s.def.lines.length)) + 1) % s.def.lines.length)];
  message(s.def.name, line);
}

function drawHero(px, py, now) {
  // px, py は足元の位置
  const walking = player.moving;
  const frame = walking ? 1 : 0;
  ctx.fillStyle = 'rgba(30,50,20,.25)'; ctx.beginPath(); ctx.ellipse(px, py, T * .28, T * .1, 0, 0, 7); ctx.fill();
  if (heroParts) { heroParts.draw(ctx, px, py, player.dir, frame, T / 192); return; }
  // 予備の主人公（共通部品 /common/hero/ が読めないときだけ）
  const bob = walking ? -Math.abs(Math.sin((now - player.t0) / STEP_MS * Math.PI)) * T * .06 : 0;
  const lift = player.step ? 1 : -1;
  ctx.fillStyle = '#3b5998';
  if (walking) { ctx.fillRect(px - T * .14, py - T * .2 + lift * 2, T * .1, T * .18); ctx.fillRect(px + T * .04, py - T * .2 - lift * 2, T * .1, T * .18); }
  else { ctx.fillRect(px - T * .14, py - T * .2, T * .1, T * .18); ctx.fillRect(px + T * .04, py - T * .2, T * .1, T * .18); }
  ctx.fillStyle = '#f26b5b'; roundRect(px - T * .22, py - T * .62 + bob, T * .44, T * .46, T * .14); ctx.fill();
  ctx.fillStyle = '#ffe0bd'; ctx.beginPath(); ctx.arc(px, py - T * .82 + bob, T * .25, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a3426'; ctx.beginPath(); ctx.arc(px, py - T * .9 + bob, T * .25, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#3a3226';
  const ex = { down: 0, up: 0, left: -.1, right: .1 }[player.dir];
  if (player.dir !== 'up') {
    if (player.dir !== 'right') { ctx.beginPath(); ctx.arc(px + (ex - .08) * T, py - T * .8 + bob, T * .03, 0, 7); ctx.fill(); }
    if (player.dir !== 'left') { ctx.beginPath(); ctx.arc(px + (ex + .08) * T, py - T * .8 + bob, T * .03, 0, 7); ctx.fill(); }
  }
}

function draw(now) {
  if (scene === 'room') return drawRoom(now);
  const [cx, cy] = camera();
  drawGround(now, cx, cy);
  drawEditUnder(now, cx, cy);
  // 奥から順に描く（足元の y が小さい順）
  const items = home.objects.map((o) => ({ o, z: o.y + OBJECT_TYPES[o.type].h - (OBJECT_TYPES[o.type].solid ? 0 : 5) }));
  items.push({ hero: true, z: player.fy + 1 - 0.01 });
  if (friendHero) items.push({ friend: true, z: friendHero.y + 1 - 0.015 });
  if (!editMode) { npcsTick(now); for (const s of npcState.values()) items.push({ npc: s, z: s.fy + 1 - 0.012 }); }
  const mt = monTile(); if (mt && monImgs[monMonth()] && !treeTile()) items.push({ mon: mt, z: mt[1] + 1 - 0.02 });
  items.sort((a, b) => a.z - b.z);
  labelQueue = [];
  for (const it of items) {
    if (it.hero) { drawHero((player.fx + .5) * T - cx, (player.fy + .92) * T - cy, now); continue; }
    if (it.friend) { drawFriend(cx, cy); continue; }
    if (it.npc) { drawNpc(it.npc, cx, cy, now); continue; }
    if (it.mon) { drawMon(it.mon, cx, cy); continue; }
    const o = it.o, t = OBJECT_TYPES[o.type];
    const px = o.x * T - cx, py = o.y * T - cy;
    if (o.type === 'board') drawBoard(o, px, py, now);
    else if (o.type === 'balloon') drawBalloon(o, t, px, py, now);
    else if (o.type === 'lot') drawLot(o, t, px, py);
    else if (o.type === 'lawn') { if (editMode?.kind === 'lawn') { ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; roundRect(px + 4, py + 4, t.w * T - 8, t.h * T - 8, T * .3); ctx.stroke(); ctx.setLineDash([]); } }
    else if (o.type === 'plaza') drawPlaza(o, t, px, py, now);
    else drawBuilding(o, t, px, py, now);
  }
  drawGate(now);
  if (visiting && !photoMode) { // なまえの ふだは いちばん 上に（しゃしんを とる ときは 出さない）
    drawNameTag(book?.name || 'わたし', profile?.color, (player.fx + .5) * T - cx, (player.fy - .55) * T - cy);
    if (friendHero) drawNameTag(friendHero.name, friendHero.color, (friendHero.x + .5) * T - cx, (friendHero.y - .55) * T - cy);
  }
  drawEditOver(now, cx, cy);
  drawBuildFx(now, cx, cy);
  drawBalloonHint(now, cx, cy);
  // 名札（主人公の体に重なるものはうすく）
  const hx = (player.fx + .5) * T - cx, hy = (player.fy + .92) * T - cy;
  const q = labelQueue; labelQueue = null;
  for (const [text, x, y, color] of q) {
    const over = Math.abs(x - hx) < T * 1.1 && y > hy - T * 1.45 && y < hy + T * .1;
    drawLabelNow(text, x, y, color, over ? .25 : 1);
  }
  // 調べられる建物の名前
  const f = !editMode && !player.moving && !modalOpen && facingObject();
  const hint = document.getElementById('hint');
  if (f) { hint.textContent = f.npc ? `${f.npc.def.name}と はなす` : `${f.gate ? 'イベントの モニュメント' : OBJECT_TYPES[f.type].name}を しらべる`; hint.classList.add('show'); }
  else hint.classList.remove('show');
}

function loop(now) {
  update(now);
  draw(now);
  requestAnimationFrame(loop);
}

// ------------------------------------------------------------------ 画面（ダイアログ）
const layer = document.getElementById('layer');
let modalOpenedAt = 0;
function openModal(build) {
  modalOpen = true; heldDir = null; pathQueue = [];
  layer.replaceChildren();
  const box = document.createElement('div'); box.className = 'modal';
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  layer.append(box); layer.classList.add('show');
  build(box);
  // 0.29.0：右上に いつも「✕ とじる」（Esc と 同じ。14-7）。小窓が data-noclose を つけたら 出さない
  if (!box.dataset.noclose && !box.querySelector('.mclose')) {
    const x = document.createElement('button'); x.type = 'button'; x.className = 'mclose'; x.textContent = '✕ とじる'; x.setAttribute('aria-label', 'とじる');
    x.addEventListener('click', () => closeModal()); box.prepend(x);
  }
  modalOpenedAt = performance.now();
  // はじめに選ばれているボタン（data-default があればそれ、なければ最後のボタン）
  requestAnimationFrame(() => focusButton(box.querySelector('[data-default]:not([disabled])') || buttonsIn(box).pop()));
}
function closeModal() {
  if (layer.querySelector('.lift')) return; // 気球が飛び立っているあいだは閉じない
  layer.classList.remove('show'); layer.replaceChildren(); modalOpen = false;
  document.activeElement?.blur?.();
}
function buttonsIn(m) { return [...m.querySelectorAll('button:not([disabled]), a.btn')]; }
function focusButton(b) {
  if (!b) return;
  layer.querySelectorAll('.kfocus').forEach((x) => x.classList.remove('kfocus'));
  b.classList.add('kfocus');
  b.focus({ preventScroll: true });
}

// 小窓のキー操作：←→↑↓ でボタンを選ぶ／Enter・スペースで決定／Esc で閉じる
// 島めぐりなど、小窓ごとの操作（m._key）が先に受け取る
function modalKey(e0) {
  const m = layer.querySelector('.modal');
  if (!m) return;
  // 文字を入れているときは、矢印・スペース・Enter を 入力欄に まかせる（Esc だけ 小窓を とじる）
  if (e0.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e0.target.tagName) && e0.key !== 'Escape') return;
  // 0.51.0：Backspace でも とじる・もどる（Esc と おなじ。Enter で はいる の はんたい。2026-12-04 依頼者）
  let e = e0;
  if (e0.key === 'Backspace') { e0.preventDefault(); if (e0.repeat) return; e = new KeyboardEvent('keydown', { key: 'Escape' }); }
  const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' ', 'Escape', 'Tab'];
  if (!keys.includes(e.key)) return;
  e.preventDefault(); // ボタンの二重決定やページのスクロールを防ぐ
  if (m._key && m._key(e)) return;
  if (e.key === 'Escape') { closeModal(); return; }
  if (e.key === 'Enter' || e.key === ' ') {
    if (e.repeat || performance.now() - modalOpenedAt < 250) return; // 開いた直後の押しっぱなしを無視
    const a = document.activeElement;
    (m.contains(a) && (a.tagName === 'BUTTON' || a.matches('a.btn')) ? a : (m.querySelector('[data-default]:not([disabled])') || buttonsIn(m).pop()))?.click();
    return;
  }
  // 中身が長いとき（掲示板）は ↑↓ で読み進める
  const scroller = m.querySelector('[data-scroll]');
  if (scroller && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && scroller.scrollHeight > scroller.clientHeight + 4) {
    const before = scroller.scrollTop;
    scroller.scrollBy({ top: e.key === 'ArrowDown' ? 90 : -90, behavior: 'smooth' });
    if (Math.abs(before - (e.key === 'ArrowDown' ? scroller.scrollHeight - scroller.clientHeight : 0)) > 2) return;
  }
  const btns = buttonsIn(m);
  if (!btns.length) return;
  let i = btns.indexOf(document.activeElement);
  const back = e.key === 'ArrowLeft' || e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey);
  i = i < 0 ? 0 : (i + (back ? -1 : 1) + btns.length) % btns.length;
  focusButton(btns[i]);
}
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue; // null・false の 属性は つけない
    if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
  }
  for (const c of kids) if (c != null) e.append(c);
  return e;
}
function message(title, body) {
  openModal((m) => m.append(h('h2', {}, title), h('p', { class: 'body' }, body),
    h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる'))));
}

// 先生のお知らせ（クラスに入っていれば先生のシートから。なければ はじめの お知らせ）
function notices() { return cls?.notices?.length ? cls.notices : SAMPLE_NOTICES; }
function unreadCount() {
  return notices().filter((n) => !home.readNotices.includes(n.id)).length;
}

function openBoard() {
  openModal((m) => {
    m.append(h('h2', {}, '📌 けいじばん'));
    const list = h('div', { class: 'notices', 'data-scroll': '1' });
    if (cls?.className) m.append(h('p', { class: 'body small' }, `${cls.className}の おしらせ`));
    for (const n of notices()) {
      const unread = !home.readNotices.includes(n.id);
      list.append(h('article', { class: 'notice' + (unread ? ' unread' : '') },
        h('div', { class: 'ndate' }, n.date.replace(/^\d+-0?(\d+)-0?(\d+)$/, '$1がつ $2にち'), unread ? h('span', { class: 'new' }, 'あたらしい') : null),
        h('h3', {}, n.title), h('p', {}, ...linkify(n.body))));
    }
    const ev = activeEvent() || unclaimedEvent();
    if (ev) m.append(eventCard(ev));
    if (ev && ev.done >= ev.goal && !claimedEvents.includes(ev.id)) m.append(h('div', { class: 'row' }, h('button', { class: 'btn go', 'data-act': 'evclaim', onclick: () => { closeModal(); claimEvent(ev); } }, '🎁 ごほうびを うけとる')));
    if (cls?.timetable && !cls.invalid) m.append(h('div', { class: 'row' }, h('button', { class: 'btn go', 'data-act': 'timetable', onclick: openTimetable }, '📅 じかんわりを みる')));
    m.append(list, h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる')));
    home.readNotices = [...new Set([...home.readNotices, ...notices().map((n) => n.id)])].slice(-200);
    saveHome();
  });
}

/** おしらせの 文の中の https:// を、押せる リンクにする（先生が 共有リンクを 書いたとき） */
function linkify(text) {
  const out = [];
  String(text || '').split(/(https:\/\/[^\s　]+)/).forEach((part, i) => {
    if (i % 2) out.push(h('a', { href: part, target: '_blank', rel: 'noopener noreferrer' }, 'ひらく 🔗'));
    else if (part) out.push(part);
  });
  return out;
}

/** じかんわり：画像は そのまま見せる。PDF は「ひらく」で べつの画面に ひらく */
function openTimetable() {
  openModal(async (m) => {
    m.className = 'modal build tt';
    const box = h('div', { class: 'ttbox', 'data-scroll': '1' }, h('p', { class: 'body' }, 'よみこんで いるよ…'));
    const close = h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる');
    m.append(h('h2', {}, '📅 じかんわり'), box, h('div', { class: 'row end' }, close));
    try {
      const tt = await classroom.loadTimetable(book.id);
      if (!tt) throw new Error('まだ じかんわりが ないよ。');
      const bin = atob(tt.data), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes], { type: tt.mime }));
      const when = new Date(tt.updated);
      const stamp = isNaN(when) ? '' : `${when.getMonth() + 1}がつ ${when.getDate()}にちに せんせいが いれたよ`;
      box.replaceChildren(h('p', { class: 'body small' }, stamp));
      if (tt.mime.startsWith('image/')) box.append(h('img', { class: 'ttimg', src: url, alt: 'じかんわり' }));
      else {
        const a = h('a', { class: 'btn go', href: url, target: '_blank', rel: 'noopener', 'data-act': 'open-pdf' }, '📄 じかんわりを ひらく');
        box.append(a, h('p', { class: 'body small' }, 'べつの がめんで ひらくよ。みおわったら もどってきてね。'));
        requestAnimationFrame(() => focusButton(a));
      }
    } catch (e) {
      box.replaceChildren(h('p', { class: 'body', style: 'grid-column:1/-1' }, (e && e.message) || 'じかんわりを よみこめなかったよ。'));
    }
  });
}

function interact(o) {
  if (o.npc) return npcTalk(o.npc);
  const t = OBJECT_TYPES[o.type];
  if (visiting && o.type === 'house' && visiting.hasRoom) return enterRoom(); // v0.54.0：ともだちの へやは 見るだけ
  if (visiting) return message(`${visiting.name}の しま`, `${t?.name || ''}だね。ともだちの しまは みるだけ だよ。`);
  if (o.type === 'board') return openBoard();
  if (o.type === 'todo') return openTodo();
  if (o.type === 'balloon') return openIslands();
  if (o.type === 'school') return openSchool();
  if (o.gate) return openEvent();
  if (o.type === 'house') return enterRoom();
  if (o.type === 'kisekae') return openKisekae();
  if (o.type === 'lot') return openBuild(o);
  if (o.type === 'exchange') return openExchange();
  if (o.type === 'gacha') return openGacha();
  if (o.type === 'b_hanabatake' && PLANTS.ready) return openGarden(o);
  if (o.type === 'b_lab') return import('./lab.js?v=0.80.1').then((x) => x.openLab({ h, openModal, closeModal, store, bookId: book.id, note, wallet: () => wallet, spendTicket: spendPlayTicket, addCoin, cls }));
  if (o.type === 'b_library') return import('./library.js?v=0.80.1').then((x) => x.openLibrary({ h, openModal, closeModal, store, bookId: book.id, note, builtAt: o.builtAt, addCoin }));
  if (o.type === 'b_tsuribori') return import('./tsuri.js?v=0.80.1').then((x) => x.openTsuri({ h, openModal, closeModal, store, bookId: book.id, note, wallet: () => wallet, spendTicket: spendPlayTicket, addCoin, cls }));
  if (o.type === 'b_ikimonokan') return import('./ikimono.js?v=0.80.1').then((x) => x.openIkimono({ lobby: (m) => lobby(m, 'b_ikimonokan'), h, openModal, closeModal, store, bookId: book.id, note, wallet: () => wallet, spendTicket: spendPlayTicket, addCoin, cls }));
  if (o.type === 'b_tower') return Promise.all([import('./tower.js?v=0.80.1'), import('./cafe.js?v=0.80.1'), import('./lab.js?v=0.80.1')]).then(([x, c, l]) => x.openTower({ // 0.50.0
    lobby: (m) => lobby(m, 'b_tower'), h, openModal, closeModal, store, bookId: book.id, note, grade: Number(cls?.settings?.grade || profile?.grade || book.grade) || 1,
    grantTicket: async (n) => { await addWallet((w) => { w.materials[PLAY_TICKET] = Math.min(PLAY_MAX, (w.materials[PLAY_TICKET] || 0) + n); }); renderHud(); },
    kigoUrl: 'https://hatenaria.github.io/shakai/data/kigo.js', cafeMenu: c.MENU, magnetItems: l.MAGNET_ITEMS, eigoBase: 'https://hatenaria.github.io/eigo/' }));
  if (o.type === 'b_petshop') return openPetShop(); // 0.72.0
  if (o.type === 'b_cafe') return import('./cafe.js?v=0.80.1').then((x) => x.openCafe({ lobby: (m) => lobby(m, 'b_cafe'), h, openModal, closeModal, store, bookId: book.id, note, addCoin })); // 0.49.0
  if (o.type === 'b_tenboudai') return import('./tenbou.js?v=0.80.1').then((x) => { // 0.49.0
    let mx = 0, my = 0; for (const k of home.map?.land || []) { const [lx, ly] = String(k).split(',').map(Number); mx = Math.max(mx, lx + 1); my = Math.max(my, ly + 1); }
    return x.openTenbou({ lobby: (m) => lobby(m, 'b_tenboudai'), h, openModal, closeModal, store, bookId: book.id, note, addCoin, objects: home.objects, TYPES: OBJECT_TYPES, mapW: mx || undefined, mapH: my || undefined });
  });
  if (o.type === 'b_planetarium') return import('./planetarium.js?v=0.80.1').then((x) => x.openPlanetarium({ h, openModal, closeModal, store, bookId: book.id, note, addCoin }));
  if (t.built) return message(t.name, BUILDABLES.find((b) => b.type === o.type)?.desc || '');
  if (t.soon) return message(t.name, 'いま じゅんびちゅう だよ。もうすこし まってね。');
}


/** コインを たす（建物の ごほうび など。0.36.0） */
async function addCoin(n) {
  wallet = await store.update(`${book.id}/wallet`, (w) => { w = w || { coin: 0, materials: {} }; w.coin = (w.coin || 0) + n; return w; }, { fallback: { coin: 0, materials: {} } });
  renderHud();
}
// ------------------------------------------------------------------ そだつ はなばたけ（0.35.0）
const dayNo = (d) => { const x = new Date(d); return Math.floor(new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime() / 86400000); };
// 0.80.0：みずを やった かずで すすむ。0.79 までの はたけ（w が ない）は まいてからの 日数の だんかいを うつす
function plantWater(p) {
  if (Number.isFinite(p.w)) return p.w;
  const n = dayNo(new Date()) - dayNo(p.at); let st = 0; PLANTS.oldDays.forEach((d, i) => { if (n >= d) st = i; });
  return PLANTS.water[st];
}
function plantStage(p) {
  const w = plantWater(p); let st = 0; PLANTS.water.forEach((d, i) => { if (w >= d) st = i; });
  return { st, w, next: st < PLANTS.water.length - 1 ? PLANTS.water[st + 1] - w : 0 };
}
// きょう どこかの 島で まなんだか（grantDailyTickets と 同じ 見かた）
async function studiedToday() {
  const today = gDay();
  for (const k of await store.list(`${book.id}/learning/`)) {
    const L = await store.get(k); if (L && Array.isArray(L.sessions) && L.sessions.some((x) => { const d = new Date(x.at); return !isNaN(d) && gDay(d) === today; })) return true;
  }
  return false;
}
// たね（p1/garden：seeds・sold〔その日に うった かず〕）
const gardenKey = () => `${book.id}/garden`;
async function gardenGet() { const g = await store.get(gardenKey()); return g && typeof g === 'object' ? g : {}; }
const seedSoldToday = (g) => (g.sold && g.sold.day === gDay() ? g.sold.n : 0);
const plantImgs = {};
function plantSprite(o) {
  const key = o.plant ? `hana_${o.plant.kind}_${plantStage(o.plant).st + 1}` : 'hana_asagao_1'; // たねを まく まえ・とった あとは 土だけの はたけ
  if (plantImgs[key] === undefined) { plantImgs[key] = null; const im = new Image(); im.onload = () => { plantImgs[key] = im; }; im.src = `assets/home/${key}.webp?v=0.80.1`; }
  return plantImgs[key];
}
async function openGarden(o) {
  const p = o.plant, g = await gardenGet(), seeds = g.seeds || {};
  const close = h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'とじる');
  if (!p) {
    return openModal((m) => {
      m.className = 'modal build';
      m.append(h('h2', {}, '🌱 なにを そだてる？'), h('p', { class: 'body small' }, 'しまで まなんだ 日は、1かい みずが やれるよ。みずを やると そだって いくよ。'),
        h('div', { class: 'hopts' }, ...Object.entries(PLANTS.kinds).map(([k, v]) => h('button', { class: 'btn go', 'data-plant': k, onclick: async () => {
          const own = (seeds[k] || 0) > 0;
          if (own) await store.update(gardenKey(), (x) => { x = x && typeof x === 'object' ? x : {}; x.seeds = { ...(x.seeds || {}) }; x.seeds[k] = Math.max(0, (x.seeds[k] || 0) - 1); return x; }, { fallback: {} });
          o.plant = { kind: k, at: new Date().toISOString(), w: 0 }; await saveHome(); closeModal();
          note(own ? `じぶんで とった ${v.name}の たねを まいたよ` : `${v.name}の たねを まいたよ`);
        } }, `🌱 ${v.name}`, (seeds[k] || 0) > 0 ? h('small', {}, `（とった たね ${seeds[k]}こ）`) : null))),
        h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'やめる')));
    });
  }
  const kind = PLANTS.kinds[p.kind], { st, next } = plantStage(p), last = st === PLANTS.stages.length - 1;
  const first = !(home.garden && home.garden[p.kind]); // はじめて そだてる 植物だけ 予想を 出す
  const today = gDay(), wateredToday = p.wd === today, canWater = !last && !wateredToday && (freeOn() || await studiedToday());
  const guessOf = (i) => { const a = PLANTS.guess[i].slice(); if (i === 2 && p.kind === 'asagao') a[0] = PLANTS.guessAsagao2; return a; };
  // 前の だんかいの 予想の 答え合わせ（1回だけ）
  let check = null;
  if (p.g && st > p.g.s && !p.g.shown) {
    const ok = p.g.a === 0, right = guessOf(p.g.s)[0];
    check = h('div', { class: 'gcheck' + (ok ? ' ok' : '') }, h('b', {}, ok ? '🎯 よそう どおり！' : '🔍 こたえあわせ'), h('div', {}, ok ? right : `ほんとうは「${right}」だったね。`));
    p.g.shown = true; await saveHome();
  }
  const shuffled = (i) => { const a = guessOf(i).map((t, k) => [t, k]); const r = (dayNo(p.at) + i) % 3; return [...a.slice(r), ...a.slice(0, r)]; };
  openModal((m) => {
    m.className = 'modal build garden';
    const guessBox = first && (!p.g || p.g.s !== st) ? h('div', { class: 'gguess' },
      h('div', { class: 'xlabel' }, last ? `🤔 とれた たねを まくと、どう なると おもう？` : '🤔 つぎは どう なると おもう？'),
      h('div', { class: 'hopts' }, ...shuffled(st).map(([t, k]) => h('button', { class: 'btn', 'data-guess': String(k), onclick: async () => { p.g = { s: st, a: k }; await saveHome(); openGarden(o); } }, t))))
      : p.g && p.g.s === st && !last ? h('p', { class: 'body small gmine' }, `よそう：${guessOf(st)[p.g.a]}（つぎの だんかいで こたえあわせ）`) : null;
    const waterBtn = last ? null : h('button', { class: 'btn go', 'data-act': 'water', ...(canWater ? {} : { disabled: '' }), onclick: async () => {
      p.w = plantWater(p) + 1; p.wd = today; await saveHome(); closeModal();
      const s2 = plantStage(p);
      note(s2.st > st ? `💧 みずを やったよ。${PLANTS.stages[s2.st]}に なった！` : `💧 みずを やったよ。あと ${s2.next}かい で ${PLANTS.stages[s2.st + 1]}`);
    } }, wateredToday ? '💧 きょうは やったよ' : '💧 みずを やる');
    const why = last ? 'たねを とって、また まけるよ。' : wateredToday ? `あした また みずを やろう。あと ${next}かい で ${PLANTS.stages[st + 1]}。`
      : canWater ? `みずを やると すすむよ。あと ${next}かい で ${PLANTS.stages[st + 1]}。` : `きょう しまで 1もん まなぶと、みずが やれるよ。あと ${next}かい で ${PLANTS.stages[st + 1]}。`;
    m.append(h('h2', {}, `🌷 ${kind.name}（${PLANTS.stages[st]}）`),
      h('div', { class: 'gwrap' },
        h('img', { class: 'gpic', src: `assets/home/obs_${p.kind}_${st + 1}.webp?v=0.80.1`, alt: `${kind.name}の ${PLANTS.stages[st]}` }),
        h('div', { class: 'gside' },
          h('div', { class: 'gstages' }, ...PLANTS.stages.map((n, i) => h('span', { class: 'gst' + (i < st ? ' done' : i === st ? ' now' : '') }, n))),
          check, h('p', { class: 'body' }, kind.tip[st]), h('p', { class: 'body small' }, why), guessBox)),
      h('div', { class: 'row end' },
        last ? h('button', { class: 'btn go', 'data-act': 'harvest', ...(first && !(p.g && p.g.s === st) ? { disabled: '' } : {}), onclick: async () => {
          const right = guessOf(5)[0], ok = p.g && p.g.a === 0;
          home.garden = home.garden || {}; home.garden[p.kind] = (home.garden[p.kind] || 0) + 1;
          o.plant = null; o.plantEmpty = true; await saveHome();
          const g2 = await store.update(gardenKey(), (x) => { x = x && typeof x === 'object' ? x : {}; x.seeds = { ...(x.seeds || {}) }; x.seeds[p.kind] = (x.seeds[p.kind] || 0) + PLANTS.seedGet; return x; }, { fallback: {} });
          closeModal();
          message(`🌰 たねが ${PLANTS.seedGet}こ とれたよ`, (first ? (ok ? '🎯 よそう どおり！ ' : '') + `とれた たねを まくと、${right}よ。` : '') + `${kind.name}の たねは ${g2.seeds[p.kind]}こ。1こ まいて また そだてよう。あまった たねは こうかんじょで うれるよ。`);
        } }, '🌰 たねを とる') : waterBtn, close));
  });
}

// ------------------------------------------------------------------ 建物を建てる（空き地）・こうかんじょ
const costParts = (cost) => Object.entries(cost).map(([k, n]) => ({ k, n, have: k === 'coin' ? (wallet?.coin || 0) : (wallet?.materials?.[k] || 0) }));
const costLabel = (k) => (k === 'coin' ? '🪙' : MATERIALS[k]?.icon || k);
// 素材の小さな絵（絵がなければ絵文字）
function matIcon(k) {
  const m = MATERIALS[k];
  if (!m?.img) return document.createTextNode(costLabel(k));
  return h('img', { class: 'micon', src: m.img, alt: m.name });
}
const matIconHtml = (k) => (MATERIALS[k]?.img ? `<img class="micon" src="${MATERIALS[k].img}" alt="${MATERIALS[k].name}">` : (MATERIALS[k]?.icon || k));
// 0.70.8：先生の 冒険の書の「ためし けんちく」（せってい で オン）：コインと そざいを つかわずに たてる・ひろげる・かぐを おく。子どもの 冒険の書では うごかない
const freeOn = () => !!(cls && cls.teacher && settings && settings.freeBuild);
const affordable = (cost) => freeOn() || costParts(cost).every((c) => c.have >= c.n);

// ---- その場で こうかん（0.53.0）：たりない そざいを、ほかの そざい 3こ → 1こ で うめる。コインは こうかんでは たすけない
// 計画：{ ok:たりる, trades:[{give,n,get,m}], coinShort, matShort:{k:n}（こうかんしても たりない）, need:{k:n}（はじめに たりない） }
function planTrade(cost) {
  const have = (k) => (k === 'coin' ? (wallet?.coin || 0) : (wallet?.materials?.[k] || 0));
  const need = {}; let coinShort = 0;
  for (const [k, n] of Object.entries(cost)) { const d = n - have(k); if (d > 0) { if (k === 'coin') coinShort = d; else need[k] = d; } }
  const spare = {};
  for (const k of Object.keys(MATERIALS)) if (!MATERIALS[k].rare && !need[k]) spare[k] = Math.max(0, have(k) - (cost[k] || 0));
  const got = {}, gave = {}, matShort = {};
  for (const [k, d] of Object.entries(need)) {
    if (MATERIALS[k]?.rare) { matShort[k] = d; continue; }
    for (let i = 0; i < d; i++) {
      const src = Object.keys(spare).filter((x) => spare[x] >= EXCHANGE_RATE).sort((a, b) => spare[b] - spare[a])[0];
      if (!src) { matShort[k] = d - i; break; }
      spare[src] -= EXCHANGE_RATE; gave[`${src}>${k}`] = (gave[`${src}>${k}`] || 0) + 1; got[k] = (got[k] || 0) + 1;
    }
  }
  const trades = Object.entries(gave).map(([key, m]) => { const [give, get] = key.split('>'); return { give, n: m * EXCHANGE_RATE, get, m }; });
  return { ok: !coinShort && !Object.keys(matShort).length, trades, coinShort, matShort, need };
}
const canGet = (cost) => freeOn() || affordable(cost) || planTrade(cost).ok;
// こうかんして から はらう（1回の 書きこみで。とちゅうで たりなく なったら 何も しない）
async function payCost(cost, trades = []) {
  if (freeOn()) return; // 先生の ためし けんちく：へらさない
  wallet = await store.update(`${book.id}/wallet`, (w) => {
    const x = structuredClone(w || { coin: 0, materials: {} }); x.materials = x.materials || {};
    for (const t of trades) {
      if ((x.materials[t.give] || 0) < t.n) throw new Error('たりない');
      x.materials[t.give] -= t.n; x.materials[t.get] = (x.materials[t.get] || 0) + t.m;
    }
    for (const [k, n] of Object.entries(cost)) {
      const have = k === 'coin' ? (x.coin || 0) : (x.materials[k] || 0);
      if (have < n) throw new Error('たりない');
      if (k === 'coin') x.coin = have - n; else x.materials[k] = have - n;
    }
    return x;
  }, { fallback: { coin: 0, materials: {} } });
}
const matLine = (k, n) => h('span', { class: 'tmat' }, k === 'coin' ? '🪙' : matIcon(k), ` ${k === 'coin' ? '' : MATERIALS[k]?.name + ' '}${n}${k === 'coin' ? '' : 'こ'}`);
// たりない ときの 説明と こうかんの 計画（たりて いれば null）
function tradeBox(cost, verb) {
  if (affordable(cost)) return null;
  const pl = planTrade(cost), box = h('div', { class: 'tradebox' });
  const shorts = [...(pl.coinShort ? [['coin', pl.coinShort]] : []), ...Object.entries(pl.need)];
  box.append(h('div', { class: 'tshort' }, h('b', {}, 'たりないよ：'), ...shorts.map(([k, n]) => h('span', {}, matLine(k, `あと ${n}`)))));
  if (pl.ok) {
    box.append(h('div', { class: 'tok' }, `こうかん すれば ${verb}よ！`),
      ...pl.trades.map((t) => h('div', { class: 'tline' }, matLine(t.give, t.n), h('span', { class: 'tarrow' }, ' → '), matLine(t.get, t.m))),
      h('div', { class: 'tnote' }, `（そざい ${EXCHANGE_RATE}こで 1こ。すこし そんを するよ）`));
  } else {
    const left = Object.entries(pl.matShort);
    if (left.length) box.append(h('div', { class: 'tng' }, 'こうかん しても たりないよ。', ...left.map(([k, n]) => h('span', {}, matLine(k, `あと ${n}`))), '　しまで あつめてこよう。'));
    if (pl.coinShort) box.append(h('div', { class: 'tng' }, `コインは こうかん できないよ。しまで がくしゅう すると もらえるよ。`));
  }
  return box;
}
// かう・たてる 前の たしかめ（たりない ときは こうかんの 計画を 見せる）
function confirmPay({ title, cost, verb, yes, onYes, onNo }) {
  const pay = costParts(cost).map((c) => `${costLabel(c.k)} ${c.n}`).join('　');
  const ok = affordable(cost), pl = ok ? null : planTrade(cost), can = ok || pl.ok;
  openModal((m) => {
    m.className = 'modal build';
    m.append(h('h2', {}, title), h('p', { class: 'body' }, `${pay}\nを つかうよ。`));
    const tb = tradeBox(cost, verb); if (tb) m.append(tb);
    m.append(h('div', { class: 'row end' },
      h('button', { class: 'btn', 'data-act': 'back', ...(can ? {} : { 'data-default': '' }), onclick: onNo }, 'やめる'),
      can ? h('button', { class: 'btn go', 'data-act': 'yes', 'data-default': '', onclick: () => onYes(ok ? [] : pl.trades) }, ok ? yes : `こうかんして ${yes}`) : null));
  });
}

// 0.75.3：たてる 画面も ショーウインドウ（えらぶと 左に 大きく、下に「なにが できるか」）
function openBuild(lot, sel = null) {
  openShowcase({ title: '🔨 なにを たてる？', verb: 'たてる', verb2: 'たてられる', attr: 'data-build', backAct: 'close', backLabel: 'とじる', back: closeModal,
    sub: freeOn() ? '🧪 先生の ためし けんちく：コインと そざいを つかわずに たてられます（せってい で きりかえ）。' : 'コインと しまで あつめた そざいで たてられるよ。',
    note: 'たてたい ものを えらんでね。えらぶと、なにが できるかが 出るよ。',
    buy: (type, tr) => { const b = BUILDABLES.find((x) => x.type === type); return tr ? doBuild(lot, b, tr) : confirmBuild(lot, b); },
    items: BUILDABLES.map((b) => { const t = OBJECT_TYPES[b.type]; return { key: b.type, name: t.name, src: t.sprite?.src || null, cost: b.cost, desc: b.desc, soon: !!t.artSoon,
      extra: NPCS[b.type] ? `🙋 ${NPCS[b.type].name}が くるよ` : null }; }) }, sel);
}

function confirmBuild(lot, b) {
  const t = OBJECT_TYPES[b.type];
  confirmPay({ title: `${t.name}を たてる？`, cost: b.cost, verb: 'たてられる', yes: 'たてる！', onYes: (tr) => doBuild(lot, b, tr), onNo: () => openBuild(lot, b.type) });
}

async function doBuild(lot, b, trades = []) {
  try { await payCost(b.cost, trades); } // コインと素材をへらす（足りなければ取り消し。ほかの画面と同時でも数がずれない）
  catch { return message('たりないよ', 'コインか そざいが たりないみたい。しまで あつめてこよう。'); }
  lot.type = b.type;
  if (b.type === 'b_hanabatake') lot.plantEmpty = true; // 0.35.0：たてた ときは 土だけ（たねを まいて そだてる）
  lot.builtAt = new Date().toISOString();
  if (NPC_QUESTS[b.type] && !quest) setTimeout(() => refreshQuest(), 500); // 0.76.0：はじめて なかまが くる たてもの → おねがいを きめる
  // 主人公が建物の中に入ってしまわないよう、空き地の手前に出す
  if (player.x >= lot.x && player.x < lot.x + 2 && player.y >= lot.y && player.y < lot.y + 2) {
    const spots = [[player.x, lot.y + 2], [lot.x - 1, player.y], [lot.x + 2, player.y], [player.x, lot.y - 1]];
    const sp = spots.find(([x, y]) => walkable(x, y)) || spots[0];
    Object.assign(player, { x: sp[0], y: sp[1], fx: sp[0], fy: sp[1], dir: 'up' });
  }
  await saveHome();
  renderHud();
  buildFx = { x: lot.x + 1, y: lot.y + 1, t0: performance.now() };
  closeModal();
  setTimeout(() => (b.type === 'b_hanabatake' ? openGarden(lot) : message(`${OBJECT_TYPES[b.type].name}が できた！`, b.desc)), 900);
}

// たてた ときの きらきら
let buildFx = null;
function drawBuildFx(now, cx, cy) {
  if (!buildFx) return;
  const k = (now - buildFx.t0) / 1200;
  if (k > 1) { buildFx = null; return; }
  const bx = buildFx.x * T - cx, by = buildFx.y * T - cy - T * .5;
  ctx.save();
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + k * 2, r = T * (.3 + k * 1.2);
    const x = bx + Math.cos(a) * r, y = by + Math.sin(a) * r * .7, s = T * .12 * (1 - k * .6);
    ctx.globalAlpha = 1 - k; ctx.fillStyle = i % 2 ? '#ffe28a' : '#fff6c9';
    ctx.beginPath();
    for (let j = 0; j < 8; j++) { const rr = j % 2 ? s * .4 : s, aa = j / 8 * Math.PI * 2; ctx.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// こうかんじょ：ほかの素材3こ → ほしい素材1こ
// うる（v0.18.0）：そざいは 1こ 🪙2、服・アクセサリーは 店の ねだんの はんぶん（もっていて きていない もの。景品・ただの ものは うれない）
const SELL_MAT = 2;
const coinOf = (c) => (typeof c === 'number' ? c : (c && c.coin) || 0);
function sellableParts() {
  const worn = resolveHero(profile?.hero || {}), out = [];
  for (const key of wardrobe.owned || []) {
    const [kind, id] = key.split(':'); const P = PARTS[kind]?.[id];
    if (!P || isFreePart(kind, id) || WARDROBE_REWARD[key] || worn[kind] === id) continue;
    const v = Math.floor(coinOf(partCost(kind, id)) / 2); if (v > 0) out.push({ key, kind, id, name: P.name, coin: v });
  }
  return out;
}
function openSell() {
  const mats = Object.keys(MATERIALS).filter((k) => !MATERIALS[k].rare);
  const have = (k) => wallet?.materials?.[k] || 0;
  openModal((m) => {
    m.className = 'modal build';
    m.append(h('h2', {}, '⚖️ こうかんじょ'),
      xTabs('s'),
      h('p', { class: 'body small' }, `あまった そざいは 1こ 🪙${SELL_MAT}、つかわない 服や アクセサリーは おみせの ねだんの はんぶんで うれるよ。`),
      h('div', { class: 'xlabel' }, 'そざい（1こ うる）'),
      h('div', { class: 'xmats' }, ...mats.map((k) => h('button', { class: 'btn xmat', 'data-sell': k, ...(have(k) < 1 ? { disabled: '' } : {}), onclick: () => sellMat(k) }, matIcon(k), ` ${have(k)} → 🪙${SELL_MAT}`))));
    gardenGet().then((g) => { // 0.80.0：はなばたけで とった たね
      const sd = g.seeds || {}, ks = Object.keys(PLANTS.kinds).filter((k) => sd[k] > 0); if (!ks.length || !m.isConnected) return;
      const left = Math.max(0, PLANTS.seedSellDay - seedSoldToday(g));
      m.querySelector('.xmats').after(h('div', { class: 'xlabel' }, `たね（1こ 🪙${PLANTS.seedCoin}・きょう うれるのは あと ${left}こ）`),
        h('div', { class: 'xmats' }, ...ks.map((k) => h('button', { class: 'btn xmat', style: 'white-space:nowrap;width:auto;padding:0 16px', 'data-sellseed': k, ...(left < 1 ? { disabled: '' } : {}), onclick: () => sellSeed(k) }, `🌰 ${PLANTS.kinds[k].name} ${sd[k]} → 🪙${PLANTS.seedCoin}`))));
    });
    const ps = sellableParts();
    m.append(h('div', { class: 'xlabel' }, '服・アクセサリー'),
      ps.length ? h('div', { class: 'xmats', 'data-scroll': '1', style: 'max-height:24vh;overflow:auto' }, ...ps.map((x) => h('button', { class: 'btn xmat', 'data-sellpart': x.key, onclick: () => sellPart(x) }, `${x.name} → 🪙${x.coin}`)))
        : h('p', { class: 'body small' }, 'うれる 服は ないよ（きている 服・はじめの 服・ごほうびの 服は うれないよ）。'),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'とじる')));
  });
}
async function sellMat(k) {
  try {
    wallet = await store.update(`${book.id}/wallet`, (w) => {
      const x = structuredClone(w || { coin: 0, materials: {} }); x.materials = x.materials || {};
      if ((x.materials[k] || 0) < 1) throw new Error('none');
      x.materials[k] -= 1; x.coin = (x.coin || 0) + SELL_MAT; return x;
    }, { fallback: { coin: 0, materials: {} } });
  } catch { return; }
  renderHud(); openSell();
}
async function sellSeed(k) {
  try {
    await store.update(gardenKey(), (x) => {
      x = structuredClone(x && typeof x === 'object' ? x : {}); x.seeds = x.seeds || {};
      if ((x.seeds[k] || 0) < 1 || seedSoldToday(x) >= PLANTS.seedSellDay) throw new Error('none');
      x.seeds[k] -= 1; x.sold = { day: gDay(), n: seedSoldToday(x) + 1 }; return x;
    }, { fallback: {} });
  } catch { return; }
  await addCoin(PLANTS.seedCoin); openSell();
}
function sellPart(x) {
  openModal((m) => {
    m.className = 'modal';
    m.append(h('h2', {}, '🪙 うる？'), h('p', { class: 'body' }, `「${x.name}」を 🪙${x.coin}で うるよ。うったら もう きられないよ。`),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-default': '', onclick: openSell }, 'やめる'),
        h('button', { class: 'btn go', 'data-act': 'sellok', onclick: async () => {
          wardrobe = await store.update(`${book.id}/wardrobe`, (w) => ({ ...(w || {}), owned: (w?.owned || []).filter((k) => k !== x.key) }), { fallback: { owned: [] } });
          wallet = await store.update(`${book.id}/wallet`, (w) => ({ ...(w || { materials: {} }), coin: ((w && w.coin) || 0) + x.coin }), { fallback: { coin: 0, materials: {} } });
          renderHud(); openSell();
        } }, 'うる')));
  });
}
function openExchange(give = null, get = null) {
  const mats = Object.keys(MATERIALS).filter((k) => !MATERIALS[k].rare); // めずらしい 素材は ふつうの こうかんに つかわない
  const have = (k) => wallet?.materials?.[k] || 0;
  openModal((m) => {
    m.className = 'modal build';
    m.append(h('h2', {}, '⚖️ こうかんじょ'),
      xTabs('x'),
      h('p', { class: 'body small' }, `そざい ${EXCHANGE_RATE}こを、べつの そざい 1こと こうかんできるよ。`));
    const row = (label, pick, sel, isGive) => h('div', { class: 'xrow' }, h('div', { class: 'xlabel' }, label),
      h('div', { class: 'xmats' }, ...mats.map((k) => {
        const dis = isGive ? have(k) < EXCHANGE_RATE : k === give;
        return h('button', { class: 'btn xmat' + (sel === k ? ' on' : ''), 'data-mat': k, title: MATERIALS[k].name, ...(dis ? { disabled: '' } : {}),
          onclick: () => pick(k) }, matIcon(k), ` ${have(k)}`);
      })));
    m.append(row('わたす（3こ）', (k) => openExchange(k, get === k ? null : get), give, true),
      row('もらう（1こ）', (k) => openExchange(give, k), get, false));
    const ready = give && get && give !== get && have(give) >= EXCHANGE_RATE;
    m.append(h('p', { class: 'body small xsum' }, ready ? `${MATERIALS[give].name} 3こ → ${MATERIALS[get].name} 1こ` : 'わたす そざいと もらう そざいを えらんでね。'),
      h('div', { class: 'row end' },
        h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる'),
        h('button', { class: 'btn go', 'data-act': 'trade', ...(ready ? { 'data-default': '' } : { disabled: '' }), onclick: () => doTrade(give, get) }, 'こうかんする')));
  });
}

async function doTrade(give, get) {
  try {
    wallet = await store.update(`${book.id}/wallet`, (w) => {
      const x = structuredClone(w || { coin: 0, materials: {} });
      x.materials = x.materials || {};
      if ((x.materials[give] || 0) < EXCHANGE_RATE) throw new Error('たりない');
      x.materials[give] -= EXCHANGE_RATE;
      x.materials[get] = (x.materials[get] || 0) + 1;
      return x;
    }, { fallback: { coin: 0, materials: {} } });
  } catch { return message('たりないよ', 'そざいが たりないみたい。'); }
  renderHud();
  openExchange(give, get);
}

// ------------------------------------------------------------------ 0.75.0：🔮 かけらの こうかんじょ（先生の 決定 2026-12-16・画像依頼セット28）
// かけらは 5島 共通の 決まり「たんげんの ★を ぜんぶ そろえたら 1こ」で もらえる。品は ここだけ（店・ガチャでは 出さない）。
// かぐ・かべかざりは なんど でも、きる もの・のりものは 1つだけ
const KK = 'fushigi-kakera';
function xTabs(cur) {
  const tab = (id, act, label, fn) => h('button', { class: 'btn' + (cur === id ? ' on' : ''), 'data-act': act, ...(cur === id ? {} : { onclick: fn }) }, label);
  return h('div', { class: 'row', style: 'justify-content:center;gap:8px' },
    tab('x', 'xtab', '🔁 こうかん', () => openExchange()), tab('k', 'kakeratab', '🔮 かけら', () => openKakera()), tab('s', 'selltab', '🪙 うる', openSell));
}
function kakeraInfo(x) {
  if (x.kind === 'furniture') return { name: FURNITURE[x.id].name, img: FURNITURE[x.id].src, what: 'へやの かぐ', once: false };
  if (x.kind === 'wall') return { name: WALL_DECOR[x.id].name, img: WALL_DECOR[x.id].src, what: 'かべかざり', once: false };
  if (x.kind === 'ride') return { name: RIDES[x.id].name, img: RIDES[x.id].src, what: 'のりもの', once: true, own: ownsRide(x.id) };
  const P = PARTS[x.kind][x.id];
  return { name: P.name, hero: true, what: x.kind === 'outfit' ? 'ふく' : 'アクセサリー', once: true, own: ownsPart(x.kind, x.id) };
}
function openKakera(pickI = null) {
  const have = wallet?.materials?.[KK] || 0;
  openModal((m) => {
    m.className = 'modal build kakera';
    const cvs = [];
    const list = h('div', { class: 'ridelist kklist' }, ...KAKERA_SHOP.map((x, i) => {
      const it = kakeraInfo(x);
      let pic;
      if (it.hero) { pic = h('canvas', { class: 'kkhero', width: '110', height: '110', 'aria-hidden': 'true' }); cvs.push([pic, x]); } else pic = h('img', { src: it.img, alt: '' });
      return h('button', { class: 'btn xmat ride' + (pickI === i ? ' on' : ''), 'data-kk': x.id, onclick: () => openKakera(i) },
        pic, h('b', {}, it.name), h('small', {}, it.once && it.own ? '✅ もっている' : `🔮 ${x.n}こ`));
    }));
    const x = pickI != null ? KAKERA_SHOP[pickI] : null, it = x && kakeraInfo(x);
    const can = x && !(it.once && it.own) && have >= x.n;
    m.append(h('h2', {}, '⚖️ こうかんじょ'), xTabs('k'),
      h('p', { class: 'body small' }, `${MATERIALS[KK].icon} ふしぎの かけら ${have}こ　どの しまでも、たんげんの ★を ぜんぶ そろえると 1こ もらえるよ。`),
      list,
      h('p', { class: 'body small xsum' }, !x ? 'ほしい ものを えらんでね。ここでしか 手に はいらないよ。'
        : it.once && it.own ? `「${it.name}」は もう もっているよ。`
        : have >= x.n ? `「${it.name}」（${it.what}）を、かけら ${x.n}こと こうかんできるよ。`
        : `「${it.name}」には かけらが ${x.n}こ いるよ。あと ${x.n - have}こ！`),
      h('div', { class: 'row end' },
        h('button', { class: 'btn', 'data-act': 'close', ...(can ? {} : { 'data-default': '' }), onclick: closeModal }, 'とじる'),
        h('button', { class: 'btn go', 'data-act': 'kktrade', ...(can ? { 'data-default': '' } : { disabled: '' }), onclick: () => doKakera(x) }, 'こうかんする')));
    const worn = resolveHero(profile?.hero || {});
    // かんむりは 上半身を 大きく、マントは 体ぜんぶ
    for (const [cv, y] of cvs) createHero({ ...worn, [y.kind]: y.id }).then((hp) => (y.kind === 'accessory' ? hp.draw(cv.getContext('2d'), 55, 178, 'down', 0, .72) : hp.draw(cv.getContext('2d'), 55, 108, 'down', 0, .44))).catch(() => {});
  });
}
async function doKakera(x) {
  const it = kakeraInfo(x);
  if (it.once && it.own) return openKakera();
  try {
    wallet = await store.update(`${book.id}/wallet`, (w) => {
      const y = structuredClone(w || { coin: 0, materials: {} }); y.materials = y.materials || {};
      if ((y.materials[KK] || 0) < x.n) throw new Error('たりない');
      y.materials[KK] -= x.n; return y;
    }, { fallback: { coin: 0, materials: {} } });
  } catch { renderHud(); return message('たりないよ', 'ふしぎの かけらが たりないみたい。'); }
  let say;
  if (x.kind === 'furniture') {
    if (!room) await loadRoom();
    room.storage[x.id] = (room.storage[x.id] || 0) + 1; await saveRoom();
    say = 'じぶんの へやの「📦 しまってある かぐを おく」から おけるよ。';
  } else if (x.kind === 'wall') {
    if (!room) await loadRoom();
    room.wallStock = room.wallStock || {}; room.wallStock[x.id] = (room.wallStock[x.id] || 0) + 1;
    room.wallItems = room.wallItems || [null, null, null, null];
    const free = room.wallItems.indexOf(null);
    if (free >= 0) { room.wallStock[x.id] -= 1; room.wallItems[free] = x.id; }
    await saveRoom();
    say = free >= 0 ? 'へやの かべに かざったよ。「🖼 かべに かざる」で 場所を かえられるよ。' : 'かべが いっぱいなので、しまって あるよ。「🖼 かべに かざる」で かえられるよ。';
  } else if (x.kind === 'ride') {
    wardrobe = await store.update(`${book.id}/wardrobe`, (w) => {
      const owned = Array.isArray(w?.owned) ? w.owned : [];
      return { ...(w || {}), owned: owned.includes(`ride:${x.id}`) ? owned : [...owned, `ride:${x.id}`] };
    }, { fallback: { owned: [] } });
    await setRide(x.id);
    say = 'これからは この のりもので しまへ いけるよ。ききゅう のりばで いつでも のりかえられるよ。';
  } else {
    await grantParts([`${x.kind}:${x.id}`]);
    say = 'きせかえやで きられるよ。';
  }
  renderHud();
  message(`「${it.name}」と こうかんしたよ！`, say);
}

// ------------------------------------------------------------------ しまづくり（とちを ひろげる・もようがえ）
let editMode = null;
const CHUNK = 3;                       // 3×3マスずつ ひろげる
const MAX_EXPANSIONS = 12;
const EXPAND_PAIRS = [['math', 'kokugo'], ['rika', 'shakai'], ['eigo', 'math'], ['kokugo', 'rika'], ['shakai', 'eigo']];
const WORLD = { x0: -9, y0: -9, x1: 26, y1: 22 };  // ここより外には ひろげない
const FIXED = new Set(['school', 'board', 'todo', 'plaza', 'house', 'balloon', 'exchange', 'kisekae', 'gacha']); // 大事な施設は うごかせない
const movable = (o) => !FIXED.has(o.type);

function expandCost() {
  const n = home.expansions || 0;
  const [a, b] = EXPAND_PAIRS[n % EXPAND_PAIRS.length];
  return { coin: 40 + 20 * n, [a]: 3, [b]: 3 };
}
function expandCandidates() {
  if ((home.expansions || 0) >= MAX_EXPANSIONS) return [];
  const out = [];
  const cx0 = Math.floor((landBox.x0 - CHUNK) / CHUNK), cx1 = Math.floor((landBox.x1 + CHUNK) / CHUNK);
  const cy0 = Math.floor((landBox.y0 - CHUNK) / CHUNK), cy1 = Math.floor((landBox.y1 + CHUNK) / CHUNK);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const x = cx * CHUNK, y = cy * CHUNK;
    if (x < WORLD.x0 || y < WORLD.y0 || x + CHUNK - 1 > WORLD.x1 || y + CHUNK - 1 > WORLD.y1) continue;
    let water = 0, touch = false;
    for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
      const tx = x + i, ty = y + j;
      if (isWater(tx, ty)) {
        water++;
        if (!isWater(tx - 1, ty) || !isWater(tx + 1, ty) || !isWater(tx, ty - 1) || !isWater(tx, ty + 1)) touch = true;
      }
    }
    if (water >= 6 && touch) out.push({ x, y }); // ほとんどが うみの ところだけ
  }
  return out;
}

function openIslandMenu() {
  if (modalOpen) return;
  if (!classroom.buildAllowed(cls)) return message('🛠 しまづくり', cls?.settings?.buildRule === 'off'
    ? 'いまは しまづくりが できないよ。（せんせいの せってい）' : 'がっこうの じかんは しまづくりが できないよ。\nいえに かえってから やってみてね。（せんせいの せってい）');
  openModal((m) => {
    m.append(h('h2', {}, '🛠 しまづくり'),
      h('p', { class: 'body small' }, 'しまを ひろげたり、たてものや かざりを うごかしたり、あきちを しばふに したり できるよ。'),
      h('div', { class: 'menu2' },
        h('button', { class: 'btn big', 'data-act': 'expand', onclick: () => { closeModal(); startEdit('expand'); } }, '🏝 とちを ひろげる'),
        h('button', { class: 'btn big', 'data-act': 'move', 'data-default': '', onclick: () => { closeModal(); startEdit('move'); } }, '🪴 もようがえ'),
        h('button', { class: 'btn big', 'data-act': 'lawn', onclick: () => { closeModal(); startEdit('lawn'); } }, '🌱 あきち ⇄ しばふ'),
        h('button', { class: 'btn big', 'data-act': 'decos', onclick: () => { closeModal(); startEdit('deco'); } }, '🪨 かざりを かたづける・おく')),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる')));
  });
}

function startEdit(kind) {
  pathQueue = []; pendingInteract = null; heldDir = null;
  if (kind === 'expand') {
    const c = expandCandidates();
    if (!c.length) return message('とちを ひろげる', (home.expansions || 0) >= MAX_EXPANSIONS ? 'これいじょう ひろげられないよ。' : 'ひろげられる ばしょが ないよ。');
    // 主人公に いちばん ちかい ばしょから
    c.sort((a, b) => Math.hypot(a.x + 1 - player.x, a.y + 1 - player.y) - Math.hypot(b.x + 1 - player.x, b.y + 1 - player.y));
    editMode = { kind, sel: c[0] };
  } else {
    editMode = { kind, cur: [player.x, player.y], picked: null };
  }
  document.body.classList.add('editing');
  updateEditBar();
}
function endEdit() {
  if (editMode?.picked) cancelPick();
  editMode = null;
  document.body.classList.remove('editing');
  document.getElementById('check').textContent = 'しらべる';
  // 主人公が ものの上に いたら、ちかくの あいている マスへ
  if (!walkable(player.x, player.y)) {
    const p = nearestWalkable(player.x, player.y);
    if (p) Object.assign(player, { x: p[0], y: p[1], fx: p[0], fy: p[1] });
  }
  saveHome();
}
function nearestWalkable(x, y) {
  for (let r = 1; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    if (walkable(x + dx, y + dy)) return [x + dx, y + dy];
  }
  return null;
}
function editFocus() {
  if (!editMode) return null;
  if (editMode.kind === 'expand') return [editMode.sel.x + CHUNK / 2, editMode.sel.y + CHUNK / 2];
  return [editMode.cur[0] + .5, editMode.cur[1] + .5];
}

function updateEditBar() {
  const text = document.getElementById('edittext'), check = document.getElementById('check');
  if (!editMode) return;
  if (editMode.kind === 'expand') {
    const parts = Object.entries(expandCost()).map(([k, n]) => `${k === 'coin' ? '🪙' : matIconHtml(k)} ${n}`).join('　');
    text.innerHTML = `🏝 ひろげる ばしょを えらんでね　<span class="cost">${parts}</span>`;
    check.textContent = 'ひろげる';
  } else if (editMode.kind === 'deco') {
    const st = home.decoStock || {}, n = Object.values(st).reduce((a, b) => a + b, 0);
    text.textContent = `🪨 かたづけたい かざり（いわ・はな・き）を えらんでね。あいた ところを えらぶと しまった かざりを おけるよ（しまってある：${n}こ）`;
    check.textContent = 'えらぶ';
  } else if (editMode.kind === 'lawn') {
    text.textContent = '🌱 しばふに したい あきち（または あきちに もどしたい しばふ）を えらんでね';
    check.textContent = 'かえる';
  } else {
    const p = editMode.picked;
    text.textContent = p ? `🪴 ${OBJECT_TYPES[p.o.type].name}を おく ばしょを えらんでね` : '🪴 うごかしたい ものを えらんでね';
    check.textContent = p ? 'ここに おく' : 'もつ';
  }
}

function editKey(e) {
  const k = e.key;
  const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[k];
  if (k === 'Escape') { e.preventDefault(); if (editMode.picked) { cancelPick(); updateEditBar(); } else endEdit(); return; }
  if (editMode.kind === 'expand') {
    if (d) {
      e.preventDefault();
      // えらんでいる ばしょから、おした むきに いちばん ちかい こうほへ
      const c = expandCandidates(), s0 = editMode.sel;
      const ahead = c.filter((q) => (q.x - s0.x) * d[0] + (q.y - s0.y) * d[1] > 0);
      if (ahead.length) {
        ahead.sort((a, b) => score(a) - score(b));
        editMode.sel = ahead[0];
      }
      function score(q) { const along = (q.x - s0.x) * d[0] + (q.y - s0.y) * d[1]; const side = Math.abs((q.x - s0.x) * d[1]) + Math.abs((q.y - s0.y) * d[0]); return along + side * 2; }
      return;
    }
    if ((k === 'Enter' || k === ' ') && !e.repeat) { e.preventDefault(); confirmExpand(editMode.sel); }
    return;
  }
  // もようがえ
  if (d) {
    e.preventDefault();
    editMode.cur = [editMode.cur[0] + d[0], editMode.cur[1] + d[1]];
    if (editMode.picked) moveGhost();
    return;
  }
  if ((k === 'Enter' || k === ' ') && !e.repeat) { e.preventDefault(); editSelect(); }
}

function editTap(tx, ty) {
  if (editMode.kind === 'expand') {
    const c = expandCandidates().find((q) => tx >= q.x && tx < q.x + CHUNK && ty >= q.y && ty < q.y + CHUNK);
    if (c) { editMode.sel = c; confirmExpand(c); }
    return;
  }
  editMode.cur = [tx, ty];
  if (editMode.picked) moveGhost();
  editSelect();
}

// ---- とちを ひろげる
function confirmExpand(c) {
  confirmPay({ title: 'ここを ひろげる？', cost: expandCost(), verb: 'ひろげられる', yes: 'ひろげる！', onYes: (tr) => doExpand(c, tr), onNo: closeModal });
}
async function doExpand(c, trades = []) {
  const cost = expandCost();
  try { await payCost(cost, trades); } catch { return message('たりないよ', 'コインか そざいが たりないみたい。'); }
  const land = new Set(home.map.land);
  for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) land.add(`${c.x + i},${c.y + j}`);
  home.map.land = [...land];
  home.expansions = (home.expansions || 0) + 1;
  refreshLand();
  // あたらしい とちに あきちを ひとつ（2×2 が あいていれば）
  const spots = [];
  for (let y = c.y - 1; y <= c.y + CHUNK - 1; y++) for (let x = c.x - 1; x <= c.x + CHUNK - 1; x++) spots.push([x, y]);
  spots.sort((a, b) => Math.hypot(a[0] + 1 - (c.x + 1.5), a[1] + 1 - (c.y + 1.5)) - Math.hypot(b[0] + 1 - (c.x + 1.5), b[1] + 1 - (c.y + 1.5)));
  for (const [x, y] of spots) {
    let free = true;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) if (isWater(x + i, y + j) || objectAt(x + i, y + j) || (x + i === player.x && y + j === player.y)) free = false;
    if (free) { home.objects.push({ id: `lot-x${home.expansions}`, type: 'lot', x, y }); break; }
  }
  await saveHome();
  renderHud();
  closeModal();
  buildFx = { x: c.x + 1.5, y: c.y + 2, t0: performance.now() };
  const next = expandCandidates();
  if (next.length) { next.sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)); editMode.sel = next[0]; updateEditBar(); }
  else endEdit();
}

// ---- もようがえ
function editSelect() {
  const [x, y] = editMode.cur;
  if (editMode.kind === 'deco') {
    const DECO = ['rock', 'flowers', 'palm', 'tree'];
    const o = objectAt(x, y);
    if (o && DECO.includes(o.type)) {
      home.objects.splice(home.objects.indexOf(o), 1);
      home.decoStock = home.decoStock || {}; home.decoStock[o.type] = (home.decoStock[o.type] || 0) + 1;
      flashEdit(`${OBJECT_TYPES[o.type].name}を しまったよ`); saveHome(); updateEditBar(); return;
    }
    if (o) { flashEdit('いわ・はな・きを えらんでね'); return; }
    const stock = Object.entries(home.decoStock || {}).filter(([, n]) => n > 0);
    if (!stock.length) { flashEdit('しまってある かざりは ないよ'); return; }
    if (isWater(x, y) || (x === player.x && y === player.y)) { flashEdit('そこには おけないよ'); return; }
    openModal((m) => {
      m.className = 'modal';
      m.append(h('h2', {}, 'どれを おく？'), h('div', { class: 'row', style: 'justify-content:center;flex-wrap:wrap;gap:8px' }, ...stock.map(([t, n]) => h('button', { class: 'btn', 'data-deco': t, onclick: () => {
        const prob = placeProblem({ type: t, x, y }); if (prob) { closeModal(); flashEdit(prob); return; }
        home.objects.push({ id: 'd' + Date.now().toString(36), type: t, x, y }); home.decoStock[t]--; saveHome(); closeModal(); updateEditBar(); flashEdit(`${OBJECT_TYPES[t].name}を おいたよ`);
      } }, `${OBJECT_TYPES[t].name} ×${n}`))), h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-default': '', onclick: closeModal }, 'やめる')));
    });
    return;
  }
  if (editMode.kind === 'lawn') {
    const o = objectAt(x, y);
    if (!o || (o.type !== 'lot' && o.type !== 'lawn')) { flashEdit('あきちか しばふを えらんでね'); return; }
    o.type = o.type === 'lot' ? 'lawn' : 'lot';
    flashEdit(o.type === 'lawn' ? '🌱 しばふに したよ' : '🔨 あきちに もどしたよ（たてものが たてられるよ）');
    saveHome(); return;
  }
  if (!editMode.picked) {
    const o = objectAt(x, y);
    if (!o) return;
    if (!movable(o)) { flashEdit(`${OBJECT_TYPES[o.type].name}は うごかせないよ`); return; }
    editMode.picked = { o, ox: o.x, oy: o.y, dx: x - o.x, dy: y - o.y };
    updateEditBar();
    return;
  }
  const bad = placeProblem(editMode.picked.o);
  if (bad) { flashEdit(bad); return; }
  editMode.picked = null;
  saveHome();
  updateEditBar();
}
function moveGhost() {
  const p = editMode.picked;
  p.o.x = editMode.cur[0] - p.dx; p.o.y = editMode.cur[1] - p.dy;
}
function cancelPick() {
  const p = editMode.picked;
  p.o.x = p.ox; p.o.y = p.oy;
  editMode.picked = null;
}
// おけない りゆう（おけるなら null）
function placeProblem(o) {
  const t = OBJECT_TYPES[o.type];
  for (let y = o.y; y < o.y + t.h; y++) for (let x = o.x; x < o.x + t.w; x++) {
    if (isWater(x, y)) return 'うみの うえには おけないよ';
    const other = home.objects.find((q) => q !== o && x >= q.x && x < q.x + OBJECT_TYPES[q.type].w && y >= q.y && y < q.y + OBJECT_TYPES[q.type].h);
    if (other) return `${OBJECT_TYPES[other.type].name}と かさなるよ`;
    if (t.solid && x === player.x && y === player.y) return 'じぶんの いる ところには おけないよ';
    if (RESERVED.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)) return 'そこは あとで あたらしい おみせが たつ ばしょだよ';
  }
  // どの たてものにも いけるか（とおれなく ならないか）
  const seen = new Set([`${player.x},${player.y}`]), q = [[player.x, player.y]];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${x + dx},${y + dy}`;
      if (!seen.has(k) && walkable(x + dx, y + dy)) { seen.add(k); q.push([x + dx, y + dy]); }
    }
  }
  for (const b of home.objects) {
    const bt = OBJECT_TYPES[b.type];
    if (bt.deco) continue;
    let ok = false;
    for (let y = b.y - 1; y <= b.y + bt.h && !ok; y++) for (let x = b.x - 1; x <= b.x + bt.w && !ok; x++) {
      const inside = x >= b.x && x < b.x + bt.w && y >= b.y && y < b.y + bt.h;
      if ((!inside || !bt.solid) && seen.has(`${x},${y}`)) ok = true;
    }
    if (!ok) return `そこに おくと、${bt.name}に いけなく なるよ`;
  }
  return null;
}
let editFlash = null;
// 画面の 上に 数秒 出る お知らせ（v0.18.0）
function note(text) {
  const el = h('div', { class: 'note', role: 'status' }, text); document.body.append(el);
  setTimeout(() => el.classList.add('out'), 4200); setTimeout(() => el.remove(), 4800);
}
function flashEdit(text) { editFlash = { text, t0: performance.now() }; }

function drawEditUnder(now, cx, cy) {
  if (editMode?.kind !== 'expand') return;
  const c = expandCandidates();
  for (const q of c) {
    const sel = editMode.sel && q.x === editMode.sel.x && q.y === editMode.sel.y;
    const px = q.x * T - cx, py = q.y * T - cy, W = CHUNK * T;
    ctx.fillStyle = sel ? 'rgba(255,226,138,.55)' : 'rgba(255,255,255,.28)';
    roundRect(px + 4, py + 4, W - 8, W - 8, T * .3); ctx.fill();
    ctx.setLineDash(sel ? [] : [10, 8]); ctx.lineWidth = sel ? 6 : 3;
    ctx.strokeStyle = sel ? '#f2a63a' : 'rgba(255,255,255,.9)'; ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = sel ? '#b86f12' : 'rgba(255,255,255,.95)';
    ctx.font = `bold ${Math.round(T * (sel ? .9 : .6))}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('＋', px + W / 2, py + W / 2);
  }
}
function drawEditOver(now, cx, cy) {
  if (editMode?.kind === 'move' || editMode?.kind === 'lawn' || editMode?.kind === 'deco') {
    const p = editMode.picked;
    if (p) {
      const t = OBJECT_TYPES[p.o.type], bad = placeProblem(p.o);
      ctx.fillStyle = bad ? 'rgba(242,107,91,.35)' : 'rgba(110,200,120,.35)';
      roundRect(p.o.x * T - cx + 3, p.o.y * T - cy + 3, t.w * T - 6, t.h * T - 6, T * .2); ctx.fill();
    }
    const [x, y] = editMode.cur;
    ctx.lineWidth = 5; ctx.strokeStyle = '#3b82f6';
    roundRect(x * T - cx + 3, y * T - cy + 3, T - 6, T - 6, T * .18); ctx.stroke();
  }
  if (editFlash) {
    const k = (now - editFlash.t0) / 1800;
    if (k > 1) { editFlash = null; return; }
    ctx.globalAlpha = Math.min(1, (1 - k) * 3);
    const w = window.innerWidth;
    ctx.font = `bold ${Math.round(T * .26)}px "Hiragino Maru Gothic ProN","BIZ UDPGothic",sans-serif`;
    const tw = ctx.measureText(editFlash.text).width + 40;
    ctx.fillStyle = 'rgba(255,250,240,.96)'; roundRect(w / 2 - tw / 2, 130, tw, T * .6, 18); ctx.fill();
    ctx.fillStyle = '#b23a2b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(editFlash.text, w / 2, 130 + T * .3);
    ctx.globalAlpha = 1;
  }
}


// ------------------------------------------------------------------ クラスに はいる（参加用リンク）
function openJoin(link) {
  // 1. しゅっせきばんごう → 2. あいことば（数字4けた。せんせいの カード）
  let step = 'num', num = '', pin = '';
  openModal((m) => {
    m.className = 'modal build';
    const lead = h('p', { class: 'body small' });
    const disp = h('div', { class: 'numdisp', 'aria-live': 'polite' }, '　');
    const err = h('p', { class: 'body small err' });
    const back = h('button', { class: 'btn', 'data-act': 'back', onclick: () => { step = 'num'; pin = ''; err.textContent = ''; paint(); } }, 'もどる');
    const paint = () => {
      if (step === 'num') {
        lead.textContent = `ぼうけんの しょ：📖 ${book.name}　しゅっせきばんごうを いれてね。`;
        disp.textContent = num || '　'; go.textContent = 'つぎへ'; go.disabled = !num; back.hidden = back.disabled = true;
      } else {
        lead.textContent = `${num}ばん　せんせいから もらった カードの「あいことば」（すうじ 4つ）を いれてね。`;
        disp.textContent = pin ? '●'.repeat(pin.length) + '○'.repeat(4 - pin.length) : '○○○○'; go.textContent = 'はいる'; go.disabled = pin.length !== 4; back.hidden = back.disabled = false;
      }
    };
    const press = (d) => {
      if (step === 'num') { if (d === 'del') num = num.slice(0, -1); else if (num.length < 2) num = (num + d).replace(/^0+/, ''); }
      else if (d === 'del') pin = pin.slice(0, -1); else if (pin.length < 4) pin += d;
      paint();
    };
    const pad = h('div', { class: 'numpad' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0'].map((d) =>
      h('button', { class: 'btn', 'data-num': d, onclick: () => press(d) }, d === 'del' ? 'けす' : d)));
    const go = h('button', { class: 'btn go', 'data-act': 'join', disabled: '', onclick: async () => {
      if (step === 'num') { step = 'pin'; err.textContent = ''; paint(); return; }
      go.disabled = true; err.textContent = 'とうろく しているよ…';
      try {
        cls = await classroom.join(book.id, link, { number: num, pin, handle: book.name, grade: profile?.grade });
        classroom.clearJoinLink(); renderHud();
        closeModal();
        message('クラスに はいったよ！', `${cls.className || ''}の ${cls.number}ばん ${book.name}さん、よろしくね。\nがくしゅうの きろくが せんせいに とどくように なったよ。`);
      } catch (e) { pin = ''; paint(); err.textContent = e.message || 'とうろく できなかったよ。もういちど ためしてね。'; }
    } }, 'つぎへ');
    m.append(h('h2', {}, '🏫 クラスに はいる'),
      ...(cls ? [h('p', { class: 'body small' }, `いまは ${cls.className || cls.code}に はいっているよ。あたらしい クラスに はいりなおすよ。`)] : []),
      lead, disp, pad, err,
      h('div', { class: 'row end' },
        h('button', { class: 'btn', 'data-act': 'cancel', onclick: () => { classroom.clearJoinLink(); closeModal(); } }, 'やめる'), back, go));
    m.addEventListener('keydown', (e) => {
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); press(e.key); }
      else if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); press('del'); }
      else if (e.key === 'Enter' && !go.disabled && !e.repeat) { e.preventDefault(); e.stopPropagation(); go.click(); }
    }, true);
    paint();
  });
}

function openClassInfo() {
  openModal((m) => {
    if (!cls) {
      m.append(h('h2', {}, '🏫 クラス'), h('p', { class: 'body' }, 'まだ クラスに はいっていないよ。\nせんせいから もらった リンクを ひらくと はいれるよ。'),
        h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる')));
      return;
    }
    m.append(h('h2', {}, '🏫 クラス'),
      h('p', { class: 'body' }, cls.invalid ? 'クラスの とうろくが きれているよ。\nせんせいに もういちど リンクを もらってね。'
        : `${cls.className || cls.code}　${cls.number}ばん　${cls.handle}\nがくしゅうの きろくが せんせいに とどくよ。`),
      h('div', { class: 'row end' },
        h('button', { class: 'btn', 'data-act': 'leave', onclick: () => openModal((m2) => {
          m2.append(h('h2', {}, 'クラスを ぬける？'), h('p', { class: 'body' }, 'ぬけると、きろくが せんせいに とどかなく なるよ。'),
            h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-default': '', onclick: closeModal }, 'やめる'),
              h('button', { class: 'btn', 'data-act': 'yes', onclick: async () => { await classroom.leave(book.id); cls = null; closeModal(); message('クラスを ぬけたよ', 'また はいるときは、せんせいの リンクを ひらいてね。'); } }, 'ぬける')));
        }) }, 'クラスを ぬける'),
        h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'とじる')));
  });
}


// ------------------------------------------------------------------ ミッション（島で あつめた 王冠。仕様書10章）
// 島は Island.progress({ id, name, crowns }) で 王冠を おくる。ホームは 王冠の 合計で ミッションを はんていする
const MISSIONS = [
  { n: 1, coin: 50, outfit: 'rq-explorer', name: 'はじめての おうかん' },
  { n: 3, coin: 100, outfit: 'rq-forest', name: 'おうかん 3こ' },
  { n: 5, coin: 200, outfit: 'rq-autumn', name: 'おうかん 5こ' },
  { n: 10, coin: 500, outfit: 'rq-harvest', name: 'おうかん 10こ' },
];
const msReward = (x) => `🪙${x.coin}` + (x.outfit && OUTFITS[x.outfit] ? ` ＋ 👕${OUTFITS[x.outfit].name}` : '');
// ミッションの 服を もらう（前に たっせい した 子にも あとから わたす）
async function grantOutfits(list) {
  const keys = list.filter((x) => x.outfit && OUTFITS[x.outfit]).map((x) => `outfit:${x.outfit}`);
  if (!keys.length) return;
  wardrobe = await store.update(`${book.id}/wardrobe`, (w) => {
    const owned = Array.isArray(w?.owned) ? w.owned : [];
    return { ...(w || {}), owned: [...owned, ...keys.filter((k) => !owned.includes(k))] };
  }, { fallback: { owned: [] } });
}
let crownTotal = 0, missionsClaimed = [];
async function refreshCrowns() {
  let n = 0;
  for (const k of await store.list(`${book.id}/progress/`)) {
    const m = await store.get(k, {});
    for (const u of Object.values(m || {})) n += Math.max(0, Number(u?.crowns) || 0);
  }
  crownTotal = n;
  missionsClaimed = ((await store.get(`${book.id}/missions`, {})) || {}).claimed || [];
  const ownedNow = ((await store.get(`${book.id}/wardrobe`)) || {}).owned || [];
  const miss = MISSIONS.filter((x) => missionsClaimed.includes(x.n) && x.outfit && !ownedNow.includes(`outfit:${x.outfit}`));
  if (miss.length) await grantOutfits(miss);
  return n;
}
const missionReady = () => MISSIONS.some((x) => crownTotal >= x.n && !missionsClaimed.includes(x.n));
async function claimMission(ms) {
  if (missionsClaimed.includes(ms.n) || crownTotal < ms.n) return;
  const r = await store.update(`${book.id}/missions`, (x) => { x = x || { claimed: [] }; if (!x.claimed.includes(ms.n)) x.claimed.push(ms.n); return x; }, { fallback: { claimed: [] } });
  missionsClaimed = r.claimed;
  wallet = await store.update(`${book.id}/wallet`, (w) => { w = w || { coin: 0, materials: {} }; w.coin = (w.coin || 0) + ms.coin; return w; }, { fallback: { coin: 0, materials: {} } });
  await store.update(`${book.id}/collection`, (list) => {
    list = Array.isArray(list) ? list : [];
    if (list.some((x) => x.appId === 'mission' && x.id === `crown-${ms.n}`)) return list;
    return [...list, { appId: 'mission', subject: 'event', id: `crown-${ms.n}`, name: `👑 ${ms.name}`, img: '', kind: 'trophy', at: new Date().toISOString() }];
  }, { fallback: [] });
  await grantOutfits([ms]);
  renderHud();
  const fit = ms.outfit && OUTFITS[ms.outfit] ? `\nぼうけんふく「${OUTFITS[ms.outfit].name}」も もらったよ。きせかえやで きられるよ。` : '';
  message('👑 ミッション たっせい！', `${ms.name}\n🪙${ms.coin} もらったよ。かざりだなに きねんの トロフィーが ならんだよ。${fit}`);
}
async function openMissions() {
  await refreshCrowns();
  openModal((m) => {
    m.className = 'modal build missions';
    const next = MISSIONS.find((x) => crownTotal < x.n);
    m.append(h('h2', {}, '👑 ミッション'),
      h('p', { class: 'body' }, `しまで あつめた おうかん：${crownTotal}こ`),
      h('p', { class: 'body small' }, next ? `つぎの ミッションまで あと ${next.n - crownTotal}こ。しまの ワールドで スタンプを 10こ あつめると、おうかんが もらえるよ。` : 'ぜんぶの ミッションを たっせい したよ！'),
      h('div', { class: 'ms-list' }, ...MISSIONS.map((x) => {
        const got = missionsClaimed.includes(x.n), ok = crownTotal >= x.n;
        return h('div', { class: 'ms-row' + (got ? ' got' : ok ? ' ok' : ''), 'data-ms': String(x.n) },
          h('span', { class: 'ms-name' }, `${got ? '✅' : ok ? '🎁' : '👑'} ${x.name}`),
          h('span', { class: 'ms-bar' }, h('span', { style: `width:${Math.min(100, Math.round(crownTotal / x.n * 100))}%` })),
          got ? h('span', { class: 'ms-tag' }, 'もらった') : ok ? h('button', { class: 'btn go', 'data-act': 'ms-claim', onclick: () => { closeModal(); claimMission(x); } }, 'もらう') : h('span', { class: 'ms-tag' }, `${Math.min(crownTotal, x.n)} / ${x.n}`),
          h('span', { class: 'ms-reward' }, `ごほうび：${msReward(x)}`));
      })),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'とじる')));
  });
}

// ------------------------------------------------------------------ がっこう（しゅくだい・〇〇グランプリ。仕様書11-6）
// しゅくだいの すすみは、この端末の 学習の きろく（learning/）から 数える。先生には 島から 送った 要約で つたわる
let hwProg = {}; // id → 自分で 正解した 数
let noteOpen = {}; // 教科 → まだ こえていない ノートの 数
const homeworks = () => (cls && !cls.invalid ? (cls.homework || []) : []);
const localYmd = (iso) => { const d = new Date(iso); if (isNaN(d)) return ''; return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let hwKt = {}; // かきとり テストの いちばん 新しい けっか（宿題ごと）
async function refreshHomework() {
  const list = homeworks(); hwProg = {}; hwKt = {};
  if (!list.length) return hwProg;
  const keys = await store.list(`${book.id}/learning/`);
  const sessions = [];
  for (const k of keys) { const L = await store.get(k); if (L && Array.isArray(L.sessions)) sessions.push(...L.sessions); }
  for (const hw of list) {
    let n = 0;
    for (const x of sessions) {
      const day = localYmd(x.at);
      if (String(hw.skill).startsWith('#kt')) { if (x.hw === hw.id && x.kt) { n = 1; hwKt[hw.id] = x.kt; } continue; } // 0.36.0：かきとり テストは さいてんまで やったら 提出（いちばん 新しい けっか）
      if (!day || day < hw.start || day > hw.due) continue;
      if (hw.subject && (x.subject || '') !== hw.subject) continue;
      // チャレンジ ノートの 宿題（0.26.0）は、ノートの 問題を 自分で といた 数（review）を かぞえる
      for (const sk of x.skills || []) if (hw.skill === '#note') n += Number(sk.review) || 0; else if (skillIn(sk.id, hw.skill)) n += Number(sk.self) || 0;
    }
    hwProg[hw.id] = n;
  }
  // 教科ごとの いまの ノート（いちばん 新しい 学習の notes）。「どの 教科でも」の ノートの 宿題で、どの 島へ いくか きめる
  noteOpen = {};
  const last = {};
  for (const x of sessions) if (Array.isArray(x.notes) && x.subject && (!last[x.subject] || String(x.at) > String(last[x.subject].at))) last[x.subject] = x;
  for (const s of Object.keys(last)) noteOpen[s] = last[s].notes.filter((y) => y && !y.cleared).length;
  return hwProg;
}
// 技能ID が 単元に 入るか（math.g1.C.clock は clock2 を ふくまない。#1 や .xxx の ステージは ふくむ）。GAS の skillIn_ と おなじ
function skillIn(id, p) {
  if (String(p || '').includes(',')) return String(p).split(',').some((q) => skillIn(id, q.trim())); // まとまり（くらべてみよう など）
  id = String(id || ''); p = String(p || '');
  if (!p || id === p) return true;
  if (!id.startsWith(p)) return false;
  if (/[.#]$/.test(p)) return true;
  const c = id.charAt(p.length); return c === '#' || c === '.';
}
const hwDone = (hw) => (hwProg[hw.id] || 0) >= hw.goal;
const hwOpenCount = () => homeworks().filter((hw) => !hwDone(hw) && (dueDiff(hw.due) ?? 0) >= 0).length;
function hwCard(hw) {
  const n = hwProg[hw.id] || 0, k = Math.min(1, n / hw.goal), done = hwDone(hw);
  const dl = dueLabel(hw.due);
  const note = hw.skill === '#note';
  let is = ISLANDS.find((x) => x.id !== 'test' && x.subject === hw.subject && islandOpen(x));
  if (note && !hw.subject) { // どの 教科でも：ノートが いちばん 多い 島（なければ 開いている さいしょの 島）
    const open = ISLANDS.filter((x) => x.id !== 'test' && x.ready && islandOpen(x));
    is = open.slice().sort((a, b) => (noteOpen[b.subject] || 0) - (noteOpen[a.subject] || 0))[0];
  }
  const left = Math.max(1, hw.goal - n);
  if (String(hw.skill).startsWith('#kt')) { // 0.36.0：こくごの しまの かきとり テスト（漢字の 書きテスト）
    const q = Object.fromEntries(new URLSearchParams(String(hw.skill).replace(/^#kt\??/, ''))), r = hwKt[hw.id];
    const kis = ISLANDS.find((x) => x.subject === 'kokugo' && islandOpen(x));
    return h('div', { class: 'hw-card' + (done ? ' done' : ''), 'data-hw': hw.id },
      h('div', { class: 'hw-head' }, h('span', { class: 'hw-sub' }, SUBJECT_LABELS.kokugo || 'こくご'), h('span', { class: 'todo-due ' + (done ? 'due-any' : dl.cls) }, done ? 'できた！' : dl.text)),
      h('h3', {}, (done ? '✅ ' : '✍️ ') + hw.name),
      hw.desc ? h('p', { class: 'body small' }, hw.desc) : null,
      h('p', { class: 'ev-num' }, r ? `かきとり テスト ${r.score}てん` + (r.ng ? `（もういちど：${r.ng}）` : '') : `かきとり テスト（${Number(q.n) === 20 ? 20 : 10}もん）`),
      kis ? h('div', { class: 'row' }, h('button', { class: 'btn go', 'data-act': 'hwgo', onclick: () => { closeModal(); depart(kis, { start: 'kt', g: q.g || 1, ...(q.k ? { k: q.k } : { u: q.u || '0' }), n: Number(q.n) === 20 ? 20 : 10, hw: hw.id }); } }, done ? '✍️ もういちど かく' : '✍️ かきとり テストを はじめる')) : null);
  }
  return h('div', { class: 'hw-card' + (done ? ' done' : ''), 'data-hw': hw.id },
    h('div', { class: 'hw-head' }, h('span', { class: 'hw-sub' }, SUBJECT_LABELS[hw.subject] || 'どの きょうかでも'), h('span', { class: 'todo-due ' + (done ? 'due-any' : dl.cls) }, done ? 'できた！' : dl.text)),
    h('h3', {}, (done ? '✅ ' : '📝 ') + hw.name),
    hw.desc ? h('p', { class: 'body small' }, hw.desc) : null,
    h('div', { class: 'ev-bar' }, h('div', { class: 'ev-fill', style: `width:${Math.round(k * 100)}%` })),
    h('p', { class: 'ev-num' }, done ? `${n}もん じぶんで とけたよ！` : `じぶんで とけた もんだい ${n} / ${hw.goal}`),
    note && !done ? h('p', { class: 'body small' }, '📒 まちがえた ところを もう いちど。ノートが からっぽなら、ちょっと むずかしい もんだいに ちょうせん！') : null,
    !done && is ? h('div', { class: 'row' }, note
      ? h('button', { class: 'btn go', 'data-act': 'hwgo', onclick: () => { closeModal(); depart(is, { start: 'note', n: left, hw: hw.id }); } }, `📒 ${is.name}で ノートを はじめる`)
      // 0.28.0：単元・コースの 宿題も、島に ?start=<単元か コースの ID>&n=<のこり>&hw=<宿題ID> を わたす（しらない 島は むしする）
      : h('button', { class: 'btn go', 'data-act': 'hwgo', onclick: () => { closeModal(); if (hw.skill && islandOpen(is)) depart(is, { start: hw.skill, n: left, hw: hw.id }); else openIslands(is.id); } }, `🎈 ${is.name}へ`)) : null);
}
// ------------------------------------------------------------------ まいトレ（0.58.0）
let mtDone = null; // きょうの まいトレが すんだか（null は まだ しらべて いない）
async function refreshMt() { try { mtDone = await (await import('./maitore.js?v=0.80.1')).doneToday(store, book.id); } catch { mtDone = null; } return mtDone; }
async function learnedSkillIds() { // 算数の 単元に 入ったか（学習の 記録・すすみぐあい の ID）
  const ids = new Set();
  for (const k of await store.list(`${book.id}/learning/`)) { const L = await store.get(k); for (const x of L?.sessions || []) for (const sk of x.skills || []) if (sk.id) ids.add(String(sk.id)); }
  for (const k of await store.list(`${book.id}/progress/`)) { const P = await store.get(k, {}); for (const id of Object.keys(P || {})) ids.add(id); }
  return [...ids];
}
// 0.62.0：まいトレの けっかを 先生へ（島の 要約と 同じ 箱。GAS では 学習の きろくに まぜず「まいトレ」シートへ）
async function sendMt(mt) {
  if (!cls || cls.invalid || !cls.code || cls.teacher || cls.settings?.teacher) return;
  const entry = { at: new Date().toISOString(), appId: 'maitore', subject: 'maitore', mode: 'maitore', minutes: Math.max(1, Math.round((mt.ms || 60000) / 60000)), mt };
  await store.update(`${book.id}/outbox`, (box) => [...(box || []), entry].slice(-500), { fallback: [] });
  classroom.flush(book.id);
}
async function mtBody(body) {
  const mod = await import('./maitore.js?v=0.80.1');
  await mod.renderMaitore(body, {
    h, openModal, closeModal, store, bookId: book.id, note, addCoin,
    grade: Number(cls?.settings?.grade || profile?.grade || book.grade) || 1,
    settings: cls && !cls.invalid ? (cls.settings || {}) : {}, learnedIds: await learnedSkillIds(),
    back: () => openSchool('mt'),
    giveBadge: (item) => store.update(`${book.id}/collection`, (list) => {
      list = Array.isArray(list) ? list : [];
      if (list.some((x) => x.appId === item.appId && x.id === item.id)) return list;
      return [...list, { ...item, at: new Date().toISOString() }];
    }, { fallback: [] }),
    onDone: () => { mtDone = true; },
    report: (mt) => sendMt(mt), // 0.62.0：クラスの 先生へ まいトレの けっか（GAS 2.35.0）
    // 0.59.0：けいさん1分チャレンジ（算数アイランド v0.43.0）へ。おわると ?back=maitore で もどって くる
    goK1m: (() => { const is = ISLANDS.find((x) => x.id === 'math' && islandOpen(x)); return is ? (id) => depart(is, { start: `math.k1m.${id}`, from: 'maitore' }) : null; })(),
  });
  const go = body.querySelector('[data-act=mtgo]'); if (go) focusButton(go);
}
// ------------------------------------------------------------------ がっこう・教室（v0.32.0・仕様書 14-13）
// しゅくだい・たすうけつ・はりがみ・おもいで を タブで。教室の 中身は 先生の シートから（クラスに 入って いるとき）
const ROOM_TABS = [['mt', '🔁 まいトレ'], ['hw', '📚 しゅくだい'], ['poll', '🗳 たすうけつ'], ['thx', '💌 ありがとう'], ['wall', '🧷 はりがみ'], ['memo', '📅 おもいで']];
const kanaDay = (ms) => { const d = new Date(ms); return `${d.getMonth() + 1}がつ ${d.getDate()}にち ${d.getHours()}じ${d.getMinutes() ? ' ' + d.getMinutes() + 'ふん' : ''}`; };
const kanaDate = (s) => String(s || '').replace(/^\d+-0?(\d+)-0?(\d+)$/, '$1がつ $2にち');
// ありがとうカード（0.33.0・ためしばん）：まだ 見て いない カードの 数
let thxSeen = null;
async function loadThxSeen() { if (thxSeen === null) thxSeen = (await store.get(`${book.id}/thxSeen`)) || []; return thxSeen; }
function thxNewCount() { const R = cls && !cls.invalid && !cls.teacher ? cls.room : null; if (!R || !R.thanks || thxSeen === null) return 0; return R.thanks.filter((t) => !thxSeen.includes(t.id)).length; }
function pollOpenCount() { const R = cls && !cls.invalid && !cls.teacher ? cls.room : null; return R ? R.polls.filter((p) => (p.state === '出す' && !p.my.length) || p.state === 'たのむ').length : 0; } // がっこうの しるし
function classRoom() { return cls && !cls.invalid ? (cls.room || (cls.room = { board: [], memory: [], polls: [] })) : null; }
// 0.61.0：がっこうの 小窓の 下。きょうしつの 外から ひらいた ときは「きょうしつに はいる」
function schoolFoot() {
  return h('div', { class: 'row end' },
    !inClass && !visiting ? h('button', { class: 'btn sky', 'data-act': 'enterclass', onclick: () => enterClass() }, '🚪 きょうしつに はいる') : null,
    h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる'));
}
async function openSchool(tab = 'mt') {
  if (tab === 'hw') await refreshHomework();
  if (book) await loadThxSeen();
  const R = classRoom();
  openModal((m) => {
    m.className = 'modal build school';
    m.append(h('h2', {}, '🏫 がっこう'));
    if (!R) { // クラスに 入って いない 子は まいトレだけ（0.58.0）
      const body = h('div', { class: 'room-body', 'data-scroll': '1' });
      m.append(body, h('p', { class: 'body small mt-nocls' }, 'クラスに はいると、しゅくだいや たすうけつも ここに とどくよ。'));
      m.append(schoolFoot());
      mtBody(body);
      return;
    }
    const nOpen = pollOpenCount();
    m.append(h('div', { class: 'hopts tabs room-tabs', role: 'tablist' }, ...ROOM_TABS.map(([k, label]) =>
      h('button', { class: 'btn xmat' + (tab === k ? ' on' : ''), role: 'tab', 'aria-selected': String(tab === k), 'data-tab': k, ...(tab === k ? { 'data-default': '' } : {}), onclick: () => openSchool(k) },
        label, k === 'poll' && nOpen ? h('span', { class: 'rbadge' }, String(nOpen)) : k === 'thx' && thxNewCount() ? h('span', { class: 'rbadge' }, String(thxNewCount())) : null))));
    if (!cls.teacher && R.gifts && R.gifts.length) m.append(h('div', { class: 'giftbar' }, h('span', {}, '🎁 せんせいから ごほうびが とどいて いるよ'), h('button', { class: 'btn go small', 'data-act': 'giftopen', onclick: openGifts }, 'ひらく')));
    const body = h('div', { class: 'room-body', 'data-scroll': '1' });
    m.append(body);
    if (tab === 'hw') {
      const list = homeworks().slice().sort((a, b) => (hwDone(a) - hwDone(b)) || a.due.localeCompare(b.due));
      if (list.length) body.append(...list.map(hwCard));
      else body.append(h('p', { class: 'body small' }, 'いまは しゅくだいは ないよ。'));
      body.append(h('p', { class: 'body small' }, 'ヒントなしで とけた もんだいを かぞえるよ。\nグランプリは、せんせいが ひらいた ときに みぎうえの「🏆 グランプリ」から あそべるよ。'));
    }
    if (tab === 'mt') mtBody(body);
    if (tab === 'poll') roomPolls(body, R);
    if (tab === 'thx') roomThanks(body, R);
    if (tab === 'wall') roomWall(body, R);
    if (tab === 'memo') {
      if (!R.memory.length) body.append(h('p', { class: 'body small' }, 'まだ おもいでは ないよ。せんせいが かくと ここに ならぶよ。'));
      else body.append(h('ol', { class: 'timeline' }, ...R.memory.map((x) => h('li', {}, h('span', { class: 'tday' }, kanaDate(x.date)), h('span', { class: 'tmark' }, x.mark || '⭐'),
        h('div', {}, h('b', {}, x.title), x.body ? h('p', {}, x.body) : null)))));
    }
    m.append(schoolFoot());
  });
}
// ------------------------------------------------------------------ はりがみ（0.34.0：子どもが つくった 画像・PDF も。せんせいが みてから はられる）
const b64url = (data, mime) => { const bin = atob(data), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([bytes], { type: mime })); };
function roomWall(body, R) {
  const mine = R.myPosters || [];
  if (R.posterOn && !cls.teacher) {
    const wait = mine.filter((x) => x.state === 'しんせい').length, max = R.posterWaitMax || 2;
    body.append(h('div', { class: 'row', style: 'justify-content:flex-start;align-items:center;gap:12px;margin:2px 0 10px' },
      h('button', { class: 'btn go', 'data-act': 'postnew', ...(wait >= max ? { disabled: '' } : {}), onclick: () => openPosterForm() }, '🖼 はりがみを おくる'),
      h('span', { class: 'pmeta' }, wait >= max ? 'せんせいが みおわるまで まってね' : 'え（PNG・JPEG）か PDF を おくれるよ')));
  }
  for (const x of mine) body.append(h('div', { class: 'poll ' + (x.state === 'しんせい' ? 'wait' : 'ask') }, h('h3', {}, (x.state === 'しんせい' ? '📝 ' : '↩ ') + x.title),
    h('p', {}, x.state === 'しんせい' ? 'せんせいが みて いるよ。もう すこし まってね。' : 'せんせいから もどされたよ。なおして もう いちど おくってね。')));
  if (cls.teacher && R.posterOn) body.append(h('p', { class: 'pnote tnote' }, '先生の 冒険の書です。子どもが おくった はりがみは、先生用ページの「🏫 教室」で しょうにん すると ここに 出ます。'));
  if (!R.board.length) body.append(h('p', { class: 'body small' }, 'まだ はりがみは ないよ。'));
  for (const kind of ['クラスの めあて', 'かかり', 'そのほか']) {
    const its = R.board.filter((b) => b.kind === kind); if (!its.length) continue;
    body.append(h('h3', { class: 'sec' }, kind === 'クラスの めあて' ? '🎯 クラスの めあて' : kind === 'かかり' ? '🙋 かかりから' : '🧷 そのほか'),
      h('div', { class: 'wall' }, ...its.map((b) => b.file ? posterCard(b) : h('article', { class: 'poster' + (kind === 'クラスの めあて' ? ' goal' : '') }, h('h3', {}, b.title), b.body ? h('p', {}, ...linkify(b.body)) : null))));
  }
}
function posterCard(b) {
  const pdf = b.file === 'application/pdf';
  const pic = h('div', { class: 'ppic' }, h('span', { class: 'pload' }, pdf ? '📄' : 'よみこんで いるよ…'));
  const card = h('article', { class: 'poster file' }, h('h3', {}, b.title), pic, b.mine ? h('p', { class: 'pmeta' }, '✔ あなたが つくった はりがみ') : null);
  const open = h('button', { class: 'btn small', 'data-act': 'postopen', 'data-id': b.id, onclick: () => openPosterView(b) }, pdf ? '📄 ひらく' : '🔍 おおきく みる');
  card.append(h('div', { class: 'row' }, open));
  classroom.posterFile(book.id, b.id, pdf ? 'thumb' : 'full').then((r) => {
    if (r && r.ok) pic.replaceChildren(h('img', { src: `data:${r.mime};base64,${r.data}`, alt: b.title }));
    else if (!pdf) pic.replaceChildren(h('span', { class: 'pload' }, 'よみこめなかったよ'));
  });
  return card;
}
function openPosterView(b) {
  const pdf = b.file === 'application/pdf';
  openModal(async (m) => {
    m.className = 'modal build school pview';
    const box = h('div', { class: 'ttbox', 'data-scroll': '1' }, h('p', { class: 'body' }, 'よみこんで いるよ…'));
    m.append(h('h2', {}, '🧷 ' + b.title), box, h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', 'data-default': '', onclick: () => openSchool('wall') }, 'もどる')));
    const r = await classroom.posterFile(book.id, b.id, 'full');
    if (!r || !r.ok) { box.replaceChildren(h('p', { class: 'body', style: 'grid-column:1/-1' }, 'よみこめなかったよ。あとで もう いちど ためしてね。')); return; }
    const url = b64url(r.data, r.mime);
    if (!pdf) box.replaceChildren(h('img', { class: 'ttimg', src: url, alt: b.title }));
    else {
      const a = h('a', { class: 'btn go', href: url, target: '_blank', rel: 'noopener', 'data-act': 'open-pdf' }, '📄 PDFを ひらく');
      box.replaceChildren(a, h('p', { class: 'body small' }, 'べつの がめんで ひらくよ。みおわったら もどってきてね。'));
      requestAnimationFrame(() => focusButton(a));
    }
  });
}
const POSTER_MAX = 4 * 1024 * 1024;
/** 画像は 1600px・JPEG に ちいさく して おくる（Chromebook の 通信と せんせいの ドライブに やさしく） */
async function shrinkImage(file) {
  if (file.size <= 700 * 1024) { const bm0 = await createImageBitmap(file).catch(() => null); if (bm0 && Math.max(bm0.width, bm0.height) <= 1600) return file; }
  const bmp = await createImageBitmap(file);
  const sc = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * sc), hh = Math.round(bmp.height * sc);
  const c = document.createElement('canvas'); c.width = w; c.height = hh;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); g.drawImage(bmp, 0, 0, w, hh);
  return await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.86));
}
const blobB64 = (blob) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = rej; fr.readAsDataURL(blob); });
function openPosterForm() {
  let pick = null; // { blob, mime, url }
  openModal((m) => {
    m.className = 'modal build school';
    m.append(h('h2', {}, '🖼 はりがみを おくる'));
    const title = h('input', { class: 'todo-input pin', maxlength: '40', placeholder: 'れい：いきもの がかりの おしらせ', 'aria-label': 'だい' });
    let kind = 'かかり';
    const kinds = h('div', { class: 'hopts' }, ...[['かかり', '🙋 かかり'], ['そのほか', '🧷 そのほか']].map(([k, label]) => {
      const b = h('button', { class: 'btn xmat' + (k === kind ? ' on' : ''), 'data-kind': k, 'aria-pressed': String(k === kind), type: 'button' }, label);
      b.onclick = () => { kind = k; kinds.querySelectorAll('[data-kind]').forEach((y) => { const on = y.dataset.kind === kind; y.classList.toggle('on', on); y.setAttribute('aria-pressed', String(on)); }); };
      return b;
    }));
    const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,application/pdf', class: 'pfile', 'aria-label': 'ファイルを えらぶ' });
    const prev = h('div', { class: 'ppic' }, h('span', { class: 'pload' }, 'まだ えらんで いないよ'));
    const err = h('p', { class: 'perr' });
    const send = h('button', { class: 'btn go', 'data-act': 'postsend', disabled: '' }, 'おくる');
    const ok = () => { send.disabled = !(pick && title.value.trim()); };
    title.oninput = ok;
    file.onchange = async () => {
      err.textContent = ''; pick = null; ok();
      const f = file.files && file.files[0]; if (!f) return;
      try {
        if (f.type === 'application/pdf') {
          if (f.size > POSTER_MAX) throw new Error('PDFが おおきすぎるよ（4MBまで）。ページを へらしてね。');
          pick = { blob: f, mime: 'application/pdf' };
          prev.replaceChildren(h('span', { class: 'pload' }, '📄 ' + f.name));
        } else if (f.type === 'image/png' || f.type === 'image/jpeg') {
          prev.replaceChildren(h('span', { class: 'pload' }, 'じゅんびして いるよ…'));
          const blob = await shrinkImage(f);
          if (blob.size > POSTER_MAX) throw new Error('えが おおきすぎるよ。');
          pick = { blob, mime: blob.type === 'image/png' ? 'image/png' : 'image/jpeg' };
          prev.replaceChildren(h('img', { src: URL.createObjectURL(blob), alt: '' }));
        } else throw new Error('え（PNG・JPEG）か PDF を えらんでね。');
        if (!title.value.trim()) title.value = f.name.replace(/\.[^.]+$/, '').slice(0, 40);
      } catch (e) { prev.replaceChildren(h('span', { class: 'pload' }, 'まだ えらんで いないよ')); err.textContent = e.message || 'よみこめなかったよ'; file.value = ''; }
      ok();
    };
    send.onclick = async () => {
      send.disabled = true; send.textContent = 'おくって いるよ…'; err.textContent = '';
      const r = await classroom.poster(book.id, { title: title.value.trim(), kind, mime: pick.mime, data: await blobB64(pick.blob) });
      if (r && r.ok) {
        const R = classRoom(); R.myPosters = [...(R.myPosters || []), { id: r.id, title: title.value.trim(), state: 'しんせい', file: pick.mime }];
        await saveClassRoom(); note('おくったよ。せんせいが みてから はられるよ'); openSchool('wall'); return;
      }
      const why = { big: 'ファイルが おおきすぎるよ（4MBまで）', type: 'え（PNG・JPEG）か PDF を えらんでね', waiting: 'せんせいが みおわるまで まってね', off: 'いまは おくれないよ', short: 'だいを かいてね' };
      err.textContent = why[r && r.code] || 'おくれなかったよ。あとで もう いちど ためしてね';
      send.textContent = 'おくる'; ok();
    };
    m.append(h('p', { class: 'plabel' }, '① なにの はりがみ？'), kinds, h('p', { class: 'plabel' }, '② だい'), title,
      h('p', { class: 'plabel' }, '③ ファイル（Canva などで つくった え か PDF）'), h('label', { class: 'btn sky pfilebtn' }, '📁 ファイルを えらぶ', file), prev, err,
      h('p', { class: 'pnote' }, 'せんせいが みてから、みんなの かべに はられるよ。しゃしんや なまえ・じゅうしょなどは いれないでね。'),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', onclick: () => openSchool('wall') }, 'もどる'), send));
  });
}
// ------------------------------------------------------------------ せんせいからの ごほうび（0.34.0）
let giftShown = false;
// 0.74.6：ねさげの 差額を かえす（1回だけ。wallet.cut1 が しるし）。もって いる ものから 数える
async function priceRefund() {
  if (PREVIEW || !book) return;
  const w0 = await store.get(`${book.id}/wallet`);
  if (w0?.cut1) return;
  const C = PRICE_CUT_1, owned = wardrobe.owned || [], rm = room || (await store.get(`${book.id}/room`)) || {};
  let coin = 0; const mats = {}, lines = [];
  const add = (n, label) => { if (n > 0) { coin += n; lines.push(`${label}　🪙${n}`); } };
  for (const [id, n] of Object.entries(C.rides)) if (owned.includes(`ride:${id}`)) add(n, RIDES[id].name);
  const faces = owned.filter((k) => k.startsWith('face:') && !FACE_RETIRED.includes(k.slice(5))).length - 1; // はじめの 1つは ただ
  add(Math.max(0, faces) * C.face, 'ひょうじょう');
  add((Array.isArray(rm.pets) ? rm.pets.length : 0) * C.pet, 'ペット');
  if (home.objects.some((o) => o.type === 'b_petshop')) { add(C.petshop.coin, 'ペットショップ'); Object.assign(mats, C.petshop.mats); }
  if (home.objects.some((o) => o.type === 'b_tower')) add(C.tower, 'ハテナの とう');
  add((rm.big ? C.roomBig : 0) + (rm.huge ? C.roomHuge : 0), 'へやを ひろげる');
  let done = false;
  wallet = await store.update(`${book.id}/wallet`, (w) => {
    w = w || { coin: 0, materials: {} }; if (w.cut1) return w;
    done = true; w.cut1 = true; w.coin = (w.coin || 0) + coin; w.materials = w.materials || {};
    for (const [k, n] of Object.entries(mats)) w.materials[k] = (w.materials[k] || 0) + n;
    return w;
  }, { fallback: { coin: 0, materials: {} } });
  if (!done || !coin) return;
  renderHud();
  const show = () => { if (modalOpen || visiting) { setTimeout(show, 1500); return; }
    message('🪙 ねだんが やすく なったよ', `おみせの ねだんを やすく しました。\nまえの ねだんで かった ぶんの コインを かえします。\n\n${lines.join('\n')}\n\nあわせて 🪙${coin}${Object.keys(mats).length ? '（そざいも 3こずつ）' : ''}`); };
  show();
}
function checkGifts() {
  const R = cls && !cls.invalid && !cls.teacher ? cls.room : null;
  if (!R || !R.gifts || !R.gifts.length || giftShown) return;
  if (modalOpen) { setTimeout(checkGifts, 1500); return; }
  giftShown = true; openGifts();
}
function openGifts() {
  const R = classRoom(), list = (R && R.gifts) || [];
  if (!list.length) return;
  const total = list.reduce((a, g) => a + (g.coin || 0), 0);
  // 0.70.7：そざいの ごほうび（GAS 2.44.0。g.mats = { math: 5, … }）
  const MATK = ['math', 'kokugo', 'shakai', 'rika', 'eigo'], matsOf = (m) => MATK.filter((k) => m && m[k] > 0).map((k) => h('span', { class: 'gmat' }, matIcon(k), `${m[k]}`));
  const matTotal = {}; list.forEach((g) => MATK.forEach((k) => { if (g.mats && g.mats[k] > 0) matTotal[k] = (matTotal[k] || 0) + g.mats[k]; }));
  const label = () => [total ? `🪙 ${total}` : '', Object.keys(matTotal).length ? 'そざい' : ''].filter(Boolean).join('と ') + ' うけとる';
  const rs = list.find((g) => g.reset); // 0.79.0：しまと へやを もどす（GAS 2.47.0）
  openModal((m) => {
    m.className = 'modal build school gift';
    const take = h('button', { class: 'btn go', 'data-act': 'gifttake', 'data-default': '' }, label());
    take.onclick = async () => {
      if (rs && !(await askReset(rs))) return;
      take.disabled = true; take.textContent = 'うけとって いるよ…';
      const r = await classroom.giftClaim(book.id, list.map((g) => g.id));
      if (!r || !r.ok) { note('うけとれなかったよ。あとで もう いちど ためしてね'); take.disabled = false; take.textContent = label(); return; }
      const got = {}; MATK.forEach((k) => { const x = Math.floor(Number(r.mats && r.mats[k]) || 0); if (x > 0) got[k] = x; });
      if (r.coin > 0 || Object.keys(got).length) wallet = await store.update(`${book.id}/wallet`, (w) => { w = w || { coin: 0, materials: {} }; w.materials = w.materials || {}; w.coin = (w.coin || 0) + (r.coin || 0); for (const k in got) w.materials[k] = (w.materials[k] || 0) + got[k]; return w; }, { fallback: { coin: 0, materials: {} } });
      R.gifts = []; await saveClassRoom(); renderHud(); closeModal();
      const nMat = Object.values(got).reduce((a, x) => a + x, 0), said = [r.coin > 0 ? `🪙 ${r.coin}コイン` : '', nMat ? `そざい ${nMat}こ` : ''].filter(Boolean);
      if (rs && (r.items || []).some((g) => g.id === rs.id)) { await doReset(rs); return; }
      if (said.length) note(`${said.join('と ')}を もらったよ`);
    };
    m.append(h('h2', {}, '🎁 せんせいから ごほうび'),
      h('div', { class: 'giftlist', 'data-scroll': '1' }, ...list.map((g) => h('div', { class: 'giftrow' + (g.salary ? ' sal' : '') }, h('b', { class: 'gcoin' }, g.coin ? `🪙 ${g.coin}` : '', ...matsOf(g.mats)),
        h('div', {}, h('div', { class: 'gwhy' }, g.why || 'がんばったね'), g.note ? h('div', { class: 'gnote' }, '💬 ' + g.note) : null,
          g.reset ? h('div', { class: 'gnote' }, '🏝 ' + resetWhere(g) + 'に もどすよ') : null)))),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'later', onclick: closeModal }, 'あとで'), take));
  });
}
// 0.79.0：先生の ごほうびで しまと へやを もどす（'start'＝はじめの すがた、'YYYY-MM-DD'＝その日の 島。g.snap は 先生の シートの バックアップ）
function resetWhere(g) { if (g.reset === 'start') return 'しまと へやを はじめの すがた'; const [, mo, d] = g.reset.split('-').map(Number); return `しまと へやを ${mo}がつ ${d}にちの すがた`; }
function askReset(g) { // やめる・とじる なら そのまま（ごほうびは あとで うけとれる）
  return new Promise((ok) => openModal((m) => {
    m.dataset.noclose = '1';
    m.append(h('h2', {}, '🏝 しまを もどすよ'),
      h('p', { class: 'body' }, `せんせいの ごほうびで、${resetWhere(g)}に もどします。\nいまの しまと へやは なくなるよ。\nコインや そざい、きている ふくは かわらないよ。`),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'resetno', onclick: () => { closeModal(); ok(false); } }, 'やめる'),
        h('button', { class: 'btn go', 'data-act': 'resetok', 'data-default': '', onclick: () => { m.querySelectorAll('button').forEach((b) => (b.disabled = true)); m.querySelector('.body').textContent = 'もどして いるよ…'; ok(true); } }, 'もどして うけとる')));
  }));
}
async function doReset(g) {
  let nh = null, nr = null;
  if (g.reset === 'start') { nh = DEFAULT_HOME(); nr = DEFAULT_ROOM(); }
  else {
    let snap = null; try { snap = JSON.parse(g.snap || ''); } catch { snap = null; }
    if (!snap?.map?.land || !Array.isArray(snap.objects)) { message('🏝 しまを もどす', 'しまを よみこめなかったよ。せんせいに つたえてね。'); return; }
    const sr = snap.room; delete snap.look; delete snap.room; delete snap.col; delete snap.at; delete snap.rev; delete snap._friend;
    nh = { ...DEFAULT_HOME(), ...snap, decoStock: home.decoStock, readNotices: home.readNotices };
    const cur = room || (await store.get(`${book.id}/room`)) || {};
    if (sr && Array.isArray(sr.items)) { const s0 = {}; (cur.pets || []).forEach((p) => { s0[p.id] = p.s0; }); nr = { ...DEFAULT_ROOM(), ...sr, storage: {}, pets: (sr.pets || []).map((p) => ({ ...p, s0: s0[p.id] ?? 0 })) }; }
    else nr = DEFAULT_ROOM();
  }
  migrateHome(nh);
  const curH = await store.get(`${book.id}/home`), curR = await store.get(`${book.id}/room`);
  nh.rev = ((curH && curH.rev) || 0) + 1; nr.rev = ((curR && curR.rev) || 0) + 1;
  await store.set(`${book.id}/home`, nh); await store.set(`${book.id}/room`, nr);
  await store.set(`${book.id}/visitSent`, ''); // あたらしい 島を 先生の シートに 送りなおす
  staleReloading = true;
  message('🏝 しまを もどしたよ', `${resetWhere(g)}に もどしたよ。`);
  setTimeout(() => location.reload(), 2500);
}
function roomPolls(body, R) {
  const open = R.polls.filter((p) => p.state === '出す'), done = R.polls.filter((p) => p.state === 'おわり').slice().reverse();
  if (cls.teacher) { // 先生の 冒険の書（0.32.2）：つくる・しんせいを 出す・しめきる。先生は 入れない
    body.append(h('p', { class: 'pnote tnote' }, '先生の 冒険の書です。ここで 多数決を つくったり、子どもの しんせいを 出したり、しめきったり できます（先生は 入れられません）。いまの 数と 名前も 見られます。'),
      h('div', { class: 'row', style: 'justify-content:flex-start;margin:4px 0 10px' }, h('button', { class: 'btn go', 'data-act': 'tpollnew', onclick: () => openPollFormT(null) }, '＋ 多数決を つくる')));
    const reqs = R.polls.filter((p) => p.state === 'しんせい');
    for (const p of reqs) body.append(h('div', { class: 'poll ask' }, h('h3', {}, '📝 しんせい：' + p.title),
      h('p', { class: 'pmeta' }, `${p.ownerName || ''} より${p.memo ? '：' + p.memo : ''}`), h('p', {}, p.options.join(' ／ ')),
      h('div', { class: 'row', style: 'justify-content:flex-start' }, h('button', { class: 'btn go', 'data-act': 'tpollok', onclick: () => openPollFormT(p) }, 'なおして 出す'),
        h('button', { class: 'btn', 'data-act': 'tpollno', onclick: () => pollTState(p.id, 'やめた', 'この しんせいを 出さずに しまいますか？') }, '出さない'))));
    if (!open.length && !done.length && !reqs.length) body.append(h('p', { class: 'body small' }, 'いまは たすうけつは ないよ。'));
    for (const p of open) body.append(pollCard(p), h('div', { class: 'row', style: 'justify-content:flex-start;margin:-6px 0 12px' },
      h('button', { class: 'btn small', 'data-act': 'tpollclose', onclick: () => pollTState(p.id, 'おわり', 'いま しめきって、みんなに 結果を 見せますか？') }, 'いま しめきる'),
      h('button', { class: 'btn small', 'data-act': 'tpollstop', onclick: () => pollTState(p.id, 'やめた', 'この 多数決を けしますか？（子どもに 出なく なります）') }, 'けす')));
    if (done.length) body.append(h('h3', { class: 'sec' }, '✅ おわった たすうけつ'), ...done.map(pollCard));
    return;
  }
  const ticket = R.polls.find((p) => p.state === 'たのむ'), pend = R.polls.find((p) => p.state === 'しんせい');
  if (ticket) body.append(h('div', { class: 'poll ask' }, h('h3', {}, '✉ せんせいから'), h('p', {}, 'たすうけつを 1つ つくって いいよ。つくったら、せんせいが みてから みんなに だすよ。'),
    h('div', { class: 'row' }, h('button', { class: 'btn go', 'data-act': 'pollmake', onclick: () => openPollForm(ticket.id) }, '✏️ つくる'))));
  if (pend) body.append(h('div', { class: 'poll wait' }, h('h3', {}, '📝 ' + pend.title), h('p', {}, 'せんせいに みて もらって いるよ。もう すこし まってね。')));
  if (!open.length && !done.length && !ticket && !pend) body.append(h('p', { class: 'body small' }, 'いまは たすうけつは ないよ。'));
  for (const p of open) body.append(pollCard(p));
  if (done.length) body.append(h('h3', { class: 'sec' }, '✅ おわった たすうけつ'), ...done.map(pollCard));
  if (!ticket && !pend) body.append(h('div', { class: 'row' }, h('button', { class: 'btn sky', 'data-act': 'pollreq', onclick: () => openPollForm('') }, '📝 たすうけつを せんせいに おねがいする')));
}
function pollCard(p) {
  const card = h('div', { class: 'poll' + (p.state === 'おわり' ? ' done' : '') });
  card.append(h('h3', {}, (p.state === 'おわり' ? '✅ ' : '🗳 ') + p.title),
    h('p', { class: 'pmeta' }, p.state === 'おわり' ? 'けっか' : `${kanaDay(p.due)} まで ・ ${p.max > 1 ? p.max + 'つまで' : '1つ'} えらべるよ`));
  if (p.state === '出す' && !cls.teacher) {
    const pick = new Set(p.my);
    const send = h('button', { class: 'btn go', 'data-act': 'vote', ...(pick.size ? {} : { disabled: '' }) }, p.my.length ? 'いれなおす' : 'いれる');
    const opts = h('div', { class: 'popts' }, ...p.options.map((o, i) => {
      const b = h('button', { class: 'btn xmat popt' + (pick.has(i) ? ' on' : ''), 'aria-pressed': String(pick.has(i)), 'data-opt': String(i) }, o);
      b.onclick = () => {
        if (pick.has(i)) pick.delete(i); else { if (p.max === 1) pick.clear(); if (pick.size >= p.max) return; pick.add(i); }
        opts.querySelectorAll('.popt').forEach((x) => { const on = pick.has(Number(x.dataset.opt)); x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
        send.disabled = !pick.size;
      };
      return b;
    }));
    send.onclick = async () => {
      send.disabled = true; send.textContent = 'おくって いるよ…';
      const r = await classroom.vote(book.id, p.id, [...pick]);
      if (r && r.ok) { p.my = r.my; await saveClassRoom(); note('いれたよ。しめきりまで かえられるよ'); openSchool('poll'); }
      else { note(r && r.code === 'closed' ? 'もう しめきったよ' : 'おくれなかったよ。あとで もう いちど ためしてね'); send.disabled = false; send.textContent = 'いれる'; }
    };
    card.append(opts, ...(p.my.length ? [h('p', { class: 'pmine' }, '✔ いれたよ：' + p.my.map((i) => p.options[i]).join('、'))] : []), h('div', { class: 'row' }, send));
  }
  if (p.counts) { // おわった もの・担当の 子
    const top = Math.max(1, ...p.counts);
    if (p.state !== 'おわり' && !cls.teacher) card.append(h('p', { class: 'pnote' }, p.named ? 'たんとうの あなたにだけ、かずと なまえが みえるよ。' : 'たんとうの あなたにだけ、いまの かずが みえるよ。'));
    card.append(h('div', { class: 'pres' }, ...p.options.map((o, i) => h('div', { class: 'prow' + (p.state === 'おわり' && p.counts[i] === top && p.counts[i] > 0 ? ' win' : '') },
      h('span', { class: 'plab' }, o), h('span', { class: 'pbar' }, h('i', { style: `width:${Math.round(p.counts[i] / top * 100)}%` })), h('b', {}, String(p.counts[i])),
      p.who ? h('span', { class: 'pwho' }, (p.who[i] || []).join('、')) : null))),
    h('p', { class: 'pmeta' }, `${p.voters}にんが いれたよ`));
  }
  return card;
}
function roomThanks(body, R) {
  if (cls.teacher) { body.append(h('p', { class: 'pnote tnote' }, '先生の 冒険の書です。ありがとうカードは 子どもどうしで おくります。だれが だれに おくったか、1人ずつの 数は、先生用ページの「🏫 教室」で 見られます。')); return; }
  const list = R.thanks || [];
  const left = R.thanksLeft ?? 0;
  body.append(h('div', { class: 'row', style: 'justify-content:flex-start;align-items:center;gap:12px;margin:2px 0 10px' },
    h('button', { class: 'btn go', 'data-act': 'thxnew', ...(left > 0 && (R.mates || []).length ? {} : { disabled: '' }), onclick: () => openThanksForm() }, '💌 カードを おくる'),
    h('span', { class: 'pmeta' }, left > 0 ? `きょうは あと ${left}まい おくれるよ` : 'きょうは もう おくったよ。また あしたね')));
  if (!list.length) body.append(h('p', { class: 'body small' }, 'まだ カードは とどいて いないよ。'));
  else body.append(h('div', { class: 'thxlist' }, ...list.map((t) => h('div', { class: 'thx' + (thxSeen.includes(t.id) ? '' : ' new') },
    h('div', { class: 'thxw' }, t.word), h('div', { class: 'thxf' }, `${t.from}さんより ・ ${kanaDate(localYmd(t.at))}`)))));
  if (list.some((t) => !thxSeen.includes(t.id))) { thxSeen = [...new Set([...thxSeen, ...list.map((t) => t.id)])].slice(-200); store.set(`${book.id}/thxSeen`, thxSeen); }
}
function openThanksForm() {
  const R = classRoom(); let to = null, word = null;
  openModal((m) => {
    m.className = 'modal build school';
    m.append(h('h2', {}, '💌 ありがとうカード'));
    const send = h('button', { class: 'btn go', 'data-act': 'thxsend', disabled: '' }, 'おくる');
    const ok = () => { send.disabled = !(to && word); };
    const mates = h('div', { class: 'thxmates' }, ...(R.mates || []).map((x) => { const b = h('button', { class: 'btn xmat', 'data-to': String(x.n), 'aria-pressed': 'false' }, x.name); b.onclick = () => { to = x.n; mates.querySelectorAll('[data-to]').forEach((y) => { const on = Number(y.dataset.to) === to; y.classList.toggle('on', on); y.setAttribute('aria-pressed', String(on)); }); ok(); }; return b; }));
    const words = h('div', { class: 'thxwords' }, ...(R.words || []).map((w) => { const b = h('button', { class: 'btn xmat', 'data-word': w, 'aria-pressed': 'false' }, w); b.onclick = () => { word = w; words.querySelectorAll('[data-word]').forEach((y) => { const on = y.dataset.word === word; y.classList.toggle('on', on); y.setAttribute('aria-pressed', String(on)); }); ok(); }; return b; }));
    send.onclick = async () => {
      send.disabled = true; send.textContent = 'おくって いるよ…';
      const r = await classroom.thanks(book.id, to, word);
      if (r && r.ok) { R.thanksLeft = r.left; await saveClassRoom(); note('カードを おくったよ'); openSchool('thx'); }
      else { note(r && r.code === 'limit' ? 'きょうは もう おくったよ。また あしたね' : 'おくれなかったよ。あとで もう いちど ためしてね'); send.disabled = false; send.textContent = 'おくる'; }
    };
    m.append(h('p', { class: 'plabel' }, '① だれに おくる？'), mates, h('p', { class: 'plabel' }, '② なんて つたえる？'), words,
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', onclick: () => openSchool('thx') }, 'もどる'), send));
  });
}
async function pollTState(id, state, ask) {
  if (!confirm(ask)) return;
  const r = await classroom.pollT(book.id, { k: 'state', id, state });
  if (r && r.ok) { cls.room = r.room; await saveClassRoom(); note(state === 'おわり' ? 'しめきりました' : 'けしました'); openSchool('poll'); }
  else note((r && r.message) || 'おくれませんでした。あとで もう いちど ためしてください');
}
/** 先生の 冒険の書：多数決を つくる・しんせいを なおして 出す（0.32.2） */
function openPollFormT(p) {
  const pad = (x) => String(x).padStart(2, '0');
  const d0 = new Date(Date.now() + 2 * 86400000); d0.setHours(15, 0, 0, 0);
  const dl = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  openModal((m) => {
    m.className = 'modal build school';
    m.append(h('h2', {}, p ? '📝 しんせいを なおして 出す' : '＋ 多数決を つくる'));
    const title = h('input', { class: 'todo-input pin', maxlength: '40', value: p?.title || '', placeholder: 'れい：おたのしみかいの あそびは なにが いい？', 'aria-label': '題' });
    const mkOp = (i, v = '') => h('input', { class: 'todo-input pin', maxlength: '30', value: v, placeholder: `えらぶもの ${i + 1}`, 'aria-label': `えらぶもの ${i + 1}` });
    const ops = (p?.options?.length ? p.options : ['', '', '', '']).map((v, i) => mkOp(i, v));
    const opBox = h('div', { class: 'pops' }, ...ops);
    const more = h('button', { class: 'btn small', 'data-act': 'pollmore', type: 'button', ...(ops.length >= 10 ? { disabled: '' } : {}) }, '＋ ふやす');
    more.onclick = () => { if (ops.length >= 10) return; const x = mkOp(ops.length); ops.push(x); opBox.append(x); x.focus(); if (ops.length >= 10) more.disabled = true; };
    const max = h('select', { class: 'psel', 'aria-label': 'えらべる 数' }, ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((x) => h('option', { value: String(x), ...((p?.max || 1) === x ? { selected: '' } : {}) }, String(x))));
    const named = h('input', { type: 'checkbox', ...(p?.named ? { checked: '' } : {}) });
    const due = h('input', { class: 'todo-input', type: 'datetime-local', value: dl(p?.due || d0.getTime()), 'aria-label': 'しめきり' });
    const err = h('p', { class: 'perr', role: 'status' });
    const send = h('button', { class: 'btn go', 'data-act': 'tpollsend' }, '出す');
    send.onclick = async () => {
      const v = { id: p?.id || '', title: title.value.trim(), options: ops.map((x) => x.value.trim()).filter(Boolean), max: Number(max.value) || 1, named: named.checked, due: due.value };
      if (!v.title) { err.textContent = '題を 書いてください'; return; }
      if (v.options.length < 2) { err.textContent = 'えらぶものを 2つ 以上 書いてください'; return; }
      if (v.max > v.options.length) { err.textContent = 'えらべる 数が、えらぶものの 数より 多いです'; return; }
      if (!v.due) { err.textContent = 'しめきりを 入れてください'; return; }
      send.disabled = true; send.textContent = 'おくって います…';
      const r = await classroom.pollT(book.id, { k: 'save', poll: v });
      if (r && r.ok) { cls.room = r.room; await saveClassRoom(); note('出しました'); openSchool('poll'); }
      else { err.textContent = (r && r.message) || 'おくれませんでした。あとで もう いちど ためしてください'; send.disabled = false; send.textContent = '出す'; }
    };
    m.append(h('label', { class: 'plabel' }, '題'), title, h('label', { class: 'plabel' }, 'えらぶもの（2〜10こ）'), opBox, h('div', { class: 'row', style: 'justify-content:flex-start;margin:2px 0' }, more),
      h('label', { class: 'pcheck' }, '1人 ', max, ' こまで えらべる'), h('label', { class: 'pcheck' }, named, ' きめい（担当の 子にも 名前を 見せる）'),
      h('label', { class: 'plabel' }, 'しめきり'), due, err,
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', onclick: () => openSchool('poll') }, 'もどる'), send));
    requestAnimationFrame(() => title.focus());
  });
}
async function saveClassRoom() { const R = cls.room; await store.update(`${book.id}/class`, (c) => c && ({ ...c, room: R })); }
/** たすうけつを せんせいに おねがいする（たのまれた ときは id） */
function openPollForm(id) {
  openModal((m) => {
    m.className = 'modal build school';
    m.append(h('h2', {}, id ? '✏️ たすうけつを つくる' : '📝 たすうけつを おねがいする'),
      h('p', { class: 'body small' }, 'せんせいが みてから、みんなに だすよ。'));
    const title = h('input', { class: 'todo-input pin', maxlength: '40', placeholder: 'れい：おたのしみかいの あそびは なにが いい？', 'aria-label': 'だい' });
    const mkOp = (i) => h('input', { class: 'todo-input pin', maxlength: '30', placeholder: `えらぶもの ${i + 1}`, 'aria-label': `えらぶもの ${i + 1}` });
    const ops = [0, 1, 2, 3].map(mkOp);
    const opBox = h('div', { class: 'pops' }, ...ops);
    const more = h('button', { class: 'btn small', 'data-act': 'pollmore', type: 'button' }, '＋ ふやす');
    more.onclick = () => { if (ops.length >= 10) return; const x = mkOp(ops.length); ops.push(x); opBox.append(x); x.focus(); if (ops.length >= 10) more.disabled = true; };
    const two = h('select', { class: 'psel', 'aria-label': 'えらべる かず' }, ...[1, 2, 3].map((x) => h('option', { value: String(x) }, String(x)))), named = h('input', { type: 'checkbox' });
    const memo = h('input', { class: 'todo-input pin', maxlength: '60', placeholder: 'れい：あそびがかりです', 'aria-label': 'せんせいへの ひとこと' });
    const err = h('p', { class: 'perr', role: 'status' });
    const send = h('button', { class: 'btn go', 'data-act': 'pollsend' }, 'せんせいに おくる');
    send.onclick = async () => {
      const v = { id, title: title.value.trim(), options: ops.map((x) => x.value.trim()).filter(Boolean), max: Number(two.value) || 1, named: named.checked, memo: memo.value.trim() };
      if (!v.title) { err.textContent = 'だいを かいてね'; return; }
      if (v.options.length < 2) { err.textContent = 'えらぶものを 2つ いじょう かいてね'; return; }
      if (v.max > v.options.length) { err.textContent = 'えらべる かずが、えらぶものより おおいよ'; return; }
      send.disabled = true; send.textContent = 'おくって いるよ…';
      const r = await classroom.pollReq(book.id, v);
      if (r && r.ok) {
        const R = classRoom(); const x = R.polls.find((p) => p.id === (id || r.id));
        if (x) Object.assign(x, { state: 'しんせい', title: v.title }); else R.polls.push({ id: r.id, state: 'しんせい', title: v.title, options: v.options, max: v.max, named: v.named, my: [], owner: true });
        await saveClassRoom(); note('せんせいに おくったよ'); openSchool('poll');
      } else { err.textContent = r && r.code === 'waiting' ? 'まえの おねがいを せんせいが みて いるよ。まってね' : 'おくれなかったよ。あとで もう いちど ためしてね'; send.disabled = false; send.textContent = 'せんせいに おくる'; }
    };
    m.append(h('label', { class: 'plabel' }, 'だい'), title, h('label', { class: 'plabel' }, 'えらぶもの（2〜10こ）'), opBox, h('div', { class: 'row', style: 'justify-content:flex-start;margin:2px 0' }, more),
      h('label', { class: 'pcheck' }, '1にん ', two, ' こまで えらべる'), h('label', { class: 'pcheck' }, named, ' だれが なにに いれたか、たんとうの じぶんにも みえる'),
      h('label', { class: 'plabel' }, 'せんせいへの ひとこと（かかなくても いいよ）'), memo, err,
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', onclick: () => openSchool('poll') }, 'もどる'), send));
    requestAnimationFrame(() => title.focus());
  });
}

// ------------------------------------------------------------------ クラスイベント（みんなで もくひょう。仕様書11-3）
// 先生の シート「イベント」の 期間中は、イベントひろばの モニュメントに イベントの ふだが でる
const activeEvent = () => (cls && !cls.invalid ? (cls.events || []).find((e) => e.open) : null);
const doneEvents = () => (cls && !cls.invalid ? (cls.events || []).filter((e) => e.done >= e.goal) : []);
let claimedEvents = [];
function gateTile() {
  if (scene !== 'island' || !activeEvent()) return null;
  const pz = home.objects.find((o) => o.type === 'plaza');
  return pz ? [pz.x + 1, pz.y + 1] : null; // v0.19.1：もんは なくなり、まんなかの モニュメントが イベントの しるし
}
// ツリーの イベント（名前に「ツリー」「クリスマス」）は、ひろばに ツリーが たち、みんなの 数で かざりが ふえる
const isTreeEvent = (ev) => !!ev && /ツリー|クリスマス/.test(ev.name);
function treeTile() {
  const g = gateTile(); if (!g || !isTreeEvent(activeEvent())) return null;
  return g; // ツリーの イベントの あいだは、ツリーが その月の モニュメントの かわりに たつ
}
const treeStage = (ev) => { const k = ev.done / ev.goal; return k >= 1 ? 3 : k >= .6 ? 2 : k >= .3 ? 1 : 0; };
const isGate = (x, y) => { const g = gateTile(); if (g && g[0] === x && g[1] === y) return true; const t = treeTile(); return !!t && t[0] === x && t[1] === y; };
// 月の モニュメント（v0.19.0）：イベントひろばの まんなかに、その月の かざりが たつ。イベントの あいだは 上に 名前と すすみぐあいの ふだが でる（v0.19.1。もんの 絵は つかわない）
const MON_FILES = ['mon_01_kadomatsu', 'mon_02_setsubun', 'mon_03_hinamatsuri', 'mon_04_sakura', 'mon_05_koinobori', 'mon_06_ajisai', 'mon_07_tanabata', 'mon_08_natsu', 'mon_09_tsukimi', 'mon_10_halloween', 'mon_11_aki', 'mon_12_snowman'];
const monImgs = {};
const monMonth = () => new Date().getMonth();
function loadMon(m) { if (monImgs[m] !== undefined) return; monImgs[m] = null; const im = new Image(); im.onload = () => { monImgs[m] = im; }; im.src = new URL(`../assets/home/${MON_FILES[m]}.webp?v=${HOME_VERSION}`, import.meta.url).href; }
function monTile() {
  if (scene !== 'island') return null;
  const pz = home.objects.find((o) => o.type === 'plaza');
  if (!pz) return null; loadMon(monMonth());
  return [pz.x + 1, pz.y + 1];
}
const isMon = (x, y) => { const m = monTile(); return !!m && m[0] === x && m[1] === y && !!monImgs[monMonth()]; };
function drawMon(m, cx, cy) {
  const im = monImgs[monMonth()]; if (!im) return;
  const mw = T * 1.9, mh = im.height * mw / im.width, x = m[0] * T - cx + T * .5 - mw / 2, y = m[1] * T - cy + T * .92 - mh;
  ctx.fillStyle = 'rgba(60,40,20,.14)'; ctx.beginPath(); ctx.ellipse(x + mw / 2, y + mh - T * .05, T * .55, T * .14, 0, 0, 7); ctx.fill();
  ctx.drawImage(im, x, y, mw, mh);
}
const GATE = { type: 'gate', gate: true };
function unclaimedEvent() { return doneEvents().find((e) => !claimedEvents.includes(e.id)); }
const eventImgs = {};
for (const [k, src] of [['gate', 'assets/home/event_gate.webp?v=0.80.1'], ['t0', 'assets/home/xmas_tree0.webp?v=0.80.1'], ['t1', 'assets/home/xmas_tree1.webp?v=0.80.1'], ['t2', 'assets/home/xmas_tree2.webp?v=0.80.1'], ['t3', 'assets/home/xmas_tree3.webp?v=0.80.1']]) {
  const im = new Image(); im.onload = () => { eventImgs[k] = im; }; im.src = new URL('../' + src, import.meta.url).href;
}
function drawGate(now) {
  const g = gateTile(); if (!g) return;
  const [cx, cy] = camera();
  const x = g[0] * T - cx, y = g[1] * T - cy, w = T;
  const ev = activeEvent();
  const tt = treeTile();
  if (tt && eventImgs['t' + treeStage(ev)]) { // ツリー（ひろばの まんなか）
    const im = eventImgs['t' + treeStage(ev)], tw = T * 1.7, th = im.height * tw / im.width;
    const tx = tt[0] * T - cx + (T - tw) / 2, ty = tt[1] * T - cy + T * .95 - th;
    ctx.fillStyle = 'rgba(60,40,20,.16)'; ctx.beginPath(); ctx.ellipse(tx + tw / 2, ty + th - T * .04, T * .45, T * .12, 0, 0, 7); ctx.fill();
    ctx.drawImage(im, tx, ty, tw, th);
  }
  // イベントの ふだ（モニュメントの 上）。名前と みんなの すすみぐあい
  const k = Math.min(1, ev.done / ev.goal);
  const ti = tt && eventImgs['t' + treeStage(ev)], im = monImgs[monMonth()];
  const top = ti ? y + T * .95 - ti.height * T * 1.7 / ti.width : im ? y + T * .92 - im.height * T * 1.9 / im.width : y - T * .2;
  let fs = Math.round(T * .28); ctx.font = `bold ${fs}px "Zen Maru Gothic", sans-serif`;
  while (ctx.measureText(ev.name).width > T * 2.6 && fs > 9) { fs--; ctx.font = `bold ${fs}px "Zen Maru Gothic", sans-serif`; }
  const sw = Math.max(T * 1.6, ctx.measureText(ev.name).width + T * .5), sh = T * .72, sx = x + w / 2 - sw / 2, sy = top - sh - T * .04;
  // 主人公が ふだの うしろに いるときは うすくする（体が かくれないように）
  const hx = (player.fx + .5) * T - cx, hy = (player.fy + .92) * T - cy;
  const behind = hx > sx - T * .3 && hx < sx + sw + T * .3 && hy > sy && hy - T * 1.1 < sy + sh;
  ctx.save(); if (behind) ctx.globalAlpha = .35;
  ctx.fillStyle = 'rgba(60,40,20,.18)'; roundRect(sx + 2, sy + 4, sw, sh, T * .2); ctx.fill();
  ctx.fillStyle = '#fff4dc'; roundRect(sx, sy, sw, sh, T * .2); ctx.fill();
  ctx.strokeStyle = '#d9a86a'; ctx.lineWidth = Math.max(2, T * .05); ctx.stroke();
  ctx.fillStyle = '#7a3e1c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ev.name, sx + sw / 2, sy + sh * .36);
  const bx = sx + T * .2, bw = sw - T * .4, by = sy + sh * .64, bh = T * .14;
  ctx.fillStyle = '#ead9b8'; roundRect(bx, by, bw, bh, bh / 2); ctx.fill();
  ctx.fillStyle = '#7cc6a4'; roundRect(bx, by, Math.max(bh, bw * k), bh, bh / 2); ctx.fill();
  ctx.restore();
  if (unclaimedEvent()) drawUnreadBadge(sx + sw, sy, now);
}
function eventCard(ev) {
  const k = Math.min(1, ev.done / ev.goal);
  const tree = isTreeEvent(ev) ? h('img', { class: 'ev-tree', src: new URL(`../assets/home/xmas_tree${treeStage(ev)}.webp?v=${HOME_VERSION}`, import.meta.url).href, alt: '' }) : null;
  return h('div', { class: 'ev-card' + (tree ? ' has-tree' : ''), 'data-event': ev.id }, tree,
    h('h3', {}, `🎉 ${ev.name}`),
    ev.desc ? h('p', { class: 'body small' }, ev.desc) : null,
    h('div', { class: 'ev-bar' }, h('div', { class: 'ev-fill', style: `width:${Math.round(k * 100)}%` })),
    h('p', { class: 'ev-num' }, ev.done >= ev.goal ? `たっせい！ みんなで ${ev.done}もん` : `みんなで ${ev.done} / ${ev.goal}もん`),
    h('p', { class: 'body small' }, `${ev.start.slice(5).replace('-', '/')}〜${ev.end.slice(5).replace('-', '/')}　1人 1日 ${ev.cap}もんまで かぞえるよ`));
}
async function claimEvent(ev) {
  if (claimedEvents.includes(ev.id)) return;
  claimedEvents = [...claimedEvents, ev.id];
  await store.set(`${book.id}/eventsClaimed`, claimedEvents);
  const f = FURNITURE[ev.reward];
  if (f) {
    if (!room) await loadRoom();
    room.storage[ev.reward] = (room.storage[ev.reward] || 0) + 1; await saveRoom();
  }
  // かざりだなに 記念の トロフィー
  await store.update(`${book.id}/collection`, (list) => {
    list = Array.isArray(list) ? list : [];
    if (list.some((x) => x.appId === 'class-event' && x.id === ev.id)) return list;
    return [...list, { appId: 'class-event', subject: 'event', id: ev.id, name: ev.name.slice(0, 30), img: '', kind: 'trophy', at: new Date().toISOString() }];
  }, { fallback: [] });
  message('🎉 たっせい！', `${ev.name}\nクラスの みんなで がんばったね。\n${f ? `ごほうびの「${f.name}」が「しまってある かぐ」に とどいたよ。\n` : ''}かざりだなに きねんの トロフィーが ならんだよ。`);
}
function openEvent() {
  const ev = activeEvent() || unclaimedEvent();
  if (!ev) return;
  openModal((m) => {
    m.className = 'modal build ev';
    const canClaim = ev.done >= ev.goal && !claimedEvents.includes(ev.id);
    m.append(h('h2', {}, '🎪 イベント'), eventCard(ev),
      h('p', { class: 'body small' }, canClaim ? 'みんなで たっせい した！ ごほうびを うけとろう。' : 'しまで もんだいを とくと、みんなの かずが ふえるよ。'),
      h('div', { class: 'row end' },
        h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる'),
        canClaim ? h('button', { class: 'btn go', 'data-act': 'claim', 'data-default': '', onclick: () => { closeModal(); claimEvent(ev); } }, 'ごほうびを うけとる') : null));
  });
}

// ================================================================== 自分の家の中（v0.11.0、仕様書10章）
// 島と 同じ 主人公・同じ 操作で、へやの 中を 歩く。へやの マスは 遠近に あわせて 絵の 床に のせる
let scene = 'island';     // 'island' | 'room'
let room = null;          // p1/room の中身
let islandPos = null;     // へやに 入る まえに いた 島の 場所
let roomEdit = null;      // もようがえ中：{ cur:[x,y], move:{item, from:[x,y]} | null, place:{type} | null }
const roomImgs = {};      // 絵（へや・かぐ）
// へやの 大きさ（0.57.0）：src＝はじめ（6×5）・big（8×6）・huge（10×7）
const roomSizeKey = () => (room?.huge ? 'huge' : room?.big ? 'big' : 'src');
const wallPrefix = () => ({ huge: 'wallhuge:', big: 'wallbig:', src: 'wall:' })[roomSizeKey()];
function loadWallDecorImages() { for (const [k, d] of Object.entries(WALL_DECOR)) if (!roomImgs['wd:' + k]) { const im = new Image(); im.onload = () => { roomImgs['wd:' + k] = im; }; im.src = d.src; } }
function loadRoomImages() {
  const want = roomSizeKey(); // いまの 大きさの 絵だけ よむ
  for (const [k, w] of Object.entries(ROOM_WALLS)) { const key = wallPrefix() + k; if (!roomImgs[key]) { const im = new Image(); im.onload = () => { roomImgs[key] = im; }; im.src = w[want]; } }
  for (const [k, f] of Object.entries(FURNITURE)) {
    if (!roomImgs[k]) { const im = new Image(); im.onload = () => { roomImgs[k] = im; }; im.src = f.src; }
    for (const [d, v] of Object.entries(f.views || {})) if (!roomImgs[k + ':' + d]) { const im = new Image(); im.onload = () => { roomImgs[k + ':' + d] = im; }; im.src = v.src; }
  }
}
// むきに あわせた 床の 大きさ（左右むきでは w と h が いれかわる）
const fsize = (it) => { const f = FURNITURE[it.type] || { w: 1, h: 1 }; return (it.dir === 'left' || it.dir === 'right') ? { w: f.h, h: f.w } : { w: f.w, h: f.h }; };
// その かぐが むける むき（絵が ある むきだけ）
function furnDirs(type) { const v = FURNITURE[type]?.views || {}; return ['down', ...(v.left ? ['left'] : []), ...(v.up ? ['up'] : []), ...(v.left ? ['right'] : [])]; }
function nextDir(type, d) { const a = furnDirs(type); return a[(a.indexOf(d || 'down') + 1) % a.length]; }
const inRoom = (x, y) => x >= 0 && y >= 0 && x < ROOM.cols && y < ROOM.rows;
const isDoor = (x, y) => ROOM.door.some(([a, b]) => a === x && b === y);
function roomItemsAt(x, y, items = room.items) {
  return items.filter((it) => { const f = fsize(it); return x >= it.x && x < it.x + f.w && y >= it.y && y < it.y + f.h; });
}
function roomItemAt(x, y) { const a = roomItemsAt(x, y); return a.find((it) => !FURNITURE[it.type].flat) || a[0] || null; }
function roomWalkable(x, y) { return inRoom(x, y) && !roomItemsAt(x, y).some((it) => !FURNITURE[it.type].flat); }

// へやの 絵を 画面に おさめる（よこ・たて どちらも はみださない）
function roomView() {
  const w = window.innerWidth, hh = window.innerHeight;
  const k = Math.min(w / ROOM.img.w, hh / ROOM.img.h);
  return { k, ox: (w - ROOM.img.w * k) / 2, oy: (hh - ROOM.img.h * k) / 2 };
}
// マスの 座標（u は よこ 0〜6、v は おく 0〜5）→ 画面の 位置
function roomPt(u, v) {
  const F = ROOM.floor, t = v / ROOM.rows;
  const y = F.y0 + (F.y1 - F.y0) * t;
  const L = F.back[0] + (F.front[0] - F.back[0]) * t, R = F.back[1] + (F.front[1] - F.back[1]) * t;
  const x = L + (R - L) * (u / ROOM.cols);
  const V = roomView();
  return [V.ox + x * V.k, V.oy + y * V.k];
}
function roomCellW(v) {
  const F = ROOM.floor, t = v / ROOM.rows, V = roomView();
  return ((F.back[1] - F.back[0]) + ((F.front[1] - F.front[0]) - (F.back[1] - F.back[0])) * t) / ROOM.cols * V.k;
}
function roomTileAt(sx, sy) {
  const V = roomView(), F = ROOM.floor;
  const y = (sy - V.oy) / V.k, x = (sx - V.ox) / V.k;
  const t = (y - F.y0) / (F.y1 - F.y0);
  if (t < 0 || t >= 1) return null;
  const L = F.back[0] + (F.front[0] - F.back[0]) * t, R = F.back[1] + (F.front[1] - F.back[1]) * t;
  const u = (x - L) / (R - L) * ROOM.cols;
  if (u < 0 || u >= ROOM.cols) return null;
  return [Math.floor(u), Math.floor(t * ROOM.rows)];
}

async function loadRoom() {
  room = await store.get(`${book.id}/room`);
  if (!room) { room = DEFAULT_ROOM(); await store.set(`${book.id}/room`, room); }
  room.storage = room.storage || {};
  if ((room.v || 1) < 2) { // v2：つくえの まえの いすを うしろむきに
    const ch = room.items.find((it) => it.type === 'chair' && it.x === 4 && it.y === 1 && !it.dir);
    if (ch) ch.dir = 'up';
    room.v = 2; saveRoom();
  }
  room.walls = room.walls || ['stripe', 'flower'];
  applyRoomSize();
  loadRoomImages();
}
// へやの 大きさ（v0.23.0）
function applyRoomSize() { Object.assign(ROOM, room?.huge ? ROOM_HUGE : room?.big ? ROOM_BIG : ROOM_SMALL); loadWallDecorImages(); }
async function saveRoom() { // 0.70.5：へやも 古い 画面で 上書きしない（saveHome と 同じ rev の しくみ）
  if (visiting || inClass || staleReloading) return;
  let stale = false;
  await store.update(`${book.id}/room`, (cur) => { if (cur && (cur.rev || 0) > (room.rev || 0)) { stale = true; return cur; } room.rev = (room.rev || 0) + 1; return room; }, { fallback: null });
  if (stale) reloadStale();
}

// ---- がっこうの きょうしつ（0.61.0・画像依頼セット22）：へやと 同じ しくみで 歩く。かぐは うごかせない。しらべると がっこうの タブ
let inClass = false, classStash = null;
async function enterClass() {
  if (scene === 'room' || visiting || !book) return;
  if (modalOpen) closeModal();
  pathQueue = []; pendingInteract = null; heldDir = null;
  islandPos = { x: player.x, y: player.y, dir: player.dir };
  await saveHome();
  classStash = { ROOM: { ...ROOM, floor: { ...ROOM.floor } }, room };
  Object.assign(ROOM, CLASS_ROOM);
  room = { items: CLASS_ITEMS(), wallItems: [], storage: {} };
  if (!roomImgs['class:bg']) { const im = new Image(); im.onload = () => { roomImgs['class:bg'] = im; }; im.src = CLASS_BG; }
  for (const [k, f] of Object.entries(FURNITURE)) if (f.cls && !roomImgs[k]) { const im = new Image(); im.onload = () => { roomImgs[k] = im; }; im.src = f.src; }
  inClass = true; scene = 'room';
  const [dx, dy] = ROOM.door[0];
  Object.assign(player, { x: dx, y: dy, fx: dx, fy: dy, dir: 'up', moving: false });
  document.body.classList.add('in-room', 'in-class');
  if (cls && !cls.invalid) refreshHomework();
  if (mtDone === null) refreshMt();
}
function leaveClassState() {
  if (!inClass) return;
  inClass = false;
  if (classStash) { Object.assign(ROOM, classStash.ROOM); room = classStash.room; classStash = null; }
  document.body.classList.remove('in-class');
}
async function enterRoom() {
  if (scene === 'room') return;
  if (visiting && !visiting.hasRoom) return;
  if (!room && !visiting) await loadRoom();
  pathQueue = []; pendingInteract = null; heldDir = null;
  islandPos = { x: player.x, y: player.y, dir: player.dir };
  await saveHome();
  scene = 'room';
  const [dx, dy] = ROOM.door[0];
  Object.assign(player, { x: dx, y: dy, fx: dx, fy: dy, dir: 'up', moving: false });
  document.body.classList.add('in-room');
}
async function exitRoom() {
  if (scene !== 'room') return;
  if (roomEdit) endRoomEdit();
  pathQueue = []; pendingInteract = null; heldDir = null;
  scene = 'island';
  document.body.classList.remove('in-room');
  const wasClass = inClass; leaveClassState();
  // 家（きょうしつ なら がっこう）の まえ（入口）に 立つ
  const hs = home.objects.find((o) => o.type === (wasClass ? 'school' : 'house'));
  const front = hs ? (wasClass ? [hs.x + Math.floor(OBJECT_TYPES.school.w / 2), hs.y + OBJECT_TYPES.school.h] : [hs.x + 1, hs.y + OBJECT_TYPES.house.h]) : [islandPos?.x, islandPos?.y];
  const p = walkable(front[0], front[1]) ? front : (nearestWalkable(front[0], front[1]) || [islandPos.x, islandPos.y]);
  Object.assign(player, { x: p[0], y: p[1], fx: p[0], fy: p[1], dir: 'down', moving: false });
  await saveHome();
}

function roomFacing() {
  const [dx, dy] = DIRS[player.dir];
  const it = roomItemAt(player.x + dx, player.y + dy);
  if (it && FURNITURE[it.type].act) return it;
  const p = petAt(player.x + dx, player.y + dy);
  return p ? { pet: p, x: player.x + dx, y: player.y + dy, type: '_pet' } : null;
}
function roomInteract(it) {
  if (it.pet) return petTalk(it.pet);
  const f = FURNITURE[it.type];
  if (inClass) return classInteract(f);
  if (visiting) { // v0.54.0：ともだちの へや
    if (f.act === 'shelf') return openShelf();
    return message(`${visiting.name}の へや`, `${f.name}だね。ともだちの へやは 見るだけ だよ。`);
  }
  if (f.act === 'desk') return openDesk();
  if (f.act === 'shelf') return openShelf();
  if (f.act === 'bed') return message('ベッド', `${book.name}さんの ベッド。\nよく ねると、あたまも からだも げんきに なるよ。`);
  if (f.act === 'books') return message('ほんだな', 'すきな ほんが ならんでいるよ。\nしまで しらべた ことも、ほんで たしかめてみよう。');
}
const CLASS_TAB = { c_mt: 'mt', c_hw: 'hw', c_poll: 'poll', c_thx: 'thx', c_wall: 'wall', c_memo: 'memo' };
function classInteract(f) {
  const tab = CLASS_TAB[f.act]; if (!tab) return;
  if (tab !== 'mt' && !classRoom()) return message(f.name, 'クラスに はいると、ここに しゅくだいや おしらせが とどくよ。\nいまは「じぶんの つくえ」で まいトレが できるよ。');
  openSchool(tab);
}
// きょうしつの かぐの 上の「！」：まだの ものが ある とき
function classBadgeOn(act) {
  if (act === 'c_mt') return mtDone === false;
  if (!classRoom() || cls.teacher) return false;
  if (act === 'c_hw') return hwOpenCount() > 0;
  if (act === 'c_poll') return pollOpenCount() > 0;
  if (act === 'c_thx') return thxNewCount() > 0;
  return false;
}
function roomFrontOf(it) {
  const f = fsize(it), cands = [];
  for (let x = it.x; x < it.x + f.w; x++) cands.push([x, it.y + f.h, 'up']);
  for (let y = it.y; y < it.y + f.h; y++) { cands.push([it.x - 1, y, 'right'], [it.x + f.w, y, 'left']); }
  let best = null;
  for (const [x, y, dir] of cands) {
    if (!roomWalkable(x, y)) continue;
    const p = findPath(player.x, player.y, x, y);
    if (p && (!best || p.length < best.p.length)) best = { x, y, p, dir };
  }
  return best;
}
let roomFaceDir = null;
function roomTap(e) {
  const tile = roomTileAt(e.clientX, e.clientY);
  if (roomEdit) { if (tile) { roomEdit.cur = tile; roomEditSelect(); } return; }
  if (!tile) return;
  const pt = petAt(tile[0], tile[1]);
  if (pt) { const f = roomFrontOf({ x: tile[0], y: tile[1], type: '_pet' }); if (f) { pathQueue = f.p; pendingInteract = { pet: pt, type: '_pet' }; roomFaceDir = f.dir; } else if (Math.abs(tile[0] - player.x) + Math.abs(tile[1] - player.y) <= 1) petTalk(pt); return; }
  const it = roomItemAt(tile[0], tile[1]);
  if (it && FURNITURE[it.type].act) {
    const f = roomFrontOf(it);
    if (f) { pathQueue = f.p; pendingInteract = it; roomFaceDir = f.dir; }
    return;
  }
  if (roomWalkable(tile[0], tile[1])) { pathQueue = findPath(player.x, player.y, tile[0], tile[1]) || []; pendingInteract = null; }
}

function drawRoom(now) {
  const w = window.innerWidth, hh = window.innerHeight;
  ctx.fillStyle = '#f3e3c8'; ctx.fillRect(0, 0, w, hh);
  const V = roomView();
  const wp = wallPrefix(), wall = inClass ? roomImgs['class:bg'] : (roomImgs[wp + room.wall] || roomImgs[wp + 'stripe']);
  if (wall) ctx.drawImage(wall, V.ox, V.oy, ROOM.img.w * V.k, ROOM.img.h * V.k);
  // かべかざり（0.57.0）：おくの かべの 4つの 場所
  (room.wallItems || []).forEach((t, i) => {
    const im = t && roomImgs['wd:' + t], sl = ROOM.wallSlots?.[i]; if (!im || !sl) return;
    const s2 = ROOM.wallSize * V.k, k2 = Math.min(s2 / im.width, s2 / im.height), w2 = im.width * k2, h2 = im.height * k2;
    ctx.drawImage(im, V.ox + sl[0] * V.k - w2 / 2, V.oy + sl[1] * V.k - h2 / 2, w2, h2);
  });
  // もようがえ中：マス目
  if (roomEdit) {
    ctx.save(); ctx.strokeStyle = 'rgba(120,90,50,.25)'; ctx.lineWidth = 1.5;
    for (let v = 0; v <= ROOM.rows; v++) { const [a, b] = roomPt(0, v), [c, d] = roomPt(ROOM.cols, v); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
    for (let u = 0; u <= ROOM.cols; u++) { const [a, b] = roomPt(u, 0), [c, d] = roomPt(u, ROOM.rows); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
    ctx.restore();
  }
  const quad = (x, y, w2, h2, fill, stroke) => {
    const p = [roomPt(x, y), roomPt(x + w2, y), roomPt(x + w2, y + h2), roomPt(x, y + h2)];
    ctx.beginPath(); p.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
  };
  // 置こうとしている かぐの 場所
  const ghost = roomGhost();
  if (ghost) quad(ghost.x, ghost.y, ghost.w, ghost.h, ghost.ok ? 'rgba(90,190,120,.35)' : 'rgba(230,90,80,.35)', ghost.ok ? '#3a9a5a' : '#d0473b');
  if (roomEdit && !ghost) quad(roomEdit.cur[0], roomEdit.cur[1], 1, 1, 'rgba(255,214,107,.35)', '#e0a43a');
  // かぐと 主人公を 奥から じゅんに
  const list = room.items.filter((it) => !(roomEdit?.move && roomEdit.move.item === it));
  const items = list.map((it) => ({ it, z: FURNITURE[it.type].flat ? -1 : it.y + fsize(it).h }));
  items.push({ hero: true, z: player.fy + 0.99 });
  if (!inClass && !roomEdit) { petsTick(now); for (const p of petList()) items.push({ pet: p, z: petRT(p).fy + 0.95 }); }
  if (ghost) items.push({ ghostItem: ghost, z: ghost.flat ? -0.5 : ghost.y + ghost.h + 0.01 });
  items.sort((a, b) => a.z - b.z);
  for (const x of items) {
    if (x.pet) { drawPet(x.pet, now); continue; }
    if (x.hero) {
      const [px, py] = roomPt(player.fx + .5, player.fy + .82);
      const s = roomCellW(player.fy + .82) * 1.2 / 192;
      ctx.fillStyle = 'rgba(60,40,20,.18)'; ctx.beginPath(); ctx.ellipse(px, py, 60 * s, 18 * s, 0, 0, 7); ctx.fill();
      if (heroParts) heroParts.draw(ctx, px, py, player.dir, player.moving ? 1 : 0, s);
      continue;
    }
    const it = x.ghostItem || x.it, f = FURNITURE[it.type];
    const dir = it.dir || 'down', vk = dir === 'right' ? 'left' : dir;
    const view = vk !== 'down' && f.views?.[vk];
    const img = view ? roomImgs[it.type + ':' + vk] : roomImgs[it.type];
    if (!img) continue;
    const fz = fsize(it), vb = it.y + fz.h - (f.flat ? fz.h / 2 - 0.1 : 0.12);
    const [cx2, by] = roomPt(it.x + fz.w / 2, vb);
    const pw = (view ? view.sw : f.sw) * roomCellW(vb), ph = pw * img.height / img.width;
    ctx.globalAlpha = x.ghostItem ? 0.75 : 1;
    ctx.save();
    if (dir === 'right') { ctx.translate(cx2, 0); ctx.scale(-1, 1); ctx.translate(-cx2, 0); } // 右むきは 左むきの 絵を はんてん
    if (f.flat) ctx.drawImage(img, cx2 - pw / 2, by - ph / 2, pw, ph);
    else ctx.drawImage(img, cx2 - pw / 2, by - ph, pw, ph);
    ctx.restore();
    ctx.globalAlpha = 1;
    // かざりだなに バッジを ならべる
    if (f.act === 'shelf' && !x.ghostItem) drawShelfBadges(cx2 - pw / 2, by - ph, pw, ph);
    if (inClass && f.act && classBadgeOn(f.act)) drawClassBadge(cx2, by - ph, roomCellW(vb), now);
  }
  // しらべられる かぐの 名前
  const hint = document.getElementById('hint');
  const fc = !roomEdit && !player.moving && !modalOpen && roomFacing();
  if (fc) { hint.textContent = fc.pet ? `${fc.pet.name}を なでる` : `${FURNITURE[fc.type].name}を しらべる`; hint.classList.add('show'); } else hint.classList.remove('show');
}
function drawClassBadge(cx, top, cw, now) {
  const r = cw * .16, bob = Math.sin(now / 250) * 4, cy = top - r * 1.1 + bob;
  ctx.fillStyle = '#e8483b'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(r * 1.3)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('！', cx, cy + 1);
}
let shelfCache = { at: 0, imgs: [] };
function drawShelfBadges(x, y, w, h2) {
  if (performance.now() - shelfCache.at > 3000) {
    shelfCache.at = performance.now();
    store.get(`${book.id}/collection`, []).then((list) => {
      shelfCache.imgs = (list || []).slice(-9).map((c) => { const im = new Image(); im.src = new URL(c.img || '', new URL('../', import.meta.url)).href; return im; });
    });
  }
  // 3だん × 3こ
  shelfCache.imgs.forEach((im, i) => {
    if (!im.complete || !im.naturalWidth) return;
    const row = Math.floor(i / 3), col = i % 3, s = w * 0.2;
    const bx = x + w * (0.22 + col * 0.28) - s / 2, by = y + h2 * (0.32 + row * 0.25) - s;
    ctx.drawImage(im, bx, by, s, s);
  });
}

// ---------------------------------------------------------------- ペット（0.72.0。へやで くらす。世話を しなくても へらない）
const petImgs = {}, petState = new Map();
function petImg(kind) {
  if (!PETS[kind]) return null;
  if (!petImgs[kind]) { const im = new Image(); petImgs[kind] = { im, ok: false }; im.onload = () => { petImgs[kind].ok = true; }; im.src = PETS[kind].src; }
  return petImgs[kind].ok ? petImgs[kind].im : null;
}
const petList = () => (Array.isArray(room?.pets) ? room.pets : []).filter((p) => PETS[p.kind]);
function petFree(x, y, self) {
  if (!roomWalkable(x, y) || isDoor(x, y) || (x === player.x && y === player.y)) return false;
  return !petList().some((q) => q !== self && petState.get(q.id) && Math.round(petState.get(q.id).x) === x && Math.round(petState.get(q.id).y) === y);
}
function petRT(p) {
  let s = petState.get(p.id);
  if (!s) {
    const cells = [];
    for (let y = 0; y < ROOM.rows; y++) for (let x = 0; x < ROOM.cols; x++) if (petFree(x, y, p)) cells.push([x, y]);
    const [x, y] = cells.length ? cells[Math.floor(Math.random() * cells.length)] : [0, 0];
    s = { x, y, fx: x, fy: y, from: [x, y], t0: 0, mode: 'sit', until: performance.now() + 1500 + Math.random() * 3000, face: Math.random() < 0.5 ? 'left' : 'right', path: [] };
    petState.set(p.id, s);
  }
  return s;
}
function petAt(x, y) { return petList().find((p) => { const s = petState.get(p.id); return s && Math.round(s.fx) === x && Math.round(s.fy) === y; }) || null; }
const PET_STEP = 650;
function petsTick(now) {
  for (const p of petList()) {
    const s = petRT(p);
    if (s.mode === 'walk') {
      const k = Math.min(1, (now - s.t0) / PET_STEP);
      s.fx = s.from[0] + (s.x - s.from[0]) * k; s.fy = s.from[1] + (s.y - s.from[1]) * k;
      if (k < 1) continue;
      s.fx = s.x; s.fy = s.y;
      const nx = s.path.shift();
      if (nx && petFree(nx[0], nx[1], p)) { s.from = [s.x, s.y]; s.x = nx[0]; s.y = nx[1]; s.t0 = now; if (nx[0] !== s.from[0]) s.face = nx[0] < s.from[0] ? 'left' : 'right'; continue; }
      const r = Math.random();
      s.mode = r < 0.2 ? 'sleep' : 'sit'; s.until = now + (s.mode === 'sleep' ? 8000 + Math.random() * 8000 : 2500 + Math.random() * 4000); s.path = [];
      continue;
    }
    if (now < s.until) continue;
    // つぎの 行き先（近くの あいて いる マス）
    const cands = [];
    for (let y = 0; y < ROOM.rows; y++) for (let x = 0; x < ROOM.cols; x++) { const d = Math.abs(x - s.x) + Math.abs(y - s.y); if (d >= 1 && d <= 4 && petFree(x, y, p)) cands.push([x, y]); }
    const t = cands[Math.floor(Math.random() * cands.length)];
    const path = t && petPath(s.x, s.y, t[0], t[1], p);
    if (path && path.length) { s.mode = 'walk'; s.path = path; s.t0 = now - PET_STEP; s.from = [s.x, s.y]; }
    else { s.mode = 'sit'; s.until = now + 2000 + Math.random() * 2000; }
  }
}
function petPath(sx, sy, tx, ty, self) { // マスの ならび（はじめの マスは ふくまない）
  const key = (x, y) => x + ',' + y, prev = new Map([[key(sx, sy), null]]), q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === tx && y === ty) { const out = []; let c = key(x, y); while (c && c !== key(sx, sy)) { const [a, b] = c.split(',').map(Number); out.unshift([a, b]); c = prev.get(c); } return out; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!prev.has(key(nx, ny)) && petFree(nx, ny, self)) { prev.set(key(nx, ny), key(x, y)); q.push([nx, ny]); } }
  }
  return null;
}
function drawPet(p, now) {
  const im = petImg(p.kind); if (!im) return;
  const s = petRT(p), cell = im.height;
  const tr = s.mode === 'trick' ? s.trick : null;
  if (tr === 'spin') s.face = Math.floor(now / 160) % 2 ? 'left' : 'right';
  const frame = s.mode === 'walk' ? (Math.floor(now / 220) % 2) : (s.mode === 'happy' || tr === 'jump') ? 3 : s.mode === 'sleep' ? 4 : 2;
  const [px, py] = roomPt(s.fx + .5, s.fy + .8);
  const size = roomCellW(s.fy + .8) * 1.05 * PETS[p.kind].size, foot = size * 244 / 256;
  const hop = s.mode === 'happy' ? Math.abs(Math.sin(now / 120)) * size * 0.08 : tr === 'jump' ? Math.abs(Math.sin(now / 260)) * size * 0.45 : tr === 'sit' ? Math.abs(Math.sin(now / 200)) * size * 0.03 : 0;
  ctx.fillStyle = 'rgba(60,40,20,.15)'; ctx.beginPath(); ctx.ellipse(px, py, size * 0.28, size * 0.08, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(px, 0);
  if (s.face === 'right') ctx.scale(-1, 1);
  ctx.drawImage(im, frame * cell, 0, cell, cell, -size / 2, py - foot - hop, size, size);
  ctx.restore();
  if ((s.mode === 'happy' || s.mode === 'trick') && now > s.until) { s.mode = 'sit'; s.until = now + 2000; }
}
async function petTalk(p) {
  const s = petRT(p), k = PETS[p.kind];
  s.mode = 'happy'; s.until = performance.now() + 1600; s.path = [];
  if (player.x !== s.x) s.face = player.x < s.x ? 'left' : 'right';
  if (visiting) return message(p.name, `${visiting.name}さんの ${k.name}の ${p.name}。\n${k.act} よろこんで いるよ。`);
  const say = mtDone ? 'きょうも がんばったね！' : 'いっしょに しまへ いこう！';
  const got = Math.max(0, (await starTotal()) - (p.s0 || 0));
  const known = PET_TRICKS.filter((t) => got >= t.star), next = PET_TRICKS.find((t) => got < t.star);
  openModal((m) => {
    m.append(h('h2', {}, p.name), h('p', { class: 'body' }, `${p.name}は ${k.act} よろこんで いるよ。\n「${say}」`),
      known.length ? h('div', { class: 'row center' }, ...known.map((t) => h('button', { class: 'btn sky', 'data-trick': t.id, onclick: () => { closeModal(); doTrick(p, t.id); } }, `🎵 ${t.name}`))) : '',
      h('p', { class: 'body small' }, next ? `しまで ☆を あと ${next.star - got}こ とると「${next.name}」を おぼえるよ。` : 'げいを ぜんぶ おぼえたよ！'),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'とじる')));
  });
}
function doTrick(p, id) {
  const s = petRT(p);
  s.mode = 'trick'; s.trick = id; s.path = []; s.until = performance.now() + (id === 'spin' ? 1300 : 1800);
}
function openPetShop() {
  if (visiting) return message('ペットショップ', 'ともだちの しまの ペットショップは 見るだけ だよ。');
  (room ? Promise.resolve() : loadRoom()).then(() => openModal((m) => {
    m.className = 'modal build pets';
    const mine = petList();
    const full = mine.length >= PET_MAX;
    m.append(h('h2', {}, '🐾 ペットショップ'),
      h('p', { class: 'body small' }, full ? `ペットは ${PET_MAX}ひきまで。へやで いっしょに くらして いるよ。` : `へやで いっしょに くらす ペットを むかえよう（${PET_MAX}ひきまで）。せわを しなくても だいじょうぶ。`),
      full ? '' : h('div', { class: 'ridelist' }, ...Object.entries(PETS).map(([kind, k]) => h('button', { class: 'btn xmat ride', 'data-pet': kind, onclick: () => pickPetName(kind) },
        h('div', { class: 'petface', style: `background-image:url('${k.src}')` }), h('b', {}, k.name), h('small', {}, costText(PET_COST))))),
      mine.length ? h('div', { class: 'petmine' }, h('b', {}, '🏠 へやに いる ペット'), ...mine.map((p) => h('div', { class: 'pm' },
        h('span', {}, `${p.name}（${PETS[p.kind].name}）`),
        h('button', { class: 'btn', 'data-rename': p.id, onclick: () => pickPetName(p.kind, p) }, '✏️ なまえ'),
        h('button', { class: 'btn', 'data-bye': p.id, onclick: () => byePet(p) }, '👋 おわかれ')))) : '',
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'とじる')));
  }));
}
function pickPetName(kind, pet = null) {
  const used = new Set(petList().filter((p) => p !== pet).map((p) => p.name));
  openModal((m) => {
    m.className = 'modal build pets';
    m.append(h('h2', {}, `🐾 ${PETS[kind].name}の なまえ`), h('p', { class: 'body small' }, 'なまえを えらんでね。'),
      h('div', { class: 'petnames' }, ...PET_NAMES.filter((n) => !used.has(n)).map((n) => h('button', { class: 'btn' + (pet?.name === n ? ' on' : ''), 'data-name': n, onclick: () => (pet ? renamePet(pet, n) : adoptPet(kind, n)) }, n))),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: openPetShop }, 'もどる')));
  });
}
async function renamePet(pet, name) { // ただで かえられる
  room.pets = petList().map((p) => (p.id === pet.id ? { ...p, name } : p));
  await saveRoom(); uploadIsland(); openPetShop();
}
function byePet(pet) {
  openModal((m) => m.append(h('h2', {}, `${pet.name}と おわかれ する？`),
    h('p', { class: 'body' }, `ペットショップの 人が、${pet.name}の あたらしい やさしい かぞくを さがして くれるよ。\nコインは もどらないよ。`),
    h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-default': '', onclick: openPetShop }, 'やめる'),
      h('button', { class: 'btn go', 'data-act': 'bye', onclick: async () => {
        room.pets = petList().filter((p) => p.id !== pet.id); petState.delete(pet.id);
        await saveRoom(); uploadIsland(); message('またね', `${pet.name}、げんきでね。`);
      } }, 'おわかれ する'))));
}
function adoptPet(kind, name) {
  confirmPay({ title: `${PETS[kind].name}の「${name}」を むかえる？`, cost: PET_COST, verb: 'むかえられる', yes: 'むかえる！', onNo: openPetShop, onYes: async (tr) => {
    if (petList().length >= PET_MAX) return openPetShop();
    try { await payCost(PET_COST, tr); } catch { return message('たりないよ', 'コインが たりないみたい。しまで あつめてこよう。'); }
    room.pets = [...petList(), { id: 'p' + Date.now().toString(36), kind, name, s0: await starTotal() }];
    await saveRoom(); uploadIsland(); renderHud();
    message('ようこそ！', `${name}が へやで まって いるよ。\nいえに 入って あいに いこう。`);
  } });
}

// ---------------------------------------------------------------- もようがえ（へや）
function openRoomMenu() {
  if (inClass) return;
  openModal((m) => {
    m.className = 'modal menu2';
    const stored = Object.values(room.storage).reduce((a, b) => a + b, 0);
    m.append(h('h2', {}, '🛋 へやの もようがえ'),
      h('button', { class: 'btn', 'data-act': 'room-move', onclick: () => { closeModal(); startRoomEdit(); } }, '✋ かぐを うごかす・しまう'),
      h('button', { class: 'btn', 'data-act': 'room-put', disabled: stored ? null : '', onclick: openStorage }, `📦 しまってある かぐを おく（${stored}）`),
      h('button', { class: 'btn', 'data-act': 'room-shop', onclick: () => openFurnitureShop() }, '🛒 かぐを かう'),
      h('button', { class: 'btn', 'data-act': 'room-wall', onclick: openWallPicker }, '🖼 かべと ゆかを かえる'),
      h('button', { class: 'btn', 'data-act': 'album', onclick: openAlbum }, '📷 アルバム'),
      h('button', { class: 'btn', 'data-act': 'room-walldeco', onclick: openWallDecor }, '🖼 かべに かざる'),
      ...(room.big ? [] : [h('button', { class: 'btn', 'data-act': 'room-expand', onclick: openRoomExpand }, `🏠 へやを ひろげる（🪙${ROOM_EXPAND_COST.coin}）`)]),
      ...(room.big && !room.huge ? [h('button', { class: 'btn', 'data-act': 'room-expand2', onclick: openRoomExpand2 }, `🏠 へやを もっと ひろげる（🪙${ROOM_EXPAND2_COST.coin}）`)] : []),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる')));
  });
}
// 0.75.2：かぐ・かべかざりの 店も ショーウインドウ（きせかえやと 同じ 形。左に 大きな みほん、右の たなから えらんで「かう」）
const costChips = (c) => h('span', { class: 'chips' }, ...costParts(c).map((x) => h('span', { class: 'chip' + (x.have >= x.n ? '' : ' short') }, x.k === 'coin' ? '🪙' : matIcon(x.k), ` ${x.n}`)));
function openShowcase(o, sel = null) {
  const it = sel != null ? o.items.find((x) => x.key === sel) : null;
  openModal((m) => {
    m.className = 'modal build kisekae show shopcase';
    const stage = h('div', { class: 'kz-stage sc-stage' },
      it && it.src ? h('div', { class: 'sc-pics' }, h('img', { src: it.src, alt: it.name }), it.src2 ? h('img', { src: it.src2, alt: '' }) : null) : h('p', { class: 'sc-hint' }, it ? 'じゅんびちゅう' : 'たなから えらぶと、ここに 大きく 出るよ'));
    const verb = o.verb || 'かう', can = (x) => !x.soon && canGet(x.cost);
    const grid = h('div', { class: 'kz-grid', 'data-scroll': '1' }, ...o.items.map((x) => h('button', { class: 'kz-card sc-card' + (x.key === sel ? ' on' : '') + (can(x) ? '' : ' no'), [o.attr]: x.key, onclick: () => openShowcase(o, x.key) },
      x.badge ? h('span', { class: 'kz-season' }, x.badge) : null,
      x.src ? h('img', { src: x.src, alt: '' }) : h('span', { class: 'kz-none' }, '？'), h('b', {}, x.name), x.soon ? h('small', {}, 'じゅんびちゅう') : costChips(x.cost))));
    let action = null, note = o.note;
    if (it) {
      const ok = can(it), trade = ok && !affordable(it.cost), verb2 = o.verb2 || 'かえる';
      const st = it.soon ? 'じゅんびちゅうだよ。' : !ok ? 'まだ たりないよ。しまで あつめてこよう。' : trade ? `こうかん すれば ${verb2}よ。` : '';
      note = it.desc ? `${it.desc}${st ? '　' + st : ''}` : `「${it.name}」` + (it.src2 ? '（むきを かえられるよ）' : '') + (st ? '：' + st : `を ${verb2}よ。`);
      action = h('button', { class: 'btn go', 'data-act': 'buy', ...(ok ? { 'data-default': '' } : { disabled: '' }),
        onclick: () => (trade ? confirmPay({ title: `${it.name}を ${verb}？`, cost: it.cost, verb: verb2, yes: verb, onYes: (tr) => o.buy(it.key, tr), onNo: () => openShowcase(o, sel) }) : o.buy(it.key)) }, verb);
    }
    m.append(h('h2', {}, o.title),
      h('div', { class: 'kz-body' }, h('div', { class: 'kz-left' }, stage, it ? h('div', { class: 'sc-cost' }, h('b', {}, it.name), costChips(it.cost), it.extra ? h('small', { class: 'sc-extra' }, it.extra) : null) : h('p', { class: 'sc-sub' }, o.sub)),
        h('div', { class: 'kz-right' }, grid)),
      h('div', { class: 'row end kz-bar' }, h('p', { class: 'kz-note' }, note),
        h('button', { class: 'btn', 'data-act': o.backAct || 'back', ...(action ? {} : { 'data-default': '' }), onclick: o.back }, o.backLabel || 'もどる'), action));
  });
}
function openFurnitureShop(sel = null) {
  openShowcase({ title: '🛒 かぐを かう', sub: 'かった かぐは「しまってある かぐ」に はいるよ。', attr: 'data-buy', back: openRoomMenu, buy: buyFurniture,
    note: 'たなから ほしい かぐを えらんでね。かった かぐは「しまってある かぐ」に はいるよ。',
    items: Object.entries(FURNITURE).filter(([, f]) => f.cost).map(([k, f]) => ({ key: k, name: f.name, src: f.src, src2: f.views?.left?.src || null, cost: f.cost })) }, sel);
}
async function buyFurniture(type, trades = []) {
  const f = FURNITURE[type];
  try { await payCost(f.cost, trades); } catch { return message('たりないよ', 'コインか そざいが たりないみたい。しまで あつめてこよう。'); }
  room.storage[type] = (room.storage[type] || 0) + 1;
  await saveRoom(); renderHud();
  openModal((m) => {
    m.append(h('h2', {}, `${f.name}を かったよ！`), h('p', { class: 'body' }, 'いますぐ へやに おく？'),
      h('div', { class: 'row end' },
        h('button', { class: 'btn', 'data-act': 'later', onclick: closeModal }, 'あとで'),
        h('button', { class: 'btn go', 'data-act': 'place-now', 'data-default': '', onclick: () => { closeModal(); startRoomEdit({ type }); } }, 'おく')));
  });
}
function openStorage() {
  openModal((m) => {
    m.className = 'modal build';
    m.append(h('h2', {}, '📦 しまってある かぐ'));
    const list = h('div', { class: 'blist', 'data-scroll': '1' });
    for (const [type, n] of Object.entries(room.storage)) {
      if (!n) continue;
      const f = FURNITURE[type];
      list.append(h('div', { class: 'brow' }, h('img', { src: f.src, alt: '' }),
        h('div', { class: 'binfo' }, h('div', { class: 'bname' }, `${f.name}　×${n}`)),
        h('button', { class: 'btn go', 'data-place': type, onclick: () => { closeModal(); startRoomEdit({ type }); } }, 'おく')));
    }
    m.append(list, h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', onclick: openRoomMenu }, 'もどる')));
  });
}
function openWallPicker() {
  openModal((m) => {
    m.className = 'modal menu2';
    m.append(h('h2', {}, '🖼 かべと ゆか'),
      ...Object.entries(ROOM_WALLS).map(([k, w]) => {
        const have = room.walls.includes(k) || !w.price;
        return h('button', { class: 'btn' + (room.wall === k ? ' on' : ''), 'data-wall': k,
          onclick: async () => { if (!have) return buyWall(k); room.wall = k; await saveRoom(); closeModal(); } },
        `${room.wall === k ? '✓ ' : ''}${w.name}${have ? '' : `（🪙${w.price}）`}`);
      }),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', onclick: openRoomMenu }, 'もどる')));
  });
}
async function spendCoin(n) {
  try {
    wallet = await store.update(`${book.id}/wallet`, (w) => { const x = structuredClone(w || { coin: 0, materials: {} }); if ((x.coin || 0) < n) throw new Error('たりない'); x.coin -= n; return x; }, { fallback: { coin: 0, materials: {} } });
    renderHud(); return true;
  } catch { message('たりないよ', 'コインが たりないみたい。しまで あつめてこよう。'); return false; }
}
function buyWall(k) {
  const w = ROOM_WALLS[k];
  openModal((m) => {
    m.append(h('h2', {}, `🖼 ${w.name}`), h('p', { class: 'body' }, `🪙${w.price}で かいますか？ いちど かえば、いつでも えらべるよ。`),
      h('div', { class: 'row end' }, h('button', { class: 'btn', onclick: openWallPicker }, 'やめる'),
        h('button', { class: 'btn go', 'data-default': '', 'data-act': 'buy-wall', onclick: async () => {
          if (!(await spendCoin(w.price))) return;
          room.walls.push(k); room.wall = k; await saveRoom(); loadRoomImages(); closeModal(); note(`かべと ゆかを「${w.name}」に したよ`);
        } }, `🪙${w.price}で かう`)));
  });
}
function openRoomExpand() {
  const c = ROOM_EXPAND_COST.coin;
  openModal((m) => {
    m.append(h('h2', {}, '🏠 へやを ひろげる'),
      h('p', { class: 'body' }, `へやが よこ8マス・たて6マスに ひろがるよ（いまは よこ6・たて5）。かぐを もっと おけるように なるよ。`),
      h('p', { class: 'body small' }, `ひつような もの：🪙${c}（いまの コイン：🪙${wallet.coin || 0}）。ひろげた へやは もとに もどせないよ。`),
      h('div', { class: 'row end' }, h('button', { class: 'btn', onclick: openRoomMenu }, 'やめる'),
        h('button', { class: 'btn go', 'data-default': '', 'data-act': 'expand-room', disabled: (wallet.coin || 0) < c ? '' : null, onclick: async () => {
          if (!(await spendCoin(c))) return;
          room.big = true; applyRoomSize(); loadRoomImages(); await saveRoom();
          const [dx, dy] = ROOM.door[0]; Object.assign(player, { x: dx, y: dy - 1, fx: dx, fy: dy - 1, dir: 'up' }); pathQueue = [];
          closeModal(); note('へやが ひろく なったよ！ かぐを おいてみよう');
        } }, `🪙${c}で ひろげる`)));
  });
}

// へやを もっと ひろげる（0.57.0）：8×6 → 10×7。かぐは その まま（右と 下に マスが ふえる）
function openRoomExpand2() {
  const c = ROOM_EXPAND2_COST.coin;
  openModal((m) => {
    m.append(h('h2', {}, '🏠 へやを もっと ひろげる'),
      h('p', { class: 'body' }, 'へやが よこ10マス・たて7マスに ひろがるよ（いまは よこ8・たて6）。'),
      h('p', { class: 'body small' }, `ひつような もの：🪙${c}（いまの コイン：🪙${wallet.coin || 0}）。ひろげた へやは もとに もどせないよ。`),
      h('div', { class: 'row end' }, h('button', { class: 'btn', onclick: openRoomMenu }, 'やめる'),
        h('button', { class: 'btn go', 'data-default': '', 'data-act': 'expand-room2', disabled: (wallet.coin || 0) < c ? '' : null, onclick: async () => {
          if (!(await spendCoin(c))) return;
          room.huge = true; room.big = true;
          // まえの 出入り口（下の 段）に ある かぐは、ひとつ 上へ よける ことは しない（10×7 では 出入り口が べつの 場所）
          applyRoomSize(); loadRoomImages(); await saveRoom();
          const [dx, dy] = ROOM.door[0]; Object.assign(player, { x: dx, y: dy - 1, fx: dx, fy: dy - 1, dir: 'up' }); pathQueue = [];
          closeModal(); note('へやが もっと ひろく なったよ！');
        } }, `🪙${c}で ひろげる`)));
  });
}
// かべかざり（0.57.0）。room.wallItems：4つの 場所の かざり（なし は null）、room.wallStock：もって いて かざって いない もの
function openWallDecor() {
  room.wallItems = room.wallItems || [null, null, null, null]; room.wallStock = room.wallStock || {};
  const names = ['ひだりの はし', 'ひだり', 'みぎ', 'みぎの はし'];
  openModal((m) => {
    m.className = 'modal build';
    m.append(h('h2', {}, '🖼 かべに かざる'), h('p', { class: 'body small' }, 'まどの 左右に 2つずつ かざれるよ。かざる 場所を えらんでね。'),
      h('div', { class: 'wd-slots' }, ...names.map((nm, i) => {
        const t = room.wallItems[i];
        return h('button', { class: 'wd-slot', 'data-slot': String(i), onclick: () => openWallPick(i) },
          t ? h('img', { src: WALL_DECOR[t].src, alt: '' }) : h('span', { class: 'wd-empty' }, '＋'), h('small', {}, t ? WALL_DECOR[t].name : nm));
      })),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'wd-shop', onclick: () => openWallShop() }, '🛒 かべかざりを かう'),
        h('button', { class: 'btn', 'data-act': 'back', 'data-default': '', onclick: openRoomMenu }, 'もどる')));
  });
}
function openWallPick(i) {
  const cur = room.wallItems[i];
  const owned = Object.entries(room.wallStock).filter(([, n]) => n > 0);
  openModal((m) => {
    m.className = 'modal build';
    m.append(h('h2', {}, '🖼 なにを かざる？'));
    if (!owned.length && !cur) m.append(h('p', { class: 'body' }, 'まだ かべかざりを もって いないよ。「🛒 かべかざりを かう」で かえるよ。'));
    const list = h('div', { class: 'blist', 'data-scroll': '1' });
    for (const [t, n] of owned) list.append(h('div', { class: 'brow' }, h('img', { src: WALL_DECOR[t].src, alt: '' }),
      h('div', { class: 'binfo' }, h('div', { class: 'bname' }, `${WALL_DECOR[t].name}　×${n}`)),
      h('button', { class: 'btn go', 'data-wd': t, onclick: async () => {
        if (cur) room.wallStock[cur] = (room.wallStock[cur] || 0) + 1;
        room.wallStock[t] -= 1; room.wallItems[i] = t; await saveRoom(); openWallDecor();
      } }, 'かざる')));
    m.append(list, h('div', { class: 'row end' },
      cur ? h('button', { class: 'btn', 'data-act': 'wd-off', onclick: async () => { room.wallStock[cur] = (room.wallStock[cur] || 0) + 1; room.wallItems[i] = null; await saveRoom(); openWallDecor(); } }, 'はずす') : null,
      h('button', { class: 'btn', 'data-act': 'back', 'data-default': '', onclick: openWallDecor }, 'もどる')));
  });
}
function openWallShop(sel = null) {
  openShowcase({ title: '🛒 かべかざりを かう', sub: 'かべに かざるので、ゆかの マスを つかわないよ。', attr: 'data-buywd', back: openWallDecor, buy: buyWallDecor,
    note: 'たなから えらんでね。かべに かざるので、ゆかの マスを つかわないよ。',
    items: Object.entries(WALL_DECOR).filter(([, d]) => d.cost).map(([k, d]) => ({ key: k, name: d.name, src: d.src, cost: d.cost })) }, sel); // cost の ない ものは かけらの こうかんじょだけ
}
async function buyWallDecor(t, trades = []) {
  try { await payCost(WALL_DECOR[t].cost, trades); } catch { return message('たりないよ', 'コインか そざいが たりないみたい。しまで あつめてこよう。'); }
  room.wallStock = room.wallStock || {}; room.wallStock[t] = (room.wallStock[t] || 0) + 1;
  room.wallItems = room.wallItems || [null, null, null, null];
  const free = room.wallItems.indexOf(null);
  if (free >= 0) { room.wallStock[t] -= 1; room.wallItems[free] = t; } // あいて いる 場所が あれば すぐ かざる
  await saveRoom(); renderHud();
  message(`${WALL_DECOR[t].name}を かったよ！`, free >= 0 ? 'かべに かざったよ。「🖼 かべに かざる」で 場所を かえられるよ。' : 'かべが いっぱいなので、しまって あるよ。「🖼 かべに かざる」で かえられるよ。');
}

function startRoomEdit(opt = {}) {
  pathQueue = []; pendingInteract = null; heldDir = null;
  roomEdit = { cur: [2, 2], move: null, place: opt.type ? { type: opt.type } : null };
  document.body.classList.add('editing');
  roomEditBar();
}
function endRoomEdit() {
  if (roomEdit?.move) { roomEdit.move.item.x = roomEdit.move.from[0]; roomEdit.move.item.y = roomEdit.move.from[1]; }
  roomEdit = null;
  document.body.classList.remove('editing');
  document.getElementById('editrot').hidden = true;
  document.getElementById('check').textContent = 'しらべる';
  if (!roomWalkable(player.x, player.y)) { const [dx, dy] = ROOM.door[0]; Object.assign(player, { x: dx, y: dy, fx: dx, fy: dy }); }
  saveRoom();
}
function roomEditBar() {
  const text = document.getElementById('edittext'), check = document.getElementById('check');
  const holding = roomEdit.move ? FURNITURE[roomEdit.move.item.type].name : roomEdit.place ? FURNITURE[roomEdit.place.type].name : null;
  text.textContent = holding ? `🛋 ${holding}を おく ばしょを えらんでね` : '🛋 うごかしたい かぐを えらんでね';
  check.textContent = holding ? 'ここに おく' : 'えらぶ';
  const type = roomEdit.move ? roomEdit.move.item.type : roomEdit.place?.type;
  document.getElementById('editrot').hidden = !(type && furnDirs(type).length > 1);
}
function roomGhost() {
  if (!roomEdit) return null;
  const type = roomEdit.move ? roomEdit.move.item.type : roomEdit.place?.type;
  if (!type) return null;
  const f = FURNITURE[type];
  const dir = (roomEdit.move ? roomEdit.move.dir : roomEdit.place?.dir) || 'down';
  const sz = fsize({ type, dir });
  const g = { type, dir, x: roomEdit.cur[0], y: roomEdit.cur[1], w: sz.w, h: sz.h, flat: !!f.flat };
  g.ok = !roomPlaceProblem(g);
  return g;
}
function roomPlaceProblem(g) {
  const others = room.items.filter((it) => !(roomEdit?.move && it === roomEdit.move.item));
  for (let y = g.y; y < g.y + g.h; y++) for (let x = g.x; x < g.x + g.w; x++) {
    if (!inRoom(x, y)) return 'へやから はみだすよ';
    if (!g.flat && isDoor(x, y)) return 'でいりぐちには おけないよ';
    const hit = roomItemsAt(x, y, others).find((it) => !!FURNITURE[it.type].flat === g.flat);
    if (hit) return `${FURNITURE[hit.type].name}と かさなるよ`;
    if (!g.flat && x === player.x && y === player.y) return 'じぶんの いる ところには おけないよ';
  }
  if (g.flat) return null;
  // でいりぐちから、しらべる かぐと 主人公の ところへ いけるか
  const items = [...others, { type: g.type, x: g.x, y: g.y, dir: g.dir }];
  const solid = (x, y) => roomItemsAt(x, y, items).some((it) => !FURNITURE[it.type].flat);
  const seen = new Set(), q = [];
  for (const [x, y] of ROOM.door) if (!solid(x, y)) { seen.add(`${x},${y}`); q.push([x, y]); }
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (inRoom(nx, ny) && !seen.has(k) && !solid(nx, ny)) { seen.add(k); q.push([nx, ny]); }
    }
  }
  if (!seen.has(`${player.x},${player.y}`)) return 'そこに おくと、でぐちへ いけなく なるよ';
  for (const it of items) {
    if (!FURNITURE[it.type].act) continue;
    const f = fsize(it); let ok = false;
    for (let y = it.y - 1; y <= it.y + f.h && !ok; y++) for (let x = it.x - 1; x <= it.x + f.w && !ok; x++) if (seen.has(`${x},${y}`)) ok = true;
    if (!ok) return `そこに おくと、${FURNITURE[it.type].name}に いけなく なるよ`;
  }
  return null;
}
let roomFlash = null;
function roomEditSelect() {
  const g = roomGhost();
  if (g) {
    const why = roomPlaceProblem(g);
    if (why) { flashEdit(why); return; }
    if (roomEdit.move) { Object.assign(roomEdit.move.item, { x: g.x, y: g.y, dir: g.dir }); roomEdit.move = null; }
    else { room.items.push({ id: 'r' + Date.now().toString(36), type: g.type, x: g.x, y: g.y, dir: g.dir }); room.storage[g.type] = Math.max(0, (room.storage[g.type] || 1) - 1); roomEdit.place = null; }
    saveRoom(); roomEditBar();
    return;
  }
  const it = roomItemAt(roomEdit.cur[0], roomEdit.cur[1]);
  if (!it) return;
  const f = FURNITURE[it.type];
  openModal((m) => {
    m.className = 'modal menu2';
    m.append(h('h2', {}, f.name),
      h('button', { class: 'btn', 'data-act': 'move', 'data-default': '', onclick: () => { closeModal(); roomEdit.move = { item: it, from: [it.x, it.y], dir: it.dir || 'down' }; roomEdit.cur = [it.x, it.y]; roomEditBar(); } }, '✋ うごかす'),
      furnDirs(it.type).length > 1 ? h('button', { class: 'btn', 'data-act': 'rotate', onclick: () => {
        closeModal();
        roomEdit.move = { item: it, from: [it.x, it.y], dir: nextDir(it.type, it.dir) }; roomEdit.cur = [it.x, it.y];
        const why = roomPlaceProblem(roomGhost());
        if (why) { roomEdit.move = null; flashEdit(why.replace('そこに おくと', 'まわすと')); roomEditBar(); return; }
        roomEditSelect();
      } }, '🔄 まわす') : null,
      f.act === 'desk' || f.act === 'shelf' ? h('p', { class: 'body small' }, 'この かぐは だいじなので しまえないよ。') :
        h('button', { class: 'btn', 'data-act': 'store', onclick: () => { closeModal(); room.items = room.items.filter((x) => x !== it); room.storage[it.type] = (room.storage[it.type] || 0) + 1; saveRoom(); } }, '📦 しまう'),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'やめる')));
  });
}
function roomEditKey(e) {
  const k = e.key;
  const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[k];
  if (k === 'Escape') {
    e.preventDefault();
    if (roomEdit.move) { roomEdit.move.item.x = roomEdit.move.from[0]; roomEdit.move.item.y = roomEdit.move.from[1]; roomEdit.move = null; roomEditBar(); }
    else if (roomEdit.place) { roomEdit.place = null; roomEditBar(); }
    else endRoomEdit();
    return;
  }
  if (d) {
    e.preventDefault();
    const c = [Math.max(0, Math.min(ROOM.cols - 1, roomEdit.cur[0] + d[0])), Math.max(0, Math.min(ROOM.rows - 1, roomEdit.cur[1] + d[1]))];
    roomEdit.cur = c;
    return;
  }
  if ((k === 'r' || k === 'R') && !e.repeat) { e.preventDefault(); rotateHeld(); return; }
  if ((k === 'Enter' || k === ' ') && !e.repeat) { e.preventDefault(); roomEditSelect(); }
}
// もっている かぐを まわす（Rキー・「まわす」ボタン）
function rotateHeld() {
  const h2 = roomEdit?.move || roomEdit?.place;
  if (!h2) return;
  const type = roomEdit.move ? roomEdit.move.item.type : roomEdit.place.type;
  h2.dir = nextDir(type, h2.dir);
  // はみだすなら 左上へ よせる
  const sz = fsize({ type, dir: h2.dir });
  roomEdit.cur = [Math.min(roomEdit.cur[0], ROOM.cols - sz.w), Math.min(roomEdit.cur[1], ROOM.rows - sz.h)];
  roomEditBar();
}

// ------------------------------------------------------------------ 自分の家（へやの なかが できるまでの 入口）・かざりだな・まなびの きろく
function openHouseMenu() {
  openModal((m) => {
    m.className = 'modal menu2';
    m.append(h('h2', {}, '🏠 じぶんの いえ'),
      h('p', { class: 'body small' }, `${book.name}さんの いえだよ。へやの なかは じゅんびちゅう。`),
      h('button', { class: 'btn', 'data-act': 'shelf', onclick: openShelf }, '🏆 かざりだな'),
      h('button', { class: 'btn', 'data-act': 'desk', onclick: openDesk }, '📚 まなびの きろく'),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる')));
  });
}

const SUBJECT_ORDER = ['math', 'kokugo', 'rika', 'shakai', 'eigo'];
const subjectName = (s) => SUBJECT_LABELS[s] || s;
const subjectIcon = (s) => (ISLANDS.find((i) => i.subject === s && i.id !== 'test') || {}).icon || '📘';

// 先行体験（0.42.0）：先生が「先行体験クラス」に した クラスに 入った 子に、かざりだなの きねんバッジを 1回だけ
const BETA_BADGE = { appId: 'beta', subject: 'event', id: 'tankentai', name: 'ハテナリア せんこう たんけんたい', img: 'assets/home/badge_tankentai.webp', kind: 'trophy' };
async function grantBeta() {
  if (!cls?.settings?.beta || cls.invalid || PREVIEW || !book) return;
  let added = false;
  await store.update(`${book.id}/collection`, (list) => {
    list = Array.isArray(list) ? list : [];
    if (list.some((x) => x.appId === BETA_BADGE.appId && x.id === BETA_BADGE.id)) return list;
    added = true;
    return [...list, { ...BETA_BADGE, at: new Date().toISOString() }];
  }, { fallback: [] });
  if (added) message('🚩 せんこう たんけんたい', 'ハテナリアを だれよりも はやく たんけんして くれて ありがとう！\nかざりだなに「せんこう たんけんたい」の きねんバッジが ならんだよ。\nこの バッジは、ずっと のこるよ。');
}
async function openShelf() {
  const list = visiting ? (visiting.col || []) : ((await store.get(`${book.id}/collection`, [])) || []);
  openModal((m) => {
    m.className = 'modal build shelf';
    m.append(h('h2', {}, visiting ? `🏆 ${visiting.name}の かざりだな` : '🏆 かざりだな'));
    if (!list.length) {
      m.append(h('p', { class: 'body' }, visiting ? 'まだ なにも かざって いないよ。' : 'まだ なにも ないよ。\nしまで がんばると、バッジや トロフィーが ここに ならぶよ。'));
    } else {
      const box = h('div', { class: 'shelf-box', 'data-scroll': '1' });
      for (const s of [...SUBJECT_ORDER, ...new Set(list.map((x) => x.subject))].filter((v, i, a) => a.indexOf(v) === i)) {
        const items = list.filter((x) => x.subject === s);
        if (!items.length) continue;
        box.append(h('div', { class: 'xlabel' }, `${subjectIcon(s)} ${subjectName(s)}（${items.length}）`),
          h('div', { class: 'shelf-row' }, ...items.map((x) => h('figure', { class: 'shelf-item' + (x.kind === 'trophy' ? ' trophy' : ''), title: x.name },
            x.img ? h('img', { src: new URL(x.img, new URL('../', import.meta.url)).href, alt: '', onerror: (e) => { e.target.replaceWith(h('span', { class: 'shelf-ph' }, x.kind === 'trophy' ? '🏆' : '🏅')); } })
              : h('span', { class: 'shelf-ph' }, x.kind === 'trophy' ? '🏆' : '🏅'),
            h('figcaption', {}, x.name)))));
      }
      m.append(box);
    }
    m.append(h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'とじる')));
  });
}

async function learningSummary() {
  const keys = await store.list(`${book.id}/learning/`);
  const sessions = [];
  for (const k of keys) { const L = await store.get(k); if (L && Array.isArray(L.sessions)) sessions.push(...L.sessions); }
  const pkeys = await store.list(`${book.id}/progress/`);
  const units = [];
  for (const k of pkeys) { const m = await store.get(k, {}); for (const [id, u] of Object.entries(m || {})) units.push({ id, ...u }); }
  const day = (iso) => { const d = new Date(iso); return isNaN(d) ? null : `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const days = new Set(sessions.map((x) => day(x.at)).filter(Boolean));
  const weekAgo = Date.now() - 7 * 86400000;
  const weekDays = new Set(sessions.filter((x) => new Date(x.at) >= weekAgo).map((x) => day(x.at)).filter(Boolean));
  const bySub = {};
  const sub = (s) => (bySub[s] = bySub[s] || { minutes: 0, sessions: 0, star1: 0, star2: 0, units: [] });
  for (const x of sessions) { const b = sub(x.subject || 'math'); b.sessions++; b.minutes += Number(x.minutes) || 0; }
  for (const u of units) { const b = sub(u.subject || 'math'); if (u.star >= 1) b.star1++; if (u.star >= 2) b.star2++; b.units.push(u); }
  for (const b of Object.values(bySub)) b.units.sort((a, c) => String(c.at).localeCompare(String(a.at)));
  return { days: days.size, weekDays: weekDays.size, bySub };
}

async function openDesk() {
  const L = await learningSummary();
  openModal((m) => {
    m.className = 'modal build desk';
    m.append(h('h2', {}, '📚 まなびの きろく'),
      h('p', { class: 'body' }, L.days ? `これまでに ${L.days}にち がくしゅうしたよ。この 1しゅうかんでは ${L.weekDays}にち。` : 'まだ きろくが ないよ。しまで がくしゅうすると ここに のこるよ。'));
    const box = h('div', { class: 'desk-box', 'data-scroll': '1' });
    const subs = [...SUBJECT_ORDER, ...Object.keys(L.bySub)].filter((v, i, a) => a.indexOf(v) === i && L.bySub[v]);
    for (const s of subs) {
      const b = L.bySub[s];
      box.append(h('div', { class: 'desk-card' },
        h('h3', {}, `${subjectIcon(s)} ${subjectName(s)}`),
        h('p', { class: 'desk-stars' }, `☆ クリア ${b.star1}　★ ていちゃく ${b.star2}`),
        h('p', { class: 'body small' }, `${b.sessions}かい・${b.minutes}ぷん とりくんだよ`),
        b.units.length ? h('ul', { class: 'desk-units' }, ...b.units.slice(0, 3).map((u) => h('li', {}, `${u.star >= 2 ? '★' : u.star >= 1 ? '☆' : '・'} ${u.name}`))) : null));
    }
    if (subs.length) m.append(box);
    m.append(h('p', { class: 'body small' }, '★は、☆に なったあと べつの日に もういちど できた しるしだよ。じぶんの ペースで ふやしていこう。'),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'とじる')));
  });
}

// ------------------------------------------------------------------ やることボード（自分の家の前。自分だけの やること。先生には 送らない）
const TODO_MAX = 10;
const TODO_PRESETS = [['📚', 'しゅくだい'], ['✏️', 'れんしゅう'], ['🎒', 'もちもの'], ['🧹', 'おてつだい']];
const todayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
// いつまで：'YYYY-MM-DD'（日づけの文字）か null（いつでも）
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayOffset = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
function dueDiff(due) { // きょうから 何日あとか（すぎていれば マイナス）
  if (!due) return null;
  const [y, m, d] = due.split('-').map(Number), t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((new Date(y, m - 1, d) - t) / 86400000);
}
function dueLabel(due) {
  const n = dueDiff(due);
  if (n === null) return { text: 'いつでも', cls: 'due-any' };
  if (n < 0) return { text: 'すぎたよ', cls: 'due-late' };
  if (n === 0) return { text: 'きょうまで', cls: 'due-today' };
  if (n === 1) return { text: 'あしたまで', cls: 'due-soon' };
  const [, m, d] = due.split('-').map(Number);
  return { text: `${m}/${d}まで`, cls: 'due-later' };
}
function todoSort(items) { // まだの ものを いつまでの はやい じゅんに、いつでもは そのあと、おわった ものは さいご
  const key = (it) => [it.done ? 1 : 0, it.due ? 0 : 1, it.due || '', it.at || 0];
  return [...items].sort((a, b) => { const x = key(a), y = key(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1; return 0; });
}
async function loadTodo() {
  // おわった ものは、つぎの日に 片づける（さいた はなは のこる）
  return store.update(`${book.id}/todo`, (t) => {
    t = t || { items: [], flowers: 0 };
    const today = todayKey();
    t.items = (t.items || []).filter((it) => !(it.done && it.doneOn !== today));
    return t;
  }, { fallback: null });
}
function openTodo() {
  let mode = 'list'; // 'list' | 'write' | 'due'
  let pending = null; // いつまでを えらんでいる やること（新しい ものは {icon,text}、すでに ある ものは {id}）
  openModal(async (m) => {
    m.className = 'modal build todo';
    let t = await loadTodo();
    const save = async (fn) => { t = await store.update(`${book.id}/todo`, (x) => { x = x || { items: [], flowers: 0 }; fn(x); return x; }, { fallback: null }); paint(); };
    const askDue = (p) => { pending = p; mode = 'due'; paint(); };
    const setDue = (due) => {
      const p = pending; pending = null; mode = 'list';
      if (p.id) return save((x) => { const y = x.items.find((z) => z.id === p.id); if (y) y.due = due; });
      return save((x) => {
        if (x.items.length >= TODO_MAX) return;
        x.items.push({ id: Math.random().toString(36).slice(2, 9), icon: p.icon, text: String(p.text).slice(0, 20), due, done: false, at: Date.now() });
      });
    };
    const head = () => [h('div', { class: 'row', style: 'justify-content:space-between;align-items:center' }, h('h2', {}, '📝 やることボード'), h('button', { class: 'btn' + (missionReady() ? ' go' : ''), 'data-act': 'missions', onclick: () => { closeModal(); openMissions(); } }, missionReady() ? '👑 ミッション 🎁' : '👑 ミッション')),
      h('p', { class: 'body small' }, `${book.name}さんの やること。ここに かいたことは、この たんまつの なかだけに のこるよ。`)];
    const paint = () => {
      const today = todayKey();
      if (mode === 'write') {
        const inp = h('input', { class: 'todo-input', type: 'text', maxlength: '20', placeholder: 'やることを かいてね（20もじまで）', 'aria-label': 'やること' });
        const ok = () => { const v = inp.value.trim(); if (v) askDue({ icon: '⭐', text: v }); };
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ok(); } });
        m.replaceChildren(...head(), inp, h('div', { class: 'row end' },
          h('button', { class: 'btn', 'data-act': 'back', onclick: () => { mode = 'list'; paint(); } }, 'もどる'),
          h('button', { class: 'btn go', 'data-act': 'write-ok', onclick: ok }, 'つぎへ')));
        requestAnimationFrame(() => inp.focus());
        return;
      }
      if (mode === 'due') {
        const name = pending.id ? (t.items.find((z) => z.id === pending.id) || {}).text : pending.text;
        const pick = h('input', { class: 'todo-input todo-date', type: 'date', min: dayOffset(0), 'aria-label': 'ひにちを えらぶ' });
        pick.addEventListener('change', () => { if (pick.value) setDue(pick.value); });
        m.replaceChildren(...head(), h('h3', { class: 'todo-ask' }, `「${name}」は いつまで？`),
          h('div', { class: 'hopts' },
            h('button', { class: 'btn xmat', 'data-due': 'today', onclick: () => setDue(dayOffset(0)) }, '🔴 きょう'),
            h('button', { class: 'btn xmat', 'data-due': 'tomorrow', onclick: () => setDue(dayOffset(1)) }, '🟠 あした'),
            h('button', { class: 'btn xmat', 'data-due': 'any', onclick: () => setDue(null) }, '⚪ いつでも')),
          h('div', { class: 'xlabel' }, 'ひにちを えらぶ'), pick,
          h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', onclick: () => { pending = null; mode = 'list'; paint(); } }, 'もどる')));
        return;
      }
      const doneToday = t.items.filter((it) => it.done && it.doneOn === today).length;
      const list = h('div', { class: 'todo-list', 'data-scroll': '1' });
      // 0.58.0：まいトレ（けせない 1ぎょう。すむと ✅）
      list.append(h('div', { class: 'todo-row mt-todo' + (mtDone ? ' done' : '') },
        h('button', { class: 'btn todo-check', 'data-act': 'todo-mt', 'aria-label': (mtDone ? 'おわった：' : 'まだ：') + 'まいトレ', onclick: () => { closeModal(); openSchool('mt'); } }, mtDone ? '✅' : '⬜'),
        h('span', { class: 'todo-text' }, '🔁 まいトレ（がっこうで）')));
      if (!t.items.length) list.append(h('p', { class: 'body small' }, 'まだ なにも ないよ。したの ボタンで いれてみよう。'));
      for (const it of todoSort(t.items)) {
        const dl = dueLabel(it.due);
        list.append(h('div', { class: 'todo-row' + (it.done ? ' done' : '') },
          h('button', { class: 'btn todo-check', 'data-todo': it.id, 'aria-label': (it.done ? 'おわった：' : 'まだ：') + it.text, onclick: () => save((x) => {
            const y = x.items.find((z) => z.id === it.id); if (!y) return;
            y.done = !y.done; y.doneOn = y.done ? todayKey() : null;
            x.flowers = Math.max(0, (x.flowers || 0) + (y.done ? 1 : -1));
          }) }, it.done ? '✅' : '⬜'),
          h('span', { class: 'todo-text' }, `${it.icon || ''} ${it.text}`),
          it.done ? null : h('button', { class: 'btn todo-due ' + dl.cls, 'data-duefor': it.id, 'aria-label': `いつまで：${dl.text}（かえる）`, onclick: () => askDue({ id: it.id }) }, dl.text),
          h('button', { class: 'btn todo-del', 'data-del': it.id, 'aria-label': 'けす：' + it.text, onclick: () => save((x) => { x.items = x.items.filter((z) => z.id !== it.id); }) }, '🗑')));
      }
      const full = t.items.length >= TODO_MAX;
      const presets = h('div', { class: 'hopts' }, ...TODO_PRESETS.map(([ic, tx]) =>
        h('button', { class: 'btn xmat', 'data-preset': tx, disabled: full ? '' : null, onclick: () => askDue({ icon: ic, text: tx }) }, `${ic} ${tx}`)),
        h('button', { class: 'btn xmat', 'data-act': 'write', disabled: full ? '' : null, onclick: () => { mode = 'write'; paint(); } }, '✍️ じぶんで かく'));
      // 0.70.2：きのうまでに さいた 花も はなだんに のこして 見せる（つぎの 日に 花が 消えたと 見えない ように。テストプレイの 意見 え3-063）
      const past = Math.max(0, (t.flowers || 0) - doneToday), PAST_MAX = 30;
      const garden = h('p', { class: 'body small todo-garden' },
        doneToday ? `きょう おわった こと：${doneToday}` : 'おわったら ⬜ を おしてね。はなが さくよ。',
        (past || doneToday) ? h('br') : null,
        (past || doneToday) ? `はなだん：${'🌷'.repeat(Math.min(past, PAST_MAX))}${past > PAST_MAX ? `（ほかに ${past - PAST_MAX}）` : ''}${'🌸'.repeat(Math.min(doneToday, 10))}` : null,
        past ? h('br') : null,
        past ? `🌷 きのうまでに さいた はな ${past}　🌸 きょう さいた はな ${doneToday}` : null);
      m.replaceChildren(...head(), list, garden, h('div', { class: 'xlabel' }, full ? `いっぱいだよ（${TODO_MAX}こ まで）` : 'やることを いれる'), presets,
        h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる')));
    };
    paint();
  });
}

// ------------------------------------------------------------------ きせかえや（服・髪型・アクセサリーを かう・きる）
let wardrobe = { owned: [] }; // `${book.id}/wardrobe`。'outfit:id' の 形で もっている ものを ならべる
const PARTS = { outfit: OUTFITS, hair: HAIRS, accessory: ACCESSORIES, face: FACES };
const FACE_RETIRED = ['f06']; // そばかす：ひょうじょうでは ないので 店にも 出さない（もっている 子は そのまま）
const FIRST_OUTFITS = ['casual-c', 'basic-d', 'dress-e']; // はじめに えらべる 服
const partCost = (kind, id) => WARDROBE_PRICES[`${kind}:${id}`] || WARDROBE_COST[kind];
const isFreePart = (kind, id) => kind === 'hair' || id === DEFAULTS[kind] || WARDROBE_FREE.includes(`${kind}:${id}`); // 髪型と はじめの服は ただ（仕様書 10-5）
const ownsPart = (kind, id) => isFreePart(kind, id) || wardrobe.owned.includes(`${kind}:${id}`);
const todayMd = () => { const d = new Date(); return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const todayYmd = () => { const d = new Date(); return `${d.getFullYear()}-${todayMd()}`; };
const inSeason = ([a, b]) => { const t = todayMd(); return a <= b ? (t >= a && t <= b) : (t >= a || t <= b); };
// 店に 見せるか：もっていれば いつでも。景品は 見せない。ならぶ日の まえ・期間の そとは 見せない
function partVisible(kind, id) {
  const k = `${kind}:${id}`;
  if (wardrobe.owned.includes(k) || WARDROBE_FREE.includes(k) || id === DEFAULTS[kind]) return true;
  if (kind === 'face' && (FACE_RETIRED.includes(id) || !faceLocked())) return false;
  if (WARDROBE_REWARD[k]) return false;
  if (WARDROBE_RELEASE[k] && todayYmd() < WARDROBE_RELEASE[k]) return false;
  if (WARDROBE_SEASON[k] && !inSeason(WARDROBE_SEASON[k])) return false;
  return true;
}
// 期間限定の のこり日数（さいごの 7日だけ 見せる）
function seasonLeft(kind, id) {
  const p = WARDROBE_SEASON[`${kind}:${id}`]; if (!p || !inSeason(p)) return null;
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const [m, d] = p[1].split('-').map(Number);
  let end = new Date(now.getFullYear(), m - 1, d); if (end < now) end = new Date(now.getFullYear() + 1, m - 1, d);
  const left = Math.round((end - now) / 864e5) + 1; return left <= 7 ? left : null;
}
const isNewPart = (kind, id) => { const r = WARDROBE_RELEASE[`${kind}:${id}`]; return !!r && (Date.now() - new Date(r + 'T00:00:00')) < 7 * 864e5; };
const costText = (c) => Object.entries(c).map(([k, n]) => k === 'coin' ? `🪙${n}` : `${SUBJECT_LABELS[k] || k}の そざい ${n}`).join('　');
async function loadWardrobe() {
  const w = await store.get(`${book.id}/wardrobe`);
  wardrobe = { owned: Array.isArray(w?.owned) ? w.owned : [] };
  await ownFace();
}
// 0.70.10：いちど きめた ひょうじょうは「もっている」に いれる（あとで きりかえても なくならない）
async function ownFace() {
  const f = profile?.hero?.faceSet ? profile.hero.face : null;
  if (!f || f === DEFAULTS.face || wardrobe.owned.includes(`face:${f}`)) return;
  wardrobe = await store.update(`${book.id}/wardrobe`, (w) => {
    const owned = Array.isArray(w?.owned) ? w.owned : [];
    return { ...(w || {}), owned: owned.includes(`face:${f}`) ? owned : [...owned, `face:${f}`] };
  }, { fallback: { owned: [] } });
}
async function wearParts(patch) {
  const next = { ...(profile?.hero || {}), ...patch };
  profile = { ...(profile || {}), hero: next };
  await store.update(`${book.id}/profile`, (p) => ({ ...(p || {}), hero: next }), { fallback: {} });
  loadHero(); // 島の 絵の 主人公は うしろで かきなおす（またない）
}
// 0.75.1：ショーウインドウ（先生「実物を 見ながら 買いものが できるように」）。左に 大きな みほん、右に 品物ごとの 絵の カード
const KZ_VIEW = { outfit: [110, 222, 0.95], hair: [110, 352, 1.42], face: [110, 420, 1.75], head: [110, 352, 1.42], chest: [110, 262, 1.0] };
function kzView(kind, id) {
  if (kind !== 'accessory') return KZ_VIEW[kind] || KZ_VIEW.outfit;
  return ACCESSORIES[id]?.at === 'head' ? KZ_VIEW.head : KZ_VIEW.chest;
}
function openKisekae(state) {
  const worn = resolveHero(profile?.hero || {});
  const st = state || { kind: Object.keys(OUTFITS).length ? 'outfit' : 'hair', pick: null };
  const tryHero = { ...worn };
  if (st.pick) tryHero[st.kind] = st.pick.id;
  openModal((m) => {
    m.className = 'modal build hero-ed kisekae show';
    const cv = h('canvas', { class: 'kz-pv', width: '480', height: '560', 'aria-label': 'きてみた みほん' });
    const tabs = h('div', { class: 'hopts tabs' }, ...WARDROBE_KINDS.filter((k) => k.kind !== 'face' || faceLocked()).map((k) =>
      h('button', { class: 'btn xmat' + (st.kind === k.kind ? ' on' : ''), 'data-tab': k.kind, onclick: () => openKisekae({ kind: k.kind, pick: null }) }, k.label)));
    const list = h('div', { class: 'kz-grid', 'data-scroll': '1' });
    const items = Object.entries(PARTS[st.kind]).filter(([id]) => partVisible(st.kind, id) || worn[st.kind] === id);
    const cards = [];
    const cur = st.pick ? st.pick.id : worn[st.kind];
    if (st.kind === 'accessory') {
      list.append(h('button', { class: 'kz-card' + (cur == null ? ' on' : ''), 'data-part': 'none',
        onclick: async () => { await wearParts({ accessory: null }); openKisekae({ kind: st.kind, pick: null }); } },
        h('span', { class: 'kz-none' }, '🚫'), h('b', {}, 'つけない'), h('small', {}, worn.accessory == null ? 'いま これ' : '')));
    }
    for (const [id, x] of items) {
      const own = ownsPart(st.kind, id), wearing = worn[st.kind] === id;
      // もっている ものは おすと すぐ きがえる。もっていない ものは みほんで きてみて「かう」
      const tap = own ? () => { if (!wearing) { profile = { ...(profile || {}), hero: { ...(profile?.hero || {}), [st.kind]: id } }; wearParts({ [st.kind]: id }).catch((e) => logErr('wear ' + (e?.message || e))); } try { openKisekae({ kind: st.kind, pick: null }); } catch (e) { logErr('kisekae ' + (e?.stack || e)); throw e; } } : () => openKisekae({ kind: st.kind, pick: { id } });
      const pic = h('canvas', { width: '220', height: '220', 'aria-hidden': 'true' });
      cards.push([pic, id]);
      const season = WARDROBE_SEASON[`${st.kind}:${id}`] && !own ? (seasonLeft(st.kind, id) ? `あと ${seasonLeft(st.kind, id)}日` : 'きかんげんてい') : '';
      list.append(h('button', { class: 'kz-card' + (cur === id ? ' on' : '') + (own ? ' own' : ''), 'data-part': id, onclick: tap },
        isNewPart(st.kind, id) && !own ? h('span', { class: 'kz-new' }, '✨ NEW') : null,
        season ? h('span', { class: 'kz-season' }, season) : null,
        pic, h('b', {}, x.name),
        h('small', { class: own ? 'kz-own' : 'kz-price' }, own ? (wearing ? (st.kind === 'face' ? 'いま これ' : '👕 きている') : 'もっている') : costText(partCost(st.kind, id)))));
    }
    if (!items.length) list.append(h('p', { class: 'body small' }, 'あたらしい しなものは もうすぐ とどくよ。たのしみに まってね。'));
    const pick = st.pick;
    let action = null;
    if (pick && pick.id !== worn[st.kind]) {
      if (pick.id == null || ownsPart(st.kind, pick.id)) action = h('button', { class: 'btn go', 'data-act': 'wear', 'data-default': '', onclick: async () => { await wearParts({ [st.kind]: pick.id }); openKisekae({ kind: st.kind, pick: null }); } }, 'これを きる');
      else action = h('button', { class: 'btn go', 'data-act': 'buy', 'data-default': '', onclick: () => { const c = partCost(st.kind, pick.id); if (affordable(c)) buyPart(st.kind, pick.id); else confirmPay({ title: `「${PARTS[st.kind][pick.id].name}」を かう？`, cost: c, verb: 'かえる', yes: 'かう', onYes: (tr) => buyPart(st.kind, pick.id, tr), onNo: () => openKisekae(st) }); } }, `かう（${costText(partCost(st.kind, pick.id))}）`);
    }
    // v0.32.0：じぶんの いろ（なまえの ふだの いろ。ともだちの しまで 見分ける）
    const myColor = tagColor(profile?.color);
    const colors = h('div', { class: 'tagcolors', role: 'group', 'aria-label': 'じぶんの いろ' }, h('span', { class: 'tclab' }, 'じぶんの いろ'),
      ...Object.entries(TAG_COLORS).map(([id, c]) => h('button', { class: 'tc' + (myColor === id ? ' on' : ''), 'data-color': id, 'aria-label': c.name, 'aria-pressed': String(myColor === id), style: `background:${c.hex}`,
        onclick: async () => { profile = { ...(profile || {}), color: id }; await store.update(`${book.id}/profile`, (p) => ({ ...(p || {}), color: id }), { fallback: {} }); uploadIsland(); openKisekae(st); } })));
    const note = pick && pick.id !== worn[st.kind] ? `「${PARTS[st.kind][pick.id]?.name || ''}」を きてみているよ。` + (ownsPart(st.kind, pick.id) ? '' : 'きにいったら「かう」を おしてね。')
      : 'もっている ものは、おすと すぐ きがえるよ。ねだんの ある ものは、おすと きてみられるよ。';
    m.append(h('h2', {}, '👗 きせかえや'),
      h('div', { class: 'kz-body' },
        h('div', { class: 'kz-left' }, h('div', { class: 'kz-stage' }, cv), colors),
        h('div', { class: 'kz-right' }, tabs, list)),
      h('div', { class: 'row end kz-bar' }, h('p', { class: 'kz-note' }, note + (items.some(([id]) => WARDROBE_SEASON[`${st.kind}:${id}`] && !ownsPart(st.kind, id)) ? '「きかんげんてい」は、かえば ずっと きられるよ。' : '')), h('button', { class: 'btn', 'data-act': 'close', ...(action ? {} : { 'data-default': '' }), onclick: closeModal }, 'とじる'), action));
    const x = cv.getContext('2d');
    // みほん：まえ・よこ・よこ・うしろ を 2×2 で 大きく
    createHero(tryHero).then((hp) => { [['down', 120, 268], ['left', 360, 268], ['right', 120, 544], ['up', 360, 544]].forEach(([d, px, py]) => hp.draw(x, px, py, d, 0, 1.02)); }).catch(() => {});
    // カード：その 品を じぶんが つけた 絵（かお・かみ・ぼうしは 顔の ところを 大きく）。じゅんばんに かいて 重く しない
    (async () => {
      for (const [c, id] of cards) {
        if (!c.isConnected) return;
        try { const hp = await createHero({ ...worn, [st.kind]: id }); const [px, py, sc] = kzView(st.kind, id); hp.draw(c.getContext('2d'), px, py, 'down', 0, sc); } catch {}
      }
    })();
  });
}
async function buyPart(kind, id, trades = []) {
  const cost = partCost(kind, id);
  try { await payCost(cost, trades); } catch { return message('たりないよ', 'コインか そざいが たりないみたい。しまで あつめてこよう。'); }
  const key = `${kind}:${id}`;
  wardrobe = await store.update(`${book.id}/wardrobe`, (w) => {
    const owned = Array.isArray(w?.owned) ? w.owned : [];
    return { owned: owned.includes(key) ? owned : [...owned, key] };
  }, { fallback: { owned: [] } });
  await wearParts({ [kind]: id });
  renderHud();
  message('かったよ！', kind === 'face' ? `ひょうじょうを「${PARTS[kind][id].name}」に したよ。\nかった ひょうじょうは、きせかえやで いつでも かえられるよ。` : `「${PARTS[kind][id].name}」を きたよ。\nほかの ものに きがえるときも、きせかえやで できるよ。`);
}

// ------------------------------------------------------------------ しゅじんこうを かえる（男女・髪型・髪の色）
const skipFirstHero = () => { try { return sessionStorage.getItem('hatenaria-skip-first-hero') === '1'; } catch { return false; } }; // テスト用
// かお（v0.55.0）：いちど きめたら かえられない（profile.hero.faceSet）。いま あそんで いる 子は 1回だけ えらべる
const faceLocked = () => profile?.hero?.faceSet === true;
async function lockFace() {
  const next = { ...(profile?.hero || {}), faceSet: true, face: resolveHero(profile?.hero || {}).face };
  profile = { ...(profile || {}), hero: next };
  await store.update(`${book.id}/profile`, (p) => ({ ...(p || {}), hero: { ...(p?.hero || {}), faceSet: true, face: next.face } }), { fallback: {} });
  await ownFace();
}
function openFaceOnce() {
  if (faceLocked()) return;
  const draw = (cv) => { const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); if (heroParts) ['down', 'left', 'right'].forEach((d, i) => heroParts.draw(x, 64 + i * 128, 250, d, 0, .95)); };
  openModal((m) => {
    m.className = 'modal build hero-ed';
    const cv = h('canvas', { class: 'hero-pv', width: '384', height: '260', 'aria-label': 'しゅじんこうの みほん' });
    const cur = resolveHero(profile?.hero || {}).face;
    m.append(h('h2', {}, '😊 ひょうじょうを えらべるよ'),
      h('p', { class: 'body small' }, 'すきな ひょうじょうを 1つ えらんでね。\nほかの ひょうじょうは、あとで きせかえやで かうことも できるよ。'), cv,
      h('div', { class: 'hopts' }, ...Object.entries(FACES).filter(([id]) => !FACE_RETIRED.includes(id) || cur === id).map(([id, x]) => h('button', { class: 'btn xmat' + (cur === id ? ' on' : ''), 'data-hero': 'face-' + id, onclick: async () => {
        profile = { ...(profile || {}), hero: { ...(profile?.hero || {}), face: id } };
        await store.update(`${book.id}/profile`, (p) => ({ ...(p || {}), hero: { ...(p?.hero || {}), face: id } }), { fallback: {} });
        await loadHero(); openFaceOnce();
      } }, x.name))),
      h('div', { class: 'row end' }, h('button', { class: 'btn go', 'data-act': 'close', 'data-default': '', onclick: async () => { await lockFace(); closeModal(); } }, 'これに きめる')));
    draw(cv);
  });
}
// first：あたらしい 冒険の書の はじめに 1回だけ（えらばずに とじても、いまの すがたで きまる）
async function openFirstHero() {
  const hero = { ...resolveHero(profile?.hero || {}) };
  profile = { ...(profile || {}), hero };
  await store.update(`${book.id}/profile`, (p) => ({ ...(p || {}), hero: { ...hero, ...(p?.hero || {}), gender: hero.gender } }), { fallback: {} });
  openHeroEditor(true);
}
function openHeroEditor(first) {
  if (first instanceof Event) first = false;
  const cur = () => resolveHero(profile?.hero || {});
  openModal((m) => {
    m.className = 'modal build hero-ed';
    const cv = h('canvas', { class: 'hero-pv', width: '384', height: '200', 'aria-label': 'しゅじんこうの みほん' });
    const save = async (patch) => {
      const next = { ...(profile?.hero || {}), ...patch };
      if (patch.gender && !patch.hair) next.hair = null; // 性別を かえたら、その性別の はじめの 髪型に
      profile = { ...(profile || {}), hero: next };
      await store.update(`${book.id}/profile`, (p) => ({ ...(p || {}), hero: next }), { fallback: {} });
      await loadHero();
      openHeroEditor(first); // ボタンの えらばれ方を かきなおす
    };
    const h0 = cur();
    const row = (label, items) => h('div', { class: 'xrow' }, h('div', { class: 'xlabel' }, label), h('div', { class: 'hopts' }, ...items));
    const opt = (text, on, act, onclick, style) => h('button', { class: 'btn xmat' + (on ? ' on' : ''), 'data-hero': act, ...(style ? { style } : {}), onclick }, text);
    m.append(h('h2', {}, first ? '👋 はじめまして！ しゅじんこうを えらぼう' : '🧒 しゅじんこう'), cv,
      row('おとこのこ・おんなのこ', [
        opt('おとこのこ', h0.gender === 'boy', 'boy', () => save({ gender: 'boy' })),
        opt('おんなのこ', h0.gender === 'girl', 'girl', () => save({ gender: 'girl' }))]),
      faceLocked() ? null : row('ひょうじょう（ほかの ひょうじょうは きせかえやで かえるよ）', Object.entries(FACES).filter(([id]) => !FACE_RETIRED.includes(id) || h0.face === id).map(([id, x]) => opt(x.name, h0.face === id, 'face-' + id, () => save({ face: id })))),
      row('かみがた', Object.entries(HAIRS).filter(([id]) => ownsPart('hair', id)).map(([id, x]) => opt(x.name, h0.hair === id, 'hair-' + id, () => save({ hair: id })))),
      // はじめの 1回だけは Tシャツ・ワンピースも えらべる（えらんだ 服は もっている ことに なる）
      row('ふく', [...Object.entries(OUTFITS).filter(([id]) => ownsPart('outfit', id) || (first && FIRST_OUTFITS.includes(id))).map(([id, x]) => opt(x.name, h0.outfit === id, 'outfit-' + id, async () => {
        if (!ownsPart('outfit', id)) wardrobe = await store.update(`${book.id}/wardrobe`, (w) => { const o = Array.isArray(w?.owned) ? w.owned : []; return { ...(w || {}), owned: o.includes(`outfit:${id}`) ? o : [...o, `outfit:${id}`] }; }, { fallback: { owned: [] } });
        save({ outfit: id });
      }))]),
      h('p', { class: 'body small' }, first ? 'あとから「せってい」や しまの「きせかえや」で いつでも かえられるよ。' : 'あたらしい ふくや かみがたは、しまの「きせかえや」で てに はいるよ。'),
      row('かみの いろ', Object.entries(HAIR_COLORS).map(([id, x]) => {
        const c = x.stops[2]; return opt(x.name, h0.hairColor === id, 'color-' + id, () => save({ hairColor: id }), `border-left:14px solid rgb(${c.join(',')})`);
      })),
      h('div', { class: 'row end' }, h('button', { class: first ? 'btn go' : 'btn', 'data-act': 'close', 'data-default': '', onclick: async () => { if (!faceLocked()) await lockFace(); closeModal(); } }, first ? 'これで はじめる' : 'できた')));
    // みほん：4つの むきで 立つ
    const x = cv.getContext('2d');
    const paint = () => {
      x.clearRect(0, 0, cv.width, cv.height);
      if (!heroParts) return;
      ['down', 'left', 'right', 'up'].forEach((d, i) => heroParts.draw(x, 48 + i * 96, 190, d, 0, .7));
    };
    paint();
  });
}

// ------------------------------------------------------------------ 島めぐり（気球）
function islandOpen(is) { return !islandWhy(is); }
/** 島に いけない わけ：'soon'（じゅんびちゅう）・'grade'（〇年生から。0.27.0）・'closed'（先生が とじた）・''（いける） */
function islandWhy(is) { // 0.51.0：きまりは 共通の islands.js
  return commonIslandWhy(is, { cls, grade: cls?.settings?.grade || profile?.grade || book?.grade });
}

/** 教科ごとの「きょうの ふくしゅう」の 数（0.28.0）。いちばん 新しい 学習の due（[{tag, on}]）で、on が きょう までの もの */
async function reviewDue() {
  const keys = await store.list(`${book.id}/learning/`), last = {}, today = localYmd(new Date().toISOString()), out = {};
  for (const k of keys) {
    const L = await store.get(k);
    for (const x of (L && Array.isArray(L.sessions) ? L.sessions : [])) if (Array.isArray(x.due) && x.subject && (!last[x.subject] || String(x.at) > String(last[x.subject].at))) last[x.subject] = x;
  }
  for (const sj of Object.keys(last)) out[sj] = last[sj].due.filter((d) => d && String(d.on) <= today).length;
  return out;
}

// ------------------------------------------------------------------ のりもの（0.71.0。ききゅう のりばで かう・きりかえる）
const ownsRide = (id) => id === 'balloon' || wardrobe.owned.includes(`ride:${id}`);
function openRides() {
  const cur = RIDES[home.ride] ? home.ride : 'balloon';
  openModal((m) => {
    m.className = 'modal build rides';
    const list = h('div', { class: 'ridelist' }, ...Object.entries(RIDES).map(([id, r]) => {
      const own = ownsRide(id);
      return h('button', { class: 'btn xmat ride' + (cur === id ? ' on' : ''), 'data-ride': id, onclick: () => pickRide(id) },
        h('img', { src: r.src, alt: '' }), h('b', {}, r.name),
        h('small', {}, cur === id ? 'いま これ' : own ? 'もっている' : r.kakera ? '🔮 こうかんじょ' : costText(r.cost)));
    }));
    m.append(h('h2', {}, '🛩 のりもの'),
      h('p', { class: 'body small' }, 'しまへ いく のりものを えらべるよ。かった のりものは、いつでも のりかえられるよ。'), list,
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: () => openIslands() }, 'もどる')));
  });
}
async function setRide(id) {
  home.ride = id === 'balloon' ? undefined : id;
  if (!home.ride) delete home.ride;
  await saveHome(); uploadIsland();
}
function pickRide(id) {
  if (ownsRide(id)) { setRide(id).then(openRides); return; }
  const r = RIDES[id];
  if (r.kakera) { const n = KAKERA_SHOP.find((x) => x.kind === 'ride' && x.id === id)?.n; return message(r.name, `こうかんじょの「🔮 かけら」で、ふしぎの かけら ${n}こと こうかんできるよ。`); } // 0.75.0
  confirmPay({ title: `「${r.name}」を かう？`, cost: r.cost, verb: 'かえる', yes: 'かう！', onNo: openRides, onYes: async (tr) => {
    try { await payCost(r.cost, tr); } catch { return message('たりないよ', 'コインが たりないみたい。しまで あつめてこよう。'); }
    wardrobe = await store.update(`${book.id}/wardrobe`, (w) => {
      const owned = Array.isArray(w?.owned) ? w.owned : [];
      return { ...(w || {}), owned: owned.includes(`ride:${id}`) ? owned : [...owned, `ride:${id}`] };
    }, { fallback: { owned: [] } });
    await setRide(id); renderHud();
    message('かったよ！', `これからは「${r.name}」で しまへ いけるよ。\nききゅう のりばで いつでも のりかえられるよ。`);
  } });
}
function openIslands(prefer) {
  let idx = Math.max(0, ISLANDS.findIndex(islandOpen));
  if (typeof prefer === 'string') { // しゅくだいから：その教科の しま（ためしの しまは のぞく）
    const j = ISLANDS.findIndex((is) => is.id !== 'test' && (is.id === prefer || is.subject === prefer) && islandOpen(is));
    if (j >= 0) idx = j;
  }
  openModal((m) => {
    m.className = 'modal islands';
    const sea = h('div', { class: 'sea' + (ISLANDS_BG ? ' has-bg' : '') });
    if (ISLANDS_BG) sea.style.backgroundImage = `url("${ISLANDS_BG}")`;
    const track = h('div', { class: 'track' });
    sea.append(h('div', { class: 'cloud c1' }), h('div', { class: 'cloud c2' }), track);
    const cards = ISLANDS.map((is, i) => {
      const open = islandOpen(is);
      const el = h('button', { class: 'isle' + (open ? '' : ' fog'), 'data-island': is.id, 'aria-label': is.name, onclick: () => { idx = i; render(); } },
        is.img ? h('img', { class: 'isle-img', src: is.img, alt: '' })
          : h('div', { class: 'land', style: `--c:${is.color}` }, h('span', { class: 'icon' }, is.icon)),
        h('div', { class: 'iname' }, is.name),
        open ? null : h('div', { class: 'soon' }, islandWhy(is) === 'grade' ? `${is.minGrade}年生から` : 'じゅんびちゅう'),
        h('div', { class: 'rv', hidden: '' }));
      track.append(el);
      return el;
    });
    const info = h('div', { class: 'info' });
    const go = h('button', { class: 'btn go', 'data-act': 'depart', 'data-default': '1' }, '🎈 しゅっぱつ');
    const back = h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'もどる');
    const prev = h('button', { class: 'btn arrow', 'aria-label': 'まえの しま', onclick: () => { idx = (idx + ISLANDS.length - 1) % ISLANDS.length; render(); } }, '◀');
    const next = h('button', { class: 'btn arrow', 'aria-label': 'つぎの しま', onclick: () => { idx = (idx + 1) % ISLANDS.length; render(); } }, '▶');
    go.addEventListener('click', () => depart(ISLANDS[idx]));
    m.append(h('h2', {}, '🎈 どの しまへ いく？'), sea,
      h('div', { class: 'row center' }, prev, info, next),
      h('div', { class: 'row trio' }, h('div', { class: 'row' }, back, visiting ? null : h('button', { class: 'btn', 'data-act': 'rides', onclick: () => openRides() }, '🛩 のりもの')), (cls?.settings?.visit || cls?.teacher) && !cls.invalid ? h('button', { class: 'btn sky', 'data-act': 'friends', onclick: () => { closeModal(); openFriends(); } }, '👫 ともだちの しま')
        : h('span'), go)); // 0.43.1：まんなかの ボタンを ほんとうの まんなかに

    // きょうの ふくしゅうが ある 島に しるし（島が due を 送って いる とき）
    let due = {};
    reviewDue().then((d) => {
      due = d || {};
      cards.forEach((c, i) => { const n = islandOpen(ISLANDS[i]) ? (due[ISLANDS[i].subject] || 0) : 0, b = c.querySelector('.rv'); if (b) { b.hidden = !n; b.textContent = `🔁 ${n}`; } });
      if (m.isConnected) render();
    }).catch(() => {});
    function render() {
      const is = ISLANDS[idx], open = islandOpen(is);
      cards.forEach((c, i) => c.classList.toggle('sel', i === idx));
      const cw = cards[0].offsetWidth + 24;
      track.style.transform = `translateX(${sea.clientWidth / 2 - cw / 2 - idx * cw}px)`;
      const mat = wallet?.materials?.[is.subject] || 0, rv = open ? (due[is.subject] || 0) : 0;
      // 0.43.1：しまの 名前は それだけで まんなかに。ふくしゅうは 下の 行に ならべる（名前と 下の 行が ずれないように）
      info.replaceChildren(h('div', { class: 'title' }, `${is.icon} ${is.name}`),
        h('div', { class: 'sub' }, ...(open ? [h('span', { class: 'nw' }, `${MATERIALS[is.subject]?.icon || ''} ${MATERIALS[is.subject]?.name || ''}：${mat}こ`), rv ? ' ' : null, rv ? h('span', { class: 'rvline nw' }, `🔁 きょうの ふくしゅう ${rv}こ`) : null]
          : [islandWhy(is) === 'grade' ? `${is.minGrade}年生に なったら いけるよ。${MATERIALS[is.subject]?.name || ''}は こうかんじょで こうかんできるよ。` : 'まだ いけないよ（じゅんびちゅう）'])));
      go.disabled = !open;
      if (!open && document.activeElement === go) focusButton(back);
    }
    // ←→ は島を選ぶ。↑↓ は下のボタン（もどる・しゅっぱつ）を選ぶ
    m._key = (e) => {
      if (e.key === 'ArrowLeft') { prev.click(); focusButton(go.disabled ? back : go); return true; }
      if (e.key === 'ArrowRight') { next.click(); focusButton(go.disabled ? back : go); return true; }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { focusButton(document.activeElement === go || go.disabled ? back : go); return true; }
      return false;
    };
    // 海を左右にスワイプ（指・マウスのドラッグ）しても島を選べる
    let sx = null;
    sea.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    sea.addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 40) { (dx < 0 ? next : prev).click(); }
    });
    sea.addEventListener('pointercancel', () => { sx = null; });
    requestAnimationFrame(render);
    window.addEventListener('resize', render);
  });
}

async function depart(is, query) { // query：島に わたす しるし（0.26.0。例 { start:'note', n:10, hw:'hw-xx' } → ?start=note&n=10&hw=hw-xx）
  // 戻ってきたときに気球のりばの前に立てるようにする
  const b = home.objects.find((o) => o.type === 'balloon');
  if (b) { player.x = b.x; player.y = b.y + OBJECT_TYPES.balloon.h; player.dir = 'up'; player.fx = player.x; player.fy = player.y; }
  await saveHome();
  await store.set(`${book.id}/homeTrip`, { island: is.id, wallet: wallet || { coin: 0, materials: {} }, at: new Date().toISOString() });
  layer.querySelector('.modal')?.classList.add('lift');
  // 島へ行く前に クラス設定を 読み直す（先生が 単元を 開けた すぐあとでも 島に とどくように）。待つのは 最大3秒（2026-11-19）
  const fresh = cls && !PREVIEW ? Promise.race([classroom.refresh(book.id, { force: true }).then((c) => { if (c) cls = c; }).catch(() => {}),
    new Promise((r) => setTimeout(r, 3000))]) : null;
  await Promise.all([fresh, new Promise((r) => setTimeout(r, 900)), guide.flown ? null : setGuide({ flown: true })]);
  setTimeout(() => {
    if (PREVIEW) { layer.querySelector('.lift')?.classList.remove('lift'); closeModal(); message(`${is.name}へ`, 'ほんばんでは ここで しまへ いくよ。\n（アーティファクトの しさくばん なので、ここで とまります）'); return; }
    // 0.30.0：気球で 来た ことを 島に 知らせる（?arrive=balloon。島は タイトル画面を とばして、気球のりばの 前から 始める。14-10）
    const u = new URL(is.url, location.href);
    for (const [k, v] of Object.entries({ arrive: 'balloon', ...(query || {}) })) u.searchParams.set(k, String(v));
    location.href = u.href;
  }, 0);
}

// ------------------------------------------------------------------ はじめての あんない（0.53.0）
// guide：{ seen:あんないを 見た, flown:ききゅうで しまへ 1回でも いった }。まだ そざいが 1つも ない 子だけに 出す
let guide = { seen: true, flown: true, seen6: true };
const isNewbie = () => !Object.entries(wallet?.materials || {}).some(([k, n]) => !MATERIALS[k]?.rare && n > 0);
async function loadGuide() {
  const g = (await store.get(`${book.id}/guide`)) || {};
  const nb = isNewbie();
  guide = { seen: !!g.seen || !nb, flown: !!g.flown || !nb, seen6: !!g.seen6 }; // seen6：6つの ながれ（0.74.0）は もう あそんで いる 子にも 1回 見せる
}
async function setGuide(patch) {
  Object.assign(guide, patch);
  try { await store.update(`${book.id}/guide`, (g) => ({ ...(g || {}), ...patch }), { fallback: {} }); } catch { /* つぎに また 出るだけ */ }
}
const balloonHintOn = () => !guide.flown && !visiting && !editMode && scene === 'island';
// ききゅうのりばの 上の ふきだし（はじめて しまへ いくまで）
function drawBalloonHint(now, cx, cy) {
  if (!balloonHintOn()) { drawMtHint(now, cx, cy); return; }
  const o = home.objects.find((x) => x.type === 'balloon'); if (!o) return;
  drawSpeech(['ここから いろいろな', 'きょうかの しまへ いけるよ！'], o, now, cx, cy);
}
// 0.58.0：その 日の まいトレが まだなら、がっこうの 上に「🔁 きょうの まいトレ」
function drawMtHint(now, cx, cy) {
  if (mtDone !== false || visiting || editMode || scene !== 'island') return;
  const o = home.objects.find((x) => x.type === 'school'); if (!o) return;
  drawSpeech(['🔁 きょうの まいトレ'], o, now, cx, cy);
}
function drawSpeech(lines, o, now, cx, cy) {
  const x = (o.x + OBJECT_TYPES[o.type].w / 2) * T - cx, bob = Math.sin(now / 380) * T * .06;
  const fs = Math.round(T * .22), lh = fs * 1.35;
  let y = o.y * T - cy - T * 1.35 + bob;
  ctx.save();
  ctx.font = `bold ${fs}px "Hiragino Maru Gothic ProN","BIZ UDPGothic",sans-serif`;
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + fs * 1.4, hh = lh * lines.length + fs * .8;
  y = Math.max(y, hh + 96 + bob); // 画面の 上の ボタンに かくれない ように
  ctx.fillStyle = '#fffdf4'; ctx.strokeStyle = '#f08a5d'; ctx.lineWidth = Math.max(2, T * .04);
  roundRect(x - w / 2, y - hh, w, hh, fs * .6); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - fs * .5, y - 1); ctx.lineTo(x, y + fs * .7); ctx.lineTo(x + fs * .5, y - 1); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - fs * .5, y); ctx.lineTo(x, y + fs * .7); ctx.lineTo(x + fs * .5, y); ctx.stroke();
  ctx.fillStyle = '#5a3a1a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, x, y - hh + fs * .4 + lh * (i + .5)));
  ctx.restore();
}
// 0.74.0：あそびの ながれを 6つに（先生 2026-12-14：ききゅう → まなぶ → ひろげる → あきちに たてる → おたのしみ → じぶんだけの しま）
const GUIDE_STEPS = [
  { imgs: ['assets/home/isle_home.webp'], title: 'ききゅうで しまへ', body: 'ききゅう のりばで「しらべる」と、\nいろいろな きょうかの しまへ とんで いけるよ。\nみぎうえの「🎈 しまめぐり」からも いけるよ。' },
  { imgs: ['assets/home/bld_school.webp'], mats: true, title: 'まなんで あつめる', body: 'ホームの がっこうや、きょうかの しまで まなぶと、\nコインと そざいが 手に はいるよ。\nきょうかごとに ちがう そざいが あつまるよ。' },
  { imgs: ['assets/home/tut_expand.webp'], title: 'しまを ひろげる', body: '「🛠 しまづくり」の「とちを ひろげる」で、\nコインと そざいを つかって しまを 大きく できるよ。' },
  { imgs: ['assets/home/bld_lot.webp'], title: 'あきちに たてる', body: 'しまを ひろげると「あきち」が できるよ。\nあきちを しらべて、いろいろな たてものを たてて みよう。' },
  { imgs: ['assets/home/b_library.webp', 'assets/home/b_tsuribori.webp'], title: 'おたのしみが ふえる', body: 'たてものを たてると、おたのしみが ふえるよ。\nたとえば、としょかんでは おはなしが よめて、\nつりぼりでは つりが できるよ。' },
  { imgs: ['assets/home/bld_house.webp'], title: 'じぶんだけの しまへ', body: 'まなびを がんばって、じぶんだけの しまを つくって いこう！\nいえの 中の もようがえや、きせかえも できるよ。' },
];
function openTutorial(i = 0) {
  const st = GUIDE_STEPS[i], last = i === GUIDE_STEPS.length - 1;
  openModal((m) => {
    m.className = 'modal tut';
    const pic = h('div', { class: 'tutpics' }, ...st.imgs.map((src) => h('img', { class: 'tutimg', src: new URL(`../${src}?v=${HOME_VERSION}`, import.meta.url).href, alt: '' })),
      st.mats ? h('div', { class: 'tutmats' }, h('span', {}, '🪙'), ...['math', 'rika', 'kokugo', 'shakai', 'eigo'].map((k) => matIcon(k))) : '');
    const pen = h('img', { class: 'tutpen', src: new URL(`../assets/home/manapen_${i === 0 ? 'wave' : 'point'}.webp?v=${HOME_VERSION}`, import.meta.url).href, alt: '' }); // 0.80.1：まなペンが あんない
    m.append(pen, h('div', { class: 'tutstep' }, `${i + 1} / ${GUIDE_STEPS.length}`), h('h2', {}, st.title), pic, h('p', { class: 'body' }, st.body),
      h('div', { class: 'row end' },
        last ? null : h('button', { class: 'btn', 'data-act': 'skip', onclick: () => { setGuide({ seen: true, seen6: true }); closeModal(); } }, 'とばす'),
        i > 0 ? h('button', { class: 'btn', 'data-act': 'prev', onclick: () => openTutorial(i - 1) }, 'もどる') : null,
        h('button', { class: 'btn go', 'data-act': 'next', 'data-default': '', onclick: () => { if (last) { setGuide({ seen: true, seen6: true }); closeModal(); } else openTutorial(i + 1); } }, last ? 'はじめる！' : 'つぎへ')));
  });
}
function openHelp() {
  openModal((m) => {
    m.append(h('h2', {}, '❓ こまった ときは'),
      h('div', { class: 'row', style: 'justify-content:center;gap:10px;flex-wrap:wrap' },
        h('button', { class: 'btn go', 'data-act': 'tutorial', 'data-default': '', onclick: () => openTutorial(0) }, '🔰 はじめの あんない'),
        h('button', { class: 'btn sky', 'data-act': 'guide', onclick: openGuide }, '📘 あそびかた')),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる')));
  });
}

// 島から戻ったとき：もらったコインと素材を見せる
async function welcomeBack() {
  const trip = await store.get(`${book.id}/homeTrip`);
  if (!trip) return;
  await store.remove(`${book.id}/homeTrip`);
  const before = trip.wallet || { coin: 0, materials: {} }, now = wallet || { coin: 0, materials: {} };
  const dc = (now.coin || 0) - (before.coin || 0);
  const parts = [];
  for (const [s, v] of Object.entries(now.materials || {})) {
    const d = v - ((before.materials || {})[s] || 0);
    if (d > 0) parts.push(`${MATERIALS[s]?.icon || ''} ${MATERIALS[s]?.name || s} +${d}`);
  }
  const is = ISLANDS.find((x) => x.id === trip.island);
  if (dc > 0 || parts.length) {
    message('おかえり！', `${is ? is.name + 'で ' : ''}がんばったね。\nコイン +${dc}${parts.length ? '\n' + parts.join('\n') : ''}`);
  }
}

// ------------------------------------------------------------------ せってい
// 0.60.0：理科クエストの ひっこしコード（hikkoshi.js。期間が おわったら この かたまりと ⚙ の ボタンを はずす）
let hkShown = false;
const hkOnNow = () => { const st = cls && !cls.invalid ? cls.settings || {} : {}; return !PREVIEW && !!st.hikkoshi && (!st.hikkoshiEnd || todayYmd() <= st.hikkoshiEnd); };
const hkCtx = () => ({ h, openModal, closeModal, store, bookId: book.id, classroom, cls, message, addWallet, renderHud,
  giveBadge: (item) => store.update(`${book.id}/collection`, (list) => { list = Array.isArray(list) ? list : []; return list.some((x) => x.appId === item.appId && x.id === item.id) ? list : [...list, { ...item, at: new Date().toISOString() }]; }, { fallback: [] }) });
async function hkCheck() { try { const x = await import('./hikkoshi.js?v=0.80.1'); hkShown = !PREVIEW && x.hikkoshiShown(cls); if (hkShown) x.reportDone(hkCtx()); } catch { hkShown = false; } }
function hkOpen() { return import('./hikkoshi.js?v=0.80.1').then((x) => x.openHikkoshi(hkCtx())); }
function openSettings() {
  openModal((m) => {
    m.append(h('h2', {}, '⚙ せってい'),
      h('p', { class: 'body' }, `いまの ぼうけんの しょ：📖 ${book.name}`),
      h('div', { class: 'col' },
        h('button', { class: 'btn sky', 'data-act': 'guide', onclick: openGuide }, '📘 あそびかた'),
        cls?.teacher ? h('button', { class: 'btn sky', 'data-act': 'tguide', onclick: () => { location.href = new URL('./sensei.html', import.meta.url).href; } }, '📖 先生用ガイド') : null,
        h('button', { class: 'btn', 'data-act': 'hero', onclick: openHeroEditor }, '🧒 しゅじんこうを かえる'),
        h('button', { class: 'btn', 'data-act': 'furigana', onclick: async () => {
          const on = !(settings?.furigana !== false);
          settings = await store.update(`${book.id}/settings`, (st) => ({ ...(st || {}), furigana: on }), { fallback: {} }) || { ...(settings || {}), furigana: on };
          closeModal(); openSettings();
        } }, `ふりがな：${settings?.furigana !== false ? 'つける' : 'ならった かんじには つけない'}（かえる）`),
        h('button', { class: 'btn', 'data-act': 'autodoor', onclick: async () => {
          const on = !settings?.autoDoor;
          settings = await store.update(`${book.id}/settings`, (st) => ({ ...(st || {}), autoDoor: on }), { fallback: {} }) || { ...(settings || {}), autoDoor: on };
          closeModal(); openSettings();
        } }, `いえに はいる：${settings?.autoDoor ? 'とびらに ふれたら はいる' : 'しらべて はいる'}（かえる）`),
        hkOnNow() ? h('button', { class: 'btn go', 'data-act': 'hikkoshi', onclick: () => hkOpen() }, '📦 りかクエストの ひっこしコード') : null, // 0.60.0：先生が えらんだ クラス・期間中だけ
        h('button', { class: 'btn', 'data-act': 'class', onclick: openClassInfo }, cls ? `クラス：${cls.className || cls.code}（${cls.number}ばん）` : 'クラス：はいっていない'),
        h('button', { class: 'btn', 'data-act': 'grade', onclick: () => openGrade(false) }, profile?.grade ? `がくねん：${profile.grade}ねんせい（かえる）` : 'がくねんを えらぶ'),
        h('button', { class: 'btn', 'data-act': 'switch', onclick: async () => { closeModal(); await showPicker({ mode: 'manage' }); location.reload(); } }, 'ぼうけんの しょを かえる・つくる'),
        PREVIEW ? null : h('button', { class: 'btn', 'data-act': 'backup', onclick: backup }, 'バックアップを ほぞん（せんせい・おうちの ひと よう）'),
        PREVIEW || !cls?.teacher ? null : h('button', { class: 'btn', 'data-act': 'restore', onclick: restorePick }, 'バックアップを よみこむ（先生だけ）'),
        !cls?.teacher ? null : h('button', { class: 'btn' + (settings?.freeBuild ? ' go' : ''), 'data-act': 'freebuild', onclick: async () => {
          const on = !settings?.freeBuild;
          settings = await store.update(`${book.id}/settings`, (st) => ({ ...(st || {}), freeBuild: on }), { fallback: {} }) || { ...(settings || {}), freeBuild: on };
          closeModal(); openSettings(); note(on ? '🧪 ためし けんちく：オン（コインと そざいを つかいません）' : '🧪 ためし けんちく：オフ');
        } }, `🧪 ためし けんちく（先生だけ）：${settings?.freeBuild ? 'オン（つかわずに たてる・ひろげる）' : 'オフ'}（かえる）`)),
      ...(errLog.length ? [h('p', { class: 'small errlog', style: 'color:#b44;word-break:break-all;user-select:text;white-space:pre-line;text-align:left' }, 'きろく（せんせい よう）：\n' + errLog.slice(-4).join('\n'))] : []),
      h('p', { class: 'small' }, `ハテナリア ホームアイランド ${HOME_VERSION}${store.isVolatile ? '　※この ブラウザでは きろくが のこりません' : ''}`),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる')));
  });
}
// 学年を えらぶ（進級したとき・学年が入っていない古い冒険の書のとき）
function openGrade(first) {
  openModal((m) => {
    m.append(h('h2', {}, 'なんねんせい？'),
      h('p', { class: 'body' }, first ? 'いまの がくねんを えらんでね。\nしまで でる もんだいが、がくねんに あわせて かわるよ。' : 'しんきゅう したら、あたらしい がくねんを えらんでね。'),
      h('div', { class: 'grades' }, ...[1, 2, 3, 4, 5, 6].map((g) => h('button', {
        class: 'btn' + (profile?.grade === g ? ' on' : ''), 'data-grade': String(g),
        onclick: async () => { await books.setGrade(book.id, g); profile = { ...(profile || {}), grade: g }; closeModal(); },
      }, `${g}ねんせい`))),
      first ? null : h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる')));
  });
}
// 先生だけ（0.53.2）：ほかの 端末で ほぞんした バックアップを、この 端末の 先生の 冒険の書に よみこむ。クラスの つながりは この 端末の まま
function restorePick() {
  const inp = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none' });
  inp.addEventListener('change', async () => {
    const f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
    let data = null;
    try { data = JSON.parse(await f.text()); } catch { /* 下で ことわる */ }
    if (!data || data.format !== 'gakushu-island-backup' || !data.entries) return message('よみこめません', 'ハテナリアの バックアップの ファイルでは ないようです。');
    const when = String(data.exportedAt || '').slice(0, 16).replace('T', ' ');
    openModal((m) => {
      m.append(h('h2', {}, 'バックアップを よみこむ？'),
        h('p', { class: 'body' }, `ファイル：${f.name}\n冒険の書：${data.book?.name || '（なまえ なし）'}　ほぞんした 日：${when || 'ふめい'}\n\nこの 端末の いまの 冒険（島・家・もちもの など）は、ファイルの 中身に 入れかわります。もとには もどせません。\nクラスの つながり（先生の 試し）は、この 端末の ままです。`),
        h('div', { class: 'row end' },
          h('button', { class: 'btn', 'data-act': 'back', 'data-default': '', onclick: closeModal }, 'やめる'),
          h('button', { class: 'btn warn', 'data-act': 'yes', onclick: async () => {
            try {
              const keep = await store.get(`${book.id}/class`);
              await store.importBook(data, book.id);
              if (keep) await store.set(`${book.id}/class`, keep);
              location.reload();
            } catch (e) { message('よみこめません', String(e && e.message || e)); }
          } }, 'よみこむ')));
    });
  });
  document.body.append(inp); inp.click();
}
async function backup() {
  const json = JSON.stringify(await store.exportBook(book.id), null, 2);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = `home-island-${book.id}-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}

// ------------------------------------------------------------------ 持ち物の表示
// 0.53.1：もちものが 右上の ボタンに かさなる ときは、ボタンの 下の 段に おろす
function fitHud() {
  const hud = document.querySelector('.hud'), tr = document.querySelector('.tr'); if (!hud || !tr) return;
  const a = hud.getBoundingClientRect(), b = [...tr.children].filter((x) => !x.hidden && x.offsetParent).map((x) => x.getBoundingClientRect());
  const low = b.some((r) => r.left < a.right + 6); // 横に かさなるか（上の 段に いる ときと おなじ 横はばで しらべる）
  if (document.body.classList.contains('hudlow') !== low) document.body.classList.toggle('hudlow', low);
}
let fitHudObs = null;
function watchHud() {
  if (fitHudObs) return;
  fitHudObs = new MutationObserver(() => requestAnimationFrame(fitHud));
  fitHudObs.observe(document.querySelector('.tr'), { subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
  fitHudObs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
}
function renderHud() {
  const wm = document.getElementById('whoami');
  if (wm) { // 画面の 下：どの クラスの しまか（v0.18.0）
    // 学年で ならった 漢字だけ つかう（年・生・子＝1年、組・用＝2年、島＝3年）
    const g = Number(cls?.settings?.grade || profile?.grade || book.grade) || 1;
    const cname = (cls?.className || '').replace(/(\d+)\s*(?:ねん|年)\s*(\d+)\s*(?:くみ|組)/, (m, a, b) => `${a}年${b}${g >= 2 || cls?.teacher ? '組' : 'くみ'}`).replace(/(\d+)\s*ねん/, '$1年');
    if (cls?.teacher) wm.textContent = `🏝 ${cname || g + '年'}の島　👩‍🏫 先生の試し（成績には入りません）`;
    else {
      const isle = g >= 3 ? '島' : 'しま', kid = g >= 2 ? '子ども用' : '子ども よう';
      wm.textContent = `🏝 ${cname || g + '年生'}の ${isle}　🧒 ${kid}`;
    }
  }
  const who = document.getElementById('who');
  who.textContent = cls?.teacher ? `👩‍🏫 先生（${kanjiClass(cls.className)}）` : `📖 ${book.name}`;
  who.classList.toggle('tap', !!cls?.teacher);
  updateGpBtn();
  // 0.53.1：教科の 素材は 島と おなじ ならび（こくご・しゃかい・さんすう・りか・えいご）で、0こでも 出す。上に 教科の 名前（学年で ならった 漢字）
  const gr = Number(profile?.grade || book.grade) || 1, mw = wallet?.materials || {};
  const SUBJ = { kokugo: ['こくご', '国語', 2], shakai: ['しゃかい', '社会', 2], math: ['さんすう', '算数', 2], rika: ['りか', '理科', 2], eigo: ['えいご', '英語', 4] };
  const RARE_LABEL = { 'fushigi-kakera': 'かけら', 'gacha-ticket': 'ガチャけん', 'play-ticket': 'あそびけん' };
  const order = [...ISLANDS.map((i) => i.id).filter((k) => SUBJ[k] && (k !== 'shakai' || gr >= 3 || mw[k] > 0)),
    ...Object.keys(mw).filter((k) => !SUBJ[k] && mw[k] > 0)];
  const mats = order.map((k) => {
    const v = mw[k] || 0, sj = SUBJ[k], lab = sj ? (gr >= sj[2] ? sj[1] : sj[0]) : (RARE_LABEL[k] || MATERIALS[k]?.name || k);
    return `<span class="mat${v ? '' : ' zero'}" title="${MATERIALS[k]?.name || k}"><span class="mlab">${lab}</span><span class="mval">${matIconHtml(k)} ${v}</span></span>`;
  }).join('');
  document.getElementById('coins').innerHTML = `<span class="mat coinm" title="コイン"><span class="mlab">コイン</span><span class="mval">🪙 ${wallet?.coin || 0}</span></span>${mats}`;
  fitHud(); watchHud();
}

// ------------------------------------------------------------------ 計算1分グランプリ（v0.20.0）
// 先生が きめた 期間（日にちと 時こく）だけ ひらく。何回でも ちょうせんでき、いちばん よい 記録が のこる。
// 出すのは 自分の 記録と クラスの 合計だけ（じゅんいは 出さない）。期間の まえは れんしゅうだけ できる
const GP_MODE = {
  add1: 'たしざん（くりあがり なし）', add2: 'たしざん（くりあがり あり）', sub1: 'ひきざん（くりさがり なし）', sub2: 'ひきざん（くりさがり あり）',
  mix1: 'たしざん・ひきざん まぜこぜ', add2d: '2けたの たしざん', sub2d: '2けたの ひきざん', mul: 'かけざん 九九', div: 'わりざん（九九の ぎゃく）', mix4: '＋−×÷ まぜこぜ',
  // 0.24.0：けいさん1分チャレンジ（/apps/keisan-1min/）の モード。てん＝せいかい−まちがい
  'k1m:add1': 'たしざん① 1けた＋1けた（くりあがり なし）',
  'k1m:add2': 'たしざん② 1けた＋1けた（くりあがり あり）',
  'k1m:add3': 'たしざん③ 2けた＋2けた（くりあがり なし）',
  'k1m:add4': 'たしざん④ 2けた＋2けた（くりあがり あり）',
  'k1m:sub1': 'ひきざん① 19までの かず−1けた（くりさがり なし）',
  'k1m:sub2': 'ひきざん② 19までの かず−1けた（くりさがり あり）',
  'k1m:sub3': 'ひきざん③ 2けた−2けた（くりさがり なし）',
  'k1m:sub4': 'ひきざん④ 2けた−2けた（くりさがり あり）',
  'k1m:mul1': 'かけざん① 九九',
  'k1m:mul2': 'かけざん② 何十・何百×1けた',
  'k1m:mul3': 'かけざん③ 何十・何百×何十',
  'k1m:div1': 'わりざん① 九九の ぎゃく（わりきれる）',
  'k1m:div2': 'わりざん② 何十・何百÷1けた（わりきれる）',
  'k1m:div3': 'わりざん③ 何十・何百÷何十・何百（わりきれる）',
  'k1m:div4': 'わりざん④ 九九の ぎゃく（あまり あり）',
  'k1m:div5': 'わりざん⑤ 何十÷1けた（あまり あり）',
  'k1m:div6': 'わりざん⑥ 何十・何百÷何十（あまり あり）',
};
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function gpQuestion(mode) {
  const m = mode === 'mix1' ? (Math.random() < .5 ? (Math.random() < .5 ? 'add1' : 'add2') : (Math.random() < .5 ? 'sub1' : 'sub2'))
    : mode === 'mix4' ? ['add2', 'sub2', 'mul', 'div'][rnd(0, 3)] : mode;
  let a, b;
  switch (m) {
    case 'add1': a = rnd(0, 9); b = rnd(0, 9 - a); if (Math.random() < .4) { a = rnd(10, 19); b = rnd(0, 19 - a); } return [`${a} ＋ ${b}`, a + b];
    case 'add2': a = rnd(2, 9); b = rnd(11 - a, 9); return [`${a} ＋ ${b}`, a + b];
    case 'sub1': a = rnd(1, 19); b = a >= 10 ? rnd(0, a - 10) : rnd(0, a); return [`${a} − ${b}`, a - b];
    case 'sub2': a = rnd(11, 18); b = rnd(a - 9, 9); return [`${a} − ${b}`, a - b];
    case 'add2d': a = rnd(10, 89); b = rnd(1, 99 - a); return [`${a} ＋ ${b}`, a + b];
    case 'sub2d': a = rnd(20, 99); b = rnd(1, a - 1); return [`${a} − ${b}`, a - b];
    case 'mul': a = rnd(1, 9); b = rnd(1, 9); return [`${a} × ${b}`, a * b];
    case 'div': b = rnd(1, 9); a = rnd(1, 9); return [`${a * b} ÷ ${b}`, a];
    default: return gpQuestion('add1');
  }
}
const isK1m = (m) => String(m || '').startsWith('k1m:');
const gpUnit = (m) => (isK1m(m) ? 'てん' : 'もん');
const gpNow = () => Date.now() + (cls?.skew || 0);
const gpList = () => (cls && !cls.invalid ? cls.grandprix || [] : []);
// きょう ひらく・ひらいている グランプリが あれば ボタンを 出す
function gpShown() { const n = gpNow(), end = new Date(n); end.setHours(23, 59, 59, 999); return gpList().filter((g) => g.end >= n && g.start <= end.getTime()); }
function updateGpBtn() { const b = document.getElementById('btn-gp'); if (b) b.hidden = !gpShown().length; }
const hhmm = (ms) => { const d = new Date(ms); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const gpWhen = (g) => { const s = new Date(g.start), e = new Date(g.end); const day = (d) => `${d.getMonth() + 1}/${d.getDate()}`; return `${day(s)} ${hhmm(g.start)} 〜 ${s.toDateString() === e.toDateString() ? '' : day(e) + ' '}${hhmm(g.end)}`; };
const gpBest = {}; // id → { best, total, people }
async function openGp() {
  if (modalOpen) return;
  const list = gpShown();
  openModal((m) => {
    m.append(h('h2', {}, '🏆 けいさん 1ぷん グランプリ'),
      h('p', { class: 'body small' }, '1ぷんで なんもん とけるかな？ じかんの あいだは なんかいでも ちょうせん できるよ。いちばん よい きろくが のこります。'));
    if (!list.length) m.append(h('p', { class: 'body' }, 'いまは グランプリは ありません。'));
    for (const g of list) {
      const open = gpNow() >= g.start && gpNow() <= g.end;
      const st = h('div', { class: 'gp-stat' });
      const card = h('div', { class: 'gp-card' }, h('b', {}, g.name), h('div', { class: 'small' }, `${GP_MODE[g.mode] || g.mode}　｜　${gpWhen(g)}`), st,
        h('div', { class: 'row' }, open
          ? h('button', { class: 'btn go', 'data-default': '', 'data-gpgo': g.id, onclick: () => playGp(g, false) }, '⏱ 1ぷん ちょうせん！')
          : h('button', { class: 'btn', 'data-gpgo': g.id, onclick: () => playGp(g, true) }, `れんしゅう（${hhmm(g.start)}から ほんばん）`)));
      m.append(card);
      const u = gpUnit(g.mode);
      const show = (r) => { st.replaceChildren(h('div', {}, 'じぶんの きろく', h('em', {}, `${r?.best ?? 0}${u}`)), h('div', {}, `クラスの ごうけい（${r?.people ?? 0}にん）`, h('em', {}, `${r?.total ?? 0}${u}`))); };
      show(gpBest[g.id]);
      if (open || gpNow() > g.end) classroom.grandprix(book.id, g.id, 'read').then((r) => { if (r && r.ok) { gpBest[g.id] = { ...gpBest[g.id], ...r, best: cls?.teacher ? gpBest[g.id]?.best || 0 : r.best }; show(gpBest[g.id]); } });
    }
    m.append(h('div', { class: 'row' }, h('button', { class: 'btn', onclick: closeModal }, 'とじる')));
  });
}
function playGp(g, practice) {
  if (isK1m(g.mode)) return playK1m(g, practice);
  closeModal();
  let score = 0, ans = '', q = null, left = 60, timer = 0, phase = 'count', keyFn = null;
  openModal((m) => {
    m.classList.add('gp-play'); m.dataset.noclose = '1'; // あそんでいる あいだは ✕ を 出さない（Esc も きかない）
    const count = h('div', { class: 'gp-count' }, '3');
    m.append(h('h2', {}, practice ? '✏️ れんしゅう' : `🏆 ${g.name}`), count);
    m._key = (e) => e.key !== 'Escape' || phase === 'play'; // あそんでいる あいだは Esc でも とじない
    let c = 3;
    const tick = setInterval(() => {
      c--; if (c > 0) { count.textContent = String(c); return; }
      clearInterval(tick); if (!layer.contains(m)) return; start(m);
    }, 800);
  });
  function start(m) {
    phase = 'play';
    const bar = h('i', { style: 'width:100%' }), sc = h('span', {}, '0もん'), tm = h('span', {}, '60びょう');
    const qEl = h('div', { class: 'gp-q' }), aEl = h('div', { class: 'gp-a' });
    const pad = h('div', { class: 'numpad' });
    for (const k of ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'del', '0', '']) {
      if (!k) { pad.append(h('span')); continue; }
      pad.append(h('button', { class: 'btn', 'data-num': k, onclick: () => input(k) }, k === 'del' ? 'けす' : k));
    }
    m.replaceChildren(h('div', { class: 'gp-top' }, tm, sc), h('div', { class: 'gp-bar' }, bar), qEl, aEl, pad);
    const next = () => { q = gpQuestion(g.mode); qEl.textContent = `${q[0]} ＝`; ans = ''; aEl.textContent = ''; aEl.className = 'gp-a'; };
    function input(k) {
      if (phase !== 'play') return;
      if (k === 'del') { ans = ans.slice(0, -1); aEl.textContent = ans; return; }
      if (ans.length >= 3) return;
      ans += k; aEl.textContent = ans;
      const want = String(q[1]);
      if (ans === want) { score++; sc.textContent = `${score}もん`; aEl.className = 'gp-a ok'; phase = 'wait'; setTimeout(() => { if (phase === 'wait') { phase = 'play'; next(); } }, 120); }
      else if (ans.length >= want.length) { aEl.className = 'gp-a'; void aEl.offsetWidth; aEl.className = 'gp-a ng'; ans = ''; setTimeout(() => { if (aEl.textContent.length >= want.length) aEl.textContent = ''; }, 300); }
    }
    keyFn = (e) => { if (/^[0-9]$/.test(e.key)) { e.preventDefault(); input(e.key); } else if (e.key === 'Backspace') { e.preventDefault(); input('del'); } };
    window.addEventListener('keydown', keyFn);
    next();
    const t0 = performance.now();
    timer = setInterval(() => {
      left = Math.max(0, 60 - (performance.now() - t0) / 1000);
      tm.textContent = `${Math.ceil(left)}びょう`; bar.style.width = `${left / 60 * 100}%`;
      if (left <= 0 || !layer.contains(m)) finish(m);
    }, 200);
  }
  async function finish(m) {
    clearInterval(timer); phase = 'end'; window.removeEventListener('keydown', keyFn);
    if (!layer.contains(m)) return;
    const prev = gpBest[g.id]?.best || 0;
    const msg = h('p', { class: 'body' }, practice ? 'れんしゅう なので、きろくは のこりません。' : 'きろくを おくっています…');
    const st = h('div', { class: 'gp-stat' });
    m.replaceChildren(h('h2', {}, '⏱ おわり！'), h('div', { class: 'gp-count', style: 'font-size:80px;margin:10px 0' }, `${score}もん`), msg, st,
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { closeModal(); openGp(); } }, 'もどる'),
        h('button', { class: 'btn go', 'data-default': '', onclick: () => playGp(g, practice) }, 'もういちど')));
    m._key = null; focusButton(m.querySelector('[data-default]'));
    if (practice) return;
    const r = await classroom.grandprix(book.id, g.id, 'send', score);
    if (r && r.ok) {
      const best = cls?.teacher ? Math.max(prev, score) : r.best;
      gpBest[g.id] = { ...r, best };
      msg.textContent = cls?.teacher ? '先生の ためしなので、きろくには 入りません。' : score > prev && prev > 0 ? `じぶんの きろくを ${score - prev}もん こうしん！` : score >= best ? 'じぶんの いちばんの きろく！' : `じぶんの いちばんは ${best}もん。つぎも がんばろう！`;
      st.replaceChildren(h('div', {}, 'じぶんの きろく', h('em', {}, `${best}もん`)), h('div', {}, `クラスの ごうけい（${r.people}にん）`, h('em', {}, `${r.total}もん`)));
    } else msg.textContent = r && r.code === 'closed' ? 'グランプリの じかんでは ないので、きろくは のこりません。' : 'いまは きろくを おくれませんでした。つながる ばしょで もういちど ためしてね。';
  }
}
// けいさん1分チャレンジを グランプリの 種目に（0.24.0。算数アイランドの /apps/keisan-1min/ を iframe で ひらく）
function playK1m(g, practice) {
  closeModal();
  const mode = g.mode.slice(4);
  const name = String(book?.name || '').slice(0, 12);
  const src = new URL(`../apps/keisan-1min/?hgp=1&mode=${encodeURIComponent(mode)}&id=${encodeURIComponent(g.id)}&name=${encodeURIComponent(name)}&input=key&practice=${practice ? 1 : 0}`, import.meta.url).href;
  const wrap = h('div', { class: 'k1m-wrap' });
  const frame = h('iframe', { class: 'k1m-frame', src, title: 'けいさん 1ぷん チャレンジ', allow: 'autoplay' });
  const back = h('button', { class: 'btn k1m-back', hidden: '', onclick: () => done() }, '✕ もどる'); // アプリが ひらけない ときだけ（5びょう まっても ready が こない）
  const msg = h('div', { class: 'k1m-msg' });
  wrap.append(frame, back, msg); document.body.append(wrap);
  modalOpen = true; // うしろの 島は うごかない
  let ready = false; const guard = setTimeout(() => { if (!ready) back.hidden = false; }, 5000);
  frame.addEventListener('load', () => { try { frame.focus(); } catch { /* なし */ } });
  const onMsg = async (e) => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
    const d = e.data || {};
    if (d.app !== 'keisan1min' || (d.id && d.id !== g.id)) return;
    if (d.type === 'hatenaria:k1m-ready') { ready = true; back.hidden = true; return; }
    if (d.type === 'hatenaria:k1m-close') { done(); return; }
    if (d.type === 'hatenaria:k1m-result') { // もどるは アプリの けっか画面の ボタンで（close が とどく）
      if (practice || d.practice) return;
      const score = Math.max(0, Math.floor(Number(d.score) || 0));
      const r = await classroom.grandprix(book.id, g.id, 'send', score);
      if (r && r.ok) {
        const prev = gpBest[g.id]?.best || 0, best = cls?.teacher ? Math.max(prev, score) : r.best;
        gpBest[g.id] = { ...r, best };
        msg.textContent = cls?.teacher ? '先生の ためしなので、きろくには 入りません。' : `🏆 グランプリに きろくを おくったよ（じぶんの いちばん：${best}てん）`;
      } else msg.textContent = r && r.code === 'closed' ? 'グランプリの じかんでは ないので、きろくは のこりません。' : 'いまは きろくを おくれませんでした。';
      msg.classList.add('on'); setTimeout(() => msg.classList.remove('on'), 5000);
    }
  };
  window.addEventListener('message', onMsg);
  function done() {
    clearTimeout(guard); window.removeEventListener('message', onMsg);
    wrap.remove(); modalOpen = false; openGp();
  }
}
document.getElementById('btn-gp')?.addEventListener('click', openGp);
setInterval(updateGpBtn, 30000);

// ------------------------------------------------------------------ ともだちの しま（v0.21.0）
// 先生が「つかう」に したときだけ。見るだけ（ほぞん・たてる・うごかす は できない）。気もちは すてき！スタンプだけ（数は 出さない）
let visiting = null; // { n, name, stash: { home, player } }
// 0.74.2：その 土地の 日づけで（いままでは 世界時間 → シカゴでは 夕方6時に かわり、夜に 見た 子は つぎの 日の 夕方まで もどらなかった）
const visitDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function snapOf(hm) { const { player: _p, readNotices: _r, decoStock: _d, ...rest } = hm; return JSON.stringify(rest); }
async function uploadIsland() {
  if (!cls || cls.teacher || cls.invalid || PREVIEW) return; // 0.79.0：ともだちの しまを つかわない クラスでも 送る（先生の シートで 島の バックアップに する。ほかの 子には 見えない）
  if (visiting || home?._friend) return; // 0.74.5：ともだちの しまを 見て いる あいだは 送らない（ともだちの しまを じぶんの しまと して 送って しまう）
  // v0.54.0：へや（かぐの ならび）と かざりだなも のせる。シートの 1マスに 入る 大きさ（4万字）まで
  const rm = room || (await store.get(`${book.id}/room`));
  const vroom = rm && Array.isArray(rm.items) ? { items: rm.items, wall: rm.wall, walls: rm.walls, floor: rm.floor, big: !!rm.big, huge: !!rm.huge, wallItems: rm.wallItems || [], pets: (Array.isArray(rm.pets) ? rm.pets : []).map((p) => ({ id: p.id, kind: p.kind, name: p.name })) } : null; // 0.74.1：ペット（なまえは えらぶ 形）も
  const col = ((await store.get(`${book.id}/collection`, [])) || []).map((x) => ({ subject: x.subject, name: x.name, img: x.img, kind: x.kind }));
  const base = { ...JSON.parse(snapOf(home)), look: { hero: profile?.hero || {}, color: tagColor(profile?.color) } }; // v0.32.0：すがたと いろも
  if (vroom && JSON.stringify({ ...base, room: vroom }).length < 40000) base.room = vroom;
  let n = col.length; while (n > 0 && JSON.stringify({ ...base, col: col.slice(0, n) }).length > 40000) n = Math.floor(n * .8);
  if (n) base.col = col.slice(0, n);
  const s = JSON.stringify(base); let hsh = 0; for (let i = 0; i < s.length; i++) hsh = (hsh * 31 + s.charCodeAt(i)) | 0;
  const key = `${s.length}:${hsh}`;
  if ((await store.get(`${book.id}/visitSent`)) === key) return;
  const r = await classroom.visit(book.id, 'put', { snap: JSON.stringify({ ...base, at: new Date().toISOString() }) }); // at：いつの しまか（v0.54.0）
  if (r && r.ok) await store.set(`${book.id}/visitSent`, key);
}
// いつの しまか（v0.54.0）：「12月4日 午後3時の ようす」（1年は「ごご」「じ」）
function visitWhen(at) {
  const d = new Date(at); if (!at || isNaN(d)) return '';
  const g = Number(profile?.grade || book.grade) || 1, hr = d.getHours(), pm = hr >= 12, h12 = hr % 12 || 12;
  return g >= 2 ? `${d.getMonth() + 1}月${d.getDate()}日 ${pm ? '午後' : '午前'}${h12}時の ようす` : `${d.getMonth() + 1}月${d.getDate()}日 ${pm ? 'ごご' : 'ごぜん'}${h12}じの ようす`;
}
async function openFriends() {
  if (modalOpen || visiting) return;
  const used = (await store.get(`${book.id}/visitLog`)) || {};
  const seen = used.day === visitDay() ? used.seen || [] : [];
  const max = cls?.teacher ? 999 : cls?.settings?.visitMax || 5; // 0.74.2：先生は 何けんでも
  openModal((m) => {
    const box = h('div', { class: 'friends' }, h('p', { class: 'body small' }, 'よみこみちゅう…'));
    const left = h('p', { class: 'body small' }, '');
    const stamps = h('p', { class: 'body small' }), feetP = h('p', { class: 'body small' });
    m.append(h('h2', {}, '👫 ともだちの しまへ いく'), h('p', { class: 'body small' }, 'ともだちの しまを 見に いけるよ。見るだけで、ものを うごかしたり とったり できないよ。'), left, box, stamps, feetP,
      h('div', { class: 'row' }, h('button', { class: 'btn', 'data-default': '', onclick: closeModal }, 'とじる')));
    const paintLeft = () => { if (cls?.teacher) { left.textContent = '（先生は 何けんでも 見られます。子どもの 島は 見るだけです）'; return; } left.textContent = `きょう 見に いける しま：あと ${Math.max(0, max - seen.length)}けん（いちど 見た しまは なんかいでも いけるよ）`; };
    paintLeft();
    classroom.visit(book.id, 'list').then((r) => {
      if (!layer.contains(m)) return;
      // 0.74.2：先生には ボタンを いつも 出し、つかえるか どうかは 先生用コードの こたえで きめる（ホームに のこった 設定に たよらない）
      const T = !!cls?.teacher;
      if (!r || !r.ok) { box.replaceChildren(h('p', { class: 'body', style: 'grid-column:1/-1' }, r?.code === 'off' ? (T ? `${kanjiClass(cls.className) || 'この クラス'}の 先生用コードでは「ともだちの しま」が「つかわない」に なって います。（先生用ページの クラスの 設定）` : 'いまは ともだちの しまへ いけないよ。')
        : T ? `先生用コードから こたえが ありませんでした（${r?.code || r?.message || 'じかんぎれ・つながらない'}）。すこし まって もういちど ためしてください。` : 'いまは つながらないよ。あとで もういちど ためしてね。')); return; }
      if (!r.list.length) { box.replaceChildren(h('p', { class: 'body', style: 'grid-column:1/-1' }, T ? 'まだ 見に いける 子どもの 島が ありません。子どもが「つかう」に なった あとで ホームを ひらくと、その 子の 島が ここに 出ます。' : 'まだ 見に いける しまが ないよ。')); }
      else box.replaceChildren(...r.list.map((f) => {
        const name = f.handle ? `${f.handle}さん` : `${f.n}ばんさん`, was = seen.includes(f.n);
        return h('button', { class: 'btn' + (was ? ' seen' : ''), 'data-friend': f.n, disabled: !was && seen.length >= max, onclick: () => startVisit(f.n, name) }, `🏝 ${name}`);
      }));
      const from = [...new Set((r.stamps || []).map((s) => s.from))];
      stamps.textContent = from.length ? `🌟 さいきん「すてき！」を くれた ともだち：${from.map((x) => x + 'さん').join('、')}` : '';
      // v0.54.1：あしあと（さいきん 見に きて くれた ともだち。数は 出さない。先生用コード 2.33.5 から）
      const feet = [...new Set((r.feet || []).map((f) => f.from))];
      feetP.textContent = feet.length ? `👣 さいきん しまを 見に きて くれた ともだち：${feet.map((x) => x + 'さん').join('、')}` : ''; // だれも こない ときは 何も 出さない（さびしく させない）
    });
  });
}
// 0.74.5：【至急】ともだちの ボタンを 2回 おす・2人 つづけて おすと、2回めが「ともだちの しま」を じぶんの しまと して しまい、かえる ときに じぶんの しまへ 上書きして いた。
// → いちどに 1つだけ。ともだちの しまには しるし（_friend）を つけ、しるしの ある しまは ぜったいに 保存・送信しない
let visitBusy = false;
async function startVisit(n, name) {
  if (visiting || visitBusy) return;
  visitBusy = true;
  try { await startVisit0(n, name); } finally { visitBusy = false; }
}
async function startVisit0(n, name) {
  const r = await classroom.visit(book.id, 'get', { who: n });
  if (visiting) return;
  if (!r || !r.ok || !r.snap) { message('ともだちの しま', 'いまは 見に いけないよ。あとで もういちど ためしてね。'); return; }
  let snap; try { snap = JSON.parse(r.snap); } catch { message('ともだちの しま', 'しまを よみこめなかったよ。'); return; }
  if (!snap?.map?.land || !Array.isArray(snap.objects)) return;
  closeModal();
  const used = (await store.get(`${book.id}/visitLog`)) || {};
  const seen = used.day === visitDay() ? used.seen || [] : [];
  if (!seen.includes(n)) seen.push(n);
  await store.set(`${book.id}/visitLog`, { day: visitDay(), seen });
  if (editMode) return;
  if (scene === 'room') exitRoom();
  await saveHome();
  visiting = { n, name, stash: { home, room, player: { x: player.x, y: player.y, dir: player.dir } }, col: Array.isArray(snap.col) ? snap.col : null, hasRoom: !!snap.room };
  const look = snap.look || null, at = snap.at || '';
  if (snap.room && Array.isArray(snap.room.items)) { room = { storage: {}, ...snap.room }; room.walls = room.walls || ['stripe', 'flower']; applyRoomSize(); loadRoomImages(); }
  delete snap.look; delete snap.room; delete snap.col; delete snap.at;
  delete snap.rev; delete snap._friend;
  home = { ...DEFAULT_HOME(), ...snap, player: { x: 7, y: 8, dir: 'up' }, _friend: true };
  migrateHome(home); refreshLand();
  const b = home.objects.find((o) => o.type === 'balloon');
  if (b) Object.assign(player, { x: b.x, y: b.y + OBJECT_TYPES.balloon.h, dir: 'down' }); else Object.assign(player, home.player);
  player.fx = player.x; player.fy = player.y; pathQueue = [];
  const when = visitWhen(at);
  document.getElementById('visitname').replaceChildren(`👫 ${name}の しま`, ...(when ? [h('small', {}, when)] : []));
  const sb = document.getElementById('v-stamp'); const st = (await store.get(`${book.id}/stampLog`)) || {};
  sb.disabled = st.day === visitDay() && (st.to || []).includes(n); sb.textContent = sb.disabled ? '🌟 おくったよ' : '🌟 すてき！';
  document.body.classList.add('visiting');
  // v0.32.0：ともだちは 家の まえに いる（すがたと いろは ともだちの しまの データから）
  const hs = home.objects.find((o) => o.type === 'house');
  friendHero = { parts: null, x: hs ? hs.x + Math.floor(OBJECT_TYPES.house.w / 2) : 7, y: hs ? hs.y + OBJECT_TYPES.house.h : 6, name, color: look?.color || 'sky' };
  createHero(look?.hero || {}).then((hp) => { if (friendHero) friendHero.parts = hp; }).catch(() => {});
  note(`${name}の しまに ついたよ！ 見るだけ だよ`);
}
// ------------------------------------------------------------------ きねん しゃしん（v0.56.0）
// ともだちの しまで、ともだちの となりに ならんで とる。じぶんの「アルバム」に のこる（さいだい 40まい。数は くらべない）
const ALBUM_MAX = 40;
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
async function takePhoto() {
  if (!visiting || !friendHero || scene !== 'island' || modalOpen) return;
  const f = friendHero;
  // 0.74.3：どこでも 2ショット。ともだちが じぶんの となりに 来て くれる（となりが ふさがって いる ときだけ、いままでどおり 家の まえで）
  let spot = [player.x, player.y];
  if (!(Math.abs(f.x - player.x) + Math.abs(f.y - player.y) === 1)) {
    const near = [[player.x + 1, player.y], [player.x - 1, player.y], [player.x, player.y + 1], [player.x, player.y - 1]].find(([x, y]) => walkable(x, y));
    if (near) { f.x = near[0]; f.y = near[1]; }
    else spot = [[f.x + 1, f.y], [f.x - 1, f.y], [f.x, f.y + 1]].find(([x, y]) => walkable(x, y)) || [player.x, player.y];
  }
  pathQueue = []; Object.assign(player, { x: spot[0], y: spot[1], fx: spot[0], fy: spot[1], dir: 'down', moving: false });
  photoMode = true; await nextFrame();
  const dpr = canvas.width / window.innerWidth, [cx, cy] = camera();
  const mx = ((f.x + spot[0]) / 2 + .5) * T - cx, footY = (Math.max(f.y, spot[1]) + .92) * T - cy;
  const w = T * 4.2, hh = T * 3.1, x0 = mx - w / 2, y0 = footY + T * .55 - hh;
  const out = document.createElement('canvas'); out.width = 480; out.height = 420;
  const o = out.getContext('2d');
  o.fillStyle = '#fffdf6'; o.fillRect(0, 0, 480, 420);
  o.drawImage(canvas, x0 * dpr, y0 * dpr, w * dpr, hh * dpr, 20, 20, 440, 440 * hh / w);
  o.fillStyle = '#5a4630'; o.font = 'bold 22px "Hiragino Maru Gothic ProN","BIZ UDPGothic",sans-serif'; o.textAlign = 'center'; o.textBaseline = 'middle';
  const d = new Date(), when = `${d.getMonth() + 1}月${d.getDate()}日`;
  o.fillText(`${f.name}の しまで　${when}`, 240, 20 + 440 * hh / w + (420 - 20 - 440 * hh / w) / 2);
  photoMode = false;
  const img = out.toDataURL('image/jpeg', .82);
  let dropped = false;
  await store.update(`${book.id}/album`, (a) => {
    const list = [{ at: d.toISOString(), friend: f.name, img }, ...(Array.isArray(a) ? a : [])];
    if (list.length > ALBUM_MAX) { dropped = true; list.length = ALBUM_MAX; }
    return list;
  }, { fallback: [] });
  const fl = h('div', { class: 'flash' }); document.body.append(fl); setTimeout(() => fl.remove(), 600);
  openModal((m) => {
    m.className = 'modal build photo';
    m.append(h('h2', {}, '📷 パシャッ！'), h('img', { class: 'photo-big', src: img, alt: `${f.name}と とった しゃしん` }),
      h('p', { class: 'body small' }, 'じぶんの いえの「アルバム」に はいったよ。' + (dropped ? `\n${ALBUM_MAX}まいを こえたので、いちばん ふるい しゃしんは きえたよ。` : '')),
      h('div', { class: 'row end' }, h('button', { class: 'btn go', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'OK')));
  });
}
async function openAlbum() {
  const list = (await store.get(`${book.id}/album`, [])) || [];
  openModal((m) => {
    m.className = 'modal build album';
    m.append(h('h2', {}, '📷 アルバム'));
    if (!list.length) m.append(h('p', { class: 'body' }, 'まだ しゃしんが ないよ。\nともだちの しまで「📷 しゃしん」を おして、きねん しゃしんを とってみよう。'));
    else m.append(h('div', { class: 'album-grid', 'data-scroll': '1' }, ...list.map((p, i) => h('button', { class: 'album-item', 'data-photo': String(i), onclick: () => openPhoto(list, i) },
      h('img', { src: p.img, alt: `${p.friend}と とった しゃしん` })))));
    m.append(h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'とじる')));
  });
}
function openPhoto(list, i) {
  const p = list[i];
  openModal((m) => {
    m.className = 'modal build photo';
    m.append(h('img', { class: 'photo-big', src: p.img, alt: '' }),
      h('div', { class: 'row end' },
        h('button', { class: 'btn', 'data-act': 'del', onclick: () => {
          openModal((q) => {
            q.append(h('h2', {}, 'この しゃしんを けす？'), h('p', { class: 'body' }, 'けすと もとに もどせないよ。'),
              h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-default': '', onclick: () => openPhoto(list, i) }, 'やめる'),
                h('button', { class: 'btn warn', 'data-act': 'yes', onclick: async () => {
                  await store.update(`${book.id}/album`, (a) => (Array.isArray(a) ? a.filter((x) => x.at !== p.at || x.img !== p.img) : []), { fallback: [] });
                  openAlbum();
                } }, 'けす')));
          });
        } }, '🗑 けす'),
        h('button', { class: 'btn go', 'data-act': 'back', 'data-default': '', onclick: openAlbum }, 'もどる')));
  });
}
document.getElementById('v-photo')?.addEventListener('click', takePhoto);

function endVisit() {
  if (!visiting) return;
  if (scene === 'room') { scene = 'island'; document.body.classList.remove('in-room'); leaveClassState(); }
  room = visiting.stash.room; if (room) { applyRoomSize(); loadRoomImages(); }
  home = visiting.stash.home; refreshLand();
  if (home?._friend) { visiting = null; friendHero = null; location.reload(); return; } // まんいち：しまって いた ものが ともだちの しまなら、保存せずに 読みなおす
  Object.assign(player, visiting.stash.player); player.fx = player.x; player.fy = player.y; pathQueue = [];
  visiting = null; friendHero = null; document.body.classList.remove('visiting'); renderHud();
}
document.getElementById('v-home')?.addEventListener('click', endVisit);
document.getElementById('v-stamp')?.addEventListener('click', async (e) => {
  const b = e.currentTarget; if (!visiting || b.disabled) return;
  b.disabled = true; const n = visiting.n;
  const r = await classroom.visit(book.id, 'stamp', { who: n });
  if (r && r.ok) {
    const st = (await store.get(`${book.id}/stampLog`)) || {};
    const to = st.day === visitDay() ? st.to || [] : []; to.push(n);
    await store.set(`${book.id}/stampLog`, { day: visitDay(), to });
    b.textContent = '🌟 おくったよ'; note(`${visiting?.name || 'ともだち'}に「すてき！」を おくったよ`);
  } else { b.disabled = false; note('いまは おくれなかったよ'); }
});

// ------------------------------------------------------------------ 先生：クラスの きりかえ（v0.19.0）
// 先生の 島は 1つ。きりかえて かわるのは クラスの ぶぶん（イベントひろば・宿題・おしらせ・時間割・ひらいている 島と 学年）だけ
const kanjiClass = (s) => String(s || '').replace(/(\d+)\s*(?:ねん|年)\s*(\d+)\s*(?:くみ|組)/, '$1年$2組');
function openTeacherClasses() {
  if (!cls?.teacher || modalOpen) return;
  const list = cls.teachClasses || [];
  openModal((m) => {
    m.append(h('h2', {}, '👩‍🏫 どの クラスの 島を 見ますか'),
      h('p', { class: 'body small' }, '島の 建物・広さ・へや・コインは どの クラスでも 同じです。かわるのは イベントひろば・宿題・おしらせ・時間割・学年です。'));
    if (list.length < 2) m.append(h('p', { class: 'body small' }, '先生用ページで クラスを ふやしてから、もういちど「先生として ホームへ」を おすと、ここで えらべるように なります。'));
    const row = h('div', { class: 'col' });
    for (const x of list) {
      const cur = x.code === cls.code;
      row.append(h('button', { class: 'btn' + (cur ? ' primary' : ''), 'data-tclass': x.code, ...(cur ? { 'data-default': '' } : {}), onclick: () => switchTeacherClass(x) }, (cur ? '✅ ' : '') + (kanjiClass(x.className) || x.code)));
    }
    // v0.22.0：いま えらんでいる クラスの 先生用ページを ひらく
    const page = cls.teachPage ? `${cls.teachPage}${cls.teachPage.includes('?') ? '&' : '?'}c=${encodeURIComponent(cls.code)}` : '';
    m.append(row, page
      ? h('p', { class: 'body small' }, 'この クラスの 先生用ページ（宿題・イベント・グランプリ などの 設定）を べつの タブで ひらきます。')
      : h('p', { class: 'body small' }, '先生用ページで「🏝 先生として ホームへ」を もういちど おすと、ここから 先生用ページを ひらけるように なります。'),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: closeModal }, 'とじる'),
      ...(page ? [h('button', { class: 'btn sky', 'data-act': 'teachpage', onclick: () => { window.open(page, '_blank', 'noopener'); closeModal(); } }, '👩‍🏫 先生用ページを ひらく')] : [])));
  });
}
async function switchTeacherClass(x) {
  if (x.code === cls.code) { closeModal(); return; }
  await classroom.setTeacher(book.id, { ...x, url: cls.url, classes: cls.teachClasses });
  if (x.grade) await books.setGrade(book.id, x.grade);
  closeModal(); location.reload();
}
document.getElementById('who')?.addEventListener('click', openTeacherClasses);

// ------------------------------------------------------------------ ガチャ「ふしぎの たまご」（v0.18.0）
const TICKET = 'gacha-ticket';
const gDay = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const tickets = () => wallet?.materials?.[TICKET] || 0;
async function addWallet(fn) { wallet = await store.update(`${book.id}/wallet`, (w) => { w = w && typeof w === 'object' ? w : { coin: 0, materials: {} }; w.materials = w.materials || {}; fn(w); return w; }, { fallback: { coin: 0, materials: {} } }); }
// きょう 島で 学習した／しゅくだいを おえた → ガチャけん（それぞれ 1日 1まい）。ホームを ひらくたびに たしかめる
async function grantDailyTickets() {
  const today = gDay(); let studied = false;
  for (const k of await store.list(`${book.id}/learning/`)) {
    const L = await store.get(k); if (L && Array.isArray(L.sessions) && L.sessions.some((x) => { const d = new Date(x.at); return !isNaN(d) && gDay(d) === today; })) { studied = true; break; }
  }
  const hwDoneNow = homeworks().filter(hwDone).map((hw) => hw.id);
  const hwToday = homeworks().some((hw) => (dueDiff(hw.due) ?? -1) >= 0 && (!hw.start || (dueDiff(hw.start) ?? 0) <= 0));
  let got = []; let add = 0;
  await store.update(`${book.id}/gachaDaily`, (g) => {
    g = g && g.day === today ? g : { day: today, study: false, hw: false, hwSeen: g?.hwSeen || [] };
    if (studied && !g.study) { g.study = true; add += GACHA.daily.study; got.push('しまで がくしゅう'); }
    // しゅくだいが ない日は、ログインボーナスで 1まい（2026-11-20）
    if (!hwToday && !g.hw) { g.hw = true; add += GACHA.daily.homework; got.push('きょうの ログイン'); }
    const fresh = hwDoneNow.filter((id) => !g.hwSeen.includes(id));
    if (fresh.length) { g.hwSeen = [...g.hwSeen, ...fresh].slice(-200); if (!g.hw) { g.hw = true; add += GACHA.daily.homework; got.push('しゅくだいを おえた'); } }
    return g;
  }, { fallback: null });
  if (add) { await addWallet((w) => { w.materials[TICKET] = (w.materials[TICKET] || 0) + add; }); renderHud(); }
  return got;
}
// 0.41.0：あそびけん（かんさつラボの あそび）。まいにち 1まい ＋ しまで ☆・★を とると 1まい（1日 3まいまで）。もてるのは 20まいまで
const PLAY_TICKET = 'play-ticket', PLAY_STAR_DAY = 3, PLAY_MAX = 20;
async function starTotal() {
  let n = 0;
  for (const k of await store.list(`${book.id}/progress/`)) { const m = await store.get(k); if (m && typeof m === 'object') for (const u of Object.values(m)) n += Math.max(0, Math.min(2, Number(u?.star) || 0)); }
  return n;
}
async function grantPlayTickets() {
  const today = gDay(), total = await starTotal(); let add = 0; const why = [];
  await store.update(`${book.id}/playDaily`, (g) => {
    const first = !g;
    g = g || { day: '', starBase: total, starGot: 0 };
    if (g.day !== today) { g.day = today; g.starGot = 0; add += 1; why.push('きょうの ログイン'); }
    const fresh = first ? 0 : Math.max(0, total - g.starBase), give = Math.min(fresh, PLAY_STAR_DAY - g.starGot);
    if (give > 0) { add += give; g.starGot += give; why.push(`☆ ${give}こ`); }
    g.starBase = total;
    return g;
  }, { fallback: null });
  const have = wallet?.materials?.[PLAY_TICKET] || 0; add = Math.max(0, Math.min(add, PLAY_MAX - have));
  if (add) await addWallet((w) => { w.materials[PLAY_TICKET] = (w.materials[PLAY_TICKET] || 0) + add; });
  return { n: add, why };
}
async function spendPlayTicket() {
  let ok = false;
  await addWallet((w) => { const t = w.materials[PLAY_TICKET] || 0; if (t > 0) { w.materials[PLAY_TICKET] = t - 1; ok = true; } });
  return ok;
}
const gachaOwned = (it) => it.kind === 'outfit' ? wardrobe.owned.includes(`outfit:${it.id}`)
  : it.kind === 'furniture' ? (gachaLog.got || []).includes(`furniture:${it.id}`) : false;
let gachaLog = { pulls: 0, got: [] };
function gachaName(it) {
  if (it.kind === 'outfit') return `👕 ${OUTFITS[it.id]?.name}`;
  if (it.kind === 'accessory') return `🎀 ${ACCESSORIES[it.id]?.name}`;
  if (it.kind === 'furniture') return `🛋️ ${FURNITURE[it.id]?.name}`;
  if (it.kind === 'material') return `${MATERIALS[it.id]?.icon || ''} ${MATERIALS[it.id]?.name} ×${it.count}`;
  return `🪙 ${it.coin}`;
}
function rollGacha() {
  let r = Math.random() * 100, rank = GACHA.ranks[GACHA.ranks.length - 1];
  for (const x of GACHA.ranks) { if (r < x.rate) { rank = x; break; } r -= x.rate; }
  const pool = GACHA.pool[rank.id];
  let it = { ...pool[Math.floor(Math.random() * pool.length)] };
  if (it.kind === 'shop') { // 店の アクセサリーで まだ もっていない もの（なければ コイン）
    const cand = Object.keys(ACCESSORIES).filter((id) => !ownsPart('accessory', id) && partVisible('accessory', id) && !WARDROBE_SEASON[`accessory:${id}`]);
    it = cand.length ? { kind: 'accessory', id: cand[Math.floor(Math.random() * cand.length)] } : { kind: 'coin', min: 20, max: 50 };
  }
  if (it.kind === 'coin') it = { kind: 'coin', coin: Math.round((it.min + Math.random() * (it.max - it.min)) / 5) * 5 };
  return { rank, it };
}
async function pullGacha() {
  if (tickets() < 1) return null;
  const { rank, it } = rollGacha();
  const dup = gachaOwned(it);
  await addWallet((w) => {
    w.materials[TICKET] = Math.max(0, (w.materials[TICKET] || 0) - 1);
    if (dup) w.coin = (w.coin || 0) + (rank.dup || 0);
    else if (it.kind === 'coin') w.coin = (w.coin || 0) + it.coin;
    else if (it.kind === 'material') w.materials[it.id] = (w.materials[it.id] || 0) + it.count;
  });
  if (!dup && (it.kind === 'outfit' || it.kind === 'accessory')) await grantParts([`${it.kind}:${it.id}`]);
  if (!dup && it.kind === 'furniture') { if (!room) await loadRoom(); room.storage[it.id] = (room.storage[it.id] || 0) + 1; await saveRoom(); }
  gachaLog = await store.update(`${book.id}/gacha`, (g) => {
    g = g || { pulls: 0, got: [] }; g.pulls++;
    if (it.kind !== 'coin' && it.kind !== 'material' && !g.got.includes(`${it.kind}:${it.id}`)) g.got.push(`${it.kind}:${it.id}`);
    return g;
  }, { fallback: { pulls: 0, got: [] } });
  renderHud();
  return { rank, it, dup };
}
async function grantParts(keys) {
  wardrobe = await store.update(`${book.id}/wardrobe`, (w) => { const o = Array.isArray(w?.owned) ? w.owned : []; return { ...(w || {}), owned: [...o, ...keys.filter((k) => !o.includes(k))] }; }, { fallback: { owned: [] } });
}
const gachaImg = (n) => new URL(`../assets/gacha/${n}.webp?v=${HOME_VERSION}`, import.meta.url).href;
async function openGacha(view) {
  gachaLog = (await store.get(`${book.id}/gacha`)) || { pulls: 0, got: [] };
  wallet = await store.get(`${book.id}/wallet`, { coin: 0, materials: {} }); renderHud();
  const got = await grantDailyTickets();
  openModal((m) => {
    m.className = 'modal build gacha';
    m.append(h('h2', {}, '🥚 ふしぎの たまごや'));
    if (view === 'dex') {
      m.append(h('p', { class: 'body small' }, 'でる ものと でる わりあい（100かい ひくと だいたい この かず）'));
      for (const r of GACHA.ranks) {
        const list = r.id === 'normal' ? ['🪙 20〜50', `${MATERIALS['fushigi-kakera'].icon} ${MATERIALS['fushigi-kakera'].name}`, '🎀 おみせの アクセサリー（もっていない もの）']
          : GACHA.pool[r.id].map((it) => (gachaOwned(it) ? '✅ ' : '❔ ') + gachaName(it));
        m.append(h('div', { class: 'gx-rank gx-' + r.id }, h('b', {}, `${r.name}　${r.rate}%`), h('div', { class: 'small gx-items' }, ...list.map((x) => h('span', {}, x))),
          r.dup ? h('div', { class: 'small' }, `もっている ものが でたら 🪙${r.dup} に かわるよ`) : ''));
      }
      m.append(h('div', { class: 'row end' }, h('button', { class: 'btn', onclick: () => openGacha() }, 'もどる'), h('button', { class: 'btn', 'data-default': '', onclick: closeModal }, 'とじる')));
      return;
    }
    const egg = h('div', { class: 'gx-stage' }, h('img', { class: 'gx-egg idle', src: gachaImg('egg_normal'), alt: '' }));
    m.append(egg,
      h('p', { class: 'body' }, h('img', { class: 'micon', src: MATERIALS[TICKET].img, alt: '' }), ` ガチャけん ${tickets()}まい`),
      got.length ? h('p', { class: 'body small' }, `きょうの ごほうび：${got.join('・')}で ガチャけんを もらったよ！`) : '',
      h('p', { class: 'body small' }, 'ガチャけんは、しまで がくしゅうした日と、しゅくだいを おえた日（しゅくだいが ない日は ログインで）に 1まいずつ もらえるよ。しまの たからばこから でることも あるよ。'),
      h('div', { class: 'row end' },
        h('button', { class: 'btn', 'data-act': 'dex', onclick: () => openGacha('dex') }, '📖 ずかん'),
        h('button', { class: 'btn', 'data-act': 'pull', 'data-default': '', disabled: tickets() < 1 ? '' : null, onclick: (e) => playGacha(m, e.currentTarget) }, '🥚 ひく'),
        h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'とじる')));
  });
}
async function playGacha(m, btn) {
  m.querySelectorAll('button').forEach((b) => { b.disabled = true; });
  const res = await pullGacha(); if (!res) return openGacha();
  const stage = m.querySelector('.gx-stage'), egg = stage.querySelector('.gx-egg');
  const eggName = `egg_${res.rank.id}`;
  egg.src = gachaImg(eggName); egg.className = 'gx-egg shake';
  await new Promise((r) => setTimeout(r, res.rank.id === 'normal' ? 900 : 1500));
  if (res.rank.id !== 'normal') stage.prepend(h('img', { class: 'gx-fx rays', src: gachaImg('fx_rays'), alt: '' }));
  stage.prepend(h('img', { class: 'gx-fx sparkle', src: gachaImg('fx_sparkle'), alt: '' }));
  egg.src = gachaImg(eggName + '_open'); egg.className = 'gx-egg open';
  await new Promise((r) => setTimeout(r, 700));
  const prize = res.dup ? `${gachaName(res.it)}\n（もう もっているので 🪙${res.rank.dup} に かわったよ）` : gachaName(res.it);
  const where = res.dup ? '' : res.it.kind === 'furniture' ? '\n「しまってある かぐ」に とどいたよ。' : (res.it.kind === 'outfit' || res.it.kind === 'accessory') ? '\nきせかえやで きられるよ。' : '';
  stage.after(h('div', { class: 'gx-prize gx-' + res.rank.id }, h('div', { class: 'small' }, res.rank.name), h('div', { class: 'gx-pname' }, prize + where)));
  m.querySelectorAll('button').forEach((b) => { b.disabled = false; });
  const pull = m.querySelector('[data-act=pull]'); pull.textContent = tickets() > 0 ? `🥚 もういちど（のこり ${tickets()}）` : '🥚 ひく'; pull.disabled = tickets() < 1;
  pull.onclick = () => openGacha().then(() => { const b = document.querySelector('.gacha [data-act=pull]'); if (b && !b.disabled) b.click(); });
  m.querySelector('.body').textContent = '';
}

// ------------------------------------------------------------------ 操作
function bindControls() {
  const keyDir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
  const down = new Set();
  window.addEventListener('keydown', (e) => {
    if (document.querySelector('.gi-picker')) return; // 冒険の書の画面が自分で受け取る
    if (modalOpen) { heldDir = null; down.clear(); modalKey(e); return; }
    if (editMode) { heldDir = null; editKey(e); return; }
    if (roomEdit) { heldDir = null; roomEditKey(e); return; }
    if (keyDir[e.key]) {
      e.preventDefault(); down.add(e.key); heldDir = keyDir[e.key];
      if (!player.moving && !e.repeat) { pathQueue = []; pendingInteract = null; tryStep(heldDir); } // 短く押しても1マス進む
    }
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); doCheck(); }
  });
  window.addEventListener('keyup', (e) => {
    down.delete(e.key);
    const last = [...down].pop();
    heldDir = last ? keyDir[last] : null;
  });
  // 十字ボタン（長押しで歩き続ける）
  document.querySelectorAll('[data-dir]').forEach((b) => {
    const start = (e) => {
      e.preventDefault();
      const ek = { key: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[b.dataset.dir], preventDefault() {} };
      if (editMode) { editKey(ek); return; }
      if (roomEdit) { roomEditKey(ek); return; }
      heldDir = b.dataset.dir; b.setPointerCapture?.(e.pointerId);
      if (!player.moving) { pathQueue = []; pendingInteract = null; tryStep(heldDir); } // 短くタップしても1マス進む
    };
    const stop = () => { if (heldDir === b.dataset.dir) heldDir = null; };
    b.addEventListener('pointerdown', start);
    b.addEventListener('pointerup', stop); b.addEventListener('pointercancel', stop); b.addEventListener('lostpointercapture', stop);
  });
  document.getElementById('check').addEventListener('click', () => (editMode ? editKey({ key: 'Enter', preventDefault() {} }) : roomEdit ? roomEditKey({ key: 'Enter', preventDefault() {} }) : doCheck()));
  document.getElementById('btn-build').addEventListener('click', openIslandMenu);
  document.getElementById('editdone').addEventListener('click', () => (roomEdit ? endRoomEdit() : endEdit()));
  document.getElementById('btn-room').addEventListener('click', openRoomMenu);
  document.getElementById('editrot').addEventListener('click', rotateHeld);
  document.getElementById('btn-out').addEventListener('click', exitRoom);
  document.getElementById('btn-balloon').addEventListener('click', openIslands);
  document.getElementById('btn-zoom').addEventListener('click', () => { zoomed = !zoomed; document.body.classList.toggle('zoomed', zoomed); resize(); });
  document.getElementById('btn-settings').addEventListener('click', openSettings);
  document.getElementById('btn-help')?.addEventListener('click', openHelp);
  // 地面や建物をタップ
  canvas.addEventListener('pointerdown', (e) => {
    if (modalOpen) return;
    if (scene === 'room') { roomTap(e); return; }
    const [cx, cy] = camera();
    const tx = Math.floor((e.clientX + cx) / T), ty = Math.floor((e.clientY + cy) / T);
    if (editMode) { editTap(tx, ty); return; }
    if (isGate(tx, ty)) { // もんの まえ（まんなかに モニュメントが あるときは もんの よこ）へ あるく
      const g = gateTile(), cand = [[g[0], g[1] + 1], [g[0] - 1, g[1]], [g[0] + 1, g[1]]].filter(([x, y]) => walkable(x, y) || (x === player.x && y === player.y));
      let best = null; for (const [x, y] of cand) { const p = x === player.x && y === player.y ? [] : findPath(player.x, player.y, x, y); if (p && (!best || p.length < best.length)) best = p; }
      pathQueue = best || []; pendingInteract = GATE; return; }
    const nn = npcAt(tx, ty);
    if (nn) { // 0.73.0：なかまの となりへ 行って はなす
      let best = null;
      for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) { const x = tx + dx, y = ty + dy; if (!(walkable(x, y) || (x === player.x && y === player.y))) continue; const p = x === player.x && y === player.y ? [] : findPath(player.x, player.y, x, y); if (p && (!best || p.length < best.length)) best = p; }
      if (best) { pathQueue = best; pendingInteract = { npc: nn, type: '_npc' }; nn.hold = performance.now() + 4000; }
      return;
    }
    let o = objectAt(tx, ty);
    if (o && OBJECT_TYPES[o.type].ground) o = null; // ひろばは 地面と同じ
    if (o && OBJECT_TYPES[o.type].deco) return; // 飾りをタップしても動かない
    if (o) {
      const f = frontOf(o);
      if (f) { pathQueue = f.p; pendingInteract = o; }
      return;
    }
    if (walkable(tx, ty)) { pathQueue = findPath(player.x, player.y, tx, ty) || []; pendingInteract = null; }
  });
  layer.addEventListener('pointerdown', (e) => { if (e.target === layer && !layer.querySelector('.lift')) closeModal(); });
}
function doCheck() {
  if (modalOpen || player.moving) return;
  const o = facingObject();
  if (o) (scene === 'room' ? roomInteract(o) : interact(o));
}

async function loadHero() {
  try { heroParts = await createHero(profile?.hero || {}); } catch { heroParts = null; }
}
let profile = null;
// エラーの きろく（⚙ に 出す。ためしに あそんだ ときの 不具合を 見つけるため）
const errLog = [];
const logErr = (m) => { errLog.push(String(m).slice(0, 200)); if (errLog.length > 10) errLog.shift(); };
window.addEventListener('error', (e) => logErr(`${e.message} @${(e.filename || '').split('/').pop()}:${e.lineno}`));
window.addEventListener('unhandledrejection', (e) => logErr(`${e.reason?.message || e.reason} ${(e.reason?.stack || '').split('\n')[1] || ''}`));
let settings = null; // 冒険の書の共通設定（ふりがな・読み上げ）
function heroGender() { return profile?.hero?.gender === 'girl' ? 'girl' : 'boy'; }

// ------------------------------------------------------------------ タイトル画面
// ブラウザを開いて最初の1回だけ出す（島から戻ったときや、同じタブで開き直したときは出さない）
const LOGO_SRC = 'assets/home/logo.webp?v=0.80.1';
function titleShownThisSession() { try { return sessionStorage.getItem('hatenaria-title') === '1'; } catch { return false; } }
function markTitleShown() { try { sessionStorage.setItem('hatenaria-title', '1'); } catch { /* 使えなくても動く */ } }
const openGuide = () => { location.href = new URL('./asobikata.html', import.meta.url).href; };
function showTitle(curBook) {
  return new Promise((resolve) => {
    const wrap = h('div', { class: 'tscreen', role: 'dialog', 'aria-label': 'ハテナリア' });
    const logo = h('img', { class: 'logo', src: LOGO_SRC, alt: 'ハテナリア', draggable: 'false' });
    const who = h('div', { class: 'who' }, curBook ? `📖 ${curBook.name} の ぼうけんの しょ` : '');
    const go = h('button', { class: 'go' }, 'はじめる');
    const sw = h('button', { class: 'sw' }, curBook ? 'ぼうけんの しょを かえる・つくる' : 'ぼうけんの しょを つくる');
    const guide = h('button', { class: 'sw guide' }, '📘 あそびかた'); // 0.25.0：こどもよう あそびかた
    const btns = curBook ? [go, sw, guide] : [go, guide];
    const pen = h('img', { class: 'tpen', src: 'assets/home/manapen_title.webp?v=0.80.1', alt: '', draggable: 'false' }); // 0.80.1：まなペン
    wrap.append(h('div', { class: 'tlogo' }, pen, logo), who, h('div', { class: 'tbtns' }, ...btns));
    document.body.append(wrap);
    let idx = 0, keyMode = false, done = false;
    const paint = () => btns.forEach((b, i) => b.classList.toggle('kfocus', keyMode && i === idx));
    const finish = (choice) => {
      if (done) return; done = true;
      document.removeEventListener('keydown', onKey, true);
      markTitleShown(); wrap.remove(); resolve(choice);
    };
    const onKey = (e) => {
      const k = e.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) {
        e.preventDefault(); e.stopPropagation();
        if (!keyMode) keyMode = true; else idx = (idx + (k === 'ArrowUp' || k === 'ArrowLeft' ? -1 : 1) + btns.length) % btns.length;
        paint(); btns[idx].focus({ preventScroll: true }); return;
      }
      if ((k === 'Enter' || k === ' ') && !e.repeat) {
        e.preventDefault(); e.stopPropagation();
        if (btns[idx] === guide) { openGuide(); return; }
        finish(btns[idx] === go ? 'start' : 'switch');
      }
    };
    document.addEventListener('keydown', onKey, true);
    wrap.addEventListener('pointerdown', () => { keyMode = false; paint(); }, true);
    go.addEventListener('click', () => finish('start'));
    sw.addEventListener('click', () => finish('switch'));
    guide.addEventListener('click', openGuide);
    go.focus({ preventScroll: true });
    // 最初から Enter だけで はじめられるよう、「はじめる」を選んだ状態にしておく（2-8）
    keyMode = true; paint();
  });
}

// ------------------------------------------------------------------ 起動
async function start() {
  store.requestPersist();
  book = await books.getCurrent();
  // 先生用ページの「先生として ホームへ」（v0.18.0）：先生の 冒険の書を つかう（なければ つくる）
  const tl = classroom.readTeacherLink();
  if (tl) {
    classroom.clearTeacherLink();
    let tb = null;
    for (const b of await books.listBooks()) { const c = await store.get(`${b.id}/class`); if (c?.teacher) { tb = b; break; } }
    if (!tb) { try { tb = await books.createBook('せんせい', tl.grade || 3); } catch { tb = null; } }
    if (tb) {
      await classroom.setTeacher(tb.id, tl);
      if (tl.grade) await books.setGrade(tb.id, tl.grade);
      await books.setCurrent(tb.id); book = await books.getCurrent(); markTitleShown();
    } else alert('ぼうけんの しょが いっぱい（3さつ）なので、先生の ぼうけんの しょを つくれませんでした。1さつ けしてから もういちど ためしてください。');
  }
  const returning = book && await store.get(`${book.id}/homeTrip`);
  if (!returning && !titleShownThisSession()) {
    const choice = await showTitle(book);
    if (choice === 'switch') book = await showPicker({ mode: 'manage' });
  } else markTitleShown();
  if (!book) book = await showPicker({ mode: 'manage' });
  home = await store.get(`${book.id}/home`);
  if (!home) { home = DEFAULT_HOME(); await store.set(`${book.id}/home`, home); }
  else if (migrateHome(home)) await store.set(`${book.id}/home`, home);
  refreshLand();
  wallet = await store.get(`${book.id}/wallet`, { coin: 0, materials: {} });
  profile = await store.get(`${book.id}/profile`, {});
  settings = await store.get(`${book.id}/settings`, {});
  cls = await store.get(`${book.id}/class`);
  claimedEvents = (await store.get(`${book.id}/eventsClaimed`, [])) || [];
  await loadWardrobe();
  await refreshHomework();
  await refreshCrowns();
  await refreshMt();
  await hkCheck();
  const gotTickets = await grantDailyTickets();
  const gotPlay = await grantPlayTickets();
  Object.assign(player, home.player, { fx: home.player.x, fy: home.player.y });
  loadHero();
  for (const [type, t] of Object.entries(OBJECT_TYPES)) {
    if (!t.sprite) continue;
    const im = new Image(); im.onload = () => { sprites[type] = im; }; im.src = t.sprite.src;
    if (t.air) { const a = new Image(); a.onload = () => { sprites.balloonAir = a; }; a.src = t.air.src; }
  }
  for (const [name, t] of Object.entries(TEXTURES)) {
    const im = new Image(); im.onload = () => { tex[name] = { img: im }; }; im.src = t.src;
  }
  renderHud();
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('resize', fitHud);
  bindControls();
  document.body.classList.add('ready');
  requestAnimationFrame(loop);
  await loadGuide();
  await welcomeBack();
  const notes = [];
  if (gotTickets.length) notes.push(`🎟️ ガチャけんを ${gotTickets.length}まい もらったよ（${gotTickets.join('・')}）。ふしぎの たまごやで ひけるよ`);
  if (gotPlay.n) notes.push(`🎫 あそびけんを ${gotPlay.n}まい もらったよ（${gotPlay.why.join('・')}）。ラボ・つりぼり・いきものかんで あそべるよ`);
  if (notes.length) note(notes.join('\n'));
  if (!profile?.grade && !modalOpen) openGrade(true); // 学年がない古い冒険の書
  else if (!profile?.hero?.gender && !modalOpen && !skipFirstHero()) await openFirstHero(); // まだ しゅじんこうを えらんでいない
  // v0.55.0：かおを まだ きめて いない 子（前から あそんで いる 子）は、ほかの 画面が とじてから 1回だけ
  if (profile?.hero?.gender && !faceLocked() && !PREVIEW && !skipFirstHero()) { const fw = setInterval(() => { if (!modalOpen && heroParts) { clearInterval(fw); if (!faceLocked()) openFaceOnce(); } }, 500); }
  // 参加用リンクから来たとき
  const link = classroom.readJoinLink();
  if (link) {
    if (modalOpen) { const wait = setInterval(() => { if (!modalOpen) { clearInterval(wait); openJoin(link); } }, 300); } else openJoin(link);
  }
  // はじめての あんない（0.53.0）：ほかの 画面が とじてから 1回だけ
  if ((!guide.seen || !guide.seen6) && !PREVIEW && !skipFirstHero()) setTimeout(() => { const w = setInterval(() => { if (!modalOpen) { clearInterval(w); if (!guide.seen || !guide.seen6) openTutorial(0); } }, 400); }, notes.length ? 4600 : 0);
  // 0.59.0：算数アイランドの 1分チャレンジから「まいトレに もどる」で きた とき
  if (new URLSearchParams(location.search).get('back') === 'maitore') {
    try { const u = new URL(location.href); u.searchParams.delete('back'); history.replaceState(null, '', u.href); } catch {}
    setTimeout(() => { const w = setInterval(() => { if (!modalOpen) { clearInterval(w); openSchool('mt'); } }, 300); }, notes.length ? 4600 : 300);
  }
  // 先生の設定とお知らせを読み直し、送れていない要約を送る（待たずに うしろで）
  priceRefund().catch(() => {});
  classroom.refresh(book.id).then((c) => { if (c) { cls = c; refreshHomework(); uploadIsland(); loadThxSeen(); checkGifts(); grantBeta(); hkCheck(); } });
  // 0.66.0：1日に つかえる 時間（先生の 設定 dailyLimit。common/playtime.js）
  if (!PREVIEW) import('../common/playtime.js?v=0.80.1').then((m) => m.startGuard({ bookId: book.id, getCls: () => cls })).catch(() => {});
  classroom.flush(book.id);
  classroom.flushBugs(book.id); // 🐞 の 知らせ（0.31.0）
  // テスト用
  window.__home = { questNow: () => quest, enterClass: () => enterClass(), get inClass() { return inClass; }, openWallDecor: () => openWallDecor(), roomExpand2: () => openRoomExpand2(), takePhoto: () => takePhoto(), openAlbum: () => openAlbum(), exitRoom: () => exitRoom(), sceneNow: () => scene, roomNow: () => room, openShelf: () => openShelf(), openTutorial: () => openTutorial(0), guide: () => guide, openRoomMenu: async () => { if (!room) await enterRoom(); openRoomMenu(); }, openKisekae: () => openKisekae(), openIslands: () => openIslands(), openRides: () => openRides(), openPetShop: () => openPetShop(), enterRoom: () => enterRoom(), npcTap: (i) => { const s = [...npcState.values()][i]; if (!s) return null; const [cx, cy] = camera(); canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: (s.fx + .5) * T - cx, clientY: (s.fy + .5) * T - cy, bubbles: true })); return [s.def.name, s.x, s.y]; }, petTap: (i) => { const p = petList()[i], s = p && petRT(p); if (!s) return null; const [x, y] = roomPt(Math.round(s.fx) + .5, Math.round(s.fy) + .5); roomTap({ clientX: x, clientY: y }); return [s.x, s.y]; }, refreshMt, hkOpen, hkCheck, get hkShown() { return hkShown; }, get mtDone() { return mtDone; }, openLab: () => interact({ type: 'b_lab' }), openTsuri: () => interact({ type: 'b_tsuribori' }), openIkimono: () => interact({ type: 'b_ikimonokan' }), grantPlayTickets, openLib: (o) => interact(o || home.objects.find((x) => x.type === 'b_library') || { type: 'b_library' }), PLANTS, openGarden, plantStage, openSky: () => interact({ type: 'b_planetarium' }), openGifts, checkGifts, openPosterForm, player, get home() { return home; }, get T() { return T; }, camera, version: HOME_VERSION, get editMode() { return editMode; }, expandCandidates, get scene() { return scene; }, get room() { return room; }, get roomEdit() { return roomEdit; }, enterRoom, exitRoom, roomPt, roomTileAt, walkable, openEvent, gateTile, treeTile, openKisekae, openSchool, refreshHomework, openMissions, refreshCrowns, get crownTotal() { return crownTotal; }, get hwProg() { return hwProg; }, get wardrobe() { return wardrobe; }, openGacha, pullGacha, grantDailyTickets, openExchange, openSell, monTile, isMon, openTeacherClasses, openGp, gpQuestion, openFriends, openIslands, openTenbou: () => interact({ type: 'b_tenboudai' }), openCafe: () => interact({ type: 'b_cafe' }), openTower: () => interact({ type: 'b_tower' }), openRoomExpand, startVisit, endVisit, uploadIsland, get visiting() { return visiting; }, get friendHero() { return friendHero; } };
}
start();
