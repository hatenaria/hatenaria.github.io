// しゃかいの しま：まとめテストの 観点（知識・技能＝chi／思考・判断・表現＝shi）
// きめ方（手順書 2章）：① 問題が q.kan を もって いれば それ（グラフの 理由など）
//   ② タグごと（まるごと 思考・判断・表現の タグ）③ 問いの ことばから（理由・目的・くふう・変化・はたらきかけ）④ のこりは 知識・技能
// 先生が 学校の 評価規準と てらして 直す ときは、KANTEN_FIX（問題の id ごと）に 書く。
const plain = (s) => String(s).replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
/** まるごと 思考・判断・表現の タグ（場面を 見て 判断する・分ける） */
export const KANTEN_TAG = {
  'sh.3s.kufu': 'shi',   // 店の くふうの 目的を 考える
  'sh.4k.3r': 'shi',     // 例を 3Rに 分ける
  'sh.4k.sonae': 'shi',  // 例を 自助・共助・公助に 分ける
  'sh.k.kenri': 'shi',   // 場面を 憲法の 権利に あてはめる
};
/** 先生が 直した 問題（id → 'chi' | 'shi'） */
export const KANTEN_FIX = {};
// 問いの ことば：理由・目的・くふう・変化・願い・はたらきかけ
const SHI_RE = /なぜ|理由|わけ|考えられる|何の ため|どんな ため|ため？|くふう|どう かわった|どう なった|どう した|こまって|願い(は|として)|取り組み|できる ことは|生かした|正しい 考え方|目的は|向いて いる|どんな ことを 考えた|どう する|よい ところ/;
// 用語を たずねる 問い（「〜の ために つくった きまりは？」など）は 知識・技能
const TERM_RE = /何と いう？|何という？|(法律|組織|機関|使い|使者|きまり|学問|制度|国|人形)は？$/;
export function kantenOf(q) {
  if (KANTEN_FIX[q.id]) return KANTEN_FIX[q.id];
  if (q.kan) return q.kan;
  if (KANTEN_TAG[q.tag]) return KANTEN_TAG[q.tag];
  const p = plain(q.prompt || '').trim();
  if (TERM_RE.test(p)) return 'chi';
  return SHI_RE.test(p) ? 'shi' : 'chi';
}
