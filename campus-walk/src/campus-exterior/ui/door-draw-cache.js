// A stationary pair of eyes sees the same static campus while a leaf moves.
// Cache its color *and* depth. Passing that depth to the normal renderer
// keeps the moving leaf hidden behind the real jamb, wall and furniture.
import {Scene,OrthographicCamera,Mesh,PlaneGeometry,ShaderMaterial,WebGLRenderTarget,DepthTexture,UnsignedIntType,AlwaysDepth,NoBlending,NearestFilter,LinearFilter,SRGBColorSpace,Vector2,Matrix4} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {shadeView,viewParams,viewUniforms} from './contact-light-v60.mjs';
const STATIC=0,MOVING=1;
// Hardware on a single hinge moves as one. Keep the pivot itself, glass,
// labels and any independently animated parts out of the batch.
function batchHardware(leaf){
 const parts=new Map();
 for(const o of leaf.children){
  if(!o.isMesh||!o.visible||o.children.length||o.isInstancedMesh||o.isSkinnedMesh||
     !o.material.isMeshStandardMaterial||o.material.transparent||o.renderOrder||
     o.userData.dmuMovingDoor||o.userData.dmuLettering||o.geometry.drawRange.count!==Infinity)continue;
  if(!parts.has(o.material))parts.set(o.material,[]);
  parts.get(o.material).push(o);
 }
 for(const [material,items] of parts){
  if(items.length<2)continue;
  const first=items[0],g=first.geometry,attrs=Object.keys(g.attributes).join();
  if(items.some(o=>!!o.geometry.index!==!!g.index||Object.keys(o.geometry.attributes).join()!==attrs||
      o.receiveShadow!==first.receiveShadow||o.castShadow!==first.castShadow||o.matrix.determinant()<0))continue;
  const geometry=mergeGeometries(items.map(o=>o.geometry.clone().applyMatrix4(o.matrix)));
  if(!geometry)continue;
  const mesh=new Mesh(geometry,material);
  mesh.name=first.name;mesh.receiveShadow=first.receiveShadow;mesh.castShadow=first.castShadow;
  leaf.remove(...items);leaf.add(mesh);
 }
}
export function prepareMovingLayers(scene,model,camera){
 camera.layers.enable(MOVING);
 scene.traverse(o=>{if(o.isLight)o.layers.enable(MOVING);});
 model.traverse(o=>{
  if(!o.userData.dmuMovingDoor)return;
  if(typeof o.userData.dmuMovingDoor==='string')batchHardware(o);
  o.traverse(c=>{if(c.isMesh)c.layers.set(MOVING);});
 });
}
function sceneBuffer(w,h,magFilter){
 const target=new WebGLRenderTarget(w,h,{minFilter:NearestFilter,magFilter,depthBuffer:true,stencilBuffer:false});
 target.texture.colorSpace=SRGBColorSpace;target.depthTexture=new DepthTexture(w,h,UnsignedIntType);
 target.depthTexture.minFilter=target.depthTexture.magFilter=NearestFilter;
 return target;
}
export function makeDoorDrawCache(renderer,small,schedule){
 const copyScene=new Scene(),copyCamera=new OrthographicCamera(-1,1,1,-1,0,1);
 const full=sceneBuffer(1,1,NearestFilter);
 let fast=null,slow=0,last=0,settle;
 const material=new ShaderMaterial({uniforms:{c:{value:full.texture},z:{value:full.depthTexture},...viewUniforms()},depthWrite:true,depthTest:true,depthFunc:AlwaysDepth,blending:NoBlending,
  vertexShader:'varying vec2 uvC; void main(){uvC=uv;gl_Position=vec4(position.xy,0.,1.);}',
  defines:small?{REDUCED_SAMPLES:1}:{},fragmentShader:shadeView});
 const quad=new Mesh(new PlaneGeometry(2,2),material);quad.frustumCulled=false;copyScene.add(quad);
 const size=new Vector2(),previous=new Matrix4();let valid=false;
 // compileAsync links the shaders but leaves textures and vertex buffers
 // untouched. Submit one tiny, wide view before the loading screen lifts.
 // Use a separate camera so the normal walk frustum cannot trim the uploads.
 function warm(scene,cam,world){
  const view=cam.clone(),prev=renderer.getRenderTarget();
  world.getCenter(view.position);
  const radius=world.min.distanceTo(world.max)*.5;
  view.position.y+=radius*2;
  view.rotation.set(-Math.PI/2,0,0);
  view.aspect=1;view.fov=70;view.far=radius*4;view.updateProjectionMatrix();
  renderer.setRenderTarget(full);
  try{renderer.render(scene,view);}
  finally{renderer.setRenderTarget(prev);}
 }
 async function compile(scene,cam,pause){
  // The campus is drawn into the offscreen target, not the display. A
  // different output color space would compile a second set on first draw.
  const prev=renderer.getRenderTarget();
  let linked;
  try{
   renderer.setRenderTarget(full);
   linked=renderer.compileAsync(scene,cam);
  }finally{renderer.setRenderTarget(prev);}
  // Upload the campus atlases in small batches while shader linking runs.
  // Leave render targets and images that are still downloading alone.
  const maps=new Set();
  scene.traverseVisible(o=>{
   const map=o.material?.map;
   if(map?.isTexture&&!map.isRenderTargetTexture&&map.image?.width)maps.add(map);
  });
  let last=performance.now();
  for(const map of maps){
   renderer.initTexture(map);
   if(performance.now()-last>24){await pause();last=performance.now();}
  }
  await linked;
  // A cached view draws only moving parts directly to the screen.
  // Borrow their references for compilation without reparenting the pivots.
  const moving=new Scene();
  scene.traverse(o=>{if(o.isMesh&&o.layers.isEnabled(MOVING))moving.children.push(o);});
  await Promise.all([renderer.compileAsync(copyScene,copyCamera),renderer.compileAsync(moving,cam,scene)]);
 }
 function draw(scene,cam,vp,eligible,zone=''){
  renderer.getDrawingBufferSize(size);
  const pixels=size.x*size.y;
  if(full.width!==size.x||full.height!==size.y){
   // Only multisample the scene target. The screen receives a resolved quad.
   full.samples=!small&&pixels<=2100000?Math.min(pixels>1200000?2:4,renderer.capabilities.maxSamples):0;
   full.setSize(size.x,size.y);valid=false;
   fast?.dispose();fast=null;slow=last=0;
  }
  // Ignore isolated stalls and idle time. After sustained slow frames,
  // reuse a smaller buffer until the camera stops, then restore full size.
  const now=performance.now(),dt=now-last,moved=!previous.equals(vp);
  last=now;
  if(!moved||dt>150)slow=0;
  else if(slow<14)slow=Math.max(0,slow+(dt>23?1:-1));
  let target=full;
  if(slow>=14&&pixels>480000){
   fast??=sceneBuffer(Math.max(1,Math.floor(size.x*.8)),Math.max(1,Math.floor(size.y*.8)),LinearFilter);
   target=fast;
   size.set(target.width,target.height);
   clearTimeout(settle);settle=setTimeout(schedule,160);
  }
  material.uniforms.c.value=target.texture;material.uniforms.z.value=target.depthTexture;
  viewParams(material.uniforms,cam,size,zone);
  const prev=renderer.getRenderTarget(),clear=renderer.autoClear,bg=scene.background,mask=cam.layers.mask;
  try{
   renderer.autoClear=true;
   if(!eligible||!valid||moved){
    if(eligible)cam.layers.set(STATIC);
    renderer.setRenderTarget(target);renderer.render(scene,cam);
    previous.copy(vp);valid=eligible&&target===full;
   }
   renderer.setRenderTarget(prev);renderer.render(copyScene,copyCamera);
   if(!eligible)return false;
   renderer.autoClear=false;scene.background=null;cam.layers.set(MOVING);renderer.render(scene,cam);
  }finally{
   cam.layers.mask=mask;renderer.setRenderTarget(prev);renderer.autoClear=clear;scene.background=bg;
  }
  return true;
 }
 return {compile,warm,draw,invalidate(){valid=false;},dispose(){clearTimeout(settle);fast?.dispose();full.dispose();quad.geometry.dispose();material.dispose();}};
}
