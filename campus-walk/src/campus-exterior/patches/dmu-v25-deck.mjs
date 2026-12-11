// Local visual add-on: low planter beside the H6→H7 brick walk.
// Apply after v23 ramp closure. H6 lightwell, ramp grooves, stairs and bricks stay unchanged.
const KEY='dmuV25DeckPlanter',A=[-67.82,112.43],U=[-.9743760753623417,.22492501808709525],D=[U[1],-U[0]];
const P0=[75.306874,6.182664,16.858],P1=[81.5195249,6.5583398,16.923],L=P1[0]-P0[0];
const catalog={
 4931:['경사로 가장자리까지 드러난 흙',38],
 4932:['낮은 콘크리트 연석',76],
 4933:['앞 가장자리 낮은 생울타리',190],
 4934:['화단',4],
 4935:['화단 양 끝 단면',20],
 4936:['흙 가장자리',38]
};
const mix=(a,b,t)=>a+(b-a)*t;
const xyz=(T,p)=>new T.Vector3(A[0]+p[0]*U[0]+p[1]*D[0],p[2],-A[1]-p[0]*U[1]-p[1]*D[1]);
const local=(p)=>{const x=p.x-A[0],z=-p.z-A[1];return [x*U[0]+z*U[1],x*D[0]+z*D[1],p.y];};
const front=s=>mix(P0[1],P1[1],(s-P0[0])/L);
const base=s=>mix(P0[2],P1[2],(s-P0[0])/L);
const taper=s=>Math.pow(Math.max(0,Math.min(1,(s-(P1[0]-.79))/.79)),1.5);
const HEX={coping:'#b4b3a5',plinth:'#959386',under:'#a39d8b',earth:'#71634d',loam:'#665747',hedge:'#45543a',shoulder:'#536345',crest:'#616d4a',back:'#536146'};
const stoneStations=[0,.24,.67,1.27,2.08,2.89,3.70,4.51,5.28,5.91,L-.102,L-.024,L].map(t=>P0[0]+t);
const plantStations=[.012,.048,.12,.21,...Array.from({length:30},(_,i)=>.27+i*.197),L-.16,L-.106,L-.057].sort((a,b)=>a-b)
 .filter((t,i,v)=>i===0||t-v[i-1]>.022).map(t=>P0[0]+t).filter(s=>s<P1[0]-.04);
const stone=s=>{
 const d=front(s),h=base(s);
 return [[s,d,h-.505],[s,d,h-.016],[s,d+.013,h],[s,d+.070,h],
  [s,d+.089,h-.019],[s,d+.089,h-.505]];
};
const rough=s=>.009*Math.sin(s*16.1+.7)+.005*Math.sin(s*42.+.6)+.010*Math.sin(s*4.8);
function plant(s) {
 const d=front(s),h=base(s),end=taper(s),t=s-P0[0];
 const neck=Math.min(1,t/.14), rnd=rough(s), cap=Math.max(0,(s-(P1[0]-.19))/.15);
 const clip=Math.max(Math.min(neck,1-cap*.94),.08);
 const dd=k=>d+mix(.137,k,.46+.54*clip) - end*Math.max(0,k-.105)*.68;
 const hi=.314+rnd-.019*end-.051*(1-clip),toe=d+.084+.009*(1-clip)+rnd*.24;
 return [
  [s,toe,h-.009], [s,toe-.007,h+.074], [s,toe+rnd*.55,h+hi*.65],
  [s,dd(.105),h+hi*.89], [s,dd(.146),h+hi], [s,dd(.204),h+hi-.003],
  [s,dd(.274),h+hi*.88], [s,dd(.321),h+hi*.67],
  [s,dd(.348),h+hi*.41], [s,dd(.365),h+.041], [s,d+.159,h-.009]
 ];
}
function faceSink(T,root){
 const tris=new Map(),tmpA=new T.Vector3(),tmpB=new T.Vector3(),tmpC=new T.Vector3();
 const put=(kind,p,q,r)=>{
  if(tmpB.copy(xyz(T,q)).sub(tmpA.copy(xyz(T,p))).cross(tmpC.copy(xyz(T,r)).sub(tmpA)).lengthSq()<1e-12)return;
  if(!tris.has(kind))tris.set(kind,[]);
  tris.get(kind).push(p,q,r);
 };
 const quad=(kind,a,b,c,d)=>{put(kind,a,b,c);put(kind,a,c,d);};
 // The local (s,d,h) frame reverses handedness. A row progressing from
 // front foot→front crest→rear foot is clockwise in section; wind exterior normals.
 function sweep(rows,materials,cap){
  for(let k=1;k<rows.length;k++){
   const a=rows[k-1],b=rows[k];
   for(let j=0;j<a.length;j++){
    const i=(j+1)%a.length;quad(materials[j],a[j],a[i],b[i],b[j]);
   }
  }
  const a=rows[0],b=rows.at(-1);
  // Closing rings have a mildly concave bottom where leaves meet soil. Use an
  // interior point, not a fan from the outer toe (otherwise the broad end goes flat).
  for(const [r,flip] of [[a,false],[b,true]]){
   const center=r.reduce((o,p)=>o.map((v,i)=>v+p[i]/r.length),[0,0,0]);
   for(let j=0;j<r.length;j++){
    const k=(j+1)%r.length;
    if(flip)put(cap,center,r[j],r[k]);else put(cap,center,r[k],r[j]);
   }
  }
 }
 function build(){
  const group=new T.Group();group.name='7호관 아래 경사 입구 · 낮은 생울타리와 연속 콘크리트 연석';
  group.userData={dmuV25Deck:true,_keepExterior:true};
  const inv=root.matrixWorld.clone().invert();let n=0;
  for(const [kind,ps] of tris){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps.flatMap(p=>xyz(T,p).applyMatrix4(inv).toArray()),3));
   if(g.attributes.position.array.some(x=>!Number.isFinite(x)))throw Error('invalid deck detail geometry');
   g.computeVertexNormals();g.computeBoundingSphere();
   const m=new T.MeshStandardMaterial({color:HEX[kind],name:'7호관 삼각형 낮은 화단 '+kind,roughness:.97,metalness:0,side:T.DoubleSide});
   const o=new T.Mesh(g,m);o.name='h7-low-triangular-planter-'+kind;
   o.userData={_keepExterior:true,dmuV25Deck:true,dmuV25VisualOnly:true,component_role:'exterior_detail'};
   group.add(o);n+=g.attributes.position.count/3;
  }
  return {group,n};
 }
 return {put,quad,sweep,build};
}
export function apply(T,root){
 if(root.userData[KEY])return root.userData[KEY];
 try{
  root.updateWorldMatrix(true,true);
  const nodes=new Map();root.traverse(o=>{const k=o.userData?._sourceIndex;if(catalog[k]&&!nodes.has(k))nodes.set(k,o);});
  const meshes={};const read=o=>{const a=[];o.traverse(q=>{if(q.isMesh&&q.geometry?.attributes.position)a.push(q);});return a;};
  for(const [id0,[key,tri]] of Object.entries(catalog)){
   const id=+id0, o=nodes.get(id),nm=o?.userData['부위']||o?.userData._sourceName||o?.name;
   if(!nm?.includes(key))throw Error('missing original planter source '+id+' '+String(nm));
   const m=read(o);
   if(m.length!==1||!m[0].visible||(m[0].geometry.index?.count??m[0].geometry.attributes.position.count)/3!==tri)throw Error('planter primitive drift in '+id);
   meshes[id]=m[0];
  }
  const p=meshes[4932].geometry.attributes.position,v=new T.Vector3(),foot=[];
  for(let i=0;i<p.count;i++)foot.push(local(v.fromBufferAttribute(p,i).applyMatrix4(meshes[4932].matrixWorld)));
  for(const a of [P0,P1])if(!foot.some(b=>Math.hypot(...a.map((n,k)=>n-b[k]))<.022))throw Error('concrete edge anchor moved');
  const F=faceSink(T,root);
  F.sweep(stoneStations.map(stone),['plinth','coping','coping','under','under','plinth'],'under');
  F.sweep(plantStations.map(plant),['hedge','hedge','hedge','shoulder','crest','crest','shoulder','back','back','back','hedge'],'shoulder');
  // Reverse clip shows a low concrete return towards the concrete ramp at the
  // shutter end. Keep it entirely inside the recorded triangular footprint.
  const s0=P1[0]-.086,s1=P1[0]-.003,s2=(s0+s1)/2;
  const u0=front(s0)+.069,u1=6.822,h0=base(s0);
  const pt=(s,d,h)=>[s,d,h];
  const lo0=pt(s0,u0,h0-.110),lo1=pt(s1,u0,h0-.110),lo2=pt(s1,u1,h0-.092),lo3=pt(s0,u1,h0-.092);
  const a=pt(s0,u0,h0-.009),b=pt(s2,u0,h0+.010),c=pt(s1,u0,h0-.008);
  const d=pt(s0,u1-.017,h0+.027),e=pt(s2,u1,h0+.022),f=pt(s1,u1-.015,h0+.028);
  F.quad('coping',a,d,e,b);F.quad('coping',b,e,f,c);
  F.quad('plinth',lo0,a,c,lo1);F.quad('plinth',lo1,c,f,lo2);
  F.quad('under',lo2,f,d,lo3);F.quad('under',lo3,d,a,lo0);
  // Natural sloped soil remains original, with its side face intact. The
  // detached 0.55m dark planter-end extrusion has no counterpart in both views.
  const colors=[[4931,HEX.earth],[4934,HEX.loam],[4936,HEX.loam]].map(([k,c])=>{
   const m=meshes[k].material.clone();m.color.set(c);return [meshes[k],m];
  });
  const {group,n}=F.build();
  for(const k of [4932,4933,4935])meshes[k].visible=false;
  for(const [o,m] of colors)o.material=m;
  root.add(group);root.updateWorldMatrix(true,true);
  const report={applied:true,sourceIds:[4931,4932,4933,4934,4935,4936],replaced:[4932,4933,4935],
   addedTriangles:n,scopeSN:[[P0[0],P0[1]],[P1[0],9.173]],closedEndYN:[h0+.028,u1],
   evidence:'survey photos 38/39; ramp 40 and upper terrace 41 not this bed; 20261204_161227.mp4 3.75–9.55s reverse; 농구장에서7호관가는길.mp4 28.7–29.4s forward',
   note:'rounded low foliage and concrete toe/return inferred from two views; not a drain or open pit. Existing ramps, brick landings, stairs, trees and path untouched; no nav added'};
  root.userData[KEY]=report;return report;
 }catch(e){return {applied:false,reason:e?.message||String(e)};}
}
