import {Group,Matrix4,Raycaster,Vector2} from 'three';
import {centreStops,clubLanding} from './lift-centre-v59.mjs';
import {westStops} from './lift-west-v59.mjs';
import {buildCab} from './lift-cab-v59.mjs';

// The requested campus links are bidirectional, including the cross-building ride.
const routes=[
 ['h1-1','1호관 1층','h1-4','1호관 4층'],
 ['h1-1b','1호관 1층','h1-4b','1호관 4층'],
 ['lib-1','도서관 1층','lib-4','도서관 4층'],
 ['h4-1','4호관 1층','h4-6','4호관 6층'],
 ['h6-main','6호관 1층 정문','h8-hall','8호관 1층 강당'],
 ['h8-upper','8호관 4층 지상','h8-wc','8호관 1층 화장실 앞']
];
const at=(s,z)=>({x:s.x+s.sin*z,y:s.y,z:s.z+s.cos*z,r:'floor:'+s.floor});
const depth=(s,x,z)=>(x-s.x)*s.sin+(z-s.z)*s.cos;
const across=(s,x,z)=>(x-s.x)*s.cos-(z-s.z)*s.sin;
const half=s=>Math.max(1.65,s.width+.56)/2;
const inside=(s,p)=>depth(s,p.x,p.z)<-.27;

export function createLifts(model,nav,moved){
 const stops=new Map(),spawns=new Map();
 const entries=[...centreStops,...westStops];
 function add(id,from,dest,to){
  const stop=entries.find(s=>s.id===id);
  if(!stop)return;
  const s={...stop,from,to,dest,t:0,goal:0,sin:Math.sin(stop.yaw),cos:Math.cos(stop.yaw)};
  const floor=model.getObjectByName('DMU_FLOOR_'+s.floor);
  const group=new Group();group.name='Lift '+s.id;
  if(s.glass)group.userData.dmuLiftCar=true;
  const pose=new Matrix4().makeRotationY(s.yaw).setPosition(s.x,s.y,s.z);
  group.matrix.copy(floor.matrixWorld).invert().multiply(pose);
  group.matrixAutoUpdate=false;floor.add(group);
  s.group=group;s.cab=buildCab(group,s);stops.set(id,s);
  const key='lift-'+id,position=at(s,s.stand??(id==='lib-1'?.77:id==='h4-6'?.92:1.45));
  spawns.set(key,{...position,key,yaw:-s.yaw,pitch:-.09});
  nav.starts[key]={name:from+' · 엘리베이터'+(id.endsWith('b')?' 2':''),r:position.r};
 }
 for(const [a,from,b,to] of routes){
  if(!entries.some(s=>s.id===a)||!entries.some(s=>s.id===b))continue;
  add(a,from,b,to);add(b,to,a,from);
 }
 const spawn=nav.spawn;
 nav.spawn=key=>spawns.has(key)?{...spawns.get(key)}:spawn(key);
 // Match the hole in the old wall, including the wall mask baked into
 // the floor grid. Keep the sill closed until the sliding leaves clear.
 for(const [id,floor] of nav.floors){
  const cars=[...stops.values()].filter(s=>s.floor===id);
  if(!cars.length)continue;
  const sample=floor.sample;
  floor.sample=(x,z)=>{
   for(const s of cars){
    const d=depth(s,x,z),u=Math.abs(across(s,x,z));
    if(d< -s.depth-.1||d>.60||u>half(s)+.06)continue;
    if(d<-.25)return d>=.26-s.depth&&u<=half(s)-.23?s.y:null;
    if(d<.23)return u<=s.width*s.t/2-.19?s.y:null;
    if(u<=s.width/2-.16)return s.y;
   }
   return id==='4h-6f'?clubLanding(x,z,sample):sample(x,z);
  };
 }
 // Sweep the moving panels as well as testing the floor. A flight step
 // can cross the entire threshold in one frame.
 function blocks(a,b){
  for(const s of stops.values()){
   if(Math.min(a.y,b.y)>s.y+s.height||Math.max(a.y,b.y)+1.6<s.y)continue;
   const p=depth(s,a.x,a.z),q=depth(s,b.x,b.z);
   if(Math.min(p,q)>.17||Math.max(p,q)<-.17)continue;
   const t=p===q?1:Math.max(0,Math.min(1,p/(p-q)));
   const u=Math.abs(across(s,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t));
   if(u<=s.width/2+.14&&u+.16>s.t*s.width/2)return true;
  }
  return false;
 }
 let ride=null;
 function near(p,flying){
  if(ride)return ride.from;
  for(const s of stops.values()){
   if((!flying&&p.r!=='floor:'+s.floor)||Math.abs(p.y-s.y)>.88)continue;
   const d=depth(s,p.x,p.z),u=Math.abs(across(s,p.x,p.z));
   if(d< -s.depth||d>2.22||u>(d<0?half(s):s.width/2+.58))continue;
   if(d>.48&&Math.cos(p.yaw+s.yaw)<-.15)continue;
   return s;
  }
  return null;
 }
 function action(s,p){
  if(ride)return ride.to.from+' 이동 중';
  if(inside(s,p))return s.to+' 이동';
  if(!s.goal)return '엘리베이터 호출';
  return depth(s,p.x,p.z)>.27?'엘리베이터 닫기':'안으로 들어가세요';
 }
 function use(s,p,command){
  if(ride)return;
  const aboard=inside(s,p);
  if(aboard&&(!command||command==='travel')){
   ride={from:s,to:stops.get(s.dest),time:0};s.goal=0;ride.to.goal=0;
   Object.assign(p,at(s,s.glass?-.65:-s.depth*.55),{yaw:s.glass?-s.yaw+.09:Math.PI-s.yaw});
   if(s.glass)p.z-=.16;
   return '이동';
  }
  const open=command==='open'||(!command&&!s.goal);
  if(!open&&Math.abs(depth(s,p.x,p.z))<.25)return '문턱';
  s.goal=Number(open);
  return open?(aboard?'열기':'호출'):'닫기';
 }
 function slide(s,t){
  s.t=t;
  const meshes=s.cab.setOpen(t);
  s.group.updateMatrixWorld(true);
  if(meshes?.length)moved?.(meshes);
 }
 // Only the glass car shares one surveyed shaft. Its two landings are
 // slightly offset in plan. Move the passenger and the entire car together
 // in world space, outside the departure floor's visibility bounds.
 const carPose=new Matrix4();
 function panorama(p,f){
  const {from:a,to:b}=ride,group=a.group;
  if(!ride.home){
   ride.home=group.parent;ride.rest=group.matrix.clone();
   ride.inverse=model.matrixWorld.clone().invert();
   ride.nodes=[group];group.traverse(o=>{if(o.userData.dmuLiftLeaf)ride.nodes.push(o);});
   b.group.visible=false;model.add(group);
  }
  const t=f*f*(3-2*f),x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
  ride.level=Math.round(a.y<b.y?1+5*t:6-5*t);
  group.matrix.multiplyMatrices(ride.inverse,carPose.makeRotationY(a.yaw).setPosition(x,y,z));
  group.updateMatrixWorld(true);moved?.(ride.nodes);
  p.x=x-.65;p.y=y;p.z=z-.16;
 }
 function park(){
  if(!ride?.home)return;
  const {home,rest,from,to,nodes}=ride;
  home.add(from.group);from.group.matrix.copy(rest);from.group.updateMatrixWorld(true);
  to.group.visible=true;moved?.(nodes);
 }
 function step(dt,p){
  let active=false,changed=false,arrived=null;
  for(const s of stops.values()){
   if(s.t===s.goal)continue;
   const t=s.goal?Math.min(1,s.t+dt*1.58):Math.max(0,s.t-dt*1.58);
   if(!s.goal&&p&&Math.abs(p.y-s.y)<1.7&&Math.abs(depth(s,p.x,p.z))<.25&&Math.abs(across(s,p.x,p.z))<s.width/2+.2)s.goal=1;
   else{slide(s,t);changed=true;}
   if(s.t!==s.goal)active=true;
  }
  if(ride&&ride.from.t===0&&ride.to.t===0){
   ride.time+=dt;
   const duration=ride.from.glass?5.6:.42;
   if(ride.time>=duration){
    const s=ride.to;
    park();
    Object.assign(p,at(s,-s.depth*.55),{yaw:Math.PI-s.yaw});
    delete p.portal;delete p.zone;delete p.floor;
    s.goal=1;ride=null;arrived=s;active=true;changed=true;
   }else if(ride.from.glass){
    panorama(p,ride.time/duration);
    changed=true;
   }
  }
  return {changed,arrived,active:active||!!ride,travel:!!ride?.home};
 }
 function reset(){
  park();ride=null;
  for(const s of stops.values()){s.goal=0;if(s.t)slide(s,0);}
 }
 const ray=new Raycaster(),uv=new Vector2();
 function hit(s,p,camera,rect,x,y){
  if(ride)return;
  camera.updateMatrixWorld();
  ray.setFromCamera(uv.set(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera);
  // Test the opening in sill coordinates. The moving leaves and the
  // surveyed call button can be in different render layers.
  const {origin:o,direction:v}=ray.ray;
  const d=depth(s,o.x,o.z),inCab=inside(s,p);
  const t=((inCab?-.197:s.id==='h4-6'?.126:.056)-d)/(v.x*s.sin+v.z*s.cos);
  if(!(t>0&&t<5.5))return;
  const yAt=o.y+t*v.y-s.y,u=across(s,o.x+t*v.x,o.z+t*v.z);
  if(inCab)return s.cab.panelAt(u,yAt);
  const offset=Math.abs(u)-s.width/2;
  if((offset<=0&&yAt>0&&yAt<s.height)||(offset>0&&offset<=.58&&yAt>.76&&yAt<1.68))
   return s.goal?'close':'open';
 }
 return {near,inside,blocks,step,action,use,hit,reset,get level(){return ride?.level;},get riding(){return !!ride;}};
}
