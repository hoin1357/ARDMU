// A stationary pair of eyes sees the same static campus while a leaf moves.
// Cache its color *and* depth. Passing that depth to the normal renderer
// keeps the moving leaf hidden behind the real jamb, wall and furniture.
import {Scene,OrthographicCamera,Mesh,PlaneGeometry,ShaderMaterial,WebGLRenderTarget,DepthTexture,UnsignedIntType,AlwaysDepth,NoBlending,NearestFilter,SRGBColorSpace,Vector2,Matrix4} from 'three';
import {shadeView,viewParams,viewUniforms} from './contact-light-v60.mjs';
const STATIC=0,MOVING=1;
export function prepareMovingLayers(scene,model,camera){
 camera.layers.enable(MOVING);
 scene.traverse(o=>{if(o.isLight)o.layers.enable(MOVING);});
 model.traverse(o=>{if(o.userData.dmuMovingDoor)o.traverse(c=>{if(c.isMesh)c.layers.set(MOVING);});});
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
 // Initialize shaders and both attachments under the initial loading overlay.
 renderer.compile(copyScene,copyCamera);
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
 return {draw,invalidate(){valid=false;},dispose(){target.dispose();quad.geometry.dispose();material.dispose();}};
}
