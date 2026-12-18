// night-audio.mp3 is a mono 24 kHz sound bank. All music beds and foley are
// original synthesis. 'song' uses only 0–2.40 s of the supplied 동양미래대학교.mp3
// with a 100 ms fade. Korean dialogue and breath layers were generated offline
// with Supertone Supertonic 2 (OpenRAIL-M, https://huggingface.co/Supertone/supertonic-2).
// Neither model weights nor a network speech service are needed at runtime.
// night-ending.mp3 uses the same M1 voice as 'welcome'. Piano and outdoor
// ambience are separate loops so the music slider never mutes the courtyard.
const endCues={
 pen:[.096,.318],circle:[.510,.492],slash:[1.098,.346],paper:[1.540,.768],
 chair:[2.404,1.284],switch:[4.072,.918],bell:[5.086,4.150],
 farewellHey:[9.332,1.240],farewell:[10.668,2.259],dayair:[13.023,19.2],piano:[32.319,40.704]
};
// night-chase.mp3 uses the player's M3 voice for both the crossing and the
// scream. The breaking crack includes the eighth impact.
const chaseCues={
 grumble:[.096,2.4],devourScream:[2.592,1.25],stinger:[3.938,1.3],
 plankHit:[5.334,.35],plankBreak:[5.780,.95]
};
const cues={
 ...endCues,...chaseCues,
 song:[.083,2.400],friend:[2.566,2.580],call:[5.229,2.550],lure:[5.229,.78],buzz:[7.862,.240],
 rattle:[8.185,.920],notify:[9.188,.440],comment:[9.711,.580],pickup:[10.374,.510],
 stone0:[10.967,.440],stone1:[11.490,.440],tile0:[12.013,.710],tile1:[12.806,.710],
 stair0:[13.599,.710],stair1:[14.392,.710],
 pant0:[17.271,1.120],pant1:[18.474,1.120],zip:[19.677,.730],page:[20.490,.827],
 handle:[21.400,.680],open:[22.163,1.347],close:[23.593,1.357],button:[25.032,.230],
 slide:[25.346,1.180],motor:[26.608,2.500],ding:[29.191,1.750],drag:[31.024,1.590],
 mouth:[33.638,1.664],impact:[35.385,2.150],catch:[37.618,1.910],
 wind:[39.611,11],car:[50.694,6.46],vent:[57.237,6],tube:[63.320,4],
 drone:[67.403,15],echo:[82.486,6.24],chase:[88.809,10.24],
 where:[99.288,1.5],which:[103.080,1.55],beside:[104.726,1.85],
 hey:[106.672,1.2],welcome:[107.968,1.4],scream:[109.464,1.43],crying:[110.990,11.94],
 snap:[123.026,.927],can:[124.049,1.95],throw:[126.095,1.67],typing:[127.861,3],
 kick:[130.957,.85],goal:[131.903,4.22],ringtone:[136.219,2.72],mute:[139.035,.264],
 bus:[139.395,8.95],reveal:[148.441,2.69],escape:[151.227,12],
 stomp0:[163.488,.611],stomp1:[164.195,.611],stomp2:[164.902,.611],stomp3:[165.609,.611],
 heart:[166.316,.421],clear:[166.833,1.127],riser:[168.056,.74],glassHit:[168.892,1.241],
 gateBeep:[170.229,.522],blocked:[170.847,1.113],
 clockLine:[172.200,2.950],going:[175.246,2.400],clubAsk:[177.742,4.800],gross:[182.638,1.980],
 officeJiggle:[184.872,1.635],classRing:[186.603,2.744],startle:[189.443,.578]
};
const volumeByCue={
 grumble:.664,devourScream:.727,stinger:.599,plankHit:.92,plankBreak:.88,
 pen:.227,circle:.347,slash:.328,paper:.23,chair:.223,switch:.294,
 bell:.432,farewellHey:.75,farewell:.708,
 call:.83,friend:.72,drag:.24,snap:.48,mouth:.35,catch:.85,
 comment:.18,handle:.24,button:.16,slide:.27,motor:.16,ding:.2,zip:.24,
 page:.22,pickup:.12,impact:.69,can:.38,throw:.55,typing:.34,kick:.52,goal:.28,
 where:.49,going:.62,which:.49,beside:.63,hey:.62,welcome:.79,scream:.61,reveal:.76,
 gateBeep:.31,blocked:.62,clockLine:.73,gross:.67,clubAsk:.49,startle:.95,officeJiggle:1.02
};
const dialogue=new Set(['friend','hey','welcome','scream','typing','where','going','which','beside','clockLine','clubAsk','gross','startle','farewellHey','farewell','grumble','devourScream']);
const foreground=new Set([...dialogue,'impact','catch','comment','throw','reveal','snap','stinger']);
const clamp=n=>Math.max(0,Math.min(1,n));
const vary=(amount=.06)=>1+(Math.random()-.5)*2*amount;
// Round the peaks of the layered wood impact before it reaches the game mixer.
const plankCurve=Float32Array.from({length:513},(_,i)=>.71*Math.tanh((i-256)*.009));

export function createNightAudio(){
 let context,bank,music,sfx,world,air,score,paused=false;
 let endBank,chaseBank,endingMode='off';
 let musicLevel=.7,sfxLevel=.85;
 let time,step,side,heavySide,breath,pantTime,ringTime,echoTime,carTime,lastHeight;
 let rushing,approach,streetCar,ring,arrival,busStart,busRide,incoming;
 let listenerAt,pressure,pulseTime,engaged,spokenUntil,releaseUntil,heelTime;
 let pulse,pant,swell,glass,songLead,songTail;
 let held=false,hidePhase=0,inhaleAt=0,climax=false;
 const feet=[null,null];
 const playing=new Set(),beds={},last=new Map();

 function mix(node,value,lag=.09){
  if(node.goal===value)return;
  node.goal=value;
  node.gain.setTargetAtTime(value,context.currentTime,lag);
 }
 function tempo(bed,rate){
  if(bed.rate===rate)return;
  bed.rate=rate;
  bed.source.playbackRate.setTargetAtTime(rate,context.currentTime,.16);
 }
 function bus(parent,value=1){
  const node=context.createGain();
  node.gain.value=value;node.connect(parent);
  return node;
 }
 function volume(bgm,effects){
  musicLevel=clamp(bgm);sfxLevel=clamp(effects);
  if(context){mix(music,musicLevel,.015);mix(sfx,sfxLevel,.015);}
 }
 function unlock(){
  if(!paused&&context?.state!=='running')context?.resume().catch(()=>{});
 }
 function start(){
  if(context){pause(false);return;}
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try{context=new Audio({latencyHint:'interactive'});}catch{return;}
  const ctx=context;
  unlock();
  // Safari may defer the first resume until a gesture after the scene loads.
  window.addEventListener('pointerdown',unlock);
  window.addEventListener('keydown',unlock);
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-10;limiter.knee.value=7;limiter.ratio.value=6;
  limiter.attack.value=.003;limiter.release.value=.2;limiter.connect(ctx.destination);
  music=bus(limiter,musicLevel);sfx=bus(limiter,sfxLevel);
  score=bus(music);world=bus(sfx);air=bus(world);
  reset();
  async function load(file,ready){
   try{
    const response=await fetch(file,{cache:'no-cache'});
    if(!response.ok)throw Error(file+' '+response.status);
    const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
    if(context===ctx)ready(buffer);
   }catch(err){if(context===ctx)console.warn('야간 음향을 읽지 못했습니다.',err);}
  }
  load('./night-audio.mp3',buffer=>{
   bank=buffer;
   for(const name of ['wind','vent','tube','drone']){
    beds[name]=voice(name,0,{loop:true,to:name==='drone'?score:air});
   }
   if(busStart!=null)startBus();
   if(arrival&&ctx.currentTime-arrival.time<.55)play(arrival.name,arrival.at);
   arrival=null;
  });
  load('./night-chase.mp3',buffer=>{chaseBank=buffer;});
  load('./night-ending.mp3',buffer=>{
   endBank=buffer;
   ending(endingMode);
  });
 }
 function pause(value){
  paused=value;
  if(context)(value?context.suspend():context.resume()).catch(()=>{});
 }
 function reset(){
  endingMode='off';
  for(const key of ['chase','escape','classRing','crying','anthem','tv','piano','dayair'])delete beds[key];
  const ambient=Object.values(beds);
  for(const v of playing)if(!ambient.includes(v))try{v.source.stop();}catch{}
  for(const bed of ambient)mix(bed.gain,0,.025);
  last.clear();
  time=step=side=heavySide=breath=pantTime=ringTime=0;
  pressure=pulseTime=spokenUntil=releaseUntil=0;heelTime=-1;engaged=false;
  held=climax=false;hidePhase=inhaleAt=0;
  listenerAt=pulse=pant=swell=glass=songLead=songTail=feet[0]=feet[1]=null;
  carTime=.2;echoTime=11;lastHeight=null;
  rushing=false;approach=0;streetCar=ring=arrival=busStart=busRide=incoming=null;
 }
 function dispose(){
  if(!context)return;
  window.removeEventListener('pointerdown',unlock);
  window.removeEventListener('keydown',unlock);
  for(const v of playing)try{v.source.stop();}catch{}
  playing.clear();
  for(const k in beds)delete beds[k];
  listenerAt=pulse=pant=swell=glass=songLead=songTail=feet[0]=feet[1]=null;
  context.close().catch(()=>{});
  chaseBank=endBank=bank=context=music=sfx=world=air=score=streetCar=ring=arrival=busStart=busRide=incoming=null;paused=false;
 }

 // Positions are in walking-world metres. The listener turns with the player.
 // A phone on the ground can be heard behind the player as well as to either side.
 function voice(name,level,{at,pan=0,to=world,rate=1,delay=0,loop=false,cutoff,lowcut,skip=0}={}){
  const [offset,duration]=cues[name];
  const source=context.createBufferSource();
  source.buffer=chaseCues[name]?chaseBank:endCues[name]?endBank:bank;source.playbackRate.value=rate;
  const gain=bus(to,level);
  let spatial;
  if(at){
   spatial=context.createPanner();spatial.panningModel='HRTF';
   spatial.refDistance=name.startsWith('farewell')?16:name==='officeJiggle'?5.5:2.4;spatial.rolloffFactor=name==='rattle'?.53:.31;
   const floor=name==='rattle'||name==='kick'||name.startsWith('stomp');
   const height=floor?.06:name==='crying'?.7:/^(handle|open|close)$/.test(name)?0:1.24;
   spatial.setPosition(at.x,at.y+height,at.z);
  }else if(pan){
   spatial=context.createStereoPanner();spatial.pan.value=pan;
  }
  let out=source;
  if(lowcut){
   const filter=context.createBiquadFilter();
   filter.type='highpass';filter.frequency.value=lowcut;
   out=out.connect(filter);
  }
  if(cutoff){
   const filter=context.createBiquadFilter();
   filter.type='lowpass';filter.frequency.value=cutoff;
   out=out.connect(filter);
  }
  if(spatial){out.connect(spatial);spatial.connect(gain);}else out.connect(gain);
  const v={source,gain,spatial};
  playing.add(v);
  source.onended=()=>{playing.delete(v);source.disconnect();spatial?.disconnect();gain.disconnect();};
  const when=context.currentTime+delay;
  if(loop){
   source.loop=true;source.loopStart=offset;source.loopEnd=offset+duration;
   source.start(when,offset+skip);
  }else source.start(when,offset+skip,duration-skip);
  return v;
 }
 function fadeOut(v){
  if(!v||!playing.has(v))return;
  mix(v.gain,0,.018);
  v.source.stop(context.currentTime+.1);
 }
 function startBus(){
  // Loading and decoding the bank can take a moment. Match the brakes to the stop.
  const skip=context.currentTime-busStart;
  if(skip<cues.bus[1])busRide=voice('bus',.16,{skip,to:sfx});
  busStart=null;
 }
 function loop(name,enabled,level,to,at){
  if(enabled){
   if(!beds[name])beds[name]=voice(name,level,{loop:true,to,at});
  }else if(beds[name]){
   fadeOut(beds[name]);delete beds[name];
  }
 }
 function ending(mode){
  endingMode=mode;
  if(!context)return;
  if(mode!=='off'){
   // Close the pursuit mix as soon as the auditorium doors shut, even
   // if the camera cut suspends the next walking update.
   for(const key of ['chase','escape','classRing','crying','anthem','tv'])loop(key,false);
   for(const v of [pulse,pant,swell,songLead,songTail,ring])fadeOut(v);
   engaged=false;pressure=breath=0;
   mix(world,1,.04);mix(air,0,.16);mix(score,0,.1);
  }
  if(!endBank)return;
  const morning=mode==='morning'||mode==='listen'||mode==='resume';
  loop('dayair',morning,0,sfx);loop('piano',morning,0,music);
  if(!morning)return;
  const listen=mode==='listen';
  mix(beds.dayair.gain,listen?.018:.045,.6);
  mix(beds.piano.gain,listen?0:.362,listen?.072:.38);
  const rate=beds.piano.source.playbackRate;
  rate.cancelScheduledValues(context.currentTime);
  rate.setValueAtTime(listen?0:1,context.currentTime+(listen?.36:0));
 }
 // A step stays at its point of contact. Turning around changes which ear
 // hears the next one, without dragging the last foot across the floor.
 function behind(at,distance){
  const {x,z,yaw}=listenerAt;
  return clamp(.45-((at.x-x)*Math.sin(yaw)-(at.z-z)*Math.cos(yaw))/Math.max(.1,distance));
 }
 function footfall(at,scripted,elapsed){
  const now=context.currentTime;
  if(now-heelTime<.15)return;
  heelTime=now;
  if(scripted)approach=elapsed>1.3?0:clamp(approach+.165);
  const p=listenerAt;
  const d=p&&at?Math.hypot(at.x-p.x,at.y-p.y,at.z-p.z):7;
  const rear=p&&at?behind(at,d):0;
  const near=scripted?approach:clamp((15-d)/13);
  const level=scripted?.3+.65*near:(.49+.33*near+.15*rear)*(beds.anthem?.78:1);
  const cutoff=p&&at&&Math.abs(at.y-p.y)>2.5?720:1300+near*6100;
  heavySide^=1;
  fadeOut(feet[heavySide]);
  const clip=heavySide+(Math.random()<.5?0:2);
  feet[heavySide]=voice('stomp'+clip,level*(now<spokenUntil?.43:1),{at,cutoff,rate:.91*vary(.042)});
 }
 function schoolSong(name,at){
  // All treatments share the same 2.4 s excerpt. The PA narrows the band,
  // the distorted reprise loses pitch and falls behind its own reflection.
  const now=context.currentTime;
  if(now<spokenUntil||beds.anthem)return;
  fadeOut(pulse);fadeOut(pant);
  if(name==='songPA'){
   songLead=voice('song',.58,{at,to:sfx,lowcut:428,cutoff:3550,rate:.986});
   songTail=voice('song',.14,{at,to:sfx,lowcut:530,cutoff:2540,delay:.145,rate:.979,pan:-.3});
   spokenUntil=now+2.61;
  }else if(name==='songWarp'){
   songLead=voice('song',.51,{at,to:sfx,cutoff:3260});
   songLead.source.playbackRate.setValueCurveAtTime([.99,.97,1.01,.89,.94,.81,.77,.78,.64,.53],now,2.92);
   songTail=voice('song',.21,{at,to:sfx,rate:.79,delay:.084,pan:.34,cutoff:1610});
   spokenUntil=now+3.13;
  }else{
   songLead=voice('song',at?.51:.56,{at,to:sfx,cutoff:at?3150:0});
   if(!at)songTail=voice('song',.14,{to:sfx,delay:.21,rate:.86,pan:-.35,cutoff:1950});
   spokenUntil=now+(at?2.4:3.01);
  }
  songLead.start=now;
  songLead.kind=name;
 }
 // The TV and the pursuer use the same recording, never two independent
 // choruses. Preserve the lyric position when a warning becomes a chase.
 function followSong(enemy,tension,tv){
  const now=context.currentTime;
  if(enemy){
   if(!beds.anthem){
    let skip=0;
    if(songLead){
     if(playing.has(songLead)&&songLead.kind!=='songWarp')skip=((now-songLead.start)*songLead.source.playbackRate.value)%cues.song[1];
     fadeOut(songLead);fadeOut(songTail);spokenUntil=0;
    }
    songLead=songTail=null;
    beds.anthem=voice('song',0,{at:enemy,to:sfx,loop:true,skip});
    // Distance is mixed below so the tune remains audible across the pitch.
    beds.anthem.spatial.rolloffFactor=0;
   }
   const {gain,spatial}=beds.anthem;
   spatial.setPosition(enemy.x,enemy.y+1.35,enemy.z);
   mix(gain,(.07+.86*tension)*(now<spokenUntil?.43:1),.09);
   tempo(beds.anthem,.89+.37*tension);
  }else if(beds.anthem){
   fadeOut(beds.anthem);delete beds.anthem;
  }
  if(tv&&!enemy&&now>=spokenUntil&&Math.abs(listenerAt.y-tv.y)<3&&Math.hypot(listenerAt.x-tv.x,listenerAt.z-tv.z)<19){
   if(!beds.tv)beds.tv=voice('song',.21,{at:tv,to:world,loop:true,lowcut:350,cutoff:3950});
  }else if(beds.tv){
   fadeOut(beds.tv);delete beds.tv;
  }
 }
 function play(name,at,hits=1,total=7){
  if(!context||paused)return;
  const now=context.currentTime;
  if(name==='bus'||name==='offBus'){
   fadeOut(busRide);busRide=busStart=null;
   if(name==='bus'){busStart=now;if(bank)startBus();}
   return;
  }
  // On a slow connection keep the most recent cue, never drain a backlog.
  if(chaseCues[name]&&!chaseBank||endCues[name]&&!endBank)return;
  if(!chaseCues[name]&&!endCues[name]&&!bank){arrival={name,at,time:now};return;}
  const elapsed=now-(last.get(name)??-Infinity);
  if(elapsed<(name==='stomp'?.12:name==='message'?.26:.065))return;
  if(name==='clear'&&elapsed<4||name==='riser'&&elapsed<1.2||name==='glassHit'&&elapsed<.24)return;
  if(name==='gateBeep'&&elapsed<.52||name==='blocked'&&elapsed<.7)return;
  last.set(name,now);
  if(name==='catch'){
   voice('catch',volumeByCue.catch,{to:sfx,rate:.67});
   voice('mouth',volumeByCue.mouth,{to:sfx,delay:.95,rate:.88});
   return;
  }
  if(name==='song'||name==='songPA'||name==='songWarp')return schoolSong(name,at);
  if(dialogue.has(name)||name==='call'){
   spokenUntil=now+cues[name][1];
   fadeOut(pant);fadeOut(pulse);fadeOut(songLead);fadeOut(songTail);
   songLead=songTail=null;
  }
  if(name==='riser'){
   fadeOut(swell);
   swell=voice(name,.42,{at});
   return;
  }
  if(name==='glassHit'){
   fadeOut(glass);
   glass=voice(name,now<spokenUntil?.42:.72,{at,rate:vary(.04)});
   return;
  }
  if(name==='clear'){
   engaged=false;pressure=0;releaseUntil=now+1.15;
   fadeOut(pulse);fadeOut(pant);fadeOut(swell);
   if(now>=spokenUntil)voice(name,hidePhase===3?.44:.18,{rate:hidePhase===3?.86:vary(.045)});
   return;
  }
  if(name==='snap'){
   fadeOut(swell);fadeOut(pant);fadeOut(pulse);
   releaseUntil=0;
  }
  // Foreground cues stay audible across the cut to silence at the ending.
  if(name==='introMessage'){
   voice('notify',.125,{to:sfx,pan:.12});
   return;
  }
  if(name==='message'||name==='buzz'||name==='doubleBuzz'){
   voice('buzz',.25,{pan:.17,to:sfx,rate:.88});
   voice('buzz',.22,{delay:.354,to:sfx,pan:.17,rate:.78});
   if(name==='message')voice('notify',.124,{delay:.045,to:sfx,pan:.17});
   if(name==='doubleBuzz')voice('rattle',.31,{at,to:sfx,pan:-.48});
   return;
  }
  if(name==='ringtone'){
   fadeOut(incoming);incoming=voice(name,.55,{to:sfx,pan:.13});
   voice('buzz',.13,{to:sfx,pan:.15,rate:.86});
   return;
  }
  if(name==='where'||name==='mute'){
   fadeOut(incoming);incoming=null;
  }
  if(name==='lure'){
   // Only the first syllable escapes from the office. The full imitation
   // comes from directly behind the reader in the stacks.
   voice('lure',.9,{at,rate:.88,cutoff:2100});
   voice('lure',.115,{at,rate:.79,cutoff:1350,delay:.285});
   return;
  }
  if(name==='jiggle'){
   // Three bursts match the 1.22 s handle animation in night-props.
   for(const [delay,level,rate] of [[.1,.2,1.22],[.51,.31,1.06],[.91,.19,1.32]])
    voice('handle',level,{at,delay,rate});
   return;
  }
  if(name==='stomp'||name==='approach'){
   return footfall(at,name==='approach',elapsed);
  }
  if(name==='plankHit'||name==='plankBreak'){
   const broken=name==='plankBreak',rate=vary(broken?.036:.083);
   const damage=broken?1:clamp((hits-1)/(total-1));
   const heavy=broken||hits>=total-1,reaction=heavy?.08:.065;
   const wood=context.createWaveShaper();
   wood.curve=plankCurve;wood.oversample='2x';wood.connect(world);
   voice(name,volumeByCue[name],{to:wood,rate:broken?.94*rate:.85*rate});
   // A dry, short snap at contact. Keep the shower of splinters for the recoil.
   const snap=voice('plankBreak',broken?.44:.61,{to:wood,rate:1.19*rate,lowcut:570,cutoff:6900});
   snap.gain.gain.setTargetAtTime(0,now+.034,.009);
   if(bank){
    const boom=broken?voice('impact',.63,{to:wood,rate:.79,cutoff:560,delay:.017})
     :voice('close',.69,{to:wood,skip:.478,rate:.81*rate,cutoff:840,delay:.009});
    boom.gain.gain.setTargetAtTime(0,now+(broken?.42:.23),broken?.09:.038);
    const latch=voice('handle',.44+.16*damage,{delay:reaction,rate:.88*rate,lowcut:300,cutoff:6200,pan:.12});
    latch.gain.gain.setTargetAtTime(0,now+reaction+.21,.021);
   }
   // Skip the initial punch in the breaking sample. Longer, deeper cracks
   // emerge with each hit, followed by two short reflections from the lobby.
   const split=voice('plankBreak',0,{delay:reaction,skip:.043,rate:(.91-.23*damage)*rate,lowcut:230,pan:-.09});
   // The final impact already contains the full break at normal speed.
   const crack=(broken?.54:.37+.55*damage)*(heavy?1.08:1);
   split.gain.gain.setTargetAtTime(crack,now+reaction,.004);
   split.gain.gain.setTargetAtTime(0,now+reaction+.11+.2*damage,.023);
   voice('plankHit',.23+.08*damage,{delay:.094,rate:.84*rate,cutoff:2100,pan:-.56});
   voice('plankHit',.14+.05*damage,{delay:.164,rate:.76*rate,cutoff:1450,pan:.48});
   return;
  }
  if(name==='hallSlam'){
   // The close recording has 480 ms of hinge motion before the latch hits.
   voice('close',.65,{at,to:sfx,skip:.478,rate:.87});
   voice('impact',.43,{to:sfx,rate:.82,cutoff:420});
   voice('close',.15,{at,to:sfx,skip:.478,delay:.122,rate:.76,cutoff:1100});
   return;
  }
  if(name==='doorOpen'||name==='doorClose'){
   const forced=rushing&&name==='doorOpen';
   voice(name==='doorOpen'?'open':'close',forced?.4:.22,{at,rate:forced?1.22:vary(.026)});
   if(forced)voice('handle',.31,{at,rate:.76});
   return;
  }
  if(!cues[name])return;
  const fixed=foreground.has(name)||name==='ding'||name==='call'||name==='can'||name==='gateBeep'||name==='officeJiggle';
  const rate=name==='motor'?.82:name==='snap'?1.19:fixed?1:vary(.036);
  voice(name,volumeByCue[name]??.2,{at,to:foreground.has(name)||endCues[name]?sfx:world,rate});
 }
 // Hold the breath through the first beat of the pass. The moving footsteps
 // return before the player exhales. Failed hides never play this release.
 function breathHold(s,now){
  const phase=s?.phase||0,down=phase===1&&s.hold;
  if(phase===1&&hidePhase!==1){
   fadeOut(pant);fadeOut(feet[0]);fadeOut(feet[1]);fadeOut(pulse);
   pulseTime=now+.26;climax=false;
  }
  if(down&&!held&&now>=inhaleAt){
   // Cut the original breath just after its sharp inward catch.
   fadeOut(pant);pant=voice('pant1',.34,{rate:1.08,cutoff:4100,pan:.08});
   pant.gain.gain.setTargetAtTime(0,now+.23,.025);
   pant.source.stop(now+.38);
   inhaleAt=now+.72;
  }
  if(down&&s.air>.79&&!climax){
   climax=true;fadeOut(swell);swell=voice('riser',.21,{rate:.84,cutoff:1800});
  }else if(phase===1&&climax&&!down){
   fadeOut(swell);climax=false;
  }
  held=down;hidePhase=phase;
  if(!phase)return 0;
  if(phase===1)return .1+.9*Math.max(s.air,clamp(1-(s.limit-s.t)/1.75));
  return clamp(1-(s.t-s.done)*.55);
 }
 function update(dt,{player,stride=0,speed=0,fatigue=0,threat='',enemy,phone,riding=false,quiet=false,
  crying=null,ringing=0,finale=false,tv=null,holdBreath=null}){
  if(!context||paused||!player)return;
  listenerAt=player;
  const {x,y,z,yaw}=player;
  const listener=context.listener;
  listener.setPosition(x,y+1.57,z);
  listener.setOrientation(Math.sin(yaw),0,-Math.cos(yaw),0,1,0);
  if(!bank)return;
  const room=player.floor||player.zone||player.r||'';
  const indoor=room.startsWith('floor:')||!!player.floor;
  if(endingMode!=='off'){
   if(!quiet)walkSounds(y,stride,speed,room,indoor);
   return;
  }
  if(!beds.classRing&&ringing>0&&!quiet)voice('buzz',.19,{to:sfx,pan:.15,rate:.86});
  const ringLevel=.91*ringing;
  loop('classRing',ringing>0&&!quiet,ringLevel,sfx);
  if(beds.classRing)mix(beds.classRing.gain,ringLevel,.018);
  loop('crying',crying&&!quiet,.35,world,crying);
  const distance=enemy?Math.hypot(enemy.x-x,enemy.y-y,enemy.z-z):Infinity;
  // Distance drives all three layers without steps or restarting a loop.
  // Keep the opening of the reveal at its original level before the spawn.
  const tension=enemy?1/(1+Math.max(0,distance-1.2)*.084)**2:.48;
  loop('escape',finale&&!quiet,0,music);
  if(beds.escape){
   mix(beds.escape.gain,.1+.42*tension);
   tempo(beds.escape,.8+.5*tension);
  }
  const running=!quiet&&!riding&&threat==='chase';
  followSong(running?enemy:null,tension,quiet||riding?null:tv);
  const warning=threat==='warning'&&!riding;
  mix(world,quiet?0:warning?.11:1,warning?.026:.055);
  if(quiet){engaged=false;pressure=0;return mix(score,0,.065);}
  time+=dt;
  const chase=running&&!finale,searching=!riding&&!finale&&threat==='search';
  const watch=!riding&&(threat==='warning'||threat==='stare'&&distance<12);
  const now=context.currentTime,talking=now<spokenUntil;
  const strain=breathHold(holdBreath,now);
  // Losing sight of the player starts a search. Wait for an actual retreat,
  // disappearance or departure before giving the breath of relief.
  if(engaged&&(!enemy||riding||threat==='retreat')&&!finale){
   engaged=false;play('clear');
  }
  if(!riding&&(threat==='chase'||warning||searching&&distance<4))engaged=true;
  const relief=now<releaseUntil;
  const tracking=enemy&&!riding&&!warning&&!relief&&!talking&&
   (threat==='chase'||searching||threat==='hunt');
  const near=clamp((14-distance)/12);
  const target=tracking?near*((threat==='chase'?.8:.51)+.2*behind(enemy,distance)):0;
  // A close pass leaves a brief racing pulse. Silence at the face change,
  // the elevator call and the end of a pursuit takes priority over it.
  pressure+=(target-pressure)*(1-Math.exp(-dt/(target>pressure?.19:1.21)));
  if((strain||pressure>.13)&&now>=pulseTime&&!playing.has(pulse)&&!warning&&!talking&&!riding&&!relief){
   pulse=voice('heart',strain?.36+.46*strain:.065+.215*pressure,{rate:strain?.93+.35*strain:.91+.26*pressure});
   pulseTime=now+60/(strain?82+94*strain:68+88*pressure);
  }
  rushing=chase&&room==='floor:4h-1f';
  // Compress the room tone as the face stretches. Leave a beat of silence,
  // then start the chase on the downbeat instead of fading into a random bar.
  mix(air,strain?.14:riding?.29:threat==='warning'?.075:watch?.42:chase?.57:1,watch?.045:.24);
  mix(score,finale||crying?0:watch?.04:relief?.14:talking?.2:riding?.25:ringing?.34:1,
   finale||watch||talking||relief?.045:chase?.055:.32);
  mix(beds.wind.gain,indoor?.007:.066,.23);
  mix(beds.vent.gain,indoor?.065:.004,.21);
  mix(beds.tube.gain,indoor?(/lib/.test(room)?.028:.011):0,.18);
  mix(beds.drone.gain,time<3||watch||chase||finale?0:searching?.17:.116,.33);
  if(chase&&!beds.chase)beds.chase=voice('chase',0,{to:score,loop:true});
  if(beds.chase){
   const bed=beds.chase;
   mix(bed.gain,chase?.075+.4*tension+(rushing?.04:0):searching?.065:0,chase?.09:.13);
   tempo(bed,chase?.83+.53*tension+(rushing?.04:0):.87);
   if(!chase&&!searching){
    bed.source.stop(now+.68);
    delete beds.chase;
   }
  }
  if(streetCar)mix(streetCar.gain,indoor?.008:.088,.21);
  if(!indoor&&time>carTime){
   carTime=time+18+Math.random()*17;
   streetCar=voice('car',.088,{pan:-.76,rate:vary(.15),to:air});
   streetCar.spatial.pan.linearRampToValueAtTime(.71,context.currentTime+5.4);
  }
  if(time>echoTime&&!chase&&!watch&&!riding&&!finale&&!holdBreath&&!ringing){
   echoTime=time+12+Math.random()*13;
   voice('echo',.034,{to:score,pan:Math.random()-.5,rate:Math.random()<.5?.667:1});
  }
  if(phone&&Math.hypot(x-phone.x,z-phone.z)<18&&time>=ringTime){
   ringTime=time+2.3;
   ring=voice('rattle',.44,{at:phone});
  }else if(!phone&&ring){
   mix(ring.gain,0,.024);ring=null;
  }
  walkSounds(y,stride,speed,room,indoor);
  const effort=clamp((fatigue-.24)/.65);
  breath+=(effort-breath)*(1-Math.exp(-dt/(effort>breath?.21:.77)));
  if(breath>.06&&time>=pantTime&&!playing.has(pant)&&!talking&&!relief&&!warning&&!ringing&&!hidePhase){
   pantTime=time+1.82-.79*breath;
   pant=voice(breath>.55?'pant1':'pant0',.134*breath,{rate:(.84+.26*breath)*vary(.034)});
  }
 }
 function walkSounds(y,stride,speed,room,indoor){
  const climbing=lastHeight!==null&&Math.abs(y-lastHeight)>.004;
  lastHeight=y;
  // Contact lands at the bottom of the same stride used for hand/camera bob.
  const land=Math.floor(stride/(Math.PI*2)+.25);
  if(speed>.05&&land!==step){
   const run=clamp((speed-2.8)/2.6);
   side^=1;
   const surface=climbing||/stair/.test(room)?'stair':indoor?'tile':'stone';
   voice(surface+side,.215+.116*run,{pan:side?.12:-.12,rate:.92*vary(.045)+run*.035});
  }
  step=land;
 }
 return {start,play,update,ending,volume,pause,reset,dispose};
}
