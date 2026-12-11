// balloon-menu.js — 島の ききゅうはまから、ホームや ほかの 島へ じかに とぶ（共通 0.4.9〜）
// 0.4.10：見た目を ホームの 気球の 画面（どの しまへ いく？）と おなじに した（アプリの 統一感。2026-12-04 依頼者）
//  ・海の 絵の 上に 島が うかぶ。◀▶・←→・スワイプで 島を えらび、「しゅっぱつ」で とぶ。いちばん はじめは 🏠 ホーム
//  ・いまの 島は「いま ここ」。学年・先生の 設定で 行けない 島は くもって いて えらべない（きまりは common/islands.js）
//  ・↑↓ は 下の ボタン、Enter で けってい、Esc・Backspace で やめる
//  ・島へ とぶ 前に クラスの 設定を 読みなおす（さいだい 3秒）。島へは ?arrive=balloon（14-10）
// 島の CSS と まざらない ように、ぜんぶ .hb の 中に 書く
import { ISLANDS, islandWhy } from './islands.js?v=0.70.10';

const BG = 'assets/home/bg_islands.webp?v=0.70.10';
const CSS = `
.hb{position:fixed;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;background:rgba(20,40,60,.45);padding:10px;
  font-family:"Zen Maru Gothic","Hiragino Maru Gothic ProN","BIZ UDPGothic","Meiryo",sans-serif;color:#3a3226;word-break:keep-all;overflow-wrap:break-word;line-break:strict}
.hb *{box-sizing:border-box}
.hb-m{position:relative;width:min(980px,96vw);max-height:94vh;overflow:auto;padding:26px 30px;border-radius:32px;
  background:linear-gradient(#cdefff,#fffaf0 55%);box-shadow:0 6px 0 #e3d6bb,0 16px 40px rgba(0,0,0,.22)}
.hb-m h2{display:table;margin:0 auto 18px;padding:6px 26px;border-radius:999px;background:#4fb8cf;color:#fff;font-size:25px;font-weight:900;transform:rotate(-2deg);box-shadow:0 4px 0 #2f8ea5}
.hb-sea{position:relative;height:300px;border-radius:22px;overflow:hidden;margin-bottom:16px;background-size:cover;background-position:center 30%;background-repeat:no-repeat}
.hb-track{position:absolute;left:0;top:0;height:100%;display:flex;gap:24px;align-items:center;transition:transform .55s cubic-bezier(.3,.9,.3,1)}
.hb-isle{flex:0 0 180px;height:220px;border:none;background:none;position:relative;cursor:pointer;transform:scale(.72);transition:transform .45s;font:inherit;color:inherit;padding:0}
.hb-isle:focus-visible{outline:none}
.hb-isle.sel{transform:scale(1.08)}
.hb-isle img{position:absolute;left:-6px;width:192px;bottom:46px;pointer-events:none;-webkit-user-drag:none}
.hb-isle.sel img,.hb-isle.sel .hb-land{animation:hb-bob 2.4s ease-in-out infinite}
.hb-land{position:absolute;left:10px;right:10px;top:40px;height:120px;border-radius:50%;background:#f1dca5;box-shadow:0 14px 0 rgba(20,90,130,.25)}
.hb-land::before{content:"";position:absolute;left:14px;right:14px;top:-10px;height:96px;border-radius:50%;background:#9be3a8}
.hb-land .hb-house{position:absolute;left:50%;bottom:30px;width:120px;transform:translateX(-50%);z-index:1}
.hb-isle .hb-land img.hb-house{left:50%;bottom:30px;width:120px}
.hb-land span{position:absolute;left:0;right:0;top:-6px;font-size:58px;text-align:center}
.hb-iname{position:absolute;left:0;right:0;bottom:8px;font-size:19px;font-weight:bold;background:rgba(255,255,255,.9);border-radius:12px;padding:4px 0}
.hb-isle.fog img{filter:grayscale(.55) blur(.8px);opacity:.75}
.hb-tag{position:absolute;left:20px;right:20px;bottom:50px;background:rgba(255,255,255,.92);border-radius:10px;font-size:15px;padding:4px 0;font-weight:bold}
.hb-isle.here .hb-tag{background:#ffd66b}
.hb-row{display:flex;gap:14px;align-items:center;justify-content:center}
.hb-info{min-width:320px;text-align:center}.hb-info .t{font-size:26px;font-weight:bold}.hb-info .s{font-size:18px;color:#6b5f4f;margin-top:4px}
.hb-btn{min-height:64px;min-width:64px;padding:0 20px;border:none;border-radius:22px;background:#ffd66b;color:#3a3226;font:inherit;font-size:21px;font-weight:bold;box-shadow:0 6px 0 #d9a93a;cursor:pointer}
.hb-btn:active{box-shadow:0 2px 0 #d9a93a;transform:translateY(3px)}
.hb-btn:focus-visible{outline:4px solid #3b82f6;outline-offset:3px}
.hb-btn:disabled{opacity:.45;cursor:default}
.hb-btn.arrow{min-width:80px;font-size:28px}
.hb-btn.go{background:#f26b5b;color:#fff;box-shadow:0 5px 0 #b8473a;min-width:220px;font-size:24px}
.hb-btns{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;margin-top:14px}.hb-btns>:first-child{justify-self:start}.hb-btns>:last-child{justify-self:end}
.hb.lift .hb-m{animation:hb-lift .9s ease-in forwards}
@keyframes hb-bob{50%{transform:translateY(-8px)}}
@keyframes hb-lift{to{transform:translateY(-120vh);opacity:.2}}
@media (max-width:700px){.hb-m{padding:18px 14px}.hb-m h2{font-size:21px}.hb-info{min-width:0;flex:1}.hb-info .t{font-size:20px}.hb-info .s{font-size:15px}
  .hb-btn.arrow{min-width:56px}.hb-btn.go{min-width:0;font-size:19px}.hb-sea{height:240px}.hb-isle{flex-basis:150px;height:190px}.hb-isle img{width:160px;left:-5px}}
@media (max-height:620px){.hb-sea{height:220px}.hb-isle{height:180px}}
`;
const typing = (t) => /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName || '') || !!t?.isContentEditable;

/**
 * @param {{ subject?:string, cls?:any, grade?:number, homeUrl:string, refresh?:()=>Promise<any> }} o
 * @returns {Promise<void>} やめたら おわる（とんだ ときは ページが かわる）
 */
export function openBalloonMenu(o) {
  if (!document.querySelector('style[data-hb]')) { const st = document.createElement('style'); st.dataset.hb = ''; st.textContent = CSS; document.head.append(st); }
  const root = new URL('./', o.homeUrl);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  // ホームの 絵：isle_home（画像依頼セット17）。とどくまでは じぶんの いえの 絵を 島の 上に のせる
  const dests = [{ id: 'home', name: 'ホーム', icon: '🏠', url: o.homeUrl, why: '', img: new URL('assets/home/isle_home.webp?v=0.70.10', root).href, alt: new URL('assets/home/bld_house.webp?v=0.70.10', root).href }];
  for (const is of ISLANDS) {
    const here = is.subject === o.subject;
    const u = new URL(is.url, root); u.searchParams.set('arrive', 'balloon');
    dests.push({ id: is.id, name: is.name, icon: is.icon, img: new URL(is.img, root).href, url: u.href, here, minGrade: is.minGrade, why: here ? 'here' : islandWhy(is, { cls: o.cls, grade: o.grade }) });
  }
  const canGo = (d) => !d.why;
  return new Promise((done) => {
    const wrap = el('div', 'hb'); wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', 'ききゅうで どこへ いく？');
    const m = el('div', 'hb-m'); wrap.append(m);
    m.append(el('h2', '', '🎈 どこへ いく？'));
    const sea = el('div', 'hb-sea'); sea.style.backgroundImage = `url("${new URL(BG, root).href}"), linear-gradient(#9fdcf5 0%,#5ec3e8 45%,#3fa9d6 100%)`;
    const track = el('div', 'hb-track'); sea.append(track); m.append(sea);
    // はじめは、いま いる 島の つぎで いける ところ（なければ ホーム）
    const hereI = dests.findIndex((d) => d.here);
    let idx = 0;
    for (let k = 1; k <= dests.length; k++) { const j = (Math.max(hereI, 0) + k) % dests.length; if (canGo(dests[j])) { idx = j; break; } }
    const cards = dests.map((d, i) => {
      const b = el('button', 'hb-isle' + (canGo(d) ? '' : ' fog') + (d.here ? ' here' : '')); b.type = 'button'; b.dataset.dest = d.id; b.setAttribute('aria-label', d.name); b.tabIndex = -1;
      const landWith = (src) => { const land = el('div', 'hb-land'); if (src) { const im = el('img', 'hb-house'); im.src = src; im.alt = ''; land.append(im); } else land.append(el('span', '', d.icon)); return land; };
      if (d.img) { const im = el('img'); im.src = d.img; im.alt = ''; im.onerror = () => im.replaceWith(landWith(d.alt)); b.append(im); } else b.append(landWith(d.alt));
      b.append(el('div', 'hb-iname', d.name));
      if (d.why) b.append(el('div', 'hb-tag', d.why === 'here' ? 'いま ここ' : d.why === 'grade' ? `${d.minGrade}年生から` : d.why === 'closed' ? 'いまは おやすみ' : 'じゅんびちゅう'));
      b.addEventListener('click', () => { idx = i; render(); });
      track.append(b); return b;
    });
    const info = el('div', 'hb-info');
    const prev = el('button', 'hb-btn arrow', '◀'); prev.type = 'button'; prev.setAttribute('aria-label', 'まえ');
    const next = el('button', 'hb-btn arrow', '▶'); next.type = 'button'; next.setAttribute('aria-label', 'つぎ');
    const back = el('button', 'hb-btn', 'やめる'); back.type = 'button'; back.dataset.act = 'close';
    const go = el('button', 'hb-btn go', '🎈 しゅっぱつ'); go.type = 'button'; go.dataset.act = 'depart';
    const row = el('div', 'hb-row'); row.append(prev, info, next);
    const btns = el('div', 'hb-btns'); btns.append(back, el('span'), go);
    m.append(row, btns);
    const close = () => { wrap.remove(); removeEventListener('keydown', onKey, true); removeEventListener('resize', render); done(); };
    function render() {
      const d = dests[idx];
      cards.forEach((c, i) => c.classList.toggle('sel', i === idx));
      const cw = cards[0].offsetWidth + 24;
      track.style.transform = `translateX(${sea.clientWidth / 2 - cw / 2 - idx * cw}px)`;
      info.replaceChildren(el('div', 't', `${d.icon} ${d.name}`),
        el('div', 's', d.why === 'here' ? 'いま いる しまだよ' : d.why === 'grade' ? `${d.minGrade}年生に なったら いけるよ` : d.why === 'closed' ? 'いまは おやすみだよ' : d.why ? 'まだ いけないよ（じゅんびちゅう）' : d.id === 'home' ? 'じぶんの しまに かえるよ' : 'この しまへ いくよ'));
      go.disabled = !canGo(d);
      if (go.disabled && document.activeElement === go) back.focus();
    }
    prev.addEventListener('click', () => { idx = (idx + dests.length - 1) % dests.length; render(); });
    next.addEventListener('click', () => { idx = (idx + 1) % dests.length; render(); });
    back.addEventListener('click', close);
    go.addEventListener('click', async () => {
      const d = dests[idx]; if (!canGo(d)) return;
      go.disabled = true; wrap.classList.add('lift');
      const wait = o.refresh && d.id !== 'home' ? Promise.race([o.refresh().catch(() => {}), new Promise((r) => setTimeout(r, 3000))]) : null;
      await Promise.all([wait, new Promise((r) => setTimeout(r, 900))]);
      location.href = d.url;
    });
    // ←→ で 島、↑↓ で 下の ボタン、Enter・スペースで けってい、Esc・Backspace で やめる
    const onKey = (e) => {
      const k = e.key;
      if (k === 'Escape' || (k === 'Backspace' && !typing(e.target))) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) close(); return; }
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' ', 'Tab'].includes(k)) { e.stopPropagation(); return; }
      e.preventDefault(); e.stopPropagation();
      if (k === 'ArrowLeft') { prev.click(); (go.disabled ? back : go).focus(); return; }
      if (k === 'ArrowRight') { next.click(); (go.disabled ? back : go).focus(); return; }
      if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'Tab') { (document.activeElement === go || go.disabled ? back : go).focus(); return; }
      if (e.repeat) return;
      const a = document.activeElement; (m.contains(a) && a.tagName === 'BUTTON' ? a : go.disabled ? back : go).click();
    };
    addEventListener('keydown', onKey, true);
    // 海を 左右に スワイプしても えらべる
    let sx = null;
    sea.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    sea.addEventListener('pointerup', (e) => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) (dx < 0 ? next : prev).click(); });
    sea.addEventListener('pointercancel', () => { sx = null; });
    wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
    addEventListener('resize', render);
    document.body.append(wrap);
    requestAnimationFrame(() => { render(); (go.disabled ? back : go).focus(); });
  });
}
