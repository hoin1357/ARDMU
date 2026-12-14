import {BoxGeometry,Group,Matrix4,Mesh,RingGeometry,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makePortal} from './walk-world.js';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';
import {fitStudy,studyWalk,cafeWalk} from './library-study-v55.mjs';
import {fitH1FourthWalk} from './h1-fourth.mjs';
import {fitH3Links,walkH3Links} from './h3-links-v59.mjs';

// Survey coordinates in metres. Local +x runs along the entrance, +z out.
// Door jambs and existing stairs set the scale. Blind corners are estimates.
export const h8=[-104.8,-.75,-39.7,13];
export const h6=[-69.623,12.73,-104.911,12.787];
const shift=(x,y,z)=>new Matrix4().makeTranslation(x,y,z);
const turn=(x,z,a,u=x,v=z)=>shift(u,0,v).multiply(new Matrix4().makeRotationY(a)).multiply(shift(-x,0,-z));
const series=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const frame=([x,y,z,a=0])=>shift(x,y,z).multiply(new Matrix4().makeRotationY(-a*Math.PI/180));
export function room(model,id,origin){
 const floor=model.getObjectByName('DMU_FLOOR_'+id),toWorld=frame(origin),inv=toWorld.clone().invert();
 const node=n=>floor.getObjectByName(typeof n==='number'?'geometry_'+n:n);
 const group=new Group();group.name='Survey '+id;group.matrix.copy(floor.matrixWorld.clone().invert().multiply(toWorld));
 group.matrixAutoUpdate=false;floor.add(group);
 function part(keys,m,copy=false){
  for(const k of keys){
   const src=node(k),o=copy?src.clone():src;
   const mat=inv.clone().multiply(src.matrixWorld).premultiply(m);
   group.add(o);o.matrix.copy(mat);o.matrixAutoUpdate=false;o.matrixWorldNeedsUpdate=true;
   if(copy)o.name='Survey copy '+k;
  }
 }
 function cut(k,...cuts){
  const o=typeof k==='object'?k:node(k),res=trimVolumes({geometry:o.geometry,matrixWorld:inv.clone().multiply(o.matrixWorld)},cuts);
  if(res.geometry)o.geometry=res.geometry;
 }
 function box(k,x,X,z,Z,y=0,Y=3.04){
  const mesh=new Mesh(new BoxGeometry(X-x,Y-y,Z-z),k.isMaterial?k:node(k).material);
  mesh.position.set((x+X)/2,(y+Y)/2,(z+Z)/2);
  mesh.name='Survey '+id+' '+group.children.length;
  group.add(mesh);return mesh;
 }
 return {group,part,cut,box,node,remove:(...keys)=>keys.forEach(k=>node(k).removeFromParent())};
}

// Refit the corresponding cells only. Keep authored heights on the stairs
// and outside each patch. Coordinates include the walker's 26 cm clearance.
export function grid(data,id,origin,rects){
 const f=data.worldNav.floors[id],a=atob(f.grid),bytes=Uint8Array.from(a,c=>c.charCodeAt(0));
 const h=new DataView(bytes.buffer),[x,z,w,d,p]=f.gr,m=frame(origin).invert(),v=new Vector3();
 for(let j=0;j<d;j++)for(let i=0;i<w;i++){
  v.set(x+i*p,0,z+j*p).applyMatrix4(m);
  for(const [x0,x1,z0,z1,open] of rects){
   if(v.x<x0||v.x>x1||v.z<z0||v.z>z1)continue;
   const height=typeof open==='function'?open(v.x,v.z):open?0:null;
   h.setUint16((j*w+i)*2,height==null?65535:Math.round((origin[1]+height-f.base+25)*100),true);
  }
 }
 let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
 f.grid=btoa(s);
}

// Preserve the original glass, frames and lettering when the export has
// combined fixed walls and movable doors into the same material batches.
export function splitLeaves(node,group,origin,keys,names,select){
 const inv=frame(origin).invert(),p=new Vector3(),v=new Vector3();
 const leaves=names.map(name=>{
  const leaf=new Group();leaf.name=name;group.add(leaf);return leaf;
 });
 for(const key of keys){
  const o=node('geometry_'+key),g=o.geometry,idx=g.index.array,m=inv.clone().multiply(o.matrixWorld);
  const fixed=[],moving=leaves.map(()=>[]);
  for(let k=0;k<idx.length;k+=3){
   p.set(0,0,0);
   for(let j=0;j<3;j++)p.add(v.fromBufferAttribute(g.attributes.position,idx[k+j]));
   p.divideScalar(3).applyMatrix4(m);
   const dst=moving[select(key,p)]??fixed;
   dst.push(idx[k],idx[k+1],idx[k+2]);
  }
  if(fixed.length)o.geometry=g.clone().setIndex(fixed);
  else o.removeFromParent();
  moving.forEach((indices,j)=>{
   if(!indices.length)return;
   const mesh=new Mesh(undefined,o.material);mesh.name=leaves[j].name+'_'+key;
   for(const [k,a] of Object.entries(g.attributes))mesh.geometry.setAttribute(k,a);
   // The software renderer transforms every vertex in each moving buffer.
   mesh.geometry=mesh.geometry.setIndex(indices).toNonIndexed();
   mesh.matrix.copy(m);mesh.matrixAutoUpdate=false;
   leaves[j].add(mesh);
  });
 }
}

const hall8Corridor=[[-25.69,.87],[-27.55,.77]];
// V12 128.7–129.0 s: the corner and planter are 1.22 reconstruction
// units apart. Scale against the 2.18 m wooden doors (about 1.06 units).
const hall8Side=-29.38+2.5, hall8Glass=hall8Side-3.22;
const hall8Advance=1, hall8Posts=[-11.465,-15.835,-20.205,-24.575].map(z=>z+hall8Advance);
// V09 and V12 each show one lift on this floor. The gray doors next
// to the fire cabinets have transoms and restroom pictograms.
const lifts=[
 [5.55,4.03,Math.PI,'서브웨이 맞은편'],[-3.94,-39.18,Math.PI,'강당 쪽 창가']
];
// Opening centre, face direction in plan, clear width, label.
const hall8Doors=[
 [-7.1,-36.65,0,.98,'소화전 옆 화장실'],
 [-11.48,-36.65,0,.98,'복도 화장실'],
 [-16.08,-36.65,0,.95,'사물함 옆 출입문'],
 [-9.47,-32.54,Math.PI/2,.94,'유리벽 출입문']
];
const liftPose=([x,z,a])=>turn(0,0,a,x,z);
function windowGlass(mesh){
 const glass=mesh.material.clone();
 glass.transparent=true;glass.opacity=.26;glass.depthWrite=false;
 return glass;
}
function hall8(model){
 const {part,box,cut,remove,group,node}=room(model,'inside8f1',h8);
 const white='geometry_378_1',stone='geometry_219_5',metal='geometry_387_1',floor='geometry_376_1',dark='geometry_900';
 const keys=(i,j)=>series(i,j).map(n=>'geometry_'+n+'_1');
 const tactile=node('geometry_407_1').material;
 const cabin=[...keys(377,378),...keys(383,395),'overhead_396','overhead_397',...keys(398,400),401,402,...series(854,863)];
 for(const [i,lift] of lifts.entries()){
  const m=liftPose(lift);
  part(cabin,m.clone().multiply(shift(-12.07,0,-.74)),i!==0);
  for(const j of [0,1]){
   const panel=box(metal,-.055,-.015,j?0:-.49,j?.49:0,.02,2.135);
   panel.applyMatrix4(m);panel.name='Door_h8_lift_'+i+'_'+j;
  }
  const pad=box(tactile,-.79,-.5,-.3,.3,.004,.018);
  pad.applyMatrix4(m);
 }
 // V09 00:00–00:08 and photos 79/81. One entrance with two
 // turns behind the screen, opposite the board and lift. The 30x60 cm
 // tactile pads give about 2.7 m across the lobby and 1.5 m in the gap.
 const exterior=model.getObjectByName('DMU_EXTERIOR');
 const pocket=[4.41,10.95,.002,2.84,-.14,5.26];
 cut(model.getObjectByName('H8_1F_preserved_exterior_infill'),pocket);
 for(const tag of ['168_168_156','204_192_180','204_204_192'])
  cut(exterior.getObjectByName('exterior_'+tag+'@1'),pocket,[3.83,5.56,.002,2.84,3.04,5.21]);
 cut(stone,[8.24,8.99,-.05,3.24,1.86,2.01]);
 cut('geometry_152_5',[8.54,10.97,-.02,3.3,-.3,1.87]);
 for(const k of ['geometry_365_1','geometry_366_1'])cut(k,[4.48,8.4,-.05,3.25,.05,2.05]);
 cut('geometry_371_1',[9.2,11,-.01,2.77,-.16,.62]);
 cut('geometry_148_5',[4.49,10.97,-.01,.14,.08,2.04],[-.2,.12,-.01,.14,-36.67,-33.87],[-4.15,-3.8,-.01,.14,-33.76,-9.44]);
 remove('geometry_381_1','geometry_412_1',853,'geometry_379_1',380,...keys(407,408));
 const pad=(x,z,w=.3,d=.6)=>box(tactile,x-w/2,x+w/2,z-d/2,z+d/2,.004,.016);
 function wcSign(x,z,a,women=false){
  const m=turn(0,0,a,x,z);
  box(dark,-.097,.097,0,.022,1.38,1.6).applyMatrix4(m);
  const mark=(l,r,b,t)=>box(white,l,r,.022,.027,b,t).applyMatrix4(m);
  mark(-.058,-.031,1.538,1.566);
  mark(-.065,-.024,1.466,1.527);
  if(women)mark(-.076,-.013,1.452,1.485);
  for(const u of [-.056,-.033])mark(u-.007,u+.007,1.415,1.466);
  mark(.018,.043,1.518,1.543);mark(.023,.036,1.465,1.512);
  mark(.027,.068,1.461,1.474);mark(.06,.073,1.431,1.466);
  const wheel=new Mesh(new RingGeometry(.021,.03,16),node(white).material);
  wheel.position.set(.022,1.444,.028);wheel.applyMatrix4(m);group.add(wheel);
 }
 // The bins sit in the side bay of the stair, not across the aisle.
 part(['geometry_158_5','geometry_225_5','geometry_226_5','geometry_227_5'],turn(8.67,.6,Math.PI/2,8.91,-.44));
 part(keys(403,406),turn(10.68,-.67,-Math.PI/2,8.27,1.08));
 part(['geometry_157_4','geometry_302_3'],turn(8.72,1.12,Math.PI,10.76,4.52));
 box(floor,3.79,10.96,.13,5.28,-.09,.002);
 box(white,3.79,10.96,.13,5.28,2.76,2.88);
 box(white,3.79,10.96,5.16,5.28,0,2.76);
 box(white,3.79,3.92,3.04,5.24,0,2.76);
 box(white,3.8,5.52,2.96,3.08,0,2.76);
 box(white,4.45,5.56,.12,.25,0,2.76);
 box(white,5.42,5.56,.12,3.51,0,2.76);
 box(white,5.42,5.56,4.55,5.22,0,2.76);
 box(dark,5.56,5.577,.46,3.07,.99,2.1);
 box('geometry_404_1',5.577,5.586,.49,3.04,1.02,2.07);
 // Utility door by the lockers seen from the street entrance.
 box('geometry_899',4.48,5.46,.08,.12,0,2.42);
 box(metal,4.52,5.42,.067,.08,0,2.1);
 box('geometry_190_5',4.52,5.42,.068,.08,2.15,2.38);
 box(white,8.27,10.96,-.19,-.05,0,2.77);
 box(white,8.27,8.41,-.19,1.62,0,2.77);
 box(white,8.27,8.41,3.12,5.2,0,2.77);
 box(white,9.64,10.96,.94,3.79,0,2.77);
 box(white,10.83,10.96,-.19,5.19,0,2.77);
 const skirting='geometry_365_1';
 for(const [x,z,Z] of [[5.56,.12,3.5],[5.56,4.56,5.16],[8.25,-.19,1.62],[8.25,3.12,5.16],[9.62,.94,3.79]])
  box(skirting,x,x+.02,z,Z,.005,.1);
 box(skirting,5.55,10.83,5.14,5.16,.005,.1);
 for(const z of [1.47,3.28])wcSign(8.27,z,-Math.PI/2,z>2);
 for(const z of [1.1,3.63])wcSign(9.64,z,-Math.PI/2,z>2);
 for(const z of [1.61,3.13])pad(7.85,z);
 for(const z of [.77,3.96])pad(9.03,z,.6,.3);
 box(metal,8.02,8.27,5.135,5.16,.29,.41);
 box(metal,10.77,10.83,3.98,4.95,.02,2.15);
 box(metal,10.77,10.83,.012,.92,.02,2.15);
 // V12 1:58–2:47. The chairs face the auditorium. The glazed doors
 // and the low cart are along the display wall, perpendicular to them.
 const doorGlass=windowGlass(node('geometry_40_6'));
 for(const k of ['geometry_40_6','geometry_43_6'])node(k).material=doorGlass;
 const side=turn(0,-36.72,-Math.PI/2,3.78,-36.72);
 part(['39_6','40_6','41_6','42_6','43_6','44_6','45_5',...series(133,137).map(n=>n+'_5'),'138_5','139_5','145_5',...series(220,224).map(n=>n+'_5'),'257_3','258_3','277_3',...series(726,731)].map(s=>typeof s==='string'?'geometry_'+s:s),side);
 for(const [j,ids] of [['40_6','41_6','42_6'],['43_6','44_6','45_5']].entries()){
  const pivot=new Group();pivot.name='Door_h8_stair_'+j;group.add(pivot);
  pivot.add(...ids.map(k=>node('geometry_'+k)));
 }
 part(series(868,889),shift(1.72,0,-36.65).multiply(new Matrix4().makeScale(.87,1,1)).multiply(turn(0,-33.8,-Math.PI/2,0,0)));
 part([899,900],turn(.68,-36.6,-Math.PI/2,3.71,-35.99));
 remove('geometry_141_5',890,892);
 cut(891,[-.08,.1,-.01,2,-36.66,-32.96]);
 cut(893,[-.08,1.1,-.01,2.5,-36.66,-32.96]);
 box(white,3.36,7.15,-36.81,-36.64,0,3.16);
 box(stone,3.71,3.85,-36.73,-32.88);
 box(stone,3.71,3.85,-29.96,-29.16);
 box(stone,3.71,3.85,-36.72,-29.16,3.04,5.9);
 box(stone,-.19,.13,-31.9,-31.49,0,5.88);
 // The passage parallel to the hall has a pair at each end of the vestibule.
 for(const [i,[z,width]] of hall8Corridor.entries()){
  splitLeaves(node,group,h8,series(800+i*6,802+i*6),[0,1].map(j=>'Door_h8_corridor_'+i+'_'+j),(key,p)=>{
   if(p.y<2.11&&Math.abs(p.x-5.26)<width-.005)return Number(p.x>5.26);
  });
 }
 for(const k of [stone,'geometry_148_5'])cut(k,[4.36,6.16,.001,2.41,-29.38,-28.99]);
 box(floor,3.96,6.56,-29.32,-27.62,-.09,.001);
 box(white,3.84,3.96,-29.16,-27.6,0,2.77);
 box(white,6.56,6.66,-29.16,-27.6,0,2.77);
 box(white,3.96,6.56,-29.16,-27.62,2.69,2.77);
 // P71/P77: three recessed bays, with the sign over the middle one.
 // Keep the authored doors and post spacing. Register the front to the
 // planter edge and the opposite display wall.
 const sideZ=hall8Side,glassZ=hall8Glass;
 const doors=['90_6','98_6','99_5','107_5','108_6','110_5','111_5','337_1','338_2','339_2'].map(s=>'geometry_'+s);
 doors.push(...series(827,832),...series(850,852));
 const fascia=['geometry_100_5','geometry_112_5','overhead_106_1','overhead_113_2','overhead_123','overhead_124_1',
   ...series(833,837).map(n=>'overhead_'+n)];
 const recessed=['overhead_838','overhead_839','overhead_840'];
 for(const k of [...doors,...fascia,...recessed])cut(k,[-4.1,-2.2,-.01,3.3,-29.3,-24.91]);
 part(doors,shift(-2.2,0,hall8Advance));
 part(fascia,shift(-1.4,0,hall8Advance));
 part(recessed,shift(-1.8,0,hall8Advance));
 remove('geometry_116_4');
 // V12 2:32–2:43. Solid end returns and a continuous back wall.
 cut(stone,[-4.12,-3.92,-.05,2.9,-33.75,sideZ+.12],[-4.12,-3.92,-.05,3.27,sideZ,-9.46],
   [-.14,.15,-.01,3.05,-36.64,-33.87]);
 box('geometry_216_5',-6.3,-4.02,sideZ,-9.46,-.09,0);
 box(stone,-6.3,-6.16,sideZ+.14,-9.46,0,3.26);
 box(stone,-6.3,-3.86,sideZ,-23.78,0,2.57);
 box(stone,-6.16,-4.59,-23.78,-23.37,0,2.57);
 box(stone,-6.3,-3.86,-10.26,-9.46,0,2.57);
 box(stone,-6.16,-4.59,-10.67,-10.26,0,2.57);
 box(stone,-6.3,-3.78,sideZ,-9.46,2.57,3.26);
 box(stone,-4.08,-3.78,sideZ,-9.46,3.26,5.9);
 // V12 2:09. The upper landing overlooks the cross aisle. Close the
 // recess against its own glazing so there is no sightline into the shell.
 const gallery=[-4.12,-3.91,3.05,5.48,-31.85,sideZ];
 for(const k of [stone,'geometry_115_4'])cut(k,gallery);
 box(stone,-5.94,-3.96,-31.95,-31.85,3.05,5.49);
 box(stone,-5.94,-3.96,sideZ,sideZ+.1,3.05,5.49);
 box(white,-5.94,-3.96,-31.85,sideZ,5.48,5.56);
 box('geometry_92_6',-5.94,-5.9,-31.85,sideZ,3.05,5.48);
 box(stone,-6.04,-5.95,-31.85,sideZ,3.05,5.48);
 box('geometry_94_6',-4.08,-3.79,-31.85,sideZ,2.84,3.06);
 for(let j=0;j<=4;j++){
  const z=-31.85+(sideZ+31.85)*j/4;
  box(metal,-5.91,-5.86,z-.03,z+.03,3.05,5.48);
  box(metal,-3.88,-3.84,z-.024,z+.024,3.05,4);
 }
 for(const y of [3.32,3.53,3.74,3.96])box(metal,-3.89,-3.83,-31.85,sideZ,y,y+.04);
 // P75, V12 2:11–2:31. Walk around the planted stair to a square
 // junction. Looking away from the main hall, the window and seats are
 // straight ahead, and the offices wrap the corner to the left.
 box(floor,-36.5,-4.01,-36.77,sideZ+.15,-.09,.002);
 box(floor,-4.04,.01,-41.42,-33.77,-.09,.002);
 box(white,-9.52,.02,-41.42,-33.8,2.86,3.06);
 box(white,-9.52,-3.99,-33.8,sideZ+.15,2.86,3.06);
 box(white,-.13,.1,-34.09,-33.73,0,3.03);
 box(white,-.28,.04,-41.42,-36.64);
 box(white,-4.07,-3.94,-38.66,-36.64);
 box(white,-4.07,-3.94,-41.42,-39.70);
 box(white,-4.07,-3.94,-39.70,-38.66,2.15,3.04);
 box('geometry_168_5',-4.05,-.23,-41.4,-41.36,.09,2.78);
 for(const x of [-4.05,-2.8,-1.55,-.28])box(metal,x-.03,x+.03,-41.42,-41.32,0,2.84);
 for(const y of [0,.69,1.24,2.76])box(metal,-4.05,-.23,-41.42,-41.31,y,y+.075);
 box(white,-4.05,-.23,-41.42,-41.31,2.83,3.04);
 part(series(868,889),turn(0,-33.8,Math.PI,-.29,-39.04),true);
 box('geometry_404_1',-.3,-.28,-40.8,-37.25,1.09,2.04);
 box('geometry_5_6',-.31,-.3,-40.8,-37.25,1.94,2.04);
 for(const z of [-40.57,-37.6]){
  box('geometry_899',-3.94,-3.91,z-.48,z+.48,.24,2.13);
  for(const d of [-.23,.23])box(metal,-3.91,-3.89,z+d-.225,z+d+.225,.28,2.1);
 }
 part(keys(403,406),turn(10.68,-.67,0,-5.32,-36.64),true);
 // Office frontage is about twice its height. A 2.6 m cross corridor
 // follows its return, with a separate, taller exhibition aisle (P73).
 const end=-36.42,near=-9.47;
 box(white,end,near,-36.76,glassZ+.12,2.65,2.81);
 box(white,end,near,glassZ,sideZ+.15,5.35,5.5);
 box(white,end,end+.14,-36.76,sideZ+.15,0,5.4);
 box(stone,end,-6.3,sideZ,sideZ+.15,0,5.4);
 box(white,near-.06,near+.06,glassZ,sideZ+.03,2.84,5.4);
 box(white,-17.75,-3.99,-38.28,-36.7,2.82,2.95);
 box(floor,-17.75,-4.01,-38.28,-36.7,-.09,.002);
 box(white,-17.75,-4.02,-38.25,-38.12);
 box(white,-17.75,-17.61,-38.24,-36.68);
 for(const x of [-14.43,-9.43])box(white,x-.07,x+.07,-38.24,-36.69);
 // The lift backs onto the service wall; do not extend it across the car.
 box(white,-5.78,-5.68,-40.26,-38.2);
 box(white,-5.78,-4.02,-40.29,-40.17);
 box(white,near,-4.04,-36.76,-36.64,2.55,2.95);
 box(white,end,near,-36.76,-36.64,2.55,2.66);
 let left=end;
 for(const [x,,,w] of hall8Doors.slice(0,3).reverse()){
  box(white,left,x-w/2,-36.76,-36.64,0,2.55);
  left=x+w/2;
 }
 box(white,left,-3.94,-36.76,-36.64,0,2.55);
 // Front glazing wraps 90 degrees into the passage. Separate clear
 // transoms sit above the privacy strip and continue over the glass leaf.
 const frost='geometry_168_5',frameMetal='geometry_899';
 const pane=(x,X,z,Z)=>{
  box(frost,x,X,z,Z,.08,1.68);
  box(doorGlass,x,X,z,Z,1.68,2.53);
  for(const y of [.02,2.1,2.51])box(frameMetal,x-.01,X+.01,z-.01,Z+.01,y,y+.055);
 };
 box(white,near-.07,near+.07,-34.03,-33.42,0,2.86);
 box(white,near-.07,near+.07,-33.42,glassZ+.05,2.54,2.86);
 box(white,near-.07,near+.07,glassZ-.1,glassZ+.08,0,2.86);
 pane(near-.015,near+.015,-33.42,-33.01);
 pane(near-.015,near+.015,-32.07,glassZ-.1);
 for(const z of [-33.42,-31.14,glassZ-.1])
  box(frameMetal,near-.04,near+.04,z-.028,z+.028,.02,2.56);
 pane(end,near,-34.045,-34.015);
 for(let i=0;i<=22;i++){
  const x=near-(near-end)*i/22;
  box(frameMetal,x-.025,x+.025,-34.071,-33.99,.01,2.55);
 }
 box(white,end,near,-34.06,-34,2.55,2.66);
 box(white,end,near,glassZ-.1,glassZ+.01,2.63,5.41);
 box(doorGlass,end,near,glassZ-.05,glassZ-.02,0,2.66);
 for(let i=0;i<=14;i++){
  const x=near-(near-end)*i/14;
  box(metal,x-.04,x+.04,glassZ-.09,glassZ+.02,0,2.66);
 }
 box(metal,end,near,glassZ-.07,glassZ+.01,.01,.09);
 // Folded partitions at the mouth, and a structural post clear of the stair.
 box(white,near-.06,near+.06,-36.63,-34.02,2.65,2.87);
 for(const x of [-4.23,-.16]){
  box(white,x-.16,x+.16,-34.06,-33.74,0,5.86);
  for(const u of [x-.13,x+.1])box(metal,u,u+.03,-34.08,-33.72,0,2.83);
 }
 box(metal,-4.39,.01,-34.04,-33.76,2.78,2.87);
 // The water dispensers are on the hall side, before the door jamb.
 for(const x of [-8.99,-8.54]){
  box('geometry_404_1',x-.19,x+.19,-36.6,-36.18,.05,1.31);
  box(metal,x-.155,x+.155,-36.18,-36.16,.77,1.13);
  box(dark,x-.145,x+.145,-36.16,-36.09,.77,.8);
 }
 for(const x of [-19.03,-22.46,-26.08]){
  box(frost,x-1.25,x+1.25,-36.61,-36.14,0,1.84);
  for(let k=1;k<=6;k++)box(metal,x-1.23,x+1.23,-36.14,-36.132,.26*k,.26*k+.015);
  for(const u of [x-.75,x-.25,x+.25,x+.75])box(metal,u,u+.014,-36.14,-36.131,.02,1.82);
 }
 // Stacked display panels and benches along the separate blue-seat aisle.
 for(const x of [-11.6,-16.3,-21,-25.7,-30.4]){
  box('geometry_404_1',x-2,x+2,sideZ-.08,sideZ-.01,.04,2.31);
  box('geometry_5_6',x-.24,x+2,sideZ-.095,sideZ-.08,.06,2.29);
  box(metal,x-1.1,x+1.1,glassZ+.26,glassZ+.66,.29,.38);
  for(const u of [x-.85,x+.85])box(metal,u-.06,u+.06,glassZ+.22,glassZ+.69,.01,.32);
  for(const u of [x-.81,x-.27,x+.27,x+.81])box('geometry_5_6',u-.25,u+.25,glassZ+.21,glassZ+.72,.38,.47);
 }
 // Only short returns are visible through the entry doors in the footage.
 for(const [i,[x,z,a,w]] of hall8Doors.entries()){
  const m=turn(0,0,a,x,z),glass=i===3;
  const partAt=(mat,l,r,b,t,d=.025)=>{
   const panel=box(mat,l,r,-d,d,b,t);panel.applyMatrix4(m);return panel;
  };
  for(const u of [-w/2,w/2])partAt(frameMetal,u-.03,u+.03,0,2.55,.065);
  for(const y of [2.11,2.51])partAt(frameMetal,-w/2,w/2,y,y+.045,.065);
  partAt(doorGlass,-w/2,w/2,2.15,2.51);
  const leaf=new Group();leaf.name='Door_h8_return_'+i;group.add(leaf);
  if(glass)leaf.add(partAt(frost,-w/2,w/2,.025,1.68),partAt(doorGlass,-w/2,w/2,1.68,2.11));
  else leaf.add(partAt(metal,-w/2,w/2,.018,2.11));
  leaf.add(partAt(frameMetal,w*.34,w*.38,.89,glass?1.43:1.05,.095));
  if(i<2){
   wcSign(x-.72,z+.02,0);pad(x,z+.48,.6,.3);
   box(dark,x-.57,x-.53,z+.02,z+.3,1.98,2.19);
  }
 }
 box('geometry_899',-8.88,-7.93,sideZ-.03,sideZ,0,2.17);
 box(metal,-8.83,-7.98,sideZ-.05,sideZ-.03,.025,2.12);
 box(frameMetal,-14.37,-14.12,-36.58,-36.34,.004,.05);
 box('geometry_405_1',-14.32,-14.16,-36.55,-36.37,.05,.48);
 box(dark,-14.31,-14.19,-36.52,-36.4,.48,.56);

 // Combine stationary pieces only. Door panels need independent transforms
 // and transparent panes need separate depth sorting.
 const batches=new Map();
 for(const o of group.children){
  if(!o.isMesh||o.geometry.type!=='BoxGeometry'||!o.name.startsWith('Survey inside8f1 ')||o.material.transparent)continue;
  if(!batches.has(o.material))batches.set(o.material,[]);
  batches.get(o.material).push(o);
 }
 for(const [mat,parts] of batches){
  if(parts.length<2)continue;
  const merged=mergeGeometries(parts.map(o=>{
   o.updateMatrix();o.removeFromParent();return o.geometry.applyMatrix4(o.matrix);
  }));
  group.add(new Mesh(merged,mat));
 }
}

export function fitSurvey(model,sharedEntry=true){
 hall8(model);
 hall6(model);
 library(model);
 plaza(model);
 groundHall(model,sharedEntry);
 fitStudy(room(model,'lib-1f',ground),windowGlass);
 if(!sharedEntry)fitH3Links(model);
 model.updateMatrixWorld(true);
}
export function fitSurveyWalk(data,sharedEntry=true){
 data.route.starts.library.p[2]=4.08;
 hall6Walk(data);
 libraryWalk(data);
 if(!sharedEntry)libraryLinkWalk(data); // structure.glb has no movable Hall 1 pair
 plazaWalk(data);
 if(!sharedEntry)fitH1FourthWalk(data);
 groundHallWalk(data,sharedEntry);
 grid(data,'lib-1f',ground,studyWalk);
 if(!sharedEntry)walkH3Links(data);
 const point=(x,z)=>new Vector3(x,0,z).applyMatrix4(frame(h8)).toArray();
 for(const [i,[z,width]] of hall8Corridor.entries()){
  data.doors.push({id:'h8-corridor-'+i,label:'8호관 복도 유리문 '+(i+1),floor:'inside8f1',interiorOnly:true,
   leaves:[0,1].map(j=>({node:'Door_h8_corridor_'+i+'_'+j,hinge:point(5.26+(j?width:-width),z),
    end:point(5.26,z),angle:(j?-1:1)*Math.PI/2,top:1.36}))});
 }
 const cars=[];
 // Only the static structure preview still has the original sliding panels.
 if(sharedEntry)for(const [i,lift] of lifts.entries()){
  const m=liftPose(lift);
  const pos=(x,z)=>new Vector3(x,0,z).applyMatrix4(m);
  const at=z=>pos(-.035,z).applyMatrix4(frame(h8));
  data.doors.push({id:'h8-lift-'+i,label:'8호관 '+lift[3]+' 승강기',floor:'inside8f1',interiorOnly:true,
   leaves:[0,1].map(j=>{
    const edge=at(j?.49:-.49),end=at(0);
    return {node:'Door_h8_lift_'+i+'_'+j,hinge:edge.toArray(),end:end.toArray(),top:1.39,slide:edge.sub(end).toArray()};
   })});
  const a=pos(-.53,-.24),b=pos(1.31,.24);
  cars.push([Math.min(a.x,b.x),Math.max(a.x,b.x),Math.min(a.z,b.z),Math.max(a.z,b.z),true]);
 }
 data.doors.push({id:'h8-stair-hall',label:'8호관 강당 계단 옆 유리문',floor:'inside8f1',interiorOnly:true,
  leaves:[0,1].map(j=>({node:'Door_h8_stair_'+j,hinge:point(3.78,j?-30.55:-32.27),
   end:point(3.78,-31.41),angle:(j?-1:1)*Math.PI/2,top:1.44}))});
 for(const [i,[x,z,a,w,label]] of hall8Doors.entries()){
  const dx=Math.cos(a)*w/2,dz=-Math.sin(a)*w/2;
  data.doors.push({id:'h8-return-'+i,label:'8호관 '+label,floor:'inside8f1',interiorOnly:true,
   leaves:[{node:'Door_h8_return_'+i,hinge:point(x-dx,z-dz),end:point(x+dx,z+dz),angle:Math.PI/2,top:1.36}]});
 }
 // Pad the old world-aligned raster by whole cells. Existing stair heights
 // and the registrations to the two outdoor landings stay unchanged.
 const f=data.worldNav.floors.inside8f1,[x0,z0,w,d,p]=f.gr;
 const rows=atob(f.grid),west=116,north=32,south=19,blank='\xff\xff';
 const empty=blank.repeat(w+west);
 let raw=empty.repeat(north);
 for(let j=0;j<d;j++)raw+=blank.repeat(west)+rows.slice(2*j*w,2*(j+1)*w);
 f.gr=[x0-west*p,z0-north*p,w+west,d+north+south,p];
 f.grid=btoa(raw+empty.repeat(south));
 grid(data,'inside8f1',h8,[
  [4.38,13.75,-1.15,5.42],[4.6,8.23,-2.8,-.54,true],[5.91,7.94,-1.84,4.81,true],
  [8.18,10,-.95,-.12],[7.88,9.26,1.96,2.78,true],[8.74,9.25,.27,4.81,true],
  [9.13,10.37,.22,.65,true],[9.13,10.35,4.1,4.83,true],
  [-.01,3.38,-36.32,-29.2,true],[-4,.15,-36.6,-33.5],[-.28,.38,-32.1,-31.22],[-.08,3.6,-36.77,-35.75],
  [3.41,3.98,-36.63,-29.13],[2.92,3.78,-35.05,-33.28],[3.27,4.84,-31.94,-30.88,true],
  [-9.05,-4.48,-36.27,hall8Side-.39,true],[-8.04,.72,-36.28,-34.42,true],[-9.63,-8.17,-36.77,-35.77],
  [-3.56,-.68,-41,-35.77,true],[-1.29,-.14,-41.12,-36.75],
  [-3.97,.07,-30.62,-29.18],[-4.76,-3.74,-32.59,-31.04,true],
  [-36,-8.99,-36.28,-34.42,true],[-27.73,-17.43,-36.59,-35.81],
  // Refit the three recesses, posts and cross aisle in the same frame.
  [-9.05,-3.48,hall8Side-.38,-9.46],
  [-3.48,-1.82,-29.01,-10,true],[-5.47,-3.42,-22.98,-11.05,true],
  ...hall8Posts.map(z=>[-4.98,-3.48,z-.56,z+.56]),
  [-6.29,-5.12,-14.91,-13.44],
  [-9.05,-1.82,-29.01,hall8Side-.38,true],
  [-36.01,-8.91,hall8Glass+.45,hall8Side-.46,true],[-31.96,-10.03,hall8Glass+.21,hall8Glass+1.05],
  [-17.34,-4.48,-37.76,-37.04,true],[-14.84,-14.04,-38.21,-36.72],[-9.84,-9.01,-38.21,-36.72],
  ...hall8Doors.slice(0,3).map(([x])=>[x-.218,x+.218,-37.32,-36.12,true]),
  [-9.97,-8.95,-32.76,-32.32,true],[-36,-9.89,-33.63,hall8Glass-.48,true],
  [4.83,5.69,-29.72,-25.13,true],[5.73,6.05,-9.7,-7.25,true],
  ...cars
 ]);
}

// V07 00:54–01:12. Leave the single stainless opening at each end.
// The smaller doors on the same wall are raised utility cupboards.
function hall6(model){
 const {cut,box,group,node}=room(model,'6h-1f',h6);
 for(const [x,z,side] of [[-13.9,-2.67,1],[-66.59,-2.43,-1]]){
  const panel=(key,u,v,w,y,Y)=>box(key,x+side*(u+v)/2-(v-u)/2,x+side*(u+v)/2+(v-u)/2,z-w,z+w,y,Y);
  cut('geometry_82_4',[x-.22,x+.22,0,2.44,z-.71,z+.71]);
  panel('geometry_89_5',-.14,.006,.7,0,2.42);
  panel('geometry_184_4',.006,.036,.55,.25,2.12);
  panel('geometry_185_4',.036,.048,.52,.29,2.09);
  panel('geometry_184_4',.048,.052,.009,.29,2.09);
 }
 // V07 30–40s. Split the two glazed pairs out of the static batches, including
 // their lettering, pulls and meeting stiles. Leave the sidelights in place.
 const glass=windowGlass(node('geometry_86_4'));
 const centres=[-49.3,-44.6];
 splitLeaves(node,group,h6,['72_5','82_4','86_4','94_5','95_5'],centres.flatMap((_,i)=>[0,1].map(j=>'Door_h6_corridor_'+i+'_'+j)),(key,p)=>{
  const i=centres.findIndex(x=>Math.abs(p.x-x)<(key==='82_4'?.16:.898));
  if(i>=0&&Math.abs(p.z-1.4)<.055&&p.y>0&&p.y<2.178)return 2*i+Number(key!=='95_5'&&p.x>centres[i]);
 });
 for(const leaf of group.children)if(leaf.name.startsWith('Door_h6_corridor_')){
  for(const m of leaf.children)if(m.material===node('geometry_86_4').material)m.material=glass;
 }
 // The fixed window between the pairs is set in the maple wall at sill height.
 cut('geometry_86_4',[-48.405,-45.495,.88,2.2,1.36,1.44]);
 box(glass,-48.36,-45.54,1.39,1.41,.89,2.18);
 for(const [y,Y] of [[.105,.89],[2.18,2.82]])box('geometry_88_4',-48.36,-45.54,1.325,1.34,y,Y);
 for(const y of [.89,2.14])box('geometry_82_4',-48.36,-45.54,1.31,1.46,y,y+.04);
 // V07 57–69s. Keep the inner glazed vestibule and its own door bank.
 // Only the old, wider exterior opening overlaps the court doors.
 for(const key of ['82_4','84_4','85_4','86_4','92_5'])cut('geometry_'+key,
  [-77.07,-72.54,.003,3.5,8.75,9.16]);
 const ext=model.getObjectByName('DMU_EXTERIOR');
 for(const c of ['108_132_144','192_180_168','72_72_72','168_180_180']){
  cut(ext.getObjectByName('exterior_'+c+'@1'),[-77.07,-72.54,.008,3.49,8.7,9.27]);
 }
 // Original photograph of the court: four leaves, narrow lights and a recessed
 // surround. Tie each jamb into the slab.
 for(const x of [-77.03,-76.72,-74.92,-73.12,-72.54])box('geometry_82_4',x-.027,x+.027,8.98,9.115,0,2.31);
 for(const x of [-77.12,-72.48])box('geometry_84_4',x-.06,x+.06,8.76,10.47,0,3.52);
 box('geometry_82_4',-77.16,-72.42,8.78,10.49,3.52,3.59);
}
function hall6Walk(data){
 const nav=data.worldNav;
 for(const [i,cx] of [-49.3,-44.6].entries()){
  const point=(x,z=1.4)=>new Vector3(cx+x,0,z).applyMatrix4(frame(h6)).toArray();
  const bank={id:'h6-corridor-'+i,label:'6호관 복도 유리문 '+(i+1),floor:'6h-1f',interiorOnly:true,
   outside:point(0,.6),inside:point(0,2.2),leaves:[0,1].map(j=>({node:'Door_h6_corridor_'+i+'_'+j,
    hinge:point(j ? .9 : -.9),end:point(0),top:14.91,angle:(j?1:-1)*Math.PI/2}))};
  data.doors.push(bank);nav.portals.push({...makePortal(bank),standOutside:bank.outside,standInside:bank.inside});
 }
 grid(data,'6h-1f',h6,[[-76.38,-73.44,7.24,8.69,true]]);
 const right=data.doors.find(d=>d.id==='h6-court');
 for(const [i,cx] of [-74.02,-75.82].entries()){
  const point=(u,d,y=0)=>new Vector3(cx+u,y,9.03+d).applyMatrix4(frame(h6)).toArray();
  const bank=i?{id:'h6-court-left',label:'6호관 운동장 쪽 왼쪽 문',floor:right.floor}:right;
  bank.outside=point(0,1.53,.03);bank.inside=point(0,-1.43);
  bank.leaves=right.leaves.map((l,j)=>({node:(i?'H6_rear_closed_reference_':'')+l.node,
   hinge:point(j ? .9 : -.9,0),end:point(0,0),top:15.03,angle:(j?1:-1)*(i?-1:1)*Math.PI/2}));
  const p=makePortal(bank);p.standOutside=point(0,2.3,.03);
  if(i){data.doors.push(bank);nav.portals.push(p);}
  else Object.assign(nav.portals.find(q=>q.id===bank.id),p,{standInside:bank.inside});
 }
}

const lib=[0,13.03754,0],lawnZ=-27.91217,lawnX=[16.87,19.81],leafWidth=.94;
const lawnDoor=(i,j)=>'Door_lawn_'+i+'_'+j;
const libraryLinkX=36.83,libraryLinkZ=-18.593,libraryDoor=i=>'Door_lib4_hall_'+i;
function library(model){
 const {box,group,part,cut,node,remove}=room(model,'lib-4f',lib);
 // V28 00:50. Both exports contributed the same fixed pair at different
 // elevations. Keep the Hall 1 leaves, with their handles on the same pivot.
 const hall=model.getObjectByName('DMU_FLOOR_1h-4f'),rise=hq4[1]-lib[1];
 remove('geometry_8_11','geometry_9_11','geometry_10_10','geometry_11_10');
 for(const i of [0,1]){
  const pane=hall.getObjectByName('geometry_'+(26+i*2)+'_1');
  const metal=hall.getObjectByName('geometry_'+(27+i*2)+'_1');
  const leaf=new Group();leaf.name=libraryDoor(i);
  pane.parent.add(leaf);leaf.add(pane,metal);
 }
 // Lift the library lintel clear of the swing. Fit the registered floor
 // difference into the gap between the readers and the sill.
 for(const k of ['geometry_28_11','geometry_31_10'])
  cut(k,[36.74,36.93,2.17,2.18+rise,-19.694,-17.492]);
 part(['geometry_110_7','geometry_111_7','geometry_112_7'],shift(0,rise,0));
 for(let i=1;i<=2;i++)
  box('geometry_27_10',libraryLinkX-.31*i,libraryLinkX-.31*(i-1),-19.69,-17.496,0,rise*(3-i)/3);
 // One U-shaped counter at both gates, with the open side rotated at HQ.
 const desk=['geometry_123_6','geometry_124_5'];
 cut('geometry_113_5',[34.9,35.94,-.03,1.05,-17.57,-15.94],[20.48,21.94,-.03,1.05,-22.67,-20.7]);
 remove('geometry_133_7','geometry_134_7','geometry_135_7');
 part(desk,turn(35.42,-16.75,0,21.22,-21.6),true);
 part(desk,turn(35.42,-16.75,-Math.PI/2,35.4,-16.71));
 for(const [x,z,w,d] of [[21.22,-21.6,.45,.74],[35.4,-16.71,.74,.45]])
  for(const u of [x-w,x+w])for(const v of [z-d,z+d])box('geometry_113_5',u-.028,u+.028,v-.028,v+.028,0,.95);

 // Two full pairs. The former exterior half-leaves and the indoor set
 // were on different planes, with one leaf of each pair still fixed.
 const glass=node('geometry_0_11').material,metal=node('geometry_1_11').material;
 for(const i of [1,2])model.getObjectByName('Door_v35_lib4_plaza_'+i+'_E').removeFromParent();
 remove(...series(0,7).map(i=>'geometry_'+i+'_11'));
 const ext=model.getObjectByName('DMU_EXTERIOR');
 for(const c of ['84_108_108','72_84_84','168_180_180'])cut(ext.getObjectByName('exterior_'+c+'@1'),[15.52,21.16,.003,2.96,-28.12,-27.56]);
 for(const k of ['31_10','34_9','28_11','33_9'])cut('geometry_'+k,[15.52,21.16,.003,2.96,-28.12,-27.56]);
 const panel=(m,l,r,b,t,d=.035)=>box(m,l,r,lawnZ-d,lawnZ+d,b,t);
 for(const [a,b] of [[15.52,15.93],[17.81,18.34],[18.34,18.87],[20.75,21.16]]){
  panel(glass,a,b,.075,2.24,.012);panel(metal,a,b,0,.075);
  for(const x of [a+.025,b-.025])panel(metal,x-.025,x+.025,0,2.24);
 }
 for(const [i,x] of lawnX.entries()){
  for(const j of [0,1]){
   const pivot=new Group();pivot.name=lawnDoor(i,j);group.add(pivot);
   const a=x+(j?0:-leafWidth)+.004,b=a+leafWidth-.008,h=j?a+.095:b-.095;
   pivot.add(panel(glass,a+.055,b-.055,.14,2.17,.012),
    panel(metal,a,b,.017,.14),panel(metal,a,b,2.17,2.24),
    panel(metal,a,a+.055,.14,2.17),panel(metal,b-.055,b,.14,2.17));
   for(const sign of [-1,1])pivot.add(box(metal,h-.014,h+.014,lawnZ+sign*.083-.015,lawnZ+sign*.083+.015,.69,1.47));
   for(const y of [.74,1.42])pivot.add(panel(metal,h-.014,h+.014,y,y+.027,.085));
  }
 }
 panel(metal,15.52,21.16,2.24,2.32,.053);panel(glass,15.52,21.16,2.32,2.9,.014);
 for(const x of [15.55,15.9,17.84,18.34,18.84,20.78,21.13])panel(metal,x-.024,x+.024,2.32,2.9);
 panel(metal,15.52,21.16,2.9,2.96);
}
function libraryLinkWalk(data){
 const step=(hq4[1]-lib[1])/3;
 const link={id:'lib4-hall',label:'도서관 4층 · 1호관 연결문',floor:'lib-4f',fromFloor:'1h-4f',interiorOnly:true,
  outside:[37.16,hq4[1],libraryLinkZ],inside:[36.53,hq4[1]-step,libraryLinkZ],
  leaves:[-17.496,-19.69].map((z,i)=>({node:libraryDoor(i),hinge:[libraryLinkX,hq4[1],z],
   end:[libraryLinkX,hq4[1],libraryLinkZ],top:hq4[1]+2.18,angle:(i?1:-1)*Math.PI/2}))};
 data.doors.push(link);
 data.worldNav.portals.push({...makePortal(link),reviewRiserAt:0});
 grid(data,'lib-4f',lib,[[36.22,36.51,-18.81,-18.37,()=>step]]);
}
function libraryWalk(data){
 grid(data,'lib-4f',lib,cafeWalk);
 // V15/V30. Keep both passages between the end piers and the search desk.
 grid(data,'lib-4f',lib,[
  [14.95,16.33,-9.08,-1.99,true],
  [14.95,16.3,-10.70,-9.02],[16.26,17.09,-10.73,-10.18],
  [14.95,16.3,-7.03,-3.97],[14.95,16.3,-1.99,-.78],
  // Four 24 cm rows between shelf 01 and the stair-side lamp bench.
  [18.36,26.26,-9.39,-8.57,true],
  // Single 24 cm grid row between the tucked chairs and the shelving.
  [18.36,25.54,-2.23,-2.05,true]
 ]);
 grid(data,'lib-4f',lib,[
  [34.42,36.32,-17.55,-15.59,true],[34.36,36.44,-17.46,-15.96],
  [20.15,21.69,-22.54,-20.4,true],[20.46,21.83,-22.63,-20.56],
  [15.49,21.27,-28.35,-27.61]
 ]);
 for(const [i,x] of lawnX.entries()){
  const id='lib4-plaza-'+(i+1)+'_registered_half',y=lib[1];
  const bank={id,floor:'lib-4f',outside:[x,y,-28.725],inside:[x,y,-27.125],
   leaves:[0,1].map(j=>({node:lawnDoor(i,j),hinge:[x+(j?1:-1)*leafWidth,y,lawnZ],
    end:[x,y,lawnZ],top:y+2.24,angle:(j?-1:1)*Math.PI/2}))};
  data.doors[data.doors.findIndex(d=>d.id===id)]=bank;
  Object.assign(data.worldNav.portals.find(p=>p.id===id),makePortal(bank),{standOutside:[x,y,-29.53],standInside:bank.inside});
 }
}

// Both rows sit either side of the same structural pier. V28 00:27–00:38,
// with the outward view through the inner doors as the reverse angle.
const stepLeft=49.8;
function plazaEdge(model){
 // The old planter and top riser occupied the same bay. Keep the far edge
 // of the planter and run the treads and nosings past the left jamb.
 const ext=model.getObjectByName('DMU_EXTERIOR'),v=new Vector3();
 for(const [tags,change] of [
  [['180_156_144','192_168_156','120_144_96','72_96_48'],p=>{
   if(p.x>=48.42&&p.x<51.76&&p.y>12.92&&p.y<14.08&&p.z>=-31.22&&p.z< -30.49)
    p.x=48.42+(p.x-48.42)*(stepLeft-48.42)/3.34;
  }],
  [['192_156_144','168_132_120','204_156_60'],p=>{
   if(Math.abs(p.x-51.76)<.006&&p.z>=-31.14&&p.z< -30.1&&p.y>=12.91&&p.y<13.54)p.x=stepLeft;
  }],
  // The canopy formerly ended behind the outer doors.
  [['72_84_84','108_132_144','84_84_96','168_180_180'],p=>{
   if(p.x>48.85&&p.x<60.94&&p.z< -27.88&&p.z> -30.1&&p.y>16.84&&p.y<18.04)
    p.z=-27.88+2.07*(p.z+27.88);
  }]
 ]){
  for(const tag of tags){
   const o=ext.getObjectByName('exterior_'+tag+'@1'),g=o.geometry,a=g.attributes.position,inv=o.matrixWorld.clone().invert();
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
    const {x,z}=v;change(v);if(v.x===x&&v.z===z)continue;
    v.applyMatrix4(inv);a.setXYZ(i,Math.round(v.x),Math.round(v.y),Math.round(v.z));
   }
   g.computeBoundingBox();g.computeBoundingSphere();
  }
 }
}
const hq4=[0,13.5151,0],plazaX=[51.16,54.73,57.9],plazaOld=[50.33,54.33,58.63];
// The floor batches share translations but contain unrelated signs and
// furniture. Move only the vertices belonging to the specified assembly.
function shiftRun(o,dx,inside){
 const g=o.geometry.clone(),a=g.attributes.position,v=new Vector3();
 for(let i=0;i<a.count;i++){
  v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
  if(inside(v))a.setX(i,a.getX(i)+dx);
 }
 g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;
}
function plaza(model){
 plazaEdge(model);
 const {part,box,cut,node,remove}=room(model,'1h-4f',hq4);
 for(const [row,z] of [['outer',-30.45],['inner',-27.8]]){
  for(const key of ['geometry_40_1','geometry_44_1'])cut(key,[47.94,60.93,.001,3.04,z-.119,z+.119]);
  const pane=(l,r)=>{
   box('geometry_44_1',l,r,z-.014,z+.014,.08,2.2);
   box('geometry_40_1',l,r,z-.05,z+.05,0,.08);
   for(const x of [l+.03,r-.03])box('geometry_40_1',x-.03,x+.03,z-.05,z+.05,0,2.23);
  };
  let left=47.94;
  for(const [i,x] of plazaX.entries()){
   for(const side of ['A','B']){
    const leaf=model.getObjectByName('Door_v40_hq4_'+row+'_'+(i+1)+'_'+side);
    leaf.position.x+=x-plazaOld[i];leaf.updateMatrix();
   }
   const right=x-1.097;
   if(i===0)pane(left,(left+right)/2);
   pane(i===0?(left+right)/2:left,right);
   left=x+1.097;
  }
  pane(left,60.93);
  box('geometry_40_1',47.94,60.93,z-.052,z+.052,2.18,2.25);
  box('geometry_44_1',47.94,60.93,z-.014,z+.014,2.25,2.97);
  for(const x of plazaX)for(const u of [x-1.13,x+1.13])box('geometry_40_1',u-.028,u+.028,z-.051,z+.051,2.25,2.99);
  box('geometry_40_1',47.94,60.93,z-.05,z+.05,2.97,3.04);
  // Old solid lintels would still show behind the newly aligned transoms.
  for(const key of ['geometry_42_1','v42-hall1-plaza-outside-geometry_42_1']){
   for(const x of plazaOld)cut(key,[x-1.11,x+1.11,2.18,3.04,z-.09,z+.09]);
  }
 }
 // Viewed from the plaza, screen right is decreasing campus X.
 // The stone pier is between the middle and right pairs in the photo.
 for(const prefix of ['','v42-hall1-plaza-outside-'])for(const k of ['42_1','43_1']){
  shiftRun(node(prefix+'geometry_'+k),-3.39,p=>p.x>55.84&&p.x<56.82&&p.z> -30.85&&p.z< -30.05);
 }
 // The survey ceiling was a single downward-facing plane. Close the roof
 // and the return over the outer heads below the real canopy.
 box('geometry_40_1',47.94,60.93,-30.5,-27.77,3.052,3.14);
 box('geometry_40_1',47.94,60.93,-30.5,-30.38,3.04,3.16);
 // Move the lettering as a unit off the last rib and away from the door.
 // Only the two runs on this wall belong to the sign in these shared meshes.
 for(const key of ['geometry_30_1','geometry_31_1','geometry_129_1']){
  shiftRun(node(key),-2.43,v=>v.x>54.66&&v.x<56.36&&v.z< -16.8&&v.z> -16.92&&v.y>14.89&&v.y<15.33);
 }
 // This frame was laid over the sign. Align it with the real glass leaf,
 // and expose the original glazing behind the opaque placeholder opposite.
 part(['geometry_207_1','geometry_208_1','geometry_209_1'],shift(1.55,0,.12));
 remove('geometry_140_1','geometry_141_1','geometry_142_1');
 cut('geometry_134_1',[58.87,61.98,.09,2.66,-16.88,-16.73]);
 for(const x of [58.86,59.93,61.01,62.03])box('geometry_134_1',x-.027,x+.027,-16.81,-16.68,.04,2.71);
 box('geometry_134_1',58.83,62.05,-16.81,-16.68,2.18,2.24);
 cut(model.getObjectByName('1호관 홀 임시 외피 · 외부 보기 유지'),[43.66,62.52,0,3.05,-19.26,-19.1]);
}
function plazaWalk(data){
 grid(data,'1h-4f',hq4,[[55.52,57.1,-30.11,-29.81,true],[52.21,53.67,-30.56,-29.82]]);
 for(const v of data.base.v)if(v[0]===5176&&v[1]>=1292&&v[1]<=1352&&v[2]>=-3112&&v[2]<=-3013)v[0]=Math.round(stepLeft*100);
 for(const d of data.doors){
  const match=/^hq4-plaza-(\d)(-vestibule)?$/.exec(d.id);if(!match)continue;
  const i=Number(match[1])-1,x=plazaX[i];
  for(const l of d.leaves){
   l.hinge[0]+=x-plazaOld[i];l.end[0]+=x-plazaOld[i];
   if(match[2])l.angle*=-1;
  }
  d.inside[0]=d.outside[0]=x;
  const p=data.worldNav.portals.find(p=>p.id===d.id);
  if(p){Object.assign(p,makePortal(d));if(p.standOutside)p.standOutside[0]=x;}
 }
}

// Only the separate structure.glb preview uses the old shared entry.
const ground=[0,.03,0],sharedThreshold=37.55,delta=sharedThreshold-43.63;
function groundHall(model,sharedEntry){
 const h=room(model,'1h-1f',ground),l=room(model,'lib-1f',ground);
 h.box('overhead_11',43.62,53.5,-19.18,-7.04,5.39,5.49);
 const threshold=sharedEntry?sharedThreshold:43.63;
 for(const [i,z] of [-12.16,-14.36].entries()){
  const keys=(i?[3,4,5,6]:[0,1,2]).map(j=>'geometry_'+j+'_10');
  l.part(keys,turn(43.63,z,(i?-1:1)*Math.PI/2,threshold,z));
  const pivot=new Group();pivot.name='Door_ground_library_'+i;l.group.add(pivot);pivot.add(...keys.map(l.node));
 }
 if(!sharedEntry)return;
 // Retain the black surround to the north, with one continuous floor
 // from the street bays to the ground-floor hall instead of a second jamb.
 const open=[43.43,43.83,.001,3.04,-16.16,-10.91];
 for(const k of [14,19,21,206,207,208])h.cut(k,open);
 for(const k of ['94_7','98_7','99_6'])l.cut('geometry_'+k,open);
 const wall='geometry_99_6',metal='geometry_94_7';
 l.box(wall,threshold-.09,threshold+.09,-16.24,-14.36,0,3.03);
 l.box(wall,threshold-.09,threshold+.09,-12.16,-10.98,0,3.03);
 l.box(wall,threshold-.09,threshold+.09,-14.36,-12.16,2.19,3.03);
 for(const z of [-14.4,-12.12])l.box(metal,threshold-.1,threshold+.1,z-.04,z+.04,0,2.22);
 l.box(metal,threshold-.1,threshold+.1,-14.42,-12.1,2.19,2.24);
 l.part(series(208,217).map(k=>'geometry_'+k+(k===214?'_5':'_6')),shift(delta+.32,0,0));
 l.part(['geometry_225_6','geometry_226_6'],shift(delta+.71,0,-3.24));
 // Only the east bank of turnstiles shares the new door axis.
 for(const key of ['205_6','206_6','207_6']){
  shiftRun(l.node('geometry_'+key),delta,v=>v.x>41.28&&v.z< -11.7);
 }
}
function groundHallWalk(data,sharedEntry){
 const nav=data.worldNav,p=nav.portals.find(p=>p.id==='hq-library-ground-link');
 const threshold=sharedEntry?sharedThreshold:43.63;
 data.doors.push({id:'lib1-hall',label:'도서관 1층 · 1호관 연결문',floor:'lib-1f',interiorOnly:true,
  leaves:[-12.16,-14.36].map((z,i)=>({node:'Door_ground_library_'+i,hinge:[threshold,.03,z],
   end:[threshold,.03,-13.26],top:2.22,angle:(i?1:-1)*Math.PI/2}))});
 if(!sharedEntry)return;
 // This is the seam of the two floor grids, no longer the doorway.
 Object.assign(p,{z:-13.53,half:2.28,outside:[44.23,.03,-13.53],inside:[43.03,.03,-13.53]});
 for(const b of nav.floors['lib-1f'].walkBlocks)if(b.id.startsWith('h1-desk-')){
  b.bounds[0]+=delta+.71;b.bounds[2]+=delta+.71;
  b.bounds[1]-=3.24;b.bounds[3]-=3.24;
 }
 grid(data,'1h-1f',ground,[[43.62,44.96,-15.84,-11.27,true]]);
 grid(data,'lib-1f',ground,[
  [34.42,43.59,-15.52,-11.29,true],[37.22,37.89,-16.25,-14.06],[37.22,37.89,-12.46,-10.92],[36.62,43.56,-11.23,-9.49],
  [34.4,35.38,-14.13,-13.61],[34.4,35.38,-12.91,-12.39],
  ...[-14.52,-13.68,-12.84,-12].map(z=>[35.02,36.68,z-.29,z+.29])
 ]);
}
