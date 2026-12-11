// Hall 7 forecourt correction add-on. Apply after v18 and v23 court.
// Only generated mesh data. Plans use (X, north=-Z, elevation=Y).
const START=149.55, JOINT=155.44;
const seated=[[-145.51,155.76,90,[4524,4525,4526]],[-144.59,156.83,0,[4527,4528,4529]]];
const line=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>a.map((x,i)=>line(x,b[i],t));
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
const area=r=>r.reduce((s,a,i)=>s+a[0]*r[(i+1)%r.length][1]-a[1]*r[(i+1)%r.length][0],0)*.5;
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const bounds=r=>r.reduce(([a,b,c,d],p)=>[Math.min(a,p[0]),Math.min(b,p[1]),Math.max(c,p[0]),Math.max(d,p[1])],[Infinity,Infinity,-Infinity,-Infinity]);
const overlaps=(a,b)=>a[0]<b[2]+1e-6&&a[2]>b[0]-1e-6&&a[1]<b[3]+1e-6&&a[3]>b[1]-1e-6;
const pos=r=>area(r)<0?[...r].reverse():r;
const clip=(r,f)=>{if(!r.length)return [];const ans=[];let a=r.at(-1),u=f(a);for(const b of r){const v=f(b);if((u>=0)!==(v>=0))ans.push(mix(a,b,u/(u-v)));if(v>=0)ans.push(b);a=b;u=v;}return ans};
const edges=q=>{const r=pos(q);return r.map((a,i)=>p=>cross(a,r[(i+1)%r.length],p));};
const clipAll=(r,fs)=>fs.reduce((q,f)=>q.length>=3?clip(q,f):[],r);
function cutout(r,fs){
 const out=[];let rest=r;
 for(const f of fs){if(rest.length<3)break;const p=clip(rest,q=>-f(q));if(Math.abs(area(p))>3e-9)out.push(p);rest=clip(rest,f)}
 return out;
}
const innerWall=n=>n<151.04?(-148.87+(n-149.51)*(1.56/1.53)+.04):(-147.31-(n-151.04)*(.55/16.11)+.08);
const shoulders=[
 [149.55,-145.93735],[150.07,-145.93371],[150.60,-145.93],[151.034,-145.768],[151.573,-145.748],
 [152.25,-145.700],[153.08,-145.621],[154.16,-145.543],[155.12,-145.419],[155.28,-145.443],[155.39,-145.586],[155.44,-145.87],
];
const curbWest=[[155.44,-145.75],[158.60,-145.75],[160.05,-146.27],[163.78,-146.27],[166.50,-145.75]];
function at(t,n){for(let i=1;i<t.length;i++){const [a,x]=t[i-1],[b,y]=t[i];if(n<=b+1e-9)return line(x,y,clamp((n-a)/(b-a),0,1));}return t.at(-1)[1]}
export function apply(T,root){
 const tag='h7CourtV25';
 if(root.userData[tag])return root.userData[tag];
 const source=new Map();let hall;
 root.traverse(o=>{if(o.userData.campus_id==='H7'&&o.children.some(c=>c.name==='7호관 · 위쪽 옆현관과 연결 마당'))hall=o;if(Number.isInteger(o.userData._sourceIndex))source.set(o.userData._sourceIndex,o)});
 const v18=hall?.getObjectByName('7호관 · 위쪽 옆현관과 연결 마당');
 const v23=hall?.getObjectByName('7호관 · 주현관과 마당의 돌포장/흙마당 테두리');
 const wide=v18?.getObjectByName('7호관 · 옆현관 적갈색 포장 테라스');
 const face=v18?.getObjectByName('7호관 · 마당에서 옆길로 오르는 포장 가장자리');
 const must=[4493,4530,5072,5073,5080,...seated.flatMap(s=>s[3])];
 if(!wide?.visible||!face?.visible||!v23||must.some(i=>!source.has(i)))return {applied:false,reason:'v24 court substrate and survey anchors required'};
 const apron=v23.getObjectByName('7호관 · 정면 마당과 현관 앞의 연속 보행면');
 if(!apron?.visible)return {applied:false,reason:'v24 court support required'};
 const oldAnchors=seated.flatMap(x=>x[3]).map(i=>source.get(i));
 if(oldAnchors.some(o=>!/벤치/.test(o.userData._sourceName||o.name)))return {applied:false,reason:'left bench registration mismatch'};
 const [q]=JSON.parse(source.get(4493).userData.zone5_walk_quads).slice(-1),[E,W]=[q[1],q[2]];
 const outlet=x=>{
  const t=clamp((x-W[0])/(E[0]-W[0]),0,1);
  return line(W[2],E[2],t)-.0165*(x-clamp(x,W[0],E[0]));
 };
 const rawApron=(x,n)=>{
  const d=clamp(n-JOINT,0,12.8),w=Math.min(1,d/3.16);
  return line(outlet(x),21.518-.0165*(x+144)+.0044*d,w);
 };
 // Seam height comes from the actual triangle, not the analytic approximation of v18.
 root.updateMatrixWorld(true);
 const p=apron.geometry.attributes.position,ix=apron.geometry.index,v=new T.Vector3(),toPlan=(o,attr,j)=>{v.fromBufferAttribute(attr,j).applyMatrix4(o.matrixWorld);return [v.x,-v.z,v.y]};
 const oldAp=[];
 for(let j=0;j<(ix?.count??p.count);j+=3){
  const tri=pos([0,1,2].map(k=>toPlan(apron,p,ix?ix.getX(j+k):j+k))), A=area(tri);
  if(A>1e-8)oldAp.push([tri,bounds(tri),A]);
 }
 function nativeApr(x,n){
  for(const [t,b,A] of oldAp){
   if(x<b[0]-2e-5||x>b[2]+2e-5||n<b[1]-2e-5||n>b[3]+2e-5)continue;
   const z=[x,n],a=cross(z,t[1],t[2]),b0=cross(t[0],z,t[2]),c=cross(t[0],t[1],z);
   if(Math.min(a,b0,c)>-4e-5)return (a*t[0][2]+b0*t[1][2]+c*t[2][2])/(2*A);
  }
  return rawApron(x,n);
 }
 const west=n=>at(curbWest,n);
 const seam=(x,n)=>nativeApr(west(n)+.00002,n)+Math.min(.015,.011*(west(n)-x));
 const floorLeft=n=>n<159.15?innerWall(n):n<159.36?line(innerWall(159.15),-146.64,(n-159.15)/.21):-146.64;
 const endHeight=seam(-146.57,JOINT);
 const upperZ=(x,n)=>n<=154.16?endHeight+(154.16-n)*.107-.009*(x+146.57):line(endHeight-.009*(x+146.57),seam(x,JOINT),clamp((n-154.16)/(JOINT-154.16),0,1));
 // At the concealed bend, spread the rise toward the old higher door rather
 // than keep a broad ski-jump visible in front of the main entrance.
 const oldHigh=22.214;
 const turnZ=(x,n)=>oldHigh-(oldHigh-upperZ(x,START))*clamp((x+152.95)/4.10,0,1)*clamp((n-147.15)/(START-147.15),0,1);
 const deckFloor=(x,n)=>n>=JOINT?seam(x,n):n>=START?upperZ(x,n):turnZ(x,n);
 const turn=[[-156.025,145.68],[-146.07,145.68],[-145.91,147.26],[-145.936,START],[-148.806,START],[-155.97,149.31]];
 const upper=[], court=[], oldCurbSections=[];
 const corners=T.ShapeUtils.triangulateShape(turn.map(p=>new T.Vector2(...p)),[]);
 const cutTurnX=[-156.40,-152.95,-151.9,-151.0,-149.97,-148.806,-147.5,-146.35,-145.60];
 const cutTurnN=[145.60,147.15,147.88,148.36,148.83,149.31,START];
 for(const f of corners){
  const ring=f.map(i=>turn[i]);
  for(let i=1;i<cutTurnX.length;i++)for(let j=1;j<cutTurnN.length;j++){
   const r=clipAll(ring,[q=>q[0]-cutTurnX[i-1],q=>cutTurnX[i]-q[0],q=>q[1]-cutTurnN[j-1],q=>cutTurnN[j]-q[1]]);
   if(Math.abs(area(r))>1e-8)upper.push(pos(r));
  }
 }
 for(let i=1;i<shoulders.length;i++){
  const [a,x]=shoulders[i-1],[b,y]=shoulders[i];
  upper.push([[innerWall(a),a],[x,a],[y,b],[innerWall(b),b]]);
  if(a>=150.6)oldCurbSections.push([[x,a],[y,b]]);
 }
 // A flush apron continues below both benches and into the stone threshold.
 // The .12m return at the join is paved, not an extension of either ramp.
 let ns=[JOINT,156.50,157.85,158.60,159.15,159.36,160.05,161.42,163.62,163.72];
 for(let k=1;k<ns.length;k++){
  const a=ns[k-1],b=ns[k],t=ns[k]===163.72;
  court.push([[floorLeft(a),a],[west(a)+.0006,a],[west(b)+.0006,b],[t?west(b)-.012:floorLeft(b),b]]);
 }
 const datum=[...upper.map(r=>[r,deckFloor]),...court.map(r=>[r,seam])];
 const materials={
  mortar:'#55544d',p0:'#67655e',p1:'#6a675d',p2:'#716f66',p3:'#615e57',p4:'#756e62',
  warm0:'#706057',warm1:'#74665b',warm2:'#6c5e54',warm3:'#6a6056',
  rock:'#8c8880',rockDark:'#73716a',soil:'#6c6251',joint:'#747971',steel:'#343b34',wood0:'#5e4332',wood1:'#684936',wood2:'#624634',grate:'#8f9088',
 };
 const parts=new Map(), scratch=new T.Vector3();
 function part(name,key,role='',id=''){
  const k=[name,key,role,id].join('|');if(!parts.has(k))parts.set(k,{name,key,role,id,verts:[]});return parts.get(k).verts;
 }
 function tri(out,a,b,c){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  if((y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2<2e-13)return;
  for(const P of [a,b,c])out.push(P[0],P[2],-P[1]);
 }
 function poly(out,r){for(let j=1;j<r.length-1;j++)tri(out,r[0],r[j],r[j+1]);}
 function flat(out,ring,fn){poly(out,pos(ring).map(p=>[p[0],p[1],fn(...p)]));}
 function rod(out,a,b,r,N=9){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p).normalize();
  const u=d.clone().cross(new T.Vector3(Math.abs(d.z)>.9?1:0,0,Math.abs(d.z)>.9?0:1)).normalize(),w=d.clone().cross(u);
  const at=(p,i)=>{const z=i/N*2*Math.PI;return p.clone().addScaledVector(u,r*Math.cos(z)).addScaledVector(w,r*Math.sin(z)).toArray()};
  for(let i=0;i<N;i++)poly(out,[at(p,i),at(p,i+1),at(q,i+1),at(q,i)]);
 }
 function solid(out,base,top){poly(out,top);poly(out,[...base].reverse());for(let j=0;j<base.length;j++){const k=(j+1)%base.length;poly(out,[base[j],base[k],top[k],top[j]]);}}
 for(const [r,fn] of datum)flat(part('벤치 앞과 현관 앞의 연결 보행면','mortar','walk'),r,fn);
 // Stone riser infill is confined to the INSIDE face of the original planter.
 // Keep the outer grooved-ramp face, cap and rail profile exactly as registered.
 for(const [a,b] of oldCurbSections){
  const A=[a[0]-.003,a[1]],B=[b[0]-.003,b[1]];
  poly(part('옆길 안쪽 돌화단 벽 보강','rock'),[[...A,deckFloor(...A)-.044],[...B,deckFloor(...B)-.044],[...B,22.168],[...A,22.168]]);
 }
 // New pavers adopt the same size and angular registration as the v24 pavers.
 const U=.99/Math.hypot(.99,35.63),V=35.63/Math.hypot(.99,35.63);
 const uv=([x,n])=>[-U*(x+147.60)+V*(n-161.42),V*(x+147.60)+U*(n-161.42)];
 const xn=([u,d])=>[-147.60-U*u+V*d,161.42+V*u+U*d];
 const insideP=datum.map(([r,f])=>{const a=pos(r.map(uv));return [a,bounds(a),edges(a),f]});
 const DU=.237,DD=.135,steps=[0,.21,.34,.66,.79,1.0],jog=[0,0,.024,.024,0,0];
 const window=bounds(insideP.flatMap(p=>p[0]));
 const salt=(x,y)=>Math.abs(((x*48271)^(y*196613)^(x*y*3011))%53);
 const joints=.010;
 let tileCount=0;
 for(let j=Math.floor(window[1]/DD);j<=Math.ceil(window[3]/DD);j++){
  const z=DD*j,rowShift=(j%2)*DU*.5,peers=insideP.filter(r=>r[1][1]<z+DD&&r[1][3]>z);
  if(!peers.length)continue;
  for(let i=Math.floor((window[0]-rowShift)/DU);i<=Math.ceil((window[2]-rowShift)/DU);i++){
   const x=i*DU+rowShift,b=[x+joints,z+joints,x+DU-joints+.024,z+DD-joints],C=salt(i,j);
   const can=peers.filter(r=>overlaps(r[1],b));
   if(!can.length)continue;let kept=false;
   for(let k=1;k<steps.length;k++){
    const z0=line(b[1],b[3],steps[k-1]),z1=line(b[1],b[3],steps[k]),j0=jog[k-1],j1=jog[k];
    const tile=[[b[0]+j0,z0],[x+DU-joints+j0,z0],[x+DU-joints+j1,z1],[b[0]+j1,z1]];
    for(const [,,ff,f] of can){
     const a=clipAll(tile,ff);if(Math.abs(area(a))<5e-7)continue;
     const key=f!==seam?'warm'+(C%4):'p'+(C<19?0:C<35?1:C<43?2:C<49?3:4);
     flat(part('옆 테라스와 앞마당의 낱장 포장',key),a.map(xn),(x,n)=>f(x,n)+.022);
     kept=true;
    }
   }
   if(kept)tileCount++;
  }
 }
 // Ground the two EXISTING benches, preserving both plan centres and long axes.
 // Survey #42/#44 and approach video 62s show both open seat sides facing the paving,
 // away from the tree. Flip the front/back at each centre and resample foot heights.
 for(const [x,n,ang,id] of seated){
  const cs=ang===0?1:0,sn=ang===0?0:1,cx=x+.20*cs,cn=n+.20*sn;
  const benchHeight=(a,b)=>b<JOINT?deckFloor(a,b):a<=west(b)+.001?seam(a,b):nativeApr(a,b);
  const mid=benchHeight(cx,cn)+.018;
  const set=(q,p,h)=>[cx-q*cs+p*sn,cn-q*sn-p*cs,h];
  const foot=(q,p)=>{const a=set(q,p,0);return benchHeight(a[0],a[1])+.014};
  const label='큰나무 뒤 ㄱ자 벤치 '+(ang===90?'가로':'세로');
  const wood=(q0,q1,z0,z1,i)=>{
   const r=[set(q0,-.833,z0),set(q1,-.833,z0),set(q1,.833,z0),set(q0,.833,z0)];
   solid(part(label+' 나무 판재','wood'+i),r.map(p=>[p[0],p[1],p[2]-.037]),r.map(p=>[p[0],p[1],z1]));
  };
  for(let i=0;i<4;i++)wood(-.192+i*.098,-.107+i*.098,mid+.430,mid+.45,i%3);
  for(let i=0;i<4;i++)wood(.153+i*.019,.188+i*.019,mid+.52+i*.079,mid+.565+i*.079,(i+2)%3);
  const iron=part(label+' 굽은 주철','steel');
  for(const l of [-.648,.648]){
   const chain=[set(-.177,l,foot(-.177,l)),set(-.118,l,mid+.13),set(-.033,l,mid+.19),set(-.014,l,mid+.25),set(-.053,l,mid+.397),set(.164,l,mid+.397),set(.145,l,mid+.25),set(.153,l,mid+.15),set(.198,l,foot(.198,l))];
   for(let i=1;i<chain.length;i++)rod(iron,chain[i-1],chain[i],.024,7);
   const back=[set(.153,l,mid+.394),set(.171,l,mid+.48),set(.214,l,mid+.665),set(.237,l,mid+.823)];
   for(let i=1;i<back.length;i++)rod(iron,back[i-1],back[i],.022,7);
  }
 }
 // First upper landing includes an actual gray inset grate visible in 161443.
 // Reseat it with the regraded hidden bend; preserve its surveyed plan.
 flat(part('옆길 굽이의 기존 점검 덮개','grate'),[[-148.13,147.88],[-147.06,147.88],[-147.06,148.83],[-148.13,148.83]],(x,n)=>turnZ(x,n)+.039);
 for(let i=1;i<5;i++){const a=-148.13+.214*i;
  flat(part('점검 덮개 사이 recessed joint','joint'),[[a-.008,147.89],[a+.008,147.89],[a+.008,148.82],[a-.008,148.82]],(x,n)=>turnZ(x,n)+.061);
 }
 // Trim only the native ground triangles protruding through this flooring.
 // The previous lower path, sill, planter, trees and façades are not touched.
 const region=datum.flatMap(([r])=>[r]).map(r=>({b:bounds(r),f:edges(r)}));
 function trimNative(o){
  const p=o.geometry?.attributes.position,ii=o.geometry?.index;if(!p)return null;
  const inv=o.matrixWorld.clone().invert(), cache=Array.from({length:p.count},(_,j)=>toPlan(o,p,j));
  let count=0;const arrays=[];
  for(let j=0;j<(ii?.count??p.count);j+=3){
   const tri=[0,1,2].map(k=>cache[ii?ii.getX(j+k):j+k]), ps=bounds(tri);
   let qs=[tri];
   if(Math.abs(area(tri))>1e-8&&tri.some(p=>p[2]>20.6)&&tri.every(p=>p[2]<22.42)){
    for(const s of region){
     if(!overlaps(ps,s.b))continue;
     qs=qs.flatMap(a=>{
      if(Math.abs(area(clipAll(a,s.f)))<2e-9)return [a];
      count++;return cutout(a,s.f);
     });
    }
   }
   for(const r of qs)for(let k=1;k<r.length-1;k++)for(const a of [r[0],r[k],r[k+1]]){
    scratch.set(a[0],a[2],-a[1]).applyMatrix4(inv);arrays.push(scratch.x,scratch.y,scratch.z);
   }
  }
  if(!count)return null;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arrays,3));g.computeVertexNormals();g.computeBoundingSphere();
  return [o,g,count];
 }
 const cuts=[];
 for(const i of [5072,5073,5080])source.get(i).traverse(o=>{if(o.isMesh){const cut=trimNative(o);if(cut)cuts.push(cut)}});
 if(tileCount<500||!cuts.length)return {applied:false,reason:'missing pavers or local terrain scoping',tileCount,cuts:cuts.length};
 const group=new T.Group();group.name='7호관 · 실제 높이의 주현관 앞마당과 벤치';
 group.userData={dmuExteriorPatch:true,reviewId:tag,component_role:'survey_exterior'};
 group.matrix.copy(hall.matrixWorld).invert();group.matrixAutoUpdate=false;
 let triangles=0;
 for(const {name,key,role,verts} of parts.values()){
  if(!verts.length)continue;if(!verts.every(Number.isFinite))return {applied:false,reason:'nonfinite courtyard geometry'};
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:materials[key],side:T.DoubleSide,roughness:.92}));m.name='7호관 · '+name;
  m.userData={...group.userData,부위:m.name};
  if(role==='walk')Object.assign(m.userData,{component_role:'walk_surface',dmuV25CourtWalk:true});
  group.add(m);triangles+=verts.length/9;
 }
 const retired=[wide,face,...oldAnchors];
 for(const name of ['옆길 교차점의 회색 점검 덮개','점검 덮개 닫힌 줄눈']){
  const o=v18.getObjectByName('7호관 · '+name);if(o)retired.push(o);
 }
 for(const o of retired)o.visible=false;
 for(const [o,g] of cuts)o.geometry=g;
 hall.add(group);root.updateMatrixWorld(true);
 return root.userData[tag]={applied:true,meshParts:group.children.length,triangles,tileCount,replacedOversizeSlopingDeck:true,
  trimmedLocalTerrainPrimitives:cuts.length,retiredBenchNodes:seated.flatMap(s=>s[3]),benchCentres:seated.map(s=>s.slice(0,3)),
  benchSeatFacing:[[0,1],[1,0]],benchDirectionReviewV26:true,frontStoneLandingUnchanged:true,sideThresholdUnchanged:true,rampAndGateUnchanged:true,
  apronSeam:{threeX:[-146.64,-146.13],threeZ:[-163.62,-159.36],yRange:[21.53,21.61]},
  aboveY:[seam(-146,156.83),seam(-146,158.25)],proof:['39','40','41','42','43','44','농구장에서7호관가는길 51.5–53/60–62.98','20261204_161252 49–64.5','20261204_161443 0–8.5'],
  estimated:'unmeasured grade inside the narrow side bend and stone/paver dimensions'};
}
