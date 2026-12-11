/**
 * User exterior review v18: 6 rear walk / 7 access. Use instead of v16 h67.
 * Anchors = released source GLB, Blender metres [easting,northing,height].
 * Validation cues: field photos 33,36–41,45,46; 7호관에서후문가는길.mp4
 * 00:00–08, 00:19–28.5; 농구장에서7호관가는길.mp4 00:17–19,
 * 00:23.5–29.5, 00:32.5–52.5. Sizes not a site survey.
 */
const TAG='dmuV18Hall67Path';
const BASE=[-67.82,112.43];
const D=[-.9743760753623417,.22492501808709525],N=[.22492501808709525,.9743760753623417];
const req={
 4412:'거친 화강석 석축',4491:'셔터 앞 벽돌 포장',4492:'경사로의 측면 마감',4493:'콘크리트 오르막의 가로 홈',
 4517:'옆문 돌기둥',4518:'주택 경계 블록담',4521:'철문 가로살',4522:'철문 세로살',
 4682:'계단 옆 자연석 석축',4683:'난간 손스침',4685:'담장 상부 도로 쪽 면',4686:'담장 상부 황회색 블록',4687:'담장 회색 덮개',
 4688:'붉은 벽돌 보행면',4689:'직선 계단 디딤',4690:'석축 상단',4691:'석축 앞 보행로 상단',
 4694:'자연석 석축 뒤쪽 마감',4695:'직선 계단 양옆 콘크리트 턱',
 4931:'경사로 가장자리까지 드러난 흙',4937:'경사로와 만나는 참',
 4938:'두 번째 계단 디딤',4939:'벽돌길에서 첫 디딤까지',4940:'화단 옆 낮은 계단 옆돌',
 5080:'건물 사이 외부 마당과 보행 공간',5071:'7호관 남쪽 · 외부 포장',5070:'6호관 뒤쪽 · 긴 보도'
};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const interp=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const s3=(s,n,h)=>[BASE[0]+D[0]*s+N[0]*n,BASE[1]+D[1]*s+N[1]*n,h];
const unlocal=p=>{const x=p[0]-BASE[0],y=p[1]-BASE[1];return [D[0]*x+D[1]*y,N[0]*x+N[1]*y,p[2]];};
const fwd=(T,p)=>new T.Vector3(p[0],p[2],-p[1]);
const inv=p=>[p.x,-p.z,p.y];
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const ringArea=p=>p.reduce((a,q,i)=>{const r=p[(i+1)%p.length];return a+q[0]*r[1]-r[0]*q[1];},0);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function gbuild(T,host){
 const inverse=host.matrixWorld.clone().invert(),pts=[],uv=[];
 const pt=p=>{const W=fwd(T,p).applyMatrix4(inverse);pts.push(W.x,W.y,W.z);uv.push((p[0]+p[1])*.64,p[2]*.7);};
 function tri(a,b,c){if(fwd(T,b).sub(fwd(T,a)).cross(fwd(T,c).sub(fwd(T,a))).lengthSq()<1e-14)return;pt(a);pt(b);pt(c);}
 const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
 function up(p){
  if(ringArea(p)<0)p=[...p].reverse();
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(p.map(v=>new T.Vector2(v[0],v[1])), []))tri(p[a],p[b],p[c]);
 }
 function stroke(rings){
  const m=r=>r[0].map((_,k)=>r.reduce((v,q)=>v+q[k],0)/r.length);
  const d=fwd(T,m(rings.at(-1))).sub(fwd(T,m(rings[0])));
  const [a,b,c]=rings[0].map(p=>fwd(T,p));
  if(b.sub(a).cross(c.sub(a)).dot(d)<0)rings=rings.map(r=>[...r].reverse());
  const R=rings[0],E=rings.at(-1);
  for(let i=1;i<R.length-1;i++){tri(R[0],R[i+1],R[i]);tri(E[0],E[i],E[i+1]);}
  for(let i=1;i<rings.length;i++)for(let j=0;j<R.length;j++){
   const k=(j+1)%R.length;quad(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]);}
 }
 function strips(along,stations){
  stroke(stations.map(([s,b,h,x,y])=>{const p=(t,z)=>along?s3(s,t,z):s3(t,s,z);return [p(x,b),p(y,b),p(y,h),p(x,h)];}));
 }
 function wall(rows,width,sign=1){
  stroke(rows.map((r,i)=>{
   const [x,y,b,h]=r, a=rows[Math.max(0,i-1)],z=rows[Math.min(i+1,rows.length-1)];
   const dx=z[0]-a[0],dy=z[1]-a[1],L=Math.max(1e-9,Math.hypot(dx,dy));
   return [[x,y,b],[x+dy/L*width*sign,y-dx/L*width*sign,b],[x+dy/L*width*sign,y-dx/L*width*sign,h],[x,y,h]];
  }));
 }
 function rod(a,b,r){
  const H=fwd(T,b).sub(fwd(T,a)).normalize(),side=new T.Vector3(0,1,0);
  if(Math.abs(side.dot(H))>.98)side.set(1,0,0);
  side.cross(H).normalize();const e=H.clone().cross(side).normalize();
  stroke([a,b].map(p=>Array.from({length:6},(_,k)=>{const c=k*Math.PI/3;return inv(fwd(T,p).addScaledVector(side,r*Math.cos(c)).addScaledVector(e,r*Math.sin(c)));})));
 }
 function out(){
  const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pts,3));b.setAttribute('uv',new T.Float32BufferAttribute(uv,2));b.computeVertexNormals();b.computeBoundingBox();b.computeBoundingSphere();return b;
 }
 return {tri,quad,up,stroke,strips,wall,rod,out};
}
function warp(T,o,fn){
 const m=o.matrixWorld,im=m.clone().invert(),p=o.geometry.clone(),a=p.getAttribute('position'),q=new T.Vector3();
 for(let i=0;i<a.count;i++){
  q.fromBufferAttribute(a,i).applyMatrix4(m);
  q.copy(fwd(T,fn(inv(q)))).applyMatrix4(im);
  a.setXYZ(i,q.x,q.y,q.z);
 }
 p.computeVertexNormals();p.computeBoundingBox();p.computeBoundingSphere();return p;
}
// Subtract convex plan masks only from known ground materials, preserving surrounding terrain,
// and avoid cutting substrate underneath unrelated elevations. UV interpolation kept.
function trimTerrain(T,o,masks){
 const g=o.geometry,p=g.getAttribute('position'),u=g.getAttribute('uv'),ind=g.index;
 const M=o.matrixWorld,iv=M.clone().invert(),N0=g.getAttribute('normal'),cp=new T.Vector3();
 const attr={p:[],n:[],u:[]};let cuts=0;
 function load(i){const P=inv(cp.fromBufferAttribute(p,i).applyMatrix4(M));
  return P.concat(u?[u.getX(i),u.getY(i)]:[0,0],N0?[N0.getX(i),N0.getY(i),N0.getZ(i)]:[0,1,0]);}
 function save(v){
  const a=fwd(T,v).applyMatrix4(iv);attr.p.push(a.x,a.y,a.z);attr.u.push(v[3],v[4]);
  const n=Math.hypot(v[5],v[6],v[7])||1;attr.n.push(v[5]/n,v[6]/n,v[7]/n);
 }
 const aa=masks.map(({poly,lo,hi})=>{
  const rev=ringArea(poly)<0?[...poly].reverse():poly;
  return {poly:rev,lo,hi,minX:Math.min(...rev.map(p=>p[0])),maxX:Math.max(...rev.map(p=>p[0])),minY:Math.min(...rev.map(p=>p[1])),maxY:Math.max(...rev.map(p=>p[1]))};
 });
 function subtract(verts,m){
  if(verts.every(a=>a[0]<m.minX)||verts.every(a=>a[0]>m.maxX)||verts.every(a=>a[1]<m.minY)||verts.every(a=>a[1]>m.maxY)||verts.every(a=>a[2]<m.lo)||verts.every(a=>a[2]>m.hi)) return [verts];
  const misses=[];let keep=verts;
  const funcs=m.poly.map((a,k)=>(q)=>cross(a,m.poly[(k+1)%m.poly.length],q));
  funcs.push(q=>q[2]-m.lo,q=>m.hi-q[2]);
  for(const f of funcs){
   const pos=[],neg=[];let a=keep.at(-1),da=f(a);
   for(const b of keep){
    const db=f(b);
    if((da>1e-7)!==(db>1e-7)){
     const mid=interp(a,b,clamp(da/(da-db)));pos.push(mid);neg.push(mid);
    }
    if(db>1e-7)pos.push(b);else neg.push(b);
    a=b;da=db;
   }
   if(neg.length>=3)misses.push(neg);
   keep=pos;
   if(keep.length<3)return [verts]; // no intersection, retain the exact original.
  }
  cuts++;
  return misses;
 }
 for(let i=0;i<(ind?.count??p.count);i+=3){
  let faces=[[0,1,2].map(k=>load(ind?ind.getX(i+k):i+k))];for(const m of aa)faces=faces.flatMap(f=>subtract(f,m));
  for(const q of faces)for(let j=1;j<q.length-1;j++){
   const a=q[0],b=q[j],c=q[j+1];
   if(fwd(T,b).sub(fwd(T,a)).cross(fwd(T,c).sub(fwd(T,a))).lengthSq()<1e-15)continue;
   save(a);save(b);save(c);
  }
 }
 if(!cuts)return {geometry:null,cuts};
 const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(attr.p,3));h.setAttribute('uv',new T.Float32BufferAttribute(attr.u,2));h.setAttribute('normal',new T.Float32BufferAttribute(attr.n,3));h.computeBoundingBox();h.computeBoundingSphere();return {geometry:h,cuts};
}
function rear(s){return 12.84+(s-4.118)/82.717+1.54*clamp((s-30.462)/4.939)+1.54*clamp((s-37.489)/4.939);}
const gateShift=[-3.09,-13.22,-2.216];
const G0=[-134.991,138.28,18.53],G1=[-134.256,142.58,18.55];
const BRIDGE=[[86.835,3.295,16.920],[92.48763,2.99607,16.400],[91.50417,4.41758,16.670],[86.27607,5.89821,16.940],[86.835,5.861,16.920]].map(q=>s3(...q));
export const cameras={
 fork:{eye:[-131.2,28.75,-134.35],target:[-139.2,18.75,-142.45]},
 route:{eye:s3(64.3,4.67,18.4),target:s3(73.45,6.62,17.95)},
 gate:{eye:[-139.7,20.0,-139.48],target:[-134.65,19.35,-141.42]},
 step:{eye:[-139.1,19.90,-133.1],target:[-136.7,18.68,-139.65]}
};
for(const key of ['eye','target']){const x=cameras.route[key];cameras.route[key]=[x[0],x[2],-x[1]];}
export function apply(T,root){
 if(root.userData[TAG])return root.userData[TAG];
 if(root.userData.dmuV16Hall67Path)return {applied:false,reason:'replace v16 H6–7 module, never stack it'};
 try {
  root.updateWorldMatrix(true,true);
  const nodes=new Map();root.traverse(o=>{const i=o?.userData?._sourceIndex;if(Number.isInteger(i)&&req[i]&&!nodes.has(i))nodes.set(i,o);});
  const O={},multi={},owner=new Map(),polyMeshes=new Set([4517,4521,4522,5080,5070,5071,4412]);
  for(const [k,key] of Object.entries(req)){
   const n=nodes.get(+k),m=[];n?.traverse(o=>{if(o.isMesh&&o.geometry?.getAttribute('position'))m.push(o)});
   const name=n?.userData['부위']||n?.userData._sourceName||n?.name||'';
   if((+k===4521||+k===4522)&&!n)continue; // The preceding photo pass coalesces these two originals.
   if(!name.includes(key)||!m.length||(!polyMeshes.has(+k)&&m.length!==1)||m.some(o=>Array.isArray(o.material)))
    throw Error('wrong source '+k+' | '+name+' | '+m.length+' primitive(s)');
   O[k]=m[0];multi[k]=m;m.forEach(o=>owner.set(o,+k));
  }
  for(const [key,p] of [[4689,[-108.416,13.138,-127.683]],[4938,[-139.654,16.758,-138.707]],[4517,[-132.112,20.740,-156.010]]]){
   O[key].geometry.computeBoundingBox();const min=O[key].geometry.boundingBox.clone().applyMatrix4(O[key].matrixWorld).min;
   if(min.distanceTo(new T.Vector3(...p))>.075)throw Error('registration mismatch '+key);
  }
  const cuts={};const changes=new Map(),append=[];
  const add=(i,g,j,label,material)=>append.push([O[i],g.out(),material??O[j].material,label]);
  const set=(i,g)=>changes.set(O[i],g);
  const arr=JSON.parse(nodes.get(4493).userData.zone5_walk_quads);
  if(arr.length!==11||arr.at(-1)[1][1]<155.4)throw Error('wrong ramp rip strips');
  const rim=[ [arr[0][0],arr[0][3]], ...arr.map(q=>[q[1],q[2]]) ];
  // The drive view at 45.5 s shows a full-width uphill lane, not the buried
  // strip under the relocated top planter's retaining wall.
  const topLeft=y=>-145.24+(y-150.60)*(.55/4.82);
  for(let i=5;i<rim.length;i++){
   const p=rim[i][1];p[0]=Math.max(p[0],topLeft(p[1])+.012);
  }
  const R=rim[2], E=R.map((p,i)=>interp(p,rim[3][i],.655));
  E.forEach(p=>p[2]=18.77);
  const apron=[R[0],G0,G1,E[0]];
  // Turn region: one horizontal plane where both branches meet. The grooves
  // turn with the branches; the closed iron gate does not lie on the uphill path.
  const ramp=gbuild(T,O[4493]),grooves=gbuild(T,O[4493]),apronSupport=gbuild(T,O[4493]);
  const seam=new T.MeshStandardMaterial({color:'#757871',side:T.DoubleSide,roughness:.97});
  function ribbon(a,b){
   const N=Math.max(1,Math.round((distance(a[0],b[0])+distance(a[1],b[1]))/.32));
   for(let j=0;j<N;j++){
    function row(t,depth=0){return [0,1].map(k=>{const p=interp(a[k],b[k],(j+t)/N);p[2]-=depth;return p;});}
    let p=row(0),q=row(.93),s=row(1,.006),t=row(1);
    ramp.up([p[0],q[0],q[1],p[1]]);
    grooves.up([q[0],s[0],s[1],q[1]]);
    grooves.quad(s[0],t[0],t[1],s[1]);
   }
  }
  const joinLow=rim[0].map((p,i)=>{const q=interp(p,rim[1][i],.89);q[2]=18.518;return q;});
  const rings=[rim[0],joinLow,...rim.slice(1,3),E,...rim.slice(3)];
  for(let i=1;i<rings.length;i++)ribbon(rings[i-1],rings[i]);
  // Symmetric row across the off-axis gate apron. Taper to the actual ramp
  // edge without introducing a lip at the short-flight access.
  ribbon([R[0],E[0]],[G0,G1]);
  const fill=gbuild(T,O[4937]);
  const shortStairEdge=[[-138.87720,138.70679,18.518],[-136.40280,138.13322,18.518]];
  // A triangular footprint cut-out was exported here. Use the real
  // rectangular foot transfer and trim back the other two layers accordingly.
  const e0=rim[1][0],e1=R[0],a=shortStairEdge[0],b=shortStairEdge[1];
  // Only the triangular part outside the flat ramp is missing. A full
  // rectangle here coplanar-overlaps the ramp, and the tread/ramp edges cross.
  const crossing=(a,b,c,d)=>{
   const dx=b[0]-a[0],dy=b[1]-a[1],rx=d[0]-c[0],ry=d[1]-c[1];
   const t=((c[0]-a[0])*ry-(c[1]-a[1])*rx)/(dx*ry-dy*rx);
   return interp(a,b,t);
  };
  const join=[crossing(a,b,e0,e1),b,crossing(b,b.map((v,i)=>v+(N[i]??0)),e0,e1)];
  fill.up(join);
  // Main ramp slab takes priority at its shared seam; never overlap the platform.
  // Small grade curb under the gate and outside edges gives the apron thickness.
  apronSupport.wall([[...G0.slice(0,2),17.91,18.53],[...G1.slice(0,2),18.01,18.55]],.16,-1);
  apronSupport.wall([[...R[0].slice(0,2),18.00,18.518],[...G0.slice(0,2),17.91,18.53]],.20,1);
  apronSupport.wall([[...G1.slice(0,2),18.01,18.55],[...E[0].slice(0,2),18.05,18.77]],.20,1);
  set(4493,ramp.out());set(4937,fill.out());
  add(4493,grooves,4493,'분리 경사로와 철문 앞 참의 가로 홈',seam);
  add(4493,apronSupport,4492,'낮은 참의 노출 단면과 문턱');
  for(const i of [4517,4521,4522])for(const o of multi[i]??[])changes.set(o,warp(T,o,p=>p.map((v,k)=>v+gateShift[k])));
  if(!multi[4521]||!multi[4522]){
   const gathered=[];
   root.traverse(o=>{
    const tag=o.userData||{},label=tag['부위']||o.name;
    if(!o.isMesh||!tag.dmuExteriorPhoto||tag.exteriorBuilding!=='H7'||
       !/닫힌 두짝 철문 틀|철문 원형 살과 긴 고리|철문 칸막이와 곧은 살/.test(label))return;
    o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    if(b.min.x>-132.1&&b.max.x<-130.9&&b.min.z>-156.0&&b.max.z<-151.4&&b.min.y>20.70&&b.max.y<22.55)gathered.push(o);
   });
   if(gathered.length!==3)throw Error('prior photo gate geometry unregistered ('+gathered.length+')');
   gathered.forEach((o,i)=>{owner.set(o,i===0?4521:4522);changes.set(o,warp(T,o,p=>p.map((v,k)=>v+gateShift[k])));});
  }
  const wallBack=gbuild(T,O[4518]),wallCap=gbuild(T,O[4518]);
  // Retire the former false uphill gateway aperture. Preserve the rest of
  // the boundary and connect the actual lower entrance on the back bank.
  wallBack.wall([[-131.902,151.50,20.73,22.54],[-131.166,155.80,20.69,22.50]],.175,1);
  const northWing=[[-134.26,142.58,18.49,20.18],[-133.77,144.84,18.78,20.63],[-132.585,147.50,19.82,21.615]];
  wallBack.wall(northWing,.175,1);
  wallBack.wall([[-134.991,138.28,18.28,20.02],[-135.45,137.35,17.75,19.63]],.17,-1);
  wallCap.wall(northWing.map(([x,y,b,h])=>[x-.035,y,h-.055,h+.036]),.245,1);
  add(4518,wallBack,4518,'철문 옆 주택 경계 담장');add(4518,wallCap,4492,'철문 옆 담장 덮개');
  // Hall6 brick bridge missing between the original model's two approaches.
  const bridge=gbuild(T,O[4688]);bridge.up(BRIDGE);
  add(4688,bridge,4688,'6호관 위 벽돌길에서 덮힌 마당으로 이어지는 보행면');
  // New site cut is limited to the exact new walk surface, not the whole slope.
  const masks=[
   {poly:apron,lo:18.29,hi:19.80},
   ...T.ShapeUtils.triangulateShape(join.map(p=>new T.Vector2(p[0],p[1])),[]).map(i=>({poly:i.map(j=>join[j]),lo:18.48,hi:19.12})),
   ...T.ShapeUtils.triangulateShape(BRIDGE.map(p=>new T.Vector2(p[0],p[1])),[]).map(i=>({poly:i.map(j=>BRIDGE[j]),lo:16.38,hi:17.8}))
  ];
  for(const i of [5080,5070,5071]){
   cuts[i]=0;for(const o of multi[i]){const q=trimTerrain(T,o,masks);if(q.geometry)changes.set(o,q.geometry);cuts[i]+=q.cuts;}
  }
  // Existing surveyed stair dimensions and landing elevations are retained
  // (source work drawing, photo 37 and reverse video). Edge shape is rebuilt.
  const cliffIds=[4682,4685,4686,4687,4690,4694];
  for(const i of cliffIds)set(i,warp(T,O[i],p=>{
   const [s,n,h]=unlocal(p),t=(s-30.462)/(42.428-30.462);
   if(t<=0||t>=1)return p;
   const e=rear(s),linear=rear(30.462)+t*(rear(42.428)-rear(30.462));
   p[2]+=(linear-e)*clamp((h-e)/1.18);
   return p;
  }));
  const first=gbuild(T,O[4695]),rail=gbuild(T,O[4695]),soil=gbuild(T,O[4695]),short=gbuild(T,O[4940]);
  first.strips(true,[[30.462,12.91,14.72,3.015,3.300],[33.74,13.75,14.87,3.015,3.300],[35.401,14.39,15.02,3.015,3.298]]);
  first.strips(true,[[35.401,14.20,14.90,3.015,3.298],[37.489,14.4,15.00,3.015,3.298]]);
  first.strips(true,[[37.489,14.40,16.40,3.015,3.298],[41.05,15.64,16.88,3.015,3.298],[42.428,16.00,17.025,3.015,3.298]]);
  for(const h of [0,.255,.51])rail.rod(s3(34.8,3.146,15.04+h),s3(37.485,3.146,15.36+h),.023);
  for(const s of [34.8,36.08,37.44])rail.rod(s3(s,3.146,14.86),s3(s,3.146,15.55+(s-34.8)*.119),.023);
  const rows=[[30.462,12.91,14.0],[31.10,13.10,14.10],[35.40,14.38,15.42],
   [37.49,14.40,15.64],[40.66,15.28,16.64],[42.428,16.0,17.12]];
  first.strips(true,rows.map(([s,b,h])=>[s,b,h,5.868,5.999]));
  soil.stroke(rows.map(([s,b,h])=>[s3(s,6.0,b),s3(s,6.35,b),s3(s,6.35,h+.012),s3(s,6.0,h-.04)]));
  short.strips(false,[[6.181,16.62,17.18,75.158,75.300],[7.905,17.35,17.91,75.156,75.299],[9.621,18.28,18.57,75.154,75.296]]);
  short.strips(false,[[6.38,16.64,18.30,72.371,72.590],[7.64,17.02,18.50,72.385,72.589],[8.84,17.65,18.69,72.396,72.588],[9.619,18.26,18.95,72.405,72.586]]);
  set(4695,first.out());set(4940,short.out());add(4695,rail,4683,'긴 계단 중간참 흰 난간');add(4695,soil,4931,'긴 계단 옆 돌담 아래 채움');
  // #41 and video 32.5–45.5: the uphill curve runs beside the same
  // stone bed from the shutter area. Match upper court team's y=150.60 seam.
  const stone=gbuild(T,O[4492]),coping=gbuild(T,O[4492]),pipe=gbuild(T,O[4492]),block=gbuild(T,O[4492]);
  const panels=[
   [-145.48,140.93,17.42,20.10],[-143.3,141.07,17.8,20.25],[-141.25,141.23,18.19,20.45],
   [-140.45,141.35,18.39,20.56],[-139.82,141.61,18.52,20.77],[-139.59,142.04,18.61,20.86],
   [-139.66,142.53,18.76,20.91],[-139.94,143.42,18.98,21.0],[-142.75,147.39,20.02,21.92],
   [-145.24,150.60,20.75,22.289]];
  stone.wall(panels,.30,-1);coping.wall(panels.map(([x,y,b,h])=>[x+.019,y-.019,h-.09,h+.02]),.365,-1);
  for(let i=1;i<panels.length;i++){
   const a=panels[i-1],b=panels[i];
   for(const r of [.22,.43,.647])pipe.rod([a[0]-.08,a[1]+.08,a[3]+r],[b[0]-.08,b[1]+.08,b[3]+r],.017);
   const L=distance(a,b),n=Math.max(1,Math.ceil(L/1.41));for(let k=0;k<n;k++){
    const p=interp(a,b,k/n);pipe.rod([p[0]-.08,p[1]+.08,p[3]],[p[0]-.08,p[1]+.08,p[3]+.66],.018);
   }
  }
  add(4492,stone,4412,'셔터 앞에서 상부까지 이어지는 곡선 돌화단 벽');
  add(4492,coping,4492,'돌화단 상단 콘크리트 두겁');
  add(4492,pipe,4683,'돌화단 위 연속 세 줄 난간');
  for(const g of [...changes.values(),...append.map(a=>a[1])]){
   const a=g.getAttribute('position');if(a.count<3||a.array.some(n=>!Number.isFinite(n)))throw Error('empty or non-finite candidate');
  }
  for(const [o,g] of changes){o.geometry=g;o.userData._keepExterior=true;}
  for(const [o,g,m,label] of append){const n=new T.Mesh(g,m);n.name='6~7호관 외부 연결 v18 · '+label;n.userData={_keepExterior:true,dmuV18PathPart:true};o.add(n);}
  root.updateWorldMatrix(true,true);
  const received={applied:true,routeVersion:'v18',changed:[...new Set([...changes.keys()].map(o=>owner.get(o)))],
    appended:append.length,originalTreads:[22,11],newBridgeLengthM:5.65,gateMoveBlenderMetres:gateShift,terrainTriangleTrims:cuts,
    photo:[33,36,37,38,39,40,41,45,46],registration:'site plan plus original video, proportions estimated',
    connection:'rear gate > 2×11 long flight > upper brick lane > (11-step short flight | brick bridge and lower grooved ramp) > shared closed-side-gate fork > left/upper curved ramp > Hall7 yard'};
  root.userData[TAG]=received;return received;
 }catch(e){return {applied:false,reason:String(e?.message||e)};}
}

