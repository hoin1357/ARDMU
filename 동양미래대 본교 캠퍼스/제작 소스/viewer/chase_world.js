import { PLAZA_START, PLAZA_ZONES } from './chase_route.js';

const RUN_SPEED = 8;
const CHASE_SPEED = 3.6;
const RADIUS = .30;
const RING_RADIUS = 2.15;
const STEP = .40;
const HEAD_START = 4;
const EYE = 1.14;
const PHOTO_TURN_TIME = .46;
const ORBIT_RETURN_TIME = .26;
const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

function makeRing(T) {
  const group = new T.Group();
  group.name = '촬영 지점 · 바닥의 빛';
  const shader = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      void main() {
        vec2 p = (vUv-.5)*2.;
        float r = length(p);
        float rim = abs(r-.80);
        float pulse = .85+.15*sin(time*3.);
        float fringe = exp(-rim*17.)*.54;
        float line = 1.-smoothstep(.007,.020,rim);
        float inner = (1.-smoothstep(.002,.009,abs(r-.733)))*.65;
        float core = (1.-smoothstep(.65,.8,r))*.075;
        float dash = smoothstep(.19,.25,cos(atan(p.y,p.x)*24.));
        float ticks = dash*(1.-smoothstep(.006,.013,abs(r-.87)))*.55;
        vec3 color = mix(vec3(1.,.40,.075),vec3(1.,.93,.65),max(line,inner)*.89);
        float alpha = (line+inner+fringe+ticks+core)*pulse;
        if(alpha<.012) discard;
        gl_FragColor=vec4(color,min(1.,alpha));
        #include <colorspace_fragment>
      }`
  });
  const disc = new T.Mesh(new T.PlaneGeometry(RING_RADIUS*2/.8,RING_RADIUS*2/.8), shader);
  disc.rotation.x = -Math.PI/2;
  group.add(disc);
  // A translucent column makes the single active ring visible above low planting.
  const columnMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false,
    vertexShader: 'varying float h; void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying float h; void main(){gl_FragColor=vec4(1.,.70,.20,.105*(1.-h)*(1.-h));
      #include <colorspace_fragment>
    }`
  });
  const column = new T.Mesh(new T.CylinderGeometry(RING_RADIUS*.91,RING_RADIUS,2.2,72,1,true),columnMat);
  column.position.y=1.10;
  group.add(column);
  return { group, update(t){ shader.uniforms.time.value=t; }, dispose(){
    for(const child of group.children){child.geometry.dispose(); child.material.dispose();}
  }};
}

export function createChaseWorld({ THREE:T, scene, camera, walk, actors }) {
  const {human,mascot} = actors;
  const ring = makeRing(T);
  const root = new T.Group();
  root.name='잔디광장 촬영 추격전';
  root.add(human,mascot,ring.group);
  root.visible=false;
  scene.add(root);

  const player=human.position, pursuer=mascot.position;
  const targetCam=new T.Vector3(), targetLook=new T.Vector3(), currentLook=new T.Vector3();
  const direction=new T.Vector3(), projected=new T.Vector3(), screenUp=new T.Vector3(), screenRight=new T.Vector3();
  const catchCam=new T.Vector3(), catchLook=new T.Vector3();
  const facePoint=new T.Vector3(), focusRotation=new T.Quaternion(), focusPosition=new T.Vector3();
  const ray=new T.Raycaster();
  const zones=PLAZA_ZONES.map(zone=>({...zone,y:floorAt(zone.x,zone.z)}));
  const breadcrumbs=[];
  const trailPoint=new T.Vector3(), headDirection=new T.Vector3();
  let phase='off', phaseTime=0, total=0, index=0, remaining=0;
  let yaw=0, pitch=.48, grounded=true, verticalSpeed=0, flying=false;
  let heldFor=0, spaceWasDown=false, speed=0, monsterSpeed=0, photoHold=0;
  let previousFov=camera.fov, trailClock=0, direct=false;
  let zoneFocus=false,focusedIndex=-1,focusAge=0,returnAge=ORBIT_RETURN_TIME;

  function floorAt(x,z) {
    const datum=walk.spawn('main')?.y ?? 12.92;
    const y=walk.height(x,z,datum+STEP);
    if(!Number.isFinite(y))throw Error('잔디광장 촬영 위치의 지면을 찾을 수 없습니다.');
    return y;
  }
  function setPhase(value){phase=value; phaseTime=0;}
  function setFov(fov){
    if(Math.abs(camera.fov-fov)<.01)return;
    camera.fov=fov; camera.updateProjectionMatrix();
  }
  function canRun(){return phase==='countdown'||phase==='chase';}
  function grinProgress(){
    if(phase==='off'||phase==='idle')return 0;
    return phase==='countdown'?clamp((HEAD_START-remaining)/3,0,1):1;
  }
  function showRing(){
    ring.group.visible=canRun()&&index<zones.length;
    if(ring.group.visible){
      const zone=zones[index];
      ring.group.position.set(zone.x,zone.y+.052,zone.z);
    }
  }
  function distanceToZone(){
    if(index>=zones.length)return 0;
    return Math.hypot(zones[index].x-player.x,zones[index].z-player.z);
  }
  function insideZone(){
    return canRun() && grounded && index<zones.length && distanceToZone()<=RING_RADIUS &&
      Math.abs(zones[index].y-player.y)<.38;
  }
  function placeCamera(anchor,dir,reach){
    direction.copy(dir).normalize();
    const legal=walk.cameraDistance(anchor,direction,reach);
    targetCam.copy(anchor).addScaledVector(direction,Math.max(.08,legal));
    const floor=walk.height(targetCam.x,targetCam.z,Math.max(anchor.y+.2,targetCam.y+.16));
    if(Number.isFinite(floor))targetCam.y=Math.max(targetCam.y,floor+.13);
  }
  function applyCamera(snap,dt){
    if(snap){
      camera.position.copy(targetCam); currentLook.copy(targetLook);
    } else {
      camera.position.lerp(targetCam,ease(10,dt));
      currentLook.lerp(targetLook,ease(12,dt));
    }
    camera.lookAt(currentLook); camera.updateMatrixWorld();
  }
  function captureFace(){
    const a=mascot.rotation.y, s=Math.sin(a), c=Math.cos(a);
    targetLook.copy(pursuer); targetLook.y+=EYE+.18;
    direction.set(s+.055*c,.055,c-.055*s);
    const fitted=2.38*Math.max(1,.94/Math.max(.25,camera.aspect));
    placeCamera(targetLook,direction,fitted);
    setFov(46);
  }
  function framePair(blend){
    const growth=grinProgress();
    const front=.35+.26*growth;
    mascot.rotation.y=Math.atan2(camera.position.x-pursuer.x,camera.position.z-pursuer.z);
    facePoint.set(pursuer.x+Math.sin(mascot.rotation.y)*front,
      pursuer.y+EYE-.10+.24*growth,pursuer.z+Math.cos(mascot.rotation.y)*front);
    camera.lookAt(facePoint);
    // Leave room on the right for the student's shoulder. This is a pan at
    // the current lens position; neither the focal length nor the zoom changes.
    const halfHeight=Math.tan(T.MathUtils.degToRad(camera.fov/2));
    camera.rotateY(-Math.atan(.18*camera.aspect*halfHeight));
    if(blend<1)camera.quaternion.slerp(focusRotation,1-blend);
    camera.updateMatrixWorld();
    actors.framePhotoView(camera,blend);
  }
  function releaseFocus(){
    if(!zoneFocus)return;
    zoneFocus=false;
    returnAge=0;
    actors.endPhotoView();
  }
  function checkFocus(steering){
    if(!insideZone()){releaseFocus();return;}
    if(focusedIndex===index)return;
    focusedIndex=index;
    if(steering)return;
    focusRotation.copy(camera.quaternion);
    focusPosition.copy(camera.position);
    actors.beginPhotoView(camera);
    focusAge=0;zoneFocus=true;
  }
  function followCamera(snap,dt){
    if(phase==='caught'){
      targetCam.copy(catchCam); targetLook.copy(catchLook);
      applyCamera(snap||phaseTime>.34,dt);
      return;
    }
    if(zoneFocus){
      camera.position.copy(focusPosition);
      focusAge=Math.min(PHOTO_TURN_TIME,focusAge+dt);
      const t=focusAge/PHOTO_TURN_TIME;
      framePair(t*t*(3-2*t));
      return;
    }
    // Only the player controls orbit angles. Pull in the camera if the segment
    // from the student's shoulder to the desired position intersects a wall.
    const ct=Math.cos(pitch);
    direction.set(-Math.sin(yaw)*ct,Math.sin(pitch),Math.cos(yaw)*ct);
    targetLook.copy(player);targetLook.y+=1.08;
    const reach=4.75*clamp(1+(1-camera.aspect)*.38,1,1.29);
    placeCamera(targetLook,direction,reach);
    if(returnAge<ORBIT_RETURN_TIME){
      // The runner may have kept moving while the lens was planted.
      returnAge=Math.min(ORBIT_RETURN_TIME,returnAge+dt);
      const t=returnAge/ORBIT_RETURN_TIME;
      targetCam.lerp(focusPosition,1-t*t*(3-2*t));
    }
    applyCamera(true,dt);
  }
  function look(deltaYaw,deltaPitch){
    if(phase!=='idle'&&!canRun())return;
    if((Number.isFinite(deltaYaw)&&deltaYaw!==0)||(Number.isFinite(deltaPitch)&&deltaPitch!==0))releaseFocus();
    yaw=wrap(yaw+(Number.isFinite(deltaYaw)?deltaYaw:0));
    pitch=clamp(pitch+(Number.isFinite(deltaPitch)?deltaPitch:0),-.53,1.42);
    followCamera(true,0);
  }
  function startPositions() {
    for(const [object,coords] of [[human,PLAZA_START.human],[mascot,PLAZA_START.mascot]]){
      object.position.set(coords[0],floorAt(...coords),coords[1]);
    }
    yaw=Math.atan2(zones[0].x-player.x,player.z-zones[0].z);
    pitch=.48;
    human.rotation.y=Math.atan2(pursuer.x-player.x,pursuer.z-player.z);
    mascot.rotation.y=Math.atan2(player.x-pursuer.x,player.z-pursuer.z);
  }
  function reset(){
    if(phase==='off')previousFov=camera.fov;
    setFov(55);
    setPhase('idle'); total=0;index=0;remaining=0;grounded=true;flying=false;
    verticalSpeed=0; heldFor=0;spaceWasDown=false;speed=0;monsterSpeed=0;photoHold=0;
    breadcrumbs.length=0;trailClock=0;direct=false;releaseFocus();focusedIndex=-1;
    returnAge=ORBIT_RETURN_TIME;
    actors.reset(); startPositions(); root.visible=true; human.visible=true;mascot.visible=true;
    breadcrumbs.push(player.clone());
    showRing();actors.update(0,{phase,humanSpeed:0,mascotSpeed:0,elapsed:0,flying:false});
    followCamera(true,0);
    return state();
  }
  function hitMascot(ndcX,ndcY){
    if(phase!=='idle')return false;
    root.updateMatrixWorld(true);
    ray.setFromCamera({x:ndcX,y:ndcY},camera);
    return ray.intersectObject(mascot,true).length>0;
  }
  function awaken(){
    if(phase!=='idle')return false;
    setPhase('countdown'); remaining=HEAD_START;
    showRing();checkFocus(false);followCamera(true,0);
    return true;
  }
  function moveStep(point,dx,dz,radius,onGround){
    if(Math.abs(dx)+Math.abs(dz)<.000001)return false;
    const x=point.x+dx,z=point.z+dz;
    if(walk.blocked(x,z,point.y,radius,onGround))return false;
    const y=walk.landingHeight(x,z,point.y,radius,onGround?STEP:0);
    if(!Number.isFinite(y))return false;
    point.x=x;point.z=z;
    if(onGround && y>=point.y-.20)point.y=y;
    return true;
  }
  function slide(point,dx,dz,radius,onGround){
    if(moveStep(point,dx,dz,radius,onGround))return;
    moveStep(point,dx,0,radius,onGround);
    moveStep(point,0,dz,radius,onGround);
  }
  function playerStep(dt,input){
    let strafe=clamp(Number(input.x)||0,-1,1),forward=clamp(Number(input.y)||0,-1,1);
    const norm=Math.max(1,Math.hypot(strafe,forward));
    strafe/=norm;forward/=norm;
    const sin=Math.sin(yaw), cos=Math.cos(yaw);
    const dx=(sin*forward+cos*strafe)*RUN_SPEED*dt;
    const dz=(-cos*forward+sin*strafe)*RUN_SPEED*dt;
    const px=player.x,pz=player.z;
    slide(player,dx,dz,RADIUS,grounded);
    speed=Math.hypot(player.x-px,player.z-pz)/Math.max(dt,.0001);
    if(speed>.12){
      const angle=Math.atan2(player.x-px,player.z-pz);
      human.rotation.y+=wrap(angle-human.rotation.y)*ease(15,dt);
    }
    const jump=Boolean(input.fly);
    if(jump&&!spaceWasDown && grounded){grounded=false;verticalSpeed=5.4;}
    heldFor=jump?heldFor+dt:0;spaceWasDown=jump;
    if(jump && heldFor>.19){grounded=false;flying=true;verticalSpeed=Math.min(6.4,Math.max(0,verticalSpeed)+20*dt);}
    else if(!jump&&flying){flying=false;verticalSpeed=0;}
    const floor=walk.landingHeight(player.x,player.z,player.y,RADIUS,grounded?STEP:0);
    if(!Number.isFinite(floor))return;
    if(grounded && floor<player.y-.20)grounded=false;
    if(!grounded){
      if(!flying)verticalSpeed-=16.5*dt;
      const next=player.y+verticalSpeed*dt;
      if(verticalSpeed>0){
        player.y=walk.limitAscent(player.x,player.z,player.y,next,RADIUS);
        if(player.y<next-.001)verticalSpeed=0;
      }else if(next<=floor+.001){
        player.y=floor; grounded=true;verticalSpeed=0;flying=false;
      }else player.y=next;
    }
  }
  function openSegment(to) {
    const distance=pursuer.distanceTo(to);
    if(distance>22)return false;
    const count=Math.max(1,Math.ceil(distance/.50));
    for(let i=1;i<=count;i++){
      trailPoint.lerpVectors(pursuer,to,i/count);
      if(walk.blocked(trailPoint.x,trailPoint.z,trailPoint.y,.28,false))return false;
    }
    return true;
  }
  function hunt(dt){
    if(phaseTime>1 && player.distanceToSquared(pursuer)<.88*.88 && openSegment(player)){
      releaseFocus();
      setPhase('caught');photoHold=0;speed=0;monsterSpeed=0;human.visible=false;
      if(player.distanceToSquared(pursuer)>.001)
        mascot.rotation.y=Math.atan2(player.x-pursuer.x,player.z-pursuer.z);
      captureFace();catchCam.copy(targetCam);catchLook.copy(targetLook);showRing();
      return;
    }
    // Retain the player's actual trajectory around geometry. When the straight
    // segment is clear the chaser can cut a corner, otherwise it follows the path.
    const last=breadcrumbs[breadcrumbs.length-1];
    if(!last||last.distanceToSquared(player)>.62*.62)breadcrumbs.push(player.clone());
    trailClock-=dt;
    if(trailClock<=0){
      trailClock=.16;
      direct=openSegment(player);
      if(direct && breadcrumbs.length>1)breadcrumbs.splice(0,breadcrumbs.length-1);
      else if(breadcrumbs.length>1200)breadcrumbs.splice(0,breadcrumbs.length-1200);
    }
    while(breadcrumbs.length && pursuer.distanceToSquared(breadcrumbs[0])<.46*.46)breadcrumbs.shift();
    const target=direct?player:(breadcrumbs[0]||player);
    const acceleration=clamp(phaseTime,0,1);
    const limit=CHASE_SPEED*acceleration*acceleration*(3-2*acceleration);
    headDirection.subVectors(target,pursuer);
    const range=headDirection.length();
    if(range<.001){monsterSpeed=0;return;}
    headDirection.multiplyScalar(Math.min(1,limit*dt/range));
    const px=pursuer.x,pz=pursuer.z;
    const floor=walk.landingHeight(px,pz,pursuer.y,.28,STEP);
    const onGround=Number.isFinite(floor)&&Math.abs(pursuer.y-floor)<.2&&target.y<=pursuer.y+.45;
    if(headDirection.y>.001){
      pursuer.y=walk.limitAscent(px,pz,pursuer.y,pursuer.y+headDirection.y,.28);
    }
    slide(pursuer,headDirection.x,headDirection.z,.28,onGround);
    const support=walk.landingHeight(pursuer.x,pursuer.z,pursuer.y,.28,onGround?STEP:0);
    if(Number.isFinite(support))pursuer.y=Math.max(support,pursuer.y+Math.min(0,headDirection.y));
    monsterSpeed=Math.hypot(pursuer.x-px,pursuer.z-pz)/Math.max(dt,.0001);
    if(monsterSpeed>.08){
      const angle=Math.atan2(pursuer.x-px,pursuer.z-pz);
      mascot.rotation.y+=wrap(angle-mascot.rotation.y)*ease(12,dt);
    }
  }
  function photograph(capture){
    if(!insideZone()||photoHold>0)return false;
    const shot={index,name:zones[index].name,count:zones.length};
    const facing=mascot.rotation.y;
    let captured=false;
    if(!zoneFocus)actors.beginPhotoView(camera);
    try{
      framePair(1);
      capture?.(shot);captured=true;
    }finally{
      mascot.rotation.y=facing;
      if(zoneFocus){if(captured)releaseFocus();}
      else actors.endPhotoView();
      followCamera(true,0);
    }
    photoHold=.15;index++;
    if(index===zones.length)setPhase('won');
    showRing();return true;
  }
  function state(){
    const zone=zones[index];
    let bearing=0;
    if(zone){
      // Project into the horizontal camera frame. This also points correctly
      // to a target behind the lens, where ordinary screen projection flips.
      camera.getWorldDirection(screenUp); screenUp.y=0; screenUp.normalize();
      screenRight.crossVectors(screenUp,camera.up).normalize();
      projected.set(zone.x-player.x,0,zone.z-player.z);
      bearing=Math.atan2(projected.dot(screenRight),projected.dot(screenUp));
    }
    return {phase,yaw,pitch,zoneFocus,countdown:phase==='countdown'?Math.max(1,Math.ceil(remaining-1e-8)):0,
      inside:insideZone(),zoneIndex:index,zoneCount:zones.length,zoneName:zone?.name??'',
      zoneDistance:distanceToZone(),bearing,distance:player.distanceTo(pursuer),flying,
      caughtTime:phase==='caught'?phaseTime:0,human:player,mascot:pursuer};
  }
  function tick(delta,input={},wallDt=delta){
    if(phase==='off')return state();
    const dt=clamp(Number(delta)||0,0,.12);
    const steering=Boolean(input.turn||input.tilt);
    if(phase==='idle'||canRun()){
      if(steering)releaseFocus();
      yaw=wrap(yaw+clamp(Number(input.turn)||0,-1,1)*2.15*dt);
      pitch=clamp(pitch+clamp(Number(input.tilt)||0,-1,1)*1.4*dt,-.53,1.42);
    }
    const steps=Math.max(1,Math.ceil(dt/.022)), sub=dt/steps;
    // Physics is capped after a slow frame. Countdown uses visible, active
    // wall time so a slow device still gets four real seconds to escape.
    const wallStep=Math.max(0,Number.isFinite(wallDt)?wallDt:dt)/steps;
    for(let n=0;n<steps;n++){
      let simStep=sub;
      if(phase==='idle'&&simStep>0){
        playerStep(simStep,input);
        const last=breadcrumbs[breadcrumbs.length-1];
        if(last.distanceToSquared(player)>.62*.62){
          breadcrumbs.push(player.clone());if(breadcrumbs.length>1200)breadcrumbs.shift();
        }
      }
      if(phase==='countdown'){
        const activeWall=Math.min(remaining,wallStep);
        const countdownStep=wallStep>0?simStep*activeWall/wallStep:simStep;
        if(countdownStep>0){
          playerStep(countdownStep,input);
          const angle=Math.atan2(player.x-pursuer.x,player.z-pursuer.z);
          mascot.rotation.y+=wrap(angle-mascot.rotation.y)*ease(3,countdownStep);
          // Save turns taken during the head start for pursuit around planting.
          const last=breadcrumbs[breadcrumbs.length-1];
          if(last.distanceToSquared(player)>.62*.62)breadcrumbs.push(player.clone());
        }
        remaining=Math.max(0,remaining-activeWall);
        phaseTime=HEAD_START-remaining;
        simStep=Math.max(0,simStep-countdownStep);
        if(remaining<1e-8){remaining=0;setPhase('chase');}
      }
      if(phase!=='countdown')phaseTime+=simStep;
      total+=sub;
      if(phase==='chase'&&simStep>1e-9){
        playerStep(simStep,input);hunt(simStep);
      }
    }
    photoHold=Math.max(0,photoHold-dt);
    checkFocus(steering);
    actors.update(dt,{phase,elapsed:phaseTime,grinProgress:grinProgress(),
      humanSpeed:speed,mascotSpeed:monsterSpeed,flying});
    ring.update(total);followCamera(false,dt);
    return state();
  }
  function hide(){
    if(phase==='off')return;
    releaseFocus();
    setPhase('off'); root.visible=false;setFov(previousFov);
  }
  return {get state(){return state();},reset,awaken,tick,look,photograph,hitMascot,hide,
    dispose(){hide();root.removeFromParent();ring.dispose();}};
}
