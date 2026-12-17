// ハテナリア ホーム：🔭 プラネタリウム（0.35.0）
// 日本（東京の あたり）から 見た よぞらを、きせつ・じこくを えらんで 見る。4年 理科「月と星」：星の 色・ならび方・時間と 位置
// 「みつけよう」：きょうの よる 見える せいざを、せんなしで さがして タップ → せいざ ずかんに スタンプ（きせつが めぐると ふえる）
// 星の データ：assets/sky/sky.json（d3-celestial 0.7.35 の データから つくった。BSD-3-Clause）
import { SKY_STORIES } from './sky-stories.js?v=0.79.0'; // 0.77.0：せいざの おはなし
export const SKY_VERSION = '0.35.0';
const LAT = 35.7, LON = 139.7;             // 東京
const rad = Math.PI / 180, deg = 180 / Math.PI;
const SEASONS = [['きょう', null], ['はる', [4, 15]], ['なつ', [8, 15]], ['あき', [10, 15]], ['ふゆ', [1, 15]]];
const DIRS = [['きた', 0], ['ひがし', 90], ['みなみ', 180], ['にし', 270]];
const SUB = ['ほくとう', 45, 'なんとう', 135, 'なんせい', 225, 'ほくせい', 315];
let SKY = null;

/** 日本時間の y年m月d日 hh:mm（hh は 18〜29 ＝ よくあさ 5じ まで）→ Date */
function jst(y, m, d, mins) { return new Date(Date.UTC(y, m - 1, d, 0, 0) + (mins - 9 * 60) * 60000); }
function lst(date) { // 地方恒星時（度）
  const jd = date.getTime() / 86400000 + 2440587.5;
  return ((280.46061837 + 360.98564736629 * (jd - 2451545) + LON) % 360 + 360) % 360;
}
/** 赤経・赤緯 → 高度・方位（方位は きたが 0、ひがしが 90） */
function altaz(ra, de, L) {
  const H = (L - ra) * rad, d = de * rad, f = LAT * rad;
  const sa = Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H);
  const alt = Math.asin(sa);
  const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(H));
  return [alt * deg, ((az * deg) % 360 + 360) % 360];
}
function bvColor(bv) { // 星の 色（子どもに 色の ちがいが わかるよう 少し つよめ）
  const t = Math.max(-0.3, Math.min(1.8, bv));
  const stops = [[-0.3, [155, 180, 255]], [0, [205, 220, 255]], [0.35, [255, 255, 250]], [0.7, [255, 238, 200]], [1.15, [255, 200, 140]], [1.8, [255, 140, 95]]];
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) {
    const [a, ca] = stops[i - 1], [b, cb] = stops[i], k = (t - a) / (b - a);
    return `rgb(${ca.map((c, j) => Math.round(c + (cb[j] - c) * k)).join(',')})`;
  }
  return 'rgb(255,140,95)';
}
const timeLabel = (mins) => { const m = ((mins % 1440) + 1440) % 1440, hh = Math.floor(m / 60), mm = m % 60; return `${hh < 12 ? 'ごぜん' : 'ごご'} ${hh % 12 || 12}:${String(mm).padStart(2, '0')}`; };

async function loadSky(base) {
  if (SKY) return SKY;
  const r = await fetch(`${base}assets/sky/sky.json?v=${SKY_VERSION}`);
  SKY = await r.json();
  SKY.findable = [...SKY.cons.map((c) => ({ id: c.id, n: c.n, season: c.season, lines: c.lines })), ...SKY.asters.map((a, i) => ({ id: 'A' + i, n: a.n, season: a.season, lines: a.lines, aster: true }))];
  return SKY;
}

/**
 * ctx：{ h, openModal, closeModal, store, bookId, note, base }
 * base：index.html から 見た 場所（ふつうは ''）
 */
export async function openPlanetarium(ctx) {
  const { h, openModal, closeModal, store, bookId, note } = ctx;
  let sky;
  try { sky = await loadSky(ctx.base || ''); } catch { note('ほしの データが よみこめなかったよ'); return; }
  const key = `${bookId}/sky`;
  let book = (await store.get(key)) || { found: {} };
  book.found = book.found || {};
  const now = new Date();
  const st = { season: 0, mins: 20 * 60, az: 180, alt: 38, lines: true, names: true, find: null, play: null };

  openModal((m) => {
    m.className = 'modal sky';
    const cv = h('canvas', { class: 'skycv', 'aria-label': 'よぞら' });
    const tlabel = h('span', { class: 'skytime' });
    const slider = h('input', { type: 'range', min: String(18 * 60), max: String(29 * 60), step: '15', value: String(st.mins), 'aria-label': 'じこく', class: 'skyrange' });
    const playBtn = h('button', { class: 'btn small', 'data-act': 'skyplay', type: 'button' }, '▶ じかんを すすめる');
    const seasonBox = h('div', { class: 'skyseg', role: 'group', 'aria-label': 'きせつ' }, ...SEASONS.map(([n], i) => h('button', { class: 'btn small' + (i === st.season ? ' on' : ''), 'data-season': String(i), type: 'button', 'aria-pressed': String(i === st.season) }, n)));
    const lineBtn = h('button', { class: 'btn small on', 'data-act': 'skylines', type: 'button', 'aria-pressed': 'true' }, '✏ せいざの せん');
    const nameBtn = h('button', { class: 'btn small on', 'data-act': 'skynames', type: 'button', 'aria-pressed': 'true' }, '🔤 なまえ');
    const findBtn = h('button', { class: 'btn small go', 'data-act': 'skyfind', type: 'button' }, '🔍 みつけよう');
    const bookBtn = h('button', { class: 'btn small', 'data-act': 'skybook', type: 'button' }, '📖 せいざ ずかん');
    const moonBtn = h('button', { class: 'btn small go', 'data-act': 'skymoon', type: 'button', onclick: () => import('./moon.js?v=0.79.0').then((x) => x.openMoon({ ...ctx, back: () => openPlanetarium(ctx) })) }, '🌙 つきの かたち'); // 0.41.0
    const findBar = h('div', { class: 'skyfindbar', hidden: '' });
    const wrap = h('div', { class: 'skywrap' }, cv,
      h('button', { class: 'skyturn l', 'data-act': 'left', type: 'button', 'aria-label': 'ひだりを むく' }, '◀'),
      h('button', { class: 'skyturn r', 'data-act': 'right', type: 'button', 'aria-label': 'みぎを むく' }, '▶'), findBar);
    m.append(h('h2', {}, '🔭 プラネタリウム'),
      h('div', { class: 'skybar' }, seasonBox, h('div', { class: 'skyclock' }, tlabel, slider, playBtn)),
      wrap,
      h('div', { class: 'skybar' }, h('div', { class: 'skyseg' }, lineBtn, nameBtn), h('div', { class: 'skyseg' }, findBtn, bookBtn, moonBtn)),
      h('p', { class: 'skysrc' }, 'にほん（とうきょうの あたり）から みた そら。ほしの データ：d3-celestial（Olaf Frohn）'));

    const g = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, proj = [];
    const dateNow = () => {
      const s = SEASONS[st.season][1];
      const y = now.getFullYear(), [mo, d] = s || [now.getMonth() + 1, now.getDate()];
      return jst(y, mo, d, st.mins);
    };
    function basis() {
      const a = st.az * rad, b = st.alt * rad;
      const f = [Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)];
      const r = [Math.cos(a), -Math.sin(a), 0];
      const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      return { f, r, u };
    }
    let B = basis(), SC = 1;
    const MW = { a: document.createElement('canvas'), b: document.createElement('canvas') }; // 天の川の 下書き（0.74.2）
    let rq = 0; const redraw = () => { if (!rq) rq = requestAnimationFrame(() => { rq = 0; draw(); }); }; // ドラッグ中は 1コマに 1回だけ かく
    // 高度・方位 → 画面の 点（見えなければ null）
    function toXY(alt, az) {
      const a = az * rad, b = alt * rad, v = [Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)];
      const cf = v[0] * B.f[0] + v[1] * B.f[1] + v[2] * B.f[2];
      if (cf < -0.3) return null;
      const k = 2 / (1 + cf);
      const x = W / 2 + k * (v[0] * B.r[0] + v[1] * B.r[1]) * SC;
      const y = H / 2 - k * (v[0] * B.u[0] + v[1] * B.u[1] + v[2] * B.u[2]) * SC;
      return [x, y];
    }
    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = wrap.getBoundingClientRect(); W = Math.max(300, r.width); H = Math.max(200, r.height);
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      SC = (Math.max(Math.min(W, H * 2), W * 0.72) / 2) / (2 * Math.tan(55 * rad / 2)); // 0.77.0：ひくい 画面でも 広げすぎない（よこ 150度 くらいまで） // よこに 110度。0.77.0：よこ長の 画面では 大きく せず、見える はんいを ひろげる（高さの 2ばいまでを 110度に）
      draw();
    }
    function draw() {
      if (!W) return;
      B = basis();
      const L = lst(dateNow());
      tlabel.textContent = timeLabel(st.mins);
      const sun = st.mins >= 19 * 60 && st.mins <= 28.5 * 60 ? 0 : 1;
      const grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, '#060b22'); grd.addColorStop(0.7, sun ? '#1d2d5c' : '#0d1838'); grd.addColorStop(1, '#22325e');
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      // 天の川
      // 0.74.2：天の川は 1/4 の 大きさの 下書きに かいて、そこだけ ぼかして から のばす（いままでは 大きい 画面で 点ごとに ぼかして いて 重かった）
      { const q = 4, mw2 = Math.ceil(W / q), mh2 = Math.ceil(H / q);
        if (MW.a.width !== mw2 || MW.a.height !== mh2) { MW.a.width = MW.b.width = mw2; MW.a.height = MW.b.height = mh2; }
        const ga = MW.a.getContext('2d'), gb = MW.b.getContext('2d'), sz = SC * 0.06 / q;
        ga.clearRect(0, 0, mw2, mh2);
        for (const [ra, de, v] of sky.milky) {
          const [al, az] = altaz(ra, de, L); if (al < -2) continue;
          const p = toXY(al, az); if (!p) continue;
          ga.fillStyle = `rgba(185,200,255,${0.05 * v})`; ga.fillRect(p[0] / q - sz / 2, p[1] / q - sz / 2, sz, sz);
        }
        gb.clearRect(0, 0, mw2, mh2); gb.filter = `blur(${Math.max(1, SC * 0.05 / q)}px)`; gb.drawImage(MW.a, 0, 0); gb.filter = 'none';
        g.save(); g.imageSmoothingEnabled = true; g.drawImage(MW.b, 0, 0, W, H); g.restore(); }
      // せいざの せん
      proj = [];
      const showLines = st.lines && !st.find;
      for (const c of sky.findable) {
        const segs = [];
        for (const seg of c.lines) segs.push(seg.map(([ra, de]) => { const [al, az] = altaz(ra, de, L); return al > -1 ? toXY(al, az) : null; }));
        proj.push({ c, segs });
        const isTarget = st.find && st.find.id === c.id && st.find.done;
        if (!(showLines && !c.aster) && !isTarget) continue;
        g.strokeStyle = isTarget ? 'rgba(255,225,120,.95)' : 'rgba(140,190,255,.55)'; g.lineWidth = isTarget ? 2.5 : 1.3;
        for (const s of segs) { g.beginPath(); let pen = false; for (const p of s) { if (!p) { pen = false; continue; } pen ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); pen = true; } g.stroke(); }
      }
      // ほし
      for (const [ra, de, mag, bv] of sky.stars) {
        const [al, az] = altaz(ra, de, L); if (al < -0.5) continue;
        const p = toXY(al, az); if (!p || p[0] < -10 || p[0] > W + 10 || p[1] < -10 || p[1] > H + 10) continue;
        const r = Math.max(0.55, 3.4 - 0.62 * mag) * (W > 900 ? 1.15 : 1);
        g.fillStyle = bvColor(bv);
        if (mag < 1.6) { g.globalAlpha = 0.25; g.beginPath(); g.arc(p[0], p[1], r * 2.3, 0, 7); g.fill(); g.globalAlpha = 1; }
        g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill();
      }
      // なまえ
      g.textAlign = 'center'; g.textBaseline = 'top';
      if (st.names && !st.find) {
        g.font = `bold ${W > 900 ? 15 : 13}px "UD デジタル 教科書体 N-R","Klee One",sans-serif`;
        for (const n of sky.names) {
          const [al, az] = altaz(n.ra, n.de, L); if (al < 1) continue;
          const p = toXY(al, az); if (!p) continue;
          g.fillStyle = n.cluster ? 'rgba(200,220,255,.9)' : 'rgba(255,244,200,.95)'; g.fillText(n.n, p[0], p[1] + 7);
        }
        g.font = `${W > 900 ? 14 : 12}px "UD デジタル 教科書体 N-R","Klee One",sans-serif`;
        for (const { c, segs } of proj) {
          if (!st.lines && !c.aster) continue;
          const pts = segs.flat().filter(Boolean); if (pts.length < 2) continue;
          const x = pts.reduce((a, p) => a + p[0], 0) / pts.length, y = pts.reduce((a, p) => a + p[1], 0) / pts.length;
          if (y > H - 30) continue;
          g.fillStyle = c.aster ? 'rgba(255,215,140,.9)' : 'rgba(160,205,255,.95)'; g.fillText(c.n, x, Math.min(...pts.map((p) => p[1])) - 18);
        }
      }
      // ちめんと ほうがく
      const hz = [];
      for (let d = -120; d <= 120; d += 4) { const p = toXY(0, st.az + d); if (p) hz.push(p); }
      if (hz.length) {
        g.fillStyle = '#132b22'; g.beginPath(); g.moveTo(-5, H + 5); for (const p of hz) g.lineTo(p[0], p[1]); g.lineTo(W + 5, H + 5); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(120,200,150,.6)'; g.lineWidth = 1.5; g.beginPath(); hz.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
      }
      g.textBaseline = 'middle';
      for (const [n, a] of DIRS) { const p = toXY(-4, a); if (!p || p[0] < 0 || p[0] > W) continue; g.font = `bold ${W > 900 ? 22 : 18}px "UD デジタル 教科書体 N-R","Klee One",sans-serif`; g.fillStyle = '#fff3c4'; g.fillText(n, p[0], Math.min(H - 16, p[1] + 14)); }
      for (let i = 0; i < SUB.length; i += 2) { const p = toXY(-4, SUB[i + 1]); if (!p || p[0] < 0 || p[0] > W) continue; g.font = `${W > 900 ? 15 : 13}px "UD デジタル 教科書体 N-R","Klee One",sans-serif`; g.fillStyle = 'rgba(220,235,220,.85)'; g.fillText(SUB[i], p[0], Math.min(H - 16, p[1] + 14)); }
    }
    // ---- うごかす
    const turn = (d) => { st.az = (st.az + d + 360) % 360; draw(); };
    const tilt = (d) => { st.alt = Math.max(12, Math.min(80, st.alt + d)); draw(); };
    m.querySelector('[data-act=left]').onclick = () => turn(-30);
    m.querySelector('[data-act=right]').onclick = () => turn(30);
    let drag = null;
    cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, az: st.az, alt: st.alt, moved: false }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
      if (!drag.moved) return;
      st.az = (drag.az - dx / SC * deg * 0.55 + 360) % 360; st.alt = Math.max(12, Math.min(80, drag.alt + dy / SC * deg * 0.55)); redraw();
    });
    cv.addEventListener('pointerup', (e) => { const d = drag; drag = null; if (d && !d.moved) tap(e); });
    slider.oninput = () => { st.mins = Number(slider.value); stopPlay(); redraw(); };
    function stopPlay() { if (st.play) { clearInterval(st.play); st.play = null; playBtn.textContent = '▶ じかんを すすめる'; } }
    playBtn.onclick = () => {
      if (st.play) return stopPlay();
      if (st.mins >= 29 * 60) st.mins = 18 * 60;
      playBtn.textContent = '⏸ とめる';
      st.play = setInterval(() => { if (!cv.isConnected) return stopPlay(); st.mins = Math.min(29 * 60, st.mins + 10); slider.value = String(st.mins); draw(); if (st.mins >= 29 * 60) stopPlay(); }, 90);
    };
    seasonBox.onclick = (e) => {
      const b = e.target.closest('[data-season]'); if (!b) return;
      st.season = Number(b.dataset.season);
      seasonBox.querySelectorAll('[data-season]').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      if (st.find && st.season !== 0) endFind();
      draw();
    };
    const toggle = (btn, k) => { st[k] = !st[k]; btn.classList.toggle('on', st[k]); btn.setAttribute('aria-pressed', String(st[k])); draw(); };
    lineBtn.onclick = () => toggle(lineBtn, 'lines');
    nameBtn.onclick = () => toggle(nameBtn, 'names');
    m._key = (e) => {
      if (document.activeElement === slider && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { slider.value = String(Number(slider.value) + (e.key === 'ArrowRight' ? 15 : -15)); slider.oninput(); return true; }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (e.shiftKey || document.activeElement === cv || !m.contains(document.activeElement) || document.activeElement.matches('.skyturn')) { turn(e.key === 'ArrowLeft' ? -15 : 15); return true; } }
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && (e.shiftKey || document.activeElement?.matches?.('.skyturn'))) { tilt(e.key === 'ArrowUp' ? 6 : -6); return true; }
      return false;
    };
    // ---- みつけよう
    function visibleTonight() { // きょうの よる 8じに 地平線より 20度 いじょう 上に ある もの
      const L = lst(jst(now.getFullYear(), now.getMonth() + 1, now.getDate(), 20 * 60));
      return sky.findable.filter((c) => {
        const pts = c.lines.flat().map(([ra, de]) => altaz(ra, de, L)[0]);
        return pts.filter((a) => a > 15).length >= pts.length * 0.7 && Math.max(...pts) > 20;
      });
    }
    function shape(c) { // かたちの 見本（小さな え）
      const pts = c.lines.flat(), cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      const xy = (p) => [-(p[0] - cx) * Math.cos(cy * rad), -(p[1] - cy)];
      const all = pts.map(xy), s = 70 / Math.max(...all.map((p) => Math.max(Math.abs(p[0]), Math.abs(p[1])))) / 2;
      const c2 = h('canvas', { class: 'skyshape', width: '160', height: '160' }), q = c2.getContext('2d');
      q.fillStyle = '#0b1538'; q.fillRect(0, 0, 160, 160); q.strokeStyle = '#ffe07a'; q.lineWidth = 2; q.fillStyle = '#fff';
      for (const seg of c.lines) { q.beginPath(); seg.forEach((p, i) => { const [x, y] = xy(p); i ? q.lineTo(80 + x * s, 80 + y * s) : q.moveTo(80 + x * s, 80 + y * s); }); q.stroke(); }
      for (const p of pts) { const [x, y] = xy(p); q.beginPath(); q.arc(80 + x * s, 80 + y * s, 3, 0, 7); q.fill(); }
      return c2;
    }
    function startFind() {
      const list = visibleTonight(), left = list.filter((c) => !book.found[c.id]);
      const pick = (left.length ? left : list)[Math.floor(Math.random() * (left.length ? left.length : list.length))];
      if (!pick) { note('いまは さがせる せいざが ないよ'); return; }
      if (st.season !== 0) seasonBox.querySelector('[data-season="0"]').click();
      st.find = { id: pick.id, c: pick, done: false, miss: 0 }; st.mins = 20 * 60; slider.value = String(st.mins); stopPlay();
      findBar.hidden = false;
      findBar.replaceChildren(shape(pick), h('div', {}, h('b', {}, `「${pick.n}」を さがそう`), h('p', {}, 'きょうの よる 8じの そらに あるよ。かたちを みて ほしを タップしよう。'),
        h('p', { class: 'skyhint' }, (pick.aster ? 'ほしの ならびだよ' : `${pick.season === 'いつも' ? 'いちねんじゅう' : pick.season + 'の'} せいざだよ`) + '　'), ),
        h('button', { class: 'btn small', 'data-act': 'skyquit', type: 'button', onclick: endFind }, 'やめる'));
      findBtn.textContent = '🔍 つぎを さがす'; draw();
    }
    function endFind() { st.find = null; findBar.hidden = true; findBtn.textContent = '🔍 みつけよう'; draw(); }
    async function tap(e) {
      if (!st.find || st.find.done) return;
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const hit = proj.find((p) => p.c.id === st.find.id)?.segs.flat().filter(Boolean).some((p) => Math.hypot(p[0] - x, p[1] - y) < 26);
      if (!hit) {
        st.find.miss++;
        const hb = findBar.querySelector('.skyhint');
        if (hb && st.find.miss >= 2) { const ps = sky.findable.find((c) => c.id === st.find.id).lines.flat(); const L = lst(dateNow()); const az = ps.reduce((a, [ra, de]) => a + altaz(ra, de, L)[1], 0) / ps.length; const dn = [...DIRS, ['きた', 360]].reduce((b, d) => (Math.abs(d[1] - az) < Math.abs(b[1] - az) ? d : b))[0]; hb.textContent = `ヒント：${dn}の ほうの そらを みてみよう`; }
        note('そこには ないみたい'); return;
      }
      st.find.done = true;
      const first = !book.found[st.find.id];
      if (first) { book.found[st.find.id] = new Date().toISOString().slice(0, 10); await store.set(key, book); }
      findBar.querySelector('b').textContent = `「${st.find.c.n}」を みつけた！`;
      findBar.querySelector('p').textContent = first ? 'せいざ ずかんに スタンプを おしたよ。' : 'まえにも みつけたね。';
      if (SKY_STORIES[st.find.id] && !findBar.querySelector('[data-act=skystory]')) { const c0 = st.find.c; findBar.querySelector('[data-act=skyquit]')?.before(h('button', { class: 'btn small go', 'data-act': 'skystory', type: 'button', onclick: () => openStory(c0, () => openPlanetarium(ctx)) }, '📖 おはなし')); } // 0.77.0
      draw();
    }
    findBtn.onclick = () => startFind();
    m._target = () => st.find && proj.find((p) => p.c.id === st.find.id)?.segs.flat().find((p) => p && p[0] > 60 && p[0] < W - 60 && p[1] > 0 && p[1] < H); // テスト用
    bookBtn.onclick = () => {
      const all = sky.findable, got = all.filter((c) => book.found[c.id]).length;
      openModal((m2) => {
        m2.className = 'modal sky book';
        m2.append(h('h2', {}, `📖 せいざ ずかん（${got} / ${all.length}）`),
          h('p', { class: 'body small' }, 'プラネタリウムの「みつけよう」で、きょうの よるの そらから さがすと スタンプが ふえるよ。見つけた せいざを おすと、おはなしが よめるよ。'),
          h('div', { class: 'skybook', 'data-scroll': '1' }, ...['はる', 'なつ', 'あき', 'ふゆ', 'いつも'].flatMap((s) => {
            const its = all.filter((c) => c.season === s);
            return [h('h3', { class: 'sec' }, s === 'いつも' ? 'いちねんじゅう' : `${s}の そら`), h('div', { class: 'skycards' }, ...its.map((c) => {
              const f = book.found[c.id];
              // 0.77.0：見つけた せいざは おすと おはなしが よめる
              const card = f ? h('button', { class: 'skycard got', type: 'button', 'data-story': c.id, onclick: () => openStory(c, () => bookBtn.onclick()) }, shape(c), h('b', {}, c.n), h('small', {}, f.replace(/-/g, '/')), SKY_STORIES[c.id] ? h('span', { class: 'skyread' }, '📖 おはなし') : null)
                : h('div', { class: 'skycard' }, h('div', { class: 'skyq' }, '？'), h('b', {}, '？？？'));
              return card;
            }))];
          })),
          h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', 'data-default': '', onclick: () => openPlanetarium(ctx) }, 'もどる')));
      });
    };
    // 0.77.0：せいざの おはなし（むかしの 人が 考えた おはなしと、見つけかた）
    function openStory(c, back) {
      const t = SKY_STORIES[c.id]; if (!t) return;
      const big = shape(c); big.classList.add('big');
      openModal((m3) => {
        m3.className = 'modal sky book story';
        m3.append(h('h2', {}, `📖 ${c.n}`),
          h('div', { class: 'skystory' }, big, h('div', {},
            h('h3', { class: 'sec' }, '📜 おはなし'), h('p', { class: 'body' }, t.story),
            h('h3', { class: 'sec' }, '🔭 見つけかた・まめちしき'), h('p', { class: 'body' }, t.tip),
            h('p', { class: 'body small skynote' }, 'おはなしは、むかしの 人が ほしを 見て 考えた ものだよ。くにや 本に よって ちがう おはなしも あるよ。'))),
          h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', 'data-default': '', onclick: back }, 'もどる')));
      });
    }
    const ro = new ResizeObserver(() => resize()); ro.observe(wrap);
    m._cleanup = () => { ro.disconnect(); stopPlay(); };
    requestAnimationFrame(resize);
  });
}
