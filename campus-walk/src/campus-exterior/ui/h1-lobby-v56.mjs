import {Mesh,RingGeometry} from 'three';
import {grid} from './survey-fit-v49.mjs';

// V14 46–49 s: keep the information booth on the staircase and pull back
// the opposite wall to the end of the display recess.
const corner=-15.45,face=76.77,back=78.45;
// V27 6.5 s and 12.5 s. Looking from the notice board, the men's doorway
// is recessed on the right. The women's entry is beside the column at left.
const bays=[[-21.53,-20.16],[-27.175,-25.42]];

export function fitH1Lobby(model,{box,cut,group}){
 const hall=model.getObjectByName('DMU_FLOOR_1h-1f');
 const part=id=>hall.getObjectByName('geometry_'+id);
 cut(part(16),[48.18,0,-16.72,48.38,3.5,corner]);
 box('H1 hall return',part(16).material,48.23,48.35,.03,3.50,corner-.015,corner);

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
 // Coordinates local to each closed leaf. The side leaves face into
 // the separate vestibules, the rear leaf faces the corridor.
 function door(z,side){
  const piece=(color,u,U,y,Y,d,D)=>{
   if(!side)return box('H1 rear door',color,back-D,back-d,y,Y,z+u,z+U);
   return box('H1 side door',color,77.69+u,77.69+U,y,Y,
    z+(side>0?d:-D),z+(side>0?D:-d));
  };
  const frame=0x52535a,steel=0x9c9a94;
  piece(frame,-.52,.52,.034,2.235,0,.042);
  piece(0x66666c,-.466,.466,.05,2.179,.042,.054);
  if(side){
   piece(steel,-.385,-.357,.795,1.18,.11,.135);
   for(const y of [.795,1.155])piece(steel,-.384,-.359,y,y+.025,.053,.12);
  }else{
   piece(steel,.351,.398,.745,.96,.054,.082);
   piece(steel,.225,.389,.89,.92,.082,.128);
   piece(steel,.234,.405,.055,.362,.054,.058);
  }
 }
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
  partition(face+.12,back,z-.12,z);
  partition(face+.12,back,Z,Z+.12);
  partition(back,back+.12,z-.12,Z+.12);
  box('H1 lobby floor',part(10).material,face,back,.01,.032,z,Z);
  box('H1 lobby ceiling',wall,face,back,3.51,3.55,z,Z);
  door(i?Z:z,i?-1:1);
  if(!i)door((z+Z)/2,0);
  plaque(i?Z+.25:z-.25,i);
  for(const x of [76.15,77.88]){
   const w=i?Z-.4:z+.38;
   box('H1 tactile tile',0xd9a034,x-.26,x+.26,.03,.038,w-.145,w+.145);
  }
 }
 // V27 12.5 s: low sorting bins tucked behind the stair-side pier.
 box('H1 bin plinth',skirt,77.14,78.28,.03,.09,-27.13,-26.79);
 for(let i=0;i<3;i++){
  const x=77.12+i*.403;
  box('H1 sorting bin',0x94918b,x,x+.39,.09,.72,-27.15,-26.77);
  box('H1 bin opening',0x393936,x+.048,x+.34,.72,.727,-27.1,-26.82);
 }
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
  [47.88,53.73,-17.08,corner-.26,true],[75.9,face-.27,-22.75,-21.3,true],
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
