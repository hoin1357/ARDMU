import geometry from './hq_plinth_photo29.json' with {type:'json'};

const baselineName='1호관 북향 기단의 붉은 노출 부속';
const compact=s=>String(s??'').replace(/[\s_]+/g,'');
/** User photo 29 shows three bent red tubes and three circular metal faces.
 *  Existing outside wall/pavement and walkway collision are not modified.
 *  The third anchor, dimensions and precise head direction are visual estimates.
 */
export function buildHqPlinthReview(T) {
  const g=new T.Group();g.name='1호관 북측 기단 / 붉은 노출 부속';
  g.userData={campus_id:'HQ',component_role:'exterior_detail',estimate:true,reviewId:'hq-plinth-photo29'};
  const a=new T.MeshStandardMaterial({color:0x9b2e2d,roughness:.58,metalness:.12});
  const b=new T.MeshStandardMaterial({color:0x5e6260,roughness:.47,metalness:.58});
  const c=new T.MeshStandardMaterial({color:0xd3d3c6,roughness:.43,metalness:.44});
  a.name='붉은 노출관 / 추정';b.name='둥근 금속 외피 / 추정';c.name='밝은 원형 앞면 / 추정';
  const [dx,dy]=geometry.direction;
  const p=(x,y,s,h)=>new T.Vector3(x+dx*s,geometry.datum+h,-y-dy*s);
  const axis=new T.Vector3(dx,0,-dy).normalize(),up=new T.Vector3(0,1,0);
  const add=(mesh,name)=>{mesh.name=name;mesh.userData={estimate:true,reviewId:g.userData.reviewId};g.add(mesh);};
  for(const [i,[x,y]] of geometry.anchors.entries()){
    const line=new T.CurvePath();
    line.add(new T.LineCurve3(p(x,y,0,.01),p(x,y,0,geometry.bend[0][1])));
    line.add(new T.CatmullRomCurve3(geometry.bend.map(([s,h])=>p(x,y,s,h))));
    add(new T.Mesh(new T.TubeGeometry(line,28,geometry.uprightRadius,14,false),a),'붉은 곡관 '+(i+1));
    const end=geometry.bend.at(-1)[0];
    const collar=new T.Mesh(new T.CylinderGeometry(geometry.endRadius,geometry.endRadius,geometry.endLength,16),b);
    collar.position.copy(p(x,y,end+geometry.endLength*.45,geometry.height));
    collar.quaternion.setFromUnitVectors(up,axis);
    add(collar,'금속 머리 '+(i+1));
    const face=new T.Mesh(new T.CylinderGeometry(geometry.faceRadius,geometry.faceRadius,.009,16),c);
    face.position.copy(p(x,y,end+geometry.endLength+geometry.frontGap,geometry.height));
    face.quaternion.setFromUnitVectors(up,axis);
    add(face,'원형 앞면 '+(i+1));
  }
  return g;
}

export function replaceHqExteriorReview(T,model) {
  const matches=[];
  const id='hq-plinth-photo29';
  if(model.children.some(c=>c.userData?.reviewId===id))return null;
  model.traverse(o=>{if(o.isMesh&&compact(o.name)===compact(baselineName))matches.push(o);});
  // Do not duplicate an existing object if an unrelated export renamed its anchor.
  if(matches.length!==1)return null;
  const newer=buildHqPlinthReview(T);
  model.updateMatrixWorld(true);
  newer.applyMatrix4(model.matrixWorld.clone().invert());
  model.add(newer);
  matches[0].removeFromParent();
  return newer;
}
