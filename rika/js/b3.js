
// =====================================================================
// ハテナリア つなぎ口（island-link.js） 版 0.1.6
// ---------------------------------------------------------------------
// このかたまりを、各アプリの HTML の <script> の中にそのまま貼り付けて使う。
// ・島のフォルダに置いたとき … 共通部品を読み込み「連携モード」になる
// ・単独で開いたとき（Claudeのリンク、別のサイト、ファイルを直接開く）
//                              … 共通部品がないので「単独モード」になり、何もしない
//
// 使い方（例）
//   const island = await Island.init({ appId: 'keisan-1min', subject: 'math' });
//   if (island.connected) { ... 島につながっているときだけの処理 ... }
//   await Island.reward(3);                 // ひと区切りごとにコイン・素材
//   await Island.record({ minutes: 5 });    // 学習の要約
//   await Island.collect({ id: 'badge-keisan', name: 'けいさん バッジ', img: 'math/assets/island/badge_keisan.webp' }); // かざりだなへ
//   await Island.progress({ id: 'g1-add', name: 'たしざん', star: 1 }); // ☆＝1、★＝2（まなびの きろくへ）
//   const r = await Island.redeemCode('HQ-XXXXX-XXXX'); // ハテナリアコード（0.1.6）→ {ok, why, level, gain}
//
// 単独モードでは reward / record は何もせず null を返し、isUnitOpen は常に true。
// loadState は undefined を返すので、アプリは今までどおり自分の保存を使う。
// =====================================================================
const Island = (() => {
  const I = {
    connected: false,
    book: null,
    profile: null,
    homeUrl: null,
    mode: null,   // 連携モードでは 'school'（クラスに入っている）か 'home'（自習）。単独モードでは null
    grade: null,  // 連携モードでは その冒険の書の学年（1〜6）。単独モードでは null（アプリが自分で決める）
    settings: null, // 連携モードでは 冒険の書の共通設定（読み上げ・ふりがな など）
    furigana: null, // 連携モードでは true／false（習った漢字にも ふりがなを付けるか）。単独モードでは null
    reward: async () => null,
    record: async () => null,
    collect: async () => false,  // 0.1.4
    progress: async () => false, // 0.1.4
    material: async () => null,  // 0.1.5
    redeemCode: async () => ({ ok: false, why: 'offline' }), // 0.1.6 ハテナリアコード（理科クエスト など）
    wallet: async () => null,
    isUnitOpen: async () => true,
    loadState: async () => undefined,
    saveState: async () => false,
  };

  /**
   * @param {object} opt
   * @param {string} opt.appId     アプリの名前（半角英小文字・数字・ハイフン）
   * @param {string} opt.subject   教科（math, rika, kokugo, shakai, eigo など）
   * @param {string} [opt.commonPath='../common/']  このアプリから見た共通部品の場所
   * @param {boolean} [opt.homeButton=true]        連携モードで「ホームに かえる」ボタンを出す
   */
  I.init = async ({ appId, subject, commonPath = '../common/', homeButton = true } = {}) => {
    if (!/^https?:$/.test(location.protocol)) { console.info('[学習アイランド] 単独モード'); return I; }
    try {
      const api = await import(new URL(commonPath + 'island-api.js?v=0.74.4', location.href).href);
      const c = await api.connect({ appId, subject });
      if (!c) return I; // ホームへ移動中
      Object.assign(I, c, { connected: true });
      if (homeButton) {
        const b = document.createElement('a');
        b.href = c.homeUrl;
        b.textContent = '🏝 ホームに かえる';
        b.setAttribute('data-island', 'home');
        b.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9000;min-height:60px;display:flex;align-items:center;'
          + 'padding:0 18px;border-radius:16px;background:#ffd66b;color:#3a3226;font-size:20px;font-weight:bold;'
          + 'text-decoration:none;box-shadow:0 4px 0 #d9a93a;font-family:inherit;touch-action:manipulation';
        b.addEventListener('focus', () => { b.style.outline = '5px solid #3b82f6'; b.style.outlineOffset = '4px'; });
        b.addEventListener('blur', () => { b.style.outline = 'none'; });
        document.body.append(b);
      }
      console.info(`[学習アイランド] 連携モード（冒険の書 ${c.book.id}、共通部品 ${c.version}）`);
    } catch (e) {
      console.info('[学習アイランド] 単独モード', e && e.message ? `（${e.message}）` : '');
    }
    return I;
  };
  return I;
})();


(()=>{
'use strict';
const APP_VERSION='0.29.0',APP_ID='rika-island';
const $=s=>document.querySelector(s);
const cv=$('#cv'),ctx=cv.getContext('2d');
let W=0,H=0,DPR=1,T=56,OX=0,OY=0;
const TOP=66;
function resize(){DPR=Math.min(window.devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);fit();}
function fit(){T=Math.max(28,Math.floor(Math.min(W/MAP.w,(H-TOP-6)/MAP.h)));OX=Math.floor((W-MAP.w*T)/2);OY=TOP+Math.floor((H-TOP-MAP.h*T)/2);
  /* ふくしゅうの 帯は、いちばん 上の たてものの 名前より 下に 出す（名前を かくさない） */
  const hb=document.getElementById('hint');if(hb)hb.style.top=(OY+Math.round(T*0.22))+'px';}
const sx=x=>OX+x*T,sy=y=>OY+y*T;
const DIRS={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const key=(x,y)=>x+','+y,hash=(x,y)=>(((x*73856093)^(y*19349663))>>>0);
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
/* 上の すみの ボタン（いきさき・島の 名前・コイン）に 名前が かからない ように、横に ずらす */
function avoidHud(c,s,x,y,size){c.font=`900 ${size}px "Zen Maru Gothic","Hiragino Maru Gothic ProN","BIZ UDPGothic",sans-serif`;const w=c.measureText(s).width+size*0.5;
  for(const id of ['goto','place','wallet']){const e=document.getElementById(id);if(!e||!e.getClientRects().length||getComputedStyle(e).visibility==='hidden')continue;const r=e.getBoundingClientRect();
    if(y-size>r.bottom+2||y<r.top)continue;
    if(r.left>W/2){if(x+w/2>r.left-6)x=r.left-6-w/2;}else{if(x-w/2<r.right+6)x=r.right+6+w/2;}}
  return x;}
/* 0.29.0：エリア名の 下に「どんな 学びが できるか」（えいごの しまに そろえる。名前より 小さく、うすめ） */
function subLabel(c,t,x,y,fs){c.save();c.font=`700 ${fs}px "Zen Maru Gothic","Hiragino Maru Gothic ProN","BIZ UDPGothic",sans-serif`;c.textAlign='center';c.textBaseline='middle';
  const w=c.measureText(t).width+fs*1.1,hh=fs*1.5;c.fillStyle='rgba(39,66,74,.66)';rr(c,x-w/2,y-hh/2,w,hh,hh/2);c.fill();
  c.fillStyle='#fff';c.fillText(t,x,y+1);c.restore();}
function label(c,s,x,y,size,col){c.font=`900 ${size}px "Zen Maru Gothic","Hiragino Maru Gothic ProN","BIZ UDPGothic",sans-serif`;c.textAlign='center';c.textBaseline='alphabetic';
  c.lineWidth=Math.max(3,size*0.22);c.strokeStyle='rgba(255,255,255,.95)';c.lineJoin='round';c.strokeText(s,x,y);c.fillStyle=col||'#5a3a22';c.fillText(s,x,y);}

/* =========================================================
   りか アイランドの 地図（1画面 18×13）
   ・配置は 島の絵（ホームの 気球の 画面）と おなじ。
     手前：ききゅうはま＋あんないじょ／左：いきものの もり／奥まん中：ほしぞらの おか
     右奥：かざぐるまの みさき／右まん中：ふしぎ じっけんじょ／右手前：ちそうの がけ（川が 海へ）
   ・第1版は あんないじょ だけ 入れる。ほかは きりの 中で「じゅんびちゅう」。
   g 草　r 道　s すなはま　w 川　b 橋
   ========================================================= */
const PLACES=[
  {id:'annai', name:'あんないじょ',        img:'bld_annai', x:7, y:8,w:3,h:3,door:[8,11],open:true,sub:'あそび方と ちずを 見る'},
  {id:'mori',  name:'いきものの もり',     img:'lm_mori',   x:1, y:2,w:3,h:3,door:[2,5],open:true,sub:'生き物の 体や 育ち方を しらべる'},
  {id:'oka',   name:'ほしぞらの おか',     img:'lm_oka',    x:7, y:0,w:3,h:3,door:[8,3],open:true,sub:'太陽や 月、天気の かわり方を 見る'},
  {id:'misaki',name:'かざぐるまの みさき', img:'lm_misaki', x:14,y:0,w:3,h:3,door:[15,3],open:true,sub:'電気や じしゃく、光や 音を ためす'},
  {id:'jikken',name:'ふしぎ じっけんじょ', img:'lm_jikken', x:12,y:4,w:3,h:3,door:[13,7],open:true,sub:'物の すがたや 重さを 実けんで しらべる'},
  {id:'gake',  name:'ちそうの がけ',       img:'lm_gake',   x:14,y:8,w:3,h:3,door:[15,11],open:true,sub:'水の はたらきや 地そうを しらべる'},
];
const MAP=(()=>{const w=18,h=13,g=[];
  for(let y=0;y<h;y++){g.push([]);for(let x=0;x<w;x++)g[y].push(y===h-1?'s':'g');}
  const road=(x0,y0,x1,y1)=>{for(let y=Math.min(y0,y1);y<=Math.max(y0,y1);y++)for(let x=Math.min(x0,x1);x<=Math.max(x0,x1);x++)g[y][x]='r';};
  road(2,7,15,7);road(2,5,2,7);road(8,3,8,7);road(15,3,15,7);road(10,7,10,11);road(5,11,15,11);
  for(const [x,y] of [[11,1],[11,2],[11,3],[11,4],[11,5],[11,6],[11,7],[11,8],[12,8],[12,9],[12,10],[12,11],[12,12]])g[y][x]='w';
  g[7][11]='b';g[11][12]='b';
  const objs=PLACES.map(p=>({k:'place',...p}));
  objs.push({k:'pad',img:'balloon_pad',x:4,y:11,w:2,h:2,deco:true,flat:true});
  for(const [x,y] of [[0,0],[4,0],[5,1],[0,6],[0,9],[1,10],[3,9],[5,9],[4,4],[6,5],[12,2],[17,4],[16,6],[17,10],[9,5],[0,1]])objs.push({k:'tree',img:'deco_tree',x,y,w:1,h:1});
  for(const [x,y] of [[6,2],[4,2],[13,9],[17,8],[1,12],[9,12],[16,12],[2,8]])objs.push({k:'bush',img:'deco_bush',x,y,w:1,h:1});
  const block=new Set();
  for(const o of objs){if(o.deco)continue;for(let yy=o.y;yy<o.y+o.h;yy++)for(let xx=o.x;xx<o.x+o.w;xx++)block.add(key(xx,yy));}
  const doors={};for(const p of PLACES)doors[key(...p.door)]=p;
  return {w,h,g,objs,block,doors};})();

/* ---------- 絵（ない絵は 色だけで かく・きりで かくす） ---------- */
const IMG={};
fetch('assets/island/list.json?v='+APP_VERSION).then(r=>r.ok?r.json():[]).then(names=>(names||[]).forEach(n=>{const i=new Image();i.onload=()=>IMG[n]=i;i.src=`assets/island/${n}.webp?v=${APP_VERSION}`;})).catch(()=>{});

/* ---------- 主人公：共通部品（/common/hero/） ---------- */
let HERO=null,heroLook={gender:'boy'};
async function loadHero(look){heroLook=look||heroLook;
  if(!/^https?:$/.test(location.protocol))return;
  try{const m=await import(new URL('../common/hero/hero.js',location.href).href);HERO=await m.createHero(heroLook);}catch(e){HERO=null;}}
function drawPlayer(c,fx,fy,t,dir,fr){
  c.fillStyle='rgba(0,0,0,.18)';c.beginPath();c.ellipse(fx,fy-t*0.02,t*0.3,t*0.09,0,0,7);c.fill();
  if(HERO){HERO.draw(c,fx,fy,{dir,frame:fr,width:t*1.27});return;}
  c.fillStyle='#ffdcbc';c.beginPath();c.arc(fx,fy-t*0.85,t*0.26,0,7);c.fill();
  c.fillStyle=heroLook.gender==='girl'?'#f08aa8':'#4f8fd9';rr(c,fx-t*0.2,fy-t*0.6,t*0.4,t*0.52,10);c.fill();
}

/* =========================================================
   状態・うごき
   ========================================================= */
let started=false,time=0,busy=false,held=null,path=[],pendingAct=null,marker=null,visitedAnnai=false;
const P={x:5,y:11,tx:5,ty:11,t:0,moving:false,dir:'up'};
function walkable(x,y){if(x<0||y<0||x>=MAP.w||y>=MAP.h)return false;const t=MAP.g[y][x];if(t==='w')return false;try{if(t!=='b'&&!onLand(x,y))return false;}catch(e){}if(MAP.block.has(key(x,y)))return false;return true;}
function tryStep(d){P.dir=d;const [dx,dy]=DIRS[d],nx=P.x+dx,ny=P.y+dy;
  if(walkable(nx,ny)){P.tx=nx;P.ty=ny;P.moving=true;return true;}
  const f=placeAt(nx,ny);if(f)bump(f);return false;}
function placeAt(x,y){return PLACES.find(p=>x>=p.x&&x<p.x+p.w&&y>=p.y&&y<p.y+p.h)||null;}
let lastBump=0;
function bump(p){const d=MAP.doors[key(P.x,P.y)];if(d===p&&p.open&&P.dir==='up'){held=null;act(p);return;}if(performance.now()-lastBump<1200)return;lastBump=performance.now();if(!p.open)toast(`${p.name}は じゅんびちゅう だよ。\nもうすこし まってね。`);}
/* 目の前（または 足もと）に ある 入口 */
function facing(){const d=MAP.doors[key(P.x,P.y)];if(d)return d;const [dx,dy]=DIRS[P.dir];return placeAt(P.x+dx,P.y+dy);}
function update(dt){time+=dt;
  if(P.moving){P.t+=dt*4.6;
    if(P.t>=1){const carry=P.t-1;P.x=P.tx;P.y=P.ty;P.moving=false;P.t=0;
      const d=MAP.doors[key(P.x,P.y)];
      if(d&&d.open&&((!held&&!path.length)||(held==='up'&&P.dir==='up'))){P.dir='up';held=null;enter(d);return;}
      if(d&&!held&&!path.length)P.dir='up';
      if(!locked()&&nextMove())P.t=carry;}}
  else if(!locked())nextMove();}
function locked(){return busy||!started;}
function nextMove(){
  if(held){path=[];pendingAct=null;return tryStep(held);}
  if(path&&path.length){const [nx,ny]=path.shift();if(!tryStep(dirTo(P.x,P.y,nx,ny)))path=[];return P.moving;}
  if(pendingAct){const p=pendingAct;pendingAct=null;P.dir='up';act(p);}
  return false;}
function dirTo(x0,y0,x1,y1){return x1>x0?'right':x1<x0?'left':y1>y0?'down':'up';}
function bfs(tx,ty){const st=key(P.x,P.y),prev={[st]:null},q=[[P.x,P.y]];
  while(q.length){const [x,y]=q.shift();if(x===tx&&y===ty)break;
    for(const [dx,dy] of Object.values(DIRS)){const nx=x+dx,ny=y+dy,k=key(nx,ny);if(k in prev||!walkable(nx,ny))continue;prev[k]=[x,y];q.push([nx,ny]);}}
  if(!(key(tx,ty) in prev))return null;const out=[];let c=[tx,ty];while(c&&key(...c)!==st){out.unshift(c);c=prev[key(...c)];}return out;}
/* ききゅうはま（のりば）の 上か 前で Enter → 行き先を えらぶ（共通 Island.openBalloon、0.4.9） */
function nearPad(){const [dx,dy]=DIRS[P.dir];const inP=(x,y)=>x>=4&&x<6&&y>=11&&y<13;return inP(P.x,P.y)||inP(P.x+dx,P.y+dy);}
async function openBalloon(){if(busy)return;busy=true;held=null;path=[];tone([523,659],0.12);
  try{if(Island.openBalloon)await Island.openBalloon();else toast('ホームに かえってから、ききゅうに のってね。');}catch(e){toast('いまは ききゅうに のれないよ。\nホームに かえる ボタンを つかってね。');}
  finally{busy=false;}}
function act(p){p=p||facing();if(!p&&nearPad()){openBalloon();return;}if(!p)return;tone([523],0.08);if(p.open)enter(p);else toast(`${p.name}は じゅんびちゅう だよ。\nもうすこし まってね。`);}
function enter(p){if(p.id==='annai')openAnnai();else if(AREAS[p.id])openArea(p.id);}

/* ---------- 入力：キーボード・タッチ・マウス（仕様書 2-8） ---------- */
const KEYD={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right',W:'up',S:'down',A:'left',D:'right'};
const OVS=['#go','#annai','#area','#quiz'];
addEventListener('keydown',e=>{
  if(document.body.classList.contains('bgr-open')||document.body.classList.contains('lm-open'))return;   // 🐞・学習マップの まどが 開いて いる あいだは 島は うごかない
  document.body.classList.add('kb');
  if($('#sTitle').classList.contains('on')){if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();start();}return;}   // タイトルは Enter・スペースで すすむ（2-8）
  const open=OVS.find(x=>$(x).classList.contains('on'));
  const typingT=e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName||'')||e.target&&e.target.isContentEditable;
  if(open){if((e.key==='Escape'||(e.key==='Backspace'&&!typingT))&&!e.repeat){e.preventDefault();
      if(open==='#quiz'){if(!$('#qMain').hidden)$('#qQuit').click();else{const b=$('#rBtns .btn:last-child');if(b)b.click();}}
      else closeOv2(open);}
    else if(e.key==='Tab')trapTab(e,$(open));
    return;}
  if(!started){return;}
  const d=KEYD[e.key];if(d){e.preventDefault();held=d;if(!P.moving&&!locked())nextMove();return;}
  if((e.key==='m'||e.key==='M')&&!e.repeat){e.preventDefault();if(!locked())openGo();return;}
  if((e.key==='Enter'||e.key===' ')&&!e.repeat){const a=document.activeElement;
    if(a&&(a.tagName==='BUTTON'||a.tagName==='A')&&a.id!=='act')return;e.preventDefault();if(!P.moving&&!locked())act();}});
/* まどの 中で Tab が 外に でないように */
function trapTab(e,box){const f=[...box.querySelectorAll('button,input,a[href]')].filter(x=>!x.disabled&&x.offsetParent!==null);if(!f.length)return;
  const i=f.indexOf(document.activeElement);
  if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&(i===f.length-1||i<0)){e.preventDefault();f[0].focus();}}
addEventListener('keyup',e=>{const d=KEYD[e.key];if(d&&held===d)held=null;});
addEventListener('pointerdown',()=>document.body.classList.remove('kb'),true);
for(const b of document.querySelectorAll('.dbtn')){const d=b.dataset.d;
  const on=e=>{e.preventDefault();held=d;b.classList.add('on');try{b.setPointerCapture(e.pointerId);}catch(_){}};
  const off=()=>{if(held===d)held=null;b.classList.remove('on');};
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);
  b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(!P.moving)tryStep(d);}});}
let actT=0;$('#act').addEventListener('click',()=>{const n=performance.now();if(n-actT<350)return;actT=n;if(!P.moving&&!locked())act();});
/* 場所まで あるいて 入る（タップ・いきさき） */
function walkTo(p){const [dx,dy]=p.door;if(P.x===dx&&P.y===dy&&!P.moving){P.dir='up';act(p);return;}
  const r=bfs(dx,dy);if(r){path=r;pendingAct=p;marker={x:dx,y:dy,t:0};}}
cv.addEventListener('pointerdown',e=>{if(!started||busy)return;const x=Math.floor((e.clientX-OX)/T),y=Math.floor((e.clientY-OY)/T);
  if(x<0||y<0||x>=MAP.w||y>=MAP.h)return;
  const p=placeAt(x,y)||MAP.doors[key(x,y)];
  if(p){walkTo(p);return;}
  if(!walkable(x,y))return;const r=bfs(x,y);if(r){path=r;pendingAct=null;marker={x,y,t:0};}});
/* ---------- いきさき（M キー・🗺 ボタン） ---------- */
let goLast=null;
const asset=n=>`assets/island/${n}.webp?v=${APP_VERSION}`;
function openGo(){busy=true;held=null;goLast=document.activeElement;const L=$('#gList');L.innerHTML='';
  for(const p of PLACES){const b=document.createElement('button');b.type='button';b.className='gbtn';
    b.innerHTML=`<img src="${asset(p.img)}" alt=""><span>${esc(p.name)}${p.open?(p.sub?`<small class="gsub">${esc(p.sub)}</small>`:''):'<br><small>じゅんびちゅう</small>'}</span>`;
    b.addEventListener('click',()=>{$('#go').classList.remove('on');knOff('#go');busy=false;walkTo(p);$('#act').focus({preventScroll:true});});L.appendChild(b);}
  $('#go').classList.add('on');kn('#go',closeGo);setTimeout(()=>L.querySelector('button').focus(),40);}
function closeGo(){$('#go').classList.remove('on');knOff('#go');busy=false;backFocus(goLast);}
function backFocus(el){if(el&&el.focus&&document.body.contains(el)&&el.offsetParent!==null)el.focus({preventScroll:true});else $('#act').focus({preventScroll:true});}
$('#gClose').addEventListener('click',closeGo);
$('#go').addEventListener('pointerdown',e=>{if(e.target.id==='go')closeGo();});
$('#goto').addEventListener('click',()=>{if(!locked())openGo();});
/* ↑↓←→ で 小窓の ボタンを えらぶ・Esc／Backspace で とじる（共通 keyNav、0.4.9） */
const KN={};
/* 冒険の書が なくても 動く ように、共通の keynav.js を じかに 読む（0.25.2） */
let KNmod=null;const knLoad=()=>KNmod||(KNmod=import(new URL('../common/keynav.js?v=0.74.4',location.href).href));
const knOpen=(sel)=>sel==='#qRes'?!$('#qRes').hidden&&$('#quiz').classList.contains('on'):sel==='#qQ'?$('#qRes').hidden&&$('#quiz').classList.contains('on'):$(sel).classList.contains('on');
function kn(sel,onBack,root){knOff(sel);knLoad().then(m=>{const off=m.installKeyNav($(root||sel),{onBack});if(knOpen(sel))KN[sel]=off;else off();}).catch(()=>{});}
function knOff(sel){if(KN[sel]){try{KN[sel]();}catch(e){}delete KN[sel];}}
function hideArea(){$('#area').classList.remove('on');knOff('#area');}
function closeOv2(sel){if(sel==='#go')closeGo();else if(sel==='#annai')closeAnnai();else if(sel==='#area')closeArea();}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* {漢字|かな} → ふりがな（学年より 上の 漢字）。rb＝画面用、plainTx＝記録用（親字だけ） */
const rb=s=>esc(s).replace(/\{([^|{}]+)\|([^{}]+)\}/g,'<ruby>$1<rt>$2</rt></ruby>');
const plainTx=s=>String(s).replace(/\{([^|{}]+)\|[^{}]+\}/g,'$1');

/* ---------- 音・おしらせ ---------- */
let ac=null;
function tone(freqs,dur){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();
  freqs.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t0=ac.currentTime+i*0.1;o.type='sine';o.frequency.value=f;
    g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(0.2,t0+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
    o.connect(g);g.connect(ac.destination);o.start(t0);o.stop(t0+dur+0.05);});}catch(e){}}
let toastT=0;function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2600);}

/* =========================================================
   かく
   ========================================================= */
/* 島の 輪郭の 絵（island_bg：1920×1080。マス目は 左上(267,72)・1マス77px の 位置に 合わせて 描いて ある） */
const BG={x:267,y:72,t:77};let LAND=null;
function landMask(){const im=IMG.island_bg;if(!im)return null;if(LAND)return LAND;
  try{const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const g=cv.getContext('2d');g.drawImage(im,0,0);
    const isL=(px,py)=>{const d=g.getImageData(Math.max(0,Math.min(im.width-1,px|0)),Math.max(0,Math.min(im.height-1,py|0)),1,1).data;return !(d[2]>d[1]+15&&d[2]>d[0]+40);};
    LAND=[];for(let y=0;y<MAP.h;y++){LAND[y]=[];for(let x=0;x<MAP.w;x++){const cx=BG.x+(x+0.5)*BG.t,cy=BG.y+(y+0.5)*BG.t;LAND[y][x]=isL(cx,cy);}}}catch(e){LAND=null;}
  return LAND;}
const onLand=(x,y)=>{const L=landMask();return !L||!L[y]||L[y][x]!==false;};
function drawIslandBg(c){const im=IMG.island_bg;if(!im)return false;const k=T/BG.t;
  c.drawImage(im,OX-BG.x*k,OY-BG.y*k,im.width*k,im.height*k);return true;}
function drawGround(c){const bg=drawIslandBg(c);
  for(let y=0;y<MAP.h;y++)for(let x=0;x<MAP.w;x++){const t=MAP.g[y][x],X=sx(x),Y=sy(y),h=hash(x,y);
    if(t==='g'){if(!bg){c.fillStyle=(x+y)%2?'#bcdca4':'#b6d79d';c.fillRect(X,Y,T+1,T+1);}
      if(h%5===0&&onLand(x,y)){c.strokeStyle='#9cc686';c.lineWidth=2;const gx=X+(h%40)/40*T*0.7+T*0.15,gy=Y+((h>>8)%40)/40*T*0.6+T*0.3;
        c.beginPath();c.moveTo(gx,gy);c.lineTo(gx-3,gy-7);c.moveTo(gx+3,gy);c.lineTo(gx+5,gy-8);c.stroke();}}
    else if(t==='r'){c.fillStyle='#eddcb6';c.fillRect(X,Y,T+1,T+1);if(h%3===0){c.fillStyle='rgba(160,120,70,.18)';c.beginPath();c.arc(X+T*0.3,Y+T*0.6,T*0.05,0,7);c.fill();}}
    else if(t==='s'){if(!bg){c.fillStyle=(x+y)%2?'#f4e7c6':'#f0e2bf';c.fillRect(X,Y,T+1,T+1);}}
    else if(t==='w'||t==='b'){if(!bg){c.fillStyle='#bcdca4';c.fillRect(X,Y,T+1,T+1);}drawWater(c,x,y,X,Y);if(t==='b')drawBridge(c,x,y,X,Y);}
  }
  if(!bg){c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=4;c.strokeRect(OX-2,OY-2,MAP.w*T+4,MAP.h*T+4);}}
const isW=(x,y)=>x>=0&&y>=0&&x<MAP.w&&y<MAP.h&&(MAP.g[y][x]==='w'||MAP.g[y][x]==='b'||(y===MAP.h&&false));
function drawWater(c,x,y,X,Y){const m=T*0.16,l=isW(x-1,y)?0:m,r=isW(x+1,y)?0:m,u=(isW(x,y-1)||y===0)?0:m,d=(isW(x,y+1)||y===MAP.h-1)?0:m;
  c.fillStyle='#e9d9b0';c.fillRect(X+l*0.4,Y+u*0.4,T+1-l*0.4-r*0.4,T+1-u*0.4-d*0.4);
  c.fillStyle='#8fcbe8';c.fillRect(X+l,Y+u,T+1-l-r,T+1-u-d);
  c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=Math.max(2,T*0.05);c.lineCap='round';
  const ph=(time*0.8+((x*7+y*3)%10)/10)%1;c.beginPath();c.moveTo(X+T*0.3,Y+T*(0.15+ph*0.7));c.lineTo(X+T*0.55,Y+T*(0.15+ph*0.7));c.stroke();}
function drawBridge(c,x,y,X,Y){const vert=isW(x,y-1)||isW(x,y+1);c.fillStyle='#d9a066';
  if(vert){c.fillRect(X-1,Y+T*0.12,T+2,T*0.76);c.strokeStyle='#b07a44';c.lineWidth=2;for(let i=1;i<5;i++){c.beginPath();c.moveTo(X+i*T/5,Y+T*0.12);c.lineTo(X+i*T/5,Y+T*0.88);c.stroke();}
    c.fillStyle='#a8703c';c.fillRect(X-1,Y+T*0.08,T+2,T*0.08);c.fillRect(X-1,Y+T*0.84,T+2,T*0.08);}
  else{c.fillRect(X+T*0.12,Y-1,T*0.76,T+2);c.strokeStyle='#b07a44';c.lineWidth=2;for(let i=1;i<5;i++){c.beginPath();c.moveTo(X+T*0.12,Y+i*T/5);c.lineTo(X+T*0.88,Y+i*T/5);c.stroke();}}}
function drawImgFoot(c,img,cx,by,wpx){const s=wpx/img.width;c.drawImage(img,cx-wpx/2,by-img.height*s,wpx,img.height*s);}
function drawObj(c,o){const lx=sx(o.x),by=sy(o.y+o.h),ww=o.w*T,cx=lx+ww/2,img=IMG[o.img];
  if((o.k==='tree'||o.k==='bush')&&!onLand(o.x,o.y+o.h-1))return;
  if(o.k==='tree'){if(img)drawImgFoot(c,img,cx,by,T*1.3);return;}
  if(o.k==='bush'){if(img)drawImgFoot(c,img,cx,by,T*1.05);return;}
  if(o.k==='pad'){if(img)drawImgFoot(c,img,cx,by-T*0.1,ww*1.05);return;}
  if(img)drawImgFoot(c,img,cx,by,ww*(o.id==='annai'?1.12:o.id==='misaki'?0.82:1.08));}
function drawFog(c,o){const lx=sx(o.x)-T*0.3,ty=sy(o.y)-T*0.9,ww=o.w*T+T*0.6,hh=(o.h+0.9)*T+T*0.3;
  if(IMG.block_fog){c.drawImage(IMG.block_fog,lx,ty,ww,hh);return;}
  c.fillStyle='rgba(250,250,255,.9)';for(let i=0;i<7;i++){const fx=lx+ww*(0.1+0.8*((i*37)%7)/6),fy=ty+hh*(0.2+0.6*((i*53)%5)/4);c.beginPath();c.arc(fx,fy,T*0.75,0,7);c.fill();}}
function markBubble(c,s,x,y,k){const z=Math.max(12,Math.round(T*0.22));c.font=`900 ${z}px "Zen Maru Gothic","Hiragino Maru Gothic ProN","BIZ UDPGothic",sans-serif`;
  const w=c.measureText(s).width+z*1.2,h=z*1.7;x=Math.max(w/2+4,Math.min(W-w/2-4,x));
  c.fillStyle=k==='now'?'#e3f4ff':'#fff4c9';c.strokeStyle=k==='now'?'#7cc3ea':'#f2c04a';c.lineWidth=2.5;rr(c,x-w/2,y-h/2,w,h,h/2);c.fill();c.stroke();
  c.fillStyle=k==='now'?'#1f6f9a':'#8a5a00';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y+1);c.textBaseline='alphabetic';}
function playerPos(){const k=P.moving?P.t:0;return [P.x+(P.tx-P.x)*k,P.y+(P.ty-P.y)*k];}
function render(){const c=ctx;c.setTransform(DPR,0,0,DPR,0,0);
  c.fillStyle=IMG.island_bg?'#89cdf0':'#9fd0e8';c.fillRect(0,0,W,H);
  c.fillStyle='#b8dff0';for(let i=0;i<14;i++){const wx=(i*173+time*12)%W,wy=(i*97)%H;c.fillRect(wx,wy,22,3);}
  drawGround(c);
  if(marker){marker.t+=1/60;const a=1-marker.t/0.8;if(a<=0)marker=null;else{c.strokeStyle=`rgba(79,179,217,${a})`;c.lineWidth=4;c.beginPath();
    c.ellipse(sx(marker.x)+T/2,sy(marker.y)+T*0.7,T*0.35*(1+marker.t),T*0.15*(1+marker.t),0,0,7);c.stroke();}}
  const [px,py]=playerPos(),list=[];
  for(const o of MAP.objs)list.push({y:o.flat?-1:o.y+o.h,f:()=>drawObj(c,o)});
  const fr=P.moving&&P.t>0.15&&P.t<0.85?1:0;
  list.push({y:py+1.02,f:()=>drawPlayer(c,sx(px)+T/2,sy(py+1)-T*0.1,T,P.dir,fr)});
  list.sort((a,b)=>a.y-b.y);for(const d of list)d.f();
  const fs=Math.max(13,Math.round(T*0.3));
  for(const p of PLACES){if(!p.open)drawFog(c,p);}
  for(const p of PLACES){const cx=sx(p.x)+p.w*T/2;
    {const ly=sy(p.y)+(p.open?T*0.05:T*0.35),lz=p.open?Math.max(13,Math.round(T*0.28)):fs;const lx=avoidHud(c,p.name,cx,ly,lz);label(c,p.name,lx,ly,lz);if(p.open&&p.sub)subLabel(c,p.sub,lx,ly+lz*0.95,Math.max(11,Math.round(lz*0.72)));}
    if(!p.open)label(c,'じゅんびちゅう',cx,sy(p.y+p.h)-T*0.6,Math.max(11,Math.round(T*0.22)),'#7a7a8a');}
  label(c,'ききゅうはま',sx(4)+T,sy(12)+T*0.75,Math.max(12,Math.round(T*0.24)));
  /* 0.26.0：いまの 単元・おすすめの 印（小さな ふきだし。建物の 名前は かくさない ように、建物の 下の 方に 出す） */
  for(const p of PLACES){const ms=MARK_AREA[p.id];if(!ms||!p.open)continue;let y=sy(p.y+p.h)-T*0.55;
    for(const k of ms){markBubble(c,MARKS.text[k]||MARK_DEF[k],sx(p.x)+p.w*T/2,y,k);y+=Math.max(22,T*0.4);}}
  const f=started&&!busy&&!P.moving&&facing();$('#act').classList.toggle('off',!f);
  if(f&&f.open){const bx=sx(f.door[0])+T/2,byy=sy(f.door[1]-1)+T*0.1+Math.sin(time*5)*3;c.fillStyle='#fff';c.strokeStyle='#2f84a8';c.lineWidth=3;rr(c,bx-T*0.22,byy-T*0.32,T*0.44,T*0.3,8);c.fill();c.stroke();
    c.fillStyle='#2f84a8';for(let i=-1;i<=1;i++){c.beginPath();c.arc(bx+i*T*0.1,byy-T*0.17,T*0.03,0,7);c.fill();}
    if(document.body.classList.contains('kb')&&MAP.doors[key(P.x,P.y)]===f)label(c,'Enter・↑で はいる',bx,byy-T*0.42,Math.max(13,Math.round(T*0.26)),'#2f84a8');}
}
let last=performance.now();
function loop(now){const dt=Math.min(0.05,(now-last)/1000);last=now;update(dt);render();requestAnimationFrame(loop);}

/* =========================================================
   あんないじょ：ハテナリアコードを うけとる
   ========================================================= */
let lastFocus=null;
function openAnnai(){busy=true;held=null;path=[];lastFocus=document.activeElement;visitedAnnai=true;$('#hint').textContent='もりや みさきの たてものに 入って みよう';
  $('#aRes').className='res';$('#aRes').textContent='';const codes=!!(Island.features&&Island.features.codes);$('#aCode').hidden=!codes;$('#annai').classList.toggle('codes',codes);
  $('#annai').classList.add('on');kn('#annai',closeAnnai);tone([392,523],0.15);setTimeout(()=>(codes?$('#code'):$('#aClose')).focus(),50);}
function closeAnnai(){$('#annai').classList.remove('on');knOff('#annai');busy=false;stepOffDoor();backFocus(lastFocus);}
const WHY={bad:'コードが ちがうみたい。\nもういちど よく みて はってね。',old:'この コードは 3日 すぎて\nつかえなく なったよ。',used:'この コードは もう つかわれているよ。',
  off:'いまは コードが つかえないよ。\n（せんせいの せってい）',offline:'ホームの しまから きてね。\n（ホームを とおると コードが つかえるよ）'};
let redeeming=false;
async function redeem(){if(redeeming)return;const v=$('#code').value.trim(),res=$('#aRes');
  if(!v){$('#code').focus();return;}
  redeeming=true;$('#aGo').disabled=true;
  let r;try{r=await Island.redeemCode(v);}catch(e){r={ok:false,why:'err'};}
  if(r&&r.ok){const g=r.gain||{};
    res.className='res';void res.offsetWidth;res.className='res ok';
    res.textContent=`🎉 りかクエスト、がんばったね！（レベル ${r.level}）\n🪙 コイン ＋${g.coin||0}　💧 りかの そざい ＋${g.material||0}`+(g.bonus?'\n（きょう はじめての りかで ＋2こ！）':'');
    $('#code').value='';tone([523,659,784,1047],0.28);sparkle();refreshWallet();}
  else{res.className='res';void res.offsetWidth;res.className='res ng';res.textContent=WHY[r&&r.why]||'うまく いかなかったよ。\nもういちど ためしてね。';tone([330,262],0.18);}
  setTimeout(()=>{redeeming=false;$('#aGo').disabled=false;},400);}
function sparkle(){const pnl=$('#aPanel'),b=$('#aRes');const ox=b.offsetLeft+b.offsetWidth/2,oy=b.offsetTop+b.offsetHeight/2;
  for(let i=0;i<14;i++){const s=document.createElement('span');s.className='spark';s.textContent=i%3?'✨':(i%2?'🪙':'💧');
    const a=i/14*Math.PI*2,r=110+Math.random()*60;s.style.left=ox+'px';s.style.top=oy+'px';s.style.setProperty('--dx',Math.cos(a)*r+'px');s.style.setProperty('--dy',Math.sin(a)*r*0.7+'px');
    pnl.appendChild(s);setTimeout(()=>s.remove(),1200);}}
$('#aGo').addEventListener('click',redeem);
$('#aClose').addEventListener('click',closeAnnai);
/* りかの ちず（共通の learn-map。14-8）：行＝学習指導要領の 4つの 柱、列＝学年。単元を おすと その エリアへ */
$('#aMap').addEventListener('click',async()=>{try{
    const [LM,map]=await Promise.all([import(new URL('../common/learn-map.js?v=0.74.4',location.href).href),fetch('data/map.json?v='+APP_VERSION).then(r=>r.json())]);
    await loadData();if(!ST)await loadST();
    const prog={};for(const u of DATA.U){const st=u.courses.map(starOf);prog[u.id]={star:st.length?Math.min(...st):0};}
    closeAnnai();busy=true;
    LM.openLearnMap(map,prog,{grade:Island.grade&&Island.grade>=3?Island.grade:3,ac:'#4fb3d9',acd:'#2f8fb5',acl:'#e1f3fa',
      onClose:()=>{busy=false;},
      onUnit:id=>{const u=DATA.U.find(x=>x.id===id);if(!u)return;curGrade[u.area]=u.grade;busy=true;setTimeout(()=>openArea(u.area),0);}});
  }catch(e){toast('ちずを ひらけなかったよ');busy=false;}});
$('#code').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.repeat){e.preventDefault();redeem();}});
$('#annai').addEventListener('pointerdown',e=>{if(e.target.id==='annai')closeAnnai();});

async function refreshWallet(){if(!Island.connected)return;try{const w=await Island.wallet();$('#wCoin').textContent=w.coin||0;$('#wMat').textContent=(w.materials&&w.materials.rika)||0;$('#wallet').classList.add('on');}catch(e){}}


/* =========================================================
   いきものの もり：3年「こん虫」と チャレンジ ノート（v0.2.0・仕様書 2-7、13章）
   ・ヒントは 2だんかい。1かいめ まちがい→ヒント1、2かいめ→ヒント2（なければ かいせつ）、さいご→かいせつと こたえ
   ・ヒントで せいかいした もんだいは ☆★に かぞえない
   ・おなじ タグを 2しゅうかんの うちに 2かい まちがえたら ノートに 入る。3かい つづけて ヒントなしで せいかいしたら クリア
   ========================================================= */
let DATA=null,ST=null,closedU=new Set();
const DAY=864e5;
const ymd=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
/* 0.5.0：全学年。data/index.json の 単元を ぜんぶ 読んで 1つに まとめる。
   エリアは 6学年 共通（4つの 柱：エネルギー＝みさき・粒子＝じっけんじょ・生命＝もり・地球＝おか／がけ）。
   DATA.units＝コース（☆★の 単位）。key は「単元key.u1」の 形に して、ほかの 単元と ぶつからないように する */
async function loadData(){if(DATA)return DATA;
  const ix=await (await fetch('data/index.json?v='+APP_VERSION)).json();
  const files=await Promise.all(ix.units.map(u=>fetch('data/'+u.file+'?v='+APP_VERSION).then(r=>r.ok?r.json():null).catch(()=>null)));
  const D={units:[],tags:[],questions:[],U:[]};
  ix.units.forEach((U,k)=>{const f=files[k];if(!f)return;const pre=U.key+'.',uu={...U,courses:[]};D.U.push(uu);
    for(const c of f.units){const cc={...c,key:pre+c.key,unit:uu,grade:U.grade,area:U.area};uu.courses.push(cc);D.units.push(cc);}
    for(const t of f.tags)D.tags.push({...t,area:U.area,grade:U.grade});
    for(const q of f.questions)D.questions.push({...q,set:pre+q.set,area:U.area,grade:U.grade});});
  DATA=D;return DATA;}
const tagArea=t=>(DATA.tags.find(x=>x.tag===t)||{}).area;
function blank(){return {v:2,units:{},seen:{},errs:[],notes:{},mem:{},tests:{}};}
async function loadST(){let s=null;try{if(Island.connected)s=await Island.loadState();}catch(e){}
  ST=s&&typeof s==='object'?s:blank();for(const k of ['units','seen','notes','mem','tests'])ST[k]=ST[k]||{};ST.errs=Array.isArray(ST.errs)?ST.errs:[];
  /* 0.2.1：ID を 2-6 の 形（教科コード rika）に そろえた。0.2.0 の 記録（sci.…）を 書きかえる */
  const fix=k=>String(k).replace('sci.g3.insect.u','rika.g3.B.insect.u').replace('sci.g3.insect.','rika.g3.insect.').replace('sci.g3.B.','rika.g3.B.');
  for(const k of ['units','seen','notes','mem']){const o=ST[k],n={};for(const [a,v] of Object.entries(o))n[fix(a)]=v;ST[k]=n;}
  ST.errs=ST.errs.map(e=>({...e,tag:fix(e.tag)}));}
async function saveST(){try{if(Island.connected)return await Island.saveState(ST);}catch(e){}return true;}
const labelOf=t=>(DATA.tags.find(x=>x.tag===t)||{}).label||t;
const activeNotes=()=>Object.entries(ST.notes).filter(([,n])=>!n.cleared).map(([tag,n])=>({tag,...n})).sort((a,b)=>a.since<b.since?-1:1);
const starOf=u=>(ST.units[u.id]||{}).star||0;
/* =========================================================
   ふくしゅうの しくみ（間を あけた 思い出し練習）
   ・タグ（つまずきの 種類）ごとに「安定度 S（日）」を もつ。思い出せる 見こみ R は
     わすれる 曲線 R(t)=(1+19/81・t/S)^-0.5（FSRS-4.5 と 同じ 形。t=S の とき R=0.9）
   ・R が 0.9 を 下回る 日（前回から S 日後）に「きょうの ふくしゅう」に 出す
   ・ヒントなしで 思い出せたら S を のばす。間が あいて 思い出しにくく なって いたほど 大きく のばす
     （のばし方：×(2＋2.5×(1−R))。同じ日に くりかえしても のびない。はじめて：ヒントなし 2日、それ以外 1日）
   ・ヒントで できたら S は そのまま。まちがえたら S を ちぢめて（×0.3）、すぐ やりなおし（その場で もう1問）
   ・同じ タグでも 毎回 ちがう 問題を 出す（答えを おぼえるのでは なく、考え方を 思い出す）
   ========================================================= */
const R_TARGET=0.9,S_MAX=120,S_CLEAR=7;
/* 0.2.1：共通の /common/review.js（13-3。もとは この島の しくみ）を つかう。読めない ときだけ 下の 同じ 計算を つかう */
let RV=null;async function loadRV(){if(RV)return RV;try{RV=await import(new URL('../common/review.js',location.href).href);}catch(e){RV=null;}return RV;}
const daysBetween=(a,b)=>Math.round((new Date(b+'T00:00')-new Date(a+'T00:00'))/DAY);
const recallP=(m,day=ymd())=>RV?RV.recall(m,day):Math.pow(1+19/81*Math.max(0,daysBetween(m.lastDay,day))/Math.max(0.5,m.S),-0.5);
const nextDay=m=>{if(RV)return RV.nextDue(m);const d=new Date(m.lastDay+'T00:00');d.setDate(d.getDate()+Math.max(1,Math.round(m.S)));return ymd(d);};
const isDue=(m,day=ymd())=>nextDay(m)<=day;
function updateMem(tag,r){if(RV){RV.update(ST.mem,tag,r);return;}const day=ymd();let m=ST.mem[tag];
  if(!m){ST.mem[tag]={S:r==='self'?2:1,lastDay:day,reps:1,lapses:r==='miss'?1:0};return;}
  if(m.lastDay===day){if(r==='miss'){m.S=Math.max(0.5,m.S*0.5);m.lapses++;}return;} // 同じ日の くりかえしでは のばさない
  const R=recallP(m,day);
  if(r==='self')m.S=Math.min(S_MAX,m.S*(2+2.5*(1-R)));
  else if(r==='miss'){m.S=Math.max(0.5,m.S*0.3);m.lapses++;}
  m.lastDay=day;m.reps++;}
/* きょう ふくしゅうする タグ：ノートの タグを 先に、つぎに 思い出せる 見こみが ひくい じゅん */
function dueTags(){if(RV)return RV.dueTags(ST.mem,{notes:ST.notes,known:DATA.tags.map(x=>x.tag)});const day=ymd();return Object.entries(ST.mem).filter(([t,m])=>isDue(m,day)&&DATA.tags.some(x=>x.tag===t))
  .map(([t,m])=>({tag:t,R:recallP(m,day),note:!!(ST.notes[t]&&!ST.notes[t].cleared)})).sort((a,b)=>(b.note-a.note)||(a.R-b.R)).map(x=>x.tag);}
function dueList(){return Object.entries(ST.mem).map(([tag,m])=>({tag:String(tag).slice(0,60),on:nextDay(m)})).sort((a,b)=>a.on<b.on?-1:a.on>b.on?1:0).slice(0,100);}
function whenText(tag){const m=ST.mem[tag];if(!m)return '';const d=daysBetween(ymd(),nextDay(m));return d<=0?'きょう ふくしゅう':d===1?'つぎは あした':`つぎは ${d}日ご`;}
const courseOpen=c=>{const cs=c.unit.courses,i=cs.indexOf(c);return i<=0||starOf(cs[i-1])>=1;};
function notesPayload(){const lim=ymd(new Date(Date.now()-60*DAY));
  return Object.entries(ST.notes).filter(([,n])=>!n.cleared||(n.clearedAt||'')>=lim)
    .map(([tag,n])=>({tag:tag.slice(0,60),label:plainTx(labelOf(tag)).slice(0,40),since:n.since,cleared:!!n.cleared}))
    .sort((a,b)=>(a.cleared-b.cleared)||(a.since<b.since?-1:1)).slice(0,50);}
async function refreshClosed(){closedU=new Set();if(!Island.connected)return;
  for(const u of DATA.units){const sk=[...new Set(DATA.questions.filter(q=>q.set===u.key).map(q=>q.skill))];
    for(const s of sk){try{if(!(await Island.isUnitOpen(s))){closedU.add(u.key);break;}}catch(e){}}}}
/* ---- 0.26.0：教科書の 単元の じゅん・名前（Island.textbook・tbOf）と、いまの 単元・おすすめの 印（Island.unitMarks。共通仕様書 14-21） ---- */
/* 先生が 教科書を えらんで いない ときの じゅん（東京書籍の 単元の じゅん） */
const TB_DEF='g3.B.spring,g3.B.plant,g3.B.butterfly,g3.A.wind,g3.B.insect,g3.B.sun,g3.A.light,g3.A.sound,g3.A.weight,g3.A.circuit,g3.A.magnet,g4.B.season,g4.B.body,g4.B.temp,g4.A.current,g4.B.rain,g4.B.moon,g4.B.nwater,g4.A.air,g4.A.volume,g4.A.heat,g4.A.water,g5.B.weather,g5.B.sprout,g5.B.medaka,g5.B.flower,g5.B.typhoon,g5.B.river,g5.A.dissolve,g5.B.human,g5.A.emag,g5.A.pendulum,g6.A.burn,g6.B.body,g6.B.plant,g6.B.eco,g6.B.moon,g6.B.strata,g6.B.quake,g6.A.lever,g6.A.elec,g6.A.solution,g6.B.earth'.split(',').map(s=>'rika.'+s);
const MARK_DEF={now:'📍 いま ならって いるよ',review:'⭐ おすすめ：ふくしゅう',next:'⭐ おすすめ：つぎは ここ'};
let MARKS={now:null,nowAll:[],rec:null,text:MARK_DEF},MARK_AREA={};
const sameU=(id,p)=>!!id&&!!p&&(id===p||id.startsWith(p+'.')||p.startsWith(id+'.'));
const tbOf=u=>{try{return Island.textbook&&typeof Island.tbOf==='function'?Island.tbOf(u.id):null;}catch(e){return null;}};
/* 教科書の 表に ある 単元は 表の じゅん。ない 単元（ほかの 学年 など）は 東京書籍の じゅんで その あと */
const tbPos=u=>{const t=tbOf(u);if(t)return t.index;const k=TB_DEF.indexOf(u.id);return 1e4+(k<0?999:k);};
const tbName=u=>{const t=tbOf(u);return t?t.name:u.name;};
const nmKey=x=>plainTx(x).replace(/[\s\u200b]/g,'');
const unitDone=u=>u.courses.length>0&&u.courses.every(c=>starOf(c)>=1);
function refreshMarks(){MARKS={now:null,nowAll:[],rec:null,text:MARK_DEF};MARK_AREA={};
  if(!DATA||!ST||!Island.nowUnit||typeof Island.unitMarks!=='function')return;
  const nus=String(Island.nowUnit).split(','),hit=DATA.U.find(u=>nus.some(n=>sameU(u.id,n)));if(!hit)return;
  /* いまの 単元の 学年の 単元を、教科書の じゅんに ならべて わたす（done＝コースが ぜんぶ ☆） */
  const list=DATA.U.filter(u=>u.grade===hit.grade).sort((a,b)=>tbPos(a)-tbPos(b)).map(u=>({id:u.id,done:unitDone(u)}));
  try{const m=Island.unitMarks(list);if(m)MARKS={...m,nowAll:m.nowAll||[],text:{...MARK_DEF,...(m.text||{})}};}catch(e){return;}
  const areaOf=id=>(DATA.U.find(u=>u.id===id)||{}).area,add=(a,k)=>{if(a&&!(MARK_AREA[a]=MARK_AREA[a]||[]).includes(k))MARK_AREA[a].push(k);};
  if(MARKS.now)add(areaOf(MARKS.now),'now');
  if(MARKS.rec&&MARKS.rec.why!=='now')add(areaOf(MARKS.rec.id),MARKS.rec.why);}
const markOf=u=>{const m=[];if(MARKS.nowAll.includes(u.id))m.push('now');if(MARKS.rec&&MARKS.rec.why!=='now'&&MARKS.rec.id===u.id)m.push(MARKS.rec.why);return m;};
function sendProgress(){if(!Island.connected||typeof Island.progress!=='function')return;
  for(const u of DATA.units){const s=starOf(u);if(s)Island.progress({id:u.id,name:plainTx(u.name),star:s,area:AREAS[u.area].name}).catch(()=>{});}}

/* ---- エリア（画面 いっぱいの シート。左に ぬしと ふくしゅう、右に 学年の タブと コース） ---- */
const AREAS={
  mori:  {name:'いきものの もり',emoji:'🌳',who:'もりの ぬし',
    say:'ようこそ いきものの もりへ。生き物の 体や 育ち方を しらべよう。わすれかけた ころに ふくしゅうすると、ながく おぼえて いられるよ。'},
  misaki:{name:'かざぐるまの みさき',emoji:'⚡',who:'みさきの ぬし',
    say:'ようこそ かざぐるまの みさきへ。じしゃくや 電気、てこ など、力の はたらきを たしかめよう。'},
  jikken:{name:'ふしぎ じっけんじょ',emoji:'🧪',who:'じっけんじょの ぬし',
    say:'ようこそ ふしぎ じっけんじょへ。水や 空気など、物の すがたが かわる わけを 実験で たしかめよう。'},
  oka:   {name:'ほしぞらの おか',emoji:'🔭',who:'おかの ぬし',say:'ようこそ ほしぞらの おかへ。太陽や かげ、月や 星、天気の 変わり方を 空を 見上げて たしかめよう。'},
  gake:  {name:'ちそうの がけ',emoji:'⛰',who:'がけの ぬし',say:'ようこそ ちそうの がけへ。流れる 水の はたらきや、地そうの しまもようの なぞを しらべよう。'}};
let arLast=null,curArea='mori',curGrade={};
/* ぬしの 絵が まだ ない ときは、その エリアの 目じるしの 絵を つかう */
const hasImg=n=>!!IMG[n];
function faceOf(a,mood){const n='nushi_'+a+(mood?'_'+mood:'');return hasImg(n)?{src:asset(n),lm:false}:hasImg('nushi_'+a)?{src:asset('nushi_'+a),lm:false}:{src:asset('lm_'+a),lm:true};}
function setFace(el,a,mood){const f=faceOf(a,mood);el.src=f.src;el.classList.toggle('lm',f.lm);}
/* 学年：じぶんの 学年（Island.grade）に もんだいが あれば それ。なければ 近い 学年。タブで ほかの 学年も えらべる */
const gradesIn=a=>[...new Set(DATA.U.filter(u=>u.area===a).map(u=>u.grade))].sort();
function pickGrade(a){if(curGrade[a])return curGrade[a];const gs=gradesIn(a),my=Island.grade||0;if(!gs.length)return my||3;
  /* 0.26.0：いまの 単元・おすすめが この エリアに ある ときは、その 学年を ひらく */
  {const id=MARKS.now&&MARK_AREA[a]&&MARK_AREA[a].includes('now')?MARKS.now:MARKS.rec&&MARK_AREA[a]?MARKS.rec.id:null,u=id&&DATA.U.find(x=>x.id===id&&x.area===a);if(u)return u.grade;}
  if(gs.includes(my))return my;const low=gs.filter(g=>g<my);return low.length?low[low.length-1]:gs[0];}
async function openArea(a){busy=true;held=null;path=[];arLast=document.activeElement;$('#hint').hidden=true;
  await loadData();if(!ST)await loadST();await refreshClosed();refreshMarks();curArea=a;renderArea();$('#area').classList.add('on');kn('#area',closeArea);tone([392,523],0.15);
  setTimeout(()=>{let b=$('#arList .ubtn:not([disabled])')||$('#arClose');
    /* 0.26.0：いまの 単元・おすすめの 印が ある ときは、その 単元の さいしょの コースへ */
    const m=$('#arList .uhead .umark');if(m){let e=m.closest('.uhead').nextElementSibling;while(e&&!e.classList.contains('uhead')){if(e.classList.contains('ubtn')&&!e.disabled){b=e;break;}e=e.nextElementSibling;}{const h=m.closest('.uhead'),r=h.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight*0.6)h.scrollIntoView({block:'start'});}}
    b.focus({preventScroll:true});},60);}
function closeArea(){hideArea();busy=false;stepOffDoor();backFocus(arLast);}
function stepOffDoor(){P.dir='down';held=null;path=[];pendingAct=null;}
function renderArea(){const A=AREAS[curArea],g=pickGrade(curArea),units=DATA.U.filter(u=>u.area===curArea&&u.grade===g).sort((x,y)=>(tbPos(x)-tbPos(y))||((x.order||0)-(y.order||0)));$('#area').dataset.area=curArea;
  const bg=$('#arBg');if(hasImg('amap_'+curArea)){bg.src=asset('amap_'+curArea);bg.classList.remove('none');}else bg.classList.add('none');
  const cs=units.flatMap(u=>u.courses);setFace($('#arNushi'),curArea,cs.length&&cs.every(c=>starOf(c)>=1)?'happy':'');
  $('#arTitle').textContent=`${A.emoji} ${A.name}`;$('#arSay').textContent=A.say;
  /* 学年の タブ（3〜6年。もんだいの ない 学年は じゅんびちゅう） */
  const G=$('#arGrades'),has=gradesIn(curArea);G.innerHTML='';
  for(const k of [3,4,5,6]){const b=document.createElement('button');b.type='button';b.className='gtab'+(k===g?' on':'');b.setAttribute('aria-pressed',k===g);
    b.innerHTML=`${k}年${has.includes(k)?'':'<small>じゅんびちゅう</small>'}`+(k===Island.grade?'<i>じぶん</i>':'');b.disabled=!has.includes(k);
    b.addEventListener('click',()=>{curGrade[curArea]=k;renderArea();const f=$('#arGrades .gtab.on');if(f)f.focus({preventScroll:true});});G.appendChild(b);}
  const my=Island.grade||0;
  $('#arSub').innerHTML=rb((units.length?`${g}年「${[...new Set(units.map(tbName))].join('」「')}」`+(my&&g>my?`（${g}年生で ならうよ）`:'')+'　':'この 学年の もんだいは じゅんびちゅう。')
    +(units.length?'5もんの うち 4もん ヒントなしで できたら ☆。べつの 日に もう一ど できたら ★':''));
  const L=$('#arList');L.innerHTML='';
  for(const u of units){const t=tbOf(u),mk=markOf(u);
    /* 単元の 看板：教科書の 表が ある ときは「📘番号 教科書の 単元名」（島の 名前は 小さく そえる）。いまの 単元・おすすめの 印も ここに */
    if(units.length>1||t||mk.length){const h=document.createElement('h3');h.className='uhead';
      h.innerHTML=(t?`<span class="tb">📘${esc(t.no)}</span> ${rb(t.name)}`+(nmKey(t.name)!==nmKey(u.name)?`<small class="isl">（${rb(u.name)}）</small>`:''):rb(u.name))
        +mk.map(k=>`<span class="umark ${k}">${esc(MARKS.text[k]||MARK_DEF[k])}</span>`).join('');L.appendChild(h);}
    u.courses.forEach((c,i)=>{const s=starOf(c),open=courseOpen(c),cl=closedU.has(c.key);
      const b=document.createElement('button');b.type='button';b.className='ubtn';
      b.innerHTML=`<span class="ico">${i+1}</span><span class="nm">${rb(c.name)}${!open?'<span class="lk">🔒 まえの ☆を とると ひらくよ</span>':cl?'<span class="lk">🔒 せんせいが まだ ひらいて いないよ</span>':''}</span>`+
        `<span class="stamp ${s===2?'s2':s===1?'s1':''}" aria-label="${s===2?'★':s===1?'☆':'まだ'}">${s===2?'★':'☆'}</span>`;
      b.disabled=!open||cl;b.addEventListener('click',()=>{hideArea();startSet({mode:'unit',unit:c});});L.appendChild(b);});
    /* 📝 まとめテスト：単元が 開いていて、さいごの コースが 開いている とき */
    const lc=u.courses[u.courses.length-1];
    if(lc&&courseOpen(lc)&&!u.courses.some(c=>closedU.has(c.key))){const t=document.createElement('button');t.type='button';t.className='ubtn tbtn';
      const last=(ST.tests[u.id]||[]).slice(-1)[0];
      t.innerHTML=`<span class="ico">📝</span><span class="nm">まとめテスト<span class="ts">${last?`まえの テスト　📘${starsOf(last.chi[0],last.chi[1])}　💡${starsOf(last.shi[0],last.shi[1])}`:'10もん。しる・できる と かんがえる を たしかめよう'}</span></span>`;
      t.addEventListener('click',()=>{hideArea();startSet({mode:'test',unit:u});});L.appendChild(t);}}
  const X=$('#arExtra');X.innerHTML='';X.appendChild(noteBox(curArea,g));}
function noteBox(a,g){const N=activeNotes().filter(n=>tagArea(n.tag)===a),D=dueTags().filter(t=>tagArea(t)===a),box=document.createElement('div');box.className='nbox';
  box.innerHTML=`<h3>🔁 きょうの ふくしゅう</h3><p class="small">${D.length?`${D.length}こ あるよ。`:'きょうの ふくしゅうは おわり！'}</p>`
    +`<h3>📒 チャレンジ ノート</h3>`+(N.length?`<ul>${N.slice(0,3).map(n=>`<li>${rb(labelOf(n.tag))} <small>（${whenText(n.tag)}）</small></li>`).join('')}${N.length>3?`<li>ほか ${N.length-3}こ</li>`:''}</ul>`
      :`<p class="small">ノートは からっぽ！</p>`);
  const nb=document.createElement('button');nb.type='button';nb.className='nbtn';
  nb.textContent=D.length?`🔁 ふくしゅうする（${Math.min(D.length,6)}こ）`:'🌟 はってん もんだい（5もん）';
  nb.addEventListener('click',()=>{hideArea();startSet(D.length?{mode:'review',area:a}:{mode:'note',n:5,area:a,grade:g,advOnly:true});});box.appendChild(nb);
  return box;}
$('#arClose').addEventListener('click',closeArea);

/* ---- もんだいの えらび方 ---- */
const seenAt=q=>ST.seen[q.id]||0;
function bySeen(list){return shuffle(list).sort((a,b)=>seenAt(a)-seenAt(b));}
/* まとめテスト：知識・技能 6もん（コースから じゅんに）＋ 思考・判断・表現 4もん（たりなければ はってんから）。ならびは 知識→思考 */
function testSet(u){const pre=u.key+'.',all=DATA.questions.filter(q=>q.set.startsWith(pre)&&!q.hold),used=new Set();
  const per=u.courses.map(c=>bySeen(all.filter(q=>q.set===c.key&&q.level==='basic'&&q.kan!=='shi')));
  const chi=[];let k=0;while(chi.length<6&&per.some(a=>a.length)){const a=per[k++%per.length];if(a.length){const q=a.shift();chi.push(q);used.add(q.id);}}
  const shi=[...bySeen(all.filter(q=>q.level==='basic'&&q.kan==='shi')),...bySeen(all.filter(q=>q.level==='adv'))].slice(0,4);shi.forEach(q=>used.add(q.id));
  /* 思考の もんだいが たりない ときは、知識・技能で 10もんに する */
  const rest=bySeen(all.filter(q=>q.level==='basic'&&!used.has(q.id)&&q.kan!=='shi'));while(chi.length+shi.length<10&&rest.length)chi.push(rest.shift());
  return [...chi.map(q=>({...q,kan:'chi'})),...shi.map(q=>({...q,kan:'shi'}))];}
const starsOf=(n,t)=>!t?'—':n>=t*0.8?'★★★':n>=t*0.5?'★★☆':'★☆☆';
function pickUnit(u){return shuffle(bySeen(DATA.questions.filter(q=>q.set===u.key&&q.level==='basic'&&!q.hold)).slice(0,5));}
function pickTag(tag,avoid){const c=DATA.questions.filter(q=>q.tag===tag&&q.level==='basic'&&!q.hold&&!avoid.has(q.id));return bySeen(c)[0]||null;}
/* ふくしゅう：きょうの タグ 1つにつき 1問（さいだい 6） */
function pickReview(max=6,area){const used=new Set(),out=[];for(const t of dueTags().filter(t=>!area||tagArea(t)===area).slice(0,max)){const q=pickTag(t,used);if(q){out.push(q);used.add(q.id);}}return out;}
/* 宿題（?start=note）：ノートの タグ → きょうの ふくしゅう → ノートの のこり → はってん の じゅんで n問 */
function pickNote(n,area,grade,advOnly){const inA=t=>!area||tagArea(t)===area,used=new Set(),out=[],N=advOnly?[]:activeNotes().map(x=>x.tag).filter(inA),D=advOnly?[]:dueTags().filter(inA);
  const order=[...D.filter(t=>N.includes(t)),...D.filter(t=>!N.includes(t)),...N.filter(t=>!D.includes(t))];
  for(let k=0;out.length<n&&order.length&&k<n*3;k++){const q=pickTag(order[k%order.length],used);if(q){out.push(q);used.add(q.id);}}
  /* はってん：その エリア・学年 → その エリア → じぶんの 学年 → ぜんぶ の じゅんで さがす */
  const A=DATA.questions.filter(q=>q.level==='adv'&&!q.hold),gr=grade||Island.grade;
  const pool=[A.filter(q=>(!area||q.area===area)&&q.grade===gr),A.filter(q=>!area||q.area===area),A.filter(q=>q.grade===gr),A].find(x=>x.length)||[];
  const adv=bySeen(pool);for(let i=0;out.length<n&&adv.length;i++)out.push(adv[i%adv.length]);
  return out;}

/* ---- 1セット（答え方の 部品は 共通の quiz-kit 0.2.0。14章） ---- */
let KIT=null;async function loadKit(){if(KIT)return KIT;KIT=await import(new URL('../common/quiz-kit.js?v=0.74.4',location.href).href);return KIT;}
let S=null,Q=null,CTL=null;
async function startSet(o){await loadData();if(!ST)await loadST();
  try{await loadKit();}catch(e){toast('もんだいを ひらけなかったよ。\nホームの しまから きてね。');busy=false;return;}
  const list=o.mode==='test'?testSet(o.unit):o.mode==='unit'?(o.pool?shuffle(bySeen(o.pool).slice(0,o.n||5)):pickUnit(o.unit)):o.mode==='review'?pickReview(6,o.area):pickNote(Math.max(1,Math.min(20,o.n||5)),o.area,o.grade,o.advOnly);
  if(!list.length){toast('きょうの ふくしゅうは おわりだよ');busy=false;stepOffDoor();return;}
  const adv=list.every(q=>q.level==='adv');
  S={...o,adv:o.mode==='test'?false:adv,list,i:0,res:[],t0:Date.now(),events:[],extra:0,area:o.unit?o.unit.area:o.area};busy=true;held=null;path=[];
  knOff('#qRes');$('#qMain').hidden=false;$('#qRes').hidden=true;$('#quiz').classList.add('on');showQ();
  /* 問題の 画面の ↑↓←→ は 共通の quiz-kit（0.7.3）に まかせる（答え → つぎへ・✕ やめる、つぎへ ↑ → 答え）。
     部品が 動かさなかった ときだけ 島が 動かす。Esc・Backspace は「とちゅうで やめる？」 */
  if(!KN['#qQ'])knQ();}
function knQ(){knOff('#qQ');knLoad().then(m=>{if(!knOpen('#qQ')||KN['#qQ'])return;const root=$('#quiz');
  const SEL='button:not([disabled]),a[href],[tabindex="0"],[data-nav]';
  const items=()=>[...root.querySelectorAll(SEL)].filter(el=>!el.closest('[data-nonav],[hidden],[inert]')&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
  const typing=t=>t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable);
  const onKey=e=>{if(!knOpen('#qQ'))return;const k=e.key;
    if(k==='Escape'||(k==='Backspace'&&!typing(e.target))){if(e.repeat)return;e.preventDefault();e.stopPropagation();askQuit();return;}
    if(!/^Arrow(Up|Down|Left|Right)$/.test(k)||e.ctrlKey||e.metaKey||e.altKey)return;
    if(typing(e.target)&&(k==='ArrowLeft'||k==='ArrowRight'))return;
    const before=document.activeElement;
    /* 部品の setTimeout(0) より あとに 見る（2だん） */
    setTimeout(()=>setTimeout(()=>{if(e.defaultPrevented||document.activeElement!==before||!knOpen('#qQ'))return;
      const list=items();if(!list.length)return;const nx=list.includes(before)?m.nearest(list,before,k):list[0];
      if(nx){nx.focus();try{nx.scrollIntoView({block:'nearest',inline:'nearest'});}catch(_){}}},0),0);};
  addEventListener('keydown',onKey,true);KN['#qQ']=()=>removeEventListener('keydown',onKey,true);}).catch(()=>{});}
function headText(){return S.mode==='test'?`📝 まとめテスト　${S.unit.name}`:S.mode==='unit'?`${AREAS[S.unit.area].emoji} ${S.unit.name}`:S.adv?'🌟 はってん もんだい':S.mode==='review'?'🔁 きょうの ふくしゅう':'📒 チャレンジ ノート';}
/* すすみぐあい：もんだいの 数だけ 点。いまは 輪、できたら エリアの 色、まちがえたら うすい 赤 */
function drawDots(){const D=$('#qDots');D.innerHTML='';
  S.list.forEach((q,i)=>{const e=document.createElement('i');const r=S.res[i];e.className=i===S.i&&!(Q&&Q.done)?'c':r?(r.r==='miss'?'m':'d'):i===S.i?'c':'';D.appendChild(e);});}
function showQ(){const q=S.list[S.i];Q={q,done:false};$('#quiz').dataset.area=q.area||S.area||'mori';
  $('#qHead').innerHTML=rb(headText());$('#qCount').innerHTML=(S.mode==='test'?(q.kan==='shi'?'💡 かんがえる':'📘 しる・できる'):S.mode!=='unit'&&q.tag?rb(labelOf(q.tag)):'')+(q._again?'（もう一ど）':'');
  hideTalk();drawDots();
  if(CTL){CTL.destroy();CTL=null;}
  $('#qTools').innerHTML='';
  /* 0.29.0：あなうめの 選択肢は 毎回 まぜる（正しい ことばが いつも 先頭に こない ように） */
  const vq=q.kind==='fill'&&Array.isArray(q.blanks)?{...q,blanks:q.blanks.map(b=>Array.isArray(b.options)?{...b,options:shuffle(b.options)}:b)}:q;
  CTL=KIT.mountQuestion($('#qBody'),vq,{onAnswer:onAns,theme:'island',showHint:false,
    report:Island.features?.report&&Island.askReport?(info)=>Island.askReport({...info,version:APP_VERSION}):undefined});   // 🐞 ほうこく（14-11）
  $('#qScroll').scrollTop=0;}
/* ぬしの ふきだし（ヒント・せいかい・こたえ） */
function say(kind,lead,html,next){const t=$('#qTalk');
  t.hidden=false;t.className='talk '+kind;
  const a=(Q&&Q.q&&Q.q.area)||S.area||'mori';setFace($('#qFace'),a,kind==='ok'?'happy':'');$('#qWho').textContent=AREAS[a].who;
  $('#qFb').innerHTML=`<span class="lead">${lead}</span>${html||''}`;
  $('#qNext').hidden=!next;if(kind==='hint'){t.classList.remove('shake');void t.offsetWidth;t.classList.add('shake');}}
function hideTalk(){$('#qTalk').hidden=true;$('#qNext').hidden=true;}
const exHtml=q=>q.explain?`<span class="ex">${esc(q.explain)}</span>`:'';
/* 13-1 の じゅん：ヒント → もう一ど → かいせつと こたえ。○×は 1かい まちがえたら かいせつ */
function onAns(r){const q=Q.q;
  if(r.correct){const res=(r.tries===1&&!r.hintsUsed)?'self':'hint';tone(res==='self'?[659,880]:[587,784],0.16);
    say('ok',res==='self'?'⭕ せいかい！':'⭕ せいかい！ ヒントで できたね',exHtml(q),true);finishQ(res);return;}
  tone([330,262],0.14);
  if(q.kind!=='tf'&&CTL.hintsLeft){const h=CTL.hint();CTL.retry();
    /* 1つ えらぶ もんだいは、まちがえた 答えを えらべなく する（同じ 答えを えらびなおさない） */
    if(q.kind==='choice'){const b=$(`#qBody .qk-b[data-i="${r.value}"]`);if(b)b.disabled=true;}
    say('hint','💡 もう一ど かんがえて みよう',h?`<span class="ex">${esc(h)}</span>`:'',false);return;}
  CTL.reveal();say('miss','👀 こたえを みて たしかめよう',exHtml(q),true);finishQ('miss');}
function finishQ(r){const q=Q.q;Q.done=true;S.res.push({q,r});ST.seen[q.id]=Date.now();const rev=applyNote(q,r)||(S.mode!=='unit'&&S.mode!=='test'&&r==='self'?1:0);S.res[S.res.length-1].review=rev;
  if(q.tag)updateMem(q.tag,r);
  /* その場で やりなおし：まちがえた タグは、ちがう 問題で もう1問（1セット さいだい 2問）。正しく 思い出せるまで くりかえす */
  if(q.tag&&r!=='self'&&S.extra<2&&S.mode!=='test'){const used=new Set(S.list.map(x=>x.id)),q2=pickTag(q.tag,used);if(q2){S.list.push({...q2,_again:true});S.extra++;}}
  drawDots();
  const nx=$('#qNext');nx.textContent=S.i+1<S.list.length?'つぎへ ▶':'けっか ▶';setTimeout(()=>nx.focus({preventScroll:true}),50);saveST();}
/* もどりちは「ノートの もんだいを ヒントなしで といた」なら 1（宿題の やった数＝review）。ノートの セットでは ぜんぶ かぞえる（とちゅうで クリアしても・はってん もんだいも） */
/* チャレンジ ノート：同じ タグを 2しゅうかんに 2かい まちがえたら 入る。
   クリアは「間を あけた ふくしゅうで、ヒントなしで 思い出せた」とき（安定度 S が 7日 以上に なったら）。
   同じ日に 3かい つづけて できても、それだけでは クリアに しない（すぐ わすれる ことが あるため） */
function applyNote(q,r){if(!q.tag)return 0;const now=Date.now(),N=ST.notes;let n=N[q.tag];const active=n&&!n.cleared;
  ST.errs=ST.errs.filter(e=>now-e.at<14*DAY);
  if(r==='self'){if(active){const m=ST.mem[q.tag],day=ymd();
      const S2=m&&m.lastDay!==day?Math.min(S_MAX,m.S*(2+2.5*(1-recallP(m,day)))):(m?m.S:0);
      if(RV?RV.wouldClear(m,'self',day):S2>=S_CLEAR){n.cleared=true;n.clearedAt=ymd();S.events.push({done:q.tag});}}
    return active?1:0;}
  ST.errs.push({tag:q.tag,at:now});
  if(active)return 0;
  if(ST.errs.filter(e=>e.tag===q.tag).length>=2){N[q.tag]={since:ymd(),cleared:false};ST.errs=ST.errs.filter(e=>e.tag!==q.tag);S.events.push({add:q.tag});}
  return 0;}
let qN=0;$('#qNext').addEventListener('click',()=>{const n=performance.now();if(n-qN<250)return;qN=n;if(S.i+1<S.list.length){S.i++;showQ();}else endSet(false);});
/* 問題の とちゅうで やめる ときは 確かめる（✕・Esc・Backspace とも。共通 0.4.10）。さいしょは［つづける］ */
function doQuit(){if(S&&S.res.length)endSet(true);else closeQuiz();}
let qcLast=null;
function askQuit(){const c=$('#qConfirm');if(!c.hidden)return;qcLast=document.activeElement;c.hidden=false;setTimeout(()=>$('#qcGo').focus({preventScroll:true}),0);}
function qcClose(){$('#qConfirm').hidden=true;if(qcLast&&qcLast.isConnected)try{qcLast.focus({preventScroll:true});}catch(e){}}
$('#qcGo').addEventListener('click',qcClose);
$('#qcQuit').addEventListener('click',()=>{$('#qConfirm').hidden=true;doQuit();});
addEventListener('keydown',e=>{const c=$('#qConfirm');if(c.hidden||!$('#quiz').classList.contains('on'))return;
  const k=e.key;e.stopImmediatePropagation();
  if(k==='Escape'||k==='Backspace'){e.preventDefault();if(!e.repeat)qcClose();return;}
  if(k==='Tab'||k.startsWith('Arrow')){e.preventDefault();($('#qcGo')===document.activeElement?$('#qcQuit'):$('#qcGo')).focus();return;}
  if(k==='Enter'||k===' ')return;   // えらんで いる ボタンを おす
  e.preventDefault();},true);
$('#qQuit').addEventListener('click',()=>{if(!$('#qRes').hidden){const b=$('#rBtns .btn:last-child');if(b)b.click();return;}askQuit();});
function closeQuiz(){knOff('#qRes');knOff('#qQ');$('#qConfirm').hidden=true;if(CTL){CTL.destroy();CTL=null;}$('#quiz').classList.remove('on');hideTalk();busy=false;S=null;if(started){stepOffDoor();$('#act').focus({preventScroll:true});}}

/* 0.29.0：ふしぎの かけら */
const unitLive=c=>DATA.questions.filter(q=>q.set===c.key&&!q.hold&&q.level!=='adv').length;
const unitAllStar=uu=>{const cs=(uu.courses||[]).filter(c=>DATA.questions.some(q=>q.set===c.key&&!q.hold&&q.level!=='adv'));return cs.length>0&&cs.every(c=>(ST.units[c.id]||{}).star===2);};
async function giveKakera(k){ST.kakera=ST.kakera||{};ST.kakeraPend=ST.kakeraPend||{};if(ST.kakera[k])return 0;
  let r=null;if(Island.connected&&typeof Island.material==='function'){try{r=await Island.material({id:'fushigi-kakera',count:1});}catch(e){r=null;}}
  if(r){ST.kakera[k]=ymd();delete ST.kakeraPend[k];}else ST.kakeraPend[k]=1;
  await saveST();return r?1:0;}
async function retryKakera(){if(!ST||!ST.kakeraPend)return;let n=0;for(const k of Object.keys(ST.kakeraPend)){if(ST.kakera&&ST.kakera[k]){delete ST.kakeraPend[k];continue;}n+=await giveKakera(k);}
  if(n)toast(`🔮 ふしぎの かけらを ${n}こ 見つけた！ ホームの こうかんじょで つかえるよ`);}
async function endSet(partial){const res=S.res,main=res.filter(x=>!x.q._again),selfN=main.filter(x=>x.r==='self').length,total=main.length;
  let starMsg='',stamp=0;
  if(!partial&&S.mode==='unit'&&total>=Math.min(5,unitLive(S.unit))&&total>0){const u=S.unit,o=ST.units[u.id]||{star:0};
    if(total>=5?selfN>=4:selfN>=total){if(!o.star){o.star=1;o.starDay=ymd();stamp=1;starMsg='☆ クリア！';const cs=u.unit.courses,i=cs.indexOf(u);if(cs[i+1])starMsg+=`\n「${cs[i+1].name}」が ひらいたよ`;}
      else if(o.star===1&&o.starDay!==ymd()){o.star=2;o.starDayB=ymd();stamp=2;starMsg='★ ていちゃく！　すごい！';}
      else if(o.star===1){stamp=1;starMsg='☆ クリア！（★は、べつの 日に もう一ど できたら もらえるよ）';}
      else{stamp=2;starMsg='★ ていちゃく ずみ！';}}
    else starMsg=total>=5?'5もんの うち 4もん ヒントなしで できたら ☆ だよ':'ぜんぶ ヒントなしで できたら ☆ だよ';
    ST.units[u.id]=o;if(o.star&&typeof Island.progress==='function'&&Island.connected)Island.progress({id:u.id,name:plainTx(u.name),star:o.star,area:AREAS[u.area].name}).catch(()=>{});refreshMarks();}
  /* まとめテスト：観点ごとに じぶんで（ヒントなし）・ヒントで・もんだいの 数。☆★・クリアには かんけい しない */
  let TK=null;
  if(S.mode==='test'){const c={chi:{self:0,hint:0,total:0},shi:{self:0,hint:0,total:0}};
    for(const x of main){const b=c[x.q.kan==='shi'?'shi':'chi'];b.total++;if(x.r==='self')b.self++;else if(x.r==='hint')b.hint++;}
    TK=c;if(!partial){const a=ST.tests[S.unit.id]=ST.tests[S.unit.id]||[];a.push({d:ymd(),chi:[c.chi.self,c.chi.total,c.chi.hint],shi:[c.shi.self,c.shi.total,c.shi.hint]});while(a.length>5)a.shift();}}
  if(await saveST()===false)return; /* 新しい 記録が あり、画面を 読みなおす ところ */
  const by={};for(const x of res){const k=x.q.skill,b=by[k]=by[k]||{id:k,self:0,hint:0,miss:0,review:0,correct:0,total:0};
    b[x.r]++;b.total++;if(x.r!=='miss')b.correct++;b.review+=x.review||0;}
  let g=null;
  if(Island.connected){try{g=await Island.reward(res.length);}catch(e){}
    try{await Island.record({minutes:Math.max(1,Math.round((Date.now()-S.t0)/60000)),mode:S.mode==='test'?'test':S.mode==='unit'?'unit':S.mode==='review'?'review':(S.adv?'advanced':'note'),
      unit:S.unit?S.unit.id:undefined,hw:S.hw||undefined,skills:Object.values(by),notes:notesPayload(),due:dueList(),
      ...(TK&&!partial?{test:{unit:S.unit.unit?S.unit.unit.id:S.unit.id,name:plainTx(S.unit.name).replace(/\u200b/g,'').trim().slice(0,40),chi:TK.chi,shi:TK.shi}}:{})});}catch(e){}
    refreshWallet();}
  /* 0.29.0：ふしぎの かけら（ホームの 5島 共通の 決まり 2026-12-16）。単元の コースが ぜんぶ ★ に なったら 1こ。
     前から ★が そろって いた 単元も、つぎに その 単元の コースを おえた ときに 1回。わたせなかった ときは 島を ひらいた とき・つぎに おえた ときに もう一度 */
  let kakeraN=0;
  if(!partial&&S.mode==='unit'&&S.unit&&S.unit.unit){const uu=S.unit.unit;if(unitAllStar(uu))kakeraN=await giveKakera('unit:'+uu.key);}
  const tags=[...new Set(res.map(x=>x.q.tag).filter(Boolean))],nd=tags.map(t=>ST.mem[t]&&nextDay(ST.mem[t])).filter(Boolean).sort()[0];
  const again=res.filter(x=>x.q._again).length;
  const ev=S.events.map(e=>e.add?`📒 ノートに「${labelOf(e.add)}」を かいたよ`:`🎉 ノートの「${labelOf(e.done)}」を クリア！`);
  if(CTL){CTL.destroy();CTL=null;}hideTalk();$('#qMain').hidden=true;$('#qRes').hidden=false;knOff('#qQ');kn('#qRes',()=>{const b=$('#rBtns .btn:last-child');if(b)b.click();},'#quiz');$('#qDots').innerHTML='';$('#qTools').innerHTML='';$('#qCount').textContent='';
  const ra=S.area||'mori';setFace($('#rFace'),ra,selfN>=Math.ceil(total*0.8)?'happy':'');
  $('#rStamp').innerHTML=stamp?`<div class="bigstamp ${stamp===1?'s1':''}">${stamp===2?'★':'☆'}</div>`:'';
  $('#rTitle').textContent=partial?'ここまで できたよ':'おわり！';
  $('#rBig').innerHTML=TK?['chi','shi'].filter(k=>TK[k].total).map(k=>{const b=TK[k];return `<span class="tline">${k==='chi'?'📘 しる・できる':'💡 かんがえる'}　${starsOf(b.self,b.total)}　${b.total}もん中 ${b.self}もん じぶんで できた${b.hint?`（ヒントで ${b.hint}もん）`:''}</span>`;}).join('')
    :rb(`${total}もん ちゅう ${selfN}もん ヒントなしで できたよ`+(starMsg?`\n${starMsg}`:''));
  $('#rLine').innerHTML=rb([TK&&main.some(x=>x.r!=='self')?'まちがえた もんだいを れんしゅう してから、もう いちど テストしてみよう':'',again?`🔁 その場で もう一ど ちょうせん：${again}もん`:'',...ev,nd?`📅 つぎの ふくしゅう：${nd===ymd()?'きょう':daysBetween(ymd(),nd)===1?'あした':daysBetween(ymd(),nd)+'日ご'}`:'',g?`🪙 コイン ＋${g.coin}　💧 りかの そざい ＋${g.material}`:'',kakeraN?'🔮 ふしぎの かけらを 1こ 見つけた！ ホームの こうかんじょで つかえるよ':''].filter(Boolean).join('\n'));
  if(!partial&&selfN===total)tone([523,659,784,1047],0.25);
  const R=$('#rBtns');R.innerHTML='';const mk=(t,cls,fn)=>{const b=document.createElement(fn?'button':'a');if(fn){b.type='button';b.addEventListener('click',fn);}b.className='btn '+cls;b.textContent=t;R.appendChild(b);return b;};
  let first;
  if(S.hw&&Island.homeUrl){first=mk('🏝 ホームに もどる','',null);first.href=Island.homeUrl;mk('しまで あそぶ','sub2',()=>{closeQuiz();start();});}
  else{const o=S;if(S.mode==='test')first=mk('📝 もう一ど テスト','ac',()=>startSet({mode:'test',unit:o.unit}));
    else if(S.mode==='unit')first=mk('🔁 もう一ど','ac',()=>startSet({mode:'unit',unit:o.unit}));
    else if(dueTags().some(t=>!o.area||tagArea(t)===o.area))first=mk('🔁 ふくしゅうを つづける','ac',()=>startSet({mode:'review',area:o.area}));
    else first=mk('🌟 はってん もんだい','ac',()=>startSet({mode:'note',n:5,area:o.area,grade:o.grade,advOnly:true}));
    if(o.area)mk(`${AREAS[o.area].emoji} ${AREAS[o.area].name}に もどる`,'sub2',()=>{closeQuiz();busy=true;openArea(o.area);});
    else mk('🗺 しまに もどる','sub2',()=>{closeQuiz();});}
  $('#qScroll').scrollTop=0;
  setTimeout(()=>first.focus({preventScroll:true}),60);}

/* 宿題から：?start=note&n=&hw= のとき、地図を とおらずに ノートの もんだいへ（13-4） */
const QP=new URLSearchParams(location.search);
async function startFromHomework(){const st=QP.get('start');if(!st)return false;
  const n=Math.max(1,Math.min(20,parseInt(QP.get('n'),10)||5)),hw=(QP.get('hw')||'').slice(0,60);
  if(st==='note'){$('#sTitle').classList.remove('on');await startSet({mode:'note',n,hw});return true;}
  /* まとめテストの 宿題：?start=test:rika.g5.B.sprout */
  /* 点検用（?start=q:り3-377,り3-368&dev=1）：えらんだ 問題だけを 出す */
  if(st.startsWith('q:')&&new URLSearchParams(location.search).get('dev')==='1'){await loadData();const ids=st.slice(2).split(',');const qs=DATA.questions.filter(q=>ids.includes(q.no));if(!qs.length)return false;const c=DATA.units.find(u=>u.key===qs[0].set)||{...DATA.units[0],name:'はってん もんだい',area:qs[0].area||DATA.units[0].area};$('#sTitle').classList.remove('on');await startSet({mode:'unit',unit:c,pool:qs,n:qs.length});return true;}
  if(st.startsWith('test:')){await loadData();const u=DATA.U.find(x=>x.id===st.slice(5));if(!u)return false;$('#sTitle').classList.remove('on');await startSet({mode:'test',unit:u,hw});return true;}
  /* 単元・コースの 宿題：単元の ID（sci.g3.insect.u1）か、技能の ID（sci.g3.B.insect-body）・その 前の ほう（sci.g3.B.insect） */
  await loadData();const hit=q=>q.skill===st||q.skill.startsWith(st+'-')||q.skill.startsWith(st+'.')||q.skill.startsWith(st+'#');
  let u=DATA.units.find(x=>x.id===st);
  const qs=u?DATA.questions.filter(q=>q.set===u.key&&q.level==='basic'&&!q.hold):DATA.questions.filter(q=>q.level==='basic'&&!q.hold&&hit(q));
  if(!qs.length)return false;   // しらない ID：ふつうに 島を ひらく
  if(!u)u=DATA.units.find(x=>x.key===qs[0].set);
  $('#sTitle').classList.remove('on');await startSet({mode:'unit',unit:u,n,hw,pool:qs});return true;}

/* =========================================================
   はじめる
   ========================================================= */
function start(){if(started)return;started=true;$('#sTitle').classList.remove('on');$('#hud').classList.add('on');tone([392,523,659],0.2);
  if(document.body.classList.contains('kb'))$('#act').focus({preventScroll:true});}
$('#tGo').addEventListener('click',start);
const ARRIVE=QP.get('arrive')==='balloon';   // 気球で 来た：タイトルを とばして 気球のりばの 前から（14-10）
if(ARRIVE)$('#sTitle').classList.remove('on');else $('#tGo').focus({preventScroll:true});
(async()=>{try{
  resize();addEventListener('resize',resize);requestAnimationFrame(loop);
  await Island.init({appId:APP_ID,subject:'rika'});
  if(Island.connected){const nm=Island.book&&Island.book.name,gr=Island.grade;
    $('#tBook').textContent=`📖 ${nm||''}${gr?`（${gr}ねんせい）`:''}　キーボードでも できるよ`;
    await loadHero((Island.profile&&Island.profile.hero)||{gender:'boy'});refreshWallet();}
  else await loadHero({gender:'boy'});
  try{await loadRV();await loadData();await loadST();sendProgress();refreshMarks();retryKakera();const D=dueTags(),d=D.length;if(d){const as=[...new Set(D.map(tagArea))].filter(Boolean);$('#hint').hidden=false;$('#hint').textContent=`🔁 きょうの ふくしゅうが ${d}こ あるよ`+(as.length===1?`（${AREAS[as[0]].name}）`:'');visitedAnnai=true;}}catch(e){}
  if(await startFromHomework())return;
  if(ARRIVE){start();return;}
  $('#tGo').focus({preventScroll:true});
}finally{
  /* タイトルを とばさなかった とき（?start= が 使えない、とちゅうで エラー など）は、かくした タイトルを もどす（共通仕様書 14-10） */
  if(document.querySelector('#sTitle').classList.contains('on'))document.documentElement.classList.remove('skipT');
}})();
})();
