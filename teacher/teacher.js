// 0.70.0：ページの 中から うつした（CSP）
const msg = document.getElementById('msg');
let code = null;
fetch('hatenaria-teacher-code.txt', { cache: 'no-cache' }).then((r) => r.text()).then((t) => {
  code = t;
  const m = t.match(/版\s*([0-9]+\.[0-9]+\.[0-9]+)（([0-9-]+)/);
  document.getElementById('ver').innerHTML = m ? `版 ${m[1]} <span style="white-space:nowrap">（${m[2]}）</span>` : '版 ？';
}).catch(() => { document.getElementById('ver').textContent = '読みこめませんでした。ページを 開き直して ください。'; });
document.getElementById('copy').addEventListener('click', async () => {
  if (!code) { msg.textContent = 'まだ 読みこみ中です。少し 待って ください。'; return; }
  try { await navigator.clipboard.writeText(code); msg.textContent = '✅ コピーしました。Apps Script に はりつけて ください。'; }
  catch { msg.textContent = 'コピーが できませんでした。ダウンロードを 使って ください。'; }
});
