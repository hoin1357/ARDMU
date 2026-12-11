// Verified doors in the *one* resident campus scene. The same world-space
// transform drives the visible leaf, its collision segment, and interaction.
import {Matrix4} from 'three';
const knownNames={'h8-street':'8호관 1층 도로 쪽 문','h8-field-entrance':'8호관 4층 운동장 쪽 문','hq1-south_registered_half':'1호관 1층 출입문','lib4-plaza-1_registered_half':'도서관 4층 광장 쪽 1번 문','lib4-plaza-2_registered_half':'도서관 4층 광장 쪽 2번 문'};
const v3=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const radius=.23, height=1.62, clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const ease=x=>x*x*(3-2*x);
function closest(x,z,a,b) {
 const dx=b[0]-a[0],dz=b[2]-a[2],s=dx*dx+dz*dz,
 t=s?clamp(((x-a[0])*dx+(z-a[2])*dz)/s,0,1):0;
 return [a[0]+dx*t,a[2]+dz*t];
}
const pt=(p,a,b)=>{const [x,z]=closest(p[0],p[2],a,b);return (x-p[0])**2+(z-p[2])**2;};
const cross=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
function segmentDistance(a,b,c,d){
 if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;
 return Math.min(pt(a,c,d),pt(b,c,d),pt(c,a,b),pt(d,a,b));
}
function pose(l,t){
 const e=ease(t),[x,y,z]=l.a;
 if(l.slide){const [u,v,w]=l.slide.map(n=>n*e);return [[x+u,y+v,z+w],[l.b[0]+u,l.b[1]+v,l.b[2]+w],l.top+v];}
 const c=Math.cos(e*l.angle),s=Math.sin(e*l.angle),dx=l.b[0]-x,dz=l.b[2]-z;
 return [l.a,[x+c*dx+s*dz,l.b[1],z-s*dx+c*dz],l.top];
}
function contact(l,p,q,t){
 const [a,b,top]=pose(l,t),low=Math.min(a[1],b[1]),r=radius+l.half;
 if(Math.min(p.y,q.y)+.04>=top||Math.max(p.y,q.y)+height<=low)return false;
 const f=[p.x,p.y,p.z],g=[q.x,q.y,q.z];
 if(Math.min(p.x,q.x)>Math.max(a[0],b[0])+r||Math.max(p.x,q.x)<Math.min(a[0],b[0])-r||Math.min(p.z,q.z)>Math.max(a[2],b[2])+r||Math.max(p.z,q.z)<Math.min(a[2],b[2])-r)return false;
 return segmentDistance(f,g,a,b)<=r*r+1e-9;
}
export function createDoorRig(rows=[],onMove=()=>{}){
 if(!Array.isArray(rows))throw Error('Invalid door manifest');
 const map=new Map(),pivots=new Set(),m1=new Matrix4(),m2=new Matrix4(),m3=new Matrix4();
 for(const spec of rows){
  if(typeof spec?.id!=='string'||!spec.id||map.has(spec.id)||!spec.leaves?.length)throw Error('Invalid door id/leaves');
  const leaves=spec.leaves.map(j=>{
   if(typeof j.node!=='string'||!j.node||pivots.has(j.node)||!v3(j.hinge)||!v3(j.end)||(!Number.isFinite(j.angle)&&!v3(j.slide))||!Number.isFinite(j.top)||j.top<=Math.max(j.hinge[1],j.end[1])||Math.hypot(j.end[0]-j.hinge[0],j.end[2]-j.hinge[2])<.2)throw Error('Invalid leaf for '+spec.id);
   const length=Math.hypot(j.end[0]-j.hinge[0],j.end[2]-j.hinge[2]);pivots.add(j.node);
   return {name:j.node,a:j.hinge,b:j.end,angle:j.angle||0,slide:j.slide||null,top:j.top,half:clamp((j.thickness??.07)/2,.015,.16),travel:j.slide?Math.hypot(...j.slide):length*Math.abs(j.angle)};
  });
  const center=[0,0,0];for(const l of leaves)for(let i=0;i<3;i++)center[i]+=(l.a[i]+l.b[i])/(2*leaves.length);
  const sweep=Math.max(...leaves.map(l=>Math.hypot(l.a[0]-center[0],l.a[2]-center[2])+Math.hypot(l.a[0]-l.b[0],l.a[2]-l.b[2])+(l.slide?Math.hypot(...l.slide):0)))+.5;
  map.set(spec.id,{sweep,id:spec.id,floor:spec.floor||spec.toFloor||null,label:spec.label||knownNames[spec.id]||'출입문',leaves,center,t:0,goal:0,explicit:spec.enabled!==false,enabled:false,travel:Math.max(...leaves.map(l=>l.travel))});
 }
 function bind(model){
  model.updateMatrixWorld(true);const found=new Map();
  model.traverse(o=>{if(pivots.has(o.name))found.set(o.name,found.has(o.name)?null:o);});
  for(const d of map.values()){
   for(const l of d.leaves){
    l.obj=found.get(l.name);
    if(l.obj?.parent){
     // Remain bit-for-bit in the authored closed pose initially. The matrix
     // expression works for rotated, non-uniformly scaled building parents.
     l.rest=l.obj.matrixWorld.clone();l.parentInv=l.obj.parent.matrixWorld.clone().invert();
     l.obj.matrixAutoUpdate=false;l.obj.userData.dmuMovingDoor=d.id;
    }
   }
   d.enabled=d.explicit&&d.leaves.every(l=>l.obj?.parent&&l.travel>.04);
   if(!d.enabled&&d.explicit)console.warn('Door remains physically closed (missing named moving leaf):',d.id);
  }
 }
 function matrix(l,t){
  const e=ease(t),[x,y,z]=l.a;
  if(l.slide)m1.makeTranslation(l.slide[0]*e,l.slide[1]*e,l.slide[2]*e);
  else m1.makeTranslation(x,y,z).multiply(m2.makeRotationY(e*l.angle)).multiply(m3.makeTranslation(-x,-y,-z));
  l.obj.matrix.copy(l.parentInv).multiply(m1).multiply(l.rest);
  l.obj.matrixWorldNeedsUpdate=true;l.obj.updateMatrixWorld(true);l.obj.userData.dmuDoorFraction=+t.toFixed(4);
 }
 function blocks(p,q){
  for(const d of map.values()){
   if(Math.min(p.x,q.x)>d.center[0]+d.sweep||Math.max(p.x,q.x)<d.center[0]-d.sweep||Math.min(p.z,q.z)>d.center[2]+d.sweep||Math.max(p.z,q.z)<d.center[2]-d.sweep)continue;
   for(const l of d.leaves)if(contact(l,p,q,d.t))return true;
  }
  return false;
 }
 function nearest(p,pitch=0){
  if(!p)return null;
  const sx=Math.sin(p.yaw)*Math.cos(pitch),sz=-Math.cos(p.yaw)*Math.cos(pitch),sy=Math.sin(pitch);
  let best=null,rank=Infinity;
  for(const d of map.values()){
   if(!d.enabled||Math.abs(p.y-d.center[1])>1.04)continue;
   // Check both the doorway and the moving leaf's handle; a double-width
   // opening can still be operated from the edge that the walker faces.
   for(const l of d.leaves){
    for(const [a,b] of [[l.a,l.b],pose(l,d.t)]){
     const x=a[0]*.22+b[0]*.78-p.x,z=a[2]*.22+b[2]*.78-p.z,y=a[1]+1.15-(p.y+1.64);
     const dist=Math.hypot(x,z),len=Math.hypot(x,y,z);if(dist>2.65||!len)continue;
     const dot=(x*sx+z*sz+y*sy)/len;
     if(dot<(dist<.8?.24:.5))continue;
     const score=dist+.62*(1-dot);if(score<rank){rank=score;best=d;}
    }
   }
  }
  return best;
 }
 function toggle(d){if(!d?.enabled)return false;d.goal=1-d.goal;return true;}
 function tick(dt,p){
  let changed=false,obstructed=null;const moved=[];
  for(const d of map.values()){
   if(d.t===d.goal)continue;
   const next=clamp(d.t+Math.sign(d.goal-d.t)*Math.max(0,Math.min(dt,.10))/.54,0,1);
   const n=Math.max(1,Math.ceil(Math.abs(ease(next)-ease(d.t))*d.travel/.055)),from=d.t;
   for(let i=1;i<=n;i++){
    const t=from+(next-from)*i/n;
    if(p&&d.leaves.some(l=>contact(l,p,p,t))){
     // Never sweep the door through the user's capsule in either direction.
     d.goal=1-d.goal;obstructed=d.id;break;
    }
    d.t=t;
   }
   if(Math.abs(d.t-d.goal)<1e-7)d.t=d.goal;
   if(d.t!==from){for(const l of d.leaves){matrix(l,d.t);moved.push(l.obj);}changed=true;}
  }
  if(changed)onMove(moved);
  return {changed,obstructed,active:[...map.values()].some(d=>d.t!==d.goal)};
 }
 function list(){return [...map.values()];}
 return {list,bind,nearest,toggle,tick,blocks,active:()=>list().some(d=>d.t!==d.goal)};
}
