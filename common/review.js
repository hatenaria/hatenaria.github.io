// review.js — ハテナリア 共通の ふくしゅうの しくみ（間を あけた 思い出し練習。共通仕様書 13-3）
// もと：りかの しま v0.2.0 の「ふくしゅうの しくみ」。置いた人：ホームアイランド（2026-11-30）
//
// タグ（つまずきの 種類）ごとに 安定度 S（日）を もつ。思い出せる 見こみ R は
//   R(t) = (1 + 19/81 × t/S)^-0.5   （FSRS-4.5 と 同じ 形。t=S の とき R=0.9）
// R が 0.9 を 下回る 日（前回から S 日後）に「きょうの ふくしゅう」に 出す。
//
// つかい方（島の 中の 保存データ ST.mem = { [tag]: { S, lastDay, reps, lapses } } を わたす）：
//   import * as Rv from '../common/review.js';
//   Rv.update(ST.mem, tag, 'self' | 'hint' | 'miss');      // 1問 答える たびに
//   Rv.dueTags(ST.mem, { notes: ST.notes, known: tags })    // きょう ふくしゅうする タグ（ノートを 先に、R の ひくい じゅん）
//   Rv.wouldClear(ST.mem[tag], 'self')                       // この 正解で チャレンジ ノートを クリアできるか（S が 7日 以上）
//   Island.record({ …, due: Rv.dueList(ST.mem) })           // ホームに ふくしゅうの 日を 知らせる

export const REVIEW_VERSION = '0.1.0';
export const R_TARGET = 0.9;   // この 見こみを 下回ったら ふくしゅう
export const S_MAX = 120;      // 安定度の 上限（日）
export const S_CLEAR = 7;      // チャレンジ ノートの クリア（日）
const DAY = 86400000;

/** きょう（その端末の 日付）YYYY-MM-DD */
export function ymd(d = new Date()) {
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
export const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / DAY);

/** 思い出せる 見こみ R（0〜1） */
export function recall(m, day = ymd()) {
  return Math.pow(1 + (19 / 81) * Math.max(0, daysBetween(m.lastDay, day)) / Math.max(0.5, m.S), -0.5);
}
/** つぎの ふくしゅうの 日 */
export function nextDue(m) {
  const d = new Date(m.lastDay + 'T00:00'); d.setDate(d.getDate() + Math.max(1, Math.round(m.S))); return ymd(d);
}
export const isDue = (m, day = ymd()) => nextDue(m) <= day;

/** ヒントなしで 思い出せた ときの 新しい S（同じ日の くりかえしでは のばさない） */
function grown(m, day) { return m.lastDay === day ? m.S : Math.min(S_MAX, m.S * (2 + 2.5 * (1 - recall(m, day)))); }

/**
 * 1問 答えた けっかで 記録を なおす。r：'self'（ヒントなしで 正解）・'hint'（ヒントで 正解）・'miss'（まちがい）
 * はじめて：self 2日、それ以外 1日。self：×(2＋2.5×(1−R))。hint：そのまま。miss：×0.3（同じ日の 2回目からは ×0.5。いちばん 短くて 0.5日）
 */
export function update(mem, tag, r, day = ymd()) {
  const m = mem[tag];
  if (!m) { mem[tag] = { S: r === 'self' ? 2 : 1, lastDay: day, reps: 1, lapses: r === 'miss' ? 1 : 0 }; return mem[tag]; }
  if (m.lastDay === day) { if (r === 'miss') { m.S = Math.max(0.5, m.S * 0.5); m.lapses++; } return m; }
  if (r === 'self') m.S = grown(m, day);
  else if (r === 'miss') { m.S = Math.max(0.5, m.S * 0.3); m.lapses++; }
  m.lastDay = day; m.reps++;
  return m;
}

/** この 正解（'self'）で S が S_CLEAR 以上に なるか（チャレンジ ノートの クリアの 判定。update の 前に よぶ） */
export function wouldClear(m, r = 'self', day = ymd()) {
  if (!m || r !== 'self') return false;
  return grown(m, day) >= S_CLEAR;
}

/**
 * きょう ふくしゅうする タグ。opt.notes（{ [tag]: { cleared } }）の タグを 先に、つぎに R の ひくい じゅん。
 * opt.known（タグの 配列）を わたすと、その 中の タグだけ。
 */
export function dueTags(mem, opt = {}, day = ymd()) {
  const known = opt.known ? new Set(opt.known) : null, notes = opt.notes || {};
  return Object.entries(mem).filter(([t, m]) => isDue(m, day) && (!known || known.has(t)))
    .map(([t, m]) => ({ t, R: recall(m, day), note: !!(notes[t] && !notes[t].cleared) }))
    .sort((a, b) => (b.note - a.note) || (a.R - b.R)).map((x) => x.t);
}

/** ホームへ 送る ふくしゅうの 日の 一覧 [{ tag, on }]（近い じゅん、100こまで） */
export function dueList(mem) {
  return Object.entries(mem).map(([tag, m]) => ({ tag: String(tag).slice(0, 60), on: nextDue(m) }))
    .sort((a, b) => (a.on < b.on ? -1 : a.on > b.on ? 1 : 0)).slice(0, 100);
}

/** 子どもに 見せる「つぎは いつ」 */
export function whenText(m, day = ymd()) {
  if (!m) return '';
  const d = daysBetween(day, nextDue(m));
  return d <= 0 ? 'きょう ふくしゅう' : d === 1 ? 'つぎは あした' : `つぎは ${d}日ご`;
}
