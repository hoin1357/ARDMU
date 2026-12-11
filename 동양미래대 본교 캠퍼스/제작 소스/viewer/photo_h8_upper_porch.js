// Exterior only. Local geometric correction for the two photographed dock features.
// Works with the existing GLB; a native rebake includes the guard tag.
import d from './photo_h8_upper_porch.json';

export function applyH8UpperPorch(T,model){
 let h;
 model.traverse(o=>{if(o.userData.campus_id==='H8'&&o.userData.base_z!=null)h=o;});
 const g=h?.userData.base_z;
 if(!Number.isFinite(g)||Math.abs(g-d.canonicalGrade)>.012)return null;
 const o={},keys={...d.targets,grate:d.grate,topStrip:d.topStrip};let native=false,duplicate=false;
 h.traverse(v=>{
  if(!v.isMesh||v.userData.survey_level)return;
  const p=v.userData['부위'];
  if(v.userData[d.tag]||p===d.padPart)native=true;
  for(const [k,part] of Object.entries(keys)){
   if(p!==(['grate','topStrip'].includes(k)?part:d.legacyPrefix+part))continue;
   if(o[k])duplicate=true;else o[k]=v;
  }
 });
 if(native||duplicate||Object.keys(o).length!==Object.keys(keys).length||o.strip.material?.name!=='현장사진 · yellow')return null;
 const [a,b]=d.origin;
 const u=new T.Vector2(d.axisEnd[0]-a,d.axisEnd[1]-b).normalize(),n=new T.Vector2(u.y,-u.x);
 const world=(x,y,z)=>new T.Vector3(a+x*u.x+y*n.x,g+z,-b-x*u.y-y*n.y);
 const local=(v)=>[u.x*(v.x-a)+u.y*(-v.z-b),n.x*(v.x-a)+n.y*(-v.z-b),v.y-g];
 h.updateWorldMatrix(true,true);
 const vec=new T.Vector3(),coords={};
 for(const [k,m] of Object.entries(o)){
  const f=m.geometry?.attributes?.position;
  if(!f||f.count<3||f.itemSize!==3)return null;
  coords[k]=Array.from({length:f.count},(_,i)=>local(vec.fromBufferAttribute(f,i).applyMatrix4(m.matrixWorld)));
 }
 const bounds=(k,j)=>{const c=coords[k].map(pt=>pt[j]);return [Math.min(...c),Math.max(...c)];};
 const close=(x,y)=>x.every((p,i)=>Math.abs(p-y[i])<.016);
 if(!close(bounds('strip',0),[7.968,8.258])||!close(bounds('strip',1),[-3.731,-.025])||!close(bounds('ribs',1),d.legacyRun)||
    !close(bounds('topStrip',1),[-.13,.09])||!close(bounds('grate',0),[9.949,10.377])||!close(bounds('grate',1),[-.856,-.516])||
    !close(bounds('mouth',0),[9.927,9.936])||!d.oldBox.every((p,i)=>Math.abs(p-bounds('body',Math.floor(i/2))[i%2])<.016))return null;
 const put=(k,fn,turn=false)=>{
  const m=o[k],geo=m.geometry.clone(),inv=m.matrixWorld.clone().invert(),p=[];
  for(const v of coords[k])p.push(...world(...fn(...v)).applyMatrix4(inv).toArray());
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  if(turn&&geo.attributes.normal){
   const up=new T.Vector3(0,1,0),localToWorld=new T.Matrix3().getNormalMatrix(m.matrixWorld),worldToLocal=new T.Matrix3().getNormalMatrix(inv);
   const a=geo.attributes.normal,s=[];
   for(let i=0;i<a.count;i++)s.push(...vec.fromBufferAttribute(a,i).applyMatrix3(localToWorld).applyAxisAngle(up,-Math.PI/2).applyMatrix3(worldToLocal).normalize().toArray());
   geo.setAttribute('normal',new T.Float32BufferAttribute(s,3));
  }
  geo.computeBoundingBox();geo.computeBoundingSphere();
  m.geometry=geo;
 };
 for(const k of ['strip','ribs']){
  const [lo,hi]=bounds(k,1),[y0,y1]=d.newRun;
  put(k,(x,y,z)=>[x,y0+(y-lo)*(y1-y0)/(hi-lo),z]);
 }
 const p=d.oldBox,bn=d.newBox,body=(...v)=>v.map((q,i)=>bn[2*i]+(q-p[2*i])*(bn[2*i+1]-bn[2*i])/(p[2*i+1]-p[2*i]));
 put('body',body);
 const x0=bounds('mouth',0)[0],bnd=bounds('mouth',1),y0=(bnd[0]+bnd[1])/2;
 // From local u to local outward n is -90 degrees about Blender Z,
 // or -90 degrees about Three Y. The vertex transform below is identical.
 put('mouth',(x,y,z)=>[(bn[0]+bn[1])/2-(y-y0),bn[3]+.001+(x-x0),z+bn[4]-p[4]],true);
 o.lid.removeFromParent();o.slots.removeFromParent();

 const [l,r,bk,fr,z0,z1]=d.pad,[nx,ny,rad,cap,zt]=d.bumps;
 const pos=[],idx=[],inv=h.matrixWorld.clone().invert();
 const face=(q)=>{
  const start=pos.length/3;
  for(const p of q.slice().reverse())pos.push(...world(...p).applyMatrix4(inv).toArray());
  for(let i=1;i<q.length-1;i++)idx.push(start,start+i,start+i+1);
 };
 const q0=[[l,bk,z0],[r,bk,z0],[r,fr,z0],[l,fr,z0]],q1=q0.map(([x,y])=>[x,y,z1]);
 face(q0.slice().reverse());face(q1);for(let i=0;i<4;i++){const j=(i+1)%4;face([q0[i],q0[j],q1[j],q1[i]]);}
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  const x=l+(i+.5)*(r-l)/nx,y=bk+(j+.5)*(fr-bk)/ny;
  const ring=(w,z)=>Array.from({length:8},(_,k)=>[x+w*Math.cos(k*Math.PI/4),y+w*Math.sin(k*Math.PI/4),z]);
  const a=ring(rad,z1),b=ring(cap,zt);
  for(let k=0;k<8;k++){const q=(k+1)%8;face([a[k],a[q],b[q],b[k]]);}face(b);
 }
 const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3));mesh.setIndex(idx);
 mesh.computeVertexNormals();mesh.computeBoundingBox();mesh.computeBoundingSphere();
 const newPad=new T.Mesh(mesh,o.strip.material);newPad.name='h8-field-entrance-dot-cross-strip';
 newPad.userData={'부위':d.padPart,component_role:'facade_detail',campus_part:'facade_detail',[d.tag]:true,estimate:true};
 h.add(newPad);
 return newPad;
}
