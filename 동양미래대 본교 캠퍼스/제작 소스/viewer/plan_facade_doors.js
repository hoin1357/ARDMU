// Older campus files can contain an exterior opening without the movable
// leaves now shipped in the GLB. Place the opposite drawing's real leaves at
// that jamb and apply the same door pose and capsule test on both sides.
export function createPlanFacadeDoors(T,{model,levels,planRoutes,legacy}) {
  const nativeKeys=new Set(Array.from(legacy.targets(null),item=>item.key));
  const byBank=new Map(),targets=[],all=[],point=new T.Vector3();
  model.updateWorldMatrix(true,false);
  const modelInverse=model.matrixWorld.clone().invert();

  for(const {side,destination,planDoorKeys,routeKey} of planRoutes.current(null)){
    if(!planDoorKeys?.length||nativeKeys.has(routeKey)||nativeKeys.has(side.key))continue;
    const level=levels.get(destination.area);
    const bank=level?.doorBanks?.get(destination.doorIndex);
    if(!bank?.leaves.length)continue;
    const key=bank.key;
    level.group.updateWorldMatrix(true,false);
    const scale=side.width/bank.width;
    // A person walking toward the outside bank sees the opposite face of
    // the inside leaves. The frame rotation is identical to portal crossing.
    const placed=new T.Matrix4().makeTranslation(side.x,side.y,side.z)
      .multiply(new T.Matrix4().makeRotationY(destination.yaw-side.yaw+Math.PI))
      .multiply(new T.Matrix4().makeScale(scale,side.height/bank.height,scale))
      .multiply(new T.Matrix4().makeTranslation(-destination.x,-destination.y,-destination.z))
      .multiply(level.group.matrixWorld);
    const facade=new T.Group();
    facade.name=side.label+' · 실외 문짝';
    facade.matrixAutoUpdate=false;
    facade.matrix.multiplyMatrices(modelInverse,placed);
    model.add(facade);
    const leaves=bank.leaves.map(source=>{
      const meshGroup=source.clone(true);
      facade.add(meshGroup);
      meshGroup.traverse(mesh=>{if(mesh.isMesh)targets.push({key,mesh});});
      const motion=source.userData.planDoorMotion;
      const x=source.position.x-motion.dx*bank.fraction;
      const z=source.position.z+motion.dy*bank.fraction;
      return {meshGroup,motion,x,y:source.position.y,z};
    });
    facade.updateWorldMatrix(true,true);
    const entry={bank,leaves,scale,inverse:placed.clone().invert(),fraction:bank.fraction};
    if(!byBank.has(key))byBank.set(key,[]);
    byBank.get(key).push(entry);
    all.push(entry);
  }
  function hits(entry,pos,r,t){
    point.copy(pos).applyMatrix4(entry.inverse);
    return entry.bank.intersectsLocal(point.x,-point.z,point.y,r/entry.scale,t);
  }
  return {
    targets:area=>area==null?targets:[],
    setFraction(key,fraction){
      for(const entry of byBank.get(key)||[]){
        if(entry.fraction===fraction)continue;
        entry.fraction=fraction;
        for(const {meshGroup,motion,x,y,z} of entry.leaves){
          meshGroup.position.set(x+motion.dx*fraction,y,z-motion.dy*fraction);
          meshGroup.rotation.y=motion.angle*fraction;
          meshGroup.updateWorldMatrix(false,true);
        }
      }
    },
    intersects(key,pos,r,t){
      return byBank.get(key)?.some(entry=>hits(entry,pos,r,t))||false;
    },
    blocks(area,pos,r){
      return area==null&&all.some(entry=>hits(entry,pos,r,entry.fraction));
    },
  };
}
