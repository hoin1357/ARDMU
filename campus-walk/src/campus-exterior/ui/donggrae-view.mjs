import {AnimationMixer,Box3,Group} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {walkStepSeconds} from './walk-audio.mjs';

// This is the same already-public character used in the original campus walk.
// Never give it a second walk state or collision map.
export function createDonggraeView(scene){
 const root=new Group();root.name='DonggraePlayerView';root.visible=false;scene.add(root);
 let loading=null,mixer=null,actions=null,pose=null,last=0;
 function load(){
  if(mixer)return Promise.resolve();
  if(!loading)loading=(async()=>{
   const gltf=await new GLTFLoader().loadAsync(new URL('./donggrae.glb?v=b1c9d8e',location.href).href);
   const asset=gltf.scene,box=new Box3().setFromObject(asset,true),height=box.max.y-box.min.y;
   if(!Number.isFinite(height)||height<=.1)throw Error('동그래 크기를 읽지 못했어.');
   const anims=new Map(gltf.animations.map(a=>[a.name.toLowerCase(),a]));
   if(!['idle','walk','jump'].every(k=>anims.has(k)))throw Error('동그래 애니메이션이 빠져 있어.');
   // Preserve the rig proportions. The local character origin is centered on the feet.
   const k=1.24/height;
   asset.scale.multiplyScalar(k);
   asset.position.sub(box.getCenter(root.position.clone()).multiplyScalar(k));
   asset.position.y+=(box.max.y+box.min.y)*.5*k-box.min.y*k;
   asset.traverse(o=>{if(o.isSkinnedMesh)o.frustumCulled=false;});
   root.add(asset);
   mixer=new AnimationMixer(asset);
   actions=Object.fromEntries([...anims].map(([name,clip])=>[name,mixer.clipAction(clip)]));
   actions.walk.setDuration(2*walkStepSeconds);
  })().catch(e=>{loading=null;throw e;});
  return loading;
 }
 function hide(){root.visible=false;last=0;}
 function show(p,angle,next,visible){
  if(!mixer||!visible){hide();return false;}
  root.visible=true;root.position.set(p.x,p.y,p.z);root.rotation.y=angle;
  const now=performance.now();
  if(next!==pose){
   if(pose)actions[pose].stop();
   const a=actions[next].reset().play();
   if(next==='jump'||next==='idle'){a.time=a.getClip().duration*(next==='jump'?.38:.18);a.paused=true;}
   pose=next;
  }
  // Travel animation updates with the movement loop. A stopped viewer does
  // not need to keep re-rendering the entire campus just to animate an idle.
  mixer.update(next==='walk'?Math.min(.1,last?(now-last)*.001:.016):0);
  root.updateMatrixWorld(true);last=now;return true;
 }
 return {load,hide,show};
}
