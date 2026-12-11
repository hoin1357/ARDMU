import {BufferAttribute,BufferGeometry,Mesh,Vector3} from 'three';

const vector=new Vector3();
const groups=(row)=>Array.isArray(row.floor)?row.floor:[row.floor];
const guard=(row,i,g,o)=>{
  const values=row.guards?.[i]??(row.example?.[0]===i?row.example[1]:null);
  if(!values)return true;const a=g.attributes.position;
  return [0,1,2].every(j=>vector.fromBufferAttribute(a,g.index.getX(3*i+j)).applyMatrix4(o.matrixWorld).toArray().every((x,k)=>Math.abs(x-values[j][k])<.003));
};
function compact(g,originalIds){
 const m=new Map(),back=[],index=[];
 for(const id of originalIds){if(!m.has(id)){m.set(id,back.length);back.push(id);}index.push(m.get(id));}
 const out=new BufferGeometry();
 for(const [k,a] of Object.entries(g.attributes)){
  const arr=new Float32Array(back.length*a.itemSize);
  for(let j=0;j<back.length;j++)for(let c=0;c<a.itemSize;c++)arr[j*a.itemSize+c]=a.getComponent(back[j],c);
  out.setAttribute(k,new BufferAttribute(arr,a.itemSize));
 }
 out.setIndex(index);out.computeBoundingSphere();out.computeBoundingBox();return out;
}
export function installInteriorViewMasks(model,rows){
 const meshes=new Map(),parts=[],errors=[];
 model.updateMatrixWorld(true);
 for(const row of rows){
  const owner=row.group ? model.getObjectByName(row.group) : model.getObjectByName('DMU_EXTERIOR');
  const o=owner?.getObjectByName(row.mesh),g=o?.geometry;
  if(!o?.isMesh||Array.isArray(o.material)||!g?.index||g.groups.length>1||Object.keys(g.morphAttributes).length||o.isSkinnedMesh){errors.push(row.mesh+': missing or incompatible mesh');continue;}
  const key=new Set(groups(row));if(!key.size||key.has(undefined)||!row.triangles?.length){errors.push(row.mesh+': invalid row');continue;}
  const temp=new Map();
  for(const i of row.triangles){
   if(!Number.isInteger(i)||i<0||3*i+2>=g.index.count||!guard(row,i,g,o)){temp.clear();errors.push(row.mesh+': ordinal validation failed');break;}
   const ids=[g.index.getX(3*i),g.index.getX(3*i+1),g.index.getX(3*i+2)];
   if(new Set(ids).size===3)temp.set(i,key);
  }
  if(!temp.size){errors.push(row.mesh+': no selected faces');continue;}
  if(!meshes.has(o))meshes.set(o,new Map());
  for(const [i,z] of temp){const m=meshes.get(o);m.set(i,new Set([...(m.get(i)||[]),...z]));}
 }
 for(const [o,spec] of meshes){
  const old=o.geometry, idx=old.index.array.slice(), piles=new Map();
  for(const [i,floors] of spec){
   const key=[...floors].sort().join('|'),k=i*3;
   if(!piles.has(key))piles.set(key,{index:[],floors});
   piles.get(key).index.push(idx[k],idx[k+1],idx[k+2]);idx[k+1]=idx[k+2]=idx[k];
  }
  const base=new BufferGeometry;
  for(const [k,a] of Object.entries(old.attributes))base.setAttribute(k,a);
  base.setIndex(new BufferAttribute(idx,1));base.boundingSphere=old.boundingSphere?.clone()??null;base.boundingBox=old.boundingBox?.clone()??null;
  o.geometry=base;
  for(const [k,p] of piles){
   const x=new Mesh(compact(old,p.index),o.material);
   x.name='v41 indoor visibility · '+o.name+' · '+k;x.matrix.copy(o.matrix);x.matrixAutoUpdate=false;
   x.castShadow=o.castShadow;x.receiveShadow=o.receiveShadow;x.renderOrder=o.renderOrder;x.layers.mask=o.layers.mask;
   x.userData.dmuViewVisibility=true;o.parent.add(x);x.updateWorldMatrix(true,false);parts.push({mesh:x,...p});
  }
 }
 return {parts,errors,faceCount:parts.reduce((n,p)=>n+p.index.length/3,0),
  reset(){for(const p of parts)p.mesh.visible=true;},
  update(walk,zone,eye){let floor=walk&&zone?.startsWith('floor:')?zone.slice(6):'';let n=0;
   if(walk&&zone==='route'&&eye&&eye.y>=13.9&&eye.y<=15.15&&Math.hypot(eye.x+88.226117,eye.z+121.840993)<=2.4)floor='outside-h67';
   for(const p of parts){p.mesh.visible=!p.floors.has(floor);if(!p.mesh.visible)n+=p.index.length/3;}return n;
  }
 };
}
