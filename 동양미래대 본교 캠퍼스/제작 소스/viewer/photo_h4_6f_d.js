// Hall 4 club floor, five reviewed V04 video frames. Reversible details.
// All dimensions below are relative to the registered drawing, not surveyed.
import {createPlanShapes} from './plan_geometry_shapes.js';
import {createPlanSigns} from './plan_geometry_signs.js';

export const h4Club6RailMaterial='#bb6a3c';

// V04 36.000: only the inner guard of the first, photographed down-flight.
// Leave the older round outside and second-flight guards alone; the caller
// keeps the original collision envelopes exactly, separately from these faces.
export function addH4ClubRectRail(b,f,t,{inset,end,start,height,count,rise}){
 const s0=.018, s1=inset, s2=end, capH=.94, color=h4Club6RailMaterial;
 const at=s=>s<inset?start : start+(height-start)*(s-inset)/(end-inset);
 const ring=(s)=>{const [u,v]=f.point(s,t),z=at(s)+capH;
  return [[u,v-.026,z-.046],[u,v+.026,z-.046],[u,v+.026,z],[u,v-.026,z]];
 };
 const rs=[ring(s0),ring(s1),ring(s2)];
 b.face(color,rs[0].slice().reverse());b.face(color,rs[2]);
 for(let k=1;k<rs.length;k++)for(let i=0;i<4;i++){
   const j=(i+1)%4;b.face(color,[rs[k-1][i],rs[k-1][j],rs[k][j],rs[k][i]]);
 }
 const post=(s,bottom,w,d)=>{const [u,v]=f.point(s,t);const h=at(s)+capH-.042-bottom;
  b.box(color,u,v,bottom,w,d,h);
 };
 for(const s of [s0+.022,s1-.026]) post(s,start-.005,.046,.049);
 const width=(s2-s1)/count;
 for(let i=0;i<count;i++)for(const q of [.30,.74]){
  const s=s1+(i+q)*width;
  if(s<s2-.07)post(s,start+(i+1)*rise-.008,.028,.032);
 }
 post(s2-.024,height-.007,.044,.049);
}

function wallPlate(T,b,g,drawing){
 const far=drawing.stairs[1];
 // The dark 6 and light 5 are on the return wall below the roof. Fit to the
 // existing stairwell lining, not the lift's 6 plate or the other flight.
 const x=far.x+far.w-.038, y=far.y+far.h/2-.16, z=-.488;
 b.box('#a7a9a5',x,y,z-.007,.013,.211,.299);
 b.box('#353b39',x-.009,y,z+.147,.007,.196,.139);
 b.box('#deded3',x-.009,y,z+.005,.007,.196,.138);
 const word=createPlanSigns(T,g);
 word('6',x-.016,y+.036,z+.165,.103,.103,180,null,'#edeae0');
 word('5',x-.016,y-.034,z+.020,.108,.103,180,null,'#384441');
 word.finish();
 // Stepped mark between the two visible numbers, not a new route.
 for(let k=0;k<4;k++)
  b.box(k<2?'#d4d4cc':'#585e56',x-.016,y+.030-.023*k,z+.150-.012*k,.008,.024,.006);
}

function wallReader(b,drawing){
 const d=drawing.doors.find(x=>x.photoRole==='club-central-stair');
 if(!d)return;
 // V04 06.000: narrow vertical dark appliance on the corridor (north)
 // jamb. This is a visual housing only; no keypad details or access logic.
 const x=d.x+.076, y=d.y+d.w/2+.464, z=1.321;
 b.box('#454842',x,y,z,.031,.077,.213);
 b.box('#2c3430',x+.019,y,z+.009,.014,.064,.194);
 b.box('#66736c',x+.028,y,z+.158,.007,.040,.020);
 for(let i=0;i<3;i++)b.box('#9ba19b',x+.030,y,z+.062+i*.025,.007,.015,.010);
 b.box('#60766b',x+.031,y,z+.028,.006,.011,.008);
}
export function addH4ClubPhotoD(T,level){
 if(level.plan.id!=='4h-6f')return null;
 const g=new T.Group();g.name='photoReview/Hall4/6F/groupD';
 const mats=new Map(),mat=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({name:'h4-6f-photo/'+c,color:c,roughness:.78}));return mats.get(c)};
 for(const [id,fn] of [['h4-club-stair-jamb-reader',(b,n)=>wallReader(b,level.drawing)],
                      ['h4-north-stair-6-5-plate',(b,n)=>wallPlate(T,b,n,level.drawing)]]){
  const n=new T.Group();n.name='photo/'+id;n.userData={reviewId:id,campus_plan_floor:'4h-6f',metricSurvey:false,registration:'video-based estimate'};
  const b=createPlanShapes(T,n,mat,'4h-6f');fn(b,n);b.finish();if(n.children.length)g.add(n);
 }
 level.group.add(g);return g;
}

