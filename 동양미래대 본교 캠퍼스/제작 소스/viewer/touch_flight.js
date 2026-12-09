const HOLD_MS = 220;
const DOUBLE_TAP_MS = 330;
const TAP_DRIFT = 14;
const DOUBLE_TAP_RADIUS = 34;

// Listen to the view only. A thumb already on the movement pad leaves the
// other finger free to tap or hold here, even though it is not the primary one.
export function createTouchFlight(canvas, {isActive, onMode, onHold}) {
  const listeners = new AbortController();
  const options = {signal:listeners.signal};
  let armed = false, rising = false;
  let press = null, lastTap = null, timer = 0;

  function setLift(next) {
    if (rising === next) return;
    rising = next;
    onHold(next);
  }
  function setMode(next) {
    if (armed === next) return;
    if (!next) setLift(false);
    armed = next;
    onMode(next);
  }
  function finishPress() {
    clearTimeout(timer);
    timer = 0;
    press = null;
    setLift(false);
  }
  function interrupt() {
    lastTap = null;
    finishPress();
  }
  function down(event) {
    if (event.pointerType !== 'touch' || !isActive()) return;
    // Two fingers touching the view together do not make a double tap.
    if (press) {
      interrupt();
      return;
    }
    const x = event.clientX, y = event.clientY;
    const paired = Boolean(lastTap && event.timeStamp - lastTap.time <= DOUBLE_TAP_MS &&
      Math.hypot(x-lastTap.x, y-lastTap.y) <= DOUBLE_TAP_RADIUS);
    lastTap = null;
    press = {id:event.pointerId, x, y, time:event.timeStamp, paired, held:false};
    timer = setTimeout(() => {
      if (!press || !isActive()) { interrupt(); return; }
      press.held = true;
      if (press.paired) setMode(!armed);
      if (armed) setLift(true);
    }, HOLD_MS);
  }
  function move(event) {
    if (!press || press.id !== event.pointerId) return;
    if (Math.hypot(event.clientX-press.x, event.clientY-press.y) > TAP_DRIFT) interrupt();
  }
  function up(event) {
    if (!press || press.id !== event.pointerId) return;
    const {x,y,time,paired,held} = press;
    finishPress();
    if (held || !isActive() || event.timeStamp-time > HOLD_MS ||
        Math.hypot(event.clientX-x, event.clientY-y) > TAP_DRIFT) return;
    if (paired) setMode(!armed);
    else lastTap = {x,y,time:event.timeStamp};
  }
  function cancel(event) {
    if (press?.id === event.pointerId) interrupt();
  }

  canvas.addEventListener('pointerdown',down,options);
  canvas.addEventListener('pointermove',move,options);
  canvas.addEventListener('pointerup',up,options);
  canvas.addEventListener('pointercancel',cancel,options);
  canvas.addEventListener('lostpointercapture',cancel,options);
  canvas.addEventListener('contextmenu',event => {
    if (press && isActive()) event.preventDefault();
  },options);
  window.addEventListener('blur',interrupt,options);
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) interrupt();
  },options);

  function reset() { interrupt(); setMode(false); }
  return {
    get enabled() { return armed; },
    reset,
    dispose() { reset(); listeners.abort(); }
  };
}
