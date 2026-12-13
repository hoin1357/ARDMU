import {Matrix4,Mesh} from 'three';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';
import {fitH6Entrance} from './h6-entry-v57.mjs';
import {fitRearLane} from './rear-lane-v66.mjs';

// Same local frame as the 6h-1f doors in survey-fit-v49. The rear lightwell
// runs along -Z and the basketball court is on the +Z side.
export function fitHall6(model,tools){
 fitH6Entrance(model,tools);
 fitRearLane(model,tools);
 const floor=model.getObjectByName('DMU_FLOOR_6h-1f');
 const yaw=-12.787*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
 const local=new Matrix4().makeRotationY(-yaw).multiply(new Matrix4().makeTranslation(69.623,-12.73,104.911));
 const world=(u,v)=>[-69.623+c*u+s*v,-104.911-s*u+c*v];
 const pairs=[];
 function panel(name,color,u,U,h,H,v,V){
  const [x,z]=world((u+U)/2,(v+V)/2),a=(U-u)/2,b=(V-v)/2;
  return tools.box('H6 '+name,color,x-a,x+a,12.73+h,12.73+H,z-b,z+b,yaw);
 }
 // P33 / 161215. Both stair cores have registered interior landings
 // beyond the actual window line. Retain those complete rooms indoors.
 // Outside, reveal the existing vertical glazing and metal grating.
 const skins=[];
 // v41 extracted this long wall from the original floor batch. Its old
 // proximity mask runs before this indoor/outdoor visibility selection.
 const rear=floor.getObjectByName('v41 indoor visibility · geometry_84_4 · outside-h67');
 floor.traverse(o=>{if(o.isMesh&&/^(geometry_|overhead_)/.test(o.name))skins.push(o);});
 for(const o of skins){
  const cuts=[[-91,.2,-.6,4.6,-9.2,-7.60]];
  const {geometry}=trimVolumes({geometry:o.geometry,matrixWorld:local.clone().multiply(o.matrixWorld)},cuts);
  if(!geometry)continue;
  const outer=new Mesh(geometry,o.material);
  outer.name='H6 exterior '+o.name;
  outer.matrix.copy(o.matrix);outer.matrixAutoUpdate=false;
  o.userData.dmuViewVisibility=outer.userData.dmuViewVisibility=true;
  o.parent.add(outer);pairs.push([o,outer]);
 }
 // P46. The old sloping base rose through the tree bed between the court
 // and the stair retaining wall. The separate topsoil mesh spans this cut.
 const base=model.getObjectByName('exterior_168_168_156@1');
 const grade=trimVolumes({geometry:base.geometry,matrixWorld:local.clone().multiply(base.matrixWorld)},
  [[-101.93,-96.54,.11,1.93,-3.68,3.45]]);
 if(grade.geometry)base.geometry=grade.geometry;
 const metal=0xc3c6c1;
 // P49, 161120. The recessed entrance interrupts the grating. Keep
 // both pairs and their full swing clear between the flanking rails.
 // Clear the old freestanding light including its arm over the approach.
 for(const color of ['60_72_72','156_156_156']){
  const o=model.getObjectByName('exterior_'+color+'@1');
  const {geometry}=trimVolumes({geometry:o.geometry,matrixWorld:local.clone().multiply(o.matrixWorld)},
   [[-77.30,-76.99,-.05,5.22,12.19,12.78]]);
  if(geometry)o.geometry=geometry;
 }
 for(const [u,U] of [[-81.5,-77.57],[-72.28,-60.9]]){
  panel('grating',0x485358,u,U,.04,.054,10.14,12.23);
  for(let i=1;i<17;i++){
   const z=10.14+i*.123;
   panel('grating rib',0x697277,u,U,.054,.062,z,z+.012);
  }
  for(let x=u;x<U;x+=.615)panel('grating joint',0x818787,x,x+.019,.054,.066,10.14,12.23);
 }
 const rail=(u,U,v,V)=>{
  const n=Math.ceil(Math.hypot(U-u,V-v)/1.42);
  for(let i=0;i<=n;i++){
   const x=u+(U-u)*i/n,z=v+(V-v)*i/n;
   panel('post',metal,x-.021,x+.021,-.035,1.06,z-.021,z+.021);
   if(i<n){
    const [a,b]=world(x,z),[A,B]=world(x+(U-u)/n,z+(V-v)/n);
    tools.block(Math.min(a,A)-.022,Math.max(a,A)+.022,Math.min(b,B)-.022,Math.max(b,B)+.022,12.3,13.77);
   }
  }
  for(const y of [.26,.52,.78,1.025])panel('rail',metal,u-.017,U+.017,y,y+.035,v-.017,V+.017);
 };
 rail(-72.28,-72.28,10.18,12.22);
 rail(-72.28,-60.9,12.22,12.22);
 rail(-60.9,-60.9,10.18,12.22);
 rail(-81.5,-77.57,12.22,12.22);
 rail(-77.57,-77.57,11.36,12.22);
 panel('seat base',0x4b3933,-72.75,-72.35,-.03,.39,10.5,12.34);
 for(let i=0;i<4;i++){
  const x=-72.78+i*.116;
  panel('seat slat',0x765140,x,x+.108,.39,.436,10.46,12.38);
 }
 const [x,z]=world(-72.55,11.42);
 tools.block(x-.36,x+.36,z-.98,z+.98,12.35,13.15);
 return inside=>{
  if(rear)rear.visible=inside;
  for(const [original,outside] of pairs){original.visible=inside;outside.visible=!inside;}
 };
}
