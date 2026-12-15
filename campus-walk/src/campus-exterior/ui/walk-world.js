import {createH67ApronV41} from './h67-apron-v41.mjs';
import reviewFloorSpawns from './review-floor-spawns-v41.mjs';
// Runtime for a single registered campus world. No loaders, requests, scene changes or teleports.
// Floor export grids already include the original radius-.26 furniture/wall mask.
const EPS=1e-6, OUT='outside', disk=.22, finite=Number.isFinite;
const p3=p=>Array.isArray(p)&&p.length===3&&p.every(finite);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const layer=r=>typeof r==='string'&&r.startsWith('floor:')?r.slice(6):OUT;
const region=f=>f===OUT?'base':'floor:'+f;
const nearY=(a,b,lim=.39)=>finite(a)&&finite(b)&&Math.abs(a-b)<=lim;
export function prepareFloor(info){
 const m=info.matrix, g=info.gr;
 if(!Array.isArray(m)||m.length!==16||!m.every(finite)||!Array.isArray(g)||g.length!==5||!g.every(finite)||!Number.isInteger(g[2])||!Number.isInteger(g[3])||g[2]<=0||g[3]<=0||g[4]<=0||
    [1,3,4,6,7,9,11].some(i=>Math.abs(m[i])>1e-6)||Math.abs(m[15]-1)>EPS||m[5]<=0)throw Error('Invalid Y-up ground registration');
 const det=m[0]*m[10]-m[8]*m[2];if(Math.abs(det)<1e-5)throw Error('Singular floor registration');
 const blocks=info.walkBlocks||[];
 if(!Array.isArray(blocks)||blocks.some(b=>!b.id||!Array.isArray(b.bounds)||b.bounds.length!==4||!b.bounds.every(finite)||
   b.bounds[0]>=b.bounds[2]||b.bounds[1]>=b.bounds[3]||!finite(b.low)||!finite(b.high)||b.low>b.high||b.radius!==undefined&&(!finite(b.radius)||b.radius<0||b.radius>1)))throw Error('Invalid authored floor blocker');
 const obstructed=(x,y,z)=>blocks.some(b=>{
  if(y<b.low||y>b.high)return false;
  const [minX,minZ,maxX,maxZ]=b.bounds;
  if(!b.radius)return x>minX&&x<maxX&&z>=minZ&&z<=maxZ;
  const dx=x-clamp(x,minX,maxX),dz=z-clamp(z,minZ,maxZ);return dx*dx+dz*dz<=b.radius*b.radius;
 });
 const a=atob(info.grid);if(a.length!==g[2]*g[3]*2)throw Error('Invalid floor grid size');
 const heights=new Uint16Array(g[2]*g[3]);
 for(let j=0;j<heights.length;j++)heights[j]=a.charCodeAt(2*j)|(a.charCodeAt(2*j+1)<<8);
 const project=(x,y,z)=>[m[0]*x+m[8]*z+m[12],m[5]*y+m[13],m[2]*x+m[10]*z+m[14]];
 function sample(x,z){
  const X=x-m[12],Z=z-m[14],u=(m[10]*X-m[8]*Z)/det,v=(-m[2]*X+m[0]*Z)/det;
  const i=Math.round((u-g[0])/g[4]),j=Math.round((v-g[1])/g[4]);
  if(i<0||j<0||i>=g[2]||j>=g[3])return null;
  const h=heights[j*g[2]+i];if(h===65535)return null;const y=m[5]*(info.base+h/100-25)+m[13];return obstructed(x,y,z)?null:y;
 }
 return {sample,project,obstructed};
}
const idname=k=>typeof k==='string'&&k.length>0;
export function normalizeBanks(rows){
 const banks=new Map(), nodes=new Set();
 for(const row of rows||[]){
  if(row?.enabled===false||row?.held||row?.status==='hold')continue;
  const nested=Array.isArray(row.leaves),id=(nested?row.id:row.bank)||row.id;
  if(!idname(id))throw Error('Door bank missing id');
  const {leaves, ...meta}=row;
  let d=banks.get(id);
  if(!d){
   const {hinge,end,angle,top,slide,node,originNode,bank,...bankMeta}=meta;
   d={...bankMeta,id,leaves:[]};banks.set(id,d);
  }
  for (const l of nested?leaves:[row]){
   if(!idname(l.node)||nodes.has(l.node)||!p3(l.hinge)||!p3(l.end)||!finite(l.top)||(!finite(l.angle)&&!p3(l.slide)))
    throw Error(id+': Missing or duplicate physical leaf');
   nodes.add(l.node);
   const leaf={};
   for(const k of ['id','node','hinge','end','angle','top','slide','thickness','originNode','nativeKey','nativeLeaf','nativeSide','nativeNodes','floorLeafNodes','sourceFloor','cutAssets','cutByAsset','cutDepth'])if(l[k]!==undefined)leaf[k]=l[k];
   d.leaves.push(leaf);
  }
 }
 return [...banks.values()];
}
// Amplitude/height gates deliberately prevent turning a long walk, stairs or a void into a portal.
export function makePortal(bank){
 const to=bank.floor||bank.toFloor||bank.insideFloor,from=bank.fromFloor||bank.outsideFloor||(bank.interiorOnly?to:OUT);
 if(!idname(to))throw Error('Missing target floor');
 const o=bank.outside,i=bank.inside;if(!p3(o)||!p3(i))throw Error('Outside and inside ground endpoints required');
 const points=bank.jambs||bank.leaves?.flatMap(l=>[l.hinge,l.end]);
 if(!Array.isArray(points)||points.length<2||!points.every(p3))throw Error('Physical jambs required');
 let w=0,A,B;
 for(const a of points)for(const b of points){const l=Math.hypot(a[0]-b[0],a[2]-b[2]);if(l>w){w=l;A=a;B=b;}}
 if(w<.77||w>7||Math.abs(A[1]-B[1])>.15)throw Error('Door jamb width/feet out of bounds');
 const x=(A[0]+B[0])/2,z=(A[2]+B[2])/2,tx=(B[0]-A[0])/w,tz=(B[2]-A[2])/w;
 let nx=-tz,nz=tx; if((i[0]-o[0])*nx+(i[2]-o[2])*nz<0){nx=-nx;nz=-nz;}
 const depth=p=>(p[0]-x)*nx+(p[2]-z)*nz;const lat=p=>(p[0]-x)*tx+(p[2]-z)*tz;
 const d0=depth(o),d1=depth(i),half=w/2-disk-.018;
 if(points.some(p=>Math.abs(depth(p))>.075)||d0>-.12||d1<.12||Math.max(-d0,d1)>2.45||d1-d0>3.5||
    Math.max(Math.abs(lat(o)),Math.abs(lat(i)))>half||Math.abs(i[1]-o[1])>Math.min(.55,.36*(d1-d0)))throw Error('Threshold endpoints not a short, walkable midspan crossing');
 return {id:bank.id,from,to,x,z,tx,tz,nx,nz,half,d0,d1,heights:[o[1],i[1]],outside:o,inside:i,
  fixedOpen:!!bank.fixedOpen, ...(bank.outsideRegion?{outsideRegion:bank.outsideRegion}:{})};
}
const vDepth=(p,x,z)=>(x-p.x)*p.nx+(z-p.z)*p.nz;
const vLat=(p,x,z)=>(x-p.x)*p.tx+(z-p.z)*p.tz;
const heightAt=(p,d)=>Number.isFinite(p.reviewRiserAt)?p.heights[d<p.reviewRiserAt?0:1]:p.heights[0]+(p.heights[1]-p.heights[0])*clamp((d-p.d0)/(p.d1-p.d0),0,1);
function sqDistPt(a,b,c){
 const dx=b[0]-a[0],dz=b[1]-a[1],s=dx*dx+dz*dz,t=s?clamp(((c[0]-a[0])*dx+(c[1]-a[1])*dz)/s,0,1):0;
 return (c[0]-a[0]-t*dx)**2+(c[1]-a[1]-t*dz)**2;
}
function closedLeafAt(from,to,d){
 if(d.fixedOpen)return false; 
 return d.leaves.some(l=>{
  if(Math.min(from.y,to.y)>=l.top||Math.max(from.y,to.y)+1.55<=Math.min(l.hinge[1],l.end[1]))return false;
  const a=[l.hinge[0],l.hinge[2]],b=[l.end[0],l.end[2]],c=[from.x,from.z],e=[to.x,to.z];
  if(Math.min(sqDistPt(a,b,c),sqDistPt(a,b,e),sqDistPt(c,e,a),sqDistPt(c,e,b))<(.235)**2)return true;
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  return cross(a,b,c)*cross(a,b,e)<0&&cross(c,e,a)*cross(c,e,b)<0;
 });
}
export function extendWorldWalk(exterior,data,opts={}){
 const spec=data.worldNav;if(!spec||spec.version!==1)return exterior;
 const floors=new Map(Object.entries(spec.floors||{}).map(([id,f])=>[id,prepareFloor(f)]));
 const banks=normalizeBanks(data.doors||[]),byBank=new Map(banks.map(b=>[b.id,b]));
 const portals=(spec.portals||[]).filter(p=>floors.has(p.to)&&(p.from===OUT||floors.has(p.from))&&(p.fixedOpen||byBank.has(p.id)));
 // Keep the original order for overlapping thresholds. Each 10 cm sweep
 // only needs the portals touching its current layer.
 const entrances=new Map([[OUT,[]]]);
 for(const id of floors.keys())entrances.set(id,[]);
 for(const p of portals){
  entrances.get(p.from).push(p);
  if(p.to!==p.from)entrances.get(p.to).push(p);
 }
 const starts={...exterior.starts}, extra=new Map();
 const h67=createH67ApronV41(exterior,data);
 if(h67?.start){starts[h67.startKey]={name:h67.name,r:'base'};extra.set(h67.startKey,h67.start);}
 const baseH=(side,r,y,x,z)=>side===OUT?exterior.sample({r:r||'base',y},x,z):floors.get(side)?.sample(x,z)??null;
 for(const p of portals){
  if(p.from!==OUT)continue;
  const d=byBank.get(p.id);let [x,y,z]=p.standOutside||p.outside; const key='entry-'+p.id, r=p.outsideRegion||'base';
  // Leave space to see both jambs and clear the swinging leaves. Stop at
  // a step or obstruction rather than placing a visitor across a gap.
  for(let steps=0;steps<21&&vDepth(p,x,z)>-2.04;steps++){
   const ax=x-p.nx*.1,az=z-p.nz*.1,h=baseH(OUT,r,y,ax,az);
   if(!nearY(h,y,.07)||!nearY(h,p.heights[0],.12))break;
   x=ax;z=az;y=h;
  }
  const f=baseH(OUT,r,y,x,z);
  if(!nearY(f,y,.22))continue;
  starts[key]={name:(d?.label||spec.floors[p.to].label||p.id)+' · 문 밖',r};
  // The separate structure preview retains an offset right-hand approach.
  const target=p.id==='hq1-link-2'?p.inside:[p.x,0,p.z];
  extra.set(key,{x,y:f,z,yaw:Math.atan2(target[0]-x,z-target[2]),pitch:0,r,key});
 }
 for(const [id,level,key,name,x,z,yaw,pitch=0] of [
   ...(spec.washrooms||[]),
   ...(spec.auditorium||[]),
   ['1h-1f',.03,'review-hq-atrium','1호관 1층 · 함께 확인한 홀',43.99,-12.55,Math.atan2(2.88,3.065),.40],
   ['1h-1f',.03,'review-hq-doors','1호관 1층 · 도서관과 정문',44.21,-16.66,-2.33,-.07],
   ['1h-1f',.03,'review-hq-lounge','1호관 1층 · 검정 의자 라운지',61.83,-22.05,2.69194102,.06],
   ['1h-4f',13.5151,'review-hq-service','1호관 4층 · 학생서비스센터',54.5,-22.7,Math.PI],
   ['lib-4f',13.03754,'review-lib4-desk','도서관 4층 · 1호관 쪽 데스크',35.4,-14.4,0,-.36],
   ['lib-1f',.03,'review-lib-study','도서관 1층 · D-Study 입구',24.12,-14.46,-Math.PI/2,-.12],
   ['lib-1f',.03,'review-lib-pr','도서관 1층 · 학생홍보센터',34.21,-8.91,2.2,-.09],
   ['lib-1f',.03,'review-lib-gate','도서관 1층 · 출입 게이트',34.52,-13.26,Math.PI/2,-.31],
   ['lib-1f',.03,'review-lib-awards','도서관 1층 · 동그래 옆 진열장',36.55,-17.82,Math.PI/2,-.29],
   ['lib-1f',.03,'review-lib-wc','도서관 1층 · D-Study 화장실 입구',17.58,-14.38,-1.05,-.12],
   ['1h-4f',13.5151,'review-lib4-link','1호관 4층 · 도서관 연결문',39.10,-18.59,-Math.PI/2,-.06],
   ['3h-1f',13,'review-h3-west','3호관 1층 · 4호관 쪽 복도 끝',-37.55,-77.28,-Math.PI/2,-.05],
   ['3h-1f',13,'review-h3-east','3호관 1층 · 2호관 쪽 복도 끝',53.22,-77.28,Math.PI/2,-.05],
   ['4h-6f',30.45,'review-club-glass','4호관 6층 · CCC 동아리방 앞',-57.59,-52.02,Math.PI/2,-.075],
   ['6h-1f',12.73,'review-h6-glass','6호관 1층 · 복도 유리문',-117.556,-116.456,3.135,-.18],
   ['inside8f1',-.75,'review-h8-lobby','8호관 1층 · 기존 로비부터 보기',-103.909,-43.559,.2269,.04],
   ['inside8f1',-.75,'review-h8-cu','8호관 1층 · CU 앞 기둥',-102.890,-43.528,-1.606,-.052],
   ['inside8f1',-.75,'review-h8-street-lift','8호관 1층 · 서브웨이 맞은편',-97.367,-40.734,3.36,-.13],
   ['inside8f1',1.24,'review-h8-subway-stair','8호관 1층 · 서브웨이 맞은편 계단',-91.856,-39.40,-1.344,-.15],
   ['inside8f1',-.75,'review-h8-wc','8호관 1층 · 서브웨이 맞은편 화장실',-98.855,-37.178,2.38,-.176],
   ['inside8f1',-.75,'review-h8-stair','8호관 1층 · 강당 앞 큰 계단',-96.118,-65.303,-1.237,-.025],
   ['inside8f1',-.75,'review-h8-history','8호관 1층 · 개교 60주년 연혁판',-98.343,-64.821,2.338,-.048],
   ['inside8f1',-.75,'review-h8-hall-lift','8호관 1층 · 강당 쪽 승강기',-99.519,-74.309,.24,-.12],
   ['inside8f1',-.75,'review-h8-corner','8호관 1층 · 큰 계단 뒤 유리벽',-103.491,-71.377,-1.02,-.1],
   ['inside8f1',-.75,'review-h8-passage','8호관 1층 · 강당 옆 복도',-103.113,-75.457,-1.34,-.095]
 ]){
  const y=floors.get(id)?.sample(x,z),r=region(id);
  if(!nearY(y,level,.16))continue;
  starts[key]={name,r};
  extra.set(key,{x,y,z,yaw,pitch,r,key});
 }
 for(const [id,{lobby}] of Object.entries(spec.floors)){
  if(!lobby)continue;
  const {label,nx,nz}=lobby,key='floor-review-'+id,r=region(id);
  const x=lobby.x+nx*1.8,z=lobby.z+nz*1.8,y=floors.get(id).sample(x,z);
  if(!finite(y))continue;
  starts[key]={name:label+' (추정)',r};
  extra.set(key,{x,y,z,yaw:Math.atan2(-nx,nz),pitch:0,r,key});
 }
 // Original co-edited floor preview spawns, not physical elevator/stair links.
 for(const [id,review] of Object.entries(reviewFloorSpawns)){
  const f=floors.get(id);if(!f)continue;const [lx,ly,lz,yaw]=review.spawn;
  const [x0,y0,z0]=f.project(lx,ly,lz);const [ax,,az]=f.project(lx+Math.sin(yaw),ly,lz-Math.cos(yaw));
  const offsets=[[0,0],[.24,0],[-.24,0],[0,.24],[0,-.24],[.24,.24],[-.24,.24],[.24,-.24],[-.24,-.24],[.48,0],[-.48,0],[0,.48],[0,-.48]];
  for(const [dx,dz] of offsets){const x=x0+dx,z=z0+dz,y=f.sample(x,z);if(!nearY(y,y0,.30))continue;
   const key='floor-review-'+id,r='floor:'+id,p={x,y,z,yaw:Math.atan2(ax-x0,z0-az),pitch:0,r,key};
   if(opts.leafBlocked?.(p,p))continue;
   starts[key]={name:review.label+' · 층별 검토'+(review.limited?' (일부)':''),r};
   extra.set(key,p);break;
  }
 }
 function spawn(key){const e=extra.get(key);return e?{...e}:exterior.spawn(key);}
 const deny=typeof opts.leafBlocked==='function'?opts.leafBlocked:(a,b)=>banks.some(d=>closedLeafAt(a,b,d));
 // Keep every threshold that can touch the next few metres of a camera
 // sweep. The exact jamb, door and height tests still run for each step.
 let lastLayer,localX,localZ;
 const local=[];
 function nearbyEntrances(active,x,z){
  if(active===lastLayer&&Math.abs(x-localX)<4&&Math.abs(z-localZ)<4)return local;
  lastLayer=active;localX=x;localZ=z;local.length=0;
  for(const p of entrances.get(active)||[]){
   // Four metres of reuse, plus a full 10 cm step and the jamb margin.
   const reach=4.11+p.half+disk*2+.035+Math.max(Math.abs(p.d0),Math.abs(p.d1));
   if(Math.abs(x-p.x)<=reach&&Math.abs(z-p.z)<=reach)local.push(p);
  }
  return local;
 }
 function probe(s,x,z){
  const active=layer(s.r),dX=x-s.x,dZ=z-s.z;
  if(!Number.isFinite(s.x+s.y+s.z+x+z))return null;
  const nearby=nearbyEntrances(active,x,z);
  for(const p of nearby){
   const d=vDepth(p,x,z),sd=vDepth(p,s.x,s.z);
   if(d<p.d0-EPS||d>p.d1+EPS||Math.abs(vLat(p,x,z))>p.half+EPS)continue;
   const y=heightAt(p,d);if(!nearY(y,s.y,.39))continue;
   const isFrom=active===p.from;
   // Only enter from the corresponding side. If the two registered grids overlap
   // within a glazed vestibule, matching X/Z is never a licence to change layers.
   if(p.from!==p.to&&((isFrom&&sd>EPS)||(!isFrom&&sd<-EPS)))continue;
   if(isFrom&&p.from===OUT&&s.r!==(p.outsideRegion||'base'))continue;
   if((sd<=0&&d>0||sd>=0&&d<0)&&Math.abs(d-sd)>EPS){
    const t=clamp(-sd/(d-sd),0,1);
    if(Math.abs(vLat(p,s.x+t*dX,s.z+t*dZ))>p.half+EPS)return null;
   }
   const next=d>EPS?p.to:d<-EPS?p.from:active;
   let r=next===OUT?(p.outsideRegion||'base'):region(next);
   if(floors.get(active)?.obstructed(x,y,z)||floors.get(next)?.obstructed(x,y,z))return null;
   const q={...s,x,z,y,r,portal:p.id};
   if(deny(s,q))return null;return q;
  }
  // A player alongside the opening must have a real, walkable sample; the
  // swept capsule may not sidestep beyond a jamb and then cross the facade.
  for (const p of nearby){
   const a=vDepth(p,s.x,s.z),b=vDepth(p,x,z);
   if((a>0&&b>0)||(a<0&&b<0)||Math.abs(a-b)<EPS)continue;
   const t=clamp(-a/(b-a),0,1),lat=Math.abs(vLat(p,s.x+t*dX,s.z+t*dZ));
   if(lat>p.half+EPS&&lat<p.half+disk*2+.035&&nearY(s.y,heightAt(p,0),.41))return null;
  }
  if(active===OUT&&h67){const q=h67.transfer(s,x,z);if(q)return deny(s,q)?null:q;}
  const y=(active===OUT?exterior.sample(s,x,z):floors.get(active)?.sample(x,z))??null;
  if(!nearY(y,s.y,.40))return null;
  if(active!==OUT&&Math.abs(dX)>EPS&&Math.abs(dZ)>EPS){
   const f=floors.get(active);
   if(!nearY(f.sample(x,s.z),s.y,.40)&&!nearY(f.sample(s.x,z),s.y,.40))return null;
  }
  const q={...s,x,y,z};if(q.portal)delete q.portal;
  if(deny(s,q))return null;
  return q;
 }
 function sweep(s,a,b,len){
  if(len<1e-5)return false;
  let q=s;const n=Math.ceil(len/.10);
  for(let i=1;i<=n;i++){
   q=probe(q,s.x+a*i/n,s.z+b*i/n);
   if(!q)return false;
  }
  if(!q.portal&&s.portal)delete s.portal;
  Object.assign(s,q);return true;
 }
 function advance(s,dx,dz,slide=true){
  const len=Math.hypot(dx,dz);
  if(!finite(len)||len>3)return false;
  if(sweep(s,dx,dz,len))return true;
  return slide&&!!dx&&!!dz&&(sweep(s,dx,0,Math.abs(dx))||sweep(s,0,dz,Math.abs(dz)));
 }
 const sample=(s,x,z,spawnArg=false)=>{
  if(!finite(s.x)||!finite(s.z))return baseH(layer(s.r),s.r,s.y,x,z);
  if(spawnArg)return baseH(layer(s.r),s.r,s.y,x,z);
  return probe(s,x,z)?.y??null;
 };
 return {starts,spawn,advance,sample,near:exterior.near,portals,floors};
}
