import {Vector3,BufferGeometry,Float32BufferAttribute,Mesh,MeshBasicMaterial,DataTexture,RGBAFormat,UnsignedByteType,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter,DoubleSide,SRGBColorSpace} from 'three';
import {alpha64} from './field-net-alpha-v40.mjs';
// Actual surveyed panels, source nodes 4291/4292. Original woven UV scale is retained.
// Bind by coordinates and exact triangles, not by all dark exterior faces or vertex IDs.
const PANELS=[
 [[-121.48367,-49.08938],[-86.65550,-40.92893],81.29867554],
 [[-77.80611,-79.21470],[-86.27434,-42.06635],86.59393311]
];
const low=12.455,high=17.32;
let levels=null;
export function netMips(){
 if(levels)return levels;
 let w=128,h=64,data=Uint8Array.from(atob(alpha64),c=>c.charCodeAt(0));levels=[{w,h,data}];
 while(w>1||h>1){const W=Math.max(1,w>>1),H=Math.max(1,h>>1),next=new Uint8Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const xx=x*2,yy=y*2,i=yy*w+xx,dx=w>1?1:0,dy=h>1?w:0;next[y*W+x]=(data[i]+data[i+dx]+data[i+dy]+data[i+dx+dy]+2)>>2;}
  w=W;h=H;data=next;levels.push({w,h,data});}
 return levels;
}
function texture(){const {w,h,data}=netMips()[0],px=new Uint8Array(w*h*4);for(let i=0;i<data.length;i++)px.set([48,49,45,data[i]],4*i);
 const t=new DataTexture(px,w,h,RGBAFormat,UnsignedByteType);t.wrapS=t.wrapT=RepeatWrapping;t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=SRGBColorSpace;t.needsUpdate=true;t.name='field_stop_cord · original alpha';return t;}
export function restoreHall6FieldNet(model){
 if(model.userData.dmuHall6FieldNet)return model.userData.dmuHall6FieldNet;
 model.updateMatrixWorld(true);
 const v=new Vector3(),wanted=[],sets=[],jobs=[],seen=new Map();
 for(let c=0;c<2;c++){
  const [a,b]=PANELS[c],key=[];
  for(const [p,y] of [[a,low],[b,low],[b,high],[a,high]]){key.push(wanted.length);wanted.push([p[0],y,p[1]]);}
  for(const ids of [[key[0],key[1],key[2]],[key[0],key[2],key[3]]])sets.push(ids.join(','));
 }
 model.traverse(o=>{if(!o.isMesh||o.name!=='exterior_48_48_48@1'||!o.geometry.index)return;
  let parent=o.parent,ok=false;while(parent){if(parent.name==='DMU_EXTERIOR'){ok=true;break;}parent=parent.parent;}if(!ok)return;
  const g=o.geometry,p=g.attributes.position,ix=g.index.array,match=new Int8Array(p.count);match.fill(-1);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.x< -122||v.x> -77||Math.abs(v.y-low)>.018&&Math.abs(v.y-high)>.018)continue;
   const k=wanted.findIndex(a=>Math.hypot(v.x-a[0],v.y-a[1],v.z-a[2])<.018);if(k>=0)match[i]=k;}
  const remove=new Set();for(let k=0;k<ix.length;k+=3){let a=match[ix[k]],b=match[ix[k+1]],c=match[ix[k+2]];if(a<0||b<0||c<0)continue;
   const key=[a,b,c].sort((i,j)=>i-j).join(',');if(sets.includes(key)){seen.set(key,(seen.get(key)||0)+1);remove.add(k);}}
  if(remove.size)jobs.push({o,g,ix,remove});});
 if(sets.some(k=>seen.get(k)!==1))return {applied:false,reason:'original four fence triangles not uniquely matched',matches:[...seen.values()].reduce((a,b)=>a+b,0)};
 const pos=[],uv=[],inds=[];for(let c=0;c<2;c++){pos.push(...wanted.slice(4*c,4*c+4).flat());const u=PANELS[c][2];uv.push(0,1,u,1,u,-21.11363602,0,-21.11363602);inds.push(...[0,1,2,0,2,3].map(i=>i+4*c));}
 const geom=new BufferGeometry();geom.setAttribute('position',new Float32BufferAttribute(pos,3));geom.setAttribute('uv',new Float32BufferAttribute(uv,2));geom.setIndex(inds);
 const mat=new MeshBasicMaterial({map:texture(),transparent:true,depthWrite:false,side:DoubleSide});mat.forceSinglePass=true;mat.name='field net · native alpha';
 const net=new Mesh(geom,mat);net.name='DMU_H6_SPORT_FIELD_WOVEN_NET';net.userData.dmuVerifiedFieldNet=true;
 for(const {o,g,ix,remove} of jobs){const kept=new ix.constructor(ix.length-remove.size*3);let j=0;for(let k=0;k<ix.length;k+=3)if(!remove.has(k)){kept[j++]=ix[k];kept[j++]=ix[k+1];kept[j++]=ix[k+2];}
  // Original attributes/material remain intact. The color batch has one material/no groups.
  const own=g.clone();own.index=g.index.clone();own.index.array=kept;own.index.count=kept.length;own.index.needsUpdate=true;o.geometry=own;}
 model.add(net);net.applyMatrix4(model.matrixWorld.clone().invert());net.updateMatrixWorld(true);
 return model.userData.dmuHall6FieldNet={applied:true,restoredPanels:2,replacedOpaqueTriangles:4,meanAlpha:netMips().at(-1).data[0]};
}
