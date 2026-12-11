import spec from './h2_portico_photo.json' with {type:'json'};

// The window and visually closed lower doors visible behind the courtyard column
// (P23/P90). Existing wall remains in place; nothing is walkable behind it.
export function addH2PorticoJoinery(T, model) {
  const roots=[], materials=new Map(), anchors=[];
  let already=false;
  model.traverse(node => {
    if (node.userData.photo_h2_portico===spec.id || node.name===spec.id) already=true;
    if (!node.isMesh && node.userData.campus_id==='H2') roots.push(node);
    if (!node.isMesh) return;
    if (node.userData['부위']===spec.anchor) anchors.push(node);
    for (const material of [].concat(node.material||[]))
      if (material.name?.startsWith('현장사진 · ')) materials.set(material.name.slice('현장사진 · '.length),material);
  });
  if (already || roots.length!==1 || anchors.length!==1 ||
      !['black','tint','steel'].every(key=>materials.has(key))) return false;
  model.updateMatrixWorld(true);
  const root=roots[0],anchor=anchors[0];
  if (anchor.parent!==root) return false;
  const q=new T.Box3().setFromObject(anchor);
  if (Math.abs(q.min.x-65.43)>.03 || Math.abs(q.max.x-70.25)>.03 ||
      Math.abs(-q.max.z-86.50)>.03) return false;
  const group=new T.Group();
  group.name=spec.id;
  group.userData={photo_h2_portico:spec.id,estimate:true,component_role:'facade_detail'};
  for (const [label,x,y,z,w,d,h,key] of spec.boxes) {
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),materials.get(key));
    mesh.name=label;
    mesh.position.set(x,z+h/2,-y);
    mesh.userData={photo_h2_portico:spec.id,estimate:true,component_role:'facade_detail'};
    group.add(mesh);
  }
  group.applyMatrix4(root.matrixWorld.clone().invert());
  root.add(group);
  return true;
}
