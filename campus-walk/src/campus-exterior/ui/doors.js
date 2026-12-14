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
function prepareSwing(d,p,away){
 // Choose a direction only at the closed pose. Keep it for both animation
 // and collision until the pair closes again, including mid-swing reversals.
 for(const l of d.leaves)l.angle=l.restAngle;
 if(!p||d.leaves.some(l=>l.slide))return;
 if(away){
  // During a chase the walker can reach the jamb mid-swing. Push the
  // pair away from the approach side even when called from a distance.
  const l=d.leaves[0],b=pose(l,.5)[1];
  const side=(x,z)=>(x-l.a[0])*(l.b[2]-l.a[2])-(z-l.a[2])*(l.b[0]-l.a[0]);
  if(side(b[0],b[2])*side(p.x,p.z)>0)
   for(const leaf of d.leaves)leaf.angle=-leaf.angle;
  return;
 }
 const steps=Math.ceil(d.travel/.055);
 for(let i=1;i<=steps;i++){
  if(!d.leaves.some(l=>contact(l,p,p,i/steps)))continue;
  for(const l of d.leaves)l.angle=-l.restAngle;
  break;
 }
}
export function createDoorRig(rows=[],onMove=()=>{},onOpen){
 if(!Array.isArray(rows))throw Error('Invalid door manifest');
 const map=new Map(),pivots=new Set(),m1=new Matrix4(),m2=new Matrix4(),m3=new Matrix4();
 for(const spec of rows){
  if(typeof spec?.id!=='string'||!spec.id||map.has(spec.id)||!spec.leaves?.length)throw Error('Invalid door id/leaves');
  const leaves=spec.leaves.map(j=>{
   if(typeof j.node!=='string'||!j.node||pivots.has(j.node)||!v3(j.hinge)||!v3(j.end)||(!Number.isFinite(j.angle)&&!v3(j.slide))||!Number.isFinite(j.top)||j.top<=Math.max(j.hinge[1],j.end[1])||Math.hypot(j.end[0]-j.hinge[0],j.end[2]-j.hinge[2])<.2)throw Error('Invalid leaf for '+spec.id);
   const length=Math.hypot(j.end[0]-j.hinge[0],j.end[2]-j.hinge[2]);pivots.add(j.node);
   return {name:j.node,a:j.hinge,b:j.end,angle:j.angle||0,restAngle:j.angle||0,slide:j.slide||null,top:j.top,half:clamp((j.thickness??.07)/2,.015,.16),travel:j.slide?Math.hypot(...j.slide):length*Math.abs(j.angle)};
  });
  const center=[0,0,0];for(const l of leaves)for(let i=0;i<3;i++)center[i]+=(l.a[i]+l.b[i])/(2*leaves.length);
  const sweep=Math.max(...leaves.map(l=>Math.hypot(l.a[0]-center[0],l.a[2]-center[2])+Math.hypot(l.a[0]-l.b[0],l.a[2]-l.b[2])+(l.slide?Math.hypot(...l.slide):0)))+.5;
  map.set(spec.id,{sweep,id:spec.id,floor:spec.floor||spec.toFloor||null,label:spec.label||knownNames[spec.id]||'출입문',leaves,center,t:0,goal:0,targetOpening:spec.targetOpening,explicit:spec.enabled!==false,enabled:false,travel:Math.max(...leaves.map(l=>l.travel))});
 }
 // Adjacent pairs at the Hall 6 court share a post. Leave a small angle
 // between the two middle panels when both swing to the same side.
 const all=[...map.values()],panels=all.flatMap(d=>d.leaves);
 // One cell covers most capsule sweeps. Index the full swing, not just the
 // closed panel. Longer checks and boundary crossings use the full list.
 const cells=new Map(),cell=6;
 for(const d of all){
  const [x,,z]=d.center,r=d.sweep;
  for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++)
   for(let j=Math.floor((z-r)/cell);j<=Math.floor((z+r)/cell);j++){
    const key=i*65536+j;
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(d);
   }
 }
 for(const l of panels){
  if(panels.some(r=>r!==l&&Math.hypot(r.a[0]-l.a[0],r.a[1]-l.a[1],r.a[2]-l.a[2])<.08)){
   l.angle=l.restAngle=clamp(l.angle,-80*Math.PI/180,80*Math.PI/180);
  }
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
  const i=Math.floor(p.x/cell),j=Math.floor(p.z/cell);
  const nearby=i===Math.floor(q.x/cell)&&j===Math.floor(q.z/cell)?cells.get(i*65536+j):all;
  if(!nearby)return false;
  const x0=Math.min(p.x,q.x),x1=Math.max(p.x,q.x),z0=Math.min(p.z,q.z),z1=Math.max(p.z,q.z);
  for(const d of nearby){
   if(x0>d.center[0]+d.sweep||x1<d.center[0]-d.sweep||z0>d.center[2]+d.sweep||z1<d.center[2]-d.sweep)continue;
   for(const l of d.leaves)if(contact(l,p,q,d.t))return true;
  }
  return false;
 }
 function nearest(p,pitch=0,blockedLine){
  if(!p)return null;
  const sx=Math.sin(p.yaw),sz=-Math.cos(p.yaw),eye={x:p.x,y:p.y+1.57,z:p.z};
  let best=null,rank=Infinity;
  for(const d of map.values()){
   if(!d.enabled||Math.abs(p.y-d.center[1])>1.04||Math.hypot(d.center[0]-p.x,d.center[2]-p.z)>d.sweep+2.65)continue;
   // Near the jamb, measure reach to the panel. At arm's length the
   // handle is often below the camera or outside the field of view.
   for(const l of d.leaves){
    for(const [a,b] of d.t&&!d.targetOpening?[[l.a,l.b],pose(l,d.t)]:[[l.a,l.b]]){
     const [x,z]=closest(p.x,p.z,a,b),dist=Math.hypot(x-p.x,z-p.z);
     const dx=a[0]*.22+b[0]*.78-p.x,dz=a[2]*.22+b[2]*.78-p.z,reach=Math.hypot(dx,dz);
     const dot=(dx*sx+dz*sz)/Math.max(.01,reach);
     if(reach>2.65||dist>1.1&&dot<.35)continue;
     // In a vestibule prefer the pair ahead to the one just passed.
     const behind=(x-p.x)*sx+(z-p.z)*sz<-.35*dist?2.65:0;
     const score=.55*dist+.45*reach+.06*dist*(1-dot)*Math.cos(pitch)+behind;
     if(score>=rank)continue;
     if(blockedLine){
      const t=Math.max(0,1-.08/Math.max(reach,.01));
      if(blockedLine(eye,{x:p.x+dx*t,y:eye.y+(a[1]+1.15-eye.y)*t,z:p.z+dz*t}))continue;
     }
     rank=score;best=d;
    }
   }
  }
  return best;
 }
 function toggle(d){if(!d?.enabled)return false;d.goal=1-d.goal;return true;}
 function tick(dt,p,runningGame=false){
  let changed=false,obstructed=null;const moved=[];
  for(const d of map.values()){
   if(d.t===d.goal)continue;
   if(d.t===0)prepareSwing(d,p,runningGame);
   const next=clamp(d.t+Math.sign(d.goal-d.t)*Math.max(0,Math.min(dt,.10))/(runningGame?.4:.54),0,1);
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
   if(!runningGame&&p&&from===0&&d.t>0)onOpen?.(d);
   if(d.t!==from){for(const l of d.leaves){matrix(l,d.t);moved.push(l.obj);}changed=true;}
  }
  if(changed)onMove(moved);
  return {changed,obstructed,active:all.some(d=>d.t!==d.goal)};
 }
 function list(){return [...map.values()];}
 function restore(snapshot){
  for(const d of map.values()){
   if(!d.enabled)continue;
   const old=snapshot?.get(d.id);
   d.goal=old?.goal??0;
   d.t=old?.t??0;
   d.leaves.forEach((l,i)=>{l.angle=old?.angles[i]??l.restAngle;matrix(l,d.t);});
  }
  onMove([]);
 }
 function snapshot(){return new Map(list().map(d=>[d.id,{t:d.t,goal:d.goal,angles:d.leaves.map(l=>l.angle)}]));}
 return {list,bind,nearest,toggle,tick,blocks,restore,snapshot,active:()=>all.some(d=>d.t!==d.goal)};
}
