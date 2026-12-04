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

export const APPS_VERSION = '0.4.5';

/** @type {{id:string, subject:string, grades:number[], units?:string[], kind:'practice'|'explain', icon:string, title:string, about:string, path:string}[]} */
export const APPS = [
  {
    id: 'keisan-1min', subject: 'math', grades: [1, 2, 3, 4], kind: 'practice', icon: '⏱',
    title: 'けいさん 1分チャレンジ', about: '1分で 何問 とける？ たし算・ひき算・かけ算・わり算',
    path: 'apps/keisan-1min/',
  },
  // わりあいナビ・めんせき などは、アプリを apps/ に おいてから ここに 足す（units に 単元IDを 書く）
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
