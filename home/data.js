// ホームアイランド：島の中身の設定（建物の種類・最初の配置・島の一覧・お知らせ）
// 島や建物を増やすときは、ここに1行足す。

// 主人公の画像（仕様書2-4の並び：横4列＝下・左・右・上、縦2段＝立ち・踏み出し）

export const SUBJECT_LABELS = { math: 'さんすう', rika: 'りか', kokugo: 'こくご', shakai: 'しゃかい', eigo: 'えいご', event: 'クラスの イベント' };

// 建物の種類。w×h は占めるマス数。front は「この行の下に立って上を向くと調べられる」
export const OBJECT_TYPES = {
  school:   { name: 'がっこう',       w: 5, h: 3, roof: '#d9654b', wall: '#f5ead6', solid: true, sprite: { src: 'assets/home/bld_school.webp?v=0.80.0', w: 4.922 } },
  // やることボード（自分の家の前）
  todo:     { name: 'やること',       w: 1, h: 1, solid: true, sprite: { src: 'assets/home/bld_todo.webp?v=0.80.0', w: 1.0 } },
  board:    { name: 'けいじばん',     w: 1, h: 1, solid: true, noLabel: true, sprite: { src: 'assets/home/bld_board.webp?v=0.80.0', w: 1.312 } },
  // sprite.w は画像の横幅が何マス分か（土台の幅に合わせて縮小済み）。画像の下端＝土台の下端
  house:    { name: 'じぶんの いえ',  w: 3, h: 2, roof: '#4d8fd1', wall: '#fbf3e4', solid: true, sprite: { src: 'assets/home/bld_house.webp?v=0.80.0', w: 3.245 } },
  balloon:  { name: 'ききゅう のりば', w: 2, h: 2, solid: true, sprite: { src: 'assets/home/balloon_pad.webp?v=0.80.0', w: 2.198 },
              air: { src: 'assets/home/balloon.webp?v=0.80.0', w: 1.448, deck: 0.58 } }, // deck：台の上面（かごを置く高さ）が絵の上から何割の所か
  kisekae:  { name: 'きせかえや',     w: 3, h: 2, roof: '#c77dbb', wall: '#fbeff7', solid: true, sprite: { src: 'assets/home/bld_kisekae.webp?v=0.80.0', w: 2.589 } },
  gacha:    { name: 'ふしぎの たまごや', w: 2, h: 2, solid: true, sprite: { src: 'assets/home/bld_gacha.webp?v=0.80.0', w: 2.1 } },
  exchange: { name: 'こうかんじょ',   w: 3, h: 2, roof: '#e0a43a', wall: '#fdf3df', solid: true, sprite: { src: 'assets/home/bld_exchange.webp?v=0.80.0', w: 2.693 } },
  // 飾り（調べられない。deco:true）
  tree:     { name: 'き',       w: 1, h: 1, solid: true, deco: true, noLabel: true, sprite: { src: 'assets/home/deco_tree.webp?v=0.80.0', w: 1.698 } },
  palm:     { name: 'ヤシのき', w: 1, h: 1, solid: true, deco: true, noLabel: true, sprite: { src: 'assets/home/deco_palm.webp?v=0.80.0', w: 1.599 } },
  flowers:  { name: 'はな',     w: 1, h: 1, solid: true, deco: true, noLabel: true, sprite: { src: 'assets/home/deco_flowers.webp?v=0.80.0', w: 1.099 } },
  rock:     { name: 'いわ',     w: 1, h: 1, solid: true, deco: true, noLabel: true, sprite: { src: 'assets/home/deco_rock.webp?v=0.80.0', w: 1.0 } },
  b_hanabatake: { name: 'はなばたけ',       w: 2, h: 2, solid: true, built: true, sprite: { src: 'assets/home/b_hanabatake.webp?v=0.80.0', w: 2.198 } },
  b_bench:      { name: 'ベンチと がいとう', w: 2, h: 2, solid: true, built: true, sprite: { src: 'assets/home/b_bench.webp?v=0.80.0', w: 2.198 } },
  b_library:    { name: 'としょかん',       w: 2, h: 2, solid: true, built: true, sprite: { src: 'assets/home/b_library.webp?v=0.80.0', w: 2.198 } },
  b_lab:        { name: 'かんさつ ラボ',     w: 2, h: 2, solid: true, built: true, sprite: { src: 'assets/home/b_lab.webp?v=0.80.0', w: 2.198 } },
  b_cafe:       { name: 'ABC カフェ',        w: 2, h: 2, solid: true, built: true, sprite: { src: 'assets/home/b_cafe.webp?v=0.80.0', w: 2.198 } },
  b_tenboudai:  { name: 'てんぼうだい',     w: 2, h: 2, solid: true, built: true, sprite: { src: 'assets/home/b_tenboudai.webp?v=0.80.0', w: 2.198 } },
  b_planetarium: { name: 'プラネタリウム', w: 2, h: 2, solid: true, built: true, sprite: { src: 'assets/home/b_planetarium.webp?v=0.80.0', w: 2.198 } }, // 0.35.0（画像依頼セット10）
  b_tsuribori:  { name: 'つりぼり',         w: 2, h: 2, solid: true, built: true, sprite: { src: 'assets/home/b_tsuribori.webp?v=0.80.0', w: 2.198 } }, // 0.41.0（画像依頼セット11）
  b_ikimonokan: { name: 'いきものかん',     w: 2, h: 2, solid: true, built: true, sprite: { src: 'assets/home/b_ikimonokan.webp?v=0.80.0', w: 2.198 } }, // 0.41.0（画像依頼セット12）
  b_petshop:    { name: 'ペットショップ',    w: 2, h: 2, solid: true, built: true, sprite: { src: 'assets/home/b_petshop.webp?v=0.80.0', w: 2.198 } }, // 0.72.0：画像依頼セット23
  b_tower:      { name: 'ハテナの とう',     w: 2, h: 2, solid: true, built: true, sprite: { src: 'assets/home/b_tower.webp?v=0.80.0', w: 1.5 } },
  // イベントひろば（島の中央。動かせない・ほかの物を置けない。イベントの期間だけ「イベントの もん」が立つ）
  plaza:    { name: 'イベントひろば', w: 3, h: 3, solid: false, ground: true }, // ground：ふつうの 地面と同じに 歩ける（タップでも そこへ歩く・しらべる 対象に ならない）
  lawn:     { name: 'しばふ',         w: 2, h: 2, solid: false, deco: true, noLabel: true }, // v0.18.0：あきちを ただの しばふに（もとに もどせる）
  lot:      { name: 'あきち',         w: 2, h: 2, solid: false, sprite: { src: 'assets/home/bld_lot.webp?v=0.80.0', w: 2.151 } },
};

// 冒険の書を作ったときの、最初の島のようす
// ---------------------------------------------------------------- 建てられる建物（v0.4）
// 教科ごとの素材（各島で学ぶと手に入る。仕様書3-5の p1/wallet.materials のキーと同じ）
export const MATERIALS = {
  math:   { name: 'かずの いし',     icon: '💎', img: 'assets/home/mat_math.webp?v=0.80.0' },
  rika:   { name: 'ふしぎの しずく', icon: '💧', img: 'assets/home/mat_rika.webp?v=0.80.0' },
  kokugo: { name: 'ことばの はね',   icon: '🪶', img: 'assets/home/mat_kokugo.webp?v=0.80.0' },
  shakai: { name: 'ちずの かけら',   icon: '🗺️', img: 'assets/home/mat_shakai.webp?v=0.80.0' },
  eigo:   { name: 'ABCの ほし',      icon: '⭐', img: 'assets/home/mat_eigo.webp?v=0.80.0' },
  'fushigi-kakera': { name: 'ふしぎの かけら', icon: '🔮', rare: true },
  'play-ticket':    { name: 'あそびけん', icon: '🎫', rare: true }, // 0.41.0：かんさつラボ・つりぼり・いきものかん（0.41.0）の あそび（ログインと ☆で もらえる）
  'gacha-ticket':   { name: 'ガチャけん', icon: '🎟️', img: 'assets/gacha/ticket.webp?v=0.80.0', rare: true }, // 学習・しゅくだい・島の たからばこで（ふしぎの たまごやで つかう） // ふしぎの あなの クリアで（こうかんじょで つかう）
};
// 空き地（2×2）に建てる建物。段階2からは、2つ以上の教科の素材が必要（同じ教科ばかりにならないように）
export const BUILDABLES = [
  { type: 'b_hanabatake', tier: 1, cost: { coin: 20 },                              desc: 'たねを まいて、はなを そだてよう。しまで まなんだ 日は みずが やれるよ。みずを やると めが でて、はなが さいて、たねが とれるよ。' },
  { type: 'b_bench',      tier: 1, cost: { coin: 30 },                              desc: 'ベンチで ひとやすみ。よるは がいとうが あかるく てらすよ。' },
  { type: 'b_library',    tier: 2, cost: { coin: 50, kokugo: 5, math: 3 },          desc: 'むかしばなしや イソップの おはなしが よめる としょかん。1しゅうかんに 1わずつ ふえるよ。' },
  { type: 'b_lab',        tier: 2, cost: { coin: 50, rika: 5, math: 3 },            desc: 'じしゃく・ひかり・でんきの あそびが できる かんさつ ラボ。あそびけんで あそぼう。' },
  { type: 'b_cafe',       tier: 2, cost: { coin: 60, eigo: 5, kokugo: 3 },          desc: 'ABC カフェで 店員さんに なろう。お客さんの 英語の ちゅうもんを きいて、りょうりを 出すよ。' },
  { type: 'b_tenboudai',  tier: 2, cost: { coin: 80, shakai: 5, rika: 3 },          desc: 'たかい ところから しまを みわたせる てんぼうだい。じぶんの しまの ちずで、ほういと ちずきごうの クイズが できるよ。' },
  { type: 'b_tsuribori',  tier: 2, cost: { coin: 100, rika: 5, shakai: 3 },        desc: 'いけ・かわ・みずうみ・うみで つりが できる つりぼり。つった さかなは 「さかな ずかん」に のるよ。あそびけんで あそぼう。' },
  { type: 'b_ikimonokan', tier: 3, cost: { coin: 120, rika: 8, kokugo: 3 },        desc: 'むしとりの はらで いきものを つかまえて、こん虫 ずかんを あつめよう。こん虫か どうか 見わけられるかな？ あそびけんで あそぼう。' },
  { type: 'b_planetarium', tier: 3, cost: { coin: 150, rika: 8, math: 3 },        desc: 'よぞらの ほしを みられる プラネタリウム。きせつや じかんを かえたり、せいざを さがしたり できるよ。' },
  { type: 'b_petshop',    tier: 3, cost: { coin: 200, math: 5, kokugo: 5, shakai: 5, rika: 5, eigo: 5 }, desc: 'いぬ・ねこ・うさぎ・ことりを へやに むかえられる ペットショップ。ペットは へやを あるいたり、すわったり、ねたり するよ。' },
  { type: 'b_tower',      tier: 3, cost: { coin: 150, math: 5, rika: 5, kokugo: 5, shakai: 5, eigo: 5 }, desc: 'しまの シンボル、ハテナの とう。まいにち「きょうの ハテナ」で、いろいろな 教科の ふくしゅうが できるよ。' },
];
// 0.35.0：そだつ はなばたけ。たねを まいてからの 日数で だんかいが すすむ（かれない）。3年 理科「植物の 育ち方」の じゅん
// 0.35.0 より まえに たてた はなばたけは、たねを まくまで まえの 絵（いろいろな はな）
export const PLANTS = {
  ready: true, // 0.35.0：画像依頼セット10
  kinds: {
    asagao:   { name: 'アサガオ',   tip: ['たねを まいたよ。みずを やって まとう。', 'めが でた！ ふたつに わかれた 「しよう」が ひらいたよ。', 'しようの あとに でた 「は」は、かたちが ちがうね。つるも のびて きたよ。', 'ぼうに つるが まきついて のびて いるね。つぼみが できたよ。', 'ラッパの かたちの はなが さいたよ。アサガオの はなは あさ ひらくよ。', 'はなの あとに まるい みが できたよ。なかに たねが あるよ。ほんものの アサガオは、たねが できると、やがて かれて いくよ。'] },
    himawari: { name: 'ヒマワリ',   tip: ['たねを まいたよ。みずを やって まとう。しまの ない ヒマワリの たねも あるよ。', 'めが でた！ まるい 「しよう」が 2まい ひらいたよ。', 'しようの あとに、おおきな 「は」が でて きたよ。', 'くきが ふとく のびて、さきに おおきな つぼみが できたよ。', 'きいろい はなが さいたよ。いちばん せが たかいね。', 'はなの まんなかに、たねが ぎっしり できたよ。ほんものの ヒマワリは、たねが できると、やがて かれて いくよ。'] },
    housenka: { name: 'ホウセンカ', tip: ['たねを まいたよ。みずを やって まとう。', 'めが でた！ まるい 「しよう」が 2まい ひらいたよ。', 'しようの あとに、ほそながくて ふちが ぎざぎざの 「は」が でたよ。', 'せが のびて、はの つけねに つぼみが できたよ。', 'はの つけねに はなが さいたよ。', 'はなの あとに、さきの とがった みが できたよ。じゅくした みに さわると、はじけて たねが とびだすよ。ほんものの ホウセンカは、たねが できると、やがて かれて いくよ。'] },
  },
  stages: ['たね', 'め', 'は', 'つぼみ', 'はな', 'み'],
  // 0.80.0：みずを やった 日の 数で すすむ（その日に 島で まなぶと 1日 1かい。やらない 日は とまるだけ。先生の 決定 2026-12-19）
  water: [0, 1, 2, 4, 7, 10], // その だんかいに なる みずやりの かず
  oldDays: [0, 1, 3, 6, 9, 14], // 0.79 までの（まいてからの 日数）。とちゅうの はたけを うつす ため
  seedGet: 10,                // 1かいに とれる たね（まくのに 1こ つかう）
  seedCoin: 2,                // こうかんじょで 1こ うる ねだん（そざいと 同じ。先生 2026-12-19）
  seedSellDay: 3,             // 1日に うれる たねの かず
  // 予想（はじめて そだてる ときだけ。つぎの だんかいで 答え合わせ。正解は 0。[いまの だんかい]）
  guess: [
    ['めが でて、しようが ひらく', 'すぐに はなが さく', 'たねが おおきく なる だけ'],
    ['しようと ちがう かたちの はが でる', 'しようが おおきく なる だけ', 'すぐに はなが さく'],
    ['せが のびて、つぼみが できる', 'はが ぜんぶ おちる', 'たねに もどる'],
    ['つぼみが ひらいて、はなが さく', 'つぼみが たねに なる', 'はが ぜんぶ おちる'],
    ['はなの あとに みが できる', 'はなが ずっと さいて いる', 'めが でる'],
    ['また めが でて、おなじ ように そだつ', 'ちがう はなに なる', 'めは でない'],
  ],
  guessAsagao2: 'つるが のびて、つぼみが できる',
};
export const EXCHANGE_RATE = 3; // こうかんじょ：ほかの素材3こ → ほしい素材1こ（島がそろうまでの救済。損なので、いろいろな島で学ぶほうが得）

export const LAYOUT_VERSION = 9;

// 地面の模様（つなぎ目のない画像）と、何マスで1回くり返すか
export const TEXTURES = {
  grass: { src: 'assets/home/tex_grass.webp?v=0.80.0', tiles: 3 },
  path:  { src: 'assets/home/tex_path.webp?v=0.80.0',  tiles: 3 },
  sea:   { src: 'assets/home/tex_sea.webp?v=0.80.0',   tiles: 4 },
};
export const ISLANDS_BG = 'assets/home/bg_islands.webp?v=0.80.0';

// 最初から島にある飾り
const DEFAULT_DECOS = [
  { id: 'deco1', type: 'tree', x: 2, y: 3 },   { id: 'deco2', type: 'flowers', x: 10, y: 1 },
  { id: 'deco3', type: 'tree', x: 13, y: 3 },  { id: 'deco4', type: 'palm', x: 1, y: 9 },
  { id: 'deco5', type: 'palm', x: 19, y: 7 },  { id: 'deco6', type: 'rock', x: 17, y: 10 },
  { id: 'deco7', type: 'flowers', x: 4, y: 9 },{ id: 'deco8', type: 'rock', x: 0, y: 4 },
  { id: 'deco9', type: 'flowers', x: 4, y: 8 },{ id: 'deco10', type: 'palm', x: 12, y: 2 },
];
// v0.18.0：島の 東を ひろげる（こうかんじょ・たまごやの まえの 通路と、これから ふえる 共通の 施設の 予定地）
const EAST_LAND = (() => {
  const r = [];
  for (let y = 3; y <= 10; y++) for (let x = 16; x <= 19; x++) if (!((x === 19 && (y === 3 || y === 10)))) r.push(`${x},${y}`);
  for (let x = 12; x <= 17; x++) r.push(`${x},10`);
  for (let x = 13; x <= 16; x++) r.push(`${x},11`);
  r.push('15,9', '14,9', '15,4', '14,4');
  return r;
})();
// 共通の 施設を あとから おく 予定地（なにも おかない。子どもも 建てられない）
export const RESERVED = [{ x: 17, y: 4, w: 2, h: 2 }, { x: 17, y: 8, w: 2, h: 2 }];
// 最初の島の形（陸のマスの一覧）。v0.3.1 から、四角ではなく でこぼこした自然な形にした。
// 将来、土地を拡げると、ここにマスが加わっていく（座標はマイナスになってもよい）。
export const START_LAND = (() => {
  const L = new Set();
  const add = (x, y) => L.add(`${x},${y}`), del = (x, y) => L.delete(`${x},${y}`);
  for (let y = 1; y <= 10; y++) for (let x = 1; x <= 14; x++) add(x, y);
  // かどを けずる
  [[1, 1], [2, 1], [13, 1], [14, 1], [1, 10], [14, 10]].forEach(([x, y]) => del(x, y));
  // 出っぱり（みさき）
  for (let x = 6; x <= 9; x++) add(x, 0);
  for (let y = 4; y <= 7; y++) add(0, y);
  for (let y = 5; y <= 8; y++) add(15, y);
  for (let x = 5; x <= 9; x++) add(x, 11);
  add(6, 12); add(7, 12);
  // へこみ（入り江）
  del(11, 1); del(12, 1); // v0.11.0：南の入り江（10,10）（11,10）は うめた（こうかんじょの 入口）
  for (const k of EAST_LAND) L.add(k); // v0.18.0：東を ひろげた（共通の 施設と 予定地）
  return [...L];
})();

// 動かせない 施設の 場所（v0.11.0 で 中央広場の形に 並べなおした）
export const FIXED_LAYOUT = [
  { id: 'school',   type: 'school',   x: 5,  y: 1 },
  { id: 'board',    type: 'board',    x: 4,  y: 3 },   // 学校の左。家の やることボードと 行き来しやすく
  { id: 'plaza',    type: 'plaza',    x: 6,  y: 5 },
  { id: 'house',    type: 'house',    x: 2,  y: 5 },
  { id: 'todo',     type: 'todo',     x: 1,  y: 6 },
  { id: 'kisekae',  type: 'kisekae',  x: 10, y: 5 },
  { id: 'balloon',  type: 'balloon',  x: 14, y: 5 },
  { id: 'exchange', type: 'exchange', x: 10, y: 8 },
  { id: 'gacha',    type: 'gacha',    x: 14, y: 8 },   // v0.18.0（v0.18.0 で 1マス 右へ。あいだに 通路）
];

export const DEFAULT_HOME = () => ({
  layout: LAYOUT_VERSION,
  map: { land: START_LAND.slice() },
  objects: [
    // v0.11.0：島の まんなかに イベントひろば（3×3）。まわりに 学校・家・お店・ききゅうを ならべる
    ...FIXED_LAYOUT.map((d) => ({ ...d })),
    { id: 'lot1',     type: 'lot',      x: 2,  y: 8 },
    { id: 'lot2',     type: 'lot',      x: 6,  y: 9 },
    { id: 'lot3',     type: 'lot',      x: 10, y: 2 },   // 学校の右
    ...DEFAULT_DECOS.map((d) => ({ ...d })),
  ],
  player: { x: 7, y: 8, dir: 'up' },
  readNotices: [],
});

// あとから ふえた 施設を おく。かさなる 物（子どもが おいた物も）は 消さずに 近くの あいた場所へ うつす
function placeFixed(home, type, extraClear = []) {
  const f = FIXED_LAYOUT.find((q) => q.type === type);
  if (!f || home.objects.some((o) => o.type === type)) return;
  const cells = (o) => { const t = OBJECT_TYPES[o.type]; const r = []; if (!t) return r; for (let y = o.y; y < o.y + t.h; y++) for (let x = o.x; x < o.x + t.w; x++) r.push(`${x},${y}`); return r; };
  const me = { ...f }; const mine = new Set(cells(me));
  const t0 = OBJECT_TYPES[type]; const front = []; for (let x = me.x; x < me.x + t0.w; x++) front.push(`${x},${me.y + t0.h}`); // 入口の まえも あける
  const clear = new Set([...mine, ...front, ...extraClear]);
  for (const k of mine) if (!home.map.land.includes(k)) home.map.land.push(k);
  const land = new Set(home.map.land);
  const fixedTypes = new Set(FIXED_LAYOUT.map((q) => q.type));
  const used = new Set([...home.objects.flatMap(cells), ...mine]);
  const pathKeys = new Set(PATH_TILES.map(([x, y]) => `${x},${y}`));
  const p = home.player || {};
  for (const o of home.objects.filter((q) => !fixedTypes.has(q.type) && cells(q).some((k) => clear.has(k)))) {
    cells(o).forEach((k) => used.delete(k)); clear.forEach((k) => used.add(k));
    const fits = (x, y) => cells({ ...o, x, y }).every((k) => land.has(k) && !used.has(k) && !(OBJECT_TYPES[o.type].solid && pathKeys.has(k)) && k !== `${p.x},${p.y}`);
    let best = null;
    for (const k of land) { const [x, y] = k.split(',').map(Number); if (fits(x, y)) { const d = Math.hypot(x - o.x, y - o.y); if (!best || d < best[2]) best = [x, y, d]; } }
    if (best) { o.x = best[0]; o.y = best[1]; cells(o).forEach((k) => used.add(k)); } else home.objects.splice(home.objects.indexOf(o), 1);
  }
  home.objects.push(me);
  if (p && mine.has(`${p.x},${p.y}`)) { p.x = 7; p.y = 8; }
}

// 古い配置で作られた島を、今の配置に合わせる（子どもが作ったものは消さない）
export function migrateHome(home) {
  const v = home.layout || 1;
  if (v < 2) { // v0.2.3：学校の絵に合わせて幅を4→5マスにし、左へ1マス動かす
    const sc = home.objects.find((o) => o.id === 'school');
    if (sc && sc.x === 2) sc.x = 1;
  }
  if (v < 3) { // v0.2.8：木・花・岩を植える（すでに何か置いてある場所と、主人公の足もとには置かない）
    const used = (x, y) => home.objects.some((o) => {
      const t = OBJECT_TYPES[o.type];
      return x >= o.x && x < o.x + t.w && y >= o.y && y < o.y + t.h;
    }) || (home.player && home.player.x === x && home.player.y === y);
    for (const d of DEFAULT_DECOS) {
      if (!home.objects.some((o) => o.id === d.id) && !used(d.x, d.y)) home.objects.push({ ...d });
    }
  }
  if (v < 4) { // v0.3.1：島の形を「陸のマスの一覧」にして、自然な形にする
    const land = new Set(START_LAND);
    // 子どもが置いた物や主人公の足もとは、必ず陸にしておく
    for (const o of home.objects) {
      const t = OBJECT_TYPES[o.type];
      if (!t) continue;
      for (let y = o.y; y < o.y + t.h; y++) for (let x = o.x; x < o.x + t.w; x++) land.add(`${x},${y}`);
    }
    if (home.player) land.add(`${home.player.x},${home.player.y}`);
    home.map = { land: [...land] };
  }
  if (v < 5 && !home.objects.some((o) => o.type === 'todo')) { // v0.10.0：自分の家の前に やることボードを置く
    const land = new Set(home.map.land);
    const used = new Set();
    for (const o of home.objects) { const t = OBJECT_TYPES[o.type]; if (!t) continue; for (let y = o.y; y < o.y + t.h; y++) for (let x = o.x; x < o.x + t.w; x++) used.add(`${x},${y}`); }
    const hs = home.objects.find((o) => o.type === 'house') || { x: 7, y: 5 };
    const p = home.player || {};
    // 家の右・左・前の順に、あいている陸を さがす（主人公の足もとと、家の まん前（入口）は さける）
    const tries = [[3, 1], [-1, 1], [3, 0], [-1, 0], [0, 2], [2, 2], [4, 1], [-2, 1], [4, 2], [-2, 2]];
    for (const [dx, dy] of tries) {
      const x = hs.x + dx, y = hs.y + dy, k = `${x},${y}`;
      if (land.has(k) && !used.has(k) && !(p.x === x && p.y === y) && !(x === hs.x + 1 && y === hs.y + 2)) { home.objects.push({ id: 'todo', type: 'todo', x, y }); break; }
    }
  }
  if (v < 6 && !home.objects.some((o) => o.type === 'plaza')) { // v0.11.0：島の中央に イベントひろば（2×2）を とっておく
    const land = new Set(home.map.land);
    const used = new Set();
    for (const o of home.objects) { const t = OBJECT_TYPES[o.type]; if (!t) continue; for (let y = o.y; y < o.y + t.h; y++) for (let x = o.x; x < o.x + t.w; x++) used.add(`${x},${y}`); }
    const p = home.player || {};
    const free = (x, y) => land.has(`${x},${y}`) && !used.has(`${x},${y}`) && !(p.x === x && p.y === y);
    // はじめの場所（学校と家の あいだ）が あいていれば そこ。だめなら 島の まんなかに いちばん近い あいた 2×2
    const xs = [...land].map((k) => +k.split(',')[0]), ys = [...land].map((k) => +k.split(',')[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const cands = [];
    for (const k of land) {
      const [x, y] = k.split(',').map(Number);
      if (free(x, y) && free(x + 1, y) && free(x, y + 1) && free(x + 1, y + 1)) cands.push([x, y, (x === 4 && y === 5) ? -1 : Math.hypot(x + 1 - cx, y + 1 - cy)]);
    }
    cands.sort((a, b) => a[2] - b[2]);
    if (cands.length) home.objects.push({ id: 'plaza', type: 'plaza', x: cands[0][0], y: cands[0][1] });
  }
  if (v < 7) { // v0.11.0：施設を 中央広場の形に 並べなおす。子どもが置いた物は 消さずに、かさなる物だけ あいた場所へ うつす
    for (const k of ['10,10', '11,10']) if (!home.map.land.includes(k)) home.map.land.push(k); // こうかんじょの 入口の 陸
    for (const f of FIXED_LAYOUT) {
      const o = home.objects.find((q) => q.type === f.type);
      if (o) { o.x = f.x; o.y = f.y; } else home.objects.push({ ...f });
    }
    const land = new Set(home.map.land);
    const fixedTypes = new Set(FIXED_LAYOUT.map((f) => f.type));
    const cells = (o) => { const t = OBJECT_TYPES[o.type]; const r = []; if (!t) return r; for (let y = o.y; y < o.y + t.h; y++) for (let x = o.x; x < o.x + t.w; x++) r.push(`${x},${y}`); return r; };
    const used = new Set(home.objects.filter((o) => fixedTypes.has(o.type)).flatMap(cells));
    const pathKeys = new Set(PATH_TILES.map(([x, y]) => `${x},${y}`));
    const p = home.player || {};
    const others = home.objects.filter((o) => !fixedTypes.has(o.type));
    for (const o of others) {
      const fits = (x, y) => cells({ ...o, x, y }).every((k) => land.has(k) && !used.has(k) && !(OBJECT_TYPES[o.type].solid && pathKeys.has(k)) && k !== `${p.x},${p.y}`);
      if (!fits(o.x, o.y)) {
        let best = null;
        for (const k of land) { const [x, y] = k.split(',').map(Number); if (fits(x, y)) { const d = Math.hypot(x - o.x, y - o.y); if (!best || d < best[2]) best = [x, y, d]; } }
        if (best) { o.x = best[0]; o.y = best[1]; } else { home.objects.splice(home.objects.indexOf(o), 1); continue; }
      }
      cells(o).forEach((k) => used.add(k));
    }
    if (p && used.has(`${p.x},${p.y}`)) { p.x = 7; p.y = 8; }
  }
  if (v < 8) placeFixed(home, 'gacha'); // v0.18.0：ふしぎの たまごや
  if (v < 9) { // v0.18.0：東を ひろげ、たまごやを 1マス 右へ。店の まえと あいだを 通路に、予定地を あける
    for (const k of EAST_LAND) if (!home.map.land.includes(k)) home.map.land.push(k);
    home.objects = home.objects.filter((o) => o.type !== 'gacha');
    const keep = [...PATH_TILES.filter(([x, y]) => (x >= 12 && y >= 7) || (x >= 16 && y === 7)).map(([x, y]) => `${x},${y}`),
      ...RESERVED.flatMap((r) => { const c = []; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) c.push(`${x},${y}`); return c; })];
    placeFixed(home, 'gacha', keep);
  }
  home.layout = LAYOUT_VERSION;
  return v < LAYOUT_VERSION;
}

// 道（見た目だけ）
export const PATH_TILES = (() => {
  const t = [];
  for (let x = 2; x <= 18; x++) t.push([x, 7]);   // ひろばを とおる 東西の みち（家・きせかえや・ききゅう）
  for (let y = 4; y <= 8; y++) t.push([7, y]);    // 学校から ひろばを とおって 南へ
  for (let x = 4; x <= 9; x++) t.push([x, 4]);    // 学校と けいじばんの まえ
  for (let x = 8; x <= 9; x++) t.push([x, 8]);    // こうかんじょへ
  t.push([9, 9], [9, 10], [10, 10], [11, 10]);
  for (let x = 12; x <= 16; x++) t.push([x, 10]); // こうかんじょ・たまごやの まえ（v0.18.0）
  t.push([13, 8], [13, 9], [16, 8], [16, 9]);      // 店の あいだ（v0.18.0）
  return t;
})();

// 島の一覧。ready:false の島は霧の中で「じゅんびちゅう」
export { ISLANDS } from '../common/islands.js?v=0.80.0'; // 0.51.0：島の ききゅうはまからも つかうので 共通へ

// 仮のお知らせ（作業④で先生のスプレッドシートから読み込むようにする）
export const SAMPLE_NOTICES = [
  { id: 'welcome-1', date: '2026-11-13', title: 'ようこそ ホームアイランドへ', body: 'ききゅうに のって、いろいろな しまへ いってみよう。\nしまで がくしゅうすると、コインと そざいが もらえるよ。' },
  { id: 'welcome-2', date: '2026-11-13', title: 'あきちには たてものが たつよ', body: 'そざいを あつめると、あきちに たてものを たてられるように なるよ。\nたのしみに まっていてね。' },
];

// ---------------------------------------------------------------- 自分の家の中（v0.11.0、仕様書10章）
// へやは 横6×奥行き5マス。絵（1536×1024）の 床の上に、遠近に あわせて マスを のせる
// v0.23.0：へやを ひろげると 横8×たて6（画像依頼セット03）。ROOM は いまの へやの 大きさ（main.js が きりかえる）
export const ROOM_SMALL = {
  cols: 6, rows: 5,
  floor: { y0: 420, y1: 1000, back: [230, 1306], front: [40, 1496] }, // 奥の行の上はし・手前の行の下はしと、その左右
  door: [[2, 4], [3, 4]], // 出入り口の マット（ここから 下へ すすむと そとへ）
  wallSlots: [[340, 215], [490, 215], [1045, 215], [1195, 215]], wallSize: 125, // かべかざり（0.57.0）：まどの 左右に 2つずつ（絵の 中の 中心）
};
export const ROOM_BIG = {
  cols: 8, rows: 6,
  floor: { y0: 360, y1: 1010, back: [150, 1386], front: [0, 1536] },
  door: [[3, 5], [4, 5]],
  wallSlots: [[270, 200], [440, 200], [1100, 200], [1270, 200]], wallSize: 135,
};
// もっと ひろい へや（0.57.0・画像依頼セット20）。床の マスは 絵の はばきに 合わせた
export const ROOM_HUGE = {
  cols: 10, rows: 7,
  floor: { y0: 300, y1: 1010, back: [150, 1386], front: [-333, 1869] },
  door: [[4, 6], [5, 6]],
  wallSlots: [[300, 145], [490, 145], [1045, 145], [1235, 145]], wallSize: 120,
};
export const ROOM = { ...ROOM_SMALL, img: { w: 1536, h: 1024 } };
export const ROOM_EXPAND_COST = { coin: 120 }; // 0.74.6：200 → 120
export const ROOM_EXPAND2_COST = { coin: 250 }; // 0.57.0：もっと ひろく（10×7）
// かべかざり（0.57.0・画像依頼セット19）。床の マスを つかわない。おくの かべの 4つの 場所に かざる
export const WALL_DECOR = {
  w_clock:   { name: 'かべかけ どけい',   src: 'assets/room/wall_clock.webp?v=0.80.0',   cost: { coin: 50, math: 2 } },
  w_flower:  { name: 'はなの え',         src: 'assets/room/wall_flower.webp?v=0.80.0',  cost: { coin: 50, kokugo: 2 } },
  w_star:    { name: 'ほしぞらの ポスター', src: 'assets/room/wall_star.webp?v=0.80.0',  cost: { coin: 50, rika: 2 } },
  w_map:     { name: 'しまの ちず',       src: 'assets/room/wall_map.webp?v=0.80.0',     cost: { coin: 50, shakai: 2 } },
  w_shelf:   { name: 'かべだな',          src: 'assets/room/wall_shelf.webp?v=0.80.0',   cost: { coin: 60, rika: 1, math: 1 } },
  w_garland: { name: 'はたの ガーランド',   src: 'assets/room/wall_garland.webp?v=0.80.0', cost: { coin: 40, eigo: 2 } },
  w_cork:    { name: 'コルクボード',       src: 'assets/room/wall_cork.webp?v=0.80.0',    cost: { coin: 50, eigo: 1, kokugo: 1 } },
  w_kids:    { name: 'クレヨンの え',      src: 'assets/room/wall_kids.webp?v=0.80.0',    cost: { coin: 30 } },
  // 0.75.0：かけらの こうかんじょだけ（画像依頼セット28）。cost が ない ものは 店に ならばない
  kk_window: { name: 'ふしぎの まど',      src: 'assets/room/wall_kk_window.webp?v=0.80.0' },
};
const wallOf = (k, name, price) => ({ name, src: `assets/room/room_${k}.webp?v=0.80.0`, big: `assets/room/room_big_${k}.webp?v=0.80.0`, huge: `assets/room/room_huge_${k}.webp?v=0.80.0`, ...(price ? { price } : {}) });
export const ROOM_WALLS = {
  stripe: wallOf('stripe', 'みずいろの しま'),
  flower: wallOf('flower', 'ミントの こばな'),
  forest: wallOf('forest', 'もりの はっぱ', 50),
  sea:    wallOf('sea', 'うみの かいがら', 50),
  star:   wallOf('star', 'ほしぞら', 50),
  sweets: wallOf('sweets', 'ピンクの ドット', 50),
  wa:     wallOf('wa', 'たたみの わしつ', 80),
};
// かぐ。w×h は 床の マス。sw は 絵の よこはばが 何マスぶんか。act は しらべたときの はたらき
// views：ほかの むきの 絵（up＝うしろむき、left＝ひだりむき。right は left を 左右はんてんして つかう）。左右むきでは w と h が いれかわる
export const FURNITURE = {
  bed:         { name: 'ベッド',           w: 2, h: 2, sw: 1.7, src: 'assets/room/bed.webp?v=0.80.0',         act: 'bed',
                 views: { left: { src: 'assets/room/bed_left.webp?v=0.80.0', sw: 1.9 } } },
  desk:        { name: 'がくしゅうづくえ', w: 2, h: 1, sw: 1.9, src: 'assets/room/desk.webp?v=0.80.0',        act: 'desk',
                 views: { left: { src: 'assets/room/desk_left.webp?v=0.80.0', sw: 1.0 } } },
  chair:       { name: 'いす',             w: 1, h: 1, sw: 0.8, src: 'assets/room/chair.webp?v=0.80.0',
                 views: { up: { src: 'assets/room/chair_up.webp?v=0.80.0', sw: 0.8 }, left: { src: 'assets/room/chair_left.webp?v=0.80.0', sw: 0.75 } } },
  bookshelf:   { name: 'ほんだな',         w: 1, h: 1, sw: 1.0, src: 'assets/room/bookshelf.webp?v=0.80.0',   act: 'books' },
  trophyshelf: { name: 'かざりだな',       w: 2, h: 1, sw: 1.7, src: 'assets/room/trophyshelf.webp?v=0.80.0', act: 'shelf' },
  sofa:        { name: 'ソファ',           w: 2, h: 1, sw: 1.9, src: 'assets/room/sofa.webp?v=0.80.0',        cost: { coin: 40, eigo: 3 },
                 views: { up: { src: 'assets/room/sofa_up.webp?v=0.80.0', sw: 1.9 }, left: { src: 'assets/room/sofa_left.webp?v=0.80.0', sw: 1.1 } } },
  table:       { name: 'まるい テーブル',  w: 1, h: 1, sw: 1.0, src: 'assets/room/table.webp?v=0.80.0',       cost: { coin: 25, math: 2 } },
  rug:         { name: 'まるい ラグ',      w: 2, h: 2, sw: 2.0, src: 'assets/room/rug.webp?v=0.80.0', flat: true, cost: { coin: 20, kokugo: 2 } },
  lamp:        { name: 'スタンドライト',   w: 1, h: 1, sw: 0.5, src: 'assets/room/lamp.webp?v=0.80.0',        cost: { coin: 30, rika: 2 } },
  plant:       { name: 'かんようしょくぶつ', w: 1, h: 1, sw: 0.8, src: 'assets/room/plant.webp?v=0.80.0',     cost: { coin: 20, shakai: 2 } },
  // イベントの ごほうび（店では うらない）
  xmas_tree:   { name: 'クリスマスツリー', w: 1, h: 1, sw: 0.95, src: 'assets/room/xmas_tree.webp?v=0.80.0' },
  // 年間イベントの ごほうび（店では うらない。v0.18.0）
  koinobori: { name: 'こいのぼり', w: 1, h: 1, sw: 0.95, src: 'assets/room/koinobori.webp?v=0.80.0', views: { left: { src: 'assets/room/koinobori_left.webp?v=0.80.0', sw: 0.78 } } },
  sasa: { name: 'ささかざり', w: 1, h: 1, sw: 0.95, src: 'assets/room/sasa.webp?v=0.80.0', views: { left: { src: 'assets/room/sasa_left.webp?v=0.80.0', sw: 0.51 } } },
  tsukimi: { name: 'お月見の かざり', w: 1, h: 1, sw: 0.95, src: 'assets/room/tsukimi.webp?v=0.80.0', views: { left: { src: 'assets/room/tsukimi_left.webp?v=0.80.0', sw: 0.63 } } },
  halloween: { name: 'ハロウィンの かぼちゃ', w: 1, h: 1, sw: 0.95, src: 'assets/room/halloween.webp?v=0.80.0', views: { left: { src: 'assets/room/halloween_left.webp?v=0.80.0', sw: 0.84 } } },
  hina: { name: 'ひなにんぎょう', w: 1, h: 1, sw: 0.95, src: 'assets/room/hina.webp?v=0.80.0', views: { left: { src: 'assets/room/hina_left.webp?v=0.80.0', sw: 0.84 } } },
  kagami: { name: 'かがみもち', w: 1, h: 1, sw: 0.95, src: 'assets/room/kagami.webp?v=0.80.0', views: { left: { src: 'assets/room/kagami_left.webp?v=0.80.0', sw: 0.78 } } },
  cake: { name: 'おいわいの ケーキ', w: 1, h: 1, sw: 0.95, src: 'assets/room/cake.webp?v=0.80.0' },
  snowglobe: { name: 'スノードーム', w: 1, h: 1, sw: 0.95, src: 'assets/room/snowglobe.webp?v=0.80.0' },
  randoseru: { name: 'ランドセル', w: 1, h: 1, sw: 0.95, src: 'assets/room/randoseru.webp?v=0.80.0', views: { left: { src: 'assets/room/randoseru_left.webp?v=0.80.0', sw: 0.88 } } },
  ajisai_pot: { name: 'あじさいの はちうえ', w: 1, h: 1, sw: 0.95, src: 'assets/room/ajisai_pot.webp?v=0.80.0', views: { left: { src: 'assets/room/ajisai_pot_left.webp?v=0.80.0', sw: 0.89 } } },
  furin: { name: 'ふうりん', w: 1, h: 1, sw: 0.95, src: 'assets/room/furin.webp?v=0.80.0', views: { left: { src: 'assets/room/furin_left.webp?v=0.80.0', sw: 0.92 } } },
  leaf_wreath: { name: 'おちばの リース', w: 1, h: 1, sw: 0.95, src: 'assets/room/leaf_wreath.webp?v=0.80.0', views: { left: { src: 'assets/room/leaf_wreath_left.webp?v=0.80.0', sw: 0.87 } } },
  mamemaki: { name: '豆まきの ます', w: 1, h: 1, sw: 0.95, src: 'assets/room/mamemaki.webp?v=0.80.0', views: { left: { src: 'assets/room/mamemaki_left.webp?v=0.80.0', sw: 0.82 } } },
  choco: { name: 'チョコレートの はこ', w: 1, h: 1, sw: 0.95, src: 'assets/room/choco.webp?v=0.80.0', views: { left: { src: 'assets/room/choco_left.webp?v=0.80.0', sw: 0.95 } } },
  diploma: { name: 'しょうじょう', w: 1, h: 1, sw: 0.95, src: 'assets/room/diploma.webp?v=0.80.0', views: { left: { src: 'assets/room/diploma_left.webp?v=0.80.0', sw: 0.85 } } },
  // ガチャの ごほうび（店では うらない）
  cloud_sofa: { name: 'くもの ソファ', w: 2, h: 1, sw: 1.9, src: 'assets/room/cloud_sofa.webp?v=0.80.0', views: { left: { src: 'assets/room/cloud_sofa_left.webp?v=0.80.0', sw: 1.1 } } },
  star_bed: { name: 'ほしぞらの ベッド', w: 2, h: 2, sw: 1.7, src: 'assets/room/star_bed.webp?v=0.80.0', views: { left: { src: 'assets/room/star_bed_left.webp?v=0.80.0', sw: 1.95 } } },
  planet_mobile: { name: 'わくせいの モビール', w: 1, h: 1, sw: 0.95, src: 'assets/room/planet_mobile.webp?v=0.80.0', views: { left: { src: 'assets/room/planet_mobile_left.webp?v=0.80.0', sw: 0.85 } } },
  book_tree: { name: '本の なる 木', w: 1, h: 1, sw: 0.95, src: 'assets/room/book_tree.webp?v=0.80.0', views: { left: { src: 'assets/room/book_tree_left.webp?v=0.80.0', sw: 0.82 } } },
  dragon_egg: { name: 'ドラゴンの たまご', w: 1, h: 1, sw: 0.95, src: 'assets/room/dragon_egg.webp?v=0.80.0', views: { left: { src: 'assets/room/dragon_egg_left.webp?v=0.80.0', sw: 0.92 } } },
  gold_clock: { name: 'きんの とけい', w: 1, h: 1, sw: 0.95, src: 'assets/room/gold_clock.webp?v=0.80.0', views: { left: { src: 'assets/room/gold_clock_left.webp?v=0.80.0', sw: 0.81 } } },
  egg_lamp:         { name: 'たまごの ランプ',   w: 1, h: 1, sw: 0.75, src: 'assets/room/egg_lamp.webp?v=0.80.0', views: { left: { src: 'assets/room/egg_lamp_left.webp?v=0.80.0', sw: 0.74 } } },
  star_globe:       { name: 'ほしぞらの ちきゅうぎ', w: 1, h: 1, sw: 0.84, src: 'assets/room/star_globe.webp?v=0.80.0', views: { left: { src: 'assets/room/star_globe_left.webp?v=0.80.0', sw: 0.67 } } },
  rainbow_fountain: { name: 'にじの ふんすい',   w: 1, h: 1, sw: 1.0, src: 'assets/room/rainbow_fountain.webp?v=0.80.0', views: { left: { src: 'assets/room/rainbow_fountain_left.webp?v=0.80.0', sw: 0.9 } } },
  hatena_statue:    { name: 'はてなの おきもの', w: 1, h: 1, sw: 0.8, src: 'assets/room/hatena_statue.webp?v=0.80.0', views: { left: { src: 'assets/room/hatena_statue_left.webp?v=0.80.0', sw: 0.62 } } },
  // 0.75.0：かけらの こうかんじょだけ（画像依頼セット28。店・ガチャでは 出さない）
  kk_lantern: { name: 'ふしぎの ランタン',     w: 1, h: 1, sw: 0.62, src: 'assets/room/kk_lantern.webp?v=0.80.0' },
  kk_mobile:  { name: 'クリスタルの モビール', w: 1, h: 1, sw: 0.62, src: 'assets/room/kk_mobile.webp?v=0.80.0' },
  // 0.61.0：がっこうの きょうしつ（画像依頼セット22）。店では うらない。act の c_〇〇 は がっこうの タブを ひらく
  c_kyotaku:  { name: 'きょうたく',     w: 2, h: 1, sw: 2.0,  src: 'assets/class/kyotaku.webp?v=0.80.0',   act: 'c_hw',   cls: true },
  c_keijiban: { name: 'けいじばん',     w: 1, h: 1, sw: 0.9,  src: 'assets/class/keijiban.webp?v=0.80.0',  act: 'c_wall', cls: true },
  c_tohyo:    { name: 'とうひょうばこ', w: 1, h: 1, sw: 1.0,  src: 'assets/class/tohyobako.webp?v=0.80.0', act: 'c_poll', cls: true },
  c_post:     { name: 'ありがとうポスト', w: 1, h: 1, sw: 0.62, src: 'assets/class/post.webp?v=0.80.0',    act: 'c_thx',  cls: true },
  c_album:    { name: 'おもいでの たな', w: 1, h: 1, sw: 0.9,  src: 'assets/class/album.webp?v=0.80.0',     act: 'c_memo', cls: true },
  c_mydesk:   { name: 'じぶんの つくえ', w: 2, h: 1, sw: 1.65, src: 'assets/class/mt_desk.webp?v=0.80.0',   act: 'c_mt',   cls: true },
  c_desk:     { name: 'つくえ',         w: 2, h: 1, sw: 1.65, src: 'assets/class/kids_desk.webp?v=0.80.0', cls: true },
};
// 0.61.0：がっこうの きょうしつ。横12×たて6マス（絵 1920×1080）。かぐは うごかせない
export const CLASS_ROOM = {
  cols: 12, rows: 6,
  floor: { y0: 430, y1: 1070, back: [230, 1690], front: [0, 1920] },
  door: [[5, 5], [6, 5]], wallSlots: [], wallSize: 0, img: { w: 1920, h: 1080 },
};
export const CLASS_BG = 'assets/class/classroom.webp?v=0.80.0';
export const CLASS_ITEMS = () => [
  { id: 'c1', type: 'c_keijiban', x: 0, y: 0 },
  { id: 'c2', type: 'c_kyotaku', x: 5, y: 0 },
  { id: 'c3', type: 'c_tohyo', x: 11, y: 0 },
  { id: 'c4', type: 'c_mydesk', x: 2, y: 2 },
  { id: 'c5', type: 'c_desk', x: 5, y: 2 },
  { id: 'c6', type: 'c_desk', x: 8, y: 2 },
  { id: 'c7', type: 'c_album', x: 0, y: 3 },
  { id: 'c8', type: 'c_post', x: 11, y: 3 },
  { id: 'c9', type: 'c_desk', x: 2, y: 4 },
  { id: 'c10', type: 'c_desk', x: 5, y: 4 },
  { id: 'c11', type: 'c_desk', x: 8, y: 4 },
];
export const DEFAULT_ROOM = () => ({
  v: 2,
  wall: 'stripe',
  items: [
    { id: 'r1', type: 'bookshelf',   x: 0, y: 0 },
    { id: 'r2', type: 'trophyshelf', x: 1, y: 0 },
    { id: 'r3', type: 'desk',        x: 4, y: 0 },
    { id: 'r4', type: 'chair',       x: 4, y: 1, dir: 'up' }, // つくえに むかって すわる（せなかが こちら）
    { id: 'r5', type: 'bed',         x: 0, y: 2 },
  ],
  storage: {}, // しまってある かぐ { type: 数 }
});

// ------------------------------------------------------------------ きせかえや（仕様書 10-5）
// 部品（服・髪型・アクセサリー）は 共通部品 /common/hero/parts.js に 足すだけで 店に ならぶ。
// ねだんは ここで きめる。WARDROBE_PRICES に ない 部品は 種類ごとの ねだん。髪型は ぜんぶ ただ（はじめから えらべる）。
// 0.71.0：ききゅう のりばの のりもの（仕様案 第3版 1章。画像依頼セット23）。w：のりばに のせる はば（マス）。値段は 仮
export const RIDES = {
  balloon: { name: 'ききゅう',     cost: null,           src: 'assets/home/balloon.webp?v=0.80.0',     w: 1.448 },
  heli:    { name: 'ヘリコプター', cost: { coin: 150 }, src: 'assets/home/ride_heli.webp?v=0.80.0',   w: 2.0 },
  plane:   { name: 'ひこうき',     cost: { coin: 200 }, src: 'assets/home/ride_plane.webp?v=0.80.0',  w: 2.1 },
  dragon:  { name: 'ドラゴン',     cost: { coin: 300 }, src: 'assets/home/ride_dragon.webp?v=0.80.0', w: 2.2 },
  houou:   { name: 'ほうおう',     cost: { coin: 400 }, src: 'assets/home/ride_houou.webp?v=0.80.0',  w: 1.75 },
  crystal: { name: 'クリスタルの ききゅう', cost: null, kakera: true, src: 'assets/home/ride_crystal.webp?v=0.80.0', w: 1.53 }, // 0.75.0：かけらの こうかんじょだけ
};
// 0.72.0：ペット（仕様案 第3版 3章・画像依頼セット24）。絵は 128×128 の コマが 5つ（あるく1・あるく2・すわる・よろこぶ・ねる）。ぜんぶ 左むき
export const PETS = {
  inu:    { name: 'いぬ',   src: 'assets/home/pet_inu.webp?v=0.80.0',    size: 1.0,  act: 'しっぽを ふって' },
  neko:   { name: 'ねこ',   src: 'assets/home/pet_neko.webp?v=0.80.0',   size: 1.0,  act: 'のどを ゴロゴロ ならして' },
  usagi:  { name: 'うさぎ', src: 'assets/home/pet_usagi.webp?v=0.80.0',  size: 1.0,  act: 'はなを ひくひく させて' },
  kotori: { name: 'ことり', src: 'assets/home/pet_kotori.webp?v=0.80.0', size: 0.85, act: 'ピピッと ないて' },
};
export const PET_COST = { coin: 80 }; // 1ぴき（0.74.6：150 → 80）
export const PET_MAX = 3;
// 芸：むかえて から しまで とった ☆・★の 数で おぼえる（へらない。仕様案 3章）
export const PET_TRICKS = [
  { id: 'sit',  name: 'おすわり', star: 3 },
  { id: 'jump', name: 'ジャンプ', star: 10 },
  { id: 'spin', name: 'くるりん', star: 20 },
];
// なまえは えらぶ 形（ともだちの へやでも 見えるので、じゆうに 書く 形には しない）
export const PET_NAMES = ['ポチ', 'モモ', 'ココ', 'ハナ', 'ソラ', 'チビ', 'マロン', 'ムギ', 'レオ', 'ミルク', 'きなこ', 'プリン', 'コロ', 'ラッキー', 'ピーちゃん', 'まる'];
// 0.73.0：島の なかま（仕様案 4章・画像依頼セット25）。たてものを 建てると まわりを 歩く。絵は 192×256 の 4コマ（左むき あるく2・立つ、正面 手を ふる）
// 0.75.3：せりふを 建物の あそびかたの「こつ」中心に（先生「同じ セリフで つまらない。こつを 教える」。1人 5〜7こ、はなす たびに じゅんばん）
export const NPCS = {
  b_cafe:        { name: 'カフェの てんいんさん', src: 'assets/home/npc_cafe.webp?v=0.80.0', lines: [
    'おきゃくさんの えいごが はやかったら、🔊で なんども ききなおして いいよ。',
    'ちゅうもんは 8つ。6つ せいかいで おみせは 大せいこう！',
    'ききとれた ことばが 1つでも あれば、それを 手がかりに えらんで みよう。',
    'りょうりを 出す ときは「Here you are.」。どうぞ という いみだよ。',
    'Hello! えがおで あいさつ すると、きもちが いいね。',
    '「〜, please.」で、ていねいに たのめるよ。'] },
  b_tenboudai:   { name: 'てんぼうだいの ガイドさん', src: 'assets/home/npc_tenbou.webp?v=0.80.0', lines: [
    'ちずは 上が きた。みぎが ひがし、下が みなみ、ひだりが にしだよ。',
    'ほうい クイズは、まず「どこから 見て」かを たしかめると まちがえにくいよ。',
    'きたと ひがしの あいだは「ほくとう」。ななめの ほういも あるよ。',
    'たてものが ふえると、ほうい クイズの もんだいも ふえるよ。',
    'ちずきごうは、学校や ゆうびんきょくの しるし。しゃかいで ならうよ。',
    'たかい ところから 見ると、しまの かたちが よく わかるよ。'] },
  b_tsuribori:   { name: 'つりめいじん', src: 'assets/home/npc_tsuri.webp?v=0.80.0', lines: [
    'うきが ちょんちょん ゆれても まだ。ぐっと しずんだら あわせるんだ。',
    'かかったら ボタンを おして まく。「！」が 出たら 手を はなすのが コツだよ。',
    'いとを ゆるめすぎても、はりが はずれるぞ。まく・はなすの くりかえしだ。',
    'つりレベルが 上がると、かわ・みずうみ・うみにも いけるように なるよ。',
    'めずらしい さかなを つると、レベルが 早く 上がるぞ。',
    'どこかに 金いろの ふしぎな さかなも いるらしい…。',
    'しずかに まつのが つりの コツ。むずかしい もんだいも、あわてず じっくりね。'] },
  b_planetarium: { name: 'ほしの はかせ', src: 'assets/home/npc_hakase.webp?v=0.80.0', lines: [
    '「みつけよう」で せいざを 見つけると、ずかんに スタンプが たまるよ。',
    'きせつの ボタンで、ほかの きせつの そらも 見られるよ。',
    '「じかんを すすめる」を おすと、ほしが うごいて いくのが わかるよ。',
    'そらを ドラッグすると、きた・ひがし・みなみ・にしを 見まわせるよ。',
    'ほしの あかるさや いろは、ほしに よって ちがうんだよ。',
    'つきは、日に よって 見える かたちが かわるね。'] },
  // 0.74.4：画像依頼セット26
  b_library:     { name: 'としょかんの ししょさん', src: 'assets/home/npc_shisho.webp?v=0.80.0', lines: [
    'としょかんの おはなしは、1しゅうかんに 1つずつ ふえるよ。',
    'よみおわって しつもんに こたえると、どくしょ カードに スタンプが つくよ。',
    'しつもんへ すすむ まえに、「◀ まえ」で よみかえして おくと あんしんだよ。',
    'おはなしの さいごには、たいせつな ことが かくれて いる ことが おおいよ。',
    'むかしばなしには、むかしの 人の ちえが つまって いるんだよ。',
    'おもしろかった ところを、だれかに はなして みてね。'] },
  b_lab:         { name: 'ラボの けんきゅういんさん', src: 'assets/home/npc_kenkyu.webp?v=0.80.0', lines: [
    'あそびけんは、まいにち 1まいと、しまで ☆を とると もらえるよ。',
    'じしゃく ダッシュの コツ：「てつで できて いるか」を 先に かんがえよう。',
    'きんぞくでも、アルミや どうは じしゃくに つかないんだ。',
    'ミラー めいろは、ひかりが はねかえる むきを よそうしてから まわそう。',
    'でんきの みちは、わの ように ひとまわり つながると あかりが つくよ。',
    'やって みる まえに「どう なるかな？」と よそうして みよう。'] },
  b_ikimonokan:  { name: 'いきものかんの しいくいんさん', src: 'assets/home/npc_shiiku.webp?v=0.80.0', lines: [
    'うごいて いる いきものの うえを ねらって タップすると、あみで つかまえられるよ。',
    'とぶ むしは すばやいよ。うごく 先を よんで タップしよう。',
    'つかまえたら、あしと からだの わかれかたを 見て「こんちゅうかな？」を きめよう。',
    'クモは あしが 8本。こんちゅうの なかまでは ないんだ。',
    'こんちゅうの からだは、あたま・むね・はらの 3つに わかれて いるよ。',
    'いきものを 見る ときは、そっと やさしくね。'] },
  b_petshop:     { name: 'ペットショップの てんちょうさん', src: 'assets/home/npc_petten.webp?v=0.80.0', lines: [
    'ペットは 3びきまで いっしょに くらせるよ。',
    'むかえてから しまで ☆を あつめると、ペットが げいを おぼえるよ。',
    'へやで ペットを なでると、おぼえた げいを 見せて くれるよ。',
    'なまえは あとからでも かえられるよ。',
    'いらっしゃいませ！ どの 子も、なかよく して くれる 人を まって いるよ。'] },
  b_tower:       { name: 'ハテナロボ', src: 'assets/home/npc_robo.webp?v=0.80.0', lines: [
    'ピピッ。きょうの ハテナは 1日 1かい。いろいろな きょうかから 3もん でます。',
    'ぜんぶ せいかいで、あそびけんを 1まい プレゼント。ピピッ。',
    'まちがえた もんだいは、その しまで ふくしゅう すると つよく なれます。',
    'ピピッ！ ハテナの とうへ ようこそ。',
    '「なぜ？」「どうして？」は、まなびの たね です。ピピッ。',
    'きょうの ハテナは 見つかりましたか？'] },
};
// 0.76.0：島の なかまの「おねがい」（先生の 決定 2026-12-16）。1しゅうかんに 1つだけ、たてた たてものの なかまから じゅんばんに。
// 1人 4つ（たてもの 2つ＋学習 2つ）。学習は 教科を きめず「どの しまでも」（学年・島の 開放に かかわらない）。
// ひきうけた ときの 数を おぼえ、n ふえたら できた。ごほうびは ふしぎの かけら 1こ。やらなくても へらない
// kind：fish つった数・fishNew つった しゅるい・cafe カフェ クリア・tenbou クイズ クリア・sky 見つけた せいざ・lib よんだ おはなし・
//       lab ラボ クリア・mushi 見わけて せいかい・mushiNew 見つけた いきもの・tower ハテナに ちょうせんした 日・star ☆の コース・twostar ★の コース
export const QUEST_UNIT = { fish: 'ひき', fishNew: 'ひき', cafe: 'かい', tenbou: 'かい', sky: 'つ', lib: 'つ', lab: 'かい', mushi: 'ひき', mushiNew: 'つ', tower: '日', star: 'つ', twostar: 'つ' };
export const NPC_QUESTS = {
  b_tsuribori: [
    { kind: 'fish', n: 3, ask: 'さかなを 3びき つって きて くれないかな？ どの つりばでも いいよ。' },
    { kind: 'fishNew', n: 1, ask: 'まだ つった ことの ない さかなを 1ぴき つって きて ほしいんだ。' },
    { kind: 'star', n: 2, ask: 'つりも べんきょうも じっくりが だいじ。どの しまでも いいから、☆を 2つ あつめて きて。' },
    { kind: 'twostar', n: 1, ask: 'きのうの つづきを もう いちど。どの しまでも いいから、★を 1つ とって きて。' }],
  b_cafe: [
    { kind: 'cafe', n: 1, ask: 'きょうは おきゃくさんが いっぱい！ おみせを 1かい 大せいこうに して くれる？' },
    { kind: 'cafe', n: 2, ask: 'こんしゅうは いそがしいの。おみせを 2かい 大せいこうに して くれたら うれしいな。' },
    { kind: 'star', n: 3, ask: 'がんばる 人を おうえん して いるよ。どの しまでも いいから、☆を 3つ あつめて きてね。' },
    { kind: 'twostar', n: 1, ask: 'いちど できた ことを、べつの 日に もう いちど。どの しまでも いいから ★を 1つ！' }],
  b_tenboudai: [
    { kind: 'tenbou', n: 1, ask: 'ほうい か ちずきごうの クイズを 1かい クリア して きて くれるかな？' },
    { kind: 'tenbou', n: 2, ask: 'ちずの 名人を めざそう！ クイズを 2かい クリア して きてね。' },
    { kind: 'star', n: 2, ask: 'たかい ところから 見ると、まなびの みちも 見えるよ。どの しまでも ☆を 2つ あつめて きて。' },
    { kind: 'twostar', n: 2, ask: 'しっかり おぼえた しるしが ★だよ。どの しまでも いいから ★を 2つ とって きて。' }],
  b_planetarium: [
    { kind: 'sky', n: 1, ask: '「みつけよう」で、まだ 見つけて いない せいざを 1つ 見つけて きて くれるかな？' },
    { kind: 'star', n: 3, ask: 'ほしを あつめるのは はかせも だいすき。どの しまでも いいから、☆を 3つ あつめて きて。' },
    { kind: 'star', n: 2, ask: 'こんしゅうの おねがい。どの しまでも いいから、☆を 2つ あつめて きて ほしいな。' },
    { kind: 'twostar', n: 1, ask: 'きらりと ひかる ★を 1つ。どの しまでも いいから、とって きて くれる？' }],
  b_library: [
    { kind: 'lib', n: 1, ask: 'まだ よんで いない おはなしを 1つ よんで、しつもんに こたえて きて くれる？' },
    { kind: 'star', n: 3, ask: '本を よむのも まなびだね。どの しまでも いいから、☆を 3つ あつめて きて。' },
    { kind: 'star', n: 2, ask: 'こんしゅうの おねがい。どの しまでも いいから、☆を 2つ あつめて きて ほしいの。' },
    { kind: 'twostar', n: 1, ask: 'よみかえすと よく わかるように、もう いちど できたら ★。どの しまでも ★を 1つ！' }],
  b_lab: [
    { kind: 'lab', n: 1, ask: 'ラボの あそびを 1かい クリア して、けっかを おしえて くれるかな？' },
    { kind: 'lab', n: 2, ask: 'じっけんは くりかえしが だいじ。ラボの あそびを 2かい クリア して きて。' },
    { kind: 'star', n: 2, ask: 'あそびけんは ☆でも もらえるよ。どの しまでも いいから、☆を 2つ あつめて きて。' },
    { kind: 'twostar', n: 2, ask: 'もう いちど たしかめるのが けんきゅう。どの しまでも いいから ★を 2つ とって きて。' }],
  b_ikimonokan: [
    { kind: 'mushi', n: 5, ask: 'むしとりの はらで、いきものを 5ひき 見わけて きて くれるかな？' },
    { kind: 'mushiNew', n: 1, ask: 'まだ ずかんに ない いきものを 1つ 見つけて きて ほしいな。' },
    { kind: 'star', n: 3, ask: 'いきものの せわも まなびも、まいにち すこしずつ。どの しまでも ☆を 3つ あつめて きて。' },
    { kind: 'twostar', n: 1, ask: 'こんしゅうの おねがい。どの しまでも いいから ★を 1つ とって きて。' }],
  b_petshop: [
    { kind: 'star', n: 5, ask: 'ペットたちが げいを 見たがって いるよ。どの しまでも いいから、☆を 5つ あつめて きて！' },
    { kind: 'twostar', n: 2, ask: 'どの しまでも いいから ★を 2つ とって きてね。ペットも おうえん して いるよ。' },
    { kind: 'star', n: 3, ask: '☆を あつめると、ペットが あたらしい げいを おぼえるよ。どの しまでも ☆を 3つ！' },
    { kind: 'twostar', n: 1, ask: 'こんしゅうの おねがい。どの しまでも いいから ★を 1つ とって きて。' }],
  b_tower: [
    { kind: 'tower', n: 2, ask: 'ピピッ。こんしゅう「きょうの ハテナ」に 2日 ちょうせん して ください。' },
    { kind: 'tower', n: 3, ask: 'ピピッ。こんしゅう「きょうの ハテナ」に 3日 ちょうせん して ください。' },
    { kind: 'star', n: 2, ask: 'ピピッ。どの しまでも いいので、☆を 2つ あつめて きて ください。' },
    { kind: 'twostar', n: 1, ask: 'ピピッ。どの しまでも いいので、★を 1つ とって きて ください。' }],
};
export const QUEST_FALLBACK = { kind: 'star', n: 3, ask: 'こんしゅうの おねがい。どの しまでも いいから、☆を 3つ あつめて きて くれるかな？' };

export const WARDROBE_KINDS = [
  { kind: 'outfit',    label: 'ふく' },
  { kind: 'hair',      label: 'かみがた' },
  { kind: 'accessory', label: 'アクセサリー' },
  { kind: 'face',      label: 'ひょうじょう' }, // 0.70.10：かった ひょうじょうは いつでも きりかえ
];
export const WARDROBE_COST = { outfit: { coin: 60 }, hair: {}, accessory: { coin: 20 }, face: { coin: 80 } }; // 0.74.6：ひょうじょう 200 → 80
export const WARDROBE_PRICES = {
  'outfit:basic-d': { coin: 30 }, 'outfit:dress-e': { coin: 30 }, // おためし ねだん（2026-11-19）
  'outfit:santa': { coin: 80 }, 'outfit:santa-skirt': { coin: 80 }, 'outfit:reindeer': { coin: 70 }, 'outfit:hakama': { coin: 80 }, 'outfit:yukata-g': { coin: 70 }, 'outfit:rq-halloween': { coin: 80 },
  'outfit:spring': { coin: 70 }, 'outfit:rain': { coin: 70 }, 'outfit:summer': { coin: 70 }, 'outfit:autumn-knit': { coin: 70 }, 'outfit:setsubun': { coin: 80 },
  'accessory:kabuto': { coin: 30 }, 'accessory:strawhat': { coin: 30 }, 'accessory:usamimi': { coin: 30 }, 'accessory:oni': { coin: 30 },
  'accessory:santa-hat': { coin: 30 }, 'accessory:kanzashi': { coin: 30 }, 'accessory:halloween-hat': { coin: 30 },
};
// 店に ならびはじめる日（この日より前は 見せない）。毎週 すこしずつ ふやす（2026-11-19 きめた）
export const WARDROBE_RELEASE = {
  'outfit:coat-f': '2026-11-20', 'accessory:scarf': '2026-11-20',
  'hair:boy-03': '2026-11-27', 'hair:girl-03': '2026-11-27', 'accessory:cap': '2026-11-27',
  'outfit:sports-h': '2026-12-04', 'accessory:glasses': '2026-12-04',
  'accessory:ribbon': '2026-12-11',
};
// 期間限定（毎年 おなじ 時期に 店に ならぶ。'月-日'。年を またいでも よい）。いちど 買えば ずっと きられる
export const WARDROBE_SEASON = {
  'outfit:santa': ['12-01', '12-31'], 'outfit:santa-skirt': ['12-01', '12-31'], 'accessory:santa-hat': ['12-01', '12-31'], 'outfit:reindeer': ['12-01', '12-31'],
  'outfit:hakama': ['12-28', '01-15'], 'accessory:kanzashi': ['12-28', '01-15'],
  'outfit:yukata-g': ['06-15', '09-15'],                                        // 夏服
  'outfit:coat-f': ['11-01', '03-15'], 'accessory:scarf': ['11-01', '03-15'],  // 冬服
  'outfit:rq-halloween': ['10-01', '10-31'], 'accessory:halloween-hat': ['10-01', '10-31'],
  // v0.19.0 季節の 服・アクセサリー（画像依頼セット05）
  'outfit:spring': ['03-20', '05-15'], 'accessory:sakura-pin': ['03-20', '04-30'], 'accessory:usamimi': ['03-20', '04-30'],
  'accessory:kabuto': ['04-20', '05-10'],
  'outfit:rain': ['05-25', '07-05'],
  'outfit:summer': ['07-01', '08-31'], 'accessory:strawhat': ['06-20', '08-31'],
  'outfit:autumn-knit': ['09-20', '11-30'],
  'outfit:setsubun': ['01-21', '02-05'], 'accessory:oni': ['01-21', '02-05'],
  'accessory:heart': ['02-01', '02-20'], 'accessory:corsage': ['03-01', '03-31'],
};
// 店では 売らない（ミッションの 景品・ガチャ）。もっていれば きせかえやで きられる
export const WARDROBE_REWARD = {
  'outfit:rq-explorer': 'mission', 'outfit:rq-forest': 'mission', 'outfit:rq-autumn': 'mission', 'outfit:rq-harvest': 'mission',
  'outfit:rq-cosmic': 'gacha', 'outfit:rq-royal': 'gacha', 'outfit:rq-legend': 'gacha',
  'accessory:crystal-crown': 'kakera', 'outfit:fushigi-cape': 'kakera', // 0.75.0：かけらの こうかんじょ
};
// はじめから もっている 服（ただ）。はじめの すがたは 共通部品の DEFAULTS.outfit（パーカー）
export const WARDROBE_FREE = ['outfit:casual-c']; // 例：'outfit:adventurer-a': { coin: 80, math: 3 }

// ガチャ「ふしぎの たまご」（2026-11-20）。rate は 百分率。ダブったら dup の コインに かえる
export const GACHA = {
  ranks: [
    { id: 'super',  name: 'スーパーレア', rate: 5,  dup: 300 },
    { id: 'rare',   name: 'レア',         rate: 20, dup: 100 },
    { id: 'normal', name: 'ふつう',       rate: 75 },
  ],
  pool: {
    super: [{ kind: 'furniture', id: 'rainbow_fountain' }, { kind: 'furniture', id: 'hatena_statue' }, { kind: 'furniture', id: 'dragon_egg' }, { kind: 'furniture', id: 'gold_clock' }, { kind: 'outfit', id: 'rq-legend' }],
    rare:  [{ kind: 'furniture', id: 'egg_lamp' }, { kind: 'furniture', id: 'star_globe' }, { kind: 'furniture', id: 'cloud_sofa' }, { kind: 'furniture', id: 'star_bed' }, { kind: 'furniture', id: 'planet_mobile' }, { kind: 'furniture', id: 'book_tree' }, { kind: 'outfit', id: 'rq-cosmic' }, { kind: 'outfit', id: 'rq-royal' }],
    // ふつう：コイン 20〜50 か、ふしぎの かけら。店の 家具・アクセサリーで まだ もっていない ものが あれば それも 出る
    normal: [{ kind: 'coin', min: 20, max: 50 }, { kind: 'coin', min: 20, max: 50 }, { kind: 'material', id: 'fushigi-kakera', count: 1 }, { kind: 'shop' }],
  },
  daily: { study: 1, homework: 1 }, // 1日に もらえる 数（島の たからばこの 分は 島が Island.material で 1日 3まいまで）
};

// 0.75.0：🔮 かけらの こうかんじょ（先生の 決定 2026-12-16。画像依頼セット28）。ここでしか 手に 入らない。
// かけらは 5島 共通の 決まり「たんげんの ★を ぜんぶ そろえたら 1こ」で もらえる。かぐ・かべかざりは なんど でも、きる もの・のりものは 1つだけ
export const KAKERA_SHOP = [
  { kind: 'furniture', id: 'kk_lantern', n: 2 },
  { kind: 'furniture', id: 'kk_mobile',  n: 2 },
  { kind: 'wall',      id: 'kk_window',  n: 3 },
  { kind: 'accessory', id: 'crystal-crown', n: 3 },
  { kind: 'outfit',    id: 'fushigi-cape',  n: 5 },
  { kind: 'ride',      id: 'crystal',       n: 6 },
];

// 0.74.6：ねさげ（先生 2026-12-16「全体的に 高い」）。前の ねだんで 買った 子には、ホームを ひらいた ときに 1回だけ 差額を かえす
export const PRICE_CUT_1 = {
  rides: { heli: 150, plane: 200, dragon: 300, houou: 400 }, face: 120, pet: 70,
  petshop: { coin: 200, mats: { math: 3, kokugo: 3, shakai: 3, rika: 3, eigo: 3 } }, tower: 50, roomBig: 80, roomHuge: 150,
};
