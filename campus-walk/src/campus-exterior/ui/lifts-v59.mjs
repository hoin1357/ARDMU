import {Group,MathUtils,Matrix4,Raycaster,Vector2,Vector3} from 'three';
import {centreStops,clubLanding} from './lift-centre-v59.mjs';
import {westStops} from './lift-west-v59.mjs';
import {buildCab,nightIndicators} from './lift-cab-v59.mjs';
import {details} from './detail-kit-v58.mjs';

// The requested campus links are bidirectional, including the cross-building ride.
const routes=[
 ['h1-1','1호관 1층','h1-4','1호관 4층'],
 ['h1-1b','1호관 1층','h1-4b','1호관 4층'],
 ['lib-1','도서관 1층','lib-4','도서관 4층'],
 ['h4-1','4호관 1층','h4-6','4호관 6층'],
 ['h6-main','6호관 1층 정문','h8-hall','8호관 1층 강당'],
 ['h8-upper','8호관 4층 지상','h8-wc','8호관 1층 화장실 앞']
];
// Both buildings call their landing 1F. The connecting car uses Hall 8's
// floor numbers, with the field entrance at 4F and the auditorium at 1F.
const cabLevel=(id,label)=>id==='h6-main'?4:Number(label.match(/(\d+)층/)[1]);
const at=(s,z)=>({x:s.x+s.sin*z,y:s.y,z:s.z+s.cos*z,r:'floor:'+s.floor});
const depth=(s,x,z)=>(x-s.x)*s.sin+(z-s.z)*s.cos;
const across=(s,x,z)=>(x-s.x)*s.cos-(z-s.z)*s.sin;
const half=s=>Math.max(1.65,s.width+.56)/2;
const inside=(s,p)=>depth(s,p.x,p.z)<-.27;

// Keep the figure in the hall as the cabin moves. On the trip down the
// same figure runs up to the glass, then races the car down the stairs.
function landingWatcher(model,s,copy,emit){
 const {group,box,finish}=details(model,null,[s.x,s.y,s.z,-s.yaw*180/Math.PI]);
 const down=s.id==='h4-6',rise=1.77,span=2.46,middle=1.05;
 for(let floor=0;down&&floor<10;floor++){
  const dir=floor%2?-1:1,y=-floor*rise,z=-3.78+dir*.61;
  for(let i=0;i<10;i++){
   const x=middle+dir*(i-4.5)*span/10,h=y-(i+1)*rise/10;
   box(0x949c99,x-.125,x+.125,z-.6,z+.6,h-.075,h);
   box(0x39474b,x-.118,x+.118,z+.59,z+.61,h-.116,h-.055);
  }
  const edge=middle-dir*span/2;
  box(0x697678,edge+Math.min(0,-dir*.83),edge+Math.max(0,-dir*.83),-5,-2.56,y-.13,y);
  const rail=Math.hypot(span,rise)/2;
  for(const h of [.9,-.11])box(0x53666b,middle-rail,middle+rail,z+.54,z+.59,
   y-rise/2+h-.024,y-rise/2+h+.024).rotation.z=-dir*Math.atan2(rise,span);
  for(let i=0;i<=4;i++){
   const x=edge+dir*i*span/4,h=y-i*rise/4;
   box(0x53666b,x-.014,x+.014,z+.55,z+.58,h-.12,h+.9);
  }
 }
 finish();
 group.updateMatrixWorld(true);
 const {actor}=copy,body=actor.getObjectByName('Body'),head=actor.getObjectByName('Head');
 const arms=['ArmL','ArmR'].map(n=>actor.getObjectByName(n)),legs=['LegL','LegR'].map(n=>actor.getObjectByName(n));
 group.add(actor);actor.visible=false;copy.face(1);
 const ease=MathUtils.smoothstep;
 let elapsed=0,rushing=false;
 const open=s.phase,side=s.id==='h6-main'?-1:1;
 return {
  close(dt){
   const t=elapsed+dt,lean=ease(t,.17,.82),reach=down?ease(t,.15,.55)*(1-ease(t,.68,.94)):0;
   if(down&&elapsed<.47&&t>=.47)emit('grasp',s);
   elapsed=t;
   actor.visible=true;
   const advance=ease(t,0,.53);
   const align=s.glass?.12:.36;
   actor.position.set(side*(align*lean-.21*(1-advance)),0,1.63-.62*advance-.17*reach);
   actor.rotation.y=Math.PI;
   body.position.set(0,0,0);body.rotation.set(0,0,0);
   head.position.z=0;
   head.rotation.set(-.13,-.08*side*lean,side*(.025-.14*lean));
   copy.face(1,-side*.55*lean,-.08);
   arms[0].rotation.set(-.63,0,-.18);
   arms[1].rotation.set(-.47-1.62*reach,-.15*reach,0,'YXZ');
   arms[1].scale.y=1+1.85*reach;
   for(const leg of legs)leg.rotation.set(0,0,0);
   // The campus scene disables automatic matrix updates after loading.
   actor.updateMatrixWorld(true);
   // Hold the last eye in the shrinking slit for a moment.
   return (open+(.26-open)*ease(t,0,.69))*(1-ease(t,.91,1.24));
  },
  run(time,progress){
   if(!down){actor.visible=s.glass&&time<1.15;return;}
   // Bolt to the open corridor on the passenger's right. Switch sides
   // only when the opaque steel return is filling the camera.
   if(time<.62){
    const turn=ease(time,0,.27);
    actor.position.set(.12-4.6*time*turn,0,1.01);
    actor.rotation.y=Math.PI+Math.PI/2*turn;
    head.rotation.y=-.74*turn;
    for(let i=0;i<2;i++){
     const swing=(i?1:-1)*Math.sin(time*16)*turn;
     arms[i].rotation.x=-.47-1.04*swing;
     legs[i].rotation.x=swing;
    }
    actor.updateMatrixWorld(true);
    return;
   }
   actor.visible=time<3.9;
   if(!actor.visible)return;
   if(!rushing&&time>=1.1){rushing=true;emit('rush',s);}
   const q=progress*10.8-.38,a=Math.PI*q,step=Math.sin(a),side=Math.cos(a);
   const height=Math.floor(q)+.5-.5*Math.cos(Math.PI*(q-Math.floor(q)));
   const swing=Math.cos(q*3*Math.PI),yaw=Math.atan2(1.43*step,.61*side);
   actor.position.set(middle-1.43*side,-height*rise+.083*(1-swing*swing),-3.78+.61*step);
   actor.rotation.y=yaw;body.rotation.set(.21,-swing*.15,.055*swing);
   head.rotation.set(-.28,-1.19*step,.03*swing,'YXZ');
   arms[1].scale.y=1;
   for(let i=0;i<2;i++){
    const sign=i?1:-1;
    arms[i].rotation.set(-sign*swing*1.3-.31,.13*swing,.21*sign);
    legs[i].rotation.set(sign*swing-.21,0,0);
   }
   actor.updateMatrixWorld(true);
  },
  dispose(){
   copy.dispose();group.removeFromParent();
   for(const mesh of group.children)mesh.geometry.dispose();
  }
 };
}

export function createLifts(model,nav,moved,walkSound){
 const stops=new Map(),spawns=new Map();
 const entries=[...centreStops,...westStops];
 function add(id,from,dest,to){
  const stop=entries.find(s=>s.id===id);
  if(!stop)return;
  const s={...stop,level:cabLevel(id,from),destination:cabLevel(dest,to),dest,t:0,goal:0,sin:Math.sin(stop.yaw),cos:Math.cos(stop.yaw)};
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
 // Looking into the pair from the lobby (+X), negative Z is on the left.
 const left=stops.get('h1-1b'),right=stops.get('h1-1'),west=stops.get('h6-main');
 let ride=null,night=null,escapeTime=-1,called=false;
 const emit=(type,s)=>night?.event?.(type,s);
 const permitted=s=>!night||((s===left||s===right||s===west||s.glass)&&night.allow(s===left?right.id:s.id));
 function setNight(options){
  reset();night=options;
  for(const s of [left,right,west,stops.get('h1-4'),stops.get('h8-hall'),stops.get('h4-1'),stops.get('h4-6')]){
   if(night)s.indicators??=nightIndicators(s);
   if(s.indicators)s.indicators.visible=!!night;
  }
 }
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
    if(night&&s===left&&d<-.13)return null;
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
 function near(p,flying){
  if(ride)return ride.from;
  for(const s of stops.values()){
   if((!flying&&p.r!=='floor:'+s.floor)||Math.abs(p.y-s.y)>.88)continue;
   if(!permitted(s))continue;
   const d=depth(s,p.x,p.z),u=Math.abs(across(s,p.x,p.z));
   const reach=night&&(s===left||s===right)?1.76:s.width/2+.58;
   if(d< -s.depth||d>2.22||u>(d<0?half(s):reach))continue;
   if(d>.48&&Math.cos(p.yaw+s.yaw)<-.15)continue;
   return s;
  }
  return null;
 }
 function action(s,p,camera){
  if(ride)return ride.to.level+'층 이동 중';
  if(inside(s,p)){
   if(!night)return s.destination+'층 이동';
   if(camera&&targeted(s,p,camera))return '닫힘 버튼 누르기';
   return '문 오른쪽의 닫힘 버튼을 조준하세요';
  }
  if(night){
   if(s===left&&(s.goal||right.goal))return '오른쪽 칸으로';
   if(s.wait>0)return '엘리베이터 도착 중';
   if(s.goal)return s.t<.95?'문 열리는 중':'안으로 들어가세요';
   if(s.t)return '문 닫히는 중';
  }
  if(!s.goal)return '엘리베이터 호출';
  return depth(s,p.x,p.z)>.27?'엘리베이터 닫기':'안으로 들어가세요';
 }
 function use(s,p,command){
  if(ride||!permitted(s))return;
  const aboard=inside(s,p);
  if(night&&!aboard){
   // Either call button summons the whole bank. Repeated taps must not
   // restart the delay, dismiss the occupied cabin or close the safe one.
   const car=s===left?right:s;
   if(car.wait>0||car.goal||car.t)return;
   if(car===right){
    car.recall=called;
    if(!called){called=true;left.wait=.32;left.indicators.call.visible=true;}
   }
   car.wait=car.glass?(car.id==='h4-1'?.16:.86):car===west?2.9:1.34;
   car.indicators.call.visible=true;
   emit('call',car);
   return '호출';
  }
  const down=night&&s.id==='h4-6';
  if(night&&(s===left||command!=='close'))return;
  if(aboard&&(night||!command||command==='travel')){
   const duration=night?(down?4.3:s.glass?10:3.2):s.glass?5.6:.42;
   ride={from:s,to:stops.get(s.dest),time:0,duration};s.goal=0;ride.to.goal=0;
   const rear=s.glass&&!night;
   Object.assign(p,at(s,rear?-.65:-s.depth*.55),{yaw:rear?-s.yaw+.09:Math.PI-s.yaw});
   if(rear)p.z-=.16;
   if(night){
    emit('depart',s);
    escapeTime=-1;
    if(night.double)ride.watcher=landingWatcher(model,s,night.double(),emit);
    if(s.t)emit('close',s);
    if(s===right&&left.goal){left.goal=0;emit('close',left);}
   }
   return '이동';
  }
  const open=command==='open'||(!command&&!s.goal);
  if(!open&&Math.abs(depth(s,p.x,p.z))<.25)return '문턱';
  if(night){
   if(s.goal===Number(open))return;
   emit(open?'open':'close',s);
  }
  s.goal=Number(open);
  return open?(aboard?'열기':'호출'):'닫기';
 }
 function slide(s,t){
  s.t=t;
  if(night&&s.indicators)s.indicators.seam.visible=t<.015;
  const meshes=s.cab.setOpen(t);
  s.group.updateMatrixWorld(true);
  if(meshes?.length)moved?.(meshes);
 }
 // Only the glass car shares one surveyed shaft. Its two landings are
 // slightly offset in plan. Move the passenger and the entire car together
 // in world space, outside the departure floor's visibility bounds.
 const carPose=new Matrix4();
 function panorama(p,f){
  const {from:a,to:b}=ride,group=a.group,first=!ride.home;
  if(first){
   ride.home=group.parent;ride.rest=group.matrix.clone();
   ride.inverse=model.matrixWorld.clone().invert();
   ride.nodes=[group];group.traverse(o=>{if(o.userData.dmuLiftLeaf)ride.nodes.push(o);});
   b.group.visible=false;model.add(group);
  }
  const t=f*f*(3-2*f),x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;
  const level=Math.round(MathUtils.lerp(a.level,b.level,t));
  if(night&&level!==ride.level)a.indicators.level(level);
  ride.level=level;
  group.matrix.multiplyMatrices(ride.inverse,carPose.makeRotationY(a.yaw).setPosition(x,y,z));
  group.updateMatrixWorld(true);moved?.(ride.nodes);
  p.x=x-.65;p.y=y;p.z=z-.16;
  if(night){
   // Turn towards the opening doors as the car settles, without a cut.
   const down=a.y>b.y;
   ride.watcher?.run(ride.time,t);
   const start=1-MathUtils.smoothstep(ride.time,.03,down?1.06:1.33);
   const end=MathUtils.smoothstep(ride.time,ride.duration-(down?1.08:1.55),ride.duration);
   const rear=down?.29:.09;
   // Frame the stairs once when the doors finish closing. A stray look
   // while pressing the button must not skip the reveal.
   if(down&&first){p.yaw=-a.yaw+rear;ride.freeLook=false;}
   else if(!ride.freeLook&&(!down||end))p.yaw=-a.yaw+rear+(Math.PI-rear)*(start+end);
   p.x+=(.65-a.depth*.55)*start+(.65-b.depth*.55)*end;p.z+=.16*(start+end);
   return down&&first;
  }
 }
 function park(){
  ride?.watcher?.dispose();
  if(night&&ride)ride.from.indicators.level(null);
  if(!ride?.home)return;
  const {home,rest,from,to,nodes}=ride;
  home.add(from.group);from.group.matrix.copy(rest);from.group.updateMatrixWorld(true);
  to.group.visible=true;moved?.(nodes);
 }
 function nightStep(s,dt,p){
  // The car stays on the club floor until the player closes it from inside.
  // Re-open it after a checkpoint reset as well.
  if(s.id==='h4-6'&&!ride&&(s.goal||permitted(s))){
   s.goal=1;return s.t<1;
  }
  if(s.wait>0){
   s.wait-=dt;
   if(s.wait>0)return true;
   s.goal=1;s.hold=16;
   s.indicators.call.visible=false;
   emit('ding',s);emit('open',s);
  }
  if(!s.goal)return false;
  const same=p&&p.r==='floor:'+s.floor;
  const d=same?depth(s,p.x,p.z):Infinity,u=same?Math.abs(across(s,p.x,p.z)):Infinity;
  // The occupied car never accepts passengers. Animate the threshold
  // crossing here so the actor uses the normal walk grid only outside.
  if(s===left&&!ride&&s.t===1){
   if(escapeTime===-1){escapeTime=0;emit('liftFace',s);}
   else if(escapeTime>=0){
    escapeTime+=dt;
    const actor=night.occupant?.();
    const offset=-.86+.35*MathUtils.smoothstep(escapeTime,1.7,3)+.86*MathUtils.smoothstep(escapeTime,3,3.18);
    if(actor)Object.assign(actor,at(s,offset));
    if(escapeTime>=3.18){escapeTime=-2;emit('liftChase',at(s,.35));}
   }
  }
  // Never count down while the passenger is finding the close button.
  if(s.t===1&&(d>.38||u>half(s))&&(s.hold-=dt)<=0){
   s.goal=0;emit('close',s);
  }
  return true;
 }
 function step(dt,p){
  let active=false,changed=false,arrived=null,freeLook=false,lookBack=false;
  for(const s of stops.values()){
   if(night&&nightStep(s,dt,p))active=true;
   if(s.t===s.goal)continue;
   if(!s.goal&&p&&Math.abs(p.y-s.y)<1.7&&Math.abs(depth(s,p.x,p.z))<.25&&Math.abs(across(s,p.x,p.z))<s.width/2+.2)s.goal=1;
   else{
    // Sound the moving pair once, including reversals. A second cabin
    // closing on the destination floor is silent until we reach it.
    if(!night&&s.motion!==s.goal){
     s.motion=s.goal;
     if(p&&(!ride||ride.from===s)){
      if(s.goal&&!s.t&&!inside(s,p))walkSound?.('ding');
      walkSound?.(s.goal?'open':'close');
     }
    }
    const speed=!night?1.58:s.glass?(s.goal?1.55:1.25):.98;
    const t=night?s.phase:s.t;
    const phase=ride?.watcher&&ride.from===s?ride.watcher.close(dt):
     s.goal?Math.min(1,t+dt*speed):Math.max(0,t-dt*speed);
    s.phase=phase;
    slide(s,night?phase*phase*(3-2*phase):phase);
    changed=true;
   }
   if(s.t!==s.goal)active=true;
  }
  if(ride&&ride.from.t===0&&ride.to.t===0){
   if(!ride.time)emit('motor',ride.from);
   ride.time+=dt;
   const {duration}=ride;
   if(!ride.from.glass){
    const level=Math.round(MathUtils.lerp(ride.from.level,ride.to.level,Math.min(1,ride.time/duration)));
    if(level!==ride.level){if(night)ride.from.indicators.level(level);ride.level=level;changed=true;}
   }
   if(ride.time>=duration){
    const s=ride.to;
    freeLook=!!ride.freeLook;
    park();
    Object.assign(p,at(s,-s.depth*.55),{yaw:ride.freeLook?p.yaw:Math.PI-s.yaw});
    delete p.portal;delete p.zone;delete p.floor;
    s.goal=1;ride=null;arrived=s;active=true;changed=true;
    if(night){s.hold=8;emit('arrive',s);emit('ding',s);emit('open',s);}
    else walkSound?.('ding');
   }else if(ride.from.glass){
    lookBack=panorama(p,ride.time/duration);
    changed=true;
   }
  }
  return {changed,arrived,freeLook,lookBack,active:active||!!ride,travel:!!ride?.time};
 }
 function reset(){
  park();ride=null;escapeTime=-1;called=false;
  for(const s of stops.values()){
   s.goal=s.wait=s.hold=s.phase=s.motion=0;
   if(s.t)slide(s,0);
   if(s.indicators){s.indicators.call.visible=false;s.indicators.level(null);}
  }
 }
 const ray=new Raycaster(),uv=new Vector2(),keyCenter=new Vector3();
 function closeButton(s){
  return s.indicators.button.getWorldPosition(new Vector3());
 }
 function targeted(s,p,camera){
  return inside(s,p)&&hit(s,p,camera)==='close';
 }
 function hit(s,p,camera,rect,x,y,touch=false){
  if(ride)return;
  camera.updateMatrixWorld();
  ray.setFromCamera(rect?uv.set(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height):uv.set(0,0),camera);
  const inCab=inside(s,p);
  // Keyboard, locked mouse and direct taps use the same visible key face.
  if(night&&inCab){
   if(s===left)return;
   const key=s.indicators.button;
   if(ray.intersectObject(key,false).length)return 'close';
   // Keep direct finger taps usable when the key projects to a few pixels.
   // Aiming with the crosshair still requires the actual button face.
   if(touch&&rect){
    key.getWorldPosition(keyCenter).project(camera);
    if(keyCenter.z>=(camera.reversedDepth?0:-1)&&keyCenter.z<=1&&Math.abs(keyCenter.x)<=1&&Math.abs(keyCenter.y)<=1&&
       Math.hypot((keyCenter.x-uv.x)*rect.width/2,(keyCenter.y-uv.y)*rect.height/2)<=22)return 'close';
   }
   return;
  }
  // Test the opening in sill coordinates. The moving leaves and the
  // surveyed call button can be in different render layers.
  const {origin:o,direction:v}=ray.ray;
  const d=depth(s,o.x,o.z);
  const t=((inCab?-.197:s.id==='h4-6'?.126:.056)-d)/(v.x*s.sin+v.z*s.cos);
  if(!(t>0&&t<5.5))return;
  const yAt=o.y+t*v.y-s.y,u=across(s,o.x+t*v.x,o.z+t*v.z);
  if(inCab)return s.cab.panelAt(u,yAt);
  const offset=Math.abs(u)-s.width/2;
  if((offset<=0&&yAt>0&&yAt<s.height)||(offset>0&&offset<=.58&&yAt>.76&&yAt<1.68))
   return s.goal?'close':'open';
 }
 return {near,inside,blocks,step,action,use,hit,closeButton,targeted,reset,setNight,
  get rightOpen(){return !!right?.goal;},
  get canLook(){return !!night&&ride?.from.id==='h4-6';},
  look(){if(this.canLook)ride.freeLook=true;},
  get level(){return ride?.level??ride?.from.level;},get riding(){return !!ride;}};
}
