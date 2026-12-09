// Ray-pick only when the visitor taps, clicks, or requests the door under the crosshair.
// The camera can be behind the mascot. Reach is measured from the visitor as well.
export function createDoorPicker(T) {
  const ray = new T.Raycaster();
  const center = new T.Vector2();
  const visitor = new T.Vector3(), direction = new T.Vector3();
  const bounds = new T.Box3(), entry = new T.Vector3();
  const hits = [], owners = new Map();

  function visibleIn(obj,scene) {
    for (let p=obj; p; p=p.parent) {
      if (!p.visible) return false;
      if (p===scene) return true;
    }
    return false;
  }

  function intersectsBefore(mesh, limit) {
    if (mesh.isInstancedMesh || mesh.isSkinnedMesh) return false;
    const geom = mesh.geometry;
    if (!geom.boundingBox) geom.computeBoundingBox();
    bounds.copy(geom.boundingBox).applyMatrix4(mesh.matrixWorld);
    if (!bounds.containsPoint(ray.ray.origin) &&
        (!ray.ray.intersectBox(bounds, entry) || entry.distanceTo(ray.ray.origin) > limit)) return false;
    hits.length = 0;
    ray.intersectObject(mesh, false, hits);
    return hits.some(hit=>{
      const mat=Array.isArray(mesh.material) ? mesh.material[hit.face?.materialIndex] : mesh.material;
      return mat?.visible && mat.colorWrite && !(mat.transparent && mat.opacity<.04) && !mat.isShadowMaterial;
    });
  }

  function obstructed(root, limit) {
    ray.far = limit - .035;
    if (ray.far<=0) return false;
    function visit(obj) {
      if (!obj.visible || obj.userData.doorPickThrough) return false;
      if (obj.isMesh && !owners.has(obj) && obj.layers.test(ray.layers) && intersectsBefore(obj, ray.far)) return true;
      return obj.children.some(visit);
    }
    return visit(root);
  }

  return function pick(camera, ndc, targets, scene, playerPosition, maxRange=4.8) {
    owners.clear();
    for (const {key,mesh} of targets) {
      if (mesh?.isMesh && visibleIn(mesh,scene)) owners.set(mesh,key);
    }
    if (!owners.size) return null;
    camera.updateWorldMatrix(true,false);
    ray.layers.mask = camera.layers.mask;
    ray.near = 0;
    ray.setFromCamera(ndc || center, camera);
    visitor.copy(playerPosition);
    visitor.y += 1.25;
    ray.far = maxRange + ray.ray.origin.distanceTo(visitor);
    hits.length = 0;
    for (const mesh of owners.keys()) {
      mesh.updateWorldMatrix(true,false);
      ray.intersectObject(mesh,false,hits);
    }
    hits.sort((a,b)=>a.distance-b.distance);
    const hit = hits[0];
    if (!hit || visitor.distanceTo(hit.point)>maxRange || obstructed(scene,hit.distance)) return null;
    // A third-person camera peeking past a corner still needs a clear reach from the mascot.
    if (ray.ray.origin.distanceToSquared(visitor)>.25) {
      direction.subVectors(hit.point,visitor);
      const distance=direction.length();
      ray.set(visitor,direction.normalize());
      if (obstructed(scene,distance)) return null;
    }
    return owners.get(hit.object);
  };
}
