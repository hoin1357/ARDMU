import {Sphere,Vector3} from 'three';
import {createSeoulBus} from './seoul-bus.mjs';
import {createCars} from './seoul-cars.mjs';
import {createTrafficSignals} from './traffic-signals.mjs';
import {createTraffic,dwell} from './traffic.mjs';

export function createBusRoute(scene,schedule){
 const {fleet,step,blocks,phase}=createTraffic();
 // Anchor the opening view to the approach and crossing, never to a moving vehicle.
 const {position,lane}=fleet[0];
 const approach=[position.clone(),lane.road.getPointAt(lane.cross/lane.length)];
 const cars=createCars(scene,fleet.length-1);
 const signals=createTrafficSignals(scene);
 const {body,wheels,radius,brake,setDoors}=createSeoulBus();
 // Keep moving geometry out of the cached static depth image.
 body.traverse(o=>{if(o.isMesh)o.layers.set(1);});
 body.visible=false;
 scene.add(body);
 const bounds=new Sphere(new Vector3()),crossing=new Sphere(new Vector3(59,3,33),22);
 let previous=0,timer,doors=0,light;
 function showBus(bus){
  body.visible=true;
  body.position.copy(bus.position);
  body.rotation.set(bus.roll,bus.yaw,bus.pitch,'YZX');
  for(const wheel of wheels)wheel.rotation.z=-bus.d/radius;
  brake.color.setHex(bus.braking?0xff3422:0x931f24);
  const open=Math.max(0,Math.min(1,(dwell-bus.wait-.33)/.7,(bus.wait-.48)/.7));
  if(open!==doors){
   doors=open;
   setDoors(open*open*(3-2*open));
  }
  body.updateMatrixWorld(true);
 }
 function update(cam,frustum,walkPosition,zone){
  clearTimeout(timer);
  const eye=cam.position;
  // The same stretch of road stays populated when zooming out, changing
  // building or flying over it. Only ground-level walks need a distance cap.
  const overview=!cam.userData.walk||zone==='flight';
  if(scene.userData.nightGame||document.hidden||zone?.startsWith('floor:')&&eye.z< -16){
   body.visible=false;previous=0;cars.begin();cars.end();return;
  }
  const walker=walkPosition?.split(',').map(Number);
  // One clock for both directions, the bus and the lights. With no
  // visible motion, poll the simulation without waking the renderer.
  function tick(poll){
   if(document.hidden||scene.userData.nightGame){previous=0;return;}
   const now=performance.now();
   if(previous)step(Math.min(.32,(now-previous)/1000),walker);
   previous=now;
   const signal=phase(),change=light!==signal&&frustum.intersectsSphere(crossing);
   if(!poll){
    if(light!==signal){signals.set(signal);light=signal;}
    body.visible=false;
    cars.begin();
   }
   let nearest=Infinity;
   for(let i=0;i<fleet.length;i++){
    const car=fleet[i],range=car.position.distanceToSquared(eye);
    if(!overview&&range>310*310)continue;
    bounds.center.copy(car.position);bounds.center.y+=car.bus?1.68:.86;
    bounds.radius=car.bus?6.35:2.85;
    if(!frustum.intersectsSphere(bounds))continue;
    if(car.speed||car.bus&&car.wait)nearest=Math.min(range,nearest);
    if(!poll){
     if(car.bus)showBus(car);
     else cars.put(i-1,car.position,car.yaw,car.pitch,car.roll,car.braking,car.d);
    }
   }
   if(!poll)cars.end();
   if(!Number.isFinite(nearest)&&!change)timer=setTimeout(()=>tick(true),160);
   else if(poll)schedule();
   else timer=setTimeout(schedule,nearest<50*50?16:nearest<95*95?34:65);
  }
  tick(false);
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();});
 return {approach,update,blocks:(x,y,z)=>!scene.userData.nightGame&&blocks(x,y,z)};
}
