import {CatmullRomCurve3,Vector3} from 'three';
import {outerLane,offset,bearing,slope} from './street-fronts-v63.mjs';

// Distances increase in the direction of travel. The painted stop bars
// are 5.46 m from the crossing on the original (outer) lane. The inside
// of this bend is shorter, so convert those metres to each lane's arc.
function lane(v,cruise){
 const west=v<15.406,spans=outerLane.length-1;
 const points=outerLane.map((p,i)=>offset(new Vector3(...p),bearing(i*4,v),v));
 const road=new CatmullRomCurve3(west?points.reverse():points);
 road.arcLengthDivisions=spans*8;
 const lengths=road.getLengths(),at=i=>lengths[(west?spans-i:i)*8];
 const cross=at(13),prev=west?14:12;
 const outer=new Vector3(...outerLane[13]).distanceTo(new Vector3(...outerLane[prev]));
 const line=cross-5.46*(cross-at(prev))/outer;
 return {road,length:road.getLength(),v,cruise,west,line,cross,platform:at(18)};
}

const rear=new Vector3(),front=new Vector3(),ahead=new Vector3();
function place(car){
 const {road,length,west,v}=car.lane;
 const back=car.bus?2.2625:1.421,nose=car.bus?3.1375:1.421;
 road.getPointAt((car.d-back)/length,rear);
 road.getPointAt((car.d+nose)/length,front);
 car.position.lerpVectors(rear,front,back/(nose+back));
 front.sub(rear);
 const run=Math.hypot(front.x,front.z);
 car.dx=front.x/run;car.dz=front.z/run;
 car.yaw=Math.atan2(-front.z,front.x);
 car.pitch=Math.atan2(front.y,run);
 const sign=west?-1:1;
 car.roll=sign*Math.atan(slope(car.position.x+sign*car.dz*v));
}
function vehicle(track,d,bus=false,driver=0){
 const car={lane:track,d,bus,position:new Vector3(),speed:bus?Math.sqrt(36*1.78):track.cruise,
  accel:bus?1.48:1.84+.62*driver,buffer:.73+.5*driver,
  half:bus?5.51:2.4,width:bus?1.54:1.21,height:bus?3.53:1.87,braking:false,committed:false};
 place(car);
 return car;
}
function touches(car,x,y,z){
 const p=car.position,u=x-p.x,v=z-p.z;
 return y>p.y-1.64&&y<p.y+car.height&&
  Math.abs(u*car.dx+v*car.dz)<car.half+.27&&Math.abs(v*car.dx-u*car.dz)<car.width;
}
function pedestrian(car,[x,y,z]){
 const p=car.position,dist=(x-p.x)*car.dx+(z-p.z)*car.dz;
 if(dist>0&&dist<42&&car.d+dist<car.lane.length){
  // Project onto the upcoming curve, not the tangent through the sidewalk.
  car.lane.road.getPointAt((car.d+dist)/car.lane.length,ahead);
  if(y>ahead.y-1.65&&y<ahead.y+car.height&&Math.hypot(x-ahead.x,z-ahead.z)<car.width+.06){
   // Keep the zebra clear when a walker is still crossing on green.
   const line=car.lane.line-car.d-car.half-car.buffer;
   if(line>=-.001&&Math.abs(car.d+dist-car.lane.cross)<4)return line;
   return Math.max(0,dist-car.half-.69);
  }
 }
 return Infinity;
}

export const dwell=5.5;
export function createTraffic(){
 const route=lane(13.152,10.4),bus=vehicle(route,route.platform-18,true);
 bus.wait=0;bus.served=false;
 const fleet=[bus];
 // Cars keep their neighbours when wrapping round behind the bridge.
 for(const [v,speed,lead] of [[3.288,10.8,17],[6.576,11.7,53],[20.948,11.5,31],[27.524,10.1,5]]){
  const track=lane(v,speed),loop=track.length-12;
  let first,last;
  for(let i=0;i<7;i++){
   const car=vehicle(track,6+(track.line-lead-i*loop/7-6+loop)%loop,false,(fleet.length*5%13)/12);
   fleet.push(car);
   if(last)car.leader=last;else first=car;
   last=car;
  }
  first.leader=last;
 }
 let clock=0,previous='green';
 function phase(){
  if(clock<4||clock>=21)return 'green';
  if(clock<7)return 'yellow';
  if(clock<8.5||clock>=20)return 'clear';
  return 'red';
 }
 function advance(car,dt,walker,signal){
  const {lane,d,speed,leader}=car;
  const decel=car.bus?1.78:3.25;
  const toLine=lane.line-d-car.half-car.buffer;
  if(signal==='green')car.committed=false;
  // Only finish crossing on yellow if stopping would require hard braking.
  else if(signal==='yellow'&&previous==='green'&&toLine<speed*speed/(2*decel)&&
          toLine<(7-clock)*speed)car.committed=true;
  let room=signal!=='green'&&!car.committed&&toLine>=-.001?toLine:Infinity;
  if(car.bus&&!bus.served)room=Math.min(room,lane.platform-d);
  if(leader){
   const gap=leader.d-d+(leader.d<d?lane.length-12:0)-6.64;
   // Respect the rear bumper even if the leader brakes immediately.
   room=Math.min(room,gap+Math.max(0,leader.speed*leader.speed/(2*decel)-leader.speed*.88));
  }
  if(walker)room=Math.min(room,pedestrian(car,walker));
  room=Math.max(0,room);
  let next=car.wait?0:Math.min(speed+car.accel*dt,lane.cruise,Math.sqrt(2*decel*room));
  const step=Math.min(room,(speed+next)*.5*dt);
  if(step){
   car.d=d+step;
   if(car.d>=lane.length-6){
    car.d-=lane.length-12;
    car.committed=false;
    if(car.bus)bus.served=false;
   }
   place(car);
   if(walker&&touches(car,...walker)){
    car.d=d;next=0;place(car);
   }
  }
  if(car.bus){
   if(!bus.served&&bus.d>=route.platform-.001){bus.served=true;bus.wait=dwell;}
   bus.wait=Math.max(0,bus.wait-dt);
  }
  if(room<=step||car.wait)next=0;
  car.braking=!next||next<speed-.001;
  car.speed=next;
 }
 function step(dt,walker){
  // Bound movement between collision checks even on a throttled tab.
  while(dt>0){
   const h=Math.min(dt,.07),signal=phase();
   for(const car of fleet)advance(car,h,walker,signal);
   previous=signal;clock=(clock+h)%28;dt-=h;
  }
 }
 function blocks(x,y,z){
  for(const car of fleet)if(touches(car,x,y,z))return true;
  return false;
 }
 return {fleet,step,blocks,phase};
}
