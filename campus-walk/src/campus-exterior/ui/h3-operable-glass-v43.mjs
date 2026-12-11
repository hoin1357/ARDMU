// Hall 3 plaza side, observed in source _15 + V03 00:35.967. Nothing about the door
// location, blocks or hinges changes; only the named transparent glass infill of
// the active pair. The metal stiles, handles and unrelated campus glass stay alone.
import {Box3,FrontSide} from 'three';
export function restoreH3OperableGlass(model){
const specs=[['Door_v35_h3_plaza_L_part_2217',10.18,11.01],['Door_v35_h3_plaza_R_part_2216',11.09,11.92]];
model.updateMatrixWorld(true);
const part=specs.map(([n,l,r])=>{const m=model.getObjectByName(n),box=m&&new Box3().setFromObject(m),mat=m?.material;
if(!m?.isMesh||mat?.name!=='현장사진 · glass'||Math.abs(box.min.x-l)>.025||Math.abs(box.max.x-r)>.025||box.min.y<13.01||box.max.y>15.32||Math.abs(box.min.z+67.79)>.025)throw Error('3호관 앞 출입문 유리 기준 불일치');return m;});
for(const p of part){if(p.material.userData?.h3GlassV43)continue;const a=p.material.clone();a.name=p.material.name;a.transparent=true;a.opacity=.19;a.depthWrite=false;a.roughness=.36;a.metalness=.02;a.side=FrontSide;a.userData.h3GlassV43=true;p.material=a;}
return part.length;
}
