import {Matrix4,Vector3} from 'three';

// Study room 3. The glass and pull are separate survey meshes, but the
// number and notice share the library's lettering and furnishing batches.
export function createStudyDoor({model,nav}){
 const room=model.getObjectByName('DMU_FLOOR_lib-1f'),floor=nav.floors.get('lib-1f');
 const sample=floor.sample,undo=[],parts=[],point=new Vector3();
 const x=15.758,z=-15.66,origin=new Matrix4().makeTranslation(-x,0,-z);
 room.updateWorldMatrix(true,true);
 function move(o){
  const matrix=o.matrix.clone(),auto=o.matrixAutoUpdate;
  o.matrixAutoUpdate=false;
  parts.push({o,parent:o.parent.matrixWorld.clone().invert(),rest:origin.clone().multiply(o.matrixWorld)});
  undo.push(()=>{o.matrix.copy(matrix);o.matrixAutoUpdate=auto;o.updateMatrixWorld(true);});
 }
 move(room.getObjectByName('geometry_17_10'));
 move(room.getObjectByName('geometry_18_10'));
 for(const name of ['Fittings lib-1f objects','Fittings lib-1f lettering']){
  for(const o of room.getObjectsByProperty('name',name)){
   const g=o.geometry,index=g.index,p=g.attributes.position,moving=[],keep=[];
   const onLeaf=i=>{
    point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
    return point.x>x&&point.x<16.702&&point.y>1.37&&point.y<1.81&&Math.abs(point.z-z)<.05;
   };
   for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
    (onLeaf(a)&&onLeaf(b)&&onLeaf(c)?moving:keep).push(a,b,c);
   }
   if(!moving.length)continue;
   const leaf=o.clone(false);
   leaf.geometry=g.clone().setIndex(moving);
   g.setIndex(keep);o.parent.add(leaf);leaf.updateMatrixWorld(true);
   move(leaf);
   undo.push(()=>{g.setIndex(index);leaf.removeFromParent();leaf.geometry.dispose();});
  }
 }
 const rotation=new Matrix4();
 let open=0;
 function set(t){
  if(t===open)return;
  open=t;
  rotation.makeRotationY(-t*1.68).setPosition(x,0,z);
  for(const {o,parent,rest} of parts){
   o.matrix.multiplyMatrices(parent,rotation).multiply(rest);
   o.updateMatrixWorld(true);
  }
 }
 floor.sample=(u,v)=>{
  if(open&&u>15.35&&u<16.96&&v> -15.92&&v< -14.45){
   const dx=u-x,dz=v-z,[c,,s]=rotation.elements;
   const d=Math.max(0,Math.min(.944,dx*c+dz*s));
   if((dx-c*d)**2+(dz-s*d)**2<.25**2)return null;
  }
  if(Math.abs(u-16.23)<.23&&v> -16.54&&v< -15.25)return open>.83 ? .03 : null;
  return sample(u,v);
 };
 return {set,dispose(){floor.sample=sample;for(const restore of undo)restore();}};
}
