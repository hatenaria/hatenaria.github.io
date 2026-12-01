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
TAGS['sh.r.shoin'] = { label: '書院造の 部屋', ruby: '{書院造|しょいんづくり}の {部屋|へや}', grade: 6, unit: 9 };
TAGS['sh.r.junban'] = { label: '時代の 順番', ruby: '{時代|じだい}の {順番|じゅんばん}', grade: 6 };
/** その 単元の タグ */
export const tagsOfUnit = (u) => Object.keys(TAGS).filter((t) => TAGS[t].unit === u);

// 時代の 名前（教科書の 年表の 順）
const ERAS = ['{縄文|じょうもん}', '{弥生|やよい}', '{古墳|こふん}', '{飛鳥|あすか}', '{奈良|なら}', '{平安|へいあん}', '{鎌倉|かまくら}', '{室町|むろまち}', '{安土桃山|あづちももやま}', '{江戸|えど}', '{明治|めいじ}', '{大正|たいしょう}', '{昭和|しょうわ}'];
const ERA_UNIT = [5, 5, 5, 6, 6, 7, 8, 9, 10, 11, 13, 14, 15]; // その 時代を 学ぶ さいしょの 単元
const yomiHead = (s) => { const m = /^\{[^|]+\|([^}]+)\}/.exec(s); return (m ? m[1] : s.replace(/\{([^|]+)\|[^}]+\}/g, '$1')).slice(0, 2); };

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
