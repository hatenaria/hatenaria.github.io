// しゃかいの しま：学習の しくみ（エリアの 画面・出題・☆★・チャレンジ ノート・宿題）
// 地図を 歩く 部分は index.html。ここは window.SH から 呼ばれる。
import { mountQuestion, QUIZ_KIT_VERSION } from '../common/quiz-kit.js';
import { learnedUpTo } from '../common/kanji-grade.js';
import * as Rv from '../common/review.js'; // 13-6：間を あけた ふくしゅう（タグごとの 安定度 S）
import { UNITS, PLACES_INFO } from './data/units.js';
import * as JP from './data/q-japan.js';
import * as M3 from './data/q-map3.js';
import * as W5 from './data/q-world5.js';
import * as H6 from './data/q-hist6.js';

const $ = (s) => document.querySelector(s);
const GENS = [M3, JP, W5, H6]; // 問題を つくる もの（学年が ふえたら ここに 足す）
const TAGS = Object.assign({}, ...GENS.map((g) => g.TAGS));
const genOf = (tag) => GENS.find((g) => g.TAGS[tag]);
const IMGV = '?v=0.1.1';
const img = (n) => `assets/island/${n}.webp${IMGV}`;
// エリアの 中の 背景（画像依頼セット06）
const BG = { oka: 'amap_oka', nohara: 'amap_nohara', minato: 'amap_minato', stadium: 'stadium_bg_shakai', tou: 'tou_okujo' };
const FLOOR_BG = { 1: 'tou_1f', 2: 'tou_2f', 3: 'tou_3f', 4: 'tou_okujo' };
const setBg = (el, n) => { el.style.backgroundImage = n ? `url(${img(n)})` : ''; el.classList.toggle('bg', !!n); };
const FLOOR = { 1: '1かい（{縄文|じょうもん}〜{平安|へいあん}）', 2: '2かい（{鎌倉|かまくら}〜{江戸|えど}）', 3: '3かい（{明治|めいじ}〜{戦後|せんご}）', 4: '{屋上|おくじょう}' };
const PER = 5;          // 1コースの 問題数
const CLEAR = 4;        // ☆：5問中 4問 以上を 自分で（ヒントなし・1回で）
const DAY = 864e5;

// ---------- 保存（冒険の書ごと。単独モードは この画面の 中だけ） ----------
let S = { soloGrade: 4, course: {}, miss: {}, notes: {}, mem: {}, seen: {} };
async function load() {
  try { const v = await Island.loadState(); if (v && typeof v === 'object') S = Object.assign(S, v); } catch (e) { /* 単独モード */ }
}
let saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { Island.saveState(S); } catch (e) { /* なにも しない */ } }, 300); }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function grade() { return Island.connected && Island.grade ? Island.grade : S.soloGrade; }
export function setSoloGrade(g) { S.soloGrade = g; save(); refreshFr(); }
const R = () => JP.RW;
// ふりがな（仕様書2-5）：{漢字|よみ} を、まだ 習って いない 字が あるか、ふりがなの 設定が「つける」なら ruby に する
export function furi() { return Island.connected ? Island.furigana !== false : S.soloFuri !== false; }
export function F(s) {
  const L = learnedUpTo(grade()), on = furi();
  return String(s ?? '').replace(/\{([^|{}]+)\|([^{}]+)\}/g, (m, k, y) => (on || [...k].some((c) => /[一-鿿]/.test(c) && !L.has(c)) ? m : k));
}
/** 問題の 中の 子どもが 読む 文に F を かける（答え・SVG は そのまま） */
function prepQ(q) {
  const f = (o) => (o && typeof o === 'object' ? { ...o, label: F(o.label) } : F(o));
  return { ...q, prompt: F(q.prompt), hints: (q.hints || []).map(F), ...(q.options ? { options: q.options.map(f) } : {}), ...(q.items ? { items: q.items.map(f) } : {}), ...(q.pairs ? { pairs: q.pairs.map((x) => x.map(f)) } : {}), ...(q.groups ? { groups: q.groups.map(F) } : {}) };
}

// ---------- 単元と コース ----------
/** その 学年で 見える 単元（自分の 学年と 下の 学年＝ふくしゅう） */
export function unitsFor(place) { return UNITS.filter((u) => u.place === place && (u.grade <= grade() || place === 'stadium')); }
/** 地図で 入れる 所（あそべる 単元が 1つでも ある）。スタジアムは 3〜6年の だれでも */
/** 宿題から ?start=単元ID か コースID（13-4）。見つかれば そのコースを はじめる */
export async function startById(id, hw = null) {
  const cu = UNITS.find((u) => u.courses.some((c) => c.id === id));
  const u = cu || UNITS.find((x) => x.id === id);
  if (!u) return false;
  const c = cu ? u.courses.find((x) => x.id === id) : (u.courses.find((x) => starOf(x.id) < 1) || u.courses[0]);
  curPlace = u.place;
  await startCourse(u, c, { hw });
  return !!L;
}
export function placeReady(place) { return place === 'annai' || (grade() >= 3 && UNITS.some((u) => u.place === place)); }
async function courseOpen(c) {
  if (Island.mode !== 'school') return true;
  try { return await Island.isUnitOpen(c.id); } catch (e) { return true; }
}
const starOf = (cid) => (S.course[cid] && S.course[cid].star) || 0;
function unitStar(u) { return Math.min(...u.courses.map((c) => starOf(c.id))); }

// ---------- エリアの 画面 ----------
let curPlace = null;
export async function openPlace(place) {
  curPlace = place;
  const box = $('#areaBody'), info = PLACES_INFO[place];
  $('#areaTitle').innerHTML = rubyHtml(F(info.ruby));
  box.innerHTML = '';
  const list = unitsFor(place);
  if (grade() < 3) { box.innerHTML = '<p>しゃかいの べんきょうは 3年生から だよ。</p>'; }
  else if (!list.length) { box.innerHTML = '<p>ここは まだ じゅんびちゅう だよ。<br>もうすこし まってね。</p>'; }
  for (const u of list.sort((a, b) => b.grade - a.grade || (a.floor || 0) - (b.floor || 0) || a.id.localeCompare(b.id))) {
    const sec = document.createElement('section'); sec.className = 'unit';
    const us = unitStar(u);
    sec.innerHTML = `<h3>${u.floor ? `<span class="tagr fl">${rubyHtml(F(FLOOR[u.floor]))}</span>` : ''}${u.grade < grade() ? '<span class="tagr">ふくしゅう</span>' : u.grade > grade() ? '<span class="tagr">ちょうせん</span>' : ''}${rubyHtml(F(`${u.grade}{年|ねん}　` + u.ruby))} <span class="ust">${us === 2 ? '★' : us === 1 ? '☆' : ''}</span></h3>`;
    const row = document.createElement('div'); row.className = 'courses';
    for (const c of u.courses) {
      const open = await courseOpen(c), st = starOf(c.id);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cbtn' + (c.boss ? ' boss' : '') + (open ? '' : ' shut');
      b.innerHTML = `<span class="cno">${c.id.split('#')[1]}</span><span class="cnm">${rubyHtml(F(c.ruby))}</span><span class="cst">${st === 2 ? '★' : st === 1 ? '☆' : '・'}</span>`;
      b.addEventListener('click', () => { if (!open) { toast('せんせいが まだ ひらいて いないよ。'); return; } startCourse(u, c); });
      row.appendChild(b);
    }
    sec.appendChild(row); box.appendChild(sec);
  }
  setBg($('#area'), BG[place]);
  $('#area').classList.add('on');
  setTimeout(() => box.querySelector('.cbtn:not(.shut)')?.focus(), 30);
}
export function closePlace() { $('#area').classList.remove('on'); window.SHMAP?.resume(); }

// ---------- 出題 ----------
let L = null; // いまの れんしゅう
function rnd() { return Math.random(); }
function makeSet(tags, n, opts = {}) {
  const avoid = new Set(), out = [];
  const T = tags.length > n ? tags.slice().sort(() => rnd() - 0.5) : tags; // タグが 多い ときは まぜて えらぶ
  for (let i = 0; i < n; i++) {
    out.push(newQ(T[i % T.length], avoid, opts));
  }
  return opts.keepOrder ? out : out.sort(() => rnd() - 0.5);
}
/** 1問 つくる。同じ タグでも まだ 出て いない 問題を 先に（13-6） */
function newQ(tag, avoid, opts = {}) {
  const g = genOf(tag), seen = new Set(S.seen[tag] || []);
  let q = null;
  for (let k = 0; k < 8; k++) { q = g.makeQuestion(tag, { R: R(), rnd, avoid, ...opts }); if (!seen.has(q.id)) break; }
  return q;
}
function markSeen(q) { if (!q.tag) return; const a = (S.seen[q.tag] = (S.seen[q.tag] || []).filter((x) => x !== q.id)); a.push(q.id); if (a.length > 120) a.splice(0, a.length - 120); }
async function startCourse(u, c, o = {}) {
  let tags = c.tags, units = null;
  if (c.mix === 'open') { // 屋上：開いて いる 単元だけを まぜる
    units = [];
    for (const x of UNITS.filter((v) => v.place === u.place && v.grade === u.grade && v.id !== u.id)) if (/\.u\d+$/.test(x.id) && await courseOpen(x.courses[0])) units.push(+x.id.match(/\.u(\d+)$/)[1]);
    if (!units.length) { toast('まだ ひらいて いる かいが ないよ。'); return; }
    if (!tags.length) tags = units.flatMap((n) => H6.tagsOfUnit(n));
  }
  const qs = makeSet(tags, PER, { form: c.form, units });
  run({ mode: 'course', unit: u, course: c, qs, units, hw: o.hw || null, title: `${u.grade}{年|ねん}　${u.ruby}　${c.ruby}` });
}
function run(o) {
  L = { ...o, i: 0, res: [], t0: performance.now(), redoAdded: false };
  setBg($('#lesson'), o.unit ? (o.unit.floor ? FLOOR_BG[o.unit.floor] : BG[o.unit.place]) : null);
  $('#area').classList.remove('on'); $('#lesson').classList.add('on');
  $('#lTitle').innerHTML = rubyHtml(F(o.title));
  show();
}
let ctl = null;
function show() {
  const q = L.qs[L.i];
  $('#lDots').innerHTML = L.qs.map((x, k) => `<i class="${k < L.i ? (L.res[k].status === 'self' ? 'ok' : 'hl') : k === L.i ? 'now' : ''}${x.redo ? ' redo' : ''}"></i>`).join('');
  markSeen(q);
  $('#lNext').hidden = true; $('#lExp').hidden = true; $('#lHint').hidden = !(q.hints && q.hints.length);
  ctl?.destroy();
  ctl = mountQuestion($('#lQ'), prepQ(q), { onAnswer, furigana: 'show' });
  setTimeout(() => { if (q.media && q.media.img) { const im = $('#lQ .qk-media img'); if (im) im.classList.add('kigo'); } }, 0);
}
function onAnswer(r) {
  const q = L.qs[L.i];
  if (r.correct) {
    const status = r.tries === 1 && !r.hintsUsed ? 'self' : 'hint';
    finishQ(q, status); tone(status === 'self' ? [659, 880] : [523, 659], 0.15);
  } else if (q.retry !== false && ctl.hintsLeft) { // 13-1：ヒント → もう一度（覚えて 答える 問題は すぐ 解説と 答え）
    tone([330, 262], 0.15); ctl.hint(); ctl.retry(); $('#lHint').hidden = !ctl.hintsLeft;
  } else {
    tone([330, 262], 0.15); ctl.reveal(); finishQ(q, 'review');
  }
}
function finishQ(q, status) {
  L.res.push({ q, status });
  if (q.expl) { $('#lExp').innerHTML = (status === 'self' ? '⭕ ' : '💡 ') + rubyHtml(F(q.expl)); $('#lExp').hidden = false; }
  noteAfter(q.tag, status);
  // 13-6 その場で やり直し：まちがえた タグは、セットの おわりに 同じ タグの ちがう 問題を もう1問（最大2問。☆には 数えない）
  if (L.i === L.qs.length - 1 && !L.redoAdded) {
    L.redoAdded = true;
    const miss = [...new Set(L.res.filter((r) => r.status !== 'self' && !r.q.redo).map((r) => r.q.tag))].slice(0, 2);
    const used = new Set(L.qs.map((x) => x.id));
    for (const t of miss) { let q2 = null; for (let k = 0; k < 8; k++) { q2 = newQ(t, new Set(), { units: L.units }); if (!used.has(q2.id)) break; } if (q2 && !used.has(q2.id)) { q2.redo = true; L.qs.push(q2); } }
  }
  $('#lHint').hidden = true; $('#lNext').hidden = false;
  $('#lNext').textContent = L.i + 1 < L.qs.length ? 'つぎへ ▶' : 'けっかを 見る';
  setTimeout(() => $('#lNext').focus(), 50);
}
$('#lHint').addEventListener('click', () => { if (!ctl) return; ctl.hint(); $('#lHint').hidden = !ctl.hintsLeft; });
$('#lNext').addEventListener('click', () => { L.i++; if (L.i < L.qs.length) show(); else result(); });
$('#lQuit').addEventListener('click', () => { ctl?.destroy(); ctl = null; $('#lesson').classList.remove('on'); if (L.mode === 'course') openPlace(curPlace); else window.SHMAP?.resume(); L = null; });

// ---------- チャレンジ ノート・ふくしゅう（共通仕様書 13-2・13-6） ----------
// ノートに 入る：同じ タグを 2週間に 2回 まちがえる。
// ノートから 出る：日を あけた ふくしゅうで ヒントなしで 正解し、安定度 S が 7日 以上に なった とき（review.js の wouldClear）
function noteAfter(tag, status) {
  if (!tag) return;
  const now = Date.now(), N = S.notes[tag], r = status === 'self' ? 'self' : status === 'hint' ? 'hint' : 'miss';
  if (r === 'self' && N && !N.cleared && Rv.wouldClear(S.mem[tag], 'self')) { N.cleared = true; N.clearedAt = now; (L.noteDone = L.noteDone || []).push(tag); }
  Rv.update(S.mem, tag, r);
  if (r !== 'self') {
    const m = (S.miss[tag] = (S.miss[tag] || []).filter((t) => now - t < 14 * DAY)); m.push(now);
    if (m.length >= 2 && (!N || N.cleared)) { S.notes[tag] = { since: today(), cleared: false }; S.miss[tag] = []; (L.noteNew = L.noteNew || []).push(tag); }
  }
  save();
}
const dueNow = () => Rv.dueTags(S.mem, { notes: S.notes, known: Object.keys(TAGS) });
export function reviewCount() { return dueNow().length; }
/** きょうの ふくしゅう（R が 0.9 を 下回った タグ。ノートの タグが 先） */
export function startReview(n = PER, hw = null) {
  const tags = dueNow(); if (!tags.length) return false;
  const qs = makeSet(tags.slice(0, Math.max(1, n)), Math.max(1, Math.min(20, n)), { keepOrder: true });
  run({ mode: 'review', hw, qs, title: '🔁 きょうの ふくしゅう' });
  return true;
}
const activeNotes = () => Object.entries(S.notes).filter(([t, n]) => !n.cleared && TAGS[t]).map(([t]) => t);
function notesForRecord() {
  const lim = Date.now() - 30 * DAY;
  return Object.entries(S.notes).filter(([t, n]) => TAGS[t] && (!n.cleared || (n.clearedAt || 0) >= lim))
    .slice(-50).map(([tag, n]) => ({ tag, label: TAGS[tag].label, since: n.since, cleared: !!n.cleared }));
}
/** ノートの れんしゅう（n 問）。宿題の 順（13-4）：①ノートで きょう ふくしゅう ②ノート以外で きょう ふくしゅう ③ノートの のこり ④発展もんだい */
export function startNote(n = PER, hw = null) {
  n = Math.max(1, Math.min(20, n));
  const notes = activeNotes(), due = dueNow();
  const seq = [...due.filter((t) => notes.includes(t)), ...due.filter((t) => !notes.includes(t)), ...notes.filter((t) => !due.includes(t))];
  const mine = Object.keys(TAGS).filter((t) => TAGS[t].grade === grade());
  const advPool = mine.length ? mine : Object.keys(TAGS).filter((t) => TAGS[t].grade <= grade());
  if (!seq.length && !advPool.length) return false;
  const avoid = new Set(), qs = [];
  for (let i = 0; i < n; i++) {
    if (i < seq.length) qs.push(newQ(seq[i], avoid));
    else if (seq.length && i < seq.length * 2) qs.push(newQ(seq[i - seq.length], avoid)); // のこりが 少ない ときは もう1回り
    else if (advPool.length) { const q = newQ(advPool[Math.floor(rnd() * advPool.length)], avoid, { adv: true }); q.adv = true; qs.push(q); }
  }
  const adv = !seq.length;
  run({ mode: 'note', adv, hw, qs, title: adv ? '🚀 チャレンジ もんだい' : '📒 チャレンジ ノート' });
  return true;
}
export function noteList() { return activeNotes().map((t) => ({ tag: t, label: rubyHtml(F(TAGS[t].ruby || TAGS[t].label)), since: S.notes[t].since, when: Rv.whenText(S.mem[t]) })); }

// ---------- けっか ----------
async function result() {
  ctl?.destroy(); ctl = null;
  const main = L.res.filter((r) => !r.q.redo), n = main.length, self = main.filter((r) => r.status === 'self').length, lines = [];
  const redo = L.res.filter((r) => r.q.redo);
  lines.push(`${n}もん{中|ちゅう} ${self}もん じぶんで できたね！`);
  if (L.mode === 'course') {
    const cid = L.course.id, C = (S.course[cid] = S.course[cid] || { star: 0 });
    if (self >= CLEAR) {
      if (!C.star) { C.star = 1; C.day = today(); lines.push(`☆ 「${L.course.ruby}」クリア！ べつの {日|ひ}にも できたら ★に なるよ`); }
      else if (C.star === 1 && C.day !== today()) { C.star = 2; lines.push(`★ 「${L.course.ruby}」ていちゃく！`); }
    } else if (!C.star) lines.push(`あと すこし！ ${n}もん{中|ちゅう} ${CLEAR}もん じぶんで できたら ☆だよ`);
    const u = L.unit;
    try { await Island.progress({ id: u.id, name: u.name.replace(/ /g, ''), area: PLACES_INFO[u.place].name, star: unitStar(u) }); } catch (e) { /* なにも しない */ }
  } else lines.push(L.mode === 'review' ? '🔁 きょうの ふくしゅう おわり！' : L.adv ? '🚀 むずかしい もんだいに ちょうせん できたね' : '📒 ノートの れんしゅう おわり！');
  if (redo.length) lines.push(`🔄 やり{直|なお}し ${redo.length}もん{中|ちゅう} ${redo.filter((r) => r.status === 'self').length}もん できたよ`);
  const nx = [...new Set(L.res.map((r) => r.q.tag))].map((t) => S.mem[t]).filter(Boolean).map((m) => Rv.daysBetween(Rv.ymd(), Rv.nextDue(m))).sort((a, b) => a - b)[0];
  if (nx !== undefined) lines.push(nx <= 1 ? '🔁 つぎの ふくしゅうは あした' : `🔁 つぎの ふくしゅうは ${nx}{日|にち}ご`);
  for (const t of L.noteNew || []) lines.push(`📒 チャレンジ ノートに「${TAGS[t].ruby}」を かいたよ。あんないじょで れんしゅう できるよ`);
  for (const t of L.noteDone || []) lines.push(`🎉 チャレンジ ノートの「${TAGS[t].ruby}」を こえた！`);
  save();
  // ホームへ：学習の きろく・ごほうび（単独モードでは 何も しない）
  try {
    const by = {};
    for (const r of L.res) {
      const id = L.mode === 'course' ? L.course.id : L.mode === 'review' ? 'shakai.review' : 'shakai.note';
      const o = (by[id] = by[id] || { id, correct: 0, total: 0, self: 0, hint: 0, reveal: 0, review: 0 });
      o.total++; if (r.status === 'self') { o.self++; o.correct++; if (L.mode !== 'course') o.review++; } else if (r.status === 'hint') o.hint++; else o.reveal++;
    }
    const mode = L.mode === 'course' ? 'unit' : L.mode === 'review' ? 'review' : L.adv ? 'advanced' : 'note';
    await Island.record({ mode, minutes: +((performance.now() - L.t0) / 60000).toFixed(1), skills: Object.values(by), notes: notesForRecord(), due: Rv.dueList(S.mem), ...(L.hw ? { homework: L.hw } : {}) });
  } catch (e) { /* なにも しない */ }
  let gain = null; try { gain = await Island.reward(n); } catch (e) { /* なにも しない */ }
  if (gain) lines.push(`🪙 コイン ＋${gain.coin}　🗺️ ちずの かけら ＋${gain.material}${gain.bonus ? '（きょう はじめての しゃかいで ＋2こ！）' : ''}`);
  $('#rBody').innerHTML = lines.map((s) => `<p>${rubyHtml(F(s))}</p>`).join('');
  $('#rOwl').src = img(self >= CLEAR ? 'guide_happy' : 'guide_think');
  $('#lesson').classList.remove('on'); $('#result').classList.add('on'); tone([523, 659, 784], 0.2);
  window.SHMAP?.refreshWallet?.();
  setTimeout(() => $('#rBack').focus(), 50);
}
$('#rBack').addEventListener('click', () => { $('#result').classList.remove('on'); const m = L && L.mode; L = null; if (m === 'course') openPlace(curPlace); else window.SHMAP?.resume(); });

// ---------- こまごま ----------
export function rubyHtml(s) {
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return esc(s).replace(/\{([^|{}]+)\|([^{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
}
function toast(s) { window.SHMAP?.toast(s); }
let ac = null;
function tone(fs, dur) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); fs.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + i * 0.1; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.05); }); } catch (e) { /* 音なし */ } }

/** はじめに 1回（index.html の 地図が 用意できた あと） */
/** HTML に 書いた {漢字|よみ} を ふりがなの 設定に あわせる（class="fr"。data-src に もとの 文） */
function frEl(el) { if (!el.dataset.src) el.dataset.src = el.textContent; el.innerHTML = rubyHtml(F(el.dataset.src)).replace(/\n/g, '<br>'); }
export function refreshFr() { document.querySelectorAll('.fr').forEach(frEl); }
export async function boot() {
  await load();
  refreshFr();
  await JP.loadJapan('');
  window.__sh = { S, TAGS, UNITS, makeSet, grade, QUIZ_KIT_VERSION }; // 確かめ用
}
