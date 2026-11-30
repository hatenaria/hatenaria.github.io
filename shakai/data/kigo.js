// しゃかいの しま：3年で 習う 地図記号（東京書籍 3年 P.15・P.18〜19・P.33 に 出て くる もの）
// 形は 国土地理院の 地図記号に あわせて かいた もの（線の 太さ・形を 教科書の 図と 見くらべて たしかめる）
// expl：もとに なった もの（教科書の 説明を もとに、ことばを かえて 書いた もの）
const S = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="#222" stroke-width="7" stroke-linecap="butt" stroke-linejoin="miter">${body}</svg>`;
const TXT = (ch, size = 70, y = 74) => `<text x="50" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="#222" stroke="none" font-family="'Hiragino Kaku Gothic ProN','Noto Sans JP','Noto Sans CJK JP','Yu Gothic',sans-serif">${ch}</text>`;

export const KIGO = [
  { id: 'gakko', name: '学校', ruby: '{学校|がっこう}', kind: 'tatemono', svg: S(TXT('文')),
    expl: '「{文|ぶん}」という {字|じ}の {形|かたち}が もとに なって いるよ。' },
  { id: 'jinja', name: '神社', ruby: '{神社|じんじゃ}', kind: 'tatemono', svg: S('<path d="M14 26H86M24 42H76M34 26V84M66 26V84"/>'),
    expl: '{神社|じんじゃ}の 入り口に ある「とりい」の {形|かたち}だよ。' },
  { id: 'koban', name: '交番', ruby: '{交番|こうばん}', kind: 'tatemono', svg: S('<path d="M30 18L70 84M70 18L30 84"/>'),
    expl: 'けいぼうを 2{本|ほん} {交|こう}さ させた {形|かたち}だよ。' },
  { id: 'keisatsu', name: 'けいさつしょ', ruby: 'けいさつしょ', kind: 'tatemono', svg: S('<circle cx="50" cy="50" r="36" stroke-width="6"/><path d="M34 26L66 74M66 26L34 74" stroke-width="6"/>'),
    expl: 'けいぼうを 2{本|ほん} {交|こう}さ させて、{丸|まる}で かこんだ {形|かたち}だよ。' },
  { id: 'tera', name: '寺', ruby: '{寺|てら}', kind: 'tatemono', svg: S('<path d="M50 16V84M16 50H84M50 16H20M84 50V16M50 84H80M16 50V80" stroke-width="9"/>'),
    expl: 'お{寺|てら}で 見かける「まんじ」の しるしだよ。' },
  { id: 'shiyakusho', name: '市役所', ruby: '{市役所|しやくしょ}', kind: 'tatemono', svg: S('<circle cx="50" cy="50" r="37" stroke-width="6"/><circle cx="50" cy="50" r="20" stroke-width="5"/>'),
    expl: '太さの ちがう 二重丸だよ。もとに なった {形|かたち}は ないよ。' },
  { id: 'hakubutsu', name: 'はくぶつ館', ruby: 'はくぶつ{館|かん}', kind: 'tatemono', svg: S('<path d="M14 38L50 18L86 38Z" stroke-width="6"/><path d="M14 44H86M14 80H86" stroke-width="6"/><path d="M26 48V76M42 48V76M58 48V76M74 48V76" stroke-width="7"/>'),
    expl: 'はくぶつ{館|かん}や びじゅつ{館|かん}の たて{物|もの}の {形|かたち}だよ。' },
  { id: 'yubin', name: 'ゆうびん局', ruby: 'ゆうびん{局|きょく}', kind: 'tatemono', svg: S('<circle cx="50" cy="50" r="37" stroke-width="6"/><path d="M16 38H84M28 52H72M50 52V86" stroke-width="7"/>'),
    expl: '{昔|むかし}、ゆうびんを あつかって いた「ていしんしょう」の「テ」を {丸|まる}で かこんだ {形|かたち}だよ。' },
  { id: 'byoin', name: '病院', ruby: '{病院|びょういん}', kind: 'tatemono', svg: S('<path d="M18 16H82V68L50 86L18 68Z" stroke-width="6"/><path d="M50 30V68M32 49H68" stroke-width="8"/>'),
    expl: '{昔|むかし}の ぐんたいの「えいせいたい」の しるしが もとに なって いるよ。' },
  { id: 'rojin', name: '老人ホーム', ruby: '{老人|ろうじん}ホーム', kind: 'tatemono', svg: S('<path d="M10 52L50 20L90 52" stroke-width="6"/><path d="M22 44V82H78V44" stroke-width="6"/><path d="M44 82V62Q44 54 51 54Q58 54 58 62V68" stroke-width="6"/>'),
    expl: 'たて{物|もの}の 中に つえが かかれて いるよ。' },
  { id: 'hatsuden', name: '発電所', ruby: '{発電所|はつでんしょ}', kind: 'tatemono',
    svg: S('<circle cx="50" cy="50" r="13" stroke-width="6"/><path d="M50 20V35M50 65V80M29 29L39 39M61 61L71 71M71 29L61 39M29 71L39 61" stroke-width="6"/><path d="M63 50H86V18M37 50H14V82" stroke-width="6"/>'),
    expl: '{歯車|はぐるま}と、{電気|でんき}を {送|おく}る {線|せん}を {記号|きごう}に した ものだよ。' },
  { id: 'shobo', name: '消防しょ', ruby: '{消防|しょうぼう}しょ', kind: 'tatemono', svg: S('<path d="M26 22Q28 54 50 56Q72 54 74 22M50 56V86" stroke-width="6"/>'),
    expl: '{昔|むかし}の 火消しが つかった「さすまた」と いう {道具|どうぐ}の {形|かたち}だよ。' },
  { id: 'toshokan', name: '図書館', ruby: '{図書館|としょかん}', kind: 'tatemono', svg: S('<path d="M50 34Q34 24 14 30V74Q34 68 50 78Q66 68 86 74V30Q66 24 50 34V78" stroke-width="6"/>'),
    expl: '{本|ほん}を ひらいた {形|かたち}だよ。' },
  { id: 'ta', name: '田', ruby: '{田|た}', kind: 'tochi', svg: S('<path d="M38 22V78M62 22V78" stroke-width="10"/>'),
    expl: 'いねを かり{取|と}った あとの ようすを {記号|きごう}に した ものだよ。' },
  { id: 'hatake', name: '畑', ruby: '{畑|はたけ}', kind: 'tochi', svg: S('<path d="M24 30L50 72L76 30" stroke-width="7"/>'),
    expl: '{植物|しょくぶつ}の 二まいの {葉|は}（ふたば）を {記号|きごう}に した ものだよ。' },
  { id: 'kaju', name: 'かじゅ園', ruby: 'かじゅ{園|えん}', kind: 'tochi', svg: S('<circle cx="50" cy="62" r="17" stroke-width="6"/><path d="M50 14V45" stroke-width="6"/>'),
    expl: 'りんごや なしなどの {実|み}の {形|かたち}だよ。' },
  { id: 'tetsudo', name: '鉄道', ruby: '{鉄道|てつどう}', kind: 'michi', svg: S('<path d="M10 50H90" stroke-width="10"/><path d="M30 50H44M56 50H70" stroke="#fff" stroke-width="3"/>'),
    expl: '{線路|せんろ}の {形|かたち}を {記号|きごう}に した ものだよ。' },
  { id: 'hashi', name: '橋', ruby: '{橋|はし}', kind: 'michi', svg: S('<path d="M12 30L24 40H76L88 30M12 70L24 60H76L88 70" stroke-width="6"/>'),
    expl: '{橋|はし}の {形|かたち}だよ。' },
];
export const KIGO_BY = Object.fromEntries(KIGO.map((k) => [k.id, k]));
/** <img> で 使う ための data: URL */
export const kigoUrl = (k) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(k.svg);
