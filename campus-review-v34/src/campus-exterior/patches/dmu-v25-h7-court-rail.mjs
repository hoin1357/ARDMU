// H7: replace only the silver railing above the retaining wall nearest the tree.
// Plan coordinates (x, n=-z); section heights and support spacing are photo estimates.
// Survey 41 and northbound ramp footage show one continuous rolled top,
// two slim infills and frequent upright bars, ending on the stone cap.
const trace=[
 [-145.24,150.60],[-145.078,151.034],[-145.018,151.573],[-144.97,152.25],
 [-144.891,153.08],[-144.813,154.16],[-144.689,155.12],[-144.713,155.28],[-144.777,155.329]
];
const cap=22.289;
const I=(a,b,t)=>a+(b-a)*t;
const v=(x,y)=>Math.hypot(x,y);
const dist=[0];for(let i=1;i<trace.length;i++)dist.push(dist[i-1]+v(trace[i][0]-trace[i-1][0],trace[i][1]-trace[i-1][1]));
const end=dist.at(-1);
function point(s){
 s=Math.min(end,Math.max(0,s));let j=dist.findIndex(d=>d>s);if(j<1)j=dist.length-1;
 const t=(s-dist[j-1])/(dist[j]-dist[j-1]),a=trace[j-1],b=trace[j];
 // Set the drilled rail to the inside half of the .096 m masonry cap.
 const tangent=p=>{const u=trace[Math.max(0,p-1)],w=trace[Math.min(trace.length-1,p+1)],x=w[0]-u[0],y=w[1]-u[1],l=v(x,y);return[-y/l,x/l]};
 const [ux,un]=tangent(j-1),[vx,vn]=tangent(j);
 return [I(a[0],b[0],t)+.053*I(ux,vx,t),I(a[1],b[1],t)+.053*I(un,vn,t)];
}
const endR=.105, bendStart=end-endR;
const firstRise=s=>Math.max(0,1-s/.43);
const top=s=>.535+.105*firstRise(s);
const heights=s=>[.185+.020*firstRise(s),.350+.061*firstRise(s)];
export function apply(T,scene){
 const key='h7CourtRailV26';
 if(scene.userData[key])return scene.userData[key];
 const parent=scene.getObjectByName('7호관 · 위쪽 옆현관과 연결 마당');
 const old=parent?.getObjectByName('7호관 · 경사로를 따르는 화단의 세 줄 난간');
 const coping=parent?.getObjectByName('7호관 · 돌화단 평평한 덮개석');
 if(!old?.isMesh||!old.visible||!coping?.visible||old.parent!==parent)return {applied:false,reason:'H7 cap and nearest prior rail missing'};
 scene.updateMatrixWorld(true);
 const group=new T.Group();group.name='7호관 · 큰나무 전 돌옹벽 은색 난간';
 group.userData={dmuExteriorPatch:true,component_role:'survey_exterior',reviewId:key};
 group.matrix.copy(parent.matrixWorld).invert();group.matrixAutoUpdate=false;
 const node=(s,h)=>{const [x,n]=point(s);return new T.Vector3(x,cap+h,-n);};
 const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.44,metalness:.42,side:T.DoubleSide});
 const main=mat('#aeb5b5'),thin=mat('#a3adab'),base=mat('#889393');
 let faceCount=0;
 function pipe(name,pts,r,m,N=12,flat=false){
  const xyz=[],ix=[];
  for(const [j,p] of pts.entries()){
   const t=pts[Math.min(j+1,pts.length-1)].clone().sub(pts[Math.max(j-1,0)]).normalize();
   // Trace never runs close to global X and Z at the same time.
   const ref=Math.abs(t.x)<.91?new T.Vector3(1,0,0):new T.Vector3(0,0,1);
   const k=ref.addScaledVector(t,-ref.dot(t)).normalize(),w=t.clone().cross(k);
   for(let i=0;i<N;i++){
    const a=2*Math.PI*i/N+(flat?Math.PI/4:0),q=p.clone()
       .addScaledVector(k,flat?.009*Math.sign(Math.cos(a)):r*Math.cos(a))
       .addScaledVector(w,flat?.012*Math.sign(Math.sin(a)):r*Math.sin(a));
    xyz.push(...q.toArray());
   }
  }
  for(let j=0;j<pts.length-1;j++)for(let i=0;i<N;i++){
   const k=j*N+i,l=j*N+(i+1)%N;ix.push(k,l,k+N,l,l+N,k+N);
  }
  for(let i=1;i<N-1;i++)ix.push(0,i+1,i,xyz.length/3-N,xyz.length/3-N+i,xyz.length/3-N+i+1);
  if(xyz.some(v=>!Number.isFinite(v)))throw Error('Invalid railing vertex');
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
  const o=new T.Mesh(g,m);o.name=name;o.userData=group.userData;group.add(o);faceCount+=ix.length/3;
 }
 const stations=[...new Set([0,.20,.43,...dist.filter(s=>s<bendStart),bendStart])].sort((a,b)=>a-b);
 const topPts=stations.map(s=>node(s,top(s)));
 for(let i=1;i<=9;i++){const t=i*Math.PI/18,s=bendStart+endR*Math.sin(t),h=top(end)-endR*(1-Math.cos(t));topPts.push(node(s,h));}
 topPts.push(node(end,-.004));
 pipe('7호관 · 윗 손잡이와 둥글게 내려오는 끝관',topPts,.021,main);
 const span=[...stations,end];
 for(let j=0;j<2;j++)pipe('7호관 · 가는 가로대 '+(j+1),span.map(s=>node(s,heights(s)[j])),0,thin,4,true);
 const supportCount=13;
 for(let i=0;i<supportCount;i++){
  const s=I(.22,end-.29,i/(supportCount-1));
  const heavy=i===0||i===4||i===8||i===12;
  pipe('7호관 · 은색 난간 수직대 '+(i+1),[node(s,-.002),node(s,top(s)-.004)],heavy?.014:.010,heavy?main:thin,10);
  if(heavy)pipe('7호관 · 난간의 석재 고정판 '+(i+1),[node(s,-.002),node(s,.009)],.021,base,12);
 }
 pipe('7호관 · 끝관 석재 고정판',[node(end,-.002),node(end,.009)],.027,base,12);
 old.visible=false;parent.add(group);scene.updateMatrixWorld(true);
 return scene.userData[key]={applied:true,variant:'v26',lengthM:+end.toFixed(3),widthProfile:3,
   independentUprights:supportCount,treeSideRoundedReturn:true,retainingWallUnchanged:true,
   existingApproachOpeningUnchanged:true,material:'silver rounded handrail, two flat infill bars',faceCount,
   bounds:new T.Box3().setFromObject(group,true).min.toArray().concat(new T.Box3().setFromObject(group,true).max.toArray()),
   estimates:'tube sizes, railing height and post spacing are relative to the modeled cap, not measured'};
}
