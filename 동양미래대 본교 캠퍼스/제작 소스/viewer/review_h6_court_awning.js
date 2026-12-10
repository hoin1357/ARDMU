import cfg from './photo_h6_court_awning.json';
import {createPlanShapes} from './plan_geometry_shapes.js';
const bladeLabel='농구장 출입구 · 둥근 차양 앞턱과 가로살';
const ribLabel='농구장 출입구 · 차양 분할 받침';
const id='photo-review/h6/court-door-canopy';
const [a,b]=cfg.front,dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),c=dx/L,s=dy/L;
const x0=(cfg.bay+cfg.leftInset)*L/cfg.bayCount,x1=(cfg.bay+cfg.rightInset)*L/cfg.bayCount;
const bbox=(x0,x1,d0,d1,h0,h1)=>[x0,x1,d0,d1,h0,h1];
function withoutPrisms(modelInv, mesh, boxes, P, I, T){
 const g=mesh.geometry, p=g.attributes.position,ids=g.index;
 if(!p||p.count!==P||ids?.count!==I||g.groups.length>1)return null;
 const transform=modelInv.clone().multiply(mesh.matrixWorld),v=new T.Vector3();
 const membership=new Int8Array(p.count).fill(-1);
 const inRange=(x,a,b)=>x>=a-.0025&&x<=b+.0025;
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(transform);
  const x=v.x-a[0],y=-v.z-a[1],u=c*x+s*y,d=s*x-c*y;
  membership[i]=boxes.findIndex(q=>inRange(u,q[0],q[1])&&inRange(d,q[2],q[3])&&inRange(v.y,q[4],q[5]));
 }
 const kept=[],n=new Int32Array(boxes.length);
 for(let i=0;i<ids.count;i+=3){
  const k=[ids.getX(i),ids.getX(i+1),ids.getX(i+2)];
  const b=k.map(j=>membership[j]);
  if(b[0]>=0&&b.every(x=>x===b[0]))n[b[0]]++;
  else if(b.some(x=>x>=0))return null;
  else kept.push(...k);
 }
 if(n.some(v=>v!==12))return null;
 const out=g.clone();out.setIndex(kept);out.clearGroups();out.setDrawRange(0,kept.length);return out;
}
export function addHall6CourtAwning(T, model){
 const hall=model.children.find(o=>o.userData.campus_id==='H6');if(!hall)return null;
 let seen=false;const src=new Map();
 hall.traverse(o=>{
  const q=o.userData['부위'];
  if(o.userData.reviewId===id||q===bladeLabel||q===ribLabel)seen=true;
  if(o.isMesh&&(q==='운동장 면 가로 차양살'||q==='차양 받침'))src.set(q,src.has(q)?null:o);
 });
 const blades=src.get('운동장 면 가로 차양살'), ribs=src.get('차양 받침');
 if(seen||!blades||!ribs||Array.isArray(blades.material)||Array.isArray(ribs.material))return null;
 const z0=Number(hall.userData.base_z),z1=Number(hall.userData.eave_z);
 if(!Number.isFinite(z0)||!Number.isFinite(z1)||z1<=z0)return null;
 const head=z0+(z1-z0)*.96/5*.93,tip=cfg.lipOverhang;
 model.updateWorldMatrix(true,true);const inv=model.matrixWorld.clone().invert();
 const b0=withoutPrisms(inv,blades,[.08,.25,.42,.59].map(d=>bbox(x0-tip,x1+tip,d,d+.085,head-.035,head+.035)),7008,10512,T);
 const b1=withoutPrisms(inv,ribs,[x0,(x0+x1)/2,x1].map(u=>bbox(u-.04,u+.04,.055,.695,head-.085,head+.015)),5256,7884,T);
 if(!b0||!b1){b0?.dispose();b1?.dispose();return null;}
 const group=new T.Group();group.name='6호관 농구장 쪽 보조현관 · 차양만 교정';group.userData={component_role:'facade_detail',reviewId:id,estimate:true};
 group.position.set(a[0],head,-a[1]);group.rotation.y=Math.atan2(dy,dx);
 const P=createPlanShapes(T,group,k=>k==='blade'?blades.material:ribs.material,id);
 for(const [d,h,r] of cfg.rodProfiles)P.beam('blade',[x0-tip,-d,h],[x1+tip,-d,h],r,cfg.rodSides);
 for(const f of cfg.ribFractions){
  const u=x0+(x1-x0)*f, e=cfg.ribWidth*.5;
  const a=cfg.ribSection.map(([d,z])=>[u-e,-d,z]),b=cfg.ribSection.map(([d,z])=>[u+e,-d,z]);
  P.face('rib',a.slice().reverse());P.face('rib',b);
  a.forEach((p,j)=>{const k=(j+1)%a.length;P.face('rib',[p,a[k],b[k],b[j]]);});
 }
 P.finish();
 for(const node of group.children){
  node.name=node.name.endsWith('blade')?bladeLabel:ribLabel;
  node.userData={'부위':node.name,component_role:'facade_detail',campus_part:'facade_detail',reviewId:id,estimate:true};
 }
 group.applyMatrix4(hall.matrixWorld.clone().invert().multiply(model.matrixWorld));
 hall.add(group);blades.geometry=b0;ribs.geometry=b1;return group;
}
