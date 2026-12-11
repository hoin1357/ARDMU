/**
 * ARDMU v35, a SINGLE preloadable world-space campus. Inputs: public-ready exports
 * (never raw reference photos); no reconstruction or geometry regeneration on merge.
 * Usage: node unify-campus.mjs --dist ./dist --config ./registration.json
 *   --native /path/to/authored/campus.glb [--exterior /path/to/foliage-fixed.bin]
 *   [--palette texture-colors.json] [--out campus.bin] [--report report.json]
 * --out is optional (dry-run); --list-only skips serializing bytes after full validation.
 * config: {floors:{[id]:{matrix:[16 numbers, column-major]}}, doors:[...]}.
 * meshoptimizer is needed only when carving actual thresholds in compressed faces.
 */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {gzipSync,gunzipSync} from 'node:zlib';
import {cutApertures,appendDoorPivots,doorCuts,omitSourceGeometry,extractFloorDoors,boundedTrimCuts,relocateSurveyFurniture} from './unified-thresholds.mjs';

export const FLOOR_IDS=['1h-1f','1h-4f','3h-1f','4h-1f','4h-6f','6h-1f','inside8f1','inside8f2','inside8f3','inside8f4','lib-1f','lib-4f'];
export const IDENT=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const a4=n=>Math.ceil(n/4)*4;
const own=(a,k)=>Object.prototype.hasOwnProperty.call(a,k);
export function parseGlb(b,label='GLB'){
 if(b[0]===31&&b[1]===139)b=gunzipSync(b);
 if(b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length||b.readUInt32LE(16)!==0x4e4f534a)throw Error(label+': invalid GLB header');
 const len=b.readUInt32LE(12), end=20+len;
 const j=JSON.parse(b.subarray(20,end));
 if(b.readUInt32LE(end+4)!==0x004e4942||end+8+b.readUInt32LE(end)!==b.length)throw Error(label+': invalid or external BIN');
 if(!j.buffers?.length||j.buffers.some(x=>x.uri)||b.length-end-8<j.buffers[0].byteLength)throw Error(label+': missing embedded buffer');
 return {j,b:b.subarray(end+8,end+8+j.buffers[0].byteLength),label};
}
function emptyAsset(){
 return {asset:{version:'2.0',generator:'ARDMU world registration and one-model builder'},
  scene:0,scenes:[{name:'Dongyang Mirae University',nodes:[0]}],nodes:[{name:'DMU_CAMPUS',children:[],extras:{dmuRole:'campus',revision:'single-world-v35'}}],
  buffers:[{byteLength:0}],bufferViews:[],accessors:[],materials:[],meshes:[],extensionsUsed:[],extensionsRequired:[]};
}
export function matrixOf(f,id){
 const v=f?.matrix;
 if(!Array.isArray(v)||v.length!==16||!v.every(Number.isFinite)||v[3]!==0||v[7]!==0||v[11]!==0||v[15]!==1)throw Error('Missing/invalid world registration: '+id);
 const d=v[0]*(v[5]*v[10]-v[6]*v[9])-v[4]*(v[1]*v[10]-v[2]*v[9])+v[8]*(v[1]*v[6]-v[2]*v[5]);
 if(Math.abs(d)<1e-9)throw Error('Singular world registration: '+id);
 return v;
}
const support=new Set(['EXT_meshopt_compression','KHR_mesh_quantization','KHR_materials_emissive_strength','KHR_materials_unlit']);
export function validate(j){
 if(j.scene!==0||j.scenes.length!==1)throw Error('One scene is required');
 const lookup=(a,i,w)=>{if(!Number.isInteger(i)||i<0||i>=a.length)throw Error('Bad '+w+' index: '+i);};
 for(const v of j.bufferViews){
  lookup(j.buffers,v.buffer,'buffer');const b=j.buffers[v.buffer]; if((v.byteOffset||0)+v.byteLength>b.byteLength)throw Error('View exceeds BIN');
  const e=v.extensions?.EXT_meshopt_compression;
  if(e){lookup(j.buffers,e.buffer,'meshopt.buffer');if((e.byteOffset||0)+e.byteLength>j.buffers[e.buffer].byteLength||e.byteStride*e.count!==v.byteLength)throw Error('Bad compressed range');}
 }
 for(const a of j.accessors){if(a.sparse||a.bufferView===undefined)throw Error('Unexpected sparse or external accessor');lookup(j.bufferViews,a.bufferView,'accessor.bufferView');}
 for(const m of j.meshes) for(const p of m.primitives){
  Object.values(p.attributes).forEach(i=>lookup(j.accessors,i,'attribute'));if(p.indices!==undefined)lookup(j.accessors,p.indices,'indices');if(p.material!==undefined)lookup(j.materials,p.material,'material');
 }
 const seen=new Set;function visit(i,active){lookup(j.nodes,i,'node');if(seen.has(i)||active.has(i))throw Error('Multi-parent/cyclic node '+i);const n=j.nodes[i];seen.add(i);const next=new Set(active);next.add(i);if(n.mesh!==undefined)lookup(j.meshes,n.mesh,'mesh');for(const c of n.children||[])visit(c,next);}
 for(const i of j.scenes[0].nodes)visit(i,new Set);
 if(seen.size!==j.nodes.length)throw Error((j.nodes.length-seen.size)+' orphaned nodes');
}
// All 13 signed-off models are texture-free flattened glTF2 scene geometry. Fail loudly if
// a future exporter adds a resource class that cannot be losslessly remapped here.
function mergePart(out,parts,state,src,wrap,registration,parentIndex=0){
 const {j,b,label}=src;
 for(const k of ['images','textures','samplers','skins','animations','cameras','extensions'])if(Object.keys(j[k]||{}).length)throw Error(label+': unsupported external/resource class '+k);
 for(const e of [...(j.extensionsUsed||[]),...(j.extensionsRequired||[])])if(!support.has(e))throw Error(label+': unsupported extension '+e);
 if((j.scene??0)!==0||j.scenes.length!==1||j.nodes.some(x=>x.skin!==undefined||x.camera!==undefined||x.extensions))throw Error(label+': unsupported scene graph');
 const base=state.off,view0=out.bufferViews.length,acc0=out.accessors.length,mat0=out.materials.length,mesh0=out.meshes.length,node0=out.nodes.length;
 parts.push([base,b]);state.off+=a4(b.length);
 const bm=[0];j.buffers.slice(1).forEach(buf=>{if(!buf.extensions?.EXT_meshopt_compression?.fallback||buf.uri)throw Error(label+': unresolved non-BIN buffer');bm.push(out.buffers.push(buf)-1);});
 for(const v of j.bufferViews){const e=v.extensions?.EXT_meshopt_compression;
  if(e){if(!Number.isInteger(bm[e.buffer]))throw Error('Unknown meshopt buffer');if(e.buffer===0)e.byteOffset=(e.byteOffset||0)+base;e.buffer=bm[e.buffer];}
  if(!Number.isInteger(bm[v.buffer]))throw Error('Unknown view buffer');if(v.buffer===0)v.byteOffset=(v.byteOffset||0)+base;v.buffer=bm[v.buffer];out.bufferViews.push(v);}
 for(const a of j.accessors){if(a.sparse||a.bufferView===undefined)throw Error(label+': sparse/accessor not supported');a.bufferView+=view0;out.accessors.push(a);}
 for(const m of j.materials||[])out.materials.push(m);
 for(const m of j.meshes){for(const p of m.primitives){if(p.targets||p.extensions)throw Error(label+': unsupported primitive form');
  for(const k of Object.keys(p.attributes))p.attributes[k]+=acc0;if(p.indices!==undefined)p.indices+=acc0;if(p.material!==undefined)p.material+=mat0;}
  out.meshes.push(m);}
 for(const n of j.nodes){if(n.mesh!==undefined)n.mesh+=mesh0;if(n.children)n.children=n.children.map(i=>i+node0);out.nodes.push(n);}
 for(const k of ['extensionsUsed','extensionsRequired'])for(const e of j[k]||[])if(!out[k].includes(e))out[k].push(e);
 const group={...wrap,children:j.scenes[0].nodes.map(i=>i+node0)};
 if(registration)group.matrix=registration;
 out.nodes[parentIndex].children.push(out.nodes.push(group)-1);
}
export function encodeGlb(j,parts){
 const js=Buffer.from(JSON.stringify(j)),hs=a4(js.length),bs=a4(j.buffers[0].byteLength),out=Buffer.alloc(28+hs+bs);
 out.writeUInt32LE(0x46546c67,0);out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(hs,12);out.writeUInt32LE(0x4e4f534a,16);
 js.copy(out,20);out.fill(32,20+js.length,20+hs);out.writeUInt32LE(bs,20+hs);out.writeUInt32LE(0x004e4942,24+hs);
 for(const [off,b] of parts)b.copy(out,28+hs+off);return out;
}
function checkedInput(path,id,config){
 const b=fs.readFileSync(path),pinned=config.sourceSHA256?.[id];
 if(pinned){const allowed=Array.isArray(pinned)?pinned:[pinned],sha=createHash('sha256').update(b).digest('hex');
  if(!allowed.includes(sha))throw Error('Source changed: re-register before using indexed geometry: '+id+' ('+sha+')');}
 return b;
}
export async function build({dist,exterior,native,palette,config,encode=true}){
 const ids=Object.keys(config.floors||{});if(ids.length!==FLOOR_IDS.length||FLOOR_IDS.some(id=>!own(config.floors,id)))throw Error('Require exactly the 12 modeled floors; do not manufacture 2/5/7 interiors');
 const doors=config.doors??[];const cuts=[...doorCuts(doors,config.staticCuts||[]),...boundedTrimCuts(config.boundedTrims)],floorDoors=[];
 const out=emptyAsset(),parts=[],state={off:0};const details={};
 for(const id of ['exterior',...FLOOR_IDS]){
  const m=id==='exterior'?IDENT:matrixOf(config.floors[id],id),src=parseGlb(checkedInput(id==='exterior'?(exterior??path.join(dist,'campus/campus.bin')):path.join(dist,'floors',id+'.bin'),id,config),id);
  const fixtures=relocateSurveyFurniture(src,m,config.floors[id]?.fixtureMoves);
  const moving=(id==='exterior'?null:extractFloorDoors(src,m,id,doors));
  if(moving)floorDoors.push(moving);
  const omit=new Set((config.floors[id]?.omitNodes)||[]);
  for(const d of doors)for(const l of d.leaves)if((l.sourceFloor||d.floor)===id)
   for(const idx of l.floorLeafNodes||[]){const name=src.j.nodes[idx]?.name;if(!name)throw Error('Unresolved floor leaf index '+id+'/'+idx);omit.add(name);}

  // Exterior packaging already included these exact 59 library patio meshes
  // from the interior export (dmu-library-terrace.mjs, unchanged v34 SHA). Keep
  // that patio rendered even when the mobile viewer culls the indoor group.
  if(id==='lib-1f')for(let i=21;i<=79;i++)omit.add('geometry_'+i);
  if(id==='inside8f1'&&doors.some(d=>d.id==='h8-street'))for(let i=6;i<=11;i++)omit.add('geometry_'+i);
  if(id==='inside8f4'&&doors.some(d=>d.id==='h8-field-entrance'))for(let i=0;i<=5;i++)omit.add('geometry_'+i);
  const omitted=omitSourceGeometry(src,omit);
  const relevant=cuts.filter(c=>c.assets.includes(id));
  const crop=relevant.length?await cutApertures(src,m,relevant):{affectedPrimitives:0,affectedTriangles:0,cutHit:{}};
  details[id]={...crop,fixtureMoves:fixtures,omittedDuplicateNodes:omitted,sourceNodes:src.j.nodes.length,sourceMeshes:src.j.meshes.length};
  const wrap=id==='exterior'?{name:'DMU_EXTERIOR',extras:{dmuRole:'exterior'}}:{name:'DMU_FLOOR_'+id,extras:{dmuRole:'floor',dmuFloor:id}};
  mergePart(out,parts,state,src,wrap,id==='exterior'?null:m);
 }
 if(doors.length){
  const parent=out.nodes.push({name:'DMU_DOORS',children:[],extras:{dmuRole:'doors'}})-1;out.nodes[0].children.push(parent);
  const outer=doors.map(d=>({...d,leaves:d.leaves.filter(l=>!l.interiorOnly&&!d.interiorOnly&&d.kind!=='internal'&&!(d.fromFloor&&d.fromFloor===d.floor))})).filter(d=>d.leaves.length);
  if(outer.length){const d=appendDoorPivots(outer,native?parseGlb(checkedInput(native,'native',config),'native'):null,JSON.parse(fs.readFileSync(palette||path.resolve(dist,'../src/campus-exterior/texture-colors.json'))));mergePart(out,parts,state,d,{name:'DMU_DOOR_SOURCE_EXTERIOR'},null,parent);}
  for(const d of floorDoors)mergePart(out,parts,state,d,{name:'DMU_DOOR_SOURCE_'+d.label},null,parent);
 }
 for(const k of ['extensionsUsed','extensionsRequired'])if(!out[k].length)delete out[k];
 out.buffers[0].byteLength=state.off; validate(out);
 const report={type:'single-world-glb',floorIds:FLOOR_IDS,doorIds:doors.map(d=>d.id),staticCutIds:(config.staticCuts||[]).map(s=>s.id),nodes:out.nodes.length,meshes:out.meshes.length,accessors:out.accessors.length,binaryBytes:state.off,parts:details};
 return {j:out, glb:encode?encodeGlb(out,parts):null,report};
}
function args(argv){const opts={};for(let i=0;i<argv.length;i++){const k=argv[i];if(k==='--list-only'){opts.listOnly=true;continue;}if(!['--dist','--config','--exterior','--native','--palette','--out','--report'].includes(k)||!argv[i+1])throw Error('Unknown option '+k);opts[k.slice(2)]=argv[++i];}if(!opts.dist||!opts.config)throw Error('Pass --dist DIR --config registration.json');return opts;}
async function main(){
 const a=args(process.argv.slice(2));if(a.listOnly&&a.out)throw Error('--list-only does not write a GLB');
 const config=JSON.parse(fs.readFileSync(a.config));const r=await build({...a,config,encode:!a.listOnly});
 if(r.glb){r.report.glbBytes=r.glb.length;if(a.out){
  const zipped=a.out.endsWith('.glb')?r.glb:gzipSync(r.glb,{level:6});const tmp=a.out+'.partial-'+process.pid;fs.writeFileSync(tmp,zipped,{flag:'wx'});fs.renameSync(tmp,a.out);r.report.outputBytes=zipped.length;}}
 if(a.report)fs.writeFileSync(a.report,JSON.stringify(r.report,null,2)+'\n');
 console.log(JSON.stringify(r.report));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main().catch(e=>{console.error(e);process.exitCode=1;});
