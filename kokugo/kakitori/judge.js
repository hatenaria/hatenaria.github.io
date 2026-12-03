/* かきとり はんてい（ためしばん）
   字の形と書き順のデータ: KanjiVG（Ulrich Apel, CC BY-SA 3.0, https://kanjivg.tagaini.net）
   座標は KanjiVG と同じ 109×109 の箱で考える。 */
const KJ = (() => {
  const N = 32;          // くらべるときの点の数
  const MATCH = 15;      // 1画が「あっている」とみなす平均のずれ（109のうち）
  const END = 7;         // 画の はしが ほかの画に「つく」とみなすはば
  const GAP = 10;        // 「はなれすぎ」とみなすすきま
  let SWR = 0.75, SWM = 4; // 2画の 入れかわり：入れかえた ほうが これだけ よく 合えば 書きじゅんの まちがい
  const svgNS = 'http://www.w3.org/2000/svg';
  let host = null;

  function samplePath(d, n) {
    if (!host) {
      host = document.createElementNS(svgNS, 'svg');
      host.setAttribute('width', '0'); host.setAttribute('height', '0');
      host.style.position = 'absolute'; host.style.left = '-9999px';
      document.body.appendChild(host);
    }
    const p = document.createElementNS(svgNS, 'path');
    p.setAttribute('d', d); host.appendChild(p);
    const L = p.getTotalLength(), out = [];
    for (let i = 0; i < n; i++) { const q = p.getPointAtLength(L * i / (n - 1)); out.push([q.x, q.y]); }
    host.removeChild(p);
    return out;
  }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const len2 = v => Math.hypot(v[0], v[1]);
  function arcLen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += len2(sub(pts[i], pts[i - 1])); return s; }
  function resample(pts, n) {
    if (pts.length < 2) return Array(n).fill(pts[0] || [0, 0]);
    const L = arcLen(pts); if (L === 0) return Array(n).fill(pts[0]);
    const out = [pts[0]]; let acc = 0, j = 1, step = L / (n - 1), target = step;
    while (out.length < n - 1 && j < pts.length) {
      const seg = len2(sub(pts[j], pts[j - 1]));
      if (acc + seg >= target) {
        const t = (target - acc) / seg;
        out.push([pts[j - 1][0] + t * (pts[j][0] - pts[j - 1][0]), pts[j - 1][1] + t * (pts[j][1] - pts[j - 1][1])]);
        target += step;
      } else { acc += seg; j++; }
    }
    while (out.length < n) out.push(pts[pts.length - 1]);
    return out;
  }
  function meanDist(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += len2(sub(a[i], b[i])); return s / a.length; }

  // 画の終わりの「はね」：画の進む向きと逆もどりする短い尾があるか
  function hookOf(pts) {
    const L = arcLen(pts); if (L < 8) return 0;
    const r = resample(pts, 64);
    const body = sub(r[Math.floor(64 * 0.85)], r[Math.floor(64 * 0.5)]);
    const bl = len2(body); if (bl < 1) return 0;
    const u = [body[0] / bl, body[1] / bl];
    // いちばん先まで進んだ点（まがり角）
    let m = 0, best = -1e9;
    for (let i = 0; i < pts.length; i++) { const pr = pts[i][0] * u[0] + pts[i][1] * u[1]; if (pr > best) { best = pr; m = i; } }
    const tail = pts.slice(m); const tl = arcLen(tail);
    if (tl < 2.5) return 0;
    const tv = sub(pts[pts.length - 1], pts[m]);
    const cos = (tv[0] * u[0] + tv[1] * u[1]) / (len2(tv) || 1);
    return cos < -0.17 ? tl : 0;   // 100°より大きく折り返していれば はね
  }

  // 2本の画の関係：X=交わる（どちらも先が出る） T=つく N=はなれる
  function segInt(p, p2, q, q2) {
    const r = sub(p2, p), s = sub(q2, q), d = r[0] * s[1] - r[1] * s[0];
    if (Math.abs(d) < 1e-9) return null;
    const qp = sub(q, p), t = (qp[0] * s[1] - qp[1] * s[0]) / d, u = (qp[0] * r[1] - qp[1] * r[0]) / d;
    return (t >= 0 && t <= 1 && u >= 0 && u <= 1) ? [t, u] : null;
  }
  function cum(pts) { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + len2(sub(pts[i], pts[i - 1]))); return c; }
  function ptSegDist(p, a, b) {
    const ab = sub(b, a), ap = sub(p, a), l = ab[0] * ab[0] + ab[1] * ab[1];
    const t = l ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1]) / l)) : 0;
    return len2(sub(p, [a[0] + t * ab[0], a[1] + t * ab[1]]));
  }
  function minDist(A, B) {
    let m = 1e9;
    for (const p of A) for (let j = 1; j < B.length; j++) m = Math.min(m, ptSegDist(p, B[j - 1], B[j]));
    for (const p of B) for (let j = 1; j < A.length; j++) m = Math.min(m, ptSegDist(p, A[j - 1], A[j]));
    return m;
  }
  // 2本の画の関係。hit=交わる点があるか、pa/pb=その点から それぞれの画の近いほうの はしまでの長さ（つき出しの長さ）
  function relation(A, B) {
    const ca = cum(A), cb = cum(B), La = ca[ca.length - 1], Lb = cb[cb.length - 1];
    let hit = null;
    for (let i = 1; i < A.length && !hit; i++) for (let j = 1; j < B.length; j++) {
      const r = segInt(A[i - 1], A[i], B[j - 1], B[j]);
      if (r) { hit = [ca[i - 1] + r[0] * (ca[i] - ca[i - 1]), cb[j - 1] + r[1] * (cb[j] - cb[j - 1])]; break; }
    }
    if (hit) return { hit: true, pa: Math.min(hit[0], La - hit[0]), pb: Math.min(hit[1], Lb - hit[1]), La, Lb, d: 0 };
    const d = minDist(A, B);
    const near = (q, P) => { let m = 1e9; for (let j = 1; j < P.length; j++) m = Math.min(m, ptSegDist(q, P[j - 1], P[j])); return m; };
    return { hit: false, pa: 0, pb: 0, La, Lb, d,
      endA: Math.min(near(A[0], B), near(A[A.length - 1], B)) < d + 4, endB: Math.min(near(B[0], A), near(B[B.length - 1], A)) < d + 4 };
  }

  // テンプレート
  const cache = {};
  function tmpl(k) {
    if (cache[k]) return cache[k];
    const S = KDATA[k].s.map(s => {
      const dense = samplePath(s.d, 64);
      return { type: s.t, pts: resample(dense, N), dense, len: arcLen(dense), hook: hookOf(dense) > 0 };
    });
    const rel = {};
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) rel[i + '-' + j] = relation(S[i].dense, S[j].dense);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    S.forEach(s => s.dense.forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }));
    return (cache[k] = { S, rel, box: [x0, y0, x1, y1] });
  }

  // 1画をくらべる
  function compare(k, user, i, done) {
    const T = tmpl(k).S, u = resample(user, N), ur = u.slice().reverse();
    const f = meanDist(u, T[i].pts), r = meanDist(ur, T[i].pts);
    if (f < MATCH) {
      // 合って いる はんいでも、まだ 書いて いない あとの 画に ずっと よく 合えば 書きじゅんの まちがい
      // （正しく 書いた 画では この 比が 0.7 より 小さく なった ことは ない。入れかえた 画は 99%が 0.55 以下）
      for (let j = i + 1; j < T.length; j++) {
        if (done && done[j]) continue;
        const dj = meanDist(u, T[j].pts);
        if (dj < 0.6 * f && f - dj > 3) return { ok: false, why: 'jun', other: j, d: dj };
      }
      return { ok: true, d: f };
    }
    if (r < MATCH) return { ok: false, why: 'muki', d: r };
    let bj = -1, bd = 1e9;
    T.forEach((t, j) => { if (j !== i && !(done && done[j])) { const d = meanDist(u, t.pts); if (d < bd) { bd = d; bj = j; } } });
    if (bd < MATCH) return { ok: false, why: 'jun', other: bj, d: bd };
    return { ok: false, why: 'katachi', d: f };
  }

  // 近くに ある 2画の 書きじゅん：1画ずつ 見ると どちらも「合って いる」はんいに 入って しまう ことが ある
  // （言の 点と 横画、月の 中の 横画 など）。そこで 2画を 組で くらべ、入れかえた ほうが はっきり よく 合えば 書きじゅんの まちがいと する。
  // 決めた 数（SWR・SWM）は、1026字の ためし書き（正しい 8,208回・となりの 2画を 入れかえた 17,272回）で しらべた：
  // 正しい 字では「入れかえ／そのまま」の 比が いちばん 小さくて 1.75、入れかえた 字で 今まで 見のがして いたものは 大きくて 0.56。
  function swapCheck(k, strokes, dbg) {
    const S = tmpl(k).S, n = Math.min(S.length, strokes.length);
    const U = strokes.map(st => resample(st, N));
    const cost = (i, j) => meanDist(U[i], S[j].pts);
    let best = null;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (meanDist(S[i].pts, S[j].pts) > 3 * MATCH) continue;           // 遠い 画どうしは 1画ずつで わかる
      const id = cost(i, i) + cost(j, j), sw = cost(i, j) + cost(j, i);
      if (dbg) dbg.push([i, j, +id.toFixed(1), +sw.toFixed(1)]);
      if (sw < SWR * id && id - sw > SWM && (!best || id - sw > best[2])) best = [i, j, id - sw];
    }
    return best && [best[0], best[1]];
  }

  // 字全体を箱に合わせる（テストのとき。小さく書いても、ずれて書いてもよいように）
  function normalize(k, strokes) {
    const B = tmpl(k).box;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    strokes.forEach(s => s.forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }));
    const tw = B[2] - B[0], th = B[3] - B[1], uw = x1 - x0, uh = y1 - y0;
    let sc = Math.max(tw, th) / Math.max(uw, uh, 1);
    sc = Math.max(0.6, Math.min(1.8, sc));
    const ucx = (x0 + x1) / 2, ucy = (y0 + y1) / 2, tcx = (B[0] + B[2]) / 2, tcy = (B[1] + B[3]) / 2;
    return strokes.map(s => s.map(p => [tcx + (p[0] - ucx) * sc, tcy + (p[1] - ucy) * sc]));
  }

  // 交わり方・長さ・はね（書き順があっているときだけ見る）
  function shapeCheck(k, strokes) {
    const { S, rel } = tmpl(k), out = [];
    const U = strokes.map(s => resample(s, 64));
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
      const t = rel[i + '-' + j], u = relation(U[i], U[j]);
      const touchT = t.hit || t.d < 5;
      if (t.hit && t.pa >= 10 && t.pb >= 10) {                        // はっきり交わる画
        if (!u.hit || Math.min(u.pa, u.pb) < 1.5) out.push({ lv: 'x', key: 'X' + i + '-' + j, s: [i, j], m: `${i + 1}画目と ${j + 1}画目は 交わるよ。` });
      } else if (touchT) {                                              // つく画（どちらかの はしが もう一方に つく）
        const endA = t.hit ? t.pa < 7 : t.endA, endB = t.hit ? t.pb < 7 : t.endB;
        const corner = endA && endB;   // 角（はしどうしが つく）は ゆるめに
        const lim = (tp, L) => corner ? Math.max(14, tp + 12, 0.3 * L) : Math.max(9, tp + 8, 0.12 * L);
        const outA = u.hit && endA && u.pa >= lim(t.hit ? t.pa : 0, u.La);
        const outB = u.hit && endB && u.pb >= lim(t.hit ? t.pb : 0, u.Lb);
        if (outA || outB) out.push({ lv: 'x', key: 'P' + i + '-' + j, s: [i, j], m: outA && outB ? `${i + 1}画目と ${j + 1}画目が つき出て いるよ。` : `${(outA ? i : j) + 1}画目が つき出て いるよ。` });
        else if (!u.hit && u.d > GAP) out.push({ lv: 'x', key: 'G' + i + '-' + j, s: [i, j], m: `${i + 1}画目と ${j + 1}画目を つけよう。` });
      } else if (t.d >= 6 && u.hit && u.pa > 8 && u.pb > 8) {           // はなれている画が 大きく交わった
        out.push({ lv: 'x', key: 'N' + i + '-' + j, s: [i, j], m: `${i + 1}画目と ${j + 1}画目は 交わらないよ。` });
      }
    }
    // 上下に かさなる 横画どうしの 長い・短い（はっきり差がある ものだけ）
    const ends = s => [s.dense[0], s.dense[s.dense.length - 1]];
    const horiz = s => { const [a, b] = ends(s); return Math.abs(b[0] - a[0]) > 3 * Math.abs(b[1] - a[1]); };
    const span = s => { const xs = s.dense.map(p => p[0]); return [Math.min(...xs), Math.max(...xs), s.dense.reduce((a, p) => a + p[1], 0) / s.dense.length]; };
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
      if (!horiz(S[i]) || !horiz(S[j])) continue;
      const a = span(S[i]), b = span(S[j]);
      const ov = Math.min(a[1], b[1]) - Math.max(a[0], b[0]), short = Math.min(a[1] - a[0], b[1] - b[0]);
      if (ov < 0.6 * short || Math.abs(a[2] - b[2]) > 40) continue;
      // あいだに ほかの横画が はさまる組は くらべない（となりあう横画だけ）
      const between = S.some((s3, m) => m !== i && m !== j && horiz(s3) && (() => { const c = span(s3); return c[2] > Math.min(a[2], b[2]) + 2 && c[2] < Math.max(a[2], b[2]) - 2 && Math.min(c[1], a[1]) - Math.max(c[0], a[0]) > 0; })());
      if (between) continue;
      const tr = S[i].len / S[j].len; if (tr > 0.7 && tr < 1 / 0.7) continue;
      const ur = arcLen(U[i]) / arcLen(U[j]);
      if ((tr < 1 && ur > 1.1) || (tr > 1 && ur < 1 / 1.1)) out.push({ lv: 'x', key: 'L' + i + '-' + j, s: [i, j], m: `${tr < 1 ? j + 1 : i + 1}画目を 長く 書こう。` });
    }
    // はね（ゆるめ：わすれたら △）
    S.forEach((s, i) => { if (s.hook && !hookOf(strokes[i])) out.push({ lv: 'a', key: 'H' + i, s: [i], m: `${i + 1}画目は はねるよ。` }); });
    // ぶれで まちがえやすい ところ（前もって ためし書きで しらべた もの）は △ に
    const soft = (KDATA[k] && KDATA[k].soft) || [];
    out.forEach(x => { if (x.lv === 'x' && soft.includes(x.key)) x.lv = 'a'; });
    return out;
  }

  // テスト：書きおわってから まとめて はんてい
  function judgeTest(k, raw) {
    const S = tmpl(k).S, issues = [];
    if (!raw.length) return { mark: 'x', issues: [{ lv: 'x', s: [], m: 'まだ 書いて いないよ。' }] };
    const strokes = normalize(k, raw);
    if (strokes.length !== S.length) issues.push({ lv: 'x', s: [], m: `画数が ちがうよ。「${k}」は ${S.length}画。（いまは ${strokes.length}画）` });
    const n = Math.min(strokes.length, S.length); let orderOK = strokes.length === S.length;
    const C = []; for (let i = 0; i < n; i++) C.push(compare(k, strokes[i], i));
    for (let i = 0; i < n; i++) {
      const c = C[i];
      if (c.ok) continue;
      orderOK = false;
      if (c.why === 'muki') issues.push({ lv: 'x', s: [i], m: `${i + 1}画目の 書く むきが ぎゃくだよ。` });
      else if (c.why === 'jun') {
        const j = c.other;
        if (j < n && C[j].why === 'jun' && C[j].other === i) { if (i < j) issues.push({ lv: 'x', s: [i, j], m: `${i + 1}画目と ${j + 1}画目の 書きじゅんが 反対だよ。` }); }
        else issues.push({ lv: 'x', s: [i], m: `書きじゅんが ちがうよ。${i + 1}画目に 書いたのは、${j + 1}画目の 画だよ。` });
      }
      else issues.push({ lv: 'x', s: [i], m: `${i + 1}画目の かたちか ばしょが ちがうよ。` });
      if (issues.length >= 3) break;
    }
    if (orderOK) { const w = swapCheck(k, strokes); if (w) { orderOK = false; issues.push({ lv: 'x', s: w, m: `${w[0] + 1}画目と ${w[1] + 1}画目の 書きじゅんが 反対だよ。` }); } }
    if (orderOK) issues.push(...shapeCheck(k, strokes));
    const mark = issues.some(x => x.lv === 'x') ? 'x' : issues.length ? 'a' : 'o';
    return { mark, issues };
  }

  return { setSW: (r, m) => { SWR = r; SWM = m; }, normalize, tmpl, compare, judgeTest, shapeCheck, swapCheck, hookOf, relation, resample, samplePath, N };
})();
