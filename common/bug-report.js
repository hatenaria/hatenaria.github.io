// ハテナリア 共通部品：🐞 ほうこく の 画面（bug-report.js・共通仕様書 14-11）
// 島は ふつう Island.askReport(info) から つかう（この ファイルを 直接 読みこまなくて よい）。
//   const r = await openBugReport({ no: 'こ1-024', answer: 'いぬ' });  // → { where, note } か null（やめた）
// 子どもも つかうので、ことばは ひらがな・カタカナだけ。キーボードだけでも つかえる（Tab・矢印・Enter・Esc）。
import { installFitText } from './fit-text.js?v=0.70.10';
const isBack = (e) => e.key === 'Escape' || (e.key === 'Backspace' && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') && !e.target?.isContentEditable); // 0.4.9：Backspace でも もどる・とじる

export const BUG_REPORT_VERSION = '0.1.2';
export const BUG_WHERE = [
  ['text', 'もんだいの ぶん'],
  ['answer', 'こたえ・まるつけ'],
  ['pic', 'え・ず'],
  ['voice', 'よみあげ'],
  ['other', 'そのほか'],
];

const CSS = `
.bgr-bg{position:fixed;inset:0;z-index:9600;display:flex;align-items:center;justify-content:center;background:rgba(40,60,80,.55);
  font-family:"Zen Maru Gothic","Hiragino Maru Gothic ProN","BIZ UDPGothic","Meiryo",sans-serif;padding:12px}
.bgr{background:#fffaf0;border-radius:24px;padding:22px 24px 20px;width:min(560px,100%);max-height:calc(100vh - 24px);overflow:auto;
  box-shadow:0 8px 0 rgba(0,0,0,.15);color:#3a3226;line-height:1.6;word-break:keep-all;overflow-wrap:anywhere;position:relative}
.bgr h2{margin:0 52px 4px 0;font-size:22px}
.bgr .bgr-no{font-size:15px;color:#7a6d56;margin:0 0 12px}
.bgr .bgr-x{position:absolute;top:12px;right:12px;min-height:44px;padding:0 14px;border:0;border-radius:14px;background:#efe6d2;color:#3a3226;font:inherit;font-size:16px;font-weight:700;cursor:pointer}
.bgr .bgr-tip{font-size:15px;color:#8a5a10;background:#fff3d6;border-radius:10px;padding:6px 10px;margin:0 0 8px}
.bgr .bgr-q{font-size:17px;font-weight:700;margin:6px 0 8px}
.bgr .bgr-w{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.bgr .bgr-w button{min-height:56px;border:3px solid #e2d6bd;border-radius:16px;background:#fff;color:#3a3226;font:inherit;font-size:18px;font-weight:700;cursor:pointer;touch-action:manipulation}
.bgr .bgr-w button[aria-pressed="true"]{border-color:#e0a32e;background:#ffe7a6}
.bgr label{display:block;font-size:16px;font-weight:700;margin:14px 0 4px}
.bgr input{width:100%;box-sizing:border-box;min-height:48px;border:3px solid #e2d6bd;border-radius:14px;padding:0 12px;font:inherit;font-size:18px;background:#fff}
.bgr .bgr-row{display:flex;gap:10px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap}
.bgr .bgr-row button{min-height:56px;padding:0 22px;border:0;border-radius:16px;font:inherit;font-size:19px;font-weight:700;cursor:pointer}
.bgr .bgr-send{background:#ffd66b;box-shadow:0 4px 0 #d9a93a;color:#3a3226}
.bgr .bgr-send:disabled{opacity:.45;cursor:default}
.bgr .bgr-no2{background:#efe6d2;color:#3a3226}
.bgr button:focus-visible,.bgr input:focus-visible{outline:5px solid #3b82f6;outline-offset:3px}
.bgr .bgr-done{font-size:22px;font-weight:700;text-align:center;margin:18px 0 6px}
`;

function injectCss() {
  if (document.getElementById('bgr-css')) return;
  const st = document.createElement('style'); st.id = 'bgr-css'; st.textContent = CSS; document.head.appendChild(st);
}
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * @param info { no?, id?, answer? }
 * @param opt  { teacher?: true（ひとことを 長く 書ける）, doneMs?: 1200 }
 * @returns Promise<{ where, note } | null>
 */
export function openBugReport(info = {}, opt = {}) {
  injectCss();
  const back = document.activeElement;
  return new Promise((resolve) => {
    const bg = document.createElement('div'); bg.className = 'bgr-bg'; bg.setAttribute('data-island', 'bug-report');
    const no = info.no || info.id || '';
    bg.innerHTML = `<div class="bgr" role="dialog" aria-modal="true" aria-labelledby="bgr-h">
      <button type="button" class="bgr-x">✕ とじる</button>
      <h2 id="bgr-h">🐞 もんだいの ほうこく</h2>
      ${no ? `<p class="bgr-no">もんだい ${esc(no)}</p>` : ''}
      <p class="bgr-tip">もんだいの ぶんや こたえが まちがって いる ときに おしてね。むずかしい ときは、ヒントを つかおう。</p>
      <p class="bgr-q">どこが おかしい？</p>
      <div class="bgr-w" role="group" aria-label="どこが おかしい？">${BUG_WHERE.map(([k, t]) => `<button type="button" data-w="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
      <label for="bgr-note">ひとこと（かかなくても いいよ）</label>
      <input id="bgr-note" maxlength="${opt.teacher ? 200 : 60}" autocomplete="off">
      <div class="bgr-row"><button type="button" class="bgr-no2">やめる</button><button type="button" class="bgr-send" disabled>おくる</button></div>
    </div>`;
    document.body.appendChild(bg); document.body.classList.add('bgr-open'); // 島の キー操作は body.bgr-open の あいだ 休む（learn-map の lm-open と おなじ）
    const box = bg.firstElementChild, send = box.querySelector('.bgr-send'), note = box.querySelector('#bgr-note');
    const ws = [...box.querySelectorAll('[data-w]')];
    let where = '';
    const pick = (b) => { where = b.dataset.w; ws.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); send.disabled = false; };
    ws.forEach((b) => b.addEventListener('click', () => { pick(b); }));
    const focusables = () => [...box.querySelectorAll('button:not(:disabled),input')];
    let closed = false;
    function close(v) {
      if (closed) return; closed = true;
      window.removeEventListener('keydown', guard, true);
      bg.remove(); document.body.classList.remove('bgr-open'); try { back?.focus?.({ preventScroll: true }); } catch { /* */ }
      resolve(v);
    }
    send.addEventListener('click', () => {
      if (!where) return;
      const v = { where, note: note.value.trim() };
      box.innerHTML = '<p class="bgr-done" role="status">おくったよ。ありがとう！</p>';
      setTimeout(() => close(v), opt.doneMs ?? 1200);
    });
    box.querySelector('.bgr-no2').addEventListener('click', () => close(null));
    box.querySelector('.bgr-x').addEventListener('click', () => close(null));
    bg.addEventListener('click', (e) => { if (e.target === bg) close(null); });
    // この 画面の キーは 島に とどけない（数字キーで 島の 答えを えらんで しまわない ように）
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (isBack(e)) { e.preventDefault(); close(null); return; }
      const i = ws.indexOf(e.target);
      if (i >= 0 && /^Arrow/.test(e.key)) { e.preventDefault(); const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1; ws[(i + d + ws.length) % ws.length].focus(); return; }
      if (e.key === 'Enter' && e.target === note && where) { e.preventDefault(); send.click(); return; }
      if (e.key === 'Tab') {
        const f = focusables(); if (!f.length) return;
        const k = f.indexOf(document.activeElement);
        if (e.shiftKey && k <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    box.addEventListener('keyup', (e) => e.stopPropagation());
    // フォーカスが 外に ある ときの キーも 止める
    function guard(e) {
      if (box.contains(e.target)) return;
      e.stopPropagation(); e.preventDefault();
      if (e.key === 'Escape') close(null); else ws[0].focus();
    }
    window.addEventListener('keydown', guard, true);
    ws[0].focus({ preventScroll: true });
  });
}

installFitText(); // へんな 改行を なくす（共通 0.4.2）
