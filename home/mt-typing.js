// ハテナリア ホーム：🔤 まいトレの えいご タイピング（0.62.0）
// 1かい 1ぷん。その しゅうの 40ご（えいごの しまの eigo/data/words.js）を うって、1ぷんで 何もじ うてたかを のこす。
// 目（つづり）・耳（おと）・指（うつ）。ほかの 子とは くらべない（じぶんの きろくだけ）。
// きまり（2026-12-06 依頼者の 決定）：
//   ・きろくは「1ぷんで ○もじ」（ながい 語が ふりに ならない ように 文字数）。まちがえた キーは かぞえない。空白も 1もじ
//   ・はじめる まえに おと あり／なしを えらぶ（はじめは あり。まえの えらびを おぼえる）
//   ・まちがえた キーは 赤く ゆれて すすまない。3・4年は 小文字でも せいかい、5・6年は 大文字も そのまま
//   ・3年から（1・2年は 先生の せってい typingLow が ある とき だけ。3年の ことばで）
//   ・きろくは ホームだけ（えいごの しまの ☆とは まぜない）
//   ・「かいて みよう」プリント：その しゅうの 40ごを 4せんに なぞる・かきうつす
import { learnedUpTo } from '../common/kanji-grade.js?v=0.70.10';

export const TYPING_VERSION = '0.62.0';
export const TYPE_FORM = 'eitype';
const WEEK_N = 40, SEC = 60;
const EIGO = new URL('../eigo/', import.meta.url).href;

let WORDS = null;
/** えいごの しまの 単語リスト（type:true だけ） */
export async function loadWords() {
  if (!WORDS) { const m = await import('../eigo/data/words.js'); WORDS = (m.EIGO_WORDS || []).filter((w) => w.type && w.en); }
  return WORDS;
}
/** その 学年で つかえるか */
export const typingOpen = (g, settings = {}) => g >= 3 || !!settings?.typingLow;
/** つかう 語：その 学年までの 語（つみあげ）。1・2年は 3年の 語。中学の 語（grade 7）は まだ 入れない */
export function poolFor(words, g) { const top = Math.min(6, Math.max(3, g)); return words.filter((w) => w.grade <= top); }
/** 大文字と 小文字を くべつ するか（5・6年） */
export const caseStrict = (g) => g >= 5;

// ------------------------------------------------------------------ たね・しゅう
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function mondayOf(d = new Date()) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return ymd(x); }
function hash(s) { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** その しゅうの 40ご（冒険の書・しゅう・学年 から きまる）。なかま（group）ごとに まとめて えらぶ */
export function weekWords(words, bookId, g, monday = mondayOf()) {
  const pool = poolFor(words, g), r = rng(hash(`${bookId}|${monday}|${TYPE_FORM}|${Math.min(6, Math.max(3, g))}`));
  const groups = [...new Set(pool.map((w) => w.group))];
  const out = [];
  for (const gr of shuffle(groups, r)) {
    if (out.length >= WEEK_N) break;
    out.push(...shuffle(pool.filter((w) => w.group === gr), r).slice(0, WEEK_N - out.length));
  }
  return out;
}

// ------------------------------------------------------------------ 日本語の いみ（習った 漢字だけ。ほかは かな）
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KANJI = /[一-鿿々]/;
/** w.ruby の {漢字|よみ} を、習った 字は 漢字、習って いない 字が ある ところは よみに する */
export function meaning(w, g) {
  if (!w.ruby) return w.ja || '';
  const L = learnedUpTo(g);
  return w.ruby.replace(/\{([^|}]+)\|([^}]+)\}/g, (_, k, y) => ([...k].every((ch) => !KANJI.test(ch) || L.has(ch)) ? k : y));
}

// ------------------------------------------------------------------ おと
let curAudio = null;
function say(w, on) {
  if (!on || !w?.audio) return;
  try { if (curAudio) curAudio.pause(); curAudio = new Audio(EIGO + w.audio); curAudio.play().catch(() => {}); } catch { /* */ }
}

// ------------------------------------------------------------------ きろく（maitore の きろくに いっしょに のこす）
const KEY = (bookId) => `${bookId}/maitore`;
export const typeRuns = (mt) => (mt.runs || []).filter((r) => r.kind === 'type');
export const typeBest = (mt) => mt.best?.[TYPE_FORM] || null;
/** 1日の 回数 → コイン（まいトレ ぜんぶで かぞえる。1回目 10＋じこベスト 5、2〜5回目 3） */
const coinFor = (nth, newBest) => (nth === 1 ? 10 + (newBest ? 5 : 0) : nth <= 5 ? 3 : 0);

async function saveRun(ctx, r) {
  const { store, bookId } = ctx, today = ymd();
  let out = {};
  await store.update(KEY(bookId), (x) => {
    const mt = { runs: [], best: {}, days: [], ...(x || {}) };
    const before = mt.runs.filter((q) => q.day === today).length;
    const prev = mt.best[TYPE_FORM] || null;
    mt.runs = [...mt.runs, { day: today, kind: 'type', form: TYPE_FORM, chars: r.chars, words: r.words, miss: r.miss, missWords: r.missWords.slice(0, 20), ms: SEC * 1000, at: Date.now() }].slice(-200);
    if (!mt.days.includes(today)) mt.days = [...mt.days, today];
    const newBest = r.chars > 0 && (!prev || r.chars > prev.chars);
    if (newBest) mt.best = { ...mt.best, [TYPE_FORM]: { chars: r.chars, day: today } };
    if (mt.typeSound !== r.sound) mt.typeSound = r.sound;
    out = { ...r, nth: before + 1, prev, newBest, days: mt.days.length };
    return mt;
  }, { fallback: { runs: [], best: {}, days: [] } });
  out.coin = coinFor(out.nth, out.newBest);
  if (out.coin && ctx.addCoin) await ctx.addCoin(out.coin);
  const badges = [];
  for (const d of [5, 10, 20]) if (out.days === d && out.nth === 1) badges.push({ id: `days-${d}`, name: `まいトレ ${d}にち`, kind: 'trophy' });
  for (const b of badges) if (ctx.giveBadge) await ctx.giveBadge({ appId: 'maitore', subject: 'math', img: '', ...b });
  out.badges = badges;
  if (ctx.report) ctx.report({ form: TYPE_FORM, ms: SEC * 1000, chars: r.chars, words: r.words, keys: r.miss, miss: [...new Set(r.missWords)].slice(0, 20) }); // クラスの 先生へ
  if (ctx.onDone) ctx.onDone(out);
  return out;
}

// ------------------------------------------------------------------ まいトレの タブの 中の 1だん
/** 「ほかの けいさんを えらぶ」の 下に おく。つかえない 学年なら 何も かかない */
export async function typingSection(body, ctx, mt) {
  const { h } = ctx, g = ctx.grade;
  if (!typingOpen(g, ctx.settings)) return;
  const best = typeBest(mt);
  body.append(h('h3', { class: 'sec' }, '🔤 えいご タイピング'),
    h('div', { class: 'hopts mt-forms et-forms' },
      h('button', { class: 'btn xmat', 'data-act': 'etgo', onclick: () => playTyping(ctx) }, '🔤 1ぷん タイピング', h('small', {}, best ? `⭐ ${best.chars}もじ` : 'こんしゅうの 40ご')),
      h('button', { class: 'btn xmat', 'data-act': 'etprint', onclick: () => printWeek(ctx) }, '✏ かいて みよう', h('small', {}, 'プリント'))));
}

// ------------------------------------------------------------------ うつ
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
export async function playTyping(ctx) {
  const { h, openModal, bookId } = ctx, g = ctx.grade, strict = caseStrict(g);
  const words = await loadWords();
  const week = weekWords(words, bookId, g);
  const mt0 = (await ctx.store.get(KEY(bookId))) || {};
  const r = rng(Date.now() >>> 0);
  let order = shuffle(week, r), wi = 0;
  const st = { phase: 'ready', sound: mt0.typeSound !== false, w: null, pos: 0, chars: 0, words: 0, miss: 0, missWords: [], t0: 0, left: SEC, wordMiss: false };

  openModal((m) => {
    m.className = 'modal mt-play et-play';
    m.dataset.noclose = '1';
    const timer = h('b', { class: 'et-timer' }, `のこり ${SEC}`);
    const count = h('b', { class: 'et-count' }, '0もじ');
    const quit = h('button', { class: 'btn small', 'data-act': 'mtquit', onclick: () => askQuit() }, '✕ やめる');
    const head = h('div', { class: 'mt-phead' }, h('b', {}, '🔤 えいご タイピング'), h('span', { class: 'et-stat' }, timer, count), quit);
    const pic = h('div', { class: 'et-pic' });
    const word = h('div', { class: 'et-word', 'aria-live': 'polite' });
    const ja = h('div', { class: 'et-ja' });
    const ime = h('div', { class: 'et-ime', hidden: '' }, '⌨ にほんごの にゅうりょくに なって いるよ。「えいすう」に きりかえてね');
    const card = h('div', { class: 'et-card' }, pic, h('div', { class: 'et-txt' }, word, ja));
    const keyEls = {};
    const kb = h('div', { class: 'et-kb', 'aria-hidden': 'true' },
      ...ROWS.map((row, i) => h('div', { class: 'et-kr r' + i }, ...[...row].map((c) => (keyEls[c] = h('span', { class: 'et-key', 'data-k': c, onpointerdown: (e) => { e.preventDefault(); press(c, true); } }, c))))),
      h('div', { class: 'et-kr r3' }, (keyEls.shift = h('span', { class: 'et-key wide', 'data-k': 'shift' }, '⇧ Shift')), (keyEls[' '] = h('span', { class: 'et-key space', 'data-k': ' ', onpointerdown: (e) => { e.preventDefault(); press(' ', true); } }, 'スペース'))));
    const soundBtns = [['on', '🔊 おと あり'], ['off', '🔇 おと なし']].map(([v, t]) => h('button', { class: 'btn' + ((v === 'on') === st.sound ? ' go' : ''), 'data-act': 'etsound', 'data-v': v, ...((v === 'on') === st.sound ? { 'data-default': '' } : {}), onclick: () => begin(v === 'on') }, t));
    const cover = h('div', { class: 'mt-cover et-cover' },
      h('p', {}, `1ぷんで なんもじ うてるかな？\nこんしゅうの 40ごから でるよ。${strict ? '\n大もじは Shift を おしながら うってね。' : ''}`),
      h('div', { class: 'row et-snd' }, ...soundBtns),
      h('b', { class: 'mt-count' }, ''));
    m.append(head, h('div', { class: 'et-main' }, card, ime, kb), cover);
    requestAnimationFrame(() => soundBtns[st.sound ? 0 : 1].focus());

    const need = () => st.w?.en[st.pos];
    const paint = () => {
      const en = st.w ? st.w.en : '';
      word.replaceChildren(...[...en].map((c, i) => h('span', { class: i < st.pos ? 'd' : i === st.pos ? 'c' : '' }, c === ' ' ? ' ' : c)));
      ja.innerHTML = st.w ? esc(meaning(st.w, g)) : '';
      pic.replaceChildren(...(st.w?.img ? [h('img', { src: EIGO + st.w.img, alt: '' })] : []));
      card.classList.toggle('noimg', !st.w?.img);
      Object.values(keyEls).forEach((e) => e.classList.remove('next'));
      const c = need();
      if (c != null) { const k = keyEls[c.toLowerCase()]; if (k) k.classList.add('next'); if (strict && c !== c.toLowerCase()) keyEls.shift.classList.add('next'); }
      count.textContent = `${st.chars}もじ`;
    };
    const nextWord = () => {
      if (wi >= order.length) { order = shuffle(week, r); wi = 0; }
      st.w = order[wi++]; st.pos = 0; st.wordMiss = false; paint(); say(st.w, st.sound);
    };
    const shake = () => { word.classList.remove('ng'); void word.offsetWidth; word.classList.add('ng'); };
    const press = (k, tap = false) => {
      if (st.phase !== 'go' || !st.w) return;
      const c = need(); if (c == null) return;
      const ok = k === c || ((!strict || tap) && k.toLowerCase() === c.toLowerCase());
      if (!ok) { st.miss++; if (!st.wordMiss) { st.wordMiss = true; st.missWords.push(st.w.en); } shake(); return; }
      st.pos++; st.chars++;
      if (st.pos >= st.w.en.length) { st.words++; card.classList.remove('ok'); void card.offsetWidth; card.classList.add('ok'); nextWord(); return; } // すぐ つぎへ（はやく うつ 子の 1もじめが きえない）
      paint();
    };
    const tick = () => {
      if (st.phase !== 'go' || !m.isConnected) return;
      const left = Math.max(0, SEC - (performance.now() - st.t0) / 1000);
      timer.textContent = `のこり ${Math.ceil(left)}`;
      timer.classList.toggle('few', left <= 10);
      if (left <= 0) return finish();
      requestAnimationFrame(tick);
    };
    const begin = (snd) => {
      if (st.phase !== 'ready') return;
      st.sound = snd; st.phase = 'count';
      cover.querySelector('.et-snd').remove(); cover.querySelector('p').remove();
      const cnt = cover.querySelector('.mt-count');
      let n = 3; const step = () => {
        if (!m.isConnected) return cleanup();
        if (st.phase === 'pause') return setTimeout(step, 200);
        if (n > 0) { cnt.textContent = String(n); n--; setTimeout(step, 700); return; }
        cover.remove(); st.phase = 'go'; st.t0 = performance.now(); nextWord(); tick();
      };
      step();
    };
    const finish = async () => {
      if (st.phase === 'result') return;
      st.phase = 'result'; cleanup();
      try { curAudio?.pause(); } catch { /* */ }
      const res = await saveRun(ctx, { chars: st.chars, words: st.words, miss: st.miss, missWords: st.missWords, sound: st.sound });
      showResult(ctx, res);
    };
    let pausedAt = 0;
    const askQuit = () => {
      if (st.phase === 'result' || st.phase === 'pause') return;
      const was = st.phase; st.phase = 'pause'; pausedAt = performance.now();
      const box = h('div', { class: 'mt-ask' }, h('p', {}, 'とちゅうで やめる？\nいまの きろくは のこらないよ。'),
        h('div', { class: 'row' },
          h('button', { class: 'btn', 'data-act': 'mtcontinue', onclick: () => { box.remove(); st.phase = was; if (was === 'go') { st.t0 += performance.now() - pausedAt; tick(); } } }, 'つづける'),
          h('button', { class: 'btn go', 'data-act': 'mtstop', onclick: () => { cleanup(); try { curAudio?.pause(); } catch { /* */ } ctx.back(); } }, 'やめる')));
      m.append(box); requestAnimationFrame(() => box.querySelector('[data-act=mtcontinue]').focus());
    };
    const onKey = (e) => {
      if (!m.isConnected) return cleanup();
      if (m.querySelector('.mt-ask')) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); m.querySelector('[data-act=mtcontinue]')?.click(); } return; }
      if (st.phase === 'ready') { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cleanup(); ctx.back(); } return; } // おとの えらびは ふつうの キー操作（矢印・Enter）。Esc は はじめずに もどる
      if (st.phase === 'result') return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.key === 'Escape') return askQuit();
      if (e.isComposing || e.key === 'Process' || (e.key.length === 1 && /[^\x20-\x7e]/.test(e.key))) { ime.hidden = false; return; }
      if (e.key.length === 1 && /[A-Za-z ]/.test(e.key)) { ime.hidden = true; if (!e.repeat) press(e.key); }
    };
    const cleanup = () => { window.removeEventListener('keydown', onKey, true); };
    window.addEventListener('keydown', onKey, true);
    m._key = () => !(st.phase === 'ready' || m.querySelector('.mt-ask')); // true の あいだ 小窓の キー操作を 休む（うつ あいだ）
  });
}

function showResult(ctx, r) {
  const { h, openModal } = ctx;
  openModal((m) => {
    m.className = 'modal build school mt mt-res';
    const msgs = [];
    if (r.newBest) msgs.push(r.prev ? `⭐ ベスト こうしん！（まえは ${r.prev.chars}もじ）` : '⭐ はじめての ベスト きろく！');
    else if (r.prev) msgs.push(`じこベストは ${r.prev.chars}もじ。あと ${Math.max(1, r.prev.chars - r.chars)}もじ！`);
    if (r.missWords.length) msgs.push(`まちがえやすかった ことば：${[...new Set(r.missWords)].slice(0, 5).join('、')}`);
    for (const b of r.badges) msgs.push(`🏆 ${b.name}！ つづけて えらいね。`);
    msgs.push(r.coin ? `🪙${r.coin} もらったよ。` : 'きょうの コインは もう おしまい。きろくは のこるよ。');
    m.append(h('h2', {}, '🔤 えいご タイピング'),
      h('div', { class: 'mt-big' }, h('span', {}, '⌨ 1ぷんで'), h('b', { class: 'et-res' }, `${r.chars}もじ`)),
      h('div', { class: 'mt-big sm' }, h('span', {}, '✔ うてた ことば'), h('b', {}, `${r.words}ご`)),
      h('div', { class: 'mt-big sm' }, h('span', {}, '✖ まちがえた キー'), h('b', {}, `${r.miss}かい`)),
      h('p', { class: 'body mt-msgs' }, msgs.join('\n')),
      h('div', { class: 'row end' },
        h('button', { class: 'btn', 'data-act': 'mtend', onclick: () => ctx.back() }, 'おわる'),
        h('button', { class: 'btn', 'data-act': 'etprint', onclick: () => printWeek(ctx) }, '✏ かいて みよう'),
        h('button', { class: 'btn go', 'data-act': 'mtagain', 'data-default': '', onclick: () => playTyping(ctx) }, '🔁 もう いっかい')));
  });
}

// ------------------------------------------------------------------ 「かいて みよう」プリント（A4 たて・4せん）
// 1まいに 20ご × 2まい。ひだり：うすい 字を なぞる、みぎ：かきうつす。字は 教科書に ちかい Andika（ウェブフォント。ない ときは ふつうの 字）
const PCSS = `
.et-pbg{position:fixed;inset:0;z-index:9700;background:#6b7a86;overflow:auto;font-family:"BIZ UDPGothic",sans-serif}
.et-pbar{position:sticky;top:0;z-index:2;display:flex;gap:10px;justify-content:center;align-items:center;padding:10px;background:#fffaf0;box-shadow:0 2px 0 rgba(0,0,0,.15)}
.et-pbar button{min-height:56px;padding:0 22px;border:0;border-radius:16px;font:inherit;font-size:19px;font-weight:700;cursor:pointer;color:#3a3226}
.et-pbar .go{background:#ffd66b;box-shadow:0 4px 0 #d9a93a}.et-pbar .x{background:#efe6d2}
.et-pbar button:focus-visible{outline:5px solid #3b82f6;outline-offset:3px}
.et-pages{padding:16px 0 40px}
.et-page{width:210mm;height:297mm;padding:11mm 13mm 10mm;box-sizing:border-box;background:#fff;color:#222;margin:0 auto 18px;box-shadow:0 4px 14px rgba(0,0,0,.25);display:flex;flex-direction:column;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.et-ph{display:flex;align-items:flex-end;gap:10px;border-bottom:2px solid #333;padding-bottom:3px;margin-bottom:4mm}
.et-ph h1{font-size:16pt;margin:0;flex:1;line-height:1.3}.et-ph h1 small{display:block;font-size:10pt;font-weight:400;color:#555}
.et-ph .f{font-size:11pt;white-space:nowrap}.et-ph .f span{display:inline-block;border-bottom:1px solid #333;min-width:36mm;height:7mm;vertical-align:bottom}
.et-ph .f span.s{min-width:12mm}
.et-colh{display:grid;grid-template-columns:7mm 42mm 1fr 1fr;gap:0 3mm;font-size:9pt;color:#666;margin-bottom:1mm}
.et-row{display:grid;grid-template-columns:7mm 42mm 1fr 1fr;gap:0 3mm;align-items:center;margin-bottom:2.2mm}
.et-row .n{font-size:9pt;color:#666;text-align:right}
.et-row .j{font-size:10pt;line-height:1.25}
.et-row svg{width:100%;height:10.5mm;display:block}
.et-foot{margin-top:auto;text-align:center;font-size:8.5pt;color:#888}
@media print{
  body>*:not(.et-pbg){display:none!important}
  html,body{background:#fff!important;margin:0!important;height:auto!important;overflow:visible!important}
  .et-pbg{position:static;background:#fff;overflow:visible}
  .et-pbar{display:none}.et-pages{padding:0}
  .et-page{margin:0;box-shadow:none;break-after:page}.et-page:last-child{break-after:auto}
}`;
/** 4せんの ます（なぞる 字 か から）。W は ますの はば（mm）、文字は 3ばんめの 線に のせる */
function lines4(text, W = 66) {
  const H = 10.5, b = H / 3, len = text ? text.length : 1;
  const fs = Math.min(b * 2.1, (W - 3) / (len * 0.5)); // 小文字の 高さ（x-height）が まん中の 段に おさまる 大きさ
  const L = (y, c, w) => `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="${w}"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${L(0.15, '#8aa', 0.25)}${L(b, '#bcc', 0.2)}${L(2 * b, '#d77', 0.3)}${L(H - 0.15, '#8aa', 0.25)}`
    + (text ? `<text x="1.5" y="${2 * b}" font-size="${fs.toFixed(2)}" fill="#bbb" font-family="Andika,'Comic Sans MS',sans-serif">${esc(text)}</text>` : '') + '</svg>';
}
export async function printWeek(ctx) {
  const g = ctx.grade, words = weekWords(await loadWords(), ctx.bookId, g);
  if (!document.getElementById('et-pcss')) { const s = document.createElement('style'); s.id = 'et-pcss'; s.textContent = PCSS; document.head.appendChild(s); }
  if (!document.getElementById('et-andika')) { const l = document.createElement('link'); l.id = 'et-andika'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Andika&display=swap'; document.head.appendChild(l); }
  const mon = mondayOf(), [, mm, dd] = mon.split('-').map(Number);
  const page = (list, from, k) => `<div class="et-page"><div class="et-ph"><h1>✏ かいて みよう（えいご）<small>まいトレ ${mm}がつ ${dd}にちの しゅうの 40ご（${k}／2まい）</small></h1>
      <div class="f">なまえ <span></span></div></div>
    <div class="et-colh"><span></span><span>いみ</span><span>なぞる</span><span>かきうつす</span></div>
    ${list.map((w, i) => `<div class="et-row"><span class="n">${from + i}</span><span class="j">${esc(meaning(w, g))}</span>${lines4(w.en)}${lines4('')}</div>`).join('')}
    <div class="et-foot">ハテナリア まいトレ　4ほんの 線の 3ばんめ（赤い 線）に 字を のせて かこう</div></div>`;
  const bg = document.createElement('div'); bg.className = 'et-pbg'; bg.setAttribute('data-island', 'print');
  bg.innerHTML = `<div class="et-pbar" role="toolbar" aria-label="プリント"><button type="button" class="go">🖨 いんさつ する</button><button type="button" class="x">✕ とじる</button></div>
    <div class="et-pages">${page(words.slice(0, 20), 1, 1)}${words.length > 20 ? page(words.slice(20, 40), 21, 2) : ''}</div>`;
  document.body.appendChild(bg); document.body.classList.add('pk-open');
  const pg = document.createElement('style'); pg.id = 'et-page'; pg.textContent = '@page{size:A4 portrait;margin:0}'; document.head.appendChild(pg);
  const back = document.activeElement;
  const close = () => { window.removeEventListener('keydown', key, true); bg.remove(); pg.remove(); document.body.classList.remove('pk-open'); try { back?.focus?.({ preventScroll: true }); } catch { /* */ } };
  const go = bg.querySelector('.go');
  go.addEventListener('click', async () => { try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]); } catch { /* */ } window.print(); });
  bg.querySelector('.x').addEventListener('click', close);
  function key(e) {
    e.stopPropagation();
    if (e.key === 'Escape' || (e.key === 'Backspace' && !e.repeat)) { e.preventDefault(); close(); return; }
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) { e.preventDefault(); const f = [go, bg.querySelector('.x')]; f[(f.indexOf(document.activeElement) + 1) % 2].focus(); }
  }
  window.addEventListener('keydown', key, true);
  go.focus({ preventScroll: true });
  return { count: words.length, close, el: bg };
}
