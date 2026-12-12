import {Box3,BoxGeometry,BufferGeometry,Vector3,Mesh,MeshStandardMaterial} from 'three';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';
import {details} from './detail-kit-v58.mjs';
import {glaze} from './glass-v59.mjs';

const geometry=(floor,id)=>floor.getObjectByName('geometry_'+id);
function cut(mesh,cuts){
 if(!mesh||!cuts.length)return;
 // Keep the campus-wide shells out of the per-window clipping loop.
 const {geometry:g,matrixWorld}=mesh,attr=g.attributes.position,index=g.index?.array;
 const area=new Box3(),face=new Box3(),v=new Vector3();
 for(const [x,X,y,Y,z,Z] of cuts){
  area.expandByPoint(v.set(x,y,z));area.expandByPoint(v.set(X,Y,Z));
 }
 const near=[],rest=[];
 for(let i=0;i<(index?.length??attr.count);i+=3){
  face.makeEmpty();
  for(let j=i;j<i+3;j++)face.expandByPoint(v.fromBufferAttribute(attr,index?index[j]:j).applyMatrix4(matrixWorld));
  const target=area.intersectsBox(face)?near:rest;
  for(let j=i;j<i+3;j++)target.push(index?index[j]:j);
 }
 if(!near.length)return;
 const partial={attributes:g.attributes,index:{count:near.length,array:near}};
 const {geometry}=trimVolumes({geometry:partial,matrixWorld},cuts);
 if(!geometry)return;
 geometry.setIndex(rest.concat(Array.from(geometry.index.array)));
 mesh.geometry=geometry;
}
function shellCut(shell,ids,cuts){
 for(const id of ids){
  const name='exterior_'+id+'@1';
  cut(shell.getObjectByName(name),cuts);
  cut(shell.getObjectByName('v41 indoor visibility · '+name+' · 4h-1f'),cuts);
 }
}
function pane(group,x,X,y,Y,z,Z,alpha=.16){
 const mesh=new Mesh(new BoxGeometry(X-x,Y-y,Z-z),new MeshStandardMaterial());
 mesh.position.set((x+X)/2,(y+Y)/2,(z+Z)/2);
 mesh.name='Hall glazing';
 group.add(glaze(mesh,alpha));
}

// One exported mesh contains façade windows from many buildings and floors.
// Recover only the surveyed first-floor rectangles and keep the existing frames.
function firstFloorWindows(model,shell){
 const front=[],rear=[],east=[],west=[];
 const p=new Vector3(),bounds=new Box3();
 for(const name of ['exterior_108_132_144@1','v41 indoor visibility · exterior_108_132_144@1 · 4h-1f']){
  const mesh=shell.getObjectByName(name);
  if(!mesh)continue;
  const g=mesh.geometry,pos=g.attributes.position,index=g.index?.array;
  const keep=[],panes=[];
  for(let i=0;i<(index?.length??pos.count);i+=3){
   const face=index?[index[i],index[i+1],index[i+2]]:[i,i+1,i+2];
   bounds.makeEmpty();
   for(const j of face)bounds.expandByPoint(p.fromBufferAttribute(pos,j).applyMatrix4(mesh.matrixWorld));
   const {x,y,z}=bounds.min,{x:X,y:Y,z:Z}=bounds.max;
   let cuts;
   if(y>13.2&&Y<15&&Y-y>.3){
    if(X-x>1&&x>-41&&X<60&&z>-68.08&&Z<-68.05)cuts=front;
    if(X-x>1&&x>-34&&X<6&&z>-89.81&&Z<-89.78)cuts=rear;
    if(Z-z>.8&&z>-86&&Z<-29&&x>-46.36&&X<-46.06)cuts=east;
    if(Z-z>.8&&z>-83&&Z<-59&&x>-66.33&&X<-66.3)cuts=west;
   }
   if(!cuts){keep.push(...face);continue;}
   panes.push(...face);
   if(cuts===front&&Y-y>1)cuts.push([x,X,y,Y,-68.21,-67.66]);
   if(cuts===rear)cuts.push([x,X,y,Y,-89.82,-88.68]);
   if(cuts===east)cuts.push([-47.22,-46.04,y,Y,z,Z]);
   if(cuts===west)cuts.push([-67.04,-66.07,y,Y,z,Z]);
  }
  if(!panes.length)continue;
  const glass=mesh.clone();
  glass.name='Hall 3 and 4 ground floor windows';
  glass.geometry=new BufferGeometry();
  for(const [key,attr] of Object.entries(g.attributes))glass.geometry.setAttribute(key,attr);
  glass.geometry.setIndex(panes);
  g.setIndex(keep);
  mesh.parent.add(glaze(glass,.24));
 }
 const unique=cuts=>[...new Map(cuts.map(c=>[c.join(),c])).values()];
 const f=unique(front),r=unique(rear),e=unique(east),w=unique(west);
 const h3=model.getObjectByName('DMU_FLOOR_3h-1f'),h4=model.getObjectByName('DMU_FLOOR_4h-1f');
 shellCut(shell,['216_216_216','204_204_192','48_72_72'],f);
 cut(h3.getObjectByName('H3 두 실내 벽 · 원본 실내 시야'),f);
 shellCut(shell,['168_168_168','180_180_180','108_108_108','204_204_192'],[...r,[5.9,8.49,13.88,15.53,-89.3,-89.18]]);
 cut(geometry(h3,'33_1'),r);
 shellCut(shell,['168_168_168','180_180_180','108_108_108'],e);
 // The glazed lab and the office at the corridor end have their own interior panes.
 w.push([-66.4,-66.2,13.91,15.28,-40.6,-33.24]);
 shellCut(shell,['192_192_180','204_192_180','60_72_72'],[...e,...w]);
 cut(geometry(h4,'56_3'),[...e,...w]);
 cut(h4.getObjectByName('4h-1f rear registration fragment geometry_56_3'),w);
 shellCut(shell,['192_192_180','96_108_120'],[[-58.35,-55.45,13.62,15.3,-25.77,-25.63]]);
}

// P85 supplies the desk and chair proportions. Seating behind the other
// first-floor windows is an estimate, kept clear of doors and stair cores.
function workbench(box,x,y,z,deskPC=false){
 const steel=0x626a6e,top=0xdbd8ce,chair=0x454c51;
 box(top,x-.74,x+.74,z-.34,z+.34,y+.704,y+.75);
 for(const i of [-.67,.67])box(steel,x+i-.023,x+i+.023,z-.286,z+.286,y,y+.704);
 box(0xa8adaa,x-.65,x+.65,z-.26,z-.232,y+.31,y+.704);
 box(chair,x-.21,x+.21,z+.35,z+.76,y+.41,y+.46);
 box(chair,x-.21,x+.21,z+.74,z+.79,y+.46,y+.84);
 for(const i of [-.185,.185])box(steel,x+i-.014,x+i+.014,z+.41,z+.71,y,y+.42);
 if(deskPC){
  box(steel,x-.036,x+.036,z-.14,z-.06,y+.75,y+1.06);
  box(0x262e33,x-.31,x+.31,z-.14,z-.105,y+.897,y+1.24);
  box(0x39464c,x-.28,x+.28,z-.105,z-.103,y+.92,y+1.22);
  box(chair,x-.206,x+.206,z+.1,z+.23,y+.75,y+.77);
 }
}

function hall3(model,shell){
 const floor=model.getObjectByName('DMU_FLOOR_3h-1f'),wall=geometry(floor,'33_1');
 const {box,finish}=details(model,'3h-1f');
 for(const id of ['0_2','2_2','8_2','10_2','211_2',318])glaze(geometry(floor,id),id===318 ? .38 : .14);
 // P16. The fixed pair and both sidelights had solid façade faces behind the glass.
 const doors=[[5.83,8.82,13.04,15.51,-68.21,-67.67],[9.44,12.65,13.04,15.51,-68.21,-67.67]];
 shellCut(shell,['168_180_180','168_168_156','132_144_144','216_216_216','204_204_192','48_60_60','108_132_144','48_48_48'],doors);
 // The rear door is set behind the grey cladding. Keep its existing handle and jamb.
 const rear=model.getObjectByName('H3 rear glazing');if(rear)glaze(rear,.14);
 // V03. Interior privacy stripes run across just the middle of the four lights.
 const inner=[[13.4,14.7,-76.15,-75.99],[15.91,18.13,-76.15,-75.99],
  [13.63,15.52,-78.56,-78.41],[16.72,18.22,-78.56,-78.41]];
 cut(wall,inner.map(([x,X,z,Z])=>[x,X,13.1,15.59,z,Z]));
 glaze(geometry(floor,'215_2'),.27,0xbed5ce);
 for(const x of [14.26,16.52]){
  for(const z of [-74.11,-72.08,-70.05,-81.37,-83.45])workbench(box,x,13,z,true);
 }
 for(const x of [-39.1,-32.1,-26,-21.72,-19.2,-15.6,-12,-7.52,-4.8,-1.2,2.4,19.2,22.8,26,29.6,33.2,38.4,42,45,49.3,52.9,56.5]){
  for(const z of [-70.48,-72.62])workbench(box,x,13,z);
 }
 for(const x of [-30.6,-25.4,-20.7,-17.8,-14.7,-11.7,-2.4,1.32,3.65]){
  for(const z of [-84.87,-86.98])workbench(box,x,13,z);
 }
 finish();
}

function hall4(model,shell){
 const floor=model.getObjectByName('DMU_FLOOR_4h-1f');
 const {box,group,finish}=details(model,'4h-1f');
 for(const id of ['32_3','34_3','36_2','38_1','40_3','42_3','44_3','46_3','58_3','244_2',253,359,474,492,493]){
  glaze(geometry(floor,id),id===492 ? .25 : .13);
 }
 glaze(floor.getObjectByName('4h-1f rear registration fragment geometry_58_3'),.13);
 // P01/P82. Fixed lights on each side of the two moving pairs and the strip above them.
 const entry=[[-55.48,-54.54,12.97,-46.336],[-50.91,-49.84,12.97,-46.336],[-54.49,-50.94,15.33,-46.327]];
 shellCut(shell,['192_192_180','204_192_180','108_132_144'],entry.map(([z,Z,y])=>[-46.45,-46.30,y,15.49,z,Z]));
 for(const [z,Z,y,x] of entry)pane(group,x-.01,x+.01,y,15.49,z,Z);
 // The clerestories above the lab doors consist of a pane plus three solid backing sheets.
 const lights=[[-58.445,-58.26,14.956,15.436,-81.578,-81.17],[-58.445,-58.26,14.956,15.436,-81.108,-80.701],
  [-55.54,-55.35,14.956,15.436,-81.578,-81.17],[-55.54,-55.35,14.956,15.436,-81.108,-80.701]];
 lights.push([-58.445,-58.26,15.026,15.372,-69.38,-68.462]);
 for(const id of ['240_2',250,251,252,'56_3'])cut(geometry(floor,id),lights);
 // P85. The lower section is frosted, with an unobstructed view of the room above.
 pane(group,-66.32,-66.309,13.91,15.28,-40.6,-33.24,.1);
 pane(group,-58.343,-58.336,12.86,13.98,-39.36,-37.68,.43);
 for(const z of [-40.62,-38.79,-36.92,-35.05,-33.24])box(0x838b89,-66.36,-66.215,z-.034,z+.034,13.86,15.34);
 for(const y of [13.855,15.272])box(0x838b89,-66.36,-66.215,-40.65,-33.19,y,y+.067);
 for(const z of [-64.71,-61.1,-57.54,-73.1,-76.23,-79.4,-82.21,-38.4,-35.65,-32.39]){
  for(const x of [-49.25,-51.52,-53.79])workbench(box,x,12.75,z,z<-70);
 }
 for(const z of [-79.86,-77.33,-74.8,-72.27]){
  for(const x of [-64.93,-62.68,-60.43])workbench(box,x,12.75,z,true);
 }
 finish();
}
export function glassEast(model){
 const shell=model.getObjectByName('DMU_EXTERIOR');
 hall3(model,shell);
 hall4(model,shell);
 firstFloorWindows(model,shell);
}
