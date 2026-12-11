/**
 * H6 / H7 brick apron and buried base at the screenshot -200239.
 * Apply once after the v23 structure set; v24 geometry and navigation are inputs.
 * Evidence: source 38/39/45, original 20261204_161201/161205/161215 (still),
 * 20261204_161227 0–16s, 농구장에서7호관가는길 23.5–33.5s, and in
 * reverse 7호관에서후문가는길 8–13s. Old masonry sill and 6H rail are fixed.
 * Local S runs from H6 back gate to Hall 7, N is across the path, H is up.
 * Dimensions of the concealed toe and the brick shoulder are estimates.
 */
const KEY='dmuV25H67Apron',O=[-67.82,112.43],D=[-.9743760753623417,.22492501808709525],N=[.22492501808709525,.9743760753623417];
const world=(T,p)=>new T.Vector3(O[0]+D[0]*p[0]+N[0]*p[1],p[2],-O[1]-D[1]*p[0]-N[1]*p[1]);
const local=q=>[(q.x-O[0])*D[0]+(-q.z-O[1])*D[1],(q.x-O[0])*N[0]+(-q.z-O[1])*N[1],q.y];
const interp=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t);
const cross=(a,b,q)=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]);
const from=[87.10956,8.697,16.94],turn=[93.24866,6.95838,16.67],end=[96.26735,3.04297,16.4];
const old=(s)=>{const [a,b]=s<=turn[0]?[from,turn]:[turn,end];return interp(a,b,(s-a[0])/(b[0]-a[0]));};
const baseN=5.8662;
const wallS=(n)=>94.0909+(n-baseN)*(94.6752-94.0919)/(15.9129-baseN);
const W0=[wallS(baseN),baseN,16.611], W1=[wallS(7.3),7.3,16.661], W2=[wallS(8.7),8.7,16.714], W3=[wallS(9.66),9.66,16.763];
const wallLine=[W0,W1,W2,W3];
const names={4491:'셔터 앞 벽돌 포장',4543:'회색 문턱',4424:'계단 서측 접지부',
 4688:'붉은 벽돌 보행면',4621:'차양 아래 벽돌 계단참',
 5070:'6호관 뒤쪽 · 긴 보도',5071:'7호관 남쪽 · 외부 포장',5080:'건물 사이 외부 마당과 보행 공간'};
const EPS=1e-7;
function signedUp(tri){return cross(...tri)>0?[tri[0],tri[2],tri[1]]:tri;}
function addTriangle(out,tri){if(Math.abs(cross(...tri))>1e-9)out.push(tri);}
function undercut(T,mesh,footprint){
 const g=mesh.geometry,idx=g.index,ps=g.attributes.position,MW=mesh.matrixWorld;
 const at=(i)=>local(new T.Vector3().fromBufferAttribute(ps,i).applyMatrix4(MW));
 const U=g.getAttribute('uv'),V=g.getAttribute('normal'),C=g.getAttribute('color');
 const IN=new Map(),P=[],Uvs=[],Vs=[],Cs=[];
 function from(i){if(!IN.has(i)){const p=at(i);IN.set(i,[...p,...(U?[U.getX(i),U.getY(i)]:[]),...(V?[V.getX(i),V.getY(i),V.getZ(i)]:[]),...(C?[C.getX(i),C.getY(i),C.getZ(i)]:[])]);}return IN.get(i);}
 const mask=footprint.map(z=>{
  const [a,b,c]=cross(...z)>0?z:[z[0],z[2],z[1]], A=cross(a,b,c);
  const f=(q)=>a[2]+(cross(a,q,c)*(b[2]-a[2])+cross(a,b,q)*(c[2]-a[2]))/A;
  const edges=[[a,b],[b,c],[c,a]].map(([p,r])=>{
   const slack=.022*Math.hypot(r[0]-p[0],r[1]-p[1]);return q=>cross(p,r,q)+slack;
  });
  return [[...edges,q=>q[2]-f(q)+.057,q=>18.14-q[2]],
   [Math.min(a[0],b[0],c[0])-.065,Math.max(a[0],b[0],c[0])+.065,
    Math.min(a[1],b[1],c[1])-.065,Math.max(a[1],b[1],c[1])+.065]];

 });
 function peel(poly,[planes,bb]){
  if(poly.every(q=>q[0]<bb[0]-EPS)||poly.every(q=>q[0]>bb[1]+EPS)||poly.every(q=>q[1]<bb[2]-EPS)||poly.every(q=>q[1]>bb[3]+EPS))return [poly];
  let a=poly,ext=[];
  for(const f of planes){
   let X=[],Y=[],v=a.at(-1),z=f(v);
   for(const u of a){
    const w=f(u);
    if(z>EPS&&w<-EPS||z<-EPS&&w>EPS){const p=interp(v,u,z/(z-w));X.push(p);Y.push(p);}
    if(w>=-EPS)X.push(u);
    if(w<= EPS)Y.push(u);
    v=u;z=w;
   }
   if(X.length<3)return [poly];
   if(Y.length>=3)ext.push(Y);a=X;
  }
  return ext;
 }
 const I=MW.clone().invert();let cuts=0;
 const emit=(q)=>{const A=world(T,q).applyMatrix4(I);P.push(A.x,A.y,A.z);let k=3;if(U){Uvs.push(...q.slice(k,k+2));k+=2;}if(V){Vs.push(...q.slice(k,k+3));k+=3;}if(C)Cs.push(...q.slice(k,k+3));};
 for(let i=0,L=idx?.count??ps.count;i<L;i+=3){
  const a=[0,1,2].map(k=>from(idx?.getX(i+k)??(i+k)));
  let old=[a],changed=false;
  for(const t of mask)old=old.flatMap(x=>{const k=peel(x,t);if(k[0]!==x)changed=true;return k;});
  if(changed)cuts++;
  for(const t of old)for(let j=1;j<t.length-1;j++){
   const u=t[j].map((z,k)=>z-t[0][k]),v=t[j+1].map((z,k)=>z-t[0][k]);
   if(Math.hypot(u[0]*v[1]-u[1]*v[0],u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2])<1e-10)continue;
   emit(t[0]);emit(t[j]);emit(t[j+1]);
  }
 }
 if(!cuts)return {cuts};
 const next=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(P,3));
 if(U)next.setAttribute('uv',new T.Float32BufferAttribute(Uvs,2));
 if(V){next.setAttribute('normal',new T.Float32BufferAttribute(Vs,3));next.normalizeNormals();}else next.computeVertexNormals();
 if(C)next.setAttribute('color',new T.Float32BufferAttribute(Cs,3));
 next.computeBoundingBox();next.computeBoundingSphere();
 return {next,cuts};
}
function mesh(T,parent,name,material,tri,red=false){
 if(!tri.length)throw Error('empty '+name);
 const I=parent.matrixWorld.clone().invert(), P=[],U=[];
 for(const corners of tri)for(const p of corners){
  const u=world(T,p).applyMatrix4(I);P.push(u.x,u.y,u.z);U.push(p[0]*.83,p[1]*.83);
 }
 if(P.some(x=>!Number.isFinite(x)))throw Error('nonfinite '+name);
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(P,3)).setAttribute('uv',new T.Float32BufferAttribute(U,2));
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 const m=new T.Mesh(g,material);m.name=name;
 m.userData={_keepExterior:true,dmuV25Apron:true,dmuV25VisualOnly:true,estimate:true,component_role:red?'walk_surface':'survey_exterior'};
 if(red)m.userData.dmuV25RedPaving=true;
 return m;
}
function shellSections(T,a){
 const b=a.map(q=>[q[0],q[1],Math.max(q[2]-.162,16.24)]);
 const c=a.map(q=>[q[0]-.003,q[1],18.073]);
 const faces=[];
 for(let i=1;i<a.length;i++){
  const k=i-1;
  const [l,m,n,o]=[b[k],b[i],c[i],c[k]];
  faces.push([l,m,n],[l,n,o]); // wall normal faces up-path, takes the existing grey colour
 }
 return faces;
}
export function apply(T,root){
 if(root.userData[KEY])return root.userData[KEY];
 try{
  if(!root.userData.dmuV23RampTransition?.applied||!root.userData.dmuV23H7RearSkin?.applied)throw Error('v24 route / facade anchors not present');
  root.updateWorldMatrix(true,true);
  const X=new Map(),M=new Map(),soil=new Map(),skins=[];
  root.traverse(q=>{
   const k=q.userData._sourceIndex;
   if(names[k]&&!X.has(k))X.set(k,q);
   if(q.isMesh&&q.name==='회색 뒷면 · 아랫단')skins.push(q);
  });
  for(const [k,v] of Object.entries(names)){
   const z=X.get(+k);
   if(!z||![z.name,z.userData._sourceName,z.userData['부위']].some(n=>n?.includes(v)))throw Error('wrong source '+k);
   const list=(z.isMesh?[z]:z.children.filter(o=>o.isMesh&&o.userData._sourceIndex===undefined)).filter(o=>o.geometry?.attributes.position);
   if(!list.length||list.some(q=>Array.isArray(q.material)))throw Error('source primitive mismatch '+k);
   if([5070,5071,5080].includes(+k))soil.set(+k,list);
   else if(list.length!==1)throw Error('source primitive mismatch '+k);
   M.set(+k,list[0]);
  }
  if(skins.length!==1||skins[0].material.color.getHexString()!=='817377')throw Error('lower grey wall changed');
  const red=M.get(4491),v=new T.Vector3(),P=red.geometry.attributes.position;
  function nearAnchor(row){
   for(let k=0;k<P.count;k++)if(v.fromBufferAttribute(P,k).applyMatrix4(red.matrixWorld).distanceTo(world(T,row))<.008)return true;
   return false;
  }
  if(![from,turn,end].every(nearAnchor))throw Error('brick apron survey changed');
  const rear=skins[0], H=rear.geometry.attributes.position;
  if(![...Array(H.count).keys()].some(i=>v.fromBufferAttribute(H,i).applyMatrix4(rear.matrixWorld).distanceTo(world(T,[wallS(baseN),baseN,18.05]))<.008))throw Error('rear wall toe anchor moved');

  // The unchanged old edge remains the shared elevation reference. Author a
  // continuous infill only towards the photographed closed shutter and the
  // building toe; the old path centerline and both stair approaches stay.
  const a=old(88.336),b=old(89.1),m=old(91.35),c=old(94.0909);
  const B=[[a,a],
    [b,[89.10,9.641,16.939]],
    [m,[91.35,9.660,16.834]],
    [turn,[turn[0],9.660,16.745]],
    [c,W3],
    [end,end]];
  // Ordinary strips until S93.25; the last triangular area follows the
  // existing wall obliquely then joins the same covered apron corner.
  const fill=[];
  for(let i=1;i<4;i++){
   const [a,b]=B[i-1],[c,d]=B[i];
   addTriangle(fill,[a,c,d]);addTriangle(fill,[a,d,b]);
  }
  const pin=[turn,[turn[0],9.66,16.745],W3,W2,W1,W0,c];
  for(const t of T.ShapeUtils.triangulateShape(pin.map(p=>new T.Vector2(p[0],p[1])),[]))addTriangle(fill,t.map(k=>pin[k]));
  const tip=[c,W0,end];
  // last old corner only if the new wall is outward of the exact old edge
  if(W0[1]>c[1]+.0001)addTriangle(fill,tip);
  if(fill.length<5)throw Error('could not triangulate apron');

  const lay=[],edgeBed=[];
  // A 17 mm underlap is below both surfaces and closes packed quantization
  // hairlines. Only the new shoulder is tagged for the companion paver pass.
  const bed=[a,b,m,turn,c,...(W0[1]>c[1]?[end]:[])];
  for(let j=1;j<bed.length;j++){
   const u=bed[j-1],v=bed[j], z=q=>[q[0],q[1]-.059,q[2]-.017],r=q=>[q[0],q[1]+.059,q[2]-.017];
   addTriangle(edgeBed,[z(u),z(v),r(v)]);addTriangle(edgeBed,[z(u),r(v),r(u)]);
  }
  const visualHost=M.get(4543); // Not a navigation-source ancestor.
  lay.push([visualHost,mesh(T,visualHost,'6호관에서 7호관 셔터 앞까지 · 끊김 없는 벽돌 어깨',red.material,fill.map(signedUp),true)]);
  lay.push([visualHost,mesh(T,visualHost,'벽돌 참 맞댐 틈 · 보이지 않는 받침',red.material,edgeBed.map(signedUp))]);
  // Floor meets a narrow edge at the facade, not the old blanket of raw terrain.
  const toe=[];
  for(let j=1;j<wallLine.length;j++){
   const a=wallLine[j-1],b=wallLine[j],lip=q=>[q[0]-.105,q[1],q[2]+.017],wall=q=>[q[0]-.013,q[1],q[2]+.024];
   addTriangle(toe,[lip(a),lip(b),wall(a)]);addTriangle(toe,[wall(a),lip(b),wall(b)]);
  }
  lay.push([visualHost,mesh(T,visualHost,'셔터 옆 회색 벽 발치 · 얇은 콘크리트 턱',M.get(4543).material,toe.map(signedUp))]);
  // The gray H7 wing deliberately leaves an underside into the lower terrain
  // in the old model. Close only the exposed stretch evidenced in the crop.
  const foot=shellSections(T,wallLine);
  foot.push(...shellSections(T,[[96.48,5.896,16.401],W0]));
  lay.push([rear,mesh(T,rear,'7호관 회색 벽 · 바닥까지 붙는 기존 기단과 되돌이',rear.material,foot)]);
  // Apron repair not a slope overlay: carve just the triangles judged above
  // the brick+toe, down into the support. No blanket fill into the dark well.
  const existing=(lo,hi)=>{const a=old(lo),b=old(hi),c=[a[0],6.2,a[2]],d=[b[0],6.12,b[2]];return [[a,c,d],[a,d,b]];};
  const terrainMask=fill.concat(toe,edgeBed,existing(88.341,91.5),existing(91.5,93.245));
  const ch=[],cuts={};
  for(const id of [5070,5071,5080]){
   cuts[id]=0;
   for(const q of soil.get(id)){const {next,cuts:k}=undercut(T,q,terrainMask); cuts[id]+=k;if(next)ch.push([q,next]);}
  }
  if(!(cuts[5071]>0))throw Error('the registered outer terrain no longer covers the apron');
  for(const [q,g] of ch){q.geometry=g;q.userData._keepExterior=true;}
  for(const [q,x] of lay)q.add(x);
  root.updateWorldMatrix(true,true);
  return root.userData[KEY]={applied:true,estimate:true,areaM2:+fill.reduce((a,x)=>a+Math.abs(cross(...x))/2,0).toFixed(3),
   brickTriangles:fill.length,trimmedSourceTriangles:cuts,endpoint:[[88.336,8.35],[96.267,3.043]],
   replacedLowerGapAt:[94.091,5.866,9.660,18.073],scope:'only shutter-side brick shoulder, thin toe and closed lower facade; old pavement, rail, stairs, gate, aperture, shutter, upper hall and interiors retained',
   nav:'visual-only outside existing approved corridor; no changes to its height/width or routing',
   evidence:'38/39/45 and 161201/161205/161215 photos; 161227 0–16s, court→7 23.5–33.5s plus reverse 7→gate 8–13s; matched v24 screenshot 200239.'};
 }catch(e){return {applied:false,reason:String(e?.message||e)};}
}
