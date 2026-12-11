// node build-world-walk.mjs campus/walk.bin floors/floors.bin registration.json OUT.bin [--out-report=...] [--native-dir=...]
// Requires native v34/v35 walk-navigation.js and its matching walk-surface.js; no npm dependencies.
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL,fileURLToPath} from 'node:url';
import {gunzipSync,gzipSync} from 'node:zlib';
import {prepareFloor,normalizeBanks,makePortal,extendWorldWalk} from './ui/walk-world.js';
const equal3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<.0055;
const vecState=(p,r)=>({x:p[0],y:p[1],z:p[2],r});
const sample=(nav,s)=>nav.sample(s,s.x,s.z);
const OUT='outside';
function carryPhotographedSeam(floorData,rawFloors){
 const a='1h-1f',b='lib-1f';if(!floorData[a]||!floorData[b])return null;
 const A=prepareFloor(floorData[a]),B=prepareFloor(floorData[b]);
 const base=rawFloors[a].base;
 const c=[43.63,base,-13.26];
 for(const v of [c,[44.08,base,-13.26],[43.18,base,-13.26],[43.63,base,-12.32]])
  if(!equal3(A.project(...v),B.project(...v)))return null;
 // Deliberately *smaller* than the 2.2m photographed double door: legacy v34
 // supported a .70m half-width for the already radius-inset visitor centre.
 return {id:'hq-library-ground-link',fromFloor:a,floor:b,label:'1호관↔도서관 연결문',fixedOpen:true,
  jambs:[A.project(43.63,base,-14.198),A.project(43.63,base,-12.322)],
  outside:A.project(44.23,base,-13.26),inside:B.project(43.03,rawFloors[b].base,-13.26)};
}
function testDoor(p,extData,ext){
 const navClosed=extendWorldWalk(ext,extData), nav=extendWorldWalk(ext,extData,{leafBlocked:()=>false});
 const startR=p.from===OUT?(p.outsideRegion||'base'):'floor:'+p.from;
 const states=[];
 function walk(start,end,regA,regB){
  const s=vecState(start,regA),dx=end[0]-start[0],dz=end[2]-start[2],n=Math.ceil(Math.hypot(dx,dz)/.055),hops=[];
  for(let i=0;i<n;i++){
   const old={...s};if(!nav.advance(s,dx/n,dz/n,false))throw Error('Open blocked at '+((i+.5)/n).toFixed(2)+' '+JSON.stringify([s.x,s.y,s.z]));
   if(Math.hypot(s.x-old.x,s.z-old.z)>.056||Math.abs(s.y-old.y)>.047)throw Error('Noncontinuous step');
   if(s.r!==old.r)hops.push([old.r,s.r]);
  }
  if(s.r!==regB||Math.hypot(s.x-end[0],s.z-end[2])>.002||Math.abs(s.y-end[1])>.18||hops.length!==(regA===regB?0:1))throw Error('No single, continuous layer crossing');
  return {steps:n,hops,end:[s.x,s.y,s.z].map(x=>+x.toFixed(3))};
 }
 const dx=p.inside[0]-p.outside[0],dz=p.inside[2]-p.outside[2],n=Math.ceil(Math.hypot(dx,dz)/.055);
 if(!p.fixedOpen){
  for(const [a,b,r] of [[p.outside,p.inside,startR],[p.inside,p.outside,'floor:'+p.to]]){
   const s=vecState(a,r),vx=(b[0]-a[0])/n,vz=(b[2]-a[2])/n;let jam=-1;
   for(let k=0;k<n;k++)if(!navClosed.advance(s,vx,vz,false)){jam=k;break;}
   if(jam<0||s.r!==r)throw Error('Closed leaf did not block both directions');
   states.push(jam);
  }
 }
 const forward=walk(p.outside,p.inside,startR,'floor:'+p.to);
 const back=walk(p.inside,p.outside,'floor:'+p.to,startR);
 return {id:p.id,closedAfterSteps:states,forward,back};
}
// Reserve a real, standable point beyond the *entire* swept disk of a leaf. A fresh arrival
// must be able to operate the door without the anti-crush protection immediately reversing it.
// Interpolate short swept chords at <= 0.037m, and conservatively enlarge the capsule by 0.045m.
function sweepClear(d,pt){
 for(const l of d.leaves){
  const [a,b]=[l.hinge,l.end];if(pt[1]>(l.top+.12)||pt[1]+1.64<Math.min(a[1],b[1])-.12)continue;
  const ux=b[0]-a[0],uz=b[2]-a[2],R=.23+Math.max(.015,Math.min(.16,(l.thickness??.07)/2))+.045;
  const length=l.slide?Math.hypot(...l.slide):Math.hypot(ux,uz)*Math.abs(l.angle);
  const n=Math.max(1,Math.ceil(length/.037));
  for(let k=0;k<=n;k++){
   const t=k/n,theta=t*(l.angle||0),co=Math.cos(theta),si=Math.sin(theta);
   const ax=a[0]+(l.slide?.[0]||0)*t,az=a[2]+(l.slide?.[2]||0)*t;
   const dx=l.slide?ux:co*ux+si*uz,dz=l.slide?uz:-si*ux+co*uz;
   const u=Math.max(0,Math.min(1,((pt[0]-ax)*dx+(pt[2]-az)*dz)/(dx*dx+dz*dz)));
   if(Math.hypot(pt[0]-ax-dx*u,pt[2]-az-dz*u)<=R)return false;
  }
 }
 return true;
}
function standPoint(d,p,inside,nativeH){
 const start=inside?p.inside:p.outside,sg=inside?1:-1;
 const tries=[];for(const side of [0,.34,-.34,.62,-.62,.86,-.86])for(let k=0;k<=14;k++)tries.push({u:k*.10,v:side,c:k*.10+Math.abs(side)*1.3});
 tries.sort((a,b)=>a.c-b.c);
 for(const {u,v} of tries){
  const x=start[0]+sg*p.nx*u+p.tx*v,z=start[2]+sg*p.nz*u+p.tz*v;
  // Interaction reach is <= 2.65m to a physical handle.
  if(!d.leaves.some(l=>Math.hypot(x-(l.hinge[0]*.22+l.end[0]*.78),z-(l.hinge[2]*.22+l.end[2]*.78))<2.48))continue;
  const n=Math.max(1,Math.ceil(Math.hypot(u,v)/.065));let y=start[1],ok=true;
  for(let k=1;k<=n;k++){
   const h=nativeH(start[0]+(x-start[0])*k/n,y,start[2]+(z-start[2])*k/n);
   if(!Number.isFinite(h)||Math.abs(y-h)>.32){ok=false;break;}y=h;
  }
  if(!ok||!sweepClear(d,[x,y,z]))continue;
  return [x,y,z];
 }
 throw Error('No native, full-sweep-clear '+(inside?'indoor':'approach')+' operating position within interaction reach');
}
export function buildWorldWalk(w,f,r,ext){
 const floors={},prepped=new Map(),held=[],routeTests=[];
 for(const [id,reg] of Object.entries(r.floors||{})){
  if(reg.enabled===false||reg.held||reg.status==='hold')continue;
  const area=f.floors[id];if(!area)throw Error('Unknown floor '+id);
  const {base,label,gr,grid}=area;const walkBlocks=reg.walkBlocks||r.walkBlocks?.[id];floors[id]={base,label,gr,grid,matrix:reg.matrix,...(walkBlocks?.length?{walkBlocks}:{})};
  prepped.set(id,prepareFloor(floors[id]));
 }
 const extData={...w,worldNav:{version:1,floors,portals:[]},doors:[]};
 const supplied=normalizeBanks(r.doors||[]);
 const seam=carryPhotographedSeam(floors,f.floors);
 if(seam&&!supplied.some(g=>[g.floor,g.fromFloor].sort().join(' ')===['1h-1f','lib-1f'].sort().join(' ')))supplied.push(seam);
 for(const d of supplied){
  try {
   const p=makePortal(d);
   if(!prepped.has(p.to)||p.from!==OUT&&!prepped.has(p.from))throw Error('No registered floor grid');
   const oh=p.from===OUT?sample(ext,vecState(p.outside,p.outsideRegion||'base')):prepped.get(p.from).sample(p.outside[0],p.outside[2]);
   const ih=prepped.get(p.to).sample(p.inside[0],p.inside[2]);
   if(!Number.isFinite(oh)||!Number.isFinite(ih))throw Error('Missing native '+(oh===null?'outside ':'')+(ih===null?'inside ':'')+'support');
   if(Math.abs(oh-p.heights[0])>.19||Math.abs(ih-p.heights[1])>.19)throw Error('Declared threshold vs native foot mismatch: '+[oh,ih]);
   p.heights=[oh,ih];p.outside=[p.outside[0],oh,p.outside[2]];p.inside=[p.inside[0],ih,p.inside[2]];
   if(Math.abs(oh-ih)>Math.min(.56,.36*(p.d1-p.d0)))throw Error('Native threshold incline exceeds cap');
   if(!d.fixedOpen){
    p.standOutside=standPoint(d,p,false,(x,y,z)=>p.from===OUT?ext.sample({x,y,z,r:p.outsideRegion||'base'},x,z):prepped.get(p.from).sample(x,z));
    p.standInside=standPoint(d,p,true,(x,y,z)=>prepped.get(p.to).sample(x,z));
    extData.doors.push(d);
   }
   extData.worldNav.portals.push(p);
   const checked=testDoor(p,extData,ext);routeTests.push(checked);
  } catch(e){
   extData.doors=extData.doors.filter(k=>k.id!==d.id);
   extData.worldNav.portals=extData.worldNav.portals.filter(k=>k.id!==d.id);
   held.push({id:d.id,reason:String(e.message)});
  }
 }
 return {data:extData,report:{registered:Object.keys(floors),operable:extData.doors.map(d=>d.id),held,routeTests}};
}
export async function loadNative(dir){
 const src=path.join(dir,'walk-navigation.js');
 const u=pathToFileURL(src).href;
 return (await import(u)).createReviewWalk;
}
export function readJson(p){const f=fs.readFileSync(p);return JSON.parse((f[0]===31&&f[1]===139?gunzipSync(f):f).toString());}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2),pos=args.filter(a=>!a.startsWith('--'));
 if(pos.length!==4)throw Error('Usage: build-world-walk.mjs BASE_WALK.bin FLOORS.bin REGISTRATIONS.json OUT.bin [--native-dir=...] [--out-report=...]');
 const [wp,fp,rp,op]=pos,flag=n=>args.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3);
 const nd=flag('native-dir')||path.resolve(wp,'../../../src/campus-exterior/ui');
 const make=await loadNative(nd),w=readJson(wp),{data,report}=buildWorldWalk(w,readJson(fp),readJson(rp),make(w));
 // Deterministic gzip; a denied individual bank is *not* an open hole in published walk data.
 fs.writeFileSync(op,gzipSync(JSON.stringify(data),{level:9}));
 if(flag('out-report'))fs.writeFileSync(flag('out-report'),JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
}
