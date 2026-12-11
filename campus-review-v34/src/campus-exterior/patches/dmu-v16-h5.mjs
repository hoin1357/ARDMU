// East/west ends of the 5H rear sloping window plane, not the PDLAB side.
// Three metre world space, Y up. Uses the existing ridge and shell vertices;
// the small hidden continuation below grade is not a surveyed basement wall.
export function apply(T,root){
 root.updateMatrixWorld(true);
 const find=(id,name)=>{
  let o=null;
  root.traverse(q=>{if(!o&&(q.userData?._sourceIndex===id||(typeof name==='string'&&q.userData?._sourceName===name)))o=q;});
  if(o&&!o.isMesh){let m=null;o.traverse(c=>{if(!m&&c.isMesh)m=c;});o=m;}
  if(!o?.isMesh)throw Error('H5 rear source missing: '+id);
  return o;
 };
 const old=find(2999,'5호관 북동면 · 양 끝 삼각 마감');
 if(old.userData.dmuH5BackVersion===16)return {applied:false,reason:'already-applied',building:'H5'};
 const outside=find(2989,'5호관 북동면 · 경사 외벽'),lip=find(3001,'5호관 북동면 · 윗면 테두리'),inside=find(3000,'5호관 북동면 · 윗면 안쪽'),ground=find(3042);
 const V=(x,y,z)=>new T.Vector3(x,y,z), aV=v=>new T.Vector3(...v);
 function uniqWorld(o){
  const arr=[],p=o.geometry.getAttribute('position'), temp=V();
  for(let i=0;i<p.count;i++){temp.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
   if(!arr.some(s=>s.distanceToSquared(temp)<1e-9))arr.push(temp.clone());}
  return arr;
 }
 const caps=uniqWorld(old), face=uniqWorld(outside), caplip=uniqWorld(lip), inner=uniqWorld(inside);
 const hit=(pts,arr)=>{
  const pos=aV(arr), best=pts.reduce((a,b)=>a.distanceToSquared(pos)<b.distanceToSquared(pos)?a:b);
  if(best.distanceTo(pos)>.025)throw Error('H5 patch stopped: source corner no longer matches '+arr);
  return best;
 };
 const ridge=hit(face,[-20.737,25.35,-103.698]).clone().sub(hit(face,[-43.609,25.35,-109.140]));ridge.y=0;ridge.normalize();
 const tr=[];
 function tri(dst,a,b,c,out){
  const n=V().crossVectors(b.clone().sub(a),c.clone().sub(a));
  if(n.lengthSq()<3.6e-7)return; // < 3 cm², far below mobile review quantisation
  if(n.dot(out)<0)dst.push([a,c,b]);else dst.push([a,b,c]);
 }
 function pane(dst,a,b,c,d,normal){tri(dst,a,b,c,normal);tri(dst,a,c,d,normal);}
 function geom(o,tris){
  const p=[], local=o.matrixWorld.clone().invert(), g=new T.BufferGeometry();
  for(const t of tris)for(const v of t){const q=v.clone().applyMatrix4(local);p.push(q.x,q.y,q.z);}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(Array.from({length:p.length/3},(_,i)=>i));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
 }
 const E={base:[-19.575,16.83,-108.277],top:[-19.575,24.94,-108.277],outer0:[-19.488,16.83,-108.620],outer1:[-20.737,25.35,-103.698],inner1:[-20.846,25.35,-103.272],innerEave:[-20.846,24.94,-103.272]};
 const W={base:[-42.36,16.83,-114.06],top:[-42.36,24.94,-114.06],outer0:[-42.360,16.83,-114.062],outer1:[-43.609,25.35,-109.140],inner1:[-43.717,25.35,-108.714],innerEave:[-43.717,24.94,-108.714]};
 const crossing=[];
 for(const [h,norm] of [[E,ridge],[W,ridge.clone().negate()]]){
  const base=hit(caps,h.base), top=hit(caps,h.top), p=hit(face,h.outer0), r=hit(face,h.outer1), j=hit(caplip,h.inner1), k=hit(inner,h.innerEave);
  const run=r.clone().sub(p);run.y=0;
  const c=p.clone().lerp(r,(top.y-p.y)/(r.y-p.y));
  const ab=base.clone().sub(p);ab.y=0;
  const x=p.clone().lerp(r,Math.max(0,Math.min(1,ab.dot(run)/run.lengthSq())));
  // Lower outward flare and main inward slope cross the vertical shell.
  // The legacy bow-tie quad triangulated these as overlapping faces of
  // opposite winding. Split exactly at that crossing; do not straighten
  // the actual building's 5-bay x 2-row sloping facade.
  const tiny=base.distanceTo(p)<.008;
  const xw=tiny?base:x;
  if(!tiny)tri(tr,base,p,xw,norm);
  tri(tr,xw,top,c,norm);
  pane(tr,c,r,j,k,norm); // close both 0.41 m raised ridge end returns
  crossing.push(+(xw.y.toFixed(4)));
 }
 // Short rear reentrant return beside the existing east foundation panel,
 // not the photographed brick boundary wall. Bottom heights derive from
 // the registered terrain at the shell's line, with 4 cm overlap below it.
 const A=V(-42.36,12.68,-114.06),B=V(-43.62,12.68,-111.60),wallrun=B.clone().sub(A);
 const out=V(-wallrun.z,0,wallrun.x).normalize();
 const ts=[0,.10,.20,.30,.40,.50,.60,.70,.80],grades=[11.639,11.892,12.010,12.127,12.244,12.362,12.479,12.597,12.714], skirt=[];
 const lower=(t,y)=>{const q=A.clone().lerp(B,t);q.y=Math.min(12.68,y-.04);return q;};
 for(let i=0;i<ts.length-1;i++){
  const t=ts[i],u=ts[i+1];pane(skirt,lower(t,grades[i]),lower(u,grades[i+1]),A.clone().lerp(B,u),A.clone().lerp(B,t),out);
 }
 // Last visible sliver ends just below the terrain and collapses to the
 // existing shell base; no doubled vertical face or projecting ledge.
 const last=A.clone().lerp(B,.81);
 tri(skirt,lower(ts.at(-1),grades.at(-1)),last,A.clone().lerp(B,ts.at(-1)),out);
 const a=geom(old,tr);
 const ng=new T.Mesh(new T.BufferGeometry(),ground.material);ng.name='5호관 뒤 골목 · 본체와 지면 사이 짧은 꺾임';
 ng.userData={dmuExteriorPatch:true,dmuH5BackPatch:true,_keepExterior:true,component_role:'shell_proxy',campus_part:'facade_detail',부위:'5호관 뒤 골목 외벽 꺾임의 기단',estimated:'below-grade backing only; not surveyed finish'};
 ground.parent.add(ng);ng.updateMatrixWorld(true);ng.geometry=geom(ng,skirt);
 old.geometry=a;old.userData.dmuH5BackVersion=16;
 return {applied:true,building:'H5',endCapTriangles:tr.length,groundReturnTriangles:skirt.length,crossingHeights:crossing,preserved:'window rows, slope, roof footprint, masonry boundary, front entrance and PDLAB'};
}
