import data from './photo_h8_gallery_structure.json';
import closedReturn from './photo_h8_closed_return.json';
const partsAndReturn=[...data.gallery,...closedReturn.parts];
import {createPlanShapes} from './plan_geometry_shapes.js';
const id='inside8f1',mark='photo-review/Hall8/1F/gallery-structure-feedback';
const native='갤러리 뒤막음과 계단 화단';
const parts=['계단 아래 화단 돌턱','계단 아래 잎줄기','계단 아래 잎'];
const near=(a,b,t=.006)=>Math.abs(a-b)<t;
const same=(r,s,t=.006)=>r.length===s.length&&r.every((v,i)=>near(v,s[i],t));
export function applyH8GalleryStructure(T,l){
 const p=l?.plan,g=l?.group;if(p?.id!==id||!g)return null;
 const old=g.getObjectByName(mark);if(old)return old;
 const mats=new Map(),cut=[];let baked=false;
 g.traverse(o=>{
  if(!o.isMesh||o.userData.survey_level!==id)return;
  const label=o.userData['부위']?.split(' · ').at(-1);
  if(label===native)baked=true;if(parts.includes(label))cut.push(o);
  for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){
   const k=m.name.split(' · ').at(-1);if(!mats.has(k))mats.set(k,m);
  }
 });
 if(baked)return null;
 const ib=p.blocks.findIndex(r=>same(r,data.legacyBed));
 if(ib<0||parts.some(k=>cut.filter(o=>o.userData['부위'].endsWith(k)).length!==1)||
    partsAndReturn.some(r=>!mats.has(r[1])))return null;
 const root=new T.Group();root.name=mark;root.position.set(p.origin[0],p.origin[2],-p.origin[1]);root.rotation.y=p.angle;
 const s=createPlanShapes(T,root,k=>mats.get(k),mark);
 for(const [typ,m,...a] of partsAndReturn){
  if(typ==='box')s.box(m,...a);
  else if(typ==='face')s.face(m,...a);
  else if(typ==='rod')s.beam(m,...a);
 }
 s.finish();
 // No original chair or other furnishing is removed or transformed.
 for(const o of cut)o.visible=false;
 p.blocks.splice(ib,1,...data.galleryBlocks.map(r=>r.slice()));
 root.userData={reviewId:mark,modelRelativeEstimate:true};
 g.add(root);return root;
}
