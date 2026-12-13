import {Box3,BoxGeometry,BufferGeometry,PlaneGeometry,Vector3,Mesh,MeshStandardMaterial} from 'three';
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
 const rear=[],east=[],west=[];
 const panels=new Map();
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
    // V17 00:15. Opaque green infill above the short opening lights.
    // Keep the low sashes and their frames in the original exterior.
    if(X-x>1&&x>-41&&X<60&&z>-68.08&&Z<-68.05&&Y-y>1){
     panels.set(x,[x,X,y,Y,z]);continue;
    }
    if(X-x>1&&x>-34&&X<6&&z>-89.81&&Z<-89.78)cuts=rear;
    if(Z-z>.8&&z>-86&&Z<-29&&x>-46.36&&X<-46.06)cuts=east;
    if(Z-z>.8&&z>-83&&Z<-59&&x>-66.33&&X<-66.3)cuts=west;
   }
   if(!cuts){keep.push(...face);continue;}
   panes.push(...face);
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
 const cladding=details(model,null),sashes=details(model,null);
 for(const [x,X,y,Y,z] of panels.values()){
  const g=new PlaneGeometry(X-x,Y-y,1,3);
  cladding.part(g,0x769292,(x+X)/2,(y+Y)/2,z);
  // Shade the reveal under the terracotta fascia without extra lights.
  const c=g.attributes.color;
  for(let i=0;i<4;i++){
   const f=i<2?.45:.87;
   c.setXYZ(i,c.getX(i)*f,c.getY(i)*f,c.getZ(i)*f);
  }
 }
 // The three bays flanking the doors have inset, narrower vents
 // (V17 00:15). Leave the original aluminium profiles in place.
 for(const start of [-2.776,14.304,23.68]){
  for(const offset of [0,2.084,3.952,6.036]){
   const width=offset<3?1.21:1.18,x=start+offset+width/2;
   cladding.part(new PlaneGeometry(width,.43),0x1e3334,x,13.55,-67.941);
   sashes.part(new PlaneGeometry(width-.024,.405),0xffffff,x,13.55,-67.938);
   cladding.box(0x818885,x-.056,x+.056,-67.942,-67.909,13.34,13.361);
  }
 }
 sashes.finish();
 glaze(sashes.group.children[0],.22);
 cladding.finish();
 const unique=cuts=>[...new Map(cuts.map(c=>[c.join(),c])).values()];
 const r=unique(rear),e=unique(east),w=unique(west);
 const h3=model.getObjectByName('DMU_FLOOR_3h-1f'),h4=model.getObjectByName('DMU_FLOOR_4h-1f');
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
 // Only the offices with corridor glazing still expose these desks.
 for(const x of [19.2,22.8,26,29.6]){
  for(const z of [-70.48,-72.62])workbench(box,x,13,z);
 }
 for(const x of [-30.6,-25.4,-20.7,-17.8,-14.7,-11.7,-2.4,1.32,3.65]){
  for(const z of [-84.87,-86.98])workbench(box,x,13,z);
 }
 finish();
}

// P86 from the stairs, P57 from the field. The old interior sash was
// 60 cm behind the outer skin and vanished when viewed from outside.
function stairWindow(floor,shell,box,group){
 const z=-52.99,Z=-50.05,sill=15.4,head=16.99;
 shellCut(shell,['192_192_180','204_192_180','108_132_144'],
  [[-66.39,-66.19,sill,head,z,Z]]);
 const rear=id=>floor.getObjectByName('4h-1f rear registration fragment '+id);
 const old=[[-67.05,-66.235,14.54,17.19,-53.05,-49.96]];
 for(const id of ['geometry_54_3','geometry_56_3','geometry_58_3','overhead_50'])
  cut(rear(id),old);
 geometry(floor,'68_2').removeFromParent(); // Ledge behind the former sash.

 // Open the low boxed-in corner over the landing. Close its ceiling
 // and side return at the same height as the adjoining stairwell.
 const corner=[[-66.37,-64.894,15.917,17.091,-53.016,-51.99]];
 for(const key of ['geometry_56_3','overhead_50']){
  cut(floor.getObjectByName(key),corner);
  cut(rear(key),corner);
 }
 box(0xe7e5db,-66.235,-64.9,-53.02,-52.06,17.085,17.165);
 box(0xe7e5db,-66.235,-64.9,-53.06,-52.992,15.93,17.085);
 box(0xe7e5db,-66.235,-66.205,-53.02,-50.012,head,17.085);
 box(0xe7e5db,-66.235,-66.116,Z,-50.012,sill,17.085);
 const frame=0xb9bcb5,edge=0x666e6b,pitch=(Z-z-.06)/4;
 pane(group,-66.307,-66.299,sill,head,z,Z,.11);
 box(0xd4d0c4,-66.37,-66.11,z,Z,15.35,sill);
 for(const y of [sill,15.849,head-.06])
  box(frame,-66.362,-66.215,z,Z,y,y+.06);
 for(let i=0;i<=4;i++){
  const a=z+i*pitch;
  box(frame,-66.363,-66.214,a,a+.06,sill+.06,head-.06);
  if(i===4)break;
  // Short opening lights below the fixed tall panes.
  for(const y of [15.46,15.81])box(frame,-66.344,-66.193,a+.06,a+pitch,y,y+.039);
  for(const b of [a+.06,a+pitch-.038])box(frame,-66.344,-66.193,b,b+.038,15.499,15.81);
  box(edge,-66.193,-66.173,a+pitch/2-.026,a+pitch/2+.086,15.476,15.492);
 }
 // Shared writing ledge behind the existing pair of seats.
 box(0xb39673,-66.225,-66.071,-51.99,-50.05,15.299,15.35);
 for(const a of [-51.985,-51.04,-50.12])box(0xa58b70,-66.226,-66.104,a,a+.043,14.565,15.299);
 // Orange infill on the existing guardrail and pale nosings on the
 // left portion of the flight. Keep the dark right-hand strip clear.
 box(0xbc5428,-64.881,-64.843,-52.987,-52.054,14.74,15.516);
 for(let i=0;i<11;i++){
  const x=-58.939-i*.451,y=12.915+i*.165;
  box(0xccc7b3,x-.067,x-.017,-52.152,-50.086,y+.004,y+.009);
 }
}

function hall4(model,shell){
 const floor=model.getObjectByName('DMU_FLOOR_4h-1f');
 const {box,group,finish}=details(model,'4h-1f');
 for(const id of ['32_3','34_3','36_2','38_1','40_3','42_3','44_3','46_3','58_3','244_2',253,359,474,492,493]){
  glaze(geometry(floor,id),id===492 ? .25 : .13);
 }
 glaze(floor.getObjectByName('4h-1f rear registration fragment geometry_58_3'),.13);
 stairWindow(floor,shell,box,group);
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
