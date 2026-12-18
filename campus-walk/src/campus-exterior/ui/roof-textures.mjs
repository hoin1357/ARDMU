/**
 * ARDMU v38 surrounding roofs only. Reassign existing roof triangles, no overlaps/offsets.
 * CAS500-1 official L2G orthophoto, KOGL Type 1 (modified), additional Copernicus Sentinel-2 data (2026).
 * No school/road/ground geometry or third-party imagery. Data and exact
 * provenance: ./ROOF-SOURCES.json; Contains modified Copernicus Sentinel data (2026).
 */
import baseline from './roof-layout.mjs';
import extraTops from './roof-native-v38.mjs';
import {makeRoofFinish} from './roof-finishes-v38.mjs';
import {westernShop,registeredPatch} from './roof-west-shop-photo-v38.mjs';
// Additional roofs are six named off-campus originals. Every one must match both the
// registered coordinates AND the source-matched GLB triangle offsets. No broad box selection.
const nativeTops=new Map(extraTops.map(r=>[r.key,r]));
const D={...baseline,
 roof:baseline.roof.concat(extraTops.map(r=>[r.key,r.y,1,[r.ring]])),
 native:{...baseline.native,...Object.fromEntries(extraTops.map(r=>[r.key,{points:r.points,exactFaces:r.exactFaces}]))}
};
import embeddedCAS from './roof-atlas-v37.mjs';
import {isIOS,releaseCanvas} from './ios-compat.js';
const source='Contains modified Copernicus Sentinel data (2026)';
const nativeMatch=new Map(Object.entries(D.native).map(([id,r])=>[id,new Set(r.exactFaces.map(v=>v.join('|')))]));
const nearbyShopBatch='exterior_156_144_132@1',nearbyShopFaces=new Set([10908,10911,10914,10917]);
const acceptedBatches=["exterior_84_84_96@1", "exterior_156_156_144@1", "exterior_156_156_156@1", "exterior_120_132_144@1", "exterior_156_144_144@1", "exterior_156_144_132@1", "exterior_144_168_180@1", "exterior_120_132_108@1","exterior_144_144_144@1",...new Set(extraTops.flatMap(r=>r.exactFaces.map(f=>f[0])))]; // generated allow-list for v35's large merged colour bins
const EPS=.027, CELL=.125, grads=['#a09c92','#a69e91','#9a9d93','#9a9f96','#a7acad','#759788','#79969e'];
const materials=[1,1,1,1,1,0,2];
function refIndex(){
 const idx=new Map; const put=(x,y,z,id)=>{const kf=v=>Math.round(v/CELL),a=kf(x),b=kf(y),c=kf(z),key=a+','+b+','+c;
 let list=idx.get(key);if(!list)idx.set(key,list=[]);if(!list.some(([u,v,w,j])=>u===x&&v===y&&w===z&&j===id))list.push([x,y,z,id]);};
 for(let id=0;id<D.roof.length;id++){const [key,y,,rs]=D.roof[id];if(D.native[key]){for(const [x,Y,z] of D.native[key].points)put(x,Y,z,id);}else{for(const r of rs)for(const [x,z]of r)put(x/100,y/100,z/100,id);}}
 for(const [x,y,z]of D.dome)put(x,y,z,D.roof.length);
 return function(x,y,z) {
 // Only visit adjacent cells when tolerance reaches a bin boundary. Rare adjoining equal-height corners kept.
 const a=Math.round((x-EPS)/CELL),b=Math.round((y-EPS)/CELL),c=Math.round((z-EPS)/CELL),A=Math.round((x+EPS)/CELL),B=Math.round((y+EPS)/CELL),C=Math.round((z+EPS)/CELL);
 let ids=null;for(let i=a;i<=A;i++)for(let j=b;j<=B;j++)for(let k=c;k<=C;k++){const l=idx.get(i+','+j+','+k);if(!l)continue;for(const [u,v,w,id]of l)if(Math.abs(u-x)<=EPS&&Math.abs(v-y)<=EPS&&Math.abs(w-z)<=EPS&&(!ids||!ids.includes(id)))(ids??=[]).push(id);}
 return ids;
 };
}
function inRing(x,z,r){let ins=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [x1,z1]=r[i],[x2,z2]=r[j];if((z1>z)!==(z2>z)&&x<(x2-x1)*(z-z1)/(z2-z1)+x1)ins=!ins;}return ins}
const inside=(x,z,r)=>inRing(x,z,r[0])&&!r.slice(1).some(a=>inRing(x,z,a));
const protectedZones=D.school.map(rs=>({rs,loX:Math.min(...rs[0].map(p=>p[0])),hiX:Math.max(...rs[0].map(p=>p[0])),loZ:Math.min(...rs[0].map(p=>p[1])),hiZ:Math.max(...rs[0].map(p=>p[1]))}));
function isSchool(x,z){x*=100;z*=100;return protectedZones.some(b=>x>=b.loX&&x<=b.hiX&&z>=b.loZ&&z<=b.hiZ&&inside(x,z,b.rs));}
function image(T,rgba,w,h,repeat=false,anisotropy=4){
 const tex=new T.DataTexture(rgba,w,h,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=anisotropy;
 if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;return tex;
}
function color(T,id){const [key,,r,,swatch]=D.roof[id], target=new T.Color(grads[r]||grads[0]);if(nativeTops.has(key))return new T.Color('#'+nativeTops.get(key).baseSRGB);if(swatch)target.setRGB(swatch[0]/255,swatch[1]/255,swatch[2]/255,T.SRGBColorSpace);
 // Only tiny variation for estimated roofs; no hash-generated survey claims.
 let h=0;for(const c of key)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;if(!swatch)target.multiplyScalar(.94+((h%101)/100)*.095);return target;}
function orientation(r){let best=0,c=1,s=0;for(let j=0;j<r.length;j++){const a=r[j],b=r[(j+1)%r.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l>best){best=l;c=dx/l;s=dz/l;}}return[c,s];}
function dataPhoto(T,aniso){
 const p=D.photo, s=atob(p.sRGB), rgba=new Uint8Array(p.width*p.height*4);for(let j=0;j<s.length/3;j++){rgba[4*j]=s.charCodeAt(3*j);rgba[4*j+1]=s.charCodeAt(3*j+1);rgba[4*j+2]=s.charCodeAt(3*j+2);rgba[4*j+3]=255;}
 const tex=image(T,rgba,p.width,p.height,false,aniso);
 const pUV=(x,z)=>{const [m,n]=p.localToGrid;return[(m[0]+m[1]*x+m[2]*z-p.left)/p.width,(n[0]+n[1]*x+n[2]*z-p.top)/p.height];};
 const sample=(u,v)=>{const X=Math.max(0,Math.min(p.width-1,Math.floor(u*p.width))),Z=Math.max(0,Math.min(p.height-1,Math.floor(v*p.height))),ix=(Z*p.width+X)*4;return new T.Color().setRGB(rgba[ix]/255,rgba[ix+1]/255,rgba[ix+2]/255,T.SRGBColorSpace);};
 return[tex,pUV,sample];
}
function uvCAS(x,z,row){
 const {matrix,w,h}=D.cas,[M,N]=matrix;
 return [(row[0]+M[0]+M[1]*x+M[2]*z+row[6]-row[2]+.5)/w,(row[1]+N[0]+N[1]*x+N[2]*z+row[7]-row[3]+.5)/h];
}
const linear=Uint16Array.from({length:256},(_,v)=>Math.round(65535*((v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4)));
const fromLin=v=>Math.round(255*(v<.0031308?12.92*v:1.055*v**(1/2.4)-.055));
function pyramid(bytes,n){
 const result=[];
 for(;;){
  result.push({n,mask:n-1,bytes});if(n===1)return result;
  const next=new Uint8Array(n*n);
  for(let x=0;x<n/2;x++)for(let y=0;y<n/2;y++){
   const a=(y*2*n+x*2)*4,b=(y*n/2+x)*4;
   for(let k=0;k<3;k++)next[b+k]=fromLin((linear[bytes[a+k]]+linear[bytes[a+4+k]]+linear[bytes[a+4*n+k]]+linear[bytes[a+4*n+4+k]])/262140);
   next[b+3]=255;
  }bytes=next;n/=2;
 }
}
async function casTexture(T,aniso,{testPixels,software=false}){
 let pixels=testPixels;
 const {w,h}=D.cas;if(!pixels){
  if(!globalThis.document)return null;
  let decoded,surface;
  try{
   decoded=await new T.TextureLoader().loadAsync(embeddedCAS);
   if(decoded.image.width!==w||decoded.image.height!==h)throw Error('Bad CAS atlas dimensions');
   surface=document.createElement('canvas');surface.width=w;surface.height=h;
   const context=surface.getContext('2d',{willReadFrequently:true});if(!context)throw Error('CAS atlas decode unavailable');
   context.drawImage(decoded.image,0,0);pixels=new Uint8Array(context.getImageData(0,0,w,h).data);
  }catch(e){console.warn('CAS rooftop sampler:',e);return null;}
  finally{releaseCanvas(surface);decoded?.dispose();}
 }
 if(pixels.length!==w*h*4||w!==h||(w&(w-1))!==0)throw Error('Bad CAS atlas');
 const t=image(T,pixels,w,h,false,aniso);
 t.name='CAS500-1 actual surrounding rooftop RGB';
 const mips=software||!isIOS?pyramid(pixels,w):null;
 if(mips)t.userData.dmuContextMips=mips;
 return {t,mips};
}
function westernShopTexture(T,anisotropy){
 const p=registeredPatch, sz=32,b=new Uint8Array(sz*sz*4),cols=p.rgb;
 for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){let hit=cols[0],best=Infinity;for(const q of cols){const d=(q[0]-x)**2+(q[1]-y)**2;if(d<best){hit=q;best=d;}}b.set([hit[2],hit[3],hit[4],255],4*(y*sz+x));}
 const tex=image(T,b,sz,sz,false,anisotropy);tex.name='West street shop / independent CAS500 core';tex.userData.dmuContextMips=pyramid(b,sz);return tex;
}
function westUV(x,z){
 const [M,N]=D.cas.matrix,{origin,shift}=registeredPatch;
 return[(M[0]+M[1]*x+M[2]*z+shift[0]-origin[0]+.5)/32,(N[0]+N[1]*x+N[2]*z+shift[1]-origin[1]+.5)/32];
}
export async function applyRoofTextures(T,model,{software=false,anisotropy=4,log=false,...opts}={}){
 const base=model.getObjectByName('DMU_EXTERIOR');if(!base)return{applied:false,reason:'Missing tagged exterior'};
 if(base.userData.v36Roofs)return base.userData.v36Roofs;
 base.updateWorldMatrix(true,true);
 const ref=refIndex(), transform=new T.Matrix4, inv=base.matrixWorld.clone().invert(),v=new T.Vector3;
 const cas=await casTexture(T,anisotropy,{...opts,software});
 const [photo,photoUV,photoSample]=dataPhoto(T,anisotropy),white=new T.Color(0xffffff),cs=D.roof.map((_,i)=>color(T,i)),ang=D.roof.map(x=>orientation(x[3][0])),
 bins=Array.from({length:6},()=>({pos:[],colors:[],normal:[],uv:[],softwareColor:[]})),matched=new Set,casReplaced=new Set,nativeReplaced=new Set,batches={},share=new Map,meshes=[];let photoFaces=0,casFaceCount=0,total=0;
 const mats=Array.from({length:6},(_,i)=>{
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:i===3?.8:.91,metalness:0,color:0xffffff,side:T.DoubleSide});
  m.name=i===4?'outside roof / registered CAS500, approx. 2 m':(i===3?'outside roof / registered Sentinel, 10 m':'outside roof / authored, not photographic '+i);
  if(i===5){m.map=westernShopTexture(T,anisotropy);m.name='outside roof / western shop CAS500-1, approx 2m';}else if(i===4)m.map=cas?.t;else if(i===3){if(!software)m.map=photo;}else m.map=makeRoofFinish(T,i,anisotropy);return m;});
 base.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.position){share.set(o.geometry,(share.get(o.geometry)||0)+1);meshes.push(o);}});
 for(const o of meshes){
  if(o.isInstancedMesh||o.userData?.v36RoofLayer||!o.name.startsWith('exterior')||(acceptedBatches&&!acceptedBatches.includes(o.name)))continue;
  const g=o.geometry, p=g.attributes.position,norm=g.attributes.normal,index=g.index, n=p.count, list=index?.array;
  if(!list)continue;transform.multiplyMatrices(inv,o.matrixWorld);const nmat=new T.Matrix3().getNormalMatrix(transform), co=new Float64Array(n*3),ids=new Array(n);let any=false;
  for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).applyMatrix4(transform);const hit=ref(v.x,v.y,v.z);if(hit){any=true;ids[i]=hit;v.toArray(co,i*3);}}
  if(!any)continue;let newIndex=null;
  for(let j=0;j<list.length;j+=3){
   const a=list[j],b=list[j+1],c=list[j+2],aa=ids[a],bb=ids[b],cc=ids[c];if(!aa||!bb||!cc||a===b||b===c||a===c)continue;
   const id=aa.find(i=>bb.includes(i)&&cc.includes(i));if(id==null)continue;const idKey=D.roof[id]?.[0],native=nativeMatch.get(idKey), exactShop=(idKey==='202862:0.0'&&o.name===nearbyShopBatch&&nearbyShopFaces.has(j));if(idKey==='202862:0.0'&&!exactShop)continue;if(native&&!native.has(o.name+'|'+j))continue;
   const ax=co[a*3],az=co[a*3+2],dx=co[b*3]-ax,dy=co[b*3+1]-co[a*3+1],dz=co[b*3+2]-az,ex=co[c*3]-ax,ey=co[c*3+1]-co[a*3+1],ez=co[c*3+2]-az;
   const ny=dz*ex-dx*ez,nx=dy*ez-dz*ey,nz=dx*ey-dy*ex, up=ny/(Math.hypot(nx,ny,nz)||1), dome=id===D.roof.length;
   if((native?Math.abs(up):up)<(dome?.195:.985))continue;
   if(!exactShop&&(isSchool(ax+(dx+ex)/3,az+(dz+ez)/3)||isSchool(ax,az)||isSchool(ax+dx,az+dz)||isSchool(ax+ex,az+ez)))continue;
   if(!dome&&!inside((ax+(dx+ex)/3)*100,(az+(dz+ez)/3)*100,D.roof[id][3]))continue;
   if(!newIndex)newIndex=list.slice();newIndex[j+1]=newIndex[j+2]=a; // ORIGINAL offsets retained for independent façade selection. No overlapping triangles.
   
   const west=idKey===westernShop,casRow=cas&&D.cas.tiles[idKey];
   const bin=bins[west?5:dome?3:(casRow?4:(materials[D.roof[id][2]]??1))];
   if(dome)photoFaces++;
   else {matched.add(id);if(native)nativeReplaced.add(idKey);}
   if(casRow||west){casFaceCount++;casReplaced.add(idKey);}

   for(const i of [a,b,c]){
    const x=co[3*i],y=co[3*i+1],z=co[3*i+2];bin.pos.push(x,y,z);
    if(norm)v.fromBufferAttribute(norm,i).applyNormalMatrix(nmat);else v.set(nx,ny,nz).normalize();bin.normal.push(v.x,v.y,v.z);
    let gain=1,C;if(dome){const uv=photoUV(x,z);bin.uv.push(...uv);const rgb=photoSample(...uv);bin.softwareColor.push(rgb.r,rgb.g,rgb.b);C=software?rgb:white;}
    else if(casRow||west){
     const u=west?westUV(x,z):uvCAS(x,z,casRow);bin.uv.push(...u);
     // Per-vertex fallback for clients without the specialized Canvas raster path.
     C=white;const m=(west?new T.Color().setRGB(...registeredPatch.swatch.map(i=>i/255),T.SRGBColorSpace):cs[id]);bin.softwareColor.push(m.r,m.g,m.b);
    }else{const [ca,sa]=ang[id],span=6;bin.uv.push((x*ca+z*sa)/span,(-x*sa+z*ca)/span);C=cs[id];gain=mats[materials[D.roof[id][2]]??1].map.userData.dmuRoofFinishGain;}
    bin.colors.push(C.r*gain,C.g*gain,C.b*gain);
   }total++;batches[o.name]=(batches[o.name]||0)+1;
  }
  if(newIndex){const dest=share.get(g)>1?g.clone():g;dest.setIndex(new T.BufferAttribute(newIndex,1));if(dest!==g)o.geometry=dest;}
 }
 bins.forEach((b,i)=>{if(!b.pos.length){mats[i].dispose();return;}const geo=new T.BufferGeometry;geo.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(b.normal,3));geo.setAttribute('color',new T.Float32BufferAttribute(b.colors,3));geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));if(b.softwareColor.length)geo.setAttribute('softwareColor',new T.Float32BufferAttribute(b.softwareColor,3));geo.computeBoundingBox();geo.computeBoundingSphere();const o=new T.Mesh(geo,mats[i]);o.name=i===5?'West street shop roof · CAS500-1 · 2m':i===4?'Surrounding rooftops · CAS500-1 · 2m':(i===3?'Gocheok roof · Sentinel 2B':'Neighbourhood roofs · modeled surface '+i);o.userData={v36RoofLayer:true,v37RoofLayer:true,dmuRoofPhotoAtlas:i>=4,dmuRoofIllustratedV38:i<3,kind:i>=4?'registered-2m-satellite':(i===3?'registered-10m-satellite':'estimated-material')};base.add(o);});
 
 const actualRoofIds=[...casReplaced].sort(),sampledRoofIds=[],estimatedRoofIds=[];
 for(const id of matched){
  const key=D.roof[id][0];if(casReplaced.has(key))continue;
  if(D.roof[id][4])sampledRoofIds.push(key);else estimatedRoofIds.push(key);
 }
 if(photoFaces>0)actualRoofIds.push('gocheok-dome-lower-shell');
 const counts={applied:total>0,mappedRoofCount:matched.size-nativeReplaced.size,nativeApartmentRoofs:[...nativeReplaced].filter(k=>k.startsWith('native-apt-')).length,nativeOtherRoofs:[...nativeReplaced].filter(k=>nativeTops.has(k)).length,illustratedRoofs:matched.size-casReplaced.size,roofTriangles:total,domePhotoFaces:photoFaces,casPhotoFaces:casFaceCount,
  photoTriangles:photoFaces+casFaceCount,actualRoofIds,actualIds:actualRoofIds,
  sampledRoofIds:sampledRoofIds.sort(),imageryColorIds:sampledRoofIds,estimatedRoofIds:estimatedRoofIds.sort(),recreatedIds:estimatedRoofIds,
  source,casSource:'국토지리정보원 CAS500-1 (공공누리 제1유형, 변경)',photoDate:'2026-10-08',casPhotoDate:'2024-06-06',sourcePixelSizeM:10,casSourcePixelSizeM:2,clearInteriorPhotoCells:D.photo.geolocatedCells,
  protectedSchoolGround:true,satelliteColourOnly:sampledRoofIds.length,photoAtlasReady:!!cas};

 if(log){counts.sourceBatches=batches;counts.casAtlasTiles=Object.keys(D.cas.tiles).length;counts.separateWestRoofPhoto=casReplaced.has(westernShop);counts.missing=D.roof.filter((r,id)=>!matched.has(id)).map(r=>r[0]);}base.userData.v36Roofs=counts;return counts;
}
