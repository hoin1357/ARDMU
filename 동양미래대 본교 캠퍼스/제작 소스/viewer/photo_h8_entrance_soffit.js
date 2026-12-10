// Hall 8 photo 81 and V12 01:28–01:31: the central flight has a sloping
// concrete underside on the RIGHT, too. Only the visible portion is estimated.
// No new flight, destination, floor, props or light; leave the lift ceiling intact.
import data from './photo_h8_entrance_soffit.json';
const id='photo-review/Hall8/1F/entry-right-soffit';
const planes=new WeakSet();
const part=(o,s)=>o.isMesh&&o.userData?.survey_level===data.floor&&o.userData['부위']?.endsWith(' · '+s);

// Used by the desktop camera/jump ceiling, not by the ground graph. Evaluate
// the incline continuously instead of inserting a solid box in the walkway.
export function h8SoffitCeiling(p,u,v,prev){
  if(!planes.has(p))return prev;
  const x=u-p.stairShift[0],y=v-p.stairShift[1],[l,b,r,n]=data.bounds,[cutX,cutY]=data.notch;
  if(x<l||x>r||y<b||y>n||(x<cutX&&y<cutY))return prev;
  return Math.min(prev,data.underside[0]+(data.underside[1]-data.underside[0])*(y-b)/(n-b));
}

export function applyH8EntranceSoffit(T,l){
  const p=l?.plan,g=l?.group;
  if(!g||p?.id!==data.floor||!Array.isArray(p.stairShift)||p.stairShift.length!==2)return null;
  const [du,dv]=p.stairShift,[ox,on,h]=p.origin||[],a=p.angle;
  if(![ox,on,h,a].every(Number.isFinite)||!(du>-3&&du<0&&dv>-5&&dv< -1))return null;
  const existing=g.getObjectByName(id);
  if(existing){planes.add(p);return existing;}
  const sources=[],pocket=[],native=[];
  g.traverse(o=>{
    if(part(o,'반전 계단 콘크리트 밑면'))sources.push(o);
    if(part(o,'승강기 전실 측벽'))pocket.push(o);
    if(o.isMesh&&o.userData.survey_level===data.floor&&(o.userData[data.tag]||part(o,data.part)))native.push(o);
  });
  if(native.length){planes.add(p);return native[0];}
  if(sources.length!==1||!pocket.length||sources[0].material?.name!=='현장사진 · concrete')return null;
  const pos=[],uv=[],ind=[];
  for(const face of data.quads){
    const poly=face.map(i=>data.points[i]),start=pos.length/3;
    const [A,B,C]=poly,d=B.map((x,i)=>x-A[i]),e=C.map((x,i)=>x-A[i]);
    const n=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]];
    const abs=n.map(Math.abs),axis=abs.indexOf(Math.max(...abs)),axes=[0,1,2].filter(i=>i!==axis);
    for(const v of poly){pos.push(v[0],v[2],-v[1]);uv.push(v[axes[0]],1-v[axes[1]]);}
    ind.push(start,start+1,start+2,start,start+2,start+3);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind);geo.computeVertexNormals();
  geo.computeBoundingBox();geo.computeBoundingSphere();
  const m=new T.Mesh(geo,sources[0].material),cs=Math.cos(a),sn=Math.sin(a);
  m.name=id;m.userData={survey_level:data.floor,'부위':'8호관 1층 입구 · '+data.part,[data.tag]:true,estimate:true};
  m.castShadow=sources[0].castShadow;m.receiveShadow=sources[0].receiveShadow;
  m.position.set(ox+cs*du-sn*dv,h,-on-sn*du-cs*dv);m.rotation.y=a;
  g.updateWorldMatrix(true,false);g.attach(m);planes.add(p);
  return m;
}
