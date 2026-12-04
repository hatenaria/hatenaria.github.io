// balloon-menu.js — 島の ききゅうはまから、ホームや ほかの 島へ じかに とぶ（共通 0.4.9〜）
// 島から：Island.openBalloon() で ひらく（島の ききゅうはまを しらべた とき）
//  ・行き先：🏠 ホーム と、いま 行ける 島（学年・先生の 設定で とじて いる 島は 行けない わけを 出す）
//  ・島へ とぶ ときは、先に クラスの 設定を 読みなおす（さいだい 3秒。先生が 開けた すぐ あとでも とどく）
//  ・島へは ?arrive=balloon を つけて とぶ（島は タイトルを とばして ききゅうはまから 始める。14-10）
import { ISLANDS, islandWhy, WHY_TEXT } from './islands.js?v=0.51.0';
import { installKeyNav } from './keynav.js?v=0.51.0';

const CSS = `
.hb-wrap{position:fixed;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;background:rgba(30,40,60,.45);padding:12px}
.hb-card{width:min(720px,96vw);max-height:94vh;overflow:auto;background:#fffaf0;border-radius:24px;box-shadow:0 10px 0 #e3d3ad,0 16px 40px rgba(0,0,0,.25);padding:18px 18px 16px;
  font-family:"Zen Maru Gothic","Hiragino Maru Gothic ProN","BIZ UDPGothic",sans-serif;color:#4a3f2c;word-break:keep-all;overflow-wrap:break-word;line-break:strict}
.hb-card h2{margin:0 0 4px;font-size:24px;text-align:center}
.hb-card p{margin:0 0 12px;text-align:center;font-size:16px}
.hb-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.hb-dest{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 8px 12px;border:4px solid #f0e2bd;border-radius:18px;background:#fff;cursor:pointer;font:inherit;font-weight:800;font-size:17px;color:inherit;box-shadow:0 4px 0 #e6d6ae}
.hb-dest img{width:100%;max-width:150px;aspect-ratio:3/2;object-fit:contain}
.hb-dest .hb-ico{font-size:44px;line-height:1.4}
.hb-dest small{font-size:13px;font-weight:700;color:#8a7a5c}
.hb-dest:hover:not(:disabled),.hb-dest:focus-visible{border-color:#f2b544;outline:none}
.hb-dest:disabled{cursor:default;opacity:.55;box-shadow:none}
.hb-dest.here{border-style:dashed}
.hb-row{display:flex;justify-content:center;margin-top:14px}
.hb-btn{font:inherit;font-weight:800;font-size:18px;padding:10px 26px;border:none;border-radius:14px;background:#ffd66b;color:#4a3f2c;box-shadow:0 4px 0 #d9a93a;cursor:pointer}
.hb-going{position:fixed;inset:0;z-index:99991;display:flex;align-items:center;justify-content:center;font:800 26px "Zen Maru Gothic",sans-serif;color:#fff;background:rgba(80,150,210,.75)}
`;

/**
 * @param {{ subject?:string, cls?:any, grade?:number, homeUrl:string, refresh?:()=>Promise<any> }} o
 * @returns {Promise<void>} とじたら おわる（とんだ ときは ページが かわる）
 */
export function openBalloonMenu(o) {
  if (!document.querySelector('style[data-hb]')) { const st = document.createElement('style'); st.dataset.hb = ''; st.textContent = CSS; document.head.append(st); }
  const root = new URL('./', o.homeUrl);
  return new Promise((done) => {
    const wrap = document.createElement('div'); wrap.className = 'hb-wrap'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', 'ききゅうで どこへ いく？');
    const card = document.createElement('div'); card.className = 'hb-card';
    card.innerHTML = '<h2>🎈 ききゅうで どこへ いく？</h2><p>ホームにも、ほかの しまにも、ここから そのまま いけるよ。</p>';
    const list = document.createElement('div'); list.className = 'hb-list';
    let offNav = () => {};
    const close = () => { wrap.remove(); offNav(); done(); };
    const go = async (url, name) => {
      const g = document.createElement('div'); g.className = 'hb-going'; g.textContent = `🎈 ${name}へ…`; document.body.append(g);
      if (o.refresh) { try { await Promise.race([o.refresh(), new Promise((r) => setTimeout(r, 3000))]); } catch { /* 前の まま */ } }
      location.href = url;
    };
    const add = (opt) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hb-dest' + (opt.here ? ' here' : ''); b.dataset.dest = opt.id;
      if (opt.img) { const im = document.createElement('img'); im.src = new URL(opt.img, root).href; im.alt = ''; b.append(im); } else { const s = document.createElement('span'); s.className = 'hb-ico'; s.textContent = opt.icon; b.append(s); }
      const n = document.createElement('span'); n.textContent = opt.name; b.append(n);
      if (opt.note) { const sm = document.createElement('small'); sm.textContent = opt.note; b.append(sm); }
      if (opt.disabled) b.disabled = true; else b.addEventListener('click', () => go(opt.url, opt.name));
      list.append(b);
    };
    add({ id: 'home', name: 'ホーム', icon: '🏠', url: o.homeUrl });
    for (const is of ISLANDS) {
      const here = is.subject === o.subject;
      const why = here ? '' : islandWhy(is, { cls: o.cls, grade: o.grade });
      const u = new URL(is.url, root); u.searchParams.set('arrive', 'balloon');
      add({ id: is.id, name: is.name, img: is.img, url: u.href, here, disabled: here || !!why, note: here ? 'いま ここ' : WHY_TEXT[why] || '' });
    }
    const row = document.createElement('div'); row.className = 'hb-row';
    const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'hb-btn'; cancel.dataset.act = 'close'; cancel.textContent = 'やめる';
    cancel.addEventListener('click', close); row.append(cancel);
    card.append(list, row); wrap.append(card);
    wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
    offNav = installKeyNav(card, { onBack: close }); // ↑↓←→ で えらぶ・Enter で とぶ・Esc／Backspace で やめる
    document.body.append(wrap);
    (list.querySelector('.hb-dest:not(:disabled)') || cancel).focus();
  });
}
