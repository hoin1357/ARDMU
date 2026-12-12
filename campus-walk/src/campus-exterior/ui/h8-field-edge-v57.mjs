import {CanvasTexture,CylinderGeometry,MeshStandardMaterial,RepeatWrapping,SRGBColorSpace} from 'three';
import {h8StairLocal,h8StairWorld} from './hall8-exterior-stairs-v41.mjs';
import {details} from './detail-kit-v58.mjs';

// Bonded courses on the two shop elevations. The same small swatch repeats
// at a fixed scale across the reveals, parapets and walls of different sizes.
function shopBrick(piece){
 const canvas=document.createElement('canvas');
 canvas.width=384;canvas.height=192;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#aa8c7b';ctx.fillRect(0,0,384,192);
 let seed=61;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let j=0;j<16;j++)for(let i=0;i<12;i++){
  const x=i*32-(j%2)*16;
  ctx.fillStyle=`hsl(${9+6*rand()},${26+10*rand()}%,${31+10*rand()}%)`;
  ctx.fillRect(x,j*12,30.6,10.6);
  if(x<0)ctx.fillRect(x+384,j*12,30.6,10.6);
 }
 for(let i=0;i<9200;i++){
  ctx.fillStyle=i%2?'#361a1320':'#ffdec51d';
  ctx.fillRect(rand()*384,rand()*192,2,1);
 }
 const map=new CanvasTexture(canvas);
 map.colorSpace=SRGBColorSpace;map.wrapS=map.wrapT=RepeatWrapping;map.anisotropy=4;
 const material=new MeshStandardMaterial({map,roughness:.96});
 return (x,X,y,Y,z,Z)=>{
  const mesh=piece('Shop brickwork',material,x,X,y,Y,z,Z);
  const {uv,normal}=mesh.geometry.attributes;
  for(let i=0;i<uv.count;i++){
   const side=Math.abs(normal.getX(i))>.5;
   uv.setXY(i,uv.getX(i)*(side?Z-z:X-x)/2.52,(y+uv.getY(i)*(Y-y))/1.2);
  }
 };
}

// Local x runs from the external stair towards the playing field entrance.
// The step nosings and their two rail posts are the alignment references.
export function fitH8FieldEdge(model,{box,surface}){
 const yaw=-13*Math.PI/180;
 function piece(name,color,x,X,y,Y,z,Z){
  const [a,b]=h8StairWorld((x+X)/2,-(z+Z)/2);
  return box(name,color,a-(X-x)/2,a+(X-x)/2,y,Y,b-(Z-z)/2,b+(Z-z)/2,yaw);
 }
 const brick=0x854d3f,stone=0xb2aa9b,steel=0x656765,dark=0x363636;
 const masonry=shopBrick(piece);
 // P60/61. The exported brick wall is one thin elevation with a lower
 // detached roof behind it. Continue the returns to the R37 roof line.
 masonry(-15.84,8.29,-.52,13.22,7.39,21.48);
 for(let i=0;i<4;i++){
  const y=2.21+3.18*i;
  masonry(-7.8,8.29,y,y+1.26,7.196,7.25);
 }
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
 fitServiceLane(model,piece,masonry);
}

function fitServiceLane(model,piece,masonry){
 const [ox,oz]=h8StairWorld(0,0);
 const {box,finish,group}=details(model,null,[ox,0,oz,13]);
 group.name='H8 west stair and field lane';
 const zinc=0xb5b6b1,iron=0x454749,shadow=0x302e2a,cream=0xd4cbb6;
 function pipe(color,x,z,y,Y,r=.085,top=r){
  const tube=piece('West service pipe',color,x-r,x+r,y,Y,z-r,z+r);
  tube.geometry=new CylinderGeometry(top,r,Y-y,12);
  return tube;
 }
 // P59. Twin rainwater pipes, wall-mounted cabinet and cone at the
 // projecting corner. The inside of the last parking bay stays open.
 for(const [x,z,col] of [[33.75,-2.39,0xb2aa9b],[33.68,-2.69,0x656765]]){
  pipe(col,x,z,12.39,26.54,.109);
  for(let y=12.63;y<26.54;y+=2.16){
   pipe(0x656765,x,z,y,y+.055,.125);
   box(iron,x,x+.23,z-.032,z+.032,y,y+.045);
  }
 }
 const cabinet=box(0x858986,32.91,33.45,-4.31,-3.08,12.67,13.76);
 cabinet.rotation.y=.227;
 for(let i=0;i<7;i++)
  box(iron,32.886,32.94,-3.952,-3.312,12.81+i*.045,12.834+i*.045).rotation.y=.227;
 for(const z of [-4.1,-3.26])box(iron,33.09,33.16,z,z+.05,12.36,12.75);
 box(0x482c25,33.19,33.59,-2.29,-1.89,12.375,12.418);
 pipe(0xe3591c,33.39,-2.09,12.417,13.04,.158,.031);
 pipe(0xe6e4da,33.39,-2.09,12.76,12.855,.092,.071);

 // P60. The low shop behind the timber screen has an occupied upper
 // storey, set-back roof room, railing and stacks beside the roof room.
 masonry(16.51,27.67,12.035,14.08,6.63,13.64);
 box(0x747a70,16.45,27.74,6.56,13.71,14.08,14.19);
 box(0x564039,16.5,27.69,6.51,6.67,13.93,14.045);
 for(const x of [17.21,20.66,24.12]){
  box(shadow,x,x+2.7,6.535,6.64,12.2,13.64);
  for(let i=0;i<3;i++){
   const u=x+i*.88+.054;
   box(i===1?0x465655:0x344346,u,u+.835,6.51,6.54,12.255,13.57);
   box(0x939891,u,u+.835,6.49,6.52,13.31,13.335);
  }
  box(zinc,x-.04,x+2.74,6.44,6.64,12.13,12.21);
 }
 masonry(19.42,24.46,14.17,15.92,9.25,12.86);
 box(cream,20.33,23.36,8.12,9.34,14.18,15.66);
 box(0x66403c,19.33,24.55,9.14,12.95,15.92,16.04);
 box(0x94766b,20.15,23.54,7.91,9.27,15.66,15.78);
 for(const x of [20.56,21.83,22.48]){
  box(iron,x,x+.57,8.056,8.13,14.49,15.48);
  box(0x586563,x+.042,x+.528,8.04,8.062,14.54,15.43);
  box(zinc,x,x+.57,8.03,8.06,15.13,15.16);
 }
 for(let i=0;i<39;i++){
  const x=16.63+i*.286,w=i%5===0?.046:.022;
  box(iron,x,x+w,6.71,6.75,14.185,14.92);
 }
 for(const y of [14.34,14.89])box(iron,16.62,27.56,6.7,6.76,y,y+.04);
 for(const [x,h,r] of [[17.29,15.23,.15],[17.76,16.25,.19],[18.21,15.28,.14],[24.82,14.92,.17]]){
  pipe(0x656765,x,7.29,14.16,h,r);
  for(const y of [14.26,h-.11])pipe(0xb2aa9b,x,7.29,y,y+.054,r+.022);
  pipe(0x656765,x,7.29,h,h+.15,r*1.42,r*.6);
 }
 pipe(0x68935a,18.56,6.45,9.88,15.42,.094);
 pipe(0xe3591c,22.45,6.45,9.88,14.33,.056);
 for(const x of [22.65,22.87])pipe(0x656765,x,6.345,10.03,14.53,.093);
 for(const x of [18.56,22.45,22.76])for(const y of [10.36,11.74,13.86])
  box(iron,x-.117,x+.117,6.31,6.69,y,y+.038);

 // P61/V12. The service trench runs behind the stepped retaining wall.
 // Keep everything on its street side, clear of both staircase flights.
 for(const [x,X,y] of [[-3,1.6,7.05],[1.6,6.4,8.53],[6.4,8.3,9.59]]){
  box(0x585649,x,X,4.359,4.62,5.1,y);
  if(x===6.4)box(0xaba599,x,X,4.337,4.655,y,y+.105);
  for(let u=x+.26;u<X;u+=.89)box(0x383833,u,u+.014,4.346,4.36,5.1,y);
 }
 box(0x302c29,-2.91,8.91,4.64,7.22,5.68,5.89);
 for(let x=-2.7;x<8.28;x+=1.75){
  for(const z of [4.83,6.79])box(iron,x,x+.085,z,z+.084,5.86,7.46);
  box(0x343a38,x-.05,x+.125,4.68,7.06,7.33,7.713);
 }
 for(let i=0;i<6;i++){
  const z=4.99+i*.29,r=i<4?.109:.072;
  const col=i<4?0x32493e:0x854d3f;
  const y=7.71+r;
  pipe(col,3.24,z,y-5.55,y+5.55,r).rotateZ(Math.PI/2);
  for(const x of [-2.3,8.78])pipe(col,x,z,5.86,7.79,r);
  for(const x of [.84,5.9])box(iron,x,x+.074,z-r-.021,z+r+.021,7.63,7.92);
 }
 for(const x of [-5.56,7.71]){
  pipe(0xb2aa9b,x,6.97,.38,13.55,.086);
  for(let y=1.06;y<13.4;y+=2.12)
   box(iron,x-.106,x+.106,6.87,7.23,y,y+.053);
 }
 finish();
}
