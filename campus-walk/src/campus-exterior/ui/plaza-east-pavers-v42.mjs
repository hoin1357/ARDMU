// Shared outdoor grounds only. #26 and #29 show registered gray square setts
// continuing across two-unit ochre bands, not broad plain salmon stripes.
// Field and photo references are not embedded; geometry, collision, grading
// and props keep their published v41 positions. Metric pitch is approximate.
import {BufferAttribute,BufferGeometry,Mesh,Vector3} from 'three';
import {diffuse} from './plaza-paving-photo-v42.mjs';

const SPECS=[
 {name:'exterior 156_156_144@1',pc:23273,ic:28065,first:2,count:446,color:[157,156,149],pins:[[2,[56.300845,12.976831,-49.500702]],[447,[66.493797, 12.951412, -45.001569]]]},
 {name:'exterior 228_192_156@1',pc:714,ic:882,first:168,count:126,color:[169,146,122],pins:[[168,[56.302, 12.97, -52.654]],[293,[66.502, 12.946, -41.502]]]},
];
const mark='dmuCentralPlazaSettsV42',period=.20*4,vec=new Vector3();
export function restoreCentralPlazaSettsV42(model){
 const ext=model.getObjectByName('DMU_EXTERIOR');
 if(!ext)return {applied:false,faces:0};
 if(ext.userData[mark])return {applied:true,faces:572,reused:true};
 ext.updateWorldMatrix(true,true);const by=new Map(),edits=[];
 ext.traverse(o=>{if(o.isMesh)by.set(o.userData.name||o.name,o);});
 for(const d of SPECS){
  const o=by.get(d.name),g=o?.geometry,idx=g?.index,a=g?.attributes.position,n=g?.attributes.normal;
  if(!o||o.isInstancedMesh||Array.isArray(o.material)||!n||a?.count!==d.pc||idx?.count!==d.ic||g.groups.length)return {applied:false,faces:0};
  for(const [k,p] of d.pins){
   vec.fromBufferAttribute(a,idx.getX(k*3)).applyMatrix4(o.matrixWorld);
   if(p.some((c,i)=>Math.abs(c-vec.getComponent(i))>.002))return {applied:false,faces:0};
  }
  const rem=idx.array.slice(),position=[],normal=[],uv=[];let near=0,far=0;
  for(let k=d.first;k<d.first+d.count;k++){
   const base=k*3,ids=[rem[base],rem[base+1],rem[base+2]];
   if(new Set(ids).size!==3)return {applied:false,faces:0};
   let poly=ids.map(j=>new Vector3().fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld));
   const which=poly.every(p=>p.x>=56.27&&p.x<=91.43&&p.z<=-49.47&&p.z>=-60.48)?1:
    poly.every(p=>p.x>=54.27&&p.x<=67.55&&p.z<=-37.34&&p.z>=-46.58)?0:-1;
   if(which<0||poly.some(p=>p.y<6.5||p.y>13.25))return {applied:false,faces:0};
   which?far++:near++;
   for(let i=0;i<3;i++){
    const j=ids[i],p=poly[i];vec.fromBufferAttribute(a,j);position.push(vec.x,vec.y,vec.z);
    vec.fromBufferAttribute(n,j);normal.push(vec.x,vec.y,vec.z);uv.push((p.x-63.2)/period,(-p.z-(which?52.65:41.5))/period);
   }
   rem[base+1]=rem[base+2]=rem[base];
  }
  edits.push({o,g,d,rem,position,normal,uv,near,far});
 }
 if(edits.reduce((a,e)=>a+e.near,0)!==140||edits.reduce((a,e)=>a+e.far,0)!==432)return {applied:false,faces:0};
 for(const {o,g,d,rem,position,normal,uv} of edits){
  const skin=new BufferGeometry();
  for(const [key,vals,sz] of [['position',position,3],['normal',normal,3],['uv',uv,2]])skin.setAttribute(key,new BufferAttribute(Float32Array.from(vals),sz));
  skin.computeBoundingSphere();skin.computeBoundingBox();
  const mat=o.material.clone();mat.vertexColors=false;mat.color.set(0xffffff);mat.map=diffuse(d.color);mat.roughness=.97;mat.metalness=0;
  const b=new Mesh(skin,mat);b.name=d===SPECS[0]?'잔디광장 동쪽 · 회색 사각 포석':'잔디광장 동쪽 · 같은 돌 크기의 황토 띠';b.userData.dmuPlazaPavers=true;b.userData.dmuPlazaEastPavers=true;
  b.castShadow=o.castShadow;b.receiveShadow=o.receiveShadow;b.matrix.copy(o.matrix);b.matrixAutoUpdate=false;
  const rest=new BufferGeometry();for(const [k,a] of Object.entries(g.attributes))rest.setAttribute(k,a);
  rest.setIndex(new BufferAttribute(rem,1));rest.boundingBox=g.boundingBox;rest.boundingSphere=g.boundingSphere;o.geometry=rest;o.parent.add(b);b.updateWorldMatrix(true,false);
 }
 ext.userData[mark]=true;
 return {applied:true,faces:572,approachFaces:432,forecourtFaces:140,gray:446,ochre:126};
}
