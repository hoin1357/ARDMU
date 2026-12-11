// Only the 8H outdoor stadium-to-ground INFILL which enters the reviewed 1F
// cavity, not the whole exterior, floor, stadium top, or door frame. We split
// triangles at the original author's floor boundaries, never by centroid.
// At exterior cameras the fragments tile each original triangle exactly.
import {BufferAttribute,BufferGeometry,Mesh,Vector3} from 'three';
import delta from './h8-mask-data.mjs';
const target='exterior_168_168_156@1';
export function isHall8GroundView(walk,zone){return !!walk&&zone==='floor:inside8f1';}
export function applyHall8GroundRestore(model){
 const ext=model.getObjectByName('DMU_EXTERIOR'),m=ext?.getObjectByName(target),g=m?.geometry;
 if(!g?.index||Array.isArray(m.material)||g.index.count!==114831||g.getAttribute('position').count!==99541||g.groups.length||!g.attributes.normal)return null;
 const prior=ext.getObjectByName('H8_1F_interior_stadium_infill');if(prior)return prior;
 m.updateWorldMatrix(true,false);const pos=g.getAttribute('position'),q=new Vector3(),idx=g.index;
 for(const [key,xyz] of Object.entries(delta.guards)){
  q.fromBufferAttribute(pos,+key).applyMatrix4(m.matrixWorld);
  if(Math.max(Math.abs(q.x-xyz[0]),Math.abs(q.y-xyz[1]),Math.abs(q.z-xyz[2]))>.00055)return null;
 }
 const rows=Object.entries(delta.faces);
 for(const [id,[abc]] of rows){const i=+id*3;if(abc.some((n,k)=>idx.getX(i+k)!==n))return null;}
 const attrs=Object.entries(g.attributes),chunks=[{},{}];for(const buf of chunks)for(const [name] of attrs)buf[name]=[];
 const prev=idx.array.slice();for(const [id,[abc,outside,inside]] of rows){
  const i=+id*3;prev[i+1]=prev[i+2]=prev[i];
  for(const [kind,points] of [outside,inside].entries()){
   const store=chunks[kind];for(let k=0;k<points.length;k+=2){
    const b=points[k],c=points[k+1],a=1-b-c;
    for(const [name,A] of attrs)for(let j=0;j<A.itemSize;j++)store[name].push(a*A.getComponent(abc[0],j)+b*A.getComponent(abc[1],j)+c*A.getComponent(abc[2],j));
   }
  }
 }
 const base=g.clone();base.setIndex(new BufferAttribute(prev,1));m.geometry=base;
 let overlay=null;
 for(let k=0;k<2;k++){
  const geometry=new BufferGeometry();for(const [name,A] of attrs)geometry.setAttribute(name,new BufferAttribute(new Float32Array(chunks[k][name]),A.itemSize));
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  const mesh=new Mesh(geometry,m.material);mesh.matrix.copy(m.matrix);mesh.matrixAutoUpdate=false;
  mesh.name=k?'H8_1F_interior_stadium_infill':'H8_1F_preserved_exterior_infill';
  if(k){mesh.userData.dmuViewVisibility=true;overlay=mesh;}
  m.parent.add(mesh);mesh.updateWorldMatrix(true,false);
 }
 return overlay;
}
