import {BufferAttribute,BufferGeometry,Mesh,Vector3} from 'three';
import {h8} from './survey-fit-v49.mjs';

// Flight drops the walk layer. Select the shell from the current eye position
// inside the surveyed slabs. Its visibility also controls flight collision.
const c8=Math.cos(h8[3]*Math.PI/180),s8=Math.sin(h8[3]*Math.PI/180);
export function flightInterior({x,y,z}){
 if(y>.03&&y<5.42){
  if(x>=38.59&&x<=48.35&&z>=-24.2&&z<=-8.14&&
     (z>=-19.18||x>=40.99&&x<=44.59&&y<4.86))return 'floor:1h-1f';
  if(y<3.55&&(
   x>=48.35&&x<=53.33&&z>=-19.1&&z<=-7.05||
   x>=52.63&&x<=63.83&&z>=-19.7&&z<=-12.2||
   x>=53.63&&x<=65.33&&z>=-27.8&&z<=-19.7||
   x>=63.83&&x<=73.63&&z>=-19.7&&z<=-16.7||
   x>=65.33&&x<=83.63&&z>=-29.55&&z<=-27.45||
   x>=70.63&&x<=78.45&&z>=-37.1&&z<=-19.7))return 'floor:1h-1f';
  if(y<3.08&&x>=33.8&&x<38.59&&z>=-16.26&&z<=-10.98)return 'floor:lib-1f';
 }
 if(y>13.52&&y<16.57&&(
  x>=36.83&&x<=43.63&&z>=-26.71&&z<=-10.5||
  x>=43.63&&x<=73.73&&z>=-27.8&&z<=-7.05||
  x>=73.73&&x<=82.13&&z>=-19.1&&z<=-10.7||
  x>=47.83&&x<=61.03&&z>=-30.45&&z<=-27.8||
  x>=61.03&&x<=91.23&&z>=-37.1&&z<=-19.1))return 'floor:1h-4f';

 // Hall 8 local grid. Stop at the glass, excluding the outdoor stair landings.
 const dx=x-h8[0],dz=z-h8[2],u=dx*c8+dz*s8,v=dz*c8-dx*s8;
 if(y>h8[1]&&y<5.49){
  if(u>=7.91&&u<=13.32&&v>=-5.18&&v<=-.19)return 'floor:inside8f1';
  if(y<5.15&&(
   u>=-4.02&&u<=3.78&&v>=-33.82&&v<=0||
   u>=3.78&&u<=13.28&&v>=-7.29&&v<=.13||
   u>=3.79&&u<=10.96&&v>=.13&&v<=5.28&&y<2.01||
   u>=-4.02&&u<=12.58&&v>=-39.47&&v<=-29.22||
   u>=-9.52&&u<=0&&v>=-41.42&&v<=-26.73&&y<2.11))return 'floor:inside8f1';
 }
 if(u>=5.32&&u<=8.2&&v>=3.87&&v<=5.75){
  if(y>3.4&&y<6.29)return 'floor:inside8f2';
  if(y>7.88&&y<10.77)return 'floor:inside8f3';
 }
 if(y>12.54&&y<15.22&&u>=13.63&&u<=19.66&&v>=-.38&&v<=2.78)return 'floor:inside8f4';
 return 'flight';
}

const vector=new Vector3();
const groups=(row)=>Array.isArray(row.floor)?row.floor:[row.floor];
const guard=(row,i,g,o)=>{
  const values=row.guards?.[i]??(row.example?.[0]===i?row.example[1]:null);
  if(!values)return true;const a=g.attributes.position;
  return [0,1,2].every(j=>vector.fromBufferAttribute(a,g.index.getX(3*i+j)).applyMatrix4(o.matrixWorld).toArray().every((x,k)=>Math.abs(x-values[j][k])<.003));
};
function compact(g,originalIds){
 const m=new Map(),back=[],index=[];
 for(const id of originalIds){if(!m.has(id)){m.set(id,back.length);back.push(id);}index.push(m.get(id));}
 const out=new BufferGeometry();
 for(const [k,a] of Object.entries(g.attributes)){
  const arr=new Float32Array(back.length*a.itemSize);
  for(let j=0;j<back.length;j++)for(let c=0;c<a.itemSize;c++)arr[j*a.itemSize+c]=a.getComponent(back[j],c);
  out.setAttribute(k,new BufferAttribute(arr,a.itemSize));
 }
 out.setIndex(index);out.computeBoundingSphere();out.computeBoundingBox();return out;
}
export function installInteriorViewMasks(model,rows){
 const meshes=new Map(),parts=[],errors=[];
 model.updateMatrixWorld(true);
 for(const row of rows){
  const owner=row.group ? model.getObjectByName(row.group) : model.getObjectByName('DMU_EXTERIOR');
  const o=owner?.getObjectByName(row.mesh),g=o?.geometry;
  if(!o?.isMesh||Array.isArray(o.material)||!g?.index||g.groups.length>1||Object.keys(g.morphAttributes).length||o.isSkinnedMesh){errors.push(row.mesh+': missing or incompatible mesh');continue;}
  const key=new Set(groups(row));if(!key.size||key.has(undefined)||!row.triangles?.length){errors.push(row.mesh+': invalid row');continue;}
  const temp=new Map();
  for(const i of row.triangles){
   if(!Number.isInteger(i)||i<0||3*i+2>=g.index.count||!guard(row,i,g,o)){temp.clear();errors.push(row.mesh+': ordinal validation failed');break;}
   const ids=[g.index.getX(3*i),g.index.getX(3*i+1),g.index.getX(3*i+2)];
   if(new Set(ids).size===3)temp.set(i,key);
  }
  if(!temp.size){errors.push(row.mesh+': no selected faces');continue;}
  if(!meshes.has(o))meshes.set(o,new Map());
  for(const [i,z] of temp){const m=meshes.get(o);m.set(i,new Set([...(m.get(i)||[]),...z]));}
 }
 for(const [o,spec] of meshes){
  const old=o.geometry, idx=old.index.array.slice(), piles=new Map();
  for(const [i,floors] of spec){
   const key=[...floors].sort().join('|'),k=i*3;
   if(!piles.has(key))piles.set(key,{index:[],floors});
   piles.get(key).index.push(idx[k],idx[k+1],idx[k+2]);idx[k+1]=idx[k+2]=idx[k];
  }
  const base=new BufferGeometry;
  for(const [k,a] of Object.entries(old.attributes))base.setAttribute(k,a);
  base.setIndex(new BufferAttribute(idx,1));base.boundingSphere=old.boundingSphere?.clone()??null;base.boundingBox=old.boundingBox?.clone()??null;
  o.geometry=base;
  for(const [k,p] of piles){
   const x=new Mesh(compact(old,p.index),o.material);
   x.name='v41 indoor visibility · '+o.name+' · '+k;x.matrix.copy(o.matrix);x.matrixAutoUpdate=false;
   x.castShadow=o.castShadow;x.receiveShadow=o.receiveShadow;x.renderOrder=o.renderOrder;x.layers.mask=o.layers.mask;
   x.userData.dmuViewVisibility=true;o.parent.add(x);x.updateWorldMatrix(true,false);parts.push({mesh:x,...p});
  }
 }
 return {parts,errors,faceCount:parts.reduce((n,p)=>n+p.index.length/3,0),
  reset(){for(const p of parts)p.mesh.visible=true;},
  update(walk,zone,eye){let floor=walk&&zone?.startsWith('floor:')?zone.slice(6):'';let n=0;
   if(walk&&zone==='route'&&eye&&eye.y>=13.9&&eye.y<=15.15&&Math.hypot(eye.x+88.226117,eye.z+121.840993)<=2.4)floor='outside-h67';
   for(const p of parts){p.mesh.visible=!p.floors.has(floor);if(!p.mesh.visible)n+=p.index.length/3;}return n;
  }
 };
}
