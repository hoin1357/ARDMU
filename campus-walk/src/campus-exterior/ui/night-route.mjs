import {BufferAttribute,BufferGeometry,DoubleSide,Mesh,ShaderMaterial} from 'three';
import {h8} from './survey-fit-v49.mjs';

const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const length=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y);
const clamp=t=>Math.max(0,Math.min(1,t));

// Stop at arm's reach and use the walker's own floor samples for the guide.
function itinerary(nav){
 const floor=(name,y)=>(x,z,y0=y,yaw=0)=>{
  const r=name?'floor:'+name:'base';
  return {x,z,r,y:nav.sample({r,y:y0},x,z,true)??y0,yaw};
 };
 const main=floor('1h-1f',.03),lib=floor('lib-1f',.03),upper=floor('1h-4f',13.5151),stacks=floor('lib-4f',13.03754);
 const out=floor('',12.92),h3f=floor('3h-1f',13),h4f=floor('4h-1f',12.75),h6f=floor('6h-1f',12.73),hall=floor('inside8f1',-.75);
 const deck=floor('4h-6f',30.45);
 const start=nav.spawn('entry-hq1-link-1'),bag=lib(15.5,-.77,.03,3.067),h1=main(74.94,-33.04,.03,Math.PI/2);
 const car=main(75.25,-31.4,.03,Math.PI/2);
 const top=upper(68.92,-31.3,13.5151,-Math.PI/2),link=stacks(35.5,-18.59,13.04,-Math.PI/2);
 const book=stacks(24.94,-5.4,13.04,1.4),plazaExit=out(16.87,-33.5,12.92,-1.2),phone=out(-27.46,-40.04,12.94);
 const hide=stacks(14.16,-6.34,13.03754,-Math.PI/2),h3=h3f(11.05,-74,13,-1.2),classroom=h3f(-25.32,-80.45,13,Math.PI/2);
 const h4=h4f(-55,-54,12.75,-.55),h6=h4f(-55.05,-87.67,12.75,-Math.PI/2);
 const down=deck(-55.68,-86.72,30.45,-Math.PI/2),club=deck(-54.68,-52.02,30.45,Math.PI/2);
 const field=out(-117.86,-70.32,12.41,-.78),vending=h6f(-134.494,-125.325,12.73,-1.3476),lift=h6f(-80.68,-112.67,12.73,-1.3476);
 const lift8=hall(-98.5,-78.45,-.75,2.5),friend=hall(-103.25,-42.88,-.75,-2.61);
 // B307 uses the Hall 8 survey frame. Its middle door is at (-6.06,-17.02),
 // offset from the centreline of the parquet between the stage and rear wall.
 const yaw=h8[3]*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
 const lobby=(x,z,angle=yaw-Math.PI/2)=>(z>0?out:hall)(h8[0]+c*x-s*z,h8[2]+s*x+c*z,h8[1],angle);
 const escape=lobby(-4.26,-17.02),inside=lobby(-8.2,-17.02);
 const bush=lobby(-2.55,-29.78),hallAisle=lobby(-3.2,-17.02);
 const table=lobby(-20.55,-18.095),desk=lobby(-19.88,-18.095);
 // Two rows of stone slabs, three across, in front of the street doors.
 const edge=2.53,halfWidth=1.8;
 const wave=lobby(0,-2,yaw-Math.PI),leave=lobby(0,edge,yaw-Math.PI),outside=lobby(0,5.85);
 function offLanding(p){
  if(p.r!==leave.r||Math.abs(p.y-leave.y)>.6)return false;
  const x=p.x-h8[0],z=p.z-h8[2],u=c*x+s*z,v=c*z-s*x;
  return v>0&&(v>=edge||Math.abs(u)>=halfWidth);
 }
 const targets={start,bag,h1,car,top,link,book,hide,plazaExit,phone,h3,class:classroom,h4,h6,club,down,field,vending,fork:lift,lift,lift8,friend,escape,bush,hallAisle,inside,desk,table,wave,leave};
 const study=[main(41,-13.26),lib(34.55,-13.26),lib(34.15,-11.37),lib(34.15,-9.32),lib(34.46,-8.5),lib(34.43,-2.1),lib(33.14,-1.13),lib(32.44,-.77),bag];
 const shelter=[book,stacks(25.42,-6.1),stacks(25.42,-8.8),stacks(14.16,-8.8),hide];
 const exits=[hide,stacks(14.16,-11.74),stacks(15.85,-11.74),stacks(15.85,-17.6),stacks(16.87,-21.4),stacks(16.87,-26),plazaExit];
 const room=[h3f(-25.32,-77.28),h3f(-25.32,-78.48),classroom];
 // The two open leaves at the ends of the timber bridge are offset.
 const bridge=[down,deck(-55.78,-84.96),deck(-56.5,-83.9),deck(-56.5,-83.12),deck(-57.68,-77.1),deck(-57.68,-75.94),
  deck(-57.05,-74.25),deck(-57.05,-52.02),deck(-56.12,-52.02),deck(-55.18,-52.02),club];
 const aisle=h6f(-135.72,-119.91),corridor=[vending,aisle,h6f(-82.77,-107.89),lift];
 // Stay centred between the narrow glass leaves of h8-hall-right in both directions.
 const glass=[lobby(1.14,-6.5),lobby(1.14,-10.9)];
 const approach=[...glass,lobby(-1.5,-15.9),escape];
 const toBush=[escape,hallAisle,bush];
 const routes={
  start:[start],bag:[start,main(42.79,-10),...study],
  h1:[...study.slice().reverse(),main(51.5,-17.9),main(63.8,-18.6),main(70.65,-18.6),main(72.8,-22),h1],
  car:[h1,car],
  top:[top],link:[top,upper(68.3,-28.65),upper(64.9,-25.3),upper(61.4,-22.8),upper(42,-18.59),link],
  book:[link,stacks(33.5,-18.59),stacks(30.5,-8.8),stacks(25.42,-8.8),stacks(25.42,-6.1),book],
  hide:shelter,plazaExit:exits,phone:[...exits,out(9.4,-36.8),out(-18.4,-38.1),phone],
  h3:[phone,out(-20.3,-40.04),out(-15.4,-59),out(11.05,-63.5),h3],
  class:[h3,h3f(6.1,-76),h3f(6.1,-77.2),...room],
  h4:[...room.slice().reverse(),h3f(-40.73,-77.28),out(-43.4,-77.28),out(-44,-53.56),h4],
  h6:[h4,h4f(-56.65,-57),h4f(-56.65,-86),h4f(-55.5,-86.5),h4f(-55.5,-87.55),h6],
  club:bridge,down:bridge.slice().reverse(),
  field:[h6,out(-54.9,-91.5),out(-81.15,-80.3,12.4),field],
  // Round the bench and railing before turning towards the rear doors.
  vending:[field,out(-135.14,-95.5,12.4),out(-134.27,-99.4,13.71),out(-144.90,-107.15,12.6),out(-144.31,-110.24,12.74),
   h6f(-143.49,-113.88),h6f(-143.26,-116.6),h6f(-142.4,-118.61),h6f(-141.79,-121.29),aisle,vending],
  fork:corridor,lift:corridor,lift8:[lift8],
  friend:[lift8,lobby(-3,-35.3),lobby(-5.2,-35.3),lobby(-5.2,-28.25),lobby(-2.7,-27.9),lobby(-2.7,-19),...glass.slice().reverse(),friend],
  plank:[friend,...approach],bush:toBush,fromBush:toBush.slice().reverse(),
  escape:[friend,...approach,inside],desk:[escape,inside,desk],
  leave:[desk,inside,...approach.slice().reverse(),wave,leave]
 };
 // Desktop hints end at specific landmarks. Touch players follow the entire route.
 const stops={
  h1:[h1,main(74.25,-29.5)],             // 1F lift lobby
  phone:[routes.phone.at(-3)],           // left turn outside the library
  h4:[h4],                               // from 3H room 114 through the 4H entrance
  h6:[routes.h6[2],h4f(-56.65,-59.18)],  // blue lockers by room 109
  field:[field],
  vending:[vending,h6f(-135.22,-122.1)],
  fork:[corridor[2],h6f(-133.4,-119.38)],
  friend:[glass[1]]                      // before the auditorium glass doors
 };
 return {targets,routes,stops,lobby,offLanding,outside};
}

// Local A* for detours and pursuit. Each edge sweeps the live capsule, including
// moving leaves, instead of treating nearby rooms as one flat grid.
function navigator(nav){
 function line(a,b){
  const n=Math.ceil(distance(a,b)/2.8),p={x:a.x,y:a.y,z:a.z,r:a.r};
  for(let i=0;i<n;i++)if(!nav.advance(p,(b.x-a.x)/n,(b.z-a.z)/n,false))return false;
  return p.r===b.r&&Math.abs(p.y-b.y)<.36;
 }
 function path(a,b,radius=12){
  if(length(a,b)>radius||Math.abs(a.y-b.y)>radius*.65)return [];
  if(line(a,b))return [b];
  const step=.42,queue=[{...a,cost:0,i:0,j:0}],seen=new Map([[0,0]]);
  // Limit work on disconnected or locked floors.
  for(let k=0;k<260&&queue.length;k++){
   let index=0;
   for(let j=1;j<queue.length;j++)if(queue[j].estimate<queue[index].estimate)index=j;
   const p=queue[index];
   queue[index]=queue[queue.length-1];queue.pop();
   if(p.cost>seen.get(p.i*1000+p.j)+.001)continue;
   if(length(p,b)<1.45&&line(p,b)){
    const chain=[];
    for(let q=p;q;q=q.prev)chain.push(q);
    const points=[b];
    // Find the farthest clear shortcut by bisection. Every accepted
    // shortcut still sweeps the whole edge against live collision.
    for(let i=0;i+1<chain.length;){
     let lo=i,hi=chain.length;
     while(lo+1<hi){
      const mid=(lo+hi)>>1;
      if(line(chain[mid],points[0]))lo=mid;
      else hi=mid;
     }
     if(lo===chain.length-1)break;
     const q=chain[lo];points.unshift({x:q.x,y:q.y,z:q.z,r:q.r});
     i=lo+1;
    }
    return points;
   }
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    if(!i&&!j)continue;
    const cost=p.cost+step*(i&&j?Math.SQRT2:1),x=p.i+i,z=p.j+j,key=x*1000+z;
    if(cost>radius*1.7||seen.get(key)<=cost+.001)continue;
    const q={x:p.x,y:p.y,z:p.z,r:p.r};
    if(!nav.advance(q,i*step,j*step,false))continue;
    seen.set(key,cost);
    queue.push({...q,cost,i:x,j:z,estimate:cost+1.48*length(q,b),prev:p});
   }
  }
  return [];
 }
 function connect(p,trail,previous){
  const candidates=[];
  for(let i=1;i<trail.length;i++){
   const a=trail[i-1],b=trail[i],dx=b.x-a.x,dz=b.z-a.z;
   if(p.r!==a.r&&p.r!==b.r)continue;
   const t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz));
   const q={x:a.x+t*dx,z:a.z+t*dz,y:a.y+t*(b.y-a.y),r:p.r};
   // A curb can put the capsule a step above the interpolated guide.
   const gap=distance(p,q)+Math.max(0,Math.abs(p.y-q.y)-.28);
   candidates.push({i,q,gap});
  }
  candidates.sort((a,b)=>a.gap-b.gap||b.i-a.i);
  for(const {i,q,gap} of candidates.slice(0,4)){
   if(gap>24)break;
   const b=trail[i];
   if(gap<.22||distance(p,b)<Math.max(4,gap+2)&&line(p,b))return [p,...trail.slice(i)];
   if(line(p,q))return [p,q,...trail.slice(i)];
  }
  // Off the recommended path: rejoin around an obstruction. A remembered
  // traversed corner lets us lead back out of a deep side room, too.
  const nearest=candidates[0];
  // At the library bridge the actor is still crossing the sill when
  // the route switches floors. The trail already starts just inside.
  if(p.portal==='lib4-hall'&&nearest?.i===1&&length(p,trail[0])<1.5)return trail;
  if(previous?.length){
   for(let i=Math.min(3,previous.length-1);i>=1;i--)
    if(length(p,previous[i])<5&&line(p,previous[i]))return [p,...previous.slice(i)];
  }
  if(nearest&&nearest.gap<14){
   const join=path(p,nearest.q,14);
   if(join.length)return [p,...join,...trail.slice(nearest.i)];
  }
  if(previous?.length&&length(p,previous[0])<5&&line(p,previous[0]))return [p,...previous];
  if(nearest&&nearest.gap<.65)return [p,...trail.slice(nearest.i)];
  return trail;
 }
 return {path,connect};
}

// Metre-scaled UVs keep the chevrons moving across bends and stair landings.
// Only rebuild the nearby strip when the walker moves. Depth is shared with
// the logarithmic campus renderer so walls occlude the guide.
function makeGuide(scene,nav,rig){
 const geo=new BufferGeometry(),size=2400;
 const pos=new BufferAttribute(new Float32Array(size*3),3),uv=new BufferAttribute(new Float32Array(size*2),2);
 geo.setAttribute('position',pos);geo.setAttribute('uv',uv);
 const material=new ShaderMaterial({
  side:DoubleSide,transparent:true,depthWrite:false,toneMapped:false,uniforms:{clock:{value:0},intensity:{value:1}},
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   varying vec2 travel;
   void main(){
    travel=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <logdepthbuf_pars_fragment>
   varying vec2 travel;
   uniform float clock,intensity;
   void main(){
    #include <logdepthbuf_fragment>
    float x=abs(travel.x),s=travel.y;
    float blur=min(.12,fwidth(x));
    float pulse=.5+.5*cos(s*1.65-clock*2.7);
    float d=abs(fract((s+.208*x-clock*.57)/2.66)-.5);
    float tip=(1.-smoothstep(.006,.017+blur*.16,d))*(1.-smoothstep(.48,.58,x));
    float beam=1.-smoothstep(.014,.031+blur,x);
    float glow=exp(-x*6.)*(.18+pulse*.15);
    float fade=smoothstep(.75,2.1,s)*(1.-smoothstep(8.,16.,s));
    if(s<0.){fade=smoothstep(0.,.22,-s)*(1.-smoothstep(1.8,2.1,-s));tip=0.;glow*=1.6;}
    gl_FragColor=vec4(mix(vec3(.24,.59,.85),vec3(.68,.9,1.),tip),intensity*fade*min(.82,glow+.36*beam+.86*tip));
   }`
 });
 material.forceSinglePass=true;
 const mesh=new Mesh(geo,material);
 mesh.name='Night · walking guide';mesh.frustumCulled=false;mesh.renderOrder=8;mesh.visible=false;
 scene.add(mesh);mesh.updateMatrixWorld(true);
 const doors=rig.list();
 let n=0;
 function strip(a,b,ux,uz,s,t){
  for(const e of [0,1,2,2,1,3]){
   const q=e>1?b:a,h=e%2?1:-1;
   pos.setXYZ(n,q.x+h*ux,q.y,q.z+h*uz);
   uv.setXY(n++,h,e>1?t:s);
  }
 }
 function trace(points){
  let s=0,marked=false;
  for(let i=1;i<points.length&&s<20;i++){
   const a=points[i-1],b=points[i],d=distance(a,b);
   if(d<.01)continue;
   const u=(b.x-a.x)/d,v=(b.z-a.z)/d;
   if(!marked)for(const door of doors){
    const [x,y,z]=door.center,l=(x-a.x)*u+(z-a.z)*v;
    if(!door.enabled||door.t>.6||l<0||l>d||s+l>10||Math.abs(a.y-y)>1||Math.abs((x-a.x)*v-(z-a.z)*u)>.42)continue;
    for(const leaf of door.leaves){
     const [X,Y,Z]=leaf.a;
     strip({x:X-u*.075,y:Y+.08,z:Z-v*.075},{x:X-u*.075,y:Y+2.08,z:Z-v*.075},v*.13,-u*.13,-.01,-2.08);
    }
    marked=true;break;
   }
   const steep=Math.abs(a.y-b.y)>.5,count=Math.ceil(d/(steep?.09:.31));
   let last={...a,y:a.y+.06};
   for(let j=1;j<=count&&s<20&&n<=size-6;j++){
    const t=j/count,x=a.x+u*d*t,z=a.z+v*d*t,h=a.y+(b.y-a.y)*t;
    const y=nav.sample({r:t<.5?a.r:b.r,y:h},x,z,true);
    const q={x,z,y:(y!==null&&Math.abs(y-h)<.4?y:h)+(steep?.104:.06)};
    strip(last,q,v*.35,-u*.35,s,s+d/count);last=q;s+=d/count;
   }
  }
 }
 function draw(points){
  n=0;
  trace(points);
  geo.setDrawRange(0,n);pos.needsUpdate=uv.needsUpdate=true;
  mesh.visible=n>0;
 }
 return {mesh,draw,dispose(){mesh.removeFromParent();geo.dispose();material.dispose();}};
}

export function createNightRoute({scene,nav,rig}){
 const {targets,routes,stops,lobby,offLanding,outside}=itinerary(nav),{connect,path}=navigator(nav),guide=makeGuide(scene,nav,rig);
 let points=[],last,active,remaining=0,front,passed=false;
 function clear(){points=[];last=active=front=null;guide.mesh.visible=false;}
 function update(player,goal,time,hide=false,intensity=1,full=false){
  if(!goal){clear();return 0;}
  guide.mesh.material.uniforms.clock.value=time;
  guide.mesh.material.uniforms.intensity.value=intensity;
  hide=hide||intensity<=0;
  const change=active!==goal,door=rig.active();
  if(!last||change||length(player,last)>.115||last.r!==player.r||last.hide!==hide||last.door!==door||last.full!==full){
   last={...player,hide,door,full};
   points=connect(last,routes[goal]||[],change?null:points);
   if(change)passed=false;
   active=goal;
   remaining=points.reduce((d,p,i)=>d+(i?length(points[i-1],p):0),0);
   front=null;guide.mesh.visible=false;
   let visible=full?points:null;
   if(!full&&!passed&&stops[goal]){
    const [end,tip=end]=stops[goal],i=points.indexOf(end);
    const trail=routes[goal],from=trail[trail.indexOf(end)-1];
    // Track progress even with guidance off, so R never leads back to a missed turn.
    passed=i<0||distance(player,tip)<1.1||
     (player.x-tip.x)*(tip.x-from.x)+(player.z-tip.z)*(tip.z-from.z)>=0;
    if(!hide&&!passed){
     visible=points.slice(0,i);
     visible.push(tip);
    }
   }
   if(!hide&&visible){
    // Keep the last chevrons in view even at the edge of the landing.
    if(goal==='leave')visible=[...visible,outside];
    guide.draw(visible);
    front=visible.find(p=>distance(player,p)>.62);
   }
  }
  return remaining;
 }
 return {targets,lobby,offLanding,update,clear,path,dispose:guide.dispose,get points(){return points;},get front(){return front;}};
}
