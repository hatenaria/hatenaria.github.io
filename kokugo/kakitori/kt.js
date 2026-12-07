/* かきとり テスト（こくごの しま）
   - 1もんずつ □に 字を 書く → さいごに まとめて こたえあわせ（ほんものの テストと おなじ）
   - ✕の 字は、お手本を 見ながら 1画ずつ れんしゅう
   はんていは judge.js（KJ）、字の データは data.js（KDATA：KanjiVG CC BY-SA 3.0）
   KTUI.test(root, items, {title, onExit(), onAgain(), onFinish(results)})
     items: [{id, tag, no, html（□は <span class="ktb" data-c="0"></span>）, ans:'字', yomi}] */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const a in attrs) e.setAttribute(a, attrs[a]); if (parent) parent.appendChild(e); return e; };
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const MARK = { o: '◯', a: '△', x: '✕' };

  /* ---- 書く ます ---- */
  function makePad(box, onStroke) {
    const svg = el('svg', { viewBox: '0 0 109 109', class: 'ktpad' }, box);
    el('line', { class: 'g', x1: 54.5, y1: 0, x2: 54.5, y2: 109 }, svg); el('line', { class: 'g', x1: 0, y1: 54.5, x2: 109, y2: 54.5 }, svg);
    const gModel = el('g', { class: 'model' }, svg), gHint = el('g', { class: 'hint' }, svg), gInk = el('g', { class: 'ink' }, svg), gNum = el('g', { class: 'num' }, svg);
    const P = { svg, strokes: [], enabled: true };
    let cur = null, curEl = null;
    const pt = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 109, (e.clientY - r.top) / r.height * 109]; };
    svg.addEventListener('pointerdown', e => { if (!P.enabled) return; e.preventDefault(); svg.setPointerCapture(e.pointerId); cur = [pt(e)]; curEl = el('polyline', { points: cur[0].join(',') }, gInk); });
    svg.addEventListener('pointermove', e => { if (!cur) return; (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(ev => cur.push(pt(ev))); curEl.setAttribute('points', cur.map(p => p.join(',')).join(' ')); });
    const end = () => { if (!cur) return; const pts = cur; cur = null; curEl.remove(); curEl = null;
      let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (L < 2) return; onStroke(pts); };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    P.ink = (bad) => { gInk.innerHTML = ''; P.strokes.forEach((s, i) => { const p = el('polyline', { points: s.map(q => q.join(',')).join(' ') }, gInk); if (bad && bad.has(i)) p.classList.add('bad'); }); };
    P.model = (k) => { gModel.innerHTML = ''; if (k) KDATA[k].s.forEach(s => el('path', { d: s.d }, gModel)); };
    P.nums = (k) => { gNum.innerHTML = ''; if (!k) return; KJ.tmpl(k).S.forEach((s, i) => { const a = s.dense[0], b = s.dense[4], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; el('text', { x: a[0] - dx / L * 5 - 1.5, y: a[1] - dy / L * 5 + 1.8 }, gNum).textContent = i + 1; }); };
    P.hint = (k, i) => { gHint.innerHTML = ''; if (k == null) return; gHint.classList.remove('anim'); void gHint.offsetWidth; gHint.classList.add('anim'); el('path', { d: KDATA[k].s[i].d }, gHint); const a = KJ.tmpl(k).S[i].dense[0]; el('circle', { cx: a[0], cy: a[1], r: 2.6 }, gHint); };
    P.flashBad = (pts) => { const p = el('polyline', { points: pts.map(q => q.join(',')).join(' '), class: 'fade' }, gInk); requestAnimationFrame(() => p.style.opacity = 0); setTimeout(() => p.remove(), 650); };
    P.clear = () => { P.strokes = []; P.ink(); gHint.innerHTML = ''; };
    return P;
  }
  function thumb(strokes, k, bad) {
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 109 109'); s.setAttribute('class', 'ktth');
    el('rect', { width: 109, height: 109, rx: 6, fill: '#fbf8f1' }, s);
    if (k) KDATA[k].s.forEach(x => el('path', { d: x.d, class: 'm' }, s));
    (strokes || []).forEach((st, i) => { const p = el('polyline', { points: st.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ') }, s); if (bad && bad.has(i)) p.classList.add('bad'); });
    return s;
  }

  /* ---- テスト ---- */
  function test(root, items, o) {
    const S = { i: 0, c: 0, ans: items.map(it => [...it.ans].map(() => [])) };   // ans[問][字] = 画の ならび
    let pad = null, mode = 'test', res = null, prac = null;
    root.innerHTML = ''; root.className = 'ktroot';
    const bar = h(`<div class="ktbar"><span class="kttitle"></span><span class="sp"></span><button type="button" class="xbtn ktx">✕ やめる</button></div>`);
    const body = h(`<div class="ktbody"></div>`);
    root.append(bar, body);
    bar.querySelector('.ktx').addEventListener('click', () => o.onExit());

    function btn(txt, cls, fn) { const b = document.createElement('button'); b.type = 'button'; b.className = 'ktbtn ' + (cls || ''); b.innerHTML = txt; b.addEventListener('click', fn); return b; }

    function renderQ() {
      mode = 'test'; const it = items[S.i];
      bar.querySelector('.kttitle').textContent = `✍️ ${o.title || 'かきとり テスト'}　${S.i + 1} ／ ${items.length}`;
      bar.querySelector('.ktx').textContent = '✕ やめる';
      body.innerHTML = ''; body.className = 'ktbody ktq';
      const card = h(`<div class="ktcard"><div class="ktno">${S.i + 1}</div><div class="ktsen">${it.html}</div></div>`);
      card.querySelectorAll('.ktb').forEach(b => { const c = +b.dataset.c; b.classList.toggle('cur', c === S.c);
        const st = S.ans[S.i][c]; if (st.length && c !== S.c) b.appendChild(thumb(st)); b.addEventListener('click', () => { S.c = c; renderQ(); }); });
      const padBox = h(`<div class="ktpadbox"></div>`);
      const btns = h(`<div class="ktbtns"></div>`);
      const last = S.i === items.length - 1 && S.c === it.ans.length - 1;
      btns.append(
        btn('◀ まえ', 'ktprev', prev),
        btn('1画 もどす', 'ktundo', undo),
        btn('けす', 'ktclr', clr),
        btn(last ? '✅ こたえあわせ' : 'つぎ ▶', 'ktnext main', next));
      if (S.i === 0 && S.c === 0) btns.querySelector('.ktprev').disabled = true;
      body.append(card, padBox, btns);
      pad = makePad(padBox, pts => { pad.strokes.push(pts); S.ans[S.i][S.c] = pad.strokes; pad.ink(); });
      pad.strokes = S.ans[S.i][S.c]; pad.ink();
      fit();
    }
    function move(d) { const it = items[S.i]; let i = S.i, c = S.c + d;
      if (c >= it.ans.length) { i++; c = 0; } else if (c < 0) { i--; if (i >= 0) c = items[i].ans.length - 1; }
      if (i < 0) return; if (i >= items.length) { finish(); return; } S.i = i; S.c = c; renderQ();
      const nb = body.querySelector('.ktnext'); if (nb) nb.focus({ preventScroll: true }); }
    const next = () => move(1), prev = () => move(-1);
    function undo() { if (mode === 'test') { pad.strokes.pop(); pad.ink(); } else if (mode === 'prac' && prac) pracUndo(); }
    function clr() { if (mode === 'test') { pad.strokes.length = 0; pad.ink(); } }

    function finish() {
      const empty = S.ans.reduce((n, a) => n + a.filter(s => !s.length).length, 0);
      if (empty && !confirmEmpty(empty)) return;
      res = items.map((it, qi) => {
        const per = [...it.ans].map((k, ci) => { const st = S.ans[qi][ci]; return st.length ? KJ.judgeTest(k, st) : { mark: 'x', issues: [{ lv: 'x', s: [], m: 'まだ 書いて いないよ。' }] }; });
        const mark = per.some(p => p.mark === 'x') ? 'x' : per.some(p => p.mark === 'a') ? 'a' : 'o';
        return { id: it.id, tag: it.tag, ans: it.ans, mark, per, ok: mark !== 'x' };
      });
      o.onFinish && o.onFinish(res);
      renderRes(0);
    }
    let warned = false;
    function confirmEmpty(n) { if (warned) return true; warned = true; toastIn(`まだ 書いて いない □が ${n}こ あるよ。もう一ど おすと こたえあわせ`); return false; }
    function toastIn(s) { let t = root.querySelector('.kttoast'); if (!t) { t = h('<div class="kttoast"></div>'); root.appendChild(t); } t.textContent = s; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2600); }

    function renderRes(sel) {
      mode = 'res';
      const ok = res.filter(r => r.ok).length, score = Math.round(100 * ok / res.length);
      bar.querySelector('.kttitle').textContent = `✍️ こたえあわせ`;
      bar.querySelector('.ktx').textContent = '✕ とじる';
      body.innerHTML = ''; body.className = 'ktbody ktres';
      const head = h(`<div class="ktscore"><b>${score}</b><span>てん</span><small>◯ ${res.filter(r => r.mark === 'o').length}　△ ${res.filter(r => r.mark === 'a').length}　✕ ${res.filter(r => r.mark === 'x').length}</small></div>`);
      const grid = h(`<div class="ktgrid"></div>`); grid.style.setProperty('--n', res.length);
      res.forEach((r, qi) => {
        const c = h(`<button type="button" class="ktcell ${r.mark}"><span class="n">${qi + 1}</span><span class="mk">${MARK[r.mark]}</span><span class="ths"></span></button>`);
        [...r.ans].forEach((k, ci) => c.querySelector('.ths').appendChild(thumb(S.ans[qi][ci], null)));
        c.addEventListener('click', () => renderRes(qi)); if (qi === sel) c.classList.add('sel');
        grid.appendChild(c);
      });
      const r = res[sel], it = items[sel];
      const det = h(`<div class="ktdet"><div class="ktdq"></div><div class="ktdk"></div><ul class="ktdi"></ul></div>`);
      det.querySelector('.ktdq').innerHTML = `<span class="mk ${r.mark}">${MARK[r.mark]}</span> ` + esc(sel + 1) + '．' + it.html.replace(/<span class="ktb" data-c="(\d+)"><\/span>/g, (m, c) => `<b class="ktans">${esc([...it.ans][+c])}</b>`);
      [...r.ans].forEach((k, ci) => { const p = r.per[ci], bad = new Set(); p.issues.forEach(x => x.s.forEach(i => bad.add(i)));
        const w = h(`<figure><figcaption>${esc(k)}</figcaption></figure>`); w.prepend(thumb(S.ans[sel][ci], k, bad)); det.querySelector('.ktdk').appendChild(w);
        p.issues.slice(0, 3).forEach(x => det.querySelector('.ktdi').appendChild(h(`<li class="${x.lv}">${esc(k)}：${esc(x.m)}</li>`))); });
      if (!det.querySelector('.ktdi li')) det.querySelector('.ktdi').appendChild(h('<li>よく 書けたね！</li>'));
      const bad = [...new Set(res.flatMap(r => r.mark === 'x' ? [...r.ans].filter((k, ci) => r.per[ci].mark === 'x') : []))];
      const acts = h(`<div class="ktbtns"></div>`);
      if (bad.length) acts.appendChild(btn(`✏️ ✕の 字を れんしゅう（${bad.length}字）`, 'main ktpr', () => startPrac(bad)));
      if (o.homeUrl) { const a = document.createElement('a'); a.className = 'ktbtn main'; a.href = o.homeUrl; a.textContent = '🏝 ホームに もどる'; acts.appendChild(a); }
      acts.appendChild(btn('🔁 もう一ど テスト', o.onAgain ? 'ktagain' : 'ktagain hide', () => o.onAgain && o.onAgain()));
      acts.appendChild(btn('おわる', 'ktend', () => o.onExit()));
      body.append(head, grid, det, acts);
      fit();
      setTimeout(() => { const b = body.querySelector('.ktcell.sel'); if (b && !document.activeElement.closest('.ktbtns')) b.focus({ preventScroll: true }); }, 30);
    }

    /* ✕の 字を 1画ずつ れんしゅう（お手本 つき） */
    function startPrac(list) { prac = { list, k: 0, idx: 0, model: true }; renderPrac(); }
    function renderPrac() {
      mode = 'prac'; const k = prac.list[prac.k], n = KDATA[k].s.length;
      bar.querySelector('.kttitle').textContent = `✏️ れんしゅう　${prac.k + 1} ／ ${prac.list.length}`;
      body.innerHTML = ''; body.className = 'ktbody ktq ktprac';
      const card = h(`<div class="ktcard"><div class="ktbig">${esc(k)}</div><div class="ktmsg">お手本を なぞって、1画目から 書こう。（${n}画）</div></div>`);
      const padBox = h(`<div class="ktpadbox"></div>`), btns = h(`<div class="ktbtns"></div>`);
      btns.append(btn('1画 もどす', 'ktundo', undo), btn('お手本', 'ktmodel', () => { prac.model = !prac.model; pad.model(prac.model ? k : null); }),
        btn(prac.k < prac.list.length - 1 ? 'つぎの字 ▶' : '✅ おわり', 'ktnext main', () => { if (prac.k < prac.list.length - 1) { prac.k++; prac.idx = 0; renderPrac(); } else renderRes(0); }));
      body.append(card, padBox, btns);
      pad = makePad(padBox, pts => {
        if (prac.idx >= n) return;
        const done = {}; for (let j = 0; j < prac.idx; j++) done[j] = true;
        const c = KJ.compare(k, pts, prac.idx, done), msg = card.querySelector('.ktmsg');
        if (c.ok) { pad.strokes.push(pts); prac.idx++; pad.ink(); pad.hint(null);
          if (prac.idx === n) { const iss = KJ.shapeCheck(k, pad.strokes).filter(x => x.lv === 'x'); msg.className = 'ktmsg ' + (iss.length ? 'ng' : 'ok'); msg.textContent = iss.length ? iss[0].m : 'よく 書けたね！'; }
          else { msg.className = 'ktmsg ok'; msg.textContent = `${prac.idx + 1}画目を 書こう。`; }
          return; }
        msg.className = 'ktmsg ng';
        msg.textContent = c.why === 'muki' ? `${prac.idx + 1}画目は 書く むきが ぎゃくだよ。` : c.why === 'jun' ? `それは ${c.other + 1}画目。さきに ${prac.idx + 1}画目を 書こう。` : `${prac.idx + 1}画目は ここだよ。`;
        pad.flashBad(pts); pad.hint(k, prac.idx);
      });
      pad.model(prac.model ? k : null);
      fit();
    }
    function pracUndo() { if (prac.idx > 0) { pad.strokes.pop(); prac.idx--; pad.ink(); } }

    /* 画面に おさめる（スクロールなし） */
    function fit() {
      const box = body.querySelector('.ktpadbox'); if (!box) { fitRes(); return; }
      const sv = box.querySelector('svg'); sv.style.width = sv.style.height = '10px';
      const port = body.clientWidth < body.clientHeight * 1.1; body.classList.toggle('port', port);
      requestAnimationFrame(() => { const s = Math.max(140, Math.floor(Math.min(box.clientWidth, box.clientHeight))); sv.style.width = sv.style.height = s + 'px'; });   // clientWidth：小窓を zoom で 大きく しても 正しい 大きさ
    }
    function fitRes() {
      const g = body.querySelector('.ktgrid'); if (!g) return;
      const port = body.clientWidth < body.clientHeight * 1.1; body.classList.toggle('port', port);
    }
    const onResize = () => { if (root.isConnected && root.offsetParent) fit(); };
    addEventListener('resize', onResize);
    const onKey = e => { if (!root.offsetParent) return;
      if (e.key === 'Backspace') { e.preventDefault(); undo(); }
      else if (e.key === 'Delete') { e.preventDefault(); clr(); }
      else if (e.key === 'Enter' && !(document.activeElement && document.activeElement.tagName === 'BUTTON') && mode === 'test') { e.preventDefault(); next(); } };
    addEventListener('keydown', onKey, true);
    root._ktCleanup = () => { removeEventListener('resize', onResize); removeEventListener('keydown', onKey, true); };
    window.__ktAns = () => mode === 'test' ? [...items[S.i].ans][S.c] : null;
    renderQ();
    setTimeout(() => { const b = body.querySelector('.ktnext'); if (b) b.focus({ preventScroll: true }); }, 60);
    return { state: S, finish: () => finish(), results: () => res };
  }

  window.KTUI = { test, makePad, thumb };
})();
