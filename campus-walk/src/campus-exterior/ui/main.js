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
import {Scene,Color,WebGLRenderer,PerspectiveCamera,OrthographicCamera,HemisphereLight,DirectionalLight,Vector2,Vector3,Box3,Frustum,Matrix4,MathUtils,SRGBColorSpace,Spherical,MOUSE,TOUCH} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import {campusHomeDirection,campusHomeFit,overviewOpeningDistance} from './campus-framing.js';
import {applyNeighborhoodSurfaces} from './neighborhood-surfaces.mjs';
import roofLayout from './roof-layout.mjs';
import {applyAnyangcheonV38} from './anyangcheon-v38.mjs';
import {applyDomeDetail} from './dome-detail-v38.mjs';
import {SoftwareOrbit} from './software.js';
import {bindNeighborhoodLegend} from './neighborhood-legend.js';
import {coverageFromSurfaces} from './neighborhood-coverage.mjs';
import {displayPlan,watchDisplayScale} from './zoom-quality.js';
import {setupWalkControls} from './walk-controls.js';
import {makeDoorDrawCache,prepareMovingLayers} from './door-draw-cache.js';
import {lightCampus} from './daylight-v60.mjs';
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
const smallGPU=navigator.deviceMemory<=4||matchMedia('(pointer:coarse)').matches;
function setupEvening(update){
 const button=$('timeOfDay');
 function apply(evening){
  scene.userData.evening=evening;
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
  history.replaceState(null,'',url);
  if(walkControl.active())renderer.domElement.focus({preventScroll:true});
 };
 button.hidden=false;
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
// Survey faces are packed in construction order. Trim only uninterrupted
// runs beyond the frustum, keeping a single indexed draw per material.
// Restore the full range for reflections, shadows and picking.
function clipExteriorRuns(o,g){
 if(!g.index||o.material.transparent||Array.isArray(o.material)||
    Object.hasOwn(o,'onBeforeRender')||Object.hasOwn(o,'onAfterRender'))return;
 const {start,count}=g.drawRange,end=Math.min(start+count,g.index.count);
 if(end-start<6000)return;
 const step=128*3,boxes=[],p=new Vector3(),positions=g.attributes.position;
 for(let k=start;k<end;k+=step){
  const b=new Box3(),stop=Math.min(end,k+step);
  for(let i=k;i<stop;i++)b.expandByPoint(p.fromBufferAttribute(positions,g.index.getX(i)));
  boxes.push(b.applyMatrix4(o.matrixWorld));
 }
 o.onBeforeRender=(_renderer,_scene,camera)=>{
  if(camera!==cam)return;
  let first=0,last=boxes.length;
  while(first<last&&!drawFrustum.intersectsBox(boxes[first]))first++;
  while(first<last&&!drawFrustum.intersectsBox(boxes[last-1]))last--;
  const begin=Math.min(end,start+first*step);
  g.setDrawRange(begin,Math.min(end,start+last*step)-begin);
 };
 o.onAfterRender=()=>g.setDrawRange(start,count);
}
// Fixed walls, counters and ceilings are often long, thin batches. Their
// bounding spheres extend across other floors. Test their actual extents
// before submitting them, without changing the walk or flight collision mesh.
function fixedParts(node,inside){
 const parts=[];
 node.traverse(o=>{
  if(!o.isMesh||o.layers.mask!==1||o.isInstancedMesh||!o.frustumCulled)return;
  for(let p=o.parent;p&&p!==node;p=p.parent)if(p.userData.dmuLiftCar||p.userData.dmuMovingBall)return;
  const g=o.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  const bounds=g.boundingBox.clone().applyMatrix4(o.matrixWorld);
  if(!inside)clipExteriorRuns(o,g);
  let reach=Infinity;
  if(inside&&!o.material.transparent){
   if(!g.boundingSphere)g.computeBoundingSphere();
   const radius=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis();
   if(radius<18)reach=(smallGPU?18:25)+radius*2;
  }
  parts.push({layers:o.layers,bounds,reach});
 });
 return parts;
}
function cull(parts){
 for(const {layers,bounds,reach} of parts){
  layers.mask=drawFrustum.intersectsBox(bounds)&&(reach===Infinity||bounds.distanceToPoint(cam.position)<reach)?1:0;
 }
}
let shellParts;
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
function renderWorld(){
 if(!canvasFallback&&exteriorFit?.pitch?.update())schedule();
 cam.updateMatrixWorld();drawFrustum.setFromProjectionMatrix(vpMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 if(shellParts&&!canvasFallback)cull(shellParts);
 const zone=viewZone(v.dataset.walkZone);
 if(!canvasFallback)streetBus?.update(cam,drawFrustum,cam.userData.walk?v.dataset.walkPosition:null,cam.userData.walk?zone:null);
 const hall1Room=hall1AtriumSkin&&isHall1AtriumView(cam.userData.walk,zone,cam.position);
 for(const {node,box,parts} of floorBoxes){
  node.visible=drawFrustum.intersectsBox(box)&&(!(hall1Room==='atrium'||hall1Room==='lounge')||node.userData.dmuFloor!=='1h-4f');
  if(!node.visible||!parts||canvasFallback)continue;
  if(box.distanceToPoint(cam.position)>(smallGPU?85:115)){node.visible=false;continue;}
  cull(parts);
 }
 lightRoom(!!(cam.userData.walk&&zone?.startsWith('floor:')));
 v.dataset.h3OutsideWindowClear=String(h23Photo?.update(cam.userData.walk,zone)??false);
 v.dataset.h1PlazaFacingOutside=String(h1PlazaFacing?.update(cam.userData.walk,zone)??false);
 const hall1Inside=cam.userData.walk&&(zone==='floor:1h-1f'||zone==='floor:1h-4f'||zone==='floor:lib-1f');
 if(hall1AtriumSkin){hall1AtriumSkin.atrium.visible=!hall1Inside;hall1AtriumSkin.lounge.visible=!hall1Inside;}
 v.dataset.interiorV41Hidden=String(interiorViewMasks?.update(cam.userData.walk,zone,cam.position)||0);
 exteriorFit?.updateHall6(cam.userData.walk&&zone==='floor:6h-1f');
 v.dataset.hall1AtriumRestored=String(!!hall1Room);v.dataset.hall1ReviewRoom=hall1Room||'';
 v.dataset.hall4RearOutsideFragmentsHidden=String(hall4RearRestore?.update(cam.userData.walk,zone,cam.position)||0);
 const eligible=!hall1Room&&q.get('doorDraw')!=='full'&&v.dataset.mode==='walk'&&v.dataset.walkView!=='avatar'&&!!v.dataset.walkDoor;
 if(doorDraw){const used=doorDraw.draw(scene,cam,vpMatrix,eligible,cam.userData.walk&&zone||'');v.dataset.doorDraw=used?'cached-color-depth':'scene';}
 else renderer.render(scene,cam,eligible);
}
const campusPolarLimit=Math.PI*.485;
const dirHome=new Vector3(.76,.88,1.13).normalize(),co=new Vector3(),right=new Vector3(),up=new Vector3(),dv=new Vector3();
function disable(off){for(const id of ['all','zoomIn','zoomOut','home'])$(id).disabled=off;select.disabled=off||bounds.size===0;$('tags').disabled=off||bounds.size===0;}
function schedule(){if(pending||!ready)return;pending=true;requestAnimationFrame(()=>{pending=false;try{renderWorld();labels();}catch(err){if(!canvasFallback)swap();else fail('이 기기에서 3D 모델을 그리지 못했어.');}});}
function dims(){return [Math.max(1,stage.clientWidth),Math.max(1,stage.clientHeight)];}
function init(sw=false){
 let r;if(!sw){try{r=new WebGLRenderer({logarithmicDepthBuffer:true,antialias:structure,alpha:false,powerPreference:'default'});r.outputColorSpace=SRGBColorSpace;}catch{sw=true;}}
 if(sw)r=new SoftwareOrbit();
 renderer=r;canvasFallback=sw;v.dataset.renderer=sw?'canvas2d':'webgl';const cv=r.domElement;cv.tabIndex=0;cv.setAttribute('aria-label','캠퍼스 3D 모형. 드래그나 방향키로 회전하고, 휠이나 두 손가락으로 확대할 수 있어.');stage.replaceChildren(cv);
 orbit=new OrbitControls(cam,cv);orbit.enableDamping=false;orbit.screenSpacePanning=true;orbit.rotateSpeed=.67;orbit.panSpeed=.80;orbit.zoomSpeed=.90;orbit.minPolarAngle=.055;orbit.maxPolarAngle=campusPolarLimit;orbit.enablePan=true;orbit.enableZoom=true;
 orbit.addEventListener('change',schedule);orbit.addEventListener('start',()=>{autoFrame=false;});
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!canvasFallback)setTimeout(swap,0);},{once:true});
 resize?.disconnect();stopDisplayScale?.();const sizing=()=>{const [w,h]=dims();cam.aspect=w/h;
 if(cam.isOrthographicCamera){cam.left=-cam.top*cam.aspect;cam.right=-cam.left;}
 cam.updateProjectionMatrix();if(sw)r.setSize(w,h);else{
  const p=displayPlan(w,h,false,r.capabilities.maxTextureSize);
  const ratio=smallGPU&&!structure?Math.min(p.ratio,1.6,Math.sqrt(1150000/(w*h))):p.ratio;
  r.setDrawingBufferSize(w,h,ratio);
 }if(ready&&autoFrame&&!walkControl.active())focus(selected,selected!=='campus'&&!openingFrame,openingFrame);else schedule();};resize=new ResizeObserver(sizing);resize.observe(stage);stopDisplayScale=watchDisplayScale(sizing);sizing();
}
function swap(){if(canvasFallback)return;doorDraw?.dispose();doorDraw=null;daylight?.dispose();daylight=null;const target=orbit.target.clone(),eye=cam.position.clone(),min=orbit.minDistance,max=orbit.maxDistance,polar=orbit.maxPolarAngle;orbit.dispose();try{init(true);orbit.target.copy(target);cam.position.copy(eye);orbit.minDistance=min;orbit.maxDistance=max;orbit.maxPolarAngle=polar;if(model){for(const {node} of floorBoxes)node.visible=true;if(hall1AtriumSkin){hall1AtriumSkin.atrium.visible=true;hall1AtriumSkin.lounge.visible=true;}hall4RearRestore?.reset();interiorViewMasks?.reset();h1PlazaFacing?.reset();h23Photo?.reset();renderer.prepare(model);}if(walkControl.active())walkControl.restoreCanvas();else orbit.update();schedule();}catch{fail('이 기기에서 3D 모델을 그리지 못했어.');}}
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
 sections.label=structure?'연결부와 촬영 지점':'이번 수정한 곳';
 for(const [id,r] of Object.entries(data?.__views||{})){
  if(!validVec(r.eye)||!validVec(r.target)||!r.label)continue;
  spots.set(id,r);sections.append(new Option(r.label,id));
 }
 if(sectionCount())select.add(sections);
 neighborhoodLegend.setDetailViews(spots);
 disable(!ready);
 function sectionCount(){return sections.children.length;}
}
function labels(){if(walkControl.active()){layer.hidden=true;return;}v.dataset.eye=cam.position.toArray().map(x=>x.toFixed(2)).join(',');v.dataset.distance=cam.position.distanceTo(orbit.target).toFixed(2);layer.hidden=!tags||structure&&spots.has(selected);if(layer.hidden||!bounds.size)return;cam.updateMatrixWorld();let placed=[];const [w,h]=dims();
 const arr=[];for(const row of bounds.values()){const pr=row.anchor.clone().project(cam);if(pr.z>1||pr.z< -1||pr.x<-.95||pr.x>.95||pr.y<-.92||pr.y>.95){row.el.hidden=true;continue;}const x=(.5+.5*pr.x)*w,y=(.5-.5*pr.y)*h;arr.push({row,x,y,z:pr.z});}
 arr.sort((a,b)=>(a.row.id===selected?-2:0)-(b.row.id===selected?-2:0)||a.z-b.z);
 for(const {row,x,y} of arr){const rw=Math.max(34,row.label.length*9+10),rh=19,l=x-rw/2,r=x+rw/2,t=y-rh;
  if((x>w-57&&y<155)||(x<115&&y<43)||placed.some(([a,b,c,d])=>l<b+2&&r>a-2&&t<d+2&&y>c-2)){row.el.hidden=true;continue;}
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
  selected=bounds.has(id)?id:'campus';select.value=selected;v.dataset.focus=selected;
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
  selected=id;select.value=id;$('place').textContent=detail.label;v.dataset.focus=id;
  orbit.target.set(...detail.target);cam.position.set(...detail.eye);
  cam.fov=Number.isFinite(detail.fov)?MathUtils.clamp(detail.fov,32,65):45;
  orbit.minDistance=.8;orbit.maxDistance=Math.max(120,boxRadius*6);cam.near=.055;cam.far=Math.max(700,boxRadius*10);
  const responsive=fitNewLandmark(id);cam.updateProjectionMatrix();orbit.update();autoFrame=responsive;schedule();return;
 }
 cam.fov=45;
 const row=bounds.get(id),wide=Boolean(!row&&id==='all'&&contextBox);
 const box=row?.box||(wide?contextBox.clone().union(campusBox):bounds.size>1?campusBox:world);
 selected=row?id:wide?'all':'campus';select.value=selected;
 $('place').textContent=row?.label||(wide?'캠퍼스와 주변 거리':'캠퍼스 전체');v.dataset.focus=selected;
 const isCampus=!row&&!wide&&bounds.size>1;
 const center=box.getCenter(new Vector3()),off=preserve?cam.position.clone().sub(orbit.target).normalize():row?dirHome.clone():isCampus?campusHomeDirection(cam.aspect):(cam.aspect<.95?new Vector3(1.15,1.30,.43):new Vector3(.46,1.18,1.16)).normalize();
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
 if(openingFrame&&(isCampus||wide)){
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
 pushBall:(state,dx,dz)=>{if(!canvasFallback)exteriorFit?.pitch?.push(state,dx,dz);},
 viewport:v,canvasHost:stage,camera:perspective,structure,changed:schedule,setLayout:schedule,donggrae,hasAvatarGraphics:()=>!canvasFallback,
 setControls(on){
  if(orbit)orbit.enabled=on;
  if(structure){
   cam=on?orbit.object:perspective;
   const [w,h]=dims();cam.aspect=w/h;cam.up.set(0,1,0);
   $('plan').hidden=!on;
   document.querySelector('.keyhelp').textContent=on?'운동장 높이 0 m · 사진과 기존 모델 기준 추정':'Space 상승 · Shift 하강 · X 착지 · Esc 나가기';
  }
  perspective.userData.walk=!on;
 },
 getStage(){return renderer?.domElement;},
 getFlightBox(){if(!world)return null;const b=contextBox?world.clone().union(contextBox):world;return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z,top:Math.ceil(b.max.y)+70,far:Math.max(800,b.min.distanceTo(b.max)*1.35)};},
 doorMoved(nodes){if(canvasFallback)renderer.updateDoors(nodes);},
 enterOrbit(){autoFrame=true;focus(selected);},
});
const progress=$('progress'),msg=$('loading-msg');
function phase(text){progress.removeAttribute('value');msg.textContent=text;}
async function readGLB(){
 const response=await fetch(structure?'./structure.glb?v=54i':'./campus.bin?v=unified-v36',{cache:'no-cache'});if(!response.ok)throw Error('HTTP '+response.status);
 let download=response;
 if(response.body&&typeof TransformStream!=='undefined'){
  let total=+(response.headers.get('content-length')||0),seen=0,last=0;
  const meter=new TransformStream({transform(bytes,controller){seen+=bytes.byteLength;const now=performance.now();if(now-last>145||seen===total){last=now;msg.textContent='캠퍼스 통합 모델 읽는 중 · '+(seen/1048576).toFixed(1)+' MB';if(total){progress.max=total;progress.value=Math.min(seen,total);}}controller.enqueue(bytes);}});
  download=new Response(response.body.pipeThrough(meter));
 }
 // A large Response.blob() can fail even after HTTP 200. Keep the download in memory.
 let bytes=await download.arrayBuffer();
 const data=new Uint8Array(bytes);
 if(data[0]===31&&data[1]===139){
  phase('압축을 풀고 있어.');
  if(typeof DecompressionStream!=='undefined'){
   bytes=await new Response(new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }else{
   const a=gunzipSync(data);bytes=a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength);
  }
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
 phase('실내와 출입문, 보행 경로를 연결하고 있어.');
 await walkControl.preload(model.userData.lobbies);
 scene.add(model);walkControl.bindModel(model);
 v.dataset.floorCount=String(floorBoxes.length);
 if(canvasFallback)renderer.prepare(model);
 ready=true;indexBounds(survey);disable(false);
 select.insertBefore(walkControl.indoorOptions(),select.querySelector('optgroup'));
 walkControl.enable();
 $('wait').hidden=true;v.dataset.state='ready';v.dataset.mode='orbit';
 const plan=$('plan'),help=$('orbitHelp'),orbitHelp=help.textContent;
 function changeProjection(top){
  cam=top?new OrthographicCamera(-1,1,1,-1,.1,1000):perspective;
  const [w,h]=dims();cam.aspect=w/h;
  orbit.object=cam;orbit.minPolarAngle=top?0:.055;orbit.enableRotate=!top;
  orbit.minDistance=.2;orbit.maxDistance=2000;orbit.minZoom=.4;orbit.maxZoom=100;
  orbit.mouseButtons.LEFT=top?MOUSE.PAN:MOUSE.ROTATE;orbit.touches.ONE=top?TOUCH.PAN:TOUCH.ROTATE;
  plan.textContent=top?'입체 보기':'배치도';
  help.textContent=top?'드래그로 이동 · 휠 또는 두 손가락으로 확대':orbitHelp;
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
}
(async()=>{try{
 if(structure){
  document.title=document.querySelector('h1').textContent='캠퍼스 전체 구조';
  document.querySelector('.eyebrow').textContent='동양미래대학교 · 구조 검토본';
  v.setAttribute('aria-label','캠퍼스 구조와 배치도, 실내외 1인칭 걷기');
  const nav=document.querySelector('nav');
  nav.append(Object.assign(document.createElement('a'),{href:'./?mode=walk&start=main',textContent:'캠퍼스 걷기'}));
  document.querySelector('label[for="building"]').textContent='건물·실내';
  nav.append(Object.assign(document.createElement('a'),{href:'./structure.glb',download:'structure.glb',textContent:'GLB 저장'}));
  document.querySelector('.keyhelp').textContent='운동장 높이 0 m · 사진과 기존 모델 기준 추정';
  $('loading-msg').textContent='건물 9동의 외부와 실내를 불러오고 있어.';
  for(const el of document.querySelectorAll('.walkDescription'))el.hidden=true;
 }
 init(q.get('renderer')==='canvas'||q.get('renderer')==='canvas2d');
 const navReady=!structure&&walkControl.preload().catch(e=>{console.warn('Walk preflight:',e);return null;});
 const opts=!structure&&fetch('./buildings.json?v=unified-v39',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({}));
 const bytes=await readGLB();phase(structure?'건물과 연결로를 배치하고 있어.':'건물 안팎과 나무를 함께 배치하는 중이야.');
 const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
 const gltf=await loader.parseAsync(bytes,new URL('./',location.href).href);model=gltf.scene;model.updateMatrixWorld(true);
 if(structure)return await showStructure();
 try{const h8Finish=applyHall8StairFinish(model);v.dataset.h8FinishedTreads=String(h8Finish.nTreads);v.dataset.h8TreadBands=String(h8Finish.nGold);}
 catch(e){v.dataset.h8FinishedTreads='0';console.warn('H8 photo finish:',e);}
 try{h23Photo=refineH23PhotoExteriors(model);v.dataset.h23PhotoFaces=String(h23Photo.exteriorFaces);v.dataset.h3PhotoClearFaces=String(h23Photo.indoorShellFaces);v.dataset.h2RoofCorners=String(h23Photo.roofCorners);}
 catch(e){v.dataset.h23PhotoFaces='0';console.warn('H2/H3 photo finish:',e);}
 const hall6Rear=restoreHall6Rear(model);v.dataset.hall6RearBanks=String(hall6Rear.outerDoorBanks||0);
 v.dataset.hq4ReviewLeaves=String(restorePlazaModel(model));
 try{v.dataset.h3GlassPanes=String(restoreH3OperableGlass(model));}
 catch(e){v.dataset.h3GlassPanes='0';console.warn('H3 plaza door glass:',e);}
 const fieldNet=restoreHall6FieldNet(model);v.dataset.fieldNetPanels=String(fieldNet.restoredPanels||0);
 phase('학교 밖 건물의 표면을 준비하고 있어.');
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
 const plazaPavers=applyPlazaPavingPhotoV42(model);
 v.dataset.plazaPhotoPaverFaces=String(plazaPavers.faces);
 const h45Photo=applyH45ExteriorPhotoV42(model);
 v.dataset.h4PhotoRamp=String(h45Photo.ramp);v.dataset.h5BrickFaces=String(h45Photo.brickFaces);
 const eastPavers=restoreCentralPlazaSettsV42(model);
 v.dataset.plazaEastPaverFaces=String(eastPavers.faces);
 const h67Photo=applyH67PhotoV42(model);v.dataset.h7PhotoBedSegments=String(h67Photo.bedSegments||0);v.dataset.h7PhotoBark=String(h67Photo.barkSourceFaces||0);v.dataset.h7PhotoPierBricks=String(h67Photo.pierBricks||0);
 v.dataset.campusJoinFaces=String(fitCampusJoins(model));
 fitSurvey(model,false);
 exteriorFit=fitExterior(model,!canvasFallback);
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
 // One scene, one parse. All geometry, shaders, and walk grids are prepared
 // while the loading overlay is visible, never in a doorway interaction.
 walkWorld=await navReady;
 const canWalk=!!walkWorld&&walkControl.bindModel(model);
 if(!canvasFallback){
  phase('건물 표면과 실내 조명을 준비하고 있어.');
  model.updateMatrixWorld(true);
  finishMasonry(model);
  const windows=finishWindows(model);
  const neighborhood=finishNeighborhood(model);
  finishVegetation(model);
  finishGround(model);
  batchPaint(model);
  finishInteriors(model);
  finishRoomLights(model);
  const setOutdoor=eveningLights(model);
  daylight=lightCampus(scene,model,renderer,sky,sun,smallGPU);
  setupEvening(night=>{
   windows.value=neighborhood.value=Number(night);
   setOutdoor(night);
  });
  daylight.update(false,cam);
 }else setupEvening();
 prepareMovingLayers(scene,model,cam);
 // Exterior and fitted floor transforms are fixed. DoorRig updates only the
 // moving pivot/children; Three no longer walks thousands of static matrices.
 scene.updateMatrixWorld(true);scene.matrixWorldAutoUpdate=false;
 if(!canvasFallback)shellParts=[
  ...fixedParts(model.getObjectByName('DMU_EXTERIOR'),false),
  ...fixedParts(model.getObjectByName('Exterior survey v54'),false)
 ];
 model.traverse(o=>{if(o.userData.dmuFloor||o.name.startsWith('DMU_FLOOR_'))floorBoxes.push({
  node:o,box:new Box3().setFromObject(o).expandByScalar(2.5),parts:canvasFallback?null:fixedParts(o,true)
 });});
 const place=q.get('spot')||q.get('b')||decodeURIComponent(location.hash.slice(1));
 const startWalking=q.get('mode')==='walk'||(!q.has('mode')&&!place);
 indexBounds(await opts);focus(unwrapKey(place),false,!startWalking);
 if(canvasFallback)renderer.prepare(model);
 else{
  phase('처음 한 번만 실내와 출입문을 준비하고 있어.');
  doorDraw=makeDoorDrawCache(renderer,smallGPU);
  if(renderer.compileAsync)await renderer.compileAsync(scene,cam);else renderer.compile?.(scene,cam);
  // Let small devices upload interiors only as they enter the view. On
  // desktops pre-warm the moving leaves to avoid a hitch at the first door.
  if(!smallGPU){
   const warmSize=renderer.getSize(new Vector2()),ratio=renderer.getPixelRatio(),culled=[];
   model.traverseVisible(o=>{if(o.isMesh&&o.frustumCulled){culled.push(o);o.frustumCulled=false;}});
   try{renderer.setPixelRatio(1);renderer.setSize(2,2,false);renderer.render(scene,cam);cam.updateMatrixWorld();doorDraw.draw(scene,cam,vpMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),true);}
   finally{for(const o of culled)o.frustumCulled=true;renderer.setPixelRatio(ratio);renderer.setSize(warmSize.x,warmSize.y,false);}
  }
 }
 v.dataset.sceneLoads='1';v.dataset.floorCount=String(floorBoxes.length);
 ready=true;disable(false);renderWorld();labels();v.dataset.state='ready';v.dataset.mode='orbit';$('wait').hidden=true;walkControl.enable(canWalk);
 if(canWalk&&startWalking)await walkControl.start(q.get('start')||'main');
 }catch(err){console.error('Campus exterior:',err);fail(String(err.message||'').includes('HTTP 404')?'통합 모델 파일을 찾을 수 없어.':'캠퍼스 3D 파일을 읽지 못했어. 연결을 확인하고 다시 시도해줘.');}})();
