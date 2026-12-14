import {BoxGeometry,Group,Mesh,MeshStandardMaterial} from 'three';
import {SpatialGrid} from './walk-surface.js';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';

// Work in the same metre frame as the walk surface, including on rotated wings.
export function createTools(model){
 model.updateMatrixWorld(true);
 const group=new Group(),materials=new Map(),blocks=new SpatialGrid(),surfaces=new SpatialGrid();
 group.name='Exterior survey v54';
 group.matrix.copy(model.matrixWorld).invert();group.matrixAutoUpdate=false;
 model.add(group);group.updateMatrixWorld(true);
 function box(name,color,x,X,y,Y,z,Z,yaw=0){
  if(!color.isMaterial&&!materials.has(color))materials.set(color,new MeshStandardMaterial({color,roughness:.9}));
  const mesh=new Mesh(new BoxGeometry(X-x,Y-y,Z-z),color.isMaterial?color:materials.get(color));
  mesh.name=name;mesh.position.set((x+X)/2,(y+Y)/2,(z+Z)/2);mesh.rotation.y=yaw;
  group.add(mesh);
  return mesh;
 }
 // Bounds use the same min.xyz / max.xyz order as the campus registration.
 function cut(mesh,...bounds){
  const {geometry,affected}=trimVolumes(mesh,bounds.map(([x,y,z,X,Y,Z])=>[x,X,y,Y,z,Z]));
  if(geometry)mesh.geometry=geometry;
  return affected||0;
 }
 function block(x,X,z,Z,low,high){blocks.insert(x-.22,z-.22,X+.22,Z+.22,{x,X,z,Z,low,high});}
 function surface(x,X,z,Z,low,high,height){surfaces.insert(x,z,X,Z,{x,X,z,Z,low,high,height});}
 function sample(s,x,z){
  for(const b of blocks.lookup(x,z)){
   if(s.y<b.low||s.y>b.high)continue;
   const dx=Math.max(0,b.x-x,x-b.X),dz=Math.max(0,b.z-z,z-b.Z);
   if(dx*dx+dz*dz<.22*.22)return null;
  }
  for(const f of surfaces.lookup(x,z)){
   if(s.y<f.low||s.y>f.high||x<f.x||x>f.X||z<f.z||z>f.Z)continue;
   const h=f.height(x,z);
   if(h!==undefined)return h;
  }
 }
 return {box,cut,group,block,surface,sample};
}
