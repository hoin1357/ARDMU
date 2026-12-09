import {createWalkViewStore} from './walk_view_store.js';

const byId = id => document.getElementById(id);
const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  month:'long', day:'numeric', hour:'2-digit', minute:'2-digit', second:'2-digit',
  hourCycle:'h23',
});

function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function button(text, id) {
  const el = node('button', text);
  el.type = 'button';
  if (id) el.id = id;
  return el;
}

function describePoint(point) {
  return ['X', 'Y', 'Z'].map(axis => axis + ' ' + point[axis.toLowerCase()].toFixed(2)).join('  ') + ' m';
}

// Some touch browsers skip the synthetic click immediately after a joystick or camera drag.
function bindWalkButton(el, action) {
  let press = null, lastTouch = -Infinity;
  el.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && !press) {
      press = {id:event.pointerId, x:event.clientX, y:event.clientY};
    }
  });
  el.addEventListener('pointercancel', () => { press = null; });
  el.addEventListener('pointerup', event => {
    const start = press;
    press = null;
    if (!start || start.id !== event.pointerId) return;
    lastTouch = performance.now();
    if (Math.hypot(event.clientX-start.x, event.clientY-start.y) > 12 ||
        !el.contains(document.elementFromPoint(event.clientX,event.clientY))) return;
    event.preventDefault();
    action();
  });
  el.addEventListener('click', event => {
    if (event.detail && performance.now()-lastTouch < 800 && event.pointerType !== 'mouse') return;
    action();
  });
}

function takeScreenshot(canvas) {
  // Copy synchronously while the default WebGL framebuffer still contains the frame.
  const scale = Math.min(1, 2048 / Math.max(canvas.width, canvas.height));
  const copy = document.createElement('canvas');
  copy.width = Math.max(1, Math.round(canvas.width * scale));
  copy.height = Math.max(1, Math.round(canvas.height * scale));
  const ctx = copy.getContext('2d');
  ctx.fillStyle = '#e6eae1';
  ctx.fillRect(0, 0, copy.width, copy.height);
  ctx.drawImage(canvas, 0, 0, copy.width, copy.height);
  const jpeg = copy.toDataURL('image/jpeg', .92);
  return jpeg.length < 6_000_000 ? jpeg : copy.toDataURL('image/jpeg', .8);
}

function newViewId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join('-');
}

export function installSavedViews({stage, canvas, player, render}) {
  const store = createWalkViewStore();
  const dialog = byId('saved-views-dialog');
  const info = byId('saved-views-info');
  const headerOpen = byId('saved-views-open');
  const list = byId('saved-views-list');
  const exportAll = byId('saved-views-export');
  const folder = byId('saved-views-folder');
  const folderHelp = byId('saved-views-folder-help');
  const file = byId('saved-views-file');
  const hud = stage.querySelector('.walk-hud');
  const actions = node('div', '', 'walk-save-tools');
  const save = button('현재 시점 저장', 'walk-save-view');
  save.title = '화면 가운데를 맞추고 현재 시점 저장 (P)';
  save.setAttribute('aria-keyshortcuts', 'P');
  const shortcut = node('small', ' P');
  shortcut.setAttribute('aria-hidden', 'true');
  save.append(shortcut);
  const open = button('저장 목록', 'walk-saved-views');
  open.setAttribute('aria-haspopup', 'dialog');
  actions.append(save, open);
  const aim = node('span', '', 'walk-aim');
  aim.setAttribute('aria-hidden', 'true');
  const message = node('p', '', 'walk-save-status');
  message.setAttribute('role', 'status');
  hud.append(actions, aim, message);
  headerOpen.hidden = false;
  const revision = byId('glb-data').dataset;
  let timeout, records = [], loading = 0;

  function announce(text) {
    clearTimeout(timeout);
    message.textContent = text;
    timeout = setTimeout(() => { message.textContent = ''; }, 5500);
  }

  async function capture() {
    if (save.disabled || !player.active || player.chasing || dialog.open) return;
    save.disabled = true;
    try {
      render();
      const pose = player.captureWalkView();
      if (!pose) throw new Error('엘리베이터가 도착한 뒤 현재 시점을 저장해 주세요.');
      const record = {
        id:newViewId(), createdAt:new Date().toISOString(),
        pose, screenshot:takeScreenshot(canvas),
        modelSha256:revision.modelSha256, viewerSha256:revision.viewerSha256,
      };
      const result = await store.save(record);
      const message = {
        project:'시점을 프로젝트 폴더에 저장했습니다.',
        folder:'시점을 연결한 폴더에 저장했습니다.',
        download:store.canLinkFolder
          ? '시점 파일 다운로드를 요청했습니다. 다음부터 프로젝트에 모으려면 저장 목록에서 폴더를 연결하세요.'
          : '시점 파일 다운로드를 요청했습니다. 내려받은 JSON에 화면과 좌표가 들어 있습니다.',
      }[result.storage];
      announce(message || '시점을 저장했습니다.');
    } catch (error) {
      announce(error.message || '시점을 저장할 수 없습니다.');
    } finally {
      save.disabled = false;
    }
  }

  function makeRow(record) {
    const item = node('li', '', 'saved-view-item');
    const thumbnail = node('img');
    thumbnail.src = record.screenshot;
    thumbnail.alt = '저장한 동그래 화면';
    thumbnail.loading = 'lazy';
    const details = node('div');
    const pose = record.pose;
    const time = node('time', dateFormat.format(new Date(record.createdAt)));
    time.dateTime = record.createdAt;
    const coords = pose.target?.world;
    const line = coords ? '바라본 지점 · ' + describePoint(coords)
                        : '화면 중앙에 닿은 표면 없음';
    details.append(node('strong', pose.label), time,
      node('p', line), node('p', '동그래 위치 · ' + describePoint(pose.feet)));
    const jump = button('다시 보기');
    jump.onclick = async () => {
      try {
        if (!await player.restoreWalkView(pose)) throw new Error('현재 모형에서 이 시점을 열 수 없습니다.');
        dialog.close();
        canvas.focus({preventScroll:true});
      } catch (error) { info.textContent = error.message; }
    };
    const download = button('파일 받기');
    download.onclick = () => store.download([record]);
    details.append(jump, download);
    item.append(thumbnail, details);
    return item;
  }

  async function refresh(status) {
    const request = ++loading;
    try {
      const data = await store.list();
      if (request !== loading || !dialog.open) return;
      records = data;
      list.replaceChildren(...records.map(makeRow));
      exportAll.disabled = !records.length;
      info.textContent = status || (records.length
        ? '저장한 시점 ' + records.length + '개'
        : '아직 저장한 시점이 없습니다. 걷기 화면에서 고칠 곳을 가운데에 맞추고 현재 시점 저장을 누르세요.');
    } catch (error) {
      if (request === loading) info.textContent = error.message;
    }
  }

  function showList() {
    if (dialog.open) return;
    dialog.showModal();
    stage.dispatchEvent(new Event('campus-dialog-open'));
    if (document.pointerLockElement) document.exitPointerLock();
    info.textContent = '저장한 시점을 불러오는 중입니다.';
    refresh();
  }
  bindWalkButton(open, showList);
  headerOpen.onclick = showList;
  byId('saved-views-close').onclick = () => dialog.close();
  bindWalkButton(save, capture);
  exportAll.onclick = () => store.download(records);
  byId('saved-views-import').onclick = () => file.click();
  file.onchange = async () => {
    const selected = Array.from(file.files);
    file.value = '';
    if (!selected.length) return;
    try {
      await store.importFiles(selected);
      await refresh('파일에서 시점을 불러왔습니다.');
    } catch (error) { await refresh(error.message); }
  };
  folder.hidden = !store.canLinkFolder;
  folderHelp.hidden = !store.canLinkFolder || location.protocol !== 'file:';
  folder.onclick = async () => {
    try {
      const selected = await store.linkFolder();
      if (selected) await refresh('저장 폴더를 연결했습니다.');
    } catch (error) {
      if (error.name !== 'AbortError') info.textContent = error.message;
    }
  };
  window.addEventListener('keydown', event => {
    if (event.code !== 'KeyP' || event.repeat || event.isComposing || event.ctrlKey ||
        event.altKey || event.metaKey || document.querySelector('dialog[open]') ||
        event.target.closest?.('input,select,textarea,[contenteditable="true"]') ||
        !player.active || player.chasing) return;
    event.preventDefault();
    capture();
  });
}
