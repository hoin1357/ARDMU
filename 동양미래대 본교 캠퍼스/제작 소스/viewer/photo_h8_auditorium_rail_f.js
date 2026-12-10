// The auditorium's far half-flight, not the separate lobby stairs.
// V12 02:08.267–09.000 shows a warm, thin top finish on the exposed
// upper run. The lower flight and the original gray support rails stay metal.
const levelId='inside8f1';
const part='8호관 1층 강당 홀과 로비 · 강당 반층 계단 손스침';
const finish='8H auditorium · upper handrail warm finish';
const run=3.08, slope=1.52/run;
const rods=[
  {u:29.87,v:3.90,z:.57,dir:-1},
  {u:29.87,v:3.90,z:.88,dir:-1},
  {u:31.03,v:.72,z:1.52+.57,dir:1},
  {u:31.03,v:.72,z:1.52+.88,dir:1},
];
const upper=3;

export function applyH8AuditoriumRailTopF(T,level){
  if(level?.plan?.id!==levelId||!level.group||!level.nav?.local)return null;
  const matches=[];
  level.group.traverse(o=>{
    if(o.isMesh&&o.userData.survey_level===levelId&&o.userData['부위']===part)matches.push(o);
  });
  if(matches.length!==1)return null;
  const mesh=matches[0],geometry=mesh.geometry,material=mesh.material;
  const pos=geometry.attributes.position,index=geometry.index;
  // Storage order can differ in full and packed GLB. Check the part, four
  // exact rod centerlines and per-rod triangle counts instead of index ranges.
  if(!material?.isMeshStandardMaterial||!material.name.endsWith(' · metal')||
     !pos||pos.count!==272||!index||index.count!==336||geometry.groups.length||
     geometry.drawRange.start!==0||geometry.drawRange.count!==Infinity)return null;
  mesh.updateWorldMatrix(true,false);
  const p=new T.Vector3(),belongs=new Int8Array(pos.count);
  for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
    const [u,v]=level.nav.local(p.x,p.z),h=p.y-level.plan.origin[2];
    belongs[i]=rods.findIndex(r=>{
      const t=(v-r.v)*r.dir;
      // Existing radius .026 m plus GLB/coordinate rounding. The .31 m
      // separation from the lower rail is much larger than the tolerance.
      return Math.abs(u-r.u)<.028&&t>-.017&&t<run+.017&&
        Math.abs(h-(r.z+t*slope))<.031;
    });
    if(belongs[i]<0)return null;
  }
  const counts=[0,0,0,0],ranges=[];
  for(let i=0;i<index.count;i+=3){
    const rod=belongs[index.getX(i)];
    if(rod!==belongs[index.getX(i+1)]||rod!==belongs[index.getX(i+2)])return null;
    counts[rod]++;
    const paint=rod===upper?1:0,last=ranges[ranges.length-1];
    if(last?.paint===paint)last.count+=3;
    else ranges.push({start:i,count:3,paint});
  }
  if(!counts.every(n=>n===28)||ranges.length>8)return null;
  // Clone for grouping so no shared GLB buffers, geometry heights,
  // original material, or scene object transforms are modified.
  const decorated=geometry.clone();
  for(const row of ranges)decorated.addGroup(row.start,row.count,row.paint);
  const warm=material.clone();
  warm.name=finish;
  warm.color.set('#735349');
  warm.roughness=.41;
  warm.metalness=.34;
  mesh.geometry=decorated;
  mesh.material=[material,warm];
  return mesh;
}
