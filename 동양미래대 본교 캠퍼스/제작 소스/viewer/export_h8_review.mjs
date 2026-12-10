// Export only review geometry in the existing campus coordinate frame.
// No source photo, campus textures, cameras, or base mesh are included.
import fs from 'node:fs';
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { addH8Crt } from './review_h8_crt.js';
import { addH8ReviewDetails } from './review_h8_details.js';
import { addH8LiftPhotoD } from './photo_h8_lift_d.js';

class NodeFileReader {
  async readAsArrayBuffer(blob){
    this.result=await blob.arrayBuffer();
    this.onloadend?.({target:this});
  }
}
globalThis.FileReader=NodeFileReader;
const [baseline,output]=process.argv.slice(2);
if(!baseline||!output)throw Error('node export_h8_review.mjs baseline-full.glb review-8h.glb');
const input=fs.readFileSync(baseline);
if(input.subarray(0,4).toString()!=='glTF'||input.readUInt32LE(4)!==2||
   input.readUInt32LE(8)!==input.length||input.readUInt32LE(16)!==0x4e4f534a){
  throw Error('Expected an uncompressed full campus GLB, not an LFS pointer');
}
const meta=JSON.parse(input.subarray(20,20+input.readUInt32LE(12)));
const plans=meta.nodes.filter(n=>n.extras?.survey_plan).map(n=>JSON.parse(n.extras.survey_plan));
const plan=plans.find(p=>p.id==='inside8f1');
if(!plan||!Array.isArray(plan.origin)||!Number.isFinite(plan.angle))throw Error('8호관 기준 레벨 누락');
const [x0,z0,y0]=plan.origin, c=Math.cos(plan.angle), s=Math.sin(plan.angle);
const nav={position:([u,v,h])=>({x:x0+c*u-s*v,y:y0+(plan.floorLevels?.find(r=>u>=r[0]&&v>=r[1]&&u<=r[2]&&v<=r[3])?.[4]??0),z:-z0-s*u-c*v})};
const model=new T.Scene(), group=new T.Group();group.name='8호관 · 추정 조형';
model.add(group);
const level={group,nav,plan};
addH8Crt(T,level);
addH8ReviewDetails(T,level);
addH8LiftPhotoD(T,level);
model.updateMatrixWorld(true);
const exporter=new GLTFExporter();
const buffer=await exporter.parseAsync(model,{binary:true,onlyVisible:false});
if(!(buffer instanceof ArrayBuffer))throw Error('No binary GLB');
const decoded=await new GLTFLoader().parseAsync(buffer,'');
let meshes=0;
decoded.scene.traverse(o=>{if(o.isMesh)meshes++});
const bounds=new T.Box3().setFromObject(decoded.scene,true);
if(!meshes||bounds.isEmpty())throw Error('Empty review GLB');
fs.writeFileSync(output,Buffer.from(buffer),{flag:'wx'});
console.log(JSON.stringify({meshes,min:bounds.min.toArray(),max:bounds.max.toArray()}));
