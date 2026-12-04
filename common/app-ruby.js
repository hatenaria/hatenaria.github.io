// app-ruby.js — apps/ の アプリで、その 学年で 習わない 漢字に ルビを つける（または かなに かえる）（共通 0.4.7〜）
// 使い方（アプリの </body> の 前）：
//   <script src="../../common/app-ruby.js" data-words='{"割合":"わり|あい","段":"だん","縦":"=たて"}' defer></script>
// ・"よみ"      … ことば ぜんたいに ルビ（例 "段":"だん"）
// ・"よ|み"     … 1字ずつ ルビ（"|" で 区切る。字の 数と おなじ 数）。例 "割合":"わり|あい"
// ・"=かな"     … かなに おきかえる（例 "縦":"=たて"）
// ・図（<svg>）の 中は ルビが つけられないので、data-svgwords='{"割合":"わりあい"}' で かなに おきかえる
// あとから 出た 文字（問題の 切りかえ など）にも つく。<ruby>・<svg>・入力らん・<script>・<style> の 中は さわらない。
(() => {
  const me = document.currentScript;
  let words = {};
  let svgWords = {};
  try { words = JSON.parse(me?.dataset.words || '{}'); svgWords = JSON.parse(me?.dataset.svgwords || '{}'); } catch { return; }
  const svgKeys = Object.keys(svgWords).sort((a, b) => b.length - a.length);
  const svgRe = svgKeys.length ? new RegExp(svgKeys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g') : null;
  const keys = Object.keys(words).sort((a, b) => b.length - a.length);
  if (!keys.length) return;
  const re = new RegExp(keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  const SKIP = 'ruby,rt,svg,script,style,textarea,input,select,option,[contenteditable],[data-noruby]';
  const make = (w) => {
    const v = words[w];
    if (v.startsWith('=')) return document.createTextNode(v.slice(1));
    const r = document.createElement('ruby');
    const parts = v.split('|');
    if (parts.length === [...w].length && parts.length > 1) {
      [...w].forEach((ch, i) => { r.append(ch); const t = document.createElement('rt'); t.textContent = parts[i]; r.append(t); });
    } else { r.append(w); const t = document.createElement('rt'); t.textContent = v; r.append(t); }
    return r;
  };
  const fixText = (n) => {
    const p = n.parentElement;
    if (!p) return;
    if (svgRe && p.closest('svg') && !p.closest('script,style')) { const t = n.data.replace(svgRe, (w) => svgWords[w]); if (t !== n.data) n.data = t; return; }
    if (p.closest(SKIP)) return;
    const s = n.data;
    re.lastIndex = 0;
    if (!re.test(s)) return;
    re.lastIndex = 0;
    const frag = document.createDocumentFragment();
    let last = 0, m;
    while ((m = re.exec(s))) { if (m.index > last) frag.append(s.slice(last, m.index)); frag.append(make(m[0])); last = m.index + m[0].length; }
    if (last < s.length) frag.append(s.slice(last));
    n.replaceWith(frag);
  };
  const walk = (root) => {
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType !== 1 || (root.closest?.(SKIP) && !(svgRe && root.closest?.('svg')))) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const list = []; let n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(fixText);
  };
  let busy = false;
  const go = () => {
    walk(document.body);
    new MutationObserver((ms) => {
      if (busy) return;
      busy = true;
      try { for (const m of ms) { if (m.type === 'characterData') fixText(m.target); else m.addedNodes.forEach(walk); } } finally { busy = false; }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) go(); else addEventListener('DOMContentLoaded', go, { once: true });
  // ページの title も
  try { document.title = document.title.replace(re, (w) => (words[w].startsWith('=') ? words[w].slice(1) : w)); } catch { /* むし */ }
})();
