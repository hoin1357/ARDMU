import {DoubleSide} from 'three';
import {details} from './detail-kit-v58.mjs';
import {h6,room} from './survey-fit-v49.mjs';

// V07 01:09. Both rows of doors have white vinyl on the pane, read from
// outside. Share the print but let each of the six hinges carry its own copy.
function doorPrint(model,sign){
 const leaves=[];
 for(const [row,mid,z] of [['Door_v35_h6_court_',-74.02,9.03],['H6_rear_closed_reference_Door_v35_h6_court_',-75.82,9.03],['Door_v35_h6_west_inner_',-74.4,5.9]]){
  for(const side of [-1,1]){
   const leaf=model.getObjectByName(row+(side<0?'L':'R'));
   leaves.push(leaf);
   sign(mid+side*(z>8?.45:.7),1.27,z+.024,0,.60,.146,'DONGYANG MIRAE\nUNIVERSITY',0xffffff,null,leaf);
  }
 }
 return leaves;
}

export function detailH6(model){
 const {box,sign,finish,tileGrid}=details(model,'6h-1f',h6);
 const {remove,cut,node}=room(model,'6h-1f',h6);
 const right=Math.PI/2,teal=0x205d64,white=0xeeeae2,dark=0x30363a,wood=0xc6a984,steel=0x727876;
 // P50–53. Continue the corridor's staggered 48 x 96 cm joint pattern
 // across the previously bare lift bays and rear entrance. The substrate
 // stays below the hazard pads and stops short of the lounge floor.
 for(const [x,X,z,Z] of [[-69.88,-66.59,-7.21,-1.4],[-13.89,-10.27,-8.75,-1.4],
                         [-79.11,-71.29,1.4,5.89],[-77.02,-72.56,5.89,8.94]]){
  box(0xbcbab4,x,X,z,Z,.0005,.003);
  const start=Math.floor(x/.48);
  for(let i=start;i*.48<X;i++){
   const left=Math.max(x,i*.48),end=Math.min(X,(i+1)*.48);
   const v=(Math.ceil((z-(i%2)*.48)/.96)*.96)+(i%2)*.48;
   if(v>z)box(0x888884,left-.0025,left+.0025,z,Math.min(v,Z),.003,.005);
   if(v<Z)tileGrid(left,end,v,Z,.005,1,.96,0x888884,.005);
  }
 }
 // V07 00:10. Staggered blinds above the window counter and a low
 // opening over the sill. The table has blue shell chairs and black legs.
 for(const key of ['198_4','199_4'])cut('geometry_'+key,[-7.08,-5.48,.92,1.29,8.72,8.84]);
 box(wood,-7.08,-5.48,8.71,8.81,1.28,1.312);
 box(steel,-9.83,-4.52,8.62,8.89,.914,.967);
 for(const x of [-7.79,-6.50,-5.23]){
  box(white,x-.067,x+.067,8.59,8.63,.77,.862);
  for(const dx of [-.03,.03])box(dark,x+dx-.016,x+dx+.016,8.582,8.592,.8,.832);
 }
 box(dark,-5.97,-5.72,3.99,4.17,.741,.754).rotation.y=.54;
 box(white,-5.96,-5.73,4,4.16,.754,.765).rotation.y=.54;
 box(0x275578,-5.92,-5.774,4.04,4.055,.765,.779).rotation.y=.32;
 box(0x242834,-10.02,-9.934,3.705,3.769,.743,.769);
 for(let j=0;j<4;j++)box(white,-10.174,-10.166,3.816,4.06-j*.037,1.08-.025*j,1.089-.025*j);
 // V07 00:16–41. Lintels with small dark transoms, room notice holders
 // and an accessible restroom flag above the tactile approach.
 for(const [x,d] of [[-28.2,1],[-35.2,1],[-42.2,1],[-47.7,1],[-22.7,-1],[-32.7,-1],[-55.2,-1],[-83.7,-1],[-84.7,1]]){
  const trim=(col,u,U,z,Z,y,Y)=>box(col,x+u,x+U,d>0?z:-Z,d>0?Z:-z,y,Y);
  for(const u of [-.55,.49])trim(wood,u,u+.06,-1.41,-1.302,.01,2.61);
  for(const y of [2.16,2.55])trim(wood,-.5,.5,-1.41,-1.302,y,y+.065);
  trim(0x435457,-.5,.5,-1.35,-1.299,2.22,2.55);
  if(x===-84.7)continue;
  trim(steel,.26,.439,-1.38,-1.284,.94,.966);
  trim(wood,.186,.292,-1.381,-1.363,1.285,1.807);
  trim(0x675945,.203,.275,-1.367,-1.358,1.305,1.786);
  trim(steel,-.98,-.69,-1.34,-1.285,1.29,1.71);
  trim(white,-.964,-.706,-1.287,-1.279,1.31,1.69);
  trim(teal,-.941,-.731,-1.282,-1.274,1.602,1.65);
  for(const y of [1.355,1.39,1.425,1.46,1.495,1.53])trim(steel,-.937,-.738,-1.28,-1.274,y,y+.004);
  for(let j=0;j<6;j++)trim(steel,-.937+j*.039,-.934+j*.039,-1.28,-1.274,1.355,1.53);
  // P51 room numbers are illegible. Use the room type, without guessing
  // an individual number, course, lecturer or timetable.
  const yaw=d>0?0:Math.PI;
  sign(x-.836,1.625,-1.27*d,yaw,.2,.041,'시간표');
  trim(teal,-.956,-.721,-1.344,-1.292,1.742,1.893);
  sign(x-.833,1.816,-1.287*d,yaw,.223,.15,x===-55.2?'실험실습실':'강의실',dark,white);
 }
 // P51. Red access-control notice and white no-smoking sheet facing it.
 box(wood,-85.199,-84.201,-1.383,-1.367,.012,2.175);
 sign(-85.43,1.58,-1.284,0,.177,.13,'전산실습실',dark,white);
 sign(-84.84,1.214,-1.353,0,.131,.031,'관계자 외 출입금지',white,0x913838);
 sign(-83.848,1.44,1.372,Math.PI,.21,.288,'실내\n금연구역\n⊘',0x9c352e,white);
 box(white,-84.63,-84.43,1.31,1.34,.98,1.265);
 box(0xdc7337,-84.614,-84.49,1.302,1.312,1.0,1.20);
 box(0xc8bf52,-84.49,-84.44,1.302,1.312,1.0,1.20);
 for(let i=0;i<6;i++)box(white,-84.596,-84.524,1.298,1.307,1.03+i*.025,1.037+i*.025);
 for(const x of [-86.1,-88.6]){
  box(wood,x-.635,x+.635,1.28,1.34,2.15,2.604);
  box(0x455255,x-.583,x+.583,1.275,1.29,2.204,2.552);
 }
 box(dark,-18.32,-18.277,-1.37,-1.075,2.19,2.52);
 sign(-18.272,2.271,-1.22,right,.25,.066,'WOMEN');
 sign(-18.272,2.394,-1.22,right,.243,.168,'♀ ♿');
 box(dark,-55.414,-55.37,-1.37,-1.075,2.19,2.52);
 sign(-55.363,2.271,-1.22,right,.25,.066,'MEN');
 sign(-55.363,2.394,-1.22,right,.243,.168,'♂ ♿');
 for(const x of [-43,-65])sign(x,.89,1.16,Math.PI,.26,.076,'소 화 전',0x9b2431);
 for(const x of [-30.76,-46.12,-62.3]){
  box(steel,x-.16,x+.16,-1.342,-1.271,.29,.461);
  sign(x,.375,-1.264,0,.285,.145,'←',white,0x128166);
 }
 // V07 00:14–15 and 00:51–56. Keep the P.S. cupboards distinct
 // from the single lift. Only the live shaft has a warning pad.
 for(const k of ['178_4','179_4']){
  cut('geometry_'+k,[-67.23,-66.81,-.01,.034,-2.7,-2.18],[-13.67,-13.26,-.01,.034,-2.96,-2.4]);
 }
 cut('geometry_72_5',[-68.02,-67.83,1.82,1.96,-4.04,-3.85]);
 cut('geometry_177_4',[-13.95,-13.85,.92,1.26,-3.68,-3.42]);
 box(wood,-13.859,-13.833,-3.188,-2.152,.29,2.09);
 box(0x866b4e,-13.834,-13.826,-2.677,-2.663,.29,2.09);
 sign(-13.82,1.838,-2.437,right,.18,.085,'P.S');
 for(const z of [-2.72,-2.62])box(steel,-13.833,-13.817,z-.022,z+.022,1.13,1.18);
 cut('geometry_177_4',[-66.651,-66.564,.91,1.26,-3.29,-3.10]);
 // P52. A single service panel at either end of the wall, with a dark
 // P.S tag on the left of the seam. Close the false third cupboard.
 const stone=0x8c8b88;
 for(const [z,Z] of [[-7.21,-6.97],[-6.03,-5.391],[-4.009,-2.98],[-1.88,-1.40]]){
  box(stone,-66.657,-66.535,z,Z,.008,2.71);
 }
 box(stone,-66.657,-66.535,-5.391,-4.009,2.25,2.71);
 for(const [z,half,x,y,Y] of [[-2.43,.55,-66.644,.25,2.12],[-6.5,.47,-66.65,.23,2.19]]){
  box(stone,-66.657,-66.535,z-half,z+half,.008,y);
  box(stone,-66.657,-66.535,z-half,z+half,Y,2.71);
  box(steel,x,-66.544,z-.011,z+.011,y,Y);
  for(const dz of [-.045,.045])box(dark,x-.012,x+.014,z+dz-.016,z+dz+.016,.974,1.018);
  sign(x-.008,1.465,z-.288,-right,.167,.067,'P.S',white,0x283a58);
 }
 for(const [x,z,dir] of [[-13.88,-6,1],[-66.669,-3.89,-1]]){
  box(white,x-.025,x+.025,z-.09,z+.09,1.788,2.023);
  sign(x+dir*.031,1.905,z,dir*right,.14,.22,'1',teal);
  box(steel,x-.026,x+.026,z-.052,z+.052,.902,1.171);
  sign(x+dir*.032,1.125,z,dir*right,.078,.078,'♿',white,0x305579);
  for(const y of [.94,.994,1.048])box(dark,x-.031,x+.031,z-.015,z+.015,y-.014,y+.014);
 }
 // Solid duplicate of the vending machine window hid the three shelves.
 remove('geometry_320_1');
 for(const y of [.966,1.18,1.411])box(white,-68.912,-68.899,-5.865,-5.236,y,y+.014);
 box(steel,-69.625,-69.15,-6.977,-6.04,.801,.829);
 for(const z of [-6.77,-6.345]){
  box(dark,-69.57,-69.233,z-.131,z+.131,.828,.841);
  box(0x969895,-69.164,-69.133,z-.134,z+.134,.614,.72);
 }
 // V07 01:01. Match the left strokes to the ink of the concentric D.
 node('geometry_216_4').material=node('geometry_215_4').material;
 sign(-79.11,1.843,4.483,right,.43,.125,'The Key',teal);
 sign(-79.11,1.724,4.323,right,.75,.125,'To The Future',teal);
 const leaves=doorPrint(model,sign);
 finish();
 for(const leaf of leaves)for(const o of leaf.children)if(o.userData.dmuLettering){
  o.material.side=DoubleSide;
 }
}
