// keynav.js — 小窓の 中を キーボードで うごく（共通 0.4.9〜）
//  ・↑↓←→：画面の 上で その 向きに いちばん ちかい ボタンへ（ならびが ばらばらでも、見た目の とおりに 動く）
//  ・Enter・スペース：えらんで いる ボタンを おす（ボタンの ふつうの 動き）
//  ・Esc・Backspace：もどる・とじる（onBack）。入力らんの 中の Backspace は 字を けす ほうに つかう
// 使い方：const off = installKeyNav(panel, { onBack: () => close() });  …  とじる ときに off()
//   えらべる もの：button・a[href]・[tabindex="0"]・[data-nav]（hidden・disabled は のぞく）。えらばせたくない ものには data-nonav
const SEL = 'button:not([disabled]),a[href],[tabindex="0"],[data-nav]';
const typing = (t) => /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName || '') || !!t?.isContentEditable;

/** いま の 場所 r から 向き d に いちばん ちかい もの（向きの ずれは 2ばいに 数える） */
export function nearest(items, from, d) {
  const r = from.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best = null, bs = Infinity;
  for (const el of items) {
    if (el === from) continue;
    const q = el.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
    const dx = x - cx, dy = y - cy;
    let main, side;
    if (d === 'ArrowRight') { if (q.left < r.right - 4 && dx <= 4) continue; main = dx; side = Math.abs(dy); }
    else if (d === 'ArrowLeft') { if (q.right > r.left + 4 && dx >= -4) continue; main = -dx; side = Math.abs(dy); }
    else if (d === 'ArrowDown') { if (q.top < r.bottom - 4 && dy <= 4) continue; main = dy; side = Math.abs(dx); }
    else { if (q.bottom > r.top + 4 && dy >= -4) continue; main = -dy; side = Math.abs(dx); }
    if (main <= 0) continue;
    const sc = main + side * 2;
    if (sc < bs) { bs = sc; best = el; }
  }
  return best;
}

const STACK = []; // いちばん あとに ひらいた 小窓だけが キーを うけとる
export function installKeyNav(root, { onBack = null, first = null } = {}) {
  const items = () => [...root.querySelectorAll(SEL)].filter((el) => !el.closest('[data-nonav],[hidden],[inert]') && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  const onKey = (e) => {
    if (!root.isConnected) { off(); return; }
    const top = STACK.filter((x) => x.root.isConnected).pop(); if (top && top.root !== root) return;
    const k = e.key;
    if ((k === 'Escape' || (k === 'Backspace' && !typing(e.target))) && onBack) { if (e.repeat) return; e.preventDefault(); e.stopPropagation(); onBack(); return; }
    if (!k.startsWith('Arrow')) return;
    if (typing(e.target) && (k === 'ArrowLeft' || k === 'ArrowRight')) return; // 入力らんの カーソル
    const list = items(); if (!list.length) return;
    e.preventDefault(); e.stopPropagation();
    const cur = root.contains(document.activeElement) && list.includes(document.activeElement) ? document.activeElement : null;
    const next = cur ? nearest(list, cur, k) : (first ? root.querySelector(first) : null) || list[0];
    if (next) { next.focus(); next.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }
  };
  addEventListener('keydown', onKey, true);
  const me = { root }; STACK.push(me);
  const off = () => { removeEventListener('keydown', onKey, true); const i = STACK.indexOf(me); if (i >= 0) STACK.splice(i, 1); };
  return off;
}
