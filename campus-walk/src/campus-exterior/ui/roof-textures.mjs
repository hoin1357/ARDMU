/**
 * ARDMU v36 surrounding roofs. Reassign existing roof triangles only. No overlay, new roof outline,
 * campus/road changes, map API, photo requests, or synchronous image download. Data and exact
 * provenance: ./ROOF-SOURCES.json; Contains modified Copernicus Sentinel data (2026).
 */
import D from './roof-layout.mjs';
const source='Contains modified Copernicus Sentinel data (2026)';
const acceptedBatches=["exterior_84_84_96@1", "exterior_156_156_144@1", "exterior_156_156_156@1", "exterior_120_132_144@1", "exterior_156_144_144@1", "exterior_156_144_132@1", "exterior_144_168_180@1", "exterior_120_132_108@1"]; // generated allow-list for v35's large merged colour bins
const EPS=.027, CELL=.125, grads=['#a09c92','#a69e91','#9a9d93','#9a9f96','#a7acad','#759788','#79969e'];
const materials=[1,1,1,1,1,0,2];
function refIndex(){
 const idx=new Map; const put=(x,y,z,id)=>{const kf=v=>Math.round(v/CELL),a=kf(x),b=kf(y),c=kf(z),key=a+','+b+','+c;
 let list=idx.get(key);if(!list)idx.set(key,list=[]);if(!list.some(([u,v,w,j])=>u===x&&v===y&&w===z&&j===id))list.push([x,y,z,id]);};
 for(let id=0;id<D.roof.length;id++){const [,y,,rs]=D.roof[id];for(const r of rs)for(const [x,z]of r)put(x/100,y/100,z/100,id);}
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
function authored(T,k,aniso){ // Analytic, low-contrast and tileable; NO ingested roadview/satellite detail.
 const W=96, bytes=new Uint8Array(W*W*4);
 for(let z=0;z<W;z++)for(let x=0;x<W;x++){const i=(z*W+x)*4, a=2*Math.PI*x/W,b=2*Math.PI*z/W;
 const micro=(Math.sin(a*19+b*11)*.52+Math.cos(a*13-b*17)*.48)*2;
 // Smooth sealed roof coating, mineral membrane, or restrained sheet-metal rib. No painted equipment.
 const wave=k===0?(2.7*Math.sin(a+b)*Math.cos(2*b)+1.5*Math.sin(4*a-b)):k===1?(2.3*Math.sin(3*a+2*b)+2.2*Math.cos(a-2*b)):2.2*Math.cos(6*a)+1.7*Math.cos(12*a);
 const v=Math.max(0,Math.min(255,Math.round(248+wave+micro)));bytes.set([v,v,v,255],i);}
 return image(T,bytes,W,W,true,aniso);
}
function color(T,id){const [key,,r,,swatch]=D.roof[id], target=new T.Color(grads[r]||grads[0]);if(swatch)target.setRGB(swatch[0]/255,swatch[1]/255,swatch[2]/255,T.SRGBColorSpace);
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
export async function applyRoofTextures(T,model,{software=false,anisotropy=4,log=false}={}){
 const base=model.getObjectByName('DMU_EXTERIOR');if(!base)return{applied:false,reason:'Missing tagged exterior'};
 if(base.userData.v36Roofs)return base.userData.v36Roofs;
 base.updateWorldMatrix(true,true);
 const ref=refIndex(), transform=new T.Matrix4, inv=base.matrixWorld.clone().invert(),v=new T.Vector3;
 const [photo,photoUV,photoSample]=dataPhoto(T,anisotropy),white=new T.Color(0xffffff),cs=D.roof.map((_,i)=>color(T,i)),ang=D.roof.map(x=>orientation(x[3][0])),
 bins=Array.from({length:4},()=>({pos:[],colors:[],normal:[],uv:[],softwareColor:[]})),matched=new Set,batches={},share=new Map,meshes=[];let photoFaces=0,total=0;
 const mats=Array.from({length:4},(_,i)=>{
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:i===3?.8:.91,metalness:0,color:0xffffff,side:T.DoubleSide});
  m.name=i===3?'outside roof / registered Sentinel, 10 m':'outside roof / authored, not photographic '+i;
  if(!software)m.map=i===3?photo:authored(T,i,anisotropy);return m;});
 base.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.position){share.set(o.geometry,(share.get(o.geometry)||0)+1);meshes.push(o);}});
 for(const o of meshes){
  if(o.isInstancedMesh||o.userData?.v36RoofLayer||!o.name.startsWith('exterior')||(acceptedBatches&&!acceptedBatches.includes(o.name)))continue;
  const g=o.geometry, p=g.attributes.position,norm=g.attributes.normal,index=g.index, n=p.count, list=index?.array;
  if(!list)continue;transform.multiplyMatrices(inv,o.matrixWorld);const nmat=new T.Matrix3().getNormalMatrix(transform), co=new Float64Array(n*3),ids=new Array(n);let any=false;
  for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).applyMatrix4(transform);const hit=ref(v.x,v.y,v.z);if(hit){any=true;ids[i]=hit;v.toArray(co,i*3);}}
  if(!any)continue;let newIndex=null;
  for(let j=0;j<list.length;j+=3){
   const a=list[j],b=list[j+1],c=list[j+2],aa=ids[a],bb=ids[b],cc=ids[c];if(!aa||!bb||!cc||a===b||b===c||a===c)continue;
   const id=aa.find(i=>bb.includes(i)&&cc.includes(i));if(id==null)continue;
   const ax=co[a*3],az=co[a*3+2],dx=co[b*3]-ax,dy=co[b*3+1]-co[a*3+1],dz=co[b*3+2]-az,ex=co[c*3]-ax,ey=co[c*3+1]-co[a*3+1],ez=co[c*3+2]-az;
   const ny=dz*ex-dx*ez,nx=dy*ez-dz*ey,nz=dx*ey-dy*ex, up=ny/(Math.hypot(nx,ny,nz)||1), dome=id===D.roof.length;
   if(up<(dome?.195:.985))continue;
   if(isSchool(ax+(dx+ex)/3,az+(dz+ez)/3)||isSchool(ax,az)||isSchool(ax+dx,az+dz)||isSchool(ax+ex,az+ez))continue;
   if(!dome&&!inside((ax+(dx+ex)/3)*100,(az+(dz+ez)/3)*100,D.roof[id][3]))continue;
   if(!newIndex)newIndex=list.slice();newIndex[j+1]=newIndex[j+2]=a; // ORIGINAL offsets retained for independent façade selection. No overlapping triangles.
   const bin=bins[dome?3:(materials[D.roof[id][2]]??1)];if(dome)photoFaces++;else matched.add(id);
   for(const i of [a,b,c]){
    const x=co[3*i],y=co[3*i+1],z=co[3*i+2];bin.pos.push(x,y,z);
    if(norm)v.fromBufferAttribute(norm,i).applyNormalMatrix(nmat);else v.set(nx,ny,nz).normalize();bin.normal.push(v.x,v.y,v.z);
    let C;if(dome){const uv=photoUV(x,z);bin.uv.push(...uv);const rgb=photoSample(...uv);bin.softwareColor.push(rgb.r,rgb.g,rgb.b);C=software?rgb:white;}
    else{const [ca,sa]=ang[id];bin.uv.push((x*ca+z*sa)/4.3,(-x*sa+z*ca)/4.3);C=cs[id];}
    bin.colors.push(C.r,C.g,C.b);
   }total++;batches[o.name]=(batches[o.name]||0)+1;
  }
  if(newIndex){const dest=share.get(g)>1?g.clone():g;dest.setIndex(new T.BufferAttribute(newIndex,1));if(dest!==g)o.geometry=dest;}
 }
 bins.forEach((b,i)=>{if(!b.pos.length){mats[i].dispose();return;}const geo=new T.BufferGeometry;geo.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(b.normal,3));geo.setAttribute('color',new T.Float32BufferAttribute(b.colors,3));geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));if(b.softwareColor.length)geo.setAttribute('softwareColor',new T.Float32BufferAttribute(b.softwareColor,3));geo.computeBoundingBox();geo.computeBoundingSphere();const o=new T.Mesh(geo,mats[i]);o.name=i===3?'Gocheok roof · Sentinel 2B':'Neighbourhood roofs · modeled surface '+i;o.userData={v36RoofLayer:true,kind:i===3?'registered-10m-satellite':'estimated-material'};base.add(o);});
 const counts={applied:total>0,mappedRoofCount:matched.size,roofTriangles:total,domePhotoFaces:photoFaces,source,photoDate:'2026-10-08',sourcePixelSizeM:10,clearInteriorPhotoCells:D.photo.geolocatedCells,protectedSchoolGround:true,satelliteColourOnly:D.roof.filter((r,id)=>r[4]&&matched.has(id)).length};
 if(log){counts.sourceBatches=batches;counts.missing=D.roof.filter((r,id)=>!matched.has(id)).map(r=>r[0]);}base.userData.v36Roofs=counts;return counts;
}
