/**
 * H6 rear lightwell, v18. Replaces (not composes with) dmu-v16-h6.mjs.
 * Geometry basis: local S follows the long rear wall from the back gate toward
 * the covered H6-H7 landing; D is outward; H is Three.js Y up. All values in m.
 * Sources: stills #32/33/37/38/45, court-to-H7 clip at 22.75–26.45 s, opposing
 * H7-to-gate clip at 08.72/24.59/27.75/28.32 s. The deep well is not a route.
 * Visible structure is reconstructed; dimensions/interior below are not surveyed.
 * No photographs, UI, previous walk graph or global heights/materials are added.
 */
const key='dmuV18H6RearLightwell',old='dmuV16H6RearLightwell';
const A=[-67.82,112.43],U=[-.9743760753623417,.22492501808709525],D=[U[1],-U[0]];
const pts=(x,z,h)=>[A[0]+U[0]*x+D[0]*z,h,-(A[1]+U[1]*x+D[1]*z)];
const at=(p)=>[(p.x-A[0])*U[0]+(-p.z-A[1])*U[1],(p.x-A[0])*D[0]+(-p.z-A[1])*D[1],p.y];
const floor=12.970,entry=.035,last=92.486,upperEnd=86.835,bottomInside=.154,edge=3.286;
const shearedEnd=(s)=>Math.min(edge,edge-(Math.max(s,upperEnd)-upperEnd)*.0516);
const placed=[
 [3294,'6호관 · 본체 · 외곽'],
 [4612,'난간의 콘크리트 받침'],[4617,'세 줄 금속 손스침'],[4624,'평철 난간의 세로대'],
 [4621,'차양 아래 벽돌 계단참'],[4625,'회색 금속 소핏'],
 [4683,'난간 손스침'],[4684,'난간 지주'],[4688,'붉은 벽돌 보행면'],[4689,'직선 계단 디딤'],[4692,'올라간 보도의 건물 쪽 측벽'],
 [5070,'지면 · 6호관 뒤쪽'],[5080,'지면 · 건물 사이 외부'],
 [5138,'가드레일 꺾이는 기둥'],[5139,'가드레일 발기둥'],[5155,'금속망 가로 밑살'],[5166,'보행로 옆 흰색 가드레일'],
 [5188,'창가 걷는 망판의 콘크리트 받침'],[5189,'창가 금속 바닥'],[5190,'추락위험 난간 안내'],[5191,'추락주의 쪽 세 단 가드레일'],[5193,'회색 그레이팅 길이살']
];
const required=new Map(placed), retire=[4612,4617,4624,5138,5139,5155,5166,5188,5189,5190,5191,5193];
const rayCount=(g)=>(g.index?.count??g.attributes.position.count)/3;
function polygonMix(a,b,f){
 return {p:a.p.map((x,i)=>x+(b.p[i]-x)*f),v:a.v.map((x,i)=>x.map((r,j)=>r+(b.v[i][j]-r)*f))};
}
function cleave(poly,plane){
 const yes=[],no=[],tol=1e-7;
 if(!poly.length)return [yes,no];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],f=plane(a.p),g=plane(b.p);
  if(f>=-tol)yes.push(a);
  if(f<=tol)no.push(a);
  if(f>tol&&g< -tol||f< -tol&&g>tol){const q=polygonMix(a,b,f/(f-g));yes.push(q);no.push(q);}
 }
 return [yes,no];
}
function excise(T,mesh,planes){
 // Convex clipping, not a centroid filter. All exterior triangles outside the
 // cut box remain, including the portions of long triangles crossing its limits.
 const old=mesh.geometry,id=old.index,attrs=Object.entries(old.attributes).filter(([k])=>['position','normal','uv','color'].includes(k)),pos=old.attributes.position;
 const n=id?.count??pos.count,tmp=new T.Vector3(),verts=[],out=attrs.map(()=>[]);
 if(n%3)throw Error('not a triangle mesh');
 const pointer=(i)=>{
  if(verts[i])return verts[i];
  tmp.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
  return verts[i]={p:at(tmp),v:attrs.map(([,a])=>Array.from({length:a.itemSize},(_,j)=>a.getComponent(i,j)))};
 };
 const emit=(poly)=>{for(let i=1;i+1<poly.length;i++){
  const a=poly[0].p,b=poly[i].p,c=poly[i+1].p,u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]);
  if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<1e-7)continue;
  for(const k of [poly[0],poly[i],poly[i+1]])for(let j=0;j<attrs.length;j++)out[j].push(...k.v[j]);
 }};
 let changed=0;
 for(let i=0;i<n;i+=3){
  const tri=[0,1,2].map(j=>pointer(id?id.getX(i+j):i+j));
  if(planes.some(fn=>tri.every(q=>fn(q.p)<=1e-7))){emit(tri);continue;}
  let remainder=tri,others=[];
  for(const fn of planes){const [inside,outside]=cleave(remainder,fn);if(outside.length>=3)others.push(outside);remainder=inside;if(remainder.length<3)break;}
  if(remainder.length<3){emit(tri);continue;}
  for(const o of others)emit(o);
  changed++;
 }
 if(!changed)return {changed,out:old};
 const outG=new T.BufferGeometry();
 for(let i=0;i<attrs.length;i++){const [k,b]=attrs[i];outG.setAttribute(k,new T.Float32BufferAttribute(out[i],b.itemSize));}
 if(!outG.attributes.normal)outG.computeVertexNormals();else outG.normalizeNormals();
 outG.computeBoundingBox();outG.computeBoundingSphere();return {changed,out:outG};
}
function builder(T){
 const out=[];
 function tris(v){for(const p of v)out.push(...pts(...p));}
 function quad(a,b,c,d){tris([a,b,c,a,c,d]);}
 function prism(a,b,span){
  const faces=[[a[0],a[1],a[2],a[3]],[b[3],b[2],b[1],b[0]],[a[0],b[0],b[1],a[1]],[a[1],b[1],b[2],a[2]],[a[2],b[2],b[3],a[3]],[a[3],b[3],b[0],a[0]]];
  const center=a.concat(b).reduce((p,q)=>p.map((x,i)=>x+q[i]/8),[0,0,0]);
  for(let f of faces){
   let [p,q,r]=f.map(x=>new T.Vector3(...pts(...x))),n=q.clone().sub(p).cross(r.clone().sub(p));
   if(n.dot(p.clone().sub(new T.Vector3(...pts(...center))))<0)f=f.reverse();
   quad(...f);
  }
 }
 function wall(a,b){
  // cross-sections: S, inside D, outside D, bottom H, top H
  const loop=q=>[[q[0],q[1],q[3]],[q[0],q[2],q[3]],[q[0],q[2],q[4]],[q[0],q[1],q[4]]];
  prism(loop(a),loop(b));
 }
 function box(s,S,d,D,h,H){wall([s,d,D,h,H],[S,d,D,h,H]);}
 return {out,tris,quad,wall,box};
}
export const viewpoints={
 fromCoveredLanding:{eye:pts(94.90,1.70,17.80),target:pts(68.90,1.53,13.21),verticalFovDeg:52},
 fromRearGate:{eye:pts(-4.10,2.73,14.44),target:pts(15.05,3.08,13.46),verticalFovDeg:40.5}
};
export function apply(T,root){
 if(root.userData[key])return {...root.userData[key],repeat:true};
 if(root.userData[old])return {applied:false,reason:'replace v16 H6 patch; do not apply it first'};
 root.updateMatrixWorld(true,true);
 const all=new Map(),nodes=new Map(),orig=new Map(),work=[],hide=[],add=[];
 root.traverse(o=>{const id=o.userData?._sourceIndex;if(Number.isInteger(id))all.set(id,o);if(required.has(id))nodes.set(id,o)});
 const get=(i,multi=false)=>{
  const o=nodes.get(i);
  if(!o||![o.userData['부위'],o.userData._sourceName,o.name].some(x=>x?.includes(required.get(i))))throw Error('wrong 6H source anchor '+i);
  const items=[];if(o.isMesh)items.push(o);
  else for(const q of o.children)if(q.isMesh&&q.userData?._sourceIndex===undefined)items.push(q);
  if(!items.length||(!multi&&items.length!==1))throw Error('6H source primitive mismatch '+i+' ('+items.length+')');
  if(items.some(p=>!p.geometry?.attributes.position||Array.isArray(p.material)))throw Error('6H source position/material missing '+i);
  return multi?items:items[0];
 };
 const stamp=(anchor,name,proc,mat)=>{
  const b=builder(T);proc(b);if(!b.out.length||b.out.some(x=>!Number.isFinite(x)))throw Error('invalid generated lightwell '+name);
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(b.out,3));g.applyMatrix4(anchor.matrixWorld.clone().invert());
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  const o=new T.Mesh(g,mat);o.name=name;o.userData={_keepExterior:true,reviewId:key,estimate:true};add.push([anchor,o]);return rayCount(g);
 };
 try{
  const core=get(3294),upper=get(4692),canopy=get(4625),landing=get(4621),drains=get(5189),support=get(5188),metal=get(4617);
  for(const id of retire)hide.push(get(id));
  for(const id of [4683,4684,4688,4689,4621,4625,4692])orig.set(id,get(id));
  const field=(id)=>{const o=orig.get(id),p=o.geometry.attributes.position,es=[];for(let i=0;i<p.count;i++){const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);es.push(at(v));}return es};
  const check=(rows, test, id)=>{if(!rows.some(test))throw Error('6H anchor coordinates shifted '+id)};
  check(field(4621),([s,d,h])=>Math.abs(s-92.488)<.025&&Math.abs(d-2.996)<.025&&Math.abs(h-16.40)<.02,4621);
  check(field(4625),([s,d,h])=>s>92.25&&s<92.30&&h>18.81&&h<18.87,4625);
  check(field(4689),([s,d,h])=>Math.abs(s-30.462)<.02&&Math.abs(d-3.31)<.02&&Math.abs(h-13.138)<.02,4689);
  const wallCut=excise(T,core,[
   p=>p[0]-89.165,p=>93.055-p[0],p=>p[1]-.046,p=>3.032-p[1],p=>p[2]-12.625,p=>18.825-p[2]
  ]);
  if(wallCut.changed<6||wallCut.changed>12)throw Error('unexpected Hall 6 shell topology '+wallCut.changed);
  work.push([core,wallCut.out,3294,wallCut.changed]);
  // Raw site-mesh high triangles rise into the grating. Confine their excavation
  // to the well polygon and to what would actually be above its steel floor.
  const planes=[p=>p[0]-entry,p=>last-p[0],p=>p[1]-.137,p=>edge-p[1],
   p=>edge+(upperEnd-p[0])*.0516-p[1],p=>p[2]-(floor-.018)];
  for(const id of [5070,5080])for(const o of get(id,true)){
   const v=excise(T,o,planes);if(v.changed)work.push([o,v.out,id,v.changed]);
  }
  if(!work.some(x=>x[2]===5080))throw Error('no grade-mesh intrusions found on source 5080');
  const concrete=support.material,side=upper.material,railmat=metal.material;
  const grate=drains.material.clone();grate.name='6H lightwell · grey steel';grate.color.set('#414d54');
  const joints=drains.material.clone();joints.name='6H lightwell · seams';joints.color.set('#465259');
  const dark=upper.material.clone();dark.name='6H lightwell · concrete drip cap';dark.color.set('#62666a');
  const paint=railmat.clone();paint.name='6H lightwell · painted white rail';paint.color.set('#d5d5cb');
  const sign=drains.material.clone();sign.name='6H lightwell · warning shape';sign.color.set('#303133');
  const signRed=sign.clone();signRed.name='6H lightwell · alert outline';signRed.color.set('#b25040');
  let triangles=0;
  triangles+=stamp(landing,'6호관 뒤 · 전 길이 연속 회색 망판',b=>{
   for(const [s,S] of [[entry,upperEnd],[upperEnd,last]])b.wall([s,bottomInside,shearedEnd(s)-.02,floor-.035,floor],[S,bottomInside,shearedEnd(S)-.02,floor-.035,floor]);
  },grate);
  triangles+=stamp(landing,'6호관 뒤 · 망판 패널 이음',b=>{
   for(let s=.75;s<last-.36;s+=1.34)b.box(s-.012,s+.012,bottomInside,shearedEnd(s)-.028,floor+.002,floor+.008);
   for(const d of [.88,1.64,2.385])b.box(entry,last,d-.009,d+.009,floor+.002,floor+.008);
  },joints);
  triangles+=stamp(landing,'6호관 뒤 · 낮은 망판 앞받침과 배수 가장자리',b=>{
   b.box(entry-.037,entry+.095,bottomInside,edge,12.473,floor+.016);
   b.box(entry+.095,30.455,3.145,edge,12.68,floor+.016);
   const a=[30.455,3.18,3.286,12.68,13.168];
   const profile=[a,[32.74,3.18,3.286,12.68,13.68],[35.40,3.18,3.286,12.68,14.754],[37.535,3.18,3.286,12.68,14.762],
    [42.428,3.18,3.286,12.68,16.38]];
   for(let i=0;i+1<profile.length;i++)b.wall(profile[i],profile[i+1]);
  },concrete);
  triangles+=stamp(landing,'6호관 뒤 · 위 보도와 아래 망판 사이 옹벽',b=>{
   const a=[42.428,3.194,3.289,12.69,16.38],z=[upperEnd,3.194,3.289,12.69,16.92],q=[last,2.89,2.996,12.69,16.40];
   b.wall(a,z);b.wall(z,q);
   // The low well terminates under the covered public floor; this face is not a door.
   b.box(last-.012,last+.101,.141,2.992,12.69,16.40);
  },side);
  // F26.42 and reverse F8.72 show three horizontal lines, with continuous
  // top coping all the way from the upper walk to the covered cross-rail.
  triangles+=stamp(landing,'6호관 뒤 · 옹벽 위 별도 3단 난간의 잃었던 구간',b=>{
   b.wall([8.1179,3.207,3.247,13.56,13.60],[30.455,3.203,3.245,13.83,13.87]);
   b.wall([42.428,3.205,3.247,17.020,17.06],[81.8348,3.200,3.241,17.495,17.535]);
   const t=[[81.8348,3.2196,16.85955],[86.835,3.229,16.92],[92.545,2.942,16.487]];
   for(const [i,y] of [0.380,0.652,0.940].entries())for(let k=0;k<t.length-1;k++){
    const a=t[k],z=t[k+1];
    const y0=k===0?[17.23955,17.515,17.79955][i]:a[2]+y;
    b.wall([a[0],a[1]-.020,a[1]+.020,y0-.018,y0+.018],
           [z[0],z[1]-.020,z[1]+.020,z[2]+y-.018,z[2]+y+.018]);
   }
   for(let x=83.30;x<92.52;x+=1.55){
    const a=x<86.835?t[0]:t[1],z=x<86.835?t[1]:t[2],f=(x-a[0])/(z[0]-a[0]),d=a[1]+f*(z[1]-a[1]),h=a[2]+f*(z[2]-a[2]);
    b.box(x-.024,x+.024,d-.024,d+.024,h-.015,h+.977);
   }
  },paint);
  triangles+=stamp(landing,'6호관 뒤 · 높은 보도 쪽 콘크리트 가장자리',b=>{
   b.wall([42.428,3.161,3.292,16.414,16.487],[upperEnd,3.161,3.292,16.911,16.984]);
   b.wall([upperEnd,3.161,3.292,16.911,16.984],[last,2.862,2.993,16.389,16.462]);
  },side);
  const piers=[46.4,51.25,56.10,60.95,65.80,70.65,75.50,80.35,85.20];
  const pTop=s=>15.38+(s-46.4)*.016;
  triangles+=stamp(landing,'6호관 뒤 · 썬큰 쪽 돌출 콘크리트 받침',b=>{
   for(const s of piers)b.box(s-.259,s+.28,2.63,3.2,floor-.012,pTop(s));
  },side);
  triangles+=stamp(landing,'6호관 뒤 · 돌출부 상판과 배수 홈',b=>{
   for(const s of piers)b.box(s-.269,s+.29,2.622,3.196,pTop(s),pTop(s)+.048);
   for(const [s,S] of [[30.455,upperEnd],[upperEnd,last]])b.wall([s,shearedEnd(s)-.117,shearedEnd(s)-.056,floor+.003,floor+.013],[S,shearedEnd(S)-.117,shearedEnd(S)-.056,floor+.003,floor+.013]);
  },dark);
  triangles+=stamp(landing,'6호관 뒤 · 지붕 아래 실제로 열린 구간의 벽 마감',b=>{
   // Keep the H6 mass above Y=18.825 intact. This return closes the envelope
   // on the building side only and never spans the lightwell opening.
   b.box(89.17,93.031,-.07,.048,12.69,18.825);
  },core.material);
  triangles+=stamp(landing,'6호관 뒤 · 아래에서 보이는 돌출부 천장',b=>{
   b.quad([89.197,.048,18.822],[89.839,3.01,18.822],[93.028,2.51,18.822],[92.46,.048,18.822]);
  },canopy.material);
  triangles+=stamp(landing,'6호관 뒤 · 양 끝의 흰색 가드레일 3단',b=>{
   const fence=(s,ds,de,h,posts)=>{
    for(const y of [.285,.61,.958])b.box(s-.017,s+.017,ds,de,h+y-.02,h+y+.02);
    for(const d of posts){
     b.box(s-.026,s+.026,d-.024,d+.024,h-.024,h+1.001);
     b.box(s-.055,s+.055,d-.05,d+.05,h-.016,h+.012);
    }
   };
   fence(entry+.012,bottomInside+.035,3.228,floor,[.195,.735,1.97,3.228]);
   for(const [h,h2] of [[13.245,13.2682],[13.58,13.58],[13.93,13.8282]]){
    b.wall([entry,3.211,3.247,h-.019,h+.019],[8.1179,3.211,3.247,h2-.019,h2+.019]);
   }
   for(const s of [1.467,2.801,4.135,5.47,6.803])b.box(s-.021,s+.021,3.207,3.251,floor+.015,13.92-(s/8.118)*.072);
   fence(92.564,.16,2.977,16.487,[.179,1.104,2.03,2.956]);
  },paint);
  triangles+=stamp(landing,'6호관 뒤 · 지붕 아래 난간의 콘크리트 턱',b=>{
   b.box(92.482,92.662,.138,2.989,16.291,16.496);
  },concrete);
  triangles+=stamp(landing,'6호관 뒤 · 양 끝의 경고판',b=>{
   b.box(entry-.026,entry-.005,.72,1.395,13.514,13.85);
   b.box(92.589,92.611,1.10,1.86,17.096,17.419);
  },sign);
  triangles+=stamp(landing,'6호관 뒤 · 경고판 삼각 표시',b=>{
   b.tris([[entry-.029,.754,13.586],[entry-.029,.895,13.586],[entry-.029,.825,13.774]]);
   b.tris([[92.615,1.637,17.158],[92.615,1.785,17.158],[92.615,1.71,17.345]]);
  },signRed);

  // Apply atomically only after all source names/coordinates and candidate geometry pass.
  for(const [o,g] of work)o.geometry=g;
  for(const m of hide)m.visible=false;
  for(const [o,g] of add)o.add(g);
  root.updateWorldMatrix(true,true);
  return root.userData[key]={applied:true,replaces:'dmu-v16-h6.mjs',deckLengthM:+(last-entry).toFixed(3),depthAtUpperPathM:3.95,grateLevelM:floor,deckClearWidthM:[2.819,3.112],
   realOpenPassage:{deckStart:92.488,soffit:18.823,oldBlindWallTrim:[89.165,93.055],direction:'look over rail, not enter the service well'},
   estimate:true,buttressCount:piers.length,revisedNodes:[...new Set(work.map(x=>x[2]))],retiredLocalPieces:hide.length,generatedMeshes:add.length,generatedTriangles:triangles,
   excisedSourceTriangles:work.map(x=>[x[2],x[3]]),keptStairTreads:true,keptCoveredPlatform:true,
   source:['photo 32','photo 33','photo 37','photo 38','photo 45','농구장에서7호관가는길.mp4 23.25–26.45','7호관에서후문가는길.mp4 08.72/24.59/27.75/28.32']};
 }catch(e){for(const [,g] of add)g.geometry.dispose();return {applied:false,reason:String(e?.message||e)};}
}

