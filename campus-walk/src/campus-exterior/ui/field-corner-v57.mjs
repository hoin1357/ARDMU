import {Matrix4,MeshStandardMaterial,SphereGeometry} from 'three';
import {diffuse} from './plaza-paving-photo-v42.mjs';
import {fitFieldEdge} from './field-edge-v63.mjs';
import {parkingStair} from './parking-v67.mjs';

// P55–56. Local (0,0) is the grass corner. The short end of the
// pitch, the net and the ventilation trench are on the same bearing.
const angle=12.8*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
const originX=-77.08,originZ=-82.36;
export function fitFieldCorner(model,tools){
 const {box,cut,surface}=tools;
 const shell=model.getObjectByName('DMU_EXTERIOR');
 const skin=id=>shell.getObjectByName('exterior_'+id+'@1');
 const local=new Matrix4().makeRotationY(angle).multiply(new Matrix4().makeTranslation(-originX,0,-originZ));
 function trim(id,...cuts){
  const o=skin(id),mesh={geometry:o.geometry,matrixWorld:local.clone().multiply(o.matrixWorld)};
  if(cut(mesh,...cuts))o.geometry=mesh.geometry;
 }
 function part(name,color,u,U,low,top,v,V){
  const x=originX+c*(u+U)/2-s*(v+V)/2,z=originZ+s*(u+U)/2+c*(v+V)/2;
  return box('Field '+name,color,x-(U-u)/2,x+(U-u)/2,low,top,z-(V-v)/2,z+(V-v)/2,-angle);
 }
 // V06 00:06 and V34 00:02. The dark cross-lane stops at the light
 // apron. Under the old free-form road the terrain was partly exposed.
 const stone=new MeshStandardMaterial({map:diffuse([126,126,121]),roughness:.96});
 const pale=new MeshStandardMaterial({map:diffuse([182,178,161]),roughness:.95});
 const strips=[[-10.45,4.19,-9.65,-3.68,12.409,pale],[-10.45,4.19,-.66,-.075,12.409,pale],
  [-10.45,-9.95,-3.68,-.66,12.409,pale],[-3.66,4.19,-3.68,-.66,12.409,pale],
  [-14.95,-10.45,-3.93,-.075,12.409,pale],
  [-10.45,2.95,-11.01,-9.65,12.421,pale],[4.19,7.18,-9.65,-5.14,12.445,stone],
  [4.19,9.55,-5.14,-.075,12.37,stone],[.085,9.55,-.075,9.28,12.37,stone],
  [.085,.48,9.28,23.68,12.37,stone],[2.26,9.55,9.28,23.68,12.37,stone]];
 for(const id of ['96_84_84','120_120_108','168_168_156']){
  trim(id,...strips.map(([u,U,v,V])=>[u,12.27,v,U,12.57,V]),[.48,10.66,9.28,2.26,12.5,23.68]);
  trim(id,[-9.95,8.41,-3.68,-3.66,12.57,-.66]);
 }
 function paving(u,U,v,V,y,mat){
  const mesh=part('paving',mat,u,U,12.247,y,v,V);
  const {position,uv}=mesh.geometry.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(position.getX(i)+(u+U)/2)/.88,(position.getZ(i)+(v+V)/2)/.88);
 }
 for(const row of strips)paving(...row);
 parkingStair(model,tools,originX-9.95*c+2.17*s,12.535,originZ-9.95*s-2.17*c,angle,true);
 // P56. Bring the open light well forward to the end of the tree row.
 const steel=0x9da6a5,concrete=0xa49f8e;
 part('well floor',0x5d6060,.48,2.26,10.59,10.69,9.28,23.68);
 for(const u of [.53,2.21]){
  part('well side',concrete,u-.055,u+.055,10.68,12.53,9.28,23.68);
  for(let i=0;i<=10;i++)part('rail post',steel,u-.021,u+.021,12.53,13.36,9.32+i*1.43,9.36+i*1.43);
  for(const h of [12.78,13.06,13.34])part('rail',u<1&&h>13?0x926541:steel,u-.02,u+.02,h,h+.038,9.32,23.66);
 }
 for(const v of [9.28,23.58]){
  part('well end',concrete,.48,2.26,10.68,12.53,v,v+.1);
  for(const h of [12.78,13.06,13.34])part('rail',steel,.53,2.21,h,h+.038,v+.03,v+.07);
 }
 // Low planting screens the head of the well behind the transverse bench.
 for(const id of ['72_96_48','120_144_96'])trim(id,[2,10.5,7.65,4.72,13.72,10.6]);
 part('bed',0x847860,.35,3.84,12.365,12.412,8.36,9.28);
 part('bed',0x847860,2.26,3.84,12.365,12.412,9.28,22.4);
 part('kerb',concrete,.32,3.94,12.36,12.48,8.3,8.41);
 part('kerb',concrete,3.84,3.94,12.36,12.48,8.41,22.4);
 const shrub=new SphereGeometry(1,8,5);
 for(let i=0;i<31;i++){
  const u=i<6 ? .62+i*.56 : 2.63,v=i<6 ? 8.89 : 9.44+(i-6)*.56;
  const leaf=part('hedge',[0x66763f,0x576934,0x778344][i%3],u-.35,u+.35,12.41,13.08,v-.38,v+.38);
  leaf.geometry=shrub;leaf.scale.set(.36,.37+.045*Math.cos(7*i),.39);
 }
 function bench(a,b,side){
  const piece=(color,u,U,v,V,y,Y)=>side?part('bench',color,a-(side>0?V:-v),a-(side>0?v:-V),y,Y,b+u,b+U):part('bench',color,a+u,a+U,y,Y,b+v,b+V);
  for(const u of [-.79,.73]){
   piece(0x30302e,u,u+.06,-.21,-.15,12.36,12.78);
   piece(0x30302e,u,u+.06,.19,.25,12.36,13.17);
   piece(0x30302e,u,u+.06,-.23,.2,12.72,12.78);
  }
  for(let i=0;i<4;i++)piece(0x614431,-.92,.92,-.25+.11*i,-.155+.11*i,12.78,12.826);
  for(let i=0;i<3;i++)piece(0x694a36,-.92,.92,.14,.19,12.89+i*.11,12.98+i*.11);
 }
 bench(2,7.97,false);
 for(const v of [12.2,18.8])bench(4.21,v,1);
 bench(9.72,14.35,-1);
 tools.block(-71.22,-70.22,-67.06,-65.03,12,13.36);
 fitFieldEdge(model,tools,originX,originZ,angle,part);
 surface(-93,-65,-96,-56,12.1,12.84,(x,z)=>{
  const u=c*(x-originX)+s*(z-originZ),v=c*(z-originZ)-s*(x-originX);
  if(Math.abs(u)<.25&&v>3.05)return null;
  if((Math.abs(u+9.94)<.26||Math.abs(u+3.66)<.26)&&(Math.abs(v+3.48)<.26||Math.abs(v+.82)<.26))return null;
  if(u>.14&&u<4.13&&v>8.12&&v<23.69)return null;
  if(u>.85&&u<3.15&&v>7.5&&v<=8.12)return null;
  if(u>=4.13&&u<4.68&&(Math.abs(v-12.2)<1.14||Math.abs(v-18.8)<1.14))return null;
  for(const [a,b,d,e,h] of strips)if(u>=a&&u<=b&&v>=d&&v<=e)return h;
 });
}
