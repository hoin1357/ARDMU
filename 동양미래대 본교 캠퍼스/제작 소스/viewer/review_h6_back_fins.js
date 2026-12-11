import config from './photo_h6_back_fins.json';
import {createPlanShapes} from './plan_geometry_shapes.js';

const label='북측 창 세로틀 · 층별 돌출판';
const id='photo-review/h6/back-window-fins';
const [a,b]=config.front,k=config.localMeters, dx=b[0]-a[0],dy=b[1]-a[1], L=Math.hypot(dx,dy),cs=dx/L,sn=dy/L;
const baseTemplate={root:'H6',rows:5,oldVertices:1608,oldIndices:2412,out:[.094,.119]};
export function addHall6BackFins(T,model){
 const building=model.children.find(o=>o.userData.campus_id===baseTemplate.root);
 if(!building)return null;
 const matches=[];let installed=false;
 building.traverse(o=>{
  if(o.userData.reviewId===id||o.userData['부위']===label)installed=true;
  if(o.isMesh&&o.userData['부위']===config.sameFinishAs)matches.push(o);
 });
 if(installed||matches.length!==1)return null;
 const frame=matches[0],mat=frame.material,geo=frame.geometry,base=Number(building.userData.base_z),top=Number(building.userData.eave_z);
 if(!mat||Array.isArray(mat)||config.rowCount!==baseTemplate.rows||!Number.isFinite(base)||!Number.isFinite(top)||top<=base||
    geo.getAttribute('position')?.count!==baseTemplate.oldVertices||geo.getIndex()?.count!==baseTemplate.oldIndices)return null;
 // Guard the local elevation and old stand-off, not just a translated object label.
 model.updateWorldMatrix(true,true);
 const inv=model.matrixWorld.clone().invert().multiply(frame.matrixWorld),p=geo.getAttribute('position'),q=new T.Vector3();
 let lo=Infinity,hi=-Infinity,minU=Infinity,maxU=-Infinity;
 for(let j=0;j<p.count;j++){
  q.fromBufferAttribute(p,j).applyMatrix4(inv);
  const x=q.x-a[0],y=-q.z-a[1],d=sn*x-cs*y,u=cs*x+sn*y;
  lo=Math.min(lo,d);hi=Math.max(hi,d);minU=Math.min(minU,u);maxU=Math.max(maxU,u);
 }
 if(Math.abs(lo-baseTemplate.out[0])>.008||Math.abs(hi-baseTemplate.out[1])>.008||minU<0||minU>1.5||maxU>L||maxU<L-1.5)return null;
 const group=new T.Group();group.name='6호관 뒤 외장 · 창 중간 돌출 세로판';
 group.userData={component_role:'facade_detail',reviewId:id,estimate:true};
 group.position.set(a[0],base,-a[1]);group.rotation.y=Math.atan2(dy,dx);
 const builder=createPlanShapes(T,group,()=>mat,id),step=(top-base)*config.rowScale/config.rowCount;
 for(const [lo,hi] of config.wideBays)for(const f of config.bayPinFractions){
  const u=(lo+f*(hi-lo))*L/config.uScale;
  for(let row=0;row<config.rowCount;row++){
   builder.box('existing-metal',u,-(k.back+k.front)*.5,row*step+k.bottomInset,k.width,k.front-k.back,step-k.bottomInset-k.headGap);
  }
 }
 builder.finish();
 for(const node of group.children){
  node.name=label;
  node.userData={'부위':label,component_role:'facade_detail',campus_part:'facade_detail',reviewId:id,estimate:true};
 }
 group.applyMatrix4(building.matrixWorld.clone().invert().multiply(model.matrixWorld));
 building.add(group);
 return group;
}
