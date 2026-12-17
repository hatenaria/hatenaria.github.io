// ハテナリア ホーム：❓ ハテナの とう「きょうの ハテナ」（0.50.0）
// 1日1回、いろいろな 教科の ふくしゅうを 3もん。3もん ぜんぶ せいかいで あそびけん 1まい。
//  ・さんすう：学年に あう 計算（まちがいは 1ちがい・10ちがい・くりあがりの わすれ など、よく ある まちがい）
//  ・えいご：ABC カフェの 料理の ことばを きいて 絵を えらぶ（えいごの しまの 音声）
//  ・しゃかい（3年〜）：ちずきごう（しゃかいの しまの data/kigo.js）／りか（3年〜）：じしゃくに つく？（ラボの もの）
// 毎日 つづけると「つづけた 日」が ふえる（きろくだけ。ごほうびは ふやさない）
export const TOWER_VERSION = '0.50.0';
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const rubyHtml = (s) => String(s).replace(/\{([^|{}]+)\|([^{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
export const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** 計算の もんだい（学年べつ）。まちがいは よく ある まちがいから */
export function mathQ(grade) {
  let s, a, b, ans;
  const g = Number(grade) || 1;
  if (g <= 1) { if (Math.random() < 0.5) { a = rnd(2, 9); b = rnd(11 - a, 9); s = `${a} ＋ ${b}`; ans = a + b; } else { a = rnd(11, 18); b = rnd(a - 9, 9); s = `${a} − ${b}`; ans = a - b; } }
  else if (g === 2) { if (Math.random() < 0.5) { a = rnd(15, 68); b = rnd(15, 99 - a); s = `${a} ＋ ${b}`; ans = a + b; } else { a = rnd(30, 95); b = rnd(12, a - 10); s = `${a} − ${b}`; ans = a - b; } }
  else if (g === 3) { a = rnd(3, 9); b = rnd(3, 9); if (Math.random() < 0.5) { s = `${a} × ${b}`; ans = a * b; } else { s = `${a * b} ÷ ${b}`; ans = a; } }
  else { a = rnd(12, 48); b = rnd(3, 9); if (Math.random() < 0.5) { s = `${a} × ${b}`; ans = a * b; } else { s = `${a * b} ÷ ${b}`; ans = a; } }
  const cand = [ans + 1, ans - 1, ans + 10, ans - 10, ans + 2, ans - 2].filter((x) => x >= 0 && x !== ans);
  const wrong = [...new Set(shuffle(cand))].slice(0, 3);
  return { subj: 'さんすう', icon: '➕', q: `${s} ＝ ？`, opts: shuffle([ans, ...wrong]).map(String), ans: String(ans), explain: `${s} ＝ ${ans}` };
}

/** ctx：{ h, openModal, closeModal, store, bookId, note, grade, grantTicket(n), kigoUrl, cafeMenu, magnetItems, eigoBase } */
export async function openTower(ctx) {
  const { h, openModal, store, bookId } = ctx;
  const key = `${bookId}/tower`;
  const rec = (await store.get(key)) || { day: '', streak: 0, total: 0 };
  const today = ymd(), yest = ymd(new Date(Date.now() - 86400000));
  const g = Number(ctx.grade) || 1;
  let player = null;
  const play = (src) => { try { if (player) player.pause(); player = new Audio(src); const p = player.play(); if (p && p.catch) p.catch(() => {}); } catch { /* むし */ } };

  async function makeSet() {
    const qs = [mathQ(g)];
    // えいご
    if (ctx.cafeMenu?.length) {
      const it = ctx.cafeMenu[Math.floor(Math.random() * ctx.cafeMenu.length)];
      const opts = shuffle([it, ...shuffle(ctx.cafeMenu.filter((x) => x !== it)).slice(0, 3)]);
      qs.push({ subj: 'えいご', icon: '🔤', q: 'きこえた ことばは どれ？', audio: `${ctx.eigoBase}audio/w_${it.w}.mp3`, pics: opts.map((o) => `${ctx.eigoBase}assets/w_${o.w}.webp`), opts: opts.map((o) => o.w), ans: it.w, explain: `${it.en}` });
    } else qs.push(mathQ(g));
    // 3もんめ：3年からは しゃかい か りか
    const third = g >= 3 ? (Math.random() < 0.5 ? 'shakai' : 'rika') : 'math';
    if (third === 'shakai') {
      try {
        const { KIGO } = await import(ctx.kigoUrl);
        const k = KIGO[Math.floor(Math.random() * KIGO.length)];
        const wrong = shuffle(KIGO.filter((x) => x !== k && x.kind === k.kind)).concat(shuffle(KIGO.filter((x) => x.kind !== k.kind))).slice(0, 3);
        const opts = shuffle([k, ...wrong]);
        qs.push({ subj: 'しゃかい', icon: '🗾', q: 'この ちずきごうは なに？', img: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(k.svg), opts: opts.map((o) => o.id), labels: opts.map((o) => o.ruby || o.name), ans: k.id, explain: k.expl || '' });
      } catch { qs.push(mathQ(g)); }
    } else if (third === 'rika' && ctx.magnetItems?.length) {
      const it = ctx.magnetItems[Math.floor(Math.random() * ctx.magnetItems.length)];
      qs.push({ subj: 'りか', icon: '🧲', q: `「${it.n}」は じしゃくに つく？`, opts: ['つく', 'つかない'], ans: it.s ? 'つく' : 'つかない', explain: it.note });
    } else qs.push(mathQ(g));
    return qs;
  }

  const menu = () => openModal((m) => {
    m.className = 'modal tower';
    const done = rec.day === today;
    m.append(h('h2', {}, '❓ ハテナの とう'),
      h('p', { class: 'body' }, 'まいにち 1かい、いろいろな 教科の ふくしゅうを 3もん。ぜんぶ せいかいで あそびけんが 1まい もらえるよ。'),
      h('p', { class: 'twstreak' }, `🔥 つづけた 日：${rec.day === today || rec.day === yest ? rec.streak || 0 : 0}日　／　これまで ${rec.total || 0}日`),
      done ? h('p', { class: 'body' }, rec.lastOk ? '✅ きょうの ハテナは クリアしたよ。また あした！' : 'きょうの ハテナは おわったよ。また あした ちょうせん しよう！') : '', // 0.77.1：m.append に null を わたすと「null」と 出て いた
      h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: ctx.closeModal }, 'とじる'),
        done ? null : h('button', { class: 'btn go', 'data-act': 'start', type: 'button', onclick: game }, 'きょうの ハテナに ちょうせん')));
    ctx.lobby?.(m); // 0.78.0：入口を ロビーに（なかまが 出むかえる）
  });

  async function game() {
    const qs = await makeSet();
    let idx = 0, right = 0;
    openModal((m) => {
      m.className = 'modal tower';
      const head = h('p', { class: 'twhud' }), stage = h('div', { class: 'twstage' }), q = h('p', { class: 'twq' }), opts = h('div', { class: 'twopts' }), ans = h('div', { class: 'twans', hidden: '' });
      m.append(h('h2', {}, '❓ きょうの ハテナ'), head, stage, q, opts, ans);
      function render() {
        const x = qs[idx];
        head.textContent = `${idx + 1} / 3もん　${x.icon} ${x.subj}`;
        ans.hidden = true; ans.replaceChildren(); stage.replaceChildren();
        q.textContent = x.q;
        if (x.img) stage.append(h('img', { class: 'twkigo', src: x.img, alt: 'ちずきごう' }));
        if (x.audio) { stage.append(h('button', { class: 'btn small', 'data-act': 'say', type: 'button', onclick: () => play(x.audio) }, '🔊 もう いちど')); play(x.audio); }
        opts.className = 'twopts' + (x.pics ? ' pics' : '');
        opts.replaceChildren(...x.opts.map((o, i) => {
          const b = h('button', { class: 'btn', type: 'button', 'data-opt': o, onclick: () => pick(i) });
          if (x.pics) b.append(h('img', { src: x.pics[i], alt: '' })); else if (x.labels) b.innerHTML = rubyHtml(x.labels[i]); else b.textContent = o;
          return b;
        }));
      }
      function pick(i) {
        const x = qs[idx], ok = x.opts[i] === x.ans;
        if (ok) right++;
        opts.querySelectorAll('button').forEach((b, j) => { b.disabled = true; if (x.opts[j] === x.ans) b.classList.add('ok'); else if (j === i) b.classList.add('ng'); });
        const msg = h('p', { class: 'body' }); msg.innerHTML = (ok ? '⭕ せいかい！ ' : '❌ ざんねん。') + rubyHtml(x.explain || '');
        ans.hidden = false;
        ans.replaceChildren(msg, h('button', { class: 'btn go', 'data-act': 'next', type: 'button', onclick: next }, idx === 2 ? 'けっかを みる' : 'つぎへ'));
        ans.querySelector('[data-act=next]').focus();
      }
      async function next() {
        idx++;
        if (idx < 3) return render();
        if (player) player.pause();
        const all = right === 3;
        rec.streak = rec.day === yest ? (rec.streak || 0) + 1 : rec.day === today ? rec.streak || 1 : 1;
        if (rec.day !== today) rec.total = (rec.total || 0) + 1;
        rec.day = today; rec.lastOk = all;
        await store.set(key, rec);
        if (all && ctx.grantTicket) await ctx.grantTicket(1);
        stage.replaceChildren(); opts.replaceChildren(); head.textContent = '';
        q.textContent = `${right} / 3もん せいかい！`;
        ans.hidden = false;
        ans.replaceChildren(h('p', { class: 'body' }, all ? '🎫 あそびけんを 1まい もらったよ。' : 'ぜんぶ せいかいで あそびけんが もらえるよ。また あした！'),
          h('p', { class: 'twstreak' }, `🔥 つづけた 日：${rec.streak}日`),
          h('div', { class: 'row' }, h('button', { class: 'btn go', type: 'button', onclick: ctx.closeModal }, 'とじる')));
      }
      m._test = { qs, pick, get idx() { return idx; } };
      render();
    });
  }
  menu();
}
