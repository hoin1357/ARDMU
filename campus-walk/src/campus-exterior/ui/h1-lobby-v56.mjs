import {Mesh,RingGeometry} from 'three';
import {details} from './detail-kit-v58.mjs';
import {grid} from './survey-fit-v49.mjs';

// V14 46–49 s: keep the information booth on the staircase and pull back
// the opposite wall to the end of the display recess.
const corner=-16.26,face=76.77,back=78.45;
// V27 6.5 s and 12.5 s. Looking from the notice board, the men's doorway
// is recessed on the right. The women's entry is beside the column at left.
const bays=[[-21.53,-20.16],[-27.175,-25.42]];

export function fitH1Lobby(model,{box,cut,group}){
 const hall=model.getObjectByName('DMU_FLOOR_1h-1f');
 const part=id=>hall.getObjectByName('geometry_'+id);
 const {sign,finish}=details(model,'1h-1f');
 cut(part(16),[48.18,0,-16.72,48.38,3.5,corner]);
 // V14 47–50 s. The clear passage goes straight from the desk pier to
 // Blue Cube and room 103. Both faces are solid up to those openings.
 cut(part(19),[48.537,.01,-20.51,53.60,.16,-18.59]);
 // Recess the end into the existing white pier instead of sharing its face.
 box('H1 gallery return',0x85929f,48.24,53.32,.03,3.55,corner,corner+.14);
 box('H1 gallery toe',0x55595d,48.23,53.32,.031,.136,corner-.01,corner);
 box('H1 lounge return',part(21).material,48.537,53.703,.03,3.55,-19.77,-19.54);
 box('H1 lounge toe',0x232528,48.54,53.703,.031,.136,-19.54,-19.528);

 // V25, 4–6 s. Only the high transom is glazed. Reuse the existing
 // handles, rebates and astragal on the solid classroom leaves.
 cut(part(20),[71.675,0,-17.04,73.483,2.21,-16.96]);
 for(const side of [-1,1]){
  const x=72.58+side*.45,pull=72.58+side*.118,hinge=x+side*.289;
  box('H1 classroom door',0x66666c,x-.447,x+.447,.042,2.206,-17.022,-16.978);
  box('H1 classroom closer',0x94918b,hinge-.106,hinge+.106,2.069,2.147,-17.086,-17.021);
  box('H1 closer arm',0x52535a,hinge-.02,hinge+.02,2.147,2.221,-17.074,-17.05);
  box('H1 steel pull',0x94918b,pull-.014,pull+.014,.921,1.229,-17.09,-17.065);
  for(const h of [.93,1.202])box('H1 steel fixing',0x94918b,pull-.014,pull+.014,h,h+.018,-17.068,-17.019);
 }
 box('H1 extinguisher label',0xf9f8f5,73.166,73.294,.181,.302,-17.559,-17.523);
 sign(73.23,.246,-17.56,Math.PI,.103,.047,'소화기',0x973f39);
 // Match the high white ceiling right up to the black corridor soffit.
 const ceiling=hall.getObjectByName('overhead_11').material;
 hall.attach(box('H1 lift ceiling',ceiling,73.63,76.83,3.55,3.636,-19.70,-19.10));
 hall.attach(box('H1 lift reveal',ceiling,73.63,73.73,3.55,3.636,-19.10,-17.04));

 // Remove the old flat timber door pair, jambs and projecting wall pier.
 const wall=part(18).material,skirt=part(19).material;
 for(const id of [14,18,19,24])cut(part(id),[76.22,0,bays[1][0],77.12,3.56,bays[0][1]]);
 function partition(x,X,z,Z){
  box('H1 lobby wall',wall,x,X,.03,3.55,z,Z);
  box('H1 lobby skirting',skirt,x-.009,X+.009,.03,.142,z-.009,Z+.009);
 }
 partition(face,face+.12,bays[1][1],bays[0][0]);
 const number=0xf9f8f5;
 box('H1 floor number',number,face-.043,face,2.16,2.66,-23.49,-23.40);
 box('H1 floor number cap',number,face-.042,face,2.535,2.626,-23.575,-23.453).rotation.x=-.45;
 function plaque(z,female){
  box('H1 restroom sign',0x34363f,face-.024,face,1.39,1.635,z-.108,z+.108);
  const mark=(u,U,y,Y)=>box('H1 sign mark',0xf2f2ef,face-.03,face-.024,y,Y,z+u,z+U);
  const ink=mark(-.063,-.037,1.57,1.597);
  mark(-.069,-.031,1.49,1.555);
  if(female)mark(-.08,-.02,1.477,1.507);
  for(const u of [-.066,-.043])mark(u,u+.013,1.438,1.492);
  mark(.015,.041,1.557,1.584);mark(.02,.035,1.49,1.548);
  mark(.027,.074,1.485,1.5);mark(.065,.08,1.447,1.49);
  const wheel=new Mesh(new RingGeometry(.024,.033,16),ink.material);
  wheel.rotation.y=-Math.PI/2;wheel.position.set(face-.031,1.47,z+.018);group.add(wheel);
 }
 for(const [i,[z,Z]] of bays.entries()){
  // Each vestibule turns towards the shared centre wall. Leave a real
  // opening for the moving leaf, including its skirting and the recess.
  const edge=i?Z:z-.12;
  partition(face+.12,77.37,edge,edge+.12);
  partition(78.25,back,edge,edge+.12);
  box('H1 lobby lintel',wall,77.37,78.25,2.19,3.55,edge,edge+.12);
  if(i)partition(face+.12,back,z-.12,z);
  else partition(face+.12,back,Z,Z+.12);
  partition(back,back+.12,z-.12,Z+.12);
  box('H1 lobby floor',part(10).material,face,back,.01,.032,z,Z);
  box('H1 lobby ceiling',wall,face,back,3.51,3.55,z,Z);
  plaque(i?Z+.25:z-.25,i);
  for(const x of [76.15,77.81]){
   const w=i?Z-.4:z+.38;
   box('H1 tactile tile',0xd9a034,x-.26,x+.26,.03,.038,w-.145,w+.145);
  }
 }
 // V27 7 s. The small service door at the back remains closed. The
 // restroom signs and usable doors are on the sides of the two bays.
 box('H1 service jamb',0x52535a,78.39,back,.034,2.235,-21.416,-20.386);
 box('H1 service leaf',0x66666c,78.378,78.39,.05,2.178,-21.363,-20.439);
 box('H1 service pull',0x94918b,78.32,78.378,.887,.920,-20.74,-20.532);
 box('H1 service lock',0x94918b,78.355,78.378,.804,1.101,-20.616,-20.531);
 box('H1 service kick plate',0x94918b,78.372,78.378,.058,.373,-20.659,-20.46);
 sign(78.374,1.61,-20.901,-Math.PI/2,.15,.06,'관리용',number,0x414448);

 // V27 12.5 s: low sorting bins tucked behind the stair-side pier.
 box('H1 bin plinth',skirt,77.14,78.28,.03,.09,-27.13,-26.79);
 for(let i=0;i<3;i++){
  const x=77.12+i*.403;
  box('H1 sorting bin',0x94918b,x,x+.39,.09,.72,-27.15,-26.77);
  sign(x+.195,.646,-26.766,0,.24,.085,['종이류','플라스틱','일반 쓰레기'][i],0x404447,number);
  box('H1 bin opening',0x393936,x+.048,x+.34,.72,.727,-27.1,-26.82);
 }
 finish();
}

export function fitH1LobbyWalk(data){
 // V27 16–19 s. The fire door stands open on the right. Reserve its
 // footprint, and stop on the landing before the unregistered flights.
 (data.worldNav.floors['1h-1f'].walkBlocks??=[]).push({
  id:'h1-east-stair-leaf',bounds:[82.235,-29.49,83.103,-28.64],radius:.2,low:0,high:.38
 },{
  id:'h1-atrium-tree',bounds:[39.481,-17.87,40.019,-17.31],radius:.45,low:0,high:.5
 },{
  id:'h1-atrium-sign',bounds:[40.611,-18.154,40.793,-17.981],radius:.21,low:0,high:.5
 });
 // Keep clearance at the new edges, including the bins in the second bay.
 grid(data,'1h-1f',[0,.03,0],[
  [79.997,83.58,-37.1,-29.64],[81.43,81.998,-30.02,-29.03,true],
  [47.88,53.36,corner-.26,-12.27],[47.88,53.73,-17.08,corner-.26,true],
  [48.85,53.67,-19.26,-18.47,true],[75.9,face-.27,-22.75,-21.3,true],
  ...bays.map(([lo,hi],k)=>[76.06,back-.34,lo+(k ? .67 : .34),hi-.34,true])
 ]);
 // V01 24–28 s. Open only the landing, not the lower stairwell or the
 // upper landing above it. Leave room to continue east towards 401.
 (data.worldNav.floors['1h-4f'].walkBlocks??=[]).push({
  id:'h1-fourth-stair-leaf',bounds:[74.794,-29.039,75.601,-28.35],radius:.2,low:13.5,high:13.88
 });
 grid(data,'1h-4f',[0,13.5151,0],[
  [74.084,74.556,-29.64,-28.604,true],[73.4,75.531,-31.172,-29.435,true]
 ]);
}
