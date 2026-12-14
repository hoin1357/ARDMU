import {BufferGeometry,Color,Float32BufferAttribute,Mesh,MeshLambertMaterial,ShapeUtils,Vector2} from 'three';
import {buildings} from './context-wall-layout.mjs';
import {h8StairWorld} from './hall8-exterior-stairs-v41.mjs';
import nativeRoofs from './roof-native-v38.mjs';

// Two upper storeys visible from the street were absent from the old export.
export const shopTop=i=>buildings[i][2]*.001+(i===142||i===154?3.15:0);

// R37 (Seoul 2025), R38 and Kakao Skyview. Follow the registered party
// walls. Colours and equipment positions are interpreted from above.
export function fitShopRoofs(ex){
 const xyz=[],uv=[],colors=[],index=[],tint=new Color();
 const chalk=0xd9d7c8,concrete=0x948f82,green=0x54766a,iron=0x626467;
 // The two green roofs already have custom parapets in street-edge-v57.
 const covered=new Set([buildings[155][0],buildings[252][0]]);
 function point(x,y,z,u,v){
  xyz.push(x,y,z);uv.push(u/6,v/6);colors.push(tint.r,tint.g,tint.b);
 }
 // A single opaque batch, with only the five exposed faces of each
 // coping, stair enclosure and condenser. All heights are absolute.
 function block(x,z,y,w,d,h,angle,col,cap=col){
  const c=Math.cos(angle),s=Math.sin(angle);
  const corners=[[-w,-d],[-w,d],[w,d],[w,-d]].map(([a,b])=>
   [x+(a*c-b*s)/2,z+(a*s+b*c)/2]);
  let offset=xyz.length/3;
  function quad(){
   index.push(offset,offset+1,offset+2,offset,offset+2,offset+3);offset+=4;
  }
  tint.setHex(cap);
  for(const [a,b] of corners)point(a,y+h,b,a*c+b*s,b*c-a*s);
  quad();
  tint.setHex(col);
  for(let i=0;i<4;i++){
   const [a,b]=corners[i],[A,B]=corners[(i+1)%4],len=i%2?w:d;
   point(a,y,b,0,0);point(A,y,B,len,0);point(A,y+h,B,len,h);point(a,y+h,b,0,h);
   quad();
  }
 }
 function sheet(ring,y,color,angle,kerb){
  const offset=xyz.length/3,c=Math.cos(angle),s=Math.sin(angle);
  tint.setHex(color);
  for(const [x,z] of ring)point(x,y,z,x*c+z*s,z*c-x*s);
  const faces=ShapeUtils.triangulateShape(ring.map(([x,z])=>new Vector2(x,-z)),[]);
  for(const [a,b,d] of faces)index.push(offset+a,offset+b,offset+d);
  if(!kerb)return;
  for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[X,Z]=ring[(i+1)%ring.length],dx=X-x,dz=Z-z;
   const length=Math.hypot(dx,dz);
   block((x+X)/2-.08*dz/length,(z+Z)/2+.08*dx/length,y-.09,length+.04,.16,kerb+.09,Math.atan2(dz,dx),concrete,0xc8c4b6);
  }
 }
 // Room entries [x,z,width,depth,height,cap] use each roof's own axes.
 // Small equipment banks are represented by a single row of fan tops.
 function roof(i,color,angle,rooms=[],fans=[]){
  // Match the second storey visible at 1212986293, 6295 and 6297.
  const [id,,,,rings]=buildings[i],y=shopTop(i)+.054;
  covered.add(id);
  sheet(rings[0].map(([x,z])=>[x*.01,z*.01]),y,color,angle,y<4?.17:.38);
  for(const [x,z,w,d,h,cap] of rooms){
   block(x,z,y,w,d,h,angle,0x9a9186,cap);
   if(h>1.6)block(x,z,y+h,w+.18,d+.18,.09,angle,cap);
  }
  for(const [x,z,n] of fans){
   for(let j=0;j<n;j++){
    const X=x+Math.cos(angle)*j*1.12,Z=z+Math.sin(angle)*j*1.12;
    block(X,Z,y,.94,.97,.78,angle,0xb7b3aa,chalk);
    block(X,Z,y+.78,.67,.67,.036,angle,iron);
   }
  }
 }

 // Field side. The original stair heads and pipes above the west
 // driveway are already present on the higher of the two roof slabs.
 roof(25,0x897f74,.25,[[-177.6,-39.5,3.4,3,.66,chalk]], [[-181,-32,3]]);
 roof(377,0x877e72,.25);
 roof(396,green,.25);
 roof(346,0xafb4b5,.25);
 roof(154,0xc1c3c0,.234,[[-154,-32,5.4,3.5,1.02,0x898785]], [[-155,-29,2]]);
 roof(142,0xbfbdb5,.222,[[-140.6,-22.6,2.5,13.5,.33,0x817a71]], [[-147,-30,3],[-141,-18,1]]);
 sheet(nativeRoofs[0].points.map(([x,,z])=>[x,z]),6.26,0x4d7061,.224,.19);
 const roof8=(l,r,a,b,h,col)=>sheet([[l,a],[r,a],[r,b],[l,b]].map(([u,v])=>h8StairWorld(u,-v)),h,col,.227);
 roof8(-14.04,8.28,7.41,21.45,13.345,0x65796b);
 roof8(8.72,16.42,9.43,21.11,10.405,0x76736c);
 roof(184,0x72695d,.225,[[-67.42,-8.04,6.36,10.15,.36,0xadb4b6],[-61.78,-11.18,4.18,2.52,1.71,chalk]], [[-70.4,-4.43,2]]);
 roof(111,0xd2cec2,.155,[],[[6.97,16.64,2]]);

 // White street-front slab and green rear wing of the L-shaped block.
 roof(118,0xd8d7cf,.246,[],[[-132,7.1,2],[-121.4,16.2,2]]);
 sheet([[-125.68,14.31],[-111.93,14.43],[-112.15,35.62],[-125.42,36]],11.70,green,0);
 block(-114.35,32.33,11.7,3.4,2.12,.61,0,concrete,0xd4bda2);
 roof(410,0x746e65,.15,[[-100.99,10.22,1.66,5.21,.39,iron]],[[-107,11.8,3]]);
 roof(381,0x746e66,.155,[],[[-93.49,16.86,2]]);
 roof(445,0x365572,.03);
 roof(441,0x375b77,.04);
 roof(282,0x789588,.04,[[-104.7,29.9,6.6,1.62,1.22,chalk]]);
 roof(153,0xbcb7ab,-.056,[[-85.55,14.62,7.48,2.64,1.12,0x739b93],[-86.66,20.78,4.2,8.55,2.14,0x69554c]], [[-87,26.7,3],[-82.74,19.16,2]]);
 roof(472,0xb7b1a3,-.35);
 roof(357,0x706861,-.31,[[-65.52,45.03,2.14,6.72,1.19,chalk]],[[-71.16,45.62,2]]);
 roof(193,0x486c60,-.389,[[-54.54,43.4,2.35,8.46,1.25,chalk]], [[-58.63,46.69,2]]);
 roof(148,0x606f63,-.13,[[-38.57,36.83,15.51,6.87,1.38,0x6c8da4]], [[-45.03,42.83,3],[-33.88,41.77,3]]);
 roof(221,0x60615d,-.172,[[-22.75,43.38,9.2,1.64,1.51,0x8d8176]]);
 roof(219,green,.165,[[-2.43,38.98,4.38,2.94,1.57,0xa9a090]], [[-11.96,34,3],[-2.48,34.62,2]]);
 roof(338,0x697660,.18,[],[[6.4,37.92,3],[12.1,39.29,2]]);

 const geometry=new BufferGeometry();
 geometry.setAttribute('position',new Float32BufferAttribute(xyz,3));
 geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
 geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
 geometry.setIndex(index);geometry.computeVertexNormals();
 const map=ex.getObjectByName('Neighbourhood roofs · modeled surface 1')?.material.map;
 const roofMesh=new Mesh(geometry,new MeshLambertMaterial({vertexColors:true,map:map||null}));
 roofMesh.name='경인로47길 · 상가 옥상';ex.add(roofMesh);
 return covered;
}
