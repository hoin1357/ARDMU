// Re-register the visible Hall 7 section using 161227 00–02 s, original
// #41, 161443 00–03.23 s and basketball→H7 44 s. V31's sloped cover is NOT
// applied: the shutter fascia and upper edge are registered in one plane.
import {b} from './dmu-v23-h7-rear.mjs';
import {surveyPoint} from './dmu-v25-h7-survey-layout.mjs';
import {roundCrown} from '../../dmu-tree-round.mjs';
const id='h7ShutterPlanterV32',Z=-145.69,X=-146.072,W=7.65,lower=17.27,floorY=21.999;
const rows=[
 [-145.48,140.93,17.42,20.10],[-143.3,141.07,17.8,20.25],[-141.25,141.23,18.19,20.45],
 [-140.45,141.35,18.39,20.56],[-139.82,141.61,18.52,20.77],[-139.59,142.04,18.61,20.86],
 [-139.66,142.53,18.76,20.91],[-139.94,143.42,18.98,21.0],[-142.75,147.39,20.02,21.92],[-145.24,150.60,20.75,22.289],
];
const lerp=(a,c,t)=>a+(c-a)*t;
const between=(a,c,t)=>a.map((x,i)=>lerp(x,c[i],t));
const remap=(v,rows)=>{
 for(let i=1;i<rows.length;i++)if(v<=rows[i][0]){
  const a=rows[i-1],c=rows[i];return lerp(a[1],c[1],(v-a[0])/(c[0]-a[0]));
 }
 return v+rows.at(-1)[1]-rows.at(-1)[0];
};
export function apply(T,scene){
 if(scene.userData[id])return scene.userData[id];
 if(!scene.userData.h7SideLaneV30?.applied||scene.userData.h7ShutterSupportV31?.applied)
  return {applied:false,reason:'apply on v30 section, not over v31 fill'};
 scene.updateMatrixWorld(true);
 const hall=scene.getObjectByName('H7_·_7호관');
 const terrace=hall?.getObjectByName('7호관 · 위쪽 옆현관과 연결 마당');
 const rear=hall?.getObjectByName('7호관 · 6호관 쪽 뒷면과 낮은 셔터');
 const skirt=terrace?.getObjectByName('7호관 · 높은 옆길의 연결 테라스 아랫벽');
 const oldCover=rear?.getObjectByName('낮은 세 칸 · 흰 콘크리트 윗턱');
 const oldRust=rear?.getObjectByName('낮은 셔터 왼쪽 작은 적갈색 패널');
 const stone=hall?.getObjectByName('6~7호관 외부 연결 v18 · 셔터 앞에서 상부까지 이어지는 곡선 돌화단 벽');
 const cap=hall?.getObjectByName('6~7호관 외부 연결 v18 · 돌화단 상단 콘크리트 두겁');
 const rail=hall?.getObjectByName('6~7호관 외부 연결 v18 · 돌화단 위 연속 세 줄 난간');
 if(![skirt,oldCover,oldRust,stone,cap,rail].every(x=>x?.visible))return {applied:false,reason:'old surveyed parts not present'};
 const old=new Map(), ground=[];
 const all=['낮은 세 칸 · 얕은 아래 인방','낮은 세 칸 · 세로 벽기둥','밝은 오른쪽 막힘 판','회색 롤링 셔터 · 바탕',
   '회색 롤링 셔터 · 실제 가로살','롤링 셔터 · 외곽 가이드','안쪽 청회색 양짝 닫힌 문','안쪽 양짝문의 얕은 들어감',
   '안쪽 양짝문의 콘크리트 측면','안쪽 양짝문의 윗반자','초록 차양 · 이어진 곡면','초록 차양 · 곡면 틀','차양 밑 작은 회색 배수관'];
 const doors=rear.children.filter(o=>o.isMesh&&all.includes(o.name)&&o.visible);
 scene.traverse(o=>{
  if(!o.isMesh||!o.visible)return;
  const k=o.userData._sourceIndex??o.parent?.userData?._sourceIndex;
  if([4541,4549,4556].includes(k))old.set(k,o);
  if([5071,5072,5073,5080].includes(k))ground.push(o);
 });
 if(doors.length!==all.length||old.size!==3||!ground.length)return {applied:false,reason:'lower section anchor mismatch',doors:doors.length,old:old.size,ground:ground.length};
 const group=new T.Group();group.name='7호관 · 셔터 입면과 돌옹벽 뒤의 연속 화단';
 group.userData={reviewId:id,dmuExteriorPatch:true,component_role:'survey_exterior'};
 group.matrix.copy(hall.matrixWorld).invert();group.matrixAutoUpdate=false;
 const v=new T.Vector3(),meshEdits=[];
 function transformed(o,fn){
  const a=o.geometry.attributes.position, inv=o.matrixWorld.clone().invert(), pts=new Float32Array(a.count*3);
  for(let i=0;i<a.count;i++){
   v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);v.set(...fn(v)).applyMatrix4(inv);pts.set(v.toArray(),i*3);
  }
  const g=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(pts,3));
  if(o.geometry.index)g.setIndex(o.geometry.index.clone());
  g.computeVertexNormals();g.computeBoundingSphere();return g;
 }
 const h=y=>remap(y,[[16.64,16.62],[17.345,17.35],[19.59,20.07],[19.845,20.37],[20.30,20.81]]);
 function lowerMap(p){
  const [a,d,y]=b.shutter.at(p);
  const u=remap(a,[[0,0],[.16,.12],[1.54,.93],[1.70,1.10],[4.92,5.28],[5.19,5.48],[7.05,7.54],[7.16,W]]);
  return [X-u,h(y),Z+d];
 }
 for(const o of doors)meshEdits.push([o,transformed(o,lowerMap)]);
 const batches=new Map();
 function tri(n,c,...ps){
  const k=n+'#'+c;let a=batches.get(k);
  if(!a)batches.set(k,a={name:n,col:c,xyz:[]});
  for(const p of ps)a.xyz.push(...p);
 }
 function quad(n,c,a,b,c1,d){tri(n,c,a,b,c1);tri(n,c,a,c1,d);}
 function side(n,c,a,b,bottomA,bottomB,topA,topB){
  quad(n,c,[a[0],bottomA,a[1]],[b[0],bottomB,b[1]],[b[0],topB,b[1]],[a[0],topA,a[1]]);
 }
 const front='#a1a299', concrete='#a5a499', shade='#89887c';
 // Start behind the projection of the shutter frame. No freestanding slope
 // or roof extends between these levels; the upper coping sits over the wall.
 side('셔터 위 수직 콘크리트 입면',front,[X,Z+.023],[X-W,Z+.023],20.17,20.17,floorY+.007,floorY+.007);
 for(const x of [X-1.28,X-3.0,X-4.85,X-6.76])
  side('수직 콘크리트의 미세한 줄눈','#918d82',[x-.012,Z+.028],[x+.012,Z+.028],20.47,20.47,21.98,21.98);
 side('셔터 왼쪽 회색 짧은 반환',concrete,[X-W,Z+.023],[-156.14,Z+.023],16.88,16.87,floorY+.004,floorY+.004);
 side('사진 속 왼쪽 넓은 적갈색 낮은 벽','#9e6345',[-154.19,Z+.076],[-156.8,Z+.076],16.79,16.79,19.91,19.91);
 side('왼쪽 벽의 건물 쪽 막힘','#8d5d46',[-156.8,Z+.076],[-156.8,Z-.19],16.79,16.79,19.91,19.91);
 quad('왼쪽 적갈색 낮은 벽 윗면','#a37253',[-154.19,19.91,Z+.076],[-156.8,19.91,Z+.076],[-156.8,19.91,Z-.19],[-154.19,19.91,Z-.11]);
 side('연결 입면과 원래 건물 쪽 닫힌 벽',shade,[-156.13,Z+.026],[-156.49,-146.42],16.78,16.78,22.005,22.005);

 // Preserve the two existing railings. The small inner skirt's original
 // 4-piece mesh will be behind the planted surface, not over a deep cavity.
 const topFor=i=>21.79+.045*Math.min(i,7)+Math.min(2,Math.max(0,i-7))*.067;
 const edge=rows.map(([x,n,foot,h],i)=>{
  const t0=surveyPoint(x,h,-n),lo=surveyPoint(x,foot,-n);
  return {old:t0,foot:lo,top:[t0[0],topFor(i),t0[2]]};
 });
 const near=(x,z)=>{
  let best={d:Infinity};
  for(let i=1;i<edge.length;i++){
   const a=edge[i-1],c=edge[i],dx=c.old[0]-a.old[0],dz=c.old[2]-a.old[2],l=dx*dx+dz*dz;
   const t=Math.max(0,Math.min(1,((x-a.old[0])*dx+(z-a.old[2])*dz)/l));
   const m=between(a.old,c.old,t),d=Math.hypot(x-m[0],z-m[2]);
   if(d<best.d)best={d,old:m[1],base:lerp(a.foot[1],c.foot[1],t),top:lerp(a.top[1],c.top[1],t)};
  }
  return best;
 };
 for(const o of [stone,cap,rail])meshEdits.push([o,transformed(o,p=>{
  const e=near(p.x,p.z),scale=o===stone?Math.max(0,Math.min(1,(p.y-e.base)/Math.max(.15,e.old-e.base))):1;
  return [p.x,p.y+(e.top-e.old)*scale,p.z];
 })]);
 const frontStation=[],backStation=[];
 for(let i=0;i<edge.length;i++){
  const a=edge[i].top,m=edge[Math.max(0,i-1)].top,k=edge[Math.min(i+1,edge.length-1)].top;
  const dx=k[0]-m[0],dz=k[2]-m[2],l=Math.hypot(dx,dz)||1;
  frontStation.push([a[0]+dz*.04/l,a[1]-.125,a[2]-dx*.04/l]);
  const rearX= i<8 ? lerp(-146.10,-145.95,i/7) : lerp(-145.95,-144.95,(i-7)/2);
  const backZ= i<8 ? lerp(-145.64,-148.16,i/7) : lerp(-148.16,-150.58,(i-7)/2);
  backStation.push([rearX, i<8?21.73+i*.034:22.00,backZ]);
 }
 const earth=['#6d634d','#6f644d','#6b624d','#70654f','#6e654f'];
 // One modeled planter surface, with intermediate strips rather than a
 // terrain wedge. Variable mild grade is kept inside the existing guard.
 for(let i=1;i<edge.length;i++)for(let j=0;j<7;j++){
  const z=j/7,q=(j+1)/7;
  const A=between(frontStation[i-1],backStation[i-1],z),B=between(frontStation[i],backStation[i],z),
        C=between(frontStation[i],backStation[i],q),D=between(frontStation[i-1],backStation[i-1],q);
  quad('돌옹벽과 기존 산책길 사이의 이어진 흙화단',earth[(i+2*j)%earth.length],A,B,C,D);
  quad('흙화단의 이어진 아랫면',earth[0],...[A,B,C,D].map(([x,y,z])=>[x,y-.038,z]));
  if(j===0)quad('식재대 앞 가장자리의 막힌 흙 단면',earth[0],[A[0],A[1]-.18,A[2]],[B[0],B[1]-.18,B[2]],B,A);
 }
 // Closed nose beside shutter. The seam is vertical with a low concrete cap;
 // the planted side connects behind the stone, not across the pedestrian ramp.
 const end=edge[0].top, endB=[end[0],end[2]];
 side('셔터 끝과 식재 옹벽 사이의 낮은 콘크리트 옆면',concrete,[X,Z+.023],endB,16.93,16.90,22.005,end[1]);
 quad('셔터 끝과 식재 옹벽의 토심 연결',earth[0],[X,21.87,Z],frontStation[0],[end[0]-.22,end[1]-.14,end[2]-.13],[X-.19,21.88,Z-.08]);
 // Stone joints are modeled as subtle courses following the rounded face.
 const stoneColors=['#929088','#8e8d83','#9c9a90','#86877c','#9c9b93'];
 // The photo shows the stone side of the planter also along the right edge
 // of the lower shutter, not an exposed plain flank.
 const auxA=[X,21.999,Z+.023],auxB=end,ax=auxB[0]-auxA[0],az=auxB[2]-auxA[2],al=Math.hypot(ax,az);
 function aux(t,y){return [auxA[0]+ax*t-az*.024/al,y,auxA[2]+az*t+ax*.024/al];}
 for(let r=0,y=21.59;y>=16.85;y-=.225,r++){
   const count=12,w=1/count;
   for(let j=-1;j<=count;j++){
    const a=Math.max(.006,(j+.45*(r%2))*w+.006),b=Math.min(.994,(j+1+.45*(r%2))*w-.006);
    if(b-a>=.024)quad('셔터 옆 옹벽의 이어진 돌쌓기',stoneColors[(20+3*r+j)%5],aux(a,y),aux(b,y),aux(b,y+.209),aux(a,y+.209));
   }
 }

 function stoneP(i,t,height,offset=.024){
  const a=edge[i].foot,c=edge[i+1].foot,dx=c[0]-a[0],dz=c[2]-a[2],l=Math.hypot(dx,dz)||1;
  const base=between(edge[i].top,edge[i+1].top,t);
  return [base[0]-dz*offset/l,height,base[2]+dx*offset/l];
 }
 for(let i=0;i<edge.length-1;i++){
  const foot=Math.min(edge[i].foot[1],edge[i+1].foot[1]);
  const hi=Math.min(edge[i].top[1],edge[i+1].top[1])-.095;
  const L=Math.hypot(edge[i].top[0]-edge[i+1].top[0],edge[i].top[2]-edge[i+1].top[2]);
  for(let row=0,y=hi-.22;y>foot-.21;row++,y-=.224){
   const n=Math.max(1,Math.round(L/.38)), w=1/n;
   for(let j=-1;j<=n;j++){
    const lo=Math.max(.012,(j+.5*(row%2))*w+.010),up=Math.min(.988,(j+1+.5*(row%2))*w-.010);
    if(up-lo<.03)continue;
    const low=Math.max(y,lerp(edge[i].foot[1],edge[i+1].foot[1],lo)+.018),
          high=Math.max(y,lerp(edge[i].foot[1],edge[i+1].foot[1],up)+.018);
    if(low>=y+.204||high>=y+.204)continue;
    quad('곡선 옹벽의 화강석 한 단',stoneColors[(j+9*row+3*i+10)%stoneColors.length],stoneP(i,lo,low),stoneP(i,up,high),stoneP(i,up,y+.202),stoneP(i,lo,y+.202));
   }
  }
 }
 // Exposed apron under the recessed lower facade: meet the existing ground
 // at its lip rather than turning the service recess into another room.
 const A=[-156.66,Z-.89],B=[X-.015,Z-.89],C=[-145.54,-140.98],D=[-156.66,-141.08];
 quad('셔터 앞의 낮은 이어진 콘크리트 바닥','#9b9789',[A[0],lower+.08,A[1]],[B[0],lower+.08,B[1]],[C[0],17.01,C[1]],[D[0],16.82,D[1]]);
 // Connect the returned concrete to the paving beneath the adjacent wall.
 quad('셔터 왼쪽 벽 아래의 짧은 바닥 이음','#999489',[-157.59,16.92,A[1]], [A[0],lower+.08,A[1]], [D[0],16.82,D[1]], [-157.59,16.75,D[1]-.012]);
 function clip(p,f,side){
  if(!p.length)return p;const out=[];let a=p.at(-1),g=side*f(a);
  for(const b of p){const h=side*f(b);if((g>=0)!==(h>=0)&&Math.abs(h-g)>1e-8)out.push(between(a,b,g/(g-h)));if(h>=-1e-9)out.push(b);a=b;g=h;}
  return out;
 }
 const ring=[A,B,C,D];
 const funcs=ring.map((a,i)=>{const b=ring[(i+1)%4];return p=>(b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0]);});
 let terrainTrims=0;const retiredGround=[];
 for(const o of ground){
  const a=o.geometry.attributes.position,ix=o.geometry.index,inv=o.matrixWorld.clone().invert(),out=[];
  const buf=Array.from({length:a.count},(_,i)=>v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).toArray());
  const emit=p=>{for(let i=1;i<p.length-1;i++)for(const w of [p[0],p[i],p[i+1]])out.push(...v.set(...w).applyMatrix4(inv).toArray());};
  for(let i=0;i<(ix?.count??a.count);i+=3){
   let p=[0,1,2].map(j=>buf[ix?ix.getX(i+j):i+j]);
   if(funcs.some(f=>p.every(x=>f(x)<=0))){emit(p);continue;}
   const limits=[...funcs,t=>t[1]-16.53,t=>21.2-t[1]];
   const q=limits.reduce((r,f)=>clip(r,f,1),p);
   if(q.length<3){emit(p);continue;}
   for(const f of limits){emit(clip(p,f,-1));p=clip(p,f,1);}
   terrainTrims++;
  }
  if(!out.length){
   if(buf.length&&!buf.every(p=>funcs.every(f=>f(p)>-.005)&&p[1]>16.52&&p[1]<21.21))throw Error('unexpected global terrain cut '+o.name);
   if(buf.length)retiredGround.push(o);continue;
  }
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(out,3));g.computeVertexNormals();g.computeBoundingSphere();meshEdits.push([o,g]);
 }
 // Plant only what photo 41 and the approach video show: dark low ground
 // cover, a few branching trimmed pines and small stones just inside the rail.
 const seed=i=>.5+.5*Math.sin(i*17.37+1.487);
 function gem(n,col,pos,size,k,style){
  const w=size[0]/2,h=size[1]/2,d=size[2]/2;
  const {positions,indices}=roundCrown([pos[0]-w,pos[1]-h,pos[2]-d,pos[0]+w,pos[1]+h,pos[2]+d],k,style);
  for(let i=0;i<indices.length;i+=3)tri(n,col,...[0,1,2].map(j=>Array.from(positions.slice(indices[i+j]*3,indices[i+j]*3+3))));
 }
 const grow=(n,c,a,b,r0,r1)=>{
  const V=new T.Vector3(...a),U=new T.Vector3(...b),N=U.clone().sub(V).normalize(),R=new T.Vector3(1,0,0).cross(N).normalize(),S=N.clone().cross(R);
  const P=(p,k,r)=>p.clone().addScaledVector(R,Math.cos(k*Math.PI/4)*r).addScaledVector(S,Math.sin(k*Math.PI/4)*r).toArray();
  for(let j=0;j<8;j++)quad(n,c,P(V,j,r0),P(V,j+1,r0),P(U,j+1,r1),P(U,j,r1));
 };
 const evergreen=[[2,.38,.71],[4,.52,.83],[6,.42,.86],[8,.32,.8]];
 evergreen.forEach(([i,v,scale],j)=>{
  const p=between(frontStation[i],backStation[i],v),[x,y,z]=p,
    trunk=[x+.22*scale,y+1.40*scale,z-.09*scale],fork=[x-.12*scale,y+.78*scale,z+.05*scale];
  grow('화단 전정 소나무 가지','#6b5841',p,fork,.09*scale,.057*scale);
  grow('화단 전정 소나무 가지','#6b5841',fork,trunk,.057*scale,.031*scale);
  [[-.48,.96,.18],[.36,1.19,.40],[-.10,1.43,-.25],[.23,1.73,.01]].forEach(([u,t,v],i)=>{
   const hit=[x+u*scale,y+t*scale,z+v*scale];
   grow('화단 전정 소나무 가지','#695841',i>1?trunk:fork,hit,.042*scale,.022*scale);
   gem('전정한 소나무 잎 덩어리',['#354c31','#3d5334','#49623a','#425839'][(j+i)%4],hit,[1.14*scale,.47*scale,.93*scale],792+11*j+i,'pine');
  });
 });
 for(let i=1;i<edge.length-1;i++)for(let j=0;j<3;j++){
  const f=between(frontStation[i-1],frontStation[i],.17+j*.28), b=between(backStation[i-1],backStation[i],.17+j*.28);
  const u=[.18,.39,.74][j],p=between(f,b,u),q=seed(i*7+j);
  const col=['#66583f','#6c7548','#555e3d','#77735a'][(i+j)%4];
  gem('낮은 관목과 바위가 섞인 화단',col,[p[0],p[1]+.072,p[2]],[.26+q*.34,.19+q*.12,.27+q*.28],870+7*i+j);
 }
 // Small low plants continue the dense edge by the railing, leaving soil
 // visible behind the clumps. Do not add obstacles to the upper walkway.
 for(let i=1;i<edge.length-1;i++)for(let j=0;j<2;j++){
   const t=.25+j*.48,a=between(frontStation[i-1],frontStation[i],t),b=between(backStation[i-1],backStation[i],t);
   const u=.11+.13*seed(i*3+j),p=between(a,b,u),q=seed(i*11+j);
   gem('난간 바로 안의 낮은 초록 식재',['#525d39','#566742','#616c43'][i%3],
    [p[0],p[1]+.12,p[2]],[.31+q*.32,.19+q*.20,.35+q*.28],960+i*5+j);
 }
 let triCount=0;
 for(const a of batches.values()){
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(a.xyz,3));g.computeVertexNormals();g.computeBoundingSphere();
  const o=new T.Mesh(g,new T.MeshStandardMaterial({color:a.col,roughness:.94,side:T.DoubleSide}));
  o.userData={...group.userData,부위:a.name};o.name='7호관 · '+a.name;group.add(o);triCount+=a.xyz.length/9;
 }
 const raised=near(edge[0].top[0],edge[0].top[2]);
 // Retire the redundant straight hanging faces beneath the old cap. The remaining
 // L-return is behind the planter on the building side and is preserved.
 const sb=[],P=skirt.geometry.attributes.position,I=skirt.matrixWorld.clone().invert();let trimmed=0;
 for(let i=0;i<P.count;i+=3){
  const t=[0,1,2].map(j=>v.fromBufferAttribute(P,i+j).applyMatrix4(skirt.matrixWorld).clone());
  if(t.every(q=>Math.abs(q.z-Z)<.007)){trimmed++;continue;}
  for(const q of t)sb.push(...q.applyMatrix4(I).toArray());
 }
 if(trimmed<4)return {applied:false,reason:'old floating wall not resolved'};
 const s=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(sb,3));s.computeVertexNormals();s.computeBoundingSphere();meshEdits.push([skirt,s]);
 if(triCount<100||!Number.isFinite(raised.top))throw Error('invalid new Hall 7 section');
 old.forEach(x=>{x.visible=false;});retiredGround.forEach(x=>{x.visible=false;});oldCover.visible=false;oldRust.visible=false;
 for(const [o,g] of meshEdits)o.geometry=g;
 hall.add(group);scene.updateMatrixWorld(true);
 return scene.userData[id]={applied:true,wideSlantedRoofRemoved:true,shutterAndUpperOuterWallSamePlane:true,
   restoredPlanterBehindOriginalRailing:true,pines:evergreen.length,triCount,
   lowerShutterClosed:true,upperDoorAndWalkUnchanged:true,trimmed,terrainTrims,
   sources:['161227 00–02 s','#41','161443 00–03.23 s','basketball→H7 44 s'],
   caution:'photo proportions; no surveyed height, new upper route, or Hall 7 interior'};
}
