// The GLB stores glazing, rails and handles in separate material batches.
// Reconstruct one closed-pose transform per part and move all of them together.
export function makeSurveyLeaf(T,objects,side) {
  const data=objects[0].userData,p=data.survey_door_pivot;
  if(!p||p.length!==3)return null;
  const hinge=new T.Vector3(...p),angle=data.survey_door_angle||0;
  const slide=data.survey_door_slide;
  const dx=slide?.[0]||0,dz=slide?.at(-1)||0;
  const origin=new T.Matrix4().makeTranslation(-hinge.x,-hinge.y,-hinge.z);
  const turn=new T.Matrix4(),transform=new T.Matrix4(),inverseParent=new T.Matrix4();
  function motion(t) {
    return transform.makeTranslation(hinge.x+t*dx,hinge.y,hinge.z+t*dz)
      .multiply(turn.makeRotationY(angle*t)).multiply(origin);
  }
  const fromOpen=motion(1).clone().invert();
  const parts=[],meshes=[];
  for(const object of objects){
    object.updateWorldMatrix(true,false);
    const closed=object.matrixWorld.clone();
    if(object.userData.survey_door_baked_open)closed.premultiply(fromOpen);
    parts.push({object,closed});
    object.traverse(mesh=>{if(mesh.isMesh)meshes.push(mesh);});
  }
  if(!meshes.length)return null;
  function render(t) {
    motion(t);
    for(const {object,closed} of parts){
      inverseParent.copy(object.parent.matrixWorld).invert();
      object.matrix.copy(inverseParent).multiply(transform).multiply(closed);
      object.matrix.decompose(object.position,object.quaternion,object.scale);
      object.matrixAutoUpdate=false;
      object.updateMatrixWorld(true);
    }
  }
  render(0);
  // Project the actual closed leaf, including its pull, onto the doorway axes.
  let lo=Infinity,hi=-Infinity,near=Infinity,far=-Infinity,bottom=Infinity,top=-Infinity;
  const vertex=new T.Vector3();
  for(const mesh of meshes){
    const vertices=mesh.geometry.getAttribute('position');
    for(let i=0;i<vertices.count;i++){
      vertex.fromBufferAttribute(vertices,i).applyMatrix4(mesh.matrixWorld);
      bottom=Math.min(bottom,vertex.y);top=Math.max(top,vertex.y);
      const x=vertex.x-hinge.x,z=vertex.z-hinge.z;
      const u=x*side.nz-z*side.nx,v=x*side.nx+z*side.nz;
      lo=Math.min(lo,u);hi=Math.max(hi,u);near=Math.min(near,v);far=Math.max(far,v);
    }
  }
  const reach=Math.max(Math.abs(lo),Math.abs(hi))+Math.hypot(dx,dz)+.2;
  function intersects(pos,r,t) {
    if(pos.y>top-.025||pos.y+1.45<bottom)return false;
    const x=pos.x-hinge.x,z=pos.z-hinge.z;
    if(Math.abs(x)>reach+r||Math.abs(z)>reach+r)return false;
    const c=Math.cos(angle*t),s=Math.sin(angle*t);
    const xx=x-t*dx,zz=z-t*dz;
    const bx=c*xx-s*zz,bz=s*xx+c*zz;
    const u=bx*side.nz-bz*side.nx,v=bx*side.nx+bz*side.nz;
    return Math.hypot(Math.max(lo-u,0,u-hi),Math.max(near-v,0,v-far))<r;
  }
  function swept(pos,r,from,to) {
    const x=pos.x-hinge.x,z=pos.z-hinge.z;
    if(Math.abs(x)>reach+r||Math.abs(z)>reach+r)return false;
    const steps=Math.max(1,Math.ceil(Math.abs(to-from)*(Math.abs(angle)*reach+Math.hypot(dx,dz))/.07));
    for(let i=0;i<=steps;i++)if(intersects(pos,r,from+(to-from)*i/steps))return true;
    return false;
  }
  return {side,meshes,render,intersects,swept};
}
