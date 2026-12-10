import {createPlanShapes} from './plan_geometry_shapes.js';

// Two paired doors under the existing auditorium sign, not the whole hall.
// Current public GLBs merge identical stock parts across four bays. Leave the
// other six pairs on their original vertices/materials and do not open doors.
const floor='inside8f1',tag='photo-review/Hall8/1F/central-wood-door-hardware';
const specs=[
  ['강당 검은 당김 손잡이','black',448,112],
  ['강당 손잡이 지지','steel',448,112],
  ['강당 문 위 표찰','white',96,24]
];
export function applyH8CentralWoodPulls(T,level){
  const p=level?.plan,g=level?.group;
  if(!g||p?.id!==floor||!Array.isArray(p.origin)||!Number.isFinite(p.angle))return null;
  const existing=g.getObjectByName(tag);if(existing)return existing;
  const all=[];let native=false;
  g.traverse(m=>{
    if(!m.isMesh||m.userData.survey_level!==floor)return;
    const part=m.userData['부위'];
    if(typeof part!=='string')return;
    if(part.endsWith(' · 강당 중앙 목재문 당김봉'))native=true;
    all.push(m);
  });
  if(native)return null;
  g.updateWorldMatrix(true,true);
  const layer=new T.Group(),[x,n,z]=p.origin;
  layer.name=tag;layer.position.set(x,z,-n);layer.rotation.y=p.angle;
  layer.updateMatrix();const inv=layer.matrix.clone().invert(),v=new T.Vector3();
  const mats={},jobs=[];
  for(const [part,mat,total,target] of specs){
    const matches=all.filter(o=>o.userData['부위'].endsWith(' · '+part)&&
      o.material?.name?.endsWith(' · '+mat));
    if(matches.length!==1)return null;
    const mesh=matches[0],src=mesh.geometry,pos=src.attributes.position,ix=src.index;
    if(!pos||(ix?.count??pos.count)!==3*total||src.groups.length>1||
        src.drawRange.start!==0||src.drawRange.count<3*total)return null;
    const local=inv.clone().multiply(mesh.matrixWorld),inside=[];
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(local);
      inside.push(v.x>16.25&&v.x<18.15&&-v.z>3.74&&-v.z<3.94&&v.y>.85&&v.y<1.65);
    }
    const keep=[];let cuts=0;
    for(let i=0;i<total*3;i+=3){
      const tri=ix?[ix.getX(i),ix.getX(i+1),ix.getX(i+2)]:[i,i+1,i+2];
      const hits=tri.filter(j=>inside[j]).length;
      if(!hits)keep.push(...tri);else if(hits===3)cuts++;else return null;
    }
    if(cuts!==target)return null;
    mats[mat]=mesh.material;jobs.push({mesh,src,keep});
  }
  // Use exactly the three existing slot materials (including any baked maps).
  const shape=createPlanShapes(T,layer,k=>mats[k],floor);
  for(const u of [17.20-.76,17.20+.76]){
    shape.box('white',u+.19,3.878,1.425,.174,.012,.157);
    for(const du of [-.061,.061]){
      const t=u+du;
      shape.beam('steel',[t,3.808,.700],[t,3.808,1.178],.012,8);
      for(const [lo,hi] of [[.620,.700],[1.178,1.245]])
        shape.beam('black',[t,3.808,lo],[t,3.808,hi],.015,8);
      for(const h of [.727,1.145])
        shape.beam('steel',[t,3.808,h],[t,3.892,h],.010,8);
    }
  }
  shape.finish();layer.userData={reviewId:tag,modelRelativeEstimate:true,nonInteractive:true};
  for(const mesh of layer.children){
    mesh.name=tag+'/'+mesh.material.name.split(' · ').at(-1);mesh.userData={nonInteractive:true};
  }
  // All three footprint and old-count checks passed before any mesh is touched.
  for(const {mesh,src,keep} of jobs){
    const cut=src.clone();cut.clearGroups();cut.setIndex(keep);cut.setDrawRange(0,keep.length);
    mesh.geometry=cut;
  }
  g.attach(layer);return layer;
}
