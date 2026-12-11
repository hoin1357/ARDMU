import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import {createReviewWalk} from './walk-navigation.js';

export function setupWalkControls({viewport,canvasHost,camera,setControls,changed,setLayout,getStage,enterOrbit}){
 const el=id=>document.getElementById(id),button=el('toggleWalk'),select=el('walkStart'),pad=el('walkPad'),tip=el('walkStatus'),
       defaultPrompts={main:'main',field:'field',LIB:'library',H6:'h67',H7:'h7','library-terrace':'library','h6-rear':'h67','h6-covered':'h67','h67-steps':'h67','h67-turn':'fork','h67-gate':'fork','transition-floor':'transition','h7-rear':'fork','h7-shelter':'h7','h7-court':'h7','h7-side-door':'h7','h7-front-entry':'h7entry'};
 const keys=new Map([['w','go'],['arrowup','go'],['s','back'],['arrowdown','back'],['a','left'],['arrowleft','left'],['d','right'],['arrowright','right']]);
 let mode=false, loading=null, nav=null, state=null, pitch=0, drag=null, frame=0, stamp=0, lastDraw=0, selected='h67', entering=false;
 const held=new Set();
 const vector={go:[1,0],back:[-1,0],left:[0,-1],right:[0,1]};
 const normalHelp='WASD·방향키: 걷기 · 드래그: 둘러보기';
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
   const resp=await fetch(new URL('./walk.bin',location.href),{cache:'no-cache'});
   if(!resp.ok)throw Error('walk geometry unavailable');
   const a=new Uint8Array(await resp.arrayBuffer()),buf=a[0]===31&&a[1]===139?gunzipSync(a):a;
   return createReviewWalk(JSON.parse(new TextDecoder().decode(buf)));
  })().catch(error=>{loading=null;throw error;});
  return nav=await loading;
 }
 function aim(){
  const h=state.y+1.64, c=Math.cos(pitch),f=Math.sin(state.yaw),z=-Math.cos(state.yaw);
  camera.position.set(state.x,h,state.z);camera.lookAt(state.x+f*c,h+Math.sin(pitch),state.z+z*c);
  viewport.dataset.walkPosition=[state.x,state.y,state.z].map(v=>v.toFixed(3)).join(',');
  viewport.dataset.walkYaw=state.yaw.toFixed(4);
  changed();
 }
 function activeTip(text){tip.textContent=text;}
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
  if(t-lastDraw>380){activeTip(moved?normalHelp:'걸을 수 있는 길 끝이야. 방향을 바꿔봐.');lastDraw=t;}
  frame=requestAnimationFrame(loop);
 }
 function press(k){if(!mode)return;held.add(k);if(!frame){const [a,b]=vector[k];makeStep(a,b,.09);frame=requestAnimationFrame(loop);}}
 function release(k){held.delete(k);}
 function clear(){held.clear();drag=null;if(frame)cancelAnimationFrame(frame);frame=0;stamp=0;}
 function relocate(key){
  const p=nav.spawn(key);
  if(!p)return false;
  selected=key;state=p;pitch=p.pitch??0;
  viewport.dataset.walkStart=key;select.value=key;
  el('place').textContent=nav.starts[key].name+' · 1인칭';
  aim();activeTip(normalHelp);
  if(nav.starts[key].r==='route')activeTip('이 구간은 확인한 보행로 안에서만 움직여. · WASD 또는 화면 방향 버튼');
  updateURL(true,key);return true;
 }
 async function enter(key){
  if(entering)return false;
  entering=true;button.disabled=true;button.textContent='보행로 여는 중…';
  try{
   await load();
   if(!select.options.length)for(const [k,s] of Object.entries(nav.starts))select.add(new Option(s.name,k));
   const options=[key,selected,'h67','main'].filter(valid);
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
  mode=false;clear();setControls(true);viewport.dataset.mode='orbit';
  pad.hidden=true;el('walkStatus').hidden=true;el('orbitHelp').hidden=false;el('orbitControls').hidden=false;
  el('orbitSelect').hidden=false;el('walkSelect').hidden=true;el('all').hidden=false;el('tags').hidden=false;
  button.setAttribute('aria-pressed','false');button.textContent='1인칭 걷기';
  updateURL(false);enterOrbit();setLayout();
 }
 button.addEventListener('click',()=>{if(mode)exit();else enter(defaultPrompts[viewport.dataset.focus]||selected);});
 select.addEventListener('change',()=>{if(mode&&!relocate(select.value))select.value=selected;});
 document.addEventListener('keydown',e=>{
  if(!mode||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName))return;
  if(e.key==='Escape'){e.preventDefault();exit();return;}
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
 return {active:()=>mode,enable(){button.disabled=false;},start:enter,restoreCanvas(){
   if(!mode)return;
   getStage()?.setAttribute('aria-label','캠퍼스 1인칭 걷기. WASD나 방향키로 이동, 드래그로 둘러보기.');
   setControls(false);aim();
 }};
}
