// ハテナリア ホーム：🌙 つきの かたち（プラネタリウムの 中。0.41.0）
// 理科クエストの「月面ライト研究所」の あそび方（たいよう・ちきゅう・つきの いち → ちきゅうから みた かたちを 8こから えらぶ）を もとに つくりなおした もの。
// 4年「月の 形と 動き」・6年「月と 太陽」。日本（北半球）から 見た 形。たいようは 右。つきは 北から 見て 反時計回りに まわる
export const MOON_VERSION = '0.41.0';
const REWARD = { first: 10, again: 2, pass: 5 };
// いちは 0（たいようの がわ）から 45度ずつ 反時計回り。かたちの 名前と、ちきゅうから 見える ときの せつめい
export const PHASES = [
  { n: 'しんげつ', why: 'つきが たいようと おなじ ほうこうに ある。ひかって いる はんぶんが ちきゅうの はんたいを むくので、ほとんど みえない。' },
  { n: 'みかづき', why: 'みぎが ほそく ひかる。ゆうがた、にしの そらの ひくい ところに みえる。' },
  { n: 'じょうげんの つき（はんげつ）', why: 'みぎ はんぶんが ひかる。ゆうがた、みなみの そらに みえる。' },
  { n: 'まんげつに ちかい つき', why: 'みぎが おおきく ひかる。ゆうがた、ひがしから みなみの そらに みえる。' },
  { n: 'まんげつ', why: 'ちきゅうを はさんで たいようの はんたいに ある。ひかって いる はんぶんが ぜんぶ みえる。ゆうがた ひがしから のぼり、よなかに みなみの そらに くる。' },
  { n: 'かけて いく つき', why: 'ひだりが おおきく ひかる。よる おそく のぼって くる。' },
  { n: 'かげんの つき（はんげつ）', why: 'ひだり はんぶんが ひかる。よなかに のぼり、あさ みなみの そらに みえる。' },
  { n: 'あけがたの ほそい つき', why: 'ひだりが ほそく ひかる。あけがた、ひがしの そらの ひくい ところに みえる。' },
];
const LIGHT = '#fff3b0', DARK = '#3b4256';

/** ちきゅうから 見た つきの かたち（i：0〜7）を (x,y) に 半径 r で かく */
export function drawPhase(g, x, y, r, i) {
  const th = (i * Math.PI) / 4, c = Math.cos(th); // c=1 しんげつ、-1 まんげつ
  const waning = i > 4;
  g.save();
  g.fillStyle = DARK; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  if (i !== 0) {
    g.fillStyle = LIGHT;
    if (i === 4) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    else {
      // ひかる がわの はんえん（みちて いく：みぎ、かけて いく：ひだり）
      g.beginPath(); g.arc(x, y, r, -Math.PI / 2, Math.PI / 2, waning); g.closePath(); g.fill();
      // さかいめの だえん：ほそい ときは くらく けずる、ふとい ときは あかるく たす
      const rx = r * Math.abs(c);
      g.fillStyle = c > 0 ? DARK : LIGHT;
      g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), r, 0, 0, Math.PI * 2); g.fill();
    }
  }
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  g.restore();
}
function phaseCanvas(h, i, size) {
  const dpr = Math.min(2, devicePixelRatio || 1), cv = h('canvas', { class: 'mphase', width: String(size * dpr), height: String(size * dpr), style: `width:${size}px;height:${size}px` });
  const g = cv.getContext('2d'); g.scale(dpr, dpr); drawPhase(g, size / 2, size / 2, size / 2 - 3, i); return cv;
}
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** ctx：{ h, openModal, store, bookId, addCoin, back } */
export async function openMoon(ctx) {
  const { h, openModal, store, bookId } = ctx;
  const key = `${bookId}/moon`;
  const rec = (await store.get(key)) || { best: 0, clears: 0 };
  const rounds = shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
  let idx = 0, right = 0;
  openModal((m) => {
    m.className = 'modal sky moon';
    const cv = h('canvas', { class: 'morbit', 'aria-label': 'たいよう・ちきゅう・つきの いち' });
    const q = h('p', { class: 'mq' }), head = h('p', { class: 'mhud' });
    const choices = h('div', { class: 'mchoices' }), ans = h('div', { class: 'mans', hidden: '' });
    m.append(h('h2', {}, '🌙 つきの かたち'),
      h('p', { class: 'body small' }, 'つきは じぶんでは ひからない。たいようの ひかりが あたって いる はんぶんが ひかって みえるよ。'),
      head, h('div', { class: 'mlab' }, h('div', { class: 'moonwrap' }, cv), h('div', { class: 'mside' }, q, choices, ans)),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', onclick: () => ctx.back() }, 'もどる')));
    const g = cv.getContext('2d');
    let W = 0;
    function drawOrbit(pos, show) {
      const dpr = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect(); W = r.width; if (!W) return;
      cv.width = W * dpr; cv.height = W * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const C = W / 2, R = W * 0.33, mr = W * 0.045;
      g.fillStyle = '#0d1430'; g.fillRect(0, 0, W, W);
      // たいようの ひかり（みぎから）
      g.strokeStyle = 'rgba(255,214,102,.35)'; g.lineWidth = 2;
      for (let k = -3; k <= 3; k++) { const y = C + k * W * 0.12; g.beginPath(); g.moveTo(W - 4, y); g.lineTo(W * 0.80, y); g.stroke(); g.beginPath(); g.moveTo(W * 0.80, y); g.lineTo(W * 0.80 + 8, y - 5); g.moveTo(W * 0.80, y); g.lineTo(W * 0.80 + 8, y + 5); g.stroke(); }
      g.fillStyle = '#ffd666'; g.font = `bold ${Math.round(W * 0.04)}px sans-serif`; g.textAlign = 'right'; g.fillText('たいようの ひかり →', W - 6, W * 0.06);
      // きどう
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.setLineDash([4, 6]); g.beginPath(); g.arc(C, C, R, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      // ちきゅう（ひるの がわは みぎ）
      const er = W * 0.07;
      g.fillStyle = '#2f6fb5'; g.beginPath(); g.arc(C, C, er, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(C, C, er, Math.PI / 2, -Math.PI / 2); g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `bold ${Math.round(W * 0.035)}px sans-serif`; g.fillText('ちきゅう', C, C + er + W * 0.045);
      // つき 8この いち（たいように むいた みぎ はんぶんが ひかる）
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4, x = C + R * Math.cos(a), y = C - R * Math.sin(a), on = i === pos;
        g.globalAlpha = on ? 1 : 0.28;
        g.fillStyle = DARK; g.beginPath(); g.arc(x, y, mr * (on ? 1.35 : 1), 0, Math.PI * 2); g.fill();
        g.fillStyle = LIGHT; g.beginPath(); g.arc(x, y, mr * (on ? 1.35 : 1), -Math.PI / 2, Math.PI / 2); g.closePath(); g.fill();
        g.globalAlpha = 1;
        if (on) { g.strokeStyle = '#ff7a59'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, mr * 1.35 + 5, 0, Math.PI * 2); g.stroke(); }
        if (on && show) { g.strokeStyle = 'rgba(255,122,89,.8)'; g.setLineDash([3, 4]); g.lineWidth = 2; g.beginPath(); g.moveTo(C, C); g.lineTo(x, y); g.stroke(); g.setLineDash([]); }
      }
      g.fillStyle = 'rgba(255,255,255,.7)'; g.font = `${Math.round(W * 0.032)}px sans-serif`; g.textAlign = 'left'; g.fillText('↺ つきが まわる むき', 8, W - 10);
    }
    function render() {
      const pos = rounds[idx];
      head.textContent = `${idx + 1} / 8もん・せいかい ${right}`;
      q.textContent = 'この いちの つきは、ちきゅうから みると どんな かたちに みえる？';
      ans.hidden = true; ans.replaceChildren();
      choices.replaceChildren(...PHASES.map((p, i) => h('button', { class: 'mchoice', type: 'button', 'data-phase': String(i), onclick: () => pick(i) }, phaseCanvas(h, i, 54), h('small', {}, p.n))));
      requestAnimationFrame(() => drawOrbit(pos, false));
    }
    function pick(i) {
      const pos = rounds[idx], ok = i === pos;
      if (ok) right++;
      choices.querySelectorAll('button').forEach((b) => { b.disabled = true; const k = Number(b.dataset.phase); if (k === pos) b.classList.add('ok'); else if (k === i) b.classList.add('ng'); });
      drawOrbit(pos, true);
      head.textContent = `${idx + 1} / 8もん・せいかい ${right}`;
      ans.hidden = false;
      ans.append(h('div', { class: 'mres ' + (ok ? 'ok' : 'ng') }, phaseCanvas(h, pos, 72), h('div', {}, h('b', {}, (ok ? '⭕ せいかい！ ' : '❌ ざんねん。こたえは ') + PHASES[pos].n), h('p', {}, PHASES[pos].why))),
        h('button', { class: 'btn go', 'data-act': 'next', 'data-default': '', type: 'button', onclick: next }, idx === 7 ? 'けっかを みる' : 'つぎへ'));
      ans.querySelector('[data-act=next]').focus();
    }
    async function next() {
      idx++;
      if (idx < 8) return render();
      const pass = right >= REWARD.pass, first = pass && !rec.clears;
      rec.best = Math.max(rec.best || 0, right); if (pass) rec.clears = (rec.clears || 0) + 1;
      await store.set(key, rec);
      const coin = pass ? (first ? REWARD.first : REWARD.again) : 0;
      if (coin && ctx.addCoin) await ctx.addCoin(coin);
      head.textContent = '';
      cv.parentElement.hidden = true;
      q.textContent = `${right} / 8もん せいかい！` + (right === 8 ? ' ぜんぶ できたね！' : '');
      choices.className = 'mdone';
      choices.replaceChildren(h('p', { class: 'body' }, pass ? `🪙${coin} もらったよ。` : '5もん いじょう せいかいで コインが もらえるよ。'),
        h('p', { class: 'body small' }, `いちばん よい きろく：${rec.best} / 8`),
        h('div', { class: 'mrow' }, ...PHASES.map((p, i) => h('div', { class: 'mmini' }, phaseCanvas(h, i, 40), h('small', {}, p.n.replace(/（.*）/, ''))))));
      ans.hidden = false; ans.replaceChildren(h('button', { class: 'btn go', 'data-act': 'again', type: 'button', onclick: () => openMoon(ctx) }, 'もう いちど'));
    }
    m._test = { rounds, pick, get idx() { return idx; } };
    render();
  });
}
