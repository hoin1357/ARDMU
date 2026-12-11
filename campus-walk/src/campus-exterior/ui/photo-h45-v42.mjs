// Owner's field-facing Hall 4 door and the photographed Hall 5 facades only.
// Three world coords, metres. Slopes and brick module are estimates, not a measured survey.
import {BufferAttribute,Float32BufferAttribute,BufferGeometry,Mesh,DataTexture,SRGBColorSpace,RGBAFormat,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter,DoubleSide,MeshStandardMaterial,Vector3} from 'three';
const EPS=.004, near=(a,b)=>Math.abs(a-b)<=EPS;
const sourceRamp=[...Array.from({length:12},(_,i)=>1534+i),...Array.from({length:12},(_,i)=>1568+i)];
const ramps=[[-69.4035,-66.6211,12.3612,12.5438],[-68.7149,-66.5649,12.5438,12.7125]],z0=-53.4153,z1=-48.7781;
const x0=-69.4035,x1=-67.05,x2=-66.5649,by=12.3612,y0=12.384,y1=12.7125;
const surfaces=[
 ['exterior_156_132_120@1',368,[-34.254,12.686,-98.652],[-19.390,15.782,-95.708],0], // PDLAB brick below blue mullions
 ['exterior_156_132_120@1',370,[-36.110,12.678,-93.332],[-35.646,14.422,-95.396],3.462], // continuous corner
 ['exterior_156_132_120@1',372,[-39.486,12.678,-94.100],[-36.110,14.422,-93.332],0],
 ['exterior_144_96_84@1',6,[-60.958,12.682,-99.110],[-35.974,24.938,-93.470],0]
];
const vec=new Vector3, close=(p,q)=>p.every((v,k)=>near(v,q[k]));
const read=(o,k)=>vec.fromBufferAttribute(o.geometry.attributes.position,o.geometry.index.getX(k)).applyMatrix4(o.matrixWorld).toArray();
function without(o,ids){const a=o.geometry, b=new BufferGeometry;for(const [k,v] of Object.entries(a.attributes))b.setAttribute(k,v);const idx=a.index.array.slice();for(const id of ids){idx[3*id+2]=idx[3*id+1]=idx[3*id];}b.setIndex(new BufferAttribute(idx,1));b.boundingBox=a.boundingBox?.clone()??null;b.boundingSphere=a.boundingSphere?.clone()??null;o.geometry=b;}
function mk(ext,points,uv,mat,label){
 const pos=[],inv=ext.matrixWorld.clone().invert();for(const p of points)pos.push(...vec.fromArray(p).applyMatrix4(inv).toArray());
 const g=new BufferGeometry;g.setAttribute('position',new Float32BufferAttribute(pos,3));if(uv)g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();const m=new Mesh(g,mat);m.name=label;ext.add(m);m.updateWorldMatrix(true,false);return m;}
function ramp(ext){
 const o=ext.getObjectByName('exterior_168_168_156@1');
 if(!o?.geometry?.index||sourceRamp.some((i,k)=>{const [xa,xb,ya,yb]=ramps[k<12?0:1];return [0,1,2].some(j=>{const [x,y,z]=read(o,3*i+j);return ![xa,xb].some(a=>near(a,x))||![ya,yb].some(a=>near(a,y))||![z0,z1].some(a=>near(a,z));});}))return false;
 const p=[],quad=(a,b,c,d)=>p.push(a,b,c,a,c,d);
 for(const [ax,bx,lo,hi] of [[x0,x1,y0,y1],[x1,x2,y1,y1]]){
   const al=[ax,lo,z0],ar=[ax,lo,z1],bl=[bx,hi,z0],br=[bx,hi,z1];quad(al,ar,br,bl);
   quad(al,bl,[bx,by,z0],[ax,by,z0]);quad(br,ar,[ax,by,z1],[bx,by,z1]);
 }quad([x0,by,z0],[x0,by,z1],[x0,y0,z1],[x0,y0,z0]);
 quad([x2,by,z1],[x2,by,z0],[x2,y1,z0],[x2,y1,z1]);quad([x0,by,z0],[x2,by,z0],[x2,by,z1],[x0,by,z1]);
 without(o,sourceRamp);mk(ext,p,null,o.material,'Hall 4 · field-side stone approach and landing');return true;
}
function brickTexture(){
 // Repeating handmade pattern; contains no photo pixels, signage, or private images.
 const size=256,pix=new Uint8Array(size*size*4),clamp=(s,a,b)=>Math.max(a,Math.min(b,s));
 const h=(a,b,c)=>{let v=(Math.imul(a+87,73856093)^Math.imul(b+33,19349663)^Math.imul(c+1,83492791))>>>0;v=Math.imul(v^(v>>>16),0x45d9f3b)>>>0;return((v^(v>>>16))>>>0)/4294967295;};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const yy=(y+.5)*12/size,row=Math.floor(yy),xx=(x+.5)*4/size+(row%2)*.5,col=Math.floor(xx)%4;
   const dy=Math.min(yy%1,1-yy%1),dx=Math.min(xx%1,1-xx%1),n=h(x,y,17),j=h(col,row,2)-.5,k=h(col,row,5)-.5;
   const blend=clamp(Math.min((dy-.049)*22,(dx-.017)*62),0,1),g=7*(n-.5);
   const brick=[116+28*j+9*k,82+23*j-3*k,65+20*j-4*k],mortar=[144,133,117],p=4*(y*size+x);
   for(let c=0;c<3;c++)pix[p+c]=Math.round(mortar[c]*(1-blend)+brick[c]*blend+g);pix[p+3]=255;
 }
 const mips=[];let a=pix,n=size;
 while(true){mips.push({n,mask:n-1,bytes:a});if(n===1)break;const m=n>>1,b=new Uint8Array(m*m*4);for(let y=0;y<m;y++)for(let x=0;x<m;x++)for(let c=0;c<4;c++){const i=(2*y*n+2*x)*4+c;b[(y*m+x)*4+c]=Math.round(.25*(a[i]+a[i+4]+a[i+n*4]+a[i+n*4+4]));}a=b;n=m;}
 const tex=new DataTexture(pix,size,size,RGBAFormat);tex.colorSpace=SRGBColorSpace;tex.minFilter=LinearMipmapLinearFilter;tex.magFilter=LinearFilter;tex.wrapS=tex.wrapT=RepeatWrapping;tex.mipmaps=mips.map(({n,bytes})=>({width:n,height:n,data:bytes}));tex.generateMipmaps=false;tex.userData.dmuContextMips=mips;tex.needsUpdate=true;return tex;
}
function masonry(ext){
 const pos=[],uv=[],remove=new Map();
 for(const [name,i,a,c,offset] of surfaces){
  const o=ext.getObjectByName(name);if(!o?.geometry?.index)return 0;const b=[c[0],a[1],c[2]],d=[a[0],c[1],a[2]], ordered=[a,b,c,a,c,d];
  const L=Math.hypot(c[0]-a[0],c[2]-a[2]),us=[0,L,L,0,L,0],vs=[0,0,c[1]-a[1],0,c[1]-a[1],c[1]-a[1]];
  for(let j=0;j<6;j++){const pt=read(o,i*3+j);if(!close(pt,ordered[j]))return 0;pos.push(pt);uv.push((us[j]+offset)/.84,vs[j]/.84);}
  if(!remove.has(o))remove.set(o,[]);remove.get(o).push(i,i+1);
 }
 const mat=new MeshStandardMaterial({map:brickTexture(),color:0xffffff,roughness:.91,metalness:0,side:DoubleSide});
 for(const [o,ids] of remove)without(o,ids);const mesh=mk(ext,pos,uv,mat,'Hall 5 · observed red-brown brick faces');
 mesh.userData.dmuCampusMasonryV42=true;return pos.length/3;
}
export function applyH45ExteriorPhotoV42(model){const ext=model.getObjectByName('DMU_EXTERIOR');if(!ext)return {ramp:false,brickFaces:0};if(ext.userData.h45PhotoV42)return ext.userData.h45PhotoV42;model.updateMatrixWorld(true);return ext.userData.h45PhotoV42={ramp:ramp(ext),brickFaces:masonry(ext)};}
export function applyH4RampWalkV42(data){
 const b=data?.base;if(!b||b.unit!==.01||b.h4EntranceSlopeV42)return data;
 const old=[[-6662,1254,-4878],[-6662,1254,-5342],[-6940,1254,-5342],[-6940,1254,-4878],[-6657,1271,-4878],[-6657,1271,-5342],[-6871,1271,-5342],[-6871,1271,-4878]];
 const f=[[6990,6991,6992],[6990,6992,6993],[6994,6995,6996],[6994,6996,6997]];
 if(old.some((v,j)=>String(b.v[6990+j])!==String(v))||f.some((v,j)=>String(b.f[2767+j])!==String(v)))return data;
 // Cells and sections stay stable. Replace the four named step solids with the
 // non-projecting stone base; all other collision entries retain their ordinals.
 const ss=b.solids.filter(s=>s[3]==='step'&&s[2]?.length===3&&s[2].every(([x,z])=>x>=-69.41&&x<=-66.55&&z>=-53.43&&z<=-48.77)&&
 ((near(s[0],12.37)&&near(s[1],12.54))||(near(s[0],12.54)&&near(s[1],12.71))));
 if(ss.length!==4)return data;
 const pts=[[-6705,1271,-4878],[-6705,1271,-5342],[-6940,1238,-5342],[-6940,1238,-4878],[-6657,1271,-4878],[-6657,1271,-5342],[-6705,1271,-5342],[-6705,1271,-4878]];
 pts.forEach((p,i)=>b.v[6990+i]=p);ss.forEach(s=>{s[0]=12.360;s[1]=12.378;});b.h4EntranceSlopeV42=true;return data;
}
