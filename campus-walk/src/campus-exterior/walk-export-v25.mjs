import {sideKey,sidePath,sideClear} from './patches/dmu-v25-h7-side-lane.mjs';
import {surveyPoint,modeKey as h7LayoutKey} from './patches/dmu-v25-h7-survey-layout.mjs';
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const s=(u,n,y)=>[-67.82-.9743760753623417*u+.22492501808709525*n,y,-112.43-.22492501808709525*u-.9743760753623417*n];
const world=p=>[p[0],p[2],-p[1]], mid=p=>lerp(p[0],p[1],.5);
const start=(name,p,next,r='route')=>({name,p,yaw:Math.atan2(next[0]-p[0],p[2]-next[2]),r});
export function writeCampusWalk(T,scene,rawPath,out){
 if(!rawPath)throw Error('Road-walk source required');
 const baseAll=JSON.parse(fs.readFileSync(rawPath));
 if(baseAll.version!==1||baseAll.axis!=='Three.js world metres; Y up')throw Error('Unrecognized baseline navigation');
 const f=[],sections=[];
 for(const [a,b,g,k] of baseAll.sections)if(k==='ground'||k==='pitch'){
   const st=f.length;for(let i=a;i<b;i++)f.push(baseAll.f[i]);
   sections.push([st,f.length,g,k]);
 }
 const base={version:1,unit:baseAll.unit,v:baseAll.v,f,sections,solids:baseAll.solids,halls:baseAll.halls,starts:baseAll.starts};
 const revised=scene.userData[h7LayoutKey]?.applied,side=scene.userData[sideKey]?.applied;
 const moved=p=>revised?surveyPoint(...p):p;
 const needed=new Set([4491,4493,4688,4689,4691,4937,4938,4939]);
 const mode=new Set(['walking','grooves']);
 const tris=[], courtTris=[], courtBlocks=[], nodes=new Map(), q=new T.Vector3();let count=0;
 scene.updateMatrixWorld(true);
 scene.traverse(o=>{const i=o.userData._sourceIndex;if((needed.has(i)||i===4411)&&!nodes.has(i))nodes.set(i,o);});
 const add=(mesh,out=tris)=>{
  if(!mesh.isMesh||!mesh.visible||!mesh.geometry?.attributes.position)return;
  const p=mesh.geometry.attributes.position, ind=mesh.geometry.index,n=ind?.count??p.count, t=[];
  for(let j=0;j<n;j+=3){
   t.length=0;
   for(let k=0;k<3;k++){q.fromBufferAttribute(p,ind?ind.getX(j+k):j+k).applyMatrix4(mesh.matrixWorld);t.push(Array.from(q.toArray(),v=>Math.round(v*1000)/1000));}
   if(t.some(v=>v[1]<10.9||v[1]>24.8||v[0]<-180||v[0]>-66||v[2]>-111||v[2]<-181))continue;
   const [a,b,c]=t, u=b.map((v,i)=>v-a[i]),v=c.map((w,i)=>w-a[i]);
   const nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0];
   if(Math.abs(ny)<.000015||nx*nx+nz*nz>ny*ny*1.9)continue;
   out.push(t.flat());
  }
 };
 for(const [i,o] of nodes)if(needed.has(i)){
   const n=tris.length;
   o.traverse(m=>{
    if(m.userData.dmuV21Seam||m.userData.dmuV25VisualOnly||m.userData.dmuV25RedPaving)return;
    if(m.userData.dmuV18PathPart&&!/가로 홈|마당으로 이어지는 보행면/.test(m.name))return;
    add(m);
   });
   if(tris.length>n)count++;
 }
 const hd=nodes.get(4493);
 if(!hd||count<7)throw Error('Updated survey faces missing: '+count);
 scene.traverse(o=>{
  if(o.isMesh&&/7호관 · /.test(o.name)&&
     (o.userData.component_role==='walk_surface'||/흙마당/.test(o.name)))add(o);
 });
 const visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
 const blockingIds=new Set(revised?[4484,4485]:[4484,4485,4524,4525,4526,4527,4528,4529]);
 scene.traverse(o=>{
   if(!o.isMesh)return;
   const i=o.userData._sourceIndex;
   if(visible(o)&&(i===4530||o.userData.dmuV25CourtWalk||
      (o.userData.component_role==='walk_surface'&&/정면 마당과|주 현관과/.test(o.name))))add(o,courtTris);
   if(blockingIds.has(i)||o.userData.dmuV25CourtBlock||(revised&&visible(o)&&(o.userData.dmuV28Seat||o.userData.dmuV28TreeBlock))){
     const b=new T.Box3().setFromObject(o,true);
     if(!b.isEmpty())courtBlocks.push([b.min.x,b.min.z,b.max.x,b.max.z]);
   }
 });
 // Keep the radii strictly outside the two front planters and closed entrance.
 // New area is limited to the surveyed apron and sampled solid floor geometry.
 const court={bounds:revised?[-146.93,-167.0,-134.9,-156.45]:[-146.93,-167.0,-136.84,-155.53],
              triOffset:tris.length,blocks:courtBlocks,clearance:.20};
 if(courtTris.length<4||courtBlocks.length<2)throw Error('No bounded H7 entrance walking data');
 tris.push(...courtTris);
 const rr=JSON.parse(hd.userData.zone5_walk_quads),rims=[[rr[0][0],rr[0][3]],...rr.map(x=>[x[1],x[2]])];
 for(let i=5;i<rims.length;i++){const p=rims[i][1];p[0]=Math.max(p[0],-145.24+(p[1]-150.60)*(.55/4.82)+.012);}
 const slices=[...rims.slice(0,3),rims[2].map((p,k)=>[...lerp(p,rims[3][k],.655).slice(0,2),18.77]),...rims.slice(3)];
 const ramps=slices.map(p=>moved(world(mid(p))));
 const gate=[world([-137.05,140.35,18.63]),world([-136.88,140.30,18.58])];
 const hall=[s(4.80,4.56,12.86),s(30.0,4.58,13.21),s(42.52,4.58,16.38),s(70.9,4.75,16.74),s(73.8,4.75,16.758)];
 const fork=[hall.at(-1),s(73.8,6.18,16.758),s(73.8,9.617,18.518),world([-137.64,138.42,18.518]),world([-137.36,138.80,18.518]),world(mid(rims[2])),world(mid(rims[3]))];
 const bridge=[s(70.9,4.75,16.74),s(84.5,4.48,16.90),s(86.835,4.56,16.92),s(88.5,4.4,16.77),s(90.7,4.28,16.68),s(92.,4.4,16.6),s(93.0,4.65,16.52)];
 const yard=revised?[ramps.at(-1),[-138.32,21.49,-158.45],[-138.40,21.53,-160.32],[-139.40,21.57,-161.51],[-142.35,21.59,-164.6],[-144.98,21.59,-166.37]]:
   [ramps.at(-1),[-142.98,21.46,-157.5],[-142.9,21.55,-160.0],[-142.35,21.59,-164.6],[-144.98,21.59,-166.37]];
 const network=[{w:.89,p:hall},{w:.76,p:fork},{w:.71,p:ramps},{w:.43,p:gate},{w:.63,p:bridge},{w:1.16,p:yard},...(side?[{w:sideClear,p:sidePath}]:[])];
 const starts={
  h67:start('6호관 뒤부터 7호관까지',s(22,4.58,12.98),hall[1]),
  transition:{name:'6·7호관 벽돌길 연결부',p:[-145.40,17.466,-138.81],yaw:-2.332,pitch:-.47,r:'route'},
  fork:start('7호관 쪽 짧은 계단과 철문',s(73.8,5.58,16.758),s(73.8,8.0,17.7)),
  ramp:start('아래 경사로에서 7호관 앞까지',ramps[0],ramps[1]),
  h7:start('7호관 앞마당',yard[2],yard[4]),
  h76:start('7호관에서 6호관 가는 길',yard[2],yard[1]),
  ...(side?{h7side:start('7호관 앞마당 왼쪽 샛길',sidePath[0],sidePath[1])}:{}),
  ...(revised?{h7ramp:start('7호관 경사로 끝으로 올라가기',ramps.at(-4),ramps.at(-1))}:{}),
  h7entry:start('7호관 주현관 앞',[-145.86,21.56,-161.24],[-147.24,21.62,-161.41]),
  main:{name:'1호관 앞 광장',key:'main',r:'base'},
  field:{name:'운동장',key:'field',r:'base'},
  library:start('도서관 앞 테라스',[34.43,.064,4.88],[27,.06,4.9],'base')
 };
 fs.writeFileSync(out,gzipSync(JSON.stringify({version:2,base,route:{tris,network,starts,court,...(side?{closedSideDoor:[-155.59,-149.32,-146.06]}:{})},provenance:{author:'DMU review integration',model:side?'v30':scene.userData.h7SingleBenchV29?.applied?'v29':revised?'v28':'v25',group:'exact 6 to 7 outdoor walking surface and original campus-only walking data'} }),{level:9}));
 console.log('walk model: ',{ordinaryTriangles:f.length,surveyMeshes:count,surveyTriangles:tris.length,navStarts:Object.keys(starts)});
}
