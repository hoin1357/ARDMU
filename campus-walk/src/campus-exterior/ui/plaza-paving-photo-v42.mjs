// No original photo pixels are embedded. Photos 26–29 corroborate the close,
// square stone joints beside Hall 1 and the library. Retain the modeled stripe,
// shores, levels and walk collision. Replace, never overlay, selected draw faces.
import {BufferAttribute,BufferGeometry,DataTexture,LinearFilter,LinearMipmapLinearFilter,Mesh,RGBAFormat,RepeatWrapping,SRGBColorSpace,Vector3} from 'three';
import {pavingFaces} from './plaza-paving-faces-v42.mjs';
const point=new Vector3(), TILE_M=.39, PERIOD=TILE_M*4;
const byte=x=>Math.round(Math.max(0,Math.min(255,x)));
const li=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
const sr=x=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055;
export function diffuse(constants){
 let n=256,pixels=new Uint8Array(n*n*4);
 const variations=[.8,2.4,-4,1.2,-.7,1.7,3.3,-1.6,-1.2,4.8,0,-3.4,3.8,-3.3,.4,1.3];
 const smooth=(a,b,t)=>{const s=Math.min(1,Math.max(0,(t-a)/(b-a)));return s*s*(3-2*s);};
 for(let v=0,i=0;v<n;v++)for(let u=0;u<n;u++,i+=4){
  const s=(u%64+.5)/64,t=(v%64+.5)/64;
  const joint=1-smooth(.006,.023,Math.min(s,1-s,t,1-t));
  const grain=Math.sin((u*37+v*71)*.449)*1.35+Math.cos((u*101-v*43)*.105)*1.9+(Math.sin((u+v)*.0245)+Math.sin((u-v)*.1227))*1.25;
  const shade=variations[(u>>6)+(v>>6)*4]+grain-35*joint;
  for(let k=0;k<3;k++)pixels[i+k]=byte(constants[k]+shade);pixels[i+3]=255;
 }
 const map=new DataTexture(pixels,n,n,RGBAFormat),mips=[],lut=Array.from({length:256},(_,a)=>li(a/255));let src=pixels;
 while(true){
  mips.push({n,mask:n-1,bytes:src});if(n===1)break;
  const next=n>>1,dst=new Uint8Array(next*next*4);
  for(let v=0;v<next;v++)for(let u=0;u<next;u++){let a=(v*next+u)*4,b=(v*2*n+u*2)*4;
   for(let c=0;c<3;c++)dst[a+c]=byte(255*sr(.25*(lut[src[b+c]]+lut[src[b+c+4]]+lut[src[b+c+n*4]]+lut[src[b+c+n*4+4]])));dst[a+3]=255;}
  n=next;src=dst;
 }
 map.name='Approximate campus plaza stone joints';map.colorSpace=SRGBColorSpace;map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
 map.wrapS=map.wrapT=RepeatWrapping;map.anisotropy=2;map.generateMipmaps=false;
 map.mipmaps=mips.map(({n,bytes})=>({data:bytes,width:n,height:n}));map.needsUpdate=true;map.userData.dmuContextMips=mips;
 return map;
}
export function applyPlazaPavingPhotoV42(model){
 const exterior=model.getObjectByName('DMU_EXTERIOR'),pending=[];
 exterior?.updateWorldMatrix(true,true);
 for(const d of pavingFaces){
  const o=exterior?.getObjectByName(d.mesh),g=o?.geometry,idx=g?.index;
  if(!o?.isMesh||!idx||Array.isArray(o.material)||o.isInstancedMesh)return {applied:false,faces:0};
  for(const [k,vertices] of Object.entries(d.guards))
   for(let i=0;i<3;i++){point.fromBufferAttribute(g.attributes.position,idx.getX(+k*3+i)).applyMatrix4(o.matrixWorld);
    if(point.toArray().some((x,j)=>Math.abs(x-vertices[i][j])>.002))return {applied:false,faces:0};}
  const faceIds=d.faces,rem=idx.array.slice(),a=g.attributes.position,n=g.attributes.normal;
  const position=[],normals=[],uv=[],ind=[];
  for(const k of faceIds){const base=k*3;
   for(let i=0;i<3;i++){const q=rem[base+i];point.fromBufferAttribute(a,q);position.push(...point.toArray());
    point.fromBufferAttribute(n,q);normals.push(...point.toArray());
    point.fromBufferAttribute(a,q).applyMatrix4(o.matrixWorld);uv.push((point.x-11.7)/PERIOD,(point.z+34.26)/PERIOD);ind.push(ind.length);}
   rem[base+1]=rem[base+2]=rem[base];
  }
  pending.push({o,g,position,normals,uv,ind,rem});
 }
 let faces=0;
 for(const {o,g,position,normals,uv,ind,rem} of pending){
  const newG=new BufferGeometry();newG.setAttribute('position',new BufferAttribute(Float32Array.from(position),3));
  newG.setAttribute('normal',new BufferAttribute(Float32Array.from(normals),3));newG.setAttribute('uv',new BufferAttribute(Float32Array.from(uv),2));
  newG.setIndex(ind);newG.computeBoundingBox();newG.computeBoundingSphere();
  const m=o.material.clone();m.color.set(0xffffff);m.vertexColors=false;m.roughness=.97;
  m.map=diffuse(o.name.includes('168_132_120')?[168,136,119]:o.name.includes('132@')?[157,156,149]:[155,155,152]);
  const child=new Mesh(newG,m);child.name='광장 기존 석재 포장 · 사진 비례 줄눈';child.userData.dmuPlazaPavers=true;
  child.receiveShadow=o.receiveShadow;child.matrix.copy(o.matrix);child.matrixAutoUpdate=false;
  const rest=new BufferGeometry();for(const [n,a] of Object.entries(g.attributes))rest.setAttribute(n,a);
  rest.setIndex(new BufferAttribute(rem,1));rest.boundingSphere=g.boundingSphere?.clone()??null;rest.boundingBox=g.boundingBox?.clone()??null;
  o.geometry=rest;o.parent.add(child);child.updateWorldMatrix(true,false);faces+=ind.length/3;
 }
 return {applied:pending.length===pavingFaces.length,faces};
}
