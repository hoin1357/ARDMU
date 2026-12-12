import {DoubleSide} from 'three';

// A pane remains a collision surface even when the room behind it is visible.
export function glaze(mesh,opacity=.22,color=0xb3d4da){
 const pane=source=>{
  const m=source.clone();
  m.color.setHex(color);
  m.transparent=true;m.opacity=opacity;m.depthWrite=false;
  m.side=DoubleSide;m.forceSinglePass=true;
  return m;
 };
 mesh.material=Array.isArray(mesh.material)?mesh.material.map(pane):pane(mesh.material);
 mesh.userData.dmuGlass=true;
 return mesh;
}
