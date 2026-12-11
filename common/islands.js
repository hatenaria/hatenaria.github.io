// islands.js — ハテナリアの 島の 一覧（共通 0.4.9〜。ホームの 気球と、島の ききゅうはまの 両方で つかう）
// url・img は サイトの いちばん上（hatenaria.github.io/）から 見た 場所
// ならび（2026-12-01 依頼者）：学習指導要領の 教科の じゅん（こくご・しゃかい・さんすう・りか・えいご）
export const ISLANDS = [
  { id: 'kokugo', name: 'こくごの しま',   subject: 'kokugo', url: 'kokugo/', ready: true, color: '#e88a8a', icon: '📖', img: 'assets/home/isle_kokugo.webp?v=0.70.10' },
  { id: 'shakai', name: 'しゃかいの しま', subject: 'shakai', url: 'shakai/', ready: true, minGrade: 3, color: '#a58fd8', icon: '🗾', img: 'assets/home/isle_shakai.webp?v=0.70.10' },
  { id: 'math',   name: 'さんすうの しま', subject: 'math',   url: 'math/',   ready: true, color: '#f2b544', icon: '🔢', img: 'assets/home/isle_math.webp?v=0.70.10' },
  { id: 'rika',   name: 'りかの しま',     subject: 'rika',   url: 'rika/',   ready: true, color: '#5fb4e6', icon: '🔬', img: 'assets/home/isle_rika.webp?v=0.70.10' },
  { id: 'eigo',   name: 'えいごの しま',   subject: 'eigo',   url: 'eigo/',   ready: true, color: '#f29e5c', icon: '🔤', img: 'assets/home/isle_eigo.webp?v=0.70.10' },
];
/** 行けない わけ：'' なら 行ける／'soon' じゅんびちゅう／'grade' 学年が まだ／'closed' 先生が とじて いる */
export function islandWhy(is, { cls, grade } = {}) {
  if (!is.ready) return 'soon';
  if (is.minGrade && !cls?.teacher && (Number(grade) || 0) < is.minGrade) return 'grade';
  const closed = cls?.settings?.closedIslands || [];
  return closed.includes(is.id) ? 'closed' : '';
}
export const WHY_TEXT = { soon: 'じゅんびちゅう', grade: 'まだ 行けないよ', closed: 'いまは おやすみ' };
