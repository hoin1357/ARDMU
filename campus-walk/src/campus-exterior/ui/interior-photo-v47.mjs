import {DataTexture,DoubleSide,FrontSide,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,SRGBColorSpace,Vector3} from 'three';

// Original exterior triangle numbers after the plaza/entrance cuts. Only hide
// the conflicting shell from the corresponding room, never on the street.
const span=(first,last)=>Array.from({length:last-first+1},(_,i)=>first+i);
const shell=(floor,color,triangles)=>({floor,mesh:'exterior_'+color+'@1',triangles});
const lobby=['1h-1f','lib-1f'];
export const roomMasks=[
 // The two connected ground floor models share the same lobby and lintels.
 shell(lobby,'192_192_192',[46,47,111,115,116,117,182,183,288,289]),
 shell(lobby,'168_168_156',[21295,21296,21297,...span(26700,26705),...span(26709,26715)]),
 // The raised exterior slab and soffit cut across the lights and floor in Hall 4.
 shell('4h-6f','192_204_204',[0,1,3]),
 shell('4h-6f','168_168_156',[1440,1442,1443,1444,1445]),
 shell('4h-6f','192_192_180',[156]),
 shell('4h-6f','168_180_168',[33]),
 // Hall 8: the review model already contains the landing, jambs and wall.
 shell('inside8f2','132_132_120',span(1029,1040)),
 shell('inside8f4','120_132_132',[62,63,66,67]),
 // The outside fascia used to protrude into the fourth-floor corridor.
 // The curved shell at 15.818 m also crossed the lounge below its lights.
 shell('1h-4f','192_192_192',span(204,214)),
 shell('1h-4f','132_120_108',[...span(414,425),576,577,578,579]),
 shell('1h-4f','192_168_156',[...span(2940,3023),...span(3168,3251)]),
 shell('1h-4f','204_168_156',[...span(180,191),...span(204,227)]),
 shell('1h-4f','168_180_168',span(5,11))
];

// V01 and V04. The plan tiles have metre UVs. Approximate the two finishes
// without bundling survey imagery or changing the shared material elsewhere.
function floorMap(terrazzo){
 const size=256,pixels=new Uint8ClampedArray(size*size*4);
 let seed=47;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++){
  const grain=terrazzo?(random()-.5)*37+(random()<.055?75:0):(random()-.5)*9;
  const joint=x%128===0||y%128===0;
  const value=(terrazzo?170:204)+grain-(joint?(terrazzo?12:36):0);
  pixels[i++]=value;pixels[i++]=value;pixels[i++]=value;pixels[i++]=255;
 }
 const map=new DataTexture(new Uint8Array(pixels.buffer),size,size);
 map.colorSpace=SRGBColorSpace;map.wrapS=map.wrapT=RepeatWrapping;map.repeat.set(1/1.2,1/1.2);
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;map.generateMipmaps=true;
 map.anisotropy=4;map.needsUpdate=true;
 return map;
}
export function restoreFloorFinishes(model,software){
 for(const [id,name,terrazzo] of [['1h-4f','geometry_35_1',false],['4h-6f','geometry_20_4',true]]){
  const floor=model.getObjectByName('DMU_FLOOR_'+id)?.getObjectByName(name);
  if(floor?.material?.name!=='Plan tile'||floor.material.map||!floor.geometry.attributes.uv)continue;
  const mat=floor.material.clone();
  mat.roughness=terrazzo?1:.29;
  if(software)mat.color.setHex(terrazzo?0x57473e:0xaca8a4);
  else{
   mat.color.setHex(terrazzo?0xc6b4a8:0xd8d3ce);
   mat.map=floorMap(terrazzo);
  }
  floor.material=mat;
 }
}

// Survey 04: north lift entrance. Surveys 65/66: the double doors on 8H 2F
// and the partly open restaurant entrance on 3F. Keep the surveyed door poses.
const panes=[
 ['Door_v35_h4_lift_L_part_2835'],['Door_v35_h4_lift_R_part_2834'],
 ['geometry_0_7',9853],['geometry_5_7',10081],['geometry_27_6',10177],['geometry_31_7',10275],
 ['geometry_2_8',10387],['geometry_13_8',10511],['geometry_20_8',10561],['geometry_23_7',10659]
];
export function restoreEntranceGlass(model){
 const outside=model.getObjectByName('DMU_EXTERIOR').getObjectByName('exterior_168_180_180@1');
 const g=outside.geometry,idx=g.index,point=new Vector3();
 let count=0;
 for(const [name,first] of panes){
  const pane=model.getObjectByName(name);
  if(!pane?.isMesh||!['glass','현장사진 · glass'].includes(pane.material.name))continue;
  const pos=pane.geometry.attributes.position;
  if(first!==undefined){
   // Baked exterior panes sit within 1 cm of the review glass. Check each
   // vertex before dropping the duplicate, leaving handles and frames alone.
   const vertices=Array.from({length:pos.count},(_,i)=>new Vector3().fromBufferAttribute(pos,i).applyMatrix4(pane.matrixWorld));
   const end=3*first+pane.geometry.index.count;
   let matched=end<=idx.count;
   for(let i=3*first;matched&&i<end;i++){
    point.fromBufferAttribute(g.attributes.position,idx.getX(i)).applyMatrix4(outside.matrixWorld);
    matched=vertices.some(v=>v.distanceToSquared(point)<.01**2);
   }
   if(!matched)continue;
   for(let i=3*first;i<end;i+=3){idx.setX(i+1,idx.getX(i));idx.setX(i+2,idx.getX(i));}
  }
  const glass=pane.material.clone();
  glass.transparent=true;glass.opacity=.23;glass.depthWrite=false;glass.roughness=.32;glass.metalness=.02;
  glass.side=pane.geometry.index.count===36?FrontSide:DoubleSide;
  pane.material=glass;count++;
 }
 return count;
}
