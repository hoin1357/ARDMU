// V03 09.767 / 10.000 / 10.767: only this lobby-facing wayfinding face.
// Retain structural wall, stair, portal, rails, room labels and collision.
import {createPlanShapes} from './plan_geometry_shapes.js';
import {createPlanSigns} from './plan_geometry_signs.js';

export const h3V03DirectionsAId='h3-dense-central-stair-directions';

// The shared outlines have an en dash but no tilde. The filmed range separator
// is a small wave. This local vector does not alter other signs' typography.
const rangeSep={'~':[149,[[[16,82,24,97,35,106,49,109,63,105,78,94,90,89,104,92,118,105,130,103,126,88,113,76,101,72,89,73,74,80,61,90,51,94,40,93,30,83,24,75]]]]};
const fromSouth=270, stencil='#383636';

export function createH3V03DirectionsA(T,drawing){
  if(drawing?.id!=='3h-1f')return null;
  const stair=drawing.stairs?.find(s=>s.dir==='N'&&s.risers===10&&Math.abs(s.x-46.60)<.02&&Math.abs(s.y-14.30)<.02);
  const stairZone=drawing.zones?.find(z=>z.name.startsWith('중앙 계단실'));
  if(!stair||!stairZone||Math.abs(stairZone.y-13.70)>.01||Math.abs(stairZone.w-3.26)>.01)return null;
  const root=new T.Group();root.name='estimate/'+h3V03DirectionsAId;
  const meta={estimate:true,reviewId:h3V03DirectionsAId,campus_plan_floor:drawing.id,
    label:'중앙계단 앞 · 101–105 / 113–114 및 201–219 방향판',
    observed:'V03@00:09.767, 00:10.000, 00:10.767 — 붉은 좌향 삼각형과 두 범위, 붉은 상향 삼각형과 201~219.',
    estimated:'계단 앞 실내쪽 얕은 표지의 위치·치수만 추정. 픽토그램 및 실제 안내 용도나 보행 설정 추가 없음.'};
  Object.assign(root.userData,meta);
  const light=new T.MeshStandardMaterial({color:'#e2dfd6',roughness:.83}),red=new T.MeshStandardMaterial({color:'#813e47',roughness:.86});
  light.name='H3 directions: matte warm-white sign face';red.name='H3 directions: muted red ink';
  const b=createPlanShapes(T,root,key=>key==='red'?red:light,drawing.id);
  const v=stairZone.y+.001, halfDepth=.010, faceV=v-halfDepth-.001;
  const lo=stairZone.x+.048,hi=stairZone.x+stairZone.w-.048;
  // Shallow face only, spanning between the existing stairwell jambs, not
  // load-bearing structure or a portal. Separately observed soffit not built.
  b.box('carrier',(lo+hi)/2,v,2.682,hi-lo,2*halfDepth,.248);
  const tri=(vertices)=>b.face('red',vertices.map(([x,z])=>[x,faceV,z]));
  tri([[lo+.294,2.745],[lo+.294,2.849],[lo+.191,2.797]]);
  tri([[hi-1.012,2.760],[hi-.902,2.760],[hi-.957,2.854]]);
  b.finish();
  const sign=createPlanSigns(T,root);
  const leftCenter=lo+.566, rightCenter=hi-.520;
  sign('101 ~ 105',leftCenter,faceV,2.813,.534,.065,fromSouth,null,stencil,0,rangeSep);
  sign('113 ~ 114',leftCenter,faceV,2.734,.534,.065,fromSouth,null,stencil,0,rangeSep);
  sign('201 ~ 219',rightCenter,faceV,2.770,.657,.076,fromSouth,null,stencil,0,rangeSep);
  const cover=sign.finish();
  for(const o of root.children){
    o.name=h3V03DirectionsAId+'/'+(o===cover?'number-ranges':o.material===red?'confirmed-red-triangles':'shallow-white-face');
    Object.assign(o.userData,meta);
  }
  return root;
}
