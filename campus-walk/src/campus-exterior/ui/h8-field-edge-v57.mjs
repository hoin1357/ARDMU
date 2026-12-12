import {h8StairLocal,h8StairWorld} from './hall8-exterior-stairs-v41.mjs';

// Local x runs from the external stair towards the playing field entrance.
// The step nosings and their two rail posts are the alignment references.
export function fitH8FieldEdge(model,{box,surface}){
 const yaw=-13*Math.PI/180;
 function piece(name,color,x,X,y,Y,z,Z){
  const [a,b]=h8StairWorld((x+X)/2,-(z+Z)/2);
  return box(name,color,a-(X-x)/2,a+(X-x)/2,y,Y,b-(Z-z)/2,b+(Z-z)/2,yaw);
 }
 const brick=0x854d3f,stone=0xb2aa9b,steel=0x656765,dark=0x363636;
 // P60/61. The exported brick wall is one thin elevation with a lower
 // detached roof behind it. Continue the returns to the R37 roof line.
 piece('West shop return',brick,-15.84,8.29,-.52,13.22,7.39,21.48);
 piece('West shop roof',0x908881,-15.86,8.31,13.2,13.29,7.39,21.51);
 for(const x of [-15.84,8.12]){
  piece('West parapet',brick,x,x+.17,13.27,13.55,7.41,21.47);
  piece('West coping',stone,x-.022,x+.192,13.55,13.68,7.45,21.52);
 }
 piece('West parapet',brick,-15.85,8.29,13.26,13.55,21.34,21.5);
 piece('West coping',stone,-15.88,8.32,13.55,13.68,21.32,21.53);
 for(const y of [1.33,4.5,7.68,10.85]){
  for(const z of [8.36,10.04,11.72,14.37,16.05,17.73,19.41]){
   piece('Shop window surround',stone,8.29,8.35,y-.065,y+1.37,z-.06,z+1.42);
   piece('Shop window',0x45595c,8.35,8.38,y,y+1.31,z,z+1.36);
   piece('Shop mullion',steel,8.38,8.40,y,y+1.31,z+.66,z+.7);
  }
  piece('Shop sill',stone,8.28,8.44,y-.25,y-.12,7.3,21.48);
 }
 for(const x of [-11.21,-3.16,5.03]){
  piece('West roof service room',0xb8b3a3,x,x+2.4,13.27,14.49,14.3,17.28);
  piece('West roof cap',steel,x-.13,x+2.53,14.49,14.57,14.18,17.4);
 }
 // Adjoining lower roof, with an inset to preserve the narrow side lane.
 piece('West annex',0x8b6658,8.74,16.42,-.33,10.23,9.42,21.11);
 piece('West annex roof',0x7b897c,8.69,16.47,10.23,10.35,9.37,21.16);
 for(const y of [1.2,4.28,7.36]){
  for(const x of [9.52,11.7,13.88])piece('Annex pane',0x405358,x,x+1.65,y,y+1.48,9.38,9.42);
  piece('Annex string course',stone,8.74,16.42,y-.24,y-.08,9.32,9.42);
 }
 // The old upper landing ended in mid-air before the first parking bay.
 // Join the end slab and carry the screen around the drop (P58–60, V12).
 piece('H8 landing wall',0x8e897e,13.05,21.94,-.8,12.16,1.82,3.65);
 piece('H8 side wall',0x8e897e,11.36,13.05,7.92,12.19,3.46,3.64);
 piece('H8 landing return',0xa49c90,13.05,18.62,12.16,12.34,1.88,3.65);
 piece('H8 pavement infill',0x78786c,18.57,21.92,11.94,12.36,-.16,3.27);
 piece('H8 pavement foundation',0x929083,18.59,21.9,-.8,11.94,-.15,1.82);
 piece('H8 end beam',stone,11.35,18.6,11.83,12.2,-.15,1.85);
 for(const z of [1.96,3.22])piece('H8 end post',dark,18.47,18.56,12.34,13.88,z-.04,z+.04);
 for(const x of [20.14,21.84])piece('H8 screen post',dark,x,x+.08,12.35,13.88,3.19,3.27);
 for(let i=0;i<9;i++){
  const y=12.44+i*.16;
  piece('H8 screen',0x454139,18.51,21.87,y,y+.136,3.195,3.26);
  piece('H8 screen turn',0x454139,18.48,18.55,y,y+.136,1.87,3.24);
  if(i<6){
   piece('H8 stair screen',0x55483f,13.13,18.51,y,y+.118,1.994,2.036);
   piece('H8 stair return',0x55483f,13.1,13.145,y,y+.118,1.997,3.65);
  }
 }
 for(const x of [13.1,14.88,16.67,18.47])piece('H8 landing post',dark,x,x+.068,12.34,13.44,1.99,2.07);
 piece('H8 landing post',dark,13.1,13.17,12.34,13.44,3.57,3.65);
 // Follow the existing railing instead of adding collision over the stair.
 surface(-84,-78,-28,-22,11.95,12.84,(a,b)=>{
  const [x,v]=h8StairLocal(a,b),z=-v;
  if(x<18.23||x>21.92||z<-.12||z>3.39)return;
  if(z>2.94||x<18.82&&z>1.62)return null;
  return 12.36;
 });
 // P58, V12 00:18–21. Tactile strip along the head of the stair,
 // and warning blocks just short of the first drop.
 piece('H8 warning strip',0xc5a049,11.68,11.98,12.356,12.368,1.92,3.57);
 piece('H8 tactile',0xc5a049,11.7,12,12.356,12.368,.79,1.92);
 piece('H8 tactile',0xc5a049,11.7,17.86,12.356,12.368,.49,.79);
 for(let i=0;i<9;i++){
  const x=11.41+.78*i;
  piece('H8 tile joint',0x9d978d,x,x+.012,12.356,12.359,.44,1.82);
 }
 // Carry the old stone coping right up to the top rail.
 for(let i=0;i<4;i++){
  const x=8.3+i*.78,y=10.14+i*.49;
  piece('H8 stair cheek',0x706e60,x,x+.78,7.9,y,4.38,4.62);
  piece('H8 cheek cap',stone,x,x+.78,y,y+.105,4.345,4.65);
 }
}
