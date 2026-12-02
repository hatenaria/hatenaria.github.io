// しゃかいの しま：6年 れきしの とう（東京書籍 6年 歴史編の 12の 小単元）
// 1かい＝縄文〜平安（sh6-05〜07）、2かい＝鎌倉〜江戸（sh6-08〜12）、3かい＝明治〜戦後（sh6-13〜16）、屋上＝開いた 時代を まぜた 総まとめ
import { HIST } from './hist6.js';
import { SHOIN_PARTS, shoinSvg } from './shoin.js';

const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const UNIT_NAMES = {
  5: ['縄文のむらから古墳のくにへ', '{縄文|じょうもん}の むらから {古墳|こふん}の くにへ'],
  6: ['天皇中心の国づくり', '{天皇|てんのう}{中心|ちゅうしん}の {国|くに}づくり'],
  7: ['貴族のくらし', '{貴族|きぞく}の くらし'],
  8: ['武士の世の中へ', '{武士|ぶし}の {世|よ}の{中|なか}へ'],
  9: ['今に伝わる室町文化', '{今|いま}に {伝|つた}わる {室町|むろまち}{文化|ぶんか}'],
  10: ['戦国の世から天下統一へ', '{戦国|せんごく}の {世|よ}から {天下統一|てんかとういつ}へ'],
  11: ['江戸幕府と政治の安定', '{江戸幕府|えどばくふ}と {政治|せいじ}の {安定|あんてい}'],
  12: ['町人の文化と新しい学問', '{町人|ちょうにん}の {文化|ぶんか}と {新|あたら}しい {学問|がくもん}'],
  13: ['明治の国づくりを進めた人々', '{明治|めいじ}の {国|くに}づくりを {進|すす}めた {人々|ひとびと}'],
  14: ['世界に歩み出した日本', '{世界|せかい}に {歩|あゆ}み{出|だ}した {日本|にっぽん}'],
  15: ['長く続いた戦争と人々のくらし', '{長|なが}く {続|つづ}いた {戦争|せんそう}と {人々|ひとびと}の くらし'],
  16: ['新しい日本、平和な日本へ', '{新|あたら}しい {日本|にっぽん}、{平和|へいわ}な {日本|にっぽん}へ'],
};
const pad = (u) => String(u).padStart(2, '0');

// タグ：単元ごとに「人物」と「できごと・ことば」（問題が 2問 以上 ある ものだけ）
export const TAGS = {};
for (const u of Object.keys(UNIT_NAMES).map(Number)) {
  for (const [k, nm] of [['j', '人物'], ['d', 'できごと']]) {
    if (HIST.filter((q) => q.u === u && q.k === k).length < 2) continue;
    TAGS[`sh.r.${k}.${pad(u)}`] = { label: `${nm}（${UNIT_NAMES[u][0]}）`, ruby: `${k === 'j' ? '{人物|じんぶつ}' : 'できごと'}（${UNIT_NAMES[u][1]}）`, grade: 6, unit: u };
  }
}
TAGS['sh.r.mono.05'] = { label: 'ものを 見て 考える（縄文のむらから古墳のくにへ）', ruby: 'ものを {見|み}て {考|かんが}える（{縄文|じょうもん}の むらから {古墳|こふん}の くにへ）', grade: 6, unit: 5 };
TAGS['sh.r.shoin'] = { label: '書院造の 部屋', ruby: '{書院造|しょいんづくり}の {部屋|へや}', grade: 6, unit: 9 };
TAGS['sh.r.junban'] = { label: '時代の 順番', ruby: '{時代|じだい}の {順番|じゅんばん}', grade: 6 };
/** その 単元の タグ */
export const tagsOfUnit = (u) => Object.keys(TAGS).filter((t) => TAGS[t].unit === u);

// 時代の 名前（教科書の 年表の 順）
const ERAS = ['{縄文|じょうもん}', '{弥生|やよい}', '{古墳|こふん}', '{飛鳥|あすか}', '{奈良|なら}', '{平安|へいあん}', '{鎌倉|かまくら}', '{室町|むろまち}', '{安土桃山|あづちももやま}', '{江戸|えど}', '{明治|めいじ}', '{大正|たいしょう}', '{昭和|しょうわ}'];
const ERA_UNIT = [5, 5, 5, 6, 6, 7, 8, 9, 10, 11, 13, 14, 15]; // その 時代を 学ぶ さいしょの 単元
const yomiHead = (s) => { const m = /^\{[^|]+\|([^}]+)\}/.exec(s); return (m ? m[1] : s.replace(/\{([^|]+)\|[^}]+\}/g, '$1')).slice(0, 2); };

// ---------- ものを 見て 考える（画像依頼セット08 の 絵。教科書で 形を 確かめて 描いた もの） ----------
const CARD_V = '0.9.0';
const cimg = (id) => `assets/card/reki_${id}.webp?v=${CARD_V}`;
const card0 = (id) => ({ img: cimg(id), alt: '' }); // 名前を 書くと 答えが わかるので、絵だけ
const pic = (id) => ({ html: `<div class="sh-map"><img src="${cimg(id)}" alt="" style="width:min(100%,280px);height:auto"></div>` });
const MONO = {
  'sh.r.mono.05': [
    { pick: 'jomon_doki', w: ['yayoi_doki', 'haniwa', 'dotaku'], q: '{縄文土器|じょうもんどき}は どれ？', h: '{表面|ひょうめん}に {縄目|なわめ}の もようが あるよ。', e: '{縄文土器|じょうもんどき}は あつみが あり、{縄目|なわめ}の もようが ついて いるよ。' },
    { pick: 'yayoi_doki', w: ['jomon_doki', 'dotaku', 'haniwa'], q: '{弥生土器|やよいどき}は どれ？', h: 'うすくて かたく、もようが {少|すく}ないよ。', e: '{弥生土器|やよいどき}は {縄文土器|じょうもんどき}より うすくて かたく、もようの {少|すく}ない つぼが {多|おお}いよ。' },
    { pick: 'haniwa', w: ['dogu', 'jomon_doki', 'yayoi_doki'], q: '{古墳|こふん}の まわりに ならべられた はにわは どれ？', h: '{人|ひと}や {馬|うま}、つつの {形|かたち}の ものが あるよ。', e: 'はにわは、{古墳|こふん}の まわりや {上|うえ}に ならべられた {土|つち}の {焼|や}き{物|もの}だよ。' },
    { pick: 'dogu', w: ['haniwa', 'dotaku', 'yayoi_doki'], q: '{縄文時代|じょうもんじだい}に つくられた {土|つち}の {人形|にんぎょう}（{土偶|どぐう}）は どれ？', h: '{人|ひと}の {形|かたち}を した {小|ちい}さな {人形|にんぎょう}だよ。', e: '{土偶|どぐう}は、ゆたかな めぐみや {安全|あんぜん}を いのって つくられたと {考|かんが}えられて いるよ。' },
    { pick: 'takayuka', w: ['tateana', 'kofun', 'kaizuka'], q: 'とれた {米|こめ}を たくわえた {高床倉庫|たかゆかそうこ}は どれ？', h: '{床|ゆか}が {高|たか}い ところに あるよ。', e: '{高床倉庫|たかゆかそうこ}は、しめりけや ねずみから {米|こめ}を {守|まも}る ため、{床|ゆか}を {高|たか}く して あるよ。' },
    { pick: 'tateana', w: ['takayuka', 'kofun', 'kaizuka'], q: '{地面|じめん}を ほって {屋根|やね}を かけた、たて{穴住居|あなじゅうきょ}は どれ？', h: '{地面|じめん}に {近|ちか}い ところに {床|ゆか}が あるよ。', e: 'たて{穴住居|あなじゅうきょ}は、{縄文時代|じょうもんじだい}から {人々|ひとびと}が くらした {家|いえ}だよ。' },
    { img: 'dotaku', q: '{弥生時代|やよいじだい}に まつりに {使|つか}われた、この {青銅器|せいどうき}を {何|なん}と いう？', a: '{銅|どう}たく', w: ['{土偶|どぐう}', 'はにわ', '{石包丁|いしぼうちょう}'], h: 'つりがねのような {形|かたち}だよ。', e: '{銅|どう}たくは、{米|こめ}が よく とれるように いのる まつりに {使|つか}われたと {考|かんが}えられて いるよ。' },
    { img: 'ishibocho', q: 'この {石包丁|いしぼうちょう}は、{何|なに}に {使|つか}った？', a: 'いねの {穂|ほ}を つみとる', w: ['{大|おお}きな {木|き}を {切|き}りたおす', '{土器|どき}に もようを つける', 'けものの {皮|かわ}を はぐ'], h: '{手|て}に もって いる ものに {注目|ちゅうもく}しよう。', e: 'ひもに {指|ゆび}を {通|とお}して もち、{親指|おやゆび}で いねの {穂|ほ}を {刃|は}に おしあてて つみとったよ。{米|こめ}づくりが {広|ひろ}まった {弥生時代|やよいじだい}の {道具|どうぐ}だよ。' },
    { img: 'takayuka', q: '{高床倉庫|たかゆかそうこ}の {柱|はしら}に ついた {丸|まる}い {板|いた}（ねずみ{返|がえ}し）は、{何|なん}の ため？', a: 'ねずみが のぼって {米|こめ}を {食|た}べないように', w: ['{雨|あめ}の {水|みず}が {倉庫|そうこ}に {入|はい}らないように', '{柱|はしら}を きれいに かざる ため', '{人|ひと}が すわって {休|やす}む ため'], h: '{名前|なまえ}に ヒントが あるよ。', e: 'ねずみ{返|がえ}しで、ねずみが {柱|はしら}を のぼれないように して、{大切|たいせつ}な {米|こめ}を {守|まも}ったよ。' },
    { img: 'kaizuka', q: 'このように、{貝|かい}がらや {骨|ほね}、こわれた {土器|どき}が つもった あとを {何|なん}と いう？', a: '{貝塚|かいづか}', w: ['{古墳|こふん}', 'たて{穴住居|あなじゅうきょ}', '{高床倉庫|たかゆかそうこ}'], h: '{貝|かい}が つもって {塚|つか}（もり{上|あ}がった ところ）に なったよ。', e: '{貝塚|かいづか}から、{縄文時代|じょうもんじだい}の {人々|ひとびと}が {何|なに}を {食|た}べて いたかが わかるよ。' },
    { img: 'kofun', q: 'この {形|かたち}の {古墳|こふん}を {何|なん}と いう？', a: '{前方後円墳|ぜんぽうこうえんふん}', w: ['{貝塚|かいづか}', 'たて{穴住居|あなじゅうきょ}', '{高床倉庫|たかゆかそうこ}'], h: '{前|まえ}が {四角|しかく}、{後|うし}ろが {円|まる}い {形|かたち}だよ。', e: '{前方後円墳|ぜんぽうこうえんふん}は、{前|まえ}が {四角|しかく}く {後|うし}ろが {丸|まる}い、{日本|にっぽん}{独特|どくとく}の {古墳|こふん}だよ。' },
    { img: 'kofun', q: 'このような {大|おお}きな {古墳|こふん}は、だれの {墓|はか}？', a: '{各地|かくち}の {王|おう}や {豪族|ごうぞく}', w: ['ふつうの {農民|のうみん}', '{外国|がいこく}から {来|き}た {商人|しょうにん}', '{江戸時代|えどじだい}の {大名|だいみょう}'], h: 'たくさんの {人|ひと}を {働|はたら}かせる {力|ちから}を もって いた {人|ひと}だよ。', e: '{大|おお}きな {古墳|こふん}は、{人々|ひとびと}を まとめる {力|ちから}を もった {王|おう}や {豪族|ごうぞく}の {墓|はか}だよ。' },
    { img: 'jomon_doki', q: 'この {土器|どき}が つくられた {時代|じだい}は？', a: '{縄文時代|じょうもんじだい}', w: ['{弥生時代|やよいじだい}', '{古墳時代|こふんじだい}', '{奈良時代|ならじだい}'], h: '{表面|ひょうめん}の もようを {見|み}よう。', e: '{縄目|なわめ}の もようが ある {縄文土器|じょうもんどき}だね。' },
    { img: 'yayoi_doki', q: 'この {土器|どき}が つくられはじめた {時代|じだい}は？', a: '{弥生時代|やよいじだい}', w: ['{縄文時代|じょうもんじだい}', '{古墳時代|こふんじだい}', '{奈良時代|ならじだい}'], h: 'うすくて、もようが {少|すく}ないね。', e: 'うすくて かたい {弥生土器|やよいどき}だね。{米|こめ}づくりが {広|ひろ}まった ころに つくられたよ。' },
  ],
};
function monoQ(tag, o) {
  const { rnd } = o, list = MONO[tag];
  const av = list.filter((x, i) => !o.avoid?.has(tag + i)); const it = pick(av.length ? av : list, rnd); const i = list.indexOf(it); o.avoid?.add(tag + i);
  const id = `sh6-mono${tag.slice(-2)}-${i}`;
  if (it.pick) {
    const opts = shuffle([it.pick, ...it.w], rnd);
    return { tag, id, kind: 'choice', retry: true, prompt: it.q, options: opts.map(card0), answer: opts.indexOf(it.pick), hints: [it.h], expl: it.e };
  }
  const opts = shuffle([it.a, ...it.w], rnd);
  return { tag, id, kind: 'choice', retry: true, prompt: it.q, media: pic(it.img), options: opts, answer: opts.indexOf(it.a), hints: [it.h], expl: it.e };
}

/** o：{ rnd, avoid, units（屋上で まぜて よい 単元） } */
export function makeQuestion(tag, o) {
  const { rnd } = o;
  if (tag === 'sh.r.junban') {
    const ok = ERAS.map((e, i) => i).filter((i) => !o.units || o.units.includes(ERA_UNIT[i]));
    const idx = shuffle(ok.length >= 4 ? ok : ERAS.map((e, i) => i), rnd).slice(0, 4).sort((a, b) => a - b);
    return { tag, id: 'sh6-junban-' + idx.join('-'), kind: 'order', retry: true, prompt: '{時代|じだい}を {古|ふる}い じゅんに ならべよう。',
      items: idx.map((i) => ERAS[i] + '{時代|じだい}'), hints: ['{縄文|じょうもん}→{弥生|やよい}→{古墳|こふん}→{飛鳥|あすか}→{奈良|なら}→{平安|へいあん}→……と {続|つづ}くよ。', '{鎌倉|かまくら}→{室町|むろまち}→{安土桃山|あづちももやま}→{江戸|えど}→{明治|めいじ}→{大正|たいしょう}→{昭和|しょうわ}だよ。'] };
  }
  if (tag === 'sh.r.shoin') {
    // 書院造の 部屋（教科書 P.56）。今の 和室にも 見られる つくり
    const avail = SHOIN_PARTS.filter((x) => !o.avoid?.has('s' + x.id));
    const p = pick(avail.length ? avail : SHOIN_PARTS, rnd); o.avoid?.add('s' + p.id);
    const expl = `${p.ruby}だね。${p.expl}`;
    if (o.adv || rnd() < 0.5) {
      return { tag, id: `sh6-shoin-${p.id}-t`, kind: 'tap', width: 600, retry: true,
        prompt: `{書院造|しょいんづくり}の {部屋|へや}で、${p.ruby}は どこかな？ タップしよう。`, svg: shoinSvg({ tap: true }),
        areas: SHOIN_PARTS.map((x) => ({ ref: '#s-' + x.id, label: x.ruby })), answer: SHOIN_PARTS.indexOf(p), hints: [p.expl], expl };
    }
    const opts = shuffle(SHOIN_PARTS.map((x) => x.ruby), rnd);
    return { tag, id: `sh6-shoin-${p.id}`, kind: 'choice', retry: true, prompt: '{書院造|しょいんづくり}の {部屋|へや}の、{赤|あか}い わくの ところを {何|なん}と いうかな？',
      media: { html: `<div class="sh-map">${shoinSvg({ red: p.id })}</div>` }, options: opts, answer: opts.indexOf(p.ruby), hints: [p.expl], expl };
  }
  if (MONO[tag]) return monoQ(tag, o);
  const m = /^sh\.r\.([jd])\.(\d\d)$/.exec(tag); if (!m) throw new Error('しらない タグ ' + tag);
  const k = m[1], u = +m[2];
  const pool = HIST.filter((q) => q.u === u && q.k === k);
  const avail = pool.filter((q) => !o.avoid?.has('h' + q.n));
  const q = pick(avail.length ? avail : pool, rnd); o.avoid?.add('h' + q.n);
  const opts = shuffle([q.a, ...q.w], rnd);
  // 覚えて 答える 問題なので、まちがえたら すぐ 答え（13-1 の 例外）。ヒントは 読みの はじめ
  return { tag, id: `sh6-h${q.n}`, kind: 'choice', retry: false, prompt: q.q, options: opts, answer: opts.indexOf(q.a),
    hints: [`{答|こた}えは「${yomiHead(q.a)}……」で はじまるよ。`] };
}
