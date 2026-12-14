import {BoxGeometry,CylinderGeometry,Group,Matrix4,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {grid,h8,room} from './survey-fit-v49.mjs';

// V09 2.6 s and V12 91.6–101 s. The blue-screen kiosk and KB machine
// share one wall beside the corridor.
const shift=(x,z)=>new Matrix4().makeTranslation(x,0,z);
export const hall8KioskOffset=.24;
const bankWall=2.642,edge=4.28,returnX=6.55,glazing=8.03;

// P70 and P78 show four leaves and two narrow sidelights on EACH side.
// Use the same hinge coordinates for the mesh, the floor grid and the rig.
const centre=-.14,halfPier=.415,outer=3.38,depth=-9.16,leaf=.59;
export const hallBays=[-1,1].map(s=>{
 const x=centre+s*(halfPier+outer)/2,side=s<0?'left':'right';
 return {x,a:x-(outer-halfPier)/2,b:x+(outer-halfPier)/2,
  pairs:[-1,1].map(d=>({mid:x+d*(leaf+.027),id:'h8-hall-'+side+(d===s?'-outer':'')}))};
});

function hallDoors({group,node,remove,part,cut,box},glass){
 // Keep the original two named pivots per bay for the inside pair.
 remove(...['23_5','24_6','31_6','32_6','187_5','205_5','289_3','292_3',
  '102_6','103_6','125_4'].map(k=>'geometry_'+k),'overhead_204');
 cut('overhead_280',[-4,4,3.8,4.1,-10.34,-9.42]);
 part(['geometry_228_5',848,849],new Matrix4().makeTranslation(centre-.1,-.232,-.018));
 node(848).material=new MeshStandardMaterial({color:0x269668,emissive:0x18ae80});
 node(849).material=new MeshStandardMaterial({color:0xe6fff5,emissive:0xbbfff0});
 const stone='geometry_219_5',trim='geometry_148_5';
 box(stone,centre-halfPier,centre+halfPier,-9.41,-7.51,0,2.875);
 box(trim,centre-halfPier-.004,centre+halfPier+.004,-9.415,-7.497,.003,.096);
 box(stone,-3.965,centre-outer,-9.41,-8.91,0,2.8);
 box(stone,centre-outer,centre+outer,-9.41,-9.08,2.49,2.8);
 const oak=new MeshStandardMaterial({name:'Plan veneer',color:0x806a50});
 box(oak,-3.785,3.78,-9.514,-9.407,2.487,4.049);
 const [left,right]=hallBays;
 for(const [a,b] of [[-3.785,left.a],[left.b,right.a],[right.b,3.78]]){
  box(oak,a,b,-9.49,-9.407,.072,2.464);
  box(oak,a,b,-9.484,-9.402,4.049,5.83);
 }
 const frame=new MeshStandardMaterial({color:0x343536,metalness:.56,roughness:.32});
 const pull=new MeshStandardMaterial({color:0xb6b5ab,metalness:.56,roughness:.26});
 const hardware=[],bars=[];
 for(const u of [.034,leaf-.034])bars.push(new BoxGeometry(.055,2.028,.064).translate(u,1.038,0));
 for(const y of [.055,2.021])bars.push(new BoxGeometry(leaf-.122,.062,.064).translate(leaf/2,y,0));
 const grip=leaf-.057;
 for(const z of [-.082,.082])
  hardware.push(new CylinderGeometry(.014,.014,.99,12).translate(grip,.609,z));
 for(const y of [.134,1.084])
  hardware.push(new CylinderGeometry(.012,.012,.164,10).rotateX(Math.PI/2).translate(grip,y,0));
 const rails=mergeGeometries(bars),handle=mergeGeometries(hardware);
 const pane=new BoxGeometry(leaf-.122,1.91,.011).translate(leaf/2,1.038,0);
 for(const {x,a,b,pairs} of hallBays){
  for(const {mid,id} of pairs)for(const i of [0,1]){
   const name='Door_'+id+'_'+i,door=node(name)??new Group();
   door.clear();door.name=name;door.position.set(mid+(i?leaf:-leaf),0,depth);
   door.rotation.y=i?Math.PI:0;
   door.add(new Mesh(rails,frame),new Mesh(handle,pull),new Mesh(pane,glass));
   group.add(door);
  }
  for(const u of [a+.017,pairs[0].mid-leaf-.023,x,pairs[1].mid+leaf+.023,b-.017])
   box(frame,u-.017,u+.017,depth-.037,depth+.037,.008,2.487);
  box(frame,a,b,depth-.039,depth+.039,2.061,2.103);
  box(frame,a,b,depth-.039,depth+.039,2.455,2.49);
  box(glass,a,b,depth-.006,depth+.006,2.103,2.455);
  for(const [u,v] of [[a,pairs[0].mid-leaf-.025],[pairs[1].mid+leaf+.025,b]]){
   box(frame,u,v,depth-.04,depth+.04,0,.037);
   box(glass,u,v,depth-.006,depth+.006,.037,2.061);
  }
 }
}

export function fitH8Atm(model){
 const fit=room(model,'inside8f1',h8),{part,remove,box,cut,node}=fit;
 const stone='geometry_219_5',trim='geometry_148_5',metal=node('geometry_160_5').material;
 const glass=node('geometry_40_6').material;
 hallDoors(fit,glass);
 // P65–66 / V12. The upper landing pulls span about 42% of each leaf.
 for(const [level,ids,base,low,high] of [
  [2,['3_7','2_7'],3.39,.736,1.768],
  [3,['0_8','11_7'],7.87,.736,1.768],
  [4,['9_9','12_9'],12.54,.671,1.621]
 ])for(const id of ids){
  const pull=model.getObjectByName('DMU_FLOOR_inside8f'+level).getObjectByName('geometry_'+id),point=new Vector3();
  const inverse=pull.matrixWorld.clone().invert();
  pull.geometry=pull.geometry.clone();
  const p=pull.geometry.attributes.position;
  let min=Infinity,max=-Infinity;
  for(let i=0;i<p.count;i++){
   const y=point.fromBufferAttribute(p,i).applyMatrix4(pull.matrixWorld).y;
   min=Math.min(min,y);max=Math.max(max,y);
  }
  for(let i=0;i<p.count;i++){
   point.fromBufferAttribute(p,i).applyMatrix4(pull.matrixWorld);
   // Translate the end brackets instead of stretching their sections.
   point.y+=base+(point.y<(min+max)/2?low-min:high-max);
   point.applyMatrix4(inverse);
   p.setXYZ(i,point.x,point.y,point.z);
  }
  pull.geometry.computeBoundingBox();
  pull.geometry.computeBoundingSphere();
 }

 // The return behind the terminals is deeper than the main door jamb.
 // Clear both the old narrow portal and the freestanding partial wall.
 remove(823,824,825,826);
 cut('geometry_191_5',[3.31,4.01,-.02,2.71,-8.85,-8.12]);
 for(const k of [stone,trim])cut(k,[edge-.02,4.56,-.02,3.25,-9.32,-9.1]);
 box('geometry_378_1',centre+outer,edge,-9.41,-7.51,0,3.23);
 box(trim,centre+outer-.01,edge+.01,-9.415,-7.49,.003,.096);
 box('geometry_378_1',bankWall,centre+outer,-7.77,-7.51,0,2.875);
 box(trim,bankWall-.01,centre+outer,-7.78,-7.49,.003,.096);
 part(['geometry_333_2','geometry_334_2','geometry_335_2','geometry_336_2',811,812,813,814],shift(-1.37+hall8KioskOffset,1.22));
 part([815,816,817,818,819,820,821,822],shift(-1.21,1.19));
 node(811).material=node('geometry_335_2').material;
 for(const x of [3.334,4.17])box(metal,x,x+.034,-7.51,-6.827,.092,1.82);
 box(trim,3.33,4.208,-7.51,-6.802,.006,.091);
 box('geometry_376_1',edge,returnX,-9.375,-9.21,-.065,.001);
 box('overhead_290',edge,returnX,-9.39,-9.19,2.69,3.23);

 // V12 91.6 s: tall glazing and a transom run up to the stair pier.
 remove(...['159_5','161_5','283_3','360_1','361_1','362_1','363_1','364_1','365_1','366_1'].map(k=>'geometry_'+k));
 remove('geometry_160_5');
 cut(model.getObjectByName('H8_1F_preserved_exterior_infill'),[6.38,8.23,3.09,3.22,-9.39,-7.42]);
 box('overhead_370',6.56,8.24,-9.36,-5.19,3.058,3.24);
 box(stone,returnX,8.95,-9.41,-9.17,0,3.23);
 box(trim,returnX,glazing,-9.17,-9.146,.01,.11);
 box(stone,glazing,8.92,-5.46,-4.91,0,3.23);
 box(stone,glazing,8.92,-9.17,-8.72,0,3.23);
 box('geometry_378_1',7.7,7.76,-8.89,-8.37,.028,1.81);
 box(818,7.69,7.766,-8.90,-8.36,.01,.19);
 box(819,7.687,7.7,-8.826,-8.424,1.47,1.5);
 box('geometry_376_1',6.39,8.26,-9.22,-7.455,-.05,.001);
 box('geometry_190_5',glazing+.22,glazing+.24,-8.74,-5.42,0,3.23);
 box(glass,glazing-.02,glazing,-8.72,-5.46,.046,3.2);
 for(const z of [-8.72,-8.13,-7.09,-6.05,-5.46])box(metal,glazing-.05,glazing+.034,z-.031,z+.031,0,3.23);
 for(const y of [.006,2.38,3.164])box(metal,glazing-.05,glazing+.034,-8.76,-5.44,y,y+.065);
 for(const z of [-7.18,-7])box(metal,glazing-.119,glazing-.087,z-.017,z+.017,.8,1.54);
}

export function fitH8AtmWalk(data){
 const frame=new Matrix4().makeRotationY(-h8[3]*Math.PI/180).setPosition(...h8);
 const point=x=>new Vector3(x,0,depth).applyMatrix4(frame).toArray();
 const openings=[];
 for(const {pairs} of hallBays)for(const {mid,id} of pairs){
  let bank=data.doors.find(d=>d.id===id);
  if(!bank){
   bank={id,floor:'inside8f1',interiorOnly:true,label:'8호관 1층 홀 '+(mid<0?'왼쪽':'오른쪽')+' 바깥 문'};
   data.doors.push(bank);
  }
  // Adjacent pairs share a mullion. An open panel can otherwise steal
  // the E action from the closed pair directly in front of the walker.
  bank.targetOpening=true;
  bank.leaves=[-1,1].map((s,i)=>({node:'Door_'+id+'_'+i,hinge:point(mid+s*leaf),end:point(mid),
   top:h8[1]+2.052,angle:-s*Math.PI/2,thickness:.07}));
  openings.push([mid-leaf+.26,mid+leaf-.26,-9.73,-8.57,true]);
 }
 grid(data,'inside8f1',h8,[
  [-.54,7.64,-9.74,-4.36,true],[-3.12,centre+outer-.26,-9.93,-7.26,true],
  [centre-halfPier-.26,centre+halfPier+.26,-9.67,-7.25],
  [centre+outer-.26,edge+.26,-9.66,-7.24],[bankWall-.26,edge+.26,-8.03,-7.24],
  [-3.78,centre+outer,depth-.31,depth+.31],...openings,
  [2.21+hall8KioskOffset,3.23+hall8KioskOffset,-7.45,-6.73],[3.11,4.44,-7.45,-6.5],
  [returnX-.27,7.7,-9.78,-8.9],[7.61,8.25,-8.93,-4.84],[7.42,7.69,-9,-8.11]
 ]);
}
