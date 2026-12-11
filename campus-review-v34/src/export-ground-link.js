import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {createSurvey} from 'dmu:survey_walk.js';
import {extractRoomStudies} from 'dmu:room_visit.js';
import {removeLegacyLibraryShelf} from 'dmu:review_lib_legacy_shelf.js';
import {finishCampusGlazing} from 'dmu:campus_glazing.js';
const ids=['1h-1f','1h-4f','3h-1f','4h-1f','4h-6f','6h-1f','inside8f1','inside8f2','inside8f3','inside8f4','lib-1f','lib-4f'];
const label=['1호관 1층','1호관 4층','3호관 1층','4호관 1층','4호관 6층','6호관 1층','8호관 1층','8호관 2층','8호관 3층','8호관 4층','도서관 1층','도서관 4층'];
const post=(n,body)=>fetch(location.pathname+'/'+n,{method:'POST',body}).then(r=>{if(!r.ok)throw Error('failed to export '+n);});
const round=n=>Math.round(n*1000)/1000;
const colors=new WeakMap(), surf=document.createElement('canvas');
surf.width=surf.height=1; const ctx=surf.getContext('2d',{willReadFrequently:true});
function flat(orig){
 if(colors.has(orig))return colors.get(orig);
 const m=new T.MeshStandardMaterial({color:orig.color?.clone()??new T.Color(.68,.68,.66),
  side:orig.side,transparent:orig.transparent,opacity:orig.opacity,roughness:.84,metalness:0,
  emissive:orig.emissive?.clone()??new T.Color(0),emissiveIntensity:Math.min(orig.emissiveIntensity??0,1)});
 if(orig.map?.image){try{
  ctx.clearRect(0,0,1,1);ctx.drawImage(orig.map.image,0,0,1,1);
  const p=ctx.getImageData(0,0,1,1).data;
  if(p[3]>=5)m.color.multiply(new T.Color().setRGB(p[0]/255,p[1]/255,p[2]/255,T.SRGBColorSpace));
 }catch{}}
 const name=orig.name?.split(' · ').at(-1).replace(/[^\p{L}\p{N} _.\-]/gu,'').slice(0,60);
 m.name=name||'floor finish';colors.set(orig,m);return m;
}
async function go(){
 const raw=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(location.pathname+'/campus.glb')).scene;
 const scene=new T.Scene();scene.add(raw);finishCampusGlazing(T,raw);removeLegacyLibraryShelf(raw);
 const studies=extractRoomStudies(T,raw);
 const {levels}=createSurvey(T,raw,scene,null,null,studies);
 const meta={source:__DMU_MODEL_REVISION__,floors:{}};
 // The mobile connected ground-floor pair keeps a single physical glass
 // bank and displays it held open, like the filmed door is opened to walk in.
 const paired = ['1h-1f','lib-1f'];
 const joined = paired.map(id => {
   const level=levels.get(id), door=level.drawing.doors[0];
   if(door.orient!=='V'||door.leafStyle!=='library-link'||door.w!==2.2)throw Error('Unexpected ground-floor connector');
   const bank = level.doorBanks.get(0); if(!bank||bank.leaves.length!==2)throw Error('Missing glass leaves');
   bank.setFraction(1);
   return {id,door,located:level.nav.world(door.x,door.y),width:bank.width};
 });
 const [a,b]=joined;
 if(Math.hypot(a.located.x-b.located.x,a.located.y-b.located.y,a.located.z-b.located.z)>0.001||Math.abs(a.width-b.width)>0.001)throw Error('Ground-floor seam does not match');

 for(const [i,id] of ids.entries()){
  if(!paired.includes(id))continue;
  const level=levels.get(id);if(!level)throw Error(id+' missing');
  const root=new T.Group(), base=level.plan.origin[2];
  root.name=id;level.group.updateWorldMatrix(true,true);
  let count=0,triangles=0,ceilings=0,stack=[];const gate={sawHall3:false,sawHall8Doors:false,sawHall8Bench:false};
  const tree=level.plan.openAir?raw:level.group;
  tree.traverse(o=>{
   if(level.plan.openAir&&o.userData.survey_level!==id)return;
   if(o.name.includes('central-wood-door-hardware'))gate.sawHall8Doors=true;
   if(o.name.includes('gallery-green-two-frames'))gate.sawHall8Bench=true;
   if(o.userData['부위']?.endsWith(' · 의자 공용 금속 다리') && (o.geometry.index?.count??o.geometry.attributes.position.count)===864)gate.sawHall3=true;
   if(!o.isMesh||!o.visible||id==='1h-1f'&&o.userData.planDoorKey==='plan:1h-1f:0')return;
   const m=new T.Mesh(o.geometry,Array.isArray(o.material)?o.material.map(flat):flat(o.material));
   o.matrixWorld.decompose(m.position,m.quaternion,m.scale);m.updateMatrixWorld(true);
   const box=new T.Box3().setFromObject(m);
   const desc=[o.name,o.userData['부위']].filter(Boolean).join(' ');
   const span=box.getSize(new T.Vector3());
   const top=/천장|ceiling|roof|지붕/i.test(desc)||((box.min.y>base+2.25)&&span.y<.28&&span.x>1.25&&span.z>1.25);
   if(top)ceilings++;
   m.name=top?'overhead_'+count:'geometry_'+count;
   m.userData={overhead:top};root.add(m);count++;triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
  });
  if(id==='3h-1f'&&!gate.sawHall3)throw Error('Hall 3 changed chair supports absent');
  if(id==='inside8f1'&&(!gate.sawHall8Doors||!gate.sawHall8Bench))throw Error('Hall 8 latest changes absent');
  if(count<18)throw Error(id+' no floor context');
  root.updateMatrixWorld(true);const bbox=new T.Box3().setFromObject(root,true);
  const step=.24, anchor=joined[0].located, x0=anchor.x+Math.floor((bbox.min.x-anchor.x)/step)*step,
   z0=anchor.z+Math.floor((bbox.min.z-anchor.z)/step)*step;
  const w=Math.ceil((bbox.max.x-x0)/step)+1,d=Math.ceil((bbox.max.z-z0)/step)+1,pts=new Uint16Array(w*d);
  if(w*d>650000)throw Error(id+' nav exceeds expected floor bounds');
  pts.fill(65535);let accessible=0;
  for(let iz=0;iz<d;iz++)for(let ix=0;ix<w;ix++){
   const x=x0+ix*step,z=z0+iz*step,y=level.nav.height(x,z,base+.32);
   if(y===null||!Number.isFinite(y)||level.nav.blocked(x,z,y,.26))continue;
   pts[iz*w+ix]=Math.round((y-base+25)*100);accessible++;
  }
  if(accessible<1)throw Error(id+' insufficient walkable points');
  const a=new Uint8Array(pts.buffer);let str='';
  for(let j=0;j<a.length;j+=8192)str+=String.fromCharCode(...a.subarray(j,j+8192));
  const sp=level.nav.spawn();const spawn=[sp.x,sp.y,sp.z,sp.yaw].map(round);
  meta.floors[id]={label:label[i],title:level.plan.label||label[i],base,limited:['inside8f2','inside8f3','inside8f4'].includes(id),origin:level.plan.origin,angle:level.plan.angle,spawn,
    bounds:[bbox.min.toArray().map(round),bbox.max.toArray().map(round)],gr:[round(x0),round(z0),w,d,step],grid:btoa(str),count,triangles,ceilings,accessible};
  const data=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:false,trs:false});
  if(data.byteLength>20e6)throw Error(id+' floor too large');
  await post(id+'.glb',data);
 }
 await post('floors.json',JSON.stringify(meta));await post('complete','');
}
go().catch(e=>post('error',String(e.stack||e)));
