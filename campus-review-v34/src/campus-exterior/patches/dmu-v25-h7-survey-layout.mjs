// Proportional reconstruction, not surveyed dimensions. Source anchors:
// #41–44, courtyard video 52–55s, and basketball approach 44–45, 51–53, 61.5–62.5s.
// The street-side fork, building wall, and door thresholds are fixed.
// The map is monotone in each operation (N then X), so the common seams do not swap sides.
const L=(a,b,t)=>a+(b-a)*t;
function curve(t,keys){if(t<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++)if(t<=keys[i][0])return L(keys[i-1][1],keys[i][1],(t-keys[i-1][0])/(keys[i][0]-keys[i-1][0]));return keys.at(-1)[1];}
const nD=[[141.60,0],[143.05,1.6],[145.69,5.10],[147.2,3.9],[150.6,2.25],[153.16,2.0],[155.44,2.20],[158.4,.78],[162.7,0]];
const nX=[[-154.6,0],[-150.7,1],[-140.05,1],[-132.45,0]];
const xD=[[-155.0,0],[-148.0,0],[-147.1,0],[-146.48,.68],[-145.3,3.94],[-143.0,4.63],[-141.46,5.12],[-139.3,3.77],[-137.2,2.40],[-135.3,1.22],[-133.05,0],[-130,0]];
const xN=[[144.15,0],[148.9,.18],[152.0,.52],[154.5,.83],[156.52,1],[158.11,1],[160.2,.62],[162.7,0]];
const yN=[[141.60,0],[145.69,-.19],[148.3,-.11],[150.6,-.496],[151.18,-.437],[152.07,-.324],[153.16,-.20],[154.18,-.125],[155.08,-.035],[155.44,.026],[157.75,.015],[162.7,0]];
export const originalOutlet={n:155.44000244140625,L:-144.83999633789062,R:-141.4600067138672,yl:21.534543991088867,yr:21.440000534057617};
export const modeKey='h7PhotoLayoutV28';
export function surveyPoint(x,y,z){
 const n=-z;
 if(n<=141.6||n>=162.7||x<=-154.6||x>=-132.45||y<17.8)return [x,y,z];
 const np=n+curve(n,nD)*curve(x,nX);
 const dx=curve(x,xD)*curve(np,xN);
 const dy=curve(n,yN)*curve(x,nX);
 return [x+dx,y+dy,-np];
}
export const bodyShift=[4.45,-.065,-2.20];
const treeShift=[4.08,-.065,-2.20];
export const treeFoot=[-145.42+treeShift[0],21.54+treeShift[1],-154.90+treeShift[2]];
const idTest = new Set([4412,4413,4414,4415,4416,4417,4418,4419,4489,4490,4492,4493,4494,4514,5071,5072,5073,5080]);
const bnd=[[-154.6,-132.45],[-162.7,-141.6]];
const eps=1e-7;
const bisect=(a,b)=>a.map((v,i)=>(v+b[i])*.5);
const differ=(a,b)=>a.some((v,i)=>Math.abs(v-b[i])>eps);
function clipping(ps,f,positive){
 if(!ps.length)return ps;
 const q=[];let a=ps.at(-1),u=f(a)*(positive?1:-1);
 for(const b of ps){
  const v=f(b)*(positive?1:-1);
  if((u>=0)!==(v>=0)&&Math.abs(u-v)>eps)q.push(a.map((k,i)=>L(k,b[i],u/(u-v))));
  if(v>=-eps)q.push(b);
  a=b;u=v;
 }
 return q;
}
const clip=[p=>p[0]-bnd[0][0],p=>bnd[0][1]-p[0],p=>p[2]-bnd[1][0],p=>bnd[1][1]-p[2]];
function partition(p){
 let q=p,kept=[];
 for(const f of clip){
  if(q.every(a=>f(a)>=-eps))continue;
  if(q.every(a=>f(a)<-eps))return {out:[...kept,q],inside:[]};
  const n=clipping(q,f,false);if(n.length>=3)kept.push(n);
  q=clipping(q,f,true);if(q.length<3)return {out:kept,inside:[]};
 }
 return {out:kept,inside:q};
}
const upperFamily=/높은 옆길의 연결 테라스 아랫벽|테라스의 바깥벽과 난간받침|테라스 벽 윗 덮개|테라스 외곽의 금속 난간|상부 경사로 옆 화강석|돌화단 평평한 덮개석|돌화단의 수평 줄눈|난간 안쪽의 이어진 식재 토양/;
const v23Family=/정면 마당과 현관 앞의 연속 보행면|회갈색 맞물림 보도블록|홈 경사로 오른편|모래밭 가장자리|실제로 남은 소방차 전용 표식|경사로 끝 흙화단 모서리|앞마당 모서리의 낮은 자연석 턱|주 현관과 이어진 넓은 흙마당/;
export function apply(T,scene){
 if(scene.userData[modeKey])return scene.userData[modeKey];
 if(!scene.userData.h7BackGuardV27?.applied||!scene.userData.h7CourtV25?.applied)return {applied:false,reason:'released H7 guard and courtyard required'};
 scene.updateMatrixWorld(true);
 const hall=scene.getObjectByName('H7_·_7호관')??scene.children.find(n=>n.userData.campus_id==='H7');
 const rampCandidates=[],candidates=[],benches=[],tree=[];
 const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
 scene.traverse(o=>{
  if(!o.isMesh||!visible(o)||!o.geometry?.attributes.position)return;
  const k=o.userData._sourceIndex??o.parent?.userData?._sourceIndex, rev=o.userData.reviewId;
  const n=o.name||'';
  if(/큰나무 뒤 ㄱ자 벤치/.test(n)){benches.push(o);return;}
  if(k===4515||k===4516){tree.push(o);return;}
  if(k===4493)rampCandidates.push(o);
  if(idTest.has(k)||['h7BackGuardV27','h7CourtRailV26'].includes(rev)||upperFamily.test(n)||v23Family.test(n)||
    (rev==='h7CourtV25'&&/벤치 앞과|옆길 안쪽|낱장 포장|점검 덮개/.test(n)))candidates.push(o);
 });
 if(rampCandidates.length<2||benches.length!==8||tree.length!==2||!hall)return {applied:false,reason:'registration meshes missing',ramp:rampCandidates.length,bench:benches.length,tree:tree.length,hall:!!hall};
 let hit=0,newFaces=0,benchFaces=0,trunkRefresh=0;
 // Use an adaptive subdivision of affected faces only. Old coarse terrain
 // triangles are clipped to the rectangle before a repeatable tessellation.
 function process(o,kind){
   const mesh=o.geometry,p=mesh.attributes.position, ix=mesh.index,w=o.matrixWorld,inv=w.clone().invert();
   const flat=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(w).toArray());
   const rev=o.userData.reviewId,name=o.name||'';
   const side=scene.userData.dmuEnableSideLaneV30&&(rev==='h7BackGuardV27'||upperFamily.test(name)&&!/돌화단|상부 경사로/.test(name)||
    (rev==='h7CourtV25'&&/낱장 포장|연결 보행면|점검 덮개/.test(name)));
   const warp=a=>{
    const b=surveyPoint(...a);
    if(!side)return b;
    if(rev==='h7BackGuardV27')return a;
    const n=-a[2],k=curve(n,[[150.70,0],[151.55,.30],[153.2,.80],[155.24,1]]);
    return a.map((x,i)=>L(x,b[i],k));
   };
   const get=kind==='hard'?a=>[a[0]+bodyShift[0],a[1]+bodyShift[1],a[2]+bodyShift[2]]:warp;
   const pbuf=[],q=new T.Vector3();
   let edited=0;
   function emit(P){q.set(...P).applyMatrix4(inv);pbuf.push(q.x,q.y,q.z);}
   function tri(a,b,c,warp,d=0){
     if(warp&&kind==='warp'&&d<5){
      const e=(p,q)=>(p[0]-q[0])**2+(p[2]-q[2])**2;
      const s=[e(a,b),e(b,c),e(c,a)],k=s.indexOf(Math.max(...s));
      if(s[k]>.70**2){
       if(k===0){const m=bisect(a,b);tri(a,m,c,true,d+1);tri(m,b,c,true,d+1);}
       if(k===1){const m=bisect(b,c);tri(a,b,m,true,d+1);tri(a,m,c,true,d+1);}
       if(k===2){const m=bisect(c,a);tri(a,b,m,true,d+1);tri(m,b,c,true,d+1);}
       return;
      }
     }
     if(warp){a=get(a);b=get(b);c=get(c);}
     const u=b.map((v,i)=>v-a[i]),v=c.map((w,i)=>w-a[i]);
     if((u[1]*v[2]-u[2]*v[1])**2+(u[2]*v[0]-u[0]*v[2])**2+(u[0]*v[1]-u[1]*v[0])**2<2e-13)return;
     emit(a);emit(b);emit(c);
   }
   const fan=(s,warp)=>{for(let i=1;i<s.length-1;i++)tri(s[0],s[i],s[i+1],warp);};
   const n=ix?.count??p.count;
   for(let j=0;j<n;j+=3){
    const P=[0,1,2].map(k=>flat[ix?ix.getX(j+k):j+k]);
    if(kind!=='warp'){
      const x=P.reduce((s,v)=>s+v[0],0)/3,n=-P.reduce((s,v)=>s+v[2],0)/3;
      const move=kind==='hard'||(x<-140&&n<159.1&&n>149.3);
      const v=move&&kind==='tree'?P.map(a=>[a[0]+treeShift[0],a[1]+treeShift[1],a[2]+treeShift[2]]):P;
      if(move)edited++;
      tri(...v,kind==='hard');continue;
    }
    if(P.every(a=>a[1]<17.8)||clip.some(f=>P.every(a=>f(a)<=eps))){tri(...P,false);continue;}
    const {out,inside}=partition(P);
    if(inside.length<3){tri(...P,false);continue;}
    edited++;for(const a of out)fan(a,false);fan(inside,true);
   }
   if(!edited)return 0;
   if(pbuf.length<9||pbuf.some(x=>!Number.isFinite(x)))throw Error('Malformed mapped mesh '+o.name);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pbuf,3));g.computeVertexNormals();g.computeBoundingSphere();o.geometry=g;
   newFaces+=pbuf.length/9;
   return edited;
 }
 for(const o of candidates)if(process(o,'warp'))hit++;
 for(const o of benches){
   benchFaces+=process(o,'hard');
   o.userData.dmuV28Seat=true;
 }
 for(const o of tree)trunkRefresh+=process(o,'tree');
 if(hit<40||benchFaces<100||trunkRefresh<100)return {applied:false,reason:'incomplete regional geometry',hit,benchFaces,trunkRefresh};
 const group=new T.Group();group.name='7호관 · 큰나무 뿌리칸 경계';
 group.userData={dmuExteriorPatch:true,reviewId:modeKey,component_role:'survey_exterior'};
 scene.add(group);scene.updateMatrixWorld(true);
 const turf=new T.MeshBasicMaterial({color:'#716652',side:T.DoubleSide});
 const stone=new T.MeshStandardMaterial({color:'#8a8882',roughness:.93});
 const profile=new T.MeshStandardMaterial({color:'#797772',roughness:.93});
 function box(name,m,x,y,z,w,h,d){
   const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.name=name;
   o.userData={...group.userData};group.add(o);return o;
 }
 // Photo #44: a low, square rim just around the trunk, not a raised pad under either bench.
 const [tx,ty,tz]=treeFoot,w=.68,d=.66,h=.075;
 box('7호관 · 큰나무 흙칸 바닥',turf,tx,ty+.004,tz,2*w-.19,.021,2*d-.18);
 for(const s of [-1,1]){
  box('7호관 · 돌띠 가로',profile,tx,ty+.015,tz+s*d,2*w+.12,h,.106);
  box('7호관 · 돌띠 세로',stone,tx+s*w,ty+.015,tz,.106,h,2*d-.10);
 }
 group.children[0].userData.dmuV28TreeBlock=true;
 const a=originalOutlet;
 const left=surveyPoint(a.L,a.yl,-a.n),right=surveyPoint(a.R,a.yr,-a.n);
 // Carry the landing into the existing paver apron with one continuous support
 // surface. Cut out the obsolete face fragments in this plane, not the walls,
 // roots, benches, or strips crossing the closed entrance.
 const rows=[
   [-left[2],left[0],right[0],left[1],right[1]],
   [157.92,-141.55,-135.94,21.554,21.458],
   [158.63,-142.10,-135.64,21.546,21.449],
   [159.45,-143.30,-135.56,21.558,21.454],
   [160.25,-143.59,-135.75,21.580,21.470],
   [160.92,-143.66,-136.34,21.581,21.490],
   [161.27,-143.58,-137.33,21.581,21.514],
 ];
 const limits=n=>{
   const a=Math.min(rows.length-2,Math.max(0,rows.findIndex(r=>r[0]>=n)-1));
   const b=rows[a],c=rows[a+1],t=(n-b[0])/(c[0]-b[0]);
   return b.map((v,i)=>L(v,c[i],t));
 };
 const zRamp=(x,n)=>{const [,l,r,a,b]=limits(n);return L(a,b,Math.max(0,Math.min(1,(x-l)/(r-l))));};
 const sections=rows.slice(1).map((b,i)=>{
   const a=rows[i];
   return {lo:a[0],hi:b[0],g:[
     p=>-p[2]-a[0],p=>b[0]+p[2],
     p=>p[0]-L(a[1],b[1],(-p[2]-a[0])/(b[0]-a[0])),
     p=>L(a[2],b[2],(-p[2]-a[0])/(b[0]-a[0]))-p[0],
   ],q:a};
 });
 const parentNames=/정면 마당과 현관 앞의 연속 보행면|벤치 앞과 현관 앞의 연결 보행면|회갈색 맞물림 보도블록|옆 테라스와 앞마당의 낱장 포장|홈 경사로 오른편/;
 let trims=0;
 for(const o of candidates){
   const k=o.userData._sourceIndex??o.parent?.userData?._sourceIndex;
   if(!parentNames.test(o.name)&&![5071,5072,5073,5080].includes(k))continue;
   const g=o.geometry,jj=g.index,P=g.attributes.position,N=jj?.count??P.count,M=o.matrixWorld,I=M.clone().invert();
   const points=Array.from({length:P.count},(_,j)=>new T.Vector3().fromBufferAttribute(P,j).applyMatrix4(M).toArray());
   let changed=0;const buf=[],v=new T.Vector3();
   const forward=(ps)=>{for(let k=1;k<ps.length-1;k++)for(const a of [ps[0],ps[k],ps[k+1]]){
      v.set(...a).applyMatrix4(I);buf.push(v.x,v.y,v.z);
   }};
   for(let j=0;j<N;j+=3){
     const P=[0,1,2].map(k=>points[jj?jj.getX(j+k):j+k]);
     if(P.some(p=>p[1]<21.26||p[1]>21.67)){forward(P);continue;}
     const mn=Math.min(...P.map(p=>-p[2])),mx=Math.max(...P.map(p=>-p[2]));
     let rings=[P];
     for(const s of sections){
       if(s.lo>=mx||s.hi<=mn)continue;
       const out=[];
       for(const q of rings){
         const i=s.g.reduce((p,f)=>clipping(p,f,true),q);
         if(i.length<3){out.push(q);continue;}
         changed++;
         let a=q;
         for(const f of s.g){
           const outside=clipping(a,f,false);if(outside.length>=3)out.push(outside);
           a=clipping(a,f,true);if(a.length<3)break;
         }
       }
       rings=out;
     }
     for(const p of rings)forward(p);
   }
   if(changed){
     if(!buf.length){o.visible=false;trims+=changed;continue;}
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(buf,3));g.computeVertexNormals();g.computeBoundingSphere();o.geometry=g;trims+=changed;
   }
 }
 const padPos=[], surfaceColors=['#68665f','#706c61','#777369','#625e56','#71675b'];
 const tiles=surfaceColors.map(()=>[]);
 const push=(buf,q,d=0)=>{
   const v=q.map(([x,,z])=>[x,zRamp(x,-z)+d,z]);
   for(let i=1;i<v.length-1;i++)for(const p of [v[0],v[i],v[i+1]])buf.push(...p);
 };
 for(let j=1;j<rows.length;j++){
   const [a,l,r]=rows[j-1],[b,L,R]=rows[j];
   push(padPos,[[l,0,-a],[r,0,-a],[R,0,-b],[L,0,-b]]);
 }
 for(let j=0,n=rows[0][0]+.013;n<rows.at(-1)[0];j++,n+=.15){
   const dx=.231,off=j%2*dx*.5;
   for(let i=0,x=-144.1+off;x<-135.45;i++,x+=dx){
      const tile=[[x+.010,0,-n],[x+dx-.010,0,-n],[x+dx-.010,0,-(n+.136)],[x+.010,0,-(n+.136)]];
      const b=tiles[(i*17+j*13+(i*j)%19)%tiles.length];
      for(const e of sections){
       if(e.hi<n||e.lo>n+.136)continue;
       const q=e.g.reduce((p,f)=>clipping(p,f,true),tile);
       if(q.length>=3)push(b,q,.019);
      }
   }
 }
 function addPave(name,buffer,color,nav=false){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(buffer,3));g.computeVertexNormals();g.computeBoundingSphere();
    const o=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.92}));o.name=name;
    o.userData={...group.userData};
    if(nav)Object.assign(o.userData,{dmuV25CourtWalk:true,component_role:'walk_surface'});
    group.add(o);
 }
 addPave('7호관 · 경사로와 마당 사이의 연속 보행면',padPos,'#56544c',true);
 for(let i=0;i<tiles.length;i++)if(tiles[i].length)addPave('7호관 · 경사로 끝 실물 비율 보도블록 '+i,tiles[i],surfaceColors[i]);

 scene.updateMatrixWorld(true);
 return scene.userData[modeKey]={applied:true,anchor:'front entrance and pre-ramp fork unchanged',registeredSources:['41–44','161252 52–55s','농구장→7호관 44–45,51–53,61.5–62.5','161443 0–4.5s'],
   movedTogether:['grooved ramp','left and right planter edges','two distinct rail segments with their bases','bench pair','large tree'],
   oldOutletWidthM:+(a.R-a.L).toFixed(3),newOutletWidthM:+(right[0]-left[0]).toFixed(3),
   oldOutletN:a.n,newOutletN:+(-left[2]).toFixed(3),left,right,
   benchDelta:bodyShift,treeFoot,benchFaces,trunkRefresh,meshes:hit,faces:newFaces,replacedLandingFragments:trims,uniformPaverBands:tiles.length,dimensions:'relative estimates, not field survey'};
}
