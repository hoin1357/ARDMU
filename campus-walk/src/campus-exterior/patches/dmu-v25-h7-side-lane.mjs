// Hall 7: the photographed upper L-shaped outside passage is separate from
// the service shutter below. Work from the v29 forecourt and preserve the glass door.
import {surveyPoint} from './dmu-v25-h7-survey-layout.mjs';
export const sideKey='h7SideLaneV30';
// Original recorded side-door envelope; the two ends are not moved.
export const sidePath=[
 [-144.12,21.570,-159.30],[-144.95,21.585,-158.10],[-145.63,21.655,-156.58],
 [-146.00,21.725,-154.98],[-146.23,21.800,-153.26],[-146.48,21.880,-151.83],
 [-146.42,21.940,-150.48],[-146.52,22.010,-149.38],[-147.68,22.085,-148.13],[-149.17,22.140,-147.67],
 [-150.82,22.175,-147.45],[-153.02,22.198,-147.45],[-154.52,22.214,-147.45],
 [-155.31,22.214,-147.45],
];
export const sideClear=.64;
const narrow=[1.03,1.14,1.11,1.05,1.00,.85,.76,.80,.97,1.03,1.18,1.18,1.18,1.18];
const clip=(q,f,inside=true)=>{
 if(!q.length)return q;
 const r=[];let a=q.at(-1),u=(inside?1:-1)*f(a);
 for(const b of q){const v=(inside?1:-1)*f(b);
  if((u>=0)!==(v>=0)&&Math.abs(u-v)>1e-9){const t=u/(u-v);r.push(a.map((x,i)=>x+(b[i]-x)*t));}
  if(v>=-1e-8)r.push(b);a=b;u=v;
 }return r;
};
const S=p=>[p[0],p[2]];
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const area=a=>a.reduce((s,p,i)=>s+p[0]*a[(i+1)%a.length][2]-p[2]*a[(i+1)%a.length][0],0)*.5;
const pos=a=>area(a)<0?[...a].reverse():a;
const bands=sidePath.map((p,i)=>{
 const a=sidePath[Math.max(0,i-1)],b=sidePath[Math.min(sidePath.length-1,i+1)],x=b[0]-a[0],z=b[2]-a[2],l=Math.hypot(x,z);
 const norm=[-z/l,0,x/l],w=narrow[i];
 return [p.map((x,j)=>x-w*norm[j]),p.map((x,j)=>x+w*norm[j])];
});
const faces=bands.slice(1).map(([r,l],i)=>[bands[i][0],bands[i][1],l,r]);
const strips=faces.map((a,i)=>{const q=pos(a), b=sidePath[i],c=sidePath[i+1];
 return {q,uv:q.map((p,j)=>r=>cross(S(p),S(q[(j+1)%q.length]),S(r))),
  minX:Math.min(...q.map(p=>p[0])),maxX:Math.max(...q.map(p=>p[0])),
  minZ:Math.min(...q.map(p=>p[2])),maxZ:Math.max(...q.map(p=>p[2])),
  h:p=>{const x=c[0]-b[0],z=c[2]-b[2],u=((p[0]-b[0])*x+(p[2]-b[2])*z)/(x*x+z*z);
    return b[1]+(c[1]-b[1])*Math.min(1,Math.max(0,u));}
 };
});
export function apply(T,scene){
 if(scene.userData[sideKey])return scene.userData[sideKey];
 if(!scene.userData.h7SingleBenchV29?.applied)return {applied:false,reason:'expected v29 forecourt definition'};
 scene.updateMatrixWorld(true);
 const hall=scene.getObjectByName('H7_·_7호관'),oldRoof=[],floors=[];
 if(!hall)return {applied:false,reason:'missing Hall 7 root'};
 const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
 scene.traverse(o=>{
  if(!o.isMesh||!visible(o)||!o.geometry?.attributes.position)return;
  const k=o.userData._sourceIndex??o.parent?.userData?._sourceIndex;
  if(k===4544||k===4555){oldRoof.push(o);return}
  if([5071,5072,5073,5080].includes(k)||/벤치 앞과 현관 앞의 연결 보행면|옆 테라스와 앞마당의 낱장 포장|정면 마당과 현관 앞의 연속 보행면|회갈색 맞물림 보도블록|옆길 굽이의 기존 점검 덮개|점검 덮개 사이/.test(o.name))
   floors.push(o);
 });
 if(oldRoof.length!==2||floors.length<14)return {applied:false,reason:'unexpected repair zone assets',oldRoof:oldRoof.length,floors:floors.length};
 // Only the extra slab and posts immediately behind the rail are retired.
 // The separate upper blue-grey entry canopy and green shutter awnings are not these meshes.
 if(oldRoof.some(o=>{const b=new T.Box3().setFromObject(o,true);return b.max.y>22.62||b.min.y<20.7||b.min.z>-141;}))
   return {applied:false,reason:'shutter/upper canopy identification failed'};
 let cutCount=0;
 const vc=new T.Vector3();
 const bound=(p,k)=>[Math.min(...p.map(a=>a[k])),Math.max(...p.map(a=>a[k]))];
 for(const o of floors){
  const g=o.geometry,P=g.attributes.position,ix=g.index, M=o.matrixWorld,I=M.clone().invert(),buf=[];
  const bb=new T.Box3().setFromObject(o,true);
  if(bb.min.x>-143||bb.max.x<-156||bb.min.z>-146||bb.max.z<-160.4)continue;
  let splits=0;
  const points=Array.from({length:P.count},(_,i)=>vc.fromBufferAttribute(P,i).applyMatrix4(M).toArray());
  const emit=p=>{if(p.length<3)return;for(let k=1;k<p.length-1;k++)for(const q of [p[0],p[k],p[k+1]]){vc.set(...q).applyMatrix4(I);buf.push(...vc.toArray());}};
  for(let j=0;j<(ix?.count??P.count);j+=3){
   const p=[0,1,2].map(k=>points[ix?ix.getX(j+k):j+k]),[minY,maxY]=bound(p,1);
   if(minY<20.70||maxY>22.31){emit(p);continue;}
   const [a,b]=bound(p,0),[c,d]=bound(p,2);let remain=[p];
   for(const s of strips){
    if(b<s.minX||a>s.maxX||d<s.minZ||c>s.maxZ)continue;
    const n=[];
    for(const q of remain){
     const v=s.uv.reduce((r,f)=>clip(r,f),q);
     if(v.length<3||Math.abs(area(v))<1e-7){n.push(q);continue;}
     splits++;
     let in0=q;
     for(const f of s.uv){const fOut=clip(in0,f,false);if(fOut.length>=3&&Math.abs(area(fOut))>1e-10)n.push(fOut);in0=clip(in0,f);}
    }
    remain=n;if(!remain.length)break;
   }
   for(const r of remain)emit(r);
  }
  if(!splits)continue;
  cutCount+=splits;
  if(!buf.length){o.visible=false;continue;}
  const g2=new T.BufferGeometry();
  g2.setAttribute('position',new T.Float32BufferAttribute(buf,3));g2.computeVertexNormals();g2.computeBoundingSphere();o.geometry=g2;
 }
 if(cutCount<40)throw Error('Expected laid pavers not intersected');
 const group=new T.Group();group.name='7호관 · 나무와 벽돌벽 사이 옆문 샛길';
 group.userData={reviewId:sideKey,dmuExteriorPatch:true,component_role:'survey_exterior'};
 group.matrix.copy(hall.matrixWorld).invert();group.matrixAutoUpdate=false;hall.add(group);
 const make=(name,arr,color,w=false)=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.computeVertexNormals();g.computeBoundingSphere();
  const o=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.94,side:T.DoubleSide}));o.name='7호관 · '+name;
  o.userData={...group.userData,부위:o.name};if(w)Object.assign(o.userData,{dmuV30SideFloor:true,component_role:'walk_surface'});
  group.add(o);
 };
 const sub=[],pavers=Array.from({length:5},()=>[]),stone=[];
 const quad=(b,a,h,d)=>{for(let i=1;i<a.length-1;i++)for(const p of [a[0],a[i],a[i+1]])b.push(p[0],h(p)+d,p[2]);};
 for(const r of strips)quad(sub,r.q,r.h,0);
 const ash=[-147.88,-146.66,-149.01,-147.92]; // inset at the photographed bend, not a grate wall
 const inAsh=(x,z)=>x>=ash[0]&&x<=ash[1]&&z>=ash[2]&&z<=ash[3];
 const clipBox=(r,v)=>[p=>p[0]-v[0],p=>v[1]-p[0],p=>p[2]-v[2],p=>v[3]-p[2]].reduce((a,f)=>clip(a,f),r);
 const tint=['#76685e','#706459','#7e6c5f','#695d54','#827468'];
 for(let j=0,z=-160.5;z< -146.14;z+=.138,j++){
  for(let i=0,x=-155.65+(j%2)*.115;x< -142.65;x+=.23,i++){
   if(inAsh(x+.115,z+.069))continue;
   const a=[[x+.009,0,z+.008],[x+.220,0,z+.008],[x+.220,0,z+.130],[x+.009,0,z+.130]];
   for(const p of strips){
    if(x+.23<p.minX||x>p.maxX||z+.138<p.minZ||z>p.maxZ)continue;
    const q=p.uv.reduce((r,f)=>clip(r,f),a);
    if(q.length>=3&&Math.abs(area(q))>8e-7)quad(pavers[(i*7+j*13+(i*j)%31)%5],q,p.h,.016);
   }
  }
 }
 for(let z=ash[2];z<ash[3];z+=.215)for(let x=ash[0];x<ash[1];x+=.215){
  const t=clipBox([[x+.006,0,z+.006],[x+.209,0,z+.006],[x+.209,0,z+.209],[x+.006,0,z+.209]],ash);
  for(const p of strips){
   const q=p.uv.reduce((r,f)=>clip(r,f),t);if(q.length>=3&&Math.abs(area(q))>8e-7)quad(stone,q,p.h,.021);
  }
 }
 make('옆문 샛길의 연속 보행 바닥',sub,'#62584e',true);
 pavers.forEach((b,i)=>make('옆문 샛길의 적갈색 포장 '+i,b,tint[i]));
 if(stone.length)make('굽이 앞에 맞춘 사각 회색 타일',stone,'#9f9789');
 oldRoof.forEach(o=>{o.visible=false});scene.updateMatrixWorld(true);
 return scene.userData[sideKey]={applied:true,externalOnly:true,closedDoorPreserved:true,upperCanopyPreserved:true,
   distinctGreenCanopyAndShutterPreserved:true,oldObstructingSlabAndSupports:oldRoof.length,
   floorSections:strips.length,trimmedFloorFaces:cutCount,greyInset:stone.length/9,
   paverTriangles:pavers.reduce((a,b)=>a+b.length/9,0),
   source:['161443 00,02,03,05s','161227 lower view 00–02s'],estimates:'dimensions inferred from original footage'};
}
