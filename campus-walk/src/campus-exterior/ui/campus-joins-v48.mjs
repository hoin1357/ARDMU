import {Vector3} from 'three';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';

// World-space bounds of overlapping exterior geometry. Keep both the
// surrounding facade and the actual room walls, even at the door threshold.
// Each box is [minX,maxX,minY,maxY,minZ,maxZ] in the registered campus.
const cladding=['192_192_192','132_120_108','192_168_156','204_168_156','108_132_144'];
const hall1Doors=[47.85,61.02,13.51,16.49,-27.92,-26.88];
const hall6Vestibule=[-71.05,-69.36,12.72,16.05,-106.47,-103.85];
const hall4Landing=[-55.84,-53.96,15.09,16.43,-86.44,-86.37];
const joins=[
 // Remnants of the fixed thresholds and pull on the original exterior.
 [['168_168_156'],[[41.39,43.27,.035,2.18,-11.4,-11.12]]],
 [['132_120_120'],[[33.34,35.52,.065,2.18,.81,1.09]]],
 [['84_96_96'],[[-70.62,-70.25,13.54,13.94,-105.28,-104.90]]],
 // Hall 1 and library (V02, V14). Exterior returns continued across
 // the ground floor passage, the terrace entrance and the side of the hall.
 [cladding,[
  [43.74,44.78,.025,3.48,-11.1,-7.14],
  [44.03,44.78,13.51,16.49,-11.1,-7.14],
  [43.68,44.77,13.51,16.49,-27.18,-27.09]
 ]],
 // The ground surface rose through the floor behind the corner post.
 [['168_168_156','84_84_96'],[[43.74,48.61,.025,3.48,-11.45,-7.06]]],
 // The continuous wall at z=-10.5 already closes the upper passage.
 [['192_192_192','108_132_144','168_180_180','84_84_96'],[
  [36.83,44.77,13.51,16.56,-11.08,-10.8],
  [43.68,44.77,13.51,16.49,-27.26,-27.09]
 ]],
 [['132_120_108'],[[33.31,35.55,.025,2.24,.8,1.04]]],
 [['132_120_120'],[[36.76,37,.025,3.01,.54,.72]]],
 [['192_192_192','192_168_144','192_156_144','108_132_144','72_84_84'],[
  [36.76,36.94,.025,3.05,-9.52,1.19],
  [36.76,36.94,.025,3.05,-25.68,-19.65],
  [14.62,35.65,.025,3.01,.8,1.03]
 ]],
 // V01 and 155924. The real lobby has two door rows, at -30.45
 // and -27.80. The old exterior drew a third set in front of the stairs.
 [[...cladding,'84_108_108','228_228_216','168_180_180','84_96_96','108_96_84','72_84_84'],[
  hall1Doors,
  [62.35,62.63,13.51,16.49,-36.94,-26.92],
  [75.69,75.87,13.51,16.49,-19.16,-10.94]
 ]],
 // V05: retain the lower landing, not the band through the stairwell.
 [['192_192_180','204_192_180','168_180_180','180_168_156','168_168_156'],[
  [-66.925,-66.12,11.4,13.57,-56.4,-52.29],
  hall4Landing
 ]],
 // Hall 6 east vestibule (V07, 160918). The reviewed double door has
 // its own jambs. Only trim the old window inside the entrance recess.
 [['108_132_144','168_180_180','168_168_156'],[hall6Vestibule]],
 // V12: keep the measured side panes, jambs and the transom above them.
 [['36_48_48','108_132_144','168_180_180'],[[-106.68,-102.92,-.748,1.83,-40.21,-39.24]]],
 [['120_132_132'],[[-86.34,-85.51,12.54,15.21,-35.82,-32.54]]]
];

// Keep the planter's street edge fixed. Its back and foliage previously
// crossed the glass at -30.45 by 45 cm. Fit the whole assembly together.
function fitPlazaPlanter(outside){
 const p=new Vector3();
 for(const color of ['180_156_144','192_168_156','120_144_96','72_96_48']){
  const mesh=outside.getObjectByName('exterior_'+color+'@1');
  const g=mesh.geometry,pos=g.attributes.position,inv=mesh.matrixWorld.clone().invert();
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
   if(p.x<48.42||p.x>51.76||p.y<12.925||p.y>14.08||p.z< -31.2||p.z> -29.99)continue;
   p.z=-31.19+(p.z+31.19)*.55;
   p.applyMatrix4(inv);
   pos.setZ(i,Math.round(p.z));
  }
 }
}

export function fitCampusJoins(model){
 const outside=model.getObjectByName('DMU_EXTERIOR');
 fitPlazaPlanter(outside);
 const cuts=new Map();
 for(const [colors,boxes] of joins)for(const color of colors){
  if(!cuts.has(color))cuts.set(color,[]);
  cuts.get(color).push(...boxes);
 }
 let count=0;
 outside.traverse(o=>{
  if(!o.isMesh)return;
  // Earlier joins split some triangles into separate render batches.
  let boxes=cuts.get(/^exterior_(\d+_\d+_\d+)@1$/.exec(o.name)?.[1]);
  if(o.name==='hq4_registered_old_surface_edge')boxes=[hall1Doors];
  if(o.name==='v41 indoor visibility · exterior_192_192_192@1 · 1h-4f')boxes=[[62.36,62.56,.025,3.48,-26.91,-26.87]];
  if(/^v41 indoor visibility · exterior_(108_132_144|168_180_180|168_168_156)@1 · 6h-1f$/.test(o.name))boxes=[hall6Vestibule];
  if(o.name==='v41 indoor visibility · exterior_168_180_168@1 · 4h-6f')boxes=[hall4Landing];
  if(!boxes)return;
  const result=trimVolumes(o,boxes);
  if(result.geometry){o.geometry=result.geometry;count+=result.affected;}
 });
 // V03 and 160354: bulletin board, border, letters and printed sheets form
 // one assembly. Its back was 47 cm in front of the corridor wall at x=5.09.
 const h3=model.getObjectByName('DMU_FLOOR_3h-1f');
 for(const part of ['228_2','284','285','286','287','288','289','290','291','292']){
  const obj=h3.getObjectByName('geometry_'+part);
  obj.position.x-=.467;
  obj.updateMatrix();
 }
 return count;
}
