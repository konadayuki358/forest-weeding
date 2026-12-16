import {paintRare} from './rare-art.mjs';
import {gardenSound} from './sound.mjs';
import {spots, flowerNames, weedNames, blossomCount, loadState, weedType, flowerType, rareStart, next, sweep, planterMotion, potKind, pullSpecial, rainbowBonus, festivalOn, bigRoot, butterflyFarewell, dancingLogs, logDanceStyle, pullGarden, jackpotRoot, bloomProgress} from './model.mjs';
const $=id=>document.getElementById(id);
const stage=$('scene'), ctx=stage.getContext('2d', {alpha:false});
const W=360,H=640, shift=159;
const art={};
const skin=['#3f843b','#65944b','#347755','#788b32','#558451','#4b7142'];
const petals=[['#ffcbda','#dd799b'],['#fff6cf','#d9cf9e'],['#a9e5fb','#619fd2'],['#ffdf77','#efaa52'],['#d8baf6','#9a76c0'],['#ffb49a','#e78073']];
const storageKey='forest-weeding-v1';
const soundKey='forest-weeding-sound';
let soundOn=false;
try{soundOn=localStorage.getItem(soundKey)==='on'}catch{}
const sound=gardenSound(soundOn,undefined,danceToKick), soundToggle=$('soundToggle');
function showSound(){
 soundToggle.setAttribute('aria-pressed',String(soundOn));
 soundToggle.textContent=soundOn?'音 ON':'音 OFF';
}
showSound();
soundToggle.addEventListener('click',()=>{
 soundOn=!soundOn;sound.setEnabled(soundOn);showSound();
 if(!soundOn)freeDance();
 if(soundOn)sound.pluck(1);
 try{localStorage.setItem(soundKey,soundOn?'on':'off')}catch{}
});
// Touch activation is granted on release, not on touch pointerdown.
stage.addEventListener('pointerup',()=>sound.unlock(true));
stage.addEventListener('click',()=>sound.unlock(true));
let game;
try{game=loadState(JSON.parse(localStorage.getItem(storageKey)))}catch{game=loadState(null)}
let view='garden', category='weeds', active=null, phase=0, redraw=0, heat=0, ready=false;
const flying=[];
let revealAt=0,bloomDirection=1,jackpotBloom=false;
const potPaint={
 gold:{edge:'#664424',rim:'#bd842f',lip:'#ffdf80',foot:'#b97b2b',line:'#fff0b9',mid:'#d5a243',shade:'#785021',grain:'#c79137',dark:'#94632a'},
 rainbow:{edge:'#583650',rim:'#a669b8',lip:'#f7cfdf',foot:'#6d527d',line:'#f9dfc6',mid:'#cb95aa',shade:'#4a3b64',grain:'#9876a5',dark:'#79568d'},
 plain:{edge:'#4c3828',rim:'#a66c44',lip:'#d7a477',foot:'#a36a46',line:'#dab082',mid:'#c28a62',shade:'#85503a',grain:'#b98057',dark:'#93583d'}
};
const rainbowStripes=['#ed8b8c','#edb482','#ecce83','#a7c687','#83c4cb','#8ea7d9','#bd98d0'];
function syncFestivalSound(){
 const on=view==='garden'&&!document.hidden&&festivalOn(game);
 sound.setFestival(on);
 if(!on||!soundOn)freeDance();
}
document.addEventListener('visibilitychange',syncFestivalSound);
function refreshFestival(){
 syncFestivalSound();
 const on=festivalOn(game);
 stage.dataset.festival=String(on);
 stage.dataset.logDance=String(dancingLogs(game));
 stage.dataset.logStyle=logDanceStyle(game)??"";
 $('festivalBadge').textContent=on?'虹フィーバー · 金の鉢 あと'+(game.festivalEnd-game.round+(game.cleared.length===spots.length?0:1)):'';
}
function gardenHint(){
 refreshFestival();
 const kind=potKind(game), hint=$('hint');
 stage.dataset.pot=kind;
 const root=bigRoot(game);stage.dataset.root=String(root>=0&&!game.cleared.includes(root));
 stage.dataset.rootJackpot=String(jackpotRoot(game)&&stage.dataset.root==='true');
 hint.hidden=kind==='plain'&&game.pulled>0;
 hint.textContent=kind==='rainbow'?'虹の鉢 · タップで抜く':kind==='gold'?'金の鉢 · タップで抜く':'草をなぞって抜こう';
 stage.setAttribute('aria-label',kind==='plain'?'森の庭。上のプランターの草を指でなぞって抜く':hint.textContent);
}
const dancer=document.querySelector(".dancer-hop");
const logs=document.querySelector(".log-dancer");
let kickMotion, logMotion, finaleTimer;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function freeDance(){
 kickMotion?.cancel();kickMotion=null;logMotion?.cancel();logMotion=null;
 delete stage.dataset.beatDance;
}
function danceToKick(time,beat,audio){
 if(reduced||!soundOn||view!=='garden'||stage.dataset.finale==='true'||!dancer.animate)return;
 const timeline=document.timeline.currentTime;
 if(timeline==null)return;
 const timing=audio.getOutputTimestamp?.();
 const delay=timing?.performanceTime>0
   ? timing.performanceTime+(time-timing.contextTime)*1000-performance.now()
   : (time-audio.currentTime+(audio.baseLatency||0))*1000;
 const x=beat%2 ? 1 : -1;
 const anim=dancer.animate([
   {transform:`translate(${x*8}px,3px) rotate(${x*9}deg) scale(1.08,.92)`},
   {transform:`translate(${x*8}px,0px) rotate(${x*6}deg)`,offset:.16},
   {transform:'translate(0,-22px) rotate(0deg)',offset:.54},
   {transform:`translate(${-x*8}px,3px) rotate(${-x*9}deg)`}
 ],{duration:60000/130,fill:'none',easing:'ease-in-out'});
 stage.dataset.beatDance='true';
 const previous=kickMotion;kickMotion=anim;
 anim.startTime=timeline+delay;
 if(previous)previous.onfinish=()=>previous.cancel();
 const style=logDanceStyle(game);
 if(style){
   const earlier=logMotion;
   let frames;
   if(style==='step'){
     frames=[
       {transform:`translate(${x*5}px,1px) rotate(${x*9}deg)`},
       {transform:'translate(0,-6px) rotate(0deg)',offset:.48},
       {transform:`translate(${-x*5}px,1px) rotate(${-x*9}deg)`}
     ];
   }else if(style==='bow'){
     frames=[
       {transform:`translateY(2px) rotate(${x*13}deg) scaleY(.91)`},
       {transform:'translateY(-2px) rotate(0deg)',offset:.46},
       {transform:`translateY(2px) rotate(${-x*13}deg) scaleY(.91)`}
     ];
   }else{
     frames=[
       {transform:`translateY(1px) rotate(${x*6}deg) scale(1.08,.91)`},
       {transform:`translateY(-12px) rotate(${-x*4}deg)`,offset:.6},
       {transform:`translateY(1px) rotate(${-x*6}deg) scale(1.08,.91)`}
     ];
   }
   logMotion=logs.animate(frames,{duration:60000/130,easing:'ease-in-out'});
   logMotion.startTime=anim.startTime;
   if(earlier)earlier.onfinish=()=>earlier.cancel();
 }
}
function showFinale(){
 freeDance();
 stage.dataset.finale='true';
 clearTimeout(finaleTimer);
 finaleTimer=setTimeout(()=>{delete stage.dataset.finale;wake()},reduced?650:970);
}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(game))}catch{}}
function px(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
function poly(c,color,points){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill()}
function shadow(c,x,y,rx,ry){c.fillStyle='#3b2b1f40';c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
function paintWeed(c,x,y,n,k=1){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(k,k);
 const col=skin[n], hi=['#8cc452','#b0bd58','#72ae65','#a6b950','#8dc861','#8bb656'][n];
 px(c,'#3e302b',-7,6,14,3);
 poly(c,'#495631',[[0,7],[-1,-6],[-7,-15],[-6,-7],[1,5],[2,7]]);
 poly(c,col,[[-2,3],[-14,-2],[-17,-14],[-12,-13],[-5,-10],[0,-2]]);
 poly(c,hi,[[-5,-2],[-12,-6],[-15,-12],[-11,-11],[-6,-8]]);
 poly(c,col,[[0,4],[2,-7],[8,-14],[16,-17],[15,-10],[12,-5],[7,1]]);
 poly(c,hi,[[4,-3],[9,-10],[14,-14],[13,-10],[8,-5]]);
 if(n%3===0){poly(c,col,[[-1,-4],[-5,-13],[-4,-22],[0,-25],[4,-21],[5,-14],[1,-7]]);px(c,hi,-2,-20,3,8)}
 if(n%3===1){poly(c,col,[[0,-4],[2,-16],[7,-23],[12,-24],[11,-17],[8,-12]]);px(c,hi,6,-19,4,4);px(c,'#e6d6a1',8,-25,3,2)}
 if(n%3===2){px(c,col,0,-19,3,26);px(c,hi,1,-22,2,9);px(c,'#cabe77',-1,-24,4,4);px(c,hi,3,-13,4,3)}
 if(n>=3){px(c,hi,-12,-11,3,3);px(c,col,8,-1,6,3);px(c,hi,10,-4,4,3)}
 c.restore()
}
function paintFlower(c,x,y,n,k=1,i=0){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(k,k);
 const t=22+(i*7)%12, d=i%2?3:-3;
 poly(c,'#4d7538',[[-2,5],[d-1,-t],[d+2,-t],[2,5]]);
 poly(c,'#5e8b40',[[0,-5],[-8,-11],[-13,-10],[-10,-4],[-3,-3]]);
 poly(c,'#81a34d',[[0,-7],[6,-13],[12,-15],[9,-8],[2,-5]]);
 c.translate(d,-t);
 const [light,dark]=petals[n];
 poly(c,dark,[[-10,-3],[-6,-7],[-5,-10],[1,-12],[6,-10],[7,-7],[11,-5],[12,2],[8,6],[6,10],[1,11],[-4,8],[-9,6],[-12,1]]);
 px(c,light,-6,-7,6,6);px(c,light,1,-8,5,8);px(c,light,4,-2,6,6);px(c,light,-9,-1,6,5);px(c,light,-3,3,8,5);
 px(c,'#e9a555',-3,-3,7,7);px(c,'#ffeb9e',-2,-3,5,4);c.restore()
}
let seed=12031;const grit=Array.from({length:330},()=>{seed=(seed*16807)%2147483647;return [seed%285,(seed>>10)%109,(seed>>14)%5]});
function paintBigWeed(c,x,y,n,size=1,exposed=false){
 c.save();c.translate(x,y);c.scale(size,size);
 paintWeed(c,0,0,n,1.24);
 poly(c,'#36632f',[[-2,1],[-3,-16],[0,-33],[5,-41],[10,-34],[8,-20],[2,-5]]);
 poly(c,'#8fa94c',[[0,-10],[1,-25],[5,-37],[7,-34],[5,-23]]);
 poly(c,'#607e37',[[-2,-7],[-13,-18],[-22,-16],[-19,-9],[-6,-3]]);
 if(exposed){
   poly(c,'#593925',[[-8,2],[8,1],[10,8],[4,15],[4,28],[0,22],[-4,28],[-5,17],[-11,10]]);
   poly(c,'#be8651',[[-6,3],[5,4],[6,8],[1,19],[-3,13],[-6,9]]);
   poly(c,'#ae7446',[[-5,7],[-15,10],[-20,16],[-13,14],[-5,12]]);
   poly(c,'#ae7446',[[5,6],[14,12],[17,20],[12,16],[4,12]]);
 }
 c.restore();
}
function paintButterfly(ts,p){
 const x=200+33*p+Math.sin(p*11)*10,y=488+186*p-Math.sin(p*Math.PI)*22;
 const wing=2+Math.round(6*Math.abs(Math.sin(ts/65)));
 ctx.save();ctx.globalAlpha=Math.min(1,p*10,(1-p)*11);
 for(const sign of [-1,1]){
   poly(ctx,'#774639',[[x,y],[x+sign*wing,y-6],[x+sign*(wing+3),y-4],[x+sign*(wing+1),y+2],[x+sign*4,y+5]]);
   poly(ctx,'#ffb65e',[[x+sign,y],[x+sign*wing,y-5],[x+sign*(wing+2),y-3],[x+sign*wing,y+1],[x+sign*3,y+3]]);
   px(ctx,'#fff1b4',x+sign*(wing-1),y-3,2,2);
 }
 px(ctx,'#533b3f',x-1,y-2,2,6);
 ctx.restore();
}
function paintRootNetwork(c,x,y){
 // Pixel-like roots travel across the soil surface; the central shoot stays tappable.
 for(const side of [-1,1]){
   const edge=side<0?33:279,start=x+side*7, elbow=(start+edge)/2;
   poly(c,'#60402c',[[start,y+7],[elbow,y+12],[edge,y+1],[edge,y+5],[elbow,y+17],[start,y+12]]);
   poly(c,'#b78655',[[start,y+7],[elbow,y+12],[edge,y+1],[elbow,y+14],[start,y+9]]);
   for(let i=1;i<=3;i++){
     const u=start+(edge-start)*i/4;
     poly(c,'#a16e47',[[u,y+9],[u+side*9,y+21],[u+side*18,y+24],[u+side*6,y+24],[u-2,y+13]]);
   }
 }
}
function planter(offset,mode,round,offsetX=0,blossom=1,direction=1){
 const c=ctx;c.save();c.translate(Math.round(offsetX),Math.round(offset));
 const x=15, y=310, w=285, bottom=432;
 const kindPot=potKind(game,round), colors=potPaint[kindPot];
 shadow(c,159,bottom+11,146,9);
 poly(c,colors.edge,[[x+10,y+15],[x+w-8,y+15],[x+w+6,y+103],[x+w-12,bottom+10],[x+15,bottom+10],[x-5,y+103]]);
 poly(c,colors.rim,[[x+12,y],[x+w-11,y],[x+w+6,y+101],[x-5,y+101]]);
 poly(c,colors.lip,[[x+12,y],[x+w-11,y],[x+w-10,y+5],[x+11,y+5]]);
 poly(c,'#533528',[[x+22,y+11],[x+w-21,y+11],[x+w-8,y+92],[x+9,y+92]]);
 poly(c,'#73503a',[[x+24,y+18],[x+w-23,y+18],[x+w-11,y+91],[x+11,y+91]]);
 for(const [gx,gy,n] of grit)if(gx>24-gy/12&&gx<w-25+gy/12&&gy>16&&gy<90)px(c,['#886144','#805638','#6c4934','#927051','#5c4230'][n],x+gx,y+gy,2+n%3,1+n%2);
 poly(c,colors.foot,[[x-5,y+101],[x+w+6,y+101],[x+w-4,y+124],[x+5,y+124]]);
 px(c,colors.line,x-4,y+98,w+9,4);
 px(c,colors.mid,x,y+103,w,4);
 px(c,colors.shade,x+9,y+121,w-14,3);
 for(let i=0;i<7;i++){px(c,colors.grain,x+10+i*41,y+111,21+(i%3)*3,2);px(c,colors.dark,x+16+i*41,y+115,13,1)}
 if(kindPot==='gold')for(let i=0;i<7;i++){
   const u=x+18+i*41;poly(c,'#f5ce70',[[u,415],[u+3,418],[u,421],[u-3,418]]);px(c,'#fff0b9',u,416,1,2);
 }
 if(kindPot==='rainbow')for(let i=0;i<rainbowStripes.length;i++){
   const a=x-3+42*i,b=a+42;
   poly(c,rainbowStripes[i],[[a,411],[b,411],[b-3,425],[a+(i===0?6:0),425]]);
   px(c,'#ffefdba0',a+8,412,22,2);
 }
 if(mode==='active'||mode==='arrival'){
   const root=bigRoot(game,round);
   if(root>=0&&jackpotRoot(game,round)&&(mode==='arrival'||!game.cleared.includes(root)))paintRootNetwork(c,...spots[root]);
   for(let i=0;i<spots.length;i++)if(i!==root&&(mode==='arrival'||!game.cleared.includes(i))){
     const [a,b]=spots[i];paintWeed(c,a,b,weedType(round,i),.93);
   }
   if(root>=0&&(mode==='arrival'||!game.cleared.includes(root)))paintBigWeed(c,...spots[root],weedType(round,root),jackpotRoot(game,round)?1.14:1);
 }
 if(mode==='flowers'&&round>=0){
   const xy=[[59,340],[111,340],[164,340],[218,340],[258,340],[42,369],[89,372],[142,374],[194,374],[246,374],[73,397],[233,397]];
   const kind=flowerType(round,game);
   if(kind>=rareStart){
     const p=Math.min(1,blossom*1.25);
     paintRare(c,159,384,kind-rareStart,1.18,p);
   }else xy.slice(0,blossomCount).forEach(([x1,y1],i)=>{const ease=bloomProgress(blossom,x1,direction);if(ease>.02)paintFlower(c,x1,y1,kind,.8*ease,i)});
 }
 c.restore()
}
function sprite(name,x,y,w,h){if(!art[name]?.complete||!art[name].naturalWidth)return;ctx.drawImage(art[name],x,y,w,h)}
function render(ts=performance.now()){
 if(!ready||view!=='garden')return;
 ctx.imageSmoothingEnabled=false;
 sprite('garden',0,0,W,H);
 shadow(ctx,90,289,54,6);
 if(festivalOn(game)||stage.dataset.finale==='true'){
   const b=art.bench, scaleX=111/b.naturalWidth, scaleY=78/b.naturalHeight;
   const draw=(src,top,w,h,to=src)=>ctx.drawImage(b,src,top,w,h,35+to*scaleX,213+top*scaleY,w*scaleX,h*scaleY);
   draw(0,0,190,290);
   draw(386,0,b.naturalWidth-386,290);
   draw(590,142,196,148,190);
   draw(0,290,b.naturalWidth,b.naturalHeight-290);
 }else sprite('bench',35,213,111,78);
 shadow(ctx,319,350,27,5);if((!dancingLogs(game)&&stage.dataset.finale!=='true')||reduced)sprite('wood',301,306,43,30);
 const sb=56, sx=290, foot=301, body=46, pipe=88, sy=foot-body-pipe;
 shadow(ctx,318,301,30,5);
 const st=art.stove;
 ctx.drawImage(st,0,0,444,96,sx,sy,sb,12);
 ctx.drawImage(st,0,96,444,1100,sx,sy+12,sb,pipe-12);
 ctx.drawImage(st,0,1196,444,372,sx,foot-body,sb,body);
 if(ts<heat){const q=(heat-ts)/350;ctx.save();ctx.globalAlpha=Math.min(.8,q);px(ctx,'#e88634',311,290,14,3);poly(ctx,'#ffe0a0',[[313,292],[314,285],[317,288],[320,283],[324,291]]);ctx.restore()}
 if(phase&&ts<revealAt){
   if(game.round>0)planter(shift,'flowers',game.round-1);
   planter(0,'active',game.round);
 }else if(phase){
   if(revealAt){phase=ts;revealAt=0;showBloom()}
   const dt=ts-phase, {descend,enter,done}=planterMotion(dt,reduced);
   if(game.round>0&&descend<1)planter(shift*(1+descend),'flowers',game.round-1);
   planter(shift*descend,'flowers',game.round,0,Math.min(1,dt/(reduced?90:420)),bloomDirection);
   if(enter>0)planter(0,'arrival',game.round+1,-W*(1-enter));
   const goodbye=!reduced&&butterflyFarewell(game.round-1)&&descend>0&&descend<1;
   stage.dataset.butterfly=String(goodbye);
   if(goodbye)paintButterfly(ts,descend);
   if(done){const last=game.festivalEnd===game.round&&festivalOn(game);next(game);if(last)showFinale();save();phase=0;stage.dataset.phase='ready';stage.dataset.round=game.round;stage.dataset.left=spots.length;gardenHint();render(ts);return}
 }else{
   if(game.round>0)planter(shift,'flowers',game.round-1);
   planter(0,'active',game.round);
 }
 for(let i=flying.length-1;i>=0;i--){const p=flying[i], t=(ts-p.t)/p.d;if(t<0){
   if(p.connected){
     const shake=Math.sin((ts-p.t)/12)*Math.min(4,-(ts-p.t)/30);
     paintWeed(ctx,p.x+shake,p.y,p.k,.93);
   }
   continue;
 }if(t>=1){flying.splice(i,1);heat=ts+330;sound.fire();continue}
   const progress=t*t*(3-2*t);
   const bend=Math.sin(Math.PI*t), curl=p.curl??0;
   const x=p.x+(318-p.x)*progress+bend*curl*Math.sin(t*7);
   const y=p.y+(289-p.y)*progress-bend*(43+Math.abs(curl)*.35)+bend*curl*.28*Math.cos(t*8);
   ctx.save();ctx.translate(x,y);ctx.rotate(t*2);if(p.root)paintBigWeed(ctx,0,0,p.k,(p.jackpot?1.27:1.07)-.82*t,true);else paintWeed(ctx,0,0,p.k,.85-.63*t);ctx.restore();
   if(t<.20){for(let j=0;j<4;j++)px(ctx,j%2?'#865839':'#af7f55',p.x+(j-1.5)*t*70,p.y-(.2-t)*30-t*15,2,2)}
 }
 if(phase||flying.length||ts<heat)wake()
}
function wake(){if(!redraw)redraw=requestAnimationFrame(t=>{redraw=0;render(t)})}
function showBloom(){
 stage.dataset.phase='bloom';stage.dataset.bloomDirection=bloomDirection<0?'left':'right';refreshFestival();sound.bloom();
 $('announcement').textContent=(jackpotBloom?'大当たりの根っこで草が全部抜けました。':'')+flowerNames[flowerType(game.round,game)]+'が咲きました。次のプランターへ。';
}
function specialTap(){
 if(!ready||phase||view!=='garden')return;
 const kind=potKind(game);
 if(!pullSpecial(game))return;
 const now=performance.now();
 phase=now;bloomDirection=1;jackpotBloom=false;stage.dataset.left=0;$('hint').hidden=true;refreshFestival();
 sound.pluck(spots.length);
 if(reduced){heat=now+200;sound.fire();showBloom()}
 else{
   const gap=kind==='rainbow'?710:0;
   for(const [i,[x,y]] of spots.entries())flying.push({x,y,t:now+i*8,d:350+i%4*35,k:weedType(game.round,i)});
   if(kind==='rainbow')for(let i=0;i<rainbowBonus;i++){
     flying.push({x:55+(i*67)%202,y:337+(i*23)%63,t:now+gap+i*11,d:430+i%6*21,k:weedType(game.round,i+spots.length),curl:((i%5)-2)*13});
   }
   revealAt=now+(kind==='rainbow'?1780:485);stage.dataset.phase='burst';
 }
 save();wake();
}
function pluck(ids,direction=1){
 if(!ready||phase||view!=='garden')return;
 let hit=0, jackpotHit=false;
 const now=performance.now();
 for(const {id,root,lag,jackpot} of pullGarden(game,ids,direction)){
   jackpotHit||=Boolean(jackpot);
   hit++;const [x,y]=spots[id];
   if(!reduced)flying.push({x,y,t:now+lag,d:root?575:440+(id%4)*37,k:weedType(game.round,id),root,jackpot,connected:lag>0});
   else heat=now+200;
 }
 if(bigRoot(game)<0||game.cleared.includes(bigRoot(game))){stage.dataset.root='false';stage.dataset.rootJackpot='false';}
 if(!hit)return;
 sound.pluck(hit);if(reduced)sound.fire();
 save();$('hint').hidden=true;stage.dataset.left=spots.length-game.cleared.length;
 if(game.cleared.length===spots.length){phase=performance.now();bloomDirection=direction;jackpotBloom=jackpotHit;showBloom()}
 wake()
}
function xy(ev){const box=stage.getBoundingClientRect();return [(ev.clientX-box.left)*W/box.width,(ev.clientY-box.top)*H/box.height]}
stage.addEventListener('pointerdown',ev=>{if(active||ev.button!==0||!ready||phase)return;const p=xy(ev);if(potKind(game)!=='plain'){
 if(p[0]>=9&&p[0]<=307&&p[1]>=309&&p[1]<=442){specialTap();ev.preventDefault()}return;
 }active={id:ev.pointerId,p,direction:1};stage.setPointerCapture(ev.pointerId);pluck(sweep(...p,...p));ev.preventDefault()});
function dragTo(ev){
 const p=xy(ev), dx=p[0]-active.p[0];
 if(Math.abs(dx)>.5)active.direction=Math.sign(dx);
 pluck(sweep(...active.p,...p),active.direction);
 active.p=p;
}
stage.addEventListener('pointermove',ev=>{if(active?.id!==ev.pointerId)return;const path=ev.getCoalescedEvents?.();for(const item of path?.length?path:[ev])dragTo(item)});
for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,ev=>{if(active?.id===ev.pointerId){if(name==='pointerup')dragTo(ev);active=null}});
stage.addEventListener('keydown',ev=>{if(ev.key===' '||ev.key==='Enter'){sound.unlock(true);ev.preventDefault();if(potKind(game)!=='plain'){specialTap();return}const id=spots.findIndex((_,i)=>!game.cleared.includes(i));pluck([id])}});
const flowerDetail=$('flowerDetail'), flowerDetailArt=$('flowerDetailArt');
const flowerDetailCtx=flowerDetailArt.getContext('2d');
function openFlower(i){
 const name=flowerNames[i], count=game.flowers[i];
 $('flowerDetailName').textContent=name;
 $('flowerDetailStatus').textContent=count?'咲かせた数：'+count.toLocaleString('ja-JP')+'輪':'未発見 · 図鑑プレビュー';
 flowerDetailCtx.clearRect(0,0,flowerDetailArt.width,flowerDetailArt.height);
 flowerDetailCtx.imageSmoothingEnabled=false;
 if(i>=rareStart)paintRare(flowerDetailCtx,48,89,i-rareStart,1);
 else paintFlower(flowerDetailCtx,48,83,i,1.65);
 flowerDetail.showModal();
}
flowerDetail.addEventListener('click',ev=>{if(ev.target===flowerDetail)flowerDetail.close()});
function drawBook(){
 $('grassCount').textContent=game.pulled.toLocaleString('ja-JP');$('flowerCount').textContent=game.bloomed.toLocaleString('ja-JP');
 const isWeed=category==='weeds', names=isWeed?weedNames:flowerNames, list=$('entries');list.replaceChildren();
 $('bookHint').hidden=isWeed;
 list.classList.toggle('flower-entries',!isWeed);
 for(const b of document.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',String(b.dataset.kind===category));
 names.forEach((name,i)=>{const li=document.createElement('li'), count=game[category][i];const c=document.createElement('canvas');c.width=28;c.height=28;c.setAttribute('aria-hidden','true');const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 if(count&&!isWeed&&i>=rareStart)paintRare(g,14,26,i-rareStart,.31);
 else if(count)(isWeed?paintWeed:paintFlower)(g,14,23,i,.68);
 else {px(g,'#607c62',9,13,11,3);px(g,'#607c62',13,9,3,11)}
 const span=document.createElement('span');
 if(isWeed){
   span.textContent=count?name+' '+count.toLocaleString('ja-JP'):'未発見';li.append(c,span);
 }else{
   const button=document.createElement('button'), status=document.createElement('small');
   button.type='button';button.className='flower-entry';button.setAttribute('aria-haspopup','dialog');
   button.setAttribute('aria-label',name+'を拡大'+(count?'':'（未発見）'));
   span.textContent=name;status.textContent=count?count.toLocaleString('ja-JP')+'輪':'未発見';
   span.append(status);button.append(c,span);button.addEventListener('click',()=>openFlower(i));li.append(button);
 }
 list.append(li)
 })
}
function tab(which){view=which;active=null;syncFestivalSound();const garden=which==='garden';$('garden').hidden=!garden;$('book').hidden=garden;$('tabGarden').setAttribute('aria-pressed',String(garden));$('tabBook').setAttribute('aria-pressed',String(!garden));garden?wake():drawBook()}
$('tabGarden').addEventListener('click',()=>tab('garden'));$('tabBook').addEventListener('click',()=>tab('book'));
for(const b of document.querySelectorAll('[data-kind]'))b.addEventListener('click',()=>{category=b.dataset.kind;drawBook()});
try{
 await Promise.all([['garden','garden.webp'],['bench','bench.webp'],['stove','stove.webp'],['wood','firewood.webp']].map(async ([n,f])=>{const im=new Image();im.src='./'+f;await im.decode();art[n]=im}));
 ready=true;stage.dataset.ready='true';stage.dataset.round=game.round;stage.dataset.phase='ready';stage.dataset.left=spots.length-game.cleared.length;
 gardenHint();
 wake();
}catch{$('hint').textContent='庭を読み込めませんでした。再読み込みしてください。'}
