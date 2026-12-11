import {Group,Mesh,BufferGeometry,BufferAttribute} from 'three';
import {makePortal} from './walk-world.js';
import crop from './hq4-plaza-cuts-v40.mjs';
// Exact authored floor: 3 x 2 banks, 2 real leaves per bank, 2 meshes per leaf.
// Positions and native swing signs come from the review floor's six double doors.
// The artwork is neither rebuilt nor moved; only the outer shell obstructing it is trimmed.
const xs=[50.33,54.33,58.63], ground=13.5151, sides=[['outer',-30.45],['inner',-27.8]];
const id=(stage,i)=>'hq4-plaza-'+(i+1)+(stage==='inner'?'-vestibule':'');
const node=(s,i,k)=>'Door_v40_hq4_'+s+'_'+(i+1)+'_'+(k?'B':'A');
export function restorePlazaWalk(data){
 const d=data.doors,ps=data.worldNav?.portals;if(!Array.isArray(d)||!Array.isArray(ps)||!data.worldNav.floors['1h-4f'])throw Error('1호관 4층 기존 보행층 없음');
 for(const [stage,z] of sides)for(const [i,x] of xs.entries()){
  const outer=stage==='outer',key=id(stage,i);if(d.some(a=>a.id===key))continue;
  const bank={id:key,floor:'1h-4f',...(outer?{}:{fromFloor:'1h-4f',interiorOnly:true}),label:'1호관 4층 광장 '+(i+1)+'번 '+(outer?'바깥문':'안쪽문'),
   outside:outer?[x,13.32,z-.28]:[x,ground,z-.64],inside:[x,ground,z+.65],width:2.194,
   leaves:[-1,1].map((side,k)=>({id:key+'-'+(k?'B':'A'),node:node(stage,i,k),hinge:[x+side*1.097,ground,z],end:[x+side*.003,ground,z],top:ground+2.176,
    angle:(outer?-side:side)*Math.PI/2,thickness:.102}))};
  // The historic planter occupies the first leaf's exterior approach. Keep this pair
  // physically closed instead of offering a bogus spawn/shortcut through the planter.
  if(outer&&i===0){bank.enabled=false;d.push(bank);continue;}
  const p=makePortal(bank);if(outer){p.standOutside=[x,12.92,-32.4];p.reviewRiserAt=-.004;}d.push(bank);ps.push(p);
 }
 return data;
}
function original(o){return o?.userData?.name||o?.name}
function prune(mesh,s){
 const g=mesh.geometry,idx=g.index,pa=g.attributes.position,L=idx?idx.count:pa.count;
 if(L!==s.count||pa.count!==s.pcount||g.groups.length||Array.isArray(mesh.material))throw Error('Unsupported prior exterior registration '+s.n);
 const edit=new Map(s.edits.map(row=>[row[0],row])),keys=Object.keys(g.attributes),verts=Object.fromEntries(keys.map(k=>[k,[]]));
 const C=pa.count>65535?Uint32Array:Uint16Array, remain=new C(L-edit.size*3);let off=0;
 for(let i=0;i<L;i+=3){const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2,e=edit.get(i/3);
  if(!e){remain[off++]=a;remain[off++]=b;remain[off++]=c;continue;}
  for(let j=1;j<e.length;j+=2){const v=e[j]*1e-8,w=e[j+1]*1e-8,u=1-v-w;
   for(const k of keys){const attr=g.attributes[k],out=verts[k];for(let h=0;h<attr.itemSize;h++){const component=h===0?'getX':h===1?'getY':h===2?'getZ':'getW';out.push(u*attr[component](a)+v*attr[component](b)+w*attr[component](c));}}
  }
 }
 // Keep every untouched attribute as-is; a private index avoids mutating shared source geometry.
 const kept=new BufferGeometry();for(const k of keys)kept.setAttribute(k,g.attributes[k]);kept.setIndex(new BufferAttribute(remain,1));kept.boundingBox=g.boundingBox;kept.boundingSphere=g.boundingSphere;mesh.geometry=kept;
 if(verts.position.length){const cut=new BufferGeometry();for(const k of keys)cut.setAttribute(k,new BufferAttribute(new Float32Array(verts[k]),g.attributes[k].itemSize));
  const remnants=new Mesh(cut,mesh.material);remnants.name='hq4_registered_old_surface_edge';remnants.castShadow=mesh.castShadow;remnants.receiveShadow=mesh.receiveShadow;mesh.add(remnants);}
}
export function restorePlazaModel(scene){
 const floor=scene.getObjectByName('DMU_FLOOR_1h-4f'),ext=scene.getObjectByName('DMU_EXTERIOR');if(!floor||!ext)throw Error('1호관 4층 기준 모델 없음');
 const by=new Map();floor.traverse(o=>{if(o.isMesh)by.set(original(o),o);});
 const outside=new Map();ext.traverse(o=>{if(o.isMesh)outside.set(original(o),o);});
 // Validate all physical leaves before changing scene graph.
 const apron=by.get('geometry_39');if(!apron||apron.material?.name!=='Plan plazaGranite'||apron.geometry.index?.count!==6)throw Error('4층 실외 약도 마감 식별 실패');
 const groups=[];for(const [row,[stage,z]] of sides.entries())for(const [i,x] of xs.entries())for(const [k,side] of [-1,1].entries()){
  const base=12*row+4*i+2*k,meshes=[by.get('geometry_'+base),by.get('geometry_'+(base+1))];
  for(const o of meshes){const e=o?.matrix?.elements;if(!e||Math.abs(e[12]-(x+side*1.097))>.0001||Math.abs(e[13]-ground)>.0001||Math.abs(e[14]-z)>.0001)throw Error('4층 검토본 문짝 또는 경첩 위치가 다름');}
  if(meshes[0].parent!==meshes[1].parent)throw Error('4층 검토본 문틀 불일치');groups.push({meshes,name:node(stage,i,k)});
 }
 for(const c of crop){if(!outside.has(c.n))throw Error('기존 4층 외관 분리 실패');}
 for(const {meshes,name} of groups){const group=new Group();group.name=name;meshes[0].parent.add(group);group.add(...meshes);}
 for(const c of crop)prune(outside.get(c.n),c);
 // In the standalone floor this two-triangle floor_outside sheet diagrams the outdoors.
 // Here the real surveyed stone treads occupy the same X/Z; do not cover them with a floating square.
 apron.visible=false;
 scene.updateMatrixWorld(true);return groups.length;
}
