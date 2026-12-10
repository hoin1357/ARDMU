// V23 01:15.006 / 01:15.506: 114 Seminar Room plaque beside (not over) the leaf.
// This is a passive surface. The camera and anchor meters are approximate.
import {createPlanShapes} from './plan_geometry_shapes.js';
import {createPlanSigns} from './plan_geometry_signs.js';
export const h3Seminar114AId='h3-dense-114-wall-plaque';
/*! Noto Sans CJK KR glyph contours, © Adobe. SIL OFL 1.1. https://openfontlicense.org/open-font-license-official-text/ */
const glyph={"세":[236,[[[210,212,210,-20,189,-20,189,212]],[[162,207,162,-8,142,-8,142,111,104,111,104,129,142,129,142,207]],[[81,190,81,146,83,128,87,110,94,92,103,76,115,62,129,51,117,35,107,43,97,52,89,62,82,74,76,87,71,101,67,86,60,72,53,59,44,48,34,38,24,30,10,46,25,57,37,71,47,88,55,106,59,126,61,146,61,190]]]],"나":[236,[[[191,212,191,119,228,119,228,102,191,102,191,-20,169,-20,169,212]],[[22,189,43,189,43,57,60,57,77,58,94,59,112,61,130,64,148,67,151,49,131,46,112,43,94,41,76,40,58,39,40,39,22,39,22,57]]]]};

export function createH3Seminar114PlaqueA(T,drawing) {
  if(drawing?.id!=='3h-1f')return null;
  const near=(a,b)=>Math.abs(a-b)<.008;
  const room=drawing.zones?.find(z=>z.name.startsWith('114호 세미나실'));
  const anchor=drawing.doors?.[23];
  // The map says which wall but not the real placement or door operation.
  if(!room||!near(room.x,13.9)||!anchor||anchor.orient!=='H'||
     !near(anchor.x,16.25)||!near(anchor.y,13.70)||!near(anchor.w,1.05))return null;
  const w=.318,h=.146,z=1.543,y=anchor.y-.060;
  const lo=anchor.x+anchor.w/2+.120,hi=lo+w;
  const bed=drawing.walls?.some(q=>q.kind==='int'&&!q.overhead&&near(q.y1,anchor.y)&&
    near(q.y2,anchor.y)&&Math.min(q.x1,q.x2)<lo-.012&&Math.max(q.x1,q.x2)>hi+.012);
  if(!bed)return null;
  const group=new T.Group();group.name='estimate/'+h3Seminar114AId;
  const meta={estimate:true,reviewId:h3Seminar114AId,campus_plan_floor:drawing.id,
    label:'114 세미나실 · 문 옆 가로 명판',
    observed:'V23@01:15.006 및 V23@01:15.506. 문 오른편에 회색 114 번호칸, 청색 후면띠, 세미나실과 Seminar Room.',
    estimated:'3h-1f 기존 doors[23] 옆에 배치한 비교 위치. 절대 치수·위치 미실측. 문짝 및 위 횡단판, 아래 소표는 별개.'};
  Object.assign(group.userData,meta);
  const mats={panel:'#e2e0dd',slate:'#696d73',blue:'#223e81'};
  const palette=Object.fromEntries(Object.entries(mats).map(([k,c])=>{
    const m=new T.MeshStandardMaterial({color:c,roughness:k==='panel'?.57:.66,metalness:k==='panel'?.05:.006});
    m.name=h3Seminar114AId+'/'+k;return [k,m];
  }));
  const b=createPlanShapes(T,group,k=>palette[k],drawing.id);
  // Rear overlaps the wall finish by 1 mm to put the facing flush on the wall.
  const depth=.009,unpainted=y-depth+.001,paint=unpainted-.001;
  const base=lo+.094,cap=z+h-.041;
  b.box('panel',(lo+hi)/2,y-depth/2+.001,z,w,depth,h);
  const fill=(key,l,r,a,c)=>b.face(key,[[l,paint,a],[r,paint,a],[r,paint,c],[l,paint,c]]);
  fill('slate',lo+.0003,base,z+.0003,z+h-.0003);
  fill('blue',base,hi-.0003,cap,z+h-.0003);
  b.finish();
  const sign=createPlanSigns(T,group),textV=paint+.0012,front=270;
  sign('114',lo+.052,textV,z+.101,.060,.032,front,null,'#f2f3f3');
  sign('세미나실',base+.075,textV,z+.052,.139,.030,front,null,'#3d4144',0,glyph);
  sign('Seminar Room',base+.068,textV,z+.027,.127,.014,front,null,'#666a6d');
  sign('DONGYANG MIRAE',hi-.061,textV,cap+.022,.105,.0085,front,null,'#f1f2f3');
  sign('UNIVERSITY',hi-.034,textV,cap+.008,.052,.0065,front,null,'#e8ebef');
  const printed=sign.finish();
  for(const m of group.children){
    m.name=h3Seminar114AId+'/'+(m===printed?'print':m.material.name.split('/').at(-1));
    Object.assign(m.userData,meta);
  }
  return group;
}
