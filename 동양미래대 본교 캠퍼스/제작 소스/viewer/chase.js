import { createChaseActors } from './chase_actors.js';
import { createChaseWorld } from './chase_world.js';
import { createChaseUI } from './chase_ui.js';
import { createChaseAudio } from './chase_audio.js';
import { createTouchFlight } from './touch_flight.js';

const controlKeys = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space']);

// The map and the tour share one renderer, one camera and one walk surface.
// Only the active mode owns the controls and advances its actors.
export function createChase({THREE,scene,camera,renderer,canvas,stage,walk,avatarScene,onStart,onExit,onTour}) {
  const actors = createChaseActors(THREE,avatarScene);
  const world = createChaseWorld({THREE,scene,camera,walk,actors});
  const audio = createChaseAudio();
  const keys = new Set();
  const launcher = document.getElementById('chase-launch');
  let active = false, paused = false, ended = false;
  let lateral = 0, forward = 0, lift = false, flightArmed=false, lookPointer = null;
  const shutterKeys = new Set();
  let originalLabel = '', oldPhase = '', winDelay = 0, lastCountdownTick=null;
  const cameraRight = new THREE.Vector3(), toMascot = new THREE.Vector3();
  const backgroundControls=document.querySelectorAll('main > header, main > footer, .directory, .views, #uncertainty-toolbar');
  const suspendedControls=[];

  const ui = createChaseUI(stage,{
    onActivate:activate, onPhoto:photograph, onRetry:reset,
    onTour(){ stop(); onTour(); }, onExit:stop,
    onMove(x,y){ lateral=x; forward=y; }
  });
  const touchFlight=createTouchFlight(canvas,{
    isActive:()=>active&&!paused&&!ended&&canRun(world.state.phase),
    onMode(value){flightArmed=value; stage.dataset.chaseFlightArmed=String(value);},
    onHold(value){lift=value;}
  });
  function release() {
    keys.clear(); shutterKeys.clear(); lateral=0; forward=0; lift=false; lookPointer=null;
  }
  function canRun(phase){return phase==='countdown'||phase==='chase';}
  function sync() {
    const s = world.state;
    let phase = s.phase === 'countdown' ? 'chase' : s.phase;
    if(phase==='caught' && s.caughtTime>=1.70) phase='lost';
    const lastPhoto=phase==='won'&&winDelay>0;
    if(lastPhoto)phase='chase';
    if(phase==='won' || phase==='lost') {
      if(!ended){ ended=true; audio.stop(); touchFlight.reset(); release(); }
    }
    ui.update({phase,index:s.zoneIndex,total:s.zoneCount,location:lastPhoto?'마지막 촬영 완료':s.zoneName,
      inZone:s.inside,distance:lastPhoto?undefined:s.zoneDistance,bearing:lastPhoto?undefined:s.bearing,
      countdown:s.countdown,flightArmed});
    if(phase!==oldPhase) {
      stage.dataset.chasePhase=phase;
      oldPhase=phase;
    }
    stage.dataset.chaseZone=String(s.zoneIndex);
    stage.dataset.chaseInside=String(s.inside);
    stage.dataset.chaseFocus=String(Boolean(s.zoneFocus));
  }
  function reset() {
    if(!active)return;
    touchFlight.reset(); release(); audio.stop(); ended=false; winDelay=0; lastCountdownTick=null;
    ui.reset(); world.reset(); sync(); canvas.focus({preventScroll:true});
  }
  function start() {
    if(active)return false;
    originalLabel=canvas.getAttribute('aria-label') || '';
    active=true; paused=document.hidden;
    for(const panel of backgroundControls){
      if(!panel.inert){panel.inert=true; suspendedControls.push(panel);}
    }
    document.body.classList.add('chasing-mode');
    onStart();
    stage.dataset.chaseMode='active';
    canvas.setAttribute('aria-label','잔디광장 추격전. 동그래를 누르면 시작합니다. WASD로 이동하고 드래그로 시점을 돌립니다. 촬영은 Shift입니다.');
    ui.show(); reset(); return true;
  }
  function stop() {
    if(!active)return;
    active=false; touchFlight.reset(); release(); audio.stop(); ui.hide(); world.hide();
    for(const panel of suspendedControls.splice(0))panel.inert=false;
    document.body.classList.remove('chasing-mode');
    stage.dataset.chaseMode='off'; delete stage.dataset.chasePhase;
    delete stage.dataset.chaseInside; delete stage.dataset.chaseZone; delete stage.dataset.chaseFocus; delete stage.dataset.chaseFlightArmed;
    oldPhase=''; ended=false; canvas.setAttribute('aria-label',originalLabel);
    onExit(); launcher?.focus({preventScroll:true});
  }
  function activate() {
    if(!active||paused||!world.awaken())return;
    lastCountdownTick=performance.now();
    audio.start(world.state.distance);
    canvas.focus({preventScroll:true}); sync();
  }
  function photograph() {
    if(!active||paused||!canRun(world.state.phase))return false;
    const captured=world.photograph(({name})=>{
      // Copy immediately after this render. WebGL's default framebuffer is
      // discarded between frames, and the gameplay camera resumes afterwards.
      renderer.render(scene,camera);
      const shot=document.createElement('canvas');
      const scale=Math.min(1,1440/Math.max(canvas.width,canvas.height));
      shot.width=Math.max(1,Math.round(canvas.width*scale));
      shot.height=Math.max(1,Math.round(canvas.height*scale));
      shot.getContext('2d').drawImage(canvas,0,0,shot.width,shot.height);
      ui.addPhoto(shot.toDataURL('image/jpeg',.90),name);
    });
    if(captured){
      if(world.state.phase==='won')winDelay=.65;
      sync();canvas.focus({preventScroll:true});
    }
    return captured;
  }
  function keyboard(event,down) {
    if(!active||event.altKey||event.ctrlKey||event.metaKey)return;
    if(event.code==='Escape'&&down){
      if(event.defaultPrevented)return;
      if(event.target?.closest('[role="dialog"],dialog'))return;
      stop();event.preventDefault();return;
    }
    const phase=world.state.phase;
    if(ended || (phase!=='idle'&&!canRun(phase)))return;
    if(event.code==='ShiftLeft'||event.code==='ShiftRight'){
      if(phase==='idle')return;
      if(down){
        const first=shutterKeys.size===0;
        shutterKeys.add(event.code);
        if(first&&!event.repeat)photograph();
      }else shutterKeys.delete(event.code);
      return;
    }
    if(!controlKeys.has(event.code)||event.target?.matches('button,input,select,textarea'))return;
    event.preventDefault();
    if(down)keys.add(event.code);else keys.delete(event.code);
  }
  window.addEventListener('keydown',e=>keyboard(e,true));
  window.addEventListener('keyup',e=>keyboard(e,false));
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',()=>{
    paused=document.hidden;
    lastCountdownTick=!paused&&active&&world.state.phase==='countdown'?performance.now():null;
    if(paused)release();
  });
  canvas.addEventListener('pointerdown',e=>{
    if(!active||ended||lookPointer||e.button!==0)return;
    const phase=world.state.phase;
    if(phase!=='idle'&&!canRun(phase))return;
    canvas.focus({preventScroll:true});
    lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,dragged:false};
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  canvas.addEventListener('pointermove',e=>{
    const p=lookPointer;
    if(!active||!p||p.id!==e.pointerId)return;
    if(!p.dragged && Math.hypot(e.clientX-p.startX,e.clientY-p.startY)<6)return;
    p.dragged=true;
    const gain=e.pointerType==='touch'?.006:.004;
    world.look((e.clientX-p.x)*gain,(e.clientY-p.y)*gain);
    p.x=e.clientX;p.y=e.clientY;
  });
  canvas.addEventListener('pointerup',e=>{
    const p=lookPointer;
    if(!active||!p||p.id!==e.pointerId)return;
    const tapped=!p.dragged && Math.hypot(p.startX-e.clientX,p.startY-e.clientY)<10;
    lookPointer=null;
    if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    const r=canvas.getBoundingClientRect();
    if(tapped && world.hitMascot((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height))activate();
  });
  for(const type of ['pointercancel','lostpointercapture']){
    canvas.addEventListener(type,e=>{if(lookPointer?.id===e.pointerId)lookPointer=null;});
  }
  function tick(dt) {
    if(!active||paused||ended)return;
    const clock=performance.now();
    const counting=world.state.phase==='countdown';
    const wallDt=counting&&lastCountdownTick!==null?(clock-lastCountdownTick)/1000:dt;
    lastCountdownTick=counting?clock:null;
    const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
    world.tick(dt,{
      x:lateral+axis('KeyD','KeyA'), y:forward+axis('KeyW','KeyS')+axis('ArrowUp','ArrowDown'),
      turn:axis('ArrowRight','ArrowLeft'),fly:lift||keys.has('Space')
    },wallDt);
    const s=world.state;
    if(s.phase!=='idle') {
      cameraRight.setFromMatrixColumn(camera.matrixWorld,0);
      toMascot.set(s.mascot.x-s.human.x,0,s.mascot.z-s.human.z).normalize();
      audio.setDistance(s.distance,toMascot.dot(cameraRight));
    }
    if(winDelay>0)winDelay=Math.max(0,winDelay-dt);
    sync();
  }
  return {start,stop,tick,get active(){return active;},resize(){if(active&&!ended)world.tick(0,{});}};
}
