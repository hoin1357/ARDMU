import {DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial,Uint16BufferAttribute} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createTools} from './exterior-tools-v54.mjs';
import {fitHall1} from './exterior-h1-v54.mjs';
import {fitH1Lobby} from './h1-lobby-v56.mjs';
import {finishCampusRoofs} from './campus-roofs-v78.mjs';
import {fitH1Fourth} from './h1-fourth.mjs';
import {fitH1Entrance} from './h1-entrance-v56.mjs';
import {fitHall2} from './exterior-h2-v54.mjs';
import {fitHall3} from './exterior-h3-v54.mjs';
import {fitH3Paving} from './h3-paving-v55.mjs';
import {fitHall45} from './exterior-h45-v54.mjs';
import {fitH4Furniture} from './h4-furniture-v55.mjs';
import {fitHall6} from './exterior-h6-v54.mjs';
import {fitH6Lobby} from './h6-lobby-v57.mjs';
import {fitHall7} from './exterior-h7-v54.mjs';
import {fitHall8} from './exterior-h8-v54.mjs';
import {fitH8Stair} from './h8-stair-v56.mjs';
import {fitH8Atm} from './h8-atm-v57.mjs';
import {fitH8FieldEdge} from './h8-field-edge-v57.mjs';
import {fitStreetEdge} from './street-edge-v57.mjs';
import {fitFieldCorner} from './field-corner-v57.mjs';
import {fitPitch} from './pitch-v63.mjs';
import {fitPlaza} from './exterior-plaza-v54.mjs';
import {detailH1} from './detail-h1-v58.mjs';
import {detailH34} from './detail-h34-v58.mjs';
import {detailH6} from './detail-h6-v58.mjs';
import {detailH8} from './detail-h8-v58.mjs';
import {detailLib} from './detail-lib-v58.mjs';
import {detailGrounds} from './detail-grounds-v58.mjs';
import {detailClubs} from './detail-clubs-v58.mjs';
import {glassCentre} from './glass-centre-v59.mjs';
import {glassEast} from './glass-east-v59.mjs';
import {glassWest} from './glass-west-v59.mjs';
import {glassOther} from './glass-other-v59.mjs';
import {fitCentreLifts} from './lift-centre-v59.mjs';
import {fitWestLifts} from './lift-west-v59.mjs';
import {fitCuPier} from './h8-pier-v59.mjs';

// Once the named wall cuts, vegetation and material passes have run, the
// remaining painted fittings can share a draw per surface finish.
// Keep the metre-space transforms and the collision index built at bindModel.
export function batchPaint(model){
 batchTiles(model.getObjectByName('Exterior survey v54'),new MeshStandardMaterial({roughness:.9,vertexColors:true}));
 batchTiles(model.getObjectByName('DMU_EXTERIOR'),new MeshStandardMaterial({roughness:.92,side:DoubleSide,vertexColors:true}));
}
function batchTiles(group,paint){
 const shell=group.name==='DMU_EXTERIOR';
 const tiles=new Map();
 for(const o of group.children){
  if(!o.isMesh||o.isInstancedMesh||o.children.length||!o.visible||o.layers.mask!==1||
     o.renderOrder||Object.keys(o.userData).some(key=>!shell||key!=='name'))continue;
  const g=o.geometry,m=o.material;
  const finish=m.userData?.paintFinish;
  // Rear windows inherit paint metadata when cloned but use a separate pane shader.
  if(!g.index||!g.attributes.normal||g.attributes.color||g.attributes.paneMetric||g.drawRange.count!==Infinity||
     !m.isMeshStandardMaterial||m.roughness!==paint.roughness||m.metalness||m.transparent||m.side!==paint.side||
     !m.depthWrite||m.polygonOffset||m.flatShading||!m.visible||
     m.map||m.normalMap||m.bumpMap||m.emissive.getHex()||
     (m.onBeforeCompile!==paint.onBeforeCompile&&!finish))continue;
  // The large colour sets span many buildings. They can share paint now
  // that low-detail visibility is tested per spatial cell within a batch.
  if(shell){
   if(!o.name.startsWith('exterior_')||o.matrix.determinant()<0)continue;
  }else if(!g.attributes.uv)continue;
  const key=(finish||'plain')+','+g.attributes.normal.array.constructor.name;
  if(!tiles.has(key))tiles.set(key,[]);
  tiles.get(key).push(o);
 }
 for(const [key,items] of tiles){
  if(items.length<2)continue;
  const batch=mergeGeometries(items.map(o=>{
   const g=o.geometry.clone(),p=g.attributes.position;
   // Transform quantized GLB coordinates in metres without rounding back to integers.
   if(!(p.array instanceof Float32Array)){
    const pos=new Float32BufferAttribute(p.count*3,3);
    for(let i=0;i<p.count;i++)pos.setXYZ(i,p.getX(i),p.getY(i),p.getZ(i));
    g.setAttribute('position',pos);
   }
   g.applyMatrix4(o.matrix);
   // Linear RGB, 16 bits to preserve dark metals. Plain paint needs no UVs.
   g.deleteAttribute('uv');
   const {r,g:green,b}=o.material.color;
   const rgb=new Uint16BufferAttribute(g.attributes.position.count*3,3,true);
   for(let i=0;i<rgb.count;i++)rgb.setXYZ(i,r,green,b);
   g.setAttribute('color',rgb);
   return g;
  }));
  if(!batch)continue;
  // Masonry and pavement shaders read the same world coordinates and finish for
  // every piece in this group. Only its base colour varies by vertex.
  const source=items[0].material;
  const material=source.userData.paintFinish?paint.clone():paint;
  if(material!==paint){
   material.onBeforeCompile=source.onBeforeCompile;
   material.customProgramCacheKey=source.customProgramCacheKey;
  }
  const mesh=new Mesh(batch,material);
  mesh.name='Exterior paint · '+key;
  group.remove(...items);group.add(mesh);
 }
}

// Batch fixed fittings only. Existing moving leaves and visibility-controlled
// floor panels must retain their original transform and visibility flags.
function batch(group){
 const sets=new Map();
 for(const mesh of group.children){
  if(!mesh.isMesh||!mesh.geometry.index||!mesh.geometry.attributes.uv||mesh.userData.dmuCampusMasonryV42)continue;
  const key=mesh.material;
  if(!sets.has(key))sets.set(key,[]);
  sets.get(key).push(mesh);
 }
 for(const [material,parts] of sets){
  if(parts.length<2)continue;
  const geometry=mergeGeometries(parts.map(mesh=>{
   mesh.updateMatrix();
   return mesh.geometry.clone().applyMatrix4(mesh.matrix);
  }));
  if(!geometry)continue;
  const mesh=new Mesh(geometry,material);
  mesh.name='Exterior fittings · '+parts[0].name;
  group.remove(...parts);
  group.add(mesh);
 }
}

// Report between geometry passes, weighted by their measured startup cost.
// Keep cuts and fittings in order; later passes use the earlier geometry.
export async function fitExterior(model,webgl,report){
 const tools=createTools(model);
 fitHall2(model,tools);
 fitHall1(model,tools);
 await report(.06);
 fitH1Entrance(model,tools);
 fitH1Lobby(model,tools);
 await report(.11);
 fitHall3(model,tools);
 fitH3Paving(model,tools);
 await report(.17);
 fitHall45(model,tools);
 fitH4Furniture(model,tools);
 fitH6Lobby(model);
 await report(.23);
 const updateHall6=fitHall6(model,tools);
 await report(.28);
 fitHall7(model,tools);
 await report(.32);
 fitHall8(model,tools);
 fitH8Stair(model,tools);
 fitH8Atm(model,tools);
 fitH8FieldEdge(model,tools);
 await report(.37);
 fitStreetEdge(model,tools);
 await report(.42);
 fitFieldCorner(model,tools);
 await report(.46);
 const pitch=webgl?fitPitch(model,tools):null;
 fitPlaza(model,tools);
 await report(.5);
 glassOther(model,tools);
 await report(.59);
 batch(tools.group);
 model.updateMatrixWorld(true);
 await report(.68);
 detailH1(model);
 fitH1Fourth(model);
 finishCampusRoofs(model);
 detailH34(model);
 await report(.74);
 detailH6(model);
 detailH8(model);
 fitCuPier(model);
 await report(.78);
 detailLib(model);
 detailGrounds(model,tools);
 await report(.83);
 detailClubs(model);
 model.updateMatrixWorld(true);
 glassCentre(model);
 await report(.88);
 glassEast(model);
 await report(.95);
 glassWest(model);
 fitCentreLifts(model);
 fitWestLifts(model);
 await report(1);
 return {updateHall6,sample:tools.sample,pitch};
}
