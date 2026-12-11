import {clippedPineFit} from '../tree-foliage-fit.mjs';
// Hall 7 exterior: replace ONLY the provisional v32 planted island, not its shutter,
// coping, retaining wall, railings or route. Photo-based proportions, not a field survey.
import {surveyPoint} from './dmu-v25-h7-survey-layout.mjs';
const id='h7RaillinePlantingAstraV33';
const oldParts=new Set([
 '돌옹벽과 기존 산책길 사이의 이어진 흙화단','흙화단의 이어진 아랫면','식재대 앞 가장자리의 막힌 흙 단면',
 '화단 전정 소나무 가지','전정한 소나무 잎 덩어리','낮은 관목과 바위가 섞인 화단','난간 바로 안의 낮은 초록 식재',
]);
const rows=[[-145.48,140.93,20.10],[-143.3,141.07,20.25],[-141.25,141.23,20.45],
 [-140.45,141.35,20.56],[-139.82,141.61,20.77],[-139.59,142.04,20.86],[-139.66,142.53,20.91],
 [-139.94,143.42,21.0],[-142.75,147.39,21.92],[-145.24,150.60,22.289]];
const mx=(a,b,t)=>a+(b-a)*t, cl=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a.map((x,i)=>mx(x,b[i],t));
const plus=(a,b)=>a.map((x,i)=>x+b[i]);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const elevation=i=>21.79+.045*Math.min(i,7)+Math.min(2,Math.max(0,i-7))*.067;
const rand=(n)=>{
 let k=(n|0)+0x6d2b79f5;
 k=Math.imul(k^(k>>>15),k|1);k^=k+Math.imul(k^(k>>>7),k|61);
 return ((k^(k>>>14))>>>0)/4294967296;
};
const tau=Math.PI*2;
const srcF=rows.map(([x,z,y],i)=>{const a=surveyPoint(x,y,-z);return [a[0],elevation(i),a[2]]});
const F=srcF.map((a,i)=>{
 const m=srcF[Math.max(0,i-1)],n=srcF[Math.min(9,i+1)],dx=n[0]-m[0],dz=n[2]-m[2],l=Math.hypot(dx,dz);
 return [a[0]+dz*.04/l,a[1]-.125,a[2]-dx*.04/l];
});
const B=rows.map((_,i)=>[i<8?mx(-146.10,-145.95,i/7):mx(-145.95,-144.95,(i-7)/2),i<8?21.73+i*.034:22.00,i<8?mx(-145.64,-148.16,i/7):mx(-148.16,-150.58,(i-7)/2)]);
function loft(s,t){
 const i=Math.max(0,Math.min(8,Math.floor(s))),u=cl(s-i);
 return mix(mix(F[i],B[i],t),mix(F[i+1],B[i+1],t),u);
}
function soil(s,t){
 const p=loft(s,t), e=Math.sin(Math.PI*cl(s/9))*Math.sin(Math.PI*t);
 // The curb sits close to the paving; exposed mineral soil is lower and barely raked,
 // not a tall mound or a new walkable deck. All existing interface edges stay fixed.
 p[1]+=e*(-.062+.008*Math.cos(2.8*s+4*t)+.006*Math.sin(p[0]*3.6-p[2]*3.1));
 // Tuck just the soil edge back under the preserved coping from the lower view.
 // Unlike the v001 colour bands, this profile is one quiet matte brown face.
 const k=Math.pow(cl(1-t/.23),2), back=loft(s,1), l=dist(p,back);
 if(k>0&&l>.03){p[0]+=(back[0]-p[0])*.070/l*k; p[2]+=(back[2]-p[2])*.070/l*k; p[1]-=.085*k;}
 return p;
}
function nearest(point,ring) {
 let d=Infinity;
 for(let i=1;i<ring.length;i++){
  const a=ring[i-1],b=ring[i],ux=b[0]-a[0],uz=b[2]-a[2],
   t=cl(((point[0]-a[0])*ux+(point[2]-a[2])*uz)/(ux*ux+uz*uz));
  d=Math.min(d,dist(point,[a[0]+ux*t,0,a[2]+uz*t]));
 }
 return d;
}
export function apply(T,scene){
 if(scene.userData[id])return scene.userData[id];
 if(!scene.userData.h7ShutterPlanterV32?.applied || !scene.userData.h7SideLaneV30?.applied)
   return {applied:false,reason:'base v32 shutter and side lane required'};
 const matches=[];
 scene.traverse(o=>{if(o.isGroup&&o.userData?.reviewId==='h7ShutterPlanterV32')matches.push(o);});
 if(matches.length!==1)return {applied:false,reason:'expected one v32 mixed group'};
 const prior=matches[0];
 const old=prior.children.filter(o=>o.isMesh&&o.visible&&oldParts.has(o.userData?.부위));
 if(old.length<12||!Array.from(oldParts).every(name=>old.some(o=>o.userData.부위===name)))
  return {applied:false,reason:'wrong source batch list',found:old.map(o=>o.userData.부위)};
 scene.updateMatrixWorld(true);
 const oldTop=old.filter(o=>o.userData.부위==='돌옹벽과 기존 산책길 사이의 이어진 흙화단');
 const p0=new T.Vector3(),corners=[];
 for(const o of oldTop)for(let i=0;i<o.geometry.attributes.position.count;i++)
  corners.push(p0.fromBufferAttribute(o.geometry.attributes.position,i).applyMatrix4(o.matrixWorld).toArray());
 for(const q of [...F,...B])if(!corners.some(v=>Math.hypot(...q.map((x,i)=>x-v[i]))<.002))
   return {applied:false,reason:'v32 planter interface shifted',at:q};
 const excluded=new Set(old), kept=[];
 scene.traverse(o=>{if(o.isMesh&&!excluded.has(o))
   kept.push([o,o.visible,o.geometry,o.material,o.parent,o.matrixWorld.elements.slice()]);});
 const ro=new T.Group();ro.name='7호관 · 난간 안 전정소나무와 흙화단';
 ro.matrix.copy(prior.matrixWorld).invert();ro.matrixAutoUpdate=false;
 ro.userData={reviewId:id,dmuExteriorPatch:true,component_role:'survey_exterior',estimate:true};
 const batches=new Map();
 let generated=0,degenerate=0;
 const tri=(name,col,a,b,c)=>{
  const [ux,uy,uz]=b.map((x,i)=>x-a[i]),[vx,vy,vz]=c.map((x,i)=>x-a[i]);
  if(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)<.000002){degenerate++;return;}
  const key=name+'#'+col, r=batches.get(key)||{name,col,pts:[]};
  r.pts.push(...a,...b,...c);batches.set(key,r);
 };
 const quad=(n,m,a,b,c,d)=>{tri(n,m,a,b,c);tri(n,m,a,c,d)};
 const topQuad=(n,m,a,b,c,d)=>{
  if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)quad(n,m,a,d,c,b);
  else quad(n,m,a,b,c,d);
 };
 const mesh=(n,m,g)=>{
  const o=new T.Mesh(g,new T.MeshStandardMaterial({color:m,roughness:.94,side:T.DoubleSide}));
  o.name='7호관 · '+n; o.userData={...ro.userData,부위:n};
  ro.add(o); generated+=(g.index?.count??g.attributes.position.count)/3;return o;
 };
 const earth='#756450', belowEarth='#655645';
 const soilName='낮은 연석 뒤 드러난 복합 흙바닥';
 // Newly formed substrate with exact preserved edge endpoints. Texture is NEW native
 // geometry/colour variation only; no borrowed pixels or raster textures.
 const M=36,N=18,grid=Array.from({length:M+1},(_,i)=>Array.from({length:N+1},(_,j)=>soil(9*i/M,j/N)));
 const groundVerts=grid.flat(2),groundIdx=[];
 const underside=q=>[q[0],q[1]-.145,q[2]];
 for(let i=0;i<M;i++)for(let j=0;j<N;j++){
   const a=grid[i][j],b=grid[i+1][j],c=grid[i+1][j+1],d=grid[i][j+1];
   const q0=i*(N+1)+j,q1=(i+1)*(N+1)+j,q2=q1+1,q3=q0+1;
   if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)groundIdx.push(q0,q3,q2,q0,q2,q1);
   else groundIdx.push(q0,q1,q2,q0,q2,q3);
   {
    const q=[a,b,c,d].map(underside);
    if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0)quad('흙화단 하부 닫힘',belowEarth,q[0],q[3],q[2],q[1]);
    else quad('흙화단 하부 닫힘',belowEarth,...q);
   }
   if(j===0)quad('난간 하단과 흙 단면 맞댐',belowEarth,underside(a),underside(b),b,a);
   if(j===N-1)quad('연석 쪽 흙 단면 닫힘',belowEarth,underside(d),d,c,underside(c));
   if(i===0)quad('화단 짧은 끝 닫힘',belowEarth,underside(a),a,d,underside(d));
   if(i===M-1)quad('화단 짧은 끝 닫힘',belowEarth,underside(b),underside(c),c,b);
 }
 const ground=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(groundVerts,3));
 ground.setIndex(groundIdx);ground.computeVertexNormals();mesh(soilName,earth,ground);
 // Slender segmented edging is on the existing-bed side, never a new cap
 // on the railing or a strip across the red pavers. See 161443 1.9 & 3.23s.
 const curbs=[];
 function curbP(s,u,h){
   const a=loft(s,1),b=loft(s,0),d=dist(a,b);
   return [mx(a[0],b[0],u/d),a[1]+h,mx(a[2],b[2],u/d)];
 }
 for(let i=0;i<9;i++){
  const s0=.19+i*.955,s1=s0+.930,w=i===8?.119:.143;
  const pale=['#a1a097','#a7a49a','#99978f'][i%3],side='#807e72';
  const dims=[[s0,.012],[s1,.012],[s1,w],[s0,w]];
  const base=dims.map(([s,u])=>curbP(s,u,-.076)),mid=dims.map(([s,u])=>curbP(s,u,.026));
  const hi=[[s0+.012,.020],[s1-.012,.020],[s1-.012,w-.008],[s0+.012,w-.008]].map(([s,u])=>curbP(s,u,.038+.002*rand(i)));
  topQuad('보도 옆 낮고 좁은 회색 경계석',pale,...hi);
  for(let j=0;j<4;j++){
   const k=(j+1)%4;quad('경계석 얕은 옆면',side,base[j],base[k],mid[k],mid[j]);
   quad('경계석 모서리',pale,mid[j],mid[k],hi[k],hi[j]);
  }
  curbs.push({start:s0,end:s1,width:w});
 }
 // Ringed taper on an irregular tangent frame. Closed ends; changing
 // radius/angle makes trunk texture actual geometry, not colour noise.
 function tube(n,col,curve,radii,key,sides=9){
  const pts=[],idx=[],UP=new T.Vector3(0,1,0),E=new T.Vector3(1,0,0);
  for(let i=0;i<curve.length;i++){
   const a=new T.Vector3(...curve[Math.max(0,i-1)]), b=new T.Vector3(...curve[Math.min(curve.length-1,i+1)]), 
      center=new T.Vector3(...curve[i]), tangent=b.sub(a).normalize();
   const u=(Math.abs(tangent.y)<.87?UP:E).clone().cross(tangent).normalize(), v=tangent.clone().cross(u);
   for(let j=0;j<sides;j++){
    const t=j*tau/sides+.065*Math.sin(i*1.25+key),r=radii[i]*(.94+.11*rand(key*137+j*43)+.062*Math.cos(j*3.11+.55*i));
    const q=center.clone().addScaledVector(u,r*Math.cos(t)).addScaledVector(v,r*Math.sin(t));
    pts.push(...q.toArray());
    if(i){
     const c=(i-1)*sides+j,d=(i-1)*sides+(j+1)%sides,e=i*sides+j,f=i*sides+(j+1)%sides;
     idx.push(c,d,f,c,f,e);
    }
   }
  }
  const u=pts.length/3;pts.push(...curve[0],...curve.at(-1));
  for(let j=0;j<sides;j++)idx.push(u,(j+1)%sides,j,u+1,u-2*sides+sides+j,u-2*sides+sides+(j+1)%sides);
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals();
  mesh(n,col,g);
 }
 const pineColors=['#384831','#42543a','#4a5c3e','#4d6041','#566c46'];
 const foliageStats=[];
 function pinePad(pos,dir,L,W,H,key){
  L*=clippedPineFit.across;W*=clippedPineFit.across;H*=clippedPineFit.height;
  const n='전정 가지 끝의 낮게 퍼지는 바늘잎 층';
  const d=Math.hypot(dir[0],dir[2])||1,ax=dir[0]/d,az=dir[2]/d;
  const ph=(t,a,r=1)=>{
   // Varied parts have distinct centre bends, end lobes and open-looking lower
   // profiles. The span lies along the branch, not on a round sphere.
   const r0=Math.pow(Math.max(.019,Math.sin(Math.PI*t)),.64);
   const wavelength=1+.10*Math.sin(5*a+2.8*t+.2*key)+.10*Math.cos(9.3*t+.53*key)+.05*Math.sin(3*a+13*t);
   const u=(t-.46)*L + .076*L*Math.sin(a*3.0+key)*r0;
   const v=(.12*W*Math.sin(5*t+.35*key))+Math.cos(a)*W*.5*r0*wavelength*r;
   const y=(.082*L*(t-.50)+.036*L*Math.cos(4.9*t+1.1))+Math.sin(a)*H*.5*r0*(.82+.22*Math.cos(11*t-.41*key))*r;
   return [pos[0]+ax*u-az*v,pos[1]+y,pos[2]+az*u+ax*v];
  };
  const nx=11,ny=18,pts=[],ix=[];
  for(let j=0;j<=nx;j++)for(let i=0;i<ny;i++){pts.push(...ph(j/nx,i*tau/ny));if(j){
   const a=(j-1)*ny+i,b=(j-1)*ny+(i+1)%ny,k=j*ny+(i+1)%ny,c=j*ny+i;ix.push(a,b,k,a,k,c);
  }}
  const ci=pts.length/3;pts.push(...ph(0,0,0),...ph(1,0,0));
  for(let i=0;i<ny;i++)ix.push(ci,(i+1)%ny,i,ci+1,nx*ny+i,nx*ny+(i+1)%ny);
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals();
  mesh(n,pineColors[key%4],g);
  // Needle bundles break up the polished shell at close range. Very thin
  // paired leaves, not individual large triangular impostor boughs.
  for(let j=0;j<60;j++){
   const k=key*601+j*37,t=.045+.91*rand(k),a=rand(k+2)*tau;
   const s=ph(t,a,.98),r0=(.09+.067*rand(k+3))*clippedPineFit.needleLength,de=Math.atan2(az,ax)+(rand(k+7)-.5)*2.9;
   for(let b=0;b<4;b++){
    const h=de+(b-1.5)*.32,w=(.007+.006*rand(k+b))*clippedPineFit.needleLength,ux=Math.cos(h),uz=Math.sin(h),
    yy=.025+(rand(k+33+b)-.32)*.083* (Math.sin(a)<-.28?.70:1);
    const q=[s[0]+ux*r0*.50,s[1]+yy*.62,s[2]+uz*r0*.50],
          tip=[s[0]+ux*r0,q[1]+yy*.31,s[2]+uz*r0];
    tri('겹쳐 자란 가는 솔잎 끝',pineColors[(key+Math.floor(rand(k+7)*3)+1)%4],[s[0]-uz*w,s[1],s[2]+ux*w],[q[0]+uz*w,q[1],q[2]-ux*w],tip);
   }
  }
  foliageStats.push({length:+L.toFixed(3),width:+W.toFixed(3),height:+H.toFixed(3)});
 }
 // Two independently legible silhouettes: the main spreading crooked tree and
 // the higher, smaller turn-side pine. Do not add a third/fourth from a shadow.
 const trees=[
  {s:2.45,u:.59,angle:-.22,scale:1.04,
   trunk:[[0,-.05,0],[-.115,.19,.026],[-.24,.55,.074],[-.19,.88,.125],[-.055,1.14,.18],[.079,1.46,.15],[.113,1.74,.04],[.237,2.10,-.065],[.405,2.34,-.153]],
   limbs:[
    [2,[[-.55,.71,.22],[-1.03,.81,.29],[-1.44,1.00,.37]],.93,.50,.21],
    [3,[[.20,1.03,.25],[.54,1.18,.29],[.98,1.28,.29]],.95,.66,.23],
    [3,[[-.53,1.05,-.14],[-.92,1.32,-.38],[-1.20,1.47,-.51]],.87,.65,.23],
    [4,[[-.13,1.28,.49],[-.19,1.45,.80],[-.46,1.57,1.05]],.82,.51,.22],
    [5,[[.35,1.55,-.14],[.65,1.61,-.31],[1.19,1.72,-.40]],1.14,.64,.27],
    [6,[[-.19,1.90,.07],[-.56,2.08,.10],[-.98,2.13,.11]],1.13,.69,.28],
    [7,[[.54,2.15,.10],[.91,2.23,.35]],.82,.51,.22],
    [7,[[.33,2.20,-.32],[.44,2.38,-.57]],.97,.74,.28],
   ]},
  {s:7.36,u:.57,angle:1.12,scale:.87,
   trunk:[[0,-.055,0],[.08,.21,.02],[.135,.51,-.09],[.05,.82,-.17],[-.19,1.16,-.11],[-.30,1.54,.05],[-.13,1.87,.17],[.0,2.19,.22]],
   limbs:[
    [2,[[.41,.60,.16],[.86,.82,.40],[1.13,1.01,.61]],.99,.56,.23],
    [3,[[-.23,.99,-.44],[-.55,1.15,-.70],[-.89,1.32,-.77]],.96,.53,.21],
    [4,[[-.46,1.30,.18],[-.83,1.47,.38],[-1.13,1.50,.47]],1.07,.56,.23],
    [5,[[.02,1.68,.10],[.44,1.78,.10],[.75,1.88,.19]],.96,.66,.28],
    [6,[[-.47,2.03,.12],[-.76,2.12,-.08]],.91,.59,.23],
    [6,[[.09,2.07,.51],[.16,2.26,.75]],.80,.66,.26]
   ]}
 ];
 const locData=[];
 trees.forEach((tree,j)=>{
  const p=soil(tree.s,tree.u),c=Math.cos(tree.angle),s=Math.sin(tree.angle),sc=tree.scale;
  const tr=([x,y,z])=>[p[0]+sc*(x*c-z*s),p[1]+y*sc,p[2]+sc*(x*s+z*c)];
  const trunk=tree.trunk, ts=trunk.map(tr);
  const rh=[.142,.116,.096,.085,.071,.055,.043,.029,.014].slice(0,ts.length).map(r=>r*(j===0?1:.81));
  tube('굴곡 있는 검갈색 소나무 줄기','#403831',ts,rh,18+j,11);
  for(let k=0;k<4;k++){
   const a=.3+k*1.51+j*.41,R=.32+.16*rand(37+j*19+k);
   tube('흙에 걸쳐 드러난 밑동과 뿌리','#514636',
      [[p[0],p[1]+.12,p[2]],[p[0]+.18*Math.cos(a),p[1]+.024,p[2]+.18*Math.sin(a)],[p[0]+R*Math.cos(a),p[1]-.035,p[2]+R*Math.sin(a)]],
      [.072,.038,.009],42+j*13+k,7);
  }
  const wa=tr(mix(trunk[1],trunk[2],.55)),wb=tr(mix(trunk[2],trunk[3],.51));
  tube('원본에서 보이는 소나무 짚싸개','#a28a5e',[wa,tr(trunk[2]),wb],[rh[2]+.024,rh[2]+.014,rh[3]+.017],213+j,12);
  tube('짚싸개 묶음의 얇은 가로 테','#715b3c',[mix(wa,wb,.46),mix(wa,wb,.52)],[rh[2]+.023,rh[2]+.023],219+j,12);
  for(const [k,[f,limb,L,W,H]] of tree.limbs.entries()){
   const q=[trunk[f],...limb], line=q.map(tr),last=line.at(-1),a=line.at(-2);
   tube('가지가 보이는 비대칭 측지',k%3===0?'#514538':'#45392f',line,line.map((_,i)=>sc*mx(.064,.015,i/(line.length-1))),25+j*31+k,8);
   // Secondary branch diverges sideways before each clipped crown;
   // no floating disconnected spheres.
   const dx=last[0]-a[0],dz=last[2]-a[2], d=Math.hypot(dx,dz)||1, side=k%2===0?-1:1;
   const sp=mix(a,last,.28), tip=[sp[0]+dx*.52-dz/d*.28*side,sp[1]+.17*sc,sp[2]+dz*.52+dx/d*.28*side];
   tube('전정 끝의 갈라진 잔가지','#554536',[sp,mix(sp,tip,.6),tip],[.026*sc,.015*sc,.007],54+j*27+k,7);
   pinePad(last,[dx,0,dz],L*sc,W*sc,H*sc,317+j*29+k);
   if(k!==2 || j===0)pinePad(tip,tip.map((x,i)=>x-sp[i]),L*.53*sc,W*.57*sc,H*.76*sc,478+j*37+k);
  }
  const last=ts.at(-1),dv=last.map((x,i)=>x-ts.at(-2)[i]);
  pinePad(last,dv,.91*sc,.63*sc,.26*sc,798+j);
  locData.push({base:p.map(x=>+x.toFixed(4)),nominalCrownTop:+(last[1]+.15*sc).toFixed(3)});
 });
 // Sparse overlapped drifts are at the rail edge and among roots. Keep the
 // strip bordering the curb mostly bare as in the overhead route footage.
 const leaf=['#506341','#596e43','#657647','#6e764a','#777552'];
 const twigLeaf=(p,R,H,key)=>{
  for(let j=0;j<8;j++){
   const k=key*71+j*13,a=tau*rand(k),r=R*(.40+.58*rand(k+31)),u=Math.cos(a),v=Math.sin(a),h=H*(.58+.34*rand(k+1));
   const q=[p[0]+u*r*.66,p[1]+h,p[2]+v*r*.66], tip=[p[0]+u*r,p[1]+h*.79,p[2]+v*r], w=r*.18;
   const a1=[q[0]-v*w,q[1]-.007,q[2]+u*w], b=[q[0]+v*w,q[1]-.009,q[2]-u*w];
   tri('화단 가장자리 낮은 잎 식재',leaf[(key+j)%leaf.length],p,a1,q);
   tri('화단 가장자리 낮은 잎 식재',leaf[(key+j+1)%leaf.length],p,q,b);
   tri('화단 가장자리 낮은 잎 식재',leaf[(key+j+2)%leaf.length],a1,tip,q);
   tri('화단 가장자리 낮은 잎 식재',leaf[(key+j+3)%leaf.length],q,tip,b);
  }
 };
 for(const [j,[s0,s1,u0,u1,count]] of [[.22,1.6,.11,.29,33],[1.6,3.25,.11,.53,61],[3.13,4.18,.07,.21,28],[4.63,6.40,.09,.36,56],[6.33,8.51,.15,.62,72],[8.48,8.88,.15,.50,16]].entries()){
  for(let i=0;i<count;i++){
   const k=i*11+j*127,q=soil(mx(s0,s1,rand(k+4)),mx(u0,u1,rand(k+8)));
   const r=.055+.111*rand(k+6),h=.072+.186*rand(k+19);
   twigLeaf([q[0],q[1]-.016,q[2]],r,h,k+373);
  }
 }
 function stone(p,rx,rz,h,key){
  const n='밑동 옆에 일부 묻힌 회색 자연석',o=[],u=[];
  for(let i=0;i<10;i++){
   const a=tau*i/10, r=.76+.26*rand(key*61+i);
   o.push([p[0]+rx*r*Math.cos(a),p[1]-.064,p[2]+rz*r*Math.sin(a)]);
   u.push([p[0]+.68*rx*r*Math.cos(a)+.08*rx,p[1]+h*(.68+.23*rand(key*23+i)),p[2]+.73*rz*r*Math.sin(a)]);
  }
  const c=[p[0]-.059*rx,p[1]+h,p[2]+.08*rz];
  for(let i=0;i<10;i++){
   const k=(i+1)%10;quad(n,['#827e6b','#777465','#898477'][i%3],o[i],o[k],u[k],u[i]);
   tri(n,['#8e8a7a','#918a79','#848172'][i%3],c,u[k],u[i]);
  }
 }
 for(const [i,[s,u,x,z,h]] of [[2.31,.65,.18,.16,.19],[2.65,.66,.24,.19,.18],[7.43,.71,.26,.16,.17],[7.16,.67,.15,.13,.11],[.96,.39,.13,.09,.085]].entries())stone(soil(s,u),x,z,h,89+i);
 // Small yellow accents visible behind the guard, and muted fallen leaf litter.
 for(let i=0;i<23;i++){
  const k=797+i*29,ss=i<17?mx(.70,1.38,rand(k)):mx(2.24,2.62,rand(k));
  const f=soil(ss,mx(.14,.44,rand(k+8))),r=.022+.027*rand(k+12),h=.095+.102*rand(k+21);
  const c=[f[0]+(rand(k+17)-.5)*.075,f[1]+h,f[2]+(rand(k+4)-.5)*.075];
  tri('난간 사이로 작게 보이는 꽃줄기','#586841',f,[f[0]+.012,f[1],f[2]-.01],c);
  for(let j=0;j<5;j++){
   const t=tau*j/5,o=[c[0]+r*Math.cos(t),c[1]+.011+.015*rand(k+j),c[2]+r*Math.sin(t)];
   tri('난간 안의 작은 황색 꽃',['#bc9c51','#d4b45b','#bea455'][(i+j)%3],c,
    [o[0]+.012*Math.sin(t),o[1],o[2]-.012*Math.cos(t)],[o[0]-.012*Math.sin(t),o[1]+.004,o[2]+.012*Math.cos(t)]);
  }
 }
 for(let i=0;i<370;i++){
  const k=i*27+2189,s=.13+8.65*rand(k),u=.11+.78*rand(k+3),p=soil(s,u);
  const dmin=Math.min(...locData.map(a=>dist(p,a.base)));
  if((u>.67&&rand(k+7)>.34) || (dmin>1.4 && rand(k+17)>.45))continue;
  const y=p[1]+.006,r=.011+.033*rand(k+11),a=tau*rand(k+9),ux=Math.cos(a)*r,uz=Math.sin(a)*r;
  const b=[p[0]-ux,y,p[2]-uz], e=[p[0]+ux,y+.006,p[2]+uz], n=[p[0]-.29*uz,y+.004,p[2]+.29*ux], m=[p[0]+.19*uz,y+.004,p[2]-.19*ux];
  topQuad('흙 위 얇은 마른 솔잎과 낙엽',i%5===0?'#987c56':'#8a7256',b,n,e,m);
 }
 for(const {name,col,pts} of batches.values()){
   const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();mesh(name,col,g);
 }
 if(!generated||!ro.children.every(o=>o.geometry.attributes.position.array.every(Number.isFinite)))throw Error('invalid newly rebuilt Hall 7 planting');
 const oldFaces=old.reduce((sum,o)=>sum+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0);
 const visualCounts={staves:trees.length,foliagePads:foliageStats.length,curbPieces:curbs.length,wildPlantDriftZones:6};
 const shadeBounds=new T.Box3();
 for(const o of ro.children){o.geometry.computeBoundingBox();shadeBounds.union(o.geometry.boundingBox);}
 const envelope={min:shadeBounds.min.toArray().map(x=>+x.toFixed(3)),max:shadeBounds.max.toArray().map(x=>+x.toFixed(3))};
 old.forEach(o=>{o.visible=false});
 prior.add(ro); scene.updateMatrixWorld(true);
 for(const [o,vis,g,m,p,mw] of kept)if(o.visible!==vis||o.geometry!==g||o.material!==m||o.parent!==p||o.matrixWorld.elements.some((x,i)=>Math.abs(x-mw[i])>1e-9))
  throw Error('out of scope source object changed '+o.name);
 return scene.userData[id]={applied:true,requires:'v32',replacesNewSourceMeshesOnly:old.length,oldFaces,newFaces:generated,degenerateSkipped:degenerate,
   protectedPriorMeshes:kept.length,unchangedWalkInputs:true,visualCounts,locData,envelope,
   soilFinish:{singleGroundMaterial:earth,continuousIndexedTop:true,frontTuckEstimatedM:[.070,.085],plantAndPaverLocationUnchanged:true},
   evidence:['#41 regular silver guard over masonry; low broad pine tiers','basketball-to-H7 44.0s lower view','161443 0.10–1.91s / 3.23s exposed soil and divided pavers'],
   scope:'planting mesh, plants, visible curb only; retaining wall/coping/rails, pavement, walk input, upper glazing, lower green canopy and shutter unchanged',
   inferred:'slope, exact base coordinates, hidden ends, exact plant count and dimensions are not field measured'
 };
}
