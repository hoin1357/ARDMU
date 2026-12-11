import fs from 'node:fs';import {pathToFileURL} from 'node:url';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const req=createRequire(import.meta.url),importFile=p=>import(pathToFileURL(p).href);
export async function verify(bytes,navData,ext){
 const dir=process.env.DMU_TEST_UI;const {createDoorRig}=await importFile(dir+'/doors.js'),{extendWorldWalk}=await importFile(dir+'/walk-world.js');const T=await importFile(req.resolve('three'));
 const {GLTFLoader}=await importFile(req.resolve('three/addons/loaders/GLTFLoader.js'));const {MeshoptDecoder}=await importFile(req.resolve('three/addons/libs/meshopt_decoder.module.js'));
 globalThis.ProgressEvent??=class{constructor(t,v){Object.assign(this,v)}};await MeshoptDecoder.ready;
 const scene=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
 const rig=createDoorRig(navData.doors);rig.bind(scene);const nav=extendWorldWalk(ext,navData,{leafBlocked:rig.blocks});const selected=rig.list().filter(d=>d.id.startsWith('hq1-'));assert.equal(selected.length,2);assert(selected.every(d=>d.enabled));
 const save={shape:{},doors:{},fixed:{},seam:{},toHall1:{}};const z=-10.98;
 const bounds=new T.Box3(new T.Vector3(36,-.35,-15),new T.Vector3(54,3,-5.85));
 const items=[];scene.updateMatrixWorld(true);scene.traverse(o=>{
  if(!o.isMesh)return;let geo=o.geometry;if(!geo.boundingBox)geo.computeBoundingBox();if(!bounds.intersectsBox(geo.boundingBox.clone().applyMatrix4(o.matrixWorld)))return;
  let p=o,piv,grp='';while(p){if(p.userData?.dmuRole==='fixedWindow'){grp='fixedFrontage';break;}if(p.userData?.dmuRole==='doorPivot'){piv=p.name;grp=p.name;break;}if(p.userData?.dmuRole==='floor'||p.userData?.dmuRole==='exterior'){grp=p.userData.dmuFloor||'outside';break;}p=p.parent;}
  const a=geo.getAttribute('position'),ix=geo.index,ex=[new T.Vector3(),new T.Vector3(),new T.Vector3()],n=ix?.count||a.count,v=[],s=new T.Box3();for(let i=0;i<n;i+=3){for(let j=0;j<3;j++)ex[j].fromBufferAttribute(a,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld);s.setFromPoints(ex);if(!s.intersectsBox(bounds))continue;
  v.push(i);}
  if(v.length)items.push({o,verts:v,piv,grp});
 });
 const trilist=()=>{scene.updateMatrixWorld(true);const tri=[];for(const {o,verts,grp,piv}of items){const g=o.geometry,a=g.getAttribute('position'),idx=g.index;for(const i of verts){
 const vertices=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(a,idx?idx.getX(i+j):i+j).applyMatrix4(o.matrixWorld));
 tri.push({v:vertices,grp,piv,mesh:o.name,bb:new T.Box3().setFromPoints(vertices)});}
 }return tri;};
 let tris=trilist(),ray=new T.Ray(),out=new T.Vector3();function shoot(A,B){const a=new T.Vector3(...A),b=new T.Vector3(...B),l=b.distanceTo(a);ray.set(a,b.sub(a).normalize());const hs=[];for(const q of tris){if(!ray.intersectsBox(q.bb))continue;if(!ray.intersectTriangle(...q.v,false,out))continue;const d=a.distanceTo(out);if(d<l-.0001)hs.push({d,grp:q.grp,piv:q.piv,n:q.mesh});}return hs.sort((x,y)=>x.d-y.d);}
 function assertRx(name,A,B,judge){const hs=shoot(A,B);if(!judge(hs))throw Error(name+' '+JSON.stringify([A,B,hs.map(v=>[+v.d.toFixed(2),v.grp,v.n]) ]));}
 for(const b of selected){const p=nav.portals.find(d=>d.id===b.id);save.shape[b.id]={closed:0,open:0};for(let x of [-.69,-.32,.32,.69])for(let y of [.26,.79,1.31,1.88,2.1]){
  assertRx('Closed '+p.id,[p.x+x,y,-9.2],[p.x+x,y,-11.57],hs=>hs.length>0&&hs.every(v=>v.piv?.startsWith('Door_v35_H1_main')));save.shape[b.id].closed++;}}
 function walk(s,target){let dx=target[0]-s.x,dz=target[2]-s.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.052));if(Math.hypot(dx,dz)<1e-6)return true;for(let i=0;i<n;i++)if(!nav.advance(s,dx/n,dz/n,false))return false;return true;};
 function tick(bank,state){rig.toggle(bank);for(let i=0;i<60;i++)rig.tick(1/60,state);}
 for(const b of selected){const p=nav.portals.find(d=>d.id===b.id),s=nav.spawn('entry-'+p.id),ins=p.standInside||p.inside;assert.equal(rig.nearest(s,0)?.id,b.id);assert(!walk({...s},p.inside));tick(b,s);assert.equal(b.t,1);assert(walk(s,p.inside));assert.equal(s.r,'floor:lib-1f');assert(walk(s,ins));s.yaw=Math.atan2(p.x-s.x,s.z-p.z);assert.equal(rig.nearest(s,0)?.id,b.id);tick(b,s);assert.equal(b.t,0);assert(!walk({...s},p.outside));tick(b,s);assert.equal(b.t,1);assert(walk(s,p.outside));assert.equal(s.r,'base');save.doors[b.id]={facingBoth:true,closedStopsBoth:true,openBoth:true};}
 tris=trilist();
 for(const b of selected){const p=nav.portals.find(d=>d.id===b.id);for(let x of [-.66,-.32,.32,.66])for(let y of [.26,.79,1.31,1.88,2.1]){
 assertRx('Open '+p.id,[p.x+x,y,-9.2],[p.x+x,y,-11.57],hs=>!hs.length);save.shape[b.id].open++;}}
 for(let x of [47.72,48.15,48.8,49.22,49.80,50.3,50.79,51.22])for(let y of [.13,.33,.6,.825,1.36,2.13]){assertRx('fixed-window',[x,y,-6.78],[x,y,-7.28],hs=>hs.length&&hs.every(q=>q.grp==='fixedFrontage'));save.fixed.windowRays=(save.fixed.windowRays||0)+1;}
 for(const x of [49.905,49.914,50.144,50.153])for(const y of [.95,1.06,1.19]){for(const dir of [-1,1]){const a=dir<0?-6.75:-7.39,b=dir<0?-7.39:-6.75;assertRx('actual former handle, front and rear',[x,y,a],[x,y,b],hs=>hs.length&&hs.every(v=>v.grp==='fixedFrontage'));save.fixed.formerHandleDetailRays=(save.fixed.formerHandleDetailRays||0)+1;}}
 for(let x of [40.63,40.85])for(let y of [.5,1.4,1.9])assertRx('Between door banks',[x,y,-9.20],[x,y,-11.063],hs=>hs.some(v=>!v.piv&&v.grp==='outside'&&Math.abs((9.20+v.d)-10.98)<.11));
 for(let x of [47.72,48.2,48.8,49.34,49.9,50.6,51.22]){for(const [reg,start,end]of[['base',-6.40,-7.80],['floor:1h-1f',-7.80,-6.40]]){const s={x,y:.03,z:start,r:reg};assert(!walk(s,[x,.03,end]),'ghost passage '+x);save.fixed.blockedDirections=(save.fixed.blockedDirections||0)+1;}}
 const seam=nav.portals.find(d=>d.id==='hq-library-ground-link');assert(seam?.fixedOpen);
 for(let o of [-.65,-.3,0,.3,.65])for(let y of [.35,1.05,1.76]){assertRx('Shared seam',[43.25,y,-13.26+o],[44.99,y,-13.26+o],hs=>!hs.length);save.seam.clearRays=(save.seam.clearRays||0)+1;}
 function path(A,R,B){
 const seed={x:A[0],y:A[1],z:A[2],r:R};if(walk({...seed},B))return [A,B];
 const q=[{s:seed,ix:0,iz:0,parent:null}],seen=new Set(['0,0']),st=.18;
 for(let k=0;k<q.length&&k<9000;k++){let u=q[k];if(Math.hypot(u.s.x-B[0],u.s.z-B[2])<.36&&walk({...u.s},B)){const route=[B];for(let h=u;h;h=h.parent)route.unshift([h.s.x,h.s.y,h.s.z]);return route;}
 for(const [i,j]of[[1,0],[0,-1],[-1,0],[0,1],[1,-1],[1,1],[-1,-1],[-1,1]]){const ix=u.ix+i,iz=u.iz+j,id=ix+','+iz;if(seen.has(id)||Math.abs(ix)>46||Math.abs(iz)>46)continue;const dest=[A[0]+ix*st,A[1],A[2]+iz*st],s={...u.s};if(!walk(s,dest)||s.r!==R)continue;seen.add(id);q.push({s,ix,iz,parent:u});}}
 throw Error('No physically continuous interior route '+A);
 }
 for(const b of selected){const p=nav.portals.find(q=>q.id===b.id),route=path(p.inside,'floor:lib-1f',seam.inside);const s={x:p.inside[0],y:p.inside[1],z:p.inside[2],r:'floor:lib-1f'};
 for(const k of route)assert(walk(s,k));assert(walk(s,seam.outside));assert.equal(s.r,'floor:1h-1f');assert(walk(s,seam.inside));for(const k of [...route].reverse())assert(walk(s,k));assert(walk(s,p.outside));assert.equal(s.r,'base');save.toHall1[b.id]={walkedToHall1AndBack:true,libraryRouteLength:+route.reduce((a,p,i)=>i?a+Math.hypot(p[0]-route[i-1][0],p[2]-route[i-1][2]):0,0).toFixed(3),points:route.length};}
 console.log('Passed H1 geometry, doors, fixed glass, library seam and complete routes:',JSON.stringify(save));return save;
}
