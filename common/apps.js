// apps.js — ハテナリアの 小さな アプリ（とっくんの やかた・ちょうろうの こや）の 一覧（共通 0.4.5〜）
//
// しくみ
//  ・アプリは hatenaria.github.io/apps/<id>/ に おく（作者の 名前が 出ない・ずっと のこる）。
//  ・この 一覧に 1行 足すと、教科の 島の 2か所に 出る。
//     ① とっくんの やかた（島の たてもの）：その 島・その 学年の アプリが ぜんぶ ならぶ。
//     ② ちょうろうの こや（単元の コース一覧の わき）：units に 書いた 単元を ひらいた ときだけ 出る。
//       コースでは ないので、1-1・1-2 の 番号・宿題・記録は かわらない。
//  ・kind：'practice'（れんしゅう）／'explain'（かいせつ・しくみが わかる）
//  ・はじめは「見るだけ」（コイン・記録なし）。
//
// 島での 使い方
//   import { appsFor, appUrl } from 'https://hatenaria.github.io/common/apps.js?v=…';
//   appsFor({ subject: 'math', grade: 5 })                     // ① たてもの用：学年に あう もの ぜんぶ
//   appsFor({ subject: 'math', grade: 5, unit: 'math.g5.C.u13' }) // ② 単元用：その 単元に むすびつく もの だけ
//   location.href = appUrl(app);  // アプリに「🏝 しまに もどる」が 出て、今の 画面に もどれる

export const APPS_VERSION = '0.4.8';

/** @type {{id:string, subject:string, grades:number[], units?:string[], kind:'practice'|'explain', icon:string, title:string, about:string, path:string}[]} */
export const APPS = [
  {
    id: 'keisan-1min', subject: 'math', grades: [1, 2, 3, 4], kind: 'practice', icon: '⏱',
    title: 'けいさん 1分チャレンジ', about: '1分で 何問 とける？ たし算・ひき算・かけ算・わり算',
    path: 'apps/keisan-1min/',
  },
  {
    id: 'wariai', subject: 'math', grades: [5], units: ['math.g5.C.u13', 'math.g5.C.u17'], kind: 'explain', icon: '📏',
    title: 'わりあいナビ', about: '二重数直線で、わりあいの 3つの パターンを 考えよう',
    path: 'apps/wariai/',
  },
  {
    id: 'menseki', subject: 'math', grades: [4], units: ['math.g4.B.u14'], kind: 'explain', icon: '📐',
    title: '面積の 考え方ボード', about: 'L字の 形の 面積を、分ける・ひく の 3つの 考え方で',
    path: 'apps/menseki/',
  },
  {
    id: 'todofuken', subject: 'shakai', grades: [4], units: ['shakai.g4.u01'], kind: 'practice', icon: '🗾',
    title: '都道府県マスター', about: '47都道府県の 名前・県庁所在地・地方を おぼえよう',
    path: 'apps/todofuken/',
  },
  {
    id: 'mojimaru', subject: 'kokugo', grades: [1, 2], units: ['kokugo.g1.Z.w03', 'kokugo.g1.Z.w06'], kind: 'practice', icon: '🦉',
    title: 'もじまる ことばクエスト', about: 'かなづかいと カタカナで、アメリカの 50しゅうの シールを あつめよう',
    path: 'apps/mojimaru/',
  },
  {
    id: 'tsubun', subject: 'math', grades: [5], units: ['math.g5.A.frac'], kind: 'explain', icon: '🍰',
    title: '通分テープ図', about: '式を つくると テープ図が 出て、通分で 分け方が そろう ようすが 見える',
    path: 'apps/tsubun/',
  },
  {
    id: 'compass', subject: 'math', grades: [3, 4], units: ['math.g3.B.u7'], kind: 'explain', icon: '🧭',
    title: 'コンパスの つかいかた', about: 'コンパスの つかいかたと、もようの かきかたを 1手ずつ',
    path: 'apps/compass/',
  },
  {
    id: 'rekishi', subject: 'shakai', grades: [6], kind: 'practice', icon: '🏯',
    title: '歴史チャレンジタワー', about: '日本の 歴史の 4たくクイズで、タワーの てっぺんを めざそう',
    path: 'apps/rekishi/',
  },
  // ほかの アプリは、apps/ に おいてから ここに 足す（units に 単元IDを 書く）
];

const BASE = 'https://hatenaria.github.io/';

export function appsFor({ subject, grade, unit } = {}) {
  return APPS.filter((a) => (!subject || a.subject === subject)
    && (!grade || a.grades.includes(Number(grade)))
    && (!unit || (a.units || []).includes(unit)));
}

/** アプリを ひらく URL。from（もどる 先）は 今の 画面。ハテナリアの 中の URL だけ わたす */
export function appUrl(app, from = location.href) {
  const u = new URL(app.path, BASE);
  try { if (new URL(from).origin === new URL(BASE).origin) u.searchParams.set('from', from); } catch { /* むし */ }
  return u.href;
}
