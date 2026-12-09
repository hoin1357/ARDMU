import {detailPlacementMatrix} from './plan_registration.js';
import {planVideoDetails} from './plan_video_details.js';

// Some original video-study meshes combine furniture and walls in one material
// primitive. Keep only triangles belonging to the documented object bounds.
function cropStudyGeometry(T, geometry, meshToRoom, bounds) {
  if (!bounds) return geometry;
  const pos = geometry.getAttribute('position'), idx = geometry.index;
  const count = idx ? idx.count : pos.count;
  const tri = new T.Vector3(), point = new T.Vector3();
  const included = [], extents = new T.Box3();
  const groups = geometry.groups.length ? geometry.groups : [{start: 0, count, materialIndex: 0}];
  const pieces = [];
  const [xmin, ymin, hmin, xmax, ymax, hmax] = bounds;
  for (const group of groups) {
    const start = included.length, end = Math.min(count, group.start + group.count);
    for (let i = group.start; i + 2 < end; i += 3) {
      const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i+1) : i+1, c = idx ? idx.getX(i+2) : i+2;
      tri.fromBufferAttribute(pos, a).add(point.fromBufferAttribute(pos, b))
        .add(point.fromBufferAttribute(pos, c)).multiplyScalar(1/3).applyMatrix4(meshToRoom);
      if (tri.x < xmin || tri.x > xmax || -tri.z < ymin || -tri.z > ymax || tri.y < hmin || tri.y > hmax) continue;
      included.push(a, b, c);
      for (const v of [a,b,c]) extents.expandByPoint(point.fromBufferAttribute(pos, v));
    }
    if (included.length > start) pieces.push([start, included.length-start, group.materialIndex]);
  }
  if (!included.length) return null;
  const result = new T.BufferGeometry();
  for (const [name, attr] of Object.entries(geometry.attributes)) result.setAttribute(name, attr);
  result.setIndex(included);
  for (const piece of pieces) result.addGroup(...piece);
  result.boundingBox = extents;
  result.boundingSphere = extents.getBoundingSphere(new T.Sphere());
  return result;
}

export function decoratePlanFromVideoStudy(T, level, room) {
  const entry = planVideoDetails[level.plan.id];
  if (!entry || !room) return;
  room.updateWorldMatrix(true, true);
  const worldToRoom = room.matrixWorld.clone().invert();
  const placements = entry.sets.map(set => detailPlacementMatrix(T, set));
  function visit(node, sourceName) {
    const name = node.userData?.name || sourceName || node.name;
    if (node.isMesh) {
      const meshToRoom = new T.Matrix4().multiplyMatrices(worldToRoom, node.matrixWorld);
      for (const [i,set] of entry.sets.entries()) {
        if (!set.match.test(name)) continue;
        const geometry = cropStudyGeometry(T, node.geometry, meshToRoom, set.box);
        if (!geometry) continue;
        const copy = new T.Mesh(geometry, node.material);
        copy.name = name;
        copy.userData = {...node.userData, campus_plan_photo: level.plan.id};
        copy.matrix.multiplyMatrices(placements[i], meshToRoom);
        copy.matrix.decompose(copy.position, copy.quaternion, copy.scale);
        copy.matrixAutoUpdate = false;
        level.group.add(copy);
      }
    }
    for (const child of node.children) visit(child, name);
  }
  for (const child of room.children) visit(child, '');
}
