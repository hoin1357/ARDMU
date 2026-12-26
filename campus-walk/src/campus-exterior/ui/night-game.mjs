import {PerspectiveCamera,SRGBColorSpace,WebGLRenderTarget} from 'three';
import {createStudyDoor} from './night-study-door.mjs';
import {createNightRoute} from './night-route.mjs';
import {createNightProps} from './night-props.mjs';
import {createNightMonster} from './night-monster.mjs';
import {createNightAudio} from './night-audio.mjs';
import {createNightHud} from './night-hud.mjs';
import {createNightBus} from './night-bus.mjs';
import {createNightRooms,hideouts,recess} from './night-rooms.mjs';
import {createFinale,corner,chaseStart} from './night-finale.mjs';
import {createVending,vending} from './night-vending.mjs';
import {createCollection,earbud,watch} from './night-collection.mjs';
import {createField} from './night-field.mjs';
import {inAuditorium} from './h8-auditorium.mjs';
import {createExamDesk} from './night-desk.mjs';
import {createExam} from './night-exam.mjs';
import {createPlank,punch} from './night-plank.mjs';
import {createShrub} from './night-shrub.mjs';
import {staticPixels} from './ios-compat.js';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const towards=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
const arc=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const objectives={
 bag:['도서관 1층으로 이동','도서관 1층','bag'],
 h1:['1호관 엘리베이터 호출','1호관 4층','lift'],
 link:['도서관 연결문 통과','도서관 4층','door'],
 book:['낮은 서가로 이동','도서관 4층','book'],
 hide:['열람실 책상 밑으로 숨기','도서관 4층','pin'],
 phone:['광장으로 나가기','잔디광장 시계탑','pin'],
 h3:['3호관으로 이동','3호관 1층','pin'],
 class:['114호 강의실 책상 밑으로 숨기','3호관 114호','door'],
 earbud:['책상 위의 이어폰 찾기','3호관 114호','pin'],
 h4:['4호관으로 이동','4호관 1층','pin'],
 h6:['유리 엘리베이터로 도망치기','4호관 6층','lift'],
 club:['동방 책상에서 손목시계 찾기','4호관 6층','pin'],
 down:['유리 엘리베이터로 돌아가기','4호관 1층','lift'],
 field:['뒷문으로 나가 운동장 한가운데로 이동','운동장','pin'],
 vending:['6호관 후문으로 도망치기','6호관 자판기','pin'],
 fork:['입구 쪽 엘리베이터를 타고 도망치자','8호관 강당','lift'],
 friend:['울음소리가 나는 곳 찾기','8호관 입구','pin'],
 escape:['대강당 중앙문을 막은 판자 부수기','8호관 대강당 B307','door'],
 desk:['가운데 책상에 앉기','대강당 중앙','pin'],
 leave:['학교 밖으로 나가기','8호관 출입구','door']
};
const items={
 bag:['파란 키링이 달린 가방','가방 조사','쪽문에서 창가를 따라 맨 끝 책상까지 가 보자.'],
 book:['빨간 책갈피가 꽂힌 책','책 펼치기','낮은 서가에 살짝 튀어나온 책이 있다.'],
 phone:['시계탑 앞 화단 살펴보기','학생증 줍기','화단 모서리에 파란 목걸이 줄이 보인다.'],
 earbud:['한쪽만 남은 이어폰','이어폰 끼기','숨었던 책상 위에 뭔가 있다.'],
 club:['친구의 손목시계','손목시계 챙기기','동방 안쪽 책상 위를 살펴보자.'],
 vending:['자판기 살펴보기','버튼 누르기','동그래가 그려진 파란 캔 아래 버튼을 누르자.'],
 friend:['회색 후드를 입은 친구','말 걸기','']
};
const gateMessages=[.74,2.5,4.56,7.28];
const reflectionAt=5.7;
const callLines=[
 [.55,'where','너 지금 어디야?',1.68],
 [2.35,'going','나 엘리베이터 타고 올라가는 중인데.',2.55],
 [5.02,'clubAsk','그럼 나 지금 운동장에 있는데 동방에 내 물건 좀 챙겨 와 줘.',4.86]
];
const office={x:57.73,y:13.5151,z:-16.91};
const profiles=[
 {warning:1.65,chase:5.35,loss:1.4,endurance:11,recharge:3.8,delay:.65,hint:9,boarding:2.65,hits:5,taps:5,ring:3.2,hold:2,breath:8},
 {warning:1.1,chase:5.95,loss:1.95,endurance:9,recharge:4.6,delay:.9,hint:15,boarding:1.85,hits:7,taps:7,ring:2.5,hold:2.8,breath:6.4},
 {warning:.78,chase:6.32,loss:2.4,endurance:8,recharge:5.4,delay:1.1,hint:20,boarding:1.35,hits:9,taps:9,ring:2,hold:3.6,breath:5.4}
];
const preferencesKey='dmu-night-settings';
function preferences(){
 const prefs={music:.53,sfx:.76,difficulty:1,guidance:true};
 try{
  const saved=JSON.parse(localStorage.getItem(preferencesKey)||'{}');
  for(const key of Object.keys(prefs)){
   const v=saved[key];
   if(typeof prefs[key]==='boolean'){if(typeof v==='boolean')prefs[key]=v;}
   else if(key==='difficulty'){if(Number.isInteger(v)&&profiles[v])prefs[key]=v;}
   else if(Number.isFinite(v))prefs[key]=clamp(v);
  }
 }catch{} // Storage can be disabled in an embedded player.
 return prefs;
}
export function createNightGame({scene,model,renderer,viewport,nav,rig,lifts,gates,camera,player,blockedLine,release,resetWorld,interact,exit,getPitch,setPitch}){
 const settings=preferences(),tuning={...profiles[settings.difficulty]};
 const touch=matchMedia('(pointer:coarse)');
 const audio=createNightAudio(),hud=createNightHud(viewport,action,settings,profiles);
 const route=createNightRoute({nav,scene,rig}),props=createNightProps({scene,model,camera});
 const at={...props.positions,friend:corner,vending,earbud,club:watch};
 const monster=createNightMonster({scene,renderer,nav,rig,lifts,camera,route,blockedLine,onEvent:enemy,tuning,
  atClosedDoor:d=>{
   if(stage==='escape'&&d===glass){setDoor(d,true);return;}
   if(!d.goal&&d.t<=.06&&between(d,monster.position)){
    const [x,y,z]=d.center;blockAt({x,y,z},d);
   }
  }});
 const gate=route.targets.start,officeTV={...props.tv,y:props.tv.y-1.24};
 const bus=createNightBus({scene,camera,model,gate,nav}),rooms=createNightRooms({scene,model,nav,camera});
 const studyDoor=createStudyDoor({model,nav});
 const finale=createFinale({scene,camera,monster}),field=createField({scene,model,nav,audio});
 let outsideGate=false,crouching=false,low=0,tvOn=false,walkingBus=null,canTime=-1,reply=0;
 let texts=[],textWait=0,phoneTime=0,playTime=0;
 let busTime=0,replyAt=0,departAt=0;
 let inventory,machine,shelter=null,atGate=false,callTime=-1,line=0,quietUntil=0,roaming=false,escapeTime=0;
 let view='loading',paused=false,ended=false,stage='',checkpoint,clues=0,time=0,elapsed=0,age=0,beat=0,reading='';
 let stamina=1,exhausted=false,fatigue=0,recovery=0,runToggle=false,stride=0,lower=0,bob=0;
 let hintTime=0,noticeLeft=0,subLeft=0,arrival=0,look,found=false,collecting='',pending=[];
 let doorSound=false,entryGlass=false,bookDelay=0,fourTilt=false,callDelay=0,fieldChase=false;
 let failures=0,assist=0,voltage=0,lookBack=0,guideTime=0,alertTime=0,pace=0;
 let boarded=false,liftGrace=0,cueLeft=0,barrier='',sealDoor=null,pressure=0,shock=0,lastSong=-20;
 const pursuit={},lastStep={},doors=rig.list();
 const {desk:seat,table,inside,wave,bush,hallAisle:aisle}=route.targets;
 const examDesk=createExamDesk(scene,route.targets);
 const exam=createExam(viewport.querySelector('#night'),{sound:name=>audio.play(name),finish:grade});
 const hallDoor=doors.find(d=>d.id==='h8-b307-1'),glass=doors.find(d=>d.id==='h8-hall-right');
 const street=doors.find(d=>d.id==='h8-street');
 const frontDoors=doors.filter(d=>['h6-main','h6-main-centre','h6-main-field'].includes(d.id));
 const plank=createPlank({scene,camera,door:hallDoor}),shrub=createShrub(scene);
 const board=route.lobby(-5.95,-17.02);
 let hits=0,total=tuning.hits,nextPunch=0,swing=-1,cover=null,hinted=false;
 let runAttempts=1,runDifficulty=settings.difficulty;
 let attempts=0,blackout=false,hallClosing=false,deskFocus=0;
 function song(key,p){
  if(time-lastSong<8)return;
  lastSong=time;audio.play(key,p);
 }
 function cue(tag='',text='',duration=0,tone=''){
  hud.cue(tag,text,tone);cueLeft=duration;
 }
 function sprint(text='입이 벌어졌다. 뛰어!'){
  cue(touch.matches?'달리기':'Shift',text,2.1,'danger');
 }
 function tune(){
  Object.assign(tuning,profiles[settings.difficulty]);
  // Apply easing only to this checkpoint, never increase difficulty after a win.
  assist=settings.difficulty===1?clamp((failures-1)*.5):0;
  tuning.warning+=.54*assist;
  tuning.chase-=.46*assist;
  tuning.loss-=.39*assist;
  tuning.endurance+=1.6*assist;
  tuning.boarding+=.7*assist;
  tuning.recharge-=assist;
 }
 function configure(){
  if(view!=='title'&&view!=='result')runDifficulty=Math.min(runDifficulty,settings.difficulty);
  tune();audio.volume(settings.music,settings.sfx);
  try{localStorage.setItem(preferencesKey,JSON.stringify(settings));}catch{}
 }
 const walkFov=camera.fov;
 function lens(degrees){
  if(Math.abs(camera.fov-degrees)<.015)return;
  camera.fov=degrees;camera.updateProjectionMatrix();
 }
 function mode(v,page){
  const launch=view==='reveal'&&v==='walk';
  view=v;elapsed=0;beat=0;
  hud.setMode(v,page);
  if(!launch)release();
  if(v!=='walk'&&crouching)crouch(false);
  runToggle=false;
 }
 function hand(up){hud.showPhone(up);}
 function sub(text,seconds=2.8){hud.sub(text);subLeft=seconds;}
 function notice(text,seconds=3){hud.notice(text);noticeLeft=seconds;}
 function send(str,kind,shot){
  const readTime=hud.send(str,kind,shot);
  if(kind!=='out'){audio.play(kind==='comment'?'comment':'message');hud.hold();}
  return readTime;
 }
 // Incoming notifications must finish vibrating before the next bubble arrives.
 function chat(...lines){
  texts.push(...lines);
  deliver(0);
 }
 function deliver(dt){
  textWait=Math.max(0,textWait-dt);
  if(!texts.length||textWait)return;
  const line=texts.shift();
  textWait=typeof line==='string'?send(line):send(...line);
 }
 function door(d){
  const [x,y,z]=d.center,p={x,y:y+1,z};
  audio.play('handle',p);
  pending.push({d,p,wait:.1,goal:d.goal,behind:!d.goal&&(d===sealDoor||between(d,monster.position))});
 }
 function followThrough(d){
  if(monster.resume(player,d)){
   if(barrier)audio.play('snap',monster.position);
   barrier='';sealDoor=null;
  }
 }
 // The outdoor and indoor walk meshes can change a step before the door
 // plane. Keep the real pursuer and route it through the open pair.
 function crossEntrance(){
  if(!monster.position||lifts.riding||stage==='escape'||stage==='leave'||stage==='friend'||stage==='desk')return;
  if(barrier&&barrier!=='gate'&&barrier.goal&&barrier.t>.04)followThrough(barrier);
  if(lastStep.r===player.r||!following()||Math.abs(player.y-monster.position.y)>1.8)return;
  let nearest=null,reach=3.25;
  for(const d of doors){
   if(!d.enabled||!d.goal||Math.abs(d.center[1]-player.y)>1.2)continue;
   const dist=Math.hypot(player.x-d.center[0],player.z-d.center[2]);
   if(dist<reach){nearest=d;reach=dist;}
  }
  if(nearest){
   followThrough(nearest);
   if(player.r!=='base')cue('출입문',touch.matches?'지나온 문을 닫아!':'E로 뒤쪽 문을 닫아!',2.5,'danger');
  }
 }
 // Use the closed panel plane, even when its animated leaf is almost edge-on.
 function between(d,enemy,crossed=false){
  const [x,y,z]=d.center,{a,b}=d.leaves[0];
  if(!enemy||!d.enabled||Math.abs(player.y-y)>1.1||Math.abs(enemy.y-y)>1.4)return false;
  const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
  const side=q=>((q.x-x)*dz-(q.z-z)*dx)/len;
  const front=side(player),back=side(enemy);
  if(front*back>=0)return false;
  // Once the crossing was observed, a diagonal chase can leave the frame
  // of the doorway while the two leaves are still swinging shut.
  if(crossed)return true;
  const u=front/(front-back);
  return Math.hypot(player.x+(enemy.x-player.x)*u-x,player.z+(enemy.z-player.z)*u-z)<d.sweep;
 }
 function following(){
  return !barrier&&!shelter&&!lifts.riding&&view==='walk'&&
   (monster.danger||monster.mode==='hunt'||monster.mode==='search'||roaming&&monster.mode==='stare');
 }
 function behindDoor(){
  if(!following())return null;
  let near=null,reach=settings.difficulty===2?3.1:3.75;
  for(const d of doors){
   if(!d.goal||d.t<.6||stage==='escape'&&d===glass)continue;
   const [x,,z]=d.center,dist=Math.hypot(player.x-x,player.z-z);
   if(dist<reach&&dist>.55&&between(d,monster.position,d===sealDoor)){near=d;reach=dist;}
  }
  return near;
 }
 function blockAt(p,kind){
  if(barrier||!monster.barrier(kind==='gate'?p:{...p,door:kind}))return;
  barrier=kind;sealDoor=null;
  if(kind==='gate')audio.play('gateBeep',p);
 }
 function enemy(name,p){
  if(name==='step')audio.play('stomp',p);
  if(name==='impact'){audio.play('blocked',p);shock=.34;}
  if(name==='tilt'){
   voltage=1;alertTime=tuning.warning+.3;
   if(stage!=='h3')audio.play('snap',p);
  }
  if(name==='catch'&&(view==='walk'||view==='failed')&&!lifts.riding){
   failures++;tune();
   const lesson={
    h1:player.r==='floor:1h-1f'?'왼쪽 문이 열리면 바로 오른쪽 빈 칸으로 달리자.':'입이 벌어지면 돌아서서 뛰자. 도서관 개찰구를 넘으면 따라오지 못한다.',
    hide:'책상 밑에서 숨 참기 표시가 뜨면 게이지가 찰 때까지 계속 누르자.',
    class:'114호에 숨어 휴대폰이 올라오면 '+tuning.ring+'초 안에 '+tuning.taps+'번 눌러 진동으로 바꾸자.',
    h6:'오른쪽 유리 엘리베이터를 타야 한다. 쪽문은 잠겨 있다.',
    down:'복도를 따라 유리문을 지나자. 승강기에 들어가서 닫힘 버튼을 누르자.',
    vending:'운동장을 대각선으로 건너 관중석 계단 쪽으로 달리자.',
    fork:'안에 들어가 문 오른쪽 닫힘 버튼을 겨누고 누르자.',
    escape:'수풀에 15초 이상 숨어 있으면 들킨다. 동그래가 등을 돌리면 웅크려 빠져나가자.',
    desk:'기말고사에서 한 문제라도 틀리면 재시험이다. 강당 안 책상에서 다시 풀자.'
   };
   shelter=cover=null;hud.challenge(null);hud.call('');hud.dropped(stage==='escape'||stage==='desk');
   hud.lesson(lesson[stage]||'노래가 가까워지면 바로 뛰자.',assist>0);
   mode('catch');hand(false);audio.play('catch');sub('');notice('');route.clear();
  }
 }
 function show(p,role='stare'){
  barrier='';sealDoor=null;
  monster.show(p,{mode:role,player});
 }
 function stageTo(next){
  stage=next;age=0;hintTime=0;found=outsideGate=false;guideTime=3.8;lookBack=0;
  if(stage==='fork')for(const d of frontDoors)setDoor(d,false);
  viewport.dataset.mission=stage;
  hud.target(objectives[stage][1]);
  route.clear();
 }
 function save(position=player){
  if(checkpoint?.stage!==stage){failures=0;tune();}
  checkpoint={position:{...position},pitch:getPitch(),stage,clues,time,messages:hud.save(),texts:texts.slice(),textWait,doors:rig.snapshot(),tvOn,doorSound};
 }
 function reset(cp){
  busTime=replyAt=departAt=0;
  if(!cp){failures=0;phoneTime=playTime=0;attempts=0;runAttempts=1;runDifficulty=settings.difficulty;}
  else runAttempts++;
  hallClosing=false;deskFocus=0;
  cover=null;hits=nextPunch=0;swing=-1;hinted=false;
  exam.hide();scene.userData.nightGraduation=0;examDesk.update(false);examDesk.print();
  tune();
  resetWorld(cp?.doors);monster.hide();route.clear();audio.reset();audio.pause(false);audio.volume(settings.music,settings.sfx);
  stamina=1;exhausted=false;fatigue=recovery=stride=lower=bob=pace=alertTime=voltage=0;
  boarded=false;arrival=bookDelay=callDelay=escapeTime=liftGrace=0;fieldChase=atGate=roaming=false;lens(walkFov);
  outsideGate=false;sealDoor=walkingBus=null;barrier='';pressure=shock=low=0;canTime=-1;reply=0;lastSong=-20;cue();
  crouch(false);hud.challenge(null);hud.tilt(0);
  callTime=-1;shelter=null;rooms.door(1);inventory.close();bus.update(-1);
  if(!cp)field.reset();
  tvOn=!!cp?.tvOn;doorSound=cp?.doorSound||false;fourTilt=entryGlass=false;
  texts=cp?.texts?.slice()||[];textWait=cp?.textWait||0;
  pending=[];collecting='';reading='';paused=false;hud.pause(false);hud.clear(!!cp);hud.danger(false);
  for(const key of ['portal','floor','zone'])delete player[key];
  Object.assign(player,cp?.position||gate);setPitch(cp?.pitch??-.095);
  Object.assign(lastStep,player);
  time=cp?.time??0;clues=cp?.clues??0;stageTo(cp?.stage||'bag');
  studyDoor.set(clues?1:0);
  hud.clock(phoneTime);hud.restore(cp?.messages||[]);hud.collect(clues,false);hud.stamina(1);hud.wave(null);hud.turn(0);
  sub('');notice('');hand(false);quietUntil=time+24;
  if(cp){
   mode('walk');hud.black(0);
   if(stage==='h1'){
    if(player.r==='floor:lib-1f')startAmbush();
    else{found=outsideGate=true;lookBack=player.x>46?1:0;}
   }
   if(stage==='hide')startLibraryChase();
   if(stage==='class')hallThree();
   if(stage==='h6')hallFour();
   if(stage==='vending'&&player.r==='base')startField();
   if(stage==='escape')startEscape();
   if(stage==='desk'){hud.dropped(true);audio.ending('quiet');hits=total;setPitch(-.09);}
  }else{
   checkpoint=null;mode('intro');hud.black(1);hud.openingAt(0);
   audio.play('bus');intro();
  }
 }
 function atEntrance(){
  walkingBus=null;hud.tilt(0);bus.update(-1);audio.play('offBus');Object.assign(player,gate);setPitch(-.095);hud.black(0);bob=0;
 }
 function startWalking(){
  replyAt=0;hud.busPrompt(false);
  if(!atGate)atEntrance();
  hud.openingAt(hud.busCount+gateMessages.length);hand(false);mode('walk');
  notice(touch.matches?'왼쪽으로 이동　 오른쪽을 밀어 둘러보기':'WASD  이동　　 드래그  둘러보기　　 우클릭 또는 F  자유 시점',6);
  save();
 }
 function read(page){
  reading=page;mode('read',page);hand(true);
 }
 function intro(dt=0){
  if(atGate){
   if(elapsed>=gateMessages[beat]){
    if(hud.openingAt(hud.busCount+1+beat))audio.play('introMessage');
    else audio.play('button');
    if(++beat===gateMessages.length){
     read('chat');audio.play('drag',{x:gate.x+1,y:gate.y,z:gate.z-5});
    }
   }
   return;
  }
  if(replyAt&&elapsed>=replyAt){
   hud.openingAt(++beat);audio.play('button');replyAt=0;
   if(beat===hud.busCount)departAt=elapsed+1.8;
  }
  hud.busPrompt(elapsed>=1.55&&beat<hud.busCount,!!replyAt);
  // Keep the final reply on screen before opening the doors and lowering the phone.
  busTime=beat<hud.busCount||elapsed<departAt?Math.min(7.15,busTime+dt*.77):busTime+dt;
  const q=walkingBus=bus.update(busTime,true);hud.tilt(q?.tilt??0);
  if(busTime>=bus.crossing&&busTime-dt<bus.crossing){
   audio.play('grumble');sub('“아, 귀찮게 여기까지 오래.”',2.7);
  }
  if(lastSong<0&&busTime>=3.15&&busTime<6)song('songPA');
  if(q){player.x=q.x;player.y=q.y;player.z=q.z;player.yaw=q.yaw;setPitch(q.pitch);}
  hud.black(1-ease(elapsed/.8));
  if(!beat&&elapsed>=1.02)hand(true);
  if(busTime>=bus.duration){atEntrance();atGate=true;mode('intro');hand(true);}
 }
 const stacksAmbush={x:25.39,y:13.03754,z:-2.4,r:'floor:lib-4f'};
 function startLibraryChase(){
  show(stacksAmbush,'ambush');bookDelay=2.06+assist;song('song',monster.position);
  audio.play('stinger');
  cue('열람실','책상 아래로 숨으세요!',4.2);
 }
 function hallThree(){
  cue('114호','들어가자마자 문을 닫고 숨어.',3);
 }
 const yard={x:-54.9,y:12.68235,z:-91.5,r:'base'};
 function startField(){
  stamina=1;exhausted=false;fieldChase=true;show(yard,'field');audio.play('mouth',yard);
  sub('“6호관 후문으로 들어가 숨자!”',3.1);
 }
 function startDescent(){
  show({x:-57.1,y:30.45,z:-44.5,r:'floor:4h-6f'},'chase');
  audio.play('drag',monster.position);voltage=.78;
 }
 function startEscape(){
  total=tuning.hits;
  hud.dropped(true);show(chaseStart,'chase');escapeTime=0;
  hud.turn(0);hud.wave(null);notice('');
  sprint('유리문을 지나 왼쪽 대강당으로!');
  stamina=1;exhausted=false;
 }
 function hallFour(){
  show({x:-51.9,y:12.75,z:-52.48,r:'floor:4h-1f'},'ambush');fourTilt=false;
 }
 function close(){
  if(hud.zoom){hud.back();return;}
  if(view==='phone'){inventory.close();mode('walk');hand(false);audio.pause(false);return;}
  if(view!=='read')return;
  if(reading==='chat')return;
  const last=reading;reading='';
  if(last==='rules'&&stage==='bag'){startWalking();return;}
  hand(false);mode('walk');sub('');
  if(last==='note'){
   look={yaw:player.yaw,pitch:getPitch()};mode('fold');audio.play('page');
  }else if(last==='rules'){
   stageTo('class');hallThree();save();
  }
 }
 function pause(force=true){
  if(view==='loading'||view==='result')return;
  paused=force;release();runToggle=false;crouch(false);if(shelter)shelter.hold=false;audio.pause(paused||view==='phone'||view==='caught');hud.pause(paused);
  if(!paused)viewport.querySelector('canvas')?.focus({preventScroll:true});
 }
 function action(a){
  if(a==='finish'&&view==='result'){finishRun();return;}
  if(a==='exit')return exit();
  if(a==='settings')return configure();
  if(a==='pause')return pause(!paused);
  if(a==='start'&&view==='title'&&!paused){
   // Use the start gesture to prepare audio while the player enters a name.
   hud.askName();audio.start();audio.pause(true);return;
  }
  if(a==='begin'||a==='restart'||a==='retry'){audio.start();reset(a==='retry'?checkpoint:null);return;}
  if(paused)return;
  if(a==='back')return hud.back();
  if(view==='intro'){
   if(a==='skip'){sub('');startWalking();}
   if(a==='nextMessage'&&!atGate&&elapsed>=1.55&&!replyAt&&beat<hud.busCount){
    hud.openingAt(++beat);audio.play('introMessage');
    if(hud.isReply(beat))replyAt=elapsed+(beat===1?.85:1.55);
    return true;
   }
   return;
  }
  if(view==='phone'||view==='read'){
   if(view==='read'&&reading==='chat'&&a==='rules'){audio.play('button');read('rules');return;}
   if(a==='close'||a==='phone')close();
   else if(view==='phone'&&['chat','rules','photos','bag'].includes(a)){
    inventory.close();hud.setMode('phone',a);if(a==='bag')inventory.open(clues);
   }
   return;
  }
  if(view!=='walk'||lifts.riding)return;
  if(stage==='escape'){
   if(cover){if(a==='use')toggleBush();return;}
   if(a==='strike'){
    if(time>=nextPunch&&canStrike()){
     swing=0;nextPunch=time+punch.cooldown;
    }
    return;
   }
  }
  if(shelter){
   if(shelter.phase===1&&a==='tap'&&shelter.school)lowerVolume();
   if(!shelter.school&&(a==='holdStart'||a==='holdEnd'))shelter.hold=a==='holdStart';
   return;
  }
  if(a==='crouch'){crouch(!crouching);return;}
  if(a==='use'){interact();return;}
  if(a==='guide'){guideTime=6;return;}
  if(a==='phone'){
   if(stage==='escape'||stage==='desk'||stage==='leave')return;
   if(monster.danger||callDelay>0||monster.mode==='stare'){notice('지금은 휴대폰을 볼 수 없다.');return;}
   mode('phone');hand(true);audio.pause(true);
  }
  if(a==='run'){crouch(false);runToggle=!runToggle;}
 }
 function crouch(on){
  crouching=on;hud.crouch(on);if(on)runToggle=false;
 }
 function keyUp(e){
  if(e.key==='Control'||e.code==='ControlLeft'||e.code==='ControlRight')crouch(false);
  if(e.code==='KeyE'&&shelter)shelter.hold=false;
 }
 function key(e){
  if(view==='result')return true;
  const k=e.code;
  let cmd=null;
  if(e.key==='Control'&&!paused&&view==='walk'&&!shelter&&!cover&&!lifts.riding){
   e.preventDefault();crouch(true);return true;
  }
  if(e.key==='Shift'&&crouching&&!e.repeat)crouch(false);
  if(!paused&&view==='walk'&&cover&&k==='KeyE')cmd='use';
  else if(!paused&&view==='walk'&&stage==='escape'&&k==='Space')cmd='strike';
  else if(!paused&&view==='walk'&&k==='KeyC')cmd='crouch';
  else if(!paused&&view==='intro'&&e.target.tagName!=='BUTTON'&&['Enter','Space','KeyE'].includes(k))cmd='nextMessage';
  else if(!paused&&view==='read'&&reading==='chat'&&(k==='Enter'||k==='KeyE'))cmd='rules';
  else if(shelter&&k==='KeyE'&&!paused)cmd='holdStart';
  else if(shelter&&k==='Space'&&!paused)cmd='tap';
  else if(k==='Escape')cmd=(!paused&&['phone','read'].includes(view))?'close':'pause';
  else if(k==='Tab'&&!paused&&['walk','phone','read'].includes(view))cmd='phone';
  else if(k==='KeyR'&&!paused&&view==='walk')cmd='guide';
  else if((k==='Enter'||k==='Space')&&e.target.tagName!=='BUTTON'&&!paused){
   if(view==='title')cmd='start';
   if(view==='caught')cmd='retry';
   if(view==='read')cmd='close';
  }
  if(cmd){e.preventDefault();if(!e.repeat)action(cmd);return true;}
  return false;
 }
 function liftEvent(name,s){
  const sound={call:'button',open:'slide',close:'slide',ding:'ding',depart:'button',motor:'motor'}[name];
  if(sound)audio.play(sound,s);
  if(name==='call'){
   if(s.id==='h1-1'&&!s.recall){
    save(route.targets.h1);
    show({x:77.83,y:.03,z:-34.9,r:'floor:1h-1f',yaw:-Math.PI/2},'lift');
   }
   else if(s.id==='h4-1')liftGrace=time+1+tuning.boarding;
   else if(s.id==='h6-main'){
    // Leave enough time to step inside after the doors slide apart.
    callDelay=6.55+(tuning.boarding-1.7);
    if(!monster.position&&!barrier&&lookBack!==3){
     const behind=monster.behind(player,7);
     if(behind)show(behind,'hunt');
    }
    if(!barrier&&lookBack!==3)audio.play('approach',monster.position);
   }
  }
  if(name==='liftFace'){audio.play('stinger');monster.warn();}
  if(name==='liftChase')show(s,'chase');
  if(name==='depart'){boarded=false;release();runToggle=false;crouch(false);callDelay=liftGrace=0;sub('');cue();monster.hide();}
  if(name==='motor'){
   monster.hide();
   if(s.id==='h4-1'){callTime=0;line=0;hud.call('친구');audio.play('ringtone');hud.hold();}
  }
  if(name==='grasp'){audio.play('impact',s);voltage=.8;}
  if(name==='rush')audio.play('stomp',s);
  if(name==='arrive'){
   monster.hide();arrival=1.25;voltage=.68;
   if(s.id==='h1-4'){
    stageTo('link');tvOn=true;
    chat('도서관 넘어가는 연결문 있지','거기로 와줘',['너가 엘베 쪽으로 좀 나오면 안 되냐','out'],
     '밖에 소리 들려서 못 나가겠어... 나 지금 못 움직여');
   }
   else if(s.id==='h4-6'){
    callTime=-1;hud.call('');sub('');stageTo('club');
   }else if(s.id==='h4-1'){stageTo('field');}
   else stageTo('friend');
   save({...nav.spawn('lift-'+s.id),yaw:player.yaw});
  }
 }
 function elevatorCall(dt){
  callTime+=dt;
  const phrase=callLines[line];
  if(phrase&&callTime>=phrase[0]){
   if(!line)hud.call('친구',true);
   line++;audio.play(phrase[1]);sub('“'+phrase[2]+'”',phrase[3]);
  }
 }
 function canUse(item){
  const p=at[item];if(!p||player.r!==p.r||gap(player,p)>2.25||Math.abs(player.y-p.y)>1.1)return false;
  const d=gap(player,p),dy=p.y+p.aim-player.y-1.57;
  if(item==='vending')return !!machine.button(player,getPitch());
  if(item==='bag'&&d>1.88)return false;
  if(Math.abs(arc(towards(player,p)-player.yaw))>(d<.58?1.3:.85)||Math.abs(Math.atan2(dy,d)-getPitch())>.78)return false;
  // These small objects sit flush against the surface that blocks the ray.
  if(item==='earbud')return player.z< -79.12&&d<1.62;
  if(item==='club')return player.x> -55.24&&d<1.48;
  if(item==='friend')return !rig.blocks(player,p);
  // Check the approach to the front surface, stopping before the item's own
  // chair, spine or stone cap. A nearby wall must still interrupt the reach.
  const t=Math.max(.1,1-(item==='bag'||item==='phone'?.56:.29)/Math.max(.1,d));
  return !rig.blocks(player,{...p,x:player.x+(p.x-player.x)*t,z:player.z+(p.z-player.z)*t})&&
   !blockedLine({x:player.x,y:player.y+1.57,z:player.z},{x:player.x+(p.x-player.x)*t,y:player.y+1.57+dy*t,z:player.z+(p.z-player.z)*t});
 }
 function nearDesk(){
  const slot=hideouts[stage];
  return slot&&player.r===slot.approach.r&&gap(player,slot.approach)<1.46&&
   (stage!=='class'||player.z< -79.17);
 }
 function canSwitchOff(){
  return tvOn&&player.r===props.tv.r&&player.z< -17&&gap(player,props.tv)<2.45&&
   Math.abs(arc(towards(player,props.tv)-player.yaw))<.9;
 }
 function lockedDoor(d){
  if(stage==='fork'&&frontDoors.includes(d))return true;
  if(d?.id.startsWith('h8-b307-'))return d!==hallDoor||!(stage==='leave'||stage==='escape'&&
   hits===total&&(swing<0||swing>=punch.contact+punch.stop(hits,total)));
  return d?.id==='h4-lift'&&!['field','vending','fork','friend','escape'].includes(stage);
 }
 function canSlipAside(lift){
  if(stage!=='fork'||lookBack!==2||player.r!==recess.approach.r||barrier)return false;
  if(lift&&lifts.inside(lift,player))return false;
  return gap(player,recess.approach)<(callDelay>0?1.88:.7);
 }
 function enterShelter(){
  const slot=stage==='fork'?recess:hideouts[stage];
  release();runToggle=false;route.clear();hud.dropped(true);hud.turn(0);hud.danger(false);
  const school=stage==='class';
  crouch(false);shelter={t:0,phase:0,done:0,school,slot,pitch:getPitch(),eye:null,hold:false,air:0,taps:0,
   required:tuning.taps,ringTime:tuning.ring+.3*assist,holdTime:tuning.hold,window:tuning.breath+assist};
  sub('');notice('');bookDelay=0;cue();sealDoor=null;
  if(school)audio.play('doorClose',slot.start);
  if(slot===recess){
   shelter.recess=true;callDelay=0;audio.play('drag',slot.approach);
  }
 }
 function passed(s){
  s.phase=2;s.done=s.t;
  if(s.school){hud.challenge('mute',0,0,s.required,s.required);audio.play('mute');}
  else hud.challenge(null);
 }
 function lowerVolume(){
  if(shelter.t>=shelter.limit)return;
  if(++shelter.taps===shelter.required)passed(shelter);
  else audio.play('button');
 }
 function slipAside(s,t){
  const {under,approach,stop,start,pass}=recess;
  // Slide along the inner edge first, then duck behind the partition.
  const leave=ease((t-5.92)/.84),turn=ease(t/.79)*(1-leave);
  const enter=ease(t/.39)*(1-ease((t-6.3)/.46)),slide=ease((t-.32)/.53)*(1-ease((t-5.92)/.47));
  const axis=k=>player[k]+(approach[k]-player[k])*enter+(under[k]-approach[k])*slide;
  s.eye={x:axis('x'),z:axis('z'),y:player.y+1.57+(under.y-player.y-1.57)*turn+.008*Math.sin(t*3),
   yaw:player.yaw+arc(under.yaw-player.yaw)*turn+1.24*ease((t-4.9)/.92)*(1-leave),
   pitch:s.pitch+(.1-s.pitch)*turn};
  if(!s.started&&t>.69){
   s.started=true;
   if(!monster.position||gap(monster.position,stop)>5.35)show(start,'hunt');
   monster.inspect(stop);
  }
  if(t>3.92&&!s.done){s.done=t;monster.inspect(pass);audio.play('drag',stop);}
  if(t>5.84&&monster.position)monster.hide();
  if(leave===1){
   shelter=null;lookBack=3;hud.dropped(false);release();save();
  }
  hud.goal('발소리에 귀 기울이기','','pin');hud.buttons('',false);
 }
 function hiding(dt){
  const s=shelter,{school,slot}=s,under=slot.under,t=s.t+=dt;
  if(s.recess)return slipAside(s,t);
  const leave=s.done?ease((t-s.done-3.95)/1.1):0;
  const crouch=ease(t/.56)*(1-ease((leave-.56)/.44));
  const slide=ease((t-.32)/.68)*(1-ease(leave/.65));
  const turn=ease(t/1.06);
  const glance=s.done?ease((t-s.done-1.1)/.78):0;
  const pitch=school?.05+.18*glance:-.05-.35*glance;
  s.eye={x:player.x+(under.x-player.x)*slide,z:player.z+(under.z-player.z)*slide,
   y:player.y+1.57+(under.y-player.y-1.57)*crouch+.006*Math.sin(t*3),
   yaw:player.yaw+arc(under.yaw+(school?1.19*glance:0)-player.yaw)*turn,pitch:s.pitch+(pitch-s.pitch)*turn};
  if(leave){
   s.eye.yaw+=arc((school?Math.PI/2:0)-s.eye.yaw)*leave;
   s.eye.pitch+=((school?-.65:-.11)-s.eye.pitch)*leave;
  }
  if(school)rooms.door(1-ease(t/.42)+leave);
  if(t>=.56&&!s.started){
   s.started=true;
   show(slot.start,'hunt');
   monster.inspect(school?{...slot.start,x:-25.32}:slot.patrol[0]);
   s.mark=0;
  }
  if(school&&!s.ready&&t>=2.1){
   s.ready=true;cue('진동 전환',(touch.matches?'폰을 들면 ':'폰을 들면 Space ')+s.required+'번',2);
  }
  if(school&&!s.phase&&t>=4.25){
   // The first ring plays in the pocket. Start timing only once the phone is up.
   if(!s.ring){s.ring=t;audio.play('jiggle',slot.start);}
   const alarm=t-s.ring;
   if(alarm<1-1e-6){
    const flinch=ease(alarm/.12)*(1-ease((alarm-.56)/.44));
    s.eye.x+=.024*flinch*Math.sin(alarm*39);
    s.eye.y+=flinch*(.042+.014*Math.sin(alarm*48));
    s.eye.yaw+=flinch*.036*Math.sin(alarm*30);
    s.eye.pitch+=flinch*(.084+.038*Math.sin(alarm*41));
    if(!s.gasp&&alarm>=.18){s.gasp=true;audio.play('startle');sub('“엇!”',.78);}
   }else if(!s.raised){
    s.raised=t;hud.call('발신번호 표시 제한');hud.hold();
   }else if(t-s.raised>=.36-1e-6){
    s.phase=1;s.limit=t+s.ringTime;
   }
  }
  if(!school&&!s.done&&s.started){
   const mark=t<2.5?0:t<4.85?1:2+Math.floor((t-4.85)/1.68)%(slot.patrol.length-2);
   if(mark!==s.mark){s.mark=mark;monster.inspect(slot.patrol[mark]);}
   if(!s.phase&&t>=4.7){
    s.phase=1;s.limit=t+s.window;
   }
  }
  if(s.phase===1){
   if(!school){
    s.air=clamp(s.air+dt*(s.hold?1/s.holdTime:-.58));
    if(s.air>=.9999&&t<=s.limit)passed(s);
   }
   if(s.phase===1)hud.challenge(school?'mute':'breath',school?1-s.taps/s.required:s.air,Math.max(0,s.limit-t),s.taps,s.required);
  }
  if(s.phase===1&&t>=s.limit){
   if(school){rooms.door(1);audio.play('doorOpen',slot.start);}
   monster.catch();return;
  }
  if(school&&s.raised&&s.done&&t-s.done>=.25){
   s.raised=0;hud.challenge(null);hud.call('');
  }
  if(s.phase===2&&t-s.done>.85){s.phase=3;monster.inspect(s.slot.pass);}
  if(s.done&&t-s.done>3.8)monster.hide();
  if(leave===1){
   shelter=null;rooms.door(1);hud.dropped(false);hud.call('');sub('');
   player.yaw=school?Math.PI/2:0;setPitch(school?-.65:-.11);
   stageTo(school?'earbud':'phone');quietUntil=time+30;
   if(school){
    mode('texting');hand(true);
    chat(['야 방금 발신제한 너가 걸었어?','out'],'아니?',['나 지금 114호인데 너 또 없잖아 어디야','out'],
     '아 나 방금 먼저 나왔어','거기 책상에 내 이어폰도 하나 챙겨줘',['야 너 진짜 맞지? 제발 거기 좀 기다려','out']);
   }else save();
   release();return;
  }
  hud.goal(s.phase===1?(school?'벨소리 줄이기':'숨 참기'):'발소리에 귀 기울이기','','pin');
  hud.buttons('',false);
 }
 function use(lift,d,command){
  if(view!=='walk'||paused||lifts.riding||shelter)return true;
  if(stage==='escape'&&!command){
   if(cover||nearBush()){toggleBush();return true;}
   if(d===hallDoor||canStrike())return true;
  }
  if(!command&&canSit()){
   look={...player,pitch:getPitch()};route.clear();cue();notice('');mode('sit');
   audio.play('chair');return true;
  }
  if(autoDoor(d))return true;
  if(!command&&canSwitchOff()){
   tvOn=false;audio.play('button',props.tv);return true;
  }
  if(!lift&&lockedDoor(d)&&(!sealDoor||frontDoors.includes(d))){
   if(!command){audio.play('jiggle');notice(d===hallDoor?'손잡이에 나무판자가 끼워져 있다.':'잠겨 있다.',1.6);}
   return true;
  }
  if(!command&&(nearDesk()||canSlipAside(lift))){enterShelter();return true;}
  if(!command&&!lift&&sealDoor?.goal&&between(sealDoor,monster.position,true)){
   if(rig.toggle(sealDoor))door(sealDoor);
   sealDoor=null;return true;
  }
  if(!command&&canUse(stage)){
   look={yaw:player.yaw,pitch:getPitch(),x:player.x,z:player.z};
   if(stage==='friend'){
    if(clues!==6)return true;
    monster.hide();hud.danger(false);crouch(false);hand(true);
    mode('lastCall');send('너야?','out');
   }else if(stage==='vending'){
    if(machine.button(player,getPitch())!=='blue'){
     machine.wrong();notice('동그래가 그려진 파란 캔을 고르자.',3.2);return true;
    }
    // Even a quick press must leave the phone visible through the two replies.
    mode('inspect');hand(!!textWait);
   }else{
    collecting=stage;mode('take');
    if(stage!=='book')audio.play(stage==='bag'?'zip':'button');
    sub('');
   }
   route.clear();notice('');return true;
  }
  return !lift&&!d;
 }
 function takeClue(){
  hud.collect(++clues);audio.play('pickup');
 }
 const ambush={x:15.68,y:.03,z:-13.12,r:'floor:lib-1f'};
 function startAmbush(){
  show(ambush,'ambush');stamina=1;exhausted=false;
  cue(touch.matches?'앉기':'Ctrl  ·  C','몸을 낮춰 천천히 지나가기',4.5);
 }
 function pickup(){
  const item=at[collecting],t=ease(elapsed/.36);
  player.yaw=look.yaw+arc(towards(player,item)-look.yaw)*t;
  const bag=collecting==='bag',card=collecting==='phone',listening=collecting==='earbud';
  const rise=ease((elapsed-1.84)/.85);
  if(collecting!=='book')bob=(bag||card?-.28:listening?-.06:-.21)*t*(1-rise);
  const eyeDrop=listening||collecting==='club'?bob:0;
  setPitch(look.pitch+(Math.atan2(item.y+item.aim-player.y-1.57-eyeDrop,gap(player,item))-look.pitch)*t);
  if(collecting==='book'){
   if(!beat&&elapsed>.72){beat++;audio.play('page');}
   if(beat===1&&elapsed>1.37){beat++;takeClue();}
   if(elapsed>=2.1){setPitch(-.12);read('note');}
   return;
  }
  if(collecting==='club'){
   if(!beat&&elapsed>=1.55){beat++;sub('손목시계가 10시를 가리키고 있다.',2.05);}
   if(beat===1&&elapsed>=3.8){beat++;takeClue();}
  }else if(!beat&&elapsed>(listening?2.45:bag?2.26:2.37)){beat++;takeClue();}
  if(bag){
   const dest=route.targets.bag,retreat=ease((elapsed-.45)/.76);
   nav.advance(player,look.x+(dest.x-look.x)*retreat-player.x,look.z+(dest.z-look.z)*retreat-player.z,false);
   studyDoor.set(ease((elapsed-2.4)/.84));
   if(beat===1&&elapsed>2.4){
    beat++;audio.play('doorOpen',ambush);
   }
   if(beat===2&&elapsed>2.95){
    beat++;show({...ambush,x:16.23,z:-16.25,to:ambush,duration:2},'watch');audio.play('stinger');audio.play('drag',ambush);
   }
   const angle=arc(towards(player,ambush)-player.yaw);
   player.yaw+=angle*rise;
  }
  setPitch(getPitch()*(1-rise)-.08*rise);
  if(elapsed<(bag?5.65:collecting==='club'?4.12:2.75))return;
  if(bag){
   stageTo('h1');startAmbush();
  }else if(card){
   if(beat===1){
    beat++;hand(true);
    chat(['나 시계탑 왔는데 아무도 없잖아','out'],['너 학생증 여기 떨어져 있어 금도 갔는데 괜찮은 거 맞아?','out'],
     '나 3호관으로 왔어',['아니 왜 말 씹고 자꾸 도망가는데','out'],'114호 알아?','빨리 와');
   }
   if(texts.length||textWait)return;
   hand(false);stageTo('h3');
  }else if(listening){
   player.yaw+=arc(towards(player,hideouts.class.exit)-player.yaw)*ease((elapsed-2.75)/1.45);
   if(beat===1){beat++;hand(true);chat('4호관으로 와');}
   if(elapsed<4.64)return;
   hand(false);hud.interrupt();stageTo('h4');
  }else stageTo('down');
  collecting='';mode('walk');save();
 }
 function spotCan(){
  if(canTime>=0)return;
  canTime=time;audio.play('gross');sub('“기분 나쁘게 생겼잖아.”',2.08);
 }
 function soda(){
  const t=Math.max(0,elapsed-.7);
  const aim=ease(elapsed/.32),bend=ease((t-.52)/.53)*(1-ease((t-1.22)/.68));
  player.yaw=look.yaw+arc(towards(player,vending)-look.yaw)*aim;
  const target=Math.atan2(-.372-.59*bend+.11*ease((t-3.5)/.85),Math.max(.2,gap(player,vending)));
  setPitch(look.pitch+(target-look.pitch)*aim);
  bob=-.29*bend;
  if(!beat&&elapsed>=.3){beat++;audio.play('can');}
  if(beat===1&&t>2.2){beat++;takeClue();}
  if(beat===2&&elapsed>=reflectionAt+1.36){beat++;hud.dropped(false);hand(true);}
  if(beat===3&&elapsed>=reflectionAt+1.9){
   beat++;chat(['...너 나 보고 있어?','out'],'나 8호관 입구야','입구 쪽 엘베 타고 빨리 와, 같이 도망치자');
  }
  if(beat===4&&!texts.length&&!textWait){
   hand(false);mode('walk');hud.interrupt();stageTo('fork');save();
  }
 }
 function patrol(){
  if(monster.danger){quietUntil=time+25;return;}
  if(roaming&&(!monster.position||gap(player,monster.position)>22)){
   monster.hide();roaming=false;quietUntil=time+25;
  }
  if(time<quietUntil||monster.position||assist>=1||arrival>0)return;
  const exposed=stage==='h4'&&player.x> -40;
  if(!exposed)return;
  quietUntil=time+24+Math.random()*15;
  const pos=monster.behind(player,10);
  if(!pos||gap(player,pos)<6.8||Math.abs(arc(towards(player,pos)-player.yaw))<1.65)return;
  roaming=true;show(pos,'hunt');monster.hear(player);audio.play('drag',pos);
 }
 function story(dt,moving){
  const r=player.r,x=player.x,z=player.z;
  if(monster.mode==='watch'&&gap(player,monster.position)>12&&
   Math.abs(arc(towards(player,monster.position)-player.yaw))>1.26)monster.hide();
  patrol();
  if(stage==='bag'&&r==='floor:lib-1f'&&!found){
   found=true;chat('아까 뛰어오다가 테라스 창가 끝에 내 가방 두고 왔어','파란 키링 달린 거',
    ['아니 이 상황에서 가방을 왜 챙겨','out'],'안에 집 키랑 지갑 다 있어 제발 그것만 챙겨줘');
  }
  if(stage==='h1'){
   // The shared lobby switches navigation floors before reaching the
   // turnstile. Re-arm only after crossing back inside its actual blades.
   if(outsideGate&&r==='floor:lib-1f'&&x<36.87&&z<-.18){
    outsideGate=false;
    const waiting=monster.position?.r===r?{...monster.position}:ambush;
    show(waiting,'warning');
   }
   if(!found&&monster.mode==='stare'&&(x>18.85||z< -2.5)){song('song',monster.position);monster.warn(player);}
   if(r==='floor:1h-1f')outsideGate=true;
   if(!found&&r==='floor:1h-1f'){
    found=true;
    if(!barrier)monster.hide();
    chat(['야 미친 방금 그거 뭐야','out'],['학교 마스코트 같은 게 왜 움직여 개무섭네','out'],'너도 봤어?',
     ['너 지금 어디야 장난치지 말고 빨리 나와','out'],'나 4층으로 도망쳤어','1호관 엘베 타고 올라와');save();
   }
   if(found&&!lookBack&&x>46){
    lookBack=1;
    if(monster.position?.r==='floor:lib-1f')monster.hide();
   }
  }
  if(stage==='link'){
   if(!doorSound&&gap(player,office)<5.5){
    doorSound=time;audio.play('officeJiggle',office);sub('[ 문손잡이가 흔들린다 ]',1.8);
   }
   if(r==='floor:lib-4f'&&Math.abs(x-36.83)<1.3&&Math.abs(z+18.593)<1.45){
    stageTo('book');chat('아까 배터리 나갈 뻔해서 책 사이에 대처법 적어놨었거든','혹시 모르니까 이 책 한번만 펴 봐',['','in','book']);save();
   }
  }
  if(stage==='hide'&&bookDelay>0&&(bookDelay-=dt)<=0)monster.warn();
  if(stage==='phone'){
   if(r==='base'){
    outsideGate=true;
    if(!found){found=true;save();}
   }
   if(outsideGate&&r==='floor:lib-4f'&&z> -23.5){
    outsideGate=false;
    const waiting=monster.position?.r===r?{...monster.position}:{x:15.85,y:13.03754,z:-17.6,r};
    show(waiting,'warning');
   }
  }
  if(stage==='h3'){
   if(!lookBack&&age>1.05){
    lookBack=1;
    const pos=monster.behind(player,17);
    if(pos){show(pos,'chase');roaming=false;}
   }
   if(!entryGlass&&r==='floor:3h-1f'){entryGlass=true;roaming=false;}
   if(entryGlass&&r==='floor:3h-1f'&&z< -73.54&&(barrier||!monster.danger)){
    send('근데 5번 누가 추가한 거임? 원래 4번까지밖에 없었는데','comment');
    read('chat');return;
   }
  }
  if(stage==='class'){
   if(!lookBack&&x<5.8){
    lookBack=1;voltage=.72;audio.play('drag',{x:9.1,y:13,z:-77.28});
   }
   if(lookBack===1&&x<1.5){
    lookBack=2;show({x:6.1,y:13,z:-77.24,r:'floor:3h-1f'},'warning');
    audio.play('riser',monster.position);
   }
  }
  if(stage==='h4'){
   if(r==='base'&&x< -40&&!found){
    found=true;roaming=false;
    if(!following())monster.hide();
   }
   if(!fourTilt&&x< -42&&z> -64&&!monster.position)hallFour();
   if(r==='floor:4h-1f'&&x< -48.25){
    stageTo('h6');cue('4호관','우측 엘리베이터를 타고 도망치세요!',4,'danger');
    // Closing the entrance must keep the same pursuer outside across this checkpoint.
    if(!monster.position)hallFour();
    save();
   }
  }
  if(stage==='h6'){
   if(!fourTilt&&r==='floor:4h-1f'&&Math.abs(x+56.9)<1.5&&z<=-64.55&&monster.mode==='stare'){
    fourTilt=true;monster.warn(player);
   }
   if(!lookBack&&z< -70&&!barrier&&monster.danger){
    lookBack=1;cue('비상문',touch.matches?'지나가며 문을 닫아!':'통과하면 E로 뒤의 문을 닫아!',2.65);
   }
  }
  if(stage==='club'){
   if(!found&&z> -69){found=true;chat('동방 책상에 내 시계 있어','그것만 챙겨 와',['이번엔 진짜 운동장에 있는 거 맞지?','out']);}
  }
  if(stage==='down'&&!found&&x< -55.99&&z> -56){
   found=true;startDescent();
  }
  // The glass car waits with its doors open on 6F. Leave a moment to
  // turn into the cabin and press the close button, even with no call.
  if(stage==='down'&&found&&!liftGrace&&z< -83)liftGrace=time+1.05+tuning.boarding;
  if(stage==='field'){
   if(!found&&r==='base'&&z< -89.3){found=true;chat('운동장 한가운데로.',['거기 꼼짝 말고 있어 또 없으면 나 그냥 집에 간다','out']);}
   if(!lookBack&&r==='base'&&x< -100&&player.y<13.3)lookBack=time;
   if(lookBack&&time-lookBack>=3){
    stageTo('vending');startField();save();
   }
  }
  if(stage==='vending'){
   if(fieldChase&&r==='floor:6h-1f'&&barrier){
    fieldChase=false;roaming=false;
    quietUntil=time+36;save();
   }
   if(r==='floor:6h-1f'&&gap(player,vending)<9){
    if(!found){
     found=true;
     chat('야 나 너무 목말라','거기 자판기 있지?','파란색 음료수 하나만 뽑아주라',['지금 그럴 때냐? 근데 내가 여기 온 건 어떻게 알았어','out']);
    }
    if(canTime<0&&!textWait&&!hud.reading&&machine.seesBlue(player,getPitch()))spotCan();
   }
  }
  if(stage==='fork'){
   if(!lookBack&&x> -123){
    lookBack=2;
    const from={x:-132.55,y:12.73,z:-119.2,r:'floor:6h-1f'};
    show(from,'warning');audio.play('riser',from);
   }
   if(callDelay>0){
    const before=callDelay;callDelay=Math.max(0,callDelay-dt);
    if(!barrier&&before>1.9&&callDelay<=1.9&&monster.mode==='hunt')monster.warn();
    if(!barrier&&before>1.9&&monster.danger&&Math.floor(before*1.65)!==Math.floor(callDelay*1.65))audio.play('approach',monster.position);
   }
  }
  if(stage==='friend'||stage==='escape'||stage==='leave'||hallClosing)hallWalk();
 }
 function guidePath(goal,hidden){
  const exit=goal==='leave';
  const reveal=exit||settings.guidance||stage==='fork'&&player.r==='floor:6h-1f'||assist>0;
  const distance=route.update(player,goal,time,hidden,reveal?1:ease(guideTime/.7),exit||touch.matches);
  hud.turn(route.front?arc(towards(player,route.front)-player.yaw):0);
  return distance;
 }
 function guide(dt,lift,d){
  let [label,,icon]=objectives[stage];
  const item=at[stage],dist=item?gap(item,player):Infinity;
  const search=stage!=='friend'&&item&&(stage!=='club'||player.x> -55.42)&&item.r===player.r&&dist<(stage==='phone'?6:stage==='book'?3.4:3.9);
  if(search)label=items[stage][0];
  if(search&&!hud.reading){
   hintTime+=dt;
   if(hintTime-dt<tuning.hint&&hintTime>=tuning.hint)notice(items[stage][2],5);
  }
  const can=canUse(stage),sit=canSit();
  const aboard=lift&&lifts.inside(lift,player);
  hud.target(lift?lift.destination+'층':objectives[stage][1]);
  // Only grant the aiming window once per ride, even if the player steps out.
  if(aboard&&!boarded&&!lifts.riding&&arrival<=0&&['h1','h6','down','fork'].includes(stage)){
   cue();boarded=true;liftGrace=Math.max(liftGrace,time+tuning.boarding+1.88+(touch.matches?.84:0));
  }
  const hidden=lifts.riding||can||aboard||sit;
  const boarding=stage==='h1'&&monster.position?.r==='floor:1h-1f';
  const distance=guidePath(boarding?'car':stage==='earbud'?'class':stage,hidden||!touch.matches&&(search||arrival>0));
  hud.wave(null);
  let button='',text=!hidden&&!search&&distance>=1?Math.ceil(distance)+' m':'';
  const desk=nearDesk();
  const tv=canSwitchOff();
  if(stage==='bag'&&found&&!search)label='도서관 창가 맨 끝 책상 찾기';
  if(stage==='phone'&&player.r==='base'&&!search)label='잔디광장 시계탑으로 이동';
  if(stage==='field'&&touch.matches)label=player.r==='base'?'운동장 한가운데로 이동':'뒷문으로 나가기';
  if(stage==='vending'&&player.r==='floor:6h-1f'&&!search)label='복도 안쪽 자판기 찾기';
  if(lifts.riding){label=lifts.level+'층';text='';}
  else if(arrival>0){label='엘리베이터에서 내리기';text='';}
  else if(sit){button='앉아서 시험 보기';text='';}
  else if(stage==='desk'&&gap(player,seat)<1.6){
   label='책상 쪽으로 돌아보기';
  }
  else if(canSlipAside(lift)){label='엘리베이터 오른쪽 가림막';button='엘리베이터 옆 틈에 숨기';text='';}
  else if(desk){button=stage==='class'?'문 닫고 숨기':'책상 밑에 숨기';text='';}
  else if(sealDoor&&!lift){button='뒤쪽 문 닫기';}
  else if(can){label=items[stage][0];button=items[stage][1];}
  else if(tv){button='TV 끄기';text='';}
  else if(lift){
   const prompt=lifts.action(lift,player,camera);text='';
   if(prompt.includes('호출')||prompt.endsWith('이동')||prompt==='닫힘 버튼 누르기'){
    button=prompt;label=lift.destination+'층 이동';
   }else label=prompt;
  }else if(d&&!autoDoor(d)){
   if(lockedDoor(d))button=d===hallDoor?'막힌 중앙문':frontDoors.includes(d)?'잠긴 출입문':'잠긴 쪽문';
   else button=d.goal?(d.t<.6?'':'문 닫기'):'문 열기';
   if(!d.goal)text='';
  }
  if(search&&!can&&dist<2.35){
   const angle=arc(towards(player,item)-player.yaw);
   label=Math.abs(angle)>.78?'주변을 둘러보기':stage==='book'?'책등을 가까이 살펴보기':
    stage==='vending'?(dist>1.45?'자판기에 가까이 다가가기':'파란 캔 아래 버튼 조준'):'아래를 살펴보기';
   if(stage==='bag'&&dist>1.88)label='창가 책상에 더 가까이 가기';
  }
  if(stage==='h1'&&!found&&barrier!=='gate'&&!lifts.riding){label='도서관 개찰구로 이동';text='';icon='door';}
  if(stage==='h1'&&lifts.rightOpen&&!aboard&&!lifts.riding&&!lift){
   label='오른쪽 빈 칸으로 들어가기';text='';
  }
  if(aboard&&touch.matches&&!lifts.riding&&!button&&arrival<=0){
   label=Math.cos(player.yaw+lift.yaw)>0?'뒤돌아 승강기 문 보기':'문 오른쪽 닫힘 버튼 터치';
  }
  if(!aboard&&!lifts.riding&&monster.danger&&!boarding&&!desk&&!button&&exhausted)text='숨 고르기';
  hud.goal(label,text,icon);hud.buttons(button,runToggle);
 }
 function revealFriend(){
  const t=elapsed,approach=ease(t/1.12)*(1-ease((t-2.65)/.86));
  const d=Math.max(.05,gap(look,corner)),step=(d-1.1)*approach-Math.max(0,1.84-d)*ease((t-2.65)/.86);
  const x=look.x+(corner.x-look.x)*step/d,z=look.z+(corner.z-look.z)*step/d;
  const turn=ease((t-4.33)/.84),rise=ease((t-1.8)/1.54);
  // The first stride clears the side of the bulletin board during the turn.
  // Hand control back looking down the open aisle.
  nav.advance(player,x+(-102.75-x)*turn-player.x,z+(-43.72-z)*turn-player.z,false);
  const face=towards(look,corner),along=towards(player,{x:-101.87,z:-47.34});
  player.yaw=look.yaw+arc(face-look.yaw)*ease(t/.78)+arc(along-face)*turn;
  const focus=Math.atan2(corner.y+.7+.66*rise-player.y-1.57,gap(player,corner));
  const drop=ease((t-3.42)/.53)*(1-ease((t-4.04)/.42));
  setPitch((look.pitch+(focus-look.pitch)*ease(t/.8)-.79*drop)*(1-turn)-.09*turn);
  bob=-.17*approach+.033*Math.sin(36*t)*drop;
  lens(walkFov-10*ease(t/2.53)+14*ease((t-3.14)/.58));
  if(!beat&&t>=1.4){beat++;sub('“와줬구나.”',1.72);audio.play('welcome',corner);}
  if(beat===1&&t>=2.7){beat++;audio.play('reveal',corner);voltage=.74;}
  if(beat===2&&t>=3.38){beat++;audio.play('scream');}
  if(beat===3&&t>=3.45){beat++;audio.play('throw');}
  if(t>=5.17){
   mode('walk');stageTo('escape');startEscape();save();
  }
 }
 function nearBush(){
  return hits<total&&player.r===bush.r&&Math.abs(player.y-bush.y)<.8&&gap(player,bush)<2.3;
 }
 function toggleBush(){
  if(cover){
   if(cover.t<.36||cover.leaving)return;
   cover.leaving=true;
   player.yaw=towards(player,aisle);setPitch(-.08);sub('');
  }else{
   cover={t:0,from:player.yaw,pitch:getPitch(),eye:null,leaving:false};
   runToggle=false;crouch(false);cue();sub('15초가 지나면 수풀을 뒤지러 올 거야.',3);notice('');release();
  }
 }
 function watchDoor(dt){
  // Keep the collision capsule on the aisle. Only the eye dips into the leaves.
  const c=cover;
  c.t=Math.min(.42,c.t+(c.leaving?-dt:dt));
  if(c.t<=0){cover=null;release();return;}
  const f=ease(c.t/.42),yaw=c.leaving?player.yaw:c.from,pitch=c.leaving?getPitch():c.pitch;
  c.eye={x:player.x+(bush.x-player.x)*f,z:player.z+(bush.z-player.z)*f,
   y:player.y+1.57+(bush.y-player.y-.56)*f,
   yaw:yaw+arc(towards(bush,aisle)-yaw)*f,pitch:pitch+(.005-pitch)*f};
 }
 function canStrike(){
  const winding=swing>=0&&swing<punch.contact;
  return hits<total&&player.r===board.r&&gap(player,board)<(winding?2.22:2.05)&&
   Math.abs(arc(towards(player,board)-player.yaw))<(winding?1.42:1.08);
 }
 function escapeStep(dt){
  if(cover)watchDoor(dt);
  const near=gap(player,board),ready=canStrike(),bushNear=nearBush();
  // Retreat cancels an unlanded swing without refunding its recovery time.
  if(time>=nextPunch||(!ready&&swing<punch.contact))swing=-1;
  if(swing>=0){
   const before=swing;swing+=dt;
   if(before<punch.contact){
    const f=Math.min(1,dt/Math.max(.015,.16-before));
    player.yaw+=arc(towards(player,board)-player.yaw)*f;
    setPitch(getPitch()+(Math.atan2(-.707+low*.61,near)-getPitch())*f);
    if(swing>=punch.contact){
     hits++;
     monster.hear(player);
     audio.play(hits===total?'plankBreak':'plankHit',undefined,hits,total);
     navigator.vibrate?.(hits===total?[65,32,96]:hits===total-1?62:42);
     if(hits===total){sub('');cue();}
    }
   }
  }
  const danger=monster.danger&&(gap(monster.position,player)<5.8||gap(player,bush)<10);
  let goal=objectives.escape[0],button='',target='plank';
  if(hits===total){goal='대강당 안으로 뛰어들기';target='escape';}
  else if(cover){
   goal=monster.checkingBush?'동그래가 수풀로 온다. 지금 나가야 해!':
    monster.leavingHall?'동그래가 멀어졌다. 지금이야!':'동그래가 문에서 멀어질 때까지 기다리기';
   if(!cover.leaving&&cover.t>=.36)button='수풀에서 나오기';
  }else{
   if(bushNear)button='수풀에 숨기';
   if(near<3.3&&!ready)goal='중앙문 손잡이의 판자 가까이 다가가기';
   if(ready)goal='대강당 중앙문이 막혔다';
   if(!hinted&&(near<4.6||gap(player,bush)<11)){
    hinted=true;cue();sub('수풀에 숨어 기다리자.',3.1);
   }
   // Once the chase ends, lead touch players back to the door as they exit cover.
   if(hinted&&(danger||bushNear&&!touch.matches)){
    goal='오른쪽 계단 앞 수풀에 숨기';target='bush';
   }
  }
  if(touch.matches){
   const fromBush=target==='plank'&&gap(player,bush)<gap(aisle,bush);
   guidePath(fromBush?'fromBush':target,!!cover||target==='bush'&&bushNear||target==='plank'&&ready);
  }
  hud.goal(goal,'',cover||bushNear?'pin':'door');
  hud.buttons(button,runToggle);
  hud.challenge(ready||hits===total&&swing>=0?'plank':null,hits/total,nextPunch-time);
 }
 // Only the central pair opens, once the plank clears both handles.
 function autoDoor(d){
  if(!d)return false;
  return d===glass&&['friend','escape','leave'].includes(stage)||
   d===hallDoor&&!lockedDoor(d)||d===street&&stage==='leave';
 }
 function setDoor(d,open){
  if(d&&!!d.goal!==open&&rig.toggle(d))door(d);
 }
 function hallWalk(){
  for(const d of [glass,hallDoor,street]){
   if(!autoDoor(d))continue;
   const [x,y,z]=d.center;
   const distance=Math.hypot(player.x-x,player.z-z);
   if(Math.abs(player.y-y)<.7&&distance<3.5)setDoor(d,true);
   else if(stage==='escape'&&d===glass&&d.goal&&distance>3.9&&monster.position&&
    Math.hypot(monster.position.x-x,monster.position.z-z)>4)setDoor(d,false);
  }
  const depth=(player.x-inside.x)*Math.sin(seat.yaw)-(player.z-inside.z)*Math.cos(seat.yaw);
  if(stage==='escape'&&hits===total&&player.r===inside.r&&inAuditorium(player)){
   // Let the runner clear the swing before the door slams shut.
   if(depth<-.25)return;
   hallClosing=!!hallDoor;
   monster.hide();barrier='';sealDoor=null;roaming=false;
   swing=-1;stageTo('desk');audio.ending('quiet');
   hud.danger(false);hud.challenge(null);cue();sub('');notice('');runToggle=false;pressure=0;
  }
  if(hallClosing){
   // A blocked leaf reverses. Let it clear the player before trying again.
   const [x,y,z]=hallDoor.center;
   if(hallDoor.goal&&depth>=-.25)rig.toggle(hallDoor);
   if(!hallDoor.goal&&hallDoor.t===0){
    hallClosing=false;shock=.31;
    audio.play('hallSlam',{x,y:y+1,z});
    save({...inside,yaw:towards(inside,table)});
   }
  }
  if(stage==='leave'&&route.offLanding(player)){
   hud.record(playTime,runAttempts,runDifficulty);
   route.clear();look={yaw:player.yaw,pitch:getPitch()};mode('farewell');
   audio.ending('listen');
   audio.play('farewellHey');sub('“야.”',1.18);
  }
 }
 function canSit(){
  return stage==='desk'&&player.r===seat.r&&gap(player,seat)<1.6&&
   Math.abs(arc(towards(player,table)-player.yaw))<1.32;
 }
 // Lean over the real sheet. Keep its width constant when the interactive
 // print replaces it, including when the viewport changes during the exam.
 function readDesk(amount){
  deskFocus=amount;
  const height=Math.max(.297/.86,.21/(.86*camera.aspect));
  const fov=2*Math.atan(height/(2*.434))*180/Math.PI;
  lens(walkFov+(fov-walkFov)*amount);
 }
 function sit(){
  const u=ease(elapsed/.94),down=ease((elapsed-.43)/.78);
  player.x=look.x+(seat.x-look.x)*u;player.z=look.z+(seat.z-look.z)*u;
  player.yaw=look.yaw+arc(seat.yaw-look.yaw)*u;
  bob=-.38*down;
  readDesk(ease((elapsed-.87)/.88));
  setPitch(look.pitch+(-.61-look.pitch)*u-.9*deskFocus);
  if(elapsed>1.75){mode('exam');exam.start(attempts);}
 }
 function grade(result){
  examDesk.print(result);
  if(result.pass){mode('daybreak');audio.ending('morning');return;}
  if(!result.marks[4])attempts++;
  blackout=result.answers[4]===2&&!result.marks[4];
  mode('failed');audio.play(blackout?'switch':'impact');
 }
 function daybreak(){
  const t=elapsed,stand=ease((t-4.28)/1.08),turn=ease((t-5.21)/1.65);
  scene.userData.nightGraduation=clamp(t/6);
  if(beat<8&&t>=.15+beat*.66){beat++;audio.play('switch');}
  if(beat===8&&t>=4.28){beat++;audio.play('chair');}
  if(beat===9&&t>=6.25){beat++;setDoor(hallDoor,true);}
  bob=-.38*(1-stand);
  player.yaw=seat.yaw+.48*Math.sin(1.31*t)*ease(t/1.3)*(1-stand)+arc(towards(seat,inside)-seat.yaw)*turn;
  readDesk(1-ease(t/.84));
  setPitch(-.61-.9*deskFocus+1.05*ease((t-.34)/1.1)-.53*ease((t-2.65)/2.05));
  if(t>7.21){stageTo('leave');mode('walk');stamina=1;fatigue=0;exhausted=false;}
 }
 function goodbye(){
  const t=elapsed,turn=ease((t-.63)/1.49),sky=ease((t-8.17)/2.18);
  const face=towards(player,wave);
  player.yaw=look.yaw+arc(face-look.yaw)*turn+arc(-2.515-face)*sky;
  setPitch(look.pitch+(-.077-look.pitch)*turn+.62*sky);
  lens(walkFov-(walkFov-38)*turn*(1-sky));
  monster.farewell(wave,player,t);
  if(!beat&&t>3.04){beat++;audio.play('farewell');sub('“다음 학기에 보자.”',2.42);}
  if(beat===1&&t>6.36){beat++;audio.ending('resume');setDoor(street,false);}
  if(beat===2&&t>11.12){beat++;audio.play('bell');}
  hud.graduation(ease((t-9.84)/1.18),ease((t-11.22)/1.02));
  if(t>=12.3){mode('result');hud.showResults();}
 }
 function finishRun(){
  monster.hide();audio.reset();audio.pause(true);resetWorld();lens(walkFov);
  Object.assign(player,gate);setPitch(.06);stage='';delete viewport.dataset.mission;
  scene.userData.nightGraduation=0;hud.clear();hud.collect(0,false);mode('title');
 }
 function speed(shift){return crouching?1.45:!exhausted&&(shift||runToggle)?5.4:2.8;}
 function update(dt,distance,shift,lift,d){
  elapsed+=dt;time+=dt;
  if(view!=='catch')deliver(dt);
  guideTime=Math.max(0,guideTime-dt);
  voltage=Math.max(0,voltage-dt*.79);
  alertTime=Math.max(0,alertTime-dt);
  const moving=distance>.0001,actual=distance/Math.max(dt,.001);
  const running=moving&&speed(shift)>3&&view==='walk'&&actual>2.85;
  if(noticeLeft>0&&(noticeLeft-=dt)<=0)notice('');
  if(subLeft>0&&(subLeft-=dt)<=0)sub('');
  if(cueLeft>0&&(cueLeft-=dt)<=0)cue();
  shock=Math.max(0,shock-dt*1.72);
  if(moving&&(following()||stage==='bag'&&!lookBack&&view==='walk')){
   const lane=gates.crossing(lastStep,player);
   if(lane&&stage==='bag'&&!lookBack){
    lookBack=1;audio.play('gateBeep',lane);
   }else if(lane&&monster.position&&Math.abs(lane.y-monster.position.y)<1.14){
    if(stage==='h1'||stage==='phone')outsideGate=true;
    blockAt(lane,'gate');
   }
  }
  if(view==='walk'&&!shelter)crossEntrance();
  Object.assign(lastStep,player);
  sealDoor=behindDoor();
  if(arrival>0)arrival-=dt;
  pending=pending.filter(c=>{
   if((c.wait-=dt)>0)return true;
   if(c.goal!==c.d.goal)return false;
   if(!c.sounded){audio.play(c.goal?'doorOpen':'doorClose',c.p);c.sounded=true;}
   if(!c.goal&&following()&&!(stage==='escape'&&c.d===glass)){
    if(c.d.t>.06)return true;
    if(between(c.d,monster.position,c.behind))blockAt(c.p,c.d);
   }
   return false;
  });
  if(running){
   const work=Math.min(dt,distance/5.4);
   stamina=clamp(stamina-work/(tuning.endurance+(fieldChase?4.5:0)));fatigue=clamp(fatigue+work/6);recovery=0;
   if(stamina<=.001){exhausted=true;runToggle=false;}
  }else{
   recovery+=dt;fatigue=clamp(fatigue-dt/3);
   if(recovery>tuning.delay)stamina=clamp(stamina+Math.min(dt,recovery-tuning.delay)/tuning.recharge);
   if(stamina>=.25)exhausted=false;
  }
  stride+=distance*(running?2.57:3.78);
  lower=clamp(lower+dt*(running?5:-2.86));
  pace+=(clamp(actual/2.8)-pace)*(1-Math.exp(-dt*16));
  low+=((crouching?1:0)-low)*(1-Math.exp(-dt*12));
  bob=(.013+.009*lower)*pace*Math.sin(stride);
  if(canTime>=0&&!reply&&time-canTime>=2.18&&(view==='walk'||view==='inspect')){
   reply++;if(view==='inspect')hand(true);
   chat('ㅋㅋㅋㅋㅋㅋ','귀엽지?');
  }
  if(view==='intro')intro(dt);
  else if(view==='texting'){
   if(!texts.length&&!textWait){hand(false);mode('walk');save();}
  }
  else if(view==='take')pickup();
  else if(view==='inspect'&&!textWait){
   if(canTime<0){hand(false);spotCan();}
   else if(reply){hand(false);hud.dropped(true);mode('vend');}
  }
  else if(view==='vend')soda();
  else if(view==='lastCall'){
   if(!beat&&elapsed>=2){beat++;send('드디어 왔구나');}
   if(elapsed>=4.59){
    hand(false);hud.dropped(true);mode('reveal');audio.play('hey');sub('“야… 괜찮아?”',1.32);
   }
  }else if(view==='fold'){
   if(!beat){beat++;audio.play('clockLine');sub('“야 나 바깥 시계탑으로 도망왔어.”',3);}
   player.yaw=look.yaw+arc(towards(player,stacksAmbush)-look.yaw)*ease((elapsed-2.45)/.68);
   if(elapsed>3.18){
    collecting='';setPitch(-.12);stageTo('hide');mode('walk');startLibraryChase();save();
   }
  }else if(view==='reveal')revealFriend();
  else if(view==='sit')sit();
  else if(view==='exam'){bob=-.38;readDesk(1);exam.update(dt);}
  else if(view==='failed'){
   bob=-.38;readDesk(1-ease(elapsed/.47));setPitch(-.08-1.43*deskFocus);
   if(blackout)hud.black(ease(elapsed/.1));
   if(elapsed>(blackout?1.3:.59)){
    hud.black(0);show(table);monster.catch();
   }
  }
  else if(view==='daybreak')daybreak();
  else if(view==='farewell')goodbye();
  else if(view==='title')return;
  else if(view==='catch'){
   if(stage==='desk')bob=-.38;
   if(!beat&&elapsed>=.72){beat++;navigator.vibrate?.([75,38,55]);}
   if(beat===1&&elapsed>=1.94){
    beat++;audio.play('devourScream');navigator.vibrate?.([125,53,95,32,245]);
   }
   hud.black(ease((elapsed-2.66)/.21));
   if(elapsed>=3.45){monster.hide();mode('caught');audio.reset();audio.pause(true);}
  }else if(view==='walk'){
   age+=dt;
   if(callTime>=0)elevatorCall(dt);
   if(shelter)hiding(dt);
   else{
    if(!lifts.riding)story(dt,moving);
    if(view==='walk'&&stage==='escape')escapeStep(dt);
    else if(view==='walk')guide(dt,lift,d);
   }
  }
  if(stage==='escape')escapeTime+=dt;
  const safe=view!=='walk'||!!shelter||lifts.riding||arrival>0||bookDelay>0||
   (stage==='field'||stage==='down'&&!found||stage==='escape'&&escapeTime<1.12+assist)||
   (stage==='h4'&&monster.position?.r==='floor:4h-1f'&&monster.mode==='stare');
  const watcher=shelter?{...player,x:shelter.slot.under.x,z:shelter.slot.under.z}:player;
  tuning.launch=stage==='h6'?[.9,1.45,2.24][settings.difficulty]:stage==='down'?[1.05,1.55,2.24][settings.difficulty]:stage==='h1'&&found?1.4:.5;
  monster.update(dt,watcher,{running,moving,safe,crouching,finalChase:stage==='escape',concealed:!!cover,
   boarding:Math.max(0,callDelay-1.9,liftGrace-time)});
  const chasing=monster.mode==='chase'&&!shelter&&!lifts.riding&&!barrier;
  const close=chasing?clamp((14-gap(player,monster.position))/13):0;
  pressure+=(close-pressure)*(1-Math.exp(-dt*5));
  scene.userData.nightPursuit=chasing?Object.assign(pursuit,monster.position,{close}):null;
  const bookTime=view==='fold'?Math.max(0,1.92-elapsed*1.72):
   view==='read'&&reading==='note'?1.92:view==='take'&&collecting==='book'?elapsed:0;
  scene.userData.nightLightTime=time;
  scene.userData.nightDip=Math.sin(Math.PI*voltage)*.61;
  if(view==='walk'){
   lens(walkFov+3.5*lower+1.9*pressure+shock*2.2);
   bob+=shock*.046*Math.sin(38*shock)-low*.61;
  }
  props.update({time,player,clues,tvOn,highlight:hintTime>=tuning.hint*2?stage:'',
   reach:collecting==='bag'&&view==='take'?elapsed:0,
   phoneReach:collecting==='phone'&&view==='take'?elapsed:0,
   handle:stage==='link'&&doorSound?time-doorSound:0,bookTime});
  rooms.glow(stage==='hide'&&!shelter&&view==='walk',time);
  examDesk.update(stage==='escape'||stage==='desk'||stage==='leave',
   view==='exam',view==='sit'?Math.sin(Math.PI*ease(elapsed/1.34)):view==='daybreak'?ease((elapsed-4.28)/.84):Number(stage==='leave'));
  field.update({dt,time,player,active:stage==='field'||stage==='vending',running,moving});
  const active=view==='reveal'?'reveal':stage==='friend'||stage==='escape'?stage:'';
  shrub.update(stage==='escape'&&view==='walk'&&hits<total,!!cover,time);
  finale.update({time,player,active,elapsed,running,stride,pace:swing>=0||cover||view==='catch'?0:pace,motion:true});
  const step=walkingBus?.stride??stride;
  viewport.classList.toggle('ng-still',!!shelter||!!cover||lifts.riding);
  hud.stamina(stamina,exhausted);hud.move(time,lower,stride,dt);
  const danger=monster.danger&&!barrier&&!lifts.riding&&!shelter;
  hud.danger(danger,alertTime>0&&danger,pressure);
  audio.update(dt,{player,stride:step,speed:walkingBus?.speed??actual,fatigue,threat:barrier&&monster.mode==='chase'?'search':monster.mode,enemy:monster.position,riding:lifts.riding,
   holdBreath:shelter&&!shelter.school&&!shelter.recess?shelter:null,
   tv:tvOn&&stage==='link'?officeTV:null,
   crying:stage==='friend'&&view==='walk'?corner:null,ringing:shelter?.ring&&!shelter.done?1-shelter.taps/shelter.required:0,
   finale:view==='reveal'&&elapsed>=2.7||stage==='escape'&&view==='walk',
   quiet:['catch','caught'].includes(view)||view==='reveal'&&elapsed<2.7});
 }
 // Compiling programs alone does not upload vertex buffers and textures.
 // Touch the busiest views offscreen before the first playable frame.
 function prepareViews(){
  // Limit only the offscreen warm-up. Distant buildings and their textures
  // can be uploaded when they actually enter the player's view.
  const view=new PerspectiveCamera(78,16/9,.05,scene.userData.lowPower?24:105),spots=route.targets;
  view.layers.mask=camera.layers.mask;
  const target=new WebGLRenderTarget(16,9,{colorSpace:SRGBColorSpace});
  const previous=renderer.getRenderTarget(),bake=renderer.shadowMap.needsUpdate;
  function draw(p,yaw=p.yaw){
   view.position.set(p.x,p.y+1.57,p.z);
   view.rotation.set(p.pitch||0,-yaw,0,'YXZ');
   renderer.render(scene,view);
  }
  try{
   renderer.setRenderTarget(target);
   renderer.shadowMap.needsUpdate=false;
   bus.prepare(renderer);
   draw(bus.update(0));
   bus.update(-1);
   draw(spots.start);
   // The first corridor mirror needs the separate reflection light rig.
   draw({x:72.8,y:spots.h1.y,z:-22},Math.PI/2);
   draw(spots.h3);
   draw(spots.phone,Math.PI/2);
   machine.prepare(()=>draw({...spots.vending,pitch:-.31}));
   finale.update({time:0,player,active:'friend'});
   draw(spots.lift8,Math.PI);
  }finally{
   bus.update(-1);finale.update({time:0,player,active:''});
   renderer.setRenderTarget(previous);renderer.shadowMap.needsUpdate=bake;
   target.dispose();
  }
 }
 // The first-person animations use large 10 x 5 sheets. Halve both axes
 // together to preserve frame boundaries, and restore the source on PC.
 const sheets=new Map();
 function uploadSheet(map){
  if(!map.image)return;
  const full=sheets.get(map)||map.image;
  if(full.width*full.height>2e6){
   sheets.set(map,full);
   const reduced=map.image!==full;
   if(reduced!==scene.userData.lowPower){
    let image=full;
    if(scene.userData.lowPower){
     const canvas=document.createElement('canvas');
     canvas.width=full.width/2;canvas.height=full.height/2;
     const ctx=canvas.getContext('2d',{willReadFrequently:true});
     if(ctx){ctx.drawImage(full,0,0,canvas.width,canvas.height);image=staticPixels(ctx);}
    }
    map.dispose();map.image=image;map.needsUpdate=true;
   }
  }
  renderer.initTexture(map);
 }
 return {
  setQuality(){for(const map of sheets.keys())uploadSheet(map);},
  async start(title){
   mode('loading');
   lifts.setNight({allow:id=>stage==='h1'&&id==='h1-1'||stage==='h6'&&id==='h4-1'||
    stage==='down'&&id==='h4-6'||stage==='fork'&&id==='h6-main',event:liftEvent,tuning,
    occupant:()=>monster.position,double:monster.double});
   if(!title)audio.start();
   await monster.load();
   if(ended)return;
   props.television(renderer,monster.double());
   const face=monster.reflection(renderer,0),portrait=()=>face;
   inventory=createCollection({scene,camera,mount:hud.bagMount,portrait});
   hud.thumbs(inventory.thumbnail);
   machine=createVending({scene,model,camera,portrait,click:()=>audio.play('button')});
   // Start decoding the final hand sequences while the bag previews render.
   finale.update({time:0,player,active:'friend'});
   finale.update({time:0,player,active:''});
   await inventory.prepare();
   if(ended)return;
   // Upload the first-person frames before input starts. Yield between
   // atlases so that the loading indicator can keep painting.
   for(const map of new Set([...props.frames,...inventory.frames,...finale.frames])){
    uploadSheet(map);
    await new Promise(resolve=>setTimeout(resolve,0));
    if(ended)return;
   }
   // A direct launch compiles the whole scene before uploading the views.
   // In an already open viewer the campus programs are resident.
   if(viewport.dataset.state==='ready')prepareViews();
   if(title){mode('title');setPitch(.06);}
   else reset();
  },
  prepareViews,
  get locked(){return paused||view!=='walk'||!!shelter||!!cover||lifts.riding;},
  get lookLocked(){return this.locked&&!(lifts.canLook&&!paused&&view==='walk');},
  get frozen(){return paused||['loading','title','phone','read','caught','result'].includes(view);},
  clock(dt){
   if(paused||['title','loading','caught','result'].includes(view))return;
   if(view!=='farewell')playTime+=dt;
   if(view==='intro'&&!atGate)return;
   phoneTime+=dt;hud.clock(phoneTime);
  },
  lean(){
   if(view==='catch'){
    const grip=ease((elapsed-.64)/.1)*(1-ease((elapsed-.74)/.46));
    const shake=grip+ease((elapsed-1.91)/.54)*(1-ease((elapsed-2.49)/.22));
    camera.rotateZ(.036*shake*Math.sin(elapsed*48));
    camera.rotateX(.027*shake*Math.sin(elapsed*71));
   }
   if(deskFocus){
    camera.position.x+=.614*Math.sin(seat.yaw)*deskFocus;
    camera.position.z-=.614*Math.cos(seat.yaw)*deskFocus;
   }
   if(view==='take'){
    props.lean(camera,collecting,elapsed);
    if(collecting==='club'||collecting==='earbud'){
     const item=at[collecting],small=collecting==='earbud';
     const t=elapsed+(small?.53:.29);
     const lean=ease((t-.42)/.68)-ease((t-1.22)/.84);
     camera.position.lerp({x:item.x,y:item.y+item.aim,z:item.z},(small?.32:.39)*lean);
     camera.rotateX(.28*ease((t-1)/.86)*(1-ease((elapsed-1.84)/.85)));
    }
   }
   if(view==='vend')machine.lean(elapsed);
   plank.update({active:stage==='friend'||stage==='escape',hits,total,swing:view==='walk'?swing:-1,time});
   // Resolve illustrated grips after the current frame's camera movement.
   inventory?.update({time,clues,stage,player,pickup:view==='take'?collecting:'',elapsed});
   machine?.update({time,elapsed:view==='vend'?elapsed:0,used:clues===6,
    active:stage==='vending',reflected:view==='vend'&&elapsed>=reflectionAt});
  },
  get bob(){return bob;},get eye(){return cover?.eye??shelter?.eye;},
  get preparingEscape(){return !paused&&view==='reveal'&&elapsed>=2.7;},
  settings,notice,
  deskBlocks(x,z){return (stage==='desk'||stage==='leave')&&Math.hypot(x-table.x,z-table.z)<.55;},
  pause(){if(view!=='title'&&view!=='caught')pause(true);},
  speed,key,keyUp,update,interact:use,door(d){monster.hear(player);door(d);},blocked(){notice('문에서 한 걸음 물러나자.');},
  dispose(){
   ended=true;lifts.setNight(null);
   viewport.classList.remove('ng-still');
   for(const part of [bus,field,studyDoor,rooms,inventory,machine,plank,shrub,finale,monster,route,props,examDesk,exam,audio,hud])part?.dispose();
   delete scene.userData.nightGraduation;
   delete viewport.dataset.mission;
   delete scene.userData.nightLightTime;
   delete scene.userData.nightDip;
   delete scene.userData.nightPursuit;
  }
 };
}
