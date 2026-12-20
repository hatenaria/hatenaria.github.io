// ハテナリア ホーム：🦋 いきものかん（0.41.0）
// 「むしとりの はら」で いきものを つかまえて、こん虫か どうかを 見わける（3年 理科「こん虫の 体の つくり」）
// あそびけん 1まいで 30びょう。え：画像依頼セット12（いきもの は 写実的）
import { playAllowed } from './lab.js?v=0.80.1';
export const IKIMONO_VERSION = '0.41.0';
const A = 'assets/mushi/';
const ROUND = 30;
const REWARD = { right: 2, first: 5 };
// mv：うごきかた（fly とぶ・walk あるく・hop はねる・slow ゆっくり）。sz：がめんでの おおきさ（だいたい）。grow：さなぎに なるか
export const MUSHI = [
  { id: 'monshiro', n: 'モンシロチョウ', mv: 'fly', sz: 70, grow: 'pupa', where: 'はたけや のはら', when: 'はる〜あき', eat: 'はなの みつ（ようちゅうは キャベツなどの は）', mark: 'しろい はねに くろい てん。3年の りかで、たまごから そだてて しらべるよ。' },
  { id: 'ageha', n: 'アゲハ', mv: 'fly', sz: 84, grow: 'pupa', where: 'にわや まちの はなの ある ところ', when: 'はる〜あき', eat: 'はなの みつ（ようちゅうは ミカンや サンショウの は）', mark: 'きいろと くろの もよう。うしろの はねに しっぽの ような でっぱり。' },
  { id: 'batta', n: 'トノサマバッタ', mv: 'hop', sz: 74, grow: 'none', where: 'くさはらや かわら', when: 'なつ〜あき', eat: 'ススキなどの くさの は', mark: 'おおきな うしろあしで とおくまで とぶ。この あしも むねから でて いるよ。' },
  { id: 'kooroghi', n: 'エンマコオロギ', mv: 'hop', sz: 60, grow: 'none', where: 'くさむらの じめん', when: 'なつの おわり〜あき', eat: 'くさや ちいさな むしなど、なんでも たべる', mark: 'くろっぽい からだに ながい しょっかく。オスは はねを こすりあわせて なく。' },
  { id: 'tentou', n: 'ナナホシテントウ', mv: 'walk', sz: 40, grow: 'pupa', where: 'のはらや はたけ', when: 'はる〜あき', eat: 'アブラムシ（ようちゅうも おなじ）', mark: 'あかい せなかに くろい てんが 7つ。' },
  { id: 'ari', n: 'クロオオアリ', mv: 'walk', sz: 36, grow: 'pupa', where: 'じめんの なかの す', when: 'はる〜あき', eat: 'あまい しるや ちいさな むし', mark: 'はらの つけねが くびれて いる。たくさんで いっしょに くらす。' },
  { id: 'mitsubachi', n: 'ミツバチ', mv: 'fly', sz: 46, grow: 'pupa', where: 'はなの ある ところ', when: 'はる〜あき', eat: 'はなの みつと かふん', mark: 'はねが 4まい、はらに しまもよう。はりが あるので、さわらないで みよう。' },
  { id: 'kabuto', n: 'カブトムシ', mv: 'walk', sz: 80, grow: 'pupa', where: 'クヌギや コナラの ある はやし', when: 'なつ', eat: 'きの しる（ようちゅうは つちの なかの くさった はっぱ）', mark: 'オスは あたまに ながい つの、むねに みじかい つの。かたい まえばねの したに うしろばねが ある。' },
  { id: 'nokogiri', n: 'ノコギリクワガタ', mv: 'walk', sz: 74, grow: 'pupa', where: 'クヌギや コナラの ある はやし', when: 'なつ', eat: 'きの しる', mark: 'オスの おおあごが のこぎりの ように ギザギザ。' },
  { id: 'miyama', n: 'ミヤマクワガタ', mv: 'walk', sz: 76, grow: 'pupa', where: 'やまの すずしい はやし', when: 'なつ', eat: 'きの しる', mark: 'オスは あたまの うしろが みみの ように はりだす。' },
  { id: 'kanabun', n: 'カナブン', mv: 'walk', sz: 54, grow: 'pupa', where: 'クヌギや コナラの ある はやし', when: 'なつ', eat: 'きの しるや じゅくした くだもの', mark: 'きんぞくの ような つやの ある みどり〜どういろの からだ。' },
  { id: 'semi', n: 'アブラゼミ', mv: 'slow', sz: 70, grow: 'none', where: 'まちの きや はやし', when: 'なつ', eat: 'きの しる（はりの ような くちで すう）', mark: 'ちゃいろの すけない はね。ようちゅうは つちの なかで なんねんも くらす。オスが なく。' },
  { id: 'akiakane', n: 'アキアカネ', mv: 'fly', sz: 76, grow: 'none', where: 'なつは やま、あきは たんぼや のはら', when: 'なつ〜あき', eat: 'とびながら つかまえた ちいさな むし', mark: 'オスは あきに はらが あかく なる。ようちゅうの ヤゴは みずの なかで くらす。' },
  { id: 'shiokara', n: 'シオカラトンボ', mv: 'fly', sz: 78, grow: 'none', where: 'いけや たんぼ', when: 'はる〜あき', eat: 'とびながら つかまえた ちいさな むし', mark: 'オスの はらは あおじろい こなを ふいた いろ。ようちゅうは ヤゴ。' },
  { id: 'oniyanma', n: 'オニヤンマ', mv: 'fly', sz: 96, grow: 'none', where: 'やまの おがわの ちかく', when: 'なつ', eat: 'とびながら つかまえた むし', mark: 'にほんで いちばん おおきな トンボ。みどりの おおきな めが 1てんで くっつく。くろと きいろの しま。' },
  { id: 'kamakiri', n: 'オオカマキリ', mv: 'walk', sz: 90, grow: 'none', where: 'くさむら', when: 'なつ〜あき', eat: 'いきた むし', mark: 'かまの ような まえあしで えものを つかまえる。かまも むねから でて いる あしだよ。' },
  { id: 'ookuwa', n: 'オオクワガタ', mv: 'walk', sz: 80, rare: true, grow: 'pupa', where: 'ふるい おおきな きの ある はやし', when: 'なつ', eat: 'きの しる', mark: 'くろくて つやの ある からだ。ふとい おおあごの うちがわに は。しぜんでは なかなか みつからない。' },
  { id: 'oomurasaki', n: 'オオムラサキ', mv: 'fly', sz: 92, rare: true, grow: 'pupa', where: 'クヌギや エノキの ある はやし', when: 'なつ', eat: 'きの しる（ようちゅうは エノキの は）', mark: 'オスの はねは あおむらさきに かがやく。にほんの 「こくちょう（くにの ちょう）」。まえあしが ちいさくて、4ほんで とまって みえるよ。' },
  { id: 'hercules', n: 'ヘラクレスオオカブト', mv: 'walk', sz: 100, rare: true, foreign: true, grow: 'pupa', where: 'ちゅうなんべいの もり（がいこく）', when: '—', eat: 'くだものや きの しる', mark: 'せかいで いちばん ながく なる カブトムシ。ながい むねの つのと あたまの つの。' },
  { id: 'nijiiro', n: 'ニジイロクワガタ', mv: 'walk', sz: 60, rare: true, foreign: true, grow: 'pupa', where: 'オーストラリアなどの もり（がいこく）', when: '—', eat: 'きの しるや くだもの', mark: 'にじいろに かがやく からだ。' },
  { id: 'girafa', n: 'ギラファノコギリクワガタ', mv: 'walk', sz: 100, rare: true, foreign: true, grow: 'pupa', where: 'インドネシアなどの もり（がいこく）', when: '—', eat: 'きの しる', mark: 'とても ながい おおあご。せかいで いちばん ながい クワガタの なかま。' },
];
// こん虫では ない いきもの（見わけの 学習）
export const OTHERS = [
  { id: 'kumo', n: 'ジョロウグモ', img: 'ikimono_kumo', mv: 'walk', sz: 80, legs: 'あし 8ほん', body: 'からだは あたまむね・はらの 2つ', mark: 'しょっかくが ない。あみを はって むしを つかまえる。こん虫では なく クモの なかま。' },
  { id: 'dangomushi', n: 'ダンゴムシ', img: 'ikimono_dangomushi', mv: 'walk', sz: 50, legs: 'あし 14ほん', body: 'からだは たくさんの ふしに わかれる', mark: 'さわると まるく なる。おちばを たべる。エビや カニに ちかい なかま。' },
  { id: 'katatsumuri', n: 'カタツムリ', img: 'ikimono_katatsumuri', mv: 'slow', sz: 64, legs: 'ふしの ある あしは ない（やわらかい からだで はう）', body: 'からと やわらかい からだ', mark: 'しょっかくが 2くみ。ながい ほうの さきに め が ある。かいの なかま。' },
];
const INSECT_TIP = 'あたま・むね・はらの 3つに わかれて、あし 6ぽんが むねから でて いるね。';
const GROW = { pupa: 'たまご → ようちゅう → さなぎ → せいちゅう', none: 'たまご → ようちゅう → せいちゅう（さなぎに ならない）' };
const imgOf = (c) => `${A}${c.img || 'mushi_' + c.id}.webp?v=0.80.1`;
function pick() {
  const all = [...MUSHI.map((c) => [c, c.rare ? 1 : 8, true]), ...OTHERS.map((c) => [c, 12, false])];
  const tot = all.reduce((a, x) => a + x[1], 0); let r = Math.random() * tot;
  for (const x of all) { if ((r -= x[1]) < 0) return { c: x[0], insect: x[2] }; }
  return { c: MUSHI[0], insect: true };
}

/** ctx：{ h, openModal, closeModal, store, bookId, note, wallet, spendTicket, addCoin, cls } */
export async function openIkimono(ctx) {
  const { h, openModal, closeModal, store, bookId, note } = ctx;
  const key = `${bookId}/mushi`;
  let rec = (await store.get(key)) || {};
  rec.book = rec.book || {}; rec.others = rec.others || {}; rec.right = rec.right || 0;
  const save = () => store.set(key, rec);
  const tickets = () => ctx.wallet()?.materials?.['play-ticket'] || 0;
  const gotN = () => MUSHI.filter((c) => rec.book[c.id]).length;

  const menu = () => openModal((m) => {
    m.className = 'modal build mushi';
    const t = tickets(), ok = playAllowed(ctx.cls);
    m.append(h('h2', {}, '🦋 いきものかん'),
      h('p', { class: 'body' }, 'むしとりの はらで いきものを つかまえよう。つかまえたら 「こん虫かな？」と よく 見て こたえてね。こん虫では ない いきものも まじって いるよ。'),
      h('p', { class: 'body small' }, `こん虫 ずかん ${gotN()} / ${MUSHI.length}・こん虫じゃない なかま ${OTHERS.filter((c) => rec.others[c.id]).length} / ${OTHERS.length}・🎫 あそびけん ${t}まい（1まいで ${ROUND}びょう）`),
      ok ? '' : h('p', { class: 'perr' }, 'いまは がっこうの じかん。あそびは がっこうの あとで ね。'),
      h('div', { class: 'row end' },
        h('button', { class: 'btn', 'data-act': 'book', onclick: () => book() }, '📖 こん虫 ずかん'),
        h('button', { class: 'btn go', 'data-act': 'play', ...(t > 0 && ok ? {} : { disabled: '' }), onclick: async () => { if (!(await ctx.spendTicket())) { note('あそびけんが たりないよ'); return; } play(); } }, '🎫 むしとりへ'),
        h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'とじる')));
    ctx.lobby?.(m); // 0.78.0：入口を ロビーに（なかまが 出むかえる）
  });

  const book = (tab = 'mushi', sel) => openModal((m) => {
    m.className = 'modal build mushi';
    const list = tab === 'mushi' ? MUSHI : OTHERS, has = (c) => (tab === 'mushi' ? rec.book : rec.others)[c.id];
    m.append(h('h2', {}, '📖 こん虫 ずかん'),
      h('div', { class: 'mtabs' },
        h('button', { class: 'btn small' + (tab === 'mushi' ? ' on' : ''), 'data-tab': 'mushi', onclick: () => book('mushi') }, `こん虫（${gotN()} / ${MUSHI.length}）`),
        h('button', { class: 'btn small' + (tab === 'others' ? ' on' : ''), 'data-tab': 'others', onclick: () => book('others') }, `こん虫じゃない なかま（${OTHERS.filter((c) => rec.others[c.id]).length} / ${OTHERS.length}）`)));
    if (sel) {
      const c = list.find((x) => x.id === sel), b = has(c);
      const dl = tab === 'mushi'
        ? [['すむ ところ', c.where], ['見られる きせつ', c.when], ['たべもの', c.eat], ['そだち かた', GROW[c.grow]], ['からだの とくちょう', c.mark]]
        : [['あし', c.legs], ['からだ', c.body], ['とくちょう', c.mark]];
      m.append(h('div', { class: 'fdetail mdetail' }, h('img', { src: imgOf(c), alt: c.n }),
        h('div', {}, h('h3', {}, c.n + (c.rare ? ' ✨' : '')), h('p', { class: 'fbest' }, `つかまえた かず ${b.count}`),
          tab === 'mushi' ? h('p', { class: 'mins' }, '🔍 ' + INSECT_TIP) : h('p', { class: 'mins no' }, '🔍 こん虫では ないよ'),
          c.foreign ? h('p', { class: 'perr' }, 'がいこくに すむ こん虫。にほんの しぜんには いないよ。かって いても そとに にがしては いけない。') : '',
          h('dl', {}, ...dl.flatMap(([a, x]) => [h('dt', {}, a), h('dd', {}, x)])))),
        h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', 'data-default': '', onclick: () => book(tab) }, 'もどる')));
      return;
    }
    m.append(h('div', { class: 'fgrid mgrid', 'data-scroll': '1' }, ...list.map((c) => {
      const b = has(c);
      return h('button', { class: 'fcard' + (b ? ' got' : '') + (c.rare ? ' gold' : ''), type: 'button', 'data-mushi': c.id, ...(b ? {} : { disabled: '' }), onclick: () => book(tab, c.id) },
        h('img', { src: imgOf(c), alt: '' }), h('b', {}, b ? c.n : '？？？'));
    })), h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', 'data-default': '', onclick: menu }, 'もどる')));
  });

  // ---------------------------------------------------------------- むしとり
  function play() {
    const got = [];
    openModal((m) => {
      m.className = 'modal mushi play'; m.dataset.noclose = '1';
      const cv = h('canvas', { class: 'tcv' }), wrap = h('div', { class: 'twrap mwrap' }, cv);
      const info = h('div', { class: 'tinfo' }), msg = h('p', { class: 'tmsg' }, 'うごいて いる いきものを タップして あみで つかまえよう！');
      const quit = h('button', { class: 'btn', 'data-act': 'quit', type: 'button' }, 'おわる');
      m.append(h('div', { class: 'thead' }, h('b', {}, '🌼 むしとりの はら'), info, quit), wrap, msg);
      const bg = new Image(); bg.src = `${A}mushi_hara.webp?v=0.80.1`;
      const imgs = {}; const im = (c) => imgs[c.id] || (imgs[c.id] = Object.assign(new Image(), { src: imgOf(c) }));
      const g = cv.getContext('2d');
      let W = 0, H = 0, raf = 0, last = performance.now(), left = ROUND, spawnIn = 0.4, paused = false, over = false, net = null;
      const bugs = [];
      const resize = () => { const r = wrap.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
      const ro = new ResizeObserver(resize); ro.observe(wrap);
      const setInfo = () => { info.textContent = `のこり ${Math.ceil(left)}びょう・つかまえた ${got.length}`; };
      setInfo();
      function spawn() {
        const p = pick(), k = Math.min(W, H) / 360, s = p.c.sz * Math.max(0.7, k);
        const edge = p.c.mv === 'fly' ? Math.random() < 0.5 : false;
        const x = edge ? (Math.random() < 0.5 ? -s : W + s) : s + Math.random() * (W - 2 * s), y = s + Math.random() * (H - 2 * s);
        const sp = { fly: 120, walk: 34, hop: 0, slow: 10 }[p.c.mv] * Math.max(0.7, k);
        const a = edge ? (x < 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.8 : Math.random() * Math.PI * 2;
        bugs.push({ ...p, x, y, a, sp, s, life: p.c.mv === 'fly' ? 6 : 4.5 + Math.random() * 2, t: 0, hopT: 0.6 + Math.random(), al: 0 });
      }
      function step(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!m.isConnected) { cancelAnimationFrame(raf); ro.disconnect(); return; }
        if (!paused && !over && W) {
          left -= dt; if (left <= 0) { left = 0; end(); }
          spawnIn -= dt; if (spawnIn <= 0 && bugs.length < 3) { spawn(); spawnIn = 1 + Math.random() * 1.2; }
          for (const b of bugs) {
            b.t += dt; b.al = Math.min(1, b.t * 3, (b.life - b.t) * 2);
            if (b.c.mv === 'hop') { b.hopT -= dt; if (b.hopT <= 0) { b.a = Math.random() * Math.PI * 2; b.jump = 0.35; b.hopT = 0.9 + Math.random() * 1.2; } if (b.jump > 0) { b.jump -= dt; b.x += Math.cos(b.a) * 330 * dt; b.y += Math.sin(b.a) * 330 * dt; } }
            else { if (b.c.mv !== 'fly' && Math.random() < dt * 0.8) b.a += (Math.random() - 0.5) * 1.6; if (b.c.mv === 'fly') b.a += Math.sin(b.t * 3) * dt * 0.8; b.x += Math.cos(b.a) * b.sp * dt; b.y += Math.sin(b.a) * b.sp * dt; }
            if (b.c.mv !== 'fly') { if (b.x < b.s / 2 || b.x > W - b.s / 2) { b.a = Math.PI - b.a; b.x = Math.max(b.s / 2, Math.min(W - b.s / 2, b.x)); } if (b.y < b.s / 2 || b.y > H - b.s / 2) { b.a = -b.a; b.y = Math.max(b.s / 2, Math.min(H - b.s / 2, b.y)); } }
          }
          for (let i = bugs.length - 1; i >= 0; i--) if (bugs[i].t >= bugs[i].life) bugs.splice(i, 1);
          setInfo();
        }
        // え
        if (W) {
          g.fillStyle = '#9fd67a'; g.fillRect(0, 0, W, H);
          if (bg.complete && bg.naturalWidth) { const k = Math.max(W / bg.naturalWidth, H / bg.naturalHeight); g.drawImage(bg, (W - bg.naturalWidth * k) / 2, (H - bg.naturalHeight * k) / 2, bg.naturalWidth * k, bg.naturalHeight * k); }
          for (const b of bugs) {
            const i = im(b.c); if (!i.complete || !i.naturalWidth) continue;
            g.save(); g.globalAlpha = Math.max(0, b.al); g.translate(b.x, b.y); g.rotate(b.a + Math.PI / 2);
            if (b.c.mv === 'fly') g.scale(1, 1); // え は あたまが うえ → すすむ むきに あわせて まわす
            g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 6; g.shadowOffsetY = 4;
            g.drawImage(i, -b.s / 2, -b.s / 2, b.s, b.s); g.restore();
          }
          if (net) { net.t += dt; g.save(); g.globalAlpha = Math.max(0, 1 - net.t * 3); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(net.x, net.y, 26 + net.t * 60, 0, 7); g.stroke(); g.restore(); if (net.t > 0.4) net = null; }
        }
        raf = requestAnimationFrame(step);
      }
      function tap(x, y) {
        if (paused || over) return;
        net = { x, y, t: 0 };
        let best = null, bd = 1e9;
        for (const b of bugs) { const d = Math.hypot(b.x - x, b.y - y); if (d < b.s * 0.6 + 14 && d < bd) { bd = d; best = b; } }
        if (!best) return;
        bugs.splice(bugs.indexOf(best), 1);
        ask(best);
      }
      function ask(b) {
        paused = true;
        const card = h('div', { class: 'mcard' },
          h('img', { src: imgOf(b.c), alt: '' }),
          h('p', { class: 'mq' }, 'つかまえた！ よく 見てね。これは こん虫かな？'),
          h('div', { class: 'row' },
            h('button', { class: 'btn go', 'data-ans': 'yes', type: 'button', onclick: () => answer(b, true, card) }, '⭕ こん虫'),
            h('button', { class: 'btn go no', 'data-ans': 'no', type: 'button', onclick: () => answer(b, false, card) }, '❌ こん虫じゃない')));
        wrap.append(card); card.querySelector('[data-ans=yes]').focus();
      }
      async function answer(b, yes, card) {
        const right = yes === b.insect, c = b.c;
        const tbl = b.insect ? rec.book : rec.others, first = !tbl[c.id];
        tbl[c.id] = { count: (tbl[c.id]?.count || 0) + 1, first: tbl[c.id]?.first || new Date().toISOString().slice(0, 10) };
        if (right) rec.right++;
        await save();
        const coin = (right ? REWARD.right : 0) + (first ? REWARD.first : 0);
        if (coin && ctx.addCoin) await ctx.addCoin(coin);
        got.push({ c, insect: b.insect, right, first });
        const why = b.insect ? `${c.n}は こん虫。${INSECT_TIP}` : `${c.n}は こん虫では ないよ。${c.legs}、${c.body}。`;
        card.replaceChildren(h('img', { src: imgOf(c), alt: c.n }), h('b', { class: 'mname' }, c.n + (c.rare ? ' ✨' : '')),
          h('p', { class: 'mq ' + (right ? 'ok' : 'ng') }, (right ? '⭕ せいかい！ ' : '❌ ざんねん。') + why),
          h('small', {}, (first ? '✨ ずかんに のったよ！ ' : '') + (coin ? `🪙${coin}` : '')),
          h('div', { class: 'row' }, h('button', { class: 'btn', 'data-act': 'next', type: 'button', onclick: () => { card.remove(); paused = false; last = performance.now(); } }, 'つづける')));
        card.querySelector('[data-act=next]').focus();
      }
      function end() {
        over = true;
        const card = wrap.querySelector('.mcard'); if (card) card.remove();
        result(got);
      }
      cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); });
      quit.onclick = () => { if (!over) end(); };
      m._key = (e) => { if (e.key === 'Escape') { quit.click(); return true; } return false; };
      m._test = { bugs, tap, spawn, ask, get left() { return left; }, set left(v) { left = v; } }; // テスト用
      raf = requestAnimationFrame(step);
    });
  }
  const result = (got) => openModal((m) => {
    m.className = 'modal build mushi';
    const right = got.filter((x) => x.right).length;
    m.append(h('h2', {}, got.length ? `🦋 ${got.length}ひき つかまえたよ！` : '🦋 きょうは つかまらなかった…'),
      got.length ? h('p', { class: 'body' }, `こん虫か どうか ${right} / ${got.length} もん せいかい。`) : h('p', { class: 'body' }, 'いきものの うえを ねらって タップしよう。'),
      got.length ? h('div', { class: 'tres' }, ...got.map((x) => h('div', { class: 'tresc' }, h('img', { src: imgOf(x.c), alt: '' }), h('b', {}, x.c.n), h('small', {}, (x.insect ? 'こん虫' : 'こん虫じゃない') + (x.right ? '・⭕' : '・❌') + (x.first ? '・✨' : ''))))) : '',
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'book', onclick: () => book() }, '📖 こん虫 ずかん'), h('button', { class: 'btn go', 'data-act': 'menu', 'data-default': '', onclick: menu }, '🦋 いきものかんへ')));
  });
  menu();
}
