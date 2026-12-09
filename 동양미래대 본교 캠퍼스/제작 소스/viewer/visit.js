// Visit paths use two eye positions authored against the two public plaza thresholds.
// Blender Z-up coordinates are converted once, when a visit begins.
export function createVisitController({THREE, canvas, perspective, stage, onModeChange, onRender, onExit}) {
  const element = id => document.getElementById(id);
  const walk = element('walk-toggle');
  const exit = element('exit-visit');
  const photoButton = element('visit-photo');
  const gallery = element('visit-gallery');
  const siteNames = {hq: '1호관', lib: '도서관'};
  let records;
  try {
    records = JSON.parse(element('visits-data')?.textContent.trim().replace(/^\uFEFF/, '') || '{}');
  } catch {
    records = {};
  }

  const clamp = THREE.MathUtils.clamp;
  const radians = THREE.MathUtils.degToRad;
  let active = null;
  let record = null;
  let position = 'outside';
  let route;
  let base;
  let lookX = 0;
  let lookY = 0;
  let motion = null;
  let frame = 0;
  let pointer = null;

  function has(key) {
    if (!Object.hasOwn(siteNames, key)) return false;
    const metadata = records?.[key];
    return ['outside','inside','target'].every(field => isPoint(metadata?.[field]));
  }

  function isPoint(point) {
    return Array.isArray(point) && point.length === 3 && point.every(Number.isFinite);
  }

  function world([x,y,z]) {
    return new THREE.Vector3(x,z,-y);
  }

  function direction(from, to) {
    const v = to.clone().sub(from);
    return {yaw: Math.atan2(-v.x,-v.z), pitch: Math.atan2(v.y,Math.hypot(v.x,v.z))};
  }

  function paint() {
    perspective.rotation.set(base.pitch+lookY,base.yaw+lookX,0,'YXZ');
    perspective.updateMatrixWorld();
    onRender();
  }

  function aim(pose) {
    perspective.position.copy(route[pose]);
    base = pose === 'inside' ? route.outward : route.inward;
    lookX = 0;
    lookY = 0;
  }

  function setPosition(next) {
    position = next;
    stage.dataset.visitPosition = next;
    const moving = next === 'walking';
    walk.disabled = moving;
    walk.textContent = moving ? '이동 중…' : next === 'outside' ? '문 안으로 이동' : '광장으로 나오기';
    const status = element('visit-status');
    if (status) {
      const label = moving ? '문턱을 지나는 중' : next === 'inside' ? '문 안쪽에서 본 광장' : '광장 쪽 출입문 앞';
      status.textContent = siteNames[active] + ' · ' + label;
    }
    const caption = element('visit-caption');
    if (caption) {
      caption.textContent = next === 'inside'
        ? record.caption || '문 안쪽에서 광장을 바라봅니다. 더 안쪽의 벽과 가구 위치는 모릅니다.'
        : '4층 광장 출입문입니다. 문 바로 안쪽까지 이동할 수 있습니다.';
    }
  }

  function start(key) {
    if (!has(key)) return false;
    stop();
    active = key;
    record = records[key];
    const inside = world(record.inside);
    const outside = world(record.outside);
    const facing = isPoint(record.lookAtExit) ? world(record.lookAtExit) : outside;
    route = {
      inside, outside,
      inward: direction(outside,world(record.target)),
      outward: direction(inside,facing)
    };
    stage.dataset.visit = key;
    onModeChange(key,record);
    // A human-scale field of view; physical floor and eye heights come from the model.
    perspective.fov = 62;
    perspective.near = .04;
    perspective.updateProjectionMatrix();
    aim('outside');
    setPosition('outside');
    if (photoButton) photoButton.hidden = !record.photo?.data;
    canvas.setAttribute('aria-label','문 안팎을 보는 화면입니다. 드래그나 방향키로 시선을 움직이고 W와 S로 문턱을 오갑니다.');
    paint();
    return true;
  }

  function stop() {
    if (!active) return false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    motion = null;
    if (pointer && canvas.hasPointerCapture(pointer.id)) canvas.releasePointerCapture(pointer.id);
    pointer = null;
    if (gallery?.open) gallery.close();
    active = null;
    record = null;
    stage.dataset.visit = 'none';
    delete stage.dataset.visitPosition;
    walk.disabled = false;
    if (photoButton) photoButton.hidden = true;
    onModeChange(null,null);
    return true;
  }

  function leave() {
    const lastKey = active;
    if (stop()) onExit(lastKey);
  }

  function cross(to) {
    if (!active || motion || position === to) return;
    const end = to === 'inside' ? route.outward : route.inward;
    const fromYaw = base.yaw + lookX;
    const fromPitch = base.pitch + lookY;
    const yawDistance = Math.atan2(Math.sin(end.yaw-fromYaw), Math.cos(end.yaw-fromYaw));
    const startPoint = perspective.position.clone();
    const startTime = performance.now();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced ? 0 : clamp(route.outside.distanceTo(route.inside)/3.4,1.05,2.1) * 1000;
    lookX = 0;
    lookY = 0;
    motion = to;
    setPosition('walking');

    function step(now) {
      if (motion !== to) return;
      const t = duration ? clamp((now-startTime)/duration,0,1) : 1;
      const progress = t*t*(3-2*t);
      // Turn toward the plaza during the crossing, before the unmodeled room fills the view.
      const turn = to === 'inside' ? clamp(t/.8,0,1) : clamp((t-.2)/.8,0,1);
      const yawEase = turn*turn*(3-2*turn);
      perspective.position.lerpVectors(startPoint,route[to],progress);
      base = {yaw:fromYaw + yawDistance*yawEase,pitch:fromPitch + (end.pitch-fromPitch)*yawEase};
      if (t === 1) {
        aim(to);
        motion = null;
        frame = 0;
        setPosition(to);
      } else {
        frame = requestAnimationFrame(step);
      }
      paint();
    }
    step(startTime);
  }

  function pan(dx, dy) {
    if (!active || motion) return;
    lookX = clamp(lookX+dx,-radians(38),radians(38));
    lookY = clamp(lookY+dy,-radians(19),radians(19));
    paint();
  }

  walk.addEventListener('click',() => cross(position === 'outside' ? 'inside' : 'outside'));
  exit.addEventListener('click',leave);
  canvas.addEventListener('pointerdown',event => {
    if (!active || motion || !event.isPrimary || event.button !== 0) return;
    pointer = {id:event.pointerId, x:event.clientX, y:event.clientY};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event => {
    if (!active || !pointer || pointer.id !== event.pointerId) return;
    const factor = 1.25/Math.max(120,Math.min(canvas.clientWidth,canvas.clientHeight));
    pan((event.clientX-pointer.x)*factor,(event.clientY-pointer.y)*factor);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  canvas.addEventListener('lostpointercapture',() => { pointer = null; });
  window.addEventListener('keydown',event => {
    if (!active || document.querySelector('dialog[open]') || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Escape') {event.preventDefault();leave();return;}
    if (event.target !== canvas && !event.target.closest?.('#walk-toggle,#exit-visit')) return;
    const moves = {ArrowLeft:[.1,0],ArrowRight:[-.1,0],ArrowUp:[0,.075],ArrowDown:[0,-.075]};
    if (moves[event.key]) {event.preventDefault();pan(...moves[event.key]);return;}
    if (event.code === 'KeyW' || event.code === 'KeyS') {
      event.preventDefault();
      if (!event.repeat) cross(event.code === 'KeyW' ? 'inside' : 'outside');
    }
  });

  photoButton?.addEventListener('click',() => {
    const photo = record?.photo;
    if (!photo?.data || !gallery) return;
    element('visit-image').src = photo.data;
    element('visit-image').alt = photo.title || '학교 출입문 참고 사진';
    element('visit-photo-title').textContent = photo.title || '출입문 참고 사진';
    const link = element('visit-source');
    link.hidden = !/^https?:\/\//i.test(photo.source || '');
    if (!link.hidden) link.href = photo.source;
    gallery.showModal();
  });
  element('visit-gallery-close')?.addEventListener('click',() => gallery?.close());
  stage.dataset.visit = 'none';
  return {has,start,stop,get active(){return active;}};
}
