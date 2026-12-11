// 1日に つかえる 時間（ホーム 0.66.0・GAS 2.37.0）
// 先生の 設定 settings.dailyLimit（分。0＝きめない）。ホーム・島・あそびを 合わせて 数える。
// 数えない もの：平日の がっこうの じかん（settings.schoolHours）、画面が 見えて いない とき、1分 さわって いない とき。
// 5分前に お知らせ → 時間に なったら「いまの もんだいを おえたら おしまい」（3分）→ 「きょうは ここまで」。
// 先生の 冒険の書・クラスに 入って いない 子には かからない。時間は 端末（冒険の書）ごと。
import * as store from './store.js?v=0.70.10';

export const PLAYTIME_VERSION = '1.0.0';
const TICK = 15000, IDLE = 60000, WARN = 5 * 60000, GRACE = 3 * 60000;

const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 先生の 設定の 分（0＝かからない） */
export function limitMin(cls) {
  if (!cls || !cls.code || cls.invalid || cls.teacher || cls.settings?.teacher) return 0;
  const n = Number(cls.settings?.dailyLimit) || 0;
  return n > 0 ? n : 0;
}

/** 平日の がっこうの じかんか */
export function inSchool(cls, now = new Date()) {
  const day = now.getDay(); if (day === 0 || day === 6) return false;
  const [a, b] = String(cls?.settings?.schoolHours || '08:00-15:30').split('-').map((s) => s.trim());
  const toMin = (s) => { const [h, m] = String(s).split(':').map(Number); return (h || 0) * 60 + (m || 0); };
  const m = now.getHours() * 60 + now.getMinutes();
  return m >= toMin(a) && m < toMin(b);
}

/** きょう つかった ミリ秒 */
export async function usedToday(bookId) {
  const v = await store.get(`${bookId}/playtime`);
  return v && v.day === dayKey() ? Number(v.ms) || 0 : 0;
}

let started = false;

/**
 * 見はりを はじめる（ホームと 島の connect から 1回 よぶ）。
 * opts.getCls：いまの クラスを かえす 関数（ホームは クラスの 設定が かわるので）。なければ cls を つかう
 */
export function startGuard({ bookId, cls, getCls } = {}) {
  if (started || !bookId) return; started = true;
  const curCls = async () => (getCls ? await getCls() : cls);
  let last = Date.now();
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => { last = Date.now(); }, { passive: true, capture: true });
  let warned = false, graceShown = false;
  const key = `${bookId}/playtime`;

  async function tick(first) {
    const c = await curCls(); const lim = limitMin(c);
    if (!lim) { unlock(); return; }
    const now = new Date();
    if (inSchool(c, now)) { unlock(); return; }
    const active = !first && document.visibilityState === 'visible' && Date.now() - last < IDLE;
    const v = active
      // いくつかの タブで ひらいて いても 2重に 数えない（前に 数えた 時こくから TICK の 9わり たって いる ときだけ）
      ? await store.update(key, (o) => { const d = dayKey(now); const x = o && o.day === d ? o : { day: d, ms: 0, at: 0 }; return Date.now() - (x.at || 0) < TICK * 0.9 ? x : { day: d, ms: x.ms + TICK, at: Date.now() }; }, { fallback: null })
      : await store.get(key);
    const used = v && v.day === dayKey(now) ? Number(v.ms) || 0 : 0, limMs = lim * 60000;
    if (used >= limMs + GRACE || (first && used >= limMs)) { lock(lim); return; }
    unlock();
    if (used >= limMs) { if (!graceShown) { graceShown = true; banner('⏰ じかんに なったよ。いまの もんだいを おえたら きょうは おしまい'); } }
    else if (used >= limMs - WARN) { if (!warned) { warned = true; banner('⏰ あと 5ふんで きょうは おしまい'); } }
  }
  tick(true);
  setInterval(() => tick(false), TICK);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tick(true); });
}

function banner(text) {
  document.querySelector('[data-playtime="banner"]')?.remove();
  const b = document.createElement('div');
  b.setAttribute('data-playtime', 'banner'); b.setAttribute('role', 'status');
  b.textContent = text;
  b.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:10002;background:#fff4d6;color:#5a4210;'
    + 'border:3px solid #f0c04a;border-radius:999px;padding:10px 22px;font:700 18px/1.4 "Hiragino Maru Gothic ProN","BIZ UDPGothic","Meiryo",sans-serif;'
    + 'box-shadow:0 4px 0 rgba(0,0,0,.12);max-width:92vw;text-align:center;word-break:keep-all;overflow-wrap:anywhere;pointer-events:none';
  document.body.appendChild(b);
  setTimeout(() => b.remove(), 9000);
}

let lockEl = null, keyBlock = null;
function lock(lim) {
  if (lockEl) return;
  document.querySelector('[data-playtime="banner"]')?.remove();
  lockEl = document.createElement('div');
  lockEl.setAttribute('data-playtime', 'lock'); lockEl.setAttribute('role', 'dialog'); lockEl.setAttribute('aria-modal', 'true');
  lockEl.style.cssText = 'position:fixed;inset:0;z-index:10003;display:flex;align-items:center;justify-content:center;background:rgba(40,60,80,.72);'
    + 'font-family:"Hiragino Maru Gothic ProN","BIZ UDPGothic","Meiryo",sans-serif';
  const h = lim >= 60 ? `${Math.floor(lim / 60)}じかん${lim % 60 ? (lim % 60) + 'ふん' : ''}` : `${lim}ぷん`;
  lockEl.innerHTML = '<div style="background:#fffaf0;border-radius:28px;padding:36px 44px;max-width:560px;margin:16px;text-align:center;color:#3a3226;box-shadow:0 8px 0 rgba(0,0,0,.15);word-break:keep-all;overflow-wrap:anywhere">'
    + '<div style="font-size:64px;line-height:1">🌙</div>'
    + '<p style="font-size:30px;font-weight:700;margin:14px 0 8px">きょうは ここまで</p>'
    + `<p style="font-size:19px;line-height:1.8;margin:0">きょう つかえる じかん（${h}）に なったよ。<br>また あした あそびに きてね。</p></div>`;
  document.body.appendChild(lockEl);
  keyBlock = (e) => { e.stopPropagation(); e.preventDefault(); };
  for (const ev of ['keydown', 'keyup', 'keypress']) addEventListener(ev, keyBlock, true);
  try { document.activeElement?.blur(); } catch {}
  for (const a of document.querySelectorAll('audio,video')) { try { a.pause(); } catch {} }
}
function unlock() {
  if (!lockEl) return;
  lockEl.remove(); lockEl = null;
  for (const ev of ['keydown', 'keyup', 'keypress']) removeEventListener(ev, keyBlock, true);
  keyBlock = null;
}
