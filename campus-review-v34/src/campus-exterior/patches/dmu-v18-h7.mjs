
import {apply as applyV17} from './dmu-v16-h7.mjs';

// H7 ONLY. Positions are Three world converted from (X, north=-Z, elevation=Y).
// Externally visible topology from capture 161443 0.0–12.0 and 161252 18–32,
// checked against original survey 41–44 and November approach/back views.
// No photos, privacy-bypass, interior rooms or newly traversable doors.
export function apply(T,root) {
 const key='h7ForecourtV18';
 if(root.userData[key])return root.userData[key];
 root.updateMatrixWorld(true);
 const nodes=new Map();
 let hall;
 root.traverse(o=>{const d=o.userData;if(d.campus_id==='H7')hall=o;if(Number.isInteger(d._sourceIndex))nodes.set(d._sourceIndex,o);});
 const required=[4412,4413,4414,4415,4416,4417,4418,4419,4433,4438,4489,4493,4508,4513,4518,4523,4530,4544,5071,5072,5073,5080];
 if(!hall||required.some(i=>!nodes.has(i))||!/돌화단/.test(nodes.get(4412).userData._sourceName??'')||!/보도블록/.test(nodes.get(4513).userData._sourceName??''))return {applied:false,reason:'Hall 7 anchors not registered'};
 const old=applyV17(T,root);
 const oldRev=hall.getObjectByName('7호관 · 앞마당 바닥과 담장 안쪽 낮은 화단');
 if(!old.applied||!oldRev)return {applied:false,reason:'v17 baseline required'};
 const group=new T.Group();group.name='7호관 · 위쪽 옆현관과 연결 마당'; group.userData={dmuExteriorPatch:true,reviewId:key,component_role:'survey_exterior'};
 group.matrix.copy(hall.matrixWorld).invert();group.matrixAutoUpdate=false;

 const p3=p=>new T.Vector3(p[0],p[2],-p[1]);
 const c=(a,b,d)=>(b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1]);
 const cr=(p,q)=>p[0]*q[1]-p[1]*q[0];
 const area=(r)=>r.reduce((s,p,i)=>s+cr(p,r[(i+1)%r.length]),0)/2;
 const points=new Map(), materials=new Map();
 const cols={
  terrace:'#70665f', patio:'#655c53', sand:'#b4a17e', edge:'#a4a7a4',
  parapet:'#a9a59e', parapetCap:'#bcb5a9', metal:'#a5aaa6', wall:'#858987', crownstone:'#565a59',
  soil:'#716250', brick:'#956b60', joint:'#94887f', base:'#a6a4a0', canopy:'#9da8ad',
  door:'#3c4741', muntin:'#909d96', glazing:'#58645f', lights:'#727d7b', threshold:'#a5a29b',
  grate:'#a5a7a2', ochre:'#bc9853', white:'#adafa6', stone:'#756961',
 };
 function mat(key){
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color:cols[key]??'#999',side:T.DoubleSide,metalness:key==='metal'?.16:0,roughness:key==='metal'?.68:.91}));
  return materials.get(key);
 }
 const P=new T.Vector3(), tmp=new T.Vector3();
 function tri(name,color,a,b,d){
  const pa=p3(a),pb=p3(b),pd=p3(d);
  if(tmp.subVectors(pb,pa).cross(pd.clone().sub(pa)).lengthSq()<1e-14)return;
  if(!points.has(name))points.set(name,{color,verts:[]});
  for(const p of [pa,pb,pd])points.get(name).verts.push(p.x,p.y,p.z);
 }
 function face(name,color,ring){
  if(ring.length<3)return;
  for(let i=1;i<ring.length-1;i++)tri(name,color,ring[0],ring[i],ring[i+1]);
 }
 function quad(name,color,a,b,c,d){face(name,color,[a,b,c,d]);}
 function ribbon(name,color,a,b,w,zfun){
  const dx=b[0]-a[0],dn=b[1]-a[1],l=Math.hypot(dx,dn);
  if(l<1e-5)return;
  const di=[-dn/l*w*.5,dx/l*w*.5];
  face(name,color,[a,b,b,a].map((p,i)=>{const s=(i<2?1:-1);const x=p[0]+s*di[0],n=p[1]+s*di[1];return [x,n,zfun(x,n)]}));
 }
 function box(name,color,xa,xb,na,nb,lo,hi) {
  const a=[[xa,na,lo],[xb,na,lo],[xb,nb,lo],[xa,nb,lo]], b=a.map(p=>[p[0],p[1],hi]);
  face(name,color,b);face(name,color,[...a].reverse());
  for(let i=0;i<4;i++){const k=(i+1)%4;quad(name,color,a[i],a[k],b[k],b[i]);}
 }
 function rod(name,color,a,b,r,sides=8){
  a=p3(a);b=p3(b);const v=b.clone().sub(a);
  if(v.lengthSq()<1e-12)return;
  v.normalize();const u=v.clone().cross(new T.Vector3(Math.abs(v.y)>.9?1:0,Math.abs(v.y)>.9?0:1,0)).normalize(),w=v.clone().cross(u).normalize();
  const pp=(p,i)=>{const f=i*Math.PI*2/sides,q=p.clone().addScaledVector(u,Math.cos(f)*r).addScaledVector(w,Math.sin(f)*r);return [q.x,-q.z,q.y];};
  for(let i=0;i<sides;i++)quad(name,color,pp(a,i),pp(b,i),pp(b,i+1),pp(a,i+1));
 }
 const clip=(r,f)=>{
  const out=[];if(!r.length)return out;let a=r[r.length-1],va=f(a);
  for(const b of r){const vb=f(b);if((va>=0)!==(vb>=0)){const j=va/(va-vb);out.push(a.map((p,i)=>p+j*(b[i]-p)));}if(vb>=0)out.push(b);a=b;va=vb;}
  return out;
 };
 const clips=(a,fs)=>fs.reduce((r,f)=>r.length>=3?clip(r,f):[],a);
 const edges=(r)=>{if(area(r)<0)r=[...r].reverse();return r.map((p,i)=>q=>c(p,r[(i+1)%r.length],q));};
 function cutTerrain(m,polys) {
  // Split only the primitives under the two new closed domains, and retain
  // all untouched geometry/colour outside their plan footprints.
  const a=m.geometry?.getAttribute('position'),ii=m.geometry?.index;
  if(!a)return null;
  const inv=m.matrixWorld.clone().invert(), vs=[], out=[];
  const bb=m.geometry.boundingBox?.clone()??new T.Box3().setFromBufferAttribute(a);
  bb.applyMatrix4(m.matrixWorld);
  if(bb.max.x< -157||bb.min.x> -132||bb.min.z> -145.5||bb.max.z< -180.0)return null;
  for(let i=0;i<a.count;i++){P.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);vs.push([P.x,-P.z,P.y]);}
  const N=ii?.count??a.count;let removed=0;
  for(let j=0;j<N;j+=3){
   const t=[0,1,2].map(i=>vs[ii?ii.getX(j+i):j+i]);
   let fragments=[t];
   if(Math.abs(area(t))>1e-8&&t.every(p=>p[2]<22.6&&p[2]>18)){
    for(const f of polys){
      const next=[];
      for(const q of fragments){
       if(Math.abs(area(clips(q,f)))<1e-8){next.push(q);continue;}
       removed++;let rem=q;
       for(const fn of f){
        const piece=clip(rem,p=>-fn(p));
        if(Math.abs(area(piece))>1e-8)next.push(piece);
        rem=clip(rem,fn);if(rem.length<3)break;
       }
      }
      fragments=next;if(!fragments.length)break;
    }
   }
   for(const r of fragments)for(let k=1;k<r.length-1;k++)for(const p of [r[0],r[k],r[k+1]]){P.copy(p3(p)).applyMatrix4(inv);out.push(P.x,P.y,P.z);}
  }
  if(!removed)return null;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(out,3));geo.computeVertexNormals();geo.computeBoundingSphere();return [m,geo,removed];
 }

 // Captures 161252 and 161443 show two connected hard surfaces at different
 // elevations. The upper side walkway follows the wall *behind* the sloped
 // stone bed, not across the main ramp and not down to the service shutter.
 const CAP=22.289, DECK=22.214, JOIN=155.44, START=150.60;
 const outside=[
  [-145.24,START],[-145.078,151.034],[-145.018,151.573],[-144.97,152.25],
  [-144.891,153.08],[-144.813,154.16],[-144.689,155.12],[-144.713,155.28],[-144.856,155.39],[-145.14,JOIN],
 ];
 const inside=outside.map(([x,n],i)=>[x-(i<2?.69:.73),n]);
 const pointsN=[149.55,150.07,START,151.034,151.573,152.25,153.08,154.16,155.12,155.28,155.39,JOIN,156.5,157.85,159.15];
 const innerWall=n=>n<151.04?(-148.87+(n-149.51)*(1.56/1.53)+.04):(-147.31-(n-151.04)*(.55/16.11)+.08);
 function outer(n){
  if(n<START)return -145.93+.007*(n-START);
  for(let i=1;i<inside.length;i++)if(n<=inside[i][1]+1e-8){
   const [a,b]=[inside[i-1],inside[i]],t=(n-a[1])/(b[1]-a[1]);return a[0]+t*(b[0]-a[0]);
  }
  return -145.87+.271*(n-JOIN);
 }
 // Use the last registered grooved slab corners as the shared datum.
 // Blend to the court's mild 1.65% transverse fall beyond the paving threshold.
 const [last]=JSON.parse(nodes.get(4493).userData.zone5_walk_quads).slice(-1), [rampE,rampW]=[last[1],last[2]];
 const outlet=x=>{const u=Math.max(0,Math.min(1,(x-rampW[0])/(rampE[0]-rampW[0])));
  return rampW[2]+u*(rampE[2]-rampW[2]) 
    -.0165*(x- Math.max(rampW[0],Math.min(rampE[0],x)));
 };
 const yardZ=(x,n)=>{
  const d=Math.min(Math.max(0,n-JOIN),12.8),w=Math.min(1,d/3.16);
  return (1-w)*outlet(x)+w*(21.518-.0165*(x+144.0)+.0044*d);
 };
 const deckZ=(x,n)=>n<=154.8?DECK:DECK+(yardZ(x,159.15)-DECK)*Math.min(1,(n-154.8)/(159.15-154.8));
 // Walkway, ramp-in branch, L bend and level lip at the higher door.
 const deckPieces=[];
 for(let i=1;i<pointsN.length;i++){
  const a=pointsN[i-1],b=pointsN[i];
  deckPieces.push([[innerWall(a),a],[outer(a),a],[outer(b),b],[innerWall(b),b]]);
 }
 const corner=[[-156.025,145.68],[-146.07,145.68],[-145.91,147.26],[-145.936,149.55],[-148.806,149.55],[-155.97,149.31]];
 // The facade runs south of the original footprint along y=149.23..149.51.
 // Door/canopy are representations of the extant closed side entry only.
 deckPieces.unshift(corner);
 for(const ring of deckPieces)face('옆현관 적갈색 포장 테라스','terrace',ring.map(([x,n])=>[x,n,deckZ(x,n)]));
 function parapet(a,b,solid){
  const to=(p,h)=>[p[0],p[1],h];
  const dx=b[0]-a[0],dn=b[1]-a[1],d=Math.hypot(dx,dn),inw=solid?.125:.095;
  const u=[-dn/d*inw,dx/d*inw];
  const h=solid?.79:.18;
   const [a0,b0,c0,d0]=[a,b,[b[0]+u[0],b[1]+u[1]],[a[0]+u[0],a[1]+u[1]]].map(e=>to(e,DECK-.215));
  // Continuous pale fascia below the rail deck, tied back to the recorded
  // south approach datum. It is outside the lower pedestrian path.
  const foot=(x,n)=> (n<148? 20.17+.25*(n-145.68):20.75+.058*(n-148));
  quad('높은 옆길의 연결 테라스 아랫벽','base',
   [...a,foot(...a)],[...b,foot(...b)],b0,a0);
  const [a1,b1,c1,d1]=[a0,b0,c0,d0].map(e=>to(e,DECK+h));
  quad('테라스의 바깥벽과 난간받침','parapet',a0,b0,b1,a1);quad('테라스의 바깥벽과 난간받침','parapet',c0,d0,d1,c1);
  quad('테라스의 바깥벽과 난간받침','parapet',d0,a0,a1,d1);quad('테라스의 바깥벽과 난간받침','parapet',b0,c0,c1,b1);
  quad('테라스 벽 윗 덮개','parapetCap',a1,b1,c1,d1);
  if(!solid){
   const ctr=(p,h)=>[p[0]+.5*u[0],p[1]+.5*u[1],DECK+h];
   for(const h of [.38,.62,.82])rod('테라스 외곽의 금속 난간','metal',ctr(a,h),ctr(b,h),.018);
   const N=Math.max(1,Math.ceil(d/1.12));for(let i=0;i<=N;i++){
    const p=[a[0]+dx*i/N,a[1]+dn*i/N];rod('테라스 외곽의 금속 난간','metal',ctr(p,.174),ctr(p,.82),.026);}
  }
 }
 parapet([-155.98,145.69],[-150.65,145.69],true);
 parapet([-150.65,145.69],[-146.07,145.69],false);
 parapet([-146.07,145.69],[-145.91,147.26],false);
 parapet([-145.91,147.26],[-145.92,150.60],false);
 // Connect retaining walls to a constant cap; below it the exposed face
 // shortens as the grooved ramp climbs. No freestanding wall across the ramp.
 const footing=n=>20.76+.118*(n-START);
 const closedBed=[...outside,...[...inside].reverse()];
 for(let i=0;i<closedBed.length;i++){
  const a=closedBed[i],b=closedBed[(i+1)%closedBed.length],dx=b[0]-a[0],dn=b[1]-a[1],L=Math.hypot(dx,dn),u=[-dn/L*.096,dx/L*.096];
  const zz=p=>i<outside.length&&i!==outside.length-1?footing(p[1]):deckZ(p[0],p[1])-.07;
  quad('상부 경사로 옆 화강석 돌화단 벽','wall',[...a,zz(a)],[...b,zz(b)],[...b,CAP],[...a,CAP]);
  const top=(p,off)=>[p[0]+u[0]*off,p[1]+u[1]*off,CAP];
  quad('돌화단 평평한 덮개석','crownstone',top(a,0),top(b,0),top(b,1),top(a,1));
  if(i<outside.length){
   const anchor=(p,z,off)=>[p[0]+u[0]*off,p[1]+u[1]*off,z];
   for(const h of [.205,.425,.64])rod('경사로를 따르는 화단의 세 줄 난간','metal',anchor(a,CAP+h,.52),anchor(b,CAP+h,.52),h>.5?.023:.013);
   if(i%2===0||i===outside.length-1)rod('경사로를 따르는 화단의 세 줄 난간','metal',anchor(a,CAP,.52),anchor(a,CAP+.648,.52),.023,8);
   if(i<outside.length-1){
    // Course joints only on the filmed face. The bed is closed independently behind them.
    const q=(p,h,off)=>[p[0]+u[0]*off,p[1]+u[1]*off,h];
    for(let h=CAP-.19;h>Math.max(zz(a),zz(b))+.03;h-=.207)rod('돌화단의 수평 줄눈','crownstone',q(a,h,-.020),q(b,h,-.020),.009,4);
   }
  }
 }
 for(let i=1;i<outside.length;i++)quad('난간 안쪽의 이어진 식재 토양','soil',[...inside[i-1],CAP-.018],[...outside[i-1],CAP-.018],[...outside[i],CAP-.018],[...inside[i],CAP-.018]);
 // Close the short root-pocket/upper-walk transition in profile rather than
 // leaving a hovering pavement edge above the front apron.
 for(let i=12;i<pointsN.length;i++){
  const a=pointsN[i-1],b=pointsN[i],p=outer(a),q=outer(b);
  quad('마당에서 옆길로 오르는 포장 가장자리','stone',
   [p,a,yardZ(p,a)-.076],[q,b,yardZ(q,b)-.076],[q,b,deckZ(q,b)],[p,a,deckZ(p,a)]);
 }
 // Rectangular paved insert at the turn, not a cut through the deck.
 const zz=DECK+.012;
 box('옆길 교차점의 회색 점검 덮개','grate',-148.13,-147.06,147.88,148.83,DECK+.002,zz);
 for(let i=1;i<6;i++)ribbon('점검 덮개 닫힌 줄눈','terrace',[-148.13+i*.177,147.88],[-148.13+i*.177,148.83],.012,()=>zz+.0013);

 const door={x:-155.889,n0:146.07,n1:149.325,z:DECK+.021,h:2.01};
 const [x,n0,n1,z,dz]=[door.x,door.n0,door.n1,door.z,door.h], W=n1-n0;
 box('옆현관의 물끊기 문턱','threshold',x-.08,x+.79,n0-.055,n1+.02,DECK-.048,z);
 box('옆현관의 닫힌 유리문 바탕','door',x-.027,x+.012,n0,n1,z,z+dz);
 for(let i=0;i<4;i++)box('옆현관 유리 네 면','glazing',x+.014,x+.024,n0+W*(i+.032)/4,n0+W*(i+1-.032)/4,z+.19,z+dz-.039);
 for(let i=0;i<=4;i++)box('옆현관 은빛 문틀','muntin',x+.027,x+.085,n0+W*i/4-.023,n0+W*i/4+.023,z,z+dz);
 for(const h of [z+.055,z+.19,z+1.046,z+dz-.025])box('옆현관 은빛 문틀','muntin',x+.031,x+.075,n0-.022,n1+.002,h-.017,h+.017);
 box('기존 옆현관 회청색 차양','canopy',x-.24,x+.96,n0-.24,n1+.106,z+dz+.014,z+dz+.355);
 box('옆현관 차양 하부','threshold',x-.21,x+.945,n0-.20,n1+.095,z+dz-.006,z+dz+.019);
 // Short existing brick return, with grey plinth; window band above unaltered.
 const brickN=x=>149.23+(x+156.49)*(.28/7.62)-.038;
 for(let k=0;k<2;k++){
  const a=k===0?-155.93:-152.35,b=k===0?-152.35:-148.88;
  quad('옆현관 통로의 회색 벽 아랫단','base',[a,brickN(a),DECK-.025],[b,brickN(b),DECK-.025],[b,brickN(b),DECK+.615],[a,brickN(a),DECK+.615]);
  quad('옆현관 통로의 붉은 벽돌 되돌이','brick',[a,brickN(a),DECK+.615],[b,brickN(b),DECK+.615],[b,brickN(b),DECK+3.42],[a,brickN(a),DECK+3.42]);
  for(let i=1;i<37;i++){const y=DECK+.615+i*.0745;if(y>DECK+3.42)break;
   quad('붉은 벽돌 되돌이의 낮은 줄눈','joint',[a,brickN(a)-.006,y],[b,brickN(b)-.006,y],[b,brickN(b)-.006,y+.0031],[a,brickN(a)-.006,y+.0031]);}
 }

 // The full stone-edged sand corner is reconstructed from two held angles.
 // One continuous 1–2% grade substitutes the v17 stacked terrain overlays.
 const xWest=n=> -145.75 + .092*Math.max(0,n-166.5)
    - Math.max(0,Math.min(.52,(n-158.6)*.36,(166.5-n)*.25));
 const xEast=n=>-135.75+.116*(n-159.2);
 const apron=[];
 const A=[JOIN,158.6,160.05,163.78,166.5,176.5];
 for(let i=1;i<A.length;i++){
  const a=A[i-1],b=A[i];
  const ring=[[xWest(a),a],[xEast(a),a],[xEast(b),b],[xWest(b),b]];
  if(i===1){
   for(const [l,h] of [[-165,rampW[0]],[rampW[0],rampE[0]],[rampE[0],-125]])
    apron.push(clips(ring,[p=>p[0]-l,p=>h-p[0]]));
  }else apron.push(ring);
 }
 const phi=.99/Math.hypot(.99,35.63),co=35.63/Math.hypot(.99,35.63);
 const u=([x,n])=>-phi*(x+147.6)+co*(n-161.42),d=([x,n])=>co*(x+147.6)+phi*(n-161.42);
 const near=p=>u(p)-(3.82+.60*(d(p)-3.56));
 const front=p=>d(p)-(3.57-.092*(u(p)-3.82));
 const side=p=> xEast(p[1])-1.03-p[0];
 const Fmin=[near,front,side];
 const soilCut=[];
 for(const ring of apron){
  const layer=(name,color,arr,offset)=>face(name,color,arr.map(([x,n])=>[x,n,yardZ(x,n)+offset]));
  layer('상단 홈과 곧바로 맞닿는 마당 입구 포장','patio',clip(ring,p=>-near(p)),0);
  layer('현관과 흙마당 사이의 끊기지 않은 포장','patio',clips(ring,[near,p=>-front(p)]),0);
  layer('담장쪽 벤치 앞 옆 포장','patio',clips(ring,[near,front,p=>-side(p)]),0);
  layer('하나로 이어지는 평평한 흙마당','sand',clips(ring,Fmin),-.010);
  layer('경계에 맞닿아 놓인 낮은 회색 경계석','edge',clips(ring,[near,p=>.100-near(p),front,side]),.008);
  layer('경계에 맞닿아 놓인 낮은 회색 경계석','edge',clips(ring,[p=>near(p)-.100,front,p=>.104-front(p),side]),.008);
  soilCut.push(edges(ring));
 }
 // Re-seat the v17 clip-strip and short root pocket right at the entrance.
 // Its top sits flush with the uppermost grooved slab with a thin join stone.
 for(const [a,b] of [[-144.59,rampE[0]],[rampE[0],-135.75+.116*(JOIN-159.2)]])
  ribbon('홈 경사로와 앞마당 사이의 눈에 보이는 머리띠','edge',[a,JOIN+.04],[b,JOIN+.04],.08,(x,n)=>yardZ(x,n)+.004);
 function xy(u,d){return [-147.60-phi*u+co*d,161.42+co*u+phi*d];}
 const mark=(color,r)=>{
  const fg=edges(r.map(p=>xy(...p)));
  for(const a of apron)face('마당 포장에 남은 기하 무늬 '+color,color,clips(a,[...fg,p=>-near(p)]).map(([x,n])=>[x,n,yardZ(x,n)+.014]));
 };
 // Conservatively retain the yellow oblique hatch, not the former synthetic
 // broad yellow slab. No extra signage or unverifiable stencil text.
 for(const s of [-1,1])for(let i=0;i<7;i++){
  const a=(2.1+i*.825),t=s*(2.27+.045*i);
  mark('ochre',[[t-.16,a],[t+.27,a+.18],[t+.36,a+.535],[t-.065,a+.366]]);
 }
 for(let k=0;k<32;k++){
  const fn=i=>i*Math.PI/16;
  const p=(i,r)=>[.10+Math.cos(fn(i))*r,5.42+Math.sin(fn(i))*r];
  mark('ochre',[p(k,.85),p(k+1,.85),p(k+1,.775),p(k,.775)]);
 }

 // Replace just the observed forecourt surface (keep the original ground
 // outside it) and retire the older material layers; no modifications to
 // any service, walk or gate mesh owned by the 6–7 approach.
 const replacement=[];
 for(const i of [5072,5073,5080]){
   nodes.get(i).traverse(m=>{if(m.isMesh){const q=cutTerrain(m,soilCut);if(q)replacement.push(q);}});
 }
 const retire=[4412,4413,4414,4416,4419];
 const movedTrees=[4415,4417,4418];
 if(replacement.length<2||!points.has('상부 경사로 옆 화강석 돌화단 벽')||!points.has('하나로 이어지는 평평한 흙마당'))return {applied:false,reason:'registration domain not covered'};
 let triangles=0;
 for(const [name,{color,verts}] of points){
  if(!verts.length||!verts.every(Number.isFinite))return {applied:false,reason:'nonfinite model'};
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geom.computeVertexNormals();geom.computeBoundingSphere();
  const m=new T.Mesh(geom,mat(color));
  m.name='7호관 · '+name;m.userData={...group.userData,부위:m.name};
  if(name==='옆현관 적갈색 포장 테라스'||name.startsWith('상단 홈')||name.startsWith('현관과 흙')||name.startsWith('담장쪽'))m.userData.component_role='walk_surface';
  group.add(m);triangles+=verts.length/9;
 }
 // Existing stems, branch and leaves share a tree assembly transform. Move
 // only the three in the registered #41 strip as one part, not campus trees.
 const shift=new T.Vector3(1.27,0,0);
 for(const i of movedTrees){
  const o=nodes.get(i), inv=o.parent.matrixWorld.clone().invert();
  const delta=shift.clone().applyMatrix4(inv).sub(new T.Vector3().applyMatrix4(inv));
  o.position.add(delta);o.updateMatrix();
 }
 for(const [m,g] of replacement)m.geometry=g;
 for(const i of retire)nodes.get(i).visible=false;
 for(const m of oldRev.children)if(!/화단 흙|돌턱/.test(m.name))m.visible=false;
 hall.add(group);
 root.updateMatrixWorld(true);
 return root.userData[key]={applied:true,revisedFrom:'v17',parts:group.children.length,triangles,retired:retire,
  groundPrimitives:replacement.length,shiftedWithPlanter:movedTrees,mainThresholdUnchanged:true,gateAndRampUnchanged:true,
  door:{x,n0,n1,z},entryJoin:{n:JOIN,centerX:-143.0,centerHeight:yardZ(-143,JOIN)},
  lowerWallJoin:{x:-145.24,n:START,top:CAP},estimated:true};
}

