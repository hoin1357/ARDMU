import {createPlanShapes} from './plan_geometry_shapes.js';
import outlines from './plan_geometry_sign_glyphs.js';

// Source: V14 00:51.267–00:52.000 and 01:14.500–01:16.500. Work in the
// existing plan registration (u east / v north / h up, metres), not GPS or
// measured sizes. These are removable wall fittings, not building surfaces.
const floor='1h-1f';
const noticeName=/^메인홀 서벽 대형 유리 커버 게시판 #[12]$/;
const signId='hq-v14-admissions-painted-sign', boardId='hq-v14-west-notice-';
/* Noto Sans CJK KR supplement artwork, © Adobe. SIL OFL 1.1.
 * https://openfontlicense.org/open-font-license-official-text/ */
const supplement={"입":[236,[[[202,212,202,87,181,87,181,212]],[[74,76,74,48,182,48,182,76,202,76,202,-17,54,-17,54,76],[74,1,182,1,182,31,74,31]],[[93,199,106,196,117,190,126,182,133,172,137,160,139,147,137,134,133,123,126,113,117,105,106,99,93,95,78,94,64,95,51,99,40,105,31,113,24,123,19,134,18,147,19,160,24,172,31,182,40,190,51,196,64,199,78,201],[69,182,60,179,53,175,47,170,42,163,40,156,39,147,40,139,42,131,47,124,53,119,60,115,69,112,78,112,88,112,96,115,104,119,110,124,114,131,117,139,118,147,117,156,114,163,110,170,104,175,96,179,88,182,78,183]]]],"시":[236,[[[202,212,202,-20,181,-20,181,212]],[[95,192,95,150,97,132,101,115,109,98,118,83,130,69,143,58,157,50,144,33,133,39,123,47,113,56,104,67,97,79,90,92,85,106,79,91,73,77,65,65,56,53,46,43,36,35,25,28,12,46,26,54,39,66,51,80,60,96,67,113,72,131,74,150,74,192]]]],"팀":[236,[[[202,211,202,73,181,73,181,211]],[[202,62,202,-17,53,-17,53,62],[74,45,74,1,182,1,182,45]],[[136,198,136,180,47,180,47,152,130,152,130,135,47,135,47,105,67,105,84,105,100,105,114,106,128,107,141,109,155,111,157,94,143,92,129,90,115,89,100,88,83,88,65,88,45,88,26,88,26,198]]]]};

const near=(a,b)=>Math.abs(a-b)<.014;
function noticeItem(item){
 return item.kind==='board'&&near(item.x,34)&&noticeName.test(item.name)&&
  item.w>.12&&item.w<.34&&item.d>2&&item.d<3.1;
}
function boardAnchors(drawing){
 if(drawing.id!==floor)return null;
 const wall=drawing.walls.find(w=>w.kind==='int'&&near(w.x1,33.8)&&near(w.x2,33.8)&&
  near(w.y1,12.35)&&near(w.y2,20.25));
 const originals=drawing.furniture.filter(noticeItem).sort((a,b)=>a.y-b.y);
 if(!wall||originals.length!==2||new Set(originals.map(x=>x.name)).size!==2)return null;
 const [a,b]=originals;
 const lo=a.y-a.d/2, hi=b.y+b.d/2;
 if(lo<wall.y1+.12||hi>wall.y2-.12||hi-lo<4.5||hi-lo>6.5)return null;
 return {originals,lo,hi,wallU:wall.x1};
}

export function replacesHall1DenseB(drawing,item){
 if(drawing.id!==floor||!noticeItem(item))return false;
 return !!boardAnchors(drawing);
}

function fit(T,group,id,source){
 const g=new T.Group();
 g.name=id;g.userData={campus_plan_floor:floor,reviewId:id,estimate:true,source};
 group.add(g);
 return g;
}

function getLabelMetrics(text){
 const glyphs=Array.from(text,c=>supplement[c]||outlines[c]);
 if(glyphs.some(v=>!v))throw new Error('Unexpected glyph in Hall 1 admissions sign');
 let ymin=Infinity,ymax=-Infinity;
 for(const [,parts] of glyphs)for(const rings of parts)for(const ring of rings)
  for(let k=1;k<ring.length;k+=2){ymin=Math.min(ymin,ring[k]);ymax=Math.max(ymax,ring[k]);}
 return {glyphs,width:glyphs.reduce((sum,g)=>sum+g[0],0),ymin,ymax};
}

function paintAdmissions(T,b,wall){
 // In the video the two lines are on a darker return at the west/right edge
 // of 1965. No reliable camera bundle exists for that recess. Use its nearest
 // existing, corridor-facing wall face in the west margin; don't open or move
 // the studio/office door, add a new backwall, or read an unfilmed room.
 const u=wall.x1+.331, v=wall.y1+.06+.0035;
 const lines=['← 입시지원팀','← 원서접수처'];
 const metrics=lines.map(getLabelMetrics);
 const scale=Math.min(.376/Math.max(...metrics.map(m=>m.width)),
  .057/Math.max(...metrics.map(m=>m.ymax-m.ymin)));
 const left=u+Math.max(...metrics.map(m=>m.width))*scale/2;
 for(const [i,m] of metrics.entries()){
  let advance=0;
  for(const [width,components] of m.glyphs){
   for(const component of components){
    const rings=component.map(flat=>{
     const ring=[];for(let k=0;k<flat.length;k+=2)ring.push(new T.Vector2(flat[k],flat[k+1]));
     return ring;
    });
    const vertices=rings.flat(),faces=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1));
    const p=q=>[left-(advance+q.x)*scale,v,1.578-i*.075+(q.y-m.ymin)*scale];
    for(const face of faces)b.face('ink',face.map(j=>p(vertices[j])));
   }
   advance+=width;
  }
 }
}

export function buildHall1DenseB(T,drawing){
 if(drawing.id!==floor)return null;
 const mount=new T.Group();mount.name='photoReview/Hall1/V14-B';
 mount.userData={campus_plan_floor:floor,estimate:true};
 const fins={
  ink:{color:'#2c3839',roughness:.91},
  spacer:{color:'#5e6366',roughness:.73},
  trim:{color:'#a0a4a6',roughness:.51,metalness:.16},
  face:{color:'#bfc3c1',roughness:.46,metalness:.03},
  head:{color:'#8c8e91',roughness:.53,metalness:.10},
  tab:{color:'#2c496b',roughness:.59},
 };
 const cache=new Map(), mat=name=>{
  if(!cache.has(name))cache.set(name,new T.MeshStandardMaterial({
   name:'hall1-v14-b/'+name,...fins[name]
  }));
  return cache.get(name);
 };

 const edge=drawing.walls.find(w=>w.kind==='int'&&near(w.x1,16.5)&&near(w.x2,20.7)&&
  near(w.y1,5.15)&&near(w.y2,5.15));
 if(edge){
  const g=fit(T,mount,signId,['V14@00:51.267','V14@00:51.767','V14@00:52.000']);
  g.userData.inscriptions=['← 입시지원팀','← 원서접수처'];
  const b=createPlanShapes(T,g,mat,floor);
  paintAdmissions(T,b,edge);b.finish();
 }

 const anchor=boardAnchors(drawing);
 if(anchor){
  const {lo,hi,wallU}=anchor, gap=.062, w=(hi-lo-gap*2)/3;
  for(let i=0;i<3;i++){
   const v=lo+w/2+i*(w+gap), x=wallU;
   const g=fit(T,mount,boardId+(i+1),['V14@01:15.767','V14@01:16.000','V14@01:16.267']);
   const b=createPlanShapes(T,g,mat,floor);
   // Separate slab edges and wall-visible joints, all inside the two old
   // boards' combined v extent. No posters, private text or baked reflection.
   for(const j of [-1,1])b.box('spacer',x+.079,v+j*w*.29,1.24,.049,.105,.645);
   b.box('trim',x+.121,v,1.04,.047,w,1.18);
   b.box('face',x+.148,v,1.052,.011,w-.024,1.156);
   b.box('head',x+.155,v,2.139,.012,w-.024,.069);
   b.box('tab',x+.162,v+w/2-.159,2.144,.004,.289,.058);
   b.finish();
  }
 }
 return mount.children.length?mount:null;
}
