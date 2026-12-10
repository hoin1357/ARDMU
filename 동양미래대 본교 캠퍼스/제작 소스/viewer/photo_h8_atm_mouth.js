import d from './photo_h8_atm_mouth.json';
import {createPlanShapes} from './plan_geometry_shapes.js';
const id='inside8f1',tag='photo-review/Hall8/1F/atm-mouth-feedback',source='8호관 1층 열린 계단 로비';
const marker='ATM 옆 실내복도 입구';
const near=(a,b,t=.006)=>Math.abs(a-b)<t;
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>near(x,b[i]));
// Remove exactly the old, identifiable wall prism from each material batch.
// The other five concrete walls plus every other skirting prism are untouched.
function member(T,o,l,width,z,h){
 const p=l.plan, geo=o.geometry,pos=geo.attributes.position,idx=geo.index;
 if(!pos||!idx||idx.count!==216||pos.count!==144||geo.groups.length>1)return null;
 o.updateWorldMatrix(true,false);const t=new T.Vector3();
 const nearEnds=(n,a,b)=>near(n,a)||near(n,b), bottom=d.oldWallRange[0]-width/2,top=d.oldWallRange[1]+width/2;
 const inside=new Uint8Array(pos.count);
 for(let i=0;i<pos.count;i++){
  t.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
  const [u,v]=l.nav.local(t.x,t.z),y=t.y-p.origin[2];
  inside[i]=nearEnds(u,8.40-width/2,8.40+width/2)&&nearEnds(v,bottom,top)&&nearEnds(y,z,z+h)?1:0;
 }
 const keep=[];let cut=0;
 for(let k=0;k<idx.count;k+=3){
  const i=[idx.getX(k),idx.getX(k+1),idx.getX(k+2)];
  if(i.every(v=>inside[v]))cut+=3;else keep.push(...i);
 }
 if(cut!==36)return null;
 const out=geo.clone();out.clearGroups();out.setIndex(keep);out.setDrawRange(0,keep.length);
 return out;
}
export function fixH8AtmMouth(T,l){
 const p=l?.plan,g=l?.group;if(p?.id!==id||!l.nav||!g)return null;
 const done=g.getObjectByName(tag);if(done)return done;
 const walls={}, mats=new Map(); let native=false;
 g.traverse(o=>{
  if(!o.isMesh||o.userData.survey_level!==id)return;
  const desc=o.userData['부위']||'';
  if(desc.endsWith(' · '+marker))native=true;
  if(desc===source+' · 로비 콘크리트 옆벽')walls.wall=o;
  if(desc===source+' · 로비 걸레받이')walls.trim=o;
  for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)mats.set(m.name.split(' · ').at(-1),m);
 });
 if(native){
  // The editable stand-alone native file caps its short vestibule because the
  // independently exported room bay is installed only by this review layer.
  // Remove that single neutral cap only when the actual room-corridor model exists.
  if(!g.getObjectByName('review-estimate/h8/room-corridor'))return null;
  const cap=p.blocks.findIndex(b=>same(b,[8.53,-6.225,8.55,-5.105,0,2.55]));
  if(cap<0)return null;
  g.traverse(o=>{if(o.isMesh&&o.userData.survey_level===id&&o.userData['부위']?.endsWith(' · ATM 근접 촬영 범위 경계'))o.visible=false;});
  p.blocks.splice(cap,1);return null;
 }
 const ix=p.blocks.findIndex(b=>same(b,d.old));
 if(ix<0||!walls.wall||!walls.trim||d.boxes.some(r=>!mats.has(r[0])))return null;
 const cw=member(T,walls.wall,l,.12,0,3.23),ct=member(T,walls.trim,l,.16,.01,.11);
 if(!cw||!ct){cw?.dispose();ct?.dispose();return null;}
 const root=new T.Group();root.name=tag;
 root.position.set(p.origin[0],p.origin[2],-p.origin[1]);root.rotation.y=p.angle;
 const shapes=createPlanShapes(T,root,k=>mats.get(k),tag);
 for(const [m,...a] of d.boxes)shapes.box(m,...a);shapes.finish();
 walls.wall.geometry=cw;walls.trim.geometry=ct;
 p.blocks.splice(ix,1,...d.blocks.map(b=>b.slice()));p.rects.push(d.bridge.slice());
 root.userData={reviewId:tag,modelRelativeEstimate:true};
 g.add(root);return root;
}
