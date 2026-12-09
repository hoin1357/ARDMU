export function createChaseUI(stage, callbacks) {
  const hud = document.createElement('div');
  hud.className = 'chase-hud';
  hud.hidden = true;
  hud.innerHTML = `
    <div class="chase-blackout" aria-hidden="true"></div>
    <div class="chase-flash" aria-hidden="true"></div>
    <p class="chase-countdown" role="status" aria-live="polite" aria-atomic="true" hidden>
      <strong>도망가세요!</strong><span class="chase-seconds"></span>
    </p>
    <div class="chase-top">
      <div class="chase-objective" aria-live="polite" hidden>
        <span class="chase-camera-icon" aria-hidden="true"></span>
        <div><span class="chase-count"></span><strong class="chase-location"></strong></div>
        <div class="chase-direction" aria-hidden="true"><i></i><span class="chase-distance"></span></div>
      </div>
      <button type="button" class="chase-exit" data-chase-action="exit" aria-label="추격전 나가기">나가기</button>
    </div>
    <div class="chase-start" hidden>
      <h2>잔디광장 추격전</h2>
      <p class="chase-desktop-hint"><kbd>WASD</kbd>로 이동하고 마우스를 드래그해 주위를 보세요.<br>원 안에서 <kbd>Shift</kbd>로 촬영하고, <kbd>Space</kbd>를 길게 눌러 비행하세요.</p>
      <p class="chase-touch-hint">왼쪽 방향키로 이동하고 화면을 쓸어 시점을 바꾸세요.<br>원 안에서 촬영하세요. 비행은 화면을 두 번 탭한 뒤 길게 누르세요.</p>
      <button type="button" class="chase-primary" data-chase-action="activate">동그래 터치</button>
    </div>
    <div class="chase-pad" role="group" aria-label="왼쪽 이동 방향키. 방향을 누르거나 원하는 쪽으로 미세요. 시점을 바꾸려면 게임 화면을 쓸어 주세요." hidden>
      <span class="chase-pad-arrow pad-up" aria-hidden="true"></span><span class="chase-pad-arrow pad-right" aria-hidden="true"></span>
      <span class="chase-pad-arrow pad-down" aria-hidden="true"></span><span class="chase-pad-arrow pad-left" aria-hidden="true"></span>
      <i class="chase-thumb" aria-hidden="true"></i>
    </div>
    <div class="chase-play" hidden>
      <div class="chase-game-actions">
        <button type="button" class="chase-photo-button" data-chase-action="photo" aria-keyshortcuts="Shift" disabled>
          <span class="chase-camera-icon" aria-hidden="true"></span>촬영<kbd>Shift</kbd>
        </button>
      </div>
      <p class="chase-key-guide"><kbd>WASD</kbd> 이동 <span>·</span> 마우스 드래그로 시점 <span>·</span> 원 안에서 <kbd>Shift</kbd> 촬영 <span>·</span> <kbd>Space</kbd> 길게 비행</p>
      <p class="chase-key-guide chase-touch-hint">왼쪽 방향키로 이동 <span>·</span> 화면을 쓸어 시점 변경 <span>·</span> 원 안에서 촬영
        <span class="chase-flight-state" aria-live="polite">비행 꺼짐 · 화면 두 번 탭해 켜기</span>
      </p>
      <div class="chase-photo-stack" role="group" aria-label="지금까지 촬영한 사진"></div>
    </div>
    <section class="chase-end" aria-labelledby="chase-result-title" hidden>
      <div class="chase-end-inner">
        <h2 id="chase-result-title" tabindex="-1"></h2>
        <p class="chase-result-count"></p>
        <div class="chase-filmstrip" aria-label="촬영한 사진"></div>
        <div class="chase-end-actions">
          <button type="button" class="chase-primary" data-chase-action="retry">다시 도전하기</button>
          <button type="button" data-chase-action="tour">동그래로 학교 구경하기</button>
        </div>
      </div>
    </section>
    <dialog class="chase-photo-dialog" aria-label="촬영한 사진 크게 보기">
      <header><strong class="chase-photo-title"></strong><button type="button" data-gallery="close">닫기</button></header>
      <img class="chase-gallery-image" alt="">
      <footer><button type="button" data-gallery="prev" aria-label="이전 사진">이전</button>
        <span class="chase-gallery-count"></span><button type="button" data-gallery="next" aria-label="다음 사진">다음</button>
        <a class="chase-save" download>사진 저장</a></footer>
    </dialog>`;
  stage.appendChild(hud);
  const el = selector => hud.querySelector(selector);
  const top = el('.chase-top'), objective = el('.chase-objective'), start = el('.chase-start');
  const countdown = el('.chase-countdown'), secondsLabel = el('.chase-seconds');
  const play = el('.chase-play'), end = el('.chase-end'), gallery = el('.chase-photo-dialog');
  const count = el('.chase-count'), locationLabel = el('.chase-location');
  const direction = el('.chase-direction'), arrow = el('.chase-direction i'), distanceLabel = el('.chase-distance');
  const filmstrip = el('.chase-filmstrip'), score = el('.chase-result-count'), title = el('#chase-result-title');
  const photoStack = el('.chase-photo-stack');
  const flash = el('.chase-flash'), photoButton = el('[data-chase-action="photo"]');
  const stick = el('.chase-pad'), thumb = el('.chase-thumb'), flightState = el('.chase-flight-state');
  const galleryImage = el('.chase-gallery-image'), galleryTitle = el('.chase-photo-title');
  const galleryCount = el('.chase-gallery-count'), save = el('.chase-save');
  const previous = el('[data-gallery="prev"]'), next = el('[data-gallery="next"]');
  const photos = [];
  const scope = new AbortController();
  const on = (node, event, listener) => node.addEventListener(event, listener, { signal: scope.signal });
  let phase = '', total = 0, galleryIndex = 0;
  let shownSeconds = 0;
  let stickPointer = null, stickStarted = 0, neutralTimer = 0;
  let photoTouch = null, lastTouchShot = -Infinity;

  function write(node, value) {
    if (node.textContent !== value) node.textContent = value;
  }
  function setCountdown(value) {
    const seconds = Number.isFinite(value) ? Math.min(4, Math.max(0, Math.ceil(value))) : 0;
    if (shownSeconds === seconds) return;
    shownSeconds = seconds;
    if (countdown.hidden !== !seconds) countdown.hidden = !seconds;
    write(secondsLabel, seconds ? String(seconds) : '');
  }
  function neutralize() {
    window.clearTimeout(neutralTimer);
    neutralTimer = 0;
    callbacks.onMove(0, 0);
  }
  function resetStick(allowTap = false) {
    if (stickPointer === null) {
      if (neutralTimer && !allowTap) neutralize();
      return;
    }
    const captured = stickPointer;
    stickPointer = null;
    if (stick.hasPointerCapture(captured)) stick.releasePointerCapture(captured);
    thumb.style.transform = '';
    // A quick tap can land between two game frames. Keep its tiny nudge long enough to register.
    const remaining = allowTap ? 65 - (performance.now() - stickStarted) : 0;
    if (remaining > 0) neutralTimer = window.setTimeout(neutralize, remaining);
    else neutralize();
  }
  function clearInputs() { resetStick(); photoTouch = null; }
  function moveStick(event) {
    if (event.pointerId !== stickPointer) return;
    const rect = stick.getBoundingClientRect(), radius = rect.width * .35;
    if (!radius) return;
    const x = (event.clientX - rect.left - rect.width / 2) / radius;
    const y = (event.clientY - rect.top - rect.height / 2) / radius;
    const scale = Math.max(1, Math.hypot(x, y));
    thumb.style.transform = `translate(calc(-50% + ${x / scale * radius}px), calc(-50% + ${y / scale * radius}px))`;
    callbacks.onMove(x / scale, -y / scale);
  }
  on(stick, 'pointerdown', event => {
    if (event.button !== 0 || stickPointer !== null || (phase !== 'idle' && phase !== 'chase')) return;
    event.preventDefault();
    window.clearTimeout(neutralTimer);
    neutralTimer = 0;
    stickStarted = performance.now();
    stickPointer = event.pointerId;
    stick.setPointerCapture(event.pointerId);
    moveStick(event);
  });
  on(stick, 'pointermove', moveStick);
  for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    on(stick, eventName, event => { if (event.pointerId === stickPointer) resetStick(eventName === 'pointerup'); });
  }
  on(window, 'blur', clearInputs);
  on(document, 'visibilitychange', () => { if (document.hidden) clearInputs(); });
  // A second finger may never dispatch click while the first holds the movement pad.
  on(photoButton, 'pointerdown', event => {
    if (event.pointerType !== 'touch' || photoTouch !== null || photoButton.disabled) return;
    photoTouch = event.pointerId;
    photoButton.setPointerCapture(event.pointerId);
  });
  on(photoButton, 'pointerup', event => {
    if (event.pointerId !== photoTouch) return;
    photoTouch = null;
    const rect = photoButton.getBoundingClientRect();
    if (phase !== 'chase' || photoButton.disabled || event.clientX < rect.left || event.clientX > rect.right
        || event.clientY < rect.top || event.clientY > rect.bottom) return;
    lastTouchShot = performance.now();
    callbacks.onPhoto();
  });
  for (const type of ['pointercancel','lostpointercapture']) {
    on(photoButton, type, event => { if (event.pointerId === photoTouch) photoTouch = null; });
  }

  function displayPhoto(index) {
    if (index < 0 || index >= photos.length) return;
    galleryIndex = index;
    const photo = photos[index];
    galleryImage.src = photo.url;
    galleryImage.alt = `${photo.name}에서 촬영한 동그래`;
    write(galleryTitle, photo.name);
    write(galleryCount, `${index + 1} / ${photos.length}`);
    const focused = document.activeElement;
    previous.disabled = index === 0;
    next.disabled = index === photos.length - 1;
    if ((focused === previous && previous.disabled) || (focused === next && next.disabled)) {
      const available = !previous.disabled ? previous : !next.disabled ? next : el('[data-gallery="close"]');
      available.focus({preventScroll:true});
    }
    save.href = photo.url;
    const extension = /^data:image\/jpe?g[;,]/i.test(photo.url) ? 'jpg' : 'png';
    save.download = `잔디광장-${index + 1}-${photo.name.replace(/[\\/:*?"<>|]/g, '')}.${extension}`;
    if (!gallery.open) gallery.showModal();
  }
  function closeGallery() {
    if (gallery.open) gallery.close();
  }
  on(gallery, 'keydown', event => {
    if (event.key === 'ArrowLeft') displayPhoto(galleryIndex - 1);
    else if (event.key === 'ArrowRight') displayPhoto(galleryIndex + 1);
    else return;
    event.preventDefault();
    event.stopPropagation();
  });
  on(gallery, 'click', event => {
    if (event.target === gallery) {
      const rect = gallery.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeGallery();
    }
  });
  const actionHandlers = {
    activate: callbacks.onActivate, photo: callbacks.onPhoto, retry: callbacks.onRetry,
    tour: callbacks.onTour, exit: callbacks.onExit
  };
  on(hud, 'click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    event.stopPropagation();
    if (button === photoButton && event.detail > 0 && event.pointerType !== 'mouse'
        && performance.now() - lastTouchShot < 600) return;
    if (button.dataset.photoIndex !== undefined) return displayPhoto(Number(button.dataset.photoIndex));
    if (button.dataset.gallery === 'prev') return displayPhoto(galleryIndex - 1);
    if (button.dataset.gallery === 'next') return displayPhoto(galleryIndex + 1);
    if (button.dataset.gallery === 'close') return closeGallery();
    actionHandlers[button.dataset.chaseAction]?.();
  });

  on(flash, 'animationend', () => flash.classList.remove('is-flashing'));
  function renderScore() {
    write(score, `촬영한 사진 ${photos.length} / ${total}장`);
  }
  function addPhoto(url, name) {
    if (!url) return;
    const index = photos.length;
    photos.push({url, name});
    const button = document.createElement('button'), image = document.createElement('img');
    button.type = 'button';
    button.dataset.photoIndex = String(index);
    button.setAttribute('aria-label', `${index + 1}번째 사진 크게 보기 · ${name}`);
    button.title = name;
    image.src = url;
    image.alt = name;
    const thumbnail = image.cloneNode();
    thumbnail.alt = `${index + 1}번째 촬영 · ${name}`;
    photoStack.append(thumbnail);
    button.append(image);
    filmstrip.append(button);
    renderScore();
    flash.classList.add('is-flashing');
  }
  function setPhase(value) {
    if (phase === value) return;
    phase = value;
    hud.dataset.phase = phase;
    const ended = phase === 'won' || phase === 'lost';
    top.hidden = ended || phase === 'caught';
    start.hidden = phase !== 'idle';
    stick.hidden = phase !== 'idle' && phase !== 'chase';
    objective.hidden = phase !== 'chase';
    play.hidden = phase !== 'chase';
    end.hidden = !ended;
    if (phase !== 'chase') clearInputs();
    if (ended) {
      write(title, phase === 'won' ? '광장 촬영을 마쳤습니다' : '동그래에게 잡혔습니다');
      renderScore();
      title.focus({preventScroll:true});
    }
  }
  function update(state) {
    if (state.total != null) total = state.total;
    setPhase(state.phase);
    setCountdown(phase === 'chase' && !hud.hidden ? state.countdown : 0);
    if (phase !== 'chase') return;
    const armed = state.flightArmed === true;
    if (hud.dataset.flightArmed !== String(armed)) {
      hud.dataset.flightArmed = String(armed);
      write(flightState, armed ? '비행 켜짐 · 길게 눌러 상승 · 두 번 탭해 끄기' : '비행 꺼짐 · 화면 두 번 탭해 켜기');
    }
    const inside = state.inZone ?? state.inside ?? false;
    if (photoButton.disabled === inside) photoButton.disabled = !inside;
    if (hud.classList.contains('is-in-zone') !== inside) hud.classList.toggle('is-in-zone', inside);
    write(count, `촬영 ${photos.length} / ${total}`);
    write(locationLabel, state.location || '빛나는 원으로 이동');
    const metres = state.zoneDistance ?? state.distance;
    const hasBearing = Number.isFinite(state.bearing);
    direction.hidden = !Number.isFinite(metres) && !hasBearing;
    arrow.hidden = !hasBearing || inside;
    if (!arrow.hidden) {
      const angle = `rotate(${Math.round(state.bearing * 180 / Math.PI)}deg)`;
      if (arrow.style.transform !== angle) arrow.style.transform = angle;
    }
    write(distanceLabel, inside ? '촬영 가능' : Number.isFinite(metres) ? `${Math.ceil(metres)}m` : '');
  }
  function reset() {
    setCountdown(0);
    closeGallery();
    clearInputs();
    flash.classList.remove('is-flashing');
    photos.length = 0;
    photoStack.replaceChildren();
    filmstrip.replaceChildren();
    galleryImage.removeAttribute('src');
    save.removeAttribute('href');
    hud.classList.remove('is-in-zone');
    photoButton.disabled = true;
    total = 0;
    setPhase('idle');
  }
  function show() {
    if (!phase) reset();
    hud.hidden = false;
    stage.dataset.chaseUi = 'active';
  }
  function hide() {
    setCountdown(0);
    closeGallery();
    flash.classList.remove('is-flashing');
    clearInputs();
    hud.hidden = true;
    delete stage.dataset.chaseUi;
  }
  function dispose() {
    hide();
    scope.abort();
    hud.remove();
    photos.length = 0;
  }
  return {show, hide, update, addPhoto, reset, dispose};
}
