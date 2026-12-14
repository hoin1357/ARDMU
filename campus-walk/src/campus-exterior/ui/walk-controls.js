import {applyH4RampWalkV42} from './photo-h45-v42.mjs';
import {withHall8ExteriorStairs} from './hall8-exterior-stairs-v41.mjs';
import {registerCampusEntries} from './campus-entries-v48.mjs';
import {fitSurveyWalk} from './survey-fit-v49.mjs';
import {registerExteriorReviewStarts,exteriorFocusStarts} from './outdoor-review-starts-v41.mjs';
import {restoreHall6RearWalk} from './hall6-rear-v40.mjs';
import {restorePlazaWalk} from './hq4-plaza-v40.mjs';
import {libraryApproach} from './exterior-plaza-v54.mjs';
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import {createReviewWalk} from './walk-navigation.js';
import {extendWorldWalk} from './walk-world.js';
import {createFlightCollision} from './flight-collision.mjs';
import {createDoorRig} from './doors.js';
import {createLifts} from './lifts-v59.mjs';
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

export function setupWalkControls({viewport,canvasHost,camera,setControls,changed,setLayout,getStage,getFlightBox,enterOrbit,doorMoved,pushBall,donggrae,hasAvatarGraphics,structure=false,scene,getRenderer,setNight}){
 const el=id=>document.getElementById(id),button=el('toggleWalk'),select=el('walkStart'),pad=el('walkPad'),tip=el('walkStatus'),doorBtn=el('doorAction'),
       thumb=el('walkThumb'),flightControls=el('flightControls'),flightVertical=el('flightVertical'),flyButton=el('toggleFlight'),avatarButton=el('toggleAvatar'),
       defaultPrompts={main:'main',field:'field',LIB:'library',H6:'h67',H7:'h7','library-terrace':'library','h6-rear':'h67','h6-covered':'h67','h67-steps':'h67','h67-turn':'fork','h67-gate':'fork','transition-floor':'transition','h7-rear':'fork','h7-shelter':'h7','h7-court':'h7','h7-side-door':'h7','h7-front-entry':'h7entry'};
 const floorLabel=id=>{const m=String(id||'').match(/(?:floor:)?(?:(1h|3h|4h|6h|8h|lib(?:rary)?)-(\d+)f|inside8f(\d+))$/i);if(!m)return null;return (m[3]?'8호관':m[1].startsWith('lib')?'도서관':m[1][0]+'호관')+' '+(m[3]||m[2])+'층';};
 const keys=new Map([['w','go'],['arrowup','go'],['s','back'],['arrowdown','back'],['a','left'],['arrowleft','left'],['d','right'],['arrowright','right']]);
 let mode=false, loading=null, nav=null, state=null, pitch=0, drag=null, frame=0, stamp=0, lastDraw=0, selected='h67', entering=false,rig=null,nearDoor=null,doorClock=0,doorFrame=0,lastDoorAction=null,lastDoorObstructed=false;
 let flight=null,collision=null,stick=null,avatar=false,avatarPending=0,avatarMoving=false,avatarAngle=0,initialAvatarTried=false;
 const playerEye=camera.position.clone();
 const avatarFromLink=!structure&&new URL(location.href).searchParams.get('avatar')==='donggrae';
 const held=new Map();
 let lifts=null,nearLift=null,gates=null;
 let night=null,prior=null,worldModel,sprint=false;
 let mouseLook=false,requestingLook=false,resumeLook=false;
 let useUntil=0,eyeOffset=0,startStep=0;
 const liftDoors=el('liftDoors');
 const vector={go:[1,0],back:[-1,0],left:[0,-1],right:[0,1]};
 const coarse=matchMedia('(pointer:coarse)').matches,walkSpeed=2.8,flySpeed=12,verticalSpeed=7;
 const normalHelp=coarse?'조이스틱으로 걷기 · 드래그로 시점 돌리기':structure?'WASD·방향키 이동 · 드래그로 둘러보기 · E 문 열기':'WASD·방향키 이동 · Space 누르면 상승 · 떼면 천천히 착지 · E 문 열기';
 const flightHelp=coarse?'조이스틱으로 이동 · 상승/하강 · 착지':'Space 상승 · 떼면 천천히 하강 · Shift 빠르게 하강 · X 착지 · E 문 열기';
 const clip=(v,a,b)=>Math.min(b,Math.max(a,v));
 const valid=k=>nav?.starts[k];
 const updateURL=(active,key)=>{
  if(night||prior)return;
  const u=new URL(location.href);
  if(active){u.searchParams.set('mode','walk');u.searchParams.set('start',key);}
  else {u.searchParams.delete('mode');u.searchParams.delete('start');}
  if(active&&avatar)u.searchParams.set('avatar','donggrae');else u.searchParams.delete('avatar');
  try{history.replaceState(null,'',u);}catch{}
 };
 let sampleExterior;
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
   rig=createDoorRig(data.doors??data.world?.doors??[],nodes=>{doorMoved?.(nodes);changed();});
   const ground=withHall8ExteriorStairs(createReviewWalk(data));
   const world=extendWorldWalk({...ground,sample(s,x,z,spawn){
    const h=sampleExterior?.(s,x,z);
    return h===undefined?ground.sample(s,x,z,spawn):h;
   }},data,{leafBlocked:(from,to)=>rig.blocks(from,to)});
   for(const d of rig.list()){const at=world.starts['entry-'+d.id];if(at)at.name=d.label+' · 문 밖';}
   return world;
  })().catch(error=>{loading=null;throw error;});
  return nav=await loading;
 }
 function cameraBoom(f,z){
  if(flight){
   const end={...state};
   collision(end,state.x-f*2.9,state.y-Math.sin(pitch)*2.9,state.z-z*2.9,rig,false);
   return Math.hypot(end.x-state.x,end.z-state.z);
  }
  // Sweep the existing capsule volume backwards in the player's layer.
  // It stops the camera before jambs and shrinks to 1P at a tight wall.
  const eye={...state};let d=0;
  for(let i=0;i<24;i++){
   if(!nav.advance(eye,-f*.115,-z*.115,false)||eye.r!==state.r||Math.abs(eye.y-state.y)>.42)break;
   d+=.115;
  }
  return d;
 }
 function aim(moving=avatarMoving){
  if(gates?.approach(state)&&!night&&!doorFrame)doorFrame=requestAnimationFrame(animateDoor);
  const h=state.y+stepOffset+1.57+(night?night.bob+eyeOffset:0), c=Math.cos(pitch),f=Math.sin(state.yaw),z=-Math.cos(state.yaw);
  const d=avatar&&!lifts?.riding?cameraBoom(f,z):0,third=d>=.78;
  const eye=night?.eye;
  if(eye){
   const c=Math.cos(eye.pitch);
   camera.position.set(eye.x,eye.y,eye.z);
   camera.lookAt(eye.x+c*Math.sin(eye.yaw),eye.y+Math.sin(eye.pitch),eye.z-c*Math.cos(eye.yaw));
  }else if(third){
   const height=flight?1.57-Math.sin(pitch)*d:clip(1.61-Math.sin(pitch)*d,1.08,2.03);
   camera.position.set(state.x-f*d,state.y+stepOffset+height,state.z-z*d);
   camera.lookAt(state.x+f*1.45*c,state.y+stepOffset+1.02+Math.sin(pitch)*1.45,state.z+z*1.45*c);
  }else{
   camera.position.set(state.x,h,state.z);camera.lookAt(state.x+f*c,h+Math.sin(pitch),state.z+z*c);
  }
  night?.lean();
  // A third-person camera can sit across a doorway from the player.
  camera.userData.walkEye=third?playerEye.set(state.x,h,state.z):null;
  const pose=flight?'jump':moving?'walk':'idle';
  if(avatar)donggrae.show(state,avatarAngle,pose,third);
  viewport.dataset.avatarVisible=String(third);
  viewport.dataset.avatarPose=avatar?pose:'';
  viewport.dataset.avatarBoom=String(+d.toFixed(3));
  viewport.dataset.walkPosition=[state.x,state.y,state.z].map(v=>v.toFixed(3)).join(',');
  viewport.dataset.walkYaw=state.yaw.toFixed(4);
  viewport.dataset.walkZone=flight?'flight':state.floor||state.zone||state.r||'outside';
  const zone=state.floor||state.zone||(typeof state.r==='string'&&!['base','route'].includes(state.r)?state.r:null);
  const sharedLobby=structure&&zone==='floor:lib-1f'&&state.x>=36.83&&state.x<=43.63&&state.z>=-14.84&&state.z<=-10.95;
  const indoor=zone?.startsWith('floor:')&&(structure||zone.endsWith('-lobby')||zone.startsWith('floor:wc-'))&&nav.starts['floor-review-'+zone.slice(6)];
  const adjusted=!structure&&zone==='floor:inside8f1'&&inAuditorium(state)?'8호관 1층 · 대강당':sharedLobby?'1호관·도서관 1층 공용 로비':indoor?indoor.name.replace(' · 층별 검토',''):floorLabel(zone);
  const placeName=lifts?.level?'4호관 '+lifts.level+'층':adjusted||(!structure&&!/^floor-review-\dh-lobby$/.test(selected)&&nav.starts[selected]?.name)||'캠퍼스 외부';
  const place=flight?(avatar?'동그래 자유 비행':'캠퍼스 자유 비행'):placeName+(avatar?' · 동그래':' · 1인칭');
  if(el('place').textContent!==place)el('place').textContent=place;
  refreshDoor();changed();
 }
 function avatarUi(){
  const can=hasAvatarGraphics();
  viewport.dataset.walkView=avatar?'avatar':'first';
  avatarButton.setAttribute('aria-pressed',String(avatar));
  avatarButton.disabled=!can;
  avatarButton.textContent=avatar?'1인칭으로 보기':'동그래로 걷기';
  avatarButton.title=can?'지금 위치에서 동그래와 1인칭 전환':'호환 보기에서는 1인칭만 지원해';
 }
 async function changeAvatar(on){
  const tick=++avatarPending;
  if(!on){avatar=false;avatarMoving=false;donggrae.hide();avatarUi();if(mode){updateURL(true,selected);aim();}return;}
  if(!mode||!hasAvatarGraphics()){if(mode){avatarUi();activeTip('이 브라우저의 호환 보기에서는 1인칭으로 걸을 수 있어.');}return;}
  avatarButton.disabled=true;avatarButton.textContent='동그래 불러오는 중…';
  try{await donggrae.load();}
  catch(e){if(tick===avatarPending){avatarUi();activeTip('동그래를 열지 못했어. 다시 누르면 한 번 더 시도해.');}return;}
  if(tick!==avatarPending||!mode||!hasAvatarGraphics())return;
  avatar=true;avatarAngle=-state.yaw;avatarUi();updateURL(true,selected);aim();
 }
 avatarButton.addEventListener('click',()=>{void changeAvatar(!avatar);getStage()?.focus({preventScroll:true});});
 function activeTip(text){if(tip.textContent!==text)tip.textContent=text;}
 function refreshDoor(){
  nearLift=mode&&state&&lifts?lifts.near(state,flight):null;
  viewport.dataset.lift=nearLift?.id||'';
  viewport.dataset.liftOpen=nearLift?nearLift.t.toFixed(2):'';
  liftDoors.hidden=!!night||!nearLift||lifts.riding||!lifts.inside(nearLift,state)||!!flight;
  doorBtn.disabled=!!lifts?.riding;
  flyButton.disabled=doorBtn.disabled;
  nearDoor=!nearLift&&mode&&state&&rig?rig.nearest(state,pitch,collision.blockedLine):null;
  if(nearLift){
   const action=lifts.action(nearLift,state);
   viewport.dataset.walkDoor='lift-'+nearLift.id;doorBtn.hidden=false;
   if(doorBtn.textContent!==action)doorBtn.textContent=action;
   doorBtn.title=action+' (E)';doorBtn.setAttribute('aria-label',doorBtn.title);
   return;
  }
  const id=nearDoor?.id||'';
  viewport.dataset.walkDoor=id;doorBtn.hidden=!nearDoor;
  if(!nearDoor)return;
  const action=nearDoor.goal?'문 닫기':'문 열기',label=nearDoor.label+' · '+action+' (E)';
  if(doorBtn.textContent!==action)doorBtn.textContent=action;
  doorBtn.setAttribute('aria-label',label);doorBtn.title=label;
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
   selected='lift-'+car.arrived.id;select.value=selected;viewport.dataset.walkStart=selected;
   updateURL(true,selected);avatarAngle=-state.yaw;pitch=-.08;aim();
   activeTip(car.arrived.id==='h4-6'?'6층이야. 내린 뒤 오른쪽 열린 문으로 들어가. 나무 통로 끝에서 오른쪽 문이 동아리실 복도야.':car.arrived.from+'에 도착했어. 앞으로 걸어서 내려.');
  }else if(car?.travel){
   aim(false);
   activeTip('4호관 '+lifts.level+'층 · '+(nearLift.id==='h4-1'?'올라가는 중':'내려가는 중'));
  }else if(car?.changed){refreshDoor();changed();}
  if(r.changed||r.obstructed){refreshDoor();publishDoors();}
  if(r.obstructed){if(lastDoorAction?.id===r.obstructed)lastDoorObstructed=true;activeTip('문이 닿는 자리야. 한 걸음 물러나서 다시 해봐.');}
  if(r.active||car?.active||gate?.active)doorFrame=requestAnimationFrame(animateDoor);
  else{doorClock=0;if(mode&&lastDoorAction&&!lastDoorObstructed)activeTip(lastDoorAction.label+' · '+(lastDoorAction.t===1?'열렸어.':'닫혔어.'));lastDoorAction=null;}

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
    clear();if(night)startLoop();flight=null;flightUi();camera.far=380;camera.updateProjectionMatrix();
    pitch=nearLift.glass?-.20:-.08;avatarAngle=-state.yaw;aim();
   }
   activeTip(action==='이동'?nearLift.to+' 이동 중':action==='호출'?(night?'문 오른쪽의 닫힘 버튼을 조준하세요':'안으로 들어가서 E 또는 목적지 버튼을 눌러.'):action==='열기'?'엘리베이터 문을 여는 중':'엘리베이터 문을 닫는 중');
   refreshDoor();
   if(!doorFrame)doorFrame=requestAnimationFrame(animateDoor);
   return;
  }
  if(night&&nearDoor?.goal&&nearDoor.t<.6)return;
  if(!mode||!nearDoor||!rig.toggle(nearDoor))return;
  night?.door(nearDoor);
  lastDoorAction=nearDoor;lastDoorObstructed=false;activeTip(nearDoor.label+' · '+(nearDoor.goal?'여는 중':'닫는 중'));refreshDoor();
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
   else stepOffset=clip(stepOffset+y-state.y,-.36,.36);
  }
  if(moved)pushBall?.(state,state.x-x,state.z-z);
  return moved;
 }
 function advanceFlight(f,d,u,dt){
  const sn=Math.sin(state.yaw),cs=Math.cos(state.yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),b=flight.bounds;
  const forward=flight.auto?1:cp;
  const x=clip(state.x+(sn*f*forward+cs*d)*flySpeed*dt,b.minX,b.maxX),
        z=clip(state.z+(-cs*f*forward+sn*d)*flySpeed*dt,b.minZ,b.maxZ),
        y=clip(state.y+((flight.auto?0:sp*f*flySpeed)+u*verticalSpeed)*dt,b.bottom,b.top);
  if(x===state.x&&y===state.y&&z===state.z)return false;
  return collision(state,x,y,z,rig);
 }
 function tap(k,ds=.18){
  if(!mode||!state||night?.locked)return;
  if(k==='up'||k==='down'){if(flight&&advanceFlight(0,0,k==='up'?1:-1,.09))aim();return;}
  const [f,d]=vector[k];
  if(flight?advanceFlight(f,d,0,ds/walkSpeed):advanceWalk(f,d,ds))aim();
  if(stepOffset)startLoop();
 }
 function loop(t){
  frame=0;
  if(!mode||(!night&&!held.size&&!stick&&(!flight?.auto||flight.resting)&&!stepOffset&&!stepVelocity)){stamp=0;if(mode&&avatarMoving){avatarMoving=false;aim(false);}return;}
  if(!stamp)stamp=t-22;
  const seconds=Math.max(0,(t-stamp)*.001),dt=Math.min(seconds,.115);stamp=t;
  night?.clock(seconds);
  const [f,d,u]=night?.locked?[0,0,0]:directions();
  const ax=state.x,ay=state.y,az=state.z;let moved=false;
  // A short push-off softens key presses without adding any release drift.
  if(night)startStep=f||d?Math.min(1,startStep+dt*14):0;
  if(flight){
   if(flight.auto&&u<=0){
    // Let go to glide down. Looking up while moving must not cancel gravity.
    const y=state.y;
    flight.drop=Math.min(2.25,flight.drop+dt*6);
    moved=advanceFlight(f,d,u<0?-1:-flight.drop/verticalSpeed,dt);
    if(!land(true))flight.resting=!f&&!d&&state.y>=y-.0001;
   }else if(f||d||u)moved=advanceFlight(f,d,u,dt);
  }else if(f||d){
   // Retain the original collision sampling density after increasing speed.
   const dist=dt*(night?night.speed(sprint)*(.72+.28*startStep):walkSpeed),n=Math.max(1,Math.ceil(dist/.055));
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
    aim(false);
   }
   frame=requestAnimationFrame(loop);return;
  }
  if(settleSteps(dt)||moved||avatarMoving){avatarMoving=avatar&&horizontal;aim(avatarMoving);}
  if(t-lastDraw>380&&(!flight||moved)){
   if(flight)activeTip(flightHelp);
   else if(f||d)activeTip(nearDoor&&!nearDoor.goal?nearDoor.label+' · E 또는 문 열기':moved?normalHelp:'보행로 끝이야. 방향을 바꿔봐.');
   lastDraw=t;
  }
  frame=requestAnimationFrame(loop);
 }
 function startLoop(){if(!frame)frame=requestAnimationFrame(loop);}
 function press(source,k){
  if(!mode||night?.locked)return;
  const initial=!held.size&&!stick;held.set(source,k);
  if(initial&&!night){
   if(flight){const [f,d,u]=directions();if(advanceFlight(f,d,u,.028))aim();}
   else{const [f,d]=vector[k];if(advanceWalk(f,d,.052))aim();}
  }
  startLoop();
 }
 function drawStick(x,y){thumb.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';}
 function endStick(id){
  if(!stick||id!==undefined&&id!==stick.id)return;
  const pointer=stick.id;stick=null;delete pad.dataset.active;drawStick(0,0);
  if(pad.hasPointerCapture(pointer))pad.releasePointerCapture(pointer);
 }
 function release(){
  held.clear();endStick();sprint=false;avatarMoving=false;startStep=useUntil=eyeOffset=0;
  if(drag&&canvasHost.hasPointerCapture(drag.id))canvasHost.releasePointerCapture(drag.id);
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
 function clear(){stepOffset=stepVelocity=0;release();if(frame)cancelAnimationFrame(frame);frame=0;stamp=0;}
 function flightUi(){
  flyButton.setAttribute('aria-pressed',String(!!flight));
  flyButton.textContent=flight?'착지':'비행';
  flightVertical.hidden=!flight;
  viewport.dataset.locomotion=flight?'fly':'walk';
 }
 function land(auto){
  // Find the highest reachable surface below us, including the far side
  // of an open door. Sweep the descent before committing to its walk layer.
  const {x,y,z}=state;
  const q={...state};delete q.portal;
  let landing=null;
  for(const r of flight.layers){
   q.r=r;
   for(let j=0;j<(auto||r.startsWith('floor:')?1:12);j++){
    q.y=y+.2-.4*j;
    const h=nav.sample(q,x,z,true);
    if(!Number.isFinite(h)||h>y+.25||h<y-(auto ? .065 : 4.5)||landing&&h<landing.y+.02)continue;
    q.y=h;
    if(rig.blocks(q,q)||![[.12,0],[-.12,0],[0,.12],[0,-.12]].every(([a,b])=>Number.isFinite(nav.sample(q,x+a,z+b,true))))continue;
    const end={...state};collision(end,x,h,z,rig,false);
    if(Math.abs(end.y-h)>.065)continue;
    landing={...q};break;
   }
  }
  if(!landing)return false;
  if(!auto)clear();
  else for(const [src,k] of held)if(k==='up'||k==='down')held.delete(src);
  state=landing;flight=null;camera.far=380;camera.updateProjectionMatrix();flightUi();aim();
  activeTip(normalHelp);
  return true;
 }
 function toggleFlight(fromSpace=false){
  if(!mode||!state||lifts?.riding)return;
  if(!flight){
   const b=getFlightBox?.();if(!b)return;
   const layers=new Set([state.r,...Array.from(nav.floors.keys(),id=>'floor:'+id),'base','route']);
   flight={layers,bounds:{...b,bottom:Math.min(-6.5,state.y-.5),top:Math.max(state.y+12,b.top)}};
   if(!fromSpace)advanceFlight(0,0,1,.08);
   camera.far=b.far;camera.updateProjectionMatrix();flightUi();aim();activeTip(flightHelp);
  }else{
   if(!land(false)){activeTip('여기서는 착지할 수 없어. 바닥 가까이 내려가서 다시 시도해 봐.');return;}
  }
  getStage()?.focus({preventScroll:true});
 }
 flyButton.addEventListener('click',()=>toggleFlight());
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
  pad.setPointerCapture(e.pointerId);pad.dataset.active='';moveStick(e);
 });
 pad.addEventListener('pointermove',e=>{if(stick?.id===e.pointerId)moveStick(e);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(event,e=>endStick(e.pointerId));
 for(const c of pad.querySelectorAll('[data-walk]'))c.addEventListener('click',e=>{if(e.detail===0)tap(c.dataset.walk);});
 for(const c of flightVertical.querySelectorAll('[data-flight-dir]')){
  c.addEventListener('pointerdown',e=>{
   if(!flight||e.button!==0)return;
   e.preventDefault();c.setPointerCapture(e.pointerId);press('p'+e.pointerId,c.dataset.flightDir);
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(event,e=>held.delete('p'+e.pointerId));
  c.addEventListener('click',e=>{if(e.detail===0)tap(c.dataset.flightDir);});
 }
 function relocate(key){
  const p=nav.spawn(structure&&key==='floor-review-inside8f1'?'review-h8-stair':key);
  if(!p||rig?.blocks(p,p))return false;
  lifts?.reset();gates?.reset();
  clear();flight=null;flightUi();camera.far=380;camera.updateProjectionMatrix();
  selected=key;state=p;pitch=p.pitch??0;avatarMoving=false;avatarAngle=-p.yaw;
  viewport.dataset.walkStart=key;select.value=key;
  el('place').textContent=nav.starts[key].name+' · 1인칭';
  aim();activeTip(normalHelp);
  if(key==='review-h67-approach')activeTip('앞쪽 갈색 길을 따라 7호관 쪽으로 걸어가.');
  else if(key==='field-ball'&&hasAvatarGraphics())activeTip('공을 향해 걸어가면 공이 굴러가.');
  else if(nav.starts[key].r==='route')activeTip('이 구간은 확인한 보행로 안에서만 걸을 수 있어.');
  updateURL(true,key);return true;
 }
 function indoorOptions(){
  const group=document.createElement('optgroup');
  group.label=structure?'실내로 이동 · 1인칭':'건물별 실내';
  const floors=Object.entries(nav.starts).filter(([k])=>k.startsWith('floor-review-'));
  if(structure)floors.sort(([,a],[,b])=>a.name.localeCompare(b.name,'ko',{numeric:true}));
  for(const [k,s] of floors)group.append(new Option(s.name.replace(' · 층별 검토',''),k));
  return group;
 }
 async function enter(key){
  // Before v36 this shared link pointed to a phantom door in the side window.
  if(key==='entry-hq1-south_registered_half')key='entry-hq1-link-1';
  if(entering)return false;
  entering=true;button.disabled=true;button.textContent='보행로 여는 중…';
  try{
   if(!nav)throw Error('navigation has not preloaded');
   if(!select.options.length){
    const group=indoorOptions();
    const other=structure?document.createElement('optgroup'):select;
    if(structure)other.label='외부와 세부 위치';
    for(const [k,s] of Object.entries(nav.starts)){
     if(!k.startsWith('floor-review-'))other.append(new Option(s.name,k));
    }
    if(structure)select.append(group,other);
    else if(group.children.length)select.append(group);
   }
   if(key&&!valid(key)){
    tip.hidden=false;activeTip('이 출발 위치는 통합 보행에 등록되어 있지 않아. 층별 검토나 다른 출발 위치를 선택해줘.');
    viewport.dataset.walkStartUnavailable=key;return false;
   }
   delete viewport.dataset.walkStartUnavailable;
   const options=(key?[key]:[selected,'h67','main']).filter(valid);
   if(!options.length)throw Error('no starting points');
   clear();mode=true;setControls(false);
   viewport.dataset.mode='walk';pad.hidden=false;flightControls.hidden=false;avatarButton.hidden=structure;avatarUi();el('orbitHelp').hidden=true;el('orbitControls').hidden=true;
   el('orbitSelect').hidden=true;el('walkSelect').hidden=false;el('walkStatus').hidden=false;
   el('all').hidden=true;el('tags').hidden=true;
   const cv=getStage();if(cv)cv.setAttribute('aria-label','캠퍼스 1인칭. WASD나 방향키로 이동, 스페이스를 누르는 동안 상승, 떼면 천천히 하강, Shift 빠르게 하강, X 착지, E 문 열기, 드래그로 둘러보기.');
   button.setAttribute('aria-pressed','true');button.textContent=structure?'걷기 종료':'회전 보기';
   camera.fov=66;camera.near=.024;camera.far=380;camera.updateProjectionMatrix();
   if(!options.some(relocate))throw Error('no available starting points');
   cv?.focus({preventScroll:true});setLayout();
   if(avatarFromLink&&!avatar&&!initialAvatarTried){initialAvatarTried=true;await changeAvatar(true);}
   return true;
  }catch(err){
   if(mode)exit();
   state=null;button.textContent='1인칭 걷기';tip.hidden=false;activeTip('보행로를 열지 못했어. 기본 3D는 그대로 볼 수 있어.');
   console.warn('Outdoor walk mode:',err);return false;
  }finally{entering=false;button.disabled=false;}
 }
 function exit(){
  if(!mode)return;
  lifts?.reset();gates?.reset();nearLift=null;liftDoors.hidden=true;viewport.dataset.lift='';viewport.dataset.liftOpen='';
  mode=false;clear();flight=null;void changeAvatar(false);avatarButton.hidden=true;flightUi();delete viewport.dataset.locomotion;nearDoor=null;doorBtn.hidden=true;viewport.dataset.walkDoor='';setControls(true);viewport.dataset.mode='orbit';
  pad.hidden=true;flightControls.hidden=true;el('walkStatus').hidden=true;el('orbitHelp').hidden=false;el('orbitControls').hidden=false;
  el('orbitSelect').hidden=false;el('walkSelect').hidden=true;el('all').hidden=false;el('tags').hidden=false;
  button.setAttribute('aria-pressed','false');button.textContent='1인칭 걷기';
  updateURL(false);enterOrbit();setLayout();
 }
 const preferredEntrance=focus=>{
  const doors=rig?.list().filter(d=>d.enabled&&nav?.starts['entry-'+d.id])||[];
  if(focus==='library-terrace'&&valid('entry-lib-terrace'))return 'entry-lib-terrace';
  if(focus==='H6'&&valid('entry-h6-main'))return 'entry-h6-main';
  const bids={H1:'1h',HQ:'1h',H2:'2h',H3:'3h',H4:'4h',H5:'5h',H6:'6h',H7:'7h',H8:'inside8',LIB:'lib',library:'lib'};
  const b=bids[focus];
  // Keep the same two entrance IDs in the campus walk and the structure preview.
  const owns=d=>b==='1h'?d.id.startsWith('hq1-link-'):b==='lib'?(d.id.startsWith('lib')&&d.floor?.startsWith('lib')):b&&d.floor?.startsWith(b);
  const match=doors.find(owns)||((!focus||focus==='all'||focus==='campus')&&doors[0]);
  return match?'entry-'+match.id:null;
 };
 button.addEventListener('click',()=>{
  if(mode)return exit();
  const focus=viewport.dataset.focus;
  if(structure){
   const floor={HQ:'1h-1f',H2:'2h-lobby',H3:'3h-1f',H4:'4h-1f',H5:'5h-lobby',H6:'6h-1f',H7:'7h-lobby',H8:'inside8f1',LIB:'lib-4f',
    south:'lib-1f',east:'2h-lobby',bridge:'3h-1f',studio:'5h-lobby',porch:'6h-1f',court:'7h-lobby',tower:'7h-lobby',stairs:'inside8f1',terrace:'lib-4f'}[focus];
   return enter('floor-review-'+(floor||'1h-1f'));
  }
  enter(preferredEntrance(focus)||exteriorFocusStarts[focus]||defaultPrompts[focus]||selected);
 });
 select.addEventListener('change',()=>{if(mode&&!relocate(select.value))select.value=selected;if(mode)getStage()?.focus({preventScroll:true});});
 function freeMouse(resume=false){
  resumeLook=resume&&(mouseLook||resumeLook);
  mouseLook=requestingLook=false;
  if(document.pointerLockElement===canvasHost)document.exitPointerLock();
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
  state.yaw+=dx*(locked?.0025:.005);
  pitch=clip(pitch-dy*(locked?.0025:.0044),-1.15,1.13);
  // In free look, the game loop draws the accumulated mouse delta once.
  if(!locked)aim();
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
  if(e.key==='Escape'){e.preventDefault();exit();return;}
  const key=e.key.toLowerCase();
  if(e.code==='Space'||key===' '){
   if(/^(BUTTON|A|SUMMARY)$/.test(e.target?.tagName))return;
   e.preventDefault();
   if(!e.repeat){
    if(!flight)toggleFlight(true);
    if(flight){
     flight.auto=true;flight.resting=false;flight.drop=.35;
     press('k'+(e.code||key),'up');
    }
   }
   return;
  }
  if(flight&&(e.code==='KeyX'||key==='x')){e.preventDefault();if(!e.repeat)toggleFlight();return;}
  if(e.code==='KeyE'||key==='e'){e.preventDefault();if(!e.repeat)interact();return;}
  const k=keys.get(key)||keys.get(e.code?.replace(/^Key/,'').toLowerCase())||(flight&&key==='shift'?'down':null);
  if(!k)return;
  e.preventDefault();if(!e.repeat)press('k'+(e.code||key),k);
 });
 document.addEventListener('keyup',e=>{night?.keyUp(e);if(e.key==='Shift')sprint=false;held.delete('k'+(e.code||e.key.toLowerCase()));});
 canvasHost.addEventListener('pointerdown',e=>{
   if(!mode||e.button!==0||drag||!state||night?.lookLocked||mouseLook)return;
   if(night)getStage()?.focus({preventScroll:true});
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0};canvasHost.setPointerCapture(e.pointerId);
 });
 canvasHost.addEventListener('pointermove',e=>{
  if(!mode||drag?.id!==e.pointerId||night?.lookLocked)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
  drag.distance+=Math.hypot(dx,dy);
  look(dx,dy);
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvasHost.addEventListener(event,e=>{
  if(drag?.id!==e.pointerId)return;
  const tap=event==='pointerup'&&drag.distance<6;
  drag=null;
  if(tap&&nearLift){
   const command=lifts.hit(nearLift,state,camera,canvasHost.getBoundingClientRect(),e.clientX,e.clientY);
   if(command)interact(command);
  }
 });
 function blur(){if(night){freeMouse();release();night.pause();}else clear();}
 window.addEventListener('blur',blur);
 window.addEventListener('focus',()=>{if(mode&&flight?.auto)startLoop();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();});
 const gameButton=el('nightGame');
 function resetWorld(doors){
  release();lifts.reset();gates?.reset();rig.restore(doors);publishDoors();
  lastDoorAction=null;doorClock=0;
 }
 async function startNight(title=false){
  if(night||prior||!nav||!hasAvatarGraphics()||lifts.riding)return;
  prior={mode,state,pitch,selected,flight,avatar,doors:rig.snapshot(),url:location.href,far:camera.far,fov:camera.fov,label:getStage()?.getAttribute('aria-label')};
  initialAvatarTried=true;
  if(!mode&&!await enter('entry-hq1-link-1')){prior=null;return;}
  if(avatar||avatarButton.disabled)void changeAvatar(false);
  clear();flight=null;flightUi();resetWorld();
  selected='entry-hq1-link-1';state=nav.spawn(selected);pitch=0;
  const url=new URL(location.href);
  url.searchParams.set('mode','night');url.searchParams.delete('avatar');url.searchParams.delete('start');
  history.replaceState(null,'',url);
  getStage()?.setAttribute('aria-label','야간 모드. WASD 또는 방향키로 걷기, 드래그로 둘러보기, 우클릭이나 F로 자유 시점 전환, Shift 달리기, Ctrl 또는 C 앉기, E 조사, Tab 휴대폰, Esc 일시 정지.');
  camera.far=380;camera.updateProjectionMatrix();
  setNight(true);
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
   state=old.state;pitch=old.pitch;selected=old.selected;select.value=selected;flight=old.flight;
   flightUi();avatarUi();aim();activeTip(flight?flightHelp:normalHelp);
   if(old.avatar)void changeAvatar(true);
  }else exit();
  if(old.label)getStage()?.setAttribute('aria-label',old.label);else getStage()?.removeAttribute('aria-label');
  const url=new URL(old.url);
  if(url.searchParams.get('mode')==='night')url.searchParams.set('mode','orbit');
  history.replaceState(null,'',url);
  if(rig.active()&&!doorFrame)doorFrame=requestAnimationFrame(animateDoor);
  getStage()?.focus({preventScroll:true});
 }
 gameButton.addEventListener('click',()=>startNight(true));
 async function bindModel(model,pause){
  worldModel=model;
  if(!nav||!rig)return false;
  if(!structure){fitWashrooms(model);fitAuditorium(model);}
  rig.bind(model);
  if(!structure){
   lifts=createLifts(model,nav,doorMoved);
   gates=createLibraryGates(model,nav,doorMoved);
   const blocks=rig.blocks;
   rig.blocks=(a,b)=>blocks(a,b)||lifts.blocks(a,b)||gates?.blocks(a,b);
  }
  collision=await createFlightCollision(model,pause);
  publishDoors();viewport.dataset.walkPreloaded='true';return true;
 }
 return {active:()=>mode,indoorOptions,defaultStart:()=>preferredEntrance('all')||'h67',preload:load,registerExterior(fn){sampleExterior=fn;},bindModel,enable(ok=true){button.disabled=!ok;gameButton.hidden=structure||!ok||!hasAvatarGraphics();if(!ok){tip.hidden=false;activeTip('보행 자료를 읽지 못했어. 회전 보기는 사용할 수 있어.');}},start:enter,nightTitle:()=>startNight(true),restoreCanvas(){
   if(night)endNight();gameButton.hidden=true;
   if(!mode)return;
   getStage()?.setAttribute('aria-label','캠퍼스 1인칭. WASD나 방향키로 이동, 스페이스를 누르는 동안 상승, 떼면 천천히 하강, Shift 빠르게 하강, X 착지, E 문 열기, 드래그로 둘러보기.');
   setControls(false);void changeAvatar(false);aim();
   activeTip('그래픽 호환 보기로 전환했어. 걷기와 비행은 1인칭으로 계속할 수 있어.');
 }};
}
