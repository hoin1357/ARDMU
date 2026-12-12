import {Mesh} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createTools} from './exterior-tools-v54.mjs';
import {fitHall1} from './exterior-h1-v54.mjs';
import {fitH1Lobby} from './h1-lobby-v56.mjs';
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
import {fitPlaza} from './exterior-plaza-v54.mjs';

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

export function fitExterior(model){
 const tools=createTools(model);
 fitHall2(model,tools);
 fitHall1(model,tools);
 fitH1Entrance(model,tools);
 fitH1Lobby(model,tools);
 fitHall3(model,tools);
 fitH3Paving(model,tools);
 fitHall45(model,tools);
 fitH4Furniture(model,tools);
 fitH6Lobby(model);
 const updateHall6=fitHall6(model,tools);
 fitHall7(model,tools);
 fitHall8(model,tools);
 fitH8Stair(model,tools);
 fitH8Atm(model,tools);
 fitH8FieldEdge(model,tools);
 fitStreetEdge(model,tools);
 fitFieldCorner(model,tools);
 fitPlaza(model,tools);
 batch(tools.group);
 return {updateHall6,sample:tools.sample};
}
