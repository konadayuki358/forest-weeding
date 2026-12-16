export const spots=[
 [63,337],[109,336],[159,336],[208,336],[252,337],
 [45,366],[88,366],[135,367],[184,366],[229,367],[270,367],
 [67,397],[114,397],[163,397],[211,397],[254,397]
];
export const flowerNames=['桃色の小花','森のマーガレット','青い小花','黄色い花','すみれ色の花','珊瑚色の花','ひまわり','深紅のバラ','青いケシ','スズラン','月下美人'];
export const weedNames=['雑草A','雑草B','雑草C','雑草D','雑草E','雑草F'];
export const blossomCount=12;
export const rareStart=6, rareChance=.10;
export const rainbowBonus=48;
export const goldRunLength=10;
const inGoldRun=(s,r)=>s.festivalEnd>0&&r<=s.festivalEnd&&r>s.festivalEnd-goldRunLength;
export const festivalOn=(s)=>inGoldRun(s,s.round)||(s.festivalEnd>0&&s.round===s.festivalEnd-goldRunLength&&s.cleared.length===spots.length);
export const potKind=(s,r=s.round)=>inGoldRun(s,r)?'gold':(s.specialPots.find(([round])=>round===r)?.[1]??'plain');
const defaults=()=>({round:0,pulled:0,bloomed:0,weeds:Array(6).fill(0),flowers:Array(flowerNames.length).fill(0),cleared:[],rareBlooms:[],specialPots:[],festivalEnd:0});
export function loadState(data){
 const s=defaults(); if(!data || typeof data!=='object')return s;
 for(const k of ['round','pulled','bloomed'])if(Number.isSafeInteger(data[k])&&data[k]>=0)s[k]=data[k];
 for(const k of ['weeds','flowers'])if(Array.isArray(data[k]))s[k]=s[k].map((_,i)=>Number.isSafeInteger(data[k][i])&&data[k][i]>=0?data[k][i]:0);
 if(Array.isArray(data.cleared))s.cleared=[...new Set(data.cleared.filter(x=>Number.isInteger(x)&&x>=0&&x<spots.length))];
 if(Array.isArray(data.rareBlooms))s.rareBlooms=data.rareBlooms.filter(a=>Array.isArray(a)&&Number.isSafeInteger(a[0])&&a[0]>=Math.max(0,s.round-2)&&a[0]<=s.round&&Number.isInteger(a[1])&&a[1]>=rareStart&&a[1]<flowerNames.length).slice(-2);
 if(Array.isArray(data.specialPots))s.specialPots=data.specialPots.filter(a=>Array.isArray(a)&&Number.isSafeInteger(a[0])&&a[0]>=Math.max(0,s.round-1)&&a[0]<=s.round+1&&(a[1]==='gold'||a[1]==='rainbow')).slice(-3);
 if(Number.isSafeInteger(data.festivalEnd)&&data.festivalEnd>0&&data.festivalEnd>=s.round&&data.festivalEnd-s.round<=goldRunLength)s.festivalEnd=data.festivalEnd;
 if(s.cleared.length===spots.length){s.round++;s.cleared=[]}
 return s
}
export const weedType=(round,i)=>((round%97)*7+i*5+Math.floor(i/3)+Math.floor(i/5))%6;
export const flowerType=(round,s)=>s?.rareBlooms.find(([r])=>r===round)?.[1]??round%rareStart;
export function pull(s,i,random=Math.random,potRandom=Math.random){
 if(i<0||i>=spots.length||!Number.isInteger(i)||s.cleared.includes(i))return false;
 if(s.cleared.length===spots.length)return false;
 s.cleared.push(i);s.pulled++;s.weeds[weedType(s.round,i)]++;
 if(s.cleared.length===spots.length){
   const roll=random();
   if(potKind(s)==='rainbow')s.festivalEnd=s.round+goldRunLength;
   s.specialPots=s.specialPots.filter(([r])=>r>=s.round-1&&r<=s.round);
   if(!inGoldRun(s,s.round+1)){
     const potRoll=potRandom();
     if(potRoll<.30)s.specialPots.push([s.round+1,potRoll<.10?'rainbow':'gold']);
   }
   s.rareBlooms=s.rareBlooms.filter(([r])=>r===s.round-1);
   if(roll<rareChance)s.rareBlooms.push([s.round,rareStart+Math.floor(roll/rareChance*(flowerNames.length-rareStart))]);
   const kind=flowerType(s.round,s), count=kind>=rareStart?1:blossomCount;
   s.bloomed+=count;s.flowers[kind]+=count;
 }
 return true
}
export function pullSpecial(s,random=Math.random,potRandom=Math.random){
 const kind=potKind(s);
 if(kind==='plain'||s.cleared.length===spots.length)return false;
 for(let i=0;i<spots.length;i++)pull(s,i,random,potRandom);
 if(kind==='rainbow'){
   s.pulled+=rainbowBonus;
   for(let i=0;i<rainbowBonus;i++)s.weeds[weedType(s.round,i+spots.length)]++;
 }
 return true
}
export function next(s){if(s.cleared.length!==spots.length)return false;s.round++;s.cleared=[];return true}
export function sweep(x0,y0,x1,y1,r=22){
 const dx=x1-x0,dy=y1-y0,length=dx*dx+dy*dy;
 return spots.map(([x,y],i)=>{const t=length?Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/length)):0;return {i,t,d:Math.hypot(x-x0-t*dx,y-y0-t*dy)}}).filter(o=>o.d<=r).sort((a,b)=>a.t-b.t||a.d-b.d).map(o=>o.i)
}

const easeSlide=t=>{const p=Math.max(0,Math.min(1,t));return p*p*(3-2*p)};
export function planterMotion(ms,reduced=false){
 if(reduced)return {descend:0,enter:0,done:ms>=260};
 const motionTime=ms*1.5;
 const descend=easeSlide((motionTime-590)/360);
 const enter=easeSlide((motionTime-950)/430);
 return {descend,enter,done:motionTime>=1380};
}

// Independent surprise rolls, stable through reload and unrelated to flowers or pot odds.
function surprise(round,salt){
 let n=(round^salt)>>>0;
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
const rootSpots=[6,7,8,9];
export function bigRoot(s,round=s.round){
 return potKind(s,round)==='plain'&&surprise(round,711)<.22
   ? rootSpots[Math.floor(surprise(round,913)*rootSpots.length)] : -1;
}
export const jackpotRoot=(s,round=s.round)=>bigRoot(s,round)>=0&&surprise(round,1347)<.19;
export const bloomProgress=(progress,x,direction=1)=>{
 const position=Math.max(0,Math.min(1,(x-40)/220));
 const stagger=(direction<0?1-position:position)*.50;
 return Math.max(0,Math.min(1,(progress-stagger)/.50));
};
export const butterflyFarewell=round=>round>=0&&surprise(round,3138)<.28;
export const dancingLogs=festivalOn;
export const logDanceStyle=s=>dancingLogs(s)
 ? ['hop','step','bow'][Math.floor(surprise(s.festivalEnd,2929)*3)] : null;
export function pullGarden(s,ids,direction=1){
 const root=bigRoot(s);
 const pulled=[];
 const includesRoot=root>=0&&ids.includes(root)&&!s.cleared.includes(root);
 if(includesRoot){
   const jackpot=jackpotRoot(s);
   const [x,y]=spots[root];
   const nearest=spots.map(([a,b],id)=>({id,d:Math.hypot(a-x,b-y)}))
     .filter(o=>o.id!==root&&o.d<=59&&!s.cleared.includes(o.id))
     .sort((a,b)=>a.d-b.d).slice(0,5);
   const rest=jackpot?spots.map(([x,y],id)=>({id,x,y}))
     .filter(o=>o.id!==root&&!s.cleared.includes(o.id))
     .sort((a,b)=>(direction<0?-1:1)*(a.x-b.x)||a.y-b.y):nearest;
   if(pull(s,root))pulled.push({id:root,root:true,lag:0,...(jackpot&&{jackpot:true})});
   for(const [i,{id}] of rest.entries()){
     if(pull(s,id))pulled.push({id,root:false,lag:jackpot?45+i*24:46+i*37});
   }
 }
 for(const id of ids)if(pull(s,id))pulled.push({id,root:false,lag:0});
 return pulled;
}
