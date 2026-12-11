import {addHall6CourtAwning} from './review_h6_court_awning.js';
import {addHall6BackFins} from './review_h6_back_fins.js';
// Rear courtyard photo 32: the two dark outer fixtures each have two smaller
// pale caps. The left, short metal fixture stays exactly as baked.
const tag='후문 안쪽 현장 30–35 · ';
const id='h6-rear-photo32';
const cs=8.14/Math.hypot(8.14,1.93),sn=-1.93/Math.hypot(8.14,1.93);
const ox=-65.14,oy=119.64;
const vfrom=(x,z)=>-(x-ox)*sn+(-z-oy)*cs;
const match=(M,p)=>M?.isMesh&&M.geometry?.getIndex()?.count===p;

function keepSmallCap(T,src){
 const g=src.geometry,i=g.getIndex(),p=g.getAttribute('position'),ids=[];
 for(let k=0;k<i.count;k+=3){
  const a=[i.getX(k),i.getX(k+1),i.getX(k+2)];
  const keep=a.map(n=>vfrom(p.getX(n),p.getZ(n))< -12.895);
  const n=keep.filter(Boolean).length;if(n&&n!==3)return null;if(n)ids.push(...a);
 }
 if(ids.length!==84)return null;
 const out=new T.BufferGeometry();
 for(const name of ['position','normal','uv','color']){
  const q=g.getAttribute(name);if(!q)continue;
  const a=[];for(const n of ids)for(let j=0;j<q.itemSize;j++)a.push(q.getComponent(n,j));
  out.setAttribute(name,new T.Float32BufferAttribute(a,q.itemSize));
 }
 return out;
}

export function addHall6RearPhotoReview(T,model){
 // Separate from the existing gate detail; no dependency on that fixture patch.
 addHall6BackFins(T,model);
 addHall6CourtAwning(T,model);
 if(model.children.some(o=>o.userData.reviewId===id))return null;
 const body=[],caps=[];
 model.traverse(o=>{
   if(!o.isMesh||o.userData.component_role!=='survey_exterior')return;
   const s=o.userData['부위'];
   if(s===tag+'회색 벽 연결송수관')body.push(o);
   if(s===tag+'송수구 캡')caps.push(o);
 });
 if(body.length!==2||caps.length!==1)return null;
 const dark=body.find(o=>match(o,168)),small=body.find(o=>match(o,84)),cap=caps[0];
 if(!dark||!small||!match(cap,252))return null;
 const capMesh=keepSmallCap(T,cap);if(!capMesh)return null;
 model.updateMatrixWorld(true);
 if(!dark.matrixWorld.equals(small.matrixWorld)||!dark.matrixWorld.equals(cap.matrixWorld))return null;
 const group=new T.Group();group.name='6호관 뒤 회색 벽 · 사진 32의 부착 형상';
 group.userData={campus_id:'LAND',reviewId:id,component_role:'survey_exterior',estimate:true};
 const preserved=new T.Mesh(capMesh,cap.material);preserved.name='기존 단일 은색 부속의 앞면';
 preserved.userData={...cap.userData};group.add(preserved);
 const black=new T.MeshStandardMaterial({color:0x292726,roughness:.52,metalness:.28});
 const collar=new T.MeshStandardMaterial({color:0x5b4a47,roughness:.46,metalness:.37});
 const pale=new T.MeshStandardMaterial({color:0xc5a2a2,roughness:.48,metalness:.28});
 const xy=(u,v,h)=>new T.Vector3(ox+cs*u-sn*v,h,-(oy+sn*u+cs*v));
 function rod(n,a,b,r1,r2,m){
  const f=b.clone().sub(a),o=new T.Mesh(new T.CylinderGeometry(r2,r1,f.length(),16),m);
  o.name=n;o.position.copy(a).add(b).multiplyScalar(.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),f.normalize());
  o.userData={reviewId:id,component_role:'survey_exterior',estimate:true};
  group.add(o);
 }
 // Two already registered wall positions; lengths and branch angles are visual.
 for(const v of [-12.55,-12.78]){
  const h=13.286102;
  rod('짙은 원형 벽부 바탕',xy(-.735,v,h),xy(-.675,v,h),.075,.076,collar);
  rod('짙은 몸체',xy(-.676,v,h),xy(-.568,v,h-.014),.063,.068,black);
  rod('앞쪽 둥근 마개',xy(-.582,v,h-.014),xy(-.521,v,h-.018),.042,.041,pale);
  rod('옆으로 보이는 짧은 부속',xy(-.624,v,h-.009),xy(-.568,v-.084,h-.019),.034,.031,black);
  rod('옆 원형 마개',xy(-.578,v-.076,h-.019),xy(-.553,v-.109,h-.021),.034,.037,pale);
 }
 group.applyMatrix4(model.matrixWorld.clone().invert().multiply(dark.matrixWorld));
 model.add(group);
 dark.removeFromParent();cap.removeFromParent();
 return group;
}
