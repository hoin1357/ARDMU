// Keep registered photographs on the original, precise crop. Their surrounding
// material-0 subdivisions previously had no texture; move just those blank
// triangles to an illustrative porcelain / masonry finish on their original planes.
import {Matrix4,Vector3} from 'three';
export function finishPhotoMargins(ex,registered,bins,kindFor){
 const inv=new Matrix4().copy(ex.matrixWorld).invert(),mx=new Matrix4(),v=new Vector3(),stats={meshes:0,triangles:0,photoTriangleCount:0,byBuilding:{}};
 const cache=[];
 ex.traverse(o=>{const id=o.userData?.publicFootprint,can=id==='507976:0.0'?'medical wing 1':id;
  if(!o.isMesh||!can||!registered.has(can)||!Array.isArray(o.material)||!o.geometry.index)return;
  const g=o.geometry,base=g.groups.filter(r=>r.materialIndex===0&&!o.material[0]?.map);
  const other=g.groups.filter(r=>!base.includes(r));
  if(!base.length||!other.some(s=>o.material[s.materialIndex]?.map))return;cache.push({o,can,g,base,other});
 });
 for(const {o,can,g,base,other} of cache){
  mx.multiplyMatrices(inv,o.matrixWorld);const I=g.index.array,pos=g.attributes.position,selected=[],keep=[];
  const first=base[0].start,tri=Array.from(I.slice(first,first+3),i=>v.fromBufferAttribute(pos,i).applyMatrix4(mx).toArray());
  const a=new Vector3(...tri[0]),b=new Vector3(...tri[1]).sub(a),c=new Vector3(...tri[2]).sub(a),n=b.cross(c).normalize();
  if(Math.abs(n.y)>.1)continue;
  const axis=[n.z,0,-n.x],U=p=>axis[0]*p[0]+axis[2]*p[2];
  const crit=(r)=>{const p=r.poly,dx=p[2][0]-p[0][0],dz=p[2][2]-p[0][2];
   return tri.every(q=>Math.abs((q[0]-p[0][0])*dz-(q[2]-p[0][2])*dx)/r.w<.035&&U(q)>=Math.min(U(p[0]),U(p[2]))-.04&&U(q)<=Math.max(U(p[0]),U(p[2]))+.04);};
  const e=registered.get(can).find(crit);if(!e)continue;
  const kind=can==='medical wing 1'?24:kindFor(e),tile=bins[kind],lo=Math.min(U(e.poly[0]),U(e.poly[2])),w=e.w, y0=e.poly[0][1];
  const bay=Math.max(1,Math.round(w/3.1));
  for(const rg of base)for(let j=rg.start;j<rg.start+rg.count;j+=3){
   for(let p=j;p<j+3;p++){const q=v.fromBufferAttribute(pos,I[p]).applyMatrix4(mx).toArray();tile.positions.push(...q);tile.normals.push(n.x,n.y,n.z);tile.uv.push((U(q)-lo)/w*bay*.5,(q[1]-y0)/6);}
   selected.push(j);tile.triangles++;
  }
  g.clearGroups();for(const rg of other){const start=keep.length;for(let j=rg.start;j<rg.start+rg.count;j++)keep.push(I[j]);g.addGroup(start,rg.count,rg.materialIndex);}
  g.setIndex(keep);stats.meshes++;stats.triangles+=selected.length;
  stats.byBuilding[can]=(stats.byBuilding[can]||0)+selected.length;stats.photoTriangleCount+=keep.length/3;
 }
 return stats;
}
