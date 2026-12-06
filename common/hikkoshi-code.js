// ひっこしコード（理科クエスト → ハテナリア）v1 ── 理科クエストと ハテナリアで 同じ ファイルを 使う
// 置いた人：ホームアイランド（2026-12-05）。依存ライブラリなし（BigInt を 使う。2020年以降の ブラウザなら 動く）
//
//   形：RM1-XXXXX-XXXXX-XXXXX-XXXX（RM1 のあとに 英数字 19文字。まぎらわしい 0 O 1 I は 使わない）
//   中身（ビット）：版4・区画8・回答14・ボス5・遊び10・発行日12・乱数20 ＝ 73ビット ＋ チェック20ビット ＝ 93ビット
//
// 理科クエスト：makeHikkoshiCode({ clearedSections, answerCount, bossClears, minigameWins })
// ハテナリア　：readHikkoshiCode(code) → { ok, values, ... } と calcHikkoshiBonus(values)

const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 32文字（5ビット）
const VERSION = 1;
const BASE_DAY = Date.UTC(2026, 0, 1);
/** 各項目の 入れられる 最大。これを こえる 値は「最大以上」と して 最大で 入れ、over に しるす（だまって 切りすてない） */
export const HIKKOSHI_MAX = { clearedSections: 180, answerCount: 16383, bossClears: 25, minigameWins: 1023 };
const BITS = [['clearedSections', 8], ['answerCount', 14], ['bossClears', 5], ['minigameWins', 10]];

function fnv20(text) { // チェック値：FNV-1a 32ビット → 20ビット。打ちまちがい・かんたんな 書きかえを 見分ける（暗号では ない）
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return (h ^ (h >>> 20)) & 0xFFFFF;
}
const checkOf = (payload) => fnv20('hatenaria-hikkoshi-v1:' + payload.toString(36));
function toChars(n, len) { let s = ''; for (let i = 0; i < len; i++) { s = ABC[Number(n % 32n)] + s; n /= 32n; } return s; }
function fromChars(s) { let n = 0n; for (const c of s) { const v = ABC.indexOf(c); if (v < 0) return null; n = n * 32n + BigInt(v); } return n; }
const dayOf = (d) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - BASE_DAY) / 86400000);

/** 4つの 値を しらべる。整数で ない・マイナス・数で ない ものが あれば error を かえす（0 に して 発行しない） */
export function checkHikkoshiValues(v) {
  const values = {}, over = [];
  for (const [k] of BITS) {
    const x = v ? v[k] : undefined;
    if (typeof x !== 'number' || !Number.isFinite(x) || !Number.isInteger(x) || x < 0) return { ok: false, error: 'bad_value', field: k };
    if (k === 'clearedSections' && x > HIKKOSHI_MAX[k]) return { ok: false, error: 'bad_value', field: k }; // 区画は 180より 多く ならない
    if (k === 'bossClears' && x > HIKKOSHI_MAX[k]) return { ok: false, error: 'bad_value', field: k };   // ボスは 25より 多く ならない
    if (x > HIKKOSHI_MAX[k]) { values[k] = HIKKOSHI_MAX[k]; over.push(k); } else values[k] = x;
  }
  return { ok: true, values, over };
}

/**
 * コードを 作る（理科クエスト）。opts.date：発行日（ふつうは 今日）、opts.nonce：0〜1048575 の 乱数（ためしの ときだけ 決めて わたす）
 * かえす もの：{ ok:true, code, values, over } または { ok:false, error, field }
 */
export function makeHikkoshiCode(v, opts = {}) {
  const c = checkHikkoshiValues(v); if (!c.ok) return c;
  if (!opts || typeof opts !== 'object' || Array.isArray(opts)) return { ok: false, error: 'bad_value', field: 'options' };
  const issuedDate = opts.date == null ? new Date() : opts.date;
  let stamp;
  try { stamp = Date.prototype.getTime.call(issuedDate); }
  catch (_) { return { ok: false, error: 'bad_date' }; }
  if (!Number.isFinite(stamp)) return { ok: false, error: 'bad_date' };
  const day = dayOf(new Date(stamp));
  if (!Number.isInteger(day) || day < 0 || day > 4095) return { ok: false, error: 'bad_date' };
  const nonce = opts.nonce != null ? opts.nonce : (typeof crypto !== 'undefined' && crypto.getRandomValues ? crypto.getRandomValues(new Uint32Array(1))[0] : Math.floor(Math.random() * 4294967296)) & 0xFFFFF;
  if (typeof nonce !== 'number' || !Number.isInteger(nonce) || nonce < 0 || nonce > 0xFFFFF) return { ok: false, error: 'bad_value', field: 'nonce' };
  let n = BigInt(VERSION);
  for (const [k, b] of BITS) n = (n << BigInt(b)) | BigInt(c.values[k]);
  n = (n << 12n) | BigInt(day);
  n = (n << 20n) | BigInt(nonce);
  const s = toChars((n << 20n) | BigInt(checkOf(n)), 19);
  return { ok: true, code: `RM1-${s.slice(0, 5)}-${s.slice(5, 10)}-${s.slice(10, 15)}-${s.slice(15)}`, values: c.values, over: c.over };
}

/**
 * コードを 読む（ハテナリア）。かえす もの：
 *   { ok:true, values, day, date:'YYYY-MM-DD', nonce, key, saturated:[項目] }  key は 1回だけの うけとりに つかう 名前
 *   { ok:false, error:'empty'|'not_hikkoshi'|'length'|'char'|'check'|'version'|'range' }
 */
export function readHikkoshiCode(code) {
  const raw = String(code || '').toUpperCase().replace(/[\s\-ー－‐_]/g, '');
  if (!raw) return { ok: false, error: 'empty' };
  if (/^HQ/.test(raw)) return { ok: false, error: 'not_hikkoshi' }; // ふだんの ハテナリアコード
  if (!/^RM1/.test(raw)) return { ok: false, error: 'not_hikkoshi' };
  const s = raw.slice(3);
  if (s.length !== 19) return { ok: false, error: 'length' };
  const all = fromChars(s); if (all == null) return { ok: false, error: 'char' };
  const n = all >> 20n, chk = Number(all & 0xFFFFFn);
  if (checkOf(n) !== chk) return { ok: false, error: 'check' };
  let x = n; const nonce = Number(x & 0xFFFFFn); x >>= 20n; const day = Number(x & 0xFFFn); x >>= 12n;
  const values = {};
  for (const [k, b] of [...BITS].reverse()) { values[k] = Number(x & ((1n << BigInt(b)) - 1n)); x >>= BigInt(b); }
  if (Number(x) !== VERSION) return { ok: false, error: 'version' };
  if (values.clearedSections > 180 || values.bossClears > 25) return { ok: false, error: 'range' };
  const saturated = BITS.map(([k]) => k).filter((k) => values[k] >= HIKKOSHI_MAX[k] && k !== 'clearedSections' && k !== 'bossClears');
  const date = new Date(BASE_DAY + day * 86400000).toISOString().slice(0, 10);
  return { ok: true, values, day, date, nonce, key: 'RM1' + s, saturated };
}

/** ボーナスの 計算（ハテナリア）。第3案（2026-12-05 決定・合計の 上限 500）：表は「ひっこしコード仕様書」を 見る */
export const HIKKOSHI_RULE = {
  perSection: 2,          // 区画 1つ → 2コイン（最大 360）
  answersPerCoin: 30,     // 回答 30回 → 1コイン
  answerCap: 130,         // 回答からは 最大 130コイン（3,900回で とどく）
  perBoss: 8,             // ボス 1つ → 8コイン（最大 200）
  studyCap: 460,          // 学習ボーナスの 上限
  winsPerCoin: 1,         // りか遊び 1回 → 1コイン
  playCap: 40,            // 遊びボーナスの 上限
  coinsPerMaterial: 10,   // 学習ボーナス 10コインごとに 理科の 素材 1こ
  materialCap: 45,
};
export function calcHikkoshiBonus(v, rule = HIKKOSHI_RULE) {
  const sec = v.clearedSections * rule.perSection;
  const ans = Math.min(rule.answerCap, Math.floor(v.answerCount / rule.answersPerCoin));
  const boss = v.bossClears * rule.perBoss;
  const study = Math.min(rule.studyCap, sec + ans + boss);
  const play = Math.min(rule.playCap, Math.floor(v.minigameWins / rule.winsPerCoin));
  const material = Math.min(rule.materialCap, Math.floor(study / rule.coinsPerMaterial));
  return { parts: { sections: sec, answers: ans, bosses: boss }, study, play, coin: study + play, material };
}
