// Keep the photographed playing-field entrance and upper setback of Hall 4 readable
// from the field. The registered rooms themselves are never cropped when inside.
// Only the outward portion of an intersecting room triangle becomes a separate draw
// part. Both parts use the same original material, transform, and attributes.
import {BufferAttribute,BufferGeometry,Box3,Vector3,Mesh} from 'three';
export const H4_REAR_VIEW={label:'4호관 운동장 쪽 후문',eye:[-74.5,14.6,-49],target:[-66.52,14.05,-51.1],fov:59};
const SPECS=[
 {id:'4h-1f',group:'DMU_FLOOR_4h-1f',outsideX:-66.13,cameraX:-66.25,minX:-67.041,maxX:-44.0575},
 {id:'4h-6f',group:'DMU_FLOOR_4h-6f',outsideX:-64.97,cameraX:-65.086,minX:-66.9885,maxX:-47.0715}
];
const tol=1e-7,point=new Vector3(),bb=new Box3();
const baked=(g,k)=>{const a=g.attributes[k];return a&&Number.isSafeInteger(a.itemSize)&&a.itemSize>0&&a.itemSize<=4;};
function split(mesh,plane){
 const g=mesh.geometry,a=g.attributes.position,idx=g.index;
 const keys=Object.keys(g.attributes),sizes=keys.map(k=>g.attributes[k].itemSize),all=sizes.reduce((p,c)=>p+c,0);
 const count=idx?.count??a.count;
 // This release uses single-material, triangle-only floor meshes. Do not silently
 // corrupt future skinned/morphing/multi-material shapes.
 if(Array.isArray(mesh.material)||!keys.every(k=>baked(g,k))||Object.keys(g.morphAttributes||{}).length||mesh.isSkinnedMesh||count%3||g.groups?.length>1)throw Error('Unexpected Hall 4 geometry');
 const xlocal=new Float64Array(a.count);
 for(let i=0;i<a.count;i++)xlocal[i]=point.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).x-plane;
 const sides=[{attrs:keys.map(()=>[]),idx:[],map:new Map()},{attrs:keys.map(()=>[]),idx:[],map:new Map()}];
 const ids=new Array(a.count);
 function get(i){
  if(ids[i])return ids[i];
  const val=[];for(const key of keys){const at=g.attributes[key];for(let j=0;j<at.itemSize;j++)val.push(at.getComponent(i,j));}
  return ids[i]={i,x:xlocal[i],val};
 }
 const crossing=new Map();
 function cut(a,b){
  if(Math.abs(a.x)<=tol)return a;if(Math.abs(b.x)<=tol)return b;
  const key=a.i<=b.i?a.i+':'+b.i:b.i+':'+a.i;
  let q=crossing.get(key);
  if(!q){const f=a.x/(a.x-b.x),val=new Array(all);for(let k=0;k<all;k++)val[k]=a.val[k]+(b.val[k]-a.val[k])*f;
   q={i:-1-crossing.size,x:0,val};crossing.set(key,q);}
  return q;
 }
 function half(vs,sgn){
  let old=vs[vs.length-1],prev=old.x*sgn>=-tol,out=[];
  for(const v of vs){const keep=v.x*sgn>=-tol;if(keep!==prev){const p=cut(old,v);if(out[out.length-1]!==p)out.push(p);}if(keep&&out[out.length-1]!==v)out.push(v);old=v;prev=keep;}
  if(out.length>1&&out[0]===out[out.length-1])out.pop();return out;
 }
 function emit(s,vs){if(vs.length<3)return;
  const add=p=>{if(s.map.has(p.i))return s.map.get(p.i);const id=s.map.size;s.map.set(p.i,id);let i=0;for(let k=0;k<keys.length;k++)for(let j=0;j<sizes[k];j++)s.attrs[k].push(p.val[i++]);return id;};
  const A=add(vs[0]);for(let k=1;k+1<vs.length;k++){const B=add(vs[k]),C=add(vs[k+1]);if(A!==B&&A!==C&&B!==C)s.idx.push(A,B,C);}
 }
 for(let i=0;i<count;i+=3){const A=idx?idx.getX(i):i,B=idx?idx.getX(i+1):i+1,C=idx?idx.getX(i+2):i+2, vs=[get(A),get(B),get(C)];
  const min=Math.min(xlocal[A],xlocal[B],xlocal[C]),max=Math.max(xlocal[A],xlocal[B],xlocal[C]);
  if(min>=-tol)emit(sides[0],vs);else if(max<=tol)emit(sides[1],vs);else{emit(sides[0],half(vs,1));emit(sides[1],half(vs,-1));}}
 function part(s){const dest=new BufferGeometry();for(let k=0;k<keys.length;k++)dest.setAttribute(keys[k],new BufferAttribute(new Float32Array(s.attrs[k]),sizes[k]));dest.setIndex(s.idx);dest.computeBoundingBox();dest.computeBoundingSphere();return dest;}
 return {inside:sides[0].idx.length?part(sides[0]):null,out:sides[1].idx.length?part(sides[1]):null};
}
export function applyHall4RearRestore(model){
 model.updateMatrixWorld(true);const lists=[],staged=[];
 for(const s of SPECS){
  const root=model.getObjectByName(s.group);if(!root)return null;
  bb.setFromObject(root);if(Math.abs(bb.min.x-s.minX)>.012||Math.abs(bb.max.x-s.maxX)>.012)return null;
  const arr=[];root.traverse(o=>{if(o.isMesh)arr.push(o)});const fragments=[];
  for(const o of arr){
   bb.setFromObject(o);if(bb.min.x>=s.outsideX-tol)continue;
   if(bb.max.x<=s.outsideX+tol){staged.push(()=>{o.userData.dmuViewVisibility=true;fragments.push(o);});continue;}
   const p=split(o,s.outsideX);if(!p.out)continue;
   if(!p.inside){staged.push(()=>{o.userData.dmuViewVisibility=true;fragments.push(o);});continue;}
   staged.push(()=>{const ext=new Mesh(p.out,o.material);ext.name=s.id+' rear registration fragment '+o.name;ext.userData.dmuViewVisibility=true;
    ext.matrix.copy(o.matrix);ext.matrixAutoUpdate=false;ext.renderOrder=o.renderOrder;ext.layers.mask=o.layers.mask;
    o.geometry=p.inside;o.parent.add(ext);ext.updateWorldMatrix(true,false);fragments.push(ext);});
  }lists.push({s,fragments});
 }for(const f of staged)f();
 return {count:lists.reduce((n,e)=>n+e.fragments.length,0),
  reset(){for(const e of lists)for(const p of e.fragments)p.visible=true;},
  update(walk,zone,eye){let hidden=0;const local=walk&&typeof zone==='string'&&zone.startsWith('floor:4h-');
   for(const {s,fragments} of lists){const field=!local&&eye.x<s.cameraX;for(const p of fragments)p.visible=!field;if(field)hidden+=fragments.length;}return hidden;}
 };
}
