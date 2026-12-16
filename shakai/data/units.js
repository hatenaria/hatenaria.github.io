// しゃかいの しま：単元と コース（東京書籍『新編 新しい社会』令和6年度版の 順）
// 単元ID：shakai.g（学年）.u（番号）（共通仕様書2-6）。コース：単元ID#番号（宿題・先生の 開け閉めに 使う）
// tags：そのコースで 出す つまずきの 種類（data/q-*.js の TAGS）。n：1回の 問題数
import { UNIT_NAMES, tagsOfUnit, nenTagsOfUnit, TAGS as TAGSH } from './q-hist6.js';
import { UNIT_NAMES6, UNIT_TAGS6, TAGS as TAGS6 } from './q-seiji6.js';
import { UNIT_NAMES5, UNIT_TAGS5, TAGS as TAGS5 } from './q-5ge.js';
import { UNIT_NAMES5J, UNIT_TAGS5J, TAGS as TAGS5J } from './q-5jou.js';
import { UNIT_REI5, TAGS as TAGS5R } from './q-5rei.js';
import { UNIT_NAMES4K, UNIT_TAGS4K, UNIT_REI4K, TAGS as TAGS4K } from './q-4kurashi.js';
import { UNIT_NAMES3, UNIT_TAGS3, TAGS as TAGS3 } from './q-3machi.js';
import { KT_UNIT, TAGS as TAGSKT } from './q-katachi.js';

export const PLACES_INFO = {
  oka: { name: '地図の おか', ruby: '{地図|ちず}の おか' },
  tou: { name: 'れきしの とう', ruby: 'れきしの とう' },
  nohara: { name: '国と町の 野原', ruby: '{国|くに}と{町|まち}の {野原|のはら}' },
  stadium: { name: 'とどうふけん スタジアム', ruby: 'とどうふけん スタジアム' },
  minato: { name: 'くらしの 港', ruby: 'くらしの {港|みなと}' },
};

export const UNITS = [
  {
    id: 'shakai.g3.u01', grade: 3, place: 'oka', name: '学校の まわり', ruby: '{学校|がっこう}の まわり', book: '東京書籍 3年 P.8〜17（方位・地図記号は P.10〜11・15・18〜19・23）',
    courses: [
      { id: 'shakai.g3.u01#1', name: '4つの 方位', ruby: '4つの {方位|ほうい}', tags: ['sh.houi4'] },
      { id: 'shakai.g3.u01#2', name: '8つの 方位', ruby: '8つの {方位|ほうい}', tags: ['sh.houi8'] },
      { id: 'shakai.g3.u01#3', name: '地図記号（たて物）', ruby: '{地図記号|ちずきごう}（たて{物|もの}）', tags: ['sh.kigo.tatemono'] },
      { id: 'shakai.g3.u01#4', name: '地図記号（田・畑・鉄道など）', ruby: '{地図記号|ちずきごう}（{田|た}・{畑|はたけ}など）', tags: ['sh.kigo.tochi'] },
      { id: 'shakai.g3.u01#5', name: '地図を 読む', ruby: '{地図|ちず}を {読|よ}む', tags: ['sh.chizu.yomi'] },
      { id: 'shakai.g3.u01#6', name: 'まとめ', ruby: 'まとめ', tags: ['sh.houi4', 'sh.houi8', 'sh.kigo.tatemono', 'sh.kigo.tochi', 'sh.chizu.yomi'], boss: true },
      // ➕ もっと 地図記号（教科書の 3年に ない 記号。extra：単元の ☆・まとめテストには 入れない。2026-12-11）
      { id: 'shakai.g3.u01#7', name: 'もっと 地図記号', ruby: 'もっと {地図記号|ちずきごう}', tags: ['sh.kigo.plus'], extra: 'plus' },
    ],
  },
  {
    id: 'shakai.g4.u01', grade: 4, place: 'stadium', name: '日本地図を 広げて', ruby: '{日本地図|にっぽんちず}を {広|ひろ}げて', book: '東京書籍 4年 P.10〜15',
    courses: [
      { id: 'shakai.g4.u01#1', name: '都道府県の 位置', ruby: '{都道府県|とどうふけん}の {位置|いち}', tags: ['sh.ken.ichi'] },
      { id: 'shakai.g4.u01#2', name: '都道府県の 名前', ruby: '{都道府県|とどうふけん}の {名前|なまえ}', tags: ['sh.ken.na'], form: 'choice' },
      { id: 'shakai.g4.u01#3', name: '都道府県の 名前を 書く', ruby: '{都道府県|とどうふけん}の {名前|なまえ}を {書|か}く', tags: ['sh.ken.na'], form: 'text' },
      { id: 'shakai.g4.u01#4', name: '都道府県庁所在地', ruby: '{都道府県庁所在地|とどうふけんちょうしょざいち}', tags: ['sh.ken.chosho'] },
      { id: 'shakai.g4.u01#5', name: '7つの 地方', ruby: '7つの {地方|ちほう}', tags: ['sh.ken.chiho'] },
      { id: 'shakai.g4.u01#6', name: 'まとめ', ruby: 'まとめ', tags: ['sh.ken.ichi', 'sh.ken.na', 'sh.ken.chosho', 'sh.ken.chiho'], boss: true },
    ],
  },
  {
    id: 'shakai.g5.u01', grade: 5, place: 'oka', name: '世界の 中の 国土', ruby: '{世界|せかい}の {中|なか}の {国土|こくど}', book: '東京書籍 5年上 P.8〜15',
    courses: [
      { id: 'shakai.g5.u01#1', name: '六つの 大陸', ruby: '{六|むっ}つの {大陸|たいりく}', tags: ['sh.tairiku'] },
      { id: 'shakai.g5.u01#2', name: '三つの 海洋', ruby: '{三|みっ}つの {海洋|かいよう}', tags: ['sh.kaiyo', 'sh.tairiku'] },
      { id: 'shakai.g5.u01#3', name: '緯度と 経度', ruby: '{緯度|いど}と {経度|けいど}', tags: ['sh.ido'] },
      { id: 'shakai.g5.u01#4', name: '日本の 位置と 広がり', ruby: '{日本|にっぽん}の {位置|いち}と {広|ひろ}がり', tags: ['sh.nihon.ichi'] },
      { id: 'shakai.g5.u01#5', name: '日本の 領土', ruby: '{日本|にっぽん}の {領土|りょうど}', tags: ['sh.ryodo'] },
      { id: 'shakai.g5.u01#7', name: '世界の 主な 国', ruby: '{世界|せかい}の {主|おも}な {国|くに}', tags: ['sh.kuni'] },
      { id: 'shakai.g5.u01#6', name: 'まとめ', ruby: 'まとめ', tags: ['sh.tairiku', 'sh.kaiyo', 'sh.ido', 'sh.nihon.ichi', 'sh.ryodo', 'sh.kuni'], boss: true },
    ],
  },
  // 3年：市の 様子（地図の おか）、農家・工場・店（くらしの 港）、火事・事故・うつりかわり（国と町の 野原）
  ...Object.keys(UNIT_NAMES3).map(Number).map((u) => {
    const id = 'shakai.g3.u' + String(u).padStart(2, '0'), tg = UNIT_TAGS3[u], [name, ruby, place, strand] = UNIT_NAMES3[u];
    const courses = tg.map((t, i) => ({ id: `${id}#${i + 1}`, name: TAGS3[t].label, ruby: TAGS3[t].ruby, tags: [t] }));
    if (tg.length > 1) courses.push({ id: `${id}#${tg.length + 1}`, name: 'まとめ', ruby: 'まとめ', tags: tg.slice(), boss: true });
    return { id, grade: 3, place, strand, name, ruby, book: '東京書籍 3年', courses };
  }),
  // 4年：水・ごみ（くらしの 港）、自然災害・伝統・文化・特色ある 地域（国と町の 野原）。strand は 学習マップの 列
  ...Object.keys(UNIT_NAMES4K).map(Number).map((u) => {
    const id = 'shakai.g4.u' + String(u).padStart(2, '0'), tg = UNIT_TAGS4K[u], [name, ruby, place, strand] = UNIT_NAMES4K[u];
    const courses = tg.map((t, i) => ({ id: `${id}#${i + 1}`, name: TAGS4K[t].label, ruby: TAGS4K[t].ruby, tags: [t] }));
    if (tg.length > 1) courses.push({ id: `${id}#${tg.length + 1}`, name: 'まとめ', ruby: 'まとめ', tags: tg.slice(), boss: true });
    const rei = UNIT_REI4K[u]; if (rei) courses.push({ id: `${id}#rei`, name: TAGS4K[rei].label, ruby: TAGS4K[rei].ruby, tags: [rei], extra: 'rei' });
    return { id, grade: 4, place, strand, name, ruby, book: '東京書籍 4年', courses };
  }),
  // 5年上：国土（u02〜07 国と町の 野原）、食料生産（u08〜11 くらしの 港）
  ...Object.keys(UNIT_NAMES5J).map(Number).map((u) => {
    const id = 'shakai.g5.u' + String(u).padStart(2, '0'), tg = UNIT_TAGS5J[u];
    const courses = tg.map((t, i) => ({ id: `${id}#${i + 1}`, name: TAGS5J[t].label, ruby: TAGS5J[t].ruby, tags: [t] }));
    if (tg.length > 1) courses.push({ id: `${id}#${tg.length + 1}`, name: 'まとめ', ruby: 'まとめ', tags: tg.slice(), boss: true });
    const rei = UNIT_REI5[u]; if (rei) courses.push({ id: `${id}#rei`, name: TAGS5R[rei].label, ruby: TAGS5R[rei].ruby, tags: [rei], extra: 'rei' });
    return { id, grade: 5, place: UNIT_NAMES5J[u][2], name: UNIT_NAMES5J[u][0], ruby: UNIT_NAMES5J[u][1], book: '東京書籍 5年上', courses };
  }),
  // 5年下：工業・情報（くらしの 港）、環境（国と町の 野原）。タグ 1つ＝1コース、2つ 以上なら さいごに まとめ
  ...Object.keys(UNIT_NAMES5).map(Number).map((u) => {
    const id = 'shakai.g5.u' + String(u).padStart(2, '0'), tg = UNIT_TAGS5[u];
    const courses = tg.map((t, i) => ({ id: `${id}#${i + 1}`, name: TAGS5[t].label, ruby: TAGS5[t].ruby, tags: [t] }));
    if (tg.length > 1) courses.push({ id: `${id}#${tg.length + 1}`, name: 'まとめ', ruby: 'まとめ', tags: tg.slice(), boss: true });
    const rei = UNIT_REI5[u]; if (rei) courses.push({ id: `${id}#rei`, name: TAGS5R[rei].label, ruby: TAGS5R[rei].ruby, tags: [rei], extra: 'rei' });
    return { id, grade: 5, place: UNIT_NAMES5[u][2], name: UNIT_NAMES5[u][0], ruby: UNIT_NAMES5[u][1], book: '東京書籍 5年下', courses };
  }),
  // 6年 くらしの 港：政治（u01〜04）と 国際（u17・18）。タグ 1つ＝1コース、2つ 以上なら さいごに まとめ
  ...Object.keys(UNIT_NAMES6).map(Number).map((u) => {
    const id = 'shakai.g6.u' + String(u).padStart(2, '0'), tg = UNIT_TAGS6[u];
    const courses = tg.map((t, i) => ({ id: `${id}#${i + 1}`, name: TAGS6[t].label, ruby: TAGS6[t].ruby, tags: [t] }));
    if (tg.length > 1) courses.push({ id: `${id}#${tg.length + 1}`, name: 'まとめ', ruby: 'まとめ', tags: tg.slice(), boss: true });
    return { id, grade: 6, place: 'minato', name: UNIT_NAMES6[u][0], ruby: UNIT_NAMES6[u][1], book: u >= 17 ? '東京書籍 6年 政治・国際編「世界の 中の 日本」' : '東京書籍 6年 政治・国際編「わたしたちの 生活と 政治」', courses };
  }),
  // 6年 れきしの とう（1かい：u05〜07、2かい：u08〜12、3かい：u13〜16）
  ...Object.keys(UNIT_NAMES).map(Number).map((u) => {
    const id = 'shakai.g6.u' + String(u).padStart(2, '0'), floor = u <= 7 ? 1 : u <= 12 ? 2 : 3;
    return { id, grade: 6, place: 'tou', floor, name: UNIT_NAMES[u][0], ruby: UNIT_NAMES[u][1], book: '東京書籍 6年 歴史編',
      courses: [{ id: id + '#1', name: 'れんしゅう', ruby: 'れんしゅう', tags: tagsOfUnit(u) },
        // 📅 年表で たしかめ：時代ごとの 年表の コース（extra：単元の ☆・まとめテストには 入れない。番号も ふやさない）
        ...nenTagsOfUnit(u).map((t) => ({ id: id + '#nen', name: TAGSH[t].label, ruby: TAGSH[t].ruby, tags: [t], extra: 'nen' }))] };
  }),
  {
    id: 'shakai.g6.ok', grade: 6, place: 'tou', floor: 4, name: '屋上（総まとめ）', ruby: '{屋上|おくじょう}（{総|そう}まとめ）', book: '東京書籍 6年 歴史編',
    courses: [
      { id: 'shakai.g6.ok#1', name: '時代の 順番', ruby: '{時代|じだい}の {順番|じゅんばん}', tags: ['sh.r.junban'], mix: 'open' },
      { id: 'shakai.g6.ok#2', name: '総まとめ', ruby: '{総|そう}まとめ', tags: [], mix: 'open', boss: true },
    ],
  },
];
// 🧩 むすぶ・分ける（いろいろな 答え方）：単元の さいごに 足す（前からの コースの 番号は かえない）。コースIDは `単元ID#musubu`（#kt は 国語の かきとりテストの 目印なので つかわない。v0.27.1）
// 2026-12-16 かえた：コースを 足すと 一覧が ごちゃごちゃ するので（先生）、単元の まとめ（なければ 最後の ふつうの コース）に 2問ずつ まぜる。
// 前の コースID（単元ID#musubu）は もう ない
for (const u of UNITS) {
  const t = KT_UNIT[u.id]; if (!t) continue;
  const reg = u.courses.filter((c) => !c.extra && !c.mix);
  const c = reg.find((x) => x.boss) || reg[reg.length - 1];
  if (c) c.kt = t;
}
