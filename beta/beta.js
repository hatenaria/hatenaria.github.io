// 0.70.0：ページの 中から うつした（CSP）
// アンケートの URL（フォームを 作ったら ここに 入れる）
const SURVEY = '';
const a = document.getElementById('survey');
if (SURVEY) a.href = SURVEY; else { a.classList.add('off'); a.textContent = '📝 アンケート（じゅんびちゅう）'; }
