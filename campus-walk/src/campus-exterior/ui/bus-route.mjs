import {CatmullRomCurve3,Sphere,Vector3} from 'three';
import {createSeoulBus} from './seoul-bus.mjs';
import {busLane,slope} from './street-fronts-v63.mjs';

// Westbound along Gyeongin-ro. Distances are measured along the road, not
// along the X axis, so speed and wheel travel stay constant through bends.
const cruise=10.4,accel=1.48,decel=1.78,dwell=5.5;
const front=3.1375,rear=2.2625;

export function createBusRoute(scene,schedule){
 const road=new CatmullRomCurve3(busLane.map(v=>new Vector3(...v)).reverse());
 // Stop 17-007 is on the median. Sample each span at an integer number
 // of intervals so the stop distance lands exactly on the platform knot.
 const platform=18,spans=busLane.length-1;
 road.arcLengthDivisions=spans*8;
 const stop=road.getLengths()[(spans-platform)*8];
 const length=road.getLength(),a=new Vector3(),b=new Vector3();
 const at=(d,target)=>road.getPointAt(d/length,target);
 const {body,wheels,radius,brake,setDoors}=createSeoulBus();
 // Keep the bus out of the cached static depth image used by moving doors.
 body.traverse(o=>{if(o.isMesh)o.layers.set(1);});
 body.visible=false;
 scene.add(body);
 const bounds=new Sphere(new Vector3(),6.35);
 let distance=stop-18,speed=Math.sqrt(36*decel),served=false,waiting=0,doors=0;
 let dx=0,dz=0,previous=0,timer,started=false;
 function place(){
  // Both axles sit on the sampled road, even where the bridge grade changes.
  at(distance-rear,a);at(distance+front,b);
  body.position.lerpVectors(a,b,rear/(front+rear));
  b.sub(a);
  const run=Math.hypot(b.x,b.z);
  dx=b.x/run;dz=b.z/run;
  // The road's transverse grade is measured from the outer lane.
  const roll=-Math.atan(slope(body.position.x-dz*13.152));
  body.rotation.set(roll,Math.atan2(-dz,dx),Math.atan2(b.y,run),'YZX');
  bounds.center.copy(body.position);bounds.center.y+=1.68;
  for(const wheel of wheels)wheel.rotation.z=-distance/radius;
 }
 place();
 function blocks(x,y,z){
  const p=body.position,u=x-p.x,v=z-p.z;
  return !scene.userData.nightGame&&y>p.y-1.64&&y<p.y+3.53&&
   Math.abs(u*dx+v*dz)<5.78&&Math.abs(v*dx-u*dz)<1.54;
 }
 function advance(dt,walker){
  let room=served?Infinity:stop-distance;
  if(walker){
   const [x,y,z]=walker,p=body.position;
   const ahead=(x-p.x)*dx+(z-p.z)*dz;
   if(ahead>0&&ahead<42&&distance+ahead<length){
    // Use the future centreline, so pedestrians on the curved sidewalk
    // do not trigger a stop. Keep the bumper clear of a crossing walker.
    at(distance+ahead,a);
    if(y>a.y-1.65&&y<a.y+3.53&&Math.hypot(x-a.x,z-a.z)<1.56)
     room=Math.min(room,Math.max(0,ahead-6.15));
   }
  }
  const limit=Math.sqrt(2*decel*room);
  let next=waiting?0:Math.min(cruise,speed+accel*dt,limit);
  const step=Math.min(room,(speed+next)*.5*dt);
  if(step){
   const old=distance;
   distance=distance+step>=length-6?6:distance+step;
   place();
   // The rear corner swings outward on the bend. Do not push through
   // someone approaching from the side, even on a slow frame.
   if(walker&&blocks(...walker)){
    distance=old;next=0;place();
   }
  }
  if(!served&&distance>=stop-.001){
   served=true;waiting=dwell;
  }else if(distance<stop-.001)served=false;
  speed=waiting?0:next;
  brake.color.setHex(!speed||limit<cruise?0xff3422:0x931f24);
  waiting=Math.max(0,waiting-dt);
  const open=Math.max(0,Math.min(1,(dwell-waiting-.33)/.7,(waiting-.48)/.7));
  if(open!==doors){
   doors=open;
   setDoors(open*open*(3-2*open));
  }
 }
 function update(cam,frustum,walkPosition,zone){
  clearTimeout(timer);
  const eye=cam.position;
  if(scene.userData.nightGame||document.hidden||eye.y>82||eye.z< -25&&eye.x<125||
     zone?.startsWith('floor:')&&(eye.z< -16||!started)){
   body.visible=false;previous=0;return;
  }
  if(!started&&(bounds.center.distanceTo(eye)>110||eye.z<0&&!frustum.intersectsSphere(bounds)))return;
  started=true;
  const walker=walkPosition?.split(',').map(Number);
  // Off screen, only advance the simulation. Do not wake the WebGL
  // renderer until the bus actually enters the current camera frustum.
  function tick(poll){
   if(document.hidden||scene.userData.nightGame){previous=0;return;}
   const now=performance.now();
   if(previous)advance(Math.min(.32,(now-previous)/1000),walker);
   previous=now;
   const range=bounds.center.distanceTo(eye);
   body.visible=range<155&&frustum.intersectsSphere(bounds);
   if(!body.visible){
    timer=setTimeout(()=>tick(true),180);
    return;
   }
   body.updateMatrixWorld(true);
   if(poll)schedule();
   else timer=setTimeout(schedule,range<50?16:range<95?34:65);
  }
  tick(false);
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
 return {update,blocks};
}
