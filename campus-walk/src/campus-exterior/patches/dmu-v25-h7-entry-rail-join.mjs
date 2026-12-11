// Hall 7 exterior: only the paved join from the main doors, past the retained
// bench, to the straight rail turn. v33 plants and both actual rails stay.
// Scope/grade are model coordinates fitted to observed continuity, not a survey.
import {surveyPoint} from './dmu-v25-h7-survey-layout.mjs';
const id='h7EntryRailJoinV34';
const rows=[ // n=-z, building-side and bed-side edges, paving surface (Y)
 [160.78,-145.966,-142.75,21.603],
 [160.15,-146.16,-142.50,21.607],
 [159.49,-146.16,-142.31,21.606],
 [158.80,-146.067,-142.205,21.606],
 [158.28,-146.13,-142.14,21.610],
 [157.78,-146.17,-142.20,21.631],
 [157.41,-146.20,-142.37,21.653],
 [156.94,-146.22,-142.63,21.676],
 [156.38,-146.25,-142.91,21.699],
 [155.78,-146.28,-143.16,21.722],
 [155.14,-146.30,-143.43,21.751],
 [154.48,-146.37,-143.72,21.781],
 [153.83,-146.45,-144.02,21.813],
 [153.33,-146.56,-144.27,21.837],
 [152.82,-146.93,-144.54,21.866],
 [152.25,-147.11,-144.87,21.892],
 [151.62,-147.13,-145.15,21.923],
 [151.10,-147.13,-145.32,21.946],
 [150.60,-147.13,-145.48,21.970],
 [150.04,-147.11,-145.62,21.996],
 [149.65,-147.05,-145.65,22.031],
 [149.19,-146.99,-145.76,22.066],
];
const oldOut=[[-145.24,150.60],[-145.078,151.034],[-145.018,151.573],[-144.97,152.25],[-144.891,153.08],[-144.813,154.16],[-144.689,155.12],[-144.713,155.28],[-144.856,155.39],[-145.14,155.44]];
const oldExt=oldOut.flatMap(([x,n],i)=>{
 const b=oldOut[i+1];
 return (b?[0,.25,.5,.75]:[0]).map(t=>surveyPoint(x+(b?b[0]-x:0)*t,22.289,-n-(b?b[1]-n:0)*t));
}).map(([x,y,z])=>[-z,x,y]);
const blend=(a,b,t)=>a+(b-a)*t, clamp=t=>Math.min(1,Math.max(0,t));
function value(list,x){
 if(x<=list[0][0])return list[0];
 for(let i=1;i<list.length;i++)if(x<=list[i][0]){
  const a=list[i-1],b=list[i],t=(x-a[0])/(b[0]-a[0]);
  return a.map((v,j)=>blend(v,b[j],t));
 }
 return list.at(-1);
}
const rowsNorthFirst=[...rows].reverse();
const gg=(p)=>value(rowsNorthFirst,-p[2]);
const grade=(x,z)=>{
 const [,a,b,y]=gg([x,0,z]), t=clamp((x-a)/(b-a));
 return y+.008*(.52-t);
};
const crossXZ=(a,b,q)=>(b[2]-a[2])*(q[0]-a[0])-(b[0]-a[0])*(q[2]-a[2]);
const flatArea=p=>p.reduce((s,q,i)=>s+q[0]*p[(i+1)%p.length][2]-q[2]*p[(i+1)%p.length][0],0)*.5;
const area3=(a,b,c)=>Math.hypot((b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
const bounding=p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[2])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[2]))];
const overlaps=(a,b)=>a[0]<=b[2]&&a[1]<=b[3]&&a[2]>=b[0]&&a[3]>=b[1];
const almostSame=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<5e-7);
function clip(p,f){
 if(p.length<3)return [];
 let a=p.at(-1),s=f(a),out=[];
 for(const q of p){const t=f(q);
  if((s>=0)!==(t>=0)){
   const r=a.map((u,j)=>blend(u,q[j],s/(s-t)));
   if(!out.length||!almostSame(out.at(-1),r))out.push(r);
  }
  if(t>=0&&(!out.length||!almostSame(out.at(-1),q)))out.push(q);
  a=q;s=t;
 }
 if(out.length>1&&almostSame(out[0],out.at(-1)))out.pop();
 return out;
}
const triCount=g=>(g.index?.count??g.attributes.position.count)/3;
function splitSpecs(list){
 return list.slice(1).map(([n,a,b],i)=>{
  const [old,lo,hi]=list[i],q=[[lo,0,-old],[hi,0,-old],[b,0,-n],[a,0,-n]];
  if(flatArea(q)>0)q.reverse();
  return {q,b:bounding(q),f:q.map((p,i)=>r=>crossXZ(p,q[(i+1)%q.length],r))};
 });
}
const approach=splitSpecs(rows);
const turnRows=[ // x, exact local model seam z, low Y, high Y, visual blend depth
 [-150.90,-146.27,22.178,22.212,.22],
 [-150.69,-146.284,22.174,22.214,.40],
 [-150.30,-146.369,22.166,22.214,.48],
 [-150.00,-146.435,22.160,22.214,.50],
 [-149.70,-146.501,22.155,22.214,.52],
 [-149.35,-146.577,22.148,22.214,.53],
 [-149.00,-146.653,22.141,22.214,.54],
 [-148.70,-146.754,22.132,22.214,.56],
 [-148.35,-146.883,22.122,22.214,.57],
 [-148.00,-147.009,22.111,22.214,.58],
 [-147.65,-147.135,22.100,22.214,.58],
 [-147.45,-147.206,22.094,22.210,.57],
 [-147.22,-147.291,22.087,22.205,.55],
 [-147.05,-147.447,22.079,22.194,.54],
 [-146.90,-147.636,22.071,22.182,.53],
 [-146.75,-147.825,22.062,22.169,.51],
 [-146.60,-148.014,22.054,22.156,.49],
 [-146.50,-148.140,22.048,22.147,.48],
 [-146.36,-148.316,22.040,22.134,.46],
 [-146.20,-148.518,22.032,22.120,.44],
 [-146.045,-148.713,22.023,22.106,.44],
];
const inset={b:[-147.881,-149.013,-146.649,-147.907],
 f:[p=>p[0]+147.881,p=>-146.649-p[0],p=>p[2]+149.013,p=>-147.907-p[2]]};
function spec(q){
 if(flatArea(q)>0)q=[...q].reverse();
 return {q,b:bounding(q),f:q.map((p,i)=>r=>crossXZ(p,q[(i+1)%q.length],r)),turn:true};
}
const turn=turnRows.slice(1).flatMap(([x,b,,,w],i)=>{
 const [X,a,,,W]=turnRows[i],q=[[X,0,a-W],[x,0,b-w],[x,0,b+.025],[X,0,a+.025]], p=subClip(q,[inset],true).pieces;
 return p.filter(r=>Math.abs(flatArea(r))>1e-8).map(spec);
});
const paving=[...approach,...turn];
function pavingY(s,q){
 if(!s.turn)return grade(q[0],q[2]);
 const [,seam,low,high,w]=value(turnRows,q[0]), t=clamp((q[2]-seam+w)/w);
 return blend(low-.010+.016,high+.022,t);
}
// Existing outer coping and stones have unchanged points from the curved rail,
// 23 cm of seat remains even right around the physical end. Any northward
// overlap is cut only from the older, separate collar, never from v33's beds.
const skin=oldExt.map(([n,x])=>[n,-145.60,x-.235]);
const collar=splitSpecs(skin);
const bare=[ // keep old level at retained outer shelf; infill just the path-side strip
 [157.625,-142.25,-141.52,22.265],
 [157.30,-142.48,-141.00,22.206],
 [156.75,-142.73,-141.07,22.152],
 [156.20,-142.96,-141.25,22.121],
 [155.62,-143.26,-141.56,22.079],
 [154.96,-143.51,-141.87,22.046],
 [154.28,-143.82,-142.25,22.001],
 [153.60,-144.16,-142.63,21.967],
 [152.85,-144.53,-142.99,21.940],
 [152.15,-144.91,-143.72,21.950],
 [151.45,-145.18,-144.40,21.970],
 [150.78,-145.40,-144.85,21.992],
 [150.20,-145.58,-145.24,22.005],
 [149.76,-145.60,-145.56,22.021],
];
const turfMask=splitSpecs([
 [157.645,-145.55,-141.486],...bare.slice(1,-2).map(([n,,x])=>[n,-146.30,x+.003]),
 [150.599,-146.30,-144.944],
]);
function subClip(p,mask,isFlat){
 let pieces=[p],hit=0;const inserted=[];
 for(const s of mask){
  if(!overlaps(s.b,bounding(p)))continue;
  const rest=[];
  for(let a of pieces){
   let ins=a;
   for(const f of s.f){ins=clip(ins,f);if(ins.length<3)break;}
   const nondeg=q=>q.length>=3&&(isFlat?Math.abs(flatArea(q))>1e-8:
     q.slice(2).some((v,i)=>area3(q[0],q[i+1],v)>1e-8));
   if(!nondeg(ins)){rest.push(a);continue;}
   hit++;inserted.push([s,ins]);
   for(const f of s.f){
    const out=clip(a,v=>-f(v));if(nondeg(out))rest.push(out);
    a=clip(a,f);if(a.length<3)break;
   }
  }
  pieces=rest;if(!pieces.length)break;
 }
 return {pieces,hit,inserted};
}
const scopeMin=[-150.93,21.335,-160.80],scopeMax=[-140.700,22.330,-146.20];
const inside=(p)=>p.every((v,k)=>v>=scopeMin[k]-.025&&v<=scopeMax[k]+.025);
export function apply(T,scene){
 if(scene.userData[id])return scene.userData[id];
 if(!scene.userData.h7RaillinePlantingAstraV33?.applied||!scene.userData.h7SideLaneV30?.applied)
  return {applied:false,reason:'standalone v33 baseline required'};
 const hall=scene.getObjectByName('H7_·_7호관'), targets=[];
 const keep=[], swept=new T.Box3(),p3=new T.Vector3();
 if(!hall)return {applied:false,reason:'missing Hall 7'};
 scene.updateMatrixWorld(true);
 scene.traverseVisible(o=>{
  if(!o.isMesh||!o.geometry?.attributes.position)return;
  const n=o.name, r=o.userData.reviewId;
  const bedPart=r==='h7ForecourtV18'&&/상부 경사로 옆 화강석 돌화단 벽|돌화단 평평한 덮개석|난간 안쪽의 이어진 식재 토양/.test(n);
  const trimFloor=(
    r==='h7CourtV23'&&/회갈색 맞물림 보도블록/.test(n)||
    r==='h7CourtV25'&&/옆 테라스와 앞마당의 낱장 포장/.test(n)||
    r==='h7PhotoLayoutV28'&&/경사로 끝 실물 비율 보도블록/.test(n)||
    r==='h7SideLaneV30'&&/옆문 샛길의 적갈색 포장/.test(n))&&!o.userData.dmuV25CourtWalk&&!o.userData.dmuV30SideFloor;
  if(bedPart||trimFloor||r==='h7CourtV25'&&/옆길 안쪽 돌화단 벽 보강/.test(n)){
   const key=bedPart?(/식재 토양/.test(n)?'soil':'stone'):trimFloor?'paver':'infill';
   targets.push([key,o]);
  }else keep.push([o,o.geometry,o.material,o.parent,o.matrixWorld.elements.slice(),o.visible]);
 });
 const cnt=t=>targets.filter(([k])=>k===t).length;
 if(cnt('stone')!==2||cnt('soil')!==1||cnt('infill')!==1||cnt('paver')<17)
  return {applied:false,reason:'untouched v33 curb and candidate sources must match',targets:targets.map(([k,o])=>[k,o.name])};
 const keepNew=[],cutR=[];
 for(const [key,o] of targets){
  const g=o.geometry,v=g.attributes.position,jj=g.index,M=o.matrixWorld,I=M.clone().invert(),num=triCount(g);
  if(key==='infill'){
   // Exactly the v25 duplicate path-side vertical infill, never the outer wall.
   for(let j=0;j<v.count;j++){
    p3.fromBufferAttribute(v,j).applyMatrix4(M);
    if(!inside(p3.toArray()))throw Error('infill went outside allowance');
    swept.expandByPoint(p3);
   }
   cutR.push({key,name:o.name,affected:num,oldFaces:num,newFaces:0});
   keepNew.push([o,null]);continue;
  }
  const ps=Array.from({length:v.count},(_,i)=>p3.fromBufferAttribute(v,i).applyMatrix4(M).toArray());
  const a=[],mask=key==='paver'?approach:key==='soil'?turfMask:collar;
  const bendRegrade=key==='paver'&&o.userData.reviewId==='h7SideLaneV30';
  let changed=0;
  const push=points=>{
   for(let i=1;i<points.length-1;i++)if(area3(points[0],points[i],points[i+1])>1e-9)
    for(const q of [points[0],points[i],points[i+1]])a.push(...p3.set(...q).applyMatrix4(I).toArray());
  };
  const copyTri=j=>{for(let k=0;k<3;k++){const m=jj?jj.getX(j+k):j+k;a.push(v.getX(m),v.getY(m),v.getZ(m));}};
  for(let j=0;j<num*3;j+=3){
   const q=[0,1,2].map(k=>ps[jj?jj.getX(j+k):j+k]);
   if(q.every(p=>p[2]>scopeMax[2]||p[2]<scopeMin[2])||(key==='paver'&&q.some(p=>p[1]<21.34||p[1]>22.34))){copyTri(j);continue;}
   const {pieces,hit}=subClip(q,mask,key!=='stone');
   const bend=bendRegrade?pieces.map(r=>[r,subClip(r,turn,true)]):[];
   const changedAtBend=bend.some(([,b])=>b.hit);
   if(!hit&&!changedAtBend){copyTri(j);continue;}
   changed++;
   if(changedAtBend){
    for(const [r,b] of bend){
     if(!b.hit){push(r);continue;}
     for(const P of b.pieces)push(P);
     for(const [s,P] of b.inserted){
      for(const p of P)if(inside(p))swept.expandByPoint(p3.set(...p));
      const next=P.map(p=>[p[0],Math.max(p[1],pavingY(s,p)),p[2]]);
      for(const p of next)if(inside(p))swept.expandByPoint(p3.set(...p));
      push(next);
     }
    }
   }else for(const r of pieces)push(r);
   // Tally the actual clipped sub-polygons, not their mostly protected parents.
   for(const s of mask){
    if(!overlaps(s.b,bounding(q)))continue;
    const c=s.f.reduce((p,f)=>clip(p,f),q);
    for(const p of c)if(inside(p))swept.expandByPoint(p3.set(...p));
   }
  }
  if(!changed)continue;
  const b=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(a,3));b.computeVertexNormals();b.computeBoundingSphere();
  if(!a.length)keepNew.push([o,null]);
  else keepNew.push([o,b]);
  cutR.push({key,name:o.name,affected:changed,oldFaces:num,newFaces:a.length/9});
 }
 if(!cutR.some(a=>a.key==='soil')||cutR.filter(a=>a.key==='stone').length!==2||cutR.filter(a=>a.key==='paver').length<12)
  throw Error('Not enough matching legacy pavement/curb faces: '+JSON.stringify(cutR));
 // All new objects are visual. The original continuous walk surfaces passed
 // between these pieces, and the existing nav exporter still sees those only.
 const group=new T.Group();group.name='7호관 · 주현관 앞에서 안쪽 난간 쪽 포장 이음';
 group.matrix.copy(hall.matrixWorld).invert();group.matrixAutoUpdate=false;
 group.userData={reviewId:id,dmuExteriorPatch:true,component_role:'survey_exterior',estimate:true};
 const buf={};
 const emit=(name,col,p)=>{
  if(flatArea(p)>1e-10)p=[...p].reverse();
  for(let i=1;i<p.length-1;i++){
   let a=p[0],b=p[i],c=p[i+1];if(area3(a,b,c)<1e-8)continue;
   if(![a,b,c].every(inside))throw Error('generated path edge outside extent '+JSON.stringify([name,a,b,c]));
   for(const q of [a,b,c])swept.expandByPoint(p3.set(...q));
   const k=name+'|'+col;(buf[k]??=[]).push(...a,...b,...c);
  }
 };
 const grit='#6f6558', stones=['#70675d','#6c645a','#72695e','#756c61','#6e6359','#746a60'];
 for(const s of paving)emit(s.turn?'두 높이의 포장 틈을 닫는 굽이 바탕':'연속 포장의 낮은 줄눈 바탕',s.turn?'#6d6056':grit,[...s.q].reverse().map(q=>[q[0],pavingY(s,q)-.007,q[2]]));
 // Closing substrate only under the contact edge of the preserved square tiles.
 // The tiles themselves and walk surfaces are not edited or covered.
 emit('원래 회색 점검판 끝단의 감춰진 받침','#6d6056',[
  [-146.84,22.060,-148.017],[-146.63,22.073,-148.206],
  [-146.59,22.109,-148.007],[-146.74,22.122,-147.856]
 ]);
 // 10–20 cm inside the existing reddish paving immediately OUTSIDE the
 // grey tile rectangle: seal the one tapered corner still showing the
 // lower shutter wall from this bend. The lower toe sits below the tile.
 emit('점검판 밖 붉은 포장과의 마지막 짧은 이음','#6d6056',[
  [-146.880,22.101,-147.904],[-146.647,22.094,-147.904],
  [-146.591,22.131,-147.783],[-146.790,22.157,-147.753]
 ]);
 emit('점검판 밖 붉은 포장과의 마지막 짧은 이음','#6d6056',[
  [-146.881,22.056,-147.941],[-146.649,22.059,-147.940],
  [-146.647,22.094,-147.904],[-146.880,22.101,-147.904]
 ]);
 // Same direction as forecourt brick, with interlocking shoulders and very
 // restrained per-block hue. No thick raised grid over the original substrate.
 const Du=.231,Dv=.151,S=.02776,C=Math.sqrt(1-S*S),org=[-143.06,-159.9];
 const P=(u,v)=>[org[0]+v*C-u*S,0,org[1]-u*C-v*S];
 let tiles=0;
 for(let i=-63;i<12;i++)for(let j=-56;j<11;j++){
  const u=Du*(i+.5*(j&1)),v=Dv*j;
  const pts=[[.006,.005],[.227,.005],[.227,.039],[.216,.055],[.216,.097],[.227,.113],[.227,.146],[.006,.146],[.006,.113],[-.005,.097],[-.005,.055],[.006,.039]];
  const polygon=pts.map(([x,y])=>P(u+x,v+y));
  const k=((37*i+13*j+i*j*7)%37+37)%37, tint=stones[k<10?0:k<22?1:k<28?2:k<31?3:k<35?4:5];
  // Split the non-convex dogbone paver into convex bands before clipping.
  for(let f=1;f<=5;f++){
   const a=[polygon[f],polygon[f+1],polygon[12-f],polygon[(13-f)%12]];
   for(const s of approach){
    if(!overlaps(s.b,bounding(a)))continue;
    const b=s.f.reduce((r,f)=>clip(r,f),a);
    if(b.length>=3&&Math.abs(flatArea(b))>1e-8){
     emit('한 방향으로 잇댄 맞물림 보도블록',tint, flatArea(b)<0?[...b].reverse().map(q=>[q[0],pavingY(s,q),q[2]]):b.map(q=>[q[0],pavingY(s,q),q[2]]));tiles++;
    }
   }
  }
 }
 // Traced relative to the old outer curb and exact v33 endpoint; brief seams
 // in the granite trace belong in the earth, never across the pedestrian route.
 let edging=0;
 for(let i=1;i<bare.length;i++){
  const [n,b,r,Y]=bare[i-1], [N,B,R,Y2]=bare[i];
  const pts=[[b,0,-n],[r,0,-n],[R,0,-N],[B,0,-N]];
  const h0=(x,z,tip,y)=>{const A=gg([x,0,z])[2],u=clamp((x-A-.015)/Math.max(.02,tip-A-.015));return blend(grade(x,z)-.014,y,u);};
  if(n<157.70){
   emit('옛 길가 경계와 기존 흙을 잇는 낮은 접점','#746653',
    [[b,h0(b,-n,r,Y),-n],[r,Y,-n],[R,Y2,-N],[B,h0(B,-N,R,Y2),-N]]);
  }
  if(n<157.65&&N>149.70){
   const len=Math.hypot(N-n,B-b),nw=.108;
   const a=[b,grade(b,-n),-n],c=[B,grade(B,-N),-N];
   const mix=(t,x,y)=>[blend(a[0],c[0],t)+x,blend(a[1],c[1],t)+y,blend(a[2],c[2],t)];
   const steps=Math.max(1,Math.round(len/.49));
   for(let s=0;s<steps;s++){
    const u=(s+.014)/steps,v=(s+.986)/steps;
    const h=t=>.057*clamp((157.72-(-mix(t,0,0)[2]))/.48)*clamp(((-mix(t,0,0)[2])-149.64)/.60);
    const p=mix(u,0,0),q=mix(v,0,0),A=mix(u,.009,h(u)),D=mix(v,.009,h(v));
    emit('안쪽 보도 옆 낮고 좁은 회색 연석','#92918a',[A,D,mix(v,nw-.009,h(v)),mix(u,nw-.009,h(u))]);
    emit('높이지 않은 연석의 얕은 옆면','#7f7c72',[p,q,D,A]);
    edging++;
   }
  }
 }
 let newFaces=0;
 for(const [key,p] of Object.entries(buf)){
  const [n,col]=key.split('|');
  if(!p.every(Number.isFinite))throw Error('nonfinite new surface');
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:col,roughness:.94,side:T.DoubleSide}));
  m.name='7호관 · '+n;m.userData={...group.userData,부위:m.name};group.add(m);newFaces+=p.length/9;
 }
 if(newFaces<600||!edging||tiles<200)throw Error('new edge/paver formation too small');
 for(const [o,g] of keepNew){if(g)o.geometry=g;else o.visible=false;}
 hall.add(group);scene.updateMatrixWorld(true);
 for(const [o,g,m,parent,matrix,visible] of keep)
  if(o.geometry!==g||o.material!==m||o.parent!==parent||o.visible!==visible||o.matrixWorld.elements.some((a,k)=>Math.abs(a-matrix[k])>5e-12))
   throw Error('protected source changed '+o.name);
 return scene.userData[id]={applied:true,protectedMeshes:keep.length,walkGeometryUntouched:true,appliedCrops:cutR,
   updatedVisualObjects:keepNew.length,newFaces,paverPieces:tiles,edging,rows,turnSeam:{rows:turnRows,grayInsetUntouched:true,retainedAndRegradedV30Pavers:true},
   exactChangeEnvelope:[swept.min.toArray(),swept.max.toArray()],
   source:['survey #44: fixed door plinth and broad forecourt meet with no cross-wall','basketball→7 61.5 and 62s: open paving past the retained tree bench','161443 0.1–1.91 and 3.23–4.32s: low inside curb / continuous interlocking pavers to independent straight rail'],
   preserve:'v33 full planted island; actual outer curved ramp wall/coping/rail; separate straight rail; both doors and shutter; right planting strip and windows; unmodified walk mesh',
   inferred:'coordinates and section grades are model references, not field measurements'};
}

