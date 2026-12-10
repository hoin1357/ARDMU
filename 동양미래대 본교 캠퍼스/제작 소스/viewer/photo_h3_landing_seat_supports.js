// Photo 17 and V23: the landing row stands on paired, splayed steel members.
// The native generator already produces those feet. Only the exact, old,
// three-post batch in previously exported campus assets needs replacing.
const part=' · 의자 공용 금속 다리',stations=[17.87,19.29,19.87];
const center=46.99,bottom=1.65,top=2.013;
export function applyH3LandingSeatSupports(T,level){
  if(level?.plan?.id!=='3h-1f'||!level.group)return false;
  const root=level.group,stock=[];
  let updated=false;
  root.traverse(o=>{
    if(!o.isMesh||o.userData.campus_plan_photo!=='3h-1f')return;
    const label=o.userData['부위']||'';
    if(label.includes(part+' · '))updated=true; // A fresh native bake.
    if(label.endsWith(part)&&o.material?.name?.endsWith(' · steel'))stock.push(o);
  });
  if(updated||stock.length!==1)return false;
  const m=stock[0],geo=m.geometry,a=geo?.getAttribute('position');
  if(!a||(geo.index?.count??a.count)!==252)return false;
  root.updateWorldMatrix(true,true);
  const local=root.matrixWorld.clone().invert().multiply(m.matrixWorld);
  const toMesh=local.clone().invert(),p=new T.Vector3(),seen=new Set();
  for(let i=0;i<a.count;i++){
    p.fromBufferAttribute(a,i).applyMatrix4(local);
    const k=stations.findIndex(v=>Math.abs(v+p.z)<.025);
    if(k<0||Math.abs(p.x-center)>.025||
       Math.min(Math.abs(p.y-bottom),Math.abs(p.y-2.030))>.006)return false;
    seen.add(k+':'+(p.y<1.8?'foot':'head'));
  }
  if(seen.size!==6)return false;
  const pos=[],nor=[],uv=[];
  function rod(from,to,r){
    const axis=to.clone().sub(from),length=axis.length(),mid=from.clone().lerp(to,.5);
    const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
    const source=new T.CylinderGeometry(r,r,length,8,1,false);
    const g=source.toNonIndexed();
    g.applyMatrix4(toMesh.clone().multiply(new T.Matrix4().compose(mid,rot,new T.Vector3(1,1,1))));
    pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);
    source.dispose();g.dispose();
  }
  for(const v of stations){
    const point=(x,h)=>new T.Vector3(center+x,h,-v);
    for(const [side,foot] of [[-1,-.145],[1,.160]])rod(point(foot,bottom),point(side*.093,top),.018);
    rod(point(-.099,top),point(.099,top),.016);
  }
  const revised=new T.BufferGeometry();
  revised.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  revised.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
  revised.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  revised.computeBoundingBox();revised.computeBoundingSphere();m.geometry=revised;
  // m.material remains the exact old, untextured steel. No collider or seat changed.
  return true;
}
