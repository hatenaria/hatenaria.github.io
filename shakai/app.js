// しゃかいの しま：学習の しくみ（エリアの 画面・出題・☆★・チャレンジ ノート・宿題）
// 地図を 歩く 部分は index.html。ここは window.SH から 呼ばれる。
import { mountQuestion, QUIZ_KIT_VERSION } from '../common/quiz-kit.js?v=0.80.1';
const ISLAND_VERSION = '0.43.1'; // 0.43.1：共通部品 ?v=0.80.1（quiz-kit 0.7.13）。 島の 版（tools/assemble.py と そろえる。🐞 ほうこくで いっしょに 送る）
import { learnedUpTo } from '../common/kanji-grade.js?v=0.80.1';
import * as Rv from '../common/review.js?v=0.80.1'; // 13-6：間を あけた ふくしゅう（タグごとの 安定度 S）
import { openLearnMap } from '../common/learn-map.js?v=0.80.1'; // 14-8：みちのりと 6年間の ちず
import { UNITS, PLACES_INFO } from './data/units.js';
import { QNO } from './data/qno.js'; // 14-11：問題番号の 台帳
import { KIGO_BY } from './data/kigo.js';
import * as JP from './data/q-japan.js';
import * as M3 from './data/q-map3.js';
import * as W5 from './data/q-world5.js';
import * as H6 from './data/q-hist6.js';
import * as S6 from './data/q-seiji6.js';
import * as G5 from './data/q-5ge.js';
import * as G5J from './data/q-5jou.js';
import * as K4 from './data/q-4kurashi.js';
import * as T3 from './data/q-3machi.js';
import * as R5 from './data/q-5rei.js';
import * as KT from './data/q-katachi.js'; // むすぶ・分ける・ぜんぶ えらぶ・あなうめ
import { buildLocal, SAMPLE_LOCAL } from './data/local.js';
import { kantenOf } from './data/kanten.js'; // まとめテストの 観点
import { KAN_BY_TAG, kanQ, kanAll } from './data/q-kangae.js'; // かんがえる 問題（思考・判断・表現）

const $ = (s) => document.querySelector(s);
const GENS = [M3, JP, W5, H6, S6, G5, G5J, K4, T3, R5, KT]; // 問題を つくる もの（学年が ふえたら ここに 足す）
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
let S = { soloGrade: 4, course: {}, miss: {}, notes: {}, mem: {}, seen: {}, tests: {} };
async function load() {
  try { const v = await Island.loadState(); if (v && typeof v === 'object') S = Object.assign(S, v); } catch (e) { /* 単独モード */ }
  // v0.27.0 の 🧩 コースID（単元ID#kt）を #musubu へ うつす
  for (const k of Object.keys(S.course || {})) if (k.endsWith('#kt')) { const n = k.slice(0, -3) + '#musubu'; if (!S.course[n]) S.course[n] = S.course[k]; delete S.course[k]; }
  S.tests = S.tests || {};
}
let saveT = 0;
const KAKERA_MSG = '🔮 ふしぎの かけらを 1こ 見つけた！ ホームの こうかんじょで つかえるよ';
async function giveKakera(uid) {
  S.kakera = S.kakera || {}; S.kakera[uid] = today(); save();
  let r = null; try { r = await Island.material({ id: 'fushigi-kakera', count: 1 }); } catch (e) { r = null; }
  if (!r) { delete S.kakera[uid]; (S.kakeraPend = S.kakeraPend || {})[uid] = 1; save(); return false; }
  if (S.kakeraPend) delete S.kakeraPend[uid];
  save(); return true;
}
// 島を ひらいた とき：わたせなかった かけらを もう いちど
export async function retryKakera() {
  const ids = Object.keys(S.kakeraPend || {}); let n = 0;
  for (const id of ids) if (!(S.kakera || {})[id] && await giveKakera(id)) n++;
  return n;
}
function save() { MK = null; clearTimeout(saveT); saveT = setTimeout(() => { try { Island.saveState(S); } catch (e) { /* なにも しない */ } }, 300); }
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
// ---------- 問題番号（14-11）：台帳に ある 問題は「し6-052」。その場で 組み合わせる 問題は「ステージ＋式」 ----------
const NO = new Map(QNO.map((e) => [e[1], e[0]]));
// 地図記号の みじかい 名前（番号は 16字まで）
const KN = { keisatsu: '警察', hakubutsu: '博物館', yubin: '郵便局', rojin: '老人ホ', shobo: '消防', kaju: '果樹園', hatsuden: '発電所', toshokan: '図書館', shiyakusho: '市役所' };
const kn = (k) => KN[k] || (KIGO_BY[k] ? KIGO_BY[k].name : k);
export const QNO_LIST = QNO; // 番号・内部ID・タグ（ワールド）の 一覧
const GEN_NO = [
  // 方位・地図を 読む：番号に 答えが 出ない ように、id から 作った 記号に する（3年 校閲 2026-12-10。id へ もどす ときは 校閲の 道具で 全部の id の 記号を 作って くらべる）
  [/^sh3-houi4-/, (m, id) => `し3-ほ4:${hid(id)}`],
  [/^sh3-houi8-/, (m, id) => `し3-ほ8:${hid(id)}`],
  [/^sh3-yomi-/, (m, id) => `し3-よ:${hid(id)}`],
  [/^sh6-junban-(.+)$/, (m) => `し6-じ:${m[1]}`],
  [/^sh6-nen(\w)-(.+)$/, (m) => `し6-年${m[1]}:${m[2]}`],
];
/** id から 5字の 記号（答えの ことばを ふくまない） */
const hid = (id) => { let h = 5381; for (const c of String(id)) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36).slice(-5).padStart(5, '0'); };
function qNo(q) {
  if (q.local) return q.no; // 地域の問題は GAS が つけた 番号（ち4-012）
  if (NO.has(q.id)) return NO.get(q.id);
  for (const [re, f] of GEN_NO) { const m = re.exec(q.id); if (m) return f(m, q.id).slice(0, 16); }
  const g = (TAGS[q.tag] || {}).grade || '';
  return `し${g}-${String(q.id).slice(-12)}`.slice(0, 16);
}
/** 図の HTML の 中の {漢字|よみ} を ふりがなの 設定どおりに ruby に する（年表：media.furi・after） */
const furiHtml = (h) => F(h).replace(/\{([^|{}]+)\|([^{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
function prepQ(q) {
  const f = (o) => (o && typeof o === 'object' ? { ...o, label: F(o.label) } : F(o));
  return { ...q, no: qNo(q), prompt: F(q.prompt), ...(q.media && q.media.furi ? { media: { html: furiHtml(q.media.html) } } : {}), hints: (q.hints || []).map(F), ...(q.options ? { options: q.options.map(f) } : {}), ...(q.items ? { items: q.items.map(f) } : {}), ...(q.pairs ? { pairs: q.pairs.map((x) => x.map(f)) } : {}), ...(q.groups ? { groups: q.groups.map(F) } : {}) };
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
export function placeReady(place) { return place === 'annai' || place === 'tokkun' || (grade() >= 3 && UNITS.some((u) => u.place === place)); }
async function courseOpen(c) {
  // 地域の問題も 単元の 開け閉めに したがう（'local' の 問題は shakai.g{学年}.local。GAS 2.30.1 から 先生が 開け閉めできる）
  if (Island.mode !== 'school') return true;
  try { return await Island.isUnitOpen(c.id); } catch (e) { return true; }
}
const starOf = (cid) => (S.course[cid] && S.course[cid].star) || 0;
// 教科書の 例・地域の問題（extra）は 単元の ☆に 入れない
function unitStar(u) { const cs = u.courses.filter((c) => !c.extra || c.extra === 'kt'); return Math.min(...(cs.length ? cs : u.courses).map((c) => starOf(c.id))); }

// ---------- 教科書の じゅんと「いま ならって いるよ」「おすすめ」（ホーム 0.67.0・COMMON 0.4.13） ----------
// 先生が えらんだ 教科書の 対応表（Island.textbook）と いまの 単元（Island.nowUnit）が ある ときだけ。ないと 何も かわらない
const tbOf = (id) => { try { return Island.textbook && Island.tbOf ? Island.tbOf(id) : null; } catch (e) { return null; } };
const tbPos = (u) => { const t = tbOf(u.id); return t ? t.index : 1e6; };
const plainNm = (x) => String(x || '').replace(/\{([^|}]*)\|[^}]*\}/g, '$1').replace(/[\s　]/g, '');
let MK = null;
/** 印：{ unit: { 単元id: 'now'|'review'|'next' }, place: { 場所id: [ことば…] } }。☆が かわると 作りなおす（save で けす） */
export function marks() {
  if (MK) return MK;
  MK = { unit: {}, place: {} };
  try {
    if (!Island.connected || !Island.nowUnit || !Island.unitMarks || grade() < 3) return MK;
    const g = grade(), us = UNITS.filter((u) => u.grade === g);
    const r = Island.unitMarks(us.map((u) => ({ id: u.id, done: unitStar(u) >= 1 })));
    const T = r.text || {}, pl = (id) => (UNITS.find((u) => u.id === id) || {}).place;
    const addP = (place, t) => { if (!place || !t) return; const a = (MK.place[place] ||= []); if (!a.includes(t)) a.push(t); };
    if (r.now) { for (const id of r.nowAll && r.nowAll.length ? r.nowAll : [r.now]) MK.unit[id] = 'now'; addP(pl(r.now), T.now); }
    if (r.rec && r.rec.why !== 'now') { MK.unit[r.rec.id] = r.rec.why; addP(pl(r.rec.id), T[r.rec.why]); }
    MK.text = T;
  } catch (e) { /* 印は 出さない */ }
  return MK;
}
export const mapMarks = () => marks().place;
const markH = (id) => { const m = marks(), w = m.unit[id]; return w && m.text && m.text[w] ? `<span class="mk ${w === 'now' ? 'mnow' : 'mrec'}">${m.text[w]}</span>` : ''; };
/** 単元の 見出し：教科書の 表に あれば「📘番号 教科書の 単元名」（島の 名前は 小さく そえる。同じなら 出さない） */
// 教科書の 単元名の ふりがな（表の 名前は 学年の 漢字だけ ふりがな。島では ほかの 名前と そろえて ぜんぶに つける）
const TB_RUBY = Object.fromEntries([
  '{市|し}の {様子|ようす}と {人々|ひとびと}の くらしの うつりかわり', 'わたしたちの {県|けん}', '{地震|じしん}から くらしを {守|まも}る',
  '{残|のこ}したい もの・{伝|つた}えたい もの', '{谷|たに}に {囲|かこ}まれた {台地|だいち}に {水|みず}を {引|ひ}く', '{特色|とくしょく}ある {地|ち}いきと {人々|ひとびと}の くらし',
  '{工業生産|こうぎょうせいさん}を {支|ささ}える {輸送|ゆそう}と {貿易|ぼうえき}',
].map((r) => [plainNm(r), r]));
function unitTitle(u) {
  const t = tbOf(u.id);
  if (!t) return wordsHtml(F(u.ruby));
  const same = plainNm(t.name) === plainNm(u.ruby);
  const nm = same ? u.ruby : TB_RUBY[plainNm(t.name)] || t.name;
  return `<span class="tbno">📘${t.no}</span>${wordsHtml(F(nm))}${same ? '' : `<small class="isn">（${wordsHtml(F(u.ruby))}）</small>`}`;
}

// ---------- エリアの 画面 ----------
let curPlace = null;
const SAY = {
  oka: '{地図|ちず}の おかへ ようこそ。{方位|ほうい}や {地図|ちず}の きごう、{世界|せかい}の {国|くに}を しらべよう。',
  stadium: 'とどうふけん スタジアムだよ。47の {都道府県|とどうふけん}の {場所|ばしょ}と {名前|なまえ}に ちょうせん！',
  tou: 'れきしの とうだよ。{下|した}の かいから {昔|むかし}の {時代|じだい}。{屋上|おくじょう}では {学|まな}んだ {時代|じだい}が まざるよ。',
  nohara: '{国|くに}と{町|まち}の {野原|のはら}だよ。{日本|にっぽん}の {地形|ちけい}や {気候|きこう}、{各地|かくち}の くらしや {伝統|でんとう}・{文化|ぶんか}、{自然災害|しぜんさいがい}への そなえや {森林|しんりん}、{環境|かんきょう}を {守|まも}る {取|と}り{組|く}みを しらべよう。',
  minato: 'くらしの {港|みなと}だよ。{水|みず}や ごみ、{食料生産|しょくりょうせいさん}や {工業|こうぎょう}、{情報|じょうほう}、{政治|せいじ}の しくみ、{世界|せかい}と {日本|にっぽん}の つながりを しらべよう。',
};
const stampH = (st) => `<span class="stamp${st === 2 ? ' s2' : st === 1 ? ' s1' : ''}" aria-label="${st === 2 ? 'ていちゃく' : st === 1 ? 'クリア' : 'まだ'}">${st === 2 ? '★' : '☆'}</span>`;
/** エリアの 中の ふくしゅう・ノート（左の はこ） */
function areaExtra() {
  const n = reviewCount(), nl = activeNotes().length;
  return `<div class="nbox"><h3>🔁 きょうの ふくしゅう</h3><p>${rubyHtml(F(n ? `${n}こ あるよ。わすれる {前|まえ}に もう{一度|いちど}！` : 'きょうは ないよ。'))}</p>${n ? '<button class="nbtn" type="button" data-go="rev">🔁 ふくしゅうする</button>' : ''}
  <h3 style="margin-top:8px">📒 チャレンジ ノート</h3><p>${rubyHtml(F(nl ? `${nl}こ のって いるよ。` : 'からっぽ！ すごい！'))}</p><button class="nbtn sub2" type="button" data-go="note">${nl ? '📒 れんしゅうする' : '🚀 チャレンジ もんだい'}</button><button class="nbtn sub2" type="button" data-go="map">🗺 しゃかいの ちず</button></div>`;
}
export async function openPlace(place) {
  curPlace = place;
  const box = $('#areaBody'), info = PLACES_INFO[place];
  $('#area').dataset.area = place;
  $('#areaTitle').innerHTML = rubyHtml(F(info.ruby));
  const bg = place === 'tou' ? 'tou_1f' : BG[place]; $('#areaBg').src = bg ? img(bg) : ''; $('#areaBg').hidden = !bg;
  $('#areaSay').innerHTML = rubyHtml(F(SAY[place] || ''));
  $('#areaExtra').innerHTML = grade() >= 3 ? areaExtra() : '';
  $('#areaExtra').querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.go === 'map') { openMap(); return; }
    $('#area').classList.remove('on');
    const ok = b.dataset.go === 'rev' ? startReview(PER, null) : startNote(PER, null);
    if (!ok) { $('#area').classList.add('on'); toast('いまは もんだいが ないよ。'); }
  }));
  box.innerHTML = '';
  const list = unitsFor(place);
  if (grade() < 3) { box.innerHTML = '<p class="small">しゃかいの べんきょうは 3年生から だよ。</p>'; }
  else if (!list.length) { box.innerHTML = '<p class="small">ここは まだ じゅんびちゅう だよ。<br>もうすこし まってね。</p>'; }
  const sorted = list.sort((a, b) => b.grade - a.grade || (a.floor || 0) - (b.floor || 0) || tbPos(a) - tbPos(b) || a.id.localeCompare(b.id)); // 教科書の 表が あれば 教科書の じゅん
  // れきしの とう：かいごとに 1つの まとまり（1つの 単元＝1まいの カード）
  const groups = [];
  for (const u of sorted) {
    const key = u.floor ? 'f' + u.floor : u.id;
    let g = groups.find((x) => x.key === key);
    if (!g) groups.push((g = { key, floor: u.floor, units: [] }));
    g.units.push(u);
  }
  for (const g of groups) {
    const sec = document.createElement('section'); sec.className = 'unit';
    const u0 = g.units[0];
    const rel = u0.grade < grade() ? '<span class="tagr">ふくしゅう</span>' : u0.grade > grade() ? '<span class="tagr">ちょうせん</span>' : '';
    sec.innerHTML = g.floor
      ? `<div class="uhead"><span class="tagr">${rubyHtml(F(`${u0.grade}{年|ねん}`))}</span>${rel}${wordsHtml(F(FLOOR[g.floor]))}</div>`
      : `<div class="uhead"><span class="tagr">${rubyHtml(F(`${u0.grade}{年|ねん}`))}</span>${rel}${unitTitle(u0)}${stampH(unitStar(u0))}${markH(u0.id)}</div>`;
    const row = document.createElement('div'); row.className = 'ulist';
    let no = 0;
    for (const u of g.units) for (const c of u.courses) {
      if (c.extra !== 'nen') no++; // 📅 年表で たしかめ は 番号を ふやさない（前からの 番号を かえない）
      const open = await courseOpen(c), st = starOf(c.id);
      const nm = g.floor && (u.courses.length === 1 || c === u.courses[0]) ? u.ruby : c.ruby; // れきしの とう：単元の さいしょの ボタンは 単元名（「れんしゅう」だけでは どの 時代か 分からない）
      const tf = g.floor && u.courses[0] === c ? tbOf(u.id) : null; // れきしの とう：教科書の 番号と 印は 単元の さいしょの ボタンに
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ubtn' + (c.boss ? ' boss' : '') + (open ? '' : ' shut');
      b.innerHTML = `<span class="ico">${c.boss ? '🏁' : c.extra === 'rei' ? '📘' : c.extra === 'local' ? '📍' : c.extra === 'kt' ? '🧩' : c.extra === 'nen' ? '📅' : c.extra === 'plus' ? '➕' : g.floor ? no : c.id.split('#')[1]}</span><span class="nm">${tf ? `<span class="tbno">📘${tf.no}</span>` : ''}${wordsHtml(F(nm))}${open ? '' : '<span class="lk">🔒 まだ ひらいて いないよ</span>'}${g.floor && u.courses[0] === c ? markH(u.id) : ''}</span>${stampH(st)}`;
      b.addEventListener('click', () => { if (!open) { toast('せんせいが まだ ひらいて いないよ。'); return; } startCourse(u, c); });
      row.appendChild(b);
    }
    sec.appendChild(row);
    // 📝 まとめテスト（単元が 開いて いて、さいごの コースも 開いて いる とき）
    const trow = document.createElement('div'); trow.className = 'ulist trow';
    let tn = 0;
    for (const u of g.units) {
      tn++;
      if (!testable(u)) continue;
      const main = u.courses.filter((c) => !c.extra);
      if (!(await courseOpen(main[0])) || !(await courseOpen(main[main.length - 1]))) continue;
      const last = (S.tests[u.id] || []).slice(-1)[0];
      const tb = document.createElement('button'); tb.type = 'button'; tb.className = 'ubtn test';
      tb.innerHTML = `<span class="ico">📝</span><span class="nm">${wordsHtml(F(g.floor ? `${tn}　まとめテスト` : 'まとめテスト'))}${last ? `<span class="lk"><span class="nw">${rubyHtml(F('{前|まえ}の テスト'))}</span><span class="nw">📘${stars3(last.chi)}</span>${last.shi[1] ? `<span class="nw">💡${stars3(last.shi)}</span>` : ''}</span>` : ''}</span>`;
      tb.addEventListener('click', () => startTest(u));
      trow.appendChild(tb);
    }
    if (trow.children.length) sec.appendChild(trow);
    // 💡 なるほど こや：この 単元に むすびつく 小さな アプリ（コースでは ない。番号・記録は かわらない）
    for (const u of g.units) {
      if (!appsHere({ unit: u.id }).length) continue;
      const nb = document.createElement('button'); nb.type = 'button'; nb.className = 'naru';
      nb.innerHTML = `${apic('naruhodo', '💡')} なるほど こや${g.units.length > 1 ? `<small>（${wordsHtml(F(u.ruby))}）</small>` : ''}`;
      nb.addEventListener('click', () => openApps(u));
      sec.appendChild(nb);
    }
    box.appendChild(sec);
  }
  $('#area').classList.add('on');
  setTimeout(() => box.querySelector('.ubtn:not(.shut)')?.focus({ preventScroll: true }), 30);
}
// ---------- とっくんの やかた・なるほど こや（共通 apps.js 0.4.5〜） ----------
let APPS_MOD = null;
const appsLoad = import('../common/apps.js?v=0.80.1').then((m) => { APPS_MOD = m; }).catch(() => {});
function appsHere(o = {}) { try { return APPS_MOD ? APPS_MOD.appsFor({ subject: 'shakai', ...o }) : []; } catch { return []; } }
const apic = (f, e) => `<img class="apic" src="../assets/apps/${f}.webp" alt="" onerror="this.replaceWith('${e}')">`;
let apFrom = null; // こやから 来た ときは もとの エリアに もどる
/** u なし：やかた（その 学年の アプリ ぜんぶ）／u あり：こや（その 単元の アプリ だけ） */
export async function openApps(u) {
  await appsLoad;
  apFrom = u ? curPlace : null;
  const list = $('#apList'), L = u ? appsHere({ unit: u.id }) : appsHere({ grade: grade() });
  $('#apTitle').innerHTML = u ? `${apic('naruhodo', '💡')} なるほど こや` : `${apic('tokkun_shakai', '🏯')} とっくんの やかた`;
  $('#apNote').innerHTML = u ? `${wordsHtml(F(u.ruby))}の べんきょうに つかえる アプリだよ。` : rubyHtml(F(`${grade()}{年生|ねんせい}の れんしゅう アプリだよ。`));
  list.innerHTML = '';
  if (!APPS_MOD) list.innerHTML = '<div class="apnone">よみこめなかったよ。もう いちど ひらいてね。</div>';
  else if (!L.length) list.innerHTML = '<div class="apnone">まだ ないよ。これから ふえるよ。</div>';
  for (const a of L) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'apcard';
    b.innerHTML = `<div class="ic">${a.icon || '📘'}</div><div><b>${a.title}</b><span>${a.about || ''}</span></div>`;
    b.addEventListener('click', () => {
      const back = location.origin + location.pathname + '?back=' + (apFrom || 'tokkun');
      location.href = APPS_MOD.appUrl(a, back); // 同じ タブで ひらく（アプリの「🏝 しまに もどる」で ここへ）
    });
    list.appendChild(b);
  }
  $('#area').classList.remove('on');
  $('#apps').classList.add('on');
  setTimeout(() => (list.querySelector('.apcard') || $('#apClose')).focus({ preventScroll: true }), 30);
}
$('#apClose').addEventListener('click', () => { $('#apps').classList.remove('on'); if (apFrom) openPlace(apFrom); else window.SHMAP?.resume(); apFrom = null; });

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
  if (KAN_BY_TAG[tag] && !opts.adv && rnd() < 0.25) { const kq = kanQ(tag, avoid, rnd); if (kq && !seen.has(kq.id)) return kq; } // かんがえる 問題を ときどき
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
  const nk = c.kt ? Math.min(2, KT.KT_ITEMS[c.kt].length) : 0; // 🧩 むすぶ・分けるを 2問 まぜる（2026-12-16）
  const qs = makeSet(tags, PER - nk, { form: c.form, units }).concat(nk ? makeSet([c.kt], nk) : []).sort(() => rnd() - 0.5);
  run({ mode: 'course', unit: u, course: c, qs, units, hw: o.hw || null, title: `${u.grade}{年|ねん}　${u.ruby}　${c.ruby}` });
}
function run(o) {
  L = { ...o, i: 0, res: [], t0: performance.now(), redoAdded: false };
  $('#lesson').dataset.area = o.unit ? o.unit.place : '';
  $('#area').classList.remove('on'); $('#lesson').classList.add('on');
  $('#lTitle').innerHTML = rubyHtml(F(o.title));
  show();
}
let ctl = null;
const wide = () => innerWidth >= 900 && innerWidth / innerHeight >= 1.15;
const plainLen = (x) => String(x).replace(/\{([^|}]+)\|[^}]+\}/g, '$1').replace(/<[^>]+>/g, '').length;
function drawDots() {
  $('#lDots').innerHTML = L.qs.map((x, k) => {
    const r = L.res[k], now = k === L.i && !(r);
    return `<i class="${now ? 'c' : r ? (r.status === 'self' ? 'd' : 'm') : ''}${x.redo ? ' redo' : ''}"></i>`;
  }).join('');
}
/** フクロウの ふきだし（kind：ok・hint・miss） */
function say(kind, lead, html, next) {
  const t = $('#lTalk'); t.hidden = false; t.className = 'talk ' + kind;
  $('#lFace').src = img(kind === 'ok' ? 'guide_happy' : kind === 'hint' ? 'guide_think' : 'guide_normal');
  $('#lExp').innerHTML = `<span class="lead">${rubyHtml(F(lead))}</span>${html ? `<span class="ex">${html}</span>` : ''}`;
  $('#lNext').hidden = !next;
  if (kind === 'hint') { t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); }
}
/** 地図を タップする 問題：あいて いる 高さに あわせて 地図を 大きく する（大きな 画面でも Chromebook でも 見やすく） */
function fitTap(n) {
  const w = $('#lQ .qk-tap'), sc = $('#lScroll'); if (!w || !sc) return;
  const svg = w.querySelector('svg'), im = w.querySelector('img');
  let ar = 0;
  if (svg) { const vb = svg.viewBox && svg.viewBox.baseVal; ar = vb && vb.width ? vb.width / vb.height : 0; }
  else if (im && im.naturalWidth) ar = im.naturalWidth / im.naturalHeight;
  if (!ar) { if (n < 40) setTimeout(() => fitTap(n + 1), 50); return; }
  const qk = $('#lQ .qk'), other = (qk ? qk.offsetHeight : 0) - w.offsetHeight + 24; // 地図 いがいの 高さ（問題文 など）
  const avail = sc.clientHeight - other - 30;           // 答えた あとは フクロウの 帯で すこし かくれても よい（下へ スクロールできる）
  const px = Math.round(Math.max(360, Math.min(1000, avail * ar)));
  w.style.setProperty('--qk-w', px + 'px');
}
addEventListener('resize', () => { if ($('#lesson')?.classList.contains('on')) fitTap(0); });
function hideTalk() { $('#lTalk').hidden = true; $('#lNext').hidden = true; }
function show() {
  const q = L.qs[L.i];
  drawDots(); markSeen(q); hideTalk();
  $('#lHint').hidden = !(q.hints && q.hints.length);
  ctl?.destroy();
  const pq = prepQ(q);
  ctl = mountQuestion($('#lQ'), pq, { onAnswer, furigana: 'show', theme: 'island', showHint: false,
    report: Island.features?.report ? (info) => Island.askReport({ ...info, version: ISLAND_VERSION }) : undefined }); // 14-11：🐞 ほうこく（先生の 設定で 出る） // 14-7：答え方の 見た目は quiz-kit 0.5.0 の テーマ。ヒントは フクロウの ふきだしで 出す
  const box = $('#lQ .qk');
  // 地図や 図が ある 問題は、横長の 画面なら 左に 図・右に 問題
  const hasMedia = !!$('#lQ .qk-media');
  box?.classList.toggle('two', hasMedia && wide());
  $('#lMain').classList.toggle('top', !!(q.kind === 'tap'));
  const op = $('#lQ .qk-opts'), isPic = (o) => o && typeof o === 'object' && o.img;
  if (op && (pq.options || pq.items || []).some(isPic)) { op.classList.add('pic'); $('#lQ .qk-row')?.classList.add('pic'); } // 絵カードの 選択肢・ならべかえ：大きな 絵を ならべる
  else if (op && pq.options && pq.options.some((o) => plainLen(o) > 12)) op.classList.add('long');
  setTimeout(() => { if (q.media && q.media.img) { const im = $('#lQ .qk-media img'); if (im) im.classList.add('kigo'); } }, 0);
  $('#lScroll').scrollTop = 0;
  if (q.kind === 'tap') fitTap(0);
}
const exH = (q) => (q.expl ? rubyHtml(F(q.expl)) : '');
function onAnswer(r) {
  const q = L.qs[L.i];
  if (r.correct) {
    const status = r.tries === 1 && !r.hintsUsed ? 'self' : 'hint';
    tone(status === 'self' ? [659, 880] : [523, 659], 0.15);
    say('ok', status === 'self' ? '⭕ せいかい！' : '⭕ せいかい！ ヒントで できたね', exH(q), true);
    finishQ(q, status);
  } else if (q.retry !== false && ctl.hintsLeft) { // 13-1：ヒント → もう一度（覚えて 答える 問題は すぐ 解説と 答え）
    tone([330, 262], 0.15); const h = ctl.hint(); ctl.retry(); $('#lHint').hidden = true;
    if (q.kind === 'choice') { const b = $(`#lQ .qk-b[data-i="${r.value}"]`); if (b) b.disabled = true; } // えらんだ まちがいは もう おせない
    say('hint', '💡 もう{一度|いちど} かんがえて みよう', h ? rubyHtml(F(h)) : '', false);
  } else {
    tone([330, 262], 0.15); ctl.reveal();
    say('miss', '👀 こたえを 見て たしかめよう', exH(q), true);
    finishQ(q, 'review');
  }
}
function finishQ(q, status) {
  L.res.push({ q, status });
  // 年表の ならべかえ：答えた あとに 年表で たしかめる（q.after）
  if (q.after && !$('#lQ .qk-after')) { const at = $('#lQ .qk-go') || $('#lQ .qk-no'), hh = `<div class="qk-after">${furiHtml(q.after.html)}</div>`; if (at) at.insertAdjacentHTML('beforebegin', hh); else $('#lQ .qk')?.insertAdjacentHTML('beforeend', hh); $('#lQ .qk')?.classList.add('nen-done'); /* 答えた あとは ならべた 行を かくし、年表を その 場所に 出す（ふきだしに かくれない） */ setTimeout(() => $('#lQ .qk-after')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 400); }
  noteAfter(q.tag, status);
  // 13-6 その場で やり直し：まちがえた タグは、セットの おわりに 同じ タグの ちがう 問題を もう1問（最大2問。☆には 数えない）
  if (L.i === L.qs.length - 1 && !L.redoAdded && L.mode !== 'test') {
    L.redoAdded = true;
    const miss = [...new Set(L.res.filter((r) => r.status !== 'self' && !r.q.redo).map((r) => r.q.tag))].slice(0, 2);
    const used = new Set(L.qs.map((x) => x.id));
    for (const t of miss) { let q2 = null; for (let k = 0; k < 8; k++) { q2 = newQ(t, new Set(), { units: L.units }); if (!used.has(q2.id)) break; } if (q2 && !used.has(q2.id)) { q2.redo = true; L.qs.push(q2); } }
  }
  drawDots();
  $('#lHint').hidden = true; $('#lNext').hidden = false;
  $('#lNext').textContent = L.i + 1 < L.qs.length ? (L.qs[L.i + 1].redo ? 'やりなおし ▶' : 'つぎへ ▶') : 'けっか ▶';
  setTimeout(() => $('#lNext').focus({ preventScroll: true }), 50);
}
$('#lHint').addEventListener('click', () => { if (!ctl) return; const h = ctl.hint(); $('#lHint').hidden = !ctl.hintsLeft; if (h) say('hint', '💡 ヒント', rubyHtml(F(h)), false); });
let nxT = 0;
$('#lNext').addEventListener('click', () => { const t = performance.now(); if (t - nxT < 250) return; nxT = t; L.i++; if (L.i < L.qs.length) show(); else result(); });
function quitLesson() { ctl?.destroy(); ctl = null; hideTalk(); $('#lesson').classList.remove('on'); if (L && (L.mode === 'course' || L.mode === 'test')) openPlace(curPlace); else window.SHMAP?.resume(); L = null; }
// 「✕ やめる」・Esc・Backspace は すぐに やめない（ホームの 決まり 0.4.10）。［つづける］が さいしょに えらばれて いる
let qaBack = null;
$('#lQuit').addEventListener('click', () => {
  if (!L) return quitLesson();
  qaBack = document.activeElement;
  $('#quitAsk').classList.add('on');
  setTimeout(() => $('#qaGo').focus({ preventScroll: true }), 30);
});
$('#qaGo').addEventListener('click', () => { $('#quitAsk').classList.remove('on'); if (qaBack && document.body.contains(qaBack)) qaBack.focus({ preventScroll: true }); qaBack = null; });
$('#qaQuit').addEventListener('click', () => { $('#quitAsk').classList.remove('on'); qaBack = null; quitLesson(); });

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
  const mine = Object.keys(TAGS).filter((t) => TAGS[t].grade === grade() && !TAGS[t].local);
  const advPool = mine.length ? mine : Object.keys(TAGS).filter((t) => TAGS[t].grade <= grade() && !TAGS[t].local);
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

// ---------- 📝 まとめテスト（観点別。手順書：まとめテスト（観点別）を ほかの島に作る） ----------
// 10問：前半6問＝知識・技能（chi）、後半4問＝思考・判断・表現（shi）。ヒントは つかって よい。☆★・クリアには 影響しない。
const TEST_N = 10, TEST_CHI = 6;
const testable = (u) => !u.local && /\.u\d+$/.test(u.id) && u.courses.some((c) => !c.extra && !c.mix);
/** 単元の 問題の もと：ふつうの コースの タグ（教科書の 例・地域の 問題は 入れない。足りない ときだけ 教科書の 例も つかう） */
function testTags(u, withRei) { return [...new Set(u.courses.filter((c) => !c.mix && (!c.extra || c.extra === 'kan' || (withRei && c.extra === 'rei'))).flatMap((c) => c.tags))]; }
function testPool(tags, u, pool = { chi: [], shi: [] }) {
  const ids = new Set([...pool.chi, ...pool.shi].map((q) => q.id));
  if (!pool.chi.length && !pool.shi.length) for (const q of kanAll(u.id, rnd)) { ids.add(q.id); pool.shi.push(q); } // かんがえる 問題
  for (const t of tags) {
    const g = genOf(t); if (!g) continue;
    const avoid = new Set();
    for (let k = 0; k < 60; k++) {
      let q; try { q = g.makeQuestion(t, { R: R(), rnd, avoid, units: null }); } catch (e) { break; }
      if (ids.has(q.id)) continue; ids.add(q.id);
      q.kan = kantenOf(q); pool[q.kan].push(q);
    }
  }
  return pool;
}
/** タグが かたよらない ように えらぶ（タグごとに じゅんばんに） */
function spread(list, n) {
  const by = new Map(); for (const q of list.sort(() => rnd() - 0.5)) { if (!by.has(q.tag)) by.set(q.tag, []); by.get(q.tag).push(q); }
  const out = [], qs = [...by.values()];
  while (out.length < n && qs.some((a) => a.length)) for (const a of qs) { if (a.length && out.length < n) out.push(a.shift()); }
  return out;
}
function testSet(u) {
  const base = testTags(u, false);
  const pool = testPool(base, u);
  // 知識の 問題が 6問に 足りない 単元は、教科書の 例（📘）の 問題も つかう
  if (pool.chi.length < TEST_CHI || pool.chi.length + pool.shi.length < TEST_N) testPool(testTags(u, true).filter((t) => !base.includes(t)), u, pool);
  let shi = spread(pool.shi, Math.min(TEST_N - TEST_CHI, pool.shi.length));
  let chi = spread(pool.chi, Math.min(TEST_N - shi.length, pool.chi.length));
  if (chi.length + shi.length < TEST_N) shi = shi.concat(spread(pool.shi.filter((q) => !shi.includes(q)), TEST_N - chi.length - shi.length));
  // 📅 年表の ある 単元（時代の さいご）：知識の 問題の うち 2問を「古い 順に ならべる」に する（先生 2026-12-10）
  const nen = u.courses.filter((c) => c.extra === 'nen').flatMap((c) => c.tags);
  if (nen.length && chi.length >= 2) {
    const g = genOf(nen[0]), avoid = new Set(), add = [];
    for (let k = 0; k < 2 && g; k++) { try { const q = g.makeQuestion(nen[0], { R: R(), rnd, avoid, units: null, only: 'o' }); q.kan = 'chi'; add.push(q); } catch (e) { break; } }
    if (add.length) chi = chi.slice(0, chi.length - add.length).concat(add);
  }
  return [...chi, ...shi];
}
function startTest(u) {
  const qs = testSet(u); if (!qs.length) { toast('まだ テストが できないよ。'); return; }
  run({ mode: 'test', unit: u, qs, title: `📝 まとめテスト　${u.ruby}` });
}
const stars3 = ([self, total]) => (!total ? '—' : self / total >= 0.8 ? '★★★' : self / total >= 0.5 ? '★★☆' : '★☆☆');
async function testResult() {
  const u = L.unit, cnt = { chi: { self: 0, hint: 0, total: 0 }, shi: { self: 0, hint: 0, total: 0 } };
  for (const r of L.res) { const c = cnt[r.q.kan === 'shi' ? 'shi' : 'chi']; c.total++; if (r.status === 'self') c.self++; else if (r.status === 'hint') c.hint++; }
  const rec = { d: today(), chi: [cnt.chi.self, cnt.chi.total, cnt.chi.hint], shi: [cnt.shi.self, cnt.shi.total, cnt.shi.hint] };
  const T = (S.tests[u.id] = S.tests[u.id] || []); T.push(rec); if (T.length > 5) T.splice(0, T.length - 5);
  const lines = [`📘 しる・できる　${stars3(rec.chi)}　${cnt.chi.total}もん{中|ちゅう} ${cnt.chi.self}もん じぶんで できた${cnt.chi.hint ? `（ヒントで ${cnt.chi.hint}もん）` : ''}`];
  if (cnt.shi.total) lines.push(`💡 かんがえる　${stars3(rec.shi)}　${cnt.shi.total}もん{中|ちゅう} ${cnt.shi.self}もん じぶんで できた${cnt.shi.hint ? `（ヒントで ${cnt.shi.hint}もん）` : ''}`);
  const all = cnt.chi.self + cnt.shi.self, n = cnt.chi.total + cnt.shi.total;
  if (all < n) lines.push('まちがえた もんだいは チャレンジ ノートで れんしゅう できるよ。れんしゅう してから もう いちど テストしてみよう');
  else lines.push('🎉 ぜんぶ じぶんで できたね！');
  for (const t of L.noteNew || []) lines.push(`📒 チャレンジ ノートに「${TAGS[t].ruby}」を かいたよ`);
  save();
  try {
    const by = {};
    for (const r of L.res) { const id = `${u.id}#test`; const o = (by[id] = by[id] || { id, correct: 0, total: 0, self: 0, hint: 0, reveal: 0, review: 0 }); o.total++; if (r.status === 'self') { o.self++; o.correct++; } else if (r.status === 'hint') o.hint++; else o.reveal++; }
    const clip = (x) => Math.max(0, Math.min(100, x));
    const kv = (c) => ({ self: clip(c.self), hint: clip(c.hint), total: clip(c.total) });
    await Island.record({ minutes: +((performance.now() - L.t0) / 60000).toFixed(1), skills: Object.values(by), notes: notesForRecord(), due: Rv.dueList(S.mem), mode: 'test',
      test: { unit: u.id, name: u.name.replace(/ /g, '').slice(0, 40), chi: kv(cnt.chi), shi: kv(cnt.shi) } });
  } catch (e) { /* なにも しない */ }
  let gain = null; try { gain = await Island.reward(n); } catch (e) { /* なにも しない */ }
  if (gain) lines.push(`🪙 コイン ＋${gain.coin}　🗺️ ちずの かけら ＋${gain.material}`);
  const nk = cnt.shi.total ? 2 : 1; // 観点の 行は 同じ 大きさで
  $('#rBody').innerHTML = lines.map((s, i) => `<p${i < nk ? ' class="kan"' : ''}>${rubyHtml(F(s))}</p>`).join('');
  $('#rOwl').src = img(all >= n * 0.8 ? 'guide_happy' : 'guide_think');
  $('#result').dataset.area = u.place;
  $('#rHead').innerHTML = $('#lTitle').innerHTML;
  $('#rStamp').innerHTML = '';
  $('#rTitle').textContent = 'テスト おわり！';
  hideTalk(); $('#lesson').classList.remove('on'); $('#result').classList.add('on'); tone([523, 659, 784], 0.2);
  window.SHMAP?.refreshWallet?.();
  setTimeout(() => $('#rBack').focus(), 50);
}

// ---------- けっか ----------
async function result() {
  ctl?.destroy(); ctl = null;
  if (L.mode === 'test') return testResult();
  const main = L.res.filter((r) => !r.q.redo), n = main.length, self = main.filter((r) => r.status === 'self').length, lines = [];
  const redo = L.res.filter((r) => r.q.redo);
  lines.push(`${n}もん{中|ちゅう} ${self}もん じぶんで できたね！`);
  if (L.mode === 'course') {
    const cid = L.course.id, C = (S.course[cid] = S.course[cid] || { star: 0 });
    const need = n >= PER ? CLEAR : n; // 🧩 の みじかい コースは ぜんぶ じぶんで できたら ☆
    if (self >= need) {
      if (!C.star) { C.star = 1; C.day = today(); lines.push(`☆ 「${L.course.ruby}」クリア！ べつの {日|ひ}にも できたら ★に なるよ`); }
      else if (C.star === 1 && C.day !== today()) { C.star = 2; lines.push(`★ 「${L.course.ruby}」ていちゃく！`); }
    } else if (!C.star) lines.push(`あと すこし！ ${n}もん{中|ちゅう} ${need}もん じぶんで できたら ☆だよ`);
    const u = L.unit;
    if (!u.local) try { await Island.progress({ id: u.id, name: u.name.replace(/ /g, ''), area: PLACES_INFO[u.place].name, star: unitStar(u) }); } catch (e) { /* なにも しない */ }
    // 🔮 ふしぎの かけら（ホームの 決まり 2026-12-16、5島 共通）：単元の ★（star 2）を ぜんぶ そろえたら 1こ。単元ごとに 1回。
    // 前から ★だった 単元は つぎに コースを おえた ときに 1回。わたせなかったら（null・通信）記録を もどし、島を ひらいた とき／つぎに おえた ときに もう いちど
    if (!u.local && unitStar(u) >= 2 && !(S.kakera = S.kakera || {})[u.id]) { const ok = await giveKakera(u.id); if (ok) lines.push(KAKERA_MSG); }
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
  $('#result').dataset.area = L.unit ? L.unit.place : '';
  $('#rHead').innerHTML = $('#lTitle').innerHTML;
  const cs = L.mode === 'course' ? starOf(L.course.id) : 0;
  $('#rStamp').innerHTML = L.mode === 'course' && self >= CLEAR ? `<div class="bigstamp${cs === 2 ? '' : ' s1'}">${cs === 2 ? '★' : '☆'}</div>` : '';
  $('#rTitle').textContent = L.mode === 'course' && self >= CLEAR ? (cs === 2 ? 'ていちゃく！' : 'クリア！') : 'おわり！';
  hideTalk(); $('#lesson').classList.remove('on'); $('#result').classList.add('on'); tone([523, 659, 784], 0.2);
  window.SHMAP?.refreshWallet?.();
  setTimeout(() => $('#rBack').focus(), 50);
}
$('#rX').addEventListener('click', () => $('#rBack').click());
$('#rBack').addEventListener('click', () => { $('#result').classList.remove('on'); const m = L && L.mode; L = null; if (m === 'course' || m === 'test') openPlace(curPlace); else window.SHMAP?.resume(); });


// ---------- しゃかいの ちず（14-8：みちのりと 6年間の ちず。島は データを わたすだけ） ----------
const MAP_AREAS = [
  { id: 'oka', name: '地図の おか', color: '#5fae7a' }, { id: 'stadium', name: 'とどうふけん スタジアム', color: '#ee8a52' },
  { id: 'nohara', name: '国と町の 野原', color: '#94c54a' }, { id: 'minato', name: 'くらしの 港', color: '#4fb8cf' }, { id: 'tou', name: 'れきしの とう', color: '#b99a62' },
];
// 学習指導要領 社会の 3つの まとまり
const STRANDS = [
  { id: 'chiri', name: '地理的環境と 人々の 生活' },
  { id: 'rekishi', name: '歴史と 人々の 生活' },
  { id: 'gendai', name: '現代社会の しくみや 働きと 人々の 生活' },
];
const strandOf = (u) => {
  const n = +(u.id.match(/\.u(\d+)/) || [0, 0])[1];
  if (u.strand) return u.strand;
  if (u.place === 'tou') return 'rekishi';
  if (u.grade === 5) return n >= 8 && n <= 18 ? 'gendai' : 'chiri';
  if (u.grade === 6) return 'gendai';
  return 'chiri';
};
// まだ 作って いない 単元（教科書の 単元名。ちずに「じゅんびちゅう」で 出す）
const TODO = {
};
export function openMap() {
  const units = UNITS.filter((u) => u.id !== 'shakai.g6.ok' && !u.local);
  const unitNo = (u) => +(u.id.match(/\.u(\d+)/) || [0, 0])[1];
  const path = units.slice().sort((a, b) => a.grade - b.grade || unitNo(a) - unitNo(b)).map((u, i) => ({ id: u.id, name: u.name, area: u.place, grade: u.grade, order: unitNo(u) }));
  const cells = [];
  for (const st of STRANDS) for (let g = 3; g <= 6; g++) {
    const us = units.filter((u) => u.grade === g && strandOf(u) === st.id).sort((a, b) => unitNo(a) - unitNo(b)).map((u) => u.id);
    const todo = TODO[g] && TODO[g][st.id];
    if (us.length) cells.push({ strand: st.id, grade: g, units: us, ...(todo ? { label: `これから：${todo}` } : {}) });
    else if (todo) cells.push({ strand: st.id, grade: g, label: todo, ready: false });
  }
  for (const st of STRANDS) for (const g of [1, 2]) cells.push({ strand: st.id, grade: g, ready: false, soon: st.id === 'chiri' ? 'せいかつかで まなぶよ' : '' }); // 社会科は 3年から
  cells.push({ strand: 'chiri', grade: 7, label: '地理的分野', ready: false }, { strand: 'rekishi', grade: 7, label: '歴史的分野', ready: false }, { strand: 'gendai', grade: 7, label: '公民的分野', ready: false });
  const progress = Object.fromEntries(units.map((u) => [u.id, { star: unitStar(u) }]));
  const cs = getComputedStyle(document.documentElement);
  openLearnMap({ subject: 'shakai', title: 'しゃかいの ちず', areas: MAP_AREAS, path, strands: STRANDS, cells }, progress, {
    grade: Math.max(3, grade()), ac: '#d9825a', acd: '#b05f3a', acl: '#fbe6da',
    onUnit: (id) => { const u = UNITS.find((x) => x.id === id); if (!u) return; $('#annai').classList.remove('on'); $('#area').classList.remove('on'); openPlace(u.place); },
  });
}

// ---------- こまごま ----------
/** ことばの まとまり（空白で 区切った ところ）ごとに 包む：ルビの 前後で 折り返さず、空白の ところで 改行する（ホームの 改行の きまり） */
// 「：」「、」の あとも ことばの 切れ目に する（先生が つくる コース名「ためし：ハテナ村の 用水」など）
export const wordsHtml = (s) => String(s).replace(/([^ ])（/g, '$1 （').replace(/([：、])(?! )/g, '$1 ').split(/ +/).filter(Boolean).map((w) => `<span class="w">${rubyHtml(w)}</span>`).join(' ');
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
// ---------- 地域の問題（ホームの 先生用ページで 先生が 足す。ホームの 返事 2026-12-02） ----------
const BETA = /[?&]beta(=|&|$)/.test(location.search);
// ?chk：先生が 地域の問題の とどきかたを たしかめる（アドレスの さいごに &chk を つける。子どもには 出ない）
const CHK = /[?&]chk(=|&|$)/.test(location.search);
function showLocalCheck(qs, G, info) {
  const n = Array.isArray(qs) ? qs.length : 0, dr = Array.isArray(qs) ? qs.filter((q) => q && q.draft).length : 0;
  const cs = UNITS.flatMap((u) => u.courses.filter((c) => c.extra === 'local').map((c) => `${u.name}／${c.name}`));
  const lines = [
    '📍 地域の問題の たしかめ（?chk）',
    `つながり：${Island.connected ? 'ホームと つながって いる' : 'つながって いない（単独モード）'}`,
    `モード：${Island.mode === 'school' ? 'クラス' : Island.mode === 'home' ? '自習（地域の問題は とどかない）' : 'なし'}`,
    `受け取り：${typeof Island.localQuestions === 'function' ? 'できる' : 'できない（ホームが 古い）'}`,
    ...(() => { try { const i = info; if (!i) return ['受け取りの ようす：なし（クラスに 入って いない）']; /* 共通 0.4.3〜（Island.localInfo は async） */ const tm = (x) => (x ? new Date(x).toLocaleString('ja-JP') : 'なし'); return [`受け取りの ようす：版 ${i.ver ?? 'なし'}・${i.count ?? 0}問・最後に 受けとった 時こく ${tm(i.at)}`, `受けとれなかった わけ：${i.err ? i.err + '（' + tm(i.errAt) + '）' : 'なし'}`]; } catch (e) { return ['受け取りの ようす：読めない（' + e.message + '）']; } })(),
    `とどいた 問題：${n}問（うち じゅんびちゅう ${dr}問）`,
    `形が ちがって 出さなかった 問題：${G.skip.length ? G.skip.join('、') : 'なし'}`,
    `島に 出した コース：${cs.length ? cs.join('、') : 'なし'}`,
    // 書く 問題：とどいた 正解の 形（1字ずつ ルビが あれば まぜ書きも 正解）
    ...(Array.isArray(qs) ? qs.filter((q) => q && q.type === 'text').map((q) => `書く ${q.id}：正解 ${JSON.stringify(q.answer)}（まぜ書き ${/\{[^|{}]\|[^{}]+\}\{/.test(JSON.stringify(q.answer)) ? 'できる' : 'できない'}）`) : []),
  ];
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9500;background:#fffdf3;border:3px solid #a58fd8;border-radius:16px;padding:14px 18px;font-size:16px;line-height:1.7;max-width:min(92vw,640px);box-shadow:0 6px 18px rgba(0,0,0,.2);white-space:pre-wrap';
  d.textContent = lines.join('\n') + '\n（タップで とじる）';
  d.addEventListener('click', () => d.remove());
  document.body.appendChild(d);
}
async function loadLocal() {
  let qs = null;
  try { qs = await Island.localQuestions?.('shakai'); } catch (e) { qs = null; }
  if (qs == null) qs = BETA ? SAMPLE_LOCAL : []; // ホームが まだ 対応して いない ときは ?beta だけ ためしの データ
  const G = buildLocal(qs, UNITS);
  if (CHK) {
    let info = null;
    try { if (typeof Island.localInfo === 'function') info = await Island.localInfo(); } catch (e) { info = { err: '読めない（' + e.message + '）' }; }
    showLocalCheck(qs, G, info);
  }
  if (!Object.keys(G.TAGS).length) return;
  GENS.push(G); Object.assign(TAGS, G.TAGS);
}
export async function boot() {
  await load();
  refreshFr();
  await JP.loadJapan('');
  // 地域の 問題：ホーム（共通 0.4.3〜）が 島を ひらく たびに 読みなおすので、返事が おそい ことが ある（最大 8秒）。
  // 島の 起動は 待たせず、あとから とどいたら 開いて いる エリアを かきなおす。宿題で 地域の コースを ひらく ときだけ 待つ
  let localDone = false;
  const lp = loadLocal().finally(() => { localDone = true; });
  const st = new URLSearchParams(location.search).get('start') || '';
  if (st.includes('#ち')) await lp; else await Promise.race([lp, new Promise((r) => setTimeout(r, 1500))]);
  if (!localDone) lp.then(() => { if ($('#area')?.classList.contains('on') && curPlace) openPlace(curPlace); });
  retryKakera().then((n) => { if (n) toast(KAKERA_MSG); }).catch(() => {}); // 🔮 わたせなかった かけらを もう いちど
  window.__sh = { S, TAGS, UNITS, makeSet, grade, QUIZ_KIT_VERSION, run, genOf, kanAll, QNO }; // 確かめ用（校閲の 画面写真も これで 1問ずつ 出す）
}
