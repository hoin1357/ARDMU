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
 // R26–27. The stair-facing gable projects beyond the wall along the
 // drive. Follow the surveyed side return at -13.98, leaving the existing
 // tree in the planted recess, clear of both the roof and the brickwork.
 masonry(-14.045,8.29,-.52,13.22,7.39,21.48);
 masonry(-15.84,-14.045,-.52,13.22,7.39,7.83);
 for(let i=0;i<4;i++){
  const y=2.21+3.18*i;
  masonry(-7.8,8.29,y,y+1.26,7.196,7.25);
 }
 piece('West shop roof',0x908881,-14.075,8.31,13.2,13.29,7.39,21.51);
 piece('West shop roof',0x908881,-15.86,-14.075,13.2,13.29,7.39,7.85);
 for(const x of [-14.045,8.12]){
  piece('West parapet',brick,x,x+.17,13.27,13.55,7.41,21.47);
  piece('West coping',stone,x-.022,x+.192,13.55,13.68,7.45,21.52);
 }
 piece('West parapet',brick,-14.055,8.29,13.26,13.55,21.34,21.5);
 piece('West coping',stone,-14.08,8.32,13.55,13.68,21.32,21.53);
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
 fitServiceLane(model,piece,masonry,surface);
}

function fitServiceLane(model,piece,masonry,surface){
 const [ox,oz]=h8StairWorld(0,0);
 const {box,sign,finish,group}=details(model,null,[ox,0,oz,13]);
 group.name='H8 west stair and field lane';
 driveway(box,sign);
 westApron(box,surface);
 courtGuard(box,surface);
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
 // V12 00:46–51. The wall steps back below the pipe rack at the
 // condenser bay. Keep the high coping and pipes above that recess.
 for(const [x,X,y] of [[-3,1.6,7.05],[1.6,6.4,8.53],[6.4,8.3,9.59]]){
  const low=x<1.6?5.1:7.32;
  box(0x585649,x,X,4.359,4.62,low,y);
  if(x===6.4)box(0xaba599,x,X,4.337,4.655,y,y+.105);
  for(let u=x+.26;u<X;u+=.89)box(0x383833,u,u+.014,4.346,4.36,low,y);
 }
 box(0x302c29,-2.91,1.6,4.64,7.22,5.68,5.89);
 box(0x302c29,1.6,8.91,5.58,7.22,5.68,5.89);
 for(let x=-2.7;x<8.28;x+=1.75){
  for(const z of [x<1.6?4.83:5.67,6.79])box(iron,x,x+.085,z,z+.084,5.86,7.46);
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

// R26–27, V12. The two sides of the drive face one another. Preserve
// the existing island, speed tables, 1F shop doors and planted strip.
function driveway(box,sign){
 const steel=0x4c5152,light=0xc2c4bc,frame=0x292e31;
 // Gable windows sit above the wall and its tree, with a shallow sill
 // under each pair. The openings on the obscured floors are estimated.
 for(const [y,openings] of [[3.32,[13.52,18.01]],[6.74,[9.43,13.52,18.01]],[10.11,[9.43,13.52,18.01]]]){
  for(const z of openings){
   const w=z===18.01?1.68:2.08;
   box(frame,-14.105,-14.04,z,z+w,y,y+1.47);
   for(const k of [0,1]){
    const a=z+.057+k*w/2;
    box(k?0x475b64:0x354a51,-14.127,-14.103,a,a+w/2-.093,y+.063,y+1.398);
   }
   box(light,-14.225,-14.04,z-.051,z+w+.051,y-.087,y+.009);
  }
 }
 for(const z of [8.23,20.8]){
  box(0x898882,-14.192,-14.09,z,z+.104,-.4,13.45);
  for(let y=.31;y<13;y+=2.03)box(steel,-14.214,-14.02,z-.025,z+.133,y,y+.048);
 }
 for(const z of [12.24,19.75]){
  box(light,-14.48,-14.04,z,z+.86,1.86,2.48);
  for(let i=0;i<9;i++)box(steel,-14.492,-14.476,z+.059,z+.598,1.93+i*.055,1.956+i*.055);
  for(const p of [z+.07,z+.74])box(steel,-14.55,-14.02,p,p+.04,1.808,1.861);
 }
 // Granular panel divisions along the fence. Keep the entire pedestrian
 // clearance on the road side of the existing yellow stripe.
 for(let i=0;i<=7;i++){
  const z=3.56+i*2.244,x=-17.57+i*.018,y=1.269+i*.078;
  box(0xa6a398,x-.051,x+.168,z-.047,z+.049,-.81,y+.112);
  if(i===7)break;
  box(0x9e9b91,x-.043,x+.229,z-.05,z+2.223,y+.03,y+.129).rotateX(-.035);
  box(0x6f7168,x-.035,x+.11,z,z+2.24,y-1.71,y-1.528).rotateX(-.035);
 }
 // Wall-mounted notices, recessed retail bays and a steel fascia at
 // the left-hand corner. Shop identities are not inferred from the map.
 box(0x494d47,-17.568,-17.357,15.4,16.3,.768,1.194);
 sign(-17.573,.98,15.85,-Math.PI/2,.86,.38,'주차 금지',0xffffff,0x96392e);
 for(const z of [13.38,16.24,19.1,21.96]){
  const Z=Math.min(z+2.705,23.74);
  box(frame,-23.81,-23.677,z,Z,-.245,2.47);
  const mid=(z+Z)/2;
  for(const a of [z,mid]){
   box(0x374749,-23.678,-23.652,a+.041,a+mid-z-.034,.13,2.43);
   box(0x657473,-23.652,-23.642,a+.041,a+mid-z-.034,1.928,2.43);
   box(0x85908e,-23.652,-23.641,a+.041,a+mid-z-.034,.986,1.019);
  }
  box(steel,-23.68,-23.61,z,Z,-.26,.135);
  box(0x848b89,-23.7,-23.606,z,Z,1.894,1.94);
 }
 box(frame,-23.81,-23.404,13.26,23.85,2.455,2.986);
 box(0x787b76,-23.81,-23.362,13.25,23.86,2.986,3.039);
 box(0xada9a1,-23.8,-23.4,13.28,23.79,-.52,-.143);
 for(const v of [20.388,20.539])box(light,-23.65,-23.565,v,v+.029,.58,1.28);
 for(const v of [15.77,22.71]){
  box(steel,-23.44,-23.421,v-.28,v+.28,-.142,1.23);
  box(0xdad1b5,-23.42,-23.401,v-.247,v+.247,-.029,1.152);
  sign(-23.396,.964,v,Math.PI/2,.451,.205,'MENU',0xf2ecd5,0x644b3a);
  sign(-23.396,.482,v,Math.PI/2,.428,.593,'COFFEE\n아메리카노\n카페라떼\n\nTEA\n레몬차',0x443632);
 }
}

// The alley floor is a separate survey from the retaining wall. Close
// the open footings with a continuous graded apron. Each station gives
// the wall-side edge, finished height and clear width in the stair frame.
function westApron(box,surface){
 const edge=[[-81.72,-20.76,1.91,.89],[-78,-18.56,1.28,.93],
  [-73,-15.57,.685,1],[-69.4,-13.42,.292,1.04],[-68,-12.92,.059,1.32],
  [-66.51,-12.34,-.326,1.54],[-63,-10.96,-.439,1.66],[-59.02,-9.44,-.284,1.8],
  [-57.03,-8.86,-.244,1.8],[-55.17,-8.33,-.32,1.8],[-52.91,-7.71,-.493,1.88],
  [-47.02,-6.07,-.55,1.88],[-43,-4.91,-.647,1.88],[-41.17,-4.47,-.683,1.88],
  [-29.24,-4.73,-.704,1.88],[-27.22,-4.77,-.614,1.88],[-25.04,-4.82,-.48,1.88],
  [-24.01,-4.84,-.747,1.88]];
 for(let i=1;i<edge.length;i++){
  const [x,z,y,w]=edge[i-1],[X,Z,Y,W]=edge[i];
  // Deform a closed strip, keeping end sections identical across the joins.
  function strip(color,v,V,d,D,low,high){
   const mesh=box(color,x,X,-.5,.5,low,high);
   const p=mesh.geometry.attributes.position;
   for(let j=0;j<p.count;j++){
    const left=p.getX(j)<0,inner=p.getZ(j)<0;
    p.setY(j,p.getY(j)+(left?y:Y));
    p.setZ(j,left?z+(inner?v:V):Z+(inner?d:D));
   }
   mesh.geometry.computeVertexNormals();
  }
  strip(0x99988e,-.22,w,-.22,W,-.95,0);
  strip(0x6a6a61,-.19,.129,-.19,.129,-.17,.174);
  strip(0xb1ada1,-.18,.147,-.18,.147,.174,.221);
  strip(0x61635f,w-.126,w-.019,W-.126,W-.019,0,.006);
  if(X< -42){
   // Drainage joints and outlets stay against the outer face, leaving
   // the narrowest section clear even with the walker's full radius.
   const u=X-.143,v=Z-.135*(Z-z)/(X-x);
   box(0x6c706b,u-.043,u+.043,v-.23,v+.02,Y+.202,12.37);
   for(const h of [2.86,6.23,9.82])
    box(0x424946,u-.084,u+.084,v-.187,v+.046,h,h+.059);
  }
 }
 // Keep the shop base above the local depression. Break up the blank
 // service elevation with an inset louvred screen below the window rail.
 for(let i=0;i<6;i++){
  const x=-41.12+i*2.847,z=-4.425-.02173*(x+41.18);
  box(0x777767,x,x+.105,z-.118,z+.162,-.63,2.972);
  box(0x374342,x+.159,x+2.75,z-.092,z+.026,.134,2.71);
  for(let j=0;j<13;j++){
   const h=.237+j*.188;
   box(0x5e6b60,x+.195,x+2.714,z+.022,z+.124,h,h+.118).rotateX(.31);
  }
 }
 surface(-178,-120,-72,-35,-1.63,2.41,(a,b)=>{
  const [u,d]=h8StairLocal(a,b);
  if(u<edge[0][0]||u>edge.at(-1)[0])return;
  for(let i=1;i<edge.length;i++){
   const [X,Z,Y,W]=edge[i];if(u>X)continue;
   const [x,z,y,w]=edge[i-1],t=(u-x)/(X-x),side=-d-z-(Z-z)*t;
   if(side<.366)return side> -1.2?null:undefined;
   if(side<=w+(W-w)*t)return y+(Y-y)*t;
   return;
  }
 });
}

// P48 and the R37 court outline. Join the existing field guard at the
// bend, then follow the actual slab edges to the west end of Hall 6.
function courtGuard(box,surface){
 const path=[[-81.29,-21.62,12.59],[-84.53,-23.37,12.6],[-88.74,-25.66,12.61],
  [-92.74,-29.01,12.6],[-97.49,-34.75,12.59],[-97.37,-43.85,12.59],
  [-91.11,-51.54,12.61],[-85.94,-58.48,12.68],[-88.3,-58.57,12.71],
  [-88.29,-63,12.8],[-87.32,-65.04,12.86]];
 const rails=[];
 for(let i=1;i<path.length;i++){
  const [x,z,y]=path[i-1],[X,Z,Y]=path[i],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz);
  const a=dx/L,b=dz/L,h=Math.max(y,Y),n=Math.ceil(L/1.84);
  rails.push({x,z,L,a,b});
  function span(color,l,r,w,low,high){
   const u=x+(l+r)*a/2,v=z+(l+r)*b/2;
   box(color,u-(r-l)/2,u+(r-l)/2,v-w/2,v+w/2,low,high).rotateY(-Math.atan2(dz,dx));
  }
  span(0x908c81,-.045,L+.045,.275,h-(i>=8?1.36:.47),h+.12);
  span(0xbab4a7,-.05,L+.05,.318,h+.12,h+.166);
  for(let j=0;j<=n;j++){
   if(j===n&&i<path.length-1)continue;
   const p=L*j/n;
   span(0x404745,p-.075,p+.075,.164,h+.163,h+.211);
   span(0x393f40,p-.037,p+.037,.079,h+.079,h+1.255);
  }
  for(const H of [.411,.652,.886,1.171])span(H>1?0x9ba39f:0x424949,-.038,L+.038,.055,h+H,h+H+.052);
 }
 surface(-190,-172,-117,-69,11.91,13.31,(a,b)=>{
  const [u,d]=h8StairLocal(a,b);
  for(const line of rails){
   const dx=u-line.x,dz=-d-line.z,p=dx*line.a+dz*line.b;
   if(p>-.27&&p<line.L+.27&&Math.abs(dz*line.a-dx*line.b)<.331)return null;
  }
 });
}
