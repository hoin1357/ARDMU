// Eight seconds of campus foley, cut from night-audio.mp3. The walking
// viewer never needs to download or decode the game's music and dialogue.
export const walkStepSeconds=.5;
const cues={
 stone:[0,.5,.16],tile:[1,.5,.16],stair:[2,.5,.16],
 door:[3,1,.35],open:[4,1,.30],close:[5,1,.36],ding:[6,2,.22]
};

export function createWalkAudio(){
 let bytes,context,bank,stepFilter,session=0,nextStep=0,side=0;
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
  bank=bytes.then(data=>data&&context.decodeAudioData(data.slice(0)))
   .catch(error=>{console.warn('산책 효과음을 재생할 수 없어.',error);bank=null;});
 }
 function play(name,foot){
  if(!bank||document.hidden)return;
  const id=session,time=performance.now();
  bank.then(buffer=>{
   if(!buffer||session!==id||performance.now()-time>300)return;
   const [offset,duration,volume]=cues[name];
   const source=context.createBufferSource(),gain=context.createGain();
   source.buffer=buffer;
   if(foot!==undefined){
    if(!stepFilter){
     stepFilter=context.createBiquadFilter();
     stepFilter.type='lowpass';stepFilter.frequency.value=1650;stepFilter.Q.value=-3;
     stepFilter.connect(context.destination);
    }
    source.playbackRate.value=.94+Math.random()*.06;
    // Ease in over the heel strike at 20–45 ms, keeping the softer tail.
    const start=context.currentTime;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(volume,start+.09);
    gain.connect(stepFilter);
   }else{
    gain.gain.value=volume;
    gain.connect(context.destination);
   }
   source.connect(gain);
   playing.add(source);
   source.onended=()=>{playing.delete(source);source.disconnect();gain.disconnect();};
   source.start(0,offset+(foot||0)*duration,duration);
  });
 }
 function step(p,dy){
  if(!context||context.currentTime<nextStep)return;
  if(context.currentTime-nextStep>.1)nextStep=context.currentTime;
  nextStep+=walkStepSeconds;
  const room=p.floor||p.zone||p.r||'';
  const floor=Math.abs(dy)>.012||room.includes('stair')?'stair':room.startsWith('floor:')?'tile':'stone';
  play(floor,side);side^=1;
 }
 function stop(){
  session++;nextStep=0;
  for(const source of playing)try{source.stop();}catch{}
  playing.clear();
 }
 return {preload,unlock,play,step,stop};
}
