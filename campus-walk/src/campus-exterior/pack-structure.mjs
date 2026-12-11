import {surveyPoint,modeKey as h7LayoutKey} from './patches/dmu-v25-h7-survey-layout.mjs';
import {optimizedGLB} from './meshopt-review.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {fitLeafEnvelope} from './tree-foliage-fit.mjs';
import {roundCrown} from '../dmu-tree-round.mjs';
globalThis.ProgressEvent=class{constructor(type,data){Object.assign(this,data);this.type=type;}};
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.();}async readAsDataURL(blob){this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onloadend?.();}};
const [src,out,note,mode]=process.argv.slice(2);
if(!src||!out||!note)throw Error('usage: node pack.mjs input.glb out.bin report.json [trial]');
const raw=fs.readFileSync(src);
const size=raw.readUInt32LE(12), meta=JSON.parse(raw.subarray(20,20+size));
const sourceFile=name=>fileURLToPath(new URL(name,import.meta.url));
const colorData=JSON.parse(fs.readFileSync(sourceFile('./texture-colors.json')));
const vec = p=>p.toArray().map(x=>Math.round(x*1000)/1000);
const names={'HQ':'1호관','H2':'2호관','H3':'3호관','H4':'4호관','H5':'5호관','H6':'6호관','H7':'7호관','H8':'8호관','LIB':'도서관'};
const matNames=meta.materials.map(m=>m.name||'');
const materialIDs=meta.nodes.map(n=>n.mesh===undefined?[]:meta.meshes[n.mesh].primitives.map(p=>p.material));
const ex=meta.nodes.map(n=>n.extras||{});
meta.nodes.forEach((n,i)=>{n.extras={...n.extras,_sourceIndex:i,_sourceName:n.name||''}});
for(const m of meta.materials){
 const p=m.pbrMetallicRoughness||{}, tint=colorData[p.baseColorTexture?.index], f=p.baseColorFactor||[1,1,1,1];
 const rgb=f.slice(0,3).map((c,i)=>Math.max(.012,Math.min(.95,tint?tint[i]*c:c)));
 const glass=/유리|glass|투명|acrylic/i.test(m.name||'')&&m.alphaMode==='BLEND';
 m.pbrMetallicRoughness={baseColorFactor:[...rgb,glass?Math.max(.32,Math.min(.82,f[3])):1],metallicFactor:0,roughnessFactor:.92};
 m.alphaMode=glass?'BLEND':'OPAQUE';m.doubleSided=true;
 delete m.normalTexture;delete m.occlusionTexture;delete m.emissiveTexture;delete m.extensions;delete m.emissiveFactor;
}
for(const k of ['images','textures','samplers'])delete meta[k];
meta.extensionsUsed=['EXT_meshopt_compression'];meta.extensionsRequired=['EXT_meshopt_compression'];
const txt=Buffer.from(JSON.stringify(meta)), pad=(txt.length+3)&~3, bin=raw.subarray(20+size);
const glb=Buffer.allocUnsafe(20+pad+bin.length);
raw.copy(glb,0,0,20);
glb.writeUInt32LE(glb.length,8);glb.writeUInt32LE(pad,12);txt.copy(glb,20);glb.fill(32,20+txt.length,20+pad);bin.copy(glb,20+pad);
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
await MeshoptDecoder.ready;
const loaded=await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),''); const scene=loaded.scene;
scene.updateMatrixWorld(true);
const patch=mode==='trial'?null:await import('../dmu-exterior-patches.mjs');
let patched=null;
if(patch){patched=await patch.applyExteriorPatches(T,scene);scene.updateMatrixWorld(true);}
const structural={};
function planterRowAnchor(){
 let q=null;scene.traverse(o=>{if(o.userData._sourceIndex===4415)q=o;});
 return q?.getWorldPosition(new T.Vector3())??null;
}
const priorPlanterRow=planterRowAnchor();
if(mode!=='trial'){
 const dir=process.env.DMU_EXTERNAL_PATCHES||fileURLToPath(new URL('./patches/',import.meta.url));
 const versions={'h6':18,'h67-link':21,'h7':18,'h8':16,'h5':16,'context':18};
 for(const [name,revision] of Object.entries(versions)){
   const filename=path.join(dir,'dmu-v'+revision+'-'+name+'.mjs');
   if(!fs.existsSync(filename))throw Error('Missing integration module '+name+' v'+revision);
   const {apply}=await import(pathToFileURL(filename));
   if(typeof apply!=='function')throw Error('Invalid exterior patch '+filename);
   structural[name]=await apply(T,scene);
   scene.updateMatrixWorld(true);
 }
}

if(mode!=='trial'){
 const entry=process.env.DMU_LIBRARY_TERRACE_PATCH||fileURLToPath(new URL('./patches/dmu-library-terrace.mjs',import.meta.url));
 if(fs.existsSync(entry)){
   structural.libraryTerrace=await (await import(pathToFileURL(entry))).apply(T,scene);
   scene.updateMatrixWorld(true);
 }
}

const nextPlanterRow=planterRowAnchor();
const planterRowShift=priorPlanterRow&&nextPlanterRow?nextPlanterRow.sub(priorPlanterRow):new T.Vector3();
if(Math.abs(planterRowShift.y)>.05||Math.abs(planterRowShift.z)>.05||Math.abs(planterRowShift.x)>1.32)throw Error('Unexpected courtyard row movement');
if(mode!=='trial'){
 const newDir=process.env.DMU_REVIEW_V23_PATCHES||sourceFile('./patches');
 for(const name of ['ramp-surface','h7-rear','h7-side','h7-court','h7-shelter']){
   const file=path.join(newDir,'dmu-v23-'+name+'.mjs');
   if(!fs.existsSync(file)){if(process.env.DMU_REQUIRE_V23==='1')throw Error('Missing v23 module '+name);continue;}
   const patch=await import(pathToFileURL(file));
   const result=await patch.apply(T,scene);
   if(!result?.applied)throw Error('v23 '+name+': '+JSON.stringify(result));
   structural['v23-'+name]=result;
   scene.updateMatrixWorld(true);
 }
}
if(mode!=='trial'){
 const dir=process.env.DMU_REVIEW_V25_PATCHES||sourceFile('./patches');
 const config=process.env.DMU_V25_MANIFEST;
 const manifest=config?JSON.parse(fs.readFileSync(config,'utf8')):JSON.parse(fs.readFileSync(sourceFile('./v25-patches.json'),'utf8'));
 scene.userData.dmuEnableSideLaneV30=manifest.includes('h7-side-lane');
 for(const name of manifest){
   if(!/^[a-z0-9-]+$/.test(name))throw Error('Invalid v25 patch name');
   const file=path.join(dir,'dmu-v25-'+name+'.mjs');
   if(!fs.existsSync(file))throw Error('Missing v25 module '+name);
   const patch=await import(pathToFileURL(file));
   if(typeof patch.apply!=='function')throw Error('Invalid v25 module '+name);
   const result=await patch.apply(T,scene);
   if(!result?.applied)throw Error('v25 '+name+': '+JSON.stringify(result));
   structural['v25-'+name]=result;
   scene.updateMatrixWorld(true);
 }
}
if(process.env.DMU_CAMPUS_WALK_OUT){
 const {writeCampusWalk}=await import('./walk-export-v25.mjs');
 writeCampusWalk(T,scene,process.env.DMU_CAMPUS_WALK_INPUT,process.env.DMU_CAMPUS_WALK_OUT);
}
const accepted=new Map(), named=new Map();
const all=new Map(meta.nodes.map((n,i)=>[i,{n,geos:[]}]));
const interRE=/^(drawing_floor_mesh|drawing_floor_root|survey_interior)$/;
function visit(o,bld,ix=null,skip=false){
 let data=o.userData||{}, key=data.campus_id; bld=key||bld;
 if(Number.isInteger(data._sourceIndex))ix=data._sourceIndex;
 let role=data.component_role||'';
 const exteriorTransit=/차양|연결부|붙임|선큰/.test(data['부위']||'')&&data.survey_level==='insideLibParking';
 const forced=data.dmuExteriorPatch||data._keepExterior||data.exterior_review;
 skip=forced?false:skip||!!data.campus_plan_floor||!!data.campus_plan_root||!!data.campus_plan_photo||!!data.room_study||(interRE.test(role)&&!exteriorTransit);
 if(!o.visible)return;
 if(o.isMesh&&!skip&&o.geometry?.getAttribute('position')){
  named.set(o,bld);
  if(ix!==null){all.get(ix)?.geos.push(o);}
 }
 for(const c of o.children)visit(c,bld,ix,skip);
}
visit(scene,null);
const boxes=new Map();
const crownObjects=new T.Group();
const treeRecords=[];
function meshBounds(o){
 const g=o.geometry;g.computeBoundingBox();
 return g.boundingBox.clone().applyMatrix4(o.matrixWorld);
}
function worldBounds(objects){
 const b=new T.Box3();for(const o of objects)b.union(meshBounds(o));return b;
}
// Assign several transparent foliage branches around a single stem to the same
// crown. Single glTF mesh nodes with mixed bark use material-specific parts.
function roundBox(ix,list,seed=ix,coverage=null){
 let box=worldBounds(list);
 if(coverage){
   box=new T.Box3(new T.Vector3(...coverage.slice(0,3)),new T.Vector3(...coverage.slice(3)));
   if(ix===4415){
     box.translate(planterRowShift);
     if(scene.userData[h7LayoutKey]?.applied){
       const a=box.getCenter(new T.Vector3()),b=new T.Vector3(...surveyPoint(...a.toArray()));
       box.translate(b.sub(a));
     }
   }
 }
 if(box.isEmpty()||!box.min.toArray().every(Number.isFinite)||!box.max.toArray().every(Number.isFinite))return false;
 const extent=box.getSize(new T.Vector3());
 if(extent.x<.02||extent.z<.02)return false;
 if(extent.y<.07)box.expandByVector(new T.Vector3(0,.04,0));
 const treeHint=[ex[ix]?.tree_asset,ex[ix]?.campus_pine_id,meta.nodes[ix]?.name,...materialIDs[ix].map(i=>matNames[i])].join(' ');
 const style= (ix===5095?seed-ix!==2:/소나무|솔잎|바늘잎|scots.pine|evergreen/i.test(treeHint))?'pine':'broadleaf';
 const fit=fitLeafEnvelope(ix,[...box.min.toArray(),...box.max.toArray()],style,
   ix===4495?scene.userData[h7LayoutKey]?.treeFoot:null);
 box.min.fromArray(fit.bounds);box.max.fromArray(fit.bounds,3);
 const {positions,indices}=roundCrown(fit.bounds,seed,style);
 const c=new T.BufferGeometry();
 c.setAttribute('position',new T.BufferAttribute(positions,3));c.setIndex(new T.BufferAttribute(indices,1));c.computeVertexNormals();
 const shades=['#586c46','#657a52','#536844','#708156','#5b754e'];
 const original=list.find(o=>o.material?.color)?.material?.color;
 // Keep the original foliage's sampled colour including autumn trees.
 // The combined library row has five pines and one documented deciduous tree.
 const row=ix===5095?(seed-ix===2?'#6a7527':'#546232'):null;
 const sampled=original&&original.r+original.g+original.b>.045
   ? original.clone() : shades[Math.abs(seed)%shades.length];
 const m=new T.MeshStandardMaterial({color:row||sampled,roughness:.93,side:T.DoubleSide});
 const n=new T.Mesh(c,m);n.name='rounded-crown-'+ix+'-'+seed;
 n.userData={roundedCrown:true};crownObjects.add(n);
 const bld=named.get(list[0])||'LAND';named.set(n,bld);
 treeRecords.push({node:ix,bld,seed,style,scope:fit.scope,...(fit.scale?{foliageScale:fit.scale}:{}),box:[vec(box.min),vec(box.max)]});
 return true;
}
// Selected from registration tags, and leaf materials on confirmed vegetation
// meshes. Branches, trunks, bindings, soil and planter stone are never selected.
const manifestFiles=JSON.parse(fs.readFileSync(sourceFile('./special.json')));
const leafname=n=>/잎|잎결|수관|바늘잎|foliage|leaves/i.test(n)&&!/(껍질|줄기|나무테|가지뿐|흙|보행면|바닥|간판|유리|수피)/.test(n);
const treesKeep=new Set();
function primitiveNumber(o,k,geos,mats){
 const p=loaded.parser.associations.get(o)?.primitives;
 return Number.isInteger(p)?p:geos.length===mats.length?k:0;
}
function stripFaces(o,ranges,expected){
 const mesh=o.geometry, inds=mesh.index;
 const count=(inds?.count??mesh.attributes.position.count)/3;
 if(expected!==undefined&&expected!==count)throw Error('Face order does not match '+o.name+' '+count+' expected '+expected);
 const used=[];
 for(let t=0;t<count;t++)if(!ranges.some(([a,b])=>a<=t&&t<=b)){
   for(let k=0;k<3;k++)used.push(inds?inds.getX(t*3+k):t*3+k);
 }
 if(!used.length){treesKeep.add(o);return;}
 const g=mesh.clone();g.setIndex(used);o.geometry=g;
}
for(const [ix,{n,geos}] of all){
 if(!geos.length)continue;
 const e=ex[ix],nn=n.name||'', mats=materialIDs[ix].map(j=>matNames[j]||'');
 const rule=manifestFiles[ix]||null;
 if(rule?.preserveEnvelope){
  // The 7H hillside is already one continuous canopy, not leaf cards.
  // Retain that photographed terrain-following outline and use solid foliage colours.
  geos.forEach((o,k)=>{o.material=o.material.clone();o.material.color.set(k===0?'#53684a':'#46573e');});
  continue;
 }
 if(rule?.exclude||rule?.keep||rule?.preserve)continue;
 const recognized=e.component_role==='vegetation_detail'||e.component_role==='continuous_canopy'||!!e.campus_pine_id||
  [4479,4481,4660,5095,1576,1577,1578,1579].includes(ix);
 let targets=[];
 if(rule?.primitives)targets=geos.filter((o,k)=>rule.primitives.includes(primitiveNumber(o,k,geos,mats)));
 else if(e.tree_part==='leaves')targets=geos;
 else if(recognized){
  targets=geos.filter((o,k)=>{
   const exact=primitiveNumber(o,k,geos,mats);
   return leafname(mats[exact]||o.material.name||'');
  });
 }
 if(!targets.length)continue;
 if(rule?.selection==='trianglesOnly'){
   for(const o of targets)stripFaces(o,rule.triangleRangesInclusive||[],rule.sourceTriangleCount);
   rule.bounds?.forEach((b,i)=>roundBox(ix,targets,ix+i,b));
   continue;
 }
 if(rule?.removeOnly){targets.forEach(o=>treesKeep.add(o));continue;}
 const boxes=rule?.bounds;
 if(boxes?.length){
  if(boxes.map((b,i)=>roundBox(ix,targets,ix+i,b)).some(Boolean))targets.forEach(o=>treesKeep.add(o));
 }else if(roundBox(ix,targets,ix))targets.forEach(o=>treesKeep.add(o));
}
crownObjects.updateMatrixWorld(true);
for(const o of treesKeep)named.delete(o);
const bins=new Map();
const scratch=new T.Vector3(), col=new T.Color();
let before=0, kept=0, skippedMasked=0;
for(const [o,bld] of named){
 const attrs=o.geometry.attributes;
 if(!attrs.position||!attrs.position.count)continue;
 const geom=new T.BufferGeometry();
 const src=o.geometry;
 const n=src.index?.count??attrs.position.count;before+=n/3;
 if(n%3||attrs.position.count<3)continue;
 const sensor=o.material;
 if(Array.isArray(sensor)){console.warn('multimaterial node',o.name);continue;}
 const material=sensor;
 col.copy(material.color||new T.Color('#a6a29c'));
 // A small material palette prevents thousands of mobile draw calls.
 const hex=col.getHex(T.SRGBColorSpace);
 const q=x=>Math.max(12,Math.min(247,Math.round(x/12)*12));
 const rgb=[q(hex>>16),q((hex>>8)&255),q(hex&255)];
 const alpha=material.transparent?Math.round(material.opacity*10)/10:1;
 const groupName=bld||'LAND';
 const sideGlass=material.transparent&&/^옆출입문 유리 /.test(material.name||'');
 const frontGlass=material.transparent&&o.userData.reviewId==='h7MainEntranceV25'&&/^출입구 유리 /.test(material.name||'');
 const key=(sideGlass?'sideglass_':frontGlass?'frontglass_':o.userData.dmuV25BrickBatch?'v25brick_':'')+rgb.join('_')+'@'+alpha;
 let bucket=bins.get(key);if(!bucket)bins.set(key,bucket={rgb,alpha,geoms:[]});
 const position=new T.BufferAttribute(new Float32Array(attrs.position.count*3),3);
 for(let i=0;i<attrs.position.count;i++){
  scratch.fromBufferAttribute(attrs.position,i).applyMatrix4(o.matrixWorld);
  position.setXYZ(i,Math.round(scratch.x*250)/250,Math.round(scratch.y*250)/250,Math.round(scratch.z*250)/250);
 }
 geom.setAttribute('position',position);
 geom.setIndex(src.index?src.index.clone():Array.from({length:attrs.position.count},(_,i)=>i));
 if(o.matrixWorld.determinant()<0){
  const k=geom.index.array;for(let j=0;j<k.length;j+=3){const b=k[j+1];k[j+1]=k[j+2];k[j+2]=b;}
 }
 geom.computeBoundingBox();
 if(o.userData.roundedCrown)geom.computeVertexNormals();
 else if(attrs.normal){
  const mat=new T.Matrix3().getNormalMatrix(o.matrixWorld), nor=new T.BufferAttribute(new Float32Array(attrs.normal.count*3),3);
  for(let i=0;i<attrs.normal.count;i++){scratch.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(mat);nor.setXYZ(i,Math.round(scratch.x*128)/128,Math.round(scratch.y*128)/128,Math.round(scratch.z*128)/128);}
  geom.setAttribute('normal',nor);
 }else geom.computeVertexNormals();
 // glTF exporter requires unit normals.
 const A=geom.attributes.normal.array;
 for(let i=0;i<A.length;i+=3){const l=Math.hypot(A[i],A[i+1],A[i+2]);if(l>.02){A[i]/=l;A[i+1]/=l;A[i+2]/=l;}else A[i+1]=1;}
 if(names[groupName]&&!(o.userData.roundedCrown)){
  if(!boxes.has(groupName))boxes.set(groupName,new T.Box3());
  boxes.get(groupName).union(geom.boundingBox);
 }
 kept+=n/3;
 bucket.geoms.push(geom);
}
const exportScene=new T.Scene();exportScene.name='Dongyang Mirae · campus exterior';
for(const [key,bb] of bins){
 const rgb=bb.rgb.map(x=>x.toString(16).padStart(2,'0')).join('');
 const m=new T.MeshStandardMaterial({color:'#'+rgb,opacity:bb.alpha,transparent:bb.alpha<1,side:T.DoubleSide,depthWrite:bb.alpha>=1,roughness:.92});
 const g=mergeGeometries(bb.geoms);
 if(!g)throw Error('merge failed '+key);
 const o=new T.Mesh(g,m);o.name='exterior '+key;exportScene.add(o);
}
const bjson=Object.fromEntries([...boxes].map(([key,b])=>[key,{label:names[key],min:vec(b.min),max:vec(b.max)}]));
for(const key of Object.keys(names))if(!bjson[key])throw Error('Building absent '+key);
const binary=await new GLTFExporter().parseAsync(exportScene,{binary:true,onlyVisible:true});
const compact=optimizedGLB(binary);const payload=gzipSync(compact,{level:7});fs.writeFileSync(out,payload);
fs.writeFileSync('buildings.json',JSON.stringify(bjson));
fs.writeFileSync(note,JSON.stringify({patched,structural,canopyRecords:treeRecords,inputNodes:named.size,drawCalls:bins.size,triangles:kept,raw:binary.byteLength,gzip:payload.length},null,2));
console.log(JSON.stringify({patched,structural,crowns:treeRecords.length,buildings:Object.keys(bjson),drawCalls:bins.size,triangles:kept,raw:binary.byteLength,gzip:payload.length}));
