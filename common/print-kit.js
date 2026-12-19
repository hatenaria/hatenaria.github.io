// ハテナリア 共通部品：紙の プリント（print-kit.js・共通仕様書 14-12）
// 島が もつ 問題（quiz-kit の 形）を、A4 の「もんだい」と「こたえと かいせつ」の ページに して 印刷する。
//   import { openPrint } from '../common/print-kit.js?v=…';
//   openPrint({ title: 'さんすう ふくしゅう プリント', sub: '2年 たし算（くりあがり）', questions: [...] });
//
// layout：'yoko'（ふつう。A4 たて・よこ書き）| 'tate'（国語の 漢字テスト。A4 よこ・たて書き。kind:'kanji'）
// questions の それぞれに explain（かいせつ。ふりがなは {漢字|よみ}）を 入れると、こたえの ページに 出る。
// 紙に できない 問題（読み上げを 聞く など）は 入れない（入って いたら はぶいて、skipped に 数を 返す）。
// 子どもが 見る 画面の ことばは、ひらがな・カタカナだけ。

import { rich, answerText } from './quiz-kit.js?v=0.79.1';
const isBack = (e) => e.key === 'Escape' || (e.key === 'Backspace' && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') && !e.target?.isContentEditable); // 0.4.9：Backspace でも もどる・とじる

export const PRINT_KIT_VERSION = '0.4.2'; // 0.4.2：図を 読みこんでから ページわり（算数の 島の 報告）。 0.4.0：読みの 紙に 10問・font:'kyokasho'。0.3.0：paperInline・paperCols・1cm 方眼・傍線は 右
const KANA = ['ア', 'イ', 'ウ', 'エ', 'オ', 'カ', 'キ', 'ク', 'ケ', 'コ', 'サ', 'シ'];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const list = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);
const optText = (o) => (o && typeof o === 'object' ? (o.img ? `<img src="${esc(o.img)}" alt="${esc(o.alt || '')}">` : '') + (o.label != null ? rich(o.label) : '') : rich(o));

const CSS = `
.pk-bg{position:fixed;inset:0;z-index:9700;background:#6b7a86;overflow:auto;font-family:"Zen Maru Gothic","Hiragino Maru Gothic ProN","BIZ UDPGothic","Meiryo",sans-serif}
.pk-bar{position:sticky;top:0;z-index:2;display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap;padding:10px;background:#fffaf0;box-shadow:0 2px 0 rgba(0,0,0,.15)}
.pk-bar button{min-height:56px;padding:0 22px;border:0;border-radius:16px;font:inherit;font-size:19px;font-weight:700;cursor:pointer;color:#3a3226}
.pk-bar .pk-go{background:#ffd66b;box-shadow:0 4px 0 #d9a93a}.pk-bar .pk-x{background:#efe6d2}
.pk-bar label{font-size:17px;font-weight:700;display:flex;align-items:center;gap:6px;color:#3a3226}
.pk-bar input{width:24px;height:24px}
.pk-bar button:focus-visible,.pk-bar input:focus-visible{outline:5px solid #3b82f6;outline-offset:3px}
.pk-note{font-size:15px;color:#7a6d56}
.pk-pages{padding:16px 0 40px}
.pk-page{background:#fff;color:#222;margin:0 auto 18px;box-shadow:0 4px 14px rgba(0,0,0,.25);box-sizing:border-box;position:relative;overflow:hidden;
  font-family:"BIZ UDPGothic","Hiragino Kaku Gothic ProN","Meiryo",sans-serif;line-height:1.7}
.pk-page{display:flex;flex-direction:column}
.pk-yoko .pk-page{width:210mm;height:297mm;padding:12mm 14mm 14mm}
.pk-tate .pk-page{width:297mm;height:210mm;padding:10mm 12mm 14mm}
.pk-kyo .pk-page{font-family:"UD デジタル 教科書体 N-R","UD Digi Kyokasho N-R","UDDigiKyokashoN-R","UD デジタル 教科書体 NK-R","UD Digi Kyokasho NK-R","Klee One","BIZ UDPGothic","Hiragino Kaku Gothic ProN","Meiryo",sans-serif}
.pk-head{flex:none;display:flex;align-items:flex-end;flex-wrap:wrap;gap:4px 10px;border-bottom:2px solid #333;padding-bottom:4px;margin-bottom:8px}
.pk-head h1{font-size:18pt;margin:0;flex:1 1 auto;line-height:1.3}.pk-fs{display:flex;gap:12px;margin-left:auto}.pk-head h1 small{display:block;font-size:10.5pt;font-weight:400;color:#555}
.pk-head .pk-f{font-size:11pt;white-space:nowrap}.pk-head .pk-f span{display:inline-block;border-bottom:1px solid #333;min-width:34mm;height:7mm;vertical-align:bottom}
.pk-head .pk-f span.s{min-width:12mm}
.pk-ans .pk-head{border-color:#c0392b}.pk-ans .pk-head h1{color:#c0392b}
.pk-foot{position:absolute;left:0;right:0;bottom:4mm;text-align:center;font-size:9pt;color:#888}
.pk-qs{flex:1;min-height:0;overflow:hidden;display:flex;flex-wrap:wrap;align-content:flex-start}
.pk-yoko .pk-q{width:100%;box-sizing:border-box}.pk-yoko .pk-q.c2{width:50%;padding-right:4mm}.pk-yoko .pk-q.c3{width:33.33%;padding-right:3mm}
.pk-q{break-inside:avoid;margin:0 0 5mm;font-size:12.5pt}
.pk-q .pk-p{display:flex;gap:6px}.pk-q .pk-n{font-weight:700;flex:none;min-width:8mm}
.pk-q .pk-no{font-size:8pt;color:#999;margin-left:6px;white-space:nowrap}
.pk-body{margin-left:8mm}
.pk-media{margin:2mm 0}.pk-media img,.pk-media svg{max-width:100%;max-height:70mm}
.pk-media table,.pk-tbl{border-collapse:collapse;margin:1mm 0}.pk-media td,.pk-media th,.pk-tbl td,.pk-tbl th{border:1px solid #444;padding:1mm 3mm;font-size:11pt}
.pk-opts{display:flex;flex-wrap:wrap;gap:2mm 7mm;margin-top:1mm}.pk-opts img{max-height:22mm;vertical-align:middle}
.pk-box{display:inline-block;border:1.5px solid #333;min-width:26mm;height:10mm;vertical-align:middle;margin:0 1mm;border-radius:1mm}
.pk-box.w{min-width:60mm}.pk-box.s{min-width:12mm}
.pk-lines{border-bottom:1px dashed #999;height:9mm}
.pk-page{-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pk-space{margin:1.5mm 0 0;border:1px solid #ccc;border-radius:1mm}
.pk-space.g{border:1px solid #9fb0bd;border-radius:0;box-sizing:border-box;background-color:#fff;
  background-image:linear-gradient(#9fb0bd .3mm,transparent .3mm),linear-gradient(90deg,#9fb0bd .3mm,transparent .3mm),linear-gradient(#dfe5ea .2mm,transparent .2mm),linear-gradient(90deg,#dfe5ea .2mm,transparent .2mm);
  background-size:10mm 10mm,10mm 10mm,5mm 5mm,5mm 5mm;background-position:-.15mm -.15mm}
.pk-fr{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 1mm}
.pk-fr .pk-box{min-width:12mm;height:8mm;margin:0}.pk-fl{display:block;width:15mm;border-top:1.5px solid #333;margin:1mm 0}
.pk-fa{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;line-height:1.1;margin:0 .5mm}.pk-fa i{font-style:normal;border-top:1.3px solid currentColor;padding-top:.3mm;min-width:1.2em;text-align:center}
.pk-match{display:grid;grid-template-columns:auto 22mm auto;row-gap:3mm;align-items:center;width:max-content}.pk-match .d{font-size:14pt}
.pk-say{font-size:10pt;color:#777}
.pk-ans .pk-q{margin-bottom:3.5mm;font-size:11.5pt}
.pk-a{color:#c0392b;font-weight:700}
.pk-ex{color:#333;font-size:10.5pt;margin-top:.5mm;padding-left:3mm;border-left:3px solid #f0c3bc}
.pk-ex b{color:#c0392b}
.pk-score{float:right;font-size:11pt;border:1.5px solid #333;border-radius:2mm;padding:1mm 4mm}
/* たて書き（漢字テスト） */
.pk-tate .pk-qs{writing-mode:vertical-rl;display:block}
.pk-tate .pk-q{font-size:20pt;margin:0;padding:3mm 1.5mm;border-left:1px dotted #bbb;line-height:1.7;box-sizing:border-box;inline-size:100%}
.pk-tate .pk-n{font-size:11pt;font-weight:700;text-combine-upright:all;display:inline-block;margin-bottom:3mm}
.pk-tate ruby{ruby-position:over}
.pk-tate .pk-k{text-decoration:underline;text-underline-position:right;text-decoration-thickness:1.5px;text-underline-offset:2px}
.pk-tate rt.pk-blank{font-size:min(calc(var(--pk-masu,13mm) * .62),7.6mm);line-height:1.15;margin-left:1.5mm;border:1.3px solid #333;letter-spacing:.2em;color:transparent;padding:0 .5mm}
.pk-tate .pk-sq{display:inline-block;border:1.5px solid #333;width:var(--pk-masu,13mm);height:var(--pk-masu,13mm);margin:.6mm 0;box-sizing:border-box;font-size:calc(var(--pk-masu,13mm) * .72);line-height:calc(var(--pk-masu,13mm) - 1mm);text-align:center;vertical-align:middle}
.pk-tate rt{font-size:10pt}
.pk-tate .pk-ans rt.pk-blank,.pk-ans .pk-tate rt.pk-blank{color:#c0392b;border-color:#c0392b}
.pk-tate .pk-ans .pk-sq{color:#c0392b;border-color:#c0392b}
@media print{
  body>*:not(.pk-bg){display:none!important}
  html,body{background:#fff!important;margin:0!important}
  .pk-bg{position:static;background:#fff;overflow:visible}
  .pk-bar{display:none}
  .pk-pages{padding:0}
  .pk-page{margin:0;box-shadow:none;break-after:page}
  .pk-page:last-child{break-after:auto}
  .pk-hideans .pk-ans{display:none}
}
`;
function injectCss() {
  if (document.getElementById('pk-css')) return;
  const st = document.createElement('style'); st.id = 'pk-css'; st.textContent = CSS; document.head.appendChild(st);
}

/** 紙に できるか（読み上げを 聞くだけの 問題は できない） */
export function printable(q) {
  if (!q || !q.kind) return false;
  if (q.paper === false) return false;
  const media = list(q.media);
  if (media.some((m) => (m.say || m.audio) && !m.text) && !q.paperPrompt) return false; // 聞かないと とけない
  return ['choice', 'multi', 'tf', 'order', 'match', 'group', 'number', 'text', 'fill', 'pick', 'tap', 'write', 'kanji'].includes(q.kind);
}

// ---------------------------------------------------------------- よこ書き：もんだい
function imgSrcs(html) {
  const t = document.createElement('textarea'), out = new Set();
  for (const m of html.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g)) { t.innerHTML = m[1]; out.add(t.value); }
  return [...out];
}
function mediaHtml(q) {
  let s = '';
  for (const m of list(q.media)) {
    if (m.img) s += `<img src="${esc(m.img)}" alt="${esc(m.alt || '')}">`;
    else if (m.table) { const t = m.table; s += '<table>' + (t.head ? '<tr>' + t.head.map((c) => '<th>' + rich(c) + '</th>').join('') + '</tr>' : '') + (t.rows || []).map((r) => '<tr>' + r.map((c) => '<td>' + rich(c) + '</td>').join('') + '</tr>').join('') + '</table>'; }
    else if (m.html) s += m.html;
    else if (m.text) s += `<div>${rich(m.text)}</div>`;
  }
  if (q.kind === 'tap') s += q.svg ? q.svg.replace(/<svg /, `<svg style="width:${Math.min(q.width || 400, 520) * 0.26}mm" `) : q.img ? `<img src="${esc(q.img)}" alt="${esc(q.alt || '')}">` : '';
  return s ? `<div class="pk-media">${s}</div>` : '';
}
const HOW = {
  choice: 'きごうを ○で かこもう。', multi: 'あてはまる ものを ぜんぶ ○で かこもう。', tf: '○か ×を 書こう。',
  order: 'じゅんばんに なるように、□に 1から 番号を 書こう。', match: '線で むすぼう。', group: 'なかまに 分けて、きごうを 書こう。',
  tap: '図の 中の あてはまる ところを ○で かこもう。', pick: '本文から 書きぬこう。',
};
function bodyHtml(q) {
  const how = q.paperHow || HOW[q.kind] || '';
  let b = '';
  switch (q.kind) {
    case 'choice': case 'multi':
      b = `<div class="pk-opts">${(q.options || []).map((o, i) => `<span>${KANA[i]}　${optText(o)}</span>`).join('')}</div>`; break;
    case 'tf': b = '<span class="pk-box s"></span>'; break;
    case 'order': b = `<div class="pk-opts">${shuffleFixed(q.items || [], q.id).map((o) => `<span><span class="pk-box s"></span>${optText(o)}</span>`).join('')}</div>`; break;
    case 'match': {
      const L = q.pairs.map((p) => p[0]), R = shuffleFixed(q.pairs.map((p) => p[1]), q.id);
      b = `<div class="pk-match">${L.map((l, i) => `<span>${rich(l)}　<span class="d">●</span></span><span></span><span><span class="d">●</span>　${rich(R[i])}</span>`).join('')}</div>`; break;
    }
    case 'group':
      b = `<div class="pk-opts">${q.items.map((x, i) => `<span>${KANA[i]}　${optText(x)}</span>`).join('')}</div>` +
        `<table class="pk-tbl"><tr>${q.groups.map((g) => `<th>${rich(g)}</th>`).join('')}</tr><tr>${q.groups.map(() => '<td style="height:12mm;min-width:40mm"></td>').join('')}</tr></table>`; break;
    case 'number':
      if (q.paperInline) break; // 0.3.0：答えらんは 問いの 文の よこ（inlineBox）
      if (q.form === 'remainder') b = '<span class="pk-box"></span> あまり <span class="pk-box"></span>';
      else if (q.form === 'fraction') b = fracBox(q.mixed !== 'no') + (q.unit ? ' ' + rich(q.unit) : '');
      else b = `<span class="pk-box"></span>${q.unit ? ' ' + rich(q.unit) : ''}`;
      break;
    case 'text': b = `<span class="pk-box w"></span>${q.unit ? ' ' + rich(q.unit) : ''}`; break;
    case 'pick': b = `<div class="pk-media" style="border:1px solid #999;padding:2mm 3mm">${rich(String(q.text || '').replace(/\//g, ''))}</div><span class="pk-box w"></span>`; break;
    case 'write': b = '<div class="pk-lines"></div><div class="pk-lines"></div><div class="pk-lines"></div>'; break;
    case 'fill': {
      // えらぶ あなが ある ときだけ (1)(2) の 番号を つける（時と 分、商と あまり などは 番号なし）
      const lab = (q.blanks || []).some((bl) => bl.options);
      b = `<div>${rich(q.text || '').replace(/\[\[(\d+)\]\]/g, (m, i) => { const bl = q.blanks[+i] || {}; return (bl.fraction ? fracBox(bl.mixed === true) : `<span class="pk-box${bl.options || bl.small ? ' s' : ''}">　</span>`) + (lab ? `<small>(${+i + 1})</small>` : ''); })}</div>`;
      const ch = (q.blanks || []).map((bl, i) => (bl.options ? `<div>(${i + 1}) ${bl.options.map((o, j) => KANA[j] + ' ' + optText(o)).join('　')}</div>` : '')).join('');
      if (ch) b += `<div class="pk-opts" style="display:block">${ch}</div>`;
      break;
    }
    default: b = '';
  }
  // ひっ算などを 書く 空き（paperSpace：mm。paperGrid：true で 5mm の 方眼）
  // 方眼は 1cm（5mm ごとに うすい 線）。大きさは 1cm の 倍数に そろえる。よこはばは ならべる 数で きまる
  let sp = '';
  if (Number(q.paperSpace) > 0) {
    const hmm = Math.min(150, Number(q.paperSpace)), cols = Number(q.paperCols) || 1;
    sp = q.paperGrid ? `<div class="pk-space g" style="height:${Math.ceil(hmm / 10)}cm;width:${cols === 3 ? 4 : cols === 2 ? 7 : 15}cm"></div>` : `<div class="pk-space" style="height:${hmm}mm"></div>`;
  }
  return (how ? `<div class="pk-say">${how}</div>` : '') + b + sp;
}
/** number の 答えらん（paperInline の ときは 問いの 文の よこに 出す） */
function numBox(q) {
  const u = q.unit ? ' ' + rich(q.unit) : '';
  if (q.form === 'remainder') return '<span class="pk-box"></span> あまり <span class="pk-box"></span>';
  if (q.form === 'fraction') return fracBox(q.mixed !== 'no') + u;
  return '<span class="pk-box"></span>' + u;
}
/** 分数の 答えらん（分子の □、線、分母の □。whole で 帯分数の 整数の □ も） */
function fracBox(whole) {
  return (whole ? '<span class="pk-box s"></span>' : '') + '<span class="pk-fr"><span class="pk-box s"></span><span class="pk-fl"></span><span class="pk-box s"></span></span>';
}
/** '1 1/2'・'3/4'・'2' を 上下の 分数で 見せる（こたえの ページ） */
export function fracHtml(v) {
  const m = String(v ?? '').trim().match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  if (!m) return esc(v);
  return (m[1] ? esc(m[1]) : '') + `<span class="pk-fa"><span>${esc(m[2])}</span><i>${esc(m[3])}</i></span>`;
}
// 「線で むすぼう」の みぎがわは、問題ごとに いつも 同じ ならび（こたえの ページと そろえる）
function shuffleFixed(a, seed) {
  let h = 0; for (const c of String(seed || 'x')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [r[i], r[j]] = [r[j], r[i]]; }
  if (r.every((x, i) => x === a[i]) && r.length > 1) r.push(r.shift());
  return r;
}

// ---------------------------------------------------------------- よこ書き：こたえ
/** 正しい こたえを 文字に（紙の こたえの ページ用） */
export function rightAnswer(q) {
  if (q.paperAnswer) return rich(q.paperAnswer);
  switch (q.kind) {
    case 'choice': case 'multi': return list(q.answer).map((i) => KANA[i] + '（' + esc(answerText(q, i)) + '）').join('、');
    case 'tf': return q.answer ? '○' : '×';
    case 'order': return (q.items || []).map((x, i) => (i + 1) + ' ' + esc(answerText({ kind: 'order', items: q.items }, [i]))).join(' → ');
    case 'match': return q.pairs.map((p) => rich(p[0]) + '―' + rich(p[1])).join('、');
    case 'group': return q.groups.map((g, gi) => rich(g) + '：' + q.items.map((x, i) => (x.group === gi ? KANA[i] : '')).filter(Boolean).join('・')).join('　');
    case 'number':
      if (q.form === 'remainder' && Array.isArray(q.answer)) return esc(q.answer[0]) + ' あまり ' + esc(q.answer[1]);
      if (q.form === 'fraction') return fracHtml(list(q.answer)[0]) + (q.unit ? ' ' + rich(q.unit) : '');
      return esc(list(q.answer)[0]) + (q.unit ? ' ' + rich(q.unit) : '');
    case 'text': return list(q.answer).map(esc).join(' または ') + (q.unit ? ' ' + rich(q.unit) : '');
    case 'pick': return list(q.answer).map(esc).join(' または ');
    case 'fill': { // 文の 中の あなに 答えを 入れて 見せる
      const one = (bl) => (bl.options ? KANA[bl.options.indexOf(bl.answer)] + '（' + rich(bl.answer) + '）' : bl.fraction ? fracHtml(list(bl.answer)[0]) : esc(list(bl.answer)[0]));
      return '<span style="color:#222;font-weight:400">' + rich(q.text || '').replace(/\[\[(\d+)\]\]/g, (m, i) => `<span class="pk-a" style="text-decoration:underline">${one((q.blanks || [])[+i] || {})}</span>`) + '</span>';
    }
    case 'tap': { const a = q.areas ? q.areas[q.answer]?.label : [...String(q.svg || '').matchAll(/data-area="([^"]+)"/g)].map((m) => m[1])[q.answer]; return rich(a || ''); }
    case 'write': return rich(q.model || '') + (q.points ? '<br><small>' + q.points.map((p) => '・' + rich(typeof p === 'string' ? p : p.label)).join('<br>') + '</small>' : '');
    default: return '';
  }
}

// ---------------------------------------------------------------- たて書き（漢字テスト）
// kind:'kanji'：{ mode:'read'|'write', text:'あさ、[[山|やま]]に のぼる。' }。[[漢字|よみ]] が 問う ところ。{漢字|よみ} は ふつうの ふりがな
function kanjiHtml(q, ans) {
  const t = esc(q.text || '').replace(/\{([^|{}]+)\|([^{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
  return t.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, (m, kan, yomi) => {
    if (q.mode === 'write') {
      const sq = [...kan].map((c) => `<span class="pk-sq">${ans ? c : ''}</span>`).join('');
      return `<ruby>${sq}<rt>${yomi}</rt></ruby>`;
    }
    return `<ruby><span class="pk-k">${kan}</span><rt class="pk-blank">${ans ? yomi : yomi.replace(/./g, '　')}</rt></ruby>`;
  });
}

// ---------------------------------------------------------------- ページ
function head(o, ans, total) {
  return `<div class="pk-head"><h1>${ans ? 'こたえと かいせつ' : rich(o.title || 'プリント')}<small>${ans ? rich(o.title || '') + (o.sub ? '　' + rich(o.sub) : '') : rich(o.sub || '')}</small></h1>` +
    (ans ? '' : `<div class="pk-fs"><div class="pk-f">　がつ　　にち</div>${o.name === false ? '' : '<div class="pk-f">なまえ <span></span></div>'}<div class="pk-f"><span class="s"></span> ／ ${total}</div></div>`) + '</div>';
}
function qHtml(o, q, n) {
  if (o.layout === 'tate') return `<div class="pk-q"><span class="pk-n">${n}</span>${kanjiHtml(q, false)}</div>`;
  const inl = q.paperInline && q.kind === 'number' ? ' ' + numBox(q) : '';
  const cl = Number(q.paperCols) === 2 ? ' c2' : Number(q.paperCols) === 3 ? ' c3' : '';
  return `<div class="pk-q${cl}"><div class="pk-p"><span class="pk-n">(${n})</span><div>${rich(q.paperPrompt || q.prompt || '')}${inl}${q.no ? `<span class="pk-no">${esc(q.no)}</span>` : ''}</div></div><div class="pk-body">${mediaHtml(q)}${bodyHtml(q)}</div></div>`;
}
function aHtml(o, q, n) {
  if (o.layout === 'tate') return `<div class="pk-q"><span class="pk-n">${n}</span>${kanjiHtml(q, true)}</div>`;
  return `<div class="pk-q"><div class="pk-p"><span class="pk-n">(${n})</span><div><span class="pk-a">${rightAnswer(q)}</span>${q.no ? `<span class="pk-no">${esc(q.no)}</span>` : ''}${q.explain ? `<div class="pk-ex"><b>かいせつ</b>　${rich(q.explain)}</div>` : ''}</div></div></div>`;
}
/** 問題を ページに つめる（入りきらなければ 次の ページへ）。ページの 数を 返す */
function fill(box, o, blocks, ans, total) {
  const tate = o.layout === 'tate', start = box.children.length;
  let page = null, qs = null, onPage = 0;
  const newPage = () => {
    page = document.createElement('section'); page.className = 'pk-page' + (ans ? ' pk-ans' : '');
    page.innerHTML = head(o, ans, total) + '<div class="pk-qs"></div><div class="pk-foot"></div>';
    box.appendChild(page); qs = page.querySelector('.pk-qs'); onPage = 0;
  };
  const over = () => (tate ? qs.scrollWidth > qs.clientWidth + 1 : qs.scrollHeight > qs.clientHeight + 1);
  newPage();
  for (const html of blocks) {
    qs.insertAdjacentHTML('beforeend', html);
    if (over() && onPage > 0) { const last = qs.lastElementChild; newPage(); qs.appendChild(last); }
    onPage++;
    if (o.perPage && onPage >= o.perPage && html !== blocks[blocks.length - 1]) { newPage(); }
  }
  const pages = [...box.children].slice(start);
  pages.forEach((pg, k) => { pg.querySelector('.pk-foot').textContent = (ans ? 'こたえ ' : '') + (k + 1) + ' ／ ' + pages.length + '　ハテナリア'; });
  return pages.length;
}

/**
 * プリントの 画面を ひらく（「🖨 いんさつ する」で 印刷）。
 * @param o { title, sub?, questions, layout?:'yoko'|'tate', answers?:'page'|'none', name?:false, perPage?, masu?:mm, sections?:[{ sub, questions }], font?:'kyokasho', onClose? }
 * @returns { skipped, close() }
 */
export function openPrint(o = {}) {
  injectCss();
  // 0.3.0：sections で 1回に 何まいかの プリント（例：読みの 紙と 書きの 紙）。番号・点・ページは プリントごと
  const secs = (o.sections ? list(o.sections) : [{ sub: o.sub, questions: o.questions }]).map((x) => { const a = list(x.questions); return { ...o, ...x, qs: a.filter(printable), n: a.length }; });
  const qs = secs.flatMap((x) => x.qs), skipped = secs.reduce((t, x) => t + x.n - x.qs.length, 0);
  const back = document.activeElement;
  const bg = document.createElement('div'); bg.className = 'pk-bg ' + (o.layout === 'tate' ? 'pk-tate' : 'pk-yoko'); bg.setAttribute('data-island', 'print');
  // 0.4.0：教科書体。Windows は UD デジタル 教科書体、ない 端末（Chromebook など）は ウェブフォントの Klee One（0.4.1・依頼者の 決定）。
  // Klee One は 使う 字の ぶんだけ 読みこむ（UD デジタル 教科書体が ある 端末では 読みこまない）
  if (o.font === 'kyokasho') {
    bg.classList.add('pk-kyo');
    if (!document.getElementById('pk-klee')) { const l = document.createElement('link'); l.id = 'pk-klee'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Klee+One:wght@400;600&display=swap'; document.head.appendChild(l); }
  }
  if (Number(o.masu) > 0) bg.style.setProperty('--pk-masu', Math.min(25, Math.max(8, Number(o.masu))) + 'mm'); // 書きの ますの 大きさ（mm。0.3.0）
  bg.innerHTML = `<div class="pk-bar" role="toolbar" aria-label="プリント">
      <button type="button" class="pk-go">🖨 いんさつ する</button>
      <label><input type="checkbox" class="pk-withans" checked> こたえも いんさつ</label>
      <button type="button" class="pk-x">✕ とじる</button>
      ${skipped ? `<span class="pk-note">きいて とく もんだい ${skipped}もんは かみに できないので はぶいたよ</span>` : ''}
    </div><div class="pk-pages">${qs.length ? '' : '<p style="color:#fff;text-align:center;font-size:20px">プリントに できる もんだいが ないよ</p>'}</div>`;
  document.body.appendChild(bg);
  let ready = Promise.resolve();
  if (qs.length) {
    const box = bg.querySelector('.pk-pages');
    const qB = secs.map((x) => x.qs.map((q, i) => qHtml(x, q, i + 1))), aB = o.answers !== 'none' ? secs.map((x) => x.qs.map((q, i) => aHtml(x, q, i + 1))) : null;
    const build = () => {
      if (!bg.isConnected) return;
      secs.forEach((x, k) => x.qs.length && fill(box, x, qB[k], false, x.qs.length));
      if (aB) secs.forEach((x, k) => x.qs.length && fill(box, x, aB[k], true, x.qs.length));
    };
    // 0.4.2：図（img）を 読みこんでから ページわり（読みこむ 前だと 高さ 0 で 数えて、ページの 下の 問題が 切れて いた。算数の 島の 報告）。読みこめない ときも 5秒で わる
    const srcs = imgSrcs([...qB.flat(), ...(aB ? aB.flat() : [])].join(''));
    if (srcs.length) {
      box.innerHTML = '<p class="pk-wait" style="color:#fff;text-align:center;font-size:20px">じゅんびちゅう…</p>';
      ready = Promise.race([Promise.all(srcs.map((u) => { const im = new Image(); im.src = u; return im.decode().catch(() => {}); })), new Promise((r) => setTimeout(r, 5000))])
        .then(() => { box.innerHTML = ''; build(); });
    } else build();
  } document.body.classList.add('pk-open'); // 島の キー操作は pk-open の あいだ 休む
  // ページの 向き（たて書きは A4 よこ）
  const pg = document.createElement('style'); pg.id = 'pk-page'; pg.textContent = `@page{size:A4 ${o.layout === 'tate' ? 'landscape' : 'portrait'};margin:0}`;
  document.getElementById('pk-page')?.remove(); document.head.appendChild(pg);
  if (o.answers === 'none') bg.querySelector('.pk-withans').closest('label').remove();
  const go = bg.querySelector('.pk-go');
  let closed = false;
  function close() {
    if (closed) return; closed = true;
    window.removeEventListener('keydown', key, true);
    bg.remove(); pg.remove(); document.body.classList.remove('pk-open');
    try { back?.focus?.({ preventScroll: true }); } catch { /* */ }
    o.onClose?.();
  }
  go.addEventListener('click', async () => {
    bg.classList.toggle('pk-hideans', !(bg.querySelector('.pk-withans')?.checked ?? false));
    // 字が そろってから 刷る（読みこめない ときも 3秒で 刷る）
    await ready;
    try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]); } catch { /* */ }
    window.print();
  });
  bg.querySelector('.pk-x').addEventListener('click', close);
  function key(e) {
    if (isBack(e)) { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (!bg.contains(e.target)) { e.stopPropagation(); e.preventDefault(); go.focus(); return; }
    e.stopPropagation();
    if (e.key === 'Tab') { // バーの 中だけで まわる
      const f = [...bg.querySelectorAll('.pk-bar button,.pk-bar input')], k = f.indexOf(document.activeElement);
      if (e.shiftKey && k <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }
  window.addEventListener('keydown', key, true);
  go.focus({ preventScroll: true });
  return { skipped, count: qs.length, close, el: bg };
}
