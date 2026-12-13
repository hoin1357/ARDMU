// Restore the prior Hall 1 ground-floor atrium sight lines without deleting a
// drawn facade from outside, changing the reviewed room, or touching collision.
// This is the interior-facing placeholder plane of the merged exterior at z=-19.18.
import {BufferAttribute,Mesh,Vector3} from 'three';
const sheet='exterior_192_192_192@1';
const faces={
253:[[44.69,.002,-19.18],[62.554,.002,-19.18],[62.554,24.77,-19.18]],
254:[[44.69,.002,-19.18],[62.554,24.77,-19.18],[44.69,24.77,-19.18]],
281:[[75.762,.002,-19.18],[44.69,.002,-19.18],[44.69,24.77,-19.18]],
282:[[75.762,.002,-19.18],[44.69,24.77,-19.18],[75.762,24.77,-19.18]],
255:[[62.554,.002,-19.18],[62.554,.002,-26.892],[62.554,24.77,-26.892]],
256:[[62.554,.002,-19.18],[62.554,24.77,-26.892],[62.554,24.77,-19.18]],
329:[[62.57,.002,-19.196],[93.778,.002,-19.196],[93.778,41.85,-19.196]],
330:[[62.57,.002,-19.196],[93.778,41.85,-19.196],[62.57,41.85,-19.196]],
335:[[62.57,.002,-36.908],[62.57,.002,-19.196],[62.57,41.85,-19.196]],
336:[[62.57,.002,-36.908],[62.57,41.85,-19.196],[62.57,41.85,-36.908]]
};
export function isHall1AtriumView(walk,zone,eye){
 if(!walk)return null;
 if(zone==='floor:1h-4f'){
  return eye.x>=48.8&&eye.x<=60.2&&eye.z>=-27.75&&eye.z<=-15.5&&eye.y>=14.5&&eye.y<=17.8?'plaza-lobby':null;
 }
 // The lobby ceiling is higher than the adjoining lounge ceiling.
 if(zone!=='floor:1h-1f'||eye.y<1.3||eye.y>(eye.x<=53.33&&eye.z>=-19.18?5.42:3.55))return null;
 if(eye.x>=59.9&&eye.x<=67.8&&eye.z>=-26.3&&eye.z<=-19.14)return 'lounge';
 return eye.x>=38.59&&eye.x<=62.55&&eye.z>=-19.14&&eye.z<=-7.27?'atrium':null;
}
export function applyHall1AtriumRestore(model){
 const exterior=model.getObjectByName('DMU_EXTERIOR'),mesh=exterior?.getObjectByName(sheet);
 if(!mesh?.isMesh||Array.isArray(mesh.material)||!mesh.geometry.index||!mesh.geometry.attributes.position)return null;
 mesh.updateWorldMatrix(true,false);
 const g=mesh.geometry,idx=g.index,selected=[],q=new Vector3();
 for(const [id,expected] of Object.entries(faces)){
  const k=Number(id)*3, got=[idx.getX(k),idx.getX(k+1),idx.getX(k+2)];
  if(new Set(got).size!==3)return null;
  for(let j=0;j<3;j++){
   q.fromBufferAttribute(g.attributes.position,got[j]).applyMatrix4(mesh.matrixWorld);
   if(q.toArray().some((x,a)=>Math.abs(x-expected[j][a])>.002))return null;
  }
  selected.push([k,got,[253,254,281,282].includes(Number(id))?0:1]);
 }
 const rest=idx.array.slice(),sets=[[],[]];
 for(const [k,got,group] of selected){sets[group].push(...got);rest[k+1]=rest[k+2]=rest[k];}
 const base=g.clone();base.setIndex(new BufferAttribute(rest,1));
 function draw(extra,label){
  const pane=g.clone();pane.clearGroups();pane.setDrawRange(0,extra.length);
  const indexMap=new Map,compact=[];
  for(const id of extra){if(!indexMap.has(id)){indexMap.set(id,compact.length);compact.push(id);}}
  for(const [key,A] of Object.entries(pane.attributes)){
   const v=new Float32Array(compact.length*A.itemSize);
   for(let j=0;j<compact.length;j++)for(let k=0;k<A.itemSize;k++)v[j*A.itemSize+k]=A.getComponent(compact[j],k);
   pane.setAttribute(key,new BufferAttribute(v,A.itemSize));
  }
  pane.setIndex(extra.map(i=>indexMap.get(i)));pane.computeBoundingBox();pane.computeBoundingSphere();
  const o=new Mesh(pane,mesh.material);o.name=label;o.userData.dmuViewVisibility=true;
  o.matrix.copy(mesh.matrix);o.matrixAutoUpdate=false;mesh.parent.add(o);o.updateWorldMatrix(true,false);return o;
 }
 mesh.geometry=base;
 return {atrium:draw(sets[0],'1호관 홀 임시 외피 · 외부 보기 유지'),lounge:draw(sets[1],'1호관 라운지 임시 외피 · 외부 보기 유지')};
}
