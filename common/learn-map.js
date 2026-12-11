// learn-map.js — ハテナリア 共通の「みちのり」と「6年間の ちず」（共通仕様書 14-8）
// 置いた人：ホームアイランド（2026-11-30）。島は データを わたすだけ。見た目は 14-7（あつ森風）。
//
//   import { openLearnMap } from '../common/learn-map.js';
//   const close = openLearnMap(data, progress, { grade: Island.grade, onUnit: (id) => startWorld(id) });
//
// data = {
//   subject: 'kokugo', title?: 'こくごの ちず',
//   areas:  [{ id:'kanji', name:'かんじの 森', color?:'#6fb06d', img? }],
//   path:   [{ id:'kokugo.g1.K.w01', name:'かずの かんじ', area:'kanji', grade:1, order:1 }],   // ならう じゅん
//   strands:[{ id:'moji', name:'ひらがな・かたかな・かん字' }],                                   // 6年間の ちずの 行
//   cells:  [{ strand:'moji', grade:1, units:['kokugo.g1.K.w01'] }, { strand:'moji', grade:2, label:'かん字 160字', ready:false }],
// }                                                                                               // grade 7 は 中学校
// progress = { [単元ID]: { star: 0|1|2 } }（Island.progress で ホームに 送って いる ☆★ と 同じ）
// opts = { grade?, onUnit?(id), onOpen?(), onClose?(), tab?: 'path'|'map', ac?, acd?, acl? }
// cells の soon：まだ ない マスに 出す ことば（ふつう「じゅんびちゅう」。'' で 出さない。例：'せいかつかで まなぶよ'）。strands の note：行の 名前の 下の 小さい せつめい

import { rich } from './quiz-kit.js';
import { installFitText } from './fit-text.js?v=0.70.10';
const isBack = (e) => e.key === 'Escape' || (e.key === 'Backspace' && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') && !e.target?.isContentEditable); // 0.4.9：Backspace でも もどる・とじる
const plainText = (s) => String(s ?? '').replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');

export const LEARN_MAP_VERSION = '0.3.1';

const CSS = `
.lm{position:fixed;inset:0;z-index:900;display:flex;align-items:stretch;justify-content:center;background:rgba(40,60,70,.35);padding:clamp(6px,1.4vh,12px);
  font-family:var(--qk-font,"Zen Maru Gothic","Hiragino Maru Gothic ProN","BIZ UDPGothic","Meiryo",sans-serif);color:#4a3f30}
.lm *{box-sizing:border-box}
.lm-sheet{position:relative;width:min(1600px,100%);display:flex;flex-direction:column;border-radius:clamp(22px,4vh,34px);min-height:0;
  background:#fbf6e8 radial-gradient(#efe4c8 2px,transparent 2.5px) 0 0/22px 22px;box-shadow:0 6px 0 #e3d6bb,0 18px 40px rgba(0,0,0,.25);overflow:hidden}
.lm-top{display:flex;align-items:center;gap:10px;padding:clamp(8px,1.6vh,16px) 16px clamp(4px,.8vh,8px);flex-wrap:wrap}
.lm-tag{display:inline-block;padding:clamp(4px,.8vh,7px) 22px;border-radius:999px;background:var(--lm-ac);color:#fff;font-size:clamp(18px,3vh,23px);font-weight:900;transform:rotate(-2deg);box-shadow:0 4px 0 var(--lm-acd)}
.lm-tabs{display:flex;gap:8px;margin-left:auto;margin-right:auto}
.lm button{font-family:inherit;color:inherit;border:none;cursor:pointer;touch-action:manipulation}
.lm button:focus-visible{outline:4px solid #3b82f6;outline-offset:2px}
.lm-tab{min-height:clamp(44px,7vh,56px);padding:0 18px;border-radius:999px;background:#fff;font-size:clamp(15px,2.4vh,18px);font-weight:700;box-shadow:0 4px 0 #e3d6bb}
.lm-tab[aria-selected="true"]{background:var(--lm-acl);box-shadow:0 4px 0 var(--lm-ac);color:var(--lm-acd)}
.lm-x{min-height:clamp(44px,7vh,60px);padding:0 18px;border-radius:999px;background:#fff;font-size:clamp(15px,2.4vh,18px);font-weight:700;box-shadow:0 4px 0 #e3d6bb}
.lm-x:active,.lm-tab:active,.lm-u:active,.lm-g:active,.lm-cell:active{transform:translateY(3px)}
.lm-body{flex:1;min-height:0;display:flex;flex-direction:column;padding:2px 16px clamp(10px,2vh,18px)}
.lm-head{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:0 0 clamp(6px,1.2vh,10px)}
.lm-grades{display:flex;flex-wrap:wrap;gap:6px}
.lm-g{min-width:clamp(44px,7vh,58px);min-height:clamp(40px,6.4vh,52px);padding:0 12px;border-radius:999px;background:#fff;font-size:clamp(14px,2.3vh,18px);font-weight:700;box-shadow:0 4px 0 #e3d6bb}
.lm-g[aria-pressed="true"]{background:var(--lm-ac);color:#fff;box-shadow:0 4px 0 var(--lm-acd)}
.lm-g:disabled{opacity:.45;cursor:default}
.lm-note{font-size:clamp(12px,1.9vh,15px);color:#7a6d56;margin:0;flex:1;min-width:200px}
.lm-filter{min-height:40px;padding:0 14px;border-radius:999px;background:var(--lm-acl);color:var(--lm-acd);font-weight:900;font-size:14px;box-shadow:0 3px 0 #e3d6bb}
.lm-cols{flex:1;min-height:0;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:clamp(8px,1.4vw,14px)}
.lm-area{min-height:0;display:flex;flex-direction:column;border-radius:clamp(18px,3vh,28px);background:#fff;box-shadow:0 5px 0 #e8dcc4;padding:clamp(6px,1.2vh,12px) clamp(6px,.8vw,12px)}
.lm-area h3{margin:0 0 clamp(4px,.8vh,8px);font-size:clamp(14px,2.3vh,18px);font-weight:900;display:flex;align-items:center;gap:6px}
.lm-area h3 i{display:inline-block;width:12px;height:12px;border-radius:50%;background:var(--c);flex:none}
.lm-list{flex:1;min-height:0;display:flex;flex-direction:column;gap:clamp(4px,.8vh,8px);overflow:auto}
.lm-u{flex:0 1 auto;display:flex;align-items:center;gap:8px;width:100%;min-height:clamp(34px,6vh,54px);padding:2px 8px;border-radius:clamp(12px,2vh,18px);background:#fbf6e8;text-align:left;font-size:clamp(12px,2.1vh,16px);font-weight:700;box-shadow:0 3px 0 #e8dcc4;transition:opacity .15s}
.lm-u .no{flex:none;display:inline-flex;align-items:center;justify-content:center;width:clamp(22px,3.6vh,32px);height:clamp(22px,3.6vh,32px);border-radius:50%;background:var(--c);color:#fff;font-weight:900;font-size:clamp(11px,1.8vh,15px)}
.lm-u .nm{flex:1;line-height:1.25;min-width:0;word-break:keep-all;overflow-wrap:normal} /* 0.4.6：ことばの 切れ目（空白）で だけ 改行。入りきらない ことばは 字を 小さく する（data-fit。えいごの しま「たん⏎じょうび」） */
.lm-list{container-type:inline-size}
@container (max-width:200px){.lm-u{flex-wrap:wrap;row-gap:2px;padding:4px 6px}.lm-u .nm{order:3;flex:1 1 100%;font-size:.92em}.lm-u .st{margin-left:auto}} /* 0.4.6：れつが せまい（たての iPad など）ときは、番号と はんこを 上に、名前を 下の 行に ひろく */
.lm-u .st{flex:none;width:clamp(22px,3.6vh,32px);height:clamp(22px,3.6vh,32px);border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:clamp(12px,2vh,17px);border:3px solid #e8c766;color:#d9a520;background:#fff}
.lm-u .st.s2{background:#f2c23c;border-color:#d9a520;color:#fff}
.lm-u .st.s0{border-color:#e3d6bb;color:#cfc2a6}
.lm-u.done{background:#f0f8ea}
.lm-u.now{outline:4px solid var(--lm-ac);outline-offset:-3px;background:var(--lm-acl)}
.lm-u .lab{display:inline-block;margin-right:4px;font-size:.78em;color:#fff;background:var(--lm-ac);border-radius:999px;padding:0 6px;font-weight:900}
.lm-u.next .lab{background:#b8a98b}
.lm-u.dim{opacity:.3}
.lm-u.hl{box-shadow:0 0 0 3px var(--lm-ac),0 3px 0 #e8dcc4}
.lm-map{flex:1;min-height:0;display:grid;grid-template-columns:minmax(96px,.95fr) repeat(var(--n),minmax(0,1fr));grid-template-rows:auto repeat(var(--r),minmax(0,1fr));gap:clamp(4px,.8vh,6px)}
.lm-map .gh{display:flex;align-items:center;justify-content:center;border-radius:12px;background:#fff;font-weight:900;font-size:clamp(12px,2vh,15px);padding:clamp(2px,.6vh,6px) 0;box-shadow:0 3px 0 #e8dcc4}
.lm-map .gh.cur{background:var(--lm-ac);color:#fff;box-shadow:0 3px 0 var(--lm-acd)}
.lm-map .sh{display:flex;flex-direction:column;justify-content:center;border-radius:14px;background:var(--lm-acl);padding:2px 8px;font-weight:900;font-size:clamp(12px,2vh,15px);line-height:1.25;min-height:0;overflow:hidden}
.lm-map .sh small{font-weight:700;font-size:clamp(10px,1.5vh,12px);color:#7a6d56}
.lm-cell{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:0;overflow:hidden;border-radius:14px;background:#fff;box-shadow:0 3px 0 #efe4c8;padding:2px 4px;font-size:clamp(11px,1.8vh,13px);font-weight:700;text-align:center;line-height:1.25}
.lm-cell.cur{background:#fffbe9}
.lm-cell b{font-size:clamp(12px,1.9vh,14px);color:#b98a10}
.lm-cell.wait{background:rgba(255,255,255,.55);box-shadow:none;border:2px dashed #eadfc6;color:#a89c86}
.lm-cell.none{background:transparent;box-shadow:none}
.lm-dots{display:flex;flex-wrap:wrap;gap:3px;justify-content:center}
.lm-dots i{width:9px;height:9px;border-radius:50%;background:#eadfc6}
.lm-dots i.s1{background:#f7d98a}.lm-dots i.s2{background:#f2b844}
@media (max-width:700px){.lm-cols{grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));overflow:auto}.lm-map{overflow:auto}}
@media (max-height:520px){.lm-note{display:none}}
`;
function injectCss() {
  if (document.getElementById('lm-css')) return;
  const s = document.createElement('style'); s.id = 'lm-css'; s.textContent = CSS; document.head.appendChild(s);
}
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const starOf = (progress, id) => Math.max(0, Math.min(2, Number(progress?.[id]?.star) || 0));
const stamp = (s) => `<span class="st s${s}" aria-label="${s === 2 ? '★' : s === 1 ? '☆' : 'まだ'}">${s === 2 ? '★' : s === 1 ? '☆' : '・'}</span>`;
const gradeName = (g) => (g === 7 ? '中学校' : `${g}年`);

/** その学年で「いま」と「つぎ」の 単元（ならう じゅんで、まだ ☆の ない はじめの 2つ） */
export function nowNext(data, progress, grade) {
  const list = (data.path || []).filter((u) => u.grade === grade).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const todo = list.filter((u) => starOf(progress, u.id) === 0);
  return { now: todo[0]?.id || null, next: todo[1]?.id || null, done: list.length - todo.length, total: list.length };
}

/** 矢印キーで、おした 向きの いちばん 近い ボタンへ（国語の島の spatial と 同じ 考え方） */
function spatial(k, box) {
  const f = [...box.querySelectorAll('button')].filter((x) => !x.disabled && x.getClientRects().length);
  if (!f.length) return;
  const a = document.activeElement;
  if (!f.includes(a)) { f[0].focus(); return; }
  const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best = null, bs = 1e9;
  for (const b of f) {
    if (b === a) continue;
    const q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy;
    const vo = q.top < r.bottom - 4 && q.bottom > r.top + 4;
    let main, side;
    if (k === 'ArrowRight') { if (!vo || (q.left < r.right - 4 && dx <= 4)) continue; main = dx; side = Math.abs(dy); }
    else if (k === 'ArrowLeft') { if (!vo || (q.right > r.left + 4 && dx >= -4)) continue; main = -dx; side = Math.abs(dy); }
    else if (k === 'ArrowDown') { if (q.top < r.bottom - 4 && dy <= 4) continue; main = dy; side = Math.abs(dx); }
    else { if (q.bottom > r.top + 4 && dy >= -4) continue; main = -dy; side = Math.abs(dx); }
    if (main <= 0) continue;
    const sc = main + side * 2; if (sc < bs) { bs = sc; best = b; }
  }
  if (best) { best.focus(); try { best.scrollIntoView({ block: 'nearest' }); } catch (e) { /* なにも しない */ } }
}

/**
 * 画面いっぱいの シートで ひらく。とじる 関数を 返す。
 * ひらいて いる あいだ body に「lm-open」が つく（島は これを 見て、歩くのを とめ、HUD を かくす）。opts.onOpen / onClose も よぶ。
 * キー：矢印で となりの ボタン、Tab は まどの 中だけ、Esc で とじる。まどの 外へは キーを わたさない。
 */
export function openLearnMap(data, progress = {}, opts = {}) {
  injectCss();
  const grades = [...new Set((data.path || []).map((u) => u.grade))].sort((a, b) => a - b);
  const pick = (g) => (grades.includes(g) ? g : grades.includes(Math.min(6, g || 0)) ? Math.min(6, g) : grades[0] || 1);
  let grade = pick(opts.grade), focusStrand = null;
  let tab = opts.tab === 'map' ? 'map' : 'path';
  const last = document.activeElement;

  const root = h('div', 'lm'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
  const sheet = h('div', 'lm-sheet'); root.appendChild(sheet);
  const ac = opts.ac || 'var(--qk-ac,var(--ac,#6fb06d))', acd = opts.acd || 'var(--qk-acd,var(--acd,#4a8a48))', acl = opts.acl || 'var(--qk-acl,var(--acl,#e6f4e0))';
  sheet.style.cssText = `--lm-ac:${ac};--lm-acd:${acd};--lm-acl:${acl}`;
  const top = h('div', 'lm-top');
  top.appendChild(h('span', 'lm-tag', rich(data.title || 'がくしゅうの ちず')));
  const tabs = h('div', 'lm-tabs'); tabs.setAttribute('role', 'tablist');
  const tPath = h('button', 'lm-tab', '🚩 みちのり'), tMap = h('button', 'lm-tab', '🗺 6年間の ちず');
  [tPath, tMap].forEach((b) => { b.type = 'button'; b.setAttribute('role', 'tab'); tabs.appendChild(b); });
  const x = h('button', 'lm-x', '✕ とじる'); x.type = 'button';
  top.append(tabs, x); sheet.appendChild(top);
  const body = h('div', 'lm-body'); sheet.appendChild(body);
  document.body.appendChild(root);
  document.body.classList.add('lm-open');

  const areaOf = (id) => (data.areas || []).find((a) => a.id === id) || { id, name: id };
  const colorOf = (id) => areaOf(id).color || 'var(--lm-ac)';
  const unitById = Object.fromEntries((data.path || []).map((u) => [u.id, u]));
  // 単元 → 6年間の ちずの 行（cells から）
  const strandOf = {};
  (data.cells || []).forEach((c) => (c.units || []).forEach((id) => { strandOf[id] = c.strand; }));
  const strandName = (id) => (data.strands || []).find((s) => s.id === id)?.name || '';

  function unitBtn(u, cls, label) {
    const s = starOf(progress, u.id);
    const b = h('button', 'lm-u' + (s ? ' done' : '') + (cls ? ' ' + cls : ''),
      `<span class="no">${u.order ?? ''}</span><span class="nm" data-fit>${label ? `<span class="lab">${label}</span>` : ''}${rich(u.name)}</span>${stamp(s)}`);
    b.type = 'button'; b.style.setProperty('--c', colorOf(u.area)); b.dataset.unit = u.id;
    if (opts.onUnit) b.addEventListener('click', () => { close(); opts.onUnit(u.id); });
    else b.setAttribute('aria-disabled', 'true');
    return b;
  }

  function drawPath() {
    body.innerHTML = '';
    const head = h('div', 'lm-head'), gs = h('div', 'lm-grades');
    for (let g = 1; g <= (grades.includes(7) ? 7 : 6); g++) { // 0.3.1：中学校（grade 7）の みちのりが ある ときは「中学」の タブ
      const b = h('button', 'lm-g', g === 7 ? '中学' : `${g}年`); b.type = 'button'; b.setAttribute('aria-pressed', String(g === grade));
      if (!grades.includes(g)) { b.disabled = true; b.title = 'じゅんびちゅう'; }
      b.addEventListener('click', () => { grade = g; focusStrand = null; drawPath(); body.querySelector('.lm-g[aria-pressed="true"]')?.focus(); });
      gs.appendChild(b);
    }
    head.appendChild(gs);
    const nn = nowNext(data, progress, grade);
    head.appendChild(h('p', 'lm-note', `${gradeName(grade)}：${nn.total}この うち ${nn.done}こ ☆` + (nn.now ? '。わくの ところが「いま」' : '')));
    if (focusStrand) {
      const fb = h('button', 'lm-filter', `「${rich(strandName(focusStrand))}」だけ 見て いるよ ✕`); fb.type = 'button';
      fb.addEventListener('click', () => { focusStrand = null; drawPath(); });
      head.appendChild(fb);
    }
    body.appendChild(head);
    const areas = (data.areas || []).filter((a) => (data.path || []).some((u) => u.grade === grade && u.area === a.id));
    const cols = h('div', 'lm-cols'); cols.style.setProperty('--n', String(Math.max(1, areas.length)));
    areas.forEach((a) => {
      const box = h('div', 'lm-area'); box.style.setProperty('--c', colorOf(a.id));
      box.appendChild(h('h3', '', `<i></i>${rich(a.name)}`));
      const list = h('div', 'lm-list');
      (data.path || []).filter((u) => u.grade === grade && u.area === a.id).sort((p, q) => (p.order ?? 0) - (q.order ?? 0))
        .forEach((u) => {
          let cls = u.id === nn.now ? 'now' : u.id === nn.next ? 'next' : '';
          if (focusStrand) cls += strandOf[u.id] === focusStrand ? ' hl' : ' dim';
          list.appendChild(unitBtn(u, cls, u.id === nn.now ? 'いま' : u.id === nn.next ? 'つぎ' : ''));
        });
      box.appendChild(list); cols.appendChild(box);
    });
    body.appendChild(cols);
  }

  function drawMap() {
    body.innerHTML = '';
    const head = h('div', 'lm-head');
    head.appendChild(h('p', 'lm-note', 'たては まなぶ ことの なかま、よこは 学年。マスを おすと、その 単元が みちのりで 見られるよ。'));
    body.appendChild(head);
    const cols = [1, 2, 3, 4, 5, 6].concat((data.cells || []).some((c) => c.grade === 7) ? [7] : []);
    const strands = data.strands || [];
    const m = h('div', 'lm-map'); m.style.setProperty('--n', String(cols.length)); m.style.setProperty('--r', String(Math.max(1, strands.length)));
    m.appendChild(h('div', ''));
    cols.forEach((g) => m.appendChild(h('div', 'gh' + (g === grade ? ' cur' : ''), gradeName(g))));
    strands.forEach((st) => {
      m.appendChild(h('div', 'sh', rich(st.name) + (st.note ? `<small>${rich(st.note)}</small>` : '')));
      cols.forEach((g) => {
        const cs = (data.cells || []).filter((c) => c.strand === st.id && c.grade === g);
        const units = cs.flatMap((c) => (c.ready === false ? [] : c.units || []));
        if (!units.length) {
          const c0 = cs[0];
          const soon = c0 && c0.soon !== undefined ? c0.soon : 'じゅんびちゅう';
          const d = h('div', 'lm-cell ' + (c0 ? 'wait' : 'none'), c0 ? `${c0.label ? `<span>${rich(c0.label)}</span>` : ''}${soon ? `<span>${rich(soon)}</span>` : ''}` : '');
          m.appendChild(d); return;
        }
        const got = units.reduce((n, id) => n + starOf(progress, id), 0);
        const b = h('button', 'lm-cell' + (g === grade ? ' cur' : ''),
          `<b>☆ ${got} / ${units.length * 2}</b><span class="lm-dots">${units.map((id) => `<i class="s${starOf(progress, id)}"></i>`).join('')}</span>` + (cs[0]?.label ? `<span>${rich(cs[0].label)}</span>` : ''));
        b.type = 'button'; b.setAttribute('aria-label', `${gradeName(g)} ${plainText(st.name)}：${units.length}この 単元、☆ ${got}`);
        b.dataset.strand = st.id; b.dataset.grade = String(g);
        b.addEventListener('click', () => {
          if (!grades.includes(g)) return;
          grade = g; focusStrand = st.id; tab = 'path'; draw();
          (body.querySelector('.lm-u.hl') || body.querySelector('.lm-g[aria-pressed="true"]'))?.focus();
        });
        m.appendChild(b);
      });
    });
    body.appendChild(m);
  }

  function draw() {
    tPath.setAttribute('aria-selected', String(tab === 'path')); tMap.setAttribute('aria-selected', String(tab === 'map'));
    tab === 'path' ? drawPath() : drawMap();
  }
  tPath.addEventListener('click', () => { tab = 'path'; draw(); });
  tMap.addEventListener('click', () => { tab = 'map'; draw(); });

  // キーは まどの 中だけで つかう（島の 主人公が 歩かないように）
  const KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' ', 'Escape', 'Tab', 'Backspace']);
  const onKey = (e) => {
    if (!KEYS.has(e.key)) return;
    e.stopPropagation();
    if (e.type !== 'keydown') return;
    if (isBack(e)) { e.preventDefault(); close(); return; }
    if (e.key === 'Backspace') return;
    if (e.key.startsWith('Arrow')) { e.preventDefault(); spatial(e.key, sheet); return; }
    if (e.key === 'Tab') {
      const f = [...sheet.querySelectorAll('button')].filter((b) => !b.disabled && b.getClientRects().length);
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1]?.focus(); }
      else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0]?.focus(); }
    }
  };
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKey, true);
  root.addEventListener('pointerdown', (e) => { if (e.target === root) close(); });
  x.addEventListener('click', () => close());
  let closed = false;
  function close() {
    if (closed) return; closed = true;
    window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKey, true);
    root.remove(); document.body.classList.remove('lm-open');
    try { last?.focus?.({ preventScroll: true }); } catch (e) { /* なにも しない */ }
    opts.onClose?.();
  }
  draw();
  opts.onOpen?.();
  setTimeout(() => (body.querySelector('.lm-u.now') || x).focus({ preventScroll: true }), 0);
  return close;
}

installFitText(); // へんな 改行を なくす（共通 0.4.2）
