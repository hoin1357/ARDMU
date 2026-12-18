/** Exterior-only Gocheok Sky Dome refinement, registered to the v36-v38 base.
 * The three source batches must fingerprint exactly, including the faces already
 * taken by the photographed roof. Never assign arbitrary nearby geometry.
 * Front corrugated metal sample + reconstructed curved skin/concourse + trim.
 * Source credits/ranges: dome-sources-v38.json. */
import {BufferGeometry,Color,DataTexture,DoubleSide,Float32BufferAttribute,Group,LinearFilter,LinearMipmapLinearFilter,Matrix4,Mesh,MeshStandardMaterial,RepeatWrapping,RGBAFormat,SRGBColorSpace,TextureLoader,Vector3} from 'three';
import url from './dome-surface-image-v38.mjs';
import L from './dome-trim-layout-v38.mjs';
import R from './roof-layout.mjs';
import {isIOS,releaseCanvas} from './ios-compat.js';
const w=1024,tau=Math.PI*2;
const registry=[['exterior_144_168_180@1',1728,457,1944983399],['exterior_180_180_192@1',420,420,1755943457],['교외 소재 추정 6',90,90,998963802]];
const lin=Uint16Array.from({length:256},(_,i)=>Math.round(65535*((i/=255)<=.04045?i/12.92:((i+.055)/1.055)**2.4)));
function texel(bytes,aniso,width=w){
 if(bytes?.length!==width*width*4)throw Error('Unexpected dome cladding decode');
 const t=new DataTexture(bytes,width,width,RGBAFormat);t.name='Gocheok cladding and arched acoustic windows (limited plaza sample; else recreated)';t.colorSpace=SRGBColorSpace;t.wrapS=t.wrapT=RepeatWrapping;
 t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;t.anisotropy=Math.max(1,Math.min(8,aniso||1));
 if(isIOS){t.generateMipmaps=true;t.needsUpdate=true;return t;}
 let src=bytes,levels=[],n=width;
 const srgb=Uint8Array.from({length:65536},(_,i)=>Math.round(255*((i/=65535)<=.0031308?i*12.92:1.055*i**(1/2.4)-.055)));
 while(true){levels.push({bytes:src,n,mask:n-1});if(n===1)break;const dest=new Uint8Array(n*n),nn=n>>1;
  for(let y=0;y<nn;y++)for(let x=0;x<nn;x++){const i=(y*2*n+2*x)*4,j=(y*nn+x)*4;for(let k=0;k<3;k++)dest[j+k]=srgb[(lin[src[i+k]]+lin[src[i+4+k]]+lin[src[i+4*n+k]]+lin[src[i+4*n+4+k]]+2)>>2];dest[j+3]=255;}
  src=dest;n=nn;}
 t.mipmaps=levels.map(x=>({data:x.bytes,width:x.n,height:x.n}));t.generateMipmaps=false;t.userData.dmuContextMips=levels;t.needsUpdate=true;return t;
}
async function pixels(){
 const bitmap=await new TextureLoader().loadAsync(url);const c=document.createElement('canvas');try{if(bitmap.image.width!==w||bitmap.image.height!==w)throw Error('Invalid dome image');
 c.width=c.height=w;const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Image reader unavailable');ctx.drawImage(bitmap.image,0,0);return new Uint8Array(ctx.getImageData(0,0,w,w).data.buffer);
 }finally{releaseCanvas(c);bitmap.dispose();}
}
function collect(ex){
 const inv=ex.matrixWorld.clone().invert(),v=new Vector3(),P=[],U=[],source=[];
 for(const [name,expected,count,hash]of registry){
  const o=ex.getObjectByName(name);if(!o?.isMesh||o.isInstancedMesh)return null;
  const g=o.geometry,I=g.index?.array,pos=g.attributes.position;if((I?.length??pos.count)!==3*expected)return null;
  const m=new Matrix4().multiplyMatrices(inv,o.matrixWorld);let h=2166136261,ct=0;
  for(let j=0;j<3*expected;j+=3){const a=I?I[j]:j,b=I?I[j+1]:j+1,c=I?I[j+2]:j+2;if(a===b||b===c||a===c)continue;
    ct++;h=Math.imul(h^j,16777619);
    const uv=[];for(const ix of [a,b,c]){v.fromBufferAttribute(pos,ix).applyMatrix4(m);P.push(v.x,v.y,v.z);let u=(-Math.atan2(v.z-159.46,v.x-79.04)/tau+1)%1;uv.push([u,(v.y+4)/76]);
    for(const num of [v.x,v.y,v.z])h=Math.imul(h^Math.round(num*100),16777619);}
    if(Math.max(...uv.map(x=>x[0]))-Math.min(...uv.map(x=>x[0]))>.5)for(const p of uv)if(p[0]<.5)p[0]++;
    for(const p of uv)U.push(...p);
  }
  if(ct!==count||(h>>>0)!==hash)return null;source.push(o);
 }
 return {source,P,U};
}
function unpack(s){
 const bytes=Uint8Array.from(atob(s),c=>c.charCodeAt(0)),d=new DataView(bytes.buffer);let out=[];
 for(let i=0;i<bytes.length;i+=6)out.push(new Vector3(d.getInt16(i,true)/100,d.getInt16(i+2,true)/100,d.getInt16(i+4,true)/100));return out;
}
function makeTrim(){
 const p=[],rgb=[],pal={};
 for(const [k,v]of Object.entries({cornice:0x88939b,lip:0xc4cbd0,edge:0x586874,vent:0x475d69,liteVent:0x71828b,shade:0x707c82,cap:0xbcc5c9,pier:0xacb3b6,shadow:0x878f94}))pal[k]=new Color(v);
 function tr(a,b,c,k){const t=pal[k];p.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);for(let j=0;j<3;j++)rgb.push(t.r,t.g,t.b);}
 function quad(a,b,c,d,k){tr(a,b,c,k);tr(a,c,d,k);}
 for(let b=0;b<L.sweeps.length;b++){const pts=unpack(L.sweeps[b]);for(let i=0;i<L.steps;i++){
  const j=4*i,n=4*((i+1)%L.steps);quad(pts[j],pts[n],pts[n+1],pts[j+1],b===0?'cornice':'lip');
  quad(pts[j+2],pts[n+2],pts[n],pts[j],b===0?'shade':'edge');quad(pts[j+1],pts[n+1],pts[n+3],pts[j+3],'cornice');}}
 // The native raised ring determines the roof outline. Segment gaps and panel rhythm are estimates,
 // not a claim that the facility has this particular count of automatic windows.
 const ring=unpack(L.curb),lift=(a,h)=>a.clone().add(new Vector3(0,h,0));const sectors=ring.length/2;
 for(let i=0;i<sectors;i++){let n=(i+1)%sectors, ao=ring[2*i],ai=ring[2*i+1],bo=ring[2*n],bi=ring[2*n+1];
  const u=ao.clone().lerp(bo,.09),v=ai.clone().lerp(bi,.09),hh=.98;quad(u,bo,lift(bo,hh),lift(u,hh),'vent');quad(bi,ai,lift(ai,hh),lift(bi,hh),'liteVent');
  quad(lift(ao,hh),lift(bo,hh),lift(bi,hh),lift(ai,hh),'cap');
  // Individual exposed vertical joints, not a line texture pasted on the membrane.
  quad(ao,u,lift(u,hh),lift(ao,hh),'cornice');
 }
 for(let [t,x0,z0,y0,x1,z1,y1]of L.piers){
  const a=t*tau,r=new Vector3(Math.cos(a),0,-Math.sin(a)),lat=new Vector3(-Math.sin(a),0,-Math.cos(a));
  const base=new Vector3(x0,y0,z0),top=new Vector3(x1,y1,z1),q=(c,s,d)=>c.clone().addScaledVector(lat,s*.64).addScaledVector(r,d*.52);
  const lo=[q(base,-1,-1),q(base,1,-1),q(base,1,1),q(base,-1,1)],hi=[q(top,-1,-1),q(top,1,-1),q(top,1,1),q(top,-1,1)];
  for(let j=0;j<4;j++){const n=(j+1)%4;quad(lo[j],lo[n],hi[n],hi[j],j===0?'shadow':'pier');}quad(...hi,'cap');}
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('color',new Float32BufferAttribute(rgb,3));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 const mat=new MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.02,side:DoubleSide});const m=new Mesh(g,mat);m.name='Gocheok perimeter standing seams, inner-ring clerestory and concourse piers';return m;
}
function retainFilteredSatellite(ex,anisotropy){
 // The original, unchanged 17×23, 10m Sentinel-2 RGB strip is padded into a
 // mip-compatible square. Same UVs → same original texels; software now
 // interpolates at each pixel rather than coloring a whole triangle at a time.
 const roof=ex.getObjectByName('Gocheok roof · Sentinel 2B'),src=R.photo,N=32;
 if(!roof?.isMesh||roof.geometry.attributes.position?.count!==1399*3||src.width+4>N||src.height+4>N)return false;
 const bytes=Uint8Array.from(atob(src.sRGB),c=>c.charCodeAt(0)),rgba=new Uint8Array(N*N*4),left=(N-src.width)>>1,top=(N-src.height)>>1;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const ix=(y*N+x)*4,srcX=Math.max(0,Math.min(src.width-1,x-left)),srcY=Math.max(0,Math.min(src.height-1,y-top)),j=(srcY*src.width+srcX)*3;
 rgba[ix]=bytes[j];rgba[ix+1]=bytes[j+1];rgba[ix+2]=bytes[j+2];rgba[ix+3]=255;}
 const tex=texel(rgba,anisotropy,N);tex.name='Original registered Sentinel-2B roof RGB, unchanged native pixel samples';
 const g=roof.geometry.clone(),prev=g.attributes.uv,newUV=[];for(let i=0;i<prev.count;i++)newUV.push((left+prev.getX(i)*src.width)/N,(top+prev.getY(i)*src.height)/N);
 g.setAttribute('uv',new Float32BufferAttribute(newUV,2));const oldMaterial=roof.material;const mat=oldMaterial.clone();mat.vertexColors=false;mat.map=tex;mat.color.setHex(0xffffff);mat.needsUpdate=true;
 roof.geometry=g;roof.material=mat;roof.userData.dmuRoofPhotoAtlas=true;roof.userData.dmuOriginalSatelliteFiltered=true;return true;
}
export async function applyDomeDetail(model,{anisotropy=4,atlasPixels=null}={}){
 const ex=model.getObjectByName('DMU_EXTERIOR');if(!ex)return{applied:false,reason:'No exterior'};if(ex.userData.dmuDomeV38)return ex.userData.dmuDomeV38;
 ex.updateWorldMatrix(true,true);const d=collect(ex);if(!d)return{applied:false,reason:'Exact registered native dome geometry unavailable; unchanged'};
 const rgba=atlasPixels?atlasPixels.slice():await pixels();
 // The new road-facing letters follow the curved shell. Remove the old
 // low-resolution lettering from the metal strip before mip generation.
 for(let x=219;x<=290;x++)for(let y=356;y<=400;y++){
  const i=4*(y*w+x),a=4*(355*w+x),b=4*(401*w+x);
  for(let j=0;j<3;j++)rgba[i+j]=rgba[a+j]+(rgba[b+j]-rgba[a+j])*(y-355)/46;
 }
 const t=texel(rgba,anisotropy);
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(d.P,3));g.setAttribute('uv',new Float32BufferAttribute(d.U,2));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 const mat=new MeshStandardMaterial({color:0xffffff,map:t,roughness:.72,metalness:.05,side:DoubleSide});
 const m=new Mesh(g,mat);m.name='Gocheok shell / public front metal sample and recreated acoustic window + concourse';m.userData.dmuContextWallsInferred=true;m.userData.dmuDomeV38Wall=true;
 const group=new Group();group.name='Gocheok Sky Dome • v38 exterior detail';group.userData.dmuExternalOnly=true;group.add(m);const details=makeTrim();group.add(details);
 // Exclusive, independently fingerprinted batches: original GPU/CPU vertex and index data are untouched.
 // Exactly one visible skin remains; no zfight when looking from outside or panning.
 ex.add(group);for(const o of d.source)o.visible=false;group.updateMatrixWorld(true);const filteredRoof=retainFilteredSatellite(ex,anisotropy);
 return ex.userData.dmuDomeV38={applied:true,shellTriangles:d.P.length/9,trimTriangles:details.geometry.attributes.position.count/3,drawCalls:2,sourceMeshesRetired:d.source.length,rings:L.sweeps.length,ventRing:true,concoursePiers:L.piers.length,frontPhotoPatches:1,photoBuildingId:'gocheok-dome-lower-shell',originalRoofPhotoPreserved:true,filteredRoof,schoolGeometryTouched:0};
}
