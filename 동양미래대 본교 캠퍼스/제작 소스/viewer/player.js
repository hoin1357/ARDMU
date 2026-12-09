import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createWalkSurface } from './walk_surface.js';
import { createPlanRoutes } from './plan_routes.js';
import { createWalkDoors } from './walk_doors.js';
import { createRearGate } from './rear_gate.js';
import { createChase } from './chase.js';
import { createTouchFlight } from './touch_flight.js';
import { createPlanLift } from './plan_lift.js';
import outdoorPhotos from './outdoor_photos.json';
import photoStations from './photo_stations.json';
import { surveyFov } from './photo_lens.js';
import { pickWalkViewTarget } from './walk_view_target.js';

const outdoorPhotoById = new Map(outdoorPhotos.map(photo => [photo.id, photo]));

const outdoorNames = {main:'잔디광장', field:'운동장', h8:'8호관 운동장층 현관 앞',
  hqstreet:'1호관 남문 앞 보도', h8street:'8호관 서문 앞 보도',
  driveway:'차량 정문 앞', rear:'후문 바깥'};
const walkSpeed = 11.4, radius = .29, stepHeight = .40;
const jumpSpeed = 4.9, gravity = 13.0;
const flightHoldMs = 250, climbSpeed = 6, liftAcceleration = 20;
const bound = (v,a,b) => Math.max(a,Math.min(b,v));
const xyz = ({x,y,z}) => ({x,y,z});
const finitePoint = p => p && [p.x,p.y,p.z].every(Number.isFinite);
const keyGuide = locked => `WASD 이동 · ${locked?'마우스':'드래그'}로 둘러보기 · 문 클릭/E · Shift 빠르게 · Space 점프/비행 · V 시점${locked?' · Esc 지도':''}`;
const touchGuide='왼쪽 원으로 이동 · 문을 탭해 열고 닫기 · 두 번 탭하면 비행 모드';

function ui(stage,spawnNames) {
  const button=(id,text,title=text)=>{
    const el=document.createElement('button');
    el.type='button';el.id=id;el.textContent=text;el.title=title;return el;
  };
  const start=button('walk-start','동그래로 걷기');
  start.disabled=true;
  const mount=document.getElementById('walk-launch') || stage.querySelector('.controls-a') || stage;
  mount.append(start);
  const hud=document.createElement('div');hud.className='walk-hud';hud.hidden=true;
  hud.setAttribute('role','group');hud.setAttribute('aria-label','동그래 캠퍼스 산책');
  const top=document.createElement('div');top.className='walk-top';
  const points=document.createElement('label');points.className='walk-locations';
  const placeTitle=document.createElement('span');placeTitle.textContent='시작 위치';
  const locations=document.createElement('select');locations.id='walk-home';locations.setAttribute('aria-label','시작 위치');
  for(const [value,text] of Object.entries(spawnNames))locations.add(new Option(text,value));
  points.append(placeTitle,locations);
  const actions=document.createElement('div');actions.className='walk-actions';
  const view=button('walk-view','1인칭 전환','시점 전환 (V)');
  const exit=button('walk-exit','지도 복귀','지도 복귀 (Esc)');
  actions.append(view,exit);top.append(points,actions);
  const help=document.createElement('p');help.className='walk-help';
  const keys=document.createElement('span');keys.className='walk-key-guide';
  keys.textContent=keyGuide(false);
  const touch=document.createElement('span');touch.className='walk-touch-guide';touch.textContent=touchGuide;
  help.append(keys,touch);
  const pad=document.createElement('div');pad.className='walk-pad';pad.id='walk-stick';
  pad.setAttribute('role','group');pad.setAttribute('aria-label','이동 조이스틱');
  const thumb=document.createElement('span');thumb.className='walk-thumb';pad.append(thumb);
  const jump=button('walk-jump','점프','점프');
  const crossing=button('gate-crossing','','출입구 이용 (E)');
  crossing.hidden=true;
  hud.append(top,help,pad,jump,crossing);stage.append(hud);
  return {start,hud,view,exit,locations,help,keys,touch,pad,thumb,jump,crossing};
}

function makeContact(T){
  const c=document.createElement('canvas');c.width=c.height=64;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,31);
  g.addColorStop(0,'rgba(28,43,43,.38)');g.addColorStop(.48,'rgba(28,43,43,.22)');
  g.addColorStop(1,'rgba(28,43,43,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const disk=new T.Mesh(new T.PlaneGeometry(1.14,.88),material);
  disk.rotation.x=-Math.PI/2;disk.name='동그래 발밑 그림자';return disk;
}

async function loadAvatar(bytes){
  const value=await bytes();
  if(!value||!value.byteLength)return Promise.reject(new Error('동그래 모형 파일을 찾을 수 없습니다.'));
  const buffer=ArrayBuffer.isView(value)?value.buffer.slice(value.byteOffset,value.byteOffset+value.byteLength):value;
  return new GLTFLoader().parseAsync(buffer,'');
}

export function createPlayer({THREE:T,scene,stage,canvas,camera,renderer,avatarBytes,campusRoot,meshes,survey,readCollision,getScope,onStart,onExit}){
  const spawnNames={...outdoorNames};
  for(const {plan,supersededBy} of survey.levels.values()){
    if(!supersededBy)spawnNames[plan.id]=plan.label;
  }
  let planRoutes,walkDoors,aimedDoor=null;
  let lastAimCheck=-Infinity,lastAimRevision=-1;
  let obstructedDoor=null,obstructedUntil=0;
  const clickPoint=new T.Vector2(),lastAimCamera=new T.Matrix4(),lastAimFeet=new T.Vector3();
  const dom=ui(stage,spawnNames),held=new Set();
  const photos=document.createElement('optgroup');photos.label='사진 촬영 위치';dom.locations.append(photos);
  const pos=new T.Vector3(),facing=new T.Vector3(),target=new T.Vector3(),behind=new T.Vector3(),point=new T.Vector3();
  const holder=new T.Group();holder.name='걷기 · 동그래';holder.visible=false;scene.add(holder);
  holder.userData.doorPickThrough=true;
  const contact=makeContact(T);contact.visible=false;scene.add(contact);
  const viewExclusions=new Set([holder,contact]);
  const animations=new Map();
  let nav,outdoorNav,rearGate,mixer,avatarScene,chase,clip='',avatarHeight=1.5,eye=1.27,follow=.88;
  const chaseLauncher=document.getElementById('chase-launch');
  let active=false,ready=false,area='main',viewMode='third',grounded=true;
  let yaw=0,pitch=-.21,avatarYaw=0,vy=0,floorY=0,grace=0,queuedJump=0,oldFov=camera.fov;
  let photoStation=null,photoOptical=null,returningToWalkLens=false;
  let reviewingAir=false;
  let drag=null,stick=null,stickX=0,stickY=0,locked=false,stopping=false;
  let jumpPressedAt=null,jumpPointer=null,buttonCanFly=false,flying=false,touchLift=false;
  let speed=0,attrsAt=0,previousCanvasLabel='';
  const lift=createPlanLift(T,{stage,hud:dom.hud,canvas,levels:survey.levels,radius,
    depart(){speed=0;clearInput();},arrive(at,keepView){arrive(at,keepView);updateCamera();}});
  stage.dataset.walkMode='off';stage.dataset.walkReady='false';
  const touchFlight=createTouchFlight(canvas,{
    isActive:()=>active&&!document.hidden&&!document.querySelector('dialog[open]'),
    onMode(enabled){
      stage.dataset.walkFlightArmed=String(enabled);
      dom.touch.textContent=enabled?'비행 모드 · 꾹 눌러 상승 · 두 번 탭해 끄기':touchGuide;
    },
    onHold(value){
      touchLift=value;
      if(value){jumpPressedAt=performance.now()-flightHoldMs;queuedJump=0;}
      else releaseJump();
    }
  });

  function publish(){
    stage.dataset.walkX=pos.x.toFixed(3);stage.dataset.walkY=pos.y.toFixed(3);stage.dataset.walkZ=pos.z.toFixed(3);
    stage.dataset.walkGrounded=String(grounded);stage.dataset.walkFlying=String(flying);
    stage.dataset.walkArea=area;stage.dataset.walkView=viewMode;
    if(rearGate)stage.dataset.rearGate=rearGate.state;
  }

  function setClip(name){
    if(name===clip)return;
    const previous=animations.get(clip),next=animations.get(name);
    if(!next)return;
    if(previous)previous.fadeOut(.13);
    next.reset();next.setEffectiveTimeScale(name==='Walk'?1.2:1);
    next.setEffectiveWeight(1);next.fadeIn(.13);next.play();clip=name;
  }

  const setup=async()=>{
    const [asset,collisionData]=await Promise.all([loadAvatar(avatarBytes),readCollision()]);
    asset.scene.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(asset.scene),height=bounds.max.y-bounds.min.y;
    if(!Number.isFinite(height)||height<=0)throw new Error('동그래 모형의 크기를 읽을 수 없습니다.');
    avatarHeight=height;eye=height*.78;follow=height*.57;
    // The wide campus uses bright daylight. Keep the mascot's painted cyan in
    // this light, including the baked shading around its cheeks and eyes.
    const costume=new Set();
    asset.scene.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=false;o.receiveShadow=true;
      for(const mat of [].concat(o.material)){
        if(costume.has(mat))continue;
        costume.add(mat);mat.toneMapped=false;mat.color.multiplyScalar(.74);
        mat.envMapIntensity=.5;mat.needsUpdate=true;
      }
    });
    avatarScene=asset.scene;holder.add(avatarScene);
    mixer=new T.AnimationMixer(asset.scene);
    for(const motion of asset.animations){
      const kind=['Idle','Walk','Jump'].find(s=>s.toLowerCase()===motion.name.toLowerCase());
      if(!kind)continue;
      const action=mixer.clipAction(motion);
      if(kind==='Jump'){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;}
      animations.set(kind,action);
    }
    const terraceSolids=survey.levels.get('lib-1f')?.terrace?.solids;
    outdoorNav=createWalkSurface({THREE:T,campusRoot,meshes,collisionData,terraceSolids});
    nav=outdoorNav;survey.connect(outdoorNav);
    const doorState={
      isOpen:key=>walkDoors?.isOpen(key)??false,
      blocked:(area,from,x,z,r)=>walkDoors?.blocked(area,from,x,z,r)??false
    };
    planRoutes=createPlanRoutes({levels:survey.levels,ground:outdoorNav,doorState,facadeDoors:survey.motion.registry});
    walkDoors=createWalkDoors(T,{model:campusRoot,levels:survey.levels,planRoutes,legacy:survey.motion,scene});
    survey.setPlanRoutes(planRoutes);
    rearGate=createRearGate(T,campusRoot,nav);
    if(!nav.hasArea('main'))throw new Error('잔디광장 시작 지점을 찾을 수 없습니다.');
    for(const option of dom.locations.options)option.disabled=!survey.levels.has(option.value)&&!nav.hasArea(option.value);
    setClip('Idle');ready=true;
    dom.start.disabled=false;chaseLauncher.disabled=false;stage.dataset.walkReady='true';
  };
  const whenReady=setup().catch(err=>{
    stage.dataset.walkReady='failed';dom.start.title='걷기 모형을 열 수 없습니다.';console.warn('동그래 걷기',err);
  });

  function releaseStick(){
    stick=null;stickX=stickY=0;dom.thumb.style.transform='translate(-50%,-50%)';
  }
  function clearInput(){
    held.clear();releaseStick();drag=null;queuedJump=0;jumpPointer=null;releaseJump();
  }
  function spawn(nextArea){
    lift.reset();
    const at=survey.levels.get(nextArea)?.nav.spawn() || outdoorNav.spawn(nextArea) || outdoorNav.spawn('main');
    if(!at)return false;
    return arrive(at);
  }
  function arrive(at,walkingThrough=false){
    if(!walkingThrough&&active&&(photoStation!==null||returningToWalkLens)){
      photoStation=null;returningToWalkLens=false;camera.fov=66;camera.updateProjectionMatrix();
    }
    if(!walkingThrough)touchFlight.reset();
    area=Object.hasOwn(spawnNames,at.area)?at.area:'main';
    survey.select(area);
    aimedDoor=null;lastAimCheck=-Infinity;obstructedDoor=null;
    nav=survey.active?.nav||outdoorNav;
    photos.replaceChildren();
    if(survey.active){
      for(const number of Object.keys(survey.active.plan.views||{})){
        photos.append(new Option(number+'번 촬영 위치','photo-'+number));
      }
    }else{
      for(const photo of outdoorPhotos){
        const suffix=photo.estimated?' · 위치 추정':'';
        photos.append(new Option(photo.id+'번 · '+photo.label+suffix,'photo-'+photo.id));
      }
    }
    photos.hidden=!photos.childElementCount;
    stage.dataset.surveyLevel=survey.active?.plan.id||'';
    renderer.shadowMap.needsUpdate=true;
    dom.locations.value=area;pos.set(at.x,at.y,at.z);floorY=at.y;
    yaw=Number.isFinite(at.yaw)?at.yaw:0;
    if(!walkingThrough)pitch=viewMode==='first'?-.04:-.19;
    // The idle mascot greets the visitor, then turns into its first step.
    avatarYaw=Math.atan2(-Math.sin(yaw),Math.cos(yaw));holder.rotation.y=avatarYaw;
    vy=0;grounded=true;grace=.09;reviewingAir=false;
    if(!walkingThrough){speed=0;clearInput();setClip('Idle');}
    publish();return true;
  }
  const activeLevel=()=>survey.active?.plan.id||null;
  function updateCrossing(){
    const now=performance.now();
    if(!grounded||lift.inCar||!active){aimedDoor=null;}
    else if(now-lastAimCheck>=180 && (lastAimCheck===-Infinity ||
        lastAimRevision!==walkDoors.revision || !lastAimCamera.equals(camera.matrixWorld) || !lastAimFeet.equals(pos))){
      aimedDoor=walkDoors?.pick(camera,null,activeLevel(),pos)||null;
      lastAimCheck=now;lastAimRevision=walkDoors.revision;
      lastAimCamera.copy(camera.matrixWorld);lastAimFeet.copy(pos);
    }
    const door=walkDoors?.lookup(aimedDoor);
    const key=door?aimedDoor:'',state=door?(door.opened?'open':'closed'):'';
    if(stage.dataset.doorKey!==key)stage.dataset.doorKey=key;
    if(stage.dataset.doorState!==state)stage.dataset.doorState=state;
    if(door){
      dom.crossing.hidden=false;
      dom.crossing.textContent=key===obstructedDoor&&now<obstructedUntil
        ?'한 걸음 물러나 문을 다시 눌러주세요'
        :`${door.label} ${door.opened?'닫기':'열기'} (E)`;
      dom.crossing.title=dom.crossing.textContent;dom.crossing.dataset.target=key;
      return;
    }
    const portal=grounded?(planRoutes?.nearby(activeLevel(),pos)||survey.nearby(pos,true)):null;
    if(portal){
      dom.crossing.hidden=false;
      dom.crossing.textContent=portal.label+' (E)';dom.crossing.title=dom.crossing.textContent;
      dom.crossing.dataset.target=portal.at.area;return;
    }
    dom.crossing.hidden=true;
  }
  function crossGate(){
    if(!active||!grounded)return;
    const key=walkDoors?.pick(camera,null,activeLevel(),pos);
    if(key){toggleDoor(key);return;}
    const portal=planRoutes?.nearby(activeLevel(),pos)||survey.nearby(pos,true);
    if(portal){
      arrive(portal.at);updateCamera();updateCrossing();canvas.focus({preventScroll:true});return;
    }
  }
  function chosenSpawn(){
    const current=String(getScope?.() || '').toLowerCase();
    if(['hqstreet','rear','driveway'].includes(current))return current;
    if(survey.levels.has(current))return survey.levels.get(current).supersededBy||current;
    const indoors={h3:'3h-1f',h4:'4h-1f',h6:'6h-1f',h8:'inside8f1',hq:'1h-1f',lib:'lib-1f'};
    if(survey.levels.has(indoors[current]))return indoors[current];
    if(['field','h6','h7'].includes(current))return 'field';
    return 'main';
  }
  function setView(next,initialPitch=next==='first'?-.04:-.19,number=null){
    viewMode=next;pitch=initialPitch;
    photoStation=number;photoOptical=number==null?null:photoStations.optics[number];returningToWalkLens=false;
    camera.fov=next==='first'?(surveyFov(number,camera.aspect)??66):51;camera.updateProjectionMatrix();
    dom.view.textContent=next==='first'?'3인칭 전환':'1인칭 전환';
    dom.view.setAttribute('aria-label',dom.view.textContent+' (V)');
    holder.visible=active&&next==='third';contact.visible=holder.visible;
    publish();if(active)updateCamera();
  }
  function localPoint(level,p){
    if(!level)return null;
    const [u,v]=level.nav.local(p.x,p.z);
    return {u,v,h:p.y-level.plan.origin[2]};
  }
  function captureWalkView(){
    if(!active||!ready||lift.moving)return null;
    const level=survey.active;
    const number=photoStation===null?null:Number(photoStation);
    const cameraWorld=camera.getWorldPosition(new T.Vector3());
    const surface=pickWalkViewTarget(T,scene,camera,{levels:survey.levels,exclude:viewExclusions});
    return {
      schemaVersion:1,area,levelId:level?.plan.id??null,
      label:level?.plan.label||outdoorPhotoById.get(number)?.label||'캠퍼스 실외',
      worldAxes:{unit:'m',x:'east',y:'up',z:'south'},
      localFrame:level?{unit:'m',levelId:level.plan.id,
        originWorld:{x:level.plan.origin[0],y:level.plan.origin[2],z:-level.plan.origin[1]},
        angleFromEastRad:level.plan.angle,h:'height above floor origin'}:null,
      mode:viewMode,feet:xyz(pos),localFeet:localPoint(level,pos),
      camera:{position:xyz(cameraWorld),direction:xyz(camera.getWorldDirection(new T.Vector3())),
        local:localPoint(level,cameraWorld),fov:camera.fov,aspect:camera.aspect,rollDegrees:photoStation==null?0:(photoOptical?.roll??0)},
      // Pointer events can change yaw/pitch after the last rendered frame.
      // The facing vector is the one that actually placed this camera.
      target:surface,yaw:Math.atan2(facing.x,-facing.z),pitch:Math.asin(bound(facing.y,-1,1)),
      avatarYaw,grounded,photoStation:number,doors:walkDoors.captureState()
    };
  }
  function restoreWalkView(pose){
    if(!ready||chase?.active||pose?.schemaVersion!==1||typeof pose.area!=='string'||
       !Object.hasOwn(spawnNames,pose.area))return false;
    const {feet,mode,grounded:onFloor,camera:lens,photoStation:number}=pose;
    const level=survey.levels.get(pose.area);
    if((level?.plan.id??null)!==pose.levelId||level?.supersededBy||
       !['first','third'].includes(mode)||typeof onFloor!=='boolean'||!finitePoint(feet)||
       ![pose.yaw,pose.pitch,pose.avatarYaw,lens?.fov,lens?.aspect].every(Number.isFinite)||
       Math.abs(pose.pitch)>Math.PI/2||lens.fov<=0||lens.fov>=180||lens.aspect<=0||
       !finitePoint(lens.position)||!finitePoint(lens.direction)||
       (number!==null&&(!Number.isInteger(number)||!(level?level.plan.views?.[number]:outdoorPhotoById.has(number)))))return false;

    const oldDoors=pose.doors===undefined?null:walkDoors.captureState();
    if(oldDoors&&!walkDoors.restoreState(pose.doors))return false;
    let floor;
    let canArrive=false;
    try{
      const dest=level?.nav||outdoorNav;
      const atLevel=level?.plan.id??null;
      const door=planRoutes?.move(atLevel,feet,feet.x,feet.z,radius)||
        survey.motion?.move(atLevel,feet,feet.x,feet.z,radius);
      const atDoor=onFloor&&Number.isFinite(door?.floor);
      floor=atDoor?door.floor:dest.landingHeight(feet.x,feet.z,feet.y,radius,onFloor?stepHeight:0);
      if(door?.blocked||!Number.isFinite(floor)||(onFloor&&Math.abs(feet.y-floor)>stepHeight+.025)||
         (!atDoor&&dest.blocked(feet.x,feet.z,feet.y,radius,onFloor)))return false;
      if(!active&&!start(pose.area))return false;
      canArrive=true;
    }finally{
      if(!canArrive&&oldDoors)walkDoors.restoreState(oldDoors);
    }
    lift.reset();
    arrive({...feet,area:pose.area,yaw:pose.yaw});
    grounded=onFloor;floorY=floor;avatarYaw=pose.avatarYaw;grace=onFloor ? .09 : 0;
    reviewingAir=!onFloor;
    setView(mode,pose.pitch,number);
    if(number!==null&&mode==='first'){
      photoOptical={xyz:[lens.position.x,-lens.position.z,lens.position.y],roll:Number.isFinite(lens.rollDegrees)?lens.rollDegrees:0};
      updateCamera();
    }
    if(number!==null)dom.locations.value='photo-'+number;
    camera.fov=lens.fov;camera.updateProjectionMatrix();
    survey.updatePreview(camera,pos);updateCrossing();publish();
    return true;
  }
  function start(nextArea){
    if(chase?.active||!ready)return false;
    nextArea=survey.levels.get(nextArea)?.supersededBy||nextArea;
    const initial=Object.hasOwn(spawnNames,nextArea)?nextArea:chosenSpawn();
    if(active){
      if(!spawn(initial))return false;
      setView('first');updateCrossing();return true;
    }
    if(!spawn(initial))return false;
    active=true;oldFov=camera.fov;
    previousCanvasLabel=canvas.getAttribute('aria-label') || '';
    onStart?.();dom.hud.hidden=false;stage.dataset.walkMode='active';
    canvas.setAttribute('aria-label','동그래 캠퍼스 산책. WASD로 이동하고 방향키로 둘러봅니다. 출입문과 스터디룸·계단실 문은 클릭하거나 바라보고 E를 눌러 열고 닫습니다. V로 시점을 전환합니다.');
    setView('first');updateCrossing();canvas.focus({preventScroll:true});return true;
  }
  function stop(){
    if(!active||stopping)return;
    lift.reset();
    stopping=true;active=false;touchFlight.reset();clearInput();
    survey.select(null);nav=outdoorNav;stage.dataset.surveyLevel='';
    survey.updatePreview(null,null);
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
    locked=false;holder.visible=false;contact.visible=false;
    camera.fov=oldFov;camera.updateProjectionMatrix();dom.hud.hidden=true;
    stage.dataset.walkMode='off';stage.dataset.walkLocked='false';publish();
    canvas.setAttribute('aria-label',previousCanvasLabel);
    onExit?.();dom.start.focus({preventScroll:true});stopping=false;
  }
  function openChase(){
    if(!ready||active||chase?.active)return false;
    if(!chase)chase=createChase({THREE:T,scene,camera,renderer,canvas,stage,walk:outdoorNav,avatarScene,
      onStart,onExit,onTour:()=>start('main')});
    return chase.start();
  }
  chaseLauncher.onclick=openChase;
  function pressJump(){
    if(!active||jumpPressedAt!==null)return;
    jumpPressedAt=performance.now();queuedJump=.12;
  }
  function releaseJump(){
    if(held.has('Space')||(jumpPointer!==null&&buttonCanFly)||touchLift)return;
    jumpPressedAt=null;
    if(flying){flying=false;vy=0;}
  }
  function look(dx,dy,factor=.004){
    yaw+=dx*factor;
    pitch=bound(pitch-dy*factor,viewMode==='first'?-1.32:-1.1,viewMode==='first'?1.30:.35);
  }
  dom.start.onclick=()=>start();
  dom.exit.onclick=stop;
  dom.crossing.onclick=crossGate;
  dom.view.onclick=()=>{setView(viewMode==='third'?'first':'third');canvas.focus({preventScroll:true});};
  // A second finger can jump while the first remains down on the walking pad.
  dom.jump.addEventListener('pointerdown',e=>{
    if(!active||e.button!==0||jumpPointer!==null)return;
    e.preventDefault();jumpPointer=e.pointerId;dom.jump.setPointerCapture(e.pointerId);
    buttonCanFly=e.pointerType!=='touch';
    if(buttonCanFly)pressJump();else queuedJump=.12;
    canvas.focus({preventScroll:true});
  });
  function releaseJumpPointer(e){
    if(e.pointerId!==jumpPointer)return;
    jumpPointer=null;releaseJump();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])dom.jump.addEventListener(type,releaseJumpPointer);
  dom.jump.onclick=e=>{if(active&&e.detail===0)queuedJump=.12;canvas.focus({preventScroll:true});};
  function photoView(number){
    lift.reset();
    const outdoor=outdoorPhotoById.get(Number(number));
    if(outdoor){
      if(!outdoorNav)return false;
      const at=outdoorNav.nearestGround(...outdoor.position,3);
      if(!at||(!active&&!start('main')))return false;
      arrive({...at,area:'main',yaw:outdoor.yaw*Math.PI/180});
      dom.locations.value='photo-'+number;
      setView('first',outdoor.pitch*Math.PI/180,number);
      updateCrossing();return true;
    }
    const level=[...survey.levels.values()].find(l=>!l.supersededBy&&l.plan.views?.[number]);
    if(!level)return false;
    if(!active&&!start(level.plan.id))return false;
    const station=level.plan.views[number];
    arrive(level.nav.position(station));
    dom.locations.value='photo-'+number;
    setView('first',station[3] === undefined ? undefined : station[3]*Math.PI/180,number);
    updateCrossing();return true;
  }
  dom.locations.onchange=()=>{
    const value=dom.locations.value;
    if(value.startsWith('photo-'))photoView(value.slice('photo-'.length));else spawn(value);
    updateCamera();updateCrossing();canvas.focus({preventScroll:true});
  };

  const used=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space','KeyV','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']);
  function keyboard(event,down){
    if(!active)return;
    if(!down){
      if(held.delete(event.code)){
        if(event.code==='Space')releaseJump();
        event.preventDefault();event.stopImmediatePropagation();
      }
      return;
    }
    if(document.querySelector('dialog[open]'))return;
    if(event.code==='Escape'&&down){event.preventDefault();stop();return;}
    const el=event.target;
    if(!el?.matches?.('input,textarea,select,[contenteditable="true"]')&&lift.key(event)){
      event.preventDefault();event.stopImmediatePropagation();return;
    }
    if(lift.moving)return;
    if(!used.has(event.code)||event.altKey||event.ctrlKey||event.metaKey||el?.matches?.('input,textarea,select,[contenteditable="true"]'))return;
    if(event.code==='Space'&&el?.tagName==='BUTTON'&&el!==dom.jump)return;
    event.preventDefault();event.stopImmediatePropagation();
    if(event.repeat||held.has(event.code))return;
    held.add(event.code);
    if(event.code==='Space')pressJump();
    if(event.code==='KeyV')setView(viewMode==='third'?'first':'third');
    if(event.code==='KeyE')crossGate();
  }
  window.addEventListener('keydown',e=>keyboard(e,true),true);
  window.addEventListener('keyup',e=>keyboard(e,false),true);
  window.addEventListener('blur',clearInput);
  stage.addEventListener('campus-dialog-open',clearInput);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});

  function toggleDoor(key){
    if(!key||!walkDoors?.lookup(key))return false;
    const changed=walkDoors.toggle(key,activeLevel(),pos,radius);
    obstructedDoor=changed?null:key;
    if(!changed)obstructedUntil=performance.now()+1500;
    aimedDoor=key;lastAimCheck=performance.now();updateCrossing();
    // An obstructed leaf still consumes the tap. It should not lock the pointer.
    return true;
  }
  function clickDoorAt(event){
    if(!grounded||lift.moving)return false;
    updateCamera();
    if(lift.inCar&&lift.pick(event,camera,locked))return true;
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return false;
    clickPoint.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    return toggleDoor(walkDoors.pick(camera,locked?null:clickPoint,activeLevel(),pos));
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!active||drag||e.button!==0)return;
    if(locked){clickDoorAt(e);return;}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};
    canvas.setPointerCapture(e.pointerId);e.preventDefault();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!active||locked||!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.x=e.clientX;drag.y=e.clientY;drag.travel+=Math.abs(dx)+Math.abs(dy);
    look(dx,dy,e.pointerType==='mouse'?.004:.006);
  });
  canvas.addEventListener('pointerup',e=>{
    if(!active||!drag||drag.id!==e.pointerId)return;
    const tap=drag.travel<(e.pointerType==='mouse'?4:9);
    drag=null;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(tap&&clickDoorAt(e)){touchFlight.reset();return;}
    if(tap&&e.pointerType==='mouse'&&canvas.requestPointerLock){try{canvas.requestPointerLock()?.catch?.(()=>{});}catch{/* drag look remains available */}}
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  document.addEventListener('pointerlockchange',()=>{
    const previously=locked;locked=document.pointerLockElement===canvas;
    stage.dataset.walkLocked=String(locked);drag=null;
    dom.keys.textContent=keyGuide(locked);
    if(previously&&!locked&&active&&!document.querySelector('dialog[open]'))stop();
  });
  document.addEventListener('mousemove',e=>{if(active&&locked)look(e.movementX,e.movementY,.0028);});
  function moveStick(e){
    const rect=dom.pad.getBoundingClientRect(),limit=Math.max(12,rect.width*.34);
    const dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2;
    const div=Math.max(1,Math.hypot(dx,dy)/limit);
    stickX=dx/div/limit;stickY=-dy/div/limit;
    dom.thumb.style.transform='translate(calc(-50% + '+(dx/div).toFixed(2)+'px),calc(-50% + '+(dy/div).toFixed(2)+'px))';
  }
  dom.pad.addEventListener('pointerdown',e=>{
    if(!active||stick!==null)return;
    stick=e.pointerId;dom.pad.setPointerCapture(stick);moveStick(e);e.preventDefault();
  });
  dom.pad.addEventListener('pointermove',e=>{if(e.pointerId===stick)moveStick(e);});
  dom.pad.addEventListener('pointerup',e=>{if(e.pointerId===stick)releaseStick();});
  dom.pad.addEventListener('lostpointercapture',releaseStick);

  function testMove(x,z){
    const door=planRoutes?.move(activeLevel(),pos,x,z,radius)||
      survey.motion?.move(activeLevel(),pos,x,z,radius);
    if(door?.blocked)return false;
    if(door?.at){
      if(!grounded)return false;
      return arrive({...door.at,yaw:yaw+door.yawOffset},true);
    }
    const throat=grounded&&Number.isFinite(door?.floor);
    const height=throat?door.floor:nav.landingHeight(x,z,pos.y,radius,grounded?stepHeight:0);
    if(!Number.isFinite(height)||(!throat&&nav.blocked(x,z,pos.y,radius,grounded))){
      // On an open landing the survey ends in the middle of the same outdoor
      // pavement. A sideways step can return to that real floor, e.g. onto the
      // next flight of stairs at Hall 8, without having to find a hidden line.
      const plan=survey.active?.plan;
      if(!grounded||!plan?.openAir)return false;
      const edge=[[radius,0],[-radius,0],[0,radius],[0,-radius]].some(([dx,dz])=>nav.height(x+dx,z+dz)===null);
      if(!edge)return false;
      const landing=outdoorNav.landingHeight(x,z,pos.y,radius,stepHeight);
      if(!Number.isFinite(landing)||Math.abs(landing-pos.y)>stepHeight||
          outdoorNav.blocked(x,z,landing,radius,true))return false;
      return arrive({x,y:landing,z,yaw,area:plan.doors[0]?.area||'main'},true);
    }
    pos.x=x;pos.z=z;
    if(grounded&&height>=pos.y-.20){pos.y=height;}
    else if(grounded&&height<pos.y-.20){grounded=false;vy=0;}
    floorY=height;return true;
  }
  function physics(dt){
    const left=Number(held.has('KeyD'))-Number(held.has('KeyA'))+stickX;
    const forward=Number(held.has('KeyW'))-Number(held.has('KeyS'))+stickY;
    // Keep a restored aerial camera still until the walker moves again.
    if(reviewingAir&&(left||forward||queuedJump>0||flying))reviewingAir=false;
    const factor=Math.max(1,Math.hypot(left,forward));
    const dx=(Math.cos(yaw)*left+Math.sin(yaw)*forward)/factor;
    const dz=(Math.sin(yaw)*left-Math.cos(yaw)*forward)/factor;
    const x0=pos.x,z0=pos.z;
    const quick=held.has('ShiftLeft')||held.has('ShiftRight')||viewMode==='third'||flying;
    const pace=quick?(survey.active?3.55:walkSpeed):2.6;
    if(Math.abs(dx)+Math.abs(dz)>.04){
      if(!testMove(pos.x+dx*pace*dt,pos.z+dz*pace*dt)){
        if(Math.abs(dx)>.015)testMove(pos.x+dx*pace*dt,pos.z);
        if(Math.abs(dz)>.015)testMove(pos.x,pos.z+dz*pace*dt);
      }
      const heading=Math.atan2(dx,dz);
      avatarYaw+=Math.atan2(Math.sin(heading-avatarYaw),Math.cos(heading-avatarYaw))*(1-Math.exp(-16*dt));
    }
    speed=Math.hypot(pos.x-x0,pos.z-z0)/Math.max(dt,.001);
    if(queuedJump>0&&(grounded||grace>0)){
      grounded=false;vy=jumpSpeed;grace=0;queuedJump=0;
    }
    if(grounded)grace=.09;
    else if(!reviewingAir){
      grace=Math.max(0,grace-dt);
      vy=flying?Math.min(climbSpeed,vy+liftAcceleration*dt):vy-gravity*dt;
      const nextY=pos.y+vy*dt;
      if(vy>0){
        pos.y=nav.limitAscent(pos.x,pos.z,pos.y,nextY,radius);
        if(pos.y<nextY)vy=0;
      }else{
        // A flyer can cross a raised deck vertically without moving sideways.
        floorY=nav.landingHeight(pos.x,pos.z,pos.y,radius)??floorY;
        pos.y=nextY;
      }
      if(vy<=0&&pos.y<=floorY+.001){pos.y=floorY;vy=0;grounded=true;}
    }
    queuedJump=Math.max(0,queuedJump-dt);
    const arrowX=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'));
    const arrowY=Number(held.has('ArrowDown'))-Number(held.has('ArrowUp'));
    if(arrowX||arrowY)look(arrowX,arrowY,1.45*dt);
  }

  function updateCamera(){
    survey.illuminate(pos);
    const c=Math.cos(pitch);
    facing.set(Math.sin(yaw)*c,Math.sin(pitch),-Math.cos(yaw)*c);
    holder.position.copy(pos);holder.rotation.y=avatarYaw;
    contact.position.set(pos.x,floorY+.028,pos.z);
    contact.material.opacity=bound(1-(pos.y-floorY)*.60,.25,1);
    const first=viewMode==='first';
    target.copy(pos);target.y+=first?eye:follow;
    const optical=first&&photoStation!=null?photoOptical:null;
    if(optical)target.set(optical.xyz[0],optical.xyz[2],-optical.xyz[1]);
    if(first){
      camera.position.copy(target);camera.lookAt(point.copy(target).add(facing));
      if(optical)camera.rotateZ(optical.roll*Math.PI/180);
      holder.visible=false;contact.visible=false;
    }else{
      behind.copy(facing).negate();
      const distance=nav.cameraDistance(target,behind,avatarHeight*2.65);
      camera.position.copy(target).addScaledVector(behind,Math.max(.035,distance));
      const floor=nav.height(camera.position.x,camera.position.z,Math.max(camera.position.y+.4,pos.y+.4));
      if(Number.isFinite(floor))camera.position.y=Math.max(camera.position.y,floor+.16);
      camera.lookAt(target);
      holder.visible=distance>avatarHeight*.36;contact.visible=holder.visible;
    }
    camera.updateMatrixWorld();
  }
  function tick(elapsed){
    if(!active)return;
    if(!lift.moving&&!flying&&jumpPressedAt!==null&&performance.now()-jumpPressedAt>=flightHoldMs){
      flying=true;grounded=false;grace=0;queuedJump=0;vy=Math.max(0,vy);
    }
    const dt=bound(Number.isFinite(elapsed)?elapsed:0,0,.10);
    walkDoors?.update(dt,activeLevel(),pos,radius);
    const n=Math.max(1,Math.ceil(dt*90));
    for(let i=0;i<n;i++){
      if(!lift.moving)physics(dt/n);
    }
    lift.update(survey.active,pos,grounded,yaw);
    if(photoStation!==null&&(speed>.05||!grounded)){
      photoStation=null;returningToWalkLens=true;
    }
    if(returningToWalkLens){
      camera.fov+=(66-camera.fov)*(1-Math.exp(-10*dt));
      if(Math.abs(camera.fov-66)<.05){camera.fov=66;returningToWalkLens=false;}
      camera.updateProjectionMatrix();
    }
    setClip(!grounded?'Jump':speed>.15?'Walk':'Idle');
    mixer.update(dt);updateCamera();survey.updatePreview(camera,pos);updateCrossing();
    attrsAt+=dt;if(attrsAt>.036){attrsAt=0;publish();}
  }
  return {get active(){return active||Boolean(chase?.active);},get chasing(){return Boolean(chase?.active);},
    get ready(){return ready;},whenReady,start,openChase,photoView,captureWalkView,restoreWalkView,
    stop(){if(chase?.active)chase.stop();else stop();},
    tick(dt){if(chase?.active)chase.tick(dt);else tick(dt);},
    resize(){
      if(chase?.active){chase.resize();return;}
      if(!active)return;
      if(photoStation!==null){
        camera.fov=surveyFov(photoStation,camera.aspect)??66;camera.updateProjectionMatrix();
      }
      updateCamera();
    }};
}
