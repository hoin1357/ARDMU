import {BoxGeometry,Mesh} from 'three';
import {glaze} from './glass-v59.mjs';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';
import {details} from './detail-kit-v58.mjs';

function trim(mesh,...volumes){
 const {geometry}=trimVolumes(mesh,volumes);
 if(geometry)mesh.geometry=geometry;
}

function centreFittings(model){
 const {box,sign,finish}=details(model,'1h-4f');
 const paper=0xf2f0ec,frame=0x323739,east=Math.PI/2;
 // V28, 50s. Put the notices and the two dark bands on the moving leaves.
 for(const i of [0,1]){
  const leaf=model.getObjectByName('Door_lib4_hall_'+i),z=i?-19.143:-18.043;
  if(!leaf)continue;
  const y=i?15.02:15.075,w=i?.43:.44,h=i?.28:.45;
  for(const side of [-1,1]){
   for(const level of [14.32,15.204])
    sign(36.83+side*.02,level,z,side*east,1.094,.021,'',frame,frame,leaf);
   sign(36.83+side*.023,y,z,side*east,w,h,'',frame,paper,leaf);
  }
  if(!i){
   sign(36.856,15.206,z,east,.114,.114,'⚠',frame,0xe6a54d,leaf);
   sign(36.856,15.087,z,east,.407,.055,'문이 완전히 열리길 기다려주세요',frame,undefined,leaf);
  }
  sign(36.856,15.046-i*.053,z,east,.202,.041,'※ 주의 ※',0x9b4137,undefined,leaf);
  sign(36.856,14.97-i*.053,z,east,.365,.055,'버튼 눌러서 열어주세요',frame,undefined,leaf);
 }
 // V01, 25s. Keep the narrow safety band and the red-edged notice on 401.
 box(0x984538,76.006,76.012,-27.78,-27.53,14.982,15.133);
 box(paper,76.003,76.006,-27.772,-27.538,14.99,15.125);
 for(const z of [-28.55,-27.65])
  sign(76.007,14.867,z,-east,.889,.105,'동양미래대학교',0xa1a8a3,frame);
 // V28, 36s. The planters sit just inside the glazing. Infer the depth of
 // the worktops and low cabinets further into each half of the office.
 for(const x of [48.13,58.81]){
  box(0xdddcd8,x-1.38,x+1.38,-14.66,-13.94,14.228,14.27);
  box(0xbec8cd,x-1.34,x+1.34,-14.567,-14.536,13.714,14.228);
  for(const side of [-1,1]){
   const u=x+side*.69;
   box(paper,u-.657,u-.616,-14.604,-13.99,13.516,14.228);
   box(paper,u+.616,u+.657,-14.604,-13.99,13.516,14.228);
   box(frame,u-.029,u+.029,-14.35,-14.29,14.27,14.49);
   box(frame,u-.267,u+.267,-14.36,-14.30,14.405,14.717);
   box(paper,u+.327,u+.551,-14.58,-14.26,14.27,14.304);
  }
  for(let i=-2;i<=2;i++){
   const v=x+i*.806;
   box(0xb5c3cf,v-.4,v+.4,-7.644,-7.195,13.518,14.702);
   box(paper,v-.394,v+.394,-7.661,-7.644,13.584,14.663);
   box(0x818889,v+.286,v+.338,-7.681,-7.661,14.323,14.398);
  }
 }
 // V28 frame 1360. Low transom over the stair landing.
 for(let k=0;k<=6;k++){
  const x=37.545+.895*k;
  box(frame,x-.019,x+.019,-26.835,-26.761,13.759,15.812);
 }
 box(frame,37.534,42.926,-26.835,-26.761,14.225,14.262);
 finish();
}

export function glassCentre(model){
 for(const id of ['1h-1f','1h-4f','lib-1f','lib-4f']){
  const floor=model.getObjectByName('DMU_FLOOR_'+id);
  floor.traverse(mesh=>{
   if(!mesh.isMesh)return;
   const type=mesh.material.name;
   if(type==='Plan glass'||type==='HQ-review-glass'||type==='Plan hqClearPartition')
    glaze(mesh,.135);
   if(type==='Plan mintGlass')glaze(mesh,.26,0x9dbdb6);
  });
 }
 // The service desk had an opaque steel inset filling its right-hand
 // glass leaf. Retain the original jambs, pulls and vertical vinyl bands.
 const hall=model.getObjectByName('DMU_FLOOR_1h-4f');
 trim(hall.getObjectByName('geometry_207_1'),[57.754,58.456,13.603,15.676,-16.81,-16.70]);
 // Only remove exterior copies within the measured window openings.
 // The original frame and the shared upstairs facade must stay intact.
 const shell=id=>model.getObjectByName('exterior_'+id+'@1');
 const wings=[[45.85,47.38,.12,2.57,-7.10,-6.90],[51.44,51.81,.12,2.57,-7.10,-6.90]];
 const landing=[37.55,42.91,13.785,15.8,-27.22,-27.09];
 const library=[36.85,43.5,.039,2.97,-11.10,-10.86];
 trim(shell('192_192_192'),...wings,[53.87,60.99,.92,2.56,-27.89,-27.76],landing,library);
 trim(shell('108_132_144'),...wings,landing,library);
 trim(shell('72_84_84'),...wings);
 trim(shell('84_108_108'),[14.65,33.11,.92,2.56,1.26,1.355]);
 // The two former door openings were batched with Hall 4's lift returns.
 // Restore one continuous pane here without changing the lift material.
 const fixed=model.getObjectByName('Exterior fittings · H1 library fixed pane');
 trim(fixed,library);
 const pane=new Mesh(new BoxGeometry(6.65,2.93,.038),fixed.material);
 pane.name='H1 library ground floor windows';
 pane.position.set(40.175,1.505,-10.98);
 fixed.parent.add(glaze(pane,.14));
 centreFittings(model);
}
