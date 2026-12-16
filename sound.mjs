import {festivalMusic} from './festival-music.mjs';
export function gardenSound(initial=false, Audio=globalThis.AudioContext??globalThis.webkitAudioContext,onKick){
 let enabled=initial, ctx, master, music, festival=false, noise, pending, popAt=0, fireAt=-Infinity;
 function syncMusic(){music?.setPlaying(enabled&&festival&&ctx.state==='running')}
 function setFestival(value){festival=Boolean(value);syncMusic()}
 function unlock(fromGesture=false){
   if(!enabled||!Audio)return;
   try{
     if(!ctx){
       ctx=new Audio();master=ctx.createGain();master.gain.value=.5;master.connect(ctx.destination);
       music=festivalMusic(ctx,master,globalThis,onKick);
       ctx.addEventListener?.('statechange',syncMusic);
     }
     if(ctx.state==='running'){syncMusic();return;}
     if(!pending||fromGesture){
       const opening=Promise.resolve(ctx.resume()).catch(()=>{}).finally(()=>{if(pending===opening)pending=null;syncMusic()});
       pending=opening;
     }
     return pending;
   }catch{}
 }
 function setEnabled(value){
   enabled=Boolean(value);
   if(master)master.gain.setTargetAtTime(enabled ? .5 : 0,ctx.currentTime,.007);
   if(enabled)unlock(true);
   else syncMusic();
 }
 function tone(at,seconds,start,end,volume,type='sine',fade=.005){
   const osc=ctx.createOscillator(), env=ctx.createGain();
   osc.type=type;osc.frequency.setValueAtTime(start,at);osc.frequency.exponentialRampToValueAtTime(end,at+seconds);
   env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(volume,at+fade);env.gain.exponentialRampToValueAtTime(.0001,at+seconds);
   osc.connect(env);env.connect(master);osc.start(at);osc.stop(at+seconds+.008);
   osc.onended=()=>{osc.disconnect();env.disconnect()};
 }
 function pluck(count){
   if(!enabled||count<=0)return;
   const play=()=>{
     if(!enabled||ctx?.state!=='running')return;
     const now=ctx.currentTime;
     for(let i=0;i<Math.min(3,count);i++){
       const at=Math.max(now+.006,popAt);
       if(at-now>.085)break;
       const pitch=410+Math.random()*95;
       tone(at,.075,pitch,pitch*.39,.16);
       tone(at,.043,pitch*1.93,pitch*.72,.021,'triangle');
       popAt=at+.038;
     }
   };
   const opening=unlock();if(opening)opening.then(play);else play();
 }
 function fire(){
   if(!enabled||ctx?.state!=='running'||ctx.currentTime-fireAt<.15)return;
   const at=ctx.currentTime+.005;fireAt=at;
   if(!noise){
     noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.095),ctx.sampleRate);
     const bits=noise.getChannelData(0);
     for(let i=0;i<bits.length;i++){
       const t=i/bits.length;
       bits[i]=(Math.random()*2-1)*(Math.exp(-t*19)*.65+Math.exp(-Math.abs(t-.28)*32)*.28);
     }
   }
   const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
   source.buffer=noise;filter.type='bandpass';filter.frequency.value=1450;filter.Q.value=.65;gain.gain.value=.16;
   source.connect(filter);filter.connect(gain);gain.connect(master);source.start(at);
   source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect()};
 }
 function bloom(){
   if(!enabled)return;
   const play=()=>{
     if(!enabled||ctx?.state!=='running')return;
     const at=ctx.currentTime+.07;
     tone(at,.48,880,880,.095,'sine',.016);
     tone(at,.17,1760,1760,.025,'sine',.009);
   };
   const opening=unlock();if(opening)opening.then(play);else play();
 }
 return {setEnabled,setFestival,unlock,pluck,fire,bloom};
}
