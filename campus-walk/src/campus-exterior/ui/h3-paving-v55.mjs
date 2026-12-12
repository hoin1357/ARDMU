import {CylinderGeometry,Mesh,Vector3} from 'three';
import {fitServiceLane} from './h3-service-v63.mjs';

// P12, P13 and V18 (5H studio → cart → rear glass doors).
export function fitH3Paving(model,tools){
 const {box,cut,surface,group}=tools;
 const shell=model.getObjectByName('DMU_EXTERIOR');
 const part=id=>shell.getObjectByName('exterior_'+id+'@1');
 // The survey terrain crosses the existing asphalt between its two edges.
 // Lower only the underlying grid rows, leaving the kerbs and thresholds intact.
 const land=part('168_168_156'),g=land.geometry,p=g.attributes.position;
 const q=new Vector3(),inv=land.matrixWorld.clone().invert();
 for(let i=0;i<p.count;i++){
  q.fromBufferAttribute(p,i).applyMatrix4(land.matrixWorld);
  if(q.y<12.635||q.y>12.92)continue;
  const wall=Math.abs(q.z+89.993)<.01&&q.x>=-39&&q.x<50;
  const lane=q.x>=-39&&q.x<3.1&&(Math.abs(q.z+93)<.01||Math.abs(q.z+95.994)<.01||Math.abs(q.z+95.938)<.01);
  const bend=q.x>=-39&&q.x<=-36&&q.z>=-94.32&&q.z<=-93.62;
  if(!wall&&!lane&&!bend)continue;
  q.y=12.629;
  q.applyMatrix4(inv);
  p.setXYZ(i,q.x,q.y,q.z);
 }
 p.needsUpdate=true;
 g.computeBoundingBox();g.computeBoundingSphere();

 // V18 11.7s and 30.0s: the square tiles start and end beside downpipes.
 // Retain the original 1.16 m, ten-tile-wide strip and the doorway reveal.
 const start=-26.56,end=-.32;
 const limits=[[-37.04,12.645,-91.10,start,12.70,-89.89],
               [end,12.645,-91.10,13.355,12.70,-89.89]];
 for(const mesh of [shell.getObjectByName('H23 photo pave'),part('144_144_144'),part('204_192_180')])cut(mesh,...limits);
 for(const x of [start,end])box('H3 tile edge',0x99948a,x-.012,x+.012,12.64,12.692,-91.068,-89.98);
 for(const [a,b] of [[-35,-7.55],[-5.51,13.34]])box('H3 stone skirting',0xb4ab99,a,b,12.635,12.77,-90.10,-89.97);
 box('H3 drain',0x333636,-27.18,-26.66,12.65,12.659,-90.61,-90.24);
 for(let i=0;i<10;i++){
  const x=-27.16+i*.051;
  box('H3 drain bar',0x707273,x,x+.018,12.659,12.666,-90.61,-90.24);
 }
 // V18 6.7–10 s. The service cover precedes the rectangular asphalt repair.
 const patch=box('H3 asphalt repair',0x3e3d40,-31.24,-28.21,12.645,12.656,-94.17,-92.47,-.105);
 const metal=part('144_144_144').material;
 for(const [r,y,material] of [[.34,12.652,patch.material],[.312,12.656,metal],[.063,12.66,patch.material]]){
  const cover=new Mesh(new CylinderGeometry(r,r,.012,24),material);
  cover.name='H3 service cover';cover.position.set(-34.78,y,-91.65);group.add(cover);
 }
 for(let i=0;i<8;i++)
  box('H3 cover groove',patch.material,-35.06,-34.50,12.661,12.664,-91.658,-91.642,i*Math.PI/8);
 surface(-37.98,13.32,-93.82,-90.34,12.35,12.93,(x,z)=>{
  if(x>=start&&x<=end&&z>=-91.068)return 12.692;
  if(z>=-93.06||x>=-19)return 12.648+(x+38.004)*.008/51.36;
 });
 fitServiceLane(model,tools);
}
