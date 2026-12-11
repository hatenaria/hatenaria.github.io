// 学習アイランド 共通部品：島とアプリをつなぐ本体（island-api.js）
// 各アプリは直接これを読み込まず、つなぎ口（island-link.js の中身）から読み込む。
// つなぎ口がこのファイルを読み込めたら「連携モード」になる。

import * as store from './store.js?v=0.70.10';
import * as classroom from './classroom.js?v=0.70.10';
import * as books from './books.js?v=0.70.10';
import { readHatenariaCode, dayIndex } from './hatenaria-code.js?v=0.70.10';
import { installFitText } from './fit-text.js?v=0.70.10';

export const COMMON_VERSION = '0.4.14'; // 0.4.14：saveState は 古い 画面から 新しい 記録を 上書きしない（gameRev。ホーム 0.70.6）。0.4.13： 0.4.13：nowUnit・unitMarks・textbook・tbOf（先生が えらんだ いまの 単元と おすすめ、教科書の 単元の じゅんと 名前。ホーム 0.67.0・GAS 2.38.0）。0.4.12： // 0.4.12：1日に つかえる 時間（playtime.js。ホーム 0.66.0）
/** 島から ふやせる めずらしい 素材（ホームの こうかんじょで つかう） */
export const RARE_MATERIALS = { 'fushigi-kakera': 'ふしぎの かけら', 'gacha-ticket': 'ガチャけん' };
const RARE_DAILY = { 'gacha-ticket': 3 }; // 1日の 上限が ちがう もの（ガチャけんは 島の たからばこから 1日 3まい）
const RARE_DAILY_MAX = 5;
export const HOME_URL = new URL('../index.html', import.meta.url).href;

const SESSIONS_MAX = 200; // 1件ごとの詳細を残す数（仕様書2-7）
const OUTBOX_MAX = 500;
const REWARD_MAX = 20;    // 1回で渡せるコインの上限（まちがった値で増えすぎないように）

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * 冒険の書が選ばれていないときの案内（仕様書3-5：冒険の書はホームだけで作る・選ぶ）。
 * 島の画面全体をおおい、ホームへ戻るボタンだけを出す。
 */
function guideToHome() {
  if (document.querySelector('[data-island="need-book"]')) return;
  const wrap = document.createElement('div');
  wrap.setAttribute('data-island', 'need-book');
  wrap.setAttribute('role', 'dialog');
  wrap.style.cssText = 'position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;'
    + 'background:rgba(40,60,80,.55);font-family:"Hiragino Maru Gothic ProN","BIZ UDPGothic","Meiryo",sans-serif';
  const box = document.createElement('div');
  box.style.cssText = 'background:#fffaf0;border-radius:24px;padding:32px 36px;max-width:520px;margin:16px;text-align:left;'
    + 'box-shadow:0 8px 0 rgba(0,0,0,.15);color:#3a3226;line-height:1.8;word-break:keep-all;overflow-wrap:anywhere';
  const p = document.createElement('p');
  p.style.cssText = 'font-size:22px;margin:0 0 20px';
  p.textContent = 'ホームアイランドで ぼうけんの しょを えらんでから、この しまに きてね。';
  const a = document.createElement('a');
  a.href = HOME_URL;
  a.textContent = '🏝 ホームアイランドへ';
  a.style.cssText = 'display:inline-flex;align-items:center;min-height:64px;padding:0 24px;border-radius:16px;background:#ffd66b;'
    + 'color:#3a3226;font-size:22px;font-weight:bold;text-decoration:none;box-shadow:0 4px 0 #d9a93a;touch-action:manipulation;'
    + 'outline:5px solid #3b82f6;outline-offset:4px';
  box.append(p, a); wrap.append(box); document.body.append(wrap);
  a.focus({ preventScroll: true });
  // Enter・スペースでも ホームへ（2-8）
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); location.href = HOME_URL; }
  }, true);
}

/**
 * アプリを島につなぐ。冒険の書が選ばれていなければ、ホームへ案内する（島では選ばない）。
 * @param {{appId:string, subject:string, version?:string}} opt  appId 例 'keisan-1min'、subject 例 'math'、version 島の版（🐞 の 知らせに のる。0.4.0）
 * @returns 連携用の命令のまとまり。冒険の書がなくホームへ案内した場合は null
 */
// 0.4.13：島の 単元 id と 先生の 単元（はじめの 部分）が 同じ 単元か（こまかい id・あらい id の どちらでも）
const sameUnit = (id, p) => !!id && !!p && (id === p || id.startsWith(p + '.') || id.startsWith(p + '#') || p.startsWith(id + '.'));
// 0.4.13：地図の 印の ことば（島は この ことばを そのまま 出す。かな だけ）
export const MARK_TEXT = Object.freeze({ now: '📍 いま ならって いるよ', nowRec: '📍 いま ならって いるよ', review: '⭐ おすすめ：ふくしゅう', next: '⭐ おすすめ：つぎは ここ' });

export async function connect({ appId, subject, version = '' }) {
  if (!/^[a-z0-9-]+$/.test(appId || '')) throw new Error('appId は 半角英小文字・数字・ハイフンで');
  if (!/^[a-z]+$/.test(subject || '')) throw new Error('subject は 半角英小文字で（例 math, rika, kokugo, shakai, eigo）');

  store.requestPersist(); // 待たなくてよい

  const book = await books.getCurrent();
  if (!book) { guideToHome(); return null; }

  const p = book.id;
  staleKey = `${p}/gameRev/${appId}`; // 0.4.14
  const profile = await store.get(`${p}/profile`, {});
  const cls = await store.get(`${p}/class`);
  const settings = await store.get(`${p}/settings`, {});
  // 0.4.12：1日に つかえる 時間（先生の 設定。島でも ホームと 合わせて 数える）
  import('./playtime.js?v=0.70.10').then((m) => m.startGuard({ bookId: p, cls })).catch(() => {});
  // 学校モード：クラスに入っている（先生の設定で単元が開く）／家庭モード：自習（全単元が開く）
  const mode = cls && cls.code ? 'school' : 'home';
  // 学年：クラスに入っていれば先生のクラス設定の学年、なければ冒険の書を作るときに選んだ学年
  const grade = (mode === 'school' && cls.settings && Number(cls.settings.grade)) || Number(profile.grade) || null;

  // report：問題の よこに「🐞 ほうこく」を 出して よいか（0.4.0・14-11）。先生の 冒険の書は いつも。子どもは 先生が「みんな」に したとき
  const features = {
    report: mode === 'school' && !cls.invalid && (cls.teacher === true || !!(cls.settings && cls.settings.report === true)),
    codes: mode === 'school' && !!(cls.settings && (cls.settings.codes ? cls.settings.codes[subject] === true : subject === 'rika' && cls.settings.rqLink === true)),
  };
  /**
   * 🐞 問題が おかしい ことを 先生に 知らせる（0.4.0・共通仕様書 14-11）。features.report が false なら 何もしない。
   * info：{ no:'こ1-024', id, kind, where:'text'|'answer'|'pic'|'voice'|'other', note?:ひとこと, answer?:子どもの 答え（文字）, version?:島の版 }
   * 教科・アプリ・日時は ここで つける。とどかなければ 箱（bugbox）に のこり、ホームを ひらいたときに また 送る
   */
  async function report(info = {}) {
    if (!features.report) return null;
    const s = (v, n) => String(v == null ? '' : v).slice(0, n);
    const entry = { at: new Date().toISOString(), subject, appId, version: s(info.version || version, 16), no: s(info.no, 24), id: s(info.id, 60), kind: s(info.kind, 12), where: s(info.where || 'other', 12), note: s(info.note, 200), answer: s(info.answer, 200) };
    await store.update(`${p}/bugbox`, (box) => [...(box || []), entry].slice(-50), { fallback: [] });
    classroom.flushBugs(p);
    return entry;
  }

  return {
    version: COMMON_VERSION,
    homeUrl: HOME_URL,
    /** 0.4.9：ききゅうはまから ホームや ほかの 島へ じかに とぶ 行き先の 画面を 出す（島の ききゅうはまを しらべた ときに よぶ）。
     *  行き先を えらぶと ページが かわる。「やめる」なら そのまま もどる（Promise が おわる） */
    /** 0.4.9：小窓の 中を ↑↓←→ で えらび、Esc・Backspace で もどる（common/keynav.js）。かえす 関数で とめる */
    async keyNav(root, opts) { const { installKeyNav } = await import('./keynav.js?v=0.70.10'); return installKeyNav(root, opts); },
    async openBalloon() {
      const { openBalloonMenu } = await import('./balloon-menu.js?v=0.70.10');
      const c = await store.get(`${p}/class`);
      return openBalloonMenu({ subject, cls: c && c.code ? c : null, grade, homeUrl: HOME_URL,
        refresh: c && c.code && !c.invalid ? () => classroom.refresh(p, { force: true }) : null });
    },
    book,
    profile,
    mode,
    grade,
    settings,
    // ふりがな（仕様書2-5）：true なら 習った漢字にも ふりがなを付ける。習っていない漢字（学年より上）は いつも付ける
    furigana: settings.furigana !== false,
    // 0.3.7：島が 出して よい ものの しるし（共通仕様書 14-9）。
    // codes：あんないじょの ハテナリアコードの 入力欄。ふだんは 出さない。先生が クラスの 設定で ゆるした 教科だけ true
    //   （いまは 理科だけ。先生用ページ「理科クエストの ハテナリアコードを 使えるように する」＝ settings.rqLink）
    features,
    // 0.4.11：クラスの 設定（先生用ページ）。読むだけ。クラスに 入って いない・ひとりで あそぶ ときは {}。
    //   例：classSettings.eigoTobira（えいごの しま「中学への とびら」を 3・4年にも）。古い 先生用コードでは ない 値も ある
    classSettings: Object.freeze(mode === 'school' && cls && !cls.invalid ? { ...(cls.settings || {}) } : {}),
    volatile: store.isVolatile,
    // 0.4.13：先生が えらんだ「いま 学習している 単元」（この 島の 教科。単元IDの はじめの 部分）。きめて いなければ null（共通仕様書 14-21）
    //   教科書の 1単元が 島の いくつかの 単元に あたる ときは、カンマで つないだ 文字（'math.g3.A.kake,math.g3.A.kake2'）
    nowUnit: (mode === 'school' && cls && !cls.invalid && cls.settings && cls.settings.nowUnit && cls.settings.nowUnit[subject]) || null,
    // 0.4.13：先生が えらんだ 教科書と、その クラスの 学年の 単元（教科書の じゅん）。対応表が まだ ない ときは null
    //   { name: '東京書籍', units: [{ no: '3', name: '教科書の 単元名', ids: ['島の 単元ID', …] }] }
    textbook: (() => {
      const st = mode === 'school' && cls && !cls.invalid ? (cls.settings || {}) : {};
      const units = st.tbUnits && Array.isArray(st.tbUnits[subject]) ? st.tbUnits[subject] : null;
      return units && units.length ? Object.freeze({ name: (st.textbookOf || {})[subject] || '', units: units.map((u) => Object.freeze({ no: String(u.no), name: String(u.name), ids: (u.ids || []).map(String) })) }) : null;
    })(),
    /** 0.4.13：島の 単元 id が 教科書の どの 単元か（看板に「📘3 かけ算」などと 出す ため）。{ no, name, index } か null */
    tbOf(id) {
      const tb = this.textbook; if (!tb) return null; id = String(id || '');
      for (let i = 0; i < tb.units.length; i++) { const u = tb.units[i]; if (u.ids.some((x) => sameUnit(id, x))) return { no: u.no, name: u.name, index: i }; }
      return null;
    },
    /**
     * 0.4.13：地図に 出す 印を きめる（全島 同じ きまり。共通仕様書 14-21）。
     * units：いま 地図に 出して いる 単元を、教科書（島）の じゅんに [{ id, done }]。done＝その 単元の コースが ぜんぶ ☆。
     * かえす もの：{ now: 単元id|null, nowAll: いまの 単元に あたる 島の 単元id の 配列, rec: { id, why: 'now'|'review'|'next' }|null, text }
     * 教科書の 対応表（Island.textbook）が ある ときは、教科書の じゅんで きめる。
     *   ① いまの 単元が まだ → rec＝いまの 単元（why 'now'。印は 1つに まとめて よい）
     *   ② いまより 前に まだの 単元 → いちばん 前の もの（'review'＝ふくしゅう）
     *   ③ いまの 次で まだの 単元 → いちばん 近い もの（'next'）
     *   先生が いまの 単元を きめて いない・この 地図に いまの 単元が ない ときは now も rec も null（何も 出さない）。
     */
    unitMarks(units) {
      const nu = this.nowUnit; const none = { now: null, rec: null, text: MARK_TEXT };
      if (!nu || !Array.isArray(units) || !units.length) return none;
      // 教科書の 対応表が ある ときは、教科書の じゅんに ならべて から きめる（表に ない 単元は うしろ。もとの じゅんは かえない）
      if (this.textbook) { const pos = (u) => { const t = this.tbOf(u && u.id); return t ? t.index : 1e6; }; units = units.map((u, k) => [u, k]).sort((a, b) => (pos(a[0]) - pos(b[0])) || (a[1] - b[1])).map((x) => x[0]); }
      const nus = String(nu).split(',');
      const hit = (id) => nus.some((n) => sameUnit(String(id || ''), n));
      // いまの 単元に あたる 島の 単元は 1つとは かぎらない（教科書の 1単元が 島の いくつかに 分かれる とき）
      const idx = units.map((u, k) => (u && hit(u.id) ? k : -1)).filter((k) => k >= 0);
      if (!idx.length) return none;
      const first = idx[0], last = idx[idx.length - 1], now = units[first].id;
      let rec = null;
      const left = idx.map((k) => units[k]).find((u) => !u.done);
      if (left) rec = { id: left.id, why: 'now' };
      else { const b = units.slice(0, first).find((u) => u && !u.done); if (b) rec = { id: b.id, why: 'review' }; else { const a = units.slice(last + 1).find((u) => u && !u.done); if (a) rec = { id: a.id, why: 'next' }; } }
      return { now, nowAll: idx.map((k) => units[k].id), rec, text: MARK_TEXT };
    },

    /**
     * 学習のひと区切りごとに呼ぶ。取り組んだ量（amount）に応じて
     * 共通コインと、この教科の素材を渡す。正答率では差をつけない（仕様書2-7）。
     * 素材は 5問で 1こ、その日はじめての教科なら ＋2こ（2026-11-20 に 2倍から かえた）。
     */
    async reward(amount = 1) {
      const n = Math.max(0, Math.min(REWARD_MAX, Math.floor(Number(amount) || 0)));
      let granted = null;
      await store.update(`${p}/wallet`, (w) => {
        w = w || { coin: 0, materials: {}, firstOfDay: {} };
        w.materials = w.materials || {};
        w.firstOfDay = w.firstOfDay || {};
        const first = n > 0 && w.firstOfDay[subject] !== today();
        const material = Math.floor(n / 5) + (first ? 2 : 0); // v0.3.5：5問で 1こ、その日 はじめての 教科は ＋2（建物 3〜5こと つりあう）
        w.coin = (w.coin || 0) + n;
        w.materials[subject] = (w.materials[subject] || 0) + material;
        if (n > 0) w.firstOfDay[subject] = today();
        granted = { coin: n, material, subject, bonus: first };
        return w;
      }, { fallback: null });
      return granted;
    },

    /** いまの持ち物（コインと素材） */
    async wallet() {
      return store.get(`${p}/wallet`, { coin: 0, materials: {}, firstOfDay: {} });
    },

    /**
     * 学習のひと区切りの要約を残す。クラスに入っていれば、先生へ送る箱（outbox）にも入れる。
     * summary の例：{ minutes: 5, skills: [{id:'math.g1.A.compose10', self:4, hint:1, review:0}] }
     */
    async record(summary = {}) {
      const entry = { at: new Date().toISOString(), appId, subject, ...summary };
      await store.update(`${p}/learning/${appId}`, (L) => {
        L = L || { sessions: [] };
        L.sessions = [...(L.sessions || []), entry].slice(-SESSIONS_MAX);
        return L;
      }, { fallback: null });
      const cls = await store.get(`${p}/class`);
      if (cls && cls.code) {
        await store.update(`${p}/outbox`, (box) => [...(box || []), entry].slice(-OUTBOX_MAX), { fallback: [] });
        classroom.flush(p); // 数秒あとに先生へ送る（送れなければ箱に残って、あとで送る）
      }
      return entry;
    },

    report,
    /** 🐞 の 画面（どこが おかしいか えらぶ）を 出して、えらんだら report する。送ったら true（0.4.0）。島は quiz-kit の opts.report に わたす */
    async askReport(info = {}) {
      if (!features.report) return false;
      const { openBugReport } = await import('./bug-report.js?v=0.70.10');
      const r = await openBugReport(info, { teacher: cls.teacher === true });
      if (!r) return false;
      await report({ ...info, ...r });
      return true;
    },

    /** 先生のクラス設定でその技能が開いているか。クラスに入っていなければ常に開いている */
    async isUnitOpen(skillId) {
      const cls = await store.get(`${p}/class`);
      const closed = cls?.settings?.closedSkills || []; // 先生のシート「たんげん」で ✓を外した技能IDの はじめの部分
      // math.g1.C.clock は clock2 を ふくまない（つぎの 文字が # か . の ときだけ）。math.g4. の ように . で おわる ものは 前方一致
      const id = String(skillId || '');
      return !closed.some((p) => { p = String(p); if (!p || !id.startsWith(p)) return false; if (id === p || /[.#]$/.test(p)) return true; const c = id.charAt(p.length); return c === '#' || c === '.'; });
    },

    /**
     * バッジ・トロフィーを ホームの「かざりだな」に 届ける（仕様書10-3）。
     * 同じ id は 何度 呼んでも 1つだけ。起動のときに 持っている物を 送りなおしてもよい。
     * @param {{id:string, name:string, img:string, kind?:'badge'|'trophy'}} item
     *   img は サイトの いちばん上からの パス（例 'math/assets/island/badge_keisan.webp'）
     * @returns {Promise<boolean>} 新しく 届いたら true
     */
    async collect(item = {}) {
      const id = String(item.id || '').slice(0, 60), name = String(item.name || '').slice(0, 30);
      if (!id || !name) return false;
      const img = String(item.img || '').replace(/^\/+/, '').slice(0, 200);
      const kind = item.kind === 'trophy' ? 'trophy' : 'badge';
      let added = false;
      await store.update(`${p}/collection`, (list) => {
        list = Array.isArray(list) ? list : [];
        const old = list.find((x) => x.appId === appId && x.id === id);
        if (old) { old.name = name; old.img = img; old.kind = kind; return list; }
        added = true;
        return [...list, { appId, subject, id, name, img, kind, at: new Date().toISOString() }].slice(-300);
      }, { fallback: [] });
      return added;
    },

    /**
     * 単元ごとの 到達（☆クリア・★定着）を ホームの「まなびの きろく」に 届ける（仕様書2-7、10-1）。
     * star：0＝まだ、1＝☆、2＝★。下がることは ない（いちど ★なら ★のまま）。
     * @param {{id:string, name:string, star:0|1|2, area?:string}} unit
     */
    async progress(unit = {}) {
      const id = String(unit.id || '').slice(0, 60), name = String(unit.name || '').slice(0, 30);
      const star = Math.max(0, Math.min(2, Math.floor(Number(unit.star) || 0)));
      if (!id || !name) return false;
      await store.update(`${p}/progress/${appId}`, (m) => {
        m = m && typeof m === 'object' ? m : {};
        const old = m[id];
        const crowns = Math.max(0, Math.min(99, Math.floor(Number(unit.crowns) || 0))); // 王冠（へらない）
        m[id] = { name, area: String(unit.area || '').slice(0, 20), star: Math.max(star, old?.star || 0), crowns: Math.max(crowns, old?.crowns || 0), subject, at: new Date().toISOString() };
        return m;
      }, { fallback: {} });
      return true;
    },

    /**
     * めずらしい 素材を ふやす（こうかんじょで つかう）。きめられた 素材だけ・1日に 1つの 素材ごと 5こまで
     *   await Island.material({ id: 'fushigi-kakera', count: 1 })  // ふしぎの あなを クリアしたとき
     * @returns {Promise<number|null>} いまの 数（ふやせなかったら null）
     */
    async material(item = {}) {
      const id = String(item.id || '');
      if (!RARE_MATERIALS[id]) return null;
      const n = Math.max(1, Math.min(5, Math.floor(Number(item.count) || 1)));
      const d = new Date(), today = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
      let ok = 0;
      await store.update(`${p}/materialLog`, (L) => {
        L = L && L.day === today ? L : { day: today, n: {} };
        ok = Math.max(0, Math.min(n, (RARE_DAILY[id] || RARE_DAILY_MAX) - (L.n[id] || 0)));
        L.n[id] = (L.n[id] || 0) + ok; return L;
      }, { fallback: null });
      if (!ok) return null;
      let total = 0;
      await store.update(`${p}/wallet`, (w) => {
        w = w && typeof w === 'object' ? w : { coin: 0, materials: {} }; w.materials = w.materials || {};
        total = w.materials[id] = (w.materials[id] || 0) + ok; return w;
      }, { fallback: { coin: 0, materials: {} } });
      return total;
    },

    /**
     * ハテナリアコード（理科クエスト など ほかの アプリの がんばり）を うけとる（v0.3.6）。
     * レベル×4 問ぶんの ごほうび（reward と おなじ ものさし）と、学習の きろく。発行から 3日・いちど つかった コードは 60日 つかえない
     * @returns {Promise<{ok:boolean, why?:'bad'|'old'|'used'|'off', level?:number, gain?:object}>}
     */
    async redeemCode(code) {
      const r = readHatenariaCode(code);
      if (!r) return { ok: false, why: 'bad' };
      const age = (dayIndex() - r.day + 4096) % 4096;
      if (age > 3) return { ok: false, why: 'old' };
      const cls = await store.get(`${p}/class`);
      if (cls?.settings?.rqLink === false) return { ok: false, why: 'off' };
      const now = dayIndex();
      const used = (await store.get(`${p}/codesUsed`)) || {};
      if (used[r.key] != null && (now - used[r.key] + 4096) % 4096 <= 60) return { ok: false, why: 'used' };
      if (cls && cls.code) {
        const res = await classroom.useCode(p, r.key);
        if (res === 'used') return { ok: false, why: 'used' };
        if (res === 'off') return { ok: false, why: 'off' };
      }
      await store.update(`${p}/codesUsed`, (u) => {
        u = u || {}; for (const [k, d] of Object.entries(u)) if ((now - d + 4096) % 4096 > 60) delete u[k];
        u[r.key] = now; return u;
      }, { fallback: {} });
      const gain = await this.reward(r.level * 4);
      await this.record({ minutes: r.level * 2, source: 'hatenaria-code', level: r.level });
      return { ok: true, level: r.level, gain };
    },

    /**
     * 地域の問題（共通 0.4.1・GAS 2.30.0）：先生が 先生用ページで つくって クラスに 出した 問題。
     *   const qs = await Island.localQuestions('shakai'); // なければ []（自習モード・クラスなし・その教科なし）
     * 1問：{ id:'ち4-012', subject, grade, unit:'shakai.g4.u07'|'local', course:'{深良|ふから}用水', type:'choice'|'multi'|'order'|'text',
     *        q, answer:文字 か 配列（order は 正しい じゅん、multi は 正解 ぜんぶ）, wrong:[…], hint, explain, draft }
     * draft:true は まだ クラスに 出して いない 問題（先生の 冒険の書にだけ くる）。島は「（じゅんびちゅう）」の 印を つけて 出す
     */
    async localQuestions(subj = subject) {
      if (mode !== 'school' || cls.invalid) return [];
      // 0.4.3：島を ひらいた ときにも 読みなおす（先生の 冒険の書は いつも、子どもは 前に 読んでから 時間が たって いれば）。8秒で あきらめて 前の ものを 出す
      try { await Promise.race([classroom.refresh(p), new Promise((r) => setTimeout(r, 8000))]); } catch { /* 前の まま */ }
      const L = await store.get(`${p}/local`);
      if (!L || L.code !== cls.code || !Array.isArray(L.questions)) return [];
      return L.questions.filter((q) => q && q.subject === subj && (cls.teacher === true || !q.draft)).map((q) => ({ ...q }));
    },

    /** 地域の問題の 受けとり ぐあい（点検用・0.4.3）：{ ver, count, at, err, errAt }。クラスに 入って いなければ null */
    async localInfo() {
      if (mode !== 'school') return null;
      const L = await store.get(`${p}/local`);
      return L ? { ver: L.ver, count: Array.isArray(L.questions) ? L.questions.length : 0, at: L.at || null, err: L.err || null, errAt: L.errAt || null } : { ver: null, count: 0, at: null, err: null, errAt: null };
    },

    /** このアプリ独自の状態（シール帳など）を冒険の書ごとに読み書きする */
    async loadState() { const d = await store.get(`${p}/game/${appId}`, undefined); stateRev = (await store.get(`${p}/gameRev/${appId}`, 0)) || 0; stateLoaded = true; return d; },
    /** 0.4.14：古い 画面（ほかの タブ・ブラウザの もどる）が 新しい 記録を 上書きしない。
     *  loadState の ときの 版（gameRev）より 新しい 版が しまって あれば 保存せずに 画面を 読みなおし、false を かえす */
    async saveState(data) {
      if (staleReloading) return false;
      let stale = false;
      await store.update(`${p}/gameRev/${appId}`, (cur) => {
        cur = Number(cur) || 0;
        if (!stateLoaded) { stateLoaded = true; stateRev = cur; } // loadState の 前の 保存は くらべない
        if (cur > stateRev) { stale = true; return cur; }
        stateRev = cur + 1; return stateRev;
      }, { fallback: 0 });
      if (stale) { reloadStale(); return false; }
      await store.set(`${p}/game/${appId}`, data); return true;
    },
  };
}

// 0.4.14：島の 記録の 版（saveState の 上書き よけ）。古い 画面が 出たら 読みなおす
let stateRev = 0, stateLoaded = false, staleReloading = false, staleKey = null;
function reloadStale() { if (staleReloading) return; staleReloading = true; location.reload(); }
if (typeof window !== 'undefined') {
  window.addEventListener('pageshow', (e) => { if (e.persisted) reloadStale(); }); // 「もどる」で 前の 画面が そのまま 出た とき
  const check = async () => { if (!staleKey || !stateLoaded || staleReloading) return; const cur = Number(await store.get(staleKey, 0)) || 0; if (cur > stateRev) reloadStale(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  window.addEventListener('focus', check);
}

installFitText(); // へんな 改行を なくす（共通 0.4.2）
