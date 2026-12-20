// quiz-kit.js — ハテナリア 共通の「答え方」の部品（共通仕様書 14章）
// 置いた人：ホームアイランド（2026-11-30）。どの島からも使える。使わなくてもよい。
//
//   import { mountQuestion } from '../common/quiz-kit.js';
//   const q = mountQuestion(el, question, { onAnswer: (r) => { ... } });
//   r = { id, tag, kind, correct, value, score, hintsUsed, tries }
//   q.hint()   … つぎの ヒントを 出す（出した 文を 返す。もう ないときは null）
//   q.retry()  … まちがえた あと、もう いちど 答えられる ように する
//   q.reveal() … 正しい 答えを 見せる（答えを 見た 数＝reveal は 島で 数える）
//   q.destroy()
//
// 子どもに 見せる 部品の ことばは ひらがなと カタカナだけ。問題文の 中の {漢字|かんじ} は ふりがなに なる。

import { learnedUpTo } from './kanji-grade.js';
import { installFitText } from './fit-text.js?v=0.80.1';
import { nearest } from './keynav.js?v=0.80.1';

export const QUIZ_KIT_VERSION = '0.7.13'; // 0.7.13：横 1行の 短い 選択肢の 列の 数を はっきり 決める（grid-auto-flow:column と grid-auto-columns の 組み合わせだと Chrome が はばを せまく 計算し、入るのに 2×2 に なって いた。算数の 島の 報告）。 0.7.12：7〜9字 4つは まず 横 1行、入らなければ 2×2。 0.7.11：7〜9字の 選択肢も 幅を そろえる（4つは 2×2・1行に 入る ときは 改行しない）。 0.7.10：2行に なる 長い 選択肢は 行の 間と 上下の あきを つめる。 0.7.9：ボタンの 中身が はみ出す ときも 2×2。 0.7.8：横 1行の 短い 選択肢は ボタンの 幅を そろえる（入らない ときは 2×2）、ふりがなの ある なしで 字の 高さを そろえる。 0.7.7：漢字 1字だけの 選択肢は 44px・教科書体（.qk-glyph。番号の 丸は 30px の ときと 同じ）。 0.7.6：○×を 図の 記号に（56px・線は 太字くらい）。6字までの 選択肢が 4つ以下なら 横 1行で 大きい 字（30px）、10字 未満は 26px。番号は 1行目の 高さに、2行に なる ときは 文を 左そろえ（qk-wrap）。 0.7.5：フォーカスの わくを 点線（えらんだ 印と 見分ける）。問題の はじめは わくを 出さず、矢印・Tab を 押すと 出す。 0.7.4：island テーマで、問題文は 2行以上なら 左よせ（かたまりは 中央）、番号つきの 答えは 番号を 左に 固定して ことばは のこりの 場所の 中央（2行以上は かたまりの 中で 左よせ）。短い ことばの 答えは はばを 広げすぎず 中央に ならべ、文の 答え（10字 以上）は 1列で 番号の 方に よせ、わくは いちばん 長い 文の はばまで（.qk-long。先生の 決定 2026-12-07）。 0.7.2：矢印キーで 答えの ボタンを えらぶ（島が 矢印を つかって いない ときだけ）。0.7.3：はしから 島の ヒント・✕ やめる・つぎへ へ（答えた あとも）

// ふりがなを ボタンで 出す ときの いまの ようす（つぎの 問題にも 引きつぐ）
let rubyOn = false;

/** 答え方の 種類（kind）と 名前 */
export const KINDS = {
  choice: '1つ えらぶ',
  multi: 'ぜんぶ えらぶ',
  tf: '○か ×か',
  order: 'ならべかえ',
  match: '線で むすぶ',
  group: 'なかま分け',
  number: '数を 入れる',
  text: 'ことばを 入れる',
  fill: 'あなうめ',
  pick: '書きぬき（本文から えらぶ）',
  tap: '図の 中を タップ',
  write: '文で 書く（自分で たしかめる）',
};

const FLASH = 300; // 正解・不正解の 色を 見せる 時間（2-8）

// ---------- 文字の あつかい ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** {漢字|かんじ} → ふりがな。ほかは すべて エスケープ */
export function rich(s) {
  return esc(s).replace(/\{([^|{}]+)\|([^{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>').replace(/\n/g, '<br>');
}
const plain = (s) => String(s ?? '').replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');

/** 数の 答えを そろえる（全角→半角、カンマ・空白を とる） */
export function normNumber(s) {
  return String(s ?? '').normalize('NFKC').replace(/[,\s]/g, '').replace(/[−ー―‐]/g, '-').replace(/÷/g, '/');
}
function sameNumber(a, b) {
  const x = normNumber(a), y = normNumber(b);
  if (x === y) return true;
  if (x.includes('/') || y.includes('/')) return false; // 分数は 形も 見る（約分した 形かどうかは 問題で きめる）
  if (x === '' || y === '' || isNaN(x) || isNaN(y)) return false;
  return Math.abs(Number(x) - Number(y)) < 1e-9;
}
const kata2hira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
/** ことばの 答えを そろえる。opt.kana で カタカナと ひらがなを 同じに、opt.caseSensitive で 大文字・小文字を 分ける */
export function normText(s, opt = {}) {
  let t = String(s ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim().replace(/[。．.、，,!！?？]+$/, '');
  if (!opt.space) t = t.replace(/ /g, '');
  if (opt.kana) t = kata2hira(t);
  if (!opt.caseSensitive) t = t.toLowerCase();
  return t;
}
const asList = (a) => (Array.isArray(a) ? a : [a]);

/**
 * 漢字と かなの まぜ書きを、読みで 正解に する（0.4.0）。
 * parts = [['神','か'], ['奈','な'], ['川','がわ'], ['県','けん']]。組ごとに 漢字か 読み（ひらがな・カタカナ）の どちらでも よい。
 * opt.kanjiOnly で 漢字だけを 正解に する。
 */
export function matchParts(input, parts, opt = {}) {
  const v = kata2hira(normText(input, { space: false }));
  const re = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pat = parts.map(([k, y]) => {
    const alts = [normText(k)];
    if (!opt.kanjiOnly) asList(y).forEach((r) => alts.push(kata2hira(normText(r))));
    return '(?:' + alts.filter(Boolean).map(re).join('|') + ')';
  }).join('');
  return new RegExp('^' + pat + '$').test(v);
}

/** 問題の 中で、その 学年で まだ 習って いない 漢字を さがす（ふりがなを つけた 字は のぞく）。作る ときの たしかめ用 */
export function checkKanji(question, grade) {
  const ok = learnedUpTo(grade), found = new Set();
  const look = (s) => { for (const ch of String(s ?? '').replace(/\{[^|{}]+\|[^{}]+\}/g, '')) if (/[一-鿿々]/.test(ch) && !ok.has(ch) && ch !== '々') found.add(ch); };
  const walk = (v, key) => {
    if (v == null) return;
    if (typeof v === 'string') { if (!['id', 'tag', 'kind', 'src', 'lang'].includes(key)) look(v); return; }
    if (Array.isArray(v)) { v.forEach((x) => walk(x, key)); return; }
    if (typeof v === 'object') for (const k of Object.keys(v)) if (k !== 'answer' || question.kind === 'write') walk(v[k], k);
  };
  walk(question, '');
  return [...found];
}

// ---------- 見た目（1回だけ 入れる） ----------
const CSS = `
.qk{font-family:var(--qk-font,"Hiragino Maru Gothic ProN","BIZ UDPGothic","Meiryo",sans-serif);color:#3a3226;text-align:center;max-width:760px;margin:0 auto}
.qk *{box-sizing:border-box}
.qk button{touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;font-family:inherit;color:#3a3226;cursor:pointer;border:none}
.qk button:focus{outline:none}
.qk.qk button:focus-visible,body.kb .qk button:focus,.qk.qk input:focus-visible,.qk.qk textarea:focus-visible{outline:3px dashed #1d4ed8;outline-offset:5px}
.qk.qk.qk-quiet .qk-b:focus,.qk.qk.qk-quiet .qk-b:focus-visible{outline:none}
.qk-prompt{font-size:24px;line-height:1.7;margin:4px 0 14px}
.qk-prompt rt,.qk rt{font-size:.5em}
.qk.noruby rt{visibility:hidden}
.qk-rubybtn{position:absolute;right:0;top:0;min-height:60px;min-width:60px;padding:0 14px;font-size:18px;border-radius:14px;background:#efe6d3;box-shadow:0 3px 0 #c9bda6}
.qk-rubybtn[aria-pressed="true"]{background:#cfe4ff;box-shadow:0 3px 0 #8fb3e0}
.qk.hasruby{position:relative;padding-top:66px}
.qk-media{margin:0 auto 16px}
.qk-media img{max-width:100%;max-height:320px;border-radius:12px}
.qk-media table{border-collapse:collapse;margin:0 auto;font-size:19px;background:#fff}
.qk-media th,.qk-media td{border:2px solid #c9bda6;padding:6px 14px}
.qk-media th{background:#f3ead6}
.qk-say{min-height:60px;padding:0 20px;font-size:20px;border-radius:16px;background:#cfe4ff;box-shadow:0 4px 0 #8fb3e0}
.qk-note{font-size:17px;color:#7a6d56;margin:0 0 10px}
.qk-opts{display:flex;flex-wrap:wrap;gap:12px;justify-content:center}
.qk-b{min-width:96px;min-height:64px;padding:8px 18px;font-size:24px;border-radius:16px;background:#ffd66b;box-shadow:0 4px 0 #d9a93a;transition:transform .08s;line-height:1.35}
.qk-b:active,.qk-b.press{transform:translateY(3px);box-shadow:0 1px 0 #d9a93a}
.qk-b img{display:block;max-width:150px;max-height:110px;margin:0 auto 4px;pointer-events:none}
.qk-b.on{background:#ffb347;box-shadow:0 4px 0 #c9771f}
.qk-b.ok{background:#9be3a8;box-shadow:0 4px 0 #5fb06d}
.qk-b.ng{background:#f3c1b8;box-shadow:0 4px 0 #c98a7e}
.qk-b.ans{outline:4px dashed #2f9e44;outline-offset:3px}
.qk-b.used{visibility:hidden}
.qk-b .num{display:inline-block;min-width:1.5em;margin-right:6px;border-radius:999px;background:#fff8;font-size:.8em}
.qk-tf .qk-b{min-width:180px;min-height:110px;font-size:64px;display:inline-flex;align-items:center;justify-content:center}
.qk-tf .qk-b>.qk-tfi{width:56px;height:56px;display:block;flex:none}
.qk-go{display:block;margin:18px auto 0;min-height:64px;min-width:200px;padding:0 28px;font-size:24px;border-radius:18px;background:#9be3a8;box-shadow:0 4px 0 #5fb06d}
.qk-go:disabled{background:#e7e0d2;box-shadow:0 4px 0 #c9bda6;color:#a89c86;cursor:default}
.qk-row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;min-height:84px;padding:10px;border:3px dashed #d9cdb5;border-radius:16px;background:#fffdf7;margin-bottom:14px}
.qk-row .qk-b{background:#fff1c4}
.qk-match{display:grid;grid-template-columns:1fr 1fr;gap:12px 40px;max-width:620px;margin:0 auto}
.qk-match .col{display:flex;flex-direction:column;gap:12px}
.qk-match .qk-b{width:100%}
.qk-p0{background:#ffd0e0!important}.qk-p1{background:#cfe4ff!important}.qk-p2{background:#d7f5c7!important}.qk-p3{background:#efdcff!important}.qk-p4{background:#ffe2c4!important}.qk-p5{background:#d0f2f0!important}.qk-p6{background:#fff3a6!important}.qk-p7{background:#e6e0d4!important}
.qk-groups{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:6px}
.qk-group{flex:1 1 200px;max-width:340px;min-height:150px;border-radius:18px;background:#f3ead6;padding:10px;display:flex;flex-direction:column;align-items:center;gap:8px}
.qk-group>.qk-gname{width:100%;min-height:60px;font-size:22px;border-radius:14px;background:#fff;box-shadow:0 3px 0 #c9bda6}
.qk-group .qk-b{font-size:20px;min-height:56px;background:#fff1c4}
.qk-in{font-size:30px;min-height:64px;width:min(320px,90%);padding:6px 14px;text-align:center;border:3px solid #c9bda6;border-radius:14px;background:#fff;font-family:inherit;color:#3a3226}
.qk-in.ok{border-color:#5fb06d;background:#e6f8e9}.qk-in.ng{border-color:#c98a7e;background:#fbe7e3}
.qk-unit{font-size:26px;margin-left:8px}
.qk-frac{display:inline-flex;align-items:center;gap:10px;vertical-align:middle}
.qk-frac .fr{display:inline-flex;flex-direction:column;align-items:center;gap:6px}
.qk-frac .bar{width:100%;height:4px;border-radius:2px;background:#3a3226}
.qk-frac .qk-in,.qk-rem .qk-in{width:96px;font-size:28px;min-height:60px}
.qk-in.act{border-color:#3b82f6}
.qk-rem{display:inline-flex;align-items:center;gap:10px;font-size:24px}
.qk-pad{display:grid;grid-template-columns:repeat(4,72px);gap:10px;justify-content:center;margin-top:14px}
.qk-pad .qk-b{min-width:72px;min-height:64px;padding:0;font-size:28px;background:#fff1c4;box-shadow:0 4px 0 #d9c38a}
.qk-fill{font-size:26px;line-height:2.4}
.qk-blank{display:inline-block;min-width:110px;min-height:52px;padding:0 12px;margin:0 4px;font-size:24px;border-radius:12px;background:#fff;border:3px dashed #c9bda6!important;vertical-align:middle}
.qk-blank.on{border-color:#3b82f6!important;border-style:solid!important}
.qk-blank.ok{background:#e6f8e9;border-color:#5fb06d!important;border-style:solid!important}.qk-blank.ng{background:#fbe7e3;border-color:#c98a7e!important;border-style:solid!important}
.qk-fill input.qk-in{font-size:24px;min-height:52px;width:140px;vertical-align:middle}
.qk-tap{position:relative;display:block;width:min(100%,var(--qk-w,440px));margin:0 auto}
.qk-tap img{display:block;width:100%;height:auto;border-radius:12px}
.qk-area{position:absolute;border-radius:12px;background:transparent;border:3px solid transparent!important;min-width:0;min-height:0}
.qk-area:hover{border-color:#3b82f688!important}
.qk-area.on{border-color:#ff8a00!important;background:#ff8a0033}
.qk-area.ok{border-color:#2f9e44!important;background:#2f9e4433}.qk-area.ng{border-color:#d9480f!important;background:#d9480f33}
.qk-area.ans{border:4px dashed #2f9e44!important}
.qk-tap svg{display:block;width:100%;height:auto}
.qk-shape{cursor:pointer;outline:none;transition:fill .1s}
.qk-shape:hover,.qk-shape:hover *{stroke:#3b82f6;stroke-width:2px}
.qk-shape:focus-visible,.qk-shape:focus-visible *{stroke:#3b82f6!important;stroke-width:4px!important}
.qk-shape.on,.qk-shape.on *{fill:#ffb347!important}
.qk-shape.ok,.qk-shape.ok *{fill:#5fcf73!important}
.qk-shape.ng,.qk-shape.ng *{fill:#f08a78!important}
.qk-shape.ans,.qk-shape.ans *{fill:#5fcf73!important;stroke:#2f9e44!important;stroke-width:3px!important}
.qk-write textarea{width:min(620px,96%);min-height:140px;font-size:22px;line-height:1.6;padding:10px 14px;border:3px solid #c9bda6;border-radius:14px;font-family:inherit;color:#3a3226}
.qk-model{max-width:620px;margin:14px auto 0;padding:12px 16px;border-radius:14px;background:#e6f8e9;text-align:left;font-size:20px;line-height:1.7}
.qk-self{display:flex;gap:12px;justify-content:center;margin-top:12px}
.qk-text{max-width:680px;margin:0 auto;text-align:left;font-size:24px;line-height:2.3;padding:12px 18px;background:#fff;border-radius:14px;border:2px solid #e3d8c2}
.qk-text.tate{writing-mode:vertical-rl;text-align:start;max-height:440px;overflow-x:auto;margin:0 auto}
.qk-c{display:inline;padding:4px 1px;margin:0;font-size:inherit;line-height:inherit;border-radius:6px;background:transparent}
.qk-c:hover{background:#fff3c4}
.qk-c.s{background:#ffb347}
.qk-c.in{background:#ffd66b}
.qk-c.ok{background:#9be3a8}.qk-c.ng{background:#f3c1b8}
.qk-c.ans{text-decoration:underline 4px #2f9e44;text-underline-offset:6px}
.qk-sel{font-size:20px;margin-top:12px;min-height:1.6em}
.qk-checks{list-style:none;padding:0;margin:8px 0 0}
.qk-checks li{margin:4px 0}
.qk-no{margin-top:10px;display:flex;justify-content:flex-end;align-items:center;gap:10px;font-size:12px;color:#a89c86;letter-spacing:.05em}
.qk-bug{min-height:36px;padding:0 12px;border:2px solid #e2d6bd;border-radius:12px;background:#fffdf7;color:#7a6d56;font:inherit;font-size:14px;font-weight:700;cursor:pointer;letter-spacing:0;touch-action:manipulation}
.qk-bug:focus-visible{outline:3px dashed #1d4ed8;outline-offset:4px}
.qk-hint{max-width:620px;margin:14px auto 0;padding:10px 16px;border-radius:14px;background:#fff3c4;text-align:left;font-size:19px;line-height:1.7}
.qk-hint b{color:#b06b00}
.qk-ans{max-width:620px;margin:14px auto 0;padding:10px 16px;border-radius:14px;background:#e6f8e9;font-size:20px;line-height:1.7}
.qk.lock .qk-opts,.qk.lock .qk-row,.qk.lock .qk-groups,.qk.lock .qk-match,.qk.lock .qk-pad,.qk.lock .qk-fill,.qk.lock .qk-tap,.qk.lock .qk-text{pointer-events:none}
/* ---- テーマ island（0.5.0。共通仕様書 14-7「あつ森風」）。色と 文字は CSS 変数で かえる ---- */
.qk.qk-island{--_ac:var(--qk-ac,#ee8a52);--_acd:var(--qk-acd,#c46a33);--_acl:var(--qk-acl,#fdeedd);--_ink:var(--qk-ink,#4a3f30);--_line:var(--qk-line,#e8dcc4);--_sh:var(--qk-shadow,#e3d6bb);
  max-width:none;color:var(--_ink)}
.qk-island .qk-prompt{font-size:24px;font-weight:900;line-height:1.6;margin:2px 0 14px}
.qk-island .qk-opts:not(.qk-tf){display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:12px}
.qk-island .qk-b{min-height:66px;font-size:23px;font-weight:700;border-radius:24px;background:#fff;color:var(--_ink);box-shadow:0 5px 0 var(--_sh);border:3px solid transparent;padding:8px 16px;line-height:1.45;font-family:var(--qk-book,inherit)}
.qk-island .qk-b:hover{border-color:var(--_ac)}
.qk-island .qk-b:active,.qk-island .qk-b.press{transform:translateY(3px);box-shadow:0 2px 0 var(--_sh)}
.qk-island .qk-b .num{display:inline-flex;align-items:center;justify-content:center;width:1.5em;height:1.5em;margin-right:10px;border-radius:50%;background:var(--_ac);color:#fff;font-size:.75em;font-weight:900;vertical-align:.12em;font-family:var(--qk-font,inherit)}
.qk-island .qk-b.on{background:var(--_acl);border-color:var(--_ac);box-shadow:0 5px 0 var(--_sh)}
.qk-island .qk-b.ok{background:#dff5d6;border-color:#7cc46a;box-shadow:0 5px 0 #a8d898}
.qk-island .qk-b.ng{background:#fde3dc;border-color:#ea9b8a;box-shadow:0 5px 0 #f0c2b6}
.qk-island .qk-b.ans{outline:none;border:3px dashed #5aae48;background:#f0fbeb}
.qk-island .qk-b:disabled{opacity:.35}
.qk-island .qk-prompt{text-align:left;width:fit-content;max-width:100%;margin-left:auto;margin-right:auto}
.qk-island .qk-opts:not(.qk-tf)>.qk-b:has(>.num):has(>.qk-t){display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;column-gap:10px}
.qk-island .qk-opts:not(.qk-tf)>.qk-b:has(>.qk-t)>.num{margin:0}
.qk-island .qk-opts>.qk-b>.qk-t{display:inline-block;text-align:left;justify-self:var(--qk-t-align,center)}
.qk-island .qk-opts.qk-left{--qk-t-align:start}
.qk-island .qk-opts.qk-ch{display:flex;flex-wrap:wrap;justify-content:center;gap:12px}
.qk-island .qk-opts.qk-ch>.qk-b{flex:1 1 180px;max-width:280px}
.qk-island .qk-opts.qk-ch.qk-short{display:grid;grid-auto-flow:row;grid-template-columns:repeat(var(--qk-n,4),minmax(180px,1fr));width:max-content;max-width:100%;margin-left:auto;margin-right:auto;justify-content:center;gap:14px}
.qk-island .qk-opts.qk-ch.qk-short.qk-2x2{grid-auto-flow:row;grid-template-columns:repeat(2,minmax(180px,1fr))}
.qk-opts.qk-rb>.qk-b>.qk-t{padding-top:var(--qk-rt,0px)}.qk-opts.qk-rb>.qk-b>.qk-t.qk-hasrb{padding-top:0}
.qk-island .qk-opts.qk-ch.qk-short>.qk-b{min-width:0;max-width:none;font-size:30px;min-height:76px;padding-left:18px;padding-right:26px}
.qk-island .qk-opts.qk-ch.qk-short>.qk-b>.qk-t{white-space:nowrap}
.qk-island .qk-opts.qk-ch:not(.qk-short):not(.qk-long)>.qk-b{font-size:26px}
.qk-island .qk-opts.qk-ch.qk-mid{display:grid;gap:12px;width:100%;margin-left:auto;margin-right:auto}
.qk-island .qk-opts.qk-ch.qk-mid2{grid-template-columns:repeat(2,minmax(0,1fr));max-width:680px}
.qk-island .qk-opts.qk-ch.qk-mid3{grid-template-columns:repeat(3,minmax(0,1fr));max-width:1000px}
.qk-island .qk-opts.qk-ch.qk-mid4{grid-template-columns:repeat(4,minmax(0,1fr));max-width:none}
.qk-island .qk-opts.qk-ch.qk-mid.qk-mid1{grid-template-columns:minmax(0,1fr);max-width:520px}
.qk-island .qk-opts.qk-ch.qk-mid>.qk-b{max-width:none;min-width:0;justify-content:start;--qk-t-align:start}
.qk-island .qk-opts.qk-ch.qk-mid>.qk-b>.qk-t{white-space:nowrap}
.qk-island .qk-opts.qk-ch.qk-mid.qk-midwrap>.qk-b>.qk-t{white-space:normal;word-break:keep-all;overflow-wrap:anywhere}
.qk-opts.qk-ch.qk-glyph>.qk-b,.qk-island .qk-opts.qk-ch.qk-glyph>.qk-b{font-size:44px;min-height:92px}
.qk-opts.qk-glyph>.qk-b .num,.qk-island .qk-opts.qk-glyph>.qk-b .num{font-size:22.5px}
.qk-opts.qk-glyph>.qk-b>.qk-t{font-family:var(--qk-kyokasho,"UD デジタル 教科書体 N-B","UD Digi Kyokasho N-B","UD デジタル 教科書体 N-R","UD Digi Kyokasho N-R","UDDigiKyokashoN-R","Klee One",serif);font-weight:600}
.qk-island .qk-opts:not(.qk-tf)>.qk-b:has(>.num):has(>.qk-t){align-items:first baseline;align-content:center}
.qk-island .qk-opts.qk-wrap{--qk-t-align:start}
.qk-island .qk-opts.qk-wrap>.qk-b>.qk-t{text-align:left}
.qk-opts.qk-long.qk-wrap>.qk-b,.qk-island .qk-opts.qk-long.qk-wrap>.qk-b{line-height:1.35;padding-top:6px;padding-bottom:6px} /* 0.7.10：2行に なる 長い 選択肢は 行の 間と 上下の あきを 少し つめる（字の 大きさは そのまま。理科の 図つき 4問が 25px はみ出した） */
.qk-island .qk-opts.qk-ch.qk-long{display:grid;grid-template-columns:minmax(0,1fr);width:fit-content;min-width:min(100%,480px);max-width:100%;margin-left:auto;margin-right:auto;--qk-t-align:start}
.qk-island .qk-opts.qk-ch.qk-long>.qk-b{max-width:none;padding-left:22px;padding-right:72px;column-gap:14px}
.qk-island .qk-go{border-radius:999px;background:var(--_ac);color:#fff;font-weight:900;box-shadow:0 6px 0 var(--_acd)}
.qk-island .qk-go:disabled{background:#e7e0d2;color:#a89c86;box-shadow:0 6px 0 #d3c8b2}
.qk-island .qk-row{border-radius:24px;border-color:var(--_line);background:#fffdf7}
.qk-island .qk-row .qk-b,.qk-island .qk-group .qk-b{background:#fff8e2}
.qk-island .qk-group{border-radius:26px;background:var(--_acl)}
.qk-island .qk-group>.qk-gname{border-radius:999px;box-shadow:0 4px 0 var(--_line);font-weight:900;color:var(--_acd)}
.qk-island .qk-note{font-size:16px;font-weight:700;color:var(--qk-ink2,#7a6d56)}
.qk-island .qk-ans{border-radius:22px;background:#f0fbeb;font-weight:700}
.qk-island .qk-hint{border-radius:22px;background:#fff;box-shadow:0 4px 0 var(--_line)}
.qk-island .qk-say{border-radius:999px;background:var(--_ac);color:#fff;font-weight:900;box-shadow:0 6px 0 var(--_acd)}
.qk-island .qk-text{font-family:var(--qk-book,inherit);border:none;border-radius:24px;box-shadow:0 5px 0 var(--_line)}
.qk-island .qk-in{border-radius:20px;border-color:var(--_line);font-family:var(--qk-book,inherit)}
.qk-island .qk-in:focus{border-color:var(--_ac)}
.qk-island .qk-pad .qk-b{background:#fff;box-shadow:0 4px 0 var(--_sh)}
.qk-island .qk-match .qk-b{text-align:left}
.qk-island .qk-model{border-radius:22px}
.qk-island .qk-rubybtn{border-radius:999px;background:#fff;box-shadow:0 4px 0 var(--_line)}
.qk-island .qk-rubybtn[aria-pressed="true"]{background:var(--_acl);box-shadow:0 4px 0 var(--_ac)}
`;
function injectCss() {
  if (typeof document === 'undefined' || document.getElementById('qk-css')) return;
  const st = document.createElement('style'); st.id = 'qk-css'; st.textContent = CSS; document.head.appendChild(st);
}

// ---------- 小さな 道具 ----------
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
function shuffle(a, avoidSame = true) {
  const b = a.slice();
  for (let t = 0; t < 8; t++) {
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    if (!avoidSame || b.length < 2 || b.some((x, i) => x !== a[i])) break;
  }
  return b;
}
/** 選択肢の 中身：'文字' か { label, img, alt } */
function optHtml(o) {
  if (o && typeof o === 'object') return (o.img ? `<img src="${esc(o.img)}" alt="${esc(o.alt || plain(o.label) || '')}">` : '') + (o.label != null ? `<span>${rich(o.label)}</span>` : '');
  return rich(o);
}
// 答えの ことばを 1つの かたまりに する（0.7.4。絵の ある 答えは そのまま）
const optT = (o) => (o && typeof o === 'object' && o.img ? optHtml(o) : `<span class="qk-t">${optHtml(o)}</span>`);
// 文の 答え（0.7.4）：絵が なく、いちばん 長い ことばが 10字 以上なら 1列・左よせ。短い ことばは 中央に ならべる
const optLen = (o) => plain(o && typeof o === 'object' ? (o.label ?? '') : o).replace(/<[^>]*>/g, '').replace(/[\s　]/g, '').length;
const isShort = (os) => os.length <= 4 && !os.some((o) => o && typeof o === 'object' && o.img) && Math.max(0, ...os.map(optLen)) <= 6; // 0.7.6：6字までが 4つ以下 → 横 1行・大きい 字
// 0.7.7：漢字 1字だけの 選択肢（4つ以下）は、字の 形が 見分けやすい ように 44px・教科書体（先生の 決定 2026-12-09。国語の 島の 報告から）
const KANJI1 = /^[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF々]$/u;
const isGlyph = (os) => os.length <= 4 && os.every((o) => !(o && typeof o === 'object' && o.img) && KANJI1.test(plain(o && typeof o === 'object' ? (o.label ?? '') : o).replace(/<[^>]*>/g, '').replace(/[\s　]/g, '')));
// 0.7.11：中くらい（7〜9字・絵なし・2〜4つ）も ボタンの 幅を そろえる。4つは 2×2、2・3つは 横 1行（しゃかいの しま し4-404 の 指摘 2026-12-16）
const isMid = (os) => os.length >= 2 && os.length <= 4 && !isLong(os) && !isShort(os) && !os.some((o) => o && typeof o === 'object' && o.img);
const chCls = (os) => 'qk-opts qk-ch' + (isLong(os) ? ' qk-long' : isShort(os) ? ' qk-short' + (isGlyph(os) ? ' qk-glyph' : '') : isMid(os) ? ` qk-mid qk-mid${os.length === 4 ? 2 : os.length}` : '');
// 教科書体：Windows は UD デジタル 教科書体、ない 端末（Chromebook・iPad）は Klee One（print-kit 0.4.1 と 同じ きまり）。Klee One は 使う ときだけ 読みこむ
function needKlee() { if (typeof document === 'undefined' || document.getElementById('pk-klee') || document.getElementById('qk-klee')) return; const l = document.createElement('link'); l.id = 'qk-klee'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Klee+One:wght@600&display=swap'; document.head.appendChild(l); }
const isLong = (os) => !os.some((o) => o && typeof o === 'object' && o.img) && Math.max(0, ...os.map(optLen)) >= 10;
const optKey = (o) => (o && typeof o === 'object' ? String(o.label ?? o.img) : String(o));
function btn(cls, html, onTap) {
  const b = h('button', 'qk-b ' + (cls || ''), html); b.type = 'button';
  b.addEventListener('pointerdown', () => b.classList.add('press'));
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => b.classList.remove('press')));
  if (onTap) b.addEventListener('click', onTap);
  return b;
}

function mediaEl(m) {
  if (!m) return null;
  const box = h('div', 'qk-media');
  for (const x of asList(m)) {
    if (x.img) { const i = h('img'); i.src = x.img; i.alt = x.alt || ''; box.appendChild(i); }
    else if (x.table) {
      const t = x.table;
      box.insertAdjacentHTML('beforeend', '<table>' + (t.head ? '<tr>' + t.head.map((c) => '<th>' + rich(c) + '</th>').join('') + '</tr>' : '') +
        (t.rows || []).map((r) => '<tr>' + r.map((c) => '<td>' + rich(c) + '</td>').join('') + '</tr>').join('') + '</table>');
    } else if (x.say || x.audio) {
      // 読み上げは ボタンを おした ときだけ（録音が あれば 録音を つかう）
      const b = h('button', 'qk-say', '🔊 ' + esc(x.label || 'きく')); b.type = 'button';
      b.addEventListener('click', () => {
        if (x.audio) { try { new Audio(x.audio).play(); } catch (e) { /* なにも しない */ } return; }
        try { const u = new SpeechSynthesisUtterance(x.say); u.lang = x.lang || 'ja-JP'; u.rate = x.rate || 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* なにも しない */ }
      });
      box.appendChild(b);
    } else if (x.html) box.insertAdjacentHTML('beforeend', x.html); // 島が 用意した 図（SVG など）
  }
  return box;
}

// ---------- 答え方ごとの 部品 ----------
// それぞれ { el, value(), ready(), judge(v) → {correct, score}, mark(res), showAnswer(), clear(), key?(e) } を 返す
const EMPTY = '<span style="font-size:16px;color:#a89c86">▼ えらぶ</span>';
const BUILD = {
  choice(q, done) {
    if (isGlyph(q.options)) needKlee();
    const wrap = h('div', chCls(q.options)), opts = q.shuffle ? shuffle(q.options.map((o, i) => i)) : q.options.map((o, i) => i); wrap.style.setProperty('--qk-n', q.options.length); // 0.7.13
    let pick = -1; const bs = [];
    opts.forEach((oi, n) => {
      const b = btn('', (q.options.length <= 9 && !q.noNumbers ? `<span class="num">${n + 1}</span>` : '') + optT(q.options[oi]), () => { pick = oi; done(); });
      b.dataset.i = oi; bs.push(b); wrap.appendChild(b);
    });
    return {
      el: wrap, auto: true, value: () => pick, ready: () => pick >= 0,
      judge: (v) => ({ correct: asList(q.answer).includes(v), score: asList(q.answer).includes(v) ? 1 : 0 }),
      mark: (r) => bs.forEach((b) => { if (+b.dataset.i === pick) b.classList.add(r.correct ? 'ok' : 'ng'); }),
      showAnswer: () => bs.forEach((b) => { if (asList(q.answer).includes(+b.dataset.i)) b.classList.add('ans'); }),
      clear: () => { pick = -1; bs.forEach((b) => b.classList.remove('ok', 'ng', 'ans')); },
      key: (e) => { const n = Number(e.key); if (n >= 1 && n <= bs.length && !q.noNumbers) { bs[n - 1].click(); return true; } return false; },
      focus: () => bs[0]?.focus(),
    };
  },

  tf(q, done) {
    const wrap = h('div', 'qk-opts qk-tf'); let pick = null;
    const mk = (v, label) => { const b = btn('', label, () => { pick = v; done(); }); b.dataset.v = v ? '1' : '0'; b.setAttribute('aria-label', v ? 'まる' : 'ばつ'); wrap.appendChild(b); return b; };
    const TF_SVG = { o: '<svg class="qk-tfi" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="23" fill="none" stroke="currentColor" stroke-width="8"/></svg>', x: '<svg class="qk-tfi" viewBox="0 0 64 64" aria-hidden="true"><path d="M13 13L51 51M51 13L13 51" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>' }; // 0.7.6：○×は 図の 記号（字の 大きさ・フォントで かわらない）
    const bo = mk(true, TF_SVG.o), bx = mk(false, TF_SVG.x);
    return {
      el: wrap, auto: true, value: () => pick, ready: () => pick !== null,
      judge: (v) => ({ correct: v === !!q.answer, score: v === !!q.answer ? 1 : 0 }),
      mark: (r) => (pick ? bo : bx).classList.add(r.correct ? 'ok' : 'ng'),
      showAnswer: () => (q.answer ? bo : bx).classList.add('ans'),
      clear: () => { pick = null; [bo, bx].forEach((b) => b.classList.remove('ok', 'ng', 'ans')); },
      key: (e) => { const k = e.key.toLowerCase(); if (k === '1' || k === 'o') { bo.click(); return true; } if (k === '2' || k === 'x') { bx.click(); return true; } return false; },
      focus: () => bo.focus(),
    };
  },

  multi(q, done, kit) {
    const wrap = h('div'), need = asList(q.answer).length;
    if (q.showCount !== false) wrap.appendChild(h('p', 'qk-note', `${need}つ えらぼう`));
    else wrap.appendChild(h('p', 'qk-note', 'あてはまる ものを ぜんぶ えらぼう'));
    if (isGlyph(q.options)) needKlee();
    const opts = h('div', chCls(q.options)), on = new Set(), bs = []; opts.style.setProperty('--qk-n', q.options.length); // 0.7.13
    const order = q.shuffle ? shuffle(q.options.map((o, i) => i)) : q.options.map((o, i) => i);
    order.forEach((oi) => {
      const b = btn('', '<span class="num">　</span>' + optT(q.options[oi]), () => {
        on.has(oi) ? on.delete(oi) : on.add(oi);
        b.classList.toggle('on', on.has(oi)); b.querySelector('.num').textContent = on.has(oi) ? '✓' : '　';
        b.setAttribute('aria-pressed', on.has(oi)); kit.update();
      });
      b.dataset.i = oi; b.setAttribute('aria-pressed', 'false'); bs.push(b); opts.appendChild(b);
    });
    wrap.appendChild(opts);
    return {
      el: wrap, value: () => [...on].sort((a, b) => a - b), ready: () => on.size > 0,
      judge: (v) => {
        const ans = new Set(asList(q.answer)); let hit = 0, miss = 0;
        v.forEach((i) => (ans.has(i) ? hit++ : miss++));
        return { correct: hit === ans.size && miss === 0, score: Math.max(0, (hit - miss) / ans.size) };
      },
      mark: () => bs.forEach((b) => { const i = +b.dataset.i; if (on.has(i)) b.classList.add(asList(q.answer).includes(i) ? 'ok' : 'ng'); }),
      showAnswer: () => bs.forEach((b) => { if (asList(q.answer).includes(+b.dataset.i)) b.classList.add('ans'); }),
      clear: () => bs.forEach((b) => b.classList.remove('ok', 'ng', 'ans')), // えらんだ ものは のこす（なおして 答えられる）
      focus: () => bs[0]?.focus(),
    };
  },

  order(q, done, kit) {
    // q.items は 正しい じゅん。タップした じゅんに 上の 行に ならぶ。上の ものを タップすると もどる
    const wrap = h('div'), row = h('div', 'qk-row'), pool = h('div', 'qk-opts');
    row.setAttribute('aria-label', 'こたえの ならび');
    wrap.append(h('p', 'qk-note', q.note || 'じゅんに タップしよう'), row, pool);
    const idx = shuffle(q.items.map((x, i) => i)), placed = [], poolBtns = {};
    const draw = () => {
      row.innerHTML = '';
      placed.forEach((i, n) => row.appendChild(btn('', `<span class="num">${n + 1}</span>` + optHtml(q.items[i]), () => { placed.splice(n, 1); poolBtns[i].classList.remove('used'); draw(); kit.update(); poolBtns[i].focus(); })));
    };
    idx.forEach((i) => {
      const b = btn('', optHtml(q.items[i]), () => { if (placed.includes(i)) return; placed.push(i); b.classList.add('used'); draw(); kit.update(); const nx = pool.querySelector('.qk-b:not(.used)'); (nx || kit.goBtn)?.focus(); });
      poolBtns[i] = b; pool.appendChild(b);
    });
    // 同じ 中身の ものは どちらでも よい（たとえば 同じ 数）
    const same = (a, b) => optKey(q.items[a]) === optKey(q.items[b]);
    return {
      el: wrap, value: () => placed.slice(), ready: () => placed.length === q.items.length,
      judge: (v) => { let ok = 0; v.forEach((i, n) => { if (same(i, n)) ok++; }); return { correct: ok === q.items.length, score: ok / q.items.length }; },
      mark: () => [...row.children].forEach((b, n) => b.classList.add(same(placed[n], n) ? 'ok' : 'ng')),
      showAnswer: () => { kit.note('ただしい じゅん：' + q.items.map((x) => (x && typeof x === 'object' ? rich(x.label ?? '') : rich(x))).join(' → ')); },
      clear: () => { placed.length = 0; Object.values(poolBtns).forEach((b) => b.classList.remove('used')); draw(); },
      key: (e) => { if (e.key === 'Backspace' && placed.length) { row.lastChild?.click(); return true; } return false; },
      focus: () => pool.querySelector('.qk-b')?.focus(),
    };
  },

  match(q, done, kit) {
    // q.pairs = [[左, 右], ...]。左を タップ → 右を タップで 1組
    const wrap = h('div'), grid = h('div', 'qk-match'), L = h('div', 'col'), R = h('div', 'col');
    wrap.append(h('p', 'qk-note', q.note || 'ひだりと みぎを じゅんに タップして むすぼう'), grid); grid.append(L, R);
    const n = q.pairs.length, link = new Array(n).fill(-1); // 左 i → 右 j
    let sel = null; // { side, i }
    const rOrder = shuffle(q.pairs.map((p, i) => i)), lb = [], rb = [];
    const paint = () => {
      lb.forEach((b, i) => { b.className = 'qk-b' + (link[i] >= 0 ? ' qk-p' + (i % 8) : '') + (sel && sel.side === 'L' && sel.i === i ? ' on' : ''); });
      rb.forEach((b, j) => { const i = link.indexOf(j); b.className = 'qk-b' + (i >= 0 ? ' qk-p' + (i % 8) : '') + (sel && sel.side === 'R' && sel.i === j ? ' on' : ''); });
      lb.forEach((b, i) => { b.querySelector('.num').textContent = link[i] >= 0 ? String(i + 1) : '　'; });
      rb.forEach((b, j) => { const i = link.indexOf(j); b.querySelector('.num').textContent = i >= 0 ? String(i + 1) : '　'; });
      kit.update();
    };
    const tap = (side, i) => {
      const mine = side === 'L' ? link[i] >= 0 : link.includes(i);
      if (mine && !sel) { if (side === 'L') link[i] = -1; else link[link.indexOf(i)] = -1; paint(); return; } // むすんだ ものを はずす
      if (!sel || sel.side === side) { sel = { side, i }; paint(); return; }
      const li = side === 'L' ? i : sel.i, rj = side === 'R' ? i : sel.i;
      const old = link.indexOf(rj); if (old >= 0) link[old] = -1;
      link[li] = rj; sel = null; paint();
      const nx = lb.find((b, k) => link[k] < 0); (nx || kit.goBtn)?.focus();
    };
    q.pairs.forEach((p, i) => { const b = btn('', '<span class="num">　</span>' + optHtml(p[0]), () => tap('L', i)); lb.push(b); L.appendChild(b); });
    rOrder.forEach((j) => { const b = btn('', '<span class="num">　</span>' + optHtml(q.pairs[j][1]), () => tap('R', j)); rb[j] = b; R.appendChild(b); });
    const good = (i) => link[i] === i || (link[i] >= 0 && optKey(q.pairs[link[i]][1]) === optKey(q.pairs[i][1]));
    return {
      el: wrap, value: () => link.slice(), ready: () => link.every((x) => x >= 0),
      judge: () => { let ok = 0; for (let i = 0; i < n; i++) if (good(i)) ok++; return { correct: ok === n, score: ok / n }; },
      mark: () => { for (let i = 0; i < n; i++) { lb[i].classList.add(good(i) ? 'ok' : 'ng'); } },
      showAnswer: () => kit.note(q.pairs.map((p) => optHtml(p[0]) + ' ― ' + optHtml(p[1])).join('<br>')),
      clear: () => { for (let i = 0; i < n; i++) if (!good(i)) link[i] = -1; sel = null; paint(); }, // あって いる 組は のこす
      focus: () => lb[0]?.focus(),
      init: paint,
    };
  },

  group(q, done, kit) {
    // q.groups = ['なかまA', 'なかまB']、q.items = [{ label, group }]。ものを タップ → 入れる なかまを タップ
    const wrap = h('div'), pool = h('div', 'qk-opts'), gs = h('div', 'qk-groups');
    wrap.append(h('p', 'qk-note', q.note || 'ものを タップしてから、なかまの なまえを タップしよう'), pool, gs);
    const where = q.items.map(() => -1), ib = []; let sel = -1;
    const boxes = q.groups.map((g, gi) => {
      const box = h('div', 'qk-group'), name = h('button', 'qk-gname', rich(g)); name.type = 'button';
      name.addEventListener('click', () => { if (sel < 0) return; where[sel] = gi; sel = -1; draw(); const nx = ib.find((b, k) => where[k] < 0); (nx || kit.goBtn)?.focus(); });
      box.appendChild(name); gs.appendChild(box); return box;
    });
    const order = shuffle(q.items.map((x, i) => i));
    order.forEach((i) => { const b = btn('', optHtml(q.items[i]), () => { if (where[i] >= 0) { where[i] = -1; sel = i; } else sel = sel === i ? -1 : i; draw(); if (sel >= 0) boxes[0].firstChild.focus(); }); ib[i] = b; });
    const draw = () => {
      order.forEach((i) => { const b = ib[i]; b.classList.toggle('on', sel === i); (where[i] >= 0 ? boxes[where[i]] : pool).appendChild(b); });
      kit.update();
    };
    return {
      el: wrap, value: () => where.slice(), ready: () => where.every((x) => x >= 0),
      judge: (v) => { let ok = 0; v.forEach((g, i) => { if (g === q.items[i].group) ok++; }); return { correct: ok === v.length, score: ok / v.length }; },
      mark: () => ib.forEach((b, i) => b.classList.add(where[i] === q.items[i].group ? 'ok' : 'ng')),
      showAnswer: () => kit.note(q.groups.map((g, gi) => '<b>' + rich(g) + '</b>：' + q.items.filter((x) => x.group === gi).map((x) => rich(x.label)).join('、')).join('<br>')),
      clear: () => { ib.forEach((b, i) => { b.classList.remove('ok', 'ng'); if (where[i] !== q.items[i].group) where[i] = -1; }); draw(); },
      focus: () => ib[order[0]]?.focus(),
      init: draw,
    };
  },

  number(q, done, kit) {
    // ふつう：1つの 入れる ところ。q.form で 形を かえる（0.4.0）
    //   form: 'remainder' … 「□ あまり □」。answer: [商, あまり]
    //   form: 'fraction'  … 分数の 形（分子・分母。帯分数の ときは 整数の ところも）。answer: '7/3' や '2 1/3'
    //     mixed:  'any'（仮分数でも 帯分数でも よい。ふつう）| 'must'（1より 大きい ときは 帯分数で）| 'no'（帯分数に しない。整数の ところを 出さない）
    //     reduce: 'any'（大きさが 等しければ よい。ふつう）| 'must'（約分しきる）| 'no'（answer と 同じ 形だけ。約分を まだ 習って いない とき）
    const wrap = h('div'), line = h('div'), fields = [];
    const field = (label) => {
      const inp = h('input', 'qk-in'); inp.inputMode = q.pad === false ? 'decimal' : 'none'; inp.autocomplete = 'off'; inp.setAttribute('aria-label', label);
      inp.addEventListener('input', () => kit.update());
      inp.addEventListener('focus', () => { act = inp; fields.forEach((f) => f.classList.toggle('act', f === inp && fields.length > 1)); });
      inp.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return; e.preventDefault();
        const nx = fields.find((f) => !f.value.trim() && f !== inp && !f.hidden); if (nx && fields.length > 1 && !ready()) nx.focus(); else kit.submit();
      });
      fields.push(inp); return inp;
    };
    let act = null;
    const form = q.form || 'plain', mixedMode = q.mixed || 'any', reduceMode = q.reduce || 'any';
    let W, N, D, Q, R, P;
    if (form === 'remainder') {
      const b = h('span', 'qk-rem'); Q = field('しょう'); R = field('あまり');
      b.append(Q, h('span', '', 'あまり'), R); line.appendChild(b);
    } else if (form === 'fraction') {
      const b = h('span', 'qk-frac'), fr = h('span', 'fr');
      if (mixedMode !== 'no') { W = field('せいすうの ところ'); b.appendChild(W); }
      N = field('ぶんし'); D = field('ぶんぼ'); fr.append(N, h('span', 'bar'), D); b.appendChild(fr); line.appendChild(b);
    } else { P = field('こたえ'); line.appendChild(P); }
    if (q.unit) line.appendChild(h('span', 'qk-unit', rich(q.unit)));
    wrap.appendChild(line);
    act = fields[0];
    if (q.pad !== false) {
      const pad = h('div', 'qk-pad'), keys = ['7', '8', '9', '⌫', '4', '5', '6', q.minus ? '-' : '', '1', '2', '3', form === 'plain' && q.fraction ? '/' : '', '0', form === 'plain' && q.decimal !== false ? '.' : '', '', ''];
      keys.forEach((k) => {
        if (!k) { pad.appendChild(h('span')); return; }
        const b = btn('', esc(k), () => { const f = act || fields[0]; if (k === '⌫') f.value = f.value.slice(0, -1); else f.value += k; kit.update(); });
        b.tabIndex = -1; if (k === '⌫') b.setAttribute('aria-label', 'けす'); pad.appendChild(b);
      });
      wrap.appendChild(pad);
    }
    const int = (f) => { const t = normNumber(f?.value); return /^\d+$/.test(t) ? Number(t) : NaN; };
    const empty = (f) => !f || normNumber(f.value) === '';
    const ready = () => (form === 'remainder' ? !empty(Q) && !empty(R) : form === 'fraction' ? (!empty(N) && !empty(D)) || (!empty(W) && empty(N) && empty(D)) : !empty(P));
    // 分数の 答えを よむ：'2 1/3'・'7/3'・'3'
    const parseAns = (a) => {
      const t = String(a).normalize('NFKC').trim().replace(/と/, ' ').replace(/\s+/g, ' ');
      let m;
      if ((m = t.match(/^(\d+)$/))) return { w: +m[1], n: 0, d: 1 };
      if ((m = t.match(/^(\d+)\/(\d+)$/))) return { w: 0, n: +m[1], d: +m[2] };
      if ((m = t.match(/^(\d+) (\d+)\/(\d+)$/))) return { w: +m[1], n: +m[2], d: +m[3] };
      return null;
    };
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const value = () => {
      if (form === 'remainder') return normNumber(Q.value) + 'あまり' + normNumber(R.value);
      if (form === 'fraction') { const w = empty(W) ? '' : normNumber(W.value), f = empty(N) ? '' : normNumber(N.value) + '/' + normNumber(D.value); return [w, f].filter(Boolean).join(' '); }
      return normNumber(P.value);
    };
    const judge = () => {
      if (form === 'remainder') { const [aq, ar] = q.answer; const ok = sameNumber(Q.value, aq) && sameNumber(R.value, ar); return { correct: ok, score: ok ? 1 : (sameNumber(Q.value, aq) || sameNumber(R.value, ar) ? 0.5 : 0) }; }
      if (form === 'fraction') {
        const w = empty(W) ? 0 : int(W), n = empty(N) ? 0 : int(N), d = empty(D) ? 1 : int(D);
        if ([w, n, d].some(isNaN) || d === 0) return { correct: false, score: 0 };
        const A = parseAns(asList(q.answer)[0]); if (!A) return { correct: false, score: 0 };
        const same = (w * d + n) * A.d === (A.w * A.d + A.n) * d;
        if (!same) return { correct: false, score: 0 };
        const reason = (() => {
          if (!empty(N) && w > 0 && n >= d) return 'mixed';                          // 帯分数の 分数の ところが 1 いじょう
          if (mixedMode === 'must' && !empty(N) && w === 0 && n >= d && n % d) return 'mixed'; // 仮分数の まま
          if (reduceMode === 'must' && !empty(N) && gcd(n, d) !== 1) return 'reduce';
          if (reduceMode === 'no' && !empty(N) && (n !== A.n || d !== A.d)) return 'form';
          return '';
        })();
        return reason ? { correct: false, score: 0.5, reason } : { correct: true, score: 1 };
      }
      const ok = asList(q.answer).some((a) => sameNumber(P.value, a)); return { correct: ok, score: ok ? 1 : 0 };
    };
    const ansText = () => {
      if (form === 'remainder') return esc(q.answer[0]) + ' あまり ' + esc(q.answer[1]);
      if (form === 'fraction') { const A = parseAns(asList(q.answer)[0]); return A ? (A.w ? A.w + 'と' : '') + (A.n ? A.n + '/' + A.d : '') : esc(asList(q.answer)[0]); }
      return esc(asList(q.answer)[0]);
    };
    return {
      el: wrap, value, ready, judge: () => judge(),
      mark: (r) => fields.forEach((f) => f.classList.add(r.correct ? 'ok' : 'ng')),
      showAnswer: () => kit.note('こたえ：' + ansText() + (q.unit ? ' ' + rich(q.unit) : '')),
      clear: () => fields.forEach((f) => { f.value = ''; f.classList.remove('ok', 'ng'); }),
      lockInput: (on) => fields.forEach((f) => { f.readOnly = on; }),
      focus: () => fields[0].focus(),
    };
  },

  text(q, done, kit) {
    const wrap = h('div'), inp = h('input', 'qk-in');
    inp.autocomplete = 'off'; inp.autocapitalize = 'off'; inp.spellcheck = false; inp.setAttribute('aria-label', 'こたえ');
    if (q.lang) inp.lang = q.lang;
    wrap.appendChild(inp); if (q.unit) wrap.appendChild(h('span', 'qk-unit', rich(q.unit)));
    inp.addEventListener('input', () => kit.update());
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); kit.submit(); } });
    const o = { kana: !!q.kana, caseSensitive: !!q.caseSensitive, space: !!q.space };
    return {
      el: wrap, value: () => inp.value.trim(), ready: () => inp.value.trim() !== '',
      judge: (v) => {
        // parts が あれば、組ごとに 漢字か 読みで 書いて あれば 正解（kanjiOnly なら 漢字だけ）
        const ok = (q.parts ? matchParts(v, q.parts, { kanjiOnly: !!q.kanjiOnly }) : false) ||
          asList(q.answer ?? []).some((a) => normText(a, o) === normText(v, o));
        return { correct: ok, score: ok ? 1 : 0 };
      },
      mark: (r) => inp.classList.add(r.correct ? 'ok' : 'ng'),
      showAnswer: () => kit.note('こたえ：' + rich(asList(q.answer ?? q.parts?.map((x) => x[0]).join(''))[0])),
      clear: () => { inp.value = ''; inp.classList.remove('ok', 'ng'); },
      lockInput: (on) => { inp.readOnly = on; },
      focus: () => inp.focus(),
    };
  },

  fill(q, done, kit) {
    // q.text の [[0]] [[1]] … が あな。q.blanks[i] = { answer, options? }。options が あれば えらぶ、なければ 入れる
    const wrap = h('div'), line = h('div', 'qk-fill'), chips = h('div', 'qk-opts');
    wrap.append(line, chips);
    const parts = String(q.text).split(/\[\[(\d+)\]\]/), vals = q.blanks.map(() => ''), els = [];
    let act = -1;
    const o = { kana: !!q.kana, caseSensitive: !!q.caseSensitive };
    const showChips = () => {
      chips.innerHTML = '';
      const bl = q.blanks[act]; if (!bl || !bl.options) return;
      bl.options.forEach((op) => chips.appendChild(btn('', optHtml(op), () => {
        vals[act] = optKey(op); els[act].innerHTML = optHtml(op);
        const nx = q.blanks.findIndex((b, k) => k > act && !vals[k]); activate(nx >= 0 ? nx : -1); kit.update();
      })));
    };
    const activate = (i) => { act = i; els.forEach((e, k) => e.classList.toggle('on', k === i && !!q.blanks[k].options)); showChips(); if (i >= 0) (q.blanks[i].options ? chips.querySelector('.qk-b') : els[i])?.focus(); else kit.goBtn?.focus(); };
    parts.forEach((p, k) => {
      if (k % 2 === 0) { if (p) line.insertAdjacentHTML('beforeend', rich(p)); return; }
      const i = Number(p), bl = q.blanks[i]; let e;
      if (bl.options) { e = h('button', 'qk-blank', EMPTY); e.type = 'button'; e.addEventListener('click', () => activate(i)); e.setAttribute('aria-label', (i + 1) + 'ばんめの あな'); }
      else {
        e = h('input', 'qk-in'); e.autocomplete = 'off'; if (bl.number) e.inputMode = 'decimal'; e.setAttribute('aria-label', (i + 1) + 'ばんめの あな');
        e.addEventListener('input', () => { vals[i] = e.value; kit.update(); }); e.addEventListener('focus', () => { act = i; chips.innerHTML = ''; els.forEach((x) => x.classList.remove('on')); });
        e.addEventListener('keydown', (ev) => {
          if (ev.key !== 'Enter' || ev.isComposing) return; ev.preventDefault();
          const nx = vals.findIndex((v) => !String(v).trim()); if (nx >= 0 && nx !== i) activate(nx); else kit.submit();
        });
      }
      els[i] = e; line.appendChild(e);
    });
    const good = (i) => { const bl = q.blanks[i], v = vals[i]; return asList(bl.answer).some((a) => (bl.number ? sameNumber(v, a) : bl.options ? optKey(a) === v : normText(a, o) === normText(v, o))); };
    return {
      el: wrap, value: () => vals.slice(), ready: () => vals.every((v) => String(v).trim() !== ''),
      judge: () => { let ok = 0; q.blanks.forEach((b, i) => { if (good(i)) ok++; }); return { correct: ok === q.blanks.length, score: ok / q.blanks.length }; },
      mark: () => els.forEach((e, i) => e.classList.add(good(i) ? 'ok' : 'ng')),
      showAnswer: () => kit.note('こたえ：' + q.blanks.map((b, i) => (i + 1) + '. ' + rich(String(asList(b.answer)[0]))).join('　')),
      clear: () => { els.forEach((e, i) => { e.classList.remove('ok', 'ng'); if (!good(i)) { vals[i] = ''; if (e.tagName === 'INPUT') e.value = ''; else e.innerHTML = EMPTY; } }); activate(-1); },
      lockInput: (on) => els.forEach((e) => { if (e.tagName === 'INPUT') e.readOnly = on; }),
      focus: () => { const f = q.blanks.findIndex((b, i) => !vals[i]); activate(f >= 0 ? f : 0); },
    };
  },

  pick(q, done, kit) {
    // 本文から 書きぬく。q.text を「/」で 区切った まとまり（区切りが なければ 1字ずつ）で 出す。
    // はじめと おわりを タップして はんいを えらぶ。q.answer は 正しい 書きぬき（いくつか 可）。q.tate で たて書き
    const wrap = h('div'), tx = h('div', 'qk-text' + (q.tate ? ' tate' : '')), sel = h('div', 'qk-sel');
    wrap.append(h('p', 'qk-note', q.note || 'はじめと おわりを タップして えらぼう'), tx, sel);
    const src = String(q.text), units = src.includes('/') ? src.split(/(\n)|\//).filter((x) => x !== undefined && x !== '') : (src.match(/\{[^|{}]+\|[^{}]+\}|\n|./gsu) || []);
    const cs = []; // { el, t }
    units.forEach((u) => {
      if (u === '\n') { tx.appendChild(h('br')); return; }
      const b = h('button', 'qk-c', rich(u)); b.type = 'button'; const i = cs.length;
      b.addEventListener('click', () => tapAt(i)); cs.push({ el: b, t: plain(u) }); tx.appendChild(b);
    });
    let a = -1, z = -1;
    const text = () => (a < 0 ? '' : cs.slice(Math.min(a, z < 0 ? a : z), Math.max(a, z < 0 ? a : z) + 1).map((c) => c.t).join(''));
    const draw = () => {
      const lo = Math.min(a, z < 0 ? a : z), hi = Math.max(a, z < 0 ? a : z);
      cs.forEach((c, i) => { c.el.classList.toggle('in', a >= 0 && i >= lo && i <= hi); c.el.classList.toggle('s', i === a && z < 0); });
      sel.innerHTML = a < 0 ? '' : (z < 0 ? 'おわりを タップしよう' : 'えらんだ ところ：「' + esc(text()) + '」');
      kit.update();
    };
    function tapAt(i) { if (a < 0 || z >= 0) { a = i; z = -1; } else z = i; draw(); if (z >= 0) kit.goBtn?.focus(); }
    const o = { kana: false, caseSensitive: !!q.caseSensitive };
    const strip = (x) => normText(x, o).replace(/^[「『（(]+|[」』）)]+$/g, '');
    return {
      el: wrap, value: () => text(), ready: () => a >= 0 && z >= 0,
      judge: (v) => { const ok = asList(q.answer).some((x) => strip(plain(x)) === strip(v)); return { correct: ok, score: ok ? 1 : 0 }; },
      mark: (r) => cs.forEach((c) => { if (c.el.classList.contains('in')) c.el.classList.add(r.correct ? 'ok' : 'ng'); }),
      showAnswer: () => {
        // 本文の 中で 正しい ところに 下線を ひく（見つからなければ 文で 出す）
        const ans = plain(asList(q.answer)[0]), all = cs.map((c) => c.t).join('');
        const at = all.indexOf(ans);
        if (at < 0) { kit.note('こたえ：「' + rich(asList(q.answer)[0]) + '」'); return; }
        let pos = 0; cs.forEach((c) => { const s0 = pos, s1 = pos + c.t.length; pos = s1; if (s1 > at && s0 < at + ans.length) c.el.classList.add('ans'); });
      },
      clear: () => { a = z = -1; cs.forEach((c) => c.el.classList.remove('ok', 'ng', 'ans')); draw(); },
      focus: () => cs[0]?.el.focus(),
    };
  },

  tap(q, done, kit) {
    // 2つの 形が ある。
    // ① 絵：q.img と q.areas = [{ x, y, w, h, label }]（絵の 左上からの ％）
    // ② SVG：q.svg（SVG の 文字）か q.svgSrc（ファイル）と q.areas = [{ ref: '#p22', label }]。areas を はぶくと [data-area] の 要素を ぜんぶ（label は data-area）
    // q.width で はば（px、ふつう 440）。答えは areas の 番号（配列なら ぜんぶ えらぶ）。1つ えらぶ ときは タップで すぐ 答える
    const wrap = h('div', 'qk-tap'); if (q.width) wrap.style.setProperty('--qk-w', q.width + 'px');
    const multi = Array.isArray(q.answer) && q.answer.length > 1; let pick = -1; const on = new Set(), as = [];
    const locked = () => !!wrap.closest('.qk.lock');
    const choose = (i) => {
      if (locked()) return;
      if (multi) { on.has(i) ? on.delete(i) : on.add(i); as[i].classList.toggle('on', on.has(i)); kit.update(); } else { pick = i; done(); }
    };
    const bindShape = (el, i, label) => {
      el.classList.add('qk-shape'); el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); el.setAttribute('aria-label', plain(label || (i + 1) + 'ばん'));
      el.addEventListener('click', () => choose(i));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); choose(i); } });
      as[i] = el;
    };
    const setupSvg = (text) => {
      wrap.insertAdjacentHTML('beforeend', text); // 島が 用意した SVG
      const svg = wrap.querySelector('svg'); if (!svg) return;
      svg.removeAttribute('width'); svg.removeAttribute('height');
      const list = q.areas ? q.areas.map((a) => ({ el: svg.querySelector(a.ref), label: a.label }))
        : [...svg.querySelectorAll('[data-area]')].map((el) => ({ el, label: el.getAttribute('data-area') }));
      list.forEach((x, i) => { if (x.el) bindShape(x.el, i, x.label); else console.warn('quiz-kit：SVG に ない', q.areas?.[i]?.ref); });
      kit.update();
    };
    if (q.svg) setupSvg(q.svg);
    else if (q.svgSrc) fetch(q.svgSrc).then((r) => r.text()).then(setupSvg).catch(() => kit.note('ずが よみこめませんでした'));
    else {
      const img = h('img'); img.src = q.img; img.alt = q.alt || ''; wrap.appendChild(img);
      q.areas.forEach((a, i) => {
        const b = h('button', 'qk-area'); b.type = 'button'; b.setAttribute('aria-label', plain(a.label || (i + 1) + 'ばん'));
        Object.assign(b.style, { left: a.x + '%', top: a.y + '%', width: a.w + '%', height: a.h + '%' });
        b.addEventListener('click', () => choose(i));
        as[i] = b; wrap.appendChild(b);
      });
    }
    const box = h('div'); box.appendChild(wrap);
    if (multi) box.prepend(h('p', 'qk-note', `${q.answer.length}つ えらぼう`));
    return {
      el: box, auto: !multi, value: () => (multi ? [...on].sort((a, b) => a - b) : pick), ready: () => (multi ? on.size > 0 : pick >= 0),
      judge: (v) => {
        if (!multi) { const ok = asList(q.answer).includes(v); return { correct: ok, score: ok ? 1 : 0 }; }
        const ans = new Set(q.answer); let hit = 0, miss = 0; v.forEach((i) => (ans.has(i) ? hit++ : miss++));
        return { correct: hit === ans.size && !miss, score: Math.max(0, (hit - miss) / ans.size) };
      },
      mark: (r) => { if (!multi) as[pick]?.classList.add(r.correct ? 'ok' : 'ng'); else on.forEach((i) => as[i]?.classList.add(q.answer.includes(i) ? 'ok' : 'ng')); },
      showAnswer: () => asList(q.answer).forEach((i) => as[i]?.classList.add('ans')),
      clear: () => { pick = -1; on.clear(); as.forEach((b) => b?.classList.remove('ok', 'ng', 'ans', 'on')); },
      focus: () => as.find(Boolean)?.focus(),
    };
  },

  write(q, done, kit) {
    // 文で 書く。自動では 採点しない。見本と くらべて、自分で ○△× を えらぶ（成績・☆には 入れない）
    const wrap = h('div', 'qk-write'), ta = h('textarea'); ta.setAttribute('aria-label', 'こたえを かく ところ');
    if (q.placeholder) ta.placeholder = plain(q.placeholder);
    wrap.appendChild(ta); ta.addEventListener('input', () => kit.update());
    let rating = null;
    return {
      el: wrap, selfCheck: true, value: () => ta.value.trim(), ready: () => ta.value.trim().length >= (q.minLength || 1),
      judge: () => ({ correct: null, score: null, self: rating }),
      afterSubmit: () => {
        ta.readOnly = true;
        const m = h('div', 'qk-model', '<b>みほん</b><br>' + rich(q.model || ''));
        // たしかめポイント：文字なら そのまま、{ label, any:[…] } なら 書いた 文に 入って いるかを ☑ で 見せる（採点には つかわない）
        if (q.points && q.points.length) {
          const mine = normText(ta.value, { kana: true, space: false });
          const li = q.points.map((p) => {
            if (typeof p === 'string') return '<li>・' + rich(p) + '</li>';
            const has = asList(p.any || []).some((w) => mine.includes(normText(w, { kana: true })));
            return '<li>' + (has ? '☑ ' : '☐ ') + rich(p.label) + '</li>';
          }).join('');
          m.insertAdjacentHTML('beforeend', '<br><b>たしかめよう</b><ul class="qk-checks">' + li + '</ul>');
        }
        const self = h('div', 'qk-self');
        [['○', 'good', 'みほんと だいたい おなじ'], ['△', 'some', 'すこし ちがう'], ['×', 'redo', 'もう いちど かんがえる']].forEach(([s, v, lab]) => {
          self.appendChild(btn('', `<b style="font-size:30px">${s}</b><br><span style="font-size:16px">${lab}</span>`, () => { rating = v; kit.finishSelf(v); }));
        });
        wrap.append(m, self); self.querySelector('.qk-b').focus();
      },
      mark: () => {}, showAnswer: () => {}, clear: () => {},
      focus: () => ta.focus(),
    };
  },
};

/** 答えを 人が 読める 文字に（🐞 の 知らせ・先生の シート用。0.7.0）。ふりがなと タグは とる */
export function answerText(q, v) {
  const plain = (x) => String(x && typeof x === 'object' ? (x.label ?? x.text ?? x.alt ?? '') : (x ?? '')).replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1').replace(/<[^>]*>/g, '').trim();
  const list = q.options || q.choices;
  try {
    if (q.kind === 'tf') return v === true ? '○' : v === false ? '×' : '';
    if ((q.kind === 'choice' || q.kind === 'multi' || q.kind === 'pick') && Array.isArray(list)) {
      return (Array.isArray(v) ? v : [v]).map((i) => plain(list[i])).join('、');
    }
    if (q.kind === 'order' && Array.isArray(q.items) && Array.isArray(v)) return v.map((i) => plain(q.items[i])).join(' → ');
    if (q.kind === 'group' && Array.isArray(q.items) && Array.isArray(v)) return q.items.map((x, i) => plain(x) + '→' + (v[i] >= 0 ? plain(q.groups?.[v[i]]) : '？')).join('、');
    if (typeof v === 'string' || typeof v === 'number') return plain(v);
    if (Array.isArray(v) && v.every((x) => typeof x === 'string' || typeof x === 'number')) return v.map(plain).join('／');
    return JSON.stringify(v).slice(0, 200);
  } catch { return ''; }
}

/**
 * 問題を 1つ 画面に 出す。
 * question: { id, tag?, kind, prompt?, media?, hints?: [..], …（kind ごとの 中身。14章） }
 * question.no：問題番号（14-11。例 'こ1-024'）。あれば 右下に 出す（opts.showNo:false で 出さない）
 * opts: { onAnswer(result), onReady?(ready), flash?: ms, goLabel?: 'こたえる',
 *         theme?: 'island'（あつ森風。色は CSS 変数 --qk-ac・--qk-acd・--qk-acl、文字は --qk-font・--qk-book。0.5.0）,
 *         showHint?: false（hint() の 文を 部品の 中に 出さない。島が ふきだしなどに 出す）, hintTarget?: 要素（ヒントを 出す 場所）,
 *         furigana?: 'show'（ふつう）| 'hide'（かくす）| 'button'（かくして おき、「ふりがな」ボタンで 出す）,
 *         report?: (info) => …（0.7.0・14-11。あれば 番号の よこに「🐞 ほうこく」。info＝{ no, id, tag, kind, answer }。
 *                  島は Island.features.report が true の ときだけ (info) => Island.askReport(info) を わたす） }
 */
export function mountQuestion(root, question, opts = {}) {
  injectCss();
  const q = question, maker = BUILD[q.kind];
  if (!maker) throw new Error('quiz-kit：しらない kind ' + q.kind);
  root.innerHTML = '';
  const box = h('div', 'qk' + (opts.theme === 'island' ? ' qk-island' : '')); box.dataset.kind = q.kind; root.appendChild(box);
  if (q.prompt) box.appendChild(h('div', 'qk-prompt', rich(q.prompt)));
  const md = mediaEl(q.media); if (md) box.appendChild(md);
  // ふりがなの 出し方
  const fmode = opts.furigana || 'show';
  const setRuby = (on) => box.classList.toggle('noruby', !on);
  if (fmode === 'hide') setRuby(false);
  if (fmode === 'button' && /\{[^|{}]+\|[^{}]+\}/.test(JSON.stringify(q))) {
    const rb = h('button', 'qk-rubybtn', 'ふりがな'); rb.type = 'button'; box.classList.add('hasruby');
    const sync = () => { rb.setAttribute('aria-pressed', String(rubyOn)); setRuby(rubyOn); };
    rb.addEventListener('click', () => { rubyOn = !rubyOn; sync(); }); box.prepend(rb); sync();
  }
  const area = h('div'); box.appendChild(area);
  const notes = h('div'); box.appendChild(notes);
  let locked = false, tries = 0, hintsUsed = 0, revealed = false, part;
  const kit = {
    goBtn: null,
    update: () => { if (kit.goBtn) kit.goBtn.disabled = locked || !part.ready(); opts.onReady?.(!locked && part.ready()); },
    submit: () => submit(),
    note: (html) => { notes.appendChild(h('div', 'qk-ans', html)); },
    finishSelf: (v) => { box.querySelectorAll('.qk-self .qk-b').forEach((b) => (b.disabled = true)); finish({ correct: null, score: null, self: v }); },
  };
  part = maker(q, () => submit(), kit);
  area.appendChild(part.el);
  if (!part.auto) {
    const go = h('button', 'qk-go', esc(opts.goLabel || q.goLabel || (part.selfCheck ? 'みほんを みる' : 'こたえる'))); go.type = 'button';
    go.addEventListener('click', () => submit()); box.appendChild(go); kit.goBtn = go;
  }
  part.init?.();
  kit.update();
  // 問題番号（14-11。0.6.0）：右下に 小さく。先生が「こ1-024 が おかしい」と 言える ように
  let lastValue;
  const showNo = q.no && opts.showNo !== false;
  if (showNo || typeof opts.report === 'function') {
    const nb = h('div', 'qk-no', showNo ? '<span>もんだい ' + esc(q.no) + '</span>' : '');
    if (q.no) nb.dataset.no = q.no;
    if (typeof opts.report === 'function') {
      // 0.7.0：🐞 ほうこく（14-11）。答えた あとなら その 答え、まだなら いま えらんで いる もの
      const bb = h('button', 'qk-bug', '🐞 ほうこく'); bb.type = 'button'; bb.setAttribute('aria-label', 'もんだいの ほうこく（おかしい ところを しらせる）');
      bb.addEventListener('click', () => {
        let v = lastValue; if (v === undefined) { try { if (part.ready()) v = part.value(); } catch { /* */ } }
        opts.report({ no: q.no || '', id: q.id || '', tag: q.tag || '', kind: q.kind, answer: v === undefined ? '' : answerText(q, v) });
      });
      nb.appendChild(bb);
    }
    box.appendChild(nb);
  }

  function finish(res) {
    const r = { id: q.id, no: q.no, tag: q.tag, kind: q.kind, correct: res.correct, score: res.score, value: part.value(), hintsUsed, tries, revealed };
    lastValue = r.value;
    if (res.self) r.self = res.self;
    if (res.reason) r.reason = res.reason; // 'reduce'（約分が たりない）・'mixed'（帯分数に していない）など。値は あって いる
    opts.onAnswer?.(r);
  }
  function submit() {
    if (locked || !part.ready()) return;
    locked = true; tries++; box.classList.add('lock'); part.lockInput?.(true); kit.update();
    if (part.selfCheck) { part.afterSubmit(); if (kit.goBtn) kit.goBtn.style.display = 'none'; return; }
    const res = part.judge(part.value());
    part.mark(res);
    setTimeout(() => finish(res), opts.flash ?? FLASH);
  }
  // 0.7.2：矢印キーで 答え（えらぶ ボタン・ヒント など）の あいだを 見た目の とおりに うごく。Enter・スペースで おす。
  // 0.7.3：答えの はしで おすと、同じ 小窓の 中の 島の ボタン（「ヒント」「✕ やめる」など）へ。そこから ↓ などで 答えに もどる。
  // 島が 自分で 矢印を つかう（preventDefault する・ほかへ うごかす）ときは 何も しない ので、二重に うごかない
  const FOCUSABLE = 'button:not([disabled]),a[href],[tabindex="0"]';
  const shown = (x) => x.getClientRects().length && !x.closest('[hidden],[inert]') && getComputedStyle(x).visibility !== 'hidden';
  const scope = () => { // box を ふくむ 小窓（いちばん 外の position:fixed の 親）。なければ box の 親
    let s = null; for (let el = box.parentElement; el && el !== document.body; el = el.parentElement) if (getComputedStyle(el).position === 'fixed') s = el;
    return s || box.parentElement || box;
  };
  const onArrow = (e) => {
    if (e.defaultPrevented || !box.isConnected || document.body.classList.contains('bgr-open') || document.body.classList.contains('pk-open')) return;
    const t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    const before = document.activeElement;
    setTimeout(() => {
      if (e.defaultPrevented || document.activeElement !== before || !box.isConnected) return;
      const items = [...box.querySelectorAll(FOCUSABLE)].filter(shown); // 答えた あとは 答えの ボタンが おせない ことも ある（0 こでも よい）
      const sc = scope();
      if (before && before !== document.body && !sc.contains(before)) return; // ほかの 小窓に いる
      const all = [...sc.querySelectorAll(FOCUSABLE)].filter(shown); // 島の「つぎへ」「ヒント」「✕ やめる」も ふくむ
      if (!all.length) return;
      if (!all.includes(before)) { (items[0] || all[0]).focus(); return; }
      // 問題の 中では 答えの あいだを 先に。島の ボタン（つぎへ・✕ やめる）から ↑↓ は 問題の 中へ もどる のを 先に（← → は となりの 島の ボタンへ）
      const toBox = box.contains(before) || /^Arrow(Up|Down)$/.test(e.key);
      const nx = (toBox && items.length && nearest(items, before, e.key)) || nearest(all, before, e.key);
      if (nx) { nx.focus(); try { nx.scrollIntoView({ block: 'nearest' }); } catch { /* */ } }
    }, 0);
  };
  const onKey = (e) => {
    if (/^(Arrow(Up|Down|Left|Right)|Tab)$/.test(e.key)) box.classList.remove('qk-quiet'); // 0.7.5：矢印・Tab を 押したら「いま ここ」の わくを 見せる
    if (/^Arrow(Up|Down|Left|Right)$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { onArrow(e); return; }
    if (locked || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    if (part.key?.(e)) { e.preventDefault(); return; }
    if (e.key === 'Enter' && kit.goBtn && !kit.goBtn.disabled && document.activeElement === document.body) { e.preventDefault(); submit(); }
  };
  document.addEventListener('keydown', onKey);
  // 0.7.8：横 1行の 短い 選択肢は ボタンの 幅を そろえる（いちばん 広い ものに。grid の 1fr）。1行に 入らない ときは 2×2。ふりがなの ある 選択肢と ない 選択肢で 字の 高さを そろえる（ふりがなの 場所の 分だけ 下がらない。先生の きまり 2026-12-10・国語の 島 こ3-925）
  const fitShort = (o) => {
    if (o.classList.contains('qk-short')) { o.classList.remove('qk-2x2'); let a = o.parentElement; while (a && a !== document.body && getComputedStyle(a).overflowX === 'visible') a = a.parentElement; const lim = Math.min(document.documentElement.clientWidth, a && a !== document.body ? a.clientWidth : 1e9) - 16; if (o.scrollWidth > o.clientWidth + 1 || o.offsetWidth > lim + 1 || [...o.children].some((b) => b.scrollWidth > b.clientWidth + 1 || [...b.children].some((t) => t.scrollWidth > t.clientWidth + 1))) o.classList.add('qk-2x2'); } // 0.7.9：ボタンの 中身が はみ出す ときも 2×2（英語の 島の 報告）
    const ts = [...o.querySelectorAll('.qk-b>.qk-t')]; ts.forEach((t) => t.classList.toggle('qk-hasrb', !!t.querySelector('ruby')));
    const rb = ts.filter((t) => t.classList.contains('qk-hasrb')), nr = ts.filter((t) => !t.classList.contains('qk-hasrb'));
    o.classList.remove('qk-rb'); o.style.removeProperty('--qk-rt');
    if (rb.length && nr.length) { const d = Math.round(Math.max(...rb.map((t) => t.offsetHeight)) - Math.max(...nr.map((t) => t.offsetHeight))); if (d > 0 && !o.classList.contains('qk-wrap')) { o.style.setProperty('--qk-rt', d + 'px'); o.classList.add('qk-rb'); } }
  };
  // 0.7.11：中くらいの 選択肢。1行に 入らなければ、横 1行（2・3つ）は たて 1列に、それでも 入らなければ 折り返す
  const fitMid = (o) => {
    if (!o.classList.contains('qk-mid')) return;
    if (!o.hasAttribute('data-nofit')) { o.setAttribute('data-nofit', ''); [...o.children].forEach((b) => { b.style.fontSize = b.style.overflowWrap = b.style.paddingLeft = b.style.paddingRight = ''; delete b.dataset.fitBase; delete b.dataset.fitPad; }); } // 字の 大きさを ボタンごとに かえない（fit-text を 止める）
    const n = o.children.length, over = () => [...o.querySelectorAll('.qk-b>.qk-t')].some((t) => t.scrollWidth > t.clientWidth + 1 || t.parentElement.scrollWidth > t.parentElement.clientWidth + 1);
    o.classList.remove('qk-midwrap', 'qk-mid1', 'qk-mid2', 'qk-mid3', 'qk-mid4'); o.classList.add(n === 4 ? 'qk-mid4' : n === 3 ? 'qk-mid3' : 'qk-mid2');
    if (n === 4 && over()) { o.classList.remove('qk-mid4'); o.classList.add('qk-mid2'); } // 0.7.12：4つは まず 横 1行（短い 選択肢と 同じ）。入らない ときに 2×2（たてが せまい 画面で「こたえる」が 下に はみ出した。算数の 島 v0.53.2）
    if (over() && n !== 4) { o.classList.remove('qk-mid2', 'qk-mid3'); o.classList.add('qk-mid1'); }
    if (over()) o.classList.add('qk-midwrap');
  };
  const markWrap = () => box.querySelectorAll('.qk-opts.qk-ch').forEach((o) => { fitMid(o); const ts = [...o.querySelectorAll('.qk-b>.qk-t')]; o.classList.remove('qk-rb'); o.classList.toggle('qk-wrap', ts.some((t) => t.offsetHeight > parseFloat(getComputedStyle(t).lineHeight || '0') * (t.querySelector('ruby') ? 2 : 1.5))); fitShort(o); }); // 0.7.6：2行に なる 選択肢が あれば 文を 番号の すぐ 右から 左そろえ（国語の 島の 案）
  requestAnimationFrame(markWrap); if (window.ResizeObserver) { const ro = new ResizeObserver(() => markWrap()); ro.observe(box); }
  box.classList.add('qk-quiet'); // 0.7.5：はじめの 答えに わくを 出さない（えらんだ ように 見える ため。英語の 島の 指摘）
  setTimeout(() => (part.focus ? part.focus() : null), 0);

  return {
    question: q,
    /** つぎの ヒントを 出す */
    hint() {
      const hs = q.hints || []; if (hintsUsed >= hs.length) return null;
      const s = hs[hintsUsed++];
      if (opts.showHint !== false) (opts.hintTarget || notes).appendChild(h('div', 'qk-hint', `<b>ヒント${hs.length > 1 ? hintsUsed : ''}</b>　` + rich(s)));
      return s;
    },
    get hintsLeft() { return Math.max(0, (q.hints || []).length - hintsUsed); },
    /** もう いちど 答える（まちがえた ところを けして、ロックを とく） */
    retry() { locked = false; box.classList.remove('lock'); part.lockInput?.(false); part.clear(); kit.update(); part.focus?.(); },
    /** 正しい 答えを 見せる */
    reveal() { revealed = true; locked = true; box.classList.add('lock'); part.showAnswer(); kit.update(); },
    focus() { part.focus?.(); },
    destroy() { document.removeEventListener('keydown', onKey); root.innerHTML = ''; },
  };
}

installFitText(); // へんな 改行を なくす（共通 0.4.2）
