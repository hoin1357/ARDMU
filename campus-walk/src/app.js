import * as T from 'three';
import {SoftwareView} from './software.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {addH8Crt} from 'dmu:review_h8_crt.js';
import {addH8ReviewDetails} from 'dmu:review_h8_details.js';
import {addH8LiftPhotoD} from 'dmu:photo_h8_lift_d.js';
import {applyH8AuditoriumRailTopF} from 'dmu:photo_h8_auditorium_rail_f.js';
import {applyH8BlueBenchE} from 'dmu:photo_h8_blue_bench_e.js';
import {applyH8GallerySeats} from 'dmu:photo_h8_gallery_seats.js';
const by=s=>document.getElementById(s);
const buildings={
 h8:['8호관 1층 · 강당 앞 홀','1층 홀과 대기 공간','강당 중앙 목재문 두 쌍의 손잡이 길이·테두리·표찰 위치, 초록 대기석 두 줄을 맞췄어.'],
 h1:['1호관 103호 · 창가 탁자','수정 구역 3D','창가 탁자 3개를 사진처럼 각진 상판과 사각 받침으로 바꿨어.'],
 h3:['3호관 1층 · 계단참 의자','수정 구역 3D','연결 의자 아래에 벌어진 쇠다리 세 쌍과 가로 지지를 넣었어.'],
 h4:['4호관 1층 · 창가 의자','수정 구역 3D','창가 의자 두 개의 등판과 가는 지주를 사진에 맞췄어.'],
 h6:['6호관 1층 · 분리수거대','수정 구역 3D','서쪽 승강기 앞에 낮은 통과 높은 금속대를 두 개로 나눴어.'],
 lib:['도서관 4층 · 열람대','수정 구역 3D','북측 열람대에서 사진으로 확인한 탁상등 네 자리만 채웠어.'],
};
const views={door:[[17.25,-1.65,1.54],[17.25,3.88,1.80],54],bench:[[33.7,2.15,1.67],[33.0,-.24,.70],58],all:[[20.00,1.55,1.55],[16.70,3.86,1.50],56]};
let renderer,scene,camera,control,active,display,benchOnly,activePlan,choice='h8',mode='3d',serial=0;
const viewer=by('viewer'), loader=new GLTFLoader(), cache=new Map();
const coord=(p,[u,v,h])=>{const [x,z,y]=p.origin,a=p.angle,c=Math.cos(a),s=Math.sin(a);return new T.Vector3(x+c*u-s*v,y+h,-z-s*u-c*v);};
function prepHall(raw){
  let plan;raw.updateMatrixWorld(true);
  raw.traverse(n=>{if(n.userData.survey_plan){const p=JSON.parse(n.userData.survey_plan);if(p.id==='inside8f1')plan=p;}});
  if(!plan)throw Error('missing hall plan');
  const group=new T.Group();
  raw.traverse(n=>{if(n.isMesh&&n.userData.survey_level===plan.id){const m=n.clone(false);n.matrixWorld.decompose(m.position,m.quaternion,m.scale);group.add(m);}});
  const nav={position:at=>coord(plan,at),local:(x,z)=>{const d=x-plan.origin[0],e=-z-plan.origin[1],c=Math.cos(plan.angle),s=Math.sin(plan.angle);return [c*d+s*e,-s*d+c*e];}};
  const level={group,plan,nav};
  addH8Crt(T,level); addH8ReviewDetails(T,level); addH8LiftPhotoD(T,level);
  applyH8AuditoriumRailTopF(T,level);applyH8BlueBenchE(T,level);applyH8GallerySeats(T,level);
  if(!group.getObjectByName('photo-review/Hall8/1F/central-wood-door-hardware')||!group.getObjectByName('photo-review/Hall8/1F/gallery-green-two-frames'))throw Error('missing review geometry');
  return {model:group,plan};
}
function initialize(){
 if(renderer) return;
 try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'default'});viewer.dataset.renderer='webgl';}
 catch{renderer=new SoftwareView();viewer.dataset.renderer='canvas2d';}
 renderer.setPixelRatio(Math.min(1.45,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.domElement.setAttribute('aria-label','3D 모델');viewer.append(renderer.domElement);
 scene=new T.Scene();scene.background=new T.Color(0xc4c5bb);
 const lamp=new T.DirectionalLight(0xfff7ea,1.5);lamp.position.set(-25,35,18);
 scene.add(new T.HemisphereLight(0xfaf8f1,0xacafa7,1.95),lamp);
 camera=new T.PerspectiveCamera(52,1,.025,350);
 control=new OrbitControls(camera,renderer.domElement);
 control.enableDamping=viewer.dataset.renderer==='webgl';control.dampingFactor=.14;control.rotateSpeed=.55;control.zoomSpeed=.85;control.panSpeed=.55;
 control.minDistance=.15;control.maxDistance=120;
 const size=()=>{if(!viewer.hidden&&viewer.clientHeight>0){camera.aspect=viewer.clientWidth/viewer.clientHeight;camera.updateProjectionMatrix();renderer.setSize(viewer.clientWidth,viewer.clientHeight,false);}};
 new ResizeObserver(size).observe(viewer);size();
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('3D 화면이 멈췄어. 수정 전후 이미지는 계속 볼 수 있어.');});
 renderer.setAnimationLoop(()=>{if(!viewer.hidden&&active){control.update();renderer.render(scene,camera);}});
}
function frame(preset){
 if(!active)return;
 if(display)scene.remove(display);
 if(activePlan&&preset==='bench'){
   if(!benchOnly){
    active.updateMatrixWorld(true);
    const q=active.getObjectByName('photo-review/Hall8/1F/gallery-green-two-frames');
    benchOnly=q.clone(true);q.matrixWorld.decompose(benchOnly.position,benchOnly.quaternion,benchOnly.scale);
   }
   display=benchOnly;
 }else display=active;
 scene.add(display);
 if(activePlan&&views[preset]&&preset!=='bench'){
   const [eye,target,fov]=views[preset]; camera.fov=fov;camera.position.copy(coord(activePlan,eye));control.target.copy(coord(activePlan,target));
 }else{
   const bounds=new T.Box3().setFromObject(display);
   const mid=bounds.getCenter(new T.Vector3()), s=bounds.getSize(new T.Vector3()), span=Math.max(s.x,s.y,s.z,.2);
   camera.fov=50;camera.position.copy(mid).add(new T.Vector3(span*.55,span*.54,span*1.10));control.target.copy(mid);
 }
 camera.updateProjectionMatrix();control.update();viewer.dataset.view=preset;
}
function fallback(message){viewer.dataset.state='error';by('status').textContent=message;mode='compare';updateUI();}
function updateUI(){
 const [name,limit,detail]=buildings[choice];by('place').textContent=name;by('limit').textContent=limit;by('detail').textContent=detail;
 by('picture').src='./media/'+choice+'.jpg';by('picture').alt=name+' 모델 수정 전후';
 by('compare-image').href=by('picture').src;
 viewer.hidden=mode==='compare';by('pictures').hidden=mode!=='compare';
 by('three').setAttribute('aria-pressed',mode==='3d');by('compare').setAttribute('aria-pressed',mode==='compare');
 by('views').hidden=mode!=='3d'||choice!=='h8';by('touch').hidden=mode!=='3d';
}
async function show(){
 const t=++serial, id=choice;updateUI();if(mode!=='3d')return;
 by('status').textContent='3D 모델을 불러오는 중…';viewer.dataset.state='loading';
 try{
  initialize();
  if(!cache.has(id)){
    cache.set(id,loader.loadAsync('./media/'+id+'.glb').then(x=>id==='h8'?prepHall(x.scene):{model:x.scene,plan:null}).catch(e=>{cache.delete(id);throw e;}));
  }
  const data=await cache.get(id);if(t!==serial)return;
  active=data.model;activePlan=data.plan;
  frame(id==='h8'?'door':'object');renderer.render(scene,camera);viewer.dataset.state='ready';viewer.dataset.model=id;
 }catch(e){if(t===serial){fallback('이 폰에서는 3D를 바로 불러오지 못했어. 아래 수정 전후 이미지를 볼 수 있어.');viewer.dataset.reason=e.message;}}
}
by('building').addEventListener('change',e=>{choice=e.target.value;show();});
by('three').addEventListener('click',()=>{mode='3d';show();});
by('compare').addEventListener('click',()=>{mode='compare';show();});
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>frame(b.dataset.view)));
const from=new URLSearchParams(location.search);if(Object.hasOwn(buildings,from.get('hall'))){choice=from.get('hall');by('building').value=choice;}
if(from.get('view')==='compare'){mode='compare';}
show();
