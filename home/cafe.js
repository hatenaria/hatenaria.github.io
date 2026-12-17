// ハテナリア ホーム：☕ ABC カフェ（0.49.0）
// ちゅうもんゲーム：お客さんが 英語で ちゅうもん（"I'd like pizza, please."）→ その 料理を えらんで 出す。
// 英語 5年「ちゅうもん（What would you like?）」の ことば。音声と 絵は えいごの しまの もの（eigo/audio・eigo/assets）を つかう
// ごほうびは ほかの 建物と おなじ：はじめて クリア 🪙10、2回目から 🪙2（6もん いじょう せいかいで クリア）
export const CAFE_VERSION = '0.49.0';
const EIGO = 'https://hatenaria.github.io/eigo/';
const REWARD = { first: 10, again: 2, pass: 6, n: 8 };
// a：音声の ことば（c_<人>_i_d_like_<a>_please）、w：絵（eigo/assets/w_<w>.webp）、en：画面に 出す 英語
export const MENU = [
  { a: 'a_hamburger', w: 'hamburger', en: 'a hamburger' }, { a: 'a_salad', w: 'salad', en: 'a salad' },
  { a: 'a_sandwich', w: 'sandwich', en: 'a sandwich' }, { a: 'a_steak', w: 'steak', en: 'a steak' },
  { a: 'an_omelet', w: 'omelet', en: 'an omelet' }, { a: 'cake', w: 'cake', en: 'cake' },
  { a: 'curry_and_rice', w: 'curry_and_rice', en: 'curry and rice' }, { a: 'french_fries', w: 'french_fries', en: 'French fries' },
  { a: 'fried_chicken', w: 'fried_chicken', en: 'fried chicken' }, { a: 'green_tea', w: 'green_tea', en: 'green tea' },
  { a: 'ice_cream', w: 'ice_cream', en: 'ice cream' }, { a: 'pizza', w: 'pizza', en: 'pizza' },
  { a: 'pudding', w: 'pudding', en: 'pudding' }, { a: 'ramen', w: 'ramen', en: 'ramen' },
  { a: 'soda', w: 'soda', en: 'soda' }, { a: 'spaghetti', w: 'spaghetti', en: 'spaghetti' }, { a: 'sushi', w: 'sushi', en: 'sushi' },
];
export const GUESTS = ['leo', 'nadia'];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const au = (name) => `${EIGO}audio/${name}.mp3`;
const pic = (w) => `${EIGO}assets/w_${w}.webp`;

export function makeOrders(n = REWARD.n) {
  return shuffle([...MENU]).slice(0, n).map((it) => {
    const g = GUESTS[Math.floor(Math.random() * GUESTS.length)];
    return { it, g, opts: shuffle([it, ...shuffle(MENU.filter((x) => x !== it)).slice(0, 3)]) };
  });
}

/** ctx：{ h, openModal, closeModal, store, bookId, note, addCoin, eigoBase } */
export async function openCafe(ctx) {
  const { h, openModal, store, bookId } = ctx;
  const base = ctx.eigoBase || EIGO;
  const A = (n) => au(n).replace(EIGO, base), P = (w) => pic(w).replace(EIGO, base);
  const key = `${bookId}/cafe`;
  const rec = (await store.get(key)) || { best: 0, clears: 0 };
  let player = null;
  const play = (src) => new Promise((res) => {
    try { if (player) player.pause(); player = new Audio(src); player.onended = res; player.onerror = res; const p = player.play(); if (p && p.catch) p.catch(res); } catch { res(); }
  });

  const menu = () => openModal((m) => {
    m.className = 'modal cafe';
    m.append(h('h2', {}, '☕ ABC カフェ'),
      h('p', { class: 'body' }, 'お客さんが 英語で ちゅうもんするよ。よく きいて、ちゅうもんされた りょうりを 出そう。'),
      h('p', { class: 'body small' }, rec.clears ? `★ クリア　いちばん よい きろく ${rec.best}/8` : '8もん ちゅう 6もん せいかいで クリア。🔊 で なんども きけるよ。'),
      h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: ctx.closeModal }, 'とじる'), h('button', { class: 'btn go', 'data-act': 'start', type: 'button', onclick: game }, 'おみせを あける')));
    ctx.lobby?.(m); // 0.78.0：入口を ロビーに（なかまが 出むかえる）
  });

  function game() {
    const qs = makeOrders(), N = qs.length;
    let idx = 0, right = 0;
    openModal((m) => {
      m.className = 'modal cafe';
      const head = h('p', { class: 'cfhud' }), guest = h('div', { class: 'cfguest' }), opts = h('div', { class: 'cfopts' }), ans = h('div', { class: 'cfans', hidden: '' });
      m.append(h('h2', {}, '☕ ABC カフェ'), head, guest, opts, ans);
      function render() {
        const x = qs[idx];
        head.textContent = `${idx + 1} / ${N}・せいかい ${right}`;
        ans.hidden = true; ans.replaceChildren();
        const say = h('button', { class: 'btn small', 'data-act': 'say', type: 'button', 'aria-label': 'もう いちど きく', onclick: () => play(A(`c_${x.g}_i_d_like_${x.it.a}_please`)) }, '🔊 もう いちど');
        guest.replaceChildren(h('img', { src: `${base}assets/c_${x.g}_smile.webp`, alt: '' }), h('div', { class: 'cfbubble' }, h('b', {}, '🗨 …'), say));
        opts.replaceChildren(...x.opts.map((o, i) => h('button', { class: 'cfopt', type: 'button', 'data-opt': o.w, onclick: () => pick(i) }, h('img', { src: P(o.w), alt: '' }))));
        play(A(`c_${x.g}_i_d_like_${x.it.a}_please`)); // きみが 店員。お客さんの ちゅうもんを きく
      }
      function pick(i) {
        const x = qs[idx], ok = x.opts[i] === x.it;
        if (ok) right++;
        opts.querySelectorAll('button').forEach((b, j) => { b.disabled = true; if (x.opts[j] === x.it) b.classList.add('ok'); else if (j === i) b.classList.add('ng'); b.append(h('small', {}, x.opts[j].en)); });
        head.textContent = `${idx + 1} / ${N}・せいかい ${right}`;
        guest.querySelector('.cfbubble b').textContent = `“I'd like ${x.it.en}, please.”`;
        if (ok) play(A('k_here_you_are'));
        ans.hidden = false;
        ans.replaceChildren(h('p', { class: 'body' }, ok ? '⭕ せいかい！ “Here you are.”（どうぞ）' : `❌ ちゅうもんは「${x.it.en}」だったよ。`),
          h('button', { class: 'btn go', 'data-act': 'next', type: 'button', onclick: next }, idx === N - 1 ? 'けっかを みる' : 'つぎの お客さん'));
        ans.querySelector('[data-act=next]').focus();
      }
      async function next() {
        idx++;
        if (idx < N) return render();
        if (player) player.pause();
        const pass = right >= REWARD.pass, first = pass && !rec.clears;
        rec.best = Math.max(rec.best || 0, right); if (pass) rec.clears = (rec.clears || 0) + 1;
        await store.set(key, rec);
        const coin = pass ? (first ? REWARD.first : REWARD.again) : 0;
        if (coin && ctx.addCoin) await ctx.addCoin(coin);
        guest.replaceChildren(); opts.replaceChildren(); head.textContent = '';
        ans.hidden = false;
        ans.replaceChildren(h('p', { class: 'cfq' }, `${right} / ${N}にん に 正しく 出せたよ！`),
          h('p', { class: 'body' }, pass ? `🪙${coin} もらったよ。` : `${REWARD.pass}にん いじょう 正しく 出すと コインが もらえるよ。`),
          h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: menu }, 'もどる'), h('button', { class: 'btn go', 'data-act': 'again', type: 'button', onclick: game }, 'もう いちど')));
      }
      m._test = { qs, pick, get idx() { return idx; } };
      m._close = () => { if (player) player.pause(); };
      render();
    });
  }
  menu();
}
