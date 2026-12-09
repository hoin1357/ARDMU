const format = 'donggrae-walk-views';
const endpoint = '/api/walk-views';
const directoryName = '동그래 저장 시점';
const campusName = '동양미래대 본교 캠퍼스';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const jpegPrefix = 'data:image/jpeg;base64,';
const maxRecordBytes = 6 * 1024 * 1024;
const encoder = new TextEncoder();

function isPoint(value) {
  return value && [value.x, value.y, value.z].every(Number.isFinite);
}

function validate(record) {
  const pose = record?.pose;
  if (!uuid.test(record?.id) || typeof record.createdAt !== 'string' ||
      !Number.isFinite(Date.parse(record.createdAt)) || pose?.schemaVersion !== 1 ||
      typeof pose.area !== 'string' || typeof pose.label !== 'string' ||
      !['first', 'third'].includes(pose.mode) || !isPoint(pose.feet) ||
      !isPoint(pose.camera?.position) || !isPoint(pose.camera?.direction) ||
      ![pose.camera.fov, pose.camera.aspect, pose.yaw, pose.pitch, pose.avatarYaw].every(Number.isFinite) ||
      (pose.target !== null && !isPoint(pose.target?.world))) {
    throw new Error('동그래 시점의 좌표 또는 카메라 정보가 올바르지 않습니다.');
  }
  if (typeof record.screenshot !== 'string' || !record.screenshot.startsWith(jpegPrefix + '/9j/') ||
      record.screenshot.length > maxRecordBytes ||
      encoder.encode(JSON.stringify(record)).length > maxRecordBytes) {
    throw new Error('시점의 JPEG 화면이나 파일 크기를 확인해 주세요.');
  }
  return record;
}

function packageOf(records) {
  return {format, version:1, records};
}

function unpack(text) {
  let data;
  try { data = JSON.parse(text); }
  catch { throw new Error('읽을 수 있는 JSON 파일을 골라 주세요.'); }
  if (data?.format !== format || data.version !== 1 || !Array.isArray(data.records) || !data.records.length) {
    throw new Error('동그래에서 내려받은 시점 파일을 골라 주세요.');
  }
  return data.records.map(record => {
    validate(record);
    // Import may read a partially downloaded file. A Data URL prefix alone is
    // also present on JPEGs truncated halfway through the image.
    let image;
    try { image = atob(record.screenshot.slice(jpegPrefix.length)); }
    catch { throw new Error('저장한 JPEG 화면을 읽을 수 없습니다.'); }
    if (image.length < 12 || image.charCodeAt(image.length - 2) !== 255 ||
        image.charCodeAt(image.length - 1) !== 217) {
      throw new Error('저장한 JPEG 화면이 완전하지 않습니다.');
    }
    return record;
  });
}

function compactDate(value) {
  return new Date(value).toISOString().replace(/[-:.]/g, '');
}

function fileName(record) {
  return compactDate(record.createdAt) + '-' + record.id + '.json';
}

function download(recordOrRecords) {
  const records = Array.isArray(recordOrRecords) ? recordOrRecords : [recordOrRecords];
  if (!records.length) return;
  const blob = new Blob([JSON.stringify(packageOf(records))], {type:'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = records.length === 1 ? '동그래-시점-' + fileName(records[0]) :
    '동그래-시점-' + compactDate(Date.now()) + '.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(format, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('views', {keyPath:'id'});
      req.result.createObjectStore('settings');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('다른 탭이 시점 보관함을 사용하고 있습니다.'));
  });
}

function dbRequest(db, store, mode, action) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const request = action(tx.objectStore(store));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = tx.onabort = () => reject(tx.error || new Error('시점을 보관할 수 없습니다.'));
  });
}

// Stable across re-imports even if an editor reordered JSON object keys.
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
}

function sameRecord(a, b) {
  return a.screenshot === b.screenshot &&
    JSON.stringify(canonical({...a, screenshot:undefined})) === JSON.stringify(canonical({...b, screenshot:undefined}));
}

function conflict() {
  return new Error('같은 시점 번호에 다른 내용이 있습니다. 원래 기록을 확인해 주세요.');
}

function addRecords(db, records) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('views', 'readwrite');
    const store = tx.objectStore('views');
    let reason;
    for (const record of records) {
      const req = store.get(record.id);
      req.onsuccess = () => {
        if (!req.result) store.add(record);
        else if (!sameRecord(req.result, record)) {
          reason = conflict();
          tx.abort();
        }
      };
    }
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(reason || tx.error);
  });
}

async function saveInFolder(folder, record) {
  const name = fileName(record);
  let handle;
  try { handle = await folder.getFileHandle(name); }
  catch (error) { if (error.name !== 'NotFoundError') throw error; }
  if (handle) {
    const prior = unpack(await (await handle.getFile()).text());
    if (prior.length !== 1 || !sameRecord(prior[0], record)) throw conflict();
    return;
  }
  handle = await folder.getFileHandle(name, {create:true});
  const writer = await handle.createWritable();
  try {
    await writer.write(JSON.stringify(packageOf([record])));
    await writer.close();
  } catch (error) {
    await writer.abort().catch(() => {});
    throw error;
  }
}

export function createWalkViewStore() {
  const memory = new Map();
  const localWeb = location.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  let database, service, folder;
  function db() {
    if (!database) database = openDatabase().catch(() => null);
    return database;
  }
  async function hasService() {
    if (!localWeb) return false;
    if (!service) {
      service = fetch(endpoint + '?status=1', {cache:'no-store', credentials:'same-origin'})
        .then(async response => {
          const meta = response.ok && response.headers.get('content-type')?.includes('application/json') && await response.json();
          return meta?.service === format && meta.version === 1;
        }).catch(() => false);
    }
    const available = await service;
    if (!available) service = null;
    return available;
  }
  async function linkedFolder() {
    if (folder === undefined) {
      const database = await db();
      folder = database ? await dbRequest(database,'settings','readonly',s => s.get('folder')).catch(() => null) : null;
    }
    return folder && await folder.queryPermission({mode:'readwrite'}) === 'granted' ? folder : null;
  }
  async function linkFolder() {
    let selected;
    try { selected = await window.showDirectoryPicker({id:'donggrae-walk-views',mode:'readwrite'}); }
    catch (error) { if (error.name === 'AbortError') return null; throw error; }
    if (selected.name !== directoryName) {
      if (selected.name !== campusName) {
        try { selected = await selected.getDirectoryHandle(campusName); }
        catch (error) { if (error.name !== 'NotFoundError') throw error; }
      }
      selected = await selected.getDirectoryHandle(directoryName, {create:true});
    }
    const database = await db();
    if (database) await dbRequest(database,'settings','readwrite',s => s.put(selected,'folder'));
    folder = selected;
    return selected.name;
  }
  async function save(record) {
    validate(record);
    let storage;
    if (await hasService()) {
      const response = await fetch(endpoint, {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(record),
        cache:'no-store', credentials:'same-origin',
      }).catch(() => null);
      if (response?.status === 409) throw conflict();
      if (response?.ok) {
        const reply = await response.json().catch(() => null);
        if (reply?.service === format && reply.record === record.id) storage = 'project';
      }
    }
    if (!storage) {
      const destination = await linkedFolder().catch(() => null);
      if (destination) {
        try { await saveInFolder(destination,record); storage = 'folder'; }
        catch (error) {
          if (!['NotAllowedError','NotFoundError','QuotaExceededError','NotReadableError','NoModificationAllowedError','AbortError'].includes(error.name)) throw error;
        }
      }
    }
    if (!storage) { download(record); storage = 'download'; }
    const database = await db();
    const historySaved = Boolean(database && await addRecords(database,[record]).then(() => true,() => false));
    memory.set(record.id, record);
    return {record,storage,historySaved};
  }
  async function list() {
    const records = new Map(memory);
    const database = await db();
    if (database) {
      const saved = await dbRequest(database,'views','readonly',s => s.getAll()).catch(() => []);
      for (const record of saved) records.set(record.id,record);
    }
    const localFolder = await linkedFolder().catch(() => null);
    if (localFolder) {
      try {
        for await (const handle of localFolder.values()) {
          if (handle.kind !== 'file' || !/^\d{8}T\d{9}Z-[\da-f-]{36}\.json$/i.test(handle.name)) continue;
          const id = handle.name.slice(-41,-5);
          if (records.has(id)) continue;
          try {
            const file = await handle.getFile();
            if (file.size > maxRecordBytes + 1024) continue;
            for (const row of unpack(await file.text())) records.set(row.id,row);
          } catch { /* A different or partially copied file is not a saved view. */ }
        }
      } catch { /* Revoked folder access still leaves the browser history available. */ }
    }
    if (await hasService()) {
      try {
        const response = await fetch(endpoint,{cache:'no-store',credentials:'same-origin'});
        const result = response.ok && await response.json();
        if (result?.service === format && result.version === 1 && Array.isArray(result.records)) {
          for (const row of result.records) records.set(row.id,validate(row));
        }
      } catch { /* Browser history remains usable when the local helper is offline. */ }
    }
    return [...records.values()].sort((a,b) => Date.parse(b.createdAt)-Date.parse(a.createdAt));
  }
  async function importFiles(files) {
    const records = new Map();
    for (const file of files) {
      const batch = unpack(await file.text());
      for (const row of batch) {
        const existing = records.get(row.id) || memory.get(row.id);
        if (existing && !sameRecord(existing,row)) throw conflict();
        records.set(row.id,row);
      }
    }
    const result = [...records.values()];
    const database = await db();
    if (!database) throw new Error('브라우저 저장공간을 열 수 없습니다. 시점 파일을 보관해 주세요.');
    await addRecords(database,result);
    for (const row of result) memory.set(row.id,row);
    return result;
  }
  return {
    save, list, get:async id => (await list()).find(r => r.id === id) || null,
    download,importFiles,linkFolder,
    canLinkFolder:window.isSecureContext && typeof window.showDirectoryPicker === 'function',
  };
}
