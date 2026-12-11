/** Non-photographic walls, only on geometrically registered external neighbours.
 *  Reassigns existing triangles in place via their unchanged 3D corner coordinates.
 *  Call AFTER roof and street photo placement. Does not create floors, glazing or collision. */
import {Float32BufferAttribute,BufferAttribute,BufferGeometry,DoubleSide,Group,Matrix4,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {buildings,infill,drum} from './context-wall-layout.mjs';
import RoofRegistration from './roof-layout.mjs';
import {makeFacadeTile,facadeStyles} from './context-facade-tiles.mjs';

import {wallAspect} from './wall-aspects-v38.mjs';
import {appendNativeWallSurfaces} from './native-wall-surface-v38.mjs';
import {finishPhotoMargins} from './panel-margins-v38.mjs';
function chooseStyle(e){
 if(e.style===6)return 6;
 const shape=Math.max(0,Math.min(4,e.style===5?2:e.style));
 if(e.row.finish===undefined){
   // The base shape bucket primarily encodes footprint/estimated height, NOT an
   // observed wall finish. Keep one finish per property, with real variation
   // across a block; use the verified nearby panel palette where available.
   const known={'407459:0.0':1,'203187:0.0':3,'507974:0.0':2,'7bc5c569-5fc5-417d-ba28-2b31ad93da25':2};
   let h=2166136261;for(const a of e.row.id)h=Math.imul(h^a.charCodeAt(0),16777619);
   const family=[[0,1,2,0,3,1,0,2],[1,0,1,3,0,2,1,2],[2,0,2,4,3,2,0,1],[3,2,0,3,1,4,3,2],[4,2,4,3,2,4,0,4]];
   e.row.finish=known[e.row.id]??(e.row.source==='map'?family[shape][(h>>>0)%8]:shape);
 }
 const f=e.row.finish;
 return e.w<1.45?17+f:e.aspect===0?f:e.aspect===1?7+f:e.aspect===3?17+f:12+f;
}
const EPS=.022,BIN=.16,WALL_BATCHES=['180_168_156','180_168_156','168_168_156','192_180_168','180_180_180'];
const INFILL_BATCH='168_156_144', DRUM_BATCH='156_156_156';
const SHAPE_1=7,SHAPE_2=14;
const rawKey=o=>o.name?.match(/^exterior[ _](\d+_\d+_\d+)@1$/)?.[1]||'';
const close=(x,y,z,p)=>Math.abs(x-p[0])<=EPS&&Math.abs(y-p[1])<=EPS&&Math.abs(z-p[2])<=EPS;
const acceptable=new Set([...WALL_BATCHES,INFILL_BATCH,DRUM_BATCH]);
const asKey=(a,b,c)=>(a+9000)*134217728+(c+9000)*8192+b+2048;
const code=o=>Math.floor(o/BIN);
const crosses=(r,x,z)=>{let on=false;for(let i=0,j=r.length-1;i<r.length;j=i++){
 const [x1,z1]=r[i],[x2,z2]=r[j];
 if((z1>z)!==(z2>z)&&x<(x2-x1)*(z-z1)/(z2-z1)+x1)on=!on;
 }return on;};
const school=(RoofRegistration.school||[]).map(r=>({
 rings:r, minX:Math.min(...r[0].map(p=>p[0])),maxX:Math.max(...r[0].map(p=>p[0])),
 minZ:Math.min(...r[0].map(p=>p[1])),maxZ:Math.max(...r[0].map(p=>p[1]))}));
function protectedPoint(x,z){x*=100;z*=100;return school.some(({rings,minX,maxX,minZ,maxZ})=>
 x>minX&&x<maxX&&z>minZ&&z<maxZ&&crosses(rings[0],x,z)&&!rings.slice(1).some(r=>crosses(r,x,z)));}
function finitePlan(rows,protect){
 const list=[], grid=new Map(), perBuilding=[];
 function add(id,source){const r={id,source,expectedEdges:0,fallbackEdges:0,existingSurfaceEdges:0,protectedEdges:0,unresolvedEdges:0};perBuilding.push(r);return r;}
 function edge(row,k,style,ax,az,bx,bz,y0a,y1a,y0b,y1b,aspect=2){
   const dx=bx-ax,dz=bz-az,width=Math.hypot(dx,dz);
   const e={row,k,style,aspect,w:width,poly:[[ax,y0a,az],[ax,y1a,az],[bx,y0b,bz],[bx,y1b,bz]],records:[],existing:false,risk:false};row.expectedEdges++;list.push(e);
   // Check slightly inside the span; touching the edge of an exterior map outline isn't crossing it.
   const inSchool=Array.from({length:7},(_,i)=>(i+1)/8).some(u=>protectedPoint(ax+dx*u,az+dz*u));
   if(inSchool||protect?.some(p=>p===row.id)){e.risk=true;row.protectedEdges++;return;}
   for(let i=0;i<4;i++){
    const [x,y,z]=e.poly[i];
    for(let a=code(x-EPS);a<=code(x+EPS);a++)for(let b=code(y-EPS);b<=code(y+EPS);b++)for(let c=code(z-EPS);c<=code(z+EPS);c++){
     const f=asKey(a,b,c), hit=grid.get(f);if(hit)hit.push([e,i]);else grid.set(f,[[e,i]]);
    }
   }
 }
 for(const [ri,[id,lo,hi,style,parts]] of rows.entries()){let side=0;
   const row=add(id,'map');
   for(let j=0;j<parts.length;j++){
    const r=parts[j], hole=j>0;
    let area=0; for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];area+=a[0]*b[1]-a[1]*b[0];}
    for(let i=0;i<r.length;i++){
     let a=r[i],b=r[(i+1)%r.length];if((area<0)!==hole)[a,b]=[b,a];
     edge(row,WALL_BATCHES[style],style,a[0]/100,a[1]/100,b[0]/100,b[1]/100,lo/1e3,hi/1e3,lo/1e3,hi/1e3,Number(wallAspect[ri][side++]));
    }
   }
 }
 for(const [name,y0,y1,r,custom] of infill){
   const row=add(name,'infill');let area=0;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];area+=a[0]*b[1]-a[1]*b[0];}
   for(let [a,b] of custom){if(area<0)[a,b]=[b,a];edge(row,INFILL_BATCH,name.startsWith('medical')?3:5,r[a][0]/100,r[a][1]/100,r[b][0]/100,r[b][1]/100,y0/1e3,y1/1e3,y0/1e3,y1/1e3);}
 }
 {
  const row=add('gocheok-dome-lower-shell','infill');
  const area=drum.reduce((s,a,i)=>{let b=drum[(i+1)%drum.length];return s+a[0]*b[2]-a[2]*b[0];},0);
  for(let i=0;i<drum.length;i++){let a=drum[i],b=drum[(i+1)%drum.length];if(area<0)[a,b]=[b,a];edge(row,DRUM_BATCH,6,a[0]/100,a[2]/100,b[0]/100,b[2]/100,-2.8,a[1]/1e3,-2.8,b[1]/1e3);}
 }
 return {list,grid,perBuilding};
}
function indicesOf(e,X,a,b,c){
 let bits=0,p0=-1,p1=-1,p2=-1;
 for(let i=0;i<4;i++){
  const q=e.poly[i];
  if(close(X[a],X[a+1],X[a+2],q)){p0=i;bits|=1<<i;}
  if(close(X[b],X[b+1],X[b+2],q)){p1=i;bits|=1<<i;}
  if(close(X[c],X[c+1],X[c+2],q)){p2=i;bits|=1<<i;}
 }
 if((bits!==SHAPE_1&&bits!==SHAPE_2)||p0<0||p1<0||p2<0)return null;
 // Original helper emits a same-direction pair. To avoid colouring a neighbouring wall,
 // do not reassign a reversed winding even if two parcel sides share a survey boundary.
 if(bits===SHAPE_1&& !((p0===0&&p1===1)||(p0===1&&p1===2)||(p0===2&&p1===0)))return null;
 if(bits===SHAPE_2&& !((p0===1&&p1===3)||(p0===3&&p1===2)||(p0===2&&p1===1)))return null;
 return [bits,p0,p1,p2];
}

export function applyFallbackContextWalls(model,{anisotropy=1,detail=false,protectedFootprints=[]}={}){
 const ex=model.getObjectByName('DMU_EXTERIOR');
 if(!ex)return{applied:false,reason:'Registered exterior unavailable'};
 if(ex.userData.dmuContextWallFallback)return ex.userData.dmuContextWallFallback;
 ex.updateWorldMatrix(true,true);
 const {list,grid,perBuilding}=finitePlan(buildings,protectedFootprints), v=new Vector3(), inv=new Matrix4().copy(ex.matrixWorld).invert(), t=new Matrix4();
 const references=new Map(perBuilding.map(r=>[r.id,[]]));for(const e of list)references.get(e.row.id).push(e);
 const geometryOwners=new Map(),meshes=[];
 ex.traverse(o=>{
  if(!o.isMesh||!o.geometry?.attributes.position)return;
  const g=o.geometry;
  geometryOwners.set(g,(geometryOwners.get(g)||0)+1);
  const k=rawKey(o);
  if(!o.isInstancedMesh&&acceptable.has(k)&&g.index&&!Array.isArray(o.material)&&!o.material?.transparent&&!o.material?.map){meshes.push({o,k,coords:null});return;}
  // Do not paint over a street image (or an authored facade derived from one).
  // Existing street meshes retain a public footprint ID. Check the wall plane rather
  // than assuming a photo from one side applies to the whole building.
  const id=o.userData.publicFootprint;if(!id||!references.has(id))return;
  const p=g.attributes.position;t.multiplyMatrices(inv,o.matrixWorld);let v0=null,v1=null;
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(t);
   if(!v0)v0=v.clone();else if(v0.x!==v.x||v0.z!==v.z){
    if(!v1||v0.distanceToSquared(v)<v0.distanceToSquared(v1))v1=v.clone();
   }
  }
  if(!v0||!v1)return;
  const {x,z}=v0,dx=v1.x-x,dz=v1.z-z,len=Math.hypot(dx,dz);
  if(len<.005)return;
  for(const e of references.get(id)){if(e.risk)continue;
   const a=e.poly[0],b=e.poly[2],d0=Math.abs((a[0]-x)*dz-(a[2]-z)*dx)/len,d1=Math.abs((b[0]-x)*dz-(b[2]-z)*dx)/len;
   const s0=((x-a[0])*(b[0]-a[0])+(z-a[2])*(b[2]-a[2]))/(e.w*e.w);
   const s1=s0+((v1.x-x)*(b[0]-a[0])+(v1.z-z)*(b[2]-a[2]))/(e.w*e.w);
   if(d0<=EPS&&d1<=EPS&&Math.min(s0,s1)>=-EPS/e.w&&Math.max(s0,s1)<=1+EPS/e.w){e.existing=true;}
  }
 });
 for(const m of meshes){
   const {o,k}=m,g=o.geometry,p=g.attributes.position,I=g.index.array;
   t.multiplyMatrices(inv,o.matrixWorld);const xyz=new Float32Array(p.count*3),hits=new Array(p.count);
   let any=false;
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(t);
    const l=grid.get(asKey(code(v.x),code(v.y),code(v.z)));if(!l)continue;
    const a=l.filter(([e,i])=>!e.existing&&e.k===k&&close(v.x,v.y,v.z,e.poly[i]));if(!a.length)continue;
    any=true;hits[i]=a;v.toArray(xyz,3*i);
   }
   if(!any)continue;m.coords=xyz;
   for(let i=0;i<I.length;i+=3){
    const a=I[i],b=I[i+1],c=I[i+2];if(a===b||b===c||a===c||!hits[a]||!hits[b]||!hits[c])continue;
    const ea=hits[a];let matched=null;
    for(const [e] of ea){
     const tag=indicesOf(e,xyz,a*3,b*3,c*3);if(!tag)continue;
     if(matched&&matched[0]!==e){matched=null;break;}
     matched=[e,tag];
    }
    if(matched){const [e,tag]=matched;e.records.push({mesh:m,offset:i,indices:[a,b,c],tag});}
   }
 }
 const bins=Array.from({length:facadeStyles},()=>({positions:[],normals:[],uv:[],triangles:0})), updates = new Map(), replaced=[], unresolved=[];
 let nativeWalls=0,mappedWallTriangles=0,mappedEdges=0,photoPreservedEdges=0,baseBatchReplacements=0;
 for(const e of list){
   const {row,records:r,w,poly}=e;if(e.risk)continue;
   if(e.existing){row.existingSurfaceEdges++;photoPreservedEdges++;continue;}
   if(r.length!==2||r[0].tag[0]===r[1].tag[0]){row.unresolvedEdges++;unresolved.push({id:row.id,faces:r.length,k:e.k,from:e.poly[0],to:e.poly[2]});continue;}
   if(r.some(({mesh,offset})=>updates.get(mesh)?.has(offset))){row.unresolvedEdges++;unresolved.push({id:row.id,faces:r.length,reason:'duplicate triangle reference',from:e.poly[0],to:e.poly[2]});continue;}
   const height=(poly[1][1]-poly[0][1]+poly[3][1]-poly[2][1])*.5;
   const kind=chooseStyle(e);
   const rows=Math.max(1,Math.round(height/(e.style===2||e.style===4?3.32:2.95)));
   const step=kind===6?5.75:e.aspect===3?2.25:e.style===4?3.50:e.style===2?3.36:3.0;
   const cols=kind===6||e.aspect===3?w/step:Math.max(1,Math.round(w/step));
   const tile=bins[kind];
   for(const {mesh,offset,indices,tag} of r){
    const X=mesh.coords;
    const a=indices[0]*3,b=indices[1]*3,c=indices[2]*3;
    const dx=X[b]-X[a],dy=X[b+1]-X[a+1],dz=X[b+2]-X[a+2],
     rx=X[c]-X[a],ry=X[c+1]-X[a+1],rz=X[c+2]-X[a+2];
    const nx=dy*rz-dz*ry,ny=dz*rx-dx*rz,nz=dx*ry-dy*rx,n=Math.hypot(nx,ny,nz)||1;
    const source=updates.get(mesh)||new Set();source.add(offset);updates.set(mesh,source);
    for(let j=0;j<3;j++){
     const p=indices[j]*3,corner=tag[j+1];
     tile.positions.push(X[p],X[p+1],X[p+2]);tile.normals.push(nx/n,ny/n,nz/n);
     const units=kind===6?1:.5;tile.uv.push(corner<2?0:cols*units,(corner&1)===0?0:kind===6?(poly[corner][1]+2.8)/5:rows*units);
    }
    tile.triangles++;
    if(detail)replaced.push({o:mesh.o.name,offset,kind,id:row.id,points:indices.map(x=>Array.from(X.subarray(x*3,x*3+3)))});
   }
   row.fallbackEdges++;
   if(row.source==='map'){mappedWallTriangles+=2;mappedEdges++;}else nativeWalls++;
 }
 for(const [mesh,offsets] of updates){
  const g=mesh.o.geometry,idx=g.index.array.slice();
  for(const i of offsets)idx[i+1]=idx[i+2]=idx[i];
  // No duplicate overlays and no offsets even on large surfaces. Original
  // indices are replaced only at certified corners; nearby campus fills are untouched.
  const out=geometryOwners.get(g)>1?g.clone():g;
  out.setIndex(new BufferAttribute(idx,1));if(out!==g)mesh.o.geometry=out;baseBatchReplacements++;
 }

 const margins=finishPhotoMargins(ex,references,bins,chooseStyle);
 const nativeV38=appendNativeWallSurfaces(ex,bins,geometryOwners,detail);
 const aspects=[0,0,0,0,0];for(const e of list)if(e.row.source==='map')aspects[e.aspect]++;
 const tree=new Group();tree.name='교외 확인되지 않은 입면 · 재질 추정';tree.userData.dmuExternalOnly=true;tree.userData.dmuContextWallsInferred=true;
 let totalTriangles=0,textureBytes=0,vertexBytes=0;
 for(let i=0;i<bins.length;i++){
  const {positions,normals,uv,triangles}=bins[i];if(!triangles)continue;
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(positions,3));g.setAttribute('normal',new Float32BufferAttribute(normals,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.computeBoundingBox();g.computeBoundingSphere();const map=makeFacadeTile(i,anisotropy);
  const mat=new MeshStandardMaterial({color:0xffffff,map,roughness:.92,metalness:0,side:DoubleSide});
  const m=new Mesh(g,mat);m.name='교외 소재 추정 '+i;m.userData.dmuContextWallsInferred=true;tree.add(m);totalTriangles+=triangles;
  textureBytes+=map.mipmaps.reduce((a,l)=>a+l.data.length,0);vertexBytes+=positions.length*4+normals.length*4+uv.length*4;
 }
 if(totalTriangles)ex.add(tree);
 const out={applied:totalTriangles>0,mappedBuildings:perBuilding.filter(r=>r.source==='map'&&(r.fallbackEdges||r.existingSurfaceEdges)).length,
  mappedEdges,mappedWallTriangles,photoPreservedEdges,nativeWalls,meshes:tree.children.length,textureBytes,vertexBytes,baseBatchReplacements,protectedSchool:true,
  nativeAssetsPreserved:true,nativeV38,photoMargins:margins,wallAspectCounts:aspects,wallTextureVersion:'v38-four-exposures',registeredBuildingCount:buildings.length,unresolvedCount:unresolved.length,coverage:'visual estimates, not building photographs',
  perBuilding};
 if(detail)Object.assign(out,{replaced,unresolved});ex.userData.dmuContextWallFallback=out;return out;
}
