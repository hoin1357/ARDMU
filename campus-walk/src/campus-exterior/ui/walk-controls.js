import {applyH4RampWalkV42} from './photo-h45-v42.mjs';
import {withHall8ExteriorStairs} from './hall8-exterior-stairs-v41.mjs';
import {registerExteriorReviewStarts,exteriorFocusStarts} from './outdoor-review-starts-v41.mjs';
import {restoreHall6RearWalk} from './hall6-rear-v40.mjs';
import {restorePlazaWalk} from './hq4-plaza-v40.mjs';
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import {createReviewWalk} from './walk-navigation.js';
import {extendWorldWalk} from './walk-world.js';
import {createDoorRig} from './doors.js';

export function setupWalkControls({viewport,canvasHost,camera,setControls,changed,setLayout,getStage,enterOrbit,doorMoved}){
 const el=id=>document.getElementById(id),button=el('toggleWalk'),select=el('walkStart'),pad=el('walkPad'),tip=el('walkStatus'),doorBtn=el('doorAction'),
       defaultPrompts={main:'main',field:'field',LIB:'library',H6:'h67',H7:'h7','library-terrace':'library','h6-rear':'h67','h6-covered':'h67','h67-steps':'h67','h67-turn':'fork','h67-gate':'fork','transition-floor':'transition','h7-rear':'fork','h7-shelter':'h7','h7-court':'h7','h7-side-door':'h7','h7-front-entry':'h7entry'};
 const floorLabel=id=>{const m=String(id||'').match(/(?:floor:)?(?:(1h|3h|4h|6h|8h|lib(?:rary)?)-(\d+)f|inside8f(\d+))$/i);if(!m)return null;return (m[3]?'8호관':m[1].startsWith('lib')?'도서관':m[1][0]+'호관')+' '+(m[3]||m[2])+'층';};
 const keys=new Map([['w','go'],['arrowup','go'],['s','back'],['arrowdown','back'],['a','left'],['arrowleft','left'],['d','right'],['arrowright','right']]);
 let mode=false, loading=null, nav=null, state=null, pitch=0, drag=null, frame=0, stamp=0, lastDraw=0, selected='h67', entering=false,rig=null,nearDoor=null,doorClock=0,doorFrame=0,lastDoorAction=null,lastDoorObstructed=false;
 const held=new Set();
 const vector={go:[1,0],back:[-1,0],left:[0,-1],right:[0,1]};
 const normalHelp=matchMedia('(pointer:coarse)').matches?'방향 버튼으로 걷기 · 드래그로 둘러보기':'WASD·방향키로 걷기 · 드래그로 둘러보기';
 const valid=k=>nav?.starts[k];
 const updateURL=(active,key)=>{
  const u=new URL(location.href);
  if(active){u.searchParams.set('mode','walk');u.searchParams.set('start',key);}
  else {u.searchParams.delete('mode');u.searchParams.delete('start');}
  try{history.replaceState(null,'',u);}catch{}
 };
 async function load(){
  if(nav)return nav;
  if(!loading)loading=(async()=>{
   const resp=await fetch(new URL('./walk.bin?v=unified-v36',location.href),{cache:'no-cache'});
   if(!resp.ok)throw Error('walk geometry unavailable');
   const a=new Uint8Array(await resp.arrayBuffer()),buf=a[0]===31&&a[1]===139?gunzipSync(a):a;
   const data=restoreHall6RearWalk(restorePlazaWalk(JSON.parse(new TextDecoder().decode(buf))));
   applyH4RampWalkV42(data);
   viewport.dataset.h4PhotoWalk=String(!!data.base?.h4EntranceSlopeV42);
   registerExteriorReviewStarts(data);
   rig=createDoorRig(data.doors??data.world?.doors??[],nodes=>{doorMoved?.(nodes);changed();});
   const world=extendWorldWalk(withHall8ExteriorStairs(createReviewWalk(data)),data,{leafBlocked:(from,to)=>rig.blocks(from,to)});
   for(const d of rig.list()){const at=world.starts['entry-'+d.id];if(at)at.name=d.label+' · 문 밖';}
   return world;
  })().catch(error=>{loading=null;throw error;});
  return nav=await loading;
 }
 function aim(){
  const h=state.y+1.64, c=Math.cos(pitch),f=Math.sin(state.yaw),z=-Math.cos(state.yaw);
  camera.position.set(state.x,h,state.z);camera.lookAt(state.x+f*c,h+Math.sin(pitch),state.z+z*c);
  viewport.dataset.walkPosition=[state.x,state.y,state.z].map(v=>v.toFixed(3)).join(',');
  viewport.dataset.walkYaw=state.yaw.toFixed(4);
  viewport.dataset.walkZone=state.floor||state.zone||state.r||'outside';
  const zone=state.floor||state.zone||(typeof state.r==='string'&&!['base','route'].includes(state.r)?state.r:null);
  const adjusted=floorLabel(zone);
  const place=(adjusted||nav.starts[selected]?.name||'캠퍼스 외부')+' · 1인칭';
  if(el('place').textContent!==place)el('place').textContent=place;
  refreshDoor();changed();
 }
 function activeTip(text){if(tip.textContent!==text)tip.textContent=text;}
 function refreshDoor(){
  nearDoor=mode&&state&&rig?rig.nearest(state,pitch):null;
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
  const dt=doorClock?Math.min(.10,Math.max(0,(now-doorClock)*.001)):1/60;doorClock=now;
  const r=rig.tick(dt,mode?state:null);
  if(r.changed||r.obstructed){refreshDoor();publishDoors();}
  if(r.obstructed){if(lastDoorAction?.id===r.obstructed)lastDoorObstructed=true;activeTip('문이 닿는 자리야. 한 걸음 물러나서 다시 해봐.');}
  if(r.active)doorFrame=requestAnimationFrame(animateDoor);
  else{doorClock=0;if(mode&&lastDoorAction&&!lastDoorObstructed)activeTip(lastDoorAction.label+' · '+(lastDoorAction.t===1?'열렸어. 그대로 걸어갈 수 있어.':'닫혔어.'));lastDoorAction=null;}

 }
 function interact(){
  refreshDoor();if(!mode||!nearDoor||!rig.toggle(nearDoor))return;
  lastDoorAction=nearDoor;lastDoorObstructed=false;activeTip(nearDoor.label+' · '+(nearDoor.goal?'여는 중':'닫는 중'));refreshDoor();
  if(!doorFrame){doorClock=0;doorFrame=requestAnimationFrame(animateDoor);}
 }
 doorBtn.addEventListener('click',interact);

 function makeStep(f,d,ds){
  if(!mode||!state)return false;
  const norm=Math.hypot(f,d)||1;f*=ds/norm;d*=ds/norm;
  const sn=Math.sin(state.yaw),cs=Math.cos(state.yaw);
  const moved=nav.advance(state,sn*f+cs*d,-cs*f+sn*d);
  if(moved)aim();
  return moved;
 }
 function loop(t){
  frame=0;
  if(!mode||!held.size){stamp=0;return;}
  if(!stamp)stamp=t-22;
  let dt=Math.max(0,Math.min(.115,(t-stamp)*.001));stamp=t;
  let f=0,d=0;for(const k of new Set(held.values())){const v=vector[k];f+=v[0];d+=v[1];}
  let moved=false;
  if(f||d){
   // Keep movement substeps shorter than a tread even if software rendering is busy.
   const n=Math.max(1,Math.ceil(dt/.033));
   for(let i=0;i<n;i++)moved=makeStep(f,d,dt*1.78/n)||moved;
  }
  if(t-lastDraw>380){activeTip(nearDoor&&!nearDoor.goal?nearDoor.label+' · E 또는 문 열기':moved?normalHelp:'걸을 수 있는 길 끝이야. 방향을 바꿔봐.');lastDraw=t;}
  frame=requestAnimationFrame(loop);
 }
 function press(k){if(!mode)return;held.add(k);if(!frame){const [a,b]=vector[k];makeStep(a,b,.09);frame=requestAnimationFrame(loop);}}
 function release(k){held.delete(k);}
 function clear(){held.clear();drag=null;if(frame)cancelAnimationFrame(frame);frame=0;stamp=0;}
 function relocate(key){
  const p=nav.spawn(key);
  if(!p||rig?.blocks(p,p))return false;
  selected=key;state=p;pitch=p.pitch??0;
  viewport.dataset.walkStart=key;select.value=key;
  el('place').textContent=nav.starts[key].name+' · 1인칭';
  aim();activeTip(normalHelp);
  if(key==='review-h67-approach')activeTip('앞쪽 갈색 길을 따라 7호관 쪽으로 걸어가.');
  else if(nav.starts[key].r==='route')activeTip('이 구간은 확인한 보행로 안에서만 움직여. · WASD 또는 화면 방향 버튼');
  updateURL(true,key);return true;
 }
 async function enter(key){
  // Before v36 this shared link pointed to a phantom door in the side window.
  if(key==='entry-hq1-south_registered_half')key='entry-hq1-link-1';
  if(entering)return false;
  entering=true;button.disabled=true;button.textContent='보행로 여는 중…';
  try{
   if(!nav)throw Error('navigation has not preloaded');
   if(!select.options.length){
    const group=document.createElement('optgroup');group.label='층별 검토 · 건너뛰어 열기';
    for(const [k,s] of Object.entries(nav.starts))(k.startsWith('floor-review-')?group:select).append(new Option(s.name,k));
    if(group.children.length)select.append(group);
   }
   if(key&&!valid(key)){
    tip.hidden=false;activeTip('이 출발 위치는 통합 보행에 등록되어 있지 않아. 층별 검토나 다른 출발 위치를 선택해줘.');
    viewport.dataset.walkStartUnavailable=key;return false;
   }
   delete viewport.dataset.walkStartUnavailable;
   const options=(key?[key]:[selected,'h67','main']).filter(valid);
   if(!options.length)throw Error('no starting points');
   clear();mode=true;setControls(false);
   viewport.dataset.mode='walk';pad.hidden=false;el('orbitHelp').hidden=true;el('orbitControls').hidden=true;
   el('orbitSelect').hidden=true;el('walkSelect').hidden=false;el('walkStatus').hidden=false;
   el('all').hidden=true;el('tags').hidden=true;
   const cv=getStage();if(cv)cv.setAttribute('aria-label','캠퍼스 1인칭 걷기. WASD나 방향키로 이동, 드래그로 둘러보기.');
   button.setAttribute('aria-pressed','true');button.textContent='회전 보기';
   camera.fov=64;camera.near=.065;camera.far=380;camera.updateProjectionMatrix();
   if(!options.some(relocate))throw Error('no available starting points');
   cv?.focus({preventScroll:true});setLayout();
   return true;
  }catch(err){
   if(mode)exit();
   state=null;button.textContent='1인칭 걷기';tip.hidden=false;activeTip('보행로를 열지 못했어. 기본 3D는 그대로 볼 수 있어.');
   console.warn('Outdoor walk mode:',err);return false;
  }finally{entering=false;button.disabled=false;}
 }
 function exit(){
  if(!mode)return;
  mode=false;clear();nearDoor=null;doorBtn.hidden=true;viewport.dataset.walkDoor='';setControls(true);viewport.dataset.mode='orbit';
  pad.hidden=true;el('walkStatus').hidden=true;el('orbitHelp').hidden=false;el('orbitControls').hidden=false;
  el('orbitSelect').hidden=false;el('walkSelect').hidden=true;el('all').hidden=false;el('tags').hidden=false;
  button.setAttribute('aria-pressed','false');button.textContent='1인칭 걷기';
  updateURL(false);enterOrbit();setLayout();
 }
 const preferredEntrance=focus=>{
  const doors=rig?.list().filter(d=>d.enabled&&nav?.starts['entry-'+d.id])||[];
  const bids={H1:'1h',HQ:'1h',H3:'3h',H4:'4h',H6:'6h',H8:'inside8',LIB:'lib',library:'lib'};
  const b=bids[focus];
  // Hall 1's exterior entrance is in the recessed shared lobby. Its backing ground
  // grid is lib-1f; it must NOT be treated as a library-only door or a missing Hall 1 door.
  const owns=d=>b==='1h'?d.id.startsWith('hq1-link-'):b==='lib'?(d.id.startsWith('lib')&&d.floor?.startsWith('lib')):b&&d.floor?.startsWith(b);
  const match=doors.find(owns)||((!focus||focus==='all'||focus==='campus')&&doors[0]);
  return match?'entry-'+match.id:null;
 };
 button.addEventListener('click',()=>{if(mode)exit();else enter(preferredEntrance(viewport.dataset.focus)||exteriorFocusStarts[viewport.dataset.focus]||defaultPrompts[viewport.dataset.focus]||selected);});
 select.addEventListener('change',()=>{if(mode&&!relocate(select.value))select.value=selected;});
 document.addEventListener('keydown',e=>{
  if(!mode||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName))return;
  if(e.key==='Escape'){e.preventDefault();exit();return;}
  if(e.key.toLowerCase()==='e'){e.preventDefault();if(!e.repeat)interact();return;}
  const k=keys.get(e.key.toLowerCase());if(!k)return;
  e.preventDefault();if(!e.repeat)press(k);
 });
 document.addEventListener('keyup',e=>{const k=keys.get(e.key.toLowerCase());if(k)release(k);});
 for(const c of pad.querySelectorAll('[data-walk]')){
   const k=c.dataset.walk;
   c.addEventListener('pointerdown',e=>{if(!mode||e.button!==0)return;e.preventDefault();c.setPointerCapture(e.pointerId);press(k);});
   for(const event of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(event,()=>release(k));
   c.addEventListener('click',e=>{if(mode&&e.detail===0){const [a,b]=vector[k];makeStep(a,b,.18);}});
 }
 canvasHost.addEventListener('pointerdown',e=>{
   if(!mode||e.button!==0||drag||!state)return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvasHost.setPointerCapture(e.pointerId);
 });
 canvasHost.addEventListener('pointermove',e=>{
  if(!mode||drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
  state.yaw+=.005*dx;pitch=Math.max(-1.15,Math.min(1.13,pitch-.0044*dy));aim();
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvasHost.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 return {active:()=>mode,defaultStart:()=>preferredEntrance('all')||'h67',preload:load,bindModel(model){if(!nav||!rig)return false;rig.bind(model);publishDoors();viewport.dataset.walkPreloaded='true';return true;},enable(ok=true){button.disabled=!ok;if(!ok){tip.hidden=false;activeTip('보행 자료를 읽지 못했어. 회전 보기는 사용할 수 있어.');}},start:enter,restoreCanvas(){
   if(!mode)return;
   getStage()?.setAttribute('aria-label','캠퍼스 1인칭 걷기. WASD나 방향키로 이동, 드래그로 둘러보기.');
   setControls(false);aim();
 }};
}
