import {applyH4RampWalkV42} from './photo-h45-v42.mjs';
import {withHall8ExteriorStairs} from './hall8-exterior-stairs-v41.mjs';
import {registerCampusEntries} from './campus-entries-v48.mjs';
import {fitSurveyWalk} from './survey-fit-v49.mjs';
import {registerExteriorReviewStarts} from './outdoor-review-starts-v41.mjs';
import {restoreHall6RearWalk} from './hall6-rear-v40.mjs';
import {restorePlazaWalk} from './hq4-plaza-v40.mjs';
import {libraryApproach} from './exterior-plaza-v54.mjs';
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import {createReviewWalk} from './walk-navigation.js';
import {streetWalk} from './street-walk.mjs';
import {extendWorldWalk} from './walk-world.js';
import {createFlightCollision} from './flight-collision.mjs';
import {createDoorRig} from './doors.js';
import {createLifts} from './lifts-v59.mjs';
import {createWalkAudio} from './walk-audio.mjs';
import {createNightGame} from './night-game.mjs';
import {createLibraryGates} from './library-gates-v64.mjs';
import {entrances,registerLobbies} from './lobby-walk.mjs';
import {registerHall4Doors} from './h4-entry-v55.mjs';
import {registerH6Entrance} from './h6-entry-v57.mjs';
import {fitH6LobbyWalk} from './h6-lobby-v57.mjs';
import {fitH4Walk} from './h4-furniture-v55.mjs';
import {fitH1LobbyWalk} from './h1-lobby-v56.mjs';
import {fitH1EntranceWalk,h1Approach} from './h1-entrance-v56.mjs';
import {fitH8StairWalk} from './h8-stair-v56.mjs';
import {fitH8AtmWalk} from './h8-atm-v57.mjs';
import {fitAuditorium,walkAuditorium,inAuditorium} from './h8-auditorium.mjs';
import {walkCuPier} from './h8-pier-v59.mjs';
import {fitWashrooms,registerWashrooms} from './washroom-fit-v60.mjs';
import {isIOS} from './ios-compat.js';

// The geometry export and the live door rig must use the very same thresholds.
export function registeredWalkData(bytes,sharedEntry=true){
 const a=new Uint8Array(bytes),buf=a[0]===31&&a[1]===139?gunzipSync(a):a;
 const data=restoreHall6RearWalk(restorePlazaWalk(JSON.parse(new TextDecoder().decode(buf))));
 applyH4RampWalkV42(data);
 registerCampusEntries(data);
 fitSurveyWalk(data,sharedEntry);
 registerExteriorReviewStarts(data);
 return data;
}

// The renderer and the walk loop publish state on the same element every frame.
export function setViewData(view,key,value){
 const next=String(value);
 if(view.dataset[key]!==next)view.dataset[key]=next;
}
export function setupWalkControls({viewport,canvasHost,camera,setControls,changed,requestFrame,setLayout,getStage,getFlightBox,enterOrbit,doorMoved,pushBall,donggrae,hasAvatarGraphics,structure=false,scene,getRenderer,setNight}){
 const el=id=>document.getElementById(id),button=el('toggleWalk'),select=el('reviewStart'),pad=el('walkPad'),tip=el('walkStatus'),doorBtn=el('doorAction'),
       thumb=el('walkThumb'),flightControls=el('flightControls'),flyButton=el('toggleFlight');
 const menu=el('walkSelect'),starts=[...menu.querySelectorAll('[data-start]')];
 const walkLabel=structure?'실내외 걷기':'동그래로 걷기';
 const walkControls=walkLabel+'. WASD나 방향키로 이동, 스페이스를 누르면 상승, 떼면 하강, 바닥에 닿으면 걷기, Shift 빠르게 하강, E 문 열기, 드래그로 둘러보기, Esc 걷기 종료.';
 const floorLabel=id=>{const m=String(id||'').match(/(?:floor:)?(?:(1h|3h|4h|6h|8h|lib(?:rary)?)-(\d+)f|inside8f(\d+))$/i);if(!m)return null;return (m[3]?'8호관':m[1].startsWith('lib')?'도서관':m[1][0]+'호관')+' '+(m[3]||m[2])+'층';};
 const keys=new Map([['w','go'],['arrowup','go'],['s','back'],['arrowdown','back'],['a','left'],['arrowleft','left'],['d','right'],['arrowright','right']]);
 let mode=false, loading=null, nav=null, state=null, pitch=0, drag=null, running=false, looking=false, stamp=0, selected=starts[0].dataset.start, entering=false,rig=null,nearDoor=null,doorClock=0,doorFrame=0;
 let flight=null,collision=null,stick=null,avatar=false,avatarMoving=false,avatarAngle=0;
 const playerEye=camera.position.clone();
 const held=new Map();
 let lifts=null,nearLift=null,gates=null;
 let night=null,prior=null,worldModel,sprint=false;
 const walkAudio=createWalkAudio();
 function unlockWalkAudio(e){if(mode&&!night&&!prior&&!e.repeat)walkAudio.unlock();}
 for(const event of ['keydown','pointerdown','pointerup'])window.addEventListener(event,unlockWalkAudio,true);
 let mouseLook=false,requestingLook=false,resumeLook=false;
 let useUntil=0,eyeOffset=0,startStep=0,boomDist=null,boomStamp=0,boomSettling=false;
 const gateEl=el('landscapeGate'),gateBtn=el('enterLandscape'),gateSkip=el('skipLandscape'),
       gateTitle=el('landscapeTitle'),gateDesc=el('landscapeDesc');
 const portraitMedia=matchMedia('(orientation:portrait)');
 let landscapeDismissed=false,rotatePrompted=false;
 const canFullscreen=document.fullscreenEnabled!==false&&typeof document.documentElement.requestFullscreen==='function'||
   document.webkitFullscreenEnabled!==false&&typeof document.documentElement.webkitRequestFullscreen==='function';
 const canLockOrientation=typeof screen?.orientation?.lock==='function';
 const isPortrait=()=>window.innerHeight>window.innerWidth||portraitMedia.matches;
 async function enterLandscapeFullscreen(){
  if(!touchView.matches||structure)return false;
  const docEl=document.documentElement;
  let entered=false;
  try{
   if(!document.fullscreenElement&&!document.webkitFullscreenElement){
    if(typeof docEl.requestFullscreen==='function'){
     await docEl.requestFullscreen({navigationUI:'hide'}).catch(()=>docEl.requestFullscreen());
     entered=true;
    }else if(typeof docEl.webkitRequestFullscreen==='function'){
     docEl.webkitRequestFullscreen();
     entered=true;
    }
   }else entered=true;
  }catch{}
  try{
   if(canLockOrientation){
    await screen.orientation.lock('landscape');
   }
  }catch{}
  return !isPortrait();
 }
 function exitLandscapeFullscreen(){
  try{screen?.orientation?.unlock?.();}catch{}
  try{
   if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
   else if(document.webkitFullscreenElement)document.webkitExitFullscreen?.();
  }catch{}
 }
 function syncLandscapeGate(){
  if(!gateEl)return;
  const activePlay=!structure&&touchView.matches&&(mode||!!night||!!prior);
  if(!isPortrait())rotatePrompted=false;
  if(!activePlay||!isPortrait()||landscapeDismissed){gateEl.hidden=true;return;}
  const manual=!canFullscreen&&!canLockOrientation;
  if(gateBtn)gateBtn.hidden=manual;
  if(manual){
   if(gateTitle)gateTitle.textContent='휴대폰을 가로로 돌려 주세요';
   if(gateDesc)gateDesc.textContent='화면이 돌아가지 않으면 회전 잠금을 해제해 주세요. 세로로도 플레이할 수 있어요.';
  }else if(rotatePrompted){
   if(gateTitle)gateTitle.textContent='화면을 가로로 전환해 주세요';
   if(gateDesc)gateDesc.textContent='자동 가로 전환이 되지 않으면 휴대폰을 직접 가로로 돌려 주세요. (화면 회전 잠금이 켜져 있다면 해제해 주세요)';
  }else{
   if(gateTitle)gateTitle.textContent='가로 전체화면으로 플레이';
   if(gateDesc)gateDesc.textContent='화면을 가로로 전환해 주세요. 왼쪽 조이스틱과 오른쪽 시점으로 양손 조작하면 훨씬 편해요.';
  }
  gateEl.hidden=false;
 }
 gateBtn?.addEventListener('click',async()=>{
  const pending=enterLandscapeFullscreen();
  rotatePrompted=true;
  syncLandscapeGate();
  await pending;
  syncLandscapeGate();
 });
 gateSkip?.addEventListener('click',()=>{
  landscapeDismissed=true;
  if(gateEl)gateEl.hidden=true;
  getStage()?.focus({preventScroll:true});
 });
 window.addEventListener('resize',syncLandscapeGate);
 window.addEventListener('orientationchange',syncLandscapeGate);
 portraitMedia.addEventListener?.('change',syncLandscapeGate);
 const liftDoors=el('liftDoors');
 const vector={go:[1,0],back:[-1,0],left:[0,-1],right:[0,1]};
 const walkSpeed=6,flySpeed=12,verticalSpeed=7;
 const clip=(v,a,b)=>Math.min(b,Math.max(a,v));
 const valid=k=>nav?.starts[k];
 const updateURL=(active,key)=>{
  if(night||prior)return;
  const u=new URL(location.href);
  if(active){u.searchParams.set('mode','walk');u.searchParams.set('start',key);}
  else {u.searchParams.set('mode','orbit');u.searchParams.delete('start');}
  u.searchParams.delete('avatar');
  try{history.replaceState(null,'',u);}catch{}
 };
 let sampleExterior,street;
 const touchView=matchMedia('(pointer:coarse)');
 async function load(lobbies){
  if(nav)return nav;
  if(!loading)loading=(async()=>{
   const resp=await fetch(new URL('./walk.bin?v=unified-v36',location.href));
   if(!resp.ok)throw Error('walk geometry unavailable');
   const data=registeredWalkData(await resp.arrayBuffer(),structure);
   registerLobbies(data,structure?lobbies:Object.values(entrances));
   if(!structure){
    const fieldSample=registerHall4Doors(data);
    const h6Sample=registerH6Entrance(data);
    sampleExterior??=(s,x,z)=>h1Approach(s,x,z)??fieldSample(s,x,z)??h6Sample(s,x,z)??libraryApproach(s,x,z);
    fitH1EntranceWalk(data);
    fitH4Walk(data);
    fitH1LobbyWalk(data);
    fitH8StairWalk(data);
    fitH8AtmWalk(data);
    walkCuPier(data);
    walkAuditorium(data);
    fitH6LobbyWalk(data);
    registerWashrooms(data);
   }
   viewport.dataset.h4PhotoWalk=String(!!data.base?.h4EntranceSlopeV42);
   rig=createDoorRig(data.doors??data.world?.doors??[],nodes=>{doorMoved?.(nodes);changed();},
    door=>walkAudio.play(door.leaves[0].slide?'open':'door'));
   const ground=withHall8ExteriorStairs(createReviewWalk(data,()=>night||prior?null:street));
   const world=extendWorldWalk({...ground,sample(s,x,z,spawn){
    const h=sampleExterior?.(s,x,z);
    // The stadium ramp rises through the last stretch of the sidewalk.
    // Keep traffic and fence vetoes, then follow the higher tread.
    if(street&&!night&&!prior&&s.r==='base'&&Number.isFinite(h)){
     const ramp=street.height(x,z,s.y+.31,'deck');
     if(ramp!==null&&ramp>h)return ramp;
    }
    return h===undefined?ground.sample(s,x,z,spawn):h;
   }},data,{leafBlocked:(from,to)=>rig.blocks(from,to)});
   for(const d of rig.list()){const at=world.starts['entry-'+d.id];if(at)at.name=d.label+' · 문 밖';}
   return world;
  })().catch(error=>{loading=null;throw error;});
  return nav=await loading;
 }
 let cameraFloor=0;
 const boomFrom=camera.position.clone(),boomTo=camera.position.clone();
 const boomMax=2.76,boomPivotH=1.28,boomThirdMin=.42;
 function viewDir(yaw,p){
  const raised=avatar&&touchView.matches;
  const vp=clip(p-(raised?.14:.07),-1.10,.99);
  const cv=Math.cos(vp),sv=Math.sin(vp),f=Math.sin(yaw),z=-Math.cos(yaw);
  return [f*cv,sv,z*cv,cv,f,z];
 }
 function probeBoom(yaw,p,keepFloor=false){
  const [dx,dy,dz,cv,f,z]=viewDir(yaw,p);
  const feet=state.y+stepOffset,pivotY=feet+boomPivotH;
  if(flight){
   const end={...state};
   collision(end,state.x-dx*boomMax,state.y-dy*boomMax,state.z-dz*boomMax,rig,false);
   return Math.hypot(end.x-state.x,end.y-state.y,end.z-state.z);
  }
  // Sweep along the exact line behind Donggrae (stop if nav slides off-axis around a corner).
  const horizMax=Math.max(.01,boomMax*cv),step=horizMax/24;
  const eye={...state};let hDist=0,floorY=state.y;
  for(let i=0;i<24;i++){
   const next=hDist+step;
   if(!nav.advance(eye,-f*step,-z*step,false))break;
   if(Math.hypot(eye.x-(state.x-f*next),eye.z-(state.z-z*next))>.045)break;
   floorY=eye.y;
   hDist=next;
  }
  if(keepFloor)cameraFloor=floorY;
  let d=cv>.05?Math.min(boomMax,hDist/cv):boomMax;
  // Keep the lens cleanly above the ground/stairs when pitching upward.
  if(dy>.01){
   const minY=Math.max(feet,floorY)+.38;
   d=Math.min(d,Math.max(0,(pivotY-minY)/dy));
  }
  // Raycast 3D obstacles (walls, pillars, trees, benches, awnings, ceilings) along the exact boom ray.
  if(d>.05&&collision?.rayDistance){
   boomFrom.set(state.x,pivotY,state.z);
   boomTo.set(state.x-dx*d,pivotY-dy*d,state.z-dz*d);
   const full=boomFrom.distanceTo(boomTo);
   if(full>.05){
    const hit=collision.rayDistance(boomFrom,boomTo);
    if(hit<full)d*=Math.max(0,(hit-.28)/full);
   }
  }
  // Ease inside indoor lintels/ceilings along the exact boom ray.
  if(d>.05&&collision?.cameraHeight&&dy<-.01){
   const cx=state.x-dx*d,cz=state.z-dz*d,cy=pivotY-dy*d;
   const maxY=collision.cameraHeight(cx,cz,floorY,Math.max(1.08,cy-floorY));
   if(maxY<cy)d=Math.min(d,Math.max(0,(pivotY-maxY)/(-dy)));
  }
  return d;
 }
 function aim(moving=avatarMoving,checkDoor=true){
  looking=false;
  if(gates?.approach(state)&&!night&&!doorFrame)doorFrame=requestAnimationFrame(animateDoor);
  const h=state.y+stepOffset+1.57+(night?night.bob+eyeOffset:0), c=Math.cos(pitch),f=Math.sin(state.yaw),z=-Math.cos(state.yaw);
  const avatarCam=avatar&&!lifts?.riding;
  const targetD=avatarCam?probeBoom(state.yaw,pitch,true):0;
  let d=targetD;
  if(avatarCam){
   const now=performance.now(),bdt=boomStamp?Math.min(.1,Math.max(0,(now-boomStamp)*.001)):.016;
   boomStamp=now;
   if(boomDist===null||targetD<=boomDist){boomDist=targetD;boomSettling=false;}
   else{
    boomDist+=(targetD-boomDist)*(1-Math.exp(-bdt*10));
    if(targetD-boomDist<.008){boomDist=targetD;boomSettling=false;}
    else{boomSettling=true;startLoop();}
   }
   d=boomDist;
  }else{boomDist=null;boomStamp=0;boomSettling=false;}
  const third=avatarCam&&d>=boomThirdMin;
  const eye=night?.eye;
  if(eye){
   const c=Math.cos(eye.pitch);
   camera.position.set(eye.x,eye.y,eye.z);
   camera.lookAt(eye.x+c*Math.sin(eye.yaw),eye.y+Math.sin(eye.pitch),eye.z-c*Math.cos(eye.yaw));
  }else if(avatarCam){
   const [dx,dy,dz]=viewDir(state.yaw,pitch);
   const feet=state.y+stepOffset,pivotY=feet+boomPivotH;
   const x=state.x-dx*d,zCam=state.z-dz*d;
   let y=pivotY-dy*d;
   if(!flight&&collision?.cameraHeight){
    const floor=Math.max(feet,cameraFloor);
    y=Math.max(y,floor+.38);
    y=collision.cameraHeight(x,zCam,cameraFloor,Math.max(1.08,y-cameraFloor));
   }
   camera.position.set(x,y,zCam);
   // Keep viewing direction strictly invariant to boom distance so wall contact never shifts the angle.
   camera.lookAt(x+dx,y+dy,zCam+dz);
  }else{
   camera.position.set(state.x,h,state.z);camera.lookAt(state.x+f*c,h+Math.sin(pitch),state.z+z*c);
  }
  night?.lean();
  // A third-person camera can sit across a doorway from the player.
  camera.userData.walkEye=third?playerEye.set(state.x,h,state.z):null;
  const pose=flight?'jump':moving?'walk':'idle';
  if(avatar)donggrae.show(state,avatarAngle,pose,third);
  setViewData(viewport,'avatarVisible',third);
  setViewData(viewport,'avatarPose',avatar?pose:'');
  setViewData(viewport,'avatarBoom',+d.toFixed(3));
  setViewData(viewport,'walkPosition',state.x.toFixed(3)+','+state.y.toFixed(3)+','+state.z.toFixed(3));
  setViewData(viewport,'walkYaw',state.yaw.toFixed(4));
  setViewData(viewport,'walkZone',flight?'flight':state.floor||state.zone||state.r||'outside');
  const zone=state.floor||state.zone||(typeof state.r==='string'&&!['base','route'].includes(state.r)?state.r:null);
  const sharedLobby=structure&&zone==='floor:lib-1f'&&state.x>=36.83&&state.x<=43.63&&state.z>=-14.84&&state.z<=-10.95;
  const indoor=zone?.startsWith('floor:')&&(structure||zone.endsWith('-lobby')||zone.startsWith('floor:wc-'))&&nav.starts['floor-review-'+zone.slice(6)];
  const adjusted=!structure&&zone==='floor:inside8f1'&&inAuditorium(state)?'8호관 1층 · 대강당':sharedLobby?'1호관·도서관 1층 공용 로비':indoor?indoor.name.replace(' · 층별 검토',''):floorLabel(zone);
  if(checkDoor)refreshDoor();
  const level=lifts?.level??(nearLift&&lifts.inside(nearLift,state)?nearLift.level:null);
  const placeName=adjusted||(!structure&&!/^floor-review-\dh-lobby$/.test(selected)&&nav.starts[selected]?.name)||'캠퍼스 외부';
  const place=flight?(avatar?'동그래 자유 비행':'캠퍼스 자유 비행'):level?level+'층':placeName+(avatar?' · 동그래':' · 1인칭');
  if(el('place').textContent!==place)el('place').textContent=place;
  changed();
 }
 function setAvatar(on){
  avatar=on;
  viewport.dataset.walkView=avatar?'avatar':'first';
  if(!on){avatarMoving=false;donggrae.hide();}
 }
 let hideTip;
 function activeTip(text){
  clearTimeout(hideTip);
  tip.textContent=text;tip.hidden=!text;
  if(text)hideTip=setTimeout(()=>{tip.hidden=true;},2600);
 }
 function refreshDoor(){
  nearLift=mode&&state&&lifts?lifts.near(state,flight):null;
  setViewData(viewport,'lift',nearLift?.id||'');
  setViewData(viewport,'liftOpen',nearLift?nearLift.t.toFixed(2):'');
  liftDoors.toggleAttribute('hidden',!!night||!nearLift||lifts.riding||!lifts.inside(nearLift,state)||!!flight);
  doorBtn.toggleAttribute('disabled',!!lifts?.riding);
  flyButton.toggleAttribute('disabled',!!lifts?.riding);
  nearDoor=!nearLift&&mode&&state&&rig?rig.nearest(state,pitch,collision.blockedLine):null;
  if(nearLift){
   const action=lifts.action(nearLift,state);
   setViewData(viewport,'walkDoor','lift-'+nearLift.id);doorBtn.hidden=false;
   if(doorBtn.textContent!==action)doorBtn.textContent=action;
   if(doorBtn.title!==action+' (E)'){doorBtn.title=action+' (E)';doorBtn.setAttribute('aria-label',doorBtn.title);}
   return;
  }
  const id=nearDoor?.id||'';
  setViewData(viewport,'walkDoor',id);doorBtn.toggleAttribute('hidden',!nearDoor);
  if(!nearDoor)return;
  const action=nearDoor.goal?'문 닫기':'문 열기',label=nearDoor.label+' · '+action+' (E)';
  if(doorBtn.textContent!==action)doorBtn.textContent=action;
  if(doorBtn.title!==label){doorBtn.setAttribute('aria-label',label);doorBtn.title=label;}
 }
 function publishDoors(){
  const ds=rig?.list()||[];
  viewport.dataset.doorsReady=String(ds.filter(d=>d.enabled).length);
  viewport.dataset.doorIds=ds.filter(d=>d.enabled).map(d=>d.id).join(',');
  viewport.dataset.openDoors=ds.filter(d=>d.t>=.999).map(d=>d.id).join(',');
  viewport.dataset.doorState=ds.map(d=>d.id+':'+d.t.toFixed(2)).join(',');
 }
 function animateDoor(now){
  doorFrame=0;if(!rig)return;
  if(night){doorClock=0;return;}
  const dt=doorClock?Math.min(.10,Math.max(0,(now-doorClock)*.001)):1/60;doorClock=now;
  const r=rig.tick(dt,mode?state:null);
  const gate=gates?.step(dt);
  if(gate?.changed)changed();
  const car=lifts?.step(dt,mode?state:null);
  if(car?.arrived){
   avatarAngle=-state.yaw;pitch=-.08;aim();
  }else if(car?.travel){
   aim(false);
  }else if(car?.changed){refreshDoor();changed();}
  if(r.changed||r.obstructed){refreshDoor();publishDoors();}
  if(r.obstructed)activeTip('문이 닿는 자리야. 한 걸음 물러나서 다시 해봐.');
  if(r.active||car?.active||gate?.active)doorFrame=requestAnimationFrame(animateDoor);
  else doorClock=0;

 }
 function interact(command){
  useUntil=0;
  refreshDoor();
  if(night&&nearLift&&lifts.inside(nearLift,state)){
   // Direct taps already passed the button's hit test. For E, the HUD
   // action and pointer lock, test the crosshair against that same mesh.
   if(!command&&lifts.targeted(nearLift,state,camera))command='close';
   if(command!=='close')return;
  }
  if(night&&night.interact(nearLift,nearDoor,command)){
   // An early press while approaching may open the next reachable door.
   // Never buffer a close, pickup, elevator ride or menu action.
   if(!command&&!night.locked&&!nearDoor&&!nearLift&&(held.size||stick))useUntil=performance.now()+155;
   return;
  }
  if(nearLift){
   const action=lifts.use(nearLift,state,command);
   if(!action)return;
   if(action==='문턱'){activeTip('문에서 한 걸음 떨어진 뒤 닫아줘.');return;}
   if(action==='이동'){
    clear();if(night)startLoop();flight=null;flightUi();boomDist=null;camera.far=380;camera.updateProjectionMatrix();
    pitch=nearLift.glass?-.20:-.08;avatarAngle=-state.yaw;aim();
   }
   refreshDoor();
   if(!doorFrame)doorFrame=requestAnimationFrame(animateDoor);
   return;
  }
  if(night&&nearDoor?.goal&&nearDoor.t<.6)return;
  if(!mode||!nearDoor||!rig.toggle(nearDoor))return;
  night?.door(nearDoor);
  refreshDoor();
  if(!doorFrame){doorClock=0;doorFrame=requestAnimationFrame(animateDoor);}
 }
 doorBtn.addEventListener('click',()=>{interact();getStage()?.focus({preventScroll:true});});
 for(const button of liftDoors.querySelectorAll('button'))button.addEventListener('click',()=>{
  if(nearLift&&!liftDoors.hidden)interact(button.dataset.liftKey);
  getStage()?.focus({preventScroll:true});
 });

 function directions(){
  let f=stick?.f||0,d=stick?.d||0,u=0;
  for(const k of new Set(held.values())){
   if(k==='up')u++;else if(k==='down')u--;else{f+=vector[k][0];d+=vector[k][1];}
  }
  const norm=Math.max(1,Math.hypot(f,d));return [f/norm,d/norm,u];
 }
 // Smooth the eye only. The navigation capsule stays on the actual tread.
 let stepOffset=0,stepVelocity=0;
 function settleSteps(dt){
  if(!stepOffset&&!stepVelocity)return false;
  const rate=16,k=stepVelocity+rate*stepOffset,e=Math.exp(-rate*dt);
  stepOffset=(stepOffset+k*dt)*e;
  stepVelocity=(stepVelocity-rate*k*dt)*e;
  if(Math.abs(stepOffset)<.001&&Math.abs(stepVelocity)<.015)stepOffset=stepVelocity=0;
  return true;
 }
 function advanceWalk(f,d,ds){
  if(lifts?.riding)return false;
  const sn=Math.sin(state.yaw),cs=Math.cos(state.yaw);
  const {x,y,z}=state,dz=(-cs*f+sn*d)*ds;
  let dx=(sn*f+cs*d)*ds;
  // Guide nearly straight approaches through the narrow classroom jamb.
  if(night&&state.r==='floor:3h-1f'&&Math.abs(z+78.48)<1.22&&
    Math.abs(x+25.32)<.66&&Math.abs(dz)>Math.abs(dx)&&(z+78.48)*dz<0){
   dx=clip(-25.32-x,-ds*.87,ds*.87);
  }
  if(night?.deskBlocks(x+dx,z+dz))return false;
  const moved=nav.advance(state,dx,dz);
  if(moved&&!night&&state.y!==y){
   if(Math.abs(state.y-y)>.42)stepOffset=stepVelocity=0;
   else stepOffset=clip(stepOffset+y-state.y,-.55,.55);
  }
  if(moved&&!night&&Math.abs(state.x-x)+Math.abs(state.z-z)>.0005)walkAudio.step(state,state.y-y);
  if(moved)pushBall?.(state,state.x-x,state.z-z);
  return moved;
 }
 function advanceFlight(f,d,u,dt){
  const sn=Math.sin(state.yaw),cs=Math.cos(state.yaw),b=flight.bounds;
  const x=clip(state.x+(sn*f+cs*d)*flySpeed*dt,b.minX,b.maxX),
        z=clip(state.z+(-cs*f+sn*d)*flySpeed*dt,b.minZ,b.maxZ),
        y=clip(state.y+u*verticalSpeed*dt,b.bottom,b.top);
  if(x===state.x&&y===state.y&&z===state.z)return false;
  return collision(state,x,y,z,rig);
 }
 function tap(k,ds=.18){
  if(!mode||!state||night?.locked)return;
  const [f,d]=vector[k];
  if(flight?advanceFlight(f,d,0,ds/flySpeed):advanceWalk(f,d,ds))aim();
  if(stepOffset)startLoop();
 }
 function loop(t){
  if(!mode||(!night&&!held.size&&!stick&&(!flight||flight.resting)&&!stepOffset&&!stepVelocity&&!boomSettling)){
   running=false;stamp=0;
   if(mode&&avatarMoving){avatarMoving=false;aim(false);}
   return;
  }
  if(!stamp)stamp=t-22;
  const seconds=Math.max(0,(t-stamp)*.001),dt=Math.min(seconds,.115);stamp=t;
  night?.clock(seconds);
  const [f,d,u]=night?.locked?[0,0,0]:directions();
  const ax=state.x,ay=state.y,az=state.z;let moved=false;
  // A short push-off softens key presses without adding any release drift.
  if(night)startStep=f||d?Math.min(1,startStep+dt*14):0;
  if(flight){
   if(u<=0){
    // Let go to glide down. Looking up while moving must not cancel gravity.
    const y=state.y;
    flight.drop=Math.min(6,flight.drop+dt*20);
    const descent=u<0?verticalSpeed:flight.drop;
    moved=advanceFlight(f,d,-descent/verticalSpeed,dt);
    if(land(y,state.y>y-descent*dt+.0001))moved=true;
    else flight.resting=!f&&!d&&state.y>=y-.0001;
   }else if(f||d||u)moved=advanceFlight(f,d,u,dt);
  }else if(f||d){
   const pace=touchView.matches?walkSpeed*(2/3):walkSpeed;
   const dist=dt*(night?night.speed(sprint)*(.72+.28*startStep):pace),n=Math.max(1,Math.ceil(dist/.055));
   for(let i=0;i<n;i++)moved=advanceWalk(f,d,dist/n)||moved;
  }
  const horizontal=Math.hypot(state.x-ax,state.z-az)>.003;
  if(horizontal)avatarAngle=Math.atan2(state.x-ax,state.z-az);
  if(night){
   if(!night.frozen){
    const distance=Math.hypot(state.x-ax,state.z-az);
    // Smooth only small stair risers. Feet, collisions and lift transfers
    // always use the real surface height.
    const settle=Math.exp(-dt*17);
    eyeOffset=night.locked||Math.abs(ay-state.y)>.42?0:clip((eyeOffset+ay-state.y)*settle,-.16,.16);
    const r=rig.tick(dt,state,true),car=lifts.step(dt,state);
    gates.step(dt);
    if(r.changed||r.obstructed)publishDoors();
    if(r.obstructed)night.blocked();
    if(car.lookBack)pitch=-.20;
    if(car.arrived&&!car.freeLook)pitch=-.08;
    refreshDoor();
    if(useUntil&&performance.now()>=useUntil)useUntil=0;
    if(useUntil&&nearDoor&&!night.locked&&distance>0&&!nearDoor.goal)interact('door');
    night.update(dt,distance,sprint,nearLift,nearDoor);
    // The current door and lift were just checked for this simulation step.
    aim(false,false);
   }
   return;
  }
  if(settleSteps(dt)||moved||avatarMoving||boomSettling){avatarMoving=avatar&&horizontal;aim(avatarMoving);}
 }
 function startLoop(){running=true;requestFrame();}
 function update(t){
  if(running)loop(t);
  if(looking&&mode)aim();
  return running;
 }
 function press(source,k){
  if(!mode||night?.locked)return;
  const initial=!held.size&&!stick;held.set(source,k);
  if(initial&&!night){
   if(flight){const [f,d,u]=directions();if(advanceFlight(f,d,u,u ? .028 : .052/flySpeed))aim();}
   else{const [f,d]=vector[k];if(advanceWalk(f,d,.052))aim();}
  }
  startLoop();
 }
 function drawStick(x,y){thumb.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';}
 function endStick(id){
  if(!stick||id!==undefined&&id!==stick.id)return;
  const pointer=stick.id;stick=null;delete pad.dataset.active;drawStick(0,0);
  try{if(pad.hasPointerCapture(pointer))pad.releasePointerCapture(pointer);}catch{}
 }
 function release(){
  held.clear();endStick();sprint=false;avatarMoving=false;startStep=useUntil=eyeOffset=0;
  try{if(drag&&canvasHost.hasPointerCapture(drag.id))canvasHost.releasePointerCapture(drag.id);}catch{}
  drag=null;
  if(!night)return;
  const view=viewport.dataset.night;
  if(night.frozen||['catch','exam','farewell','intro'].includes(view)){
   freeMouse(view==='phone'||view==='read');
  }else if(!night.locked){
   getStage()?.focus({preventScroll:true});
   if(resumeLook)toggleMouse();
  }
 }
 function clear(){walkAudio.stop();stepOffset=stepVelocity=0;boomStamp=0;boomSettling=false;release();running=looking=false;stamp=0;}
 function flightUi(){
  flyButton.setAttribute('aria-pressed',String(!!flight));
  flyButton.textContent=flight?'상승':'비행';
  viewport.dataset.locomotion=flight?'fly':'walk';
 }
 function land(previousY,contact){
  // Find the highest reachable surface below us, including the far side
  // of an open door. Sweep the descent before committing to its walk layer.
  const {x,y,z}=state;
  const q={...state};delete q.portal;
  let landing=null;
  for(const r of flight.layers){
   q.r=r;
   q.y=previousY+.1;
   const h=nav.sample(q,x,z,true);
   // On a slope the uphill corner of the swept body touches first.
   // Use the sweep tolerance only when the requested descent was blocked.
   if(!Number.isFinite(h)||h>previousY+.065||h<y-(contact ? .065 : .015)||landing&&h<landing.y+.02)continue;
   q.y=h;
   if(rig.blocks(q,q)||![[.12,0],[-.12,0],[0,.12],[0,-.12]].every(([a,b])=>Number.isFinite(nav.sample(q,x+a,z+b,true))))continue;
   const end={...state};collision(end,x,h,z,rig,false);
   if(Math.abs(end.y-h)>.065)continue;
   landing={...q};
  }
  if(!landing)return false;
  for(const [src,k] of held)if(k==='up'||k==='down')held.delete(src);
  state=landing;flight=null;camera.far=380;camera.updateProjectionMatrix();flightUi();
  return true;
 }
 function ascend(source){
  if(!mode||!state||night||lifts?.riding)return;
  if(!flight){
   const b=getFlightBox?.();if(!b)return;
   const layers=new Set([state.r,...Array.from(nav.floors.keys(),id=>'floor:'+id),'base','route']);
   flight={layers,bounds:{...b,bottom:Math.min(-6.5,state.y-.5),top:Math.max(state.y+12,b.top)}};
   stepOffset=stepVelocity=0;
   camera.far=b.far;camera.updateProjectionMatrix();flightUi();aim();
  }
  flight.resting=false;flight.drop=.35;
  press(source,'up');
  getStage()?.focus({preventScroll:true});
 }
 flyButton.addEventListener('pointerdown',e=>{
  if(e.button!==0||!mode||night)return;
  e.preventDefault();try{flyButton.setPointerCapture(e.pointerId);}catch{}ascend('p'+e.pointerId);
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])flyButton.addEventListener(event,e=>held.delete('p'+e.pointerId));
 flyButton.addEventListener('click',e=>{
  if(e.detail===0){ascend('activate');held.delete('activate');}
 });
 function moveStick(e){
  const rx=e.clientX-stick.cx,ry=e.clientY-stick.cy,dist=Math.hypot(rx,ry);
  const thumbDist=Math.min(stick.rad,dist),px=dist?rx/dist:0,py=dist?ry/dist:0;
  const dead=night?stick.rad*.19:5,scale=clip((dist-dead)/(stick.rad-dead),0,1);
  // Let the thumb stray a little either side of straight ahead.
  const side=night?px*clip((Math.abs(px)-.13)/.24,0,1):px;
  const speed=night?scale/(Math.hypot(side,py)||1):scale;
  stick.f=-py*speed;stick.d=side*speed;drawStick(px*thumbDist,py*thumbDist);startLoop();
 }
 pad.addEventListener('pointerdown',e=>{
  if(!mode||stick||e.button!==0||night?.locked)return;
  e.preventDefault();const r=pad.getBoundingClientRect();
  stick={id:e.pointerId,cx:r.x+r.width*.5,cy:r.y+r.height*.5,rad:Math.min(r.width,r.height)*.30,f:0,d:0};
  try{pad.setPointerCapture(e.pointerId);}catch{}
  pad.dataset.active='';moveStick(e);
 });
 pad.addEventListener('pointermove',e=>{if(stick?.id===e.pointerId)moveStick(e);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(event,e=>endStick(e.pointerId));
 for(const c of pad.querySelectorAll('[data-walk]'))c.addEventListener('click',e=>{if(e.detail===0)tap(c.dataset.walk);});
 function relocate(key){
  const p=nav.spawn(structure&&key==='floor-review-inside8f1'?'review-h8-stair':key);
  if(!p||rig?.blocks(p,p))return false;
  lifts?.reset();gates?.reset();
  clear();flight=null;flightUi();boomDist=null;boomStamp=0;boomSettling=false;camera.far=380;camera.updateProjectionMatrix();
  selected=key;state=p;pitch=p.pitch??0;avatarMoving=false;avatarAngle=-p.yaw;
  viewport.dataset.walkStart=key;
  if(structure)select.value=key;
  else for(const option of starts)option.setAttribute('aria-current',String(option.dataset.start===key));
  aim();tip.hidden=true;
  updateURL(true,key);return true;
 }
 function indoorOptions(){
  const group=document.createElement('optgroup');
  group.label='실내로 이동';
  const floors=Object.entries(nav.starts).filter(([k])=>k.startsWith('floor-review-'));
  floors.sort(([,a],[,b])=>a.name.localeCompare(b.name,'ko',{numeric:true}));
  for(const [k,s] of floors)group.append(new Option(s.name.replace(' · 층별 검토',''),k));
  return group;
 }
 async function enter(key){
  if(entering)return false;
  if(!structure&&!starts.some(s=>s.dataset.start===key))key=starts[0].dataset.start;
  if(!valid(key)){activeTip('출발 위치를 불러올 수 없어.');return false;}
  if(!structure&&!hasAvatarGraphics()){activeTip('동그래로 걸으려면 WebGL을 지원하는 브라우저가 필요해.');return false;}
  entering=true;button.disabled=true;button.textContent='보행로 여는 중…';
  try{
   if(!prior)walkAudio.preload();
   if(structure&&!select.options.length){
    const other=document.createElement('optgroup');
    other.label='외부와 세부 위치';
    for(const [k,s] of Object.entries(nav.starts)){
     if(!k.startsWith('floor-review-'))other.append(new Option(s.name,k));
    }
    select.append(indoorOptions(),other);
   }
   // The night game shares the navigation data but supplies its own camera.
   const showPlayer=!structure&&!prior;
   if(showPlayer){
    const streets=street||streetWalk(worldModel).catch(err=>console.warn('Street walk:',err));
    await donggrae.load();
    street=await streets;
   }
   setAvatar(showPlayer);
   clear();mode=true;setControls(false);
   viewport.dataset.mode='walk';pad.hidden=false;flightControls.hidden=false;el('orbitHelp').hidden=true;el('orbitControls').hidden=true;
   el('orbitSelect').hidden=true;menu.hidden=structure;el('reviewSelect').hidden=!structure;
   el('all').hidden=true;el('tags').hidden=true;
   const cv=getStage();cv?.setAttribute('aria-label',walkControls);
   button.setAttribute('aria-pressed','true');button.textContent=structure?'걷기 종료':'전체 보기';
   camera.fov=66;camera.near=.024;camera.far=380;camera.updateProjectionMatrix();
   if(!relocate(key))throw Error('no available starting point');
   syncLandscapeGate();
   cv?.focus({preventScroll:true});setLayout();
   return true;
  }catch(err){
   if(mode)exit();
   state=null;button.textContent=walkLabel;activeTip('보행로를 열지 못했어. 기본 3D는 그대로 볼 수 있어.');
   console.warn('Outdoor walk mode:',err);return false;
  }finally{entering=false;button.disabled=false;}
 }
 function exit(){
  if(!mode)return;
  lifts?.reset();gates?.reset();nearLift=null;liftDoors.hidden=true;viewport.dataset.lift='';viewport.dataset.liftOpen='';
  mode=false;clear();flight=null;setAvatar(false);flightUi();delete viewport.dataset.locomotion;nearDoor=null;doorBtn.hidden=true;viewport.dataset.walkDoor='';setControls(true);viewport.dataset.mode='orbit';
  pad.hidden=true;flightControls.hidden=true;el('walkStatus').hidden=true;el('orbitHelp').hidden=false;el('orbitControls').hidden=false;
  el('orbitSelect').hidden=false;menu.open=false;menu.hidden=true;el('reviewSelect').hidden=true;el('all').hidden=false;el('tags').hidden=false;
  button.setAttribute('aria-pressed','false');button.textContent=walkLabel;
  updateURL(false);enterOrbit();setLayout();
  if(!prior&&!night)exitLandscapeFullscreen();
  syncLandscapeGate();
 }
 button.addEventListener('click',()=>{
  if(mode)return exit();
  if(!structure){landscapeDismissed=false;rotatePrompted=false;void enterLandscapeFullscreen();}
  const focus=viewport.dataset.focus;
  if(structure){
   const floor={HQ:'1h-1f',H2:'2h-lobby',H3:'3h-1f',H4:'4h-1f',H5:'5h-lobby',H6:'6h-1f',H7:'7h-lobby',H8:'inside8f1',LIB:'lib-4f',
    south:'lib-1f',east:'2h-lobby',bridge:'3h-1f',studio:'5h-lobby',porch:'6h-1f',court:'7h-lobby',tower:'7h-lobby',stairs:'inside8f1',terrace:'lib-4f'}[focus];
   return enter('floor-review-'+(floor||'1h-1f'));
  }
  enter(starts.find(s=>s.dataset.focus===focus)?.dataset.start||selected);
 });
 for(const option of starts)option.addEventListener('click',()=>{
  if(!mode||night)return;
  if(!relocate(option.dataset.start))activeTip('여기서 출발할 수 없어. 다른 위치를 선택해 줘.');
  menu.open=false;getStage()?.focus({preventScroll:true});
 });
 viewport.addEventListener('pointerdown',()=>{if(menu.open)menu.open=false;});
 menu.addEventListener('toggle',()=>{
  if(mode&&!night&&!menu.open&&menu.contains(document.activeElement))getStage()?.focus({preventScroll:true});
 });
 select.addEventListener('change',()=>{if(mode&&!relocate(select.value))select.value=selected;if(mode)getStage()?.focus({preventScroll:true});});
 function freeMouse(resume=false){
  resumeLook=resume&&(mouseLook||resumeLook);
  mouseLook=requestingLook=false;
  if(document.pointerLockElement===canvasHost)try{document.exitPointerLock?.();}catch{}
 }
 function mouseFailed(){
  if(!requestingLook)return;
  requestingLook=false;
  if(night&&!night.locked)night.notice('자유 시점을 켤 수 없습니다. 화면을 드래그해 둘러보세요.',3);
 }
 function toggleMouse(){
  if(mouseLook||requestingLook)return freeMouse();
  resumeLook=false;
  getStage()?.focus({preventScroll:true});
  requestingLook=true;
  try{canvasHost.requestPointerLock()?.catch(mouseFailed);}
  catch{mouseFailed();}
 }
 document.addEventListener('pointerlockerror',mouseFailed);
 document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===canvasHost){
   if(!night||night.frozen||!requestingLook)return freeMouse();
   mouseLook=true;requestingLook=false;drag=null;
  }else if(mouseLook){
   // Browsers can consume Escape before the page receives a keydown.
   mouseLook=false;
   night?.pause();
  }
 });
 function look(dx,dy,locked=false){
  if(dx||dy)lifts?.look();
  const touch=touchView.matches;
  const yawStep=dx*(locked?.0025:touch?.0068:.0062);
  const pitchStep=-dy*(locked?.0025:touch?.0058:.0054);
  let nextYaw=state.yaw+yawStep,nextPitch=clip(pitch+pitchStep,-1.15,1.13);
  if(avatar&&!flight&&!lifts?.riding&&collision){
   const curD=probeBoom(state.yaw,pitch);
   // Stop manual camera rotation before the lens overlaps an adjacent wall or obstacle.
   const yawGuard=Math.min(curD,.56);
   if(yawStep){
    const yawD=probeBoom(nextYaw,pitch);
    if(yawD<yawGuard-.015){
     let lo=0,hi=1;
     for(let i=0;i<6;i++){
      const mid=(lo+hi)*.5;
      if(probeBoom(state.yaw+yawStep*mid,pitch)>=yawGuard-.015)lo=mid;else hi=mid;
     }
     nextYaw=state.yaw+yawStep*lo;
    }
   }
   if(pitchStep){
    const baseD=probeBoom(nextYaw,pitch),pitchGuard=Math.min(baseD,.50);
    const pitchD=probeBoom(nextYaw,nextPitch);
    if(pitchD<pitchGuard-.015){
     let lo=0,hi=1;
     for(let i=0;i<6;i++){
      const mid=(lo+hi)*.5;
      const cand=clip(pitch+pitchStep*mid,-1.15,1.13);
      if(probeBoom(nextYaw,cand)>=pitchGuard-.015)lo=mid;else hi=mid;
     }
     nextPitch=clip(pitch+pitchStep*lo,-1.15,1.13);
    }
   }
  }
  state.yaw=nextYaw;
  pitch=nextPitch;
  // Both touch dragging and pointer lock feed the same game frame.
  if(!night){looking=true;requestFrame();}
 }
 canvasHost.addEventListener('mousemove',e=>{
  if(mouseLook&&night&&!night.lookLocked)look(e.movementX,e.movementY,true);
 });
 canvasHost.addEventListener('mousedown',e=>{
  if(night?.eye&&mouseLook&&e.button===0){e.preventDefault();interact();return;}
  if(!night||night.lookLocked)return;
  if(e.button===2){e.preventDefault();toggleMouse();}
  else if(mouseLook&&e.button===0){e.preventDefault();interact();}
 });
 canvasHost.addEventListener('contextmenu',e=>{if(night)e.preventDefault();});
 viewport.addEventListener('click',e=>{
  if(night&&!night.locked&&e.target.closest('[data-do]'))getStage()?.focus({preventScroll:true});
 });
 document.addEventListener('keydown',e=>{
  if(viewport.dataset.state!=='ready'||e.target.tagName==='A')return;
  const sneak=night&&e.ctrlKey&&/^((Control|Shift)(Left|Right)|Key[WASDE]|Arrow(Up|Down|Left|Right))$/.test(e.code);
  if(night&&!e.altKey&&(!e.ctrlKey||sneak)&&!e.metaKey){
   if(night.key(e))return;
   if(night.preparingEscape){
    // Remember held inputs during the scream. Keyup still cancels them.
    const move=keys.get(e.code.replace(/^Key/,'').toLowerCase());
    if(move)held.set('k'+e.code,move);
    if(e.key==='Shift')sprint=true;
    if(move||e.key==='Shift')e.preventDefault();
    return;
   }
   if(e.code==='KeyF'&&!night.lookLocked){e.preventDefault();if(!e.repeat)toggleMouse();return;}
   if(night.locked)return;
   if(e.key==='Shift'){
    e.preventDefault();
    if(!e.repeat)sprint=true;
    return;
   }
   if(e.code==='Space'){e.preventDefault();return;}
  }
  if(!mode||e.altKey||(e.ctrlKey&&!sneak)||e.metaKey||e.target?.isContentEditable||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName))return;
  if(e.key==='Escape'){
   e.preventDefault();
   if(menu.open){menu.open=false;getStage()?.focus({preventScroll:true});}
   else exit();
   return;
  }
  const key=(e.key||'').toLowerCase();
  if(e.code==='Space'||key===' '){
   if(/^(BUTTON|A|SUMMARY)$/.test(e.target?.tagName))return;
   e.preventDefault();
   if(!e.repeat)ascend('k'+(e.code||key));
   return;
  }
  if(e.code==='KeyE'||key==='e'){e.preventDefault();if(!e.repeat)interact();return;}
  const k=keys.get(key)||keys.get(e.code?.replace(/^Key/,'').toLowerCase())||(flight&&(key==='shift'||key==='x')?'down':null);
  if(!k)return;
  e.preventDefault();if(!e.repeat)press('k'+(e.code||key),k);
 });
 document.addEventListener('keyup',e=>{night?.keyUp(e);if(e.key==='Shift')sprint=false;held.delete('k'+(e.code||(e.key||'').toLowerCase()));});
 viewport.addEventListener('pointerdown',e=>{
   if(!mode||e.button!==0||drag||!state||night?.lookLocked||mouseLook)return;
   // A swipe starting on the handset still turns the camera. Keep native
   // touch capture on the button so a tap produces just one click.
   const phone=night&&e.pointerType==='touch'&&e.target.closest('.ng-unlock');
   if(!phone&&!canvasHost.contains(e.target))return;
   if(night)getStage()?.focus({preventScroll:true});
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0,phone};
   if(!phone)try{canvasHost.setPointerCapture(e.pointerId);}catch{}
 });
 viewport.addEventListener('pointermove',e=>{
  if(!mode||drag?.id!==e.pointerId||night?.lookLocked)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
  drag.distance+=Math.hypot(dx,dy);
  if(drag.phone&&drag.distance<6)return;
  look(dx,dy);
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(event,e=>{
  if(drag?.id!==e.pointerId)return;
  const tap=event==='pointerup'&&!drag.phone&&drag.distance<6;
  drag=null;
  if(tap&&nearLift){
   const command=lifts.hit(nearLift,state,camera,canvasHost.getBoundingClientRect(),e.clientX,e.clientY,e.pointerType==='touch');
   if(command)interact(command);
  }
 });
 function blur(){if(night){freeMouse();release();night.pause();}else clear();}
 window.addEventListener('blur',blur);
 window.addEventListener('focus',()=>{if(mode&&flight)startLoop();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();});
 const gameButton=el('nightGame');
 function resetWorld(doors){
  release();lifts.reset();gates?.reset();rig.restore(doors);publishDoors();
  doorClock=0;
 }
 async function startNight(title=false){
  if(night||prior||entering||!nav||!hasAvatarGraphics()||lifts.riding)return;
  prior={mode,state,pitch,selected,flight,avatar,doors:rig.snapshot(),url:location.href,far:camera.far,fov:camera.fov,label:getStage()?.getAttribute('aria-label')};
  if(!mode&&!await enter('entry-hq1-link-1')){prior=null;return;}
  setAvatar(false);
  clear();flight=null;flightUi();resetWorld();
  selected='entry-hq1-link-1';state=nav.spawn(selected);pitch=0;
  const url=new URL(location.href);
  url.searchParams.set('mode','night');url.searchParams.delete('avatar');url.searchParams.delete('start');
  try{history.replaceState(null,'',url);}catch{}
  getStage()?.setAttribute('aria-label','야간 모드. WASD 또는 방향키로 걷기, 드래그로 둘러보기, 우클릭이나 F로 자유 시점 전환, Shift 달리기, Ctrl 또는 C 앉기, E 조사, Tab 휴대폰, Esc 일시 정지.');
  camera.far=380;camera.updateProjectionMatrix();
  setNight(true);
  syncLandscapeGate();
  try{
   night=createNightGame({scene,model:worldModel,renderer:getRenderer(),viewport,nav,rig,lifts,gates,camera,
    player:state,blockedLine:collision.blockedLine,release,resetWorld,interact,exit:endNight,
    getPitch:()=>pitch,setPitch:v=>pitch=v});
   aim();startLoop();
   await night.start(title);
  }catch(err){
   console.error('Night game:',err);endNight();activeTip('야간 모드를 열지 못했어. 다시 시도해 줘.');
  }
 }
 function endNight(){
  if(!prior)return;
  freeMouse();clear();night?.dispose();night=null;
  const old=prior;prior=null;
  setNight(false);resetWorld(old.doors);
  camera.fov=old.fov;camera.far=old.far;camera.updateProjectionMatrix();
  if(old.mode){
   state=old.state;pitch=old.pitch;selected=old.selected;flight=old.flight;
   flightUi();setAvatar(old.avatar);aim();
  }else{exit();exitLandscapeFullscreen();}
  syncLandscapeGate();
  if(old.label)getStage()?.setAttribute('aria-label',old.label);else getStage()?.removeAttribute('aria-label');
  const url=new URL(old.url);
  if(url.searchParams.get('mode')==='night')url.searchParams.set('mode','orbit');
  try{history.replaceState(null,'',url);}catch{}
  if(rig.active()&&!doorFrame)doorFrame=requestAnimationFrame(animateDoor);
  getStage()?.focus({preventScroll:true});
 }
 gameButton.addEventListener('click',()=>{landscapeDismissed=false;rotatePrompted=false;void enterLandscapeFullscreen();startNight(true);});
 async function bindModel(model,pause){
  worldModel=model;
  if(!nav||!rig)return false;
  if(!structure){fitWashrooms(model);fitAuditorium(model);}
  rig.bind(model);
  if(!structure){
   lifts=createLifts(model,nav,doorMoved,walkAudio.play);
   gates=createLibraryGates(model,nav,doorMoved);
   const blocks=rig.blocks;
   rig.blocks=(a,b)=>blocks(a,b)||lifts.blocks(a,b)||gates?.blocks(a,b);
  }
  collision=await createFlightCollision(model,pause);
  publishDoors();viewport.dataset.walkPreloaded='true';return true;
 }
 return {active:()=>mode,update,indoorOptions,preload:load,registerExterior(fn){sampleExterior=fn;},bindModel,enable(ok=true){
   button.textContent=walkLabel;button.disabled=!ok;
   gameButton.hidden=structure||!ok||!hasAvatarGraphics();
   if(!ok)activeTip('보행 자료를 읽지 못했어. 회전 보기는 사용할 수 있어.');
 },setQuality:()=>night?.setQuality(),start:enter,nightTitle:()=>startNight(true),prepareNight:()=>night?.prepareViews(),restoreCanvas(){
   if(night)endNight();gameButton.hidden=true;
   if(!mode)return;
   if(!structure){exit();activeTip('그래픽 연결이 끊겨 회전 보기로 전환했어.');return;}
   getStage()?.setAttribute('aria-label',walkControls);
   setControls(false);aim();
 }};
}
