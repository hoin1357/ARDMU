export function createRearGate(T,root,nav){
  let leaf;
  root.traverse(object=>{if(object.userData.rear_pedestrian_leaf)leaf=object;});
  if(!leaf)return null;
  leaf.updateWorldMatrix(true,true);
  const hinge=leaf.getWorldPosition(new T.Vector3());
  const angle=T.MathUtils.degToRad(leaf.userData.rear_open_degrees);
  if(!leaf.userData.rear_gate_baked_open&&Number.isFinite(angle)){
    const up=new T.Vector3(0,1,0).applyQuaternion(leaf.parent.getWorldQuaternion(new T.Quaternion()).invert());
    leaf.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(up,angle));
    leaf.updateWorldMatrix(false,true);
  }
  const bounds=new T.Box3().setFromObject(leaf,true);
  if(bounds.isEmpty())return null;
  const center=bounds.getCenter(new T.Vector3());
  const length=Math.hypot(center.x-hinge.x,center.z-hinge.z);
  if(length<.1)return null;
  const ux=(center.x-hinge.x)/length,uz=(center.z-hinge.z)/length;
  let uMin=Infinity,uMax=-Infinity,vMin=Infinity,vMax=-Infinity;
  const point=new T.Vector3();
  leaf.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const vertices=mesh.geometry.getAttribute('position');
    for(let i=0;i<vertices.count;i++){
      point.fromBufferAttribute(vertices,i).applyMatrix4(mesh.matrixWorld).sub(hinge);
      const u=point.x*ux+point.z*uz,v=point.z*ux-point.x*uz;
      uMin=Math.min(uMin,u);uMax=Math.max(uMax,u);
      vMin=Math.min(vMin,v);vMax=Math.max(vMax,v);
    }
  });
  const corners=[[uMin,vMin],[uMin,vMax],[uMax,vMax],[uMax,vMin]];
  const polygon=corners.map(([u,v])=>[hinge.x+ux*u-uz*v,hinge.z+uz*u+ux*v]);
  nav.addSwingingGate({bottom:bounds.min.y,top:bounds.max.y,polygon},hinge,
    Math.max(...corners.map(([u,v])=>Math.hypot(u,v))));
  return {state:'open'};
}
