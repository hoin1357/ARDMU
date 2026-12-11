import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const range=Array.from({length:59},(_,i)=>'geometry_'+(i+21));
const knownSHA='df19203aa0950c1a04070db19bdc8f53b58e55702e7ff386a8d298580986233c';
function digest(o,T) {
 const p=o.geometry.getAttribute('position'), q=new T.Vector3(), b=Buffer.alloc(12), hash=createHash('sha256');
 for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);q.toArray().forEach((a,k)=>b.writeInt32LE(Math.round(a*1e5),k*4));hash.update(b)}
 return hash.digest('hex');
}
export async function apply(T,scene) {
 const prior=scene.getObjectByName('D-Culture restored library terrace');
 if(prior)return {applied:true,duplicatePrevented:true};
 // This is the exact terrace subtree flattened in the published 1F file, not an exterior estimate.
 // 58 mesh signatures match the registered plan one-to-one; the 59th is its earlier variant of the white chairs.
 const filename=process.env.DMU_LIB_TERRACE_FLOOR||fileURLToPath(new URL('../../../dist/floors/lib-1f.bin',import.meta.url));
 const src=fs.readFileSync(filename);
 if(createHash('sha256').update(src).digest('hex')!==knownSHA)throw Error('Library terrace source revision changed; re-register the subtree before extraction.');
 const raw=gunzipSync(src), loaded=(await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')).scene;
 loaded.updateMatrixWorld(true);
 const bounded=new T.Box3(), extract=new T.Group(), sourceSignatures=[];
 extract.name='D-Culture restored library terrace';extract.userData={campus_id:'LIB',_keepExterior:true};
 let tris=0;
 for(const id of range){
   const source=loaded.getObjectByName(id);
   if(!source?.isMesh||Array.isArray(source.material)||!source.geometry.index)throw Error('Terrace missing '+id);
   const box=new T.Box3().setFromObject(source,true);bounded.union(box);
   const mesh=source.clone(false);
   source.matrixWorld.decompose(mesh.position,mesh.quaternion,mesh.scale);
   mesh.name='D-Culture '+id;
   mesh.userData={_keepExterior:true};
   // The packer batches flat materials. Carry the original dark sign ink into its flat batch.
   if(id==='geometry_24'){
     mesh.material=mesh.material.clone();mesh.material.color.set('#414745');mesh.material.vertexColors=false;
   }
   extract.add(mesh);
   tris+=source.geometry.index.count/3;
   sourceSignatures.push([id,digest(source,T)]);
 }
 if(bounded.min.x<14||bounded.max.x>44.2||bounded.min.z<1.23||bounded.max.z>8.75||bounded.min.y<.029||bounded.max.y>7.94)throw Error('Terrace exceeds its measured bounds');
 scene.add(extract);scene.updateMatrixWorld(true);
 for(const [id,hash] of sourceSignatures)if(digest(extract.getObjectByName('D-Culture '+id),T)!==hash)throw Error('Terrace moved during restoration '+id);
 return {applied:true,source:'Published library 1F D-Culture mesh group',recovered:range.length,triangles:tris,protectedExistingAncillaryTrees:true,bounds:[bounded.min.toArray(),bounded.max.toArray()]};
}
