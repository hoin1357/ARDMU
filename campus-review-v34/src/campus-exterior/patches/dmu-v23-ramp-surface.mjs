/**
 * v23 narrow paving closure; apply after the v21 6–7 module. No baseline edits or navigation changes.
 * Registered to v22 first-person screenshot, photo 38/39, the original 농구장에서7호관가는길.mp4
 * (24–29.5 s) and 7호관에서후문가는길.mp4 (8–12.5 s). Surface proportions inferred.
 * The long black stripe, hedge, parapet, lower grate/well and both original red paving slabs are retained.
 */
const KEY='dmuV23RampTransition',A=[-67.82,112.43],D=[-.9743760753623417,.22492501808709525],S=[.22492501808709525,.9743760753623417];
const req={
 4491:'셔터 앞 벽돌 포장',4688:'붉은 벽돌 보행면',4931:'경사로 가장자리까지 드러난 흙',
 4932:'낮은 콘크리트 연석',4939:'벽돌길에서 첫 디딤까지',5070:'6호관 뒤쪽 · 긴 보도',
 5071:'7호관 남쪽 · 외부 포장',5080:'건물 사이 외부 마당과 보행 공간'
};
const xy=(p,q,k)=>p.map((v,i)=>v+(q[i]-v)*k);
const w=(T,p)=>new T.Vector3(A[0]+p[0]*D[0]+p[1]*S[0],p[2],-A[1]-p[0]*D[1]-p[1]*S[1]);
const sn=v=>{const x=v.x-A[0],y=-v.z-A[1];return [x*D[0]+y*D[1],x*S[0]+y*S[1],v.y];};
const cr=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const lower0=[42.4279441,5.8595691,16.38314],lower1=[86.8351308,5.8539683,16.92];
const D0=[81.242743,7.4712678,17.47],D1=[86.276076,5.8982073,16.94],D2=[91.5041797,4.4175764,16.67];
const curb0=[75.306874,6.182664,16.858],curb1=[81.5195249,6.5583398,16.923];
const at=(s,a,b)=>xy(a,b,(s-a[0])/(b[0]-a[0]));
const rear=s=>at(s,lower0,lower1);
const out=s=>s<=D1[0]?at(s,D0,D1):at(s,D1,D2);
const foot=75.1559,hedgeEnd=81.51954;
let exteriorEnd=0;
{
 const a=D1[0],b=D1[0]+.40,m=out(a)[1]-rear(a)[1],n=out(b)[1]-rear(b)[1];
 exteriorEnd=a+(b-a)*m/(m-n);
}
function strips(){
 const tris=[];
 function add(a,b,c){
  if(Math.abs(cr(a,b,c))<1e-8)return;
  if(cr(a,b,c)<0)[b,c]=[c,b];
  tris.push([a,b,c]);
 }
 function band(rows){
  for(let i=1;i<rows.length;i++){
   const [a,c]=rows[i-1],[b,d]=rows[i];add(a,b,d);add(a,d,c);
  }
 }
 const K=[];
 const m=(s,n,h)=>[s,n,h];
 // The documented low triangular hedge ends here. Pave to the outside of
 // its existing curb, not on top of the soil or a railing or negative space.
 for(const u of [foot,curb0[0],76.1,77.0,78.3,79.7,80.85,hedgeEnd]){
  let n,uH;
  if(u===foot){n=6.181329;uH=16.758;}else{const c=at(u,curb0,curb1);n=c[1];uH=c[2]-.077;}
  K.push([rear(u),m(u,n,uH)]);
 }
 band(K);
 // Wedge seen from the marked eye: both photographed red surfaces have
 // misaligned surveyed outlines, not an actual ditch between those floors.
 // Share the old front curb's end and roll across to the shutter apron.
 function mainRow(u){
  const i=rear(u),o=out(u);
  // The first row goes behind the visible hedge only, then grades into one
  // sheet; heights at both old brick faces remain exact.
  const t=Math.min(1,(u-hedgeEnd)/1.07),n=K.at(-1)[1][1]*(1-t)+(i[1]+(o[1]-i[1])*.47)*t;
  const blend=Math.max(0,(n-i[1])/(o[1]-i[1]));
  const h=K.at(-1)[1][2]+(i[2]+blend*(o[2]-i[2])-K.at(-1)[1][2])*t;
  return [i,[u,n,h],o];
 }
 const broad=[hedgeEnd,81.78,82.12,82.61,83.06,83.52,84.02,84.55,85.18,85.75,D1[0],exteriorEnd];
 for(let i=1;i<broad.length;i++){
  const a=mainRow(broad[i-1]),b=mainRow(broad[i]);
  // At the measured tips the two faces' plan positions coincide and are
  // separated by about 1.3 cm in height; close vertically only there.
  if(i===broad.length-1)b[1]=xy(b[0],b[2],.5);
  for(let j=1;j<a.length;j++){add(a[j-1],b[j-1],b[j]);add(a[j-1],b[j],a[j]);}
 }
 // Small brick return behind the far end of the hedge. Stop outside the
 // documented open soil edge n=6.82834; no clipping of existing planting.
 band([[ [D0[0],7.031,17.078],D0 ],
       [ [hedgeEnd,6.833,17.040],out(hedgeEnd) ]]);
 return tris;
}
// Only an underlap, 19 mm below the photographed finish. After the
// distinct paving triangles compress to centimetre quantization these
// two hidden supports close hairlines without offsetting either deck.
function jointBeds(){
 const z=[];
 for(const R of [[rear(foot),rear(exteriorEnd)],[out(D0[0]),out(D1[0]),out(exteriorEnd)]]){
  const q=p=>[[p[0],p[1]-.021,p[2]-.019],[p[0],p[1]+.021,p[2]-.019]];
  for(let i=1;i<R.length;i++){
   const [a,b]=q(R[i-1]),[c,d]=q(R[i]);z.push([a,c,d],[a,d,b]);
  }
 }
 return z;
}
function sample(T,o,s,n,floor){
 return new T.Raycaster(w(T,[s,n,floor+.018]),new T.Vector3(0,-1,0),0,.036)
  .intersectObject(o,false)[0]?.point.y;
}
function subtractGround(T,o,poly){
 const g=o.geometry,p=g.getAttribute('position'),u=g.getAttribute('uv'),v=g.getAttribute('normal'),idx=g.index,M=o.matrixWorld,I=M.clone().invert(),m=new T.Vector3();
 const pack={p:[],u:[],v:[]};let trims=0;
 function from(i){return sn(m.fromBufferAttribute(p,i).applyMatrix4(M)).concat(u?[u.getX(i),u.getY(i)]:[0,0],v?[v.getX(i),v.getY(i),v.getZ(i)]:[0,1,0]);}
 function emit(a){const q=w(T,a).applyMatrix4(I);pack.p.push(q.x,q.y,q.z);pack.u.push(a[3],a[4]);const h=Math.hypot(...a.slice(5,8))||1;pack.v.push(a[5]/h,a[6]/h,a[7]/h);}
 const masks=poly.map(([a,b,c])=>{
  const area=cr(a,b,c);
  const h=p=>a[2]+(cr(a,p,c)*(b[2]-a[2])+cr(a,b,p)*(c[2]-a[2]))/area;
  return {s0:Math.min(a[0],b[0],c[0]),s1:Math.max(a[0],b[0],c[0]),n0:Math.min(a[1],b[1],c[1]),n1:Math.max(a[1],b[1],c[1]),
  f:[p=>cr(a,b,p),p=>cr(b,c,p),p=>cr(c,a,p),p=>p[2]-h(p)+.027,p=>17.89-p[2]]};
 });
 function cut(q,m){
  if(q.every(p=>p[0]<m.s0)||q.every(p=>p[0]>m.s1)||q.every(p=>p[1]<m.n0)||q.every(p=>p[1]>m.n1)||
     q.every(p=>p[2]<16.16)||q.every(p=>p[2]>17.89))return [q];
  let keep=q,rest=[];
  for(const f of m.f){
   const pos=[],neg=[];let a=keep.at(-1),sa=f(a);
   for(const b of keep){
    const sb=f(b);
    if((sa>=0)!==(sb>=0)){
     const y=xy(a,b,Math.min(1,Math.max(0,sa/(sa-sb))));pos.push(y);neg.push(y);
    }
    if(sb>=0)pos.push(b);else neg.push(b);
    a=b;sa=sb;
   }
   if(neg.length>=3)rest.push(neg);
   if(pos.length<3)return [q];
   keep=pos;
  }
  trims++;return rest;
 }
 for(let i=0;i<(idx?.count??p.count);i+=3){
  let q=[[0,1,2].map(k=>from(idx?.getX(i+k)??i+k))];
  for(const f of masks)q=q.flatMap(a=>cut(a,f));
  for(const a of q)for(let j=1;j<a.length-1;j++){
   const x=w(T,a[j]).sub(w(T,a[0])),y=w(T,a[j+1]).sub(w(T,a[0]));
   if(x.cross(y).lengthSq()<1e-15)continue;
   emit(a[0]);emit(a[j]);emit(a[j+1]);
  }
 }
 if(trims===0)return {trims};
 const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(pack.p,3));h.setAttribute('uv',new T.Float32BufferAttribute(pack.u,2));h.setAttribute('normal',new T.Float32BufferAttribute(pack.v,3));h.computeBoundingBox();h.computeBoundingSphere();
 return {geometry:h,trims};
}
export function apply(T,root){
 if(root.userData[KEY])return root.userData[KEY];
 if(!root.userData.dmuV21H67Returns?.seamApplied)return {applied:false,reason:'apply registered v21 H6–H7 route first'};
 try{
  root.updateWorldMatrix(true,true);
  const objs=new Map(),M={};root.traverse(o=>{const k=o.userData?._sourceIndex;if(req[k]&&!objs.has(k))objs.set(k,o);});
  for(const [k,label] of Object.entries(req)){
   const obj=objs.get(+k),a=[];
   if(!obj||!(obj.userData['부위']||obj.userData._sourceName||obj.name).includes(label))throw Error('misregistered source '+k);
   obj.traverse(o=>{if(o.isMesh&&!o.userData.dmuV18PathPart&&!o.userData.dmuV21Seam&&o.geometry?.getAttribute('position'))a.push(o);});
   if(!a.length)throw Error('missing geometry '+k);
   M[k]=a;
  }
  // Fail closed when original pavement surfaces do not match these surveyed anchor heights.
  const B0=sample(T,M[4688][0],80.8,5.60,16.847),B1=sample(T,M[4491][0],83.8,7.14,17.2144);
  if(!B0||!B1)throw Error('pavement edge anchors moved');
  const tris=strips(),report={},changes=[];
  for(const i of [5070,5071,5080]){
   report[i]=0;for(const o of M[i]){
    const a=subtractGround(T,o,tris);
    report[i]+=a.trims;if(a.geometry)changes.push([o,a.geometry]);
   }
  }
  const base=M[5070][0],I=base.matrixWorld.clone().invert(),P=[],U=[];
  const beds=jointBeds();
  // s/n reverses Blender XY handedness. Swap winding for world-up
  // light; the un-swapped face showed a false dark step in 1st person.
  for(const f of [...tris,...beds])for(const q of [f[0],f[2],f[1]]){
   const p=w(T,q).applyMatrix4(I);P.push(p.x,p.y,p.z);U.push(q[0]*.87,q[1]*.87);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.computeVertexNormals();g.computeBoundingSphere();
  if(g.attributes.position.count<3||g.attributes.position.array.some(v=>!Number.isFinite(v)))throw Error('junction geometry malformed');
  const n=new T.Mesh(g,M[4688][0].material);n.name='6호관 위 붉은길과 7호관 셔터 앞 바닥 사이 적벽돌 접속';
  n.userData={_keepExterior:true,dmuV23RampTransition:true,dmuV23VisualOnly:true,component_role:'walk_surface'};
  for(const [o,g] of changes){o.geometry=g;o.userData._keepExterior=true;}
  base.add(n);root.updateWorldMatrix(true,true);
  const area=tris.reduce((a,p)=>a+.5*cr(...p),0);
  const result={applied:true,kind:'visual brick transition',sourceIds:[4688,4491,4932,4939],groundTrims:report,
    addedTriangles:tris.length+beds.length,areaM2:+area.toFixed(3),footprintSN:[[foot,5.85],[+exteriorEnd.toFixed(3),7.471]],
    kept:'both old paving decks, stripe, bank, gate, lightwell, indoor and v22 navigation; restore discontinuity only',
    evidence:'site photos 38 and 39 plus owner walking videos 7→rear 8.0–12.5 s and court→7 24–29.5 s'};
  root.userData[KEY]=result;return result;
 }catch(e){return {applied:false,reason:String(e?.message||e)};}
}
export const surveyFootprintTest=strips();

