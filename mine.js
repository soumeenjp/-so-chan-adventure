// 島ステージの鉱山：5回の二択探索、鉱石保管、交換ショップ
import * as THREE from 'three';
const ORE_KEY='sochan-ores', RUN_KEY='sochan-mine-run', COOLDOWN_KEY='sochan-mine-last', EFFECT_KEY='sochan-mine-effects';
const WAIT=10*60*1000;
const ORES=[
 ['blackDiamond','ブラックダイヤモンド','💎',1],['diamond','ダイヤモンド','💠',5],
 ['ruby','ルビー','🔴',10],['sapphire','サファイア','🔷',10],['emerald','エメラルド','🟢',10],
 ['gold','金','🟡',10],['silver','銀','⚪',10],['copper','銅','🟤',10],['platinum','プラチナ','⬜',10],['coal','石炭','⚫',24],
];
const read=(key,fallback={})=>{try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{/* 保存できない */}};
export function createMine({scene,island,game,onOpen,achieve,addCoins,unlockNecklace}){
 const entrance=new THREE.Group(); entrance.position.set(-20.5,0,113.2); island.add(entrance);
 const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.9,...extra});
 const wood=material(0x68442d),rock=material(0x57534f),dark=material(0x100f12);
 const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;entrance.add(m);return m;};
 add(new THREE.BoxGeometry(3.2,.45,.45),wood,0,2.15,0);
 for(const x of [-1.35,1.35])add(new THREE.BoxGeometry(.42,2.2,.48),wood,x,1.1,0);
 add(new THREE.BoxGeometry(2.4,1.65,.12),dark,0,1.05,-.18);
 for(let i=0;i<9;i++){const a=i/9*Math.PI*2;add(new THREE.DodecahedronGeometry(.35+(i%3)*.08),rock,Math.cos(a)*1.8,.35+(i%4)*.42,Math.sin(a)*.45);}
 for(let i=0;i<2;i++)add(new THREE.BoxGeometry(.12,.08,2.7),material(0x77716a),-.55+i*1.1,.08,.55);
 for(let i=0;i<5;i++)add(new THREE.BoxGeometry(.1,.1,.35),wood,-.55,.12,i*.55-.5);
 add(new THREE.BoxGeometry(1.9,.42,.12),material(0x3b2920),0,2.55,.02);
 add(new THREE.BoxGeometry(1.45,.06,.05),material(0xf2c230),0,2.55,.1);
 const entryButton=document.createElement('button');entryButton.textContent='⛏ 鉱山を調べる';
 entryButton.style.cssText='position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:8;display:none;padding:12px 18px;border:0;border-radius:12px;font-size:15px;white-space:nowrap;';game.appendChild(entryButton);
 const overlay=document.createElement('div');overlay.style.cssText='position:absolute;inset:0;z-index:15;display:none;overflow:auto;box-sizing:border-box;padding:42px 16px 28px;background:rgba(19,20,25,.97);color:#fff;text-align:center;touch-action:pan-y;';game.appendChild(overlay);
 const make=(tag,parent,style,value='')=>{const e=document.createElement(tag);e.style.cssText=style;e.textContent=value;parent.appendChild(e);return e;};
 const btnStyle='display:block;width:min(100%,360px);margin:9px auto;padding:13px 12px;border:1px solid #b99b6b;border-radius:12px;background:#51402e;color:#fff;font-size:16px;';
 let near=false,open=false,run=read(RUN_KEY,null);
 const ores=()=>read(ORE_KEY,{}),effects=()=>read(EFFECT_KEY,{}),saveOres=(v)=>write(ORE_KEY,v);
 const close=()=>{open=false;overlay.style.display='none';};
 const header=(title,sub='')=>{overlay.replaceChildren();make('h2',overlay,'margin:0 0 8px;color:#ffe0a0;',title);if(sub)make('p',overlay,'margin:0 0 14px;color:#ddd;',sub);};
 const addButton=(label,fn,disabled=false)=>{const b=make('button',overlay,btnStyle,label);b.disabled=disabled;if(disabled)b.style.opacity='.4';b.addEventListener('click',fn);return b;};
 const inventoryText=()=>ORES.map(([id,name,icon])=>`${icon} ${name} ×${ores()[id]||0}`).join('　');
 function menu(message=''){
  header('⛏ 島の鉱山','二つの道を5回選んで、奥の鉱石を見つけよう！');
  make('p',overlay,'padding:10px;border-radius:10px;background:#302b27;line-height:1.8;',inventoryText());
  if(message)make('p',overlay,'color:#ffe0a0;',message);
  const last=Number(localStorage.getItem(COOLDOWN_KEY)||0),remain=Math.max(0,WAIT-(Date.now()-last)),saved=read(RUN_KEY,null);
  if(saved&&saved.step>0)addButton(`探索を再開する（${saved.step}/5）`,()=>{run=saved;choice();});
  else addButton(remain>0?`次に探索できるまで ${Math.ceil(remain/60000)}分`:'⛏ 探索を始める',start,remain>0);
  addButton('💎 鉱石交換ショップ',shop);addButton('閉じる',close);
 }
 function start(){run={step:0,choices:[]};write(RUN_KEY,run);choice();}
 function choice(){
  header(`🕯 分かれ道 ${run.step+1}/5`,'どちらの道へ進む？');
  make('p',overlay,'color:#d7c5a5;','足元のレールが左右に分かれている。慎重に道を選ぼう。');
  addButton('⬅ 左の道へ進む',()=>select('左'));addButton('右の道へ進む ➡',()=>select('右'));
  make('p',overlay,'color:#aaa;font-size:13px;',`選択済み：${run.choices.map((v,i)=>`${i+1}回目 ${v}`).join(' / ')||'なし'}`);
  addButton('鉱山の入口へ戻る',()=>menu());
 }
 function select(side){run.choices.push(side);run.step++;write(RUN_KEY,run);if(run.step<5)choice();else reward();}
 function reward(){
  const roll=Math.random()*100;let total=0;
  const found=ORES.find(o=>{total+=o[3];return roll<total;})||ORES[ORES.length-1];
  const inv=ores();inv[found[0]]=(inv[found[0]]||0)+1;saveOres(inv);
  localStorage.setItem(COOLDOWN_KEY,String(Date.now()));localStorage.removeItem(RUN_KEY);run=null;achieve('mine');
  header('✨ 鉱石を発見！','5つの分かれ道を突破した！');
  make('div',overlay,'margin:22px auto;padding:22px;border:2px solid #c9a15d;border-radius:16px;background:#332a22;max-width:320px;',`${found[2]} ${found[1]} ×1`);
  make('p',overlay,'color:#ffe0a0;',`出現確率：${found[3]}%\n\n次の探索は10分後！`);
  addButton('鉱山メニューへ',()=>menu());addButton('閉じる',close);
 }
 function shop(){
  header('💎 鉱石交換ショップ','持っている鉱石を使って交換できるよ');
  make('p',overlay,'padding:10px;background:#302b27;border-radius:10px;',inventoryText());
  const trade=(label,needs,action)=>addButton(label,()=>{const inv=ores();if(needs.some(([id,n])=>(inv[id]||0)<n))return;for(const [id,n]of needs)inv[id]-=n;saveOres(inv);action();shop();},needs.some(([id,n])=>(ores()[id]||0)<n));
  trade('ブラックダイヤモンド ×1 → 1,000コイン',[['blackDiamond',1]],()=>addCoins(1000));
  trade('ダイヤモンド ×1 → SPじょうろ（作物の成長速度アップ）',[['diamond',1]],()=>{const e=effects();e.sprinkler=true;write(EFFECT_KEY,e);});
  trade('ルビー・サファイア・エメラルド各1 → 豪華な宝石の首飾り',[['ruby',1],['sapphire',1],['emerald',1]],()=>unlockNecklace());
  trade('金 ×3 → 金の釣り竿（ヌシが釣れるようになる）',[['gold',3]],()=>{const e=effects();e.goldRod=true;write(EFFECT_KEY,e);});
  for(const id of ['gold','silver','copper'])trade(`${ORES.find(o=>o[0]===id)[1]} ×1 → 15コイン`,[[id,1]],()=>addCoins(15));
  trade('石炭 ×1 → 5コイン',[['coal',1]],()=>addCoins(5));addButton('鉱山メニューへ',()=>menu());
 }
 entryButton.addEventListener('click',()=>{if(!near||open)return;open=true;onOpen();overlay.style.display='block';menu();});
 function update(p,height,playing,islandVisible){near=!!(playing&&islandVisible&&height<.6&&Math.hypot(p.x+20.5,p.z-113.2)<2.2);entryButton.style.display=near&&!open?'block':'none';}
 return{update,isActive:()=>open};
}