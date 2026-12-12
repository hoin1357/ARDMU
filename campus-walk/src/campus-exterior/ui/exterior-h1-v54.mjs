import {MeshStandardMaterial,Vector3} from 'three';

// Keep the terrace planter, its shrubs and the sculpture beside the approach
// together on the edge of the paving, clear of both door axes.
function fitApproach(model,library,{box,block,cut}){
 const p=new Vector3();
 for(const id of ['82_6','83_6','167_6','168_6','169_6','170_6']){
  const mesh=library.getObjectByName('geometry_'+id);
  const g=mesh.geometry,pos=g.attributes.position,inv=mesh.matrixWorld.clone().invert();
  const sculpture=id==='167_6';
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
   if(p.x<36.2||p.z<1.14||p.z>(sculpture?7.2:3.05))continue;
   // Leave clearance on the west side for the library terrace door.
   p.x=sculpture?p.x-1.8:36.1+(p.x-36.23)*.6;
   p.y+=sculpture ? .39 : .33;
   p.applyMatrix4(inv);
   pos.setXYZ(i,p.x,p.y,p.z);
  }
  pos.needsUpdate=true;
  g.computeBoundingBox();g.computeBoundingSphere();
 }
 // Remove the duplicate low hedge in the older exterior export.
 for(const color of ['84_96_72','108_120_84','96_108_84']){
  cut(model.getObjectByName('exterior_'+color+'@1'),[36.05,.14,1.56,40.36,.69,2.24]);
 }
 box('H1 terrace bed foot',0xaaa293,36.1,38.62,.04,.36,1.54,2.64);
 block(36.1,38.62,1.54,2.64,0,1);
 block(36.17,38.29,4.99,7.19,0,1.9);
}

export function fitHall1(model,tools){
 const {box,cut,block}=tools;
 // R01, V02. The old library plan extends over the outdoor tactile path.
 // Stop at the side facade and leave the registered door frame at z=-10.98.
 const library=model.getObjectByName('DMU_FLOOR_lib-1f');
 fitApproach(model,library,tools);
 const approach=[36.79,.02,-9.57,43.66,3.10,1.36];
 for(const name of ['geometry_96_6','geometry_98_7'])cut(library.getObjectByName(name),approach);
 for(const name of ['overhead_86_1','geometry_94_7','geometry_95_7'])
  cut(library.getObjectByName(name),approach,[14.10,3.025,1.24,40.85,3.10,8.76]);
 // Street windows face +Z. Trim only the outside copy of the plan (R12, R36).
 for(const name of ['geometry_42_1','geometry_43_1','overhead_33']){
  const skin=model.getObjectByName('v42-hall1-plaza-outside-'+name);
  if(skin)cut(skin,[82.01,13.49,-19.15,91.36,16.59,-18.68],
   [43.61,13.49,-7.12,73.86,16.59,-6.93]);
 }

 // P29. Retaining edge between the hose connections and the round planter.
 box('H1 plaza parapet',0xc7ae9e,67.68,68.026,12.86,13.97,-47.41,-36.99);
 box('H1 coping',0xb19b90,67.66,68.046,13.97,14.04,-47.43,-36.99);
 block(67.66,68.046,-47.43,-36.99,12.55,14.04);

 // P27/P28. Match the front rail and both planter edges. The right bay
 // (x=39.71..41.06) stays open at the head of the existing stair.
 const frame=0x606660,glass=new MeshStandardMaterial({
  color:0x7fa9a6,transparent:true,opacity:.29,depthWrite:false,roughness:.45
 });
 const front=-33.53,back=-30.36,top=15.48;
 for(const x of [35.39,39.67,41.08]){
  for(const z of [front,back])box('H1 parking post',frame,x-.047,x+.047,12.92,top,z-.047,z+.047);
  box('H1 parking rafter',frame,x-.043,x+.043,top,top+.085,front-.12,back+.12);
 }
 for(const z of [front,back])box('H1 parking header',frame,35.34,41.13,top-.1,top,z-.04,z+.04);
 box('H1 parking frontglass',glass,35.44,39.62,13.16,top-.1,front-.012,front+.012);
 block(35.34,39.72,front-.05,front+.05,12.5,top);
 for(const x of [35.39,41.08]){
  box('H1 parking sideglass',glass,x-.012,x+.012,12.93,top,front+.047,back-.047);
  block(x-.05,x+.05,front-.05,back+.05,12.5,top);
 }
 box('H1 parking rear sideglass',glass,35.44,41.03,12.93,top-.1,back-.012,back+.012);
 block(35.34,41.13,back-.05,back+.05,12.5,top);
 box('H1 parking roof sideglass',glass,35.18,41.28,top+.085,top+.12,front-.2,back+.2);
}
