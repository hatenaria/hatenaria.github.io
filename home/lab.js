// ハテナリア ホーム：🧪 かんさつラボの りか あそび（0.41.0）
// 理科クエスト「りか遊び」の あそび方を もとに、ハテナリアの 形で つくりなおした もの（3年 理科：じしゃく・光・電気）
// 1かい あそぶのに あそびけん 1まい。はじめて クリアすると 🪙10、2かいめ からは 🪙2
export const LAB_VERSION = '0.41.0';
export const PLAY_TICKET = 'play-ticket';
const REWARD = { first: 10, again: 2 };

// ------------------------------------------------------------------ じしゃく ダッシュ（3年「じしゃくの ふしぎ」）
// 0.48.0：名前に「てつの」「（アルミニウム）」を 書かない（名前を 読むだけで 答えが わかって しまうため。仕様書 14-18）
export const MAGNET_ITEMS = [
  { i: '🔩', n: 'くぎ', s: true, note: 'くぎは てつで できて いるので、じしゃくに つくよ。' },
  { i: '📎', n: 'クリップ', s: true, note: 'クリップは てつで できて いるので、じしゃくに つくよ。' },
  { i: '🥫', n: 'スチールかん', s: true, note: 'スチールは てつの なかま。じしゃくに つくよ。' },
  { i: '📌', n: 'がびょうの はり', s: true, note: 'てつで できた はりの ところは、じしゃくに つくよ。' },
  { i: '✂️', n: 'はさみの はの ところ', s: true, note: 'はさみの はの ところは てつで できて いるので、じしゃくに つくよ。' },
  { i: '🔧', n: 'スパナ', s: true, note: 'スパナは てつで できて いるので、じしゃくに つくよ。' },
  { i: '🥤', n: 'アルミかん', s: false, note: 'アルミニウムは きんぞくだけど、じしゃくには つかないよ。' },
  { i: '🪙', n: '1えんだま', s: false, note: '1えんだまは アルミニウム。じしゃくには つかないよ。' },
  { i: '🟤', n: '10えんだま', s: false, note: '10えんだまは おもに どう。どうは きんぞくだけど、じしゃくには つかないよ。' },
  { i: '🧻', n: 'アルミニウムはく', s: false, note: 'きんぞくでも、アルミニウムは じしゃくに つかないよ。' },
  { i: '🟠', n: 'どうの はりがね', s: false, note: 'どうの はりがねは、じしゃくに つかないよ。' },
  { i: '🥢', n: 'きの わりばし', s: false, note: 'きは、じしゃくに つかないよ。' },
  { i: '📏', n: 'プラスチックの じょうぎ', s: false, note: 'プラスチックは、じしゃくに つかないよ。' },
  { i: '🥛', n: 'ガラスの コップ', s: false, note: 'ガラスは、じしゃくに つかないよ。' },
  { i: '📄', n: 'かみ', s: false, note: 'かみは、じしゃくに つかないよ。' },
];
const MAG_N = 10, MAG_PASS = 8, MAG_TIME = 4000;

// ------------------------------------------------------------------ ひかりの ミラー めいろ（3年「光の せいしつ」）
// コースは 理科クエストの ミラー迷路（3つの むずかしさ × 3コース）と おなじ。かがみは ぎんいろの おもてがわ だけで はねかえる
const MIRROR_COURSES = [
  [{ rows: 7, cols: 8, start: [5, 0], goal: [4, 7], m: [[5, 2, 1, -1], [2, 2, 1, 1], [2, 5, 0, 1], [4, 5, 0, -1]], b: [] },
   { rows: 7, cols: 8, start: [6, 0], goal: [5, 7], m: [[6, 3, 1, -1], [3, 3, 1, 1], [3, 6, 0, 1], [5, 6, 0, -1]], b: [] },
   { rows: 7, cols: 8, start: [4, 0], goal: [3, 7], m: [[4, 2, 1, -1], [1, 2, 1, 1], [1, 5, 0, 1], [3, 5, 0, -1]], b: [] }],
];
let MIRRORS = null; // assets/lab/mirror.json（3×3コース）を よむ
const MIRROR_NAMES = ['ひかりの もり', 'はんしゃの たに', 'かがみの めいろ'];

// ------------------------------------------------------------------ でんきの みち パズル（3年「電気の 通り道」）
// かんでんちの ＋きょく → どうせん → まめでんきゅう → どうせん → −きょく が 1つの「わ」に なると あかりが つく
const N = 1, E = 2, S = 4, W = 8;
const rot = (m) => ((m << 1) | (m >> 3)) & 15;
const opp = { [N]: S, [E]: W, [S]: N, [W]: E };
const DIR = { [N]: [-1, 0], [E]: [0, 1], [S]: [1, 0], [W]: [0, -1] };

function rnd(n) { return Math.floor(Math.random() * n); }
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** 学校の 時間に あそべるか（先生の 設定 playRule：'school' の とき、平日の 学校の 時間は あそべない） */
export function playAllowed(cls, now = new Date()) {
  const rule = cls?.settings?.playRule || 'free';
  if (!cls || cls.invalid || cls.teacher || rule !== 'school') return true;
  const day = now.getDay(); if (day === 0 || day === 6) return true;
  const [a, b] = String(cls.settings.schoolHours || '08:00-15:30').split('-').map((s) => s.trim());
  const toMin = (s) => { const [h, mm] = s.split(':').map(Number); return h * 60 + (mm || 0); };
  const m = now.getHours() * 60 + now.getMinutes();
  return !(m >= toMin(a) && m < toMin(b));
}

/**
 * ctx：{ h, openModal, closeModal, store, bookId, note, wallet:()=>wallet, spendTicket:()=>Promise<bool>, addCoin, cls }
 */
export async function openLab(ctx) {
  const { h, openModal, closeModal, store, bookId, note } = ctx;
  const key = `${bookId}/lab`;
  let rec = (await store.get(key)) || {};
  rec.clears = rec.clears || {}; rec.best = rec.best || {};
  const save = () => store.set(key, rec);
  const tickets = () => ctx.wallet()?.materials?.[PLAY_TICKET] || 0;
  const GAMES = [
    { id: 'magnet', icon: '🧲', name: 'じしゃく ダッシュ', desc: 'じしゃくに つく？ つかない？ すばやく えらぼう（10もん）。', best: (v) => `${(v / 1000).toFixed(1)}びょう`, run: magnet },
    { id: 'mirror', icon: '🔦', name: 'ひかりの ミラー めいろ', desc: 'かがみの むきを かえて、ひかりを まとに とどけよう（3ステージ）。', best: (v) => `${v}て`, run: mirror },
    { id: 'circuit', icon: '💡', name: 'でんきの みち パズル', desc: 'どうせんを まわして、まめでんきゅうに あかりを つけよう（3ステージ）。', best: (v) => `${v}て`, run: circuit },
  ];
  const menu = () => openModal((m) => {
    m.className = 'modal build lab';
    const t = tickets(), ok = playAllowed(ctx.cls);
    m.append(h('h2', {}, '🧪 かんさつラボ'),
      h('p', { class: 'body small' }, `🎫 あそびけん：${t}まい（1かい あそぶと 1まい つかうよ。まいにち 1まい と、しまで ☆を とると もらえるよ）`),
      ok ? '' : h('p', { class: 'perr' }, 'いまは がっこうの じかん。あそびは がっこうの あとで ね。'),
      h('div', { class: 'labgames' }, ...GAMES.map((g) => h('div', { class: 'labgame' },
        h('div', { class: 'labicon' }, g.icon),
        h('div', { class: 'labinfo' }, h('b', {}, g.name), h('p', {}, g.desc), h('small', {}, rec.clears[g.id] ? `クリア ${rec.clears[g.id]}かい・ベスト ${g.best(rec.best[g.id])}` : 'まだ クリアして いないよ')),
        h('button', { class: 'btn go', 'data-game': g.id, ...(t > 0 && ok ? {} : { disabled: '' }), onclick: async () => { if (!(await ctx.spendTicket())) { note('あそびけんが たりないよ'); return; } g.run(); } }, '🎫 あそぶ')))),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'とじる')));
  });
  async function cleared(id, best, lower = true) {
    const first = !rec.clears[id];
    rec.clears[id] = (rec.clears[id] || 0) + 1;
    const nb = rec.best[id] == null || (lower ? best < rec.best[id] : best > rec.best[id]);
    if (nb) rec.best[id] = best;
    await save();
    const c = first ? REWARD.first : REWARD.again;
    if (ctx.addCoin) await ctx.addCoin(c);
    return { coin: c, newBest: nb };
  }
  const result = (title, lines, game) => openModal((m) => {
    m.className = 'modal build lab';
    m.append(h('h2', {}, title), ...lines.map((x) => h('p', { class: 'body' }, x)),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'labmenu', onclick: menu }, '🧪 ラボへ'),
        h('button', { class: 'btn go', 'data-act': 'again', 'data-default': '', ...(tickets() > 0 ? {} : { disabled: '' }), onclick: async () => { if (await ctx.spendTicket()) game(); } }, `🎫 もういちど（のこり ${tickets()}）`)));
  });

  // ---------------------------------------------------------------- じしゃく ダッシュ
  function magnet() {
    const qs = shuffle(MAGNET_ITEMS).slice(0, MAG_N);
    let i = 0, ok = 0, timeSum = 0, t0 = 0, timer = null, lock = false;
    openModal((m) => {
      m.className = 'modal build lab';
      const card = h('div', { class: 'magcard' }), bar = h('div', { class: 'magbar' }, h('i', {})), fb = h('p', { class: 'magfb' });
      const left = h('button', { class: 'btn magbtn yes', 'data-ans': '1', type: 'button' }, '◀ 🧲 つく'), right = h('button', { class: 'btn magbtn no', 'data-ans': '0', type: 'button' }, 'つかない ▶');
      const prog = h('p', { class: 'body small' });
      m.append(h('h2', {}, '🧲 じしゃく ダッシュ'), prog, bar, card, fb, h('div', { class: 'row magrow' }, left, right));
      const show = () => {
        if (i >= qs.length) return end();
        lock = false; fb.textContent = ''; card.className = 'magcard';
        card.replaceChildren(h('span', { class: 'magicon' }, qs[i].i), h('b', {}, qs[i].n));
        prog.textContent = `${i + 1} / ${qs.length}　せいかい ${ok}`;
        t0 = performance.now(); const fill = bar.firstChild; fill.style.transition = 'none'; fill.style.width = '100%';
        requestAnimationFrame(() => { fill.style.transition = `width ${MAG_TIME}ms linear`; fill.style.width = '0%'; });
        clearTimeout(timer); timer = setTimeout(() => answer(null), MAG_TIME);
      };
      const answer = (v) => {
        if (lock || !m.isConnected) return; lock = true; clearTimeout(timer);
        const q = qs[i], dt = performance.now() - t0, right = v === q.s;
        if (right) { ok++; timeSum += dt; }
        card.classList.add(right ? 'ok' : 'ng');
        fb.textContent = (v === null ? '⏰ じかん ぎれ。' : right ? '⭕ ' : '❌ ') + q.note;
        i++; setTimeout(show, right ? 700 : 1900);
      };
      left.onclick = () => answer(true); right.onclick = () => answer(false);
      m._key = (e) => { if (e.key === 'ArrowLeft') { answer(true); return true; } if (e.key === 'ArrowRight') { answer(false); return true; } return false; };
      async function end() {
        if (ok >= MAG_PASS) { const r = await cleared('magnet', Math.round(timeSum)); result('🧲 クリア！', [`${qs.length}もん ちゅう ${ok}もん せいかい。こたえる まで ${(timeSum / 1000).toFixed(1)}びょう` + (r.newBest ? '（ベスト きろく！）' : ''), `🪙${r.coin} もらったよ。`, 'てつは じしゃくに つくけれど、アルミニウムや どうの ように、じしゃくに つかない きんぞくも あるね。'], magnet); }
        else result('🧲 ざんねん', [`${qs.length}もん ちゅう ${ok}もん せいかい。${MAG_PASS}もん いじょうで クリアだよ。`, 'てつで できて いるか どうかを よく かんがえよう。'], magnet);
      }
      show();
    });
  }

  // ---------------------------------------------------------------- ひかりの ミラー めいろ
  async function mirror() {
    if (!MIRRORS) { try { MIRRORS = await (await fetch(new URL('../assets/lab/mirror.json?v=0.70.10', import.meta.url))).json(); } catch { MIRRORS = MIRROR_COURSES.concat(MIRROR_COURSES, MIRROR_COURSES); } }
    const stages = MIRRORS.map((lv) => lv[rnd(lv.length)]);
    let st = 0, moves = 0;
    const play = () => openModal((m) => {
      m.className = 'modal build lab';
      const c = stages[st];
      const ms = c.m.map(([r, cc, slash, front, sol]) => ({ r, c: cc, slash: sol === 0 ? Math.random() < 0.5 : !slash, front, sol: sol !== 0 }));
      const blocked = new Set(c.b.map(([r, cc]) => r + ',' + cc));
      const board = h('div', { class: 'mirboard', style: `grid-template-columns:repeat(${c.cols},1fr);max-width:min(560px,100%,calc(58vh * ${c.cols} / ${c.rows}))` });
      const msg = h('p', { class: 'magfb' }, 'かがみを タップして むきを かえよう。ひかりは ぎんいろの おもてで はねかえるよ。');
      m.append(h('h2', {}, `🔦 ${MIRROR_NAMES[st]}（${st + 1} / ${stages.length}）`), board, msg);
      const trace = () => {
        let r = c.start[0], cc = c.start[1], dr = 0, dc = 1; const path = new Set(), seen = new Set(); let done = false, back = false, hit = false;
        for (let k = 0; k < c.rows * c.cols * 4; k++) {
          if (r < 0 || r >= c.rows || cc < 0 || cc >= c.cols) break;
          const cell = r + ',' + cc;
          if (blocked.has(cell)) { hit = true; break; }
          const key = cell + ',' + dr + ',' + dc; if (seen.has(key)) break; seen.add(key); path.add(cell);
          if (r === c.goal[0] && cc === c.goal[1]) { done = true; break; }
          const mm = ms.find((x) => x.r === r && x.c === cc);
          if (mm) {
            const approach = dr + dc * (mm.slash ? 1 : -1);
            if (approach * mm.front >= 0) { back = true; break; }
            const ndr = mm.slash ? -dc : dc, ndc = mm.slash ? -dr : dr; dr = ndr; dc = ndc;
          }
          r += dr; cc += dc;
        }
        return { path, done, back, hit };
      };
      const draw = () => {
        const t = trace();
        board.replaceChildren(...Array.from({ length: c.rows * c.cols }, (_, k) => {
          const r = Math.floor(k / c.cols), cc = k % c.cols, key = r + ',' + cc, mm = ms.find((x) => x.r === r && x.c === cc);
          const cell = h('div', { class: 'mircell' + (t.path.has(key) ? ' lit' : '') + (blocked.has(key) ? ' block' : '') });
          if (r === c.start[0] && cc === c.start[1]) cell.append(h('span', { class: 'mirsrc' }, '🔦'));
          if (r === c.goal[0] && cc === c.goal[1]) cell.append(h('span', { class: 'mirgoal' + (t.done ? ' on' : '') }, '🎯'));
          if (blocked.has(key)) cell.append(h('span', {}, '🪨'));
          if (mm) {
            // かがみ：ななめの いた。ぎんいろの がわ（おもて）と くろい がわ（うら）
            const b = h('button', { class: 'mirror ' + (mm.slash ? 's' : 'b') + (mm.front > 0 ? ' fp' : ' fn'), type: 'button', 'aria-label': 'かがみの むきを かえる', 'data-mirror': String(ms.indexOf(mm)) }, h('i', {}));
            b.onclick = () => { if (t.done) return; mm.slash = !mm.slash; moves++; draw(); };
            cell.append(b);
          }
          return cell;
        }));
        msg.textContent = t.done ? '🎯 まとに とどいた！' : t.back ? 'かがみの うらがわに あたって とまったよ。ぎんいろの がわに あてよう。' : t.hit ? 'いわに あたって とまったよ。' : 'かがみを タップして むきを かえよう。ひかりは ぎんいろの おもてで はねかえるよ。';
        if (t.done) setTimeout(async () => {
          if (st + 1 < stages.length) { st++; play(); return; }
          const r = await cleared('mirror', moves);
          result('🔦 クリア！', [`3つの めいろを ${moves}てで クリア` + (r.newBest ? '（ベスト きろく！）' : ''), `🪙${r.coin} もらったよ。`, 'ひかりは まっすぐ すすみ、かがみで はねかえると むきが かわるね。'], mirror);
        }, 900);
      };
      draw();
    });
    play();
  }

  // ---------------------------------------------------------------- でんきの みち パズル
  function makeCircuit(size) {
    // ランダムな 長方形の「わ」を つくり、左の たてに かんでんち、右の たてに まめでんきゅう
    const h0 = 3 + rnd(size - 2), w0 = 3 + rnd(size - 2);
    const top = rnd(size - h0 + 1), lefty = rnd(size - w0 + 1);
    const loop = [];
    for (let c = lefty; c < lefty + w0; c++) loop.push([top, c]);
    for (let r = top + 1; r < top + h0; r++) loop.push([r, lefty + w0 - 1]);
    for (let c = lefty + w0 - 2; c >= lefty; c--) loop.push([top + h0 - 1, c]);
    for (let r = top + h0 - 2; r > top; r--) loop.push([r, lefty]);
    const dirTo = (a, b) => (b[0] < a[0] ? N : b[0] > a[0] ? S : b[1] > a[1] ? E : W);
    const grid = Array.from({ length: size }, () => Array(size).fill(null));
    loop.forEach((p, i) => { const prev = loop[(i - 1 + loop.length) % loop.length], next = loop[(i + 1) % loop.length]; grid[p[0]][p[1]] = { want: dirTo(p, prev) | dirTo(p, next), path: true }; });
    // かんでんち（左の たての まんなかへん）と まめでんきゅう（右の たて）
    const lv = loop.filter(([r, c]) => c === lefty && r > top && r < top + h0 - 1), rv = loop.filter(([r, c]) => c === lefty + w0 - 1 && r > top && r < top + h0 - 1);
    const bat = lv[rnd(lv.length)], bulb = rv[rnd(rv.length)];
    grid[bat[0]][bat[1]].fixed = 'bat'; grid[bulb[0]][bulb[1]].fixed = 'bulb';
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      const g = grid[r][c] || (grid[r][c] = { want: [5, 3, 6, 12, 9, 10][rnd(6)], path: false });
      g.m = g.want; if (!g.fixed) { const k = 1 + rnd(3); for (let i = 0; i < k; i++) g.m = rot(g.m); }
    }
    return { size, grid, bat };
  }
  function circuitOk(cz) { // かんでんちから たどって、まめでんきゅうを とおって もどって これるか
    const { grid, bat, size } = cz; const b = grid[bat[0]][bat[1]];
    if (!b) return false;
    let [r, c] = bat, from = 0, steps = 0, bulb = false;
    let out = [N, E, S, W].find((d) => b.m & d);
    while (steps++ < size * size + 2) {
      const [dr, dc] = DIR[out]; const nr = r + dr, nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= size || nc >= size) return false;
      const t = grid[nr][nc]; if (!(t.m & opp[out])) return false;
      r = nr; c = nc; from = opp[out];
      if (t.fixed === 'bulb') bulb = true;
      if (r === bat[0] && c === bat[1]) return bulb;
      const rest = t.m & ~from; if ([N, E, S, W].filter((d) => rest & d).length !== 1) return false;
      out = rest;
    }
    return false;
  }
  function circuit() {
    const sizes = [4, 5, 5]; let st = 0, moves = 0;
    const play = () => openModal((m) => {
      m.className = 'modal build lab';
      const cz = makeCircuit(sizes[st]);
      if (circuitOk(cz)) { const t = cz.grid.flat().find((g) => g.path && !g.fixed); t.m = rot(t.m); }
      const board = h('div', { class: 'cirboard', style: `grid-template-columns:repeat(${cz.size},1fr);max-width:min(430px,100%,58vh)` });
      const msg = h('p', { class: 'magfb' }, 'どうせんを タップして まわそう。＋きょくから まめでんきゅうを とおって −きょくへ、1つの「わ」に なると あかりが つくよ。');
      m.append(h('h2', {}, `💡 でんきの みち（${st + 1} / ${sizes.length}）`), board, msg);
      const seg = (d) => ({ [N]: 'M50 50V0', [E]: 'M50 50H100', [S]: 'M50 50V100', [W]: 'M50 50H0' }[d]);
      const draw = () => {
        const ok = circuitOk(cz);
        board.replaceChildren(...cz.grid.flat().map((g, k) => {
          const d = [N, E, S, W].filter((x) => g.m & x).map(seg).join(' ');
          const col = ok && g.path ? '#ffb300' : '#9a8f7a';
          let inner = `<path d="${d}" stroke="${col}" stroke-width="12" stroke-linecap="round" fill="none"/>`;
          if (g.fixed === 'bat') inner += `<rect x="22" y="30" width="56" height="40" rx="6" fill="#4d7bd8"/><rect x="${g.m & E ? 78 : 14}" y="42" width="8" height="16" fill="#c9d4ee"/><text x="${g.m & E ? 66 : 34}" y="57" font-size="16" text-anchor="middle" fill="#fff" font-weight="bold">＋</text><text x="${g.m & E ? 34 : 66}" y="57" font-size="16" text-anchor="middle" fill="#fff" font-weight="bold">−</text>`;
          if (g.fixed === 'bat' && !(g.m & E) && !(g.m & W)) inner = `<path d="${d}" stroke="${col}" stroke-width="12" stroke-linecap="round" fill="none"/><rect x="30" y="22" width="40" height="56" rx="6" fill="#4d7bd8"/><text x="50" y="${g.m & N ? 40 : 72}" font-size="16" text-anchor="middle" fill="#fff" font-weight="bold">＋</text><text x="50" y="${g.m & N ? 72 : 40}" font-size="16" text-anchor="middle" fill="#fff" font-weight="bold">−</text>`;
          if (g.fixed === 'bulb') inner += `<circle cx="50" cy="50" r="22" fill="${ok ? '#fff176' : '#eceff1'}" stroke="#90a4ae" stroke-width="4"/>${ok ? '<circle cx="50" cy="50" r="34" fill="none" stroke="#ffe082" stroke-width="6" opacity=".8"/>' : ''}`;
          const b = h('button', { class: 'circell' + (g.fixed ? ' fixed' : ''), type: 'button', 'data-cell': String(k), 'aria-label': g.fixed === 'bat' ? 'かんでんち' : g.fixed === 'bulb' ? 'まめでんきゅう' : 'どうせん' });
          b.innerHTML = `<svg viewBox="0 0 100 100">${inner}</svg>`;
          if (!g.fixed) b.onclick = () => { if (circuitOk(cz)) return; g.m = rot(g.m); moves++; draw(); };
          return b;
        }));
        if (ok) {
          msg.textContent = '💡 あかりが ついた！ でんきの とおりみちが 1つの わに なったね。';
          setTimeout(async () => {
            if (st + 1 < sizes.length) { st++; play(); return; }
            const r = await cleared('circuit', moves);
            result('💡 クリア！', [`3つの かいろを ${moves}てで つないだよ` + (r.newBest ? '（ベスト きろく！）' : ''), `🪙${r.coin} もらったよ。`, 'かんでんちの ＋きょく、まめでんきゅう、−きょくが どうせんで 1つの わに なると、でんきが とおって あかりが つくね。'], circuit);
          }, 1100);
        }
      };
      m._solve = () => { cz.grid.flat().forEach((g) => { if (g.path && !g.fixed) { while (g.m !== g.want) { g.m = rot(g.m); moves++; } } }); draw(); }; // テスト用
      draw();
    });
    play();
  }
  m_test = { makeCircuit, circuitOk, rot };
  menu();
}
export let m_test = null; // テスト用
