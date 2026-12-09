// The portal quad displays a different scene. Its projected texture coordinates
// and virtual camera identify the actual destination surface behind each pixel.
const portals = new WeakMap();
const batches = new WeakMap();
export function registerWalkViewPortal(mesh, getView) {
  portals.set(mesh, getView);
}

// A render batch inherits its first mesh's labels. Keep the source of each
// triangle range before removing the originals so a saved point is traceable.
export function registerWalkViewBatch(mesh, sources) {
  let end = 0;
  batches.set(mesh, sources.map(source => {
    end += (source.geometry.index?.count ?? source.geometry.attributes.position.count) / 3;
    let part;
    for (let node = source; node && !part; node = node.parent) part = node.userData['부위'];
    return {end, name:source.name, part};
  }));
}

let sampleContext;
function textureChannel(texture, hit, channel) {
  const uv = texture.channel === 1 ? hit.uv1 : hit.uv;
  const image = texture.image;
  if (!uv || !image?.width || !image.height) return 1;
  if (texture.matrixAutoUpdate) texture.updateMatrix();
  const point = texture.transformUv(uv.clone());
  const x = Math.min(image.width - 1, Math.max(0, Math.floor(point.x * image.width)));
  const y = Math.min(image.height - 1, Math.max(0, Math.floor(point.y * image.height)));
  if (image.data) {
    const data = image.data, stride = data.length / (image.width * image.height);
    if (channel >= stride) return channel === 3 ? 1 : 0;
    const value = data[(y * image.width + x) * stride + channel];
    return data instanceof Uint8Array || data instanceof Uint8ClampedArray ? value / 255 : value;
  }
  if (typeof document === 'undefined') return 1;
  if (!sampleContext) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    sampleContext = canvas.getContext('2d', {willReadFrequently:true});
  }
  if (!sampleContext) return 1;
  try {
    sampleContext.clearRect(0, 0, 1, 1);
    sampleContext.drawImage(image, x, y, 1, 1, 0, 0, 1, 1);
    return sampleContext.getImageData(0, 0, 1, 1).data[channel] / 255;
  } catch {
    // An unavailable or cross-origin image cannot be sampled by the CPU.
    sampleContext = null;
    return 1;
  }
}

function visibleSurface(material, hit) {
  if (!material?.visible || !material.colorWrite || material.isShadowMaterial) return false;
  const planes = material.clippingPlanes;
  if (planes?.length) {
    const behind = plane => plane.distanceToPoint(hit.point) < 0;
    if (material.clipIntersection ? planes.every(behind) : planes.some(behind)) return false;
  }
  if (material.transparent || material.alphaTest > 0) {
    let alpha = material.opacity;
    if (material.map) alpha *= textureChannel(material.map, hit, 3);
    if (material.alphaMap) alpha *= textureChannel(material.alphaMap, hit, 1);
    if (alpha <= 0 || alpha < material.alphaTest) return false;
  }
  return true;
}

function surfaceInfo(hit, material, levels, groups) {
  const mesh = hit.object, p = hit.point;
  const source = batches.get(mesh)?.find(entry => hit.faceIndex < entry.end);
  let level, outdoorView = false, part, groupKey, role;
  for (let node = mesh; node; node = node.parent) {
    const data = node.userData;
    part ||= data['부위'];
    role ||= data.component_role;
    groupKey ||= data.groupKey;
    outdoorView ||= node.name.endsWith(' · 창밖');
    level ||= groups.get(node) || levels?.get(data.survey_level || data.campus_plan_floor);
  }
  const result = {
    world:{x:p.x, y:p.y, z:p.z}, distance:hit.distance,
    name:(source ? source.part || source.name : part || mesh.name) || material.name || '모델 표면',
    material:material.name || null, meshName:(source ? source.name : mesh.name) || null, faceIndex:hit.faceIndex
  };
  if (role) result.role = role;
  if (groupKey) result.groupKey = groupKey;
  if (hit.instanceId !== undefined) result.instanceId = hit.instanceId;
  if (level && !outdoorView) {
    result.levelId = level.plan.id;
    result.levelLabel = level.plan.label;
    const [u,v] = level.nav.local(p.x,p.z);
    result.local = {u,v,h:p.y-level.plan.origin[2]};
  }
  return result;
}

export function pickWalkViewTarget(T, scene, camera, {exclude, levels} = {}) {
  const groups = new Map();
  for (const level of levels?.values() || []) groups.set(level.group, level);
  const ray = new T.Raycaster(), projected = new T.Vector3();
  const center = new T.Vector2(0,0);
  scene.updateMatrixWorld();
  camera.updateWorldMatrix(true,false);

  function pick(root, eye, ndc, preview = false) {
    ray.setFromCamera(ndc, eye);
    ray.layers.mask = eye.layers.mask;
    const hits = [];
    function visit(node) {
      if ((!node.visible && !(preview && node === root)) || exclude?.has(node)) return;
      if (node.isMesh && node.layers.test(eye.layers) && !node.isReflector &&
          !(node.renderOrder < 0 && node.material?.uniforms?.sky)) {
        if (portals.has(node)) {
          if (!preview) T.Mesh.prototype.raycast.call(node, ray, hits);
        } else {
          node.raycast(ray, hits);
        }
      }
      for (const child of node.children) visit(child);
    }
    visit(root);
    hits.sort((a,b) => a.distance - b.distance);
    for (const hit of hits) {
      const object = hit.object;
      const material = Array.isArray(object.material) ? object.material[hit.face.materialIndex] : object.material;
      if (!visibleSurface(material, hit)) continue;
      const doorView = portals.get(object);
      if (doorView) {
        const view = doorView();
        if (!view) return null;
        const sample = object.worldToLocal(hit.point.clone()).applyMatrix4(view.projection);
        const pixel = new T.Vector2(T.MathUtils.clamp(sample.x,-1,1),T.MathUtils.clamp(sample.y,-1,1));
        const target = pick(view.root, view.eye, pixel, true);
        if (target) target.throughDoor = true;
        return target;
      }
      // The preview uses an oblique near plane. Checking actual clip space
      // rejects triangles between its virtual camera and the far door jambs.
      const depth = projected.copy(hit.point).project(eye).z;
      if (depth < -1 || depth > 1) continue;
      return surfaceInfo(hit, material, levels, groups);
    }
    return null;
  }
  return pick(scene, camera, center);
}
