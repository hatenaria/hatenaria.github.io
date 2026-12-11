// ハテナリア ホーム：🔁 まいトレ（0.58.0・仕様書「まいトレ 仕様書（第1段：けいさん）」）
// がっこうの いちばん ひだりの タブ。百ます（同じ ならびを 1しゅうかん）で、まいにち すこしずつ きたえる。
// 記録は `${bookId}/maitore` に。ほかの 子とは くらべない（じぶんの 記録だけ）。
export const MAITORE_VERSION = '0.62.0'; // 0.62.0：えいご タイピング（mt-typing.js）
import { typingSection, typeRuns, typeBest, TYPE_FORM } from './mt-typing.js?v=0.70.10';

// ------------------------------------------------------------------ 形（form）
// grid：たて（rows）と よこ（cols）の 数が まじわる ますに こたえる。sub は 上（cols）が ひかれる 数
// list：わりざん 100もん（rem は あまりも こたえる）
export const FORMS = {
  add10: { op: 'add', kind: 'grid', label: 'たしざん 10ます', short: '10ます', rows: [2, 1, 5], cols: [5, 0, 5] },
  add25: { op: 'add', kind: 'grid', label: 'たしざん 25ます', short: '25ます', rows: [5, 1, 9], cols: [5, 1, 9] },
  add100: { op: 'add', kind: 'grid', label: 'たしざん 百ます', short: '百ます', rows: [10, 0, 9], cols: [10, 0, 9] },
  sub10: { op: 'sub', kind: 'grid', label: 'ひきざん 10ます', short: '10ます', rows: [2, 0, 5], cols: [5, 5, 10] },
  sub25: { op: 'sub', kind: 'grid', label: 'ひきざん 25ます', short: '25ます', rows: [5, 1, 9], cols: [5, 10, 18] },
  sub100: { op: 'sub', kind: 'grid', label: 'ひきざん 百ます', short: '百ます', rows: [10, 0, 9], cols: [10, 10, 19] },
  mul100: { op: 'mul', kind: 'grid', label: 'かけざん 百ます', short: '百ます', rows: [10, 0, 9], cols: [10, 0, 9] },
  div100: { op: 'div', kind: 'list', label: 'わりざん 100もん', short: '100もん', rem: false },
  rem100: { op: 'div', kind: 'list', label: '百わり（あまりの ある わりざん）', short: '百わり', rem: true },
};
const SIGN = { add: '＋', sub: '−', mul: '×', div: '÷' };
const OP_NAME = { add: 'たしざん', sub: 'ひきざん', mul: 'かけざん', div: 'わりざん' };
// ステップ（その 子の 力に あわせて すすむ。ごうかく か 2しゅうかんで つぎへ）
const STEPS_G1 = ['add10', 'add25', 'add100', 'sub10', 'sub25', 'sub100'];
const STEPS = ['add100', 'sub100', 'mul100', 'div100', 'rem100'];
export const stepsFor = (g) => (g <= 1 ? STEPS_G1 : STEPS);
const STEP_DAYS = 14;
// 習ってから えらべる（その 学年より 上なら いつも えらべる）
const NEED = { mul100: ['math.g2.A.kuku', 2], div100: ['math.g3.A.div', 3], rem100: ['math.g3.A.rem', 3] };

// けいさん1分チャレンジ（算数アイランド v0.43.0 の スタジアム）へ：まいトレの 形 → 種目。記録は 島の スタジアムと 同じ 1つ
export const K1M_OF = { add10: 'add1', add25: 'add2', add100: 'add2', sub10: 'sub1', sub25: 'sub2', sub100: 'sub2', mul100: 'mul1', div100: 'div1', rem100: 'div4' };
const K1M_GRADES = { add1: [1], add2: [1], sub1: [1], sub2: [1], mul1: [2], div1: [3], div4: [3] };
/** その 子の スタジアムに その 種目が あるか（島の k1mWorlds と 同じ きまり。1年は 島の しゅもくに おきかえて くれる） */
export function k1mFor(form, g, settings = {}) {
  const id = K1M_OF[form]; if (!id) return null;
  const gs = K1M_GRADES[id], sc = settings?.stadium || 'grade';
  const ok = sc === 'all' ? true : sc === 'upto' ? gs[0] <= g : (gs.includes(g) || (g >= 5 && gs[0] >= 3 && gs[0] <= g));
  return ok ? id : null;
}
/** 目標タイム（びょう）。先生の せってい maitoreTarget[form] が あれば それ */
export function targetSec(form, g, settings = {}) {
  const t = settings?.maitoreTarget?.[form]; if (Number(t) > 0) return Number(t);
  if (form === 'add10' || form === 'sub10') return 30;
  if (form === 'add25' || form === 'sub25') return 75;
  if (form === 'div100') return g <= 3 ? 240 : 200;
  if (form === 'rem100') return g <= 3 ? 480 : 420;
  return g <= 2 ? 180 : g === 3 ? 150 : 120;
}

// ------------------------------------------------------------------ 日づけ・たね
const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayNum = (s) => { const [y, m, d] = String(s).split('-').map(Number); return Math.round(new Date(y, m - 1, d).getTime() / 86400000); };
export function mondayOf(d = new Date()) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ymd(x); }
function hash(s) { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

/** その 週の もんだい（冒険の書・週・形 から きまる。同じ 週は 何回 やっても 同じ） */
export function makeSheet(form, bookId, monday = mondayOf()) {
  const F = FORMS[form], r = rng(hash(`${bookId}|${monday}|${form}`));
  if (F.kind === 'grid') {
    const rows = shuffle(range(F.rows[1], F.rows[2]), r).slice(0, F.rows[0]);
    const cols = shuffle(range(F.cols[1], F.cols[2]), r).slice(0, F.cols[0]);
    const items = [];
    rows.forEach((a, i) => cols.forEach((b, j) => {
      const ans = F.op === 'add' ? a + b : F.op === 'sub' ? b - a : a * b;
      items.push({ i, j, a, b, q: ans, tag: F.op === 'sub' ? `sub:${b}-${a}` : F.op === 'add' ? `add:${Math.min(a, b)}+${Math.max(a, b)}` : `mul:${a}x${b}` });
    }));
    return { form, kind: 'grid', op: F.op, rows, cols, items };
  }
  const pool = [];
  if (!F.rem) { for (let b = 1; b <= 9; b++) for (let q = 0; q <= 9; q++) pool.push({ a: b * q, b, q, r: 0 }); } // 90だい
  else { for (let b = 2; b <= 9; b++) for (let q = 0; q <= 9; q++) for (let rr = 1; rr < b; rr++) pool.push({ a: b * q + rr, b, q, r: rr }); } // 360だい
  let list = shuffle(pool, r);
  if (list.length < 100) list = list.concat(shuffle(pool, r).slice(0, 100 - list.length));
  list = list.slice(0, 100).map((x) => ({ ...x, tag: `div:${x.a}/${x.b}` }));
  return { form, kind: 'list', op: 'div', rem: !!F.rem, items: list };
}

// ------------------------------------------------------------------ 記録
const KEY = (bookId) => `${bookId}/maitore`;
const blank = () => ({ runs: [], best: {}, days: [], step: 0, stepStart: null, passed: [], weekBest: {} });
export async function loadMt(store, bookId) { const x = (await store.get(KEY(bookId))) || blank(); return { ...blank(), ...x }; }
export async function doneToday(store, bookId) { const x = await store.get(KEY(bookId)); return !!(x && Array.isArray(x.days) && x.days.includes(ymd())); }
/** その 日に やった 回数 → コイン（1回目 10＋ぜんぶ せいかい 5、2〜5回目 3、6回目から 0） */
export function coinFor(nth, allRight) { return nth === 1 ? 10 + (allRight ? 5 : 0) : nth <= 5 ? 3 : 0; }

/** その 形を えらべるか（習って いるか・先生が とじて いないか） */
export function formOpen(form, g, learnedIds = [], closed = []) {
  if (g <= 1) return STEPS_G1.includes(form);
  if (STEPS_G1.includes(form) && !STEPS.includes(form)) return false;
  const nd = NEED[form]; if (!nd) return true;
  const [prefix, ug] = nd;
  if (g > ug) return true;
  if (g < ug) return false;
  if (closed.some((p) => p && (prefix.startsWith(p) || String(p).startsWith(prefix)))) return false;
  return learnedIds.some((id) => String(id).startsWith(prefix));
}

/** いまの ステップを きめる（2しゅうかん たったら すすむ）。かわったら true */
function settleStep(mt, g, open) {
  const steps = stepsFor(g);
  let changed = false;
  if (mt.step >= steps.length) { mt.step = steps.length - 1; changed = true; }
  if (!mt.stepStart) { mt.stepStart = ymd(); changed = true; }
  while (mt.step < steps.length - 1 && dayNum(ymd()) - dayNum(mt.stepStart) >= STEP_DAYS && open(steps[mt.step + 1])) { mt.step++; mt.stepStart = ymd(); changed = true; }
  return changed;
}

// ------------------------------------------------------------------ 画面
const fmt = (ms) => { const s = Math.round(ms / 100) / 10; return s >= 60 ? `${Math.floor(s / 60)}ふん ${Math.round(s % 60)}びょう` : `${s}びょう`; };

/**
 * まいトレの タブの 中身を body に かく。
 * ctx：{ h, openModal, closeModal, store, bookId, note, addCoin, grade, settings, learnedIds, back(), giveBadge(item), onDone() }
 */
export async function renderMaitore(body, ctx) {
  const { h, store, bookId, grade: g } = ctx;
  const mt = await loadMt(store, bookId);
  const open = (f) => formOpen(f, g, ctx.learnedIds || [], ctx.settings?.closedSkills || []);
  if (settleStep(mt, g, open)) await store.set(KEY(bookId), mt);
  const steps = stepsFor(g), cur = steps[mt.step];
  const forms = Object.keys(FORMS).filter(open);
  const rec = open(cur) ? cur : forms[0];
  const today = ymd(), nToday = mt.runs.filter((x) => x.day === today).length;
  const best = mt.best[rec];

  body.append(h('div', { class: 'mt-head' },
    h('span', { class: 'mt-days' }, `🔁 まいトレ ${mt.days.length + (mt.days.includes(today) ? 0 : 1)}にちめ`),
    h('span', { class: 'mt-today' }, nToday ? `きょう ${nToday}かい やったよ` : 'きょうは まだ だよ')));
  const passed = (mt.passed || []).includes(rec);
  body.append(h('div', { class: 'mt-rec' },
    h('div', { class: 'mt-rec-l' }, h('small', {}, passed ? 'きょうの おすすめ（ふくしゅう）' : `きょうの おすすめ・ステップ ${mt.step + 1}`), h('b', {}, FORMS[rec].label),
      h('small', {}, `めあて ${targetSec(rec, g, ctx.settings)}びょう　じこベスト ${best ? fmt(best.ms) : 'まだ ない'}`)),
    h('button', { class: 'btn go mt-start', 'data-act': 'mtgo', 'data-form': rec, 'data-default': '', onclick: () => play(ctx, rec) }, '▶ はじめる')));
  body.append(weekChart(h, mt, rec, g, ctx.settings));
  body.append(h('h3', { class: 'sec' }, '✏ ほかの けいさんを えらぶ'));
  body.append(h('div', { class: 'hopts mt-forms' }, ...forms.map((f) => h('button', { class: 'btn xmat' + (f === rec ? ' on' : ''), 'data-form': f, onclick: () => play(ctx, f) },
    `${SIGN[FORMS[f].op]} ${FORMS[f].label}`, mt.best[f] ? h('small', {}, `⭐ ${fmt(mt.best[f].ms)}`) : null))));
  await typingSection(body, ctx, mt);
  body.append(h('div', { class: 'hopts mt-more' },
    h('button', { class: 'btn xmat', disabled: '', 'data-act': 'mtflash' }, '⚡ フラッシュ', h('small', {}, 'じゅんびちゅう')),
    (() => { const k = ctx.goK1m && k1mFor(rec, g, ctx.settings); return h('button', { class: 'btn xmat', ...(k ? {} : { disabled: '' }), 'data-act': 'mt1min', onclick: () => k && ctx.goK1m(k) }, '⏱ 1ぷん チャレンジ', h('small', {}, k ? 'さんすうの しまで' : 'いまの けいさんには ないよ')); })(),
    h('button', { class: 'btn xmat', 'data-act': 'mtcal', onclick: () => openRecord(ctx) }, '📅 きろく')));
  body.append(h('p', { class: 'body small' }, 'おなじ ならびを 1しゅうかん（げつようから にちようまで） くりかえすよ。\nきのうの じぶんより はやく なるかな？'));
}

/** 今週の グラフ（月〜日。その 日の いちばん よい タイム） */
function weekChart(h, mt, form, g, settings) {
  const mon = mondayOf(), tgt = targetSec(form, g, settings) * 1000;
  const real = [...Array(7)].map((_, i) => { const [y, m, dd] = mon.split('-').map(Number); return ymd(new Date(y, m - 1, dd + i)); });
  const vals = real.map((day) => { const rs = mt.runs.filter((x) => x.day === day && x.form === form); return rs.length ? Math.min(...rs.map((x) => x.ms)) : null; });
  const max = Math.max(tgt * 1.3, ...vals.filter(Boolean));
  const W = 7 * 52 + 20, H = 150, base = 120, y = (v) => base - (v / max) * 100;
  const NS = 'http://www.w3.org/2000/svg', el = (t, a) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); return e; };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'mt-week', role: 'img', 'aria-label': 'こんしゅうの タイム' });
  const today = ymd();
  ['げつ', 'か', 'すい', 'もく', 'きん', 'ど', 'にち'].forEach((w, i) => {
    const x = 18 + i * 52, v = vals[i];
    if (v) { const r = el('rect', { x: x, y: y(v), width: 34, height: base - y(v), rx: 6, class: 'mt-bar' + (v <= tgt ? ' ok' : '') }); svg.append(r); const t = el('text', { x: x + 17, y: y(v) - 5, class: 'mt-bv' }); t.textContent = String(Math.round(v / 1000)); svg.append(t); }
    const t = el('text', { x: x + 17, y: base + 20, class: 'mt-wd' + (real[i] === today ? ' now' : '') }); t.textContent = w; svg.append(t);
  });
  svg.append(el('line', { x1: 8, x2: W - 6, y1: y(tgt), y2: y(tgt), class: 'mt-tgt' }));
  const lt = el('text', { x: W - 8, y: y(tgt) - 4, class: 'mt-tl' }); lt.textContent = 'めあて'; svg.append(lt);
  return h('div', { class: 'mt-chart' }, h('small', {}, `こんしゅうの ${FORMS[form].label}（びょう。ひくい ほど はやい）`), svg);
}

/** きろく：つきの カレンダーと、しゅうごとの いちばん */
function openRecord(ctx) {
  const { h, openModal, store, bookId } = ctx;
  openModal(async (m) => {
    m.className = 'modal build school mt';
    const mt = await loadMt(store, bookId);
    const now = new Date(), y = now.getFullYear(), mo = now.getMonth();
    const first = new Date(y, mo, 1), nd = new Date(y, mo + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
    const cnt = {}; for (const r of mt.runs) cnt[r.day] = (cnt[r.day] || 0) + 1;
    const cells = [...Array(lead)].map(() => h('span', { class: 'mt-cd blank' }));
    for (let d = 1; d <= nd; d++) {
      const k = `${y}-${pad(mo + 1)}-${pad(d)}`, n = cnt[k] || (mt.days.includes(k) ? 1 : 0);
      cells.push(h('span', { class: 'mt-cd' + (n ? ' on' : '') + (n >= 3 ? ' lots' : '') + (k === ymd() ? ' now' : ''), title: n ? `${n}かい` : '' }, h('i', {}, String(d)), n ? h('b', {}, '🔁') : null));
    }
    const forms = [...new Set(mt.runs.filter((r) => r.kind !== 'type').map((r) => r.form))];
    const lines = forms.map((f) => {
      const wk = {}; for (const r of mt.runs) if (r.form === f && r.correct === r.total) { const w = mondayOf(new Date(r.day + 'T12:00')); wk[w] = Math.min(wk[w] ?? Infinity, r.ms); }
      const ws = Object.keys(wk).sort().slice(-8);
      return h('div', { class: 'mt-wl' }, h('b', {}, FORMS[f]?.label || f), h('span', {}, ws.map((w) => `${Number(w.slice(5, 7))}/${Number(w.slice(8))}〜 ${fmt(wk[w])}`).join('　') || 'まだ ぜんぶ せいかいの きろくが ないよ'));
    });
    // 0.62.0：えいご タイピング（しゅうごとの いちばん おおい 文字数）
    const tw = {}; for (const r of typeRuns(mt)) { const w = mondayOf(new Date(r.day + 'T12:00')); tw[w] = Math.max(tw[w] || 0, r.chars || 0); }
    const tws = Object.keys(tw).sort().slice(-8);
    if (tws.length) lines.push(h('div', { class: 'mt-wl' }, h('b', {}, '🔤 えいご タイピング（1ぷん）'), h('span', {}, tws.map((w) => `${Number(w.slice(5, 7))}/${Number(w.slice(8))}〜 ${tw[w]}もじ`).join('　'))));
    m.append(h('h2', {}, '📅 まいトレの きろく'),
      h('div', { 'data-scroll': '1', class: 'room-body' },
        h('h3', { class: 'sec' }, `${mo + 1}がつ（やった ひ：${mt.days.length}にち）`),
        h('div', { class: 'mt-cal' }, ...['げ', 'か', 'す', 'も', 'き', 'ど', 'に'].map((w) => h('span', { class: 'mt-cw' }, w)), ...cells),
        h('h3', { class: 'sec' }, 'しゅうごとの いちばん（ぜんぶ せいかいの とき）'), ...(lines.length ? lines : [h('p', { class: 'body small' }, 'まだ きろくが ないよ。')])),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', 'data-default': '', onclick: () => ctx.back() }, 'もどる')));
  });
}

// ------------------------------------------------------------------ とく
function play(ctx, form) {
  const { h, openModal, bookId } = ctx;
  const sheet = makeSheet(form, bookId);
  const F = FORMS[form];
  // こたえる らん（slot）：grid は ます 1つに 1つ。list は 商 と（あまりの とき）あまり
  const slots = [];
  sheet.items.forEach((it, p) => { slots.push({ p, part: 'q', ans: String(it.q) }); if (sheet.kind === 'list' && sheet.rem) slots.push({ p, part: 'r', ans: String(it.r) }); });
  const st = { phase: 'ready', cur: 0, typed: '', vals: slots.map(() => ''), t0: 0, ms: 0, order: slots.map((_, i) => i), oi: 0, round: 1, first: null, keyFn: null };

  openModal((m) => {
    m.className = 'modal mt-play' + (sheet.kind === 'grid' ? ' grid' : ' list') + (sheet.items.length <= 25 ? ' small' : '');
    m.dataset.noclose = '1';
    const timer = h('span', { class: 'mt-timer' }, '0.0');
    const quit = h('button', { class: 'btn small', 'data-act': 'mtquit', onclick: () => askQuit() }, '✕ やめる');
    const head = h('div', { class: 'mt-phead' }, h('b', {}, `${SIGN[F.op]} ${F.label}`), timer, quit);
    const board = h('div', { class: 'mt-board', 'data-scroll': '1' });
    const els = [];
    if (sheet.kind === 'grid') {
      const n = sheet.cols.length;
      board.style.setProperty('--n', String(n + 1));
      board.append(h('span', { class: 'mt-c corner' }, SIGN[F.op]), ...sheet.cols.map((b) => h('span', { class: 'mt-c hd' }, String(b))));
      sheet.rows.forEach((a, i) => {
        board.append(h('span', { class: 'mt-c hd' }, String(a)));
        for (let j = 0; j < n; j++) { const e = h('span', { class: 'mt-c in', 'data-slot': String(i * n + j) }); e.addEventListener('pointerdown', () => tapSlot(i * n + j)); els.push(e); board.append(e); }
      });
    } else {
      let si = 0;
      sheet.items.forEach((it, p) => {
        const q = h('span', { class: 'mt-a', 'data-slot': String(si) }); const qi = si++; q.addEventListener('pointerdown', () => tapSlot(qi)); els.push(q);
        let r = null; if (sheet.rem) { r = h('span', { class: 'mt-a', 'data-slot': String(si) }); const ri = si++; r.addEventListener('pointerdown', () => tapSlot(ri)); els.push(r); }
        board.append(h('div', { class: 'mt-li' }, h('i', {}, String(p + 1)), h('span', { class: 'mt-ex' }, `${it.a} ÷ ${it.b} ＝`), q, r ? h('span', { class: 'mt-amari' }, 'あまり') : null, r));
      });
    }
    const keys = h('div', { class: 'mt-keys' }, ...['7', '8', '9', '4', '5', '6', '1', '2', '3', '⌫', '0', '➜'].map((k) =>
      h('button', { class: 'btn mt-k' + (k === '➜' ? ' go' : ''), type: 'button', 'data-key': k, tabindex: '-1', onpointerdown: (e) => { e.preventDefault(); press(k === '⌫' ? 'Backspace' : k === '➜' ? 'Enter' : k); } }, k)));
    const cover = h('div', { class: 'mt-cover' }, h('p', {}, `めあて ${targetSec(form, ctx.grade, ctx.settings)}びょう`), h('b', { class: 'mt-count' }, 'よーい'));
    m.append(head, h('div', { class: 'mt-main' }, board, keys), cover);

    const paint = () => {
      els.forEach((e, k) => { e.textContent = k === st.cur && st.phase === 'go' ? st.typed : st.vals[k]; e.classList.toggle('cur', k === st.cur && st.phase === 'go'); });
      const e = els[st.cur]; if (e && st.phase === 'go') e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    const tick = () => { if (st.phase !== 'go' || !m.isConnected) return; timer.textContent = ((performance.now() - st.t0) / 1000).toFixed(1); requestAnimationFrame(tick); };
    const commit = () => {
      st.vals[st.cur] = st.typed; st.typed = '';
      st.oi++;
      if (st.oi >= st.order.length) return finishRound();
      st.cur = st.order[st.oi]; paint();
    };
    const tapSlot = (k) => { if (st.phase !== 'go') return; const oi = st.order.indexOf(k); if (oi < 0) return; if (st.typed) st.vals[st.cur] = st.typed; st.typed = ''; st.oi = oi; st.cur = k; paint(); };
    const press = (k) => {
      if (st.phase !== 'go') return;
      if (/^[0-9]$/.test(k)) {
        if (st.typed.length >= 3) return;
        st.typed += k; paint();
        if (st.typed.length >= slots[st.cur].ans.length) commit(); // こたえの けた数で つぎへ（はやく うっても まざらない）
      } else if (k === 'Backspace') { if (st.typed) st.typed = st.typed.slice(0, -1); else if (st.oi > 0) { st.oi--; st.cur = st.order[st.oi]; st.typed = ''; st.vals[st.cur] = ''; } paint(); }
      else if (k === 'Enter') { if (st.typed) commit(); }
    };
    const probOk = (p) => slots.every((s, k) => s.p !== p || st.vals[k] === s.ans);
    const finishRound = () => {
      if (st.round === 1) { st.ms = Math.round(performance.now() - st.t0); st.first = sheet.items.map((_, p) => probOk(p)); }
      st.phase = 'check';
      const wrongSlots = slots.map((s, k) => k).filter((k) => !probOk(slots[k].p));
      els.forEach((e, k) => { e.classList.remove('cur'); e.classList.toggle('ng', !probOk(slots[k].p)); e.classList.toggle('ok', probOk(slots[k].p)); });
      if (!wrongSlots.length || st.round >= 3) return showResult(wrongSlots);
      const n = new Set(wrongSlots.map((k) => slots[k].p)).size;
      const bar = h('div', { class: 'mt-redo' }, h('p', {}, st.round === 1 ? `ちがった ところが ${n}こ あるよ。そこだけ もう いちど やってみよう！` : `まだ ${n}こ ちがうよ。もう いちど！`),
        h('button', { class: 'btn go', 'data-act': 'mtredo', onclick: () => { bar.remove(); startRedo(wrongSlots); } }, '✏ やりなおす'));
      m.append(bar); requestAnimationFrame(() => bar.querySelector('button').focus());
    };
    const startRedo = (ks) => {
      st.round++; st.order = ks; st.oi = 0; st.cur = ks[0]; st.typed = '';
      ks.forEach((k) => { st.vals[k] = ''; els[k].classList.remove('ng'); });
      st.phase = 'go'; paint();
    };
    const showResult = async (left) => {
      if (left.length) left.forEach((k) => { els[k].textContent = slots[k].ans; els[k].classList.add('shown'); });
      await new Promise((r) => setTimeout(r, left.length ? 900 : 350));
      done();
    };
    const askQuit = () => {
      if (st.phase === 'result') return;
      const was = st.phase; st.phase = 'pause';
      const box = h('div', { class: 'mt-ask' }, h('p', {}, 'とちゅうで やめる？\nいまの きろくは のこらないよ。'),
        h('div', { class: 'row' },
          h('button', { class: 'btn', 'data-act': 'mtcontinue', onclick: () => { box.remove(); st.phase = was; if (was === 'go') { st.t0 += performance.now() - pausedAt; tick(); } paint(); } }, 'つづける'),
          h('button', { class: 'btn go', 'data-act': 'mtstop', onclick: () => { cleanup(); ctx.back(); } }, 'やめる')));
      const pausedAt = performance.now();
      m.append(box); requestAnimationFrame(() => box.querySelector('[data-act=mtcontinue]').focus());
    };
    // キー：数字・Backspace・Enter・Esc（ほかの 画面の キー操作より さきに うけとる）
    const onKey = (e) => {
      if (!m.isConnected) return cleanup();
      const ask = m.querySelector('.mt-ask, .mt-redo');
      if (ask) { // ボタンの えらびは 小窓の ふつうの キー操作に まかせる。Esc は つづける
        if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); const c = ask.querySelector('[data-act=mtcontinue]'); if (c) c.click(); }
        return;
      }
      if (st.phase === 'result') return;
      const k = e.key;
      if (k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); askQuit(); return; }
      if (/^[0-9]$/.test(k) || k === 'Backspace' || k === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat || k === 'Backspace') press(k); return; }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); }
    };
    const cleanup = () => { window.removeEventListener('keydown', onKey, true); st.phase = st.phase === 'result' ? 'result' : 'gone'; };
    window.addEventListener('keydown', onKey, true);

    const done = async () => {
      st.phase = 'result'; cleanup(); st.phase = 'result';
      const res = await saveRun(ctx, form, sheet, st.ms, st.first);
      showResultScreen(ctx, form, res);
    };
    // よーい（3・2・1）
    const cnt = cover.querySelector('.mt-count');
    let n = 3; const step = () => {
      if (!m.isConnected) return cleanup();
      if (st.phase === 'pause') return setTimeout(step, 200);
      if (n > 0) { cnt.textContent = String(n); n--; setTimeout(step, 700); return; }
      cover.remove(); st.phase = 'go'; st.t0 = performance.now(); paint(); tick();
    };
    setTimeout(step, 600);
    paint();
    m._key = () => !m.querySelector('.mt-ask, .mt-redo'); // とく あいだの 矢印・Enter は つかわない
  });
}

/** 1回の 記録を のこし、コイン・ベスト・ステップ・バッジを きめる */
async function saveRun(ctx, form, sheet, ms, first) {
  const { store, bookId, grade: g } = ctx;
  const today = ymd(), total = first.length, correct = first.filter(Boolean).length, all = correct === total;
  const miss = sheet.items.filter((_, p) => !first[p]).map((x) => x.tag).slice(0, 20);
  const tgt = targetSec(form, g, ctx.settings) * 1000, pass = all && ms <= tgt;
  let out = {};
  await store.update(KEY(bookId), (x) => {
    const mt = { ...blank(), ...(x || {}) };
    const before = mt.runs.filter((r) => r.day === today).length;
    const prev = mt.best[form] || null;
    mt.runs = [...mt.runs, { day: today, kind: 'hyaku', form, ms, correct, total, firstCorrect: correct, miss, at: Date.now() }].slice(-200);
    if (!mt.days.includes(today)) mt.days = [...mt.days, today];
    const newBest = all && (!prev || ms < prev.ms);
    if (newBest) mt.best = { ...mt.best, [form]: { ms, day: today } };
    const steps = stepsFor(g);
    let stepUp = false, newPass = false;
    if (pass && !(mt.passed || []).includes(form)) { mt.passed = [...(mt.passed || []), form]; newPass = true; }
    if (pass && steps[mt.step] === form && mt.step < steps.length - 1) { mt.step++; mt.stepStart = today; stepUp = true; }
    out = { nth: before + 1, ms, correct, total, all, pass, newPass, prev, newBest, stepUp, next: stepUp ? steps[mt.step] : null, days: mt.days.length, miss };
    return mt;
  }, { fallback: blank() });
  out.coin = coinFor(out.nth, out.all);
  if (out.coin && ctx.addCoin) await ctx.addCoin(out.coin);
  const badges = [];
  if (out.newPass) badges.push({ id: `pass-${form}`, name: `${FORMS[form].label} ごうかく`, kind: 'badge' });
  for (const d of [5, 10, 20]) if (out.days === d && out.nth === 1) badges.push({ id: `days-${d}`, name: `まいトレ ${d}にち`, kind: 'trophy' });
  for (const b of badges) if (ctx.giveBadge) await ctx.giveBadge({ appId: 'maitore', subject: 'math', img: '', ...b });
  out.badges = badges;
  if (ctx.report) ctx.report({ form, ms, correct, total, miss }); // 0.62.0：クラスの 先生へ（GAS 2.35.0「まいトレ」シート）
  if (ctx.onDone) ctx.onDone(out);
  return out;
}

function showResultScreen(ctx, form, r) {
  const { h, openModal } = ctx;
  openModal((m) => {
    m.className = 'modal build school mt mt-res';
    const rate = Math.round((r.correct / r.total) * 100);
    const lines = [
      h('div', { class: 'mt-big' }, h('span', {}, '⏱ タイム'), h('b', {}, fmt(r.ms))),
      h('div', { class: 'mt-big' }, h('span', {}, '✔ 1かいめで せいかい'), h('b', {}, `${r.correct} / ${r.total}（${rate}%）`)),
    ];
    const msgs = [];
    if (r.newBest) msgs.push(r.prev ? `⭐ ベスト こうしん！（まえは ${fmt(r.prev.ms)}）` : '⭐ はじめての ベスト きろく！');
    else if (r.prev && r.all) msgs.push(`じこベストは ${fmt(r.prev.ms)}。あと ${fmt(Math.max(0, r.ms - r.prev.ms))}！`);
    if (!r.all) msgs.push('ぜんぶ せいかいの とき、ベストに なるよ。');
    if (r.newPass) msgs.push(`🏅 ${FORMS[form].label} ごうかく！ かざりだなに バッジが ならんだよ。`);
    if (r.stepUp && r.next) msgs.push(`つぎの ステップは「${FORMS[r.next].label}」だよ。`);
    for (const b of r.badges.filter((x) => x.id.startsWith('days'))) msgs.push(`🏆 ${b.name}！ つづけて えらいね。`);
    msgs.push(r.coin ? `🪙${r.coin} もらったよ。` : 'きょうの コインは もう おしまい。きろくは のこるよ。');
    m.append(h('h2', {}, `🔁 ${FORMS[form].label}`), ...lines, h('p', { class: 'body mt-msgs' }, msgs.join('\n')),
      (() => { const k = ctx.goK1m && k1mFor(form, ctx.grade, ctx.settings); return k ? h('div', { class: 'mt-k1m' }, h('span', {}, 'ちがう もんだいでも できるかな？'),
        h('button', { class: 'btn go small', 'data-act': 'mtk1m', 'data-k1m': k, onclick: () => ctx.goK1m(k) }, '⏱ けいさん1ぷんにも ちょうせん！')) : null; })(),
      h('div', { class: 'row end' },
        h('button', { class: 'btn', 'data-act': 'mtend', onclick: () => ctx.back() }, 'おわる'),
        h('button', { class: 'btn go', 'data-act': 'mtagain', 'data-default': '', onclick: () => play(ctx, form) }, '🔁 もう いっかい')));
  });
}
