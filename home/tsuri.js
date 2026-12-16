// ハテナリア ホーム：🎣 つりぼり（0.41.0）
// 理科クエストの「釣り探検」の あそび方（つり場・つりレベル・さかな ずかん）を もとに、ハテナリアの 形で つくりなおした もの
// あそびけん 1まいで 3かい なげられる。つれた さかなは「さかな ずかん」に のる（え：画像依頼セット11）
export const TSURI_VERSION = '0.74.2';
import { playAllowed } from './lab.js?v=0.74.5';
const A = 'assets/tsuri/';
const CASTS = 3;

// さかな（みぢかな さかな 16しゅ ＋ アプリだけの 創作さかな 5しゅ）。where：すむ ところ、eat：たべもの、mark：見分けの ポイント
export const FISH = [
  { id: 'funa', n: 'フナ', min: 10, max: 40, pow: 1.0, where: 'いけ・みずうみ・ながれの ゆるい かわ', eat: 'みずくさや ちいさな いきもの', mark: 'くちに ひげが ない。からだは たかさが あり、よこに ひらたい。' },
  { id: 'koi', n: 'コイ', min: 25, max: 80, pow: 1.25, where: 'いけ・みずうみ・ながれの ゆるい かわ', eat: 'そこの ちいさな いきものや しょくぶつ', mark: 'くちもとに ひげが 2たい（4ほん）。ながい せびれ。' },
  { id: 'kohaku', n: 'ニシキゴイ（こうはく）', min: 30, max: 80, pow: 1.3, rare: true, where: 'ひとが せわを する いけ', eat: 'そこの ちいさな いきものや しょくぶつ', mark: 'コイの ひんしゅ（べつの さかなでは ない）。しろに あかい もよう。しぜんの かわや いけに はなしては いけない。' },
  { id: 'bass', n: 'オオクチバス（ブラックバス）', min: 18, max: 55, pow: 1.35, rare: true, where: 'いけ・みずうみ', eat: 'こざかなや エビ', mark: 'おおきな くち（うわあごが めの うしろまで）。からだの よこに くろっぽい おび。とくてい がいらい せいぶつ：いきた まま はこんだり、はなしたり しては いけない。' },
  { id: 'medaka', n: 'メダカ', min: 3, max: 4, pow: 0.7, where: 'たんぼや おがわの あさい みずべ', eat: 'みずの なかの ちいさな いきもの', mark: 'せびれが からだの うしろの ほう。しりびれが おおきい。くちが うえむき。5ねんの りかで、たまごから そだつ ようすを しらべるよ。' },
  { id: 'namazu', n: 'ナマズ', min: 30, max: 60, pow: 1.3, where: 'かわや みずうみの そこ', eat: 'こざかなや エビなど（よるに よく うごく）', mark: 'うろこが ない。ながい ひげ（うわあごに ながい 2ほん、したあごに みじかい 2ほん）。' },
  { id: 'oikawa', n: 'オイカワ', min: 8, max: 16, pow: 1.1, where: 'ながれの ある かわ', eat: 'みずの なかの こんちゅうや も', mark: 'たまごを うむ ころの オスは、あおみどりと あかの もようで、しりびれが おおきい。' },
  { id: 'ayu', n: 'アユ', min: 12, max: 28, pow: 1.2, where: 'すんだ かわ（うみと かわを いききする）', eat: 'いしに ついた も', mark: 'えらの うしろに きいろい もよう。せびれの うしろに ちいさな「あぶらびれ」。' },
  { id: 'yamame', n: 'ヤマメ', min: 15, max: 30, pow: 1.35, rare: true, where: 'つめたくて きれいな かわの じょうりゅう', eat: 'みずの なかの こんちゅうや こざかな', mark: 'からだの よこに こばんの ような もよう（パーマーク）と ちいさな くろい てん。あぶらびれが ある。' },
  { id: 'wakasagi', n: 'ワカサギ', min: 6, max: 13, pow: 0.9, where: 'みずうみ', eat: 'ちいさな プランクトン', mark: 'ほそながい ぎんいろの からだ。ちいさな あぶらびれ。むれで およぐ。' },
  { id: 'aji', n: 'マアジ', min: 12, max: 35, pow: 1.2, where: 'うみの きしの ちかく', eat: 'ちいさな エビの なかまや こざかな', mark: 'からだの よこに、かたい うろこの れつ「ぜいご」が ある。' },
  { id: 'mebaru', n: 'メバル', min: 10, max: 28, pow: 1.35, where: 'うみの いわばや かいそうの ある ところ', eat: 'こざかなや エビ', mark: 'おおきな め。せびれに するどい とげ。' },
  { id: 'kurodai', n: 'クロダイ', min: 25, max: 50, pow: 1.5, rare: true, where: 'うみの きしの ちかく・かわぐち', eat: 'かいや カニの なかま', mark: 'ぎんいろの からだに くろっぽい たての しま。じょうぶな は。' },
  { id: 'saba', n: 'マサバ', min: 25, max: 45, pow: 1.35, where: 'にほんの ちかくの うみ', eat: 'プランクトンや こざかな', mark: 'せなかに なみの ような くろい もよう。' },
  { id: 'buri', n: 'ブリ', min: 40, max: 100, pow: 1.5, where: 'にほんの ちかくの うみ', eat: 'こざかなや イカ', mark: 'からだの よこに きいろい おび。おおきく なると よびなが かわる「しゅっせうお」。' },
  { id: 'maguro', n: 'クロマグロ', min: 80, max: 200, pow: 1.65, rare: true, where: 'ひろい うみ', eat: 'こざかなや イカ', mark: 'ふとい りゅうせんけいの からだと、みかづきの かたちの おびれ。うしろに ちいさな ひれが ならぶ。' },
  { id: 'golden_carp', n: 'ゴールデンカープ', min: 25, max: 80, pow: 1.3, gold: true, model: 'コイ', mark: 'コイを もとに した、ハテナリアだけの ふしぎな さかな（ほんとうには いない）。' },
  { id: 'golden_trout', n: 'サンライズトラウト', min: 15, max: 30, pow: 1.4, gold: true, model: 'ヤマメの なかま', mark: 'ヤマメの なかまを もとに した、ハテナリアだけの ふしぎな さかな（ほんとうには いない）。' },
  { id: 'golden_bass', n: 'ゴールデンバス', min: 18, max: 55, pow: 1.4, gold: true, model: 'オオクチバス', mark: 'オオクチバスを もとに した、ハテナリアだけの ふしぎな さかな（ほんとうには いない）。' },
  { id: 'golden_bream', n: 'ゴールデンブリーム', min: 25, max: 50, pow: 1.5, gold: true, model: 'クロダイ', mark: 'クロダイを もとに した、ハテナリアだけの ふしぎな さかな（ほんとうには いない）。' },
  { id: 'golden_tuna', n: 'ゴールデンツナ', min: 80, max: 200, pow: 1.65, gold: true, model: 'クロマグロ', mark: 'クロマグロを もとに した、ハテナリアだけの ふしぎな さかな（ほんとうには いない）。' },
];
export const SPOTS = [
  { id: 'ike', n: 'こもれびの いけ', lv: 1, xp: 40, bg: 'tsuri_ike', fish: [['funa', 52], ['koi', 24], ['medaka', 14], ['bass', 7], ['kohaku', 2], ['golden_carp', 1]] },
  { id: 'kawa', n: 'せせらぎの かわ', lv: 3, xp: 60, bg: 'tsuri_kawa', fish: [['oikawa', 54], ['ayu', 35], ['yamame', 10], ['golden_trout', 1]] },
  { id: 'mizuumi', n: 'みずかがみの みずうみ', lv: 6, xp: 80, bg: 'tsuri_mizuumi', fish: [['wakasagi', 44], ['koi', 20], ['bass', 18], ['namazu', 12], ['kohaku', 5], ['golden_bass', 1]] },
  { id: 'umi', n: 'しおかぜの ていぼう', lv: 10, xp: 100, bg: 'tsuri_umi', fish: [['aji', 59], ['mebaru', 30], ['kurodai', 10], ['golden_bream', 1]] },
  { id: 'oki', n: 'あおぞらの おきあい', lv: 15, xp: 120, bg: 'tsuri_oki', fish: [['saba', 54], ['buri', 35], ['maguro', 10], ['golden_tuna', 1]] },
];
export const levelOf = (xp) => { let lv = 1, need = 100, x = xp || 0; while (x >= need && lv < 50) { x -= need; lv++; need = 100 + 20 * (lv - 1); } return { lv, have: x, need }; };
const pickFish = (spot) => { const tot = spot.fish.reduce((a, f) => a + f[1], 0); let r = Math.random() * tot; for (const [id, w] of spot.fish) { if ((r -= w) < 0) return FISH.find((f) => f.id === id); } return FISH.find((f) => f.id === spot.fish[0][0]); };
const sizeOf = (f) => { const k = Math.pow(Math.random(), 1.7); return Math.round((f.min + (f.max - f.min) * k) * 10) / 10; };

/** ctx：{ h, openModal, closeModal, store, bookId, note, wallet, spendTicket, addCoin, cls } */
export async function openTsuri(ctx) {
  const { h, openModal, closeModal, store, bookId, note } = ctx;
  const key = `${bookId}/tsuri`;
  let rec = (await store.get(key)) || {};
  rec.xp = rec.xp || 0; rec.book = rec.book || {};
  const save = () => store.set(key, rec);
  const tickets = () => ctx.wallet()?.materials?.['play-ticket'] || 0;

  const menu = () => openModal((m) => {
    m.className = 'modal build tsuri';
    const L = levelOf(rec.xp), got = FISH.filter((f) => rec.book[f.id]).length;
    m.append(h('h2', {}, '🎣 つりぼり'),
      h('p', { class: 'body small' }, `つりレベル ${L.lv}（つぎまで ${L.need - L.have}）・さかな ずかん ${got} / ${FISH.length}・🎫 あそびけん ${tickets()}まい（1まいで 3かい なげられるよ）`),
      playAllowed(ctx.cls) ? '' : h('p', { class: 'perr' }, 'いまは がっこうの じかん。あそびは がっこうの あとで ね。'),
      h('div', { class: 'tspots' }, ...SPOTS.map((s) => {
        const open = L.lv >= s.lv;
        return h('button', { class: 'tspot' + (open ? '' : ' locked'), 'data-spot': s.id, type: 'button', style: `background-image:url(${A}${s.bg}.webp?v=0.74.5)`, ...(open && tickets() > 0 && playAllowed(ctx.cls) ? {} : { disabled: '' }),
          onclick: async () => { if (!(await ctx.spendTicket())) { note('あそびけんが たりないよ'); return; } fish(s); } },
          h('b', {}, open ? s.n : '🔒 ' + s.n), h('small', {}, open ? '🎫 1まい' : `つりレベル ${s.lv}から`));
      })),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'book', onclick: () => book() }, '📖 さかな ずかん'), h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'とじる')));
  });

  const book = (sel) => openModal((m) => {
    m.className = 'modal build tsuri';
    const got = FISH.filter((f) => rec.book[f.id]).length;
    m.append(h('h2', {}, `📖 さかな ずかん（${got} / ${FISH.length}）`));
    if (sel) {
      const f = FISH.find((x) => x.id === sel), b = rec.book[sel];
      m.append(h('div', { class: 'fdetail' }, h('img', { src: `${A}fish_${f.id}.webp?v=0.74.5`, alt: f.n }),
        h('div', {}, h('h3', {}, f.n), h('p', { class: 'fbest' }, `いちばん おおきい ${b.best}cm・つった かず ${b.count}`),
          f.gold ? h('p', {}, f.mark) : h('dl', {}, h('dt', {}, 'すむ ところ'), h('dd', {}, f.where), h('dt', {}, 'たべもの'), h('dd', {}, f.eat), h('dt', {}, 'からだの とくちょう'), h('dd', {}, f.mark)))),
        h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', 'data-default': '', onclick: () => book() }, 'もどる')));
      return;
    }
    m.append(h('div', { class: 'fgrid', 'data-scroll': '1' }, ...FISH.map((f) => {
      const b = rec.book[f.id];
      return h('button', { class: 'fcard' + (b ? ' got' : '') + (f.gold ? ' gold' : ''), type: 'button', 'data-fish': f.id, ...(b ? {} : { disabled: '' }), onclick: () => book(f.id) },
        h('img', { src: `${A}fish_${f.id}.webp?v=0.74.5`, alt: '' }), h('b', {}, b ? f.n : '？？？'), b ? h('small', {}, `${b.best}cm`) : null);
    })), h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', 'data-default': '', onclick: menu }, 'もどる')));
  });

  // ---------------------------------------------------------------- つり
  function fish(spot) {
    let cast = 0; const caught = [];
    openModal((m) => {
      m.className = 'modal tsuri play'; m.dataset.noclose = '1';
      const cv = h('canvas', { class: 'tcv' }), wrap = h('div', { class: 'twrap' }, cv);
      const info = h('div', { class: 'tinfo' }), msg = h('p', { class: 'tmsg' });
      const tbar = h('div', { class: 'tbar' }, h('span', { class: 'tlab' }, 'いとの はり'), h('div', { class: 'tmeter' }, h('i', {}), h('em', {})));
      const dbar = h('div', { class: 'tbar' }, h('span', { class: 'tlab' }, 'きょり'), h('div', { class: 'tmeter d' }, h('i', {})));
      const act = h('button', { class: 'btn go tact', 'data-act': 'tsuri', type: 'button' }, '🎣 なげる');
      const quit = h('button', { class: 'btn', 'data-act': 'quit', type: 'button' }, 'おわる');
      m.append(h('div', { class: 'thead' }, h('b', {}, spot.n), info, quit), wrap, msg, h('div', { class: 'tfoot' }, h('div', { class: 'tbars' }, tbar, dbar), act));
      const bg = new Image(); bg.src = `${A}${spot.bg}.webp?v=0.74.5`;
      const g = cv.getContext('2d');
      let W = 0, H = 0, raf = 0, last = performance.now();
      const S = { st: 'aim', bob: null, fish: null, t: 0, d: 100, ten: 20, hold: false, pull: 0, pullNext: 1.5, slack: 0, bite: 0, nib: 0, shadows: [] };
      for (let i = 0; i < 4; i++) S.shadows.push({ x: Math.random(), y: 0.15 + Math.random() * 0.55, vx: (Math.random() - 0.5) * 0.06, vy: (Math.random() - 0.5) * 0.03, s: 0.6 + Math.random() * 0.8 });
      const resize = () => { const r = wrap.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
      const ro = new ResizeObserver(resize); ro.observe(wrap);
      const setInfo = () => { info.textContent = `のこり ${CASTS - cast}かい・つれた ${caught.length}ひき`; };
      const say = (t) => { msg.textContent = t; };
      setInfo(); say('みずの ところを タップして うきを なげよう（スペースキーでも なげられるよ）。');
      // 0.74.2：dir＝-1 で 右むき（しっぽが 左）。col：かかった さかなは こい 色
      const shadow = (x, y, s, a, dir = 1, col = '#0d2a3a') => { g.save(); g.globalAlpha = a; g.fillStyle = col; g.translate(x, y); g.scale(dir, 1); g.beginPath(); g.ellipse(0, 0, 34 * s, 12 * s, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(30 * s, 0); g.lineTo(46 * s, -9 * s); g.lineTo(46 * s, 9 * s); g.fill(); g.restore(); };
      // 0.74.2：かかった さかなの まわりの 水の わ・しぶき（どの さかなが かかって いるか 分かる ように）
      const ripples = (x, y, s, now, pulling) => {
        g.save(); g.strokeStyle = 'rgba(255,255,255,.85)';
        for (let i = 0; i < 3; i++) { const k = ((now / 900) + i / 3) % 1; g.globalAlpha = (1 - k) * 0.8; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, (30 + 50 * k) * s, (10 + 17 * k) * s, 0, 0, 7); g.stroke(); }
        if (pulling) { g.globalAlpha = 0.9; g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { const a = (now / 90 + i * 0.9) % 6.28, r = (18 + (i * 7) % 20) * s; g.beginPath(); g.arc(x + Math.cos(a) * r * 1.6, y - Math.abs(Math.sin(a)) * r, 3 * s + 1, 0, 7); g.fill(); } }
        g.restore();
      };
      const ROD = () => [W * 0.5, H * 0.97]; // さおの 先（さんばしの 先）
      function draw(dt) {
        if (!W) return;
        // はいけいは よこはばに あわせて 下ぞろえ（てまえの さんばしや ふねが みえるように）
        g.fillStyle = '#5cc3e6'; g.fillRect(0, 0, W, H);
        if (bg.complete && bg.naturalWidth) { const k = W / bg.naturalWidth; const nh = bg.naturalHeight * k; g.drawImage(bg, 0, H - nh, W, nh); }
        const fighting = S.st === 'fight' && S.fish;
        for (const s of S.shadows) {
          if (S.fish && s === S.fish.sh) continue;
          const sp = fighting ? 2.2 : 1; // かかって いる あいだ、ほかの さかなは にげて うすく なる
          s.x += s.vx * dt * sp; s.y += s.vy * dt * sp; if (s.x < 0.05 || s.x > 0.95) s.vx *= -1; if (s.y < 0.12 || s.y > 0.72) s.vy *= -1;
          shadow(s.x * W, s.y * H, s.s, fighting ? 0.12 : 0.32, s.vx > 0 ? -1 : 1);
        }
        if (S.bob) {
          const bx = S.bob.x * W, by = S.bob.y * H;
          const now = performance.now(), [rx, ry] = ROD();
          if (fighting) {
            // 0.74.2：いとの 先は かかった さかな。きょりが へると てまえ（さおの ほう）へ 近づき、大きく 見える
            const f = S.fish, fx = f.sh.x * W, fy = f.sh.y * H, sc = f.sh.s * (1.1 + 0.9 * (1 - S.d / 100));
            ripples(fx, fy, sc, now, S.pull > 0);
            shadow(fx, fy, sc, 0.78, f.dir || 1, '#0a2230');
            const tight = S.ten / 100, sag = (1 - tight) * 70; // ゆるいと たるむ・はると まっすぐ
            g.strokeStyle = tight > 0.8 ? '#ff6b5a' : 'rgba(255,255,255,.95)'; g.lineWidth = tight > 0.8 ? 2.5 : 2;
            g.beginPath(); g.moveTo(rx, ry); g.quadraticCurveTo((rx + fx) / 2 + (S.pull > 0 ? Math.sin(now / 50) * 6 : 0), (ry + fy) / 2 + sag, fx, fy); g.stroke();
          } else {
            if (S.fish) { const f = S.fish; shadow(f.sh.x * W, f.sh.y * H, f.sh.s, 0.4, f.sh.x < S.bob.x + 0.05 ? -1 : 1); }
            g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(rx, ry); g.quadraticCurveTo((rx + bx) / 2, by + 40, bx, by); g.stroke();
          }
          const sink = S.st === 'bite' ? 10 : S.nib > 0 ? 4 * Math.sin(performance.now() / 40) : 0;
          if (S.st !== 'fight') { g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by + sink, 8, 0, 7); g.fill(); g.fillStyle = '#e8483b'; g.beginPath(); g.arc(bx, by + sink, 8, Math.PI, 0); g.fill();
            if (S.st === 'bite') { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; for (let i = 1; i <= 2; i++) { g.beginPath(); g.ellipse(bx, by + 8, 16 * i, 6 * i, 0, 0, 7); g.stroke(); } } }
          if (S.st === 'fight' && S.pull > 0) { g.fillStyle = '#fff'; g.strokeStyle = '#e8483b'; g.lineWidth = 4; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; const tx = S.fish.sh.x * W, ty = S.fish.sh.y * H - 34; g.strokeText('！', tx, ty); g.fillText('！', tx, ty); }
        }
      }
      function step(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!m.isConnected) { cancelAnimationFrame(raf); ro.disconnect(); return; }
        S.t += dt;
        if (S.st === 'wait') { // さかなが ちかづいて くる
          const f = S.fish, tx = S.bob.x + 0.05, ty = S.bob.y;
          f.sh.x += (tx - f.sh.x) * dt * 0.6; f.sh.y += (ty - f.sh.y) * dt * 0.6;
          if (S.nib > 0) S.nib -= dt;
          if (S.t > S.biteAt) { S.st = 'bite'; S.t = 0; say('いまだ！ 🎣 あわせる！'); act.textContent = '🎣 あわせる！'; }
          else if (S.nibs.length && S.t > S.nibs[0]) { S.nibs.shift(); S.nib = 0.35; }
        } else if (S.st === 'bite') {
          if (S.t > 0.95) lose('おそかった… さかなが にげちゃった。うきが しずんだら すぐ あわせよう。');
        } else if (S.st === 'fight') {
          const f = S.fish;
          S.pullNext -= dt; if (S.pull > 0) { S.pull -= dt; if (S.pull <= 0) S.pullNext = 1 + Math.random() * 1.6; } else if (S.pullNext <= 0) S.pull = 0.6 + Math.random() * 0.9 * f.f.pow;
          const pulling = S.pull > 0, p = f.f.pow;
          if (S.hold) { S.ten += (pulling ? 50 * p : 20) * dt; S.d -= (pulling ? 3 : 15 / Math.sqrt(p)) * dt; }
          else { S.ten -= 38 * dt; S.d += (pulling ? 7 * p : 1.5) * dt; }
          S.ten = Math.max(0, Math.min(100, S.ten)); S.d = Math.min(100, S.d);
          // 0.74.2：かかった ところ（うき）から さおの 先へ、きょりに あわせて 近づく。左右に にげ まわる（ひく ときは 大きく）
          const k = 1 - S.d / 100, ex = 0.5, ey = 0.84;
          const bx0 = S.bob.x + (ex - S.bob.x) * k, by0 = S.bob.y + (ey - S.bob.y) * k;
          const wig = (0.05 + 0.1 * (1 - k)) * (pulling ? 1.6 : 1);
          const nx = bx0 + wig * Math.sin(S.t * (pulling ? 4.2 : 2.3)), ny = by0 + 0.02 * Math.sin(S.t * 3.1);
          f.dir = nx > f.sh.x ? -1 : 1; f.sh.x = nx; f.sh.y = ny;
          S.slack = S.ten < 8 ? S.slack + dt : 0;
          tbar.querySelector('i').style.width = S.ten + '%'; tbar.querySelector('i').className = S.ten > 80 ? 'hot' : S.ten < 12 ? 'low' : '';
          dbar.querySelector('i').style.width = S.d + '%';
          if (S.ten >= 100) lose('いとが きれちゃった！ 「！」の ときは てを はなそう。');
          else if (S.slack > 2.2) lose('はりが はずれて にげちゃった。いとを ゆるめすぎないように しよう。');
          else if (S.d <= 0) land();
        }
        draw(dt);
        raf = requestAnimationFrame(step);
      }
      function castAt(x, y) {
        if (S.st !== 'aim' || cast >= CASTS) return;
        y = Math.max(0.18, Math.min(0.7, y));
        const ff = pickFish(spot), sh = S.shadows[Math.floor(Math.random() * S.shadows.length)];
        S.bob = { x, y }; S.fish = { f: ff, sh }; S.st = 'wait'; S.t = 0; S.biteAt = 2 + Math.random() * 4; S.nibs = [S.biteAt * 0.45, S.biteAt * 0.75].filter(() => Math.random() < 0.7); S.nib = 0;
        cast++; setInfo(); act.textContent = '…まってね'; say('うきを よく みて。ちょんちょん ゆれても まだ。ぐっと しずんだら あわせよう。');
      }
      function hook() {
        if (S.st === 'wait') { lose('はやすぎた！ さかなが おどろいて にげちゃった。'); return; }
        if (S.st !== 'bite') return;
        S.st = 'fight'; S.t = 0; S.d = 100; S.ten = 25; S.pull = 0; S.pullNext = 1.2; S.slack = 0; S.hold = false;
        say('かかった！ ボタンを おして いる あいだ まくよ。「！」の ときは はなして いとを まもろう。'); act.textContent = '🎣 おして まく';
      }
      function lose(t) { S.st = 'after'; S.fish = null; say(t); setTimeout(next, 1600); }
      async function land() {
        S.st = 'after';
        const f = S.fish.f, cm = sizeOf(f), b = rec.book[f.id], first = !b;
        rec.book[f.id] = { count: (b?.count || 0) + 1, best: Math.max(b?.best || 0, cm), first: b?.first || new Date().toISOString().slice(0, 10) };
        const before = levelOf(rec.xp).lv; rec.xp += spot.xp + (f.rare || f.gold ? 20 : 0); const after = levelOf(rec.xp).lv;
        await save(); caught.push({ f, cm, first });
        if (ctx.addCoin) await ctx.addCoin(1 + (first ? 5 : 0));
        S.fish = null;
        const card = h('div', { class: 'tcatch' }, h('img', { src: `${A}fish_${f.id}.webp?v=0.74.5`, alt: f.n }), h('b', {}, `${f.n}　${cm}cm`), h('small', {}, (first ? '✨ ずかんに のったよ！ ' : '') + (after > before ? `⬆ つりレベル ${after}！` : '')));
        wrap.append(card); say(`${f.n}が つれた！`);
        setTimeout(() => { card.remove(); next(); }, 2200);
      }
      function next() {
        if (!m.isConnected) return;
        S.bob = null; S.st = 'aim'; S.hold = false; tbar.querySelector('i').style.width = '0%'; dbar.querySelector('i').style.width = '0%';
        if (cast >= CASTS) return finish();
        act.textContent = '🎣 なげる'; say('みずの ところを タップして うきを なげよう。');
      }
      function finish() {
        S.st = 'done';
        result(caught);
      }
      cv.addEventListener('pointerdown', (e) => {
        const r = cv.getBoundingClientRect();
        if (S.st === 'aim') castAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
        else if (S.st === 'wait' || S.st === 'bite') hook();
        else if (S.st === 'fight') S.hold = true;
      });
      const up = () => { S.hold = false; };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointerleave', up);
      act.addEventListener('pointerdown', (e) => { e.preventDefault(); if (S.st === 'aim') castAt(0.3 + Math.random() * 0.4, 0.35 + Math.random() * 0.2); else if (S.st === 'wait' || S.st === 'bite') hook(); else if (S.st === 'fight') S.hold = true; });
      act.addEventListener('pointerup', up); act.addEventListener('pointerleave', up);
      m._key = (e) => {
        if (e.key === ' ' || e.key === 'Enter') { if (e.type === 'keydown' && !e.repeat) { if (S.st === 'aim') castAt(0.3 + Math.random() * 0.4, 0.35 + Math.random() * 0.2); else if (S.st === 'wait' || S.st === 'bite') hook(); else if (S.st === 'fight') S.hold = true; } return true; }
        if (e.key === 'Escape') { quit.click(); return true; }
        return false;
      };
      const keyUp = (e) => { if (e.key === ' ' || e.key === 'Enter') S.hold = false; if (!m.isConnected) removeEventListener('keyup', keyUp); };
      addEventListener('keyup', keyUp);
      quit.onclick = () => { S.st = 'done'; result(caught); }; // とちゅうで おわると、のこりの なげる かいすうは なくなる
      m._test = { S, castAt, hook, land: () => land() }; // テスト用
      raf = requestAnimationFrame(step);
    });
  }
  const result = (caught) => openModal((m) => {
    m.className = 'modal build tsuri';
    m.append(h('h2', {}, caught.length ? `🎣 ${caught.length}ひき つれたよ！` : '🎣 きょうは つれなかった…'),
      caught.length ? h('div', { class: 'tres' }, ...caught.map((c) => h('div', { class: 'tresc' }, h('img', { src: `${A}fish_${c.f.id}.webp?v=0.74.5`, alt: '' }), h('b', {}, c.f.n), h('small', {}, `${c.cm}cm${c.first ? '・✨' : ''}`)))) : h('p', { class: 'body' }, 'うきが ぐっと しずんだ ときに あわせるのが コツだよ。'),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'book', onclick: () => book() }, '📖 さかな ずかん'), h('button', { class: 'btn go', 'data-act': 'menu', 'data-default': '', onclick: menu }, '🎣 つりぼりへ')));
  });
  menu();
}
