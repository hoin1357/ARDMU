// A stationary pair of eyes sees the same static campus while a leaf moves.
// Cache its color *and* depth. Passing that depth to the normal renderer
// keeps the moving leaf hidden behind the real jamb, wall and furniture.
import {Scene,OrthographicCamera,Mesh,PlaneGeometry,ShaderMaterial,WebGLRenderTarget,DepthTexture,UnsignedIntType,AlwaysDepth,NoBlending,NearestFilter,SRGBColorSpace,Vector2,Matrix4} from 'three';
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
export function makeDoorDrawCache(renderer,small){
 const copyScene=new Scene(),copyCamera=new OrthographicCamera(-1,1,1,-1,0,1);
 const target=new WebGLRenderTarget(1,1,{minFilter:NearestFilter,magFilter:NearestFilter,depthBuffer:true,stencilBuffer:false});
 target.texture.colorSpace=SRGBColorSpace;target.depthTexture=new DepthTexture(1,1,UnsignedIntType);
 target.depthTexture.minFilter=target.depthTexture.magFilter=NearestFilter;
 const material=new ShaderMaterial({uniforms:{c:{value:target.texture},z:{value:target.depthTexture},...viewUniforms()},depthWrite:true,depthTest:true,depthFunc:AlwaysDepth,blending:NoBlending,
  vertexShader:'varying vec2 uvC; void main(){uvC=uv;gl_Position=vec4(position.xy,0.,1.);}',
  defines:small?{REDUCED_SAMPLES:1}:{},fragmentShader:shadeView});
 const quad=new Mesh(new PlaneGeometry(2,2),material);quad.frustumCulled=false;copyScene.add(quad);
 const size=new Vector2(),previous=new Matrix4();let valid=false;
 async function compile(scene,cam){
  // The campus is drawn into the offscreen target, not the display. A
  // different output color space would compile a second set on first draw.
  const prev=renderer.getRenderTarget();
  try{
   renderer.setRenderTarget(target);
   await renderer.compileAsync(scene,cam);
  }finally{renderer.setRenderTarget(prev);}
  // A cached view draws only moving parts directly to the screen.
  // Borrow their references for compilation without reparenting the pivots.
  const moving=new Scene();
  scene.traverse(o=>{if(o.isMesh&&o.layers.isEnabled(MOVING))moving.children.push(o);});
  await Promise.all([renderer.compileAsync(copyScene,copyCamera),renderer.compileAsync(moving,cam,scene)]);
 }
 function draw(scene,cam,vp,eligible,zone=''){
  renderer.getDrawingBufferSize(size);
  viewParams(material.uniforms,cam,size,zone);
  if(target.width!==size.x||target.height!==size.y){
   // Only multisample the scene target. The screen receives a resolved quad.
   target.samples=!small&&size.x*size.y<=2100000?Math.min(4,renderer.capabilities.maxSamples):0;
   target.setSize(size.x,size.y);valid=false;
  }
  const prev=renderer.getRenderTarget(),clear=renderer.autoClear,bg=scene.background,mask=cam.layers.mask;
  try{
   renderer.autoClear=true;
   if(!eligible||!valid||!previous.equals(vp)){
    if(eligible)cam.layers.set(STATIC);
    renderer.setRenderTarget(target);renderer.render(scene,cam);
    previous.copy(vp);valid=eligible;
   }
   renderer.setRenderTarget(prev);renderer.render(copyScene,copyCamera);
   if(!eligible)return false;
   renderer.autoClear=false;scene.background=null;cam.layers.set(MOVING);renderer.render(scene,cam);
  }finally{
   cam.layers.mask=mask;renderer.setRenderTarget(prev);renderer.autoClear=clear;scene.background=bg;
  }
  return true;
 }
 return {compile,draw,invalidate(){valid=false;},dispose(){target.dispose();quad.geometry.dispose();material.dispose();}};
}
