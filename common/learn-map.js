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
// opts = { grade?, onUnit?(id), onClose?(), tab?: 'path'|'map', ac?, acd?, acl? }

import { rich } from './quiz-kit.js';

export const LEARN_MAP_VERSION = '0.1.0';

const CSS = `
.lm{position:fixed;inset:0;z-index:900;display:flex;align-items:stretch;justify-content:center;background:rgba(40,60,70,.35);padding:12px;
  font-family:var(--qk-font,"Zen Maru Gothic","Hiragino Maru Gothic ProN","BIZ UDPGothic","Meiryo",sans-serif);color:#4a3f30}
.lm *{box-sizing:border-box}
.lm-sheet{position:relative;width:min(1100px,100%);display:flex;flex-direction:column;border-radius:34px;
  background:#fbf6e8 radial-gradient(#efe4c8 2px,transparent 2.5px) 0 0/22px 22px;box-shadow:0 6px 0 #e3d6bb,0 18px 40px rgba(0,0,0,.25);overflow:hidden}
.lm-top{display:flex;align-items:center;gap:12px;padding:16px 18px 8px;flex-wrap:wrap}
.lm-tag{display:inline-block;padding:7px 24px;border-radius:999px;background:var(--lm-ac);color:#fff;font-size:23px;font-weight:900;transform:rotate(-2deg);box-shadow:0 4px 0 var(--lm-acd)}
.lm-tabs{display:flex;gap:8px;margin-left:auto;margin-right:auto}
.lm button{font-family:inherit;color:inherit;border:none;cursor:pointer;touch-action:manipulation}
.lm button:focus-visible{outline:4px solid #3b82f6;outline-offset:3px}
.lm-tab{min-height:56px;padding:0 20px;border-radius:999px;background:#fff;font-size:18px;font-weight:700;box-shadow:0 4px 0 #e3d6bb}
.lm-tab[aria-selected="true"]{background:var(--lm-acl);box-shadow:0 4px 0 var(--lm-ac);color:var(--lm-acd)}
.lm-x{min-height:60px;padding:0 18px;border-radius:999px;background:#fff;font-size:18px;font-weight:700;box-shadow:0 4px 0 #e3d6bb}
.lm-x:active,.lm-tab:active,.lm-u:active,.lm-g:active{transform:translateY(3px)}
.lm-body{flex:1;overflow:auto;padding:8px 18px 22px}
.lm-grades{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 12px}
.lm-g{min-width:60px;min-height:56px;padding:0 14px;border-radius:999px;background:#fff;font-size:18px;font-weight:700;box-shadow:0 4px 0 #e3d6bb}
.lm-g[aria-pressed="true"]{background:var(--lm-ac);color:#fff;box-shadow:0 4px 0 var(--lm-acd)}
.lm-g:disabled{opacity:.45;cursor:default}
.lm-note{font-size:15px;color:#7a6d56;margin:0 0 10px}
.lm-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:14px;align-items:start}
.lm-area{border-radius:28px;background:#fff;box-shadow:0 5px 0 #e8dcc4;padding:12px}
.lm-area h3{margin:0 0 10px;font-size:18px;font-weight:900;display:flex;align-items:center;gap:8px}
.lm-area h3 i{display:inline-block;width:14px;height:14px;border-radius:50%;background:var(--c)}
.lm-u{display:flex;align-items:center;gap:10px;width:100%;min-height:60px;margin:0 0 8px;padding:6px 10px;border-radius:20px;background:#fbf6e8;text-align:left;font-size:17px;font-weight:700;box-shadow:0 3px 0 #e8dcc4}
.lm-u .no{flex:none;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;background:var(--c);color:#fff;font-weight:900;font-size:16px}
.lm-u .nm{flex:1;line-height:1.35}
.lm-u .st{flex:none;width:34px;height:34px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:18px;border:3px solid #e8c766;color:#d9a520;background:#fff}
.lm-u .st.s2{background:#f2c23c;border-color:#d9a520;color:#fff}
.lm-u .st.s0{border-color:#e3d6bb;color:#cfc2a6}
.lm-u.done{background:#f0f8ea}
.lm-u.now{outline:4px solid var(--lm-ac);outline-offset:-2px;background:var(--lm-acl)}
.lm-u .lab{display:block;font-size:13px;color:var(--lm-acd);font-weight:900}
.lm-u.next .lab{color:#7a6d56}
.lm-map{width:100%;border-collapse:separate;border-spacing:6px;font-size:15px}
.lm-map th{background:#fff;border-radius:14px;padding:8px 6px;font-weight:900;box-shadow:0 3px 0 #e8dcc4}
.lm-map th.cur{background:var(--lm-ac);color:#fff;box-shadow:0 3px 0 var(--lm-acd)}
.lm-map th.row{text-align:left;min-width:120px}
.lm-map td{vertical-align:top;background:#fff;border-radius:14px;padding:6px;min-width:96px;box-shadow:0 3px 0 #efe4c8}
.lm-map td.cur{background:var(--lm-acl)}
.lm-map td.soon{background:#f4efe3;color:#a89c86}
.lm-map .cnt{font-weight:900;color:#b98a10;margin-bottom:4px}
.lm-map .chip{display:block;width:100%;margin:2px 0;padding:4px 6px;border-radius:10px;background:#fbf6e8;font-size:13px;text-align:left;min-height:32px}
.lm-map .chip.done{background:#f0f8ea}
.lm-map .soonlab{font-size:12px}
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

/** 画面いっぱいの シートで ひらく。とじる 関数を 返す */
export function openLearnMap(data, progress = {}, opts = {}) {
  injectCss();
  const grades = [...new Set((data.path || []).map((u) => u.grade))].sort((a, b) => a - b);
  let grade = grades.includes(opts.grade) ? opts.grade : grades.includes(Math.min(6, opts.grade || 0)) ? Math.min(6, opts.grade) : grades[0] || 1;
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

  const areaOf = (id) => (data.areas || []).find((a) => a.id === id) || { id, name: id };
  const colorOf = (id) => areaOf(id).color || 'var(--lm-ac)';
  const unitById = Object.fromEntries((data.path || []).map((u) => [u.id, u]));

  function unitBtn(u, cls, label) {
    const s = starOf(progress, u.id);
    const b = h('button', 'lm-u' + (s ? ' done' : '') + (cls ? ' ' + cls : ''),
      `<span class="no">${u.order ?? ''}</span><span class="nm">${label ? `<span class="lab">${label}</span>` : ''}${rich(u.name)}</span>${stamp(s)}`);
    b.type = 'button'; b.style.setProperty('--c', colorOf(u.area)); b.dataset.unit = u.id;
    if (opts.onUnit) b.addEventListener('click', () => { close(); opts.onUnit(u.id); });
    else b.setAttribute('aria-disabled', 'true');
    return b;
  }

  function drawPath() {
    body.innerHTML = '';
    const gs = h('div', 'lm-grades');
    for (let g = 1; g <= 6; g++) {
      const b = h('button', 'lm-g', `${g}年`); b.type = 'button'; b.setAttribute('aria-pressed', String(g === grade));
      if (!grades.includes(g)) { b.disabled = true; b.title = 'じゅんびちゅう'; }
      b.addEventListener('click', () => { grade = g; drawPath(); body.querySelector(`.lm-g[aria-pressed="true"]`)?.focus(); });
      gs.appendChild(b);
    }
    body.appendChild(gs);
    const nn = nowNext(data, progress, grade);
    body.appendChild(h('p', 'lm-note', `${gradeName(grade)}の みちのり：${nn.total}この うち ${nn.done}こ ☆が とれたよ。` + (nn.now ? 'わくの ついた ところが「いま」だよ。' : '')));
    const cols = h('div', 'lm-cols');
    const areas = (data.areas || []).filter((a) => (data.path || []).some((u) => u.grade === grade && u.area === a.id));
    areas.forEach((a) => {
      const box = h('div', 'lm-area'); box.style.setProperty('--c', colorOf(a.id));
      box.appendChild(h('h3', '', `<i></i>${rich(a.name)}`));
      (data.path || []).filter((u) => u.grade === grade && u.area === a.id).sort((p, q) => (p.order ?? 0) - (q.order ?? 0))
        .forEach((u) => box.appendChild(unitBtn(u, u.id === nn.now ? 'now' : u.id === nn.next ? 'next' : '', u.id === nn.now ? 'いま' : u.id === nn.next ? 'つぎ' : '')));
      cols.appendChild(box);
    });
    body.appendChild(cols);
  }

  function drawMap() {
    body.innerHTML = '';
    body.appendChild(h('p', 'lm-note', 'たては まなぶ ことの なかま、よこは 学年。☆の 数で、どこまで すすんだかが わかるよ。'));
    const t = h('table', 'lm-map');
    const cols = [1, 2, 3, 4, 5, 6].concat((data.cells || []).some((c) => c.grade === 7) ? [7] : []);
    let hd = '<tr><th class="row"></th>' + cols.map((g) => `<th class="${g === grade ? 'cur' : ''}">${gradeName(g)}</th>`).join('') + '</tr>';
    t.insertAdjacentHTML('beforeend', hd);
    (data.strands || []).forEach((s) => {
      const tr = h('tr'); tr.appendChild(h('th', 'row', rich(s.name)));
      cols.forEach((g) => {
        const cs = (data.cells || []).filter((c) => c.strand === s.id && c.grade === g);
        const td = h('td', g === grade ? 'cur' : '');
        if (!cs.length) { td.className += ' soon'; tr.appendChild(td); return; }
        cs.forEach((c) => {
          if (c.ready === false || !c.units?.length) {
            td.className += ' soon';
            td.insertAdjacentHTML('beforeend', `<div>${rich(c.label || '')}</div><div class="soonlab">じゅんびちゅう</div>`);
            return;
          }
          const us = c.units.map((id) => unitById[id] || { id, name: id });
          const got = us.reduce((n, u) => n + starOf(progress, u.id), 0);
          td.insertAdjacentHTML('beforeend', `<div class="cnt">☆ ${got} / ${us.length * 2}</div>` + (c.label ? `<div>${rich(c.label)}</div>` : ''));
          us.forEach((u) => {
            const ch = h('button', 'chip' + (starOf(progress, u.id) ? ' done' : ''), `${starOf(progress, u.id) === 2 ? '★' : starOf(progress, u.id) ? '☆' : '・'} ${rich(u.name)}`);
            ch.type = 'button'; ch.dataset.unit = u.id;
            if (opts.onUnit) ch.addEventListener('click', () => { close(); opts.onUnit(u.id); });
            td.appendChild(ch);
          });
        });
        tr.appendChild(td);
      });
      t.appendChild(tr);
    });
    body.appendChild(t);
  }

  function draw() {
    tPath.setAttribute('aria-selected', String(tab === 'path')); tMap.setAttribute('aria-selected', String(tab === 'map'));
    tab === 'path' ? drawPath() : drawMap();
  }
  tPath.addEventListener('click', () => { tab = 'path'; draw(); });
  tMap.addEventListener('click', () => { tab = 'map'; draw(); });

  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  document.addEventListener('keydown', onKey, true);
  root.addEventListener('pointerdown', (e) => { if (e.target === root) close(); });
  x.addEventListener('click', () => close());
  let closed = false;
  function close() {
    if (closed) return; closed = true;
    document.removeEventListener('keydown', onKey, true); root.remove();
    try { last?.focus?.({ preventScroll: true }); } catch (e) { /* なにも しない */ }
    opts.onClose?.();
  }
  draw();
  setTimeout(() => (body.querySelector('.lm-u.now') || x).focus({ preventScroll: true }), 0);
  return close;
}
