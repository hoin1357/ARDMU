import {BufferAttribute,BufferGeometry,Mesh,Vector3} from 'three';

// P29 (plaza, eye heading back toward Hall 1) and P28 (glass bridge).
// Only exterior sightlines use these crops of protruding fourth-floor plan shells.
// The accepted interior, door meshes/hinges, walk mesh and true exterior are unmodified.
const CUTS=[
 [60.78,91.36,13.48,16.61,-37.26,-36.958], // true street façade at z=-36.986, glazing farther out
 [60.78,62.54,13.48,16.61,-37.22,-29.56], // east return behind accessible ramp: cladding at x=62.488
 [73.10,75.88,16.59,18.30,-37.115,-36.958], // the upper stair landing also pierces the original cladding near x75
 [43.485,44.65,13.48,16.61,-27.935,-27.115], // left end of original overhead glass connector
];
const ids=['geometry_32_1','overhead_33','geometry_34_1','geometry_35_1','geometry_42_1','geometry_43_1','geometry_47_1'];
const SPEC={"geometry_42_1":["Plan wall",1376,140,[91.23,13.515,-37.19]],"geometry_43_1":["Plan baseboard",962,108,[61.03,13.516,-37.201]],"geometry_32_1":["Plan neutralFloor",16,8,[61.03,13.515,-29.7]],"overhead_33":["Plan ceiling",132,60,[61.03,16.565,-37.1]],"geometry_34_1":["Plan stone",46,0,[36.83,13.515,-19.7]],"geometry_35_1":["Plan tile",77,0,[43.63,13.515,-16.7]],"geometry_47_1":["Plan 879257",32,0,[61.09,13.515,-23.2]]};
const basis=[[1,0,0],[0,1,0],[0,0,1]],coord=(w,p,k)=>w[0]*p[0][k]+w[1]*p[1][k]+w[2]*p[2][k];
const area=p=>Math.abs(p.reduce((a,v,i)=>{const q=p[(i+1)%p.length];return a+v[0]*q[1]-v[1]*q[0];},0));
const between=(u,v,t)=>u.map((a,i)=>a+(v[i]-a)*t);
function split(poly,dist){
 let inner=[],outer=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=dist(a),db=dist(b);
  if(da>=0)inner.push(a);if(da<=0)outer.push(a);
  if((da>0&&db<0)||(da<0&&db>0)){const x=between(a,b,da/(da-db));inner.push(x);outer.push(x);}
 }
 return [inner,outer];
}
function subtract(poly,tri,vol){
 let p=poly;const out=[];
 for(let axis=0;axis<3;axis++){
  for(let side=0;side<2;side++){
   const lim=vol[2*axis+side],mul=side?-1:1,dist=w=>mul*(coord(w,tri,axis)-lim);
   const dd=p.map(dist);
   if(Math.min(...dd)>=-1e-8)continue;
   if(Math.max(...dd)<=1e-8){out.push(p);return out;}
   const [inside,outside]=split(p,dist);if(outside.length>=3&&area(outside)>1e-11)out.push(outside);
   if(inside.length<3||area(inside)<1e-11)return out;p=inside;
  }
 }
 return out;  // the final polygon lay inside all six planes.
}
export function trimVolumes(o,cuts){
 const g=o.geometry,a=g.attributes.position,n=(g.index?.count??a.count)/3,p=new Vector3(),pos=i=>p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).toArray(),ix=g.index?.array;
 const original=g.attributes,extra=[],idx=[];let affected=0,retainedNew=0;
 for(let f=0;f<n;f++){
  const corners=ix?[ix[3*f],ix[3*f+1],ix[3*f+2]]:[3*f,3*f+1,3*f+2],tri=corners.map(pos);
  let fragments=[basis];
  for(const b of cuts){
   if([0,1,2].some(k=>Math.max(...tri.map(pt=>pt[k]))<b[2*k]|| Math.min(...tri.map(pt=>pt[k]))>b[2*k+1]))continue;
   fragments=fragments.flatMap(poly=>subtract(poly,tri,b));if(!fragments.length)break;
  }
  if(fragments.reduce((v,f)=>v+area(f),0)>=1-1e-8){idx.push(...corners);continue;}
  affected++;
  for(const poly of fragments){
   const pp=poly.map(w=>{
    for(let i=0;i<3;i++)if(Math.abs(w[i]-1)<1e-9)return corners[i];
    const ix=a.count+extra.length;extra.push([corners,w]);return ix;
   });
   for(let k=1;k+1<pp.length;k++)if(area([poly[0],poly[k],poly[k+1]])>1e-10){idx.push(pp[0],pp[k],pp[k+1]);retainedNew++;}
  }
 }
 if(!affected)return {skip:true};
 const geometry=new BufferGeometry();
 for(const [key,attr] of Object.entries(original)){
  if(!extra.length){geometry.setAttribute(key,attr);continue;}
  const sz=attr.itemSize,aa=new Float32Array((a.count+extra.length)*sz);
  for(let i=0;i<a.count;i++)for(let c=0;c<sz;c++)aa[sz*i+c]=attr.getComponent(i,c);
  extra.forEach(([ci,w],k)=>{for(let c=0;c<sz;c++)aa[(a.count+k)*sz+c]=w.reduce((sum,v,j)=>sum+v*attr.getComponent(ci[j],c),0);});
  geometry.setAttribute(key,new BufferAttribute(aa,sz));
 }
 geometry.setIndex(idx);geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return {geometry,affected,retainedNew};
}
function variant(o,spec){
 const g=o.geometry,p=new Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(3*spec[2])).applyMatrix4(o.matrixWorld);
 if(o.material.name!==spec[0]||g.index.count!==spec[1]*3||p.toArray().some((v,i)=>Math.abs(v-spec[3][i])>.003))return null;
 const {geometry,affected,retainedNew}=trimVolumes(o,CUTS);
 if(!geometry)return {skip:true};
 const ext=new Mesh(geometry,o.material);ext.name='v42-hall1-plaza-outside-'+o.name;
 ext.matrixAutoUpdate=false;ext.matrix.copy(o.matrix);ext.castShadow=o.castShadow;ext.receiveShadow=o.receiveShadow;ext.renderOrder=o.renderOrder;ext.layers.mask=o.layers.mask;
 ext.userData.dmuViewVisibility=true;
 return {orig:o,ext,affected,retainedNew};
}
export function restoreHall1PlazaFacing(model){
 model.updateMatrixWorld(true);const floor=model.getObjectByName('DMU_FLOOR_1h-4f'),pairs=[],errors=[];
 if(floor)for(const id of ids){
  const o=floor.getObjectByName(id);
  if(!o?.isMesh||!o.geometry.index||o.geometry.groups.length>1||Array.isArray(o.material)||o.isSkinnedMesh){errors.push(id+': incompatible');continue;}
  const v=variant(o,SPEC[id]);if(!v)errors.push(id+': revision mismatch');else if(!v.skip)pairs.push(v);
 }else errors.push('missing 1h-4f');
 // Fail closed on unrecognised geometry.
 if(errors.length){for(const v of pairs)v.ext.geometry.dispose();pairs.length=0;}
 for(const {orig,ext} of pairs){orig.userData.dmuViewVisibility=true;orig.parent.add(ext);ext.updateMatrixWorld(true);}
 return {pairs,errors,affected:pairs.reduce((n,p)=>n+p.affected,0),
  reset(){for(const {orig,ext} of pairs)orig.visible=ext.visible=true;}, // software prepare / GPU warming only
  update(walk,zone){
   const inside=!!(walk&&['floor:1h-1f','floor:1h-4f','floor:lib-1f','floor:lib-4f'].includes(zone));
   for(const {orig,ext} of pairs){orig.visible=inside;ext.visible=!inside;}return !inside&&pairs.length>0;
  }};
}
