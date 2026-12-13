import {CircleGeometry,Mesh,PlaneGeometry,SphereGeometry} from 'three';
import {details} from './detail-kit-v58.mjs';
import {glaze} from './glass-v59.mjs';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';
import {grid} from './survey-fit-v49.mjs';

const white=0xf6f5f0,ink=0x292e33,steel=0x969fa0;
const counter=[75.95,-18.944,79.61,-18.34],water=[80.15,-18.94,80.61,-18.425];
const stools=[[79.73,-17.65,78.74,-16.71],[78.73,-17.85,77.99,-16.43]];

// V01 11–13 s. Bring the pink lining forward of the exterior mullions.
// The cabinet and dispenser are based on the walkthrough correction.
function lounge(floor,{box,part,sign}){
 // Pull the two blue stools into the seating arc to keep the aisle clear.
 const seats=floor.getObjectByName('geometry_103_1'),g=seats.geometry,p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i);
  for(const [u,v,X,Z] of stools){
   if(Math.abs(x+seats.matrixWorld.elements[12]-u)<.29&&Math.abs(z+seats.matrixWorld.elements[14]-v)<.29)
    p.setXYZ(i,x+X-u,p.getY(i),z+Z-v);
  }
 }
 g.computeBoundingBox();g.computeBoundingSphere();
 // Two small notices beside the doorway. Only their layout is legible.
 box(0x516171,73.853,74.041,-19.014,-19.012,15.247,15.264);
 for(let i=0;i<7;i++)box(steel,73.851,i%3?74.056:73.991,-19.014,-19.012,15.198-i*.031,15.204-i*.031);
 for(let i=0;i<3;i++)box([0x629896,0x637799,0xa66564][i],74.146+.07*i,74.202+.07*i,-19.014,-19.012,15.086,15.163);
 box(0xd38da6,75.09,82.116,-19.042,-18.951,13.609,16.564);
 for(let i=0;i<6;i++){
  const x=75.09+i*1.171;
  box(i%2?0xe095ac:0xe398b1,x,x+1.167,-18.953,-18.944,13.615,16.564);
 }
 box(0xdea8b8,75.09,82.116,-18.944,-18.942,15.975,15.984);
 box(0x474042,75.09,82.116,-19.044,-18.93,13.515,13.625);
 // Backboard, continuous ledge and recessed compartments above the doors.
 const [x,z,X,Z]=counter;
 box(0x575b5b,x+.04,X-.04,z,Z-.05,13.515,13.603);
 box(0xb9bcb9,x,X,z,Z-.03,13.603,14.35);
 box(0xe8e7df,x,X,z,z+.04,14.35,14.752);
 box(white,x-.012,X+.012,z,Z,14.35,14.385);
 box(white,x-.012,X+.012,z,Z+.012,14.745,14.778);
 const labels=['일반쓰레기','종이류','플라스틱','캔 · 병','페트병'];
 const colors=[0x515660,0x396d9c,0x328273,0x926b39,0x316753];
 const width=(X-x)/labels.length;
 for(let i=0;i<=labels.length;i++){
  const a=x+i*width,c=a+width/2;
  box(white,a-.014,a+.014,z,Z,14.385,14.745);
  if(i===labels.length)break;
  box(white,a+.005,a+width-.005,Z-.03,Z-.008,13.605,14.344);
  box(0x677273,c-.1,c+.1,Z-.008,Z-.002,14.256,14.281);
  box(steel,c-.107,c+.107,Z-.002,Z+.009,14.273,14.286);
  box(0x888d8c,c-.22,c+.22,z+.081,Z-.101,14.385,14.391);
  box(ink,c-.207,c+.207,z+.094,Z-.114,14.391,14.394);
  sign(c,14.115,Z-.006,0,.35,.086,labels[i],white,colors[i]);
 }
 const [u,v,U,V]=water,m=(u+U)/2;
 box(ink,u+.015,U-.015,v,V-.038,13.515,13.565);
 box(white,u,U,v,V-.046,13.565,14.924);
 box(0xd1d4d3,u+.012,U-.012,V-.046,V-.018,13.575,14.329);
 box(ink,u+.015,U-.015,V-.046,V,14.329,14.913);
 box(0x555e63,u+.044,U-.044,V,V+.003,14.406,14.726);
 box(steel,u+.035,U-.035,V,V+.076,14.358,14.377);
 for(let i=-6;i<=6;i++)box(ink,m+i*.027-.006,m+i*.027+.006,V+.01,V+.07,14.377,14.38);
 for(const d of [-.078,.078]){
  const c=m+d;
  box(steel,c-.015,c+.015,V,V+.048,14.69,14.731);
  part(new CircleGeometry(.03,12),d<0?0xc24c51:0x569acb,c,14.801,V+.003);
 }
 box(0xafe5fa,m-.082,m+.082,V,V+.003,14.867,14.885);
}

// V01 9.5 and 18.5 s. Recess the relief flush with the right-hand case.
// Simplified roof centres, bearings and heights in the campus metre frame.
// The entire diorama shares one vertex-colour batch with the lounge.
function miniature(floor,{box,part,group}){
 const scale=.0039,base=14.182;
 const X=z=>71.23-(z+90)*scale,Z=x=>-22.7+(x+36)*scale,Y=y=>base+y*scale;
 for(const id of [173,174,175,176]){
  const o=floor.getObjectByName('geometry_'+id+'_1');
  const {geometry}=trimVolumes(o,[[70.798,71.662,14.17,14.39,-23.323,-22.077]]);
  if(geometry)o.geometry=geometry;
 }
 const [l,r,b,t]=[70.797,71.663,-23.324,-22.076];
 box(0xb3b8aa,l,r,b,t,14.17,base);
 for(const x of [l,r])box(0x899391,x-.003,x+.003,b,t,base,14.381);
 for(const z of [b,t])box(0x899391,l,r,z-.003,z+.003,base,14.381);
 function block(color,x,z,w,d,y,h,a=0){
  const dx=d*scale/2,dz=w*scale/2;
  box(color,X(z)-dx,X(z)+dx,Z(x)-dz,Z(x)+dz,Y(y),Y(h)).rotation.y=-a;
 }
 const stone=0xd0b6a4,red=0xb47660,roof=0xf0e9d7,glass=0x53717b;
 function hall(x,z,w,d,h,clad,a=0,ground=12){
  block(clad,x,z,w,d,ground-.5,h,a);
  for(let y=ground+2;y<h-1;y+=4.45)
   block(glass,x,z,w+.3,d+.3,y,y+1.53,a);
  block(roof,x,z,w+.6,d+.6,h,h+.64,a);
  block(0xaea99b,x,z,w*.36,d*.29,h+.64,h+2.71,a);
 }
 // The upper plaza, front roadway and lawn meet the sports deck over Hall 8.
 block(0xa6a59a,21,-60,176,83,0,12);
 block(0x727678,10,6,191,7,0,.5);
 block(0x84985a,10,-49,53,18,12,12.5);
 block(0xd5cbbc,10,-39,7,52,12,12.7);
 block(0x979988,-124,-77,104,76,0,12,.23);
 block(0x748b53,-118,-70,73,43,12,12.6,.23);
 for(const d of [-34,0,34])block(white,-118+d*.974,-70+d*.228,.55,40,12.6,12.75,.23);
 for(const d of [-20,20])block(white,-118-d*.228,-70+d*.974,68,.55,12.6,12.75,.23);
 block(0x607886,-163,-89,16,28,12,12.6,.23);
 block(0xb7a386,-139,-155,44,49,0,21,.07);
 block(0x98998e,-133,-137,47,14,0,16,.23);
 // Library, Hall 1 and the glazed link.
 hall(19,-13,28,27,26.8,stone,0,0);
 hall(36,-17,14,17,21,stone,0,0);
 hall(59,-13,32,12,24.76,stone,0,0);
 hall(78,-28,31,18,41.92,stone,0,0);
 block(glass,39,-18,9,10,11,16);
 hall(82,-89,35,10,28,red);
 hall(105,-68,11,43,25.14,red,-.26);
 hall(9,-79,101.5,21,30.28,stone);
 hall(-56,-56,20,61,32,0xe9e6da);
 hall(-40,-104,40,14,25,0xbdbbad,.22);
 hall(-113.5,-114,89,17.6,32.67,0xceb990,.225);
 hall(-156,-168,16,37,40.23,red,0,21);
 hall(-142,-182,12,5,31,red,0,21);
 hall(-76,-33,22,13,14,stone,.23,0);
 for(const z of [-59,-39]){
  for(let i=0;i<9;i++){
   const x=-39+i*12;
   if(i===4)continue;
   part(new SphereGeometry(.009,6,3),i%2?0x496143:0x577356,X(z),Y(14),Z(x));
  }
 }
 const pane=new Mesh(new PlaneGeometry(r-l,t-b).rotateX(-Math.PI/2),floor.getObjectByName('geometry_44_1').material);
 pane.position.set(71.23,14.382,-22.7);
 pane.name='DMU · 1호관 캠퍼스 모형';
 group.add(glaze(pane,.13,0xc9e5ea));
}

export function fitH1Fourth(model){
 const kit=details(model,'1h-4f'),floor=model.getObjectByName('DMU_FLOOR_1h-4f');
 lounge(floor,kit);
 miniature(floor,kit);
 // The lower flight already has a landing. Close just the missing half
 // beneath the upper flight, returning the plinth to the centre divider.
 kit.box(0xcac4b8,74.45,75.84,-37,-31.48,11.13,13.513);
 kit.box(0x555350,74.447,74.47,-37,-31.48,13.49,13.516);
 kit.tileGrid(74.455,75.83,-36.94,-31.49,13.515,.684,.68,0xa29d93,.005);
 kit.finish();
}

export function fitH1FourthWalk(data){
 grid(data,'1h-4f',[0,13.5151,0],[
  [78.2,80.29,-18.39,-17.22,true],
  ...stools.map(([,,x,z])=>[x-.51,x+.51,z-.51,z+.51])
 ]);
 (data.worldNav.floors['1h-4f'].walkBlocks??=[]).push(
  {id:'h1-fourth-recycling',bounds:counter,radius:.24,low:13.4,high:14.81},
  {id:'h1-fourth-water',bounds:water,radius:.24,low:13.4,high:14.94}
 );
}
