// ハテナリア ホーム：🔭 てんぼうだい（0.49.0）
// しゃかい 3年「方位・地図記号」。じぶんの 島を 上から 見た ちずで、ほういと 地図記号を あそぶ。
//  ・ちずを みる：じぶんの 島の ちず（上が きた）
//  ・ほうい クイズ：「Aから 見て、Bは どの ほうい？」を 8つの ほういから えらぶ（8もん）
//  ・ちずきごう クイズ：記号を 見て 名前を えらぶ（8もん）。記号は しゃかいの しまの data/kigo.js（教科書と 見くらべた 形）を つかう
// ごほうびは ほかの 建物と おなじ：はじめて クリア 🪙10、2回目から 🪙2（6もん いじょう せいかいで クリア）
export const TENBOU_VERSION = '0.50.0';
const REWARD = { first: 10, again: 2, pass: 6, n: 8 };
// 8ほうい（0＝きた、時計まわりに 45度ずつ）
export const DIRS = ['きた', 'ほくとう', 'ひがし', 'なんとう', 'みなみ', 'なんせい', 'にし', 'ほくせい'];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rubyHtml = (s) => String(s).replace(/\{([^|{}]+)\|([^{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');

/** 島の たてもの（名前の ある もの）。中心の マス（x+w/2, y+h/2） */
export function placesOf(objects, TYPES) {
  const seen = new Set();
  return (objects || []).map((o) => ({ o, t: TYPES[o.type] })).filter(({ o, t }) => t && t.name && !t.deco && !t.noLabel && o.type !== 'lot' && !o.deco)
    .map(({ o, t }) => ({ id: o.id || o.type, name: t.name, img: t.sprite?.src || '', sw: t.sprite?.w || t.w || 1, cx: o.x + (t.w || 1) / 2, cy: o.y + (t.h || 1) / 2, w: t.w || 1, h: t.h || 1, x: o.x, y: o.y }))
    .filter((p) => { const k = p.name; if (seen.has(k)) return false; seen.add(k); return true; }); // おなじ 名前が 2つ あると 問題が あいまいに なる
}
/** A から 見た B の ほうい（0〜7）。8ほういの まんなかから ±15度 いないの ときだけ（あいまいな ものは 出さない）。上が きた */
export function dirOf(a, b) {
  const dx = b.cx - a.cx, dy = b.cy - a.cy;
  if (Math.hypot(dx, dy) < 3) return -1;
  const deg = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360; // きた＝0、ひがし＝90
  const k = Math.round(deg / 45) % 8;
  const off = Math.abs(((deg - k * 45) + 540) % 360 - 180);
  return off <= 15 ? k : -1;
}
export function makeHoiQuestions(places, n = REWARD.n) {
  const pairs = [];
  for (const a of places) for (const b of places) if (a !== b) { const d = dirOf(a, b); if (d >= 0) pairs.push({ a, b, d }); }
  shuffle(pairs);
  const out = [], used = new Set(), dirN = {};
  for (const p of pairs) { // おなじ くみあわせ・おなじ ほういばかりに ならない ように
    const k = [p.a.id, p.b.id].sort().join('|');
    if (used.has(k) || (dirN[p.d] || 0) >= 2) continue;
    used.add(k); dirN[p.d] = (dirN[p.d] || 0) + 1; out.push(p);
    if (out.length >= n) break;
  }
  return out;
}
export function makeKigoQuestions(KIGO, n = REWARD.n, found = {}) {
  // 0.81.0：ずかんに まだ のって いない 記号を 先に（5もんまで）。のこりは のって いる もの・ほかから
  const fresh = shuffle(KIGO.filter((k) => !found[k.id])).slice(0, 5);
  const rest = shuffle(KIGO.filter((k) => !fresh.includes(k)));
  return shuffle([...fresh, ...rest].slice(0, n)).map((k) => {
    const same = shuffle(KIGO.filter((x) => x !== k && x.kind === k.kind)), other = shuffle(KIGO.filter((x) => x !== k && x.kind !== k.kind));
    const wrong = [...same, ...other].slice(0, 3); // まちがいは おなじ なかま（たてもの／土地の ようす）から
    return { k, opts: shuffle([k, ...wrong]) };
  });
}

/** ctx：{ h, openModal, closeModal, store, bookId, note, addCoin, objects, TYPES, mapW, mapH } */
export async function openTenbou(ctx) {
  const { h, openModal, store, bookId } = ctx;
  const key = `${bookId}/tenbou`;
  const rec = (await store.get(key)) || {};
  const places = placesOf(ctx.objects, ctx.TYPES);
  const mapW = ctx.mapW || Math.max(...places.map((p) => p.x + p.w), 10) + 1, mapH = ctx.mapH || Math.max(...places.map((p) => p.y + p.h), 8) + 1;

  function mapView(hl = {}) {
    // 0.49.0：高さを 画面の 4わりまでに おさめる（下の ボタンが 見える ように）。絵は 土台の 下に そろえ、名前は 土台の 下
    const box = h('div', { class: 'tbmap', style: `aspect-ratio:${mapW}/${mapH};width:min(100%,calc(40vh * ${mapW} / ${mapH}))` });
    for (const p of [...places].sort((a, b) => a.y + a.h - (b.y + b.h))) { // 手前（みなみ）の ものを あとに かく
      const el = h('div', { class: 'tbplace' + (hl.a === p ? ' a' : '') + (hl.b === p ? ' b' : ''), 'data-place': p.id,
        style: `left:${(p.cx / mapW) * 100}%;top:${((p.y + p.h) / mapH) * 100}%;width:${(p.sw * 0.85 / mapW) * 100}%` },
      p.img ? h('img', { src: p.img, alt: '' }) : null);
      box.append(el, h('span', { class: 'tblabel' + (hl.a === p ? ' a' : '') + (hl.b === p ? ' b' : ''), style: `left:${(p.cx / mapW) * 100}%;top:${((p.y + p.h) / mapH) * 100}%` }, p.name));
    }
    box.append(h('div', { class: 'tbcompass', 'aria-label': 'うえが きた' }, h('b', {}, 'きた'), h('i', {}, '↑')));
    // 名前の ふだが かさなったら、あとの ものを 下へ ずらす
    const fix = () => {
      const ls = [...box.querySelectorAll('.tblabel')], done = [];
      for (const l of ls) {
        for (let k = 0; k < 4; k++) {
          const r = l.getBoundingClientRect();
          const hit = done.find((d) => { const q = d.getBoundingClientRect(); return r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom; });
          if (!hit) break;
          l.style.marginTop = `${(parseFloat(l.style.marginTop) || 0) + hit.getBoundingClientRect().bottom - r.top + 1}px`;
        }
        done.push(l);
      }
    };
    requestAnimationFrame(() => requestAnimationFrame(fix));
    return box;
  }

  const menu = () => openModal((m) => {
    m.className = 'modal tenbou';
    const r1 = rec.hoi || {}, r2 = rec.kigo || {};
    m.append(h('h2', {}, '🔭 てんぼうだい'),
      h('p', { class: 'body' }, 'たかい ところから、じぶんの しまを 見わたそう。ちずは、うえが きただよ。'),
      h('div', { class: 'tbmenu' },
        h('button', { class: 'btn', 'data-game': 'map', type: 'button', onclick: showMap }, '🗺 ちずを みる'),
        h('button', { class: 'btn go', 'data-game': 'hoi', type: 'button', onclick: () => quiz('hoi') }, '🧭 ほうい クイズ', h('small', {}, r1.clears ? `★ クリア　いちばん ${r1.best}/8` : '6もん せいかいで クリア')),
        h('button', { class: 'btn go', 'data-game': 'kigo', type: 'button', onclick: () => quiz('kigo') }, '🏫 ちずきごう クイズ', h('small', {}, r2.clears ? `★ クリア　いちばん ${r2.best}/8` : '6もん せいかいで クリア')),
        h('button', { class: 'btn', 'data-game': 'kbook', type: 'button', onclick: () => kbook() }, '📖 ちずきごう ずかん', h('small', {}, `${Object.keys(rec.kfound || {}).length}こ のって いるよ`))),
      h('div', { class: 'row' }, h('button', { class: 'btn', 'data-act': 'close', type: 'button', onclick: ctx.closeModal }, 'とじる')));
    ctx.lobby?.(m); // 0.78.0：入口を ロビーに（なかまが 出むかえる）
  });

  const showMap = () => openModal((m) => {
    m.className = 'modal tenbou';
    m.append(h('h2', {}, '🗺 じぶんの しまの ちず'), mapView(),
      h('p', { class: 'body small' }, 'ちずは、ふつう うえが きた。みぎが ひがし、したが みなみ、ひだりが にし だよ。'),
      h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: menu }, 'もどる')));
  });

  // 0.81.0：ちずきごう ずかん。クイズで せいかいした 記号が のる（rec.kfound＝{ id: せいかいの かず }）
  const loadKigo = async () => { try { return (await import(ctx.kigoUrl || 'https://hatenaria.github.io/shakai/data/kigo.js')).KIGO; } catch { ctx.note('ちずきごうが よみこめなかったよ'); return null; } };
  const kigoSrc = (k) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(k.svg);
  const KINDS = [['tatemono', 'たてもの'], ['tochi', 'とちの ようす'], ['michi', 'みち']];
  async function kbook(tab = 'tatemono', sel = null) {
    const KIGO = await loadKigo(); if (!KIGO) return;
    const found = rec.kfound || {}, nOf = (kind) => KIGO.filter((k) => k.kind === kind && found[k.id]).length, all = (kind) => KIGO.filter((k) => k.kind === kind).length;
    openModal((m) => {
      m.className = 'modal build tenbou kbook';
      m.append(h('h2', {}, '📖 ちずきごう ずかん'),
        h('div', { class: 'mtabs' }, ...KINDS.filter(([k]) => all(k)).map(([k, name]) =>
          h('button', { class: 'btn small' + (tab === k ? ' on' : ''), type: 'button', 'data-tab': k, onclick: () => kbook(k) }, `${name}（${nOf(k)} / ${all(k)}）`))));
      if (sel) {
        const k = KIGO.find((x) => x.id === sel);
        const title = h('h3', {}); title.innerHTML = rubyHtml(k.ruby || k.name);
        const ex = h('p', { class: 'body' }); ex.innerHTML = rubyHtml(k.expl || '');
        m.append(h('div', { class: 'fdetail kdetail' }, h('img', { class: 'tbkigo', src: kigoSrc(k), alt: k.name }),
          h('div', {}, title, h('p', { class: 'fbest' }, `せいかい ${found[k.id]}かい`), ex)),
        h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', 'data-default': '', type: 'button', onclick: () => kbook(tab) }, 'もどる')));
        return;
      }
      m.append(h('p', { class: 'body small' }, 'クイズで せいかいすると のるよ。おすと、かたちの もとが わかるよ。'),
        h('div', { class: 'fgrid kgrid', 'data-scroll': '1' }, ...KIGO.filter((k) => k.kind === tab).map((k) => {
          const got = !!found[k.id], b = h('b', {});
          if (got) b.innerHTML = rubyHtml(k.ruby || k.name); else b.textContent = '？？？';
          return h('button', { class: 'fcard' + (got ? ' got' : ''), type: 'button', 'data-kigo': k.id, ...(got ? {} : { disabled: '' }), onclick: () => kbook(tab, k.id) }, h('img', { src: kigoSrc(k), alt: '' }), b);
        })),
        h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', 'data-default': '', type: 'button', onclick: menu }, 'もどる')));
    });
  }

  async function quiz(kind) {
    let qs;
    if (kind === 'hoi') {
      qs = makeHoiQuestions(places);
      if (qs.length < 4) { ctx.note('たてものが すくなくて、もんだいが つくれないよ。たてものを ふやしてね。'); return; }
    } else {
      const KIGO = await loadKigo(); if (!KIGO) return;
      qs = makeKigoQuestions(KIGO, REWARD.n, rec.kfound || {});
    }
    const N = qs.length;
    let idx = 0, right = 0;
    openModal((m) => {
      m.className = 'modal tenbou';
      const head = h('p', { class: 'tbhud' }), stage = h('div', { class: 'tbstage' }), q = h('p', { class: 'tbq' }), opts = h('div', { class: kind === 'hoi' ? 'tbdirs' : 'tbopts' }), ans = h('div', { class: 'tbans', hidden: '' });
      m.append(h('h2', {}, kind === 'hoi' ? '🧭 ほうい クイズ' : '🏫 ちずきごう クイズ'), head, stage, q, opts, ans);
      function render() {
        const x = qs[idx];
        head.textContent = `${idx + 1} / ${N}もん・せいかい ${right}`;
        ans.hidden = true; ans.replaceChildren();
        if (kind === 'hoi') {
          stage.replaceChildren(mapView({ a: x.a, b: x.b }));
          q.innerHTML = `<b class="ta">${x.a.name}</b> から 見て、<b class="tb">${x.b.name}</b> は どの ほうい？`;
          // 8つの ボタンを 方位じしんの ように ならべる（まんなかは あき）
          const pos = [[0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [1, 0], [0, 0]];
          opts.replaceChildren(...DIRS.map((d, i) => h('button', { class: 'btn', type: 'button', 'data-dir': String(i), style: `grid-row:${pos[i][0] + 1};grid-column:${pos[i][1] + 1}`, onclick: () => pick(i) }, d)),
            h('div', { class: 'tbcenter', style: 'grid-row:2;grid-column:2' }, '🧭'));
        } else {
          stage.replaceChildren(h('img', { class: 'tbkigo', src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x.k.svg), alt: 'ちずきごう' }));
          q.textContent = 'この ちずきごうは、なにを あらわして いる？';
          opts.replaceChildren(...x.opts.map((o, i) => { const b = h('button', { class: 'btn', type: 'button', 'data-opt': o.id, onclick: () => pick(i) }); b.innerHTML = rubyHtml(o.ruby || o.name); return b; }));
        }
      }
      function pick(i) {
        const x = qs[idx];
        const ok = kind === 'hoi' ? i === x.d : x.opts[i] === x.k;
        if (ok) right++;
        opts.querySelectorAll('button').forEach((b, j) => {
          b.disabled = true;
          const good = kind === 'hoi' ? Number(b.dataset.dir) === x.d : x.opts[j] === x.k;
          if (good) b.classList.add('ok'); else if (j === i) b.classList.add('ng');
        });
        head.textContent = `${idx + 1} / ${N}もん・せいかい ${right}`;
        const msg = h('p', { class: 'body' });
        if (kind === 'hoi') msg.textContent = (ok ? '⭕ せいかい！ ' : `❌ こたえは「${DIRS[x.d]}」。`) + `${x.a.name}から 見ると、${x.b.name}は ${DIRS[x.d]}に あるね。`;
        else {
          let isNew = false;
          if (ok) { rec.kfound = rec.kfound || {}; isNew = !rec.kfound[x.k.id]; rec.kfound[x.k.id] = (rec.kfound[x.k.id] || 0) + 1; store.set(key, rec); }
          msg.innerHTML = (ok ? '⭕ せいかい！ ' : `❌ こたえは「${rubyHtml(x.k.ruby || x.k.name)}」。`) + rubyHtml(x.k.expl || '') + (isNew ? ' <b>✨ ずかんに のったよ！</b>' : '');
        }
        ans.hidden = false;
        ans.replaceChildren(msg, h('button', { class: 'btn go', 'data-act': 'next', type: 'button', onclick: next }, idx === N - 1 ? 'けっかを みる' : 'つぎへ'));
        ans.querySelector('[data-act=next]').focus();
      }
      async function next() {
        idx++;
        if (idx < N) return render();
        const r = rec[kind] || { best: 0, clears: 0 };
        const pass = right >= REWARD.pass, first = pass && !r.clears;
        r.best = Math.max(r.best || 0, right); if (pass) r.clears = (r.clears || 0) + 1;
        rec[kind] = r; await store.set(key, rec);
        const coin = pass ? (first ? REWARD.first : REWARD.again) : 0;
        if (coin && ctx.addCoin) await ctx.addCoin(coin);
        stage.replaceChildren(); opts.replaceChildren(); head.textContent = '';
        q.textContent = `${right} / ${N}もん せいかい！` + (right === N ? ' ぜんぶ できたね！' : '');
        ans.hidden = false;
        ans.replaceChildren(h('p', { class: 'body' }, pass ? `🪙${coin} もらったよ。` : `${REWARD.pass}もん いじょう せいかいで コインが もらえるよ。`),
          h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: menu }, 'もどる'), h('button', { class: 'btn go', 'data-act': 'again', type: 'button', onclick: () => quiz(kind) }, 'もう いちど')));
      }
      m._test = { qs, pick, get idx() { return idx; } };
      render();
    });
  }
  menu();
}
