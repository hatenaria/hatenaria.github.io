// fit-text.js — へんな 改行を なくす（共通 0.4.2〜）
// きまり：
//  1. ことばの とちゅうでは 折り返さない（空白＝ことばの 切れ目で だけ 改行）。
//  2. ボタン・見出しは、1つの ことばが 入りきらないときは 字を 小さくして 1行に おさめる（最小 60%）。
//  2b. ルビの ついた ことば（食料 など）の 中でも 折り返さない（0.4.4。しゃかいの しま v0.22.6 から）
//  3. ふつうの 文は、どうしても 入りきらない 長い ことばだけ 字の あいだで 折り返す（さいごの 手段）。
// 使い方：import { installFitText } from '.../common/fit-text.js'; installFitText();
//   個別に 小さくしたい 要素には data-fit を つける。小さくしたくない 要素には data-nofit。

const CSS = `
:where(html){word-break:keep-all;overflow-wrap:break-word;line-break:strict}
:where(ruby){white-space:nowrap}
:where(button,.btn,h1,h2,h3,h4,label,[data-fit]){overflow-wrap:normal}
@supports (text-wrap:balance){:where(button,.btn,h1,h2,h3,h4,[data-fit]){text-wrap:balance}}
@supports (text-wrap:pretty){:where(p,li,dd,td,.body,.msg){text-wrap:pretty}}
`;
const SEL = 'button,.btn,h1,h2,h3,h4,[data-fit]';
const MIN = 0.6;

function fitOne(el) {
  if (el.closest('[data-nofit]') || !el.isConnected) return;
  const base = el.dataset.fitBase;
  if (base !== undefined) { el.style.fontSize = base; el.style.overflowWrap = ''; if (el.dataset.fitPad) { el.style.paddingLeft = el.style.paddingRight = ''; delete el.dataset.fitPad; } } // もとに もどしてから はかる
  if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
  if (el.scrollWidth <= el.clientWidth + 1) { if (base !== undefined) delete el.dataset.fitBase; return; }
  if (base === undefined) el.dataset.fitBase = el.style.fontSize || '';
  const start = parseFloat(getComputedStyle(el).fontSize) || 16;
  let fs = start;
  while (el.scrollWidth > el.clientWidth + 1 && fs > start * MIN) {
    fs = Math.max(start * MIN, fs - Math.max(1, start * 0.05));
    el.style.fontSize = fs + 'px';
  }
  // まだ 入らなければ、ボタンの 左右の よはくを へらす
  if (el.scrollWidth > el.clientWidth + 1) { el.style.paddingLeft = el.style.paddingRight = '4px'; el.dataset.fitPad = '1'; }
  // それでも 入らない 長い 文は、字の 大きさを もどして 折り返しを ゆるす（さいごの 手段）
  if (el.scrollWidth > el.clientWidth + 1) { el.style.fontSize = el.dataset.fitBase; el.style.paddingLeft = el.style.paddingRight = ''; delete el.dataset.fitPad; el.style.overflowWrap = 'anywhere'; }
}

let queued = new Set(), raf = 0, all = false;
function flush() {
  raf = 0;
  const list = all ? document.querySelectorAll(SEL) : queued;
  for (const el of list) { try { fitOne(el); } catch { /* むし */ } }
  queued = new Set(); all = false;
}
function schedule() { if (!raf) raf = requestAnimationFrame(flush); }
function addTree(n) {
  if (n.nodeType !== 1) { if (n.parentElement) addTree(n.parentElement); return; }
  const own = n.closest?.(SEL);
  if (own) queued.add(own);
  n.querySelectorAll?.(SEL).forEach((e) => queued.add(e));
}

export function fitNow(root = document) { root.querySelectorAll(SEL).forEach(fitOne); }

export function installFitText() {
  if (window.__fitText) return;
  window.__fitText = true;
  const st = document.createElement('style');
  st.dataset.fitText = '';
  st.textContent = CSS;
  document.head.prepend(st); // 先に 入れて、各画面の きまりで 上書き できるように
  const start = () => {
    all = true; schedule();
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'childList') m.addedNodes.forEach(addTree);
        else addTree(m.target);
      }
      if (queued.size) schedule();
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    let t = 0;
    addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { all = true; schedule(); }, 120); });
    document.fonts?.ready?.then(() => { all = true; schedule(); });
  };
  if (document.body) start(); else addEventListener('DOMContentLoaded', start, { once: true });
}
