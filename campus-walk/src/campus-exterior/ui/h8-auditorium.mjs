import {BoxGeometry,Group,Matrix4,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {grid,h8,room,splitLeaves} from './survey-fit-v49.mjs';
import {buildStage} from './h8-stage.mjs';
import {buildTrusses,hallLamps} from './h8-trusses.mjs';
import {buildParquet} from './h8-parquet.mjs';
import {buildGallery} from './h8-gallery.mjs';
import {buildWalls} from './h8-court.mjs';
import {nightCircuit} from './night-light.mjs';

// B307 plan: the long wall runs between rows 101 and 384 of the plan.
// Anchor to the existing CU return and north passage, keeping the three
// measured jambs. The entrance recess spans columns 949..987.
const north=-26.73,south=-9.46,mid=(south+north)/2,rear=-6.30;
const unit=(south-north)/283;
// 48 mm acoustic lining inside each structural wall. This also separates
// the finishes from the original concrete shared with the passage and CU.
const hall={width:south-north-.096,length:(949-361)*unit,stageDepth:(482-361)*unit,height:10.5};
const front=rear-hall.length+hall.stageDepth;
// Inner pair on the third instrument drops in h8-stage, in desk space.
// Local +Z is the direction from the stage back towards the entrances.
export const stageLens=new Vector3(hall.width*.39*(.114+2*.232)-.104,6.03,-(hall.length-hall.stageDepth)/2-.51);
const centres=[-12.65,-17.02,-21.39],hinge=-6.06,half=1.51;
const id='inside8f1',leafName=(i,j)=>'Door_h8_b307_'+i+'_'+j;
const yaw=h8[3]*Math.PI/180;
const frame=new Matrix4().makeRotationY(-yaw).setPosition(...h8);
const point=(x,z)=>new Vector3(x,0,z).applyMatrix4(frame).toArray();

export function inAuditorium({x,z}){
 const dx=x-h8[0],dz=z-h8[2],u=dx*Math.cos(yaw)+dz*Math.sin(yaw),v=dz*Math.cos(yaw)-dx*Math.sin(yaw);
 return u<=hinge&&u>=rear-hall.length&&v>=north&&v<=south;
}

export function walkAuditorium(data){
 // Same storey as the lobby. Leave the original piers and allow a full
 // capsule's clearance on both sides of the double door thresholds.
 const paths=[];
 for(const [i,z] of centres.entries()){
  data.doors.push({id:'h8-b307-'+i,floor:id,interiorOnly:true,label:'8호관 대강당 '+(i+1)+'번 문',
   leaves:[-1,1].map((s,j)=>({node:leafName(i,j),hinge:point(hinge,z+s*half),end:point(hinge,z),
    thickness:.1,top:h8[1]+2.235,angle:s*Math.PI/2}))});
  paths.push([rear-.55,-3.25,z-half+.31,z+half-.31,true]);
 }
 const court=(x,z)=>{
  const edge=hall.width/2-Math.abs(z-mid),u=x-front;
  if(edge<.29||x>rear-.265)return null;
  if(u<0)return u>=-1.35 ? .86 : null;
  if(edge<=1.25)return u>1.4 ? 0 : .172*Math.min(5,1+Math.floor((1.4-u)/.28));
  if((edge<1.49&&u<1.4)||u<.29)return null;
  return 0;
 };
 grid(data,id,h8,[
  [front-2.4,rear,north,south,court],
  [-6.31,-5.38,-23.8,-10.27],...paths,
  [-6.16,-5.12,-14.91,-13.44]
 ]);
 const start=(key,name,x,z,pitch,facing=-Math.PI/2)=>{
  const [a,,b]=point(x,z);
  return [id,h8[1],key,'8호관 1층 · '+name,a,b,yaw+facing,pitch];
 };
 data.worldNav.auditorium=[
  start('floor-review-h8-auditorium','대강당 (B307)',rear-3.85,mid,.113),
  start('review-h8-auditorium-doors','대강당 입구',-3.98,centres[1],.02),
  start('review-h8-auditorium-lobby','강당 앞 유리문',-.14,-14.73,.197,Math.PI)
 ];
}

function entrance(model,fit){
 const {group,node,cut}=fit;
 // Select just the merged survey concrete. The old closure is set 10 cm
 // behind the wood, so the rest of the corridor and soffit stay intact.
 const survey=model.getObjectByName('DMU_FLOOR_'+id).getObjectByName('Survey '+id);
 const wall=survey.children.find(m=>m.isMesh&&!m.name&&m.material===node('geometry_219_5').material);
 cut(wall,...centres.map(z=>[rear-.03,-6.14,-.01,2.24,z-half,z+half]));
 const moving=['90_6','98_6','99_5','107_5','110_5',827,828,829,830,831,832,850,851,852];
 const names=centres.flatMap((_,i)=>[leafName(i,0),leafName(i,1)]);
 splitLeaves(node,group,h8,moving,names,(_,p)=>{
  const i=centres.findIndex(z=>Math.abs(p.z-z)<1.57);
  if(i>=0)return i*2+Number(p.z>centres[i]);
 });
 const metal=new MeshStandardMaterial({color:0x706654,roughness:.33,metalness:.6});
 for(const [i,z] of centres.entries())for(const [j,s] of [-1,1].entries()){
  const grip=z+s*.105;
  const parts=[new BoxGeometry(.027,.395,.026).translate(-6.191,1.032,grip)];
  for(const y of [.87,1.194])parts.push(new BoxGeometry(.09,.026,.026).translate(-6.15,y,grip));
  const bar=new Mesh(mergeGeometries(parts),metal);
  group.getObjectByName(leafName(i,j)).add(bar);
 }
}

export function fitAuditorium(model){
 model.updateMatrixWorld(true);
 const fit=room(model,id,h8);
 entrance(model,fit);
 // The field sits on top of a solid sloping infill. Cut the cavity, not
 // the playable field above it, the upper stair or the corridor beside it.
 for(const name of ['H8_1F_preserved_exterior_infill','exterior_168_168_156@1']){
  fit.cut(model.getObjectByName(name),[rear-hall.length,rear+.18,-.015,hall.height,north,south],
   [rear,rear+1.93,3.27,7.8,north,south]);
 }
 // Clear only the old CU-side skirting and small ceiling nibs on this side.
 for(const key of ['geometry_148_5','geometry_219_5','geometry_330_2'])
  fit.cut(key,[-10.57,rear-.004,.001,3.04,north+.04,south]);
 const group=new Group();
 group.name='B307 · 대강당';
 group.position.set(rear,0,mid);
 fit.group.add(group);
 buildWalls(group,hall,centres.map(z=>z-mid));
 buildStage(group,hall);
 buildGallery(group,hall);
 const {graduation}=nightCircuit(model);
 buildTrusses(group,hall,graduation);
 buildParquet(group,{...hall,lamps:hallLamps(hall),graduation,stageLens});
 model.updateMatrixWorld(true);
}
