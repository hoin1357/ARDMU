// Eight seconds of campus foley, cut from night-audio.mp3. The walking
// viewer never needs to download or decode the game's music and dialogue.
const cues={
 stone:[0,.5,.29],tile:[1,.5,.29],stair:[2,.5,.29],
 door:[3,1,.35],open:[4,1,.30],close:[5,1,.36],ding:[6,2,.22]
};

export function createWalkAudio(){
 let bytes,context,bank,session=0,nextStep=0,side=0;
 const playing=new Set();
 function preload(){
  bytes??=fetch('./walk-audio.mp3').then(response=>{
   if(!response.ok)throw Error('HTTP '+response.status);
   return response.arrayBuffer();
  }).catch(error=>{console.warn('산책 효과음을 읽지 못했어.',error);bytes=bank=null;});
 }
 function unlock(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try{context??=new Audio({latencyHint:'interactive'});}catch{return;}
  if(context.state!=='running')context.resume().catch(()=>{});
  if(bank)return;
  preload();
  bank=bytes.then(data=>data&&context.decodeAudioData(data))
   .catch(error=>{console.warn('산책 효과음을 재생할 수 없어.',error);});
 }
 function play(name,foot){
  if(!bank||document.hidden)return;
  const id=session,time=performance.now();
  bank.then(buffer=>{
   if(!buffer||session!==id||performance.now()-time>300)return;
   const [offset,duration,volume]=cues[name];
   const source=context.createBufferSource(),gain=context.createGain();
   source.buffer=buffer;
   if(foot!==undefined)source.playbackRate.value=.96+Math.random()*.08;
   gain.gain.value=volume;
   source.connect(gain).connect(context.destination);
   playing.add(source);
   source.onended=()=>{playing.delete(source);source.disconnect();gain.disconnect();};
   source.start(0,offset+(foot||0)*duration,duration);
  });
 }
 function step(p,dy){
  if(!context||context.currentTime<nextStep)return;
  // Two footfalls per 0.833 s Walk cycle, played at 1.17x.
  if(context.currentTime-nextStep>.1)nextStep=context.currentTime;
  nextStep+=.356;
  const room=p.floor||p.zone||p.r||'';
  const floor=Math.abs(dy)>.012||room.includes('stair')?'stair':room.startsWith('floor:')?'tile':'stone';
  play(floor,side);side^=1;
 }
 function stop(){
  session++;nextStep=0;
  for(const source of playing)source.stop();
  playing.clear();
 }
 return {preload,unlock,play,step,stop};
}
