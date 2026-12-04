// app-back.js — apps/ の アプリに「🏝 しまに もどる」ボタンを 出す（共通 0.4.5〜）
// アプリの </body> の 前に 1行：<script src="../../common/app-back.js" defer></script>
// 島から appUrl() で ひらいた とき（?from= が ある とき）だけ 出る。ハテナリアの 中の URL に だけ もどる。
(() => {
  const KEY = 'hatenaria-app-from';
  let from = null;
  try {
    const q = new URLSearchParams(location.search).get('from');
    if (q && new URL(q, location.href).origin === location.origin) { from = q; sessionStorage.setItem(KEY, q); }
    else from = sessionStorage.getItem(KEY);
  } catch { /* むし */ }
  if (!from) return;
  const a = document.createElement('a');
  a.href = from;
  a.textContent = '🏝 しまに もどる';
  a.setAttribute('data-app-back', '');
  a.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:99999;padding:10px 16px;border-radius:14px;background:#ffd66b;color:#3a3226;'
    + 'font:bold 16px/1.2 "Hiragino Maru Gothic ProN","BIZ UDPGothic",sans-serif;text-decoration:none;box-shadow:0 4px 0 #d9a93a;white-space:nowrap';
  a.addEventListener('click', () => { try { sessionStorage.removeItem(KEY); } catch { /* むし */ } });
  (document.body || document.documentElement).appendChild(a);
})();
