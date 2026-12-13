import {Matrix4,Vector3} from 'three';
import {grid,h8,room} from './survey-fit-v49.mjs';

// V09 2.6 s and V12 91.6–101 s. The blue-screen kiosk and KB machine
// share one wall beside the corridor. The four hall leaves meet in pairs.
const shift=(x,z)=>new Matrix4().makeTranslation(x,0,z);
// P70 / P78. The centre pier is about one third of a double door.
// Keep the two pairs at their measured width, with a separate sidelight.
export const hall8RightCentre=1.02,hall8KioskOffset=.24;
const right=hall8RightCentre-2.06,jamb=hall8RightCentre-1.085;
const bankWall=hall8RightCentre+1.622,edge=4.28,returnX=6.55,glazing=8.03;

export function fitH8Atm(model){
 const {part,remove,box,cut,node}=room(model,'inside8f1',h8);
 const stone='geometry_219_5',trim='geometry_148_5',metal=node('geometry_160_5').material;
 const glass=node('geometry_40_6').material;
 const clip=[-.772,3.99,-.02,2.8,-9.43,-8.89];
 for(const id of ['31_6','32_6','187_5','289_3','205_5','228_5','848','849'])cut('geometry_'+id,clip);
 cut('overhead_204',clip);
 for(const id of ['23_5','24_6'])cut('geometry_'+id,[.41,.967,-.02,2.72,-9.43,-8.95]);
 part(['Door_h8-hall-right_0','Door_h8-hall-right_1','geometry_23_5','geometry_24_6'],shift(right,0));
 // P65–66 / V12 0:07, 0:38, 1:04, 1:40. The landing pulls span about
 // 42% of each leaf. Only the main hall pair extends nearly to the sill.
 for(const [level,ids,base,low,high] of [
  [1,['35_6','38_4','27_5','30_6'],h8[1],.19,1.342],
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
 box(stone,-.775,jamb,-9.41,-7.51,0,2.875);
 box(trim,-.779,jamb+.004,-9.415,-7.497,.003,.096);
 box(metal,jamb,bankWall,-9.19,-9.13,2.654,2.71);
 box(glass,jamb,bankWall,-9.17,-9.15,2.414,2.657);
 for(const k of ['32_6','24_6','25_6','28_6','33_5','36_5'])node('geometry_'+k).material=glass;

 // The return behind the terminals is deeper than the main door jamb.
 // Clear both the old narrow portal and the freestanding partial wall.
 remove(823,824,825,826);
 cut('geometry_191_5',[3.31,4.01,-.02,2.71,-8.85,-8.12]);
 for(const k of [stone,trim])cut(k,[edge-.02,4.56,-.02,3.25,-9.32,-9.1]);
 box('geometry_378_1',bankWall,edge,-9.41,-7.51,0,3.23);
 box(trim,bankWall-.01,edge+.01,-9.415,-7.49,.003,.096);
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
 const bank=data.doors.find(d=>d.id==='h8-hall-right');
 const frame=new Matrix4().makeRotationY(-h8[3]*Math.PI/180).setPosition(...h8);
 const point=x=>new Vector3(x,0,-9.16).applyMatrix4(frame).toArray();
 for(const [i,l] of bank.leaves.entries()){
  l.hinge=point(hall8RightCentre+(i?1.085:-1.085));l.end=point(hall8RightCentre);
 }
 grid(data,'inside8f1',h8,[
  [-.54,7.64,-9.74,-4.36,true],[-1.035,jamb+.26,-9.67,-7.25],
  [hall8RightCentre+.825,edge+.26,-9.66,-8.85],[bankWall-.26,edge+.26,-9.44,-7.24],
  [2.21+hall8KioskOffset,3.23+hall8KioskOffset,-7.45,-6.73],[3.11,4.44,-7.45,-6.5],
  [returnX-.27,7.7,-9.78,-8.9],[7.61,8.25,-8.93,-4.84],[7.42,7.69,-9,-8.11],
  // V12 2:51. Programme stand between the last two auditorium piers.
  [-3.99,-3.34,-23.11,-19.69]
 ]);
}
