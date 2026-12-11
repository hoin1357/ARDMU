import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import {SoftwareView} from './software.js';
import {groundLink,pairedGroundFloor,groundFloorAt,linkedHeight} from './ground-link.js';
const by=s=>document.getElementById(s), viewer=by('viewer'), select=by('building');
const detail={
 '1h-1f':'검정 의자 뒤는 투명한 유리벽이야. DMU 글자는 검은 천장 경계 바로 위에 있어. 옆 흰 벽은 출입문 쪽까지 이어지고, 그 앞은 위로 트여 있어. 전광판 옆 도서관 연결문도 그대로 이용할 수 있어.',
 '1h-4f':'소셜허브·연결 복도 등 기존 4층 실내 모델이야.',
 '3h-1f':'중앙계단·연결 의자와 강의실 앞 복도를 포함한 모델링 구역이야.',
 '4h-1f':'북쪽 현관·중앙계단·복도에 연결된 기존 실내 모델이야.',
 '4h-6f':'6층 중앙 복도와 계단·데크 입구 쪽 기존 모델이야.',
 '6h-1f':'정문·라운지·서쪽 승강기 앞을 포함한 모델링 구역이야.',
 'inside8f1':'강당 홀 끝 벽과 계단, 입구 계단 옆 구조, ATM 옆 복도를 보정했어. 강당 객석·무대는 모델 범위 밖이야.',
 'inside8f2':'2층 전체가 아니라 기존에 모델링된 유리문 앞 공간이야.',
 'inside8f3':'3층 전체가 아니라 기존에 모델링된 동양미래푸드 입구 앞 공간이야.',
 'inside8f4':'4층 전체가 아니라 기존에 모델링된 운동장층 승강장이야.',
 'lib-1f':'가운데 양쪽에 가로 계단이 있고 파란 벤치는 벽에 붙어 있어. 자판기와 정수기는 왼쪽 계단 옆에 있어.',
 'lib-4f':'톡톡마루에서 중앙계단 쪽을 가로막던 유리벽과 표시한 긴 테이블을 뺐어.'
};
const cmp={'1h-1f':'h1','3h-1f':'h3','4h-1f':'h4','6h-1f':'h6','inside8f1':'h8','lib-4f':'lib'};
const loader=new GLTFLoader(); let floors,renderer,scene,camera,control,active,nav,serial=0,mode='walk',choice=select.value;
let walker={x:0,y:0,z:0,yaw:0,pitch:0}, held=null,repeat=null,drag=null, tap=null;
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
let modelRevision;
const get=async(name)=>{
 const suffix=name==='floors'?'':('?rev='+encodeURIComponent(modelRevision)+(pairedGroundFloor(name)?'-link1':''));
 const r=await fetch('./floors/'+name+'.bin'+suffix,name==='floors'?{cache:'no-cache'}:undefined);if(!r.ok)throw Error('floor '+r.status);
 const b=new Uint8Array(await r.arrayBuffer()); return b[0]===31&&b[1]===139?gunzipSync(b):b;};
const readGrid=s=>{const a=atob(s),out=new Uint16Array(a.length/2);for(let i=0;i<a.length;i+=2)out[i/2]=a.charCodeAt(i)|a.charCodeAt(i+1)<<8;return out;};
function sampleGrid(n,x,z){
 const [x0,z0,w,d,step]=n.info.gr,i=Math.round((x-x0)/step),j=Math.round((z-z0)/step);
 if(i<0||j<0||i>=w||j>=d)return null;const h=n.grid[j*w+i]; return h===65535?null:n.info.base+h/100-25;
}
const sample=(n,x,z,id=choice)=>n.parts?linkedHeight(n.parts,sampleGrid,id,x,z):sampleGrid(n,x,z);
function cameraWalk(){
 const c=Math.cos(walker.pitch),{x,y,z,yaw,pitch}=walker,h=y+1.57;camera.position.set(x,h,z);
 camera.lookAt(x+Math.sin(yaw)*c,h+Math.sin(pitch),z-Math.cos(yaw)*c);
 viewer.dataset.position=[x.toFixed(3),y.toFixed(3),z.toFixed(3)].join(',');
 viewer.dataset.yaw=yaw.toFixed(3);
}
function fromLocal(p,[u,v,h]){
 const [x,z,y]=p.origin,a=p.angle,c=Math.cos(a),s=Math.sin(a);
 return [x+c*u-s*v,y+h,-z-s*u-c*v];
}
function atConnector(){
 if(!nav?.parts)return;
 const hq=choice===groundLink.hq,x=groundLink.x+(hq?3.18:-.62),z=groundLink.z,y=sample(nav,x,z);
 if(y===null)return;
 walker={x,y,z,yaw:hq?-Math.PI/2:Math.PI/2,pitch:0};
 mode='walk';applyMode();
}
function goFeature(key){
 if(!nav)return false;
 const presets={
  'return-stair':['1h-4f',[1.06,13.15,0],[1.06,17.8,0],-.30],
  'toktok-front':['lib-4f',[12.24,12.43,0],[17.5,12.43,0],-.095],
  atrium:['1h-1f',[12.20,5.50,0],[15.08,8.565,0],.40],
  lounge:['1h-1f',[25.0,15.0,0],[26.0,12.928,0],.06],
  'design-passage':['lib-1f',[27.20,19.04,0],[27.20,15.80,0],-.04],
  'terrace-plants':['lib-1f',[30.65,4.82,0],[30.65,6.84,0],-.31],
  'stair-left':['lib-1f',[16.32,22.51,0],[21.48,22.51,0],.18],
  'stair-right':['lib-1f',[27.12,20.10,0],[22.18,20.10,0],.18],
 };
 const spot=presets[key==='stair'?'stair-right':key];if(!spot||spot[0]!==choice)return false;
 const [,local,target,pitch]=spot,[x,,z]=fromLocal(nav.info,local),[tx,,tz]=fromLocal(nav.info,target);
 const y=sample(nav,x,z);if(y===null)return false;
 walker={x,y,z,yaw:Math.atan2(tx-x,z-tz),pitch};
 mode='walk';applyMode();return true;
}
function reset(door=true){
 if(!nav)return;
 let [x,y,z,yaw]=nav.info.spawn;
 if(choice==='inside8f1'&&door){const a=fromLocal(nav.info,[17.25,-1.65,0]),b=fromLocal(nav.info,[17.25,3.88,0]);
   if(sample(nav,a[0],a[2])!==null){[x,y,z]=a;yaw=Math.atan2(b[0]-x,-(b[2]-z));}}
 let py=sample(nav,x,z);
 if(py===null){
  const [x0,z0,w,d,step]=nav.info.gr;
  const ix=Math.round((x-x0)/step),iz=Math.round((z-z0)/step);
  let nearest=Infinity,best=null;
  for(let dz=-20;dz<=20;dz++)for(let dx=-20;dx<=20;dx++){
   const X=x0+(ix+dx)*step,Z=z0+(iz+dz)*step,H=sample(nav,X,Z);
   if(H===null)continue;const gap=Math.hypot(dx,dz)+3*Math.abs(H-y);
   if(gap<nearest){nearest=gap;best=[X,H,Z];}
  }
  if(best)[x,py,z]=best;
 }
 walker={x,y:py??y,z,yaw,pitch:0}; cameraWalk();
}
function activateGroundFloor(id) {
 if(nav?.parts?.[id]&&id!==choice){choice=id;select.value=id;Object.assign(nav,nav.parts[id]);viewer.dataset.model=id;ui();}
}
function go(dir,amount=.19){
 if(mode!=='walk'||!nav||viewer.dataset.state!=='ready')return;
 const f=dir==='forward'?1:dir==='back'?-1:0, s=dir==='right'?1:dir==='left'?-1:0;
 const dx=(Math.sin(walker.yaw)*f+Math.cos(walker.yaw)*s)*amount,dz=(-Math.cos(walker.yaw)*f+Math.sin(walker.yaw)*s)*amount;
 const tryPos=(x,z)=>{const y=sample(nav,x,z);if(y===null||Math.abs(y-walker.y)>.40)return false;Object.assign(walker,{x,y,z});return true;};
 if(!tryPos(walker.x+dx,walker.z+dz))tryPos(walker.x+dx,walker.z)||tryPos(walker.x,walker.z+dz);
 if(nav.parts && Math.abs(walker.x-groundLink.x)<=groundLink.gap && Math.abs(walker.z-groundLink.z)<=groundLink.halfWidth)
  activateGroundFloor(groundFloorAt(walker.x));
 cameraWalk();
}
function initialize(){
 if(renderer)return;
 try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'default'});viewer.dataset.renderer='webgl';}
 catch{renderer=new SoftwareView();viewer.dataset.renderer='canvas2d';}
 renderer.setPixelRatio(Math.min(1.30,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;
 const cv=renderer.domElement;cv.setAttribute('aria-label','터치로 보는 전체 실내');viewer.append(cv);
 scene=new T.Scene();scene.background=new T.Color(0xc4c5bb);
 const lamp=new T.DirectionalLight(0xfff7ea,1.2);lamp.position.set(-25,35,18);
 scene.add(new T.HemisphereLight(0xfaf8f1,0xafb1a9,1.62),lamp);
 camera=new T.PerspectiveCamera(66,1,.024,600);
 control=new OrbitControls(camera,cv);control.enableDamping=false;control.rotateSpeed=.55;control.zoomSpeed=.85;control.panSpeed=.6;control.minDistance=.3;control.maxDistance=300;
 control.maxPolarAngle=Math.PI*.495;control.enabled=false;
 const size=()=>{if(!viewer.hidden&&viewer.clientHeight>0){camera.aspect=viewer.clientWidth/viewer.clientHeight;camera.updateProjectionMatrix();renderer.setSize(viewer.clientWidth,viewer.clientHeight,false);}};
 new ResizeObserver(size).observe(viewer);size();
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('3D 화면이 멈췄어. 이 페이지를 새로 열어줘.');});
 cv.addEventListener('pointerdown',e=>{if(mode==='overview'){if(e.isPrimary)tap=[e.pointerId,e.clientX,e.clientY];else tap=null;return;}if(mode!=='walk'||!nav)return;e.preventDefault();drag=[e.pointerId,e.clientX,e.clientY];cv.setPointerCapture(e.pointerId);});
 cv.addEventListener('pointermove',e=>{if(mode!=='walk'||drag?.[0]!==e.pointerId)return;
  walker.yaw-=(e.clientX-drag[1])*.006;walker.pitch=clamp(walker.pitch-(e.clientY-drag[2])*.005,-1.25,1.25);
  drag=[e.pointerId,e.clientX,e.clientY];cameraWalk();
 });
 const end=e=>{
  if(drag?.[0]===e.pointerId)drag=null;
  if(mode==='overview'&&tap?.[0]===e.pointerId&&e.type==='pointerup'&&Math.hypot(e.clientX-tap[1],e.clientY-tap[2])<8){
   const b=cv.getBoundingClientRect(),caster=new T.Raycaster();caster.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);
   const point=caster.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-nav.info.base),new T.Vector3());
   if(point){
    const [, , , ,step]=nav.info.gr;let best=null,dist=Infinity;
    for(let iz=-3;iz<=3;iz++)for(let ix=-3;ix<=3;ix++){
     const dx=ix*step,dz=iz*step,gap=Math.hypot(dx,dz);
     const x=point.x+dx,z=point.z+dz,id=nav.parts&&sample(nav,x,z,choice)===null?pairedGroundFloor(choice):choice;
     const y=sample(nav,x,z,id);
     if(y!==null&&gap<dist){dist=gap;best=[x,y,z,id];}
    }
    if(best){[walker.x,walker.y,walker.z]=best;activateGroundFloor(best[3]);walker.pitch=0;mode='walk';applyMode();}
   }
  }
  tap=null;
 };cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
 renderer.setAnimationLoop(()=>{if(!viewer.hidden&&active){if(mode==='overview')control.update();if(renderer instanceof SoftwareView)renderer.depthFloor=mode==='walk'?choice:null;renderer.render(scene,camera);}});
}
function openRoof(flag){
 active?.traverse(m=>{if(m.isMesh&&m.userData.overhead)m.visible=!flag;});
 if(renderer?.cache&&active){renderer.cache.delete(active);renderer.last='';renderer.overheadY=flag?nav.info.base+2.06:undefined;}
 else if(renderer)renderer.clippingPlanes=flag?[new T.Plane(new T.Vector3(0,-1,0),nav.info.base+2.06)]:[];
}
function top(){
 if(!nav||!active)return;
 const bounds=nav.parts?new T.Box3().setFromObject(active,true):new T.Box3(new T.Vector3(...nav.info.bounds[0]),new T.Vector3(...nav.info.bounds[1]));
 const min=bounds.min,max=bounds.max,mid=min.clone().lerp(max,.5),s=max.clone().sub(min);
 const scale=Math.max(s.x,s.z,3)*.58/Math.min(camera.aspect,1);
 camera.fov=58;camera.position.copy(mid).add(new T.Vector3(scale*.44,scale*1.48,scale*.55));
 control.target.copy(mid);camera.updateProjectionMatrix();control.update();
}
function ui(){
 const label=select.selectedOptions[0]?.textContent||'실내';
 by('place').textContent=nav?.info?.label||label;by('limit').textContent=nav?.info?.limited?'모델링된 입구·승강장 구역':'모델링된 층 전체';
 by('detail').textContent=detail[choice]||'';
 const pic=cmp[choice];by('compare').hidden=!pic;by('connector').hidden=!pairedGroundFloor(choice);
 by('library-stairs').hidden=choice!=='lib-1f'||!nav;
 by('upper-feature').hidden=!nav||!['1h-4f','lib-4f'].includes(choice);
 by('pictures').hidden=mode!=='compare';viewer.hidden=mode==='compare';
 by('move').hidden=mode!=='walk'||viewer.dataset.state==='error';
 for(const k of ['walk','overview','compare'])by(k).setAttribute('aria-pressed',String(mode===k));
 if(pic&&mode==='compare'){
  by('picture').src='./media/'+pic+'.jpg';by('compare-image').href=by('picture').src;
  by('picture').alt=label+' 수정 전후';}
 by('touch').hidden=mode==='compare';
 by('touch').textContent=mode==='overview'?'위에서 실내 배치를 잘라 본 화면이야. 가고 싶은 바닥을 누르면 그 위치에서 볼 수 있어.':'화면을 밀어 고개를 돌리고, 아래 버튼을 눌러 이동해.';
}
function applyMode(){
 ui();if(!active||viewer.hidden)return;control.enabled=mode==='overview';openRoof(mode==='overview');
 if(mode==='overview')top();else{camera.fov=66;camera.updateProjectionMatrix();cameraWalk();}
 viewer.dataset.view=mode;
}
function fallback(msg){viewer.dataset.state='error';by('status').textContent=msg;ui();}
async function load(){
 const id=choice,t=++serial;nav=null;if(mode==='compare'&&!cmp[id])mode='walk';ui();
 if(mode==='compare')return;
 viewer.dataset.state='loading';by('status').textContent='층 전체 실내 모델을 불러오는 중…';
 try{
  initialize();
  if(!floors){
   const meta=JSON.parse(new TextDecoder().decode(await get('floors')));
   if(!/^[a-f0-9]{40}$/.test(meta.source)||!meta.floors)throw Error('invalid model revision');
   modelRevision=meta.source;viewer.dataset.modelRevision=modelRevision;floors=meta.floors;
  }
  const info=floors[id];if(!info)throw Error('unknown floor');
  const pair=pairedGroundFloor(id),ids=pair?[id,pair]:[id];
  const models=await Promise.all(ids.map(async key=>{
    const data=await get(key);
    return (await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')).scene;
  }));
  if(t!==serial){for(const model of models)drop(model);return;}
  if(active){scene.remove(active);drop(active);}
  active=pair?new T.Group().add(...models):models[0];
  nav={info,grid:readGrid(info.grid)};
  if(pair)nav.parts=Object.fromEntries(ids.map(k=>[k,{info:floors[k],grid:readGrid(floors[k].grid)}]));
  scene.add(active);
  reset();viewer.dataset.state='ready';viewer.dataset.model=id;
  if(focusConnector&&pair){focusConnector=false;atConnector();}
  else if(focusFeature&&goFeature(focusFeature)){focusFeature=null;}
  else applyMode();
 }catch(e){if(t===serial){viewer.dataset.reason=e.message;fallback('실내 모델을 불러오지 못했어. 실내 이동을 눌러 다시 시도해 줘.');}}
}
function drop(model){
 const gs=new Set(),ms=new Set();model.traverse(m=>{if(m.isMesh){gs.add(m.geometry);for(const x of Array.isArray(m.material)?m.material:[m.material])ms.add(x);}});
 for(const g of gs)g.dispose();for(const m of ms)m.dispose();
}
select.addEventListener('change',e=>{choice=e.target.value;mode='walk';load();});
for(const k of ['walk','overview','compare'])by(k).addEventListener('click',()=>{
 mode=k;if(k!=='compare'&&(!nav||viewer.dataset.state==='error'||viewer.dataset.model!==choice))load();else applyMode();
});
by('reset').addEventListener('click',()=>reset());
by('connector').addEventListener('click',atConnector);
by('upper-feature').addEventListener('click',()=>goFeature(choice==='1h-4f'?'return-stair':'toktok-front'));
for(const key of ['stair-left','stair-right','design-passage','terrace-plants'])by(key).addEventListener('click',()=>goFeature(key));
function stop(){clearInterval(repeat);repeat=null;held=null;}
for(const b of document.querySelectorAll('[data-move]')){
 const k=b.dataset.move;
 b.addEventListener('pointerdown',e=>{e.preventDefault();stop();b.setPointerCapture(e.pointerId);held=k;go(k,.22);repeat=setInterval(()=>go(k,.12),85);});
 b.addEventListener('pointerup',stop);b.addEventListener('pointercancel',stop);b.addEventListener('lostpointercapture',stop);
 b.addEventListener('click',e=>{if(e.detail===0)go(k,.22);});
}
window.addEventListener('blur',stop);
window.addEventListener('keydown',e=>{
 if(mode!=='walk'||e.target.tagName==='SELECT')return;
 const d={ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',w:'forward',s:'back',a:'left',d:'right'}[e.key];
 if(d){e.preventDefault();go(d,.22);}
});
const url=new URLSearchParams(location.search),floor=url.get('floor');
let focusConnector=url.get('spot')==='link',focusFeature=url.get('spot');
if([...select.options].some(x=>x.value===floor)){select.value=floor;choice=floor;}
if(url.get('view')==='overview')mode='overview';
load();
