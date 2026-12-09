const EPS = 1e-6;
const rad=Math.PI/180;
const inBounds=(b,x,y)=>x>=b[0]-EPS && y>=b[1]-EPS && x<=b[2]+EPS && y<=b[3]+EPS;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));

export function boundsOf(poly) {
  return poly.reduce(([l,b,r,t],[x,y])=>[Math.min(l,x),Math.min(b,y),Math.max(r,x),Math.max(t,y)],[Infinity,Infinity,-Infinity,-Infinity]);
}
export function withinPoly(pts,x,y) {
  let inside=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [ax,ay]=pts[j], [bx,by]=pts[i], dx=bx-ax,dy=by-ay;
    if(Math.abs(dx*(y-ay)-dy*(x-ax))<EPS && x>=Math.min(ax,bx)-EPS && x<=Math.max(ax,bx)+EPS &&
       y>=Math.min(ay,by)-EPS && y<=Math.max(ay,by)+EPS) return true;
    if((ay>y)!==(by>y) && x<ax+dx*(y-ay)/dy) inside=!inside;
  }
  return inside;
}

// A sparse index avoids searching every chair and shelf eight times per step.
function grid(records) {
  const cells=new Map(), scale=4, hash=(x,y)=>(x+2048)*8192+y+2048, empty=[];
  for(const obj of records){
    const [l,b,r,t]=obj.bounds;
    for(let i=Math.floor((l-.8)/scale);i<=Math.floor((r+.8)/scale);i++)
      for(let j=Math.floor((b-.8)/scale);j<=Math.floor((t+.8)/scale);j++){
        const key=hash(i,j); if(!cells.has(key)) cells.set(key,[]);cells.get(key).push(obj);
      }
  }
  return (x,y)=>cells.get(hash(Math.floor(x/scale),Math.floor(y/scale)))||empty;
}

export function makePlanNav(plan,drawing,obstacles,voids,ceilings=[]) {
  const {origin,angle,treads}=plan, base=origin[2], cs=Math.cos(angle),sn=Math.sin(angle);
  const floorGrid=grid(drawing.walkPolygons.map(points=>({points,bounds:boundsOf(points)})));
  const solidGrid=grid(obstacles), treadGrid=grid(treads.map(t=>({bounds:t,top:t[4]})));
  const ceilingGrid=grid(ceilings);
  const voidGrid=grid(voids.map(q=>({bounds:[q.x,q.y,q.x+q.w,q.y+q.h]})));
  const libStairs=drawing.id==='lib-4f'?drawing.stairs:null;
  const stacked=libStairs && [libStairs[1].x,libStairs[1].y,
    libStairs[2].x+libStairs[2].w,libStairs[1].y+libStairs[1].h];
  const footSamples=[[1,0],[0,1],[-1,0],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]];
  function local(x,z){
    const dx=x-origin[0],dy=-z-origin[1];
    return [cs*dx+sn*dy,-sn*dx+cs*dy];
  }
  function world(u,v,h=0,heading=0) {
    return {x:origin[0]+cs*u-sn*v,y:base+h,z:-origin[1]-sn*u-cs*v,
      yaw:Math.PI/2-angle-heading*rad,area:plan.id};
  }
  function supported(u,v) {
    if(treadGrid(u,v).some(t=>inBounds(t.bounds,u,v))) return true;
    if(voidGrid(u,v).some(t=>inBounds(t.bounds,u,v))) return false;
    return floorGrid(u,v).some(t=>inBounds(t.bounds,u,v)&&withinPoly(t.points,u,v));
  }
  function floor(u,v,highest=Infinity) {
    let h=-Infinity, lowest=Infinity;
    for(const t of treadGrid(u,v)) if(inBounds(t.bounds,u,v)){
      if(t.top<=highest)h=Math.max(h,t.top);
      else lowest=Math.min(lowest,t.top);
    }
    if(h===-Infinity&&lowest<Infinity)return lowest;
    return h===-Infinity?(supported(u,v)?0:null):h;
  }
  function solid(u,v,lo,hi,r) {
    for(const q of solidGrid(u,v)) {
      if(lo>=q.top-.006 || hi<=q.bottom+.006) continue;
      const dx=u-q.x,dy=v-q.y;
      const a=Math.abs(dx*q.cs+dy*q.sn)-q.hw,b=Math.abs(-dx*q.sn+dy*q.cs)-q.hd;
      if(a<=0 && b<=0 || Math.max(0,a)**2+Math.max(0,b)**2<r*r) return true;
    }
    return false;
  }
  function hits(u,v,lo,hi,r){
    return !supported(u,v) || solid(u,v,lo,hi,r) || footSamples.some(([dx,dy])=>!supported(u+dx*r,v+dy*r));
  }
  function position(at) {
    const [u,v]=at;
    const cap=stacked && inBounds(stacked,u,v) ? .30 : Infinity;
    return world(u,v,floor(u,v,cap)??0,at[2]??0);
  }
  function headroom(u,v){
    let top=Infinity;
    for(const q of ceilingGrid(u,v))if(inBounds(q.bounds,u,v))top=Math.min(top,q.top);
    if(top<Infinity)return base+top;
    if(plan.openCeilings?.some(q=>inBounds(q,u,v)))return base+25;
    return base+plan.height;
  }
  const nav={world,local,position,
    height(x,z,ceiling=Infinity){
      const [u,v]=local(x,z), cap=stacked&&inBounds(stacked,u,v)?ceiling-base:Infinity;
      const h=floor(u,v,cap);return h===null?null:base+h;
    },
    spawn(){return position(plan.spawn);},
    blocked(x,z,foot,r=.29){return hits(...local(x,z),foot-base+.06,foot-base+1.5,r);},
    landingHeight(x,z,foot,r=.29,step=0){
      const [u,v]=local(x,z);
      // Both surfaces are real within this photographed scissor stair. Follow
      // the tread under the visitor even when a return spans the same XY above.
      const sameWell=stacked && inBounds(stacked,u,v);
      let h=floor(u,v,sameWell?foot-base+step+.025:Infinity);
      if(h===null) return null;
      if(foot-base-h>.30){
        const reach=Math.min(.18,r*.65);
        for(const {bounds:t,top:y} of treadGrid(u,v)){
          if(y<h || y<foot-base-.30 || y>foot-base+step+.025)continue;
          if(Math.hypot(u-clamp(u,t[0],t[2]),v-clamp(v,t[1],t[3]))<=reach) h=y;
        }
      }
      return base+h<=foot+step+.025?base+h:null;
    },
    limitAscent(x,z,foot,next){
      const [u,v]=local(x,z);
      let top=headroom(u,v);
      if(stacked&&inBounds(stacked,u,v))for(const tread of treadGrid(u,v)){
        if(inBounds(tread.bounds,u,v)&&base+tread.top>foot+1.05)top=Math.min(top,base+tread.top-.22);
      }
      return Math.max(foot,Math.min(next,top-1.52));
    },
    cameraDistance(origin,dir,desired){
      const count=Math.ceil(desired/.1);
      for(let i=1;i<=count;i++) {
        const d=desired*i/count, y=origin.y+dir.y*d;
        const [u,v]=local(origin.x+dir.x*d,origin.z+dir.z*d);
        const level=stacked&&inBounds(stacked,u,v)?origin.y-base+.12:Infinity;
        if(y>=headroom(u,v)-.06 || y<(floor(u,v,level)??0)+base+.08 || hits(u,v,y-base-.05,y-base+.05,.08))
          return Math.max(.04,desired*(i-1)/count-.02);
      }
      return desired;
    }};
  const route=drawing.route||[];
  const candidates=plan.spawn?[plan.spawn,...route]:route;
  function standable(x,y){const h=floor(x,y);return h!==null&&!hits(x,y,h+.06,h+1.5,.32);}
  for(const at of candidates) {
    const next=route.find(q=>Math.hypot(q[0]-at[0],q[1]-at[1])>.5);
    let found=false;
    for(const offset of [0,.4,.8,1.2,1.8,2.6]) {
      for(let i=0;i<(offset?12:1);i++) {
        const x=at[0]+offset*Math.cos(i*Math.PI/6),y=at[1]+offset*Math.sin(i*Math.PI/6);
        if(!standable(x,y)) continue;
        plan.spawn=[x,y,at[2]??(next?Math.atan2(next[1]-y,next[0]-x)/rad:0)];found=true;break;
      }
      if(found) break;
    }
    if(found) return nav;
  }
  throw new Error('No walkable entry on '+plan.id);
}
