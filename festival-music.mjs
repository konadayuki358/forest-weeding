// Original 130 BPM garden-club loop. Notes are scheduled on the audio clock.
const stepLength=60/130/4;
const roots=[41,37,44,39]; // F, Db, Ab, Eb
const hook=[[72,75,77],[68,72,75],[72,75,80],[70,74,77]];
const hz=n=>440*2**((n-69)/12);
export function festivalMusic(ctx, output, clock=globalThis, onKick=()=>{}){
 let bus=null,timer=null,step=0,at=0,noise;
 function voice(t,d,volume,type,start,end=start,attack=.006){
   const osc=ctx.createOscillator(), env=ctx.createGain();
   osc.type=type;
   osc.frequency.setValueAtTime(start,t);
   osc.frequency.exponentialRampToValueAtTime(end,t+(type==='sine'&&start!==end ? .067 : d));
   env.gain.setValueAtTime(.0001,t);
   env.gain.exponentialRampToValueAtTime(volume,t+attack);
   env.gain.exponentialRampToValueAtTime(.0001,t+d);
   osc.connect(env);env.connect(bus);osc.start(t);osc.stop(t+d+.01);
   osc.onended=()=>{osc.disconnect();env.disconnect()};
 }
 function tickNoise(t,d,volume,hp){
   if(!noise){
     noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.14),ctx.sampleRate);
     const samples=noise.getChannelData(0);
     for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
   }
   const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), env=ctx.createGain();
   src.buffer=noise;filter.type='highpass';filter.frequency.value=hp;
   env.gain.setValueAtTime(volume,t);env.gain.exponentialRampToValueAtTime(.0001,t+d);
   src.connect(filter);filter.connect(env);env.connect(bus);src.start(t);src.stop(t+d);
   src.onended=()=>{src.disconnect();filter.disconnect();env.disconnect()};
 }
 function schedule(){
   if(!bus||ctx.state!=='running')return;
   const now=ctx.currentTime;
   if(at<now)at=now+.016;
   while(at<now+.13){
     const t=at, i=step%16, bar=Math.floor(step/16)%4, root=roots[bar];
     if(i%4===0){
       voice(t,.223,.64,'sine',146,50,.003);
       voice(t,.046,.09,'triangle',310,100,.002);
       onKick(t, Math.floor(step/4), ctx);
     }
     if(i===4||i===12)tickNoise(t+.006,.115,.155,1700);
     if(i%4===2)tickNoise(t,.079,.105,6000);
     if(i===7||i===15)tickNoise(t,.037,.067,7300);
     if(i%4===2||i===15){
       voice(t,.153,.21,'triangle',hz(root+(i===15?12:0)));
       voice(t,.092,.083,'sine',hz(root+12));
     }
     if([1,6,11,14].includes(i)){
       const n=hook[bar][i===1?0:i===6?1:2]-(i===14?12:0);
       voice(t,.26,.095,'triangle',hz(n));voice(t+.01,.19,.028,'sine',hz(n+12));
     }
     step++;at+=stepLength;
   }
 }
 function setPlaying(value){
   if(value){
     if(bus||ctx.state!=='running')return;
     bus=ctx.createGain();
     bus.gain.value=.56;
     bus.connect(output);at=ctx.currentTime+.018;step=0;
     schedule();timer=clock.setInterval(schedule,32);
   }else if(bus){
     clock.clearInterval(timer);timer=null;
     const former=bus;bus=null;
     former.gain.setTargetAtTime(0,ctx.currentTime,.027);
     clock.setTimeout(()=>former.disconnect(),170);
   }
 }
 return {setPlaying};
}
