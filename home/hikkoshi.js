// ハテナリア ホーム：📦 理科クエストの ひっこしコードを うけとる（0.60.0・ひっこしコード仕様書 v1.1）
// 先生が えらんだ クラスだけ・期間中だけ ⚙ に 出る（cls.settings.hikkoshi）。期間が おわったら この ファイルごと はずせる。
// 1つの コード＝1さつの 冒険の書。冒険の書の「うけとりID」で、とちゅうで 切れても 同じ コードで 再開できる。
import { readHikkoshiCode, calcHikkoshiBonus } from '../common/hikkoshi-code.js?v=0.70.10';
export const HIKKOSHI_VERSION = '0.60.0';
export const HK_BADGE = { appId: 'hikkoshi', subject: 'rika', id: 'rq-hikkoshi', name: '理科クエスト ひっこし きねん', img: '', kind: 'badge' };
const ERR = {
  empty: 'コードを いれてね。',
  not_hikkoshi: 'これは ひっこしコードじゃ ないよ。RM1 から はじまる コードを いれてね。\n（HQ から はじまる コードは、りかの しまの あんないじょで つかってね）',
  length: 'コードの ながさが ちがうよ。もう いちど たしかめてね。',
  char: 'つかえない もじが あるよ（0・O・1・I は つかわないよ）。',
  check: 'コードが ちがうみたい。もう いちど たしかめてね。',
  version: 'この コードは つかえないよ。せんせいに しらせてね。',
  range: 'この コードは つかえないよ。せんせいに しらせてね。',
};
const KEY = (bookId) => `${bookId}/hikkoshi`;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** ⚙ に 出すか：クラスの せってい（先生が えらんだ クラス）と 期間 */
export function hikkoshiShown(cls) { const s = cls && !cls.invalid ? cls.settings || {} : {}; return !!s.hikkoshi && (!s.hikkoshiEnd || today() <= s.hikkoshiEnd); }
function newClaimId() { try { if (crypto.randomUUID) return crypto.randomUUID(); } catch { /* したへ */ } const a = new Uint8Array(16); crypto.getRandomValues(a); return [...a].map((x) => x.toString(16).padStart(2, '0')).join(''); }

/** ctx：{ h, openModal, closeModal, store, bookId, classroom, cls, addWallet(fn), renderHud(), giveBadge(item) } */
export async function openHikkoshi(ctx) {
  const { h, openModal, closeModal, store, bookId } = ctx;
  const st = (await store.get(KEY(bookId))) || {};
  openModal((m) => {
    m.className = 'modal build hk';
    m.append(h('h2', {}, '📦 りかクエストの ひっこし'));
    if (st.done) {
      m.append(h('p', { class: 'body' }, `ひっこし ボーナスは もう うけとったよ。\n🪙${st.done.coin}　りかの そざい ${st.done.material}こ　🏅 きねんバッジ`),
        h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', 'data-default': '', onclick: closeModal }, 'とじる')));
      return;
    }
    if (st.pending) {
      m.append(h('p', { class: 'body' }, `まえに いれた コードの うけとりが とちゅうだよ。\n${st.pending.code}\nつづきから うけとってね。`),
        h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'あとで'),
          h('button', { class: 'btn go', 'data-act': 'hkresume', 'data-default': '', onclick: () => receive(ctx, st.pending.code) }, '📦 つづきから うけとる')));
      return;
    }
    const inp = h('input', { class: 'hk-input', type: 'text', maxlength: '40', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'RM1-XXXXX-XXXXX-XXXXX-XXXX', 'aria-label': 'ひっこしコード' });
    const msg = h('p', { class: 'hk-msg', role: 'status' });
    const ok = () => {
      const r = readHikkoshiCode(inp.value);
      if (!r.ok) { msg.textContent = ERR[r.error] || ERR.check; return; }
      confirm(ctx, inp.value, r);
    };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ok(); } });
    m.append(h('p', { class: 'body' }, 'りかクエストで あそんだ ぶんの ひっこし ボーナスを うけとれるよ。\nりかクエストの ひっこしコードを いれてね（1かい だけ）。'), inp, msg,
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'close', onclick: closeModal }, 'やめる'), h('button', { class: 'btn go', 'data-act': 'hknext', onclick: ok }, 'つぎへ')));
    requestAnimationFrame(() => inp.focus());
  });
}

function confirm(ctx, code, r) {
  const { h, openModal, closeModal } = ctx;
  const b = calcHikkoshiBonus(r.values), v = r.values;
  openModal((m) => {
    m.className = 'modal build hk';
    m.append(h('h2', {}, '📦 この コードで うけとる？'),
      h('div', { class: 'hk-vals' },
        h('span', {}, `クリアした くかく ${v.clearedSections}`), h('span', {}, `こたえた かず ${v.answerCount}${r.saturated.includes('answerCount') ? ' いじょう' : ''}`),
        h('span', {}, `たおした ボス ${v.bossClears}`), h('span', {}, `あそびの かち ${v.minigameWins}${r.saturated.includes('minigameWins') ? ' いじょう' : ''}`)),
      h('p', { class: 'hk-bonus' }, `🪙${b.coin}　りかの そざい ${b.material}こ　🏅 きねんバッジ`),
      h('p', { class: 'body small' }, 'うけとれるのは この ぼうけんの しょで 1かい だけ だよ。'),
      h('div', { class: 'row end' }, h('button', { class: 'btn', 'data-act': 'back', onclick: () => openHikkoshi(ctx) }, 'もどる'),
        h('button', { class: 'btn go', 'data-act': 'hkget', 'data-default': '', onclick: () => receive(ctx, code) }, '📦 うけとる')));
  });
}

/** うけとる（とちゅうから でも 同じ ながれ） */
async function receive(ctx, code) {
  const { store, bookId, classroom, cls } = ctx;
  const r = readHikkoshiCode(code); if (!r.ok) return openHikkoshi(ctx);
  const say = (t, b) => ctx.message(t, b);
  // 1. 冒険の書に「とちゅう」の しるし（うけとりIDも ここで きめる）
  let st = await store.update(KEY(bookId), (x) => {
    x = { ...(x || {}) };
    if (x.done) return x;
    if (!x.claimId) x.claimId = newClaimId();
    if (!x.pending) x.pending = { key: r.key, code: String(code).toUpperCase().trim(), at: new Date().toISOString() };
    return x;
  }, { fallback: {} });
  if (st.done) return say('📦 ひっこし', 'ひっこし ボーナスは もう うけとったよ。');
  if (st.pending.key !== r.key) return say('📦 ひっこし', 'まえに いれた コードの うけとりが とちゅうだよ。まえの コードの つづきから うけとってね。');
  // 2. クラスの シートで 1回だけを たしかめる
  if (cls && !cls.invalid && cls.url) {
    const res = await classroom.hikkoshi(bookId, 'claim', r.key, st.claimId);
    if (res === 'offline' || !res) return say('📦 ひっこし', 'いまは つながらないよ。あとで もう いちど ためしてね。\n（つぎは「つづきから うけとる」で はじめられるよ）');
    if (!res.ok) {
      if (res.code === 'used') { await store.update(KEY(bookId), (x) => { x = { ...(x || {}) }; delete x.pending; return x; }, { fallback: {} }); return say('📦 ひっこし', 'この コードは もう つかわれて いるよ。\nじぶんの コードか たしかめてね。わからない ときは せんせいに しらせてね。'); }
      if (res.code === 'off') return say('📦 ひっこし', 'いまは ひっこしコードを うけとれないよ。せんせいに きいてね。');
      return say('📦 ひっこし', 'うまく うけとれなかったよ。せんせいに しらせてね。');
    }
  }
  // 3. ボーナス（さいふの しるしで 2かいは たさない）
  const b = calcHikkoshiBonus(r.values);
  await ctx.addWallet((w) => { if (w.hikkoshiKey === r.key) return; w.hikkoshiKey = r.key; w.coin = (w.coin || 0) + b.coin; w.materials.rika = (w.materials.rika || 0) + b.material; });
  await ctx.giveBadge({ ...HK_BADGE });
  await store.update(KEY(bookId), (x) => { x = { ...(x || {}) }; x.done = { key: r.key, coin: b.coin, material: b.material, at: new Date().toISOString() }; delete x.pending; return x; }, { fallback: {} });
  ctx.renderHud();
  await reportDone(ctx);
  say('📦 ひっこし ボーナス！', `りかクエストから ようこそ！\n🪙${b.coin}　りかの そざい ${b.material}こ もらったよ。\nかざりだなに「${HK_BADGE.name}」バッジが ならんだよ。`);
}

/** シートに「うけとりずみ」を しらせる（しっぱい しても ボーナスは そのまま。ホームを ひらいた ときに また おくる） */
export async function reportDone(ctx) {
  const { store, bookId, classroom, cls } = ctx;
  const st = await store.get(KEY(bookId));
  if (!st || !st.done || st.reported || !cls || cls.invalid || !cls.url || cls.teacher) return;
  const res = await classroom.hikkoshi(bookId, 'done', st.done.key, st.claimId, { coin: st.done.coin, material: st.done.material });
  if (res && res !== 'offline' && res.ok) await store.update(KEY(bookId), (x) => ({ ...(x || {}), reported: true }), { fallback: {} });
}
