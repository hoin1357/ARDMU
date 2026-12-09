import { addLiftPanel } from './plan_lift_panel.js';

const banks = [
  {id:'4h', name:'4호관', upper:6, returnByStairs:true},
  {id:'1h', name:'1호관', upper:4},
  {id:'lib', name:'도서관', upper:4},
  {id:'h8', name:'8호관', upper:4, alignedShaft:true, levelIds:{1:'inside8f1',4:'inside8f4'}}
];
const direction = {N:[0,1], E:[1,0], S:[0,-1], W:[-1,0]};

function levelId(bank, floor) {
  return bank.levelIds?.[floor] ?? bank.id + '-' + floor + 'f';
}

export function createPlanLift(T, {stage, hud, canvas, levels, depart, arrive, radius}) {
  const stops = new Map();
  for (const bank of banks) {
    const floors = Array.from({length:bank.upper}, (_, i) => i + 1);
    for (const floor of [1,bank.upper]) {
      const id = levelId(bank, floor);
      const level = levels.get(id);
      if (!level?.plan.lifts?.length) continue;
      const targetFloor = floor === 1 ? bank.upper : bank.returnByStairs ? null : 1;
      const targetId = targetFloor && levelId(bank, targetFloor);
      // The numbered shafts in the two headquarters drawings are listed in
      // different orders. Match the south/north cars by their physical positions.
      const cars = [...level.plan.lifts].sort((a,b) => (a.y+a.h/2) - (b.y+b.h/2));
      const stop = {id, level, bank, floors, floor, cars, targetFloor, targetId};
      stops.set(id,stop);
    }
  }
  for (const stop of stops.values()) {
    stop.targets = stop.cars.map((car, index) => addLiftPanel(T,stop.level,car,stop.floors,
      stops.get(stop.targetId)?.cars[index] ? [stop.targetFloor] : [],stop.floor));
  }

  const panel = document.createElement('section');
  panel.id = 'plan-lift-panel';
  panel.hidden = true;
  panel.setAttribute('aria-label','엘리베이터 층 선택');
  const caption = document.createElement('strong');
  const status = document.createElement('span');
  status.className = 'plan-lift-status';
  status.setAttribute('role','status');
  const buttons = document.createElement('div');
  buttons.className = 'plan-lift-buttons';
  const directionHint = document.createElement('small');
  directionHint.className = 'plan-lift-hint';
  panel.append(caption, status, buttons, directionHint);
  const shade = document.createElement('div');
  shade.className = 'plan-lift-shade';
  shade.setAttribute('aria-hidden','true');
  hud.prepend(shade);
  hud.append(panel);

  let stop = null, carIndex = -1, trip = null;
  const ray = new T.Raycaster();
  const ndc = new T.Vector2();
  function present(next,index,arrived = false) {
    if (!arrived && next === stop && index === carIndex) return;
    stop = next;
    carIndex = index;
    panel.hidden = !stop;
    stage.dataset.liftBuilding = stop?.bank.id || '';
    stage.dataset.liftFloor = stop ? String(stop.floor) : '';
    stage.dataset.liftState = stop ? (arrived ? 'arrived' : 'ready') : 'idle';
    if (!stop) return;
    caption.textContent = stop.bank.name + ' 엘리베이터';
    status.textContent = stop.floor + (arrived ? '층 도착' : '층');
    directionHint.textContent = stop.targetFloor ? '숫자 ' + stop.targetFloor + ' 키로도 선택할 수 있습니다.' : '1층으로 내려가려면 계단을 이용하세요.';
    buttons.replaceChildren();
    for (const floor of [...stop.floors].reverse()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = floor + '층';
      button.dataset.liftFloor = String(floor);
      button.disabled = floor !== stop.targetFloor || !stops.get(stop.targetId)?.cars[index];
      button.setAttribute('aria-keyshortcuts',String(floor));
      button.title = button.disabled ? '선택할 수 없는 층' : floor + '층으로 이동 (숫자 ' + floor + ')';
      button.onclick = () => select(floor);
      buttons.append(button);
    }
  }
  function select(floor) {
    if (!stop || trip || stop.targetFloor !== floor) return false;
    const destination = stops.get(stop.targetId);
    if (!destination?.cars[carIndex]) return false;
    trip = {destination,index:carIndex,start:performance.now()};
    depart();
    for (const button of buttons.children) button.disabled = true;
    status.textContent = stop.floor + '층 → ' + floor + '층 이동 중';
    stage.dataset.liftState = 'moving';
    shade.classList.add('in-transit');
    canvas.focus({preventScroll:true});
    return true;
  }
  function update(level,position,grounded,yaw) {
    if (trip) {
      if (performance.now() - trip.start < 950) return;
      const {destination,index} = trip;
      trip = null;
      const car = destination.cars[index];
      const nav = destination.level.nav;
      let at;
      if (destination.bank.alignedShaft) {
        // Keep the same position inside H8's shaft, with clearance where
        // an entry on this floor meets a closed wall on the other floor.
        const [u,v] = nav.local(position.x,position.z);
        const inset = radius + .025;
        at = nav.position([
          T.MathUtils.clamp(u,car.x+inset,car.x+car.w-inset),
          T.MathUtils.clamp(v,car.y+inset,car.y+car.h-inset),0
        ]);
        at.yaw = yaw;
      } else {
        const u = car.x + car.w/2, v = car.y + car.h/2;
        const [du,dv] = direction[car.entrySide || car.face];
        at = nav.position([u,v,0]);
        const outside = nav.position([u+du,v+dv,0]);
        at.yaw = Math.atan2(outside.x-at.x,at.z-outside.z);
      }
      arrive(at,!!destination.bank.alignedShaft);
      shade.classList.remove('in-transit');
      present(destination,index,true);
      return;
    }
    const next = grounded && stops.get(level?.plan.id);
    if (next) {
      const [u,v] = next.level.nav.local(position.x,position.z);
      const index = next.cars.findIndex(c => u > c.x && u < c.x+c.w && v > c.y && v < c.y+c.h);
      if (index >= 0) { present(next,index); return; }
    }
    present(null,-1);
  }
  function reset() {
    trip = null;
    shade.classList.remove('in-transit');
    present(null,-1);
  }
  function pick(event,camera,locked) {
    if (!stop || trip) return false;
    const rect = canvas.getBoundingClientRect();
    if (locked) ndc.set(0,0);
    else ndc.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);
    ray.setFromCamera(ndc,camera);
    const targets = stop.targets[carIndex];
    const hit = ray.intersectObjects(targets,false)[0];
    if (!hit) return false;
    select(hit.object.userData.liftFloor);
    return true;
  }
  function key(event) {
    if (!stop || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return false;
    const match = /^(?:Digit|Numpad)([1-6])$/.exec(event.code);
    return match ? select(Number(match[1])) : false;
  }
  stage.dataset.liftState = 'idle';
  return {update,key,pick,reset,get inCar(){return !!stop;},get moving(){return !!trip;}};
}
