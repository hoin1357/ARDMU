import {BoxGeometry,Group,Matrix4,Mesh,Vector3} from 'three';
import {makePortal} from './walk-world.js';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';

// Survey coordinates in metres. Local +x runs along the entrance, +z out.
// Door jambs and existing stairs set the scale. Blind corners are estimates.
const h8=[-104.8,-.75,-39.7,13],h6=[-69.623,12.73,-104.911,12.787];
const shift=(x,y,z)=>new Matrix4().makeTranslation(x,y,z);
const turn=(x,z,a,u=x,v=z)=>shift(u,0,v).multiply(new Matrix4().makeRotationY(a)).multiply(shift(-x,0,-z));
const series=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const frame=([x,y,z,a=0])=>shift(x,y,z).multiply(new Matrix4().makeRotationY(-a*Math.PI/180));
function room(model,id,origin){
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
function grid(data,id,origin,rects){
 const f=data.worldNav.floors[id],a=atob(f.grid),bytes=Uint8Array.from(a,c=>c.charCodeAt(0));
 const h=new DataView(bytes.buffer),[x,z,w,d,p]=f.gr,m=frame(origin).invert(),v=new Vector3();
 for(let j=0;j<d;j++)for(let i=0;i<w;i++){
  v.set(x+i*p,0,z+j*p).applyMatrix4(m);
  for(const [x0,x1,z0,z1,open] of rects){
   if(v.x<x0||v.x>x1||v.z<z0||v.z>z1)continue;
   h.setUint16((j*w+i)*2,open?Math.round((origin[1]-f.base+25)*100):65535,true);
  }
 }
 let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
 f.grid=btoa(s);
}

// Preserve the original glass, frames and lettering when the export has
// combined fixed walls and movable doors into the same material batches.
function splitLeaves(node,group,origin,keys,names,select){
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
// Lift openings in the local ground floor frame. The two approaches
// around the auditorium stair are perpendicular in V12 02:17–02:26.
const lifts=[
 [6.38,.86,Math.PI,'서브웨이 맞은편'],[-3.94,-39.24,Math.PI,'강당 쪽 창가'],
 [-5.61,-36.67,Math.PI/2,'강당 쪽 계단'],[-6.59,-27.68,Math.PI,'강당 쪽 복도']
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
 // V09 0–8 s. Turn right past the stairs: the noticeboard continues
 // to the car on the right, the hydrant and offset WC screens are left.
 cut(model.getObjectByName('H8_1F_preserved_exterior_infill'),[4.5,10.98,.002,3.22,-1.03,1.95]);
 const exterior=model.getObjectByName('DMU_EXTERIOR');
 for(const tag of ['168_168_156','204_192_180'])
  cut(exterior.getObjectByName('exterior_'+tag+'@1'),[4.59,6.5,.002,2.8,-.12,1.86]);
 cut(stone,[8.24,8.99,-.05,3.24,1.86,2.01]);
 cut('geometry_152_5',[8.54,10.97,-.02,3.3,-1.2,1.87]);
 cut('geometry_366_1',[4.48,8.4,-.05,3.25,.05,2.05]);
 cut('geometry_371_1',[9.2,11,-.01,2.77,-1.12,.62]);
 remove('geometry_381_1','geometry_412_1',853,'geometry_379_1',380,...keys(407,408));
 part(keys(403,406),turn(10.68,-.67,-Math.PI/2,8.56,-.66));
 part(['geometry_158_5','geometry_225_5','geometry_226_5','geometry_227_5'],turn(8.67,.6,Math.PI/2,8.37,-1.4));
 part(['geometry_157_4','geometry_302_3'],turn(8.72,1.12,Math.PI,10.75,1.3));
 box(floor,4.43,10.85,-1.16,1.9,-.09,.002);
 box(white,4.42,10.99,-1.16,2,2.76,2.88);
 box(white,4.42,4.55,.03,1.99,0,3.17);
 box(white,4.42,10.98,1.87,2,0,3.17);
 box(white,4.43,6.32,-.26,-.13);
 box(white,6.26,6.39,-1.6,.34,0,2.76);
 box(white,6.26,6.39,1.38,1.9,0,2.76);
 box('geometry_899',6.39,6.411,-1.55,-.19,1.02,2.04);
 box('geometry_404_1',6.411,6.42,-1.52,-.22,1.05,2.01);
 box(white,8.55,10.91,-1.16,-1.03);
 box(white,8.55,8.7,-1.15,-.2);
 box(white,8.54,10.32,.77,.9);
 box(white,10.83,10.98,-1.14,1.92);
 box(white,9.37,9.49,.89,1.16);
 box('geometry_899',10.81,10.83,-.83,.41,.005,2.18);
 box(metal,10.79,10.81,-.8,.38,.02,2.14);
 for(const z of [-.27,.83]){
  box(dark,8.525,8.55,z-.097,z+.097,1.36,1.55);
  for(const c of [z-.036,z+.036]){
   box(white,8.52,8.525,c-.013,c+.013,1.494,1.52);
   box(white,8.52,8.525,c-.022,c+.022,1.43,1.486);
   for(const u of [c-.012,c+.012])box(white,8.52,8.525,u-.007,u+.007,1.39,1.432);
  }
  box(tactile,7.91,8.2,z+.25,z+.78,.003,.019);
 }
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
 // V12 02:16–02:29. The path passes behind the planter, with a
 // separate window bay beyond the cross passage and chairs on its right.
 cut(stone,[-4.12,-3.92,-.05,3.05,-33.75,-29.17],[-.14,.15,-.01,3.05,-36.64,-33.87]);
 box(floor,-9.42,-3.95,-36.76,-26.15,-.09,.003);
 box(floor,-4.05,.01,-40.64,-33.79,-.09,.003);
 box(white,-9.51,.02,-40.66,-33.8,3.02,3.15);
 box(white,-.13,.1,-34.09,-33.73,0,3.03);
 box(white,-.13,.04,-40.65,-36.64);
 box(white,-9.51,-9.39,-36.77,-26.07);
 box(white,-9.51,-6.13,-36.8,-36.64);
 box(white,-5.09,-3.94,-36.8,-36.64);
 box(white,-9.51,-3.94,-36.8,-36.64,2.15,3.04);
 box(white,-6.64,-6.5,-38.55,-36.77);
 box(white,-6.64,-4.02,-38.58,-38.46);
 box(white,-4.07,-3.94,-38.72,-36.7);
 box(white,-4.07,-3.94,-40.68,-39.76);
 box(white,-4.07,-3.94,-39.76,-38.72,2.15,3.05);
 box('geometry_168_5',-4.05,-.11,-40.64,-40.6,.09,2.78);
 for(const x of [-4.05,-2.75,-1.45,-.15])box(metal,x-.03,x+.03,-40.68,-40.55,0,2.82);
 for(const y of [0,1.04,2.74])box(metal,-4.05,-.11,-40.68,-40.55,y,y+.09);
 box(white,-4.05,-.11,-40.68,-40.55,2.83,3.04);
 part([868,869,870,874,875,876,880,882,883,886,887],turn(0,-32.18,Math.PI,-.16,-39.29),true);
 part(keys(403,406),turn(10.68,-.67,0,-4.42,-36.65),true);
 box('geometry_899',-3.94,-3.91,-38.23,-37.19,.28,2.13);
 box(metal,-3.91,-3.89,-38.2,-37.22,.31,2.1);
 // The glazed long wing runs back towards the stores. The branch on
 // the opposite side opens alongside the stair, behind the white core.
 box(white,-9.41,-6.61,-30.77,-28.2);
 box(white,-9.41,-6.61,-27.16,-26.12);
 box(white,-9.41,-6.61,-28.2,-27.16,2.15,3.05);
 box(white,-8.54,-8.41,-28.2,-27.16);
 box(white,-6.75,-6.61,-26.14,-9.52);
 box(floor,-6.74,-3.99,-26.17,-9.56,-.09,.003);
 box(white,-6.74,-3.97,-26.14,-9.52,3.02,3.15);
 box(white,-6.7,-4.01,-9.66,-9.54);
 box(white,-9.5,-3.93,-33.87,-26.1,3.02,3.15);
 box(white,-4.13,-3.96,-33.76,-29.12,2.76,3.05);
 box(white,-4.16,-3.94,-33.82,-33.61,0,2.82);
 box(metal,-4.17,-4.13,-33.83,-33.6,.01,2.79);
 box('geometry_168_5',-3.94,-.13,-33.82,-33.78,.06,2.67);
 for(let j=0;j<5;j++)box(metal,-3.98+j*.95,-3.92+j*.95,-33.84,-33.76,0,2.77);
 for(const y of [0,2.15,2.67])box(metal,-3.98,-.13,-33.84,-33.76,y,y+.06);
 box(white,-3.98,-.13,-33.84,-33.76,2.73,3.06);
 box(white,-4.16,-3.94,-29.44,-29.13,0,2.82);
 box(white,-6.82,-6.49,-30.78,-30.64);
 box('geometry_168_5',-9.39,-9.36,-36.6,-30.79,.12,2.62);
 for(const z of [-35.25,-33.86,-32.47,-31.08])box(metal,-9.36,-9.32,z-.03,z+.03,.12,2.62);
 box(metal,-9.36,-9.32,-36.62,-30.79,1.1,1.16);
 box(metal,-6.56,-6.52,-30.32,-29.56,.18,2.12);
 box('geometry_899',-6.6,-6.55,-30.35,-29.45,.01,2.14);
 box(dark,-6.52,-6.51,-29.95,-29.93,.18,2.12);
 box(metal,-6.59,-6.55,-29.23,-28.78,.42,1.36);
 // Solid continuation of the corridor partition with a frosted upper bay.
 cut(stone,[-4.12,-3.9,.05,2.72,-29.07,-26.24]);
 box('geometry_168_5',-4.04,-4,-29.08,-26.22,.04,2.67);
 for(const z of [-29.09,-28.16,-27.23,-26.3])box(metal,-4.08,-3.97,z,z+.05,.04,2.72);
 box(metal,-4.08,-3.97,-29.08,-26.23,2.14,2.2);
 box('geometry_168_5',-4.12,-4.09,-26.23,-9.71,.06,2.68);
 for(let j=0;j<=14;j++)box(metal,-4.15,-4.08,-26.26+j*1.18,-26.21+j*1.18,0,2.72);
 for(const y of [0,2.14,2.67])box(metal,-4.15,-4.08,-26.23,-9.71,y,y+.06);
 box(white,-4.15,-3.97,-26.23,-9.62,2.72,3.04);
}

export function fitSurvey(model){
 hall8(model);
 hall6(model);
 library(model);
 plaza(model);
 groundHall(model);
 model.updateMatrixWorld(true);
}
export function fitSurveyWalk(data){
 data.route.starts.library.p[2]=4.08;
 hall6Walk(data);
 libraryWalk(data);
 plazaWalk(data);
 groundHallWalk(data);
 const point=(x,z)=>new Vector3(x,0,z).applyMatrix4(frame(h8)).toArray();
 for(const [i,[z,width]] of hall8Corridor.entries()){
  data.doors.push({id:'h8-corridor-'+i,label:'8호관 복도 유리문 '+(i+1),floor:'inside8f1',interiorOnly:true,
   leaves:[0,1].map(j=>({node:'Door_h8_corridor_'+i+'_'+j,hinge:point(5.26+(j?width:-width),z),
    end:point(5.26,z),angle:(j?-1:1)*Math.PI/2,top:1.36}))});
 }
 const cars=[];
 for(const [i,lift] of lifts.entries()){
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
 grid(data,'inside8f1',h8,[
  [4.4,13.75,-1.16,2],[5.78,8.31,-2.8,-1.13,true],[6.7,8.24,-1.94,1.64,true],
  [5.94,6.67,-1.83,-1.1],[7.63,8.99,-1.84,-.92],[8.12,8.79,-1.4,-.02],
  [8.02,10.47,.05,.54,true],[8.01,9.05,1.14,1.64,true],
  [-.01,3.38,-36.32,-29.2,true],[-4,.15,-36.6,-33.5],[-.28,.38,-32.1,-31.22],[-.08,3.6,-36.77,-35.75],
  [3.41,3.98,-36.63,-29.13],[2.92,3.78,-35.05,-33.28],[3.27,4.84,-31.94,-30.88,true],
  [-9.07,-4.35,-36.27,-31.14,true],[-9.07,.72,-36.28,-34.23,true],
  [-3.57,-.54,-40.23,-35.8,true],[-1.11,-.14,-40.12,-37.35],
  [-3.97,.07,-30.62,-29.18],[-9.39,-6.26,-31.12,-26],
  [-6.23,-4.42,-31.28,-10.02,true],[-4.22,-3.82,-33.97,-33.45],[-4.45,-3.78,-32.99,-30.56],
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
function library(model){
 const {box,group,part,cut,node,remove}=room(model,'lib-4f',lib);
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
function libraryWalk(data){
 grid(data,'lib-4f',lib,[
  [34.42,36.32,-17.55,-15.59,true],[34.36,36.44,-17.46,-15.96],
  [20.15,21.69,-22.54,-20.4,true],[20.46,21.83,-22.63,-20.56],
  [15.49,21.27,-28.35,-27.61]
 ]);
 for(const [i,x] of lawnX.entries()){
  const id='lib4-plaza-'+(i+1)+'_registered_half',y=lib[1];
  const bank={id,floor:'lib-4f',outside:[x,12.92,-28.725],inside:[x,y,-27.125],
   leaves:[0,1].map(j=>({node:lawnDoor(i,j),hinge:[x+(j?1:-1)*leafWidth,y,lawnZ],
    end:[x,y,lawnZ],top:y+2.24,angle:(j?-1:1)*Math.PI/2}))};
  data.doors[data.doors.findIndex(d=>d.id===id)]=bank;
  Object.assign(data.worldNav.portals.find(p=>p.id===id),makePortal(bank),{standOutside:[x,12.92,-29.53],standInside:bank.inside});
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

// V14 00:36–00:47. Coming through the library gates, the glass doors
// precede the street entrance on the right. The stair is ahead on the left.
const ground=[0,.03,0],threshold=37.55,delta=threshold-43.63;
function groundHall(model){
 const h=room(model,'1h-1f',ground),l=room(model,'lib-1f',ground);
 h.box('overhead_11',43.62,53.5,-19.18,-7.04,5.39,5.49);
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
 for(const [i,z] of [-12.16,-14.36].entries()){
  const keys=(i?[3,4,5,6]:[0,1,2]).map(j=>'geometry_'+j+'_10');
  l.part(keys,turn(43.63,z,(i?-1:1)*Math.PI/2,threshold,z));
  const pivot=new Group();pivot.name='Door_ground_library_'+i;l.group.add(pivot);pivot.add(...keys.map(l.node));
 }
 l.part(series(208,217).map(k=>'geometry_'+k+(k===214?'_5':'_6')),shift(delta+.32,0,0));
 l.part(['geometry_225_6','geometry_226_6'],shift(delta+.71,0,-3.24));
 // Only the east bank of turnstiles shares the new door axis.
 for(const key of ['205_6','206_6','207_6']){
  shiftRun(l.node('geometry_'+key),delta,v=>v.x>41.28&&v.z< -11.7);
 }
}
function groundHallWalk(data){
 const nav=data.worldNav,p=nav.portals.find(p=>p.id==='hq-library-ground-link');
 // This is the seam of the two floor grids, no longer the doorway.
 Object.assign(p,{z:-13.53,half:2.28,outside:[44.23,.03,-13.53],inside:[43.03,.03,-13.53]});
 for(const b of nav.floors['lib-1f'].walkBlocks)if(b.id.startsWith('h1-desk-')){
  b.bounds[0]+=delta+.71;b.bounds[2]+=delta+.71;
  b.bounds[1]-=3.24;b.bounds[3]-=3.24;
 }
 data.doors.push({id:'lib1-hall',label:'도서관 1층 · 1호관 연결문',floor:'lib-1f',interiorOnly:true,
  leaves:[-12.16,-14.36].map((z,i)=>({node:'Door_ground_library_'+i,hinge:[threshold,.03,z],
   end:[threshold,.03,-13.26],top:2.22,angle:(i?1:-1)*Math.PI/2}))});
 grid(data,'1h-1f',ground,[[43.62,44.96,-15.84,-11.27,true]]);
 grid(data,'lib-1f',ground,[
  [34.42,43.59,-15.52,-11.29,true],[37.22,37.89,-16.25,-14.06],[37.22,37.89,-12.46,-10.92],[36.62,43.56,-11.23,-9.49],
  [34.4,35.38,-14.13,-13.61],[34.4,35.38,-12.91,-12.39],
  ...[-14.52,-13.68,-12.84,-12].map(z=>[35.02,36.68,z-.29,z+.29])
 ]);
}
