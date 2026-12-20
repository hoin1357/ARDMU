import {isIOS,legacyIOS} from './ios-compat.js';
import {createDonggraeView} from './donggrae-view.mjs';
import {refineH23PhotoExteriors} from './photo-exteriors-h23-v42.mjs';
import {applyH67PhotoV42} from './h67-photo-v42.mjs';
import {restoreHall1PlazaFacing} from './h1-plaza-facing-v42.mjs';
import {applyH45ExteriorPhotoV42} from './photo-h45-v42.mjs';
import {applyHall8StairFinish} from './hall8-stair-finish-v42.mjs';
import {restoreCentralPlazaSettsV42} from './plaza-east-pavers-v42.mjs';
import {applyPlazaPavingPhotoV42} from './plaza-paving-photo-v42.mjs';
import {installInteriorViewMasks,flightInterior} from './interior-view-v41.mjs';
import {masks as interiorMaskData} from './interior-mask-data-v41.mjs';
import {roomMasks,restoreEntranceGlass,restoreFloorFinishes} from './interior-photo-v47.mjs';
import {bindCampusEntries} from './campus-entries-v48.mjs';
import {fitCampusJoins} from './campus-joins-v48.mjs';
import {fitSurvey} from './survey-fit-v49.mjs';
import {batchPaint,fitExterior} from './exterior-fit-v54.mjs';
import {restoreHall6Rear} from './hall6-rear-v40.mjs';
import {restorePlazaModel} from './hq4-plaza-v40.mjs';
import {restoreH3OperableGlass} from './h3-operable-glass-v43.mjs';
import {applyHall8GroundRestore} from './hall8-ground-v40.mjs';
import {applyHall4RearRestore} from './hall4-rear-v40.mjs';
import {restoreHall6FieldNet} from './field-net-v40.mjs';
import {applyHall1AtriumRestore,isHall1AtriumView} from './hall1-atrium-v40.mjs';
import {Scene,Color,WebGLRenderer,PerspectiveCamera,OrthographicCamera,HemisphereLight,DirectionalLight,Vector3,Box3,Frustum,Matrix4,BufferAttribute,InterleavedBuffer,InterleavedBufferAttribute,DynamicDrawUsage,MathUtils,SRGBColorSpace,Spherical,MOUSE,TOUCH,BackSide,DoubleSide} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import {campusHomeDirection,campusHomeFit,fitBusApproach,overviewOpeningDistance} from './campus-framing.js';
import {applyNeighborhoodSurfaces} from './neighborhood-surfaces.mjs';
import roofLayout from './roof-layout.mjs';
import {applyAnyangcheonV38} from './anyangcheon-v38.mjs';
import {applyDomeDetail} from './dome-detail-v38.mjs';
import {SoftwareOrbit} from './software.js';
import {bindNeighborhoodLegend} from './neighborhood-legend.js';
import {coverageFromSurfaces} from './neighborhood-coverage.mjs';
import {displayPlan,initialQuality,renderLimit,watchDisplayScale} from './zoom-quality.js';
import {setupWalkControls,setViewData} from './walk-controls.js';
import {makeDoorDrawCache,prepareMovingLayers} from './door-draw-cache.js';
import {lightCampus} from './daylight-v60.mjs';
import {afterHours,nightCircuit} from './night-light.mjs';
import {finishInteriors} from './interior-surfaces-v60.mjs';
import {finishRoomLights} from './interior-light-v60.mjs';
import {eveningLights} from './evening-lights-v60.mjs';
import {finishMasonry} from './masonry-v60.mjs';
import {finishVegetation} from './vegetation-v60.mjs';
import {finishWindows} from './window-surfaces-v60.mjs';
import {finishGround} from './ground-surfaces-v60.mjs';
import {addPlazaWater,plazaWaterWalk} from './plaza-water-v60.mjs';
import {createBusRoute} from './bus-route.mjs';
import {finishNeighborhood} from './neighborhood-v60.mjs';
const $=id=>document.getElementById(id),v=$('viewer'),stage=$('stage'),select=$('building'),layer=$('markers'),q=new URLSearchParams(location.search),clamp=MathUtils.clamp;
const scene=new Scene();scene.background=new Color(0xe7eeeb);
const sky=new HemisphereLight(0xfffcef,0xb1c4bd,1.76);scene.add(sky);
const sun=new DirectionalLight(0xfff9ec,1.52);sun.position.set(-115,195,114);scene.add(sun);
let interiorLight=false,daylight;
function lightRoom(inside){
 if(scene.userData.nightGame&&scene.userData.evening!==afterHours(scene))applyEvening(afterHours(scene));
 if(daylight)return daylight.update(inside,cam);
 if(inside===interiorLight)return;
 interiorLight=inside;
 // Match the reviewed floors' light rig while standing inside.
 sky.color.setHex(inside?0xfaf8f1:0xfffcef);sky.groundColor.setHex(inside?0xafb1a9:0xb1c4bd);sky.intensity=inside?1.62:1.76;
 sun.color.setHex(inside?0xfff7ea:0xfff9ec);sun.intensity=inside?1.2:1.52;
 if(inside)sun.position.set(-25,35,18);else sun.position.set(-115,195,114);
 sun.updateMatrixWorld(true);
}
const structure=q.has('structure'),perspective=new PerspectiveCamera(45,1,.05,1400);
if(!structure)document.body.classList.add('campus');
let applyEvening,wasEvening,resizeBuffer,setOutdoor,detailTimer,sharpView=false;
const graphics=$('quality'),qualityToggle=$('qualityToggle'),qualityMenu=$('qualityMenu'),qualityPicker=$('qualityPicker');
function setQuality(value){
 const low=scene.userData.lowPower=value==='low';
 const mode=low?'low':'pc',label=low?'저사양 모드':'PC 모드';
 v.dataset.quality=graphics.value=mode;
 if(qualityToggle){
  qualityToggle.firstElementChild.textContent=label;
  qualityToggle.setAttribute('aria-label','그래픽 설정, '+label);
 }
 if(qualityMenu){
  for(const b of qualityMenu.querySelectorAll('button[data-quality]')){
   if(b.dataset.quality===mode)b.setAttribute('aria-current','true');
   else b.removeAttribute('aria-current');
  }
 }
 for(const b of v.querySelectorAll('button[data-quality]'))b.setAttribute('aria-pressed',String(b.dataset.quality===mode));
 daylight?.setQuality(low);
 setOutdoor?.(scene.userData.evening,low);
 doorDraw?.setQuality(low,scene);
 walkControl.setQuality();
 resizeBuffer?.();
 schedule();
}
function setupQualityMenu(){
 if(!qualityToggle||!qualityMenu||!qualityPicker)return;
 graphics.hidden=true;qualityToggle.hidden=false;
 const items=[...qualityMenu.querySelectorAll('button[data-quality]')];
 function open(on){
  qualityMenu.hidden=!on;
  qualityToggle.setAttribute('aria-expanded',String(on));
 }
 qualityToggle.onclick=()=>open(qualityMenu.hidden);
 qualityMenu.onclick=e=>{
  const item=e.target.closest('button[data-quality]');
  if(!item)return;
  open(false);
  chooseQuality(item.dataset.quality);
  if(!walkControl.active())qualityToggle.focus({preventScroll:true});
 };
 function dismiss(e){if(!qualityMenu.hidden&&!qualityPicker.contains(e.target))open(false);}
 document.addEventListener('pointerdown',dismiss);
 document.addEventListener('focusin',dismiss);
 qualityPicker.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!qualityMenu.hidden){
   e.preventDefault();open(false);qualityToggle.focus({preventScroll:true});return;
  }
  if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  if(qualityMenu.hidden&&!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  const i=items.indexOf(e.target);
  if(i<0){open(true);(qualityMenu.querySelector('[aria-current]')||items[0]).focus();return;}
  const next={ArrowUp:i-1,ArrowDown:i+1,Home:0,End:items.length-1}[e.key];
  items[clamp(next,0,items.length-1)].focus();
 });
}
if(!structure)setupQualityMenu();
let otherQualityReady=false;
async function chooseQuality(value){
 if(!ready)return;
 try{localStorage.setItem('dmu-graphics',value);}catch{}
 if(q.has('quality')){
  const url=new URL(location.href);
  url.searchParams.set('quality',value);
  try{history.replaceState(null,'',url);}catch{}
 }
 if(v.dataset.quality===value)return;
 // Link the second set of lighting programs in parallel before its first
 // draw. A synchronous first draw can block input for several seconds.
 if(doorDraw&&!otherQualityReady){
  const wait=$('wait'),header=document.querySelector('header'),main=document.querySelector('main');
  ready=false;v.dataset.state='switching';
  header.inert=main.inert=true;
  wait.classList.add('switching');wait.hidden=false;
  try{
   await phase(0,(value==='low'?'저사양':'PC')+' 모드로 전환 중');
   setQuality(value);
   await doorDraw.compile(scene,cam,pause);
   otherQualityReady=true;
  }finally{
   wait.hidden=true;wait.classList.remove('switching');
   header.inert=main.inert=false;
   ready=true;v.dataset.state='ready';schedule();
  }
 }else setQuality(value);
 if(walkControl.active()&&!scene.userData.nightGame)renderer.domElement.focus({preventScroll:true});
}
graphics.onchange=()=>chooseQuality(graphics.value);
v.addEventListener('click',e=>{
 const button=e.target.closest('button[data-quality]');
 if(button)chooseQuality(button.dataset.quality);
});
function setupEvening(update){
 const button=$('timeOfDay');
 function apply(evening){
  scene.userData.evening=evening;
  if(!scene.userData.nightGame)document.querySelector('a.seal').href=evening?'../?time=evening':'../';
  document.body.classList.toggle('evening',evening);
  button.querySelector('span').textContent=evening?'낮':'저녁';
  button.title=button.querySelector('span').textContent+'으로 전환';
  button.setAttribute('aria-label',button.title);
  update?.(evening);
  doorDraw?.invalidate();
  schedule();
 }
 button.onclick=()=>{
  apply(!scene.userData.evening);
  const url=new URL(location.href);
  if(scene.userData.evening)url.searchParams.set('time','evening');else url.searchParams.delete('time');
  try{history.replaceState(null,'',url);}catch{}
  if(walkControl.active())renderer.domElement.focus({preventScroll:true});
 };
 button.hidden=false;
 applyEvening=apply;
 apply(q.get('time')==='evening');
}
let cam=perspective,renderer,orbit,model,world,campusBox,contextBox,bounds=new Map(),spots=new Map(),selected='campus',ready=false,pending=false,tags=true,autoFrame=true,boxRadius=100,canvasFallback=false,resize;
let stopDisplayScale=null,doorDraw=null,hall1AtriumSkin=null,hall4RearRestore=null,interiorViewMasks=null,h1PlazaFacing=null,h23Photo=null;
const neighborhoodLegend=bindNeighborhoodLegend({showExterior:()=>{if(ready&&contextBox)focus('all');},showDetail:id=>{if(ready&&spots.has(id))focus(id);}});
let openingFrame=false;
// Roof samples are already loaded for the photo layer; read their bounds once
// for the neighbourhood's opening composition, without touching scene geometry.
const domeBounds=new Box3(),domePoint=new Vector3();
for(const p of roofLayout.dome||[])if(validVec(p))domeBounds.expandByPoint(domePoint.fromArray(p));
if(!domeBounds.isEmpty())domeBounds.min.y=Math.min(0,domeBounds.min.y);
const floorBoxes=[],drawFrustum=new Frustum(),vpMatrix=new Matrix4();
const cellFrustum=new Frustum();
let cellRevision=0;
// Only paired triangles that actually form a solid rectangle can hide a
// building. Never extrapolate across gaps between walls, doors or windows.
const walls=new Map(),blockers=[],blockEye=new Vector3();
let blockZone,blockRevision=0;
function collectWalls(o,floor){
 const g=o.geometry,m=o.material,ix=g.index,p=g.attributes.position;
 if(!ix||!m.isMeshStandardMaterial||m.transparent||m.alphaTest||!m.depthWrite||!m.visible||
    m.side===BackSide||o.matrixWorld.determinant()<=0||o.userData.dmuViewVisibility||
    !(floor==='outside'?/^(Exterior paint · |exterior_)/.test(o.name):/^(geometry_|overhead_|B307 |Fittings |Survey )/.test(o.name)))return;
 const list=walls.get(floor)||[];
 walls.set(floor,list);
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),d=new Vector3(),u=new Vector3(),v=new Vector3(),n=new Vector3();
 const point=(q,i)=>q.fromBufferAttribute(p,ix.getX(i)).applyMatrix4(o.matrixWorld);
 const minArea=floor==='outside'?40:4,tri=[a,b,c],q=new Vector3();
 const end=Math.min(ix.count,g.drawRange.start+g.drawRange.count);
 for(let i=g.drawRange.start;i+5<end;i+=3){
  point(a,i);point(b,i+1);point(c,i+2);
  n.crossVectors(u.subVectors(b,a),v.subVectors(c,a));
  if(n.lengthSq()<minArea*minArea)continue;
  // Locate the right angle and match the other half across the diagonal.
  for(let j=0;j<3;j++){
   const origin=tri[j],x=tri[(j+1)%3],y=tri[(j+2)%3];
   u.subVectors(x,origin);v.subVectors(y,origin);
   if(Math.abs(u.dot(v))>.001||u.lengthSq()<1||v.lengthSq()<1)continue;
   const opposite=d.copy(x).add(v);
   const next=i+3;
   for(let k=0;k<3;k++){
    if(!point(q,next+k).equals(y)||!point(q,next+(k+1)%3).equals(x)||
       point(q,next+(k+2)%3).distanceToSquared(opposite)>1e-8)continue;
    list.push({o,g,origin:origin.clone(),normal:n.clone().normalize(),width:u.length(),height:v.length(),
     u:u.clone().normalize(),v:v.clone().normalize(),bounds:new Box3().setFromPoints([a,b,c,d])});
    i+=3;break;
   }
   break;
  }
 }
}
const eyeOffset=new Vector3();
function updateBlockers(zone){
 const wallSet=walls.get(zone);
 const inside=zone?.startsWith('floor:');
 const margin=inside?.2:1;
 if(blockZone===zone&&(!wallSet||blockEye.distanceToSquared(cam.position)<margin*margin))return;
 blockZone=zone;blockEye.copy(cam.position);blockers.length=0;blockRevision++;cellRevision++;
 if(!wallSet)return;
 const near=[];
 for(const wall of wallSet){
  const {o,g,origin,normal,bounds,width,height}=wall;
  const dist=bounds.distanceToPoint(blockEye);
  if(dist>(zone==='outside'?42:13)||!o.visible||o.geometry!==g||!o.material.visible)continue;
  const depth=normal.dot(eyeOffset.subVectors(blockEye,origin));
  if(Math.abs(depth)<margin+Math.max(.25,cam.near*4)||depth<0&&o.material.side!==DoubleSide)continue;
  wall.score=Math.min(width,dist*2)*Math.min(height,dist*2)*Math.abs(depth)/(dist*dist*dist);
  near.push(wall);
 }
 near.sort((a,b)=>b.score-a.score);
 for(const {origin,normal,u,v,width,height,bounds} of near){
  // More nearby walls can block different parts of the exterior from
  // a corridor. Keep the cheaper short list for outdoor camera motion.
  if(blockers.length>=(inside?20:8))break;
  if(obscured(bounds))continue;
  eyeOffset.subVectors(blockEye,origin);
  const n=normal.clone(),h=Math.abs(n.dot(eyeOffset));
  if(n.dot(eyeOffset)<0)n.negate();
  const planes=[];
  function plane(dir,offset){planes.push({x:dir.x,y:dir.y,z:dir.z,c:dir.dot(origin)+offset+.015});}
  plane(n.clone().negate(),0);
  // Narrow each shadow volume for every eye within the reuse radius.
  // Test the whole box against all five planes, never just its centre.
  function edge(axis,offset){
   const d=axis.dot(eyeOffset)-offset-margin-.015;
   plane(axis.clone().addScaledVector(n,-d/(h+(d>0?margin:-margin))),offset);
  }
  edge(u,0);edge(u.clone().negate(),-width);edge(v,0);edge(v.clone().negate(),-height);
  blockers.push(planes);
 }
}
function obscured({min,max}){
 next:for(const planes of blockers){
  for(const {x,y,z,c} of planes){
   if(x*(x>0?min.x:max.x)+y*(y>0?min.y:max.y)+z*(z>0?min.z:max.z)<c)continue next;
  }
  return true;
 }
 return false;
}
function inCell(cell){
 const {box,range}=cell;
 if(!cellFrustum.intersectsBox(box))return false;
 if(range&&range!==Infinity&&box.distanceToPoint(cam.position)>=range)return false;
 if(!blockers.length)return true;
 if(cell.tested!==blockRevision){
  cell.tested=blockRevision;
  cell.hidden=obscured(box);
 }
 return !cell.hidden;
}
// Keep a metre of overlap so footsteps, head bob and idle game ticks can
// reuse the same index buffers. Turning or changing the lens refreshes them.
function updateCellFrustum(){
 for(let i=0;i<6;i++){
  const a=drawFrustum.planes[i],b=cellFrustum.planes[i];
  if(cellRevision&&a.normal.distanceToSquared(b.normal)<1e-12&&Math.abs(a.constant+1-b.constant)<.95)continue;
  cellFrustum.copy(drawFrustum);
  for(const plane of cellFrustum.planes)plane.constant+=1;
  cellRevision++;
  break;
 }
}
// Survey faces are packed in construction order. Cull contiguous runs
// beyond the frustum, keeping a single draw per material.
// Keep the full range for reflections, the sun bake and picking.
function clipFixedRuns(o,g,inside,bounds){
 if(o.material.transparent||Array.isArray(o.material)||
    Object.hasOwn(o,'onBeforeRender')||Object.hasOwn(o,'onAfterRender'))return;
 const positions=g.attributes.position,index=g.index;
 const {start,count}=g.drawRange,end=Math.min(start+count,index?.count??positions.count);
 const span=Math.max(bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z);
 const sparse=!structure&&(!index||end-start<2400)&&span>(inside?5:32);
 if(!sparse&&end-start<2400)return;
 // Indoor batches are already ordered by fixture. Short runs preserve
 // the original face order while separating adjacent rooms.
 const step=(inside?32:64)*3,boxes=[],p=new Vector3();
 // Exterior meshes are sorted by paint, so consecutive triangles can
 // belong to opposite ends of campus. Build a second index in world cells.
 // Keep the source index intact for PC rendering, picking and collisions.
 const cells=(index&&!inside||sparse)&&!structure?new Map():null;
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),ab=new Vector3(),ac=new Vector3();
 function addFace(i){
  a.fromBufferAttribute(positions,index?index.getX(i):i).applyMatrix4(o.matrixWorld);
  b.fromBufferAttribute(positions,index?index.getX(i+1):i+1).applyMatrix4(o.matrixWorld);
  c.fromBufferAttribute(positions,index?index.getX(i+2):i+2).applyMatrix4(o.matrixWorld);
  // At 540p a 0.05 m² face covers about one pixel from 100 metres.
  // Use the nearest point of the cell so large surfaces stay continuous.
  const area4=sparse?Infinity:ab.subVectors(b,a).cross(ac.subVectors(c,a)).lengthSq();
  const range=area4<.0001?32:area4<.01?96:area4<.36?220:Infinity;
  const x=Math.floor((a.x+b.x+c.x)/60),z=Math.floor((a.z+b.z+c.z)/60);
  const key=((x*65536+z)*256)+(range===Infinity?0:range);
  let cell=cells.get(key);
  if(!cell){cell={box:new Box3(),range,parts:new Map()};cells.set(key,cell);}
  cell.box.expandByPoint(a).expandByPoint(b).expandByPoint(c);
  // Keep the original distance threshold for the whole block. Split by
  // centroid in 3D only for visibility, including the storeys above us.
  const size=inside?3:5;
  const region=(Math.floor((a.x+b.x+c.x)/(3*size))*65536+Math.floor((a.z+b.z+c.z)/(3*size)))*256+Math.floor((a.y+b.y+c.y)/(3*size));
  let part=cell.parts.get(region);
  if(!part){part={box:new Box3(),faces:[]};cell.parts.set(region,part);}
  part.box.expandByPoint(a).expandByPoint(b).expandByPoint(c);
  if(!sparse)part.faces.push(i);
 }
 if(cells)for(let i=start;i<end;i+=3)addFace(i);
 // Shop fronts and roof tiles share a wide bounding box across unrelated
 // blocks. Reject the whole draw only if every local run misses the view.
 const regions=sparse?Array.from(cells.values()).flatMap(cell=>Array.from(cell.parts.values(),part=>part.box)):null;
 if(sparse)cells.clear();
 function inView(){
  if(highView||o.geometry!==g)return true;
  // This draw is indivisible. A wall hiding one region must not remove
  // unrelated silhouettes at the fog cutoff in the same draw.
  for(const box of regions)if(cellFrustum.intersectsBox(box))return true;
  return false;
 }
 if(end-start<2400)return inView;
 for(let k=start;k<end;k+=step){
  const b=new Box3(),stop=Math.min(end,k+step);
  for(let i=k;i<stop;i++)b.expandByPoint(p.fromBufferAttribute(positions,index?index.getX(i):i));
  boxes.push(b.applyMatrix4(o.matrixWorld));
 }
 function trim(frustum){
  let first=0,last=boxes.length;
  while(first<last&&!frustum.intersectsBox(boxes[first]))first++;
  while(first<last&&!frustum.intersectsBox(boxes[last-1]))last--;
  const begin=Math.min(end,start+first*step);
  g.setDrawRange(begin,Math.min(end,start+last*step)-begin);
 }
 // Large batches span several blocks. Trimming just the ends leaves most
 // of the streets in a corridor draw. Pack only the visible index runs,
 // reusing the vertex buffers and leaving the collision mesh untouched.
 let order=index?.array,groups,skyline,roofCount=0;
 if(cells&&!sparse){
  order=new index.array.constructor(end-start);
  groups=[];let cursor=0,limit=0;
  for(const {box,range,parts} of [...cells.values()].sort((a,b)=>b.range-a.range)){
   const begin=cursor,group={box,range,parts:[],tested:-1,hidden:false};
   for(const {box:bounds,faces} of parts.values()){
    const offset=cursor;
    for(const i of faces){
     order[cursor++]=index.array[i];order[cursor++]=index.array[i+1];order[cursor++]=index.array[i+2];
    }
    if(parts.size>1)group.parts.push({box:bounds,indices:order.subarray(offset,cursor),tested:-1,hidden:false});
   }
   group.indices=order.subarray(begin,cursor);
   if(cursor-begin<48)group.parts.length=0;
   if(range===Infinity){roofCount++;limit=cursor;}
   groups.push(group);
  }
  // Reuse a single skyline buffer during rotation. Clip the outer runs
  // without resending vertex indices for each new angle.
  skyline=new BufferAttribute(order.subarray(0,limit),1);
  cells.clear();
 }else if(index)groups=boxes.map((box,i)=>({box,range:Infinity,indices:order.subarray(start+i*step,Math.min(start+(i+1)*step,end)),tested:-1}));
 let packed,used=0,revision=-1,first=0,last=0;
 const selected=[];
 function pack(){
  if(o.geometry!==g)return true;
  if(highView&&skyline){
   first=0;last=skyline.count;
   let i=0,j=roofCount;
   while(i<j&&!drawFrustum.intersectsBox(groups[i].box))first+=groups[i++].indices.length;
   while(i<j&&!drawFrustum.intersectsBox(groups[j-1].box))last-=groups[--j].indices.length;
   return first<last;
  }
  if(revision===cellRevision)return used>0;
  revision=cellRevision;
  let changed=false,n=0;
  for(const group of groups){
   if(!inCell(group))continue;
   if(!group.parts?.length){
    if(selected[n]!==group.indices){changed=true;selected[n]=group.indices;}
    n++;
   }else for(const part of group.parts)if(inCell(part)){
    if(selected[n]!==part.indices){changed=true;selected[n]=part.indices;}
    n++;
   }
  }
  if(!changed&&n===selected.length)return used>0;
  selected.length=n;
  used=0;
  if(!n)return false;
  packed??=new BufferAttribute(new index.array.constructor(end-start),1).setUsage(DynamicDrawUsage);
  for(const indices of selected){
   packed.array.set(indices,used);
   used+=indices.length;
  }
  packed.clearUpdateRanges();packed.addUpdateRange(0,used);packed.needsUpdate=true;
  return true;
 }
 o.onBeforeRender=(_renderer,_scene,camera)=>{
  if(camera!==cam)return;
  if(highView&&skyline&&o.geometry===g){g.setIndex(skyline);g.setDrawRange(first,last-first);}
  else if(packView&&packed&&o.geometry===g){g.setIndex(packed);g.setDrawRange(0,used);}
  else trim(drawFrustum);
 };
 o.onAfterRender=()=>{g.setIndex(index);g.setDrawRange(start,count);};
 // Spot shadows span only a few metres. Clip against the light's own
 // frustum, including casters outside the player's field of view.
 o.onBeforeShadow=(_r,_o,_cam,lightCamera)=>{
  if(lightCamera.userData.localFrustum)trim(lightCamera.userData.localFrustum);
 };
 o.onAfterShadow=o.onAfterRender;
 return index?pack:sparse?inView:null;
}
// Match the GLB's four-byte normal layout after the last geometry edits.
// This cuts the first WebGL upload without touching positions or collision data.
function packStaticNormals(g){
 const n=g.attributes.normal;
 if(!n||n.count<1024||n.itemSize!==3||n.isInterleavedBufferAttribute||!(n.array instanceof Float32Array))return;
 const bytes=new Int8Array(n.count*4);
 for(let i=0,j=0;i<n.array.length;i+=3,j+=4){
  bytes[j]=Math.round(n.array[i]*127);
  bytes[j+1]=Math.round(n.array[i+1]*127);
  bytes[j+2]=Math.round(n.array[i+2]*127);
 }
 g.setAttribute('normal',new InterleavedBufferAttribute(new InterleavedBuffer(bytes,4),3,0,true));
}
// Fixed walls, counters and ceilings are often long, thin batches. Their
// bounding spheres extend across other floors. Test their actual extents
// before submitting them, without changing the walk or flight collision mesh.
function fixedParts(node,inside){
 const parts=[];
 node.traverse(o=>{
  if(!o.isMesh||!o.layers.mask||o.isInstancedMesh||!o.frustumCulled)return;
  let door=false;
  for(let p=o;p&&p!==node;p=p.parent){
   const data=p.userData;
   if(data.dmuLiftCar||data.dmuMovingBall||data.dmuMovingDoor===true)return;
   if(!structure&&!inside&&(data.dmuFloor||p.name.startsWith('DMU_FLOOR_')))return;
   if(data.dmuMovingDoor)door=true;
  }
  const mask=o.layers.mask;
  if(mask!==1&&!door)return;
  const g=o.geometry;
  // Empty ranges retain their geometry for flight collision only.
  if(!g.drawRange.count){o.layers.mask=0;return;}
  if(legacyIOS&&!door)packStaticNormals(g);
  if(!g.boundingBox)g.computeBoundingBox();
  const bounds=g.boundingBox.clone().applyMatrix4(o.matrixWorld);
  // Include the full sweep of a hinged leaf. Lift cars and sliding gates
  // keep the renderer's own dynamic bounds.
  if(door)bounds.expandByScalar(3);
  if(!door&&!structure)collectWalls(o,inside?'floor:'+node.userData.dmuFloor:'outside');
  const pack=door?null:clipFixedRuns(o,g,inside,bounds);
  let reach=Infinity;
  if(!g.boundingSphere)g.computeBoundingSphere();
  const radius=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();
  if(inside&&!door&&!o.material.transparent){
   if(radius<18)reach=25+radius*2;
  }
  const near=door?52:inside?10+radius*3:24+radius*5;
  const far=door?90:o.parent?.name==='Fittings outside'?130:Math.max(30,radius*72);
  parts.push({layers:o.layers,mask,bounds,reach,near:Math.min(near,reach),far,pack});
 });
 return parts;
}
let packView=false,highView=false;
function cull(parts,close){
 for(const {layers,mask,bounds,reach,near,far,pack} of parts){
  const distance=close?near:packView?Math.min(far,reach):reach;
  layers.mask=drawFrustum.intersectsBox(bounds)&&(distance===Infinity||bounds.distanceToPoint(cam.position)<distance)&&
    (!packView||!obscured(bounds)&&(!pack||pack()))?mask:0;
 }
}
let shellParts,setTreeView;
let exteriorFit,streetBus,walkWorld,previousZone;
const previousEye=new Vector3();
function viewZone(travel){
 if(structure||!cam.userData.walk)return travel;
 const eye=cam.userData.walkEye||cam.position;
 // Keep the walked side of a threshold through the small vertical lift-off.
 // Anchor to the last walk position, so a sustained ascent still changes floors.
 if(travel==='flight'&&previousZone&&eye.x===previousEye.x&&eye.z===previousEye.z&&Math.abs(eye.y-previousEye.y)<.6)return previousZone;
 const zone=travel==='flight'?airZone(eye):travel;
 previousEye.copy(eye);previousZone=zone;
 return zone;
}
function airZone(eye){
 const shell=flightInterior(eye);
 if(shell!=='flight'||!walkWorld)return shell;
 // The surveyed shell volumes only cover the atrium and parts of halls 1
 // and 8. Use the registered walk layers for the other interior views.
 const {x,y,z}=eye;
 for(const [id,floor] of walkWorld.floors){
  const h=floor.sample(x,z);
  if(h===null||y<=h||y>h+3.45)continue;
  const zone='floor:'+id;
  for(const p of walkWorld.portals){
   if(p.from!=='outside'||Math.abs(p.heights[0]-h)>.4)continue;
   const dx=x-p.x,dz=z-p.z;
   if(dx*dx+dz*dz>12.25||dx*p.nx+dz*p.nz>=0)continue;
   // The exterior stair landings and upper floors of hall 8 overlap.
   // Keep the active layer until the camera actually crosses the door.
   if(previousZone===zone&&(previousEye.x-p.x)*p.nx+(previousEye.z-p.z)*p.nz<0)continue;
   return 'flight';
  }
  return zone;
 }
 return 'flight';
}
// The game keeps ticking at rest, and an idle walk may not request another
// frame at all. Only camera motion should postpone the sharp frame.
const lastEye=new Vector3(Infinity,0,0),lastLook=perspective.quaternion.clone();
let lastLens;
function deferDetail(){
 clearTimeout(detailTimer);
 detailTimer=setTimeout(()=>{detailTimer=null;schedule();},160);
}
function settledView(low,game){
 if(!low||isIOS||canvasFallback||structure)return false;
 if(!cam.userData.walk)return v.dataset.mode==='orbit'&&!detailTimer;
 if(game&&v.dataset.night!=='walk')return false;
 // Ignore sub-millimetre tails from stair smoothing and head bob.
 if(lastEye.distanceToSquared(cam.position)>1e-6||!lastLook.equals(cam.quaternion)||lastLens!==cam.fov){
  lastEye.copy(cam.position);lastLook.copy(cam.quaternion);lastLens=cam.fov;
  deferDetail();
 }
 return !detailTimer;
}
let lastFog,lastSupply,lastFlood,lastTrail,lastMission;
function updateNightBackdrop(){
 const {supply,trail}=nightCircuit(model);
 const fog=scene.fog.density,flood=model.userData.fieldLight?.value,mission=v.dataset.mission;
 // Refresh the campus for changes in exposure, lamps or the pursuit.
 if(Math.abs(lastFog-fog)>.0001||supply.value!==lastSupply||lastFlood!==flood||
    lastMission!==mission||trail.value.w||lastTrail){
  doorDraw.invalidate();
  lastFog=fog;lastSupply=supply.value;lastFlood=flood;lastMission=mission;lastTrail=trail.value.w;
 }
}
function renderWorld(){
 if(!canvasFallback&&exteriorFit?.pitch?.update())schedule();
 cam.updateMatrixWorld();drawFrustum.setFromProjectionMatrix(vpMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),cam.coordinateSystem,cam.reversedDepth);
 const zone=viewZone(v.dataset.walkZone);
 lightRoom(!!(cam.userData.walk&&zone?.startsWith('floor:')));
 const low=scene.userData.lowPower,game=scene.userData.nightGame;
 const detail=settledView(low,game);
 if(sharpView!==detail){sharpView=detail;resizeBuffer();}
 if(game&&detail)updateNightBackdrop();
 packView=low&&!structure;
 highView=packView&&cam.position.y>175;
 setTreeView?.(highView);
 const close=packView&&cam.userData.walk&&zone!=='flight';
 updateBlockers(close?(zone?.startsWith('floor:')?zone:'outside'):null);
 // Trim behind the fog without changing the projection or the shadow camera.
 if((game||packView&&cam.userData.walk)&&scene.fog?.isFogExp2){
  drawFrustum.planes[4].constant-=Math.max(0,cam.far-(low?2.1:2.8)/scene.fog.density);
 }
 if(packView&&!highView)updateCellFrustum();
 if(shellParts&&!canvasFallback){
  // A game opened directly can return to daylight with only the last
  // corridor's walls enabled. Restore all casters for the first sun map.
  if(renderer.shadowMap.needsUpdate&&sun.shadow.autoUpdate){
   for(const {layers,mask} of shellParts)layers.mask=mask;
  }else cull(shellParts,close);
 }
 if(!canvasFallback)streetBus?.update(cam,drawFrustum,cam.userData.walk?v.dataset.walkPosition:null,cam.userData.walk?zone:null);
 const hall1Room=hall1AtriumSkin&&isHall1AtriumView(cam.userData.walk,zone,cam.position);
 const outdoors=low&&!(cam.userData.walk&&zone?.startsWith('floor:'));
 const floorRange=low?(outdoors?3:game?5:12):game?Math.min(115,1.65/scene.fog.density):115;
 for(const {node,box,parts} of floorBoxes){
  node.visible=drawFrustum.intersectsBox(box)&&(!(hall1Room==='atrium'||hall1Room==='lounge')||node.userData.dmuFloor!=='1h-4f');
  if(!node.visible||!parts||canvasFallback)continue;
  // Keep adjacent rooms across glass and door thresholds. Distant floor
  // groups include their own moving leaves, which bypass static culling.
  // Outdoor ground hides the storeys underneath, even when their roofs
  // touch the path (the auditorium directly under the pitch, for example).
  if((outdoors&&cam.position.y>box.max.y)||box.distanceToPoint(cam.position)>floorRange){node.visible=false;continue;}
  cull(parts,close);
 }
 setViewData(v,'h3OutsideWindowClear',h23Photo?.update(cam.userData.walk,zone)??false);
 setViewData(v,'h1PlazaFacingOutside',h1PlazaFacing?.update(cam.userData.walk,zone)??false);
 const hall1Inside=cam.userData.walk&&(zone==='floor:1h-1f'||zone==='floor:1h-4f'||zone==='floor:lib-1f');
 if(hall1AtriumSkin){hall1AtriumSkin.atrium.visible=!hall1Inside;hall1AtriumSkin.lounge.visible=!hall1Inside;}
 setViewData(v,'interiorV41Hidden',interiorViewMasks?.update(cam.userData.walk,zone,cam.position)||0);
 exteriorFit?.updateHall6(cam.userData.walk&&zone==='floor:6h-1f');
 setViewData(v,'hall1AtriumRestored',!!hall1Room);setViewData(v,'hall1ReviewRoom',hall1Room||'');
 setViewData(v,'hall4RearOutsideFragmentsHidden',hall4RearRestore?.update(cam.userData.walk,zone,cam.position)||0);
 // Doors, traffic and game objects keep moving over the settled campus.
 const atDoor=v.dataset.mode==='walk'&&v.dataset.walkView!=='avatar'&&!!v.dataset.walkDoor;
 const eligible=q.get('doorDraw')!=='full'&&(detail||!game&&!hall1Room&&atDoor);
 if(doorDraw){const used=doorDraw.draw(scene,cam,vpMatrix,eligible,cam.userData.walk&&zone||'',detail);setViewData(v,'doorDraw',used?'cached-color-depth':'scene');}
 else renderer.render(scene,cam,eligible);
}
const campusPolarLimit=Math.PI*.485;
const orbitLabel='캠퍼스 3D 모형. 드래그로 이동, 오른쪽 드래그나 방향키로 회전, 휠로 확대. 터치 화면에서는 한 손가락으로 회전하고 두 손가락으로 이동하거나 확대할 수 있어.';
const dirHome=new Vector3(.76,.88,1.13).normalize(),co=new Vector3(),right=new Vector3(),up=new Vector3(),dv=new Vector3();
function disable(off){for(const id of ['all','zoomIn','zoomOut','home'])$(id).disabled=off;select.disabled=$('placeToggle').disabled=off||bounds.size===0;$('tags').disabled=off||bounds.size===0;}
// Simulate before drawing in the same frame. Input, doors and street traffic
// can all invalidate that frame without queuing a second campus render.
let dirty=false;
function schedule(){dirty=true;requestFrame();}
if(legacyIOS)scene.addEventListener('printready',schedule);
function requestFrame(){
 if(pending||!ready)return;
 pending=true;
 requestAnimationFrame(frame);
}
function frame(t){
 if(!ready){pending=false;return;}
 let moving;
 try{moving=walkControl.update(t);}finally{pending=false;}
 if(moving)requestFrame();
 if(!dirty)return;
 dirty=false;
 try{renderWorld();labels();}
 catch(err){if(!canvasFallback)swap();else fail('이 기기에서 3D 모델을 그리지 못했어.');}
}
function dims(){return [Math.max(1,stage.clientWidth),Math.max(1,stage.clientHeight)];}
function init(sw=false){
 let r;if(!sw){try{r=new WebGLRenderer({logarithmicDepthBuffer:true,antialias:structure||(isIOS&&!legacyIOS),alpha:false,powerPreference:isIOS?'default':'high-performance'});r.outputColorSpace=SRGBColorSpace;}catch{sw=true;}}
 if(sw){
  if(cam.reversedDepth){cam._reversedDepth=false;cam.updateProjectionMatrix();}
  r=new SoftwareOrbit();
 }
 if(!v.dataset.quality)setQuality(initialQuality(sw?null:r.getContext()));
 const maxEdge=sw?Infinity:renderLimit(r);
 renderer=r;canvasFallback=sw;v.dataset.renderer=sw?'canvas2d':'webgl';const cv=r.domElement;cv.tabIndex=0;cv.setAttribute('aria-label',orbitLabel);stage.replaceChildren(cv);
 orbit=new OrbitControls(cam,cv);orbit.enableDamping=false;orbit.screenSpacePanning=true;orbit.rotateSpeed=.67;orbit.panSpeed=.80;orbit.zoomSpeed=.90;orbit.minPolarAngle=.055;orbit.maxPolarAngle=campusPolarLimit;orbit.enablePan=true;orbit.enableZoom=true;
 orbit.mouseButtons.LEFT=MOUSE.PAN;orbit.mouseButtons.RIGHT=MOUSE.ROTATE;
 orbit.touches.ONE=structure?TOUCH.PAN:TOUCH.ROTATE;
 orbit.touches.TWO=structure?TOUCH.DOLLY_ROTATE:TOUCH.DOLLY_PAN;
 orbit.addEventListener('change',()=>{
  if(ready&&scene.userData.lowPower&&!structure&&!sw)deferDetail();
  schedule();
 });
 orbit.addEventListener('start',()=>{autoFrame=false;});
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!canvasFallback)setTimeout(swap,0);},{once:true});
 // A graphics change must not reframe the orbit camera or respawn the walker.
 resizeBuffer=()=>{
  const [w,h]=dims(),low=scene.userData.lowPower;
  if(sw)return r.setSize(w,h,low);
  // Avoid allocating both portrait and landscape buffers during the interior bake.
  if(deferDrawingBuffer)return;
  const p=displayPlan(w,h,false,maxEdge,low,sharpView);
  if(cv.width!==p.width||cv.height!==p.height||r.getPixelRatio()!==p.ratio)r.setDrawingBufferSize(w,h,p.ratio);
 };
 resize?.disconnect();stopDisplayScale?.();const sizing=()=>{const [w,h]=dims();cam.aspect=w/h;
 if(cam.isOrthographicCamera){cam.left=-cam.top*cam.aspect;cam.right=-cam.left;}
 cam.updateProjectionMatrix();resizeBuffer();
 if(ready&&autoFrame&&!walkControl.active())focus(selected,selected!=='campus'&&!openingFrame,openingFrame);else schedule();};resize=new ResizeObserver(sizing);resize.observe(stage);stopDisplayScale=watchDisplayScale(sizing);sizing();
}
function swap(){if(canvasFallback)return;doorDraw?.dispose();doorDraw=null;daylight?.dispose();daylight=null;const target=orbit.target.clone(),eye=cam.position.clone(),min=orbit.minDistance,max=orbit.maxDistance,polar=orbit.maxPolarAngle;orbit.dispose();try{init(true);orbit.target.copy(target);cam.position.copy(eye);orbit.minDistance=min;orbit.maxDistance=max;orbit.maxPolarAngle=polar;if(model){for(const {node} of floorBoxes)node.visible=true;if(hall1AtriumSkin){hall1AtriumSkin.atrium.visible=true;hall1AtriumSkin.lounge.visible=true;}hall4RearRestore?.reset();interiorViewMasks?.reset();h1PlazaFacing?.reset();h23Photo?.reset();renderer.prepare(model);}if(walkControl.active())walkControl.restoreCanvas();else orbit.update();schedule();}catch(err){console.warn('Canvas fallback:',err);fail('이 기기에서 3D 모델을 그리지 못했어.');}}
function fail(detail){ready=false;v.dataset.state='error';disable(true);$('wait').hidden=false;$('loading-title').textContent='캠퍼스를 열지 못했어';$('loading-msg').textContent=detail;$('progress').hidden=true;$('retry').hidden=false;}
function validVec(x){return Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);}
function sortRank(id,l){if(/도서관|library|lib/i.test(id+' '+l))return 9;return Number((l+' '+id).match(/[1-8]/)?.[0]||10);}
function indexBounds(data){
 campusBox=new Box3();bounds.clear();layer.replaceChildren();
 const area=data?.__surrounding;
 contextBox=validVec(area?.min)&&validVec(area?.max)?new Box3(new Vector3(...area.min),new Vector3(...area.max)):null;
 if(contextBox?.isEmpty())contextBox=null;
 select.replaceChildren(new Option('캠퍼스 전체','campus'));
 if(contextBox)select.add(new Option('주변 거리까지 전체 보기','all'));
 for(const [id,x] of Object.entries(data||{}).sort((a,b)=>sortRank(a[0],a[1]?.label??'')-sortRank(b[0],b[1]?.label??''))){
  if(typeof x!=='object'||!x||!validVec(x.min)||!validVec(x.max)||id==='all'||id==='campus'||id.startsWith('__'))continue;
  const box=new Box3(new Vector3(...x.min),new Vector3(...x.max));if(box.isEmpty()||box.min.distanceTo(box.max)<.01)continue;
  const label=String(x.label||id),opt=new Option(label,id);select.add(opt);const el=document.createElement('button');el.className='marker';el.textContent=label;el.setAttribute('aria-label',label+' 집중 보기');el.addEventListener('click',()=>focus(id,false));layer.append(el);
  const anchor=box.getCenter(new Vector3());anchor.y=box.max.y+.25;bounds.set(id,{id,label,box,anchor,el});campusBox.union(box);
 }
 spots=new Map();
 const sections=document.createElement('optgroup');
 sections.label='연결부와 촬영 지점';
 for(const [id,r] of Object.entries(data?.__views||{})){
  if(!validVec(r.eye)||!validVec(r.target)||!r.label)continue;
  spots.set(id,r);
  if(structure)sections.append(new Option(r.label,id));
 }
 if(sections.children.length)select.add(sections);
 if(!structure)setupPlaceMenu();
 neighborhoodLegend.setDetailViews(spots);
 disable(!ready);
}
// The public menu shows destinations only. Keep survey viewpoints addressable by URL.
function setupPlaceMenu(){
 const picker=$('orbitSelect'),toggle=$('placeToggle'),menu=$('placeMenu'),grid=$('buildingGrid');
 select.hidden=true;toggle.hidden=false;
 menu.querySelector('[data-place=all]').hidden=!contextBox;
 for(const {id,label} of bounds.values()){
  const button=document.createElement('button');
  button.type='button';button.dataset.place=id;button.textContent=label;grid.append(button);
 }
 const items=[...menu.querySelectorAll('button:not([hidden])')];
 function open(on){
  menu.hidden=!on;toggle.setAttribute('aria-expanded',String(on));
  if(on){
   document.querySelector('.credits').open=false;
   const current=menu.querySelector('[aria-current]');
   if(current)current.scrollIntoView({block:'nearest'});
  }
 }
 toggle.onclick=()=>open(menu.hidden);
 menu.onclick=e=>{
  const item=e.target.closest('[data-place]');
  if(!item)return;
  open(false);focus(item.dataset.place);toggle.focus({preventScroll:true});
 };
 function dismiss(e){if(!menu.hidden&&!picker.contains(e.target))open(false);}
 document.addEventListener('pointerdown',dismiss);
 document.addEventListener('focusin',dismiss);
 picker.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!menu.hidden){
   e.preventDefault();open(false);toggle.focus({preventScroll:true});return;
  }
  const i=items.indexOf(e.target),inGrid=grid.contains(e.target);
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  if(menu.hidden&&!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  if(i<0){
   open(true);
   (menu.querySelector('[aria-current]')||items[0]).focus();return;
  }
  const next={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:inGrid?Math.max(items.length-grid.childElementCount-1,i-3):i-1,
   ArrowDown:i+(inGrid?3:1),Home:0,End:items.length-1};
  items[clamp(next[e.key],0,items.length-1)].focus();
 });
}
function showPlace(id){
 select.value=id;
 if(structure)return;
 const title=id==='all'?'주변 거리':bounds.get(id)?.label||spots.get(id)?.label||'캠퍼스 전체';
 const toggle=$('placeToggle');
 toggle.firstElementChild.textContent=title;
 toggle.setAttribute('aria-label','장소 선택, '+title);
 for(const button of $('placeMenu').querySelectorAll('button')){
  if(button.dataset.place===id)button.setAttribute('aria-current','location');
  else button.removeAttribute('aria-current');
 }
}
// Measure touch controls when their layout changes, never during a drag.
const touch=matchMedia('(pointer:coarse)');
const hint=$('gestureHint');
if(!structure&&touch.matches){
 let dismissed=false;
 try{dismissed=localStorage.getItem('dmu-orbit-gestures')==='1';}catch{}
 hint.hidden=dismissed;
 hint.querySelector('button').onclick=()=>{
  hint.hidden=true;
  try{localStorage.setItem('dmu-orbit-gestures','1');}catch{}
 };
}
let reserved=[];
if(touch.matches){
 const controls=[...document.querySelectorAll('.brand,nav,#orbitControls,.legend,#neighborhoodLegend,footer,.credits,#orbitHelp,#gestureHint')];
 const layout=new ResizeObserver(()=>{
  if(walkControl.active())return;
  const {left,top}=stage.getBoundingClientRect();
  reserved=[];
  for(const el of controls){
   const rect=el.getBoundingClientRect();
   if(rect.width&&rect.height)reserved.push([rect.left-left,rect.right-left,rect.top-top,rect.bottom-top]);
  }
  if(ready)labels();
 });
 for(const el of [stage,...controls])layout.observe(el);
}
function labels(){if(walkControl.active()){layer.toggleAttribute('hidden',true);return;}v.dataset.eye=cam.position.toArray().map(x=>x.toFixed(2)).join(',');v.dataset.distance=cam.position.distanceTo(orbit.target).toFixed(2);layer.hidden=!tags||structure&&spots.has(selected);if(layer.hidden||!bounds.size)return;cam.updateMatrixWorld();const placed=touch.matches?reserved.slice():[];const [w,h]=dims();
 const arr=[];for(const row of bounds.values()){const pr=row.anchor.clone().project(cam);if(pr.z>1||pr.z<(cam.reversedDepth?0:-1)||pr.x<-.95||pr.x>.95||pr.y<-.92||pr.y>.95){row.el.hidden=true;continue;}const x=(.5+.5*pr.x)*w,y=(.5-.5*pr.y)*h;arr.push({row,x,y,z:pr.z});}
 arr.sort((a,b)=>(a.row.id===selected?-2:0)-(b.row.id===selected?-2:0)||a.z-b.z);
 for(const point of arr){
  const {row}=point,rw=touch.matches?Math.max(46,row.label.length*13+10):Math.max(34,row.label.length*9+10),rh=touch.matches?34:19;
  const x=touch.matches?clamp(point.x,rw/2+3,w-rw/2-3):point.x,y=touch.matches?Math.max(rh+3,point.y):point.y;
  const l=x-rw/2,r=x+rw/2,t=y-rh;
  if((!touch.matches&&((x>w-57&&y<155)||(x<115&&y<43)))||placed.some(([a,b,c,d])=>l<b+2&&r>a-2&&t<d+2&&y>c-2)){row.el.hidden=true;continue;}
  placed.push([l,r,t,y]);row.el.hidden=false;row.el.style.left=x+'px';row.el.style.top=y+'px';row.el.classList.toggle('is-active',selected===row.id);
 }}
// Keep both banks and the whole dome visible in landscape and portrait while
// preserving the author’s eye direction. The four river anchors are the bridge
// deck centreline's two ends, then the two ends of the modelled crossing.
const riverDetailSubjects=[[171.71,0,-16.09],[349.91,0,-69.42],[176.25,-6.10,-189.79],[228.50,-6.09,-204.85]];
function fitNewLandmark(id) {
 const dome=id==='neighbor-dome-detail',river=id==='anyangcheon-gocheok';
 if(!dome&&!river)return false;
 const axis=cam.position.clone().sub(orbit.target),nativeDistance=axis.length();if(!nativeDistance)return false;
 axis.divideScalar(nativeDistance);
 const side=new Vector3().crossVectors(new Vector3(0,1,0),axis).normalize(),vertical=new Vector3().crossVectors(axis,side),p=new Vector3();
 const tanV=Math.tan(MathUtils.degToRad(cam.fov/2)),tanH=tanV*cam.aspect;
 let distance=nativeDistance;
 const include=(x,y,z)=>{p.set(x,y,z).sub(orbit.target);distance=Math.max(distance,p.dot(axis)+Math.max(Math.abs(p.dot(side))/(tanH*.89),Math.abs(p.dot(vertical))/(tanV*.88)));};
 if(dome){for(const [x,y,z] of roofLayout.dome||[]){include(x,y,z);include(x,Math.min(0,y),z);}}
 else for(const [x,y,z] of riverDetailSubjects)include(x,y,z);
 if(distance>nativeDistance)cam.position.copy(orbit.target).addScaledVector(axis,distance);
 return true;
}
function focus(id,preserve=false,opening=false){if(!world)return;
 if(cam.isOrthographicCamera){
  selected=bounds.has(id)?id:'campus';showPlace(selected);v.dataset.focus=selected;
  const row=bounds.get(selected),box=row?.box||world,size=box.getSize(new Vector3());
  $('place').textContent=(row?.label||'캠퍼스 전체')+' · 배치도';
  const half=Math.max(size.z,size.x/cam.aspect)*.54;
  cam.left=-half*cam.aspect;cam.right=-cam.left;cam.top=half;cam.bottom=-half;
  cam.zoom=1;cam.updateProjectionMatrix();box.getCenter(orbit.target);
  cam.position.copy(orbit.target).add(new Vector3(0,400,0));
  orbit.update();autoFrame=true;schedule();return;
 }
 const detail=spots.get(id);
 if(structure)cam.up.fromArray(detail?.up||[0,1,0]);
 openingFrame=opening&&!detail&&(id==='all'||id==='campus');
 orbit.maxPolarAngle=detail?.lowAngle===true?Math.PI*.67:campusPolarLimit;
 if(detail){
  selected=id;showPlace(id);$('place').textContent=detail.label;v.dataset.focus=id;
  orbit.target.set(...detail.target);cam.position.set(...detail.eye);
  cam.fov=Number.isFinite(detail.fov)?MathUtils.clamp(detail.fov,32,65):45;
  orbit.minDistance=.8;orbit.maxDistance=Math.max(120,boxRadius*6);cam.near=.055;cam.far=Math.max(700,boxRadius*10);
  const responsive=fitNewLandmark(id);cam.updateProjectionMatrix();orbit.update();autoFrame=responsive;schedule();return;
 }
 cam.fov=45;
 const row=bounds.get(id),wide=Boolean(!row&&id==='all'&&contextBox);
 const box=row?.box||(wide?contextBox.clone().union(campusBox):bounds.size>1?campusBox:world);
 selected=row?id:wide?'all':'campus';showPlace(selected);
 $('place').textContent=row?.label||(wide?'캠퍼스와 주변 거리':'캠퍼스 전체');v.dataset.focus=selected;
 const isCampus=!row&&!wide&&bounds.size>1;
 const approach=isCampus&&streetBus?.approach;
 const center=box.getCenter(new Vector3()),off=preserve?cam.position.clone().sub(orbit.target).normalize():row?dirHome.clone():isCampus?campusHomeDirection(cam.aspect,approach):(cam.aspect<.95?new Vector3(1.15,1.30,.43):new Vector3(.46,1.18,1.16)).normalize();
 if(off.lengthSq()<.8)off.copy(dirHome);right.crossVectors(new Vector3(0,1,0),off).normalize();up.crossVectors(off,right).normalize();
 const tanV=Math.tan(MathUtils.degToRad(cam.fov/2)),tanH=tanV*cam.aspect;let need=1;
 const fit= isCampus ? campusHomeFit([...bounds.values()].map(b=>b.box),center,off,right,up,tanV,cam.aspect) : null;
 // Keep the original full-neighbourhood dolly range even though home is closer.
 const extent=isCampus&&contextBox?contextBox.clone().union(campusBox):box,extentCenter=extent.getCenter(new Vector3());
 const rangeOff=isCampus&&contextBox?(cam.aspect<.95?new Vector3(1.15,1.30,.43):new Vector3(.46,1.18,1.16)).normalize():off;
 const rangeRight=isCampus&&contextBox?new Vector3().crossVectors(new Vector3(0,1,0),rangeOff).normalize():right,rangeUp=isCampus&&contextBox?new Vector3().crossVectors(rangeOff,rangeRight).normalize():up;
 for(const b of [extent])for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){co.set(x,y,z).sub(extentCenter);need=Math.max(need,co.dot(rangeOff)+Math.max(Math.abs(co.dot(rangeRight))/tanH,Math.abs(co.dot(rangeUp))/tanV));}
 const extentDistance=Math.max(Math.max(1,extent.min.distanceTo(extent.max))*.36,need*1.095),fullDistance=fit?fit.distance:extentDistance;
 if(fit)center.copy(fit.center);
 let distance=structure&&isCampus?fullDistance*1.11:fullDistance;
 if(approach){
   distance=fitBusApproach([...bounds.values()].map(b=>b.anchor),approach,center,off,right,up,tanV,cam.aspect,stage.clientHeight);
 }else if(openingFrame&&(isCampus||wide)){
   if(wide&&!domeBounds.isEmpty()){
     // Fit the actual stadium outline and campus rather than centring the
     // rectangular map tile, which truncates the dome at this magnification.
     const subjects=[...bounds.values()].map(b=>b.box).concat(domeBounds);
     const subjectBounds=campusBox.clone().union(domeBounds);
     const riverTarget=spots.get('anyangcheon-gocheok')?.target;
     if(validVec(riverTarget)){
       const point=new Vector3(...riverTarget);
       subjects.push(new Box3(point,point));subjectBounds.expandByPoint(point);
     }
     const composed=campusHomeFit(subjects,subjectBounds.getCenter(domePoint),off,right,up,tanV,cam.aspect);
     center.copy(composed.center);distance=Math.min(fullDistance,Math.max(fullDistance*.5,composed.distance));
   }else{
     const anchors=[...bounds.values()].map(b=>b.anchor);
     distance=overviewOpeningDistance(fullDistance,wide,center,off,right,up,tanV,cam.aspect,anchors);
   }
 }
 orbit.target.copy(center);cam.position.copy(center).addScaledVector(off,distance);orbit.minDistance=Math.max(.8,boxRadius*.002);orbit.maxDistance=Math.max(distance*3,extentDistance*3,boxRadius*9);cam.near=Math.max(.04,boxRadius/4000);cam.far=Math.max(500,boxRadius*16+fullDistance*3);cam.updateProjectionMatrix();orbit.update();autoFrame=true;schedule();
}
function zoom(factor){if(!ready)return;autoFrame=false;
 if(cam.isOrthographicCamera){cam.zoom=clamp(cam.zoom/factor,orbit.minZoom,orbit.maxZoom);cam.updateProjectionMatrix();schedule();return;}
 const d=cam.position.clone().sub(orbit.target),n=clamp(d.length()*factor,orbit.minDistance,orbit.maxDistance);if(d.lengthSq()>0){cam.position.copy(orbit.target).add(d.setLength(n));orbit.update();schedule();}}
function rotate(dx,dy){if(!ready||cam.isOrthographicCamera)return;autoFrame=false;const off=cam.position.clone().sub(orbit.target),s=new Spherical().setFromVector3(off);s.theta+=dx;s.phi=clamp(s.phi+dy,orbit.minPolarAngle,orbit.maxPolarAngle);cam.position.copy(orbit.target).add(dv.setFromSpherical(s));orbit.update();schedule();}
const showFull=()=>focus(selected==='all'?'all':'campus');
$('all').onclick=$('home').onclick=showFull;$('zoomIn').onclick=()=>zoom(.80);$('zoomOut').onclick=()=>zoom(1.25);$('tags').onclick=()=>{tags=!tags;$('tags').setAttribute('aria-pressed',String(tags));labels();};$('retry').onclick=()=>location.reload();select.onchange=()=>focus(select.value);
document.addEventListener('keydown',e=>{const target=e.target;if(!ready||walkControl.active()||e.altKey||e.ctrlKey||e.metaKey||/^(SELECT|INPUT|BUTTON|A|TEXTAREA)$/.test(target?.tagName))return;let hit=true;switch(e.key){case 'ArrowLeft':rotate(.16,0);break;case 'ArrowRight':rotate(-.16,0);break;case 'ArrowUp':rotate(0,-.12);break;case 'ArrowDown':rotate(0,.12);break;case '+':case '=':zoom(.8);break;case '-':case '_':zoom(1.25);break;case 'Home':showFull();break;default:hit=false;}if(hit)e.preventDefault();});
const donggrae=createDonggraeView(scene);
const walkControl=setupWalkControls({
 scene,getRenderer:()=>renderer,
 setNight(on){
  if(on)wasEvening=!!scene.userData.evening;
  scene.userData.nightGame=on;
  document.body.classList.toggle('night-game',on);
  applyEvening(on||wasEvening);
  if(on)lightRoom(false);
  else if(renderer.shadowMap?.enabled&&!sun.shadow.map)renderer.shadowMap.needsUpdate=true;
 },
 pushBall:(state,dx,dz)=>{if(!canvasFallback)exteriorFit?.pitch?.push(state,dx,dz);},
 viewport:v,canvasHost:stage,camera:perspective,structure,changed:schedule,requestFrame,setLayout:schedule,donggrae,hasAvatarGraphics:()=>!canvasFallback,
 setControls(on){
  lastEye.x=Infinity;
  if(orbit)orbit.enabled=on;
  if(on)renderer.domElement.setAttribute('aria-label',orbitLabel);
  document.body.classList.toggle('walking',!on&&!structure);
  if(structure){
   cam=on?orbit.object:perspective;
   const [w,h]=dims();cam.aspect=w/h;cam.up.set(0,1,0);
   $('plan').hidden=!on;
   document.querySelector('.keyhelp').hidden=!on;
  }
  perspective.userData.walk=!on;
 },
 getStage(){return renderer?.domElement;},
 getFlightBox(){if(!world)return null;const b=contextBox?world.clone().union(contextBox):world;return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:Math.ceil(b.max.y)+70,far:Math.max(800,b.min.distanceTo(b.max)*1.35)};},
 doorMoved(nodes){if(canvasFallback)renderer.updateDoors(nodes);},
 enterOrbit(){autoFrame=true;focus(selected);},
});
const progress=$('progress'),msg=$('loading-msg'),percent=$('percent');
function updateProgress(value,text){
 value=Math.round(value);
 if(value!==progress.value){
  progress.value=value;
  percent.textContent=value+'%';
 }
 if(text)msg.textContent=text;
}
// Download bytes occupy the first 40%. The rest advances only on completed
// scene-building steps. Yield between CPU-heavy steps to paint the overlay.
function pause(){
 if(window.scheduler?.yield)return window.scheduler.yield();
 return new Promise(resolve=>setTimeout(resolve,0));
}
let bootStep='init',deferDrawingBuffer=legacyIOS&&!structure;
async function phase(value,text){
 bootStep=value+(text?':'+text:'');
 updateProgress(value,text);
 if(!document.hidden)await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
}
async function reveal(){
 await phase(96,'첫 화면을 그리고 있어.');
 dirty=false;
 renderWorld();labels();
 updateProgress(99);
 if(!canvasFallback){
  // Poll the GPU fence without a blocking finish() on the UI thread,
  // bounded so WebKit/mobile drivers cannot stall the overlay at 99%.
  const gl=renderer.getContext();
  if(gl&&!gl.isContextLost()&&typeof gl.fenceSync==='function'){
   const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   if(sync){
    gl.flush();
    await pause();
    const deadline=performance.now()+1500;
    while(!gl.isContextLost()&&performance.now()<deadline&&gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED){
     await new Promise(r=>setTimeout(r,16));
    }
    if(!gl.isContextLost())gl.deleteSync(sync);
   }
  }
 }
 await phase(100,'준비 완료!');
 ready=true;v.dataset.state='ready';$('wait').hidden=true;
 requestFrame();
 document.querySelector('header').inert=false;document.querySelector('main').inert=false;
 if(walkControl.active())renderer.domElement.focus({preventScroll:true});
}
async function readGLB(){
 bootStep='download';
 let bytes=await window.campusDownload;
 delete window.campusDownload;
 if(bytes instanceof Error)throw bytes;
 let data=new Uint8Array(bytes);
 if(data[0]===31&&data[1]===139){
  await phase(40,'압축을 풀고 있어.');
  let inflated=null;
  // On iOS inflate directly into the final GLB buffer. Avoid queuing a
  // second, uncompressed copy in a stream while the model is loading.
  if(!isIOS&&typeof DecompressionStream!=='undefined'){
   try{
    const stream=new ReadableStream({
     start(controller){
      // Feed 256 KB chunks to avoid WebKit large-flush DecompressionStream bugs.
      for(let i=0;i<data.byteLength;i+=262144){
       controller.enqueue(data.subarray(i,Math.min(i+262144,data.byteLength)));
      }
      controller.close();
     }
    }).pipeThrough(new DecompressionStream('gzip'));
    inflated=await new Response(stream).arrayBuffer();
   }catch(e){console.warn('DecompressionStream fallback:',e);}
  }
  if(!inflated){
   const a=gunzipSync(data);
   inflated=a.byteOffset===0&&a.byteLength===a.buffer.byteLength?a.buffer:a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength);
  }
  data=null;bytes=inflated;
 }
 if(new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('invalid GLB');
 return bytes;
}
function unwrapKey(arg){if(spots.has(arg)||bounds.has(arg))return arg;if(arg==='all'||arg==='surroundings')return contextBox?'all':'campus';if(!arg||arg==='campus')return 'campus';for(const [k,v] of bounds){if(arg===v.label||(/^\d$/.test(arg)&&v.label.includes(arg))||(/^(library|lib|도서관)$/i.test(arg)&&v.label.includes('도서관')))return k;}return 'campus';}
async function showStructure(){
 // Keep exported metres relative to the playing field. In the viewer the
 // existing walk grids, thresholds and moving panels use the survey datum.
 model.position.y=model.userData.sourceY;
 model.updateMatrixWorld(true);
 const survey={};
 for(const obj of model.children){
  if(obj.userData.dmuFloor)floorBoxes.push({node:obj,box:new Box3().setFromObject(obj).expandByScalar(1)});
  const id=obj.name;
  if(!/^(HQ|LIB|H[2-8])$/.test(id))continue;
  const b=new Box3().setFromObject(obj);
  const label=id==='LIB'?'도서관':(id==='HQ'?1:id[1])+'호관';
  survey[id]={label,min:b.min.toArray(),max:b.max.toArray()};
 }
 // Registered frames use the same field datum and vertical FoV as the reconstruction.
 function frame(label,eye,forward,up,fov){
  return {label,eye,target:eye.map((v,i)=>v+10*forward[i]),up,fov,lowAngle:true};
 }
 survey.__views={
  south:{label:'1호관 · 도서관 연결부',eye:[40,-10.05,9],target:[40,-7,-12],fov:58,lowAngle:true},
  east:{label:'2·3호관 사이 통로',eye:[62.8,1.74,-75],target:[63,3.1,-86],fov:60,lowAngle:true},
  bridge:{label:'3·4호관 연결교',eye:[-44,2,-69],target:[-44,8,-81.8],fov:60,lowAngle:true},
  terrace:frame('한볕뜰 · 차양과 계단',[-5.546,1.978,-34.711],[-.5613,.0345,.8269],[.0364,.9992,-.0169],38.22),
  studio:frame('3·5호관 사이 · 스튜디오',[-30.469,1.861,-91.751],[.9634,-.1228,-.2384],[.1381,.9892,.0489],58.33),
  porch:frame('6호관 · 운동장 쪽 정문',[-70.65,1.522,-89.535],[-.4602,.1222,-.8794],[.0799,.9922,.096],58.65),
  court:frame('7호관 · 안마당',[-135.64,10.953,-182.327],[-.9905,-.0815,.111],[-.0843,.9962,-.0206],58.58),
  tower:{label:'6·7호관 사이 · 대계단',eye:[-165,2,-118],target:[-160,11,-131.6],fov:60,lowAngle:true},
  stairs:{label:'8호관 · 도로에서 운동장까지',eye:[-116,6,-18],target:[-98,-6,-29],fov:47}
 };
 for(const view of Object.values(survey.__views)){
  view.eye[1]+=model.position.y;view.target[1]+=model.position.y;
 }
 world=new Box3().setFromObject(model);boxRadius=world.getSize(new Vector3()).length()/2;
 await phase(72,'실내와 출입문, 보행 경로를 연결하고 있어.');
 await walkControl.preload(model.userData.lobbies);
 scene.add(model);await walkControl.bindModel(model,pause);
 if(!canvasFallback){
  // Reuse the survey clipping in first person without a distance cutoff
  // that would hide floors in the overhead structure plan.
  scene.updateMatrixWorld(true);scene.matrixWorldAutoUpdate=false;
  shellParts=fixedParts(model,false);
 }
 v.dataset.floorCount=String(floorBoxes.length);
 if(canvasFallback)renderer.prepare(model);
 indexBounds(survey);disable(false);
 select.insertBefore(walkControl.indoorOptions(),select.querySelector('optgroup'));
 walkControl.enable();
 v.dataset.mode='orbit';
 const plan=$('plan'),help=$('orbitHelp'),orbitHelp=touch.matches?'한 손가락으로 이동 · 두 손가락으로 확대 및 회전':help.textContent;
 function changeProjection(top){
  cam=top?new OrthographicCamera(-1,1,1,-1,.1,1000):perspective;
  const [w,h]=dims();cam.aspect=w/h;
  orbit.object=cam;orbit.minPolarAngle=top?0:.055;orbit.enableRotate=!top;
  orbit.minDistance=.2;orbit.maxDistance=2000;orbit.minZoom=.4;orbit.maxZoom=100;
  orbit.touches.TWO=top?TOUCH.DOLLY_PAN:TOUCH.DOLLY_ROTATE;
  plan.textContent=top?'입체 보기':'배치도';
  help.textContent=top?(touch.matches?'한 손가락으로 이동 · 두 손가락으로 확대':'드래그로 이동 · 휠 또는 두 손가락으로 확대'):orbitHelp;
  focus(selected);
 }
 plan.disabled=false;plan.hidden=false;plan.onclick=()=>changeProjection(!cam.isOrthographicCamera);
 select.onchange=()=>{
  if(select.value.startsWith('floor-review-')){
   const key=select.value;select.value=selected;
   walkControl.start(key);return;
  }
  selected=select.value;
  if(cam.isOrthographicCamera&&spots.has(selected))changeProjection(false);
  else focus(selected);
 };
 selected=unwrapKey(q.get('spot')||q.get('b'));
 changeProjection(q.get('structure')==='plan');
 if(q.get('mode')==='walk')await walkControl.start(q.get('start')||'floor-review-1h-1f');
 await reveal();
}
(async()=>{try{
 if(structure){
  document.title=document.querySelector('h1').textContent='캠퍼스 전체 구조';
  document.querySelector('.eyebrow').textContent='동양미래대학교 · 구조 검토본';
  v.setAttribute('aria-label','캠퍼스 구조와 배치도, 실내외 1인칭 걷기');
  const nav=document.querySelector('nav');
  nav.append(Object.assign(document.createElement('a'),{href:'./?mode=walk',textContent:'동그래로 걷기'}));
  document.querySelector('label[for="building"]').textContent='건물·실내';
  nav.append(Object.assign(document.createElement('a'),{href:'./structure.glb',download:'structure.glb',textContent:'GLB 저장'}));
  document.querySelector('.keyhelp').hidden=false;
  $('loading-msg').textContent='건물 9동의 외부와 실내를 불러오고 있어.';
  for(const el of document.querySelectorAll('.walkDescription'))el.hidden=true;
 }
 await pause();
 init(q.get('renderer')==='canvas'||q.get('renderer')==='canvas2d');
 // Share the avatar load with enter(). A failed optional preview must not
 // keep the orbit viewer from opening, and enter() can retry the download.
 if(!structure&&!canvasFallback&&q.get('mode')!=='night')donggrae.load().catch(()=>{});
 const navReady=!structure&&walkControl.preload().catch(e=>{console.warn('Walk preflight:',e);return null;});
 const opts=!structure&&fetch('./buildings.json?v=shops47').then(r=>r.ok?r.json():{}).catch(()=>({}));
 let bytes=await readGLB();await phase(42,'건물과 나무를 배치하고 있어.');
 const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
 let gltf=await loader.parseAsync(bytes,new URL('./',location.href).href);bytes=null;model=gltf.scene;gltf=null;model.updateMatrixWorld(true);
 if(structure)return await showStructure();
 await phase(46,'광장과 운동장을 준비하고 있어.');
 try{const h8Finish=applyHall8StairFinish(model);v.dataset.h8FinishedTreads=String(h8Finish.nTreads);v.dataset.h8TreadBands=String(h8Finish.nGold);}
 catch(e){v.dataset.h8FinishedTreads='0';console.warn('H8 photo finish:',e);}
 try{h23Photo=refineH23PhotoExteriors(model);v.dataset.h23PhotoFaces=String(h23Photo.exteriorFaces);v.dataset.h3PhotoClearFaces=String(h23Photo.indoorShellFaces);v.dataset.h2RoofCorners=String(h23Photo.roofCorners);}
 catch(e){v.dataset.h23PhotoFaces='0';console.warn('H2/H3 photo finish:',e);}
 const hall6Rear=restoreHall6Rear(model);v.dataset.hall6RearBanks=String(hall6Rear.outerDoorBanks||0);
 v.dataset.hq4ReviewLeaves=String(restorePlazaModel(model));
 try{v.dataset.h3GlassPanes=String(restoreH3OperableGlass(model));}
 catch(e){v.dataset.h3GlassPanes='0';console.warn('H3 plaza door glass:',e);}
 const fieldNet=restoreHall6FieldNet(model);v.dataset.fieldNetPanels=String(fieldNet.restoredPanels||0);
 await phase(48,'주변 거리를 준비하고 있어.');
 const surfaces=await applyNeighborhoodSurfaces(model,renderer,canvasFallback).catch(err=>{console.warn('Surrounding surfaces:',err);return{};});
 v.dataset.roofPhotoTriangles=String(surfaces.roof?.photoTriangles||0);
 v.dataset.surroundingRoofs=String(surfaces.roof?.mappedRoofCount||0);
 v.dataset.totalOutsideRoofSkins=String((surfaces.roof?.mappedRoofCount||0)+(surfaces.roof?.nativeApartmentRoofs||0)+(surfaces.roof?.nativeOtherRoofs||0)+(surfaces.roof?.domePhotoFaces>0?1:0));
 v.dataset.illustratedOutsideRoofs=String(surfaces.roof?.illustratedRoofs||0);
 v.dataset.contextWallBuildings=String(surfaces.wall?.mappedBuildings||0);
 v.dataset.contextWallEdges=String(surfaces.wall?.mappedEdges||0);
 v.dataset.contextWallNativeEdges=String(surfaces.wall?.nativeWalls||0);
 v.dataset.contextWallsInferred='true';
 v.dataset.contextWallUnresolved=String(surfaces.wall?.unresolvedCount??-1);
 v.dataset.contextWallOrientations=(surfaces.wall?.wallAspectCounts||[]).join(',');
 v.dataset.olderOutsideWalls=String(surfaces.wall?.nativeV38?.reassigned||0);
 v.dataset.wallPhotoMargins=String(surfaces.wall?.photoMargins?.modeledTriangles||surfaces.wall?.photoMargins?.reassigned||surfaces.wall?.photoMargins?.triangles||0);
 const coverage=coverageFromSurfaces(surfaces);
 neighborhoodLegend.setCoverage(coverage?.stats);
 v.dataset.neighborhoodTotal=String(coverage?.stats.total||0);
 v.dataset.neighborhoodActual=String(coverage?.stats.actual||0);
 v.dataset.neighborhoodDerived=String(coverage?.stats.derived||0);
 v.dataset.neighborhoodEstimated=String(coverage?.stats.estimated||0);

 v.dataset.streetMaterialPanels=String(surfaces.street?.applied||0);
 v.dataset.streetMaterialBuildings=(surfaces.street?.buildings||[]).join(',');
 await phase(50,'고척돔과 안양천을 배치하고 있어.');
 const dome=await applyDomeDetail(model,{anisotropy:renderer.capabilities?.getMaxAnisotropy?.()||1}).catch(err=>{console.warn('Gocheok Sky Dome:',err);return null;});
 v.dataset.domeDetailed=String(Boolean(dome?.applied));
 v.dataset.domeDetailShellTriangles=String(dome?.shellTriangles||0);
 v.dataset.domeDetailTrimTriangles=String(dome?.trimTriangles||0);
 v.dataset.domeDetailPhotoPatches=String(dome?.frontPhotoPatches||0);
 v.dataset.domeDetailReasons=dome?.reason||'';
 const river=await applyAnyangcheonV38(model,renderer).catch(err=>{console.warn('Anyangcheon:',err);return null;});
 v.dataset.anyangcheonDetailed=String(Boolean(river?.applied&&river.atlas));
 v.dataset.anyangcheonReasons=river?.reason||'';
 if(river?.applied){v.dataset.anyangcheonRoadTriangles=String(river.additionalTriangles);v.dataset.anyangcheonArea=String(river.surfaceM2);}

 await phase(52,'건물 안팎을 연결하고 있어.');
 hall1AtriumSkin=applyHall1AtriumRestore(model);
 restoreFloorFinishes(model,canvasFallback);
 v.dataset.entrancePanes=String(restoreEntranceGlass(model));
 bindCampusEntries(model);
 interiorViewMasks=installInteriorViewMasks(model,[...interiorMaskData,...roomMasks]);
 v.dataset.interiorV41Faces=String(interiorViewMasks.faceCount);
 v.dataset.interiorV41Errors=String(interiorViewMasks.errors.length);
 if(interiorViewMasks.errors.length)console.warn('Interior face verification',interiorViewMasks.errors);
 h1PlazaFacing=restoreHall1PlazaFacing(model);
 v.dataset.h1PlazaFacingFaces=String(h1PlazaFacing.affected);v.dataset.h1PlazaFacingErrors=String(h1PlazaFacing.errors.length);
 if(h1PlazaFacing.errors.length)console.warn('H1 external shell verification',h1PlazaFacing.errors);
 hall4RearRestore=applyHall4RearRestore(model);
 v.dataset.hall8GroundSourceMatched=v.dataset.hall8GroundRestored=String(!!applyHall8GroundRestore(model));
 v.dataset.hall4RearFragments=String(hall4RearRestore?.count||0);
 v.dataset.hall1AtriumSourceMatched=String(!!hall1AtriumSkin);
 await phase(54);
 const plazaPavers=applyPlazaPavingPhotoV42(model);
 v.dataset.plazaPhotoPaverFaces=String(plazaPavers.faces);
 const h45Photo=applyH45ExteriorPhotoV42(model);
 v.dataset.h4PhotoRamp=String(h45Photo.ramp);v.dataset.h5BrickFaces=String(h45Photo.brickFaces);
 const eastPavers=restoreCentralPlazaSettsV42(model);
 v.dataset.plazaEastPaverFaces=String(eastPavers.faces);
 const h67Photo=applyH67PhotoV42(model);v.dataset.h7PhotoBedSegments=String(h67Photo.bedSegments||0);v.dataset.h7PhotoBark=String(h67Photo.barkSourceFaces||0);v.dataset.h7PhotoPierBricks=String(h67Photo.pierBricks||0);
 v.dataset.campusJoinFaces=String(fitCampusJoins(model));
 await phase(56);
 fitSurvey(model,false);
 await phase(57,'계단과 출입구를 정리하고 있어.');
 exteriorFit=await fitExterior(model,!canvasFallback,fraction=>phase(57+18*fraction));
 if(!canvasFallback)addPlazaWater(model,scene,renderer,schedule);
 walkControl.registerExterior((s,x,z)=>{
  if(!canvasFallback&&streetBus?.blocks(x,s.y,z))return null;
  const goal=exteriorFit.pitch?.sample(s,x,z);
  if(goal!==undefined)return goal;
  const water=canvasFallback?undefined:plazaWaterWalk(s,x,z);
  return water===undefined?exteriorFit.sample(s,x,z):water;
 });
 model.updateMatrixWorld(true);world=new Box3().setFromObject(model);
 if(world.isEmpty()||!world.min.toArray().every(Number.isFinite)||!world.max.toArray().every(Number.isFinite))throw Error('empty scene');
 boxRadius=Math.max(2,world.min.distanceTo(world.max)*.5);scene.add(model);
 if(!canvasFallback)streetBus=createBusRoute(scene,schedule);
 await phase(76,'보행로와 엘리베이터를 연결하고 있어.');
 walkWorld=await navReady;
 const canWalk=!!walkWorld&&await walkControl.bindModel(model,pause);
 if(!canvasFallback){
  await phase(79,'건물 표면과 실내 조명을 준비하고 있어.');
  model.updateMatrixWorld(true);
  finishMasonry(model);
  const windows=finishWindows(model);
  const neighborhood=finishNeighborhood(model);
  await phase(81);
  setTreeView=finishVegetation(model);
  finishGround(model);
  batchPaint(model);
  await phase(83);
  await finishInteriors(model,pause);
  if(legacyIOS)await phase(84,'실내 조명을 준비하고 있어.');
  await finishRoomLights(model,pause);
  await phase(85,'하늘과 햇빛을 준비하고 있어.');
  const lamps=eveningLights(model);
  setOutdoor=(evening,low)=>{
   lamps(evening,low);
   neighborhood(evening,low);
  };
  daylight=lightCampus(scene,model,renderer,sky,sun);
  daylight.setQuality(scene.userData.lowPower);
  setupEvening(night=>{
   windows.value=Number(night);
   setOutdoor(night,scene.userData.lowPower);
  });
  daylight.update(false,cam);
 }else setupEvening();
 const campusMeshes=prepareMovingLayers(scene,model,cam);
 // Exterior and fitted floor transforms are fixed. DoorRig updates only the
 // moving pivot/children; Three no longer walks thousands of static matrices.
 scene.updateMatrixWorld(true);scene.matrixWorldAutoUpdate=false;
 if(!canvasFallback)shellParts=fixedParts(model,false);
 model.traverse(o=>{if(o.userData.dmuFloor||o.name.startsWith('DMU_FLOOR_'))floorBoxes.push({
  node:o,box:new Box3().setFromObject(o).expandByScalar(2.5),parts:canvasFallback?null:fixedParts(o,true)
 });});
 let hashPlace='';
 try{hashPlace=decodeURIComponent(location.hash.slice(1));}catch{hashPlace=location.hash.slice(1);}
 const place=q.get('spot')||q.get('b')||hashPlace;
 const startWalking=q.get('mode')==='walk'||(!q.has('mode')&&!place);
 indexBounds(await opts);focus(unwrapKey(place),false,!startWalking);
 await phase(87,'출발 위치를 준비하고 있어.');
 v.dataset.sceneLoads='1';v.dataset.floorCount=String(floorBoxes.length);
 disable(false);v.dataset.mode='orbit';walkControl.enable(canWalk);
 if(canWalk&&startWalking)await walkControl.start(q.get('start'));
 if(q.get('mode')==='night'){
  if(!canWalk||canvasFallback)return fail('게임을 열 수 없어. WebGL을 지원하는 브라우저에서 다시 시도해 줘.');
  await phase(88,'게임을 준비하고 있어.');
  await walkControl.nightTitle();
  if(!scene.userData.nightGame)return fail('게임 자료를 읽지 못했어. 연결을 확인하고 다시 시도해 줘.');
  await Promise.allSettled(Array.from(document.querySelectorAll('.ng-heading img'),async img=>img.decode?.()));
 }
 if(canvasFallback)renderer.prepare(model);
 else{
  await phase(90,'화면에 빛과 그림자를 입히고 있어.');
  if(deferDrawingBuffer){deferDrawingBuffer=false;resizeBuffer();}
  try{
   doorDraw=makeDoorDrawCache(renderer,scene.userData.lowPower,cam,scene,campusMeshes);
   await doorDraw.compile(scene,cam,pause);
   await phase(94,'건물 안팎을 미리 그리고 있어.');
   if(scene.userData.nightGame)walkControl.prepareNight();
   else doorDraw.warm(scene,cam,world);
  }catch(err){
   console.warn('Offscreen cache fallback:',err);
   doorDraw?.dispose();doorDraw=null;
  }
 }
 await reveal();
 }catch(err){console.error('Campus exterior:',bootStep,err);const info=String(err?.message||err||'').slice(0,80);fail(info.includes('HTTP 404')?'통합 모델 파일을 찾을 수 없어.':'캠퍼스 3D 파일을 읽지 못했어. 연결을 확인하고 다시 시도해줘. ('+bootStep+' · '+(err?.name||'Error')+(info?': '+info:'')+')');}})();
