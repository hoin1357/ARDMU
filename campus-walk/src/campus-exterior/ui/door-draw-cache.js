// A stationary pair of eyes sees the same static campus while a leaf moves.
// Cache its color *and* depth. Passing that depth to the normal renderer
// keeps the moving leaf hidden behind the real jamb, wall and furniture.
import {Scene,OrthographicCamera,Mesh,PlaneGeometry,ShaderMaterial,WebGLRenderTarget,DepthTexture,UnsignedIntType,AlwaysDepth,NoBlending,NearestFilter,SRGBColorSpace,Vector2,Matrix4} from 'three';
const STATIC=0,MOVING=1;
export function prepareMovingLayers(scene,model,camera){
 camera.layers.enable(MOVING);
 scene.traverse(o=>{if(o.isLight)o.layers.enable(MOVING);});
 model.traverse(o=>{if(o.userData.dmuMovingDoor)o.traverse(c=>{if(c.isMesh)c.layers.set(MOVING);});});
}
export function makeDoorDrawCache(renderer){
 const copyScene=new Scene(),copyCamera=new OrthographicCamera(-1,1,1,-1,0,1);
 const target=new WebGLRenderTarget(1,1,{minFilter:NearestFilter,magFilter:NearestFilter,depthBuffer:true,stencilBuffer:false});
 target.texture.colorSpace=SRGBColorSpace;target.depthTexture=new DepthTexture(1,1,UnsignedIntType);
 target.depthTexture.minFilter=target.depthTexture.magFilter=NearestFilter;
 const material=new ShaderMaterial({uniforms:{c:{value:target.texture},z:{value:target.depthTexture}},depthWrite:true,depthTest:true,depthFunc:AlwaysDepth,blending:NoBlending,
  vertexShader:'varying vec2 uvC; void main(){uvC=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 uvC;uniform sampler2D c;uniform sampler2D z;void main(){gl_FragColor=texture2D(c,uvC);gl_FragDepth=texture2D(z,uvC).x;\n#include <colorspace_fragment>\n}'});
 const quad=new Mesh(new PlaneGeometry(2,2),material);quad.frustumCulled=false;copyScene.add(quad);
 const size=new Vector2(),previous=new Matrix4();let valid=false;
 // Initialize shaders and both attachments under the initial loading overlay.
 renderer.compile(copyScene,copyCamera);
 function draw(scene,cam,vp,eligible){
  if(!eligible){renderer.render(scene,cam);valid=false;return false;}
  renderer.getDrawingBufferSize(size);
  if(target.width!==size.x||target.height!==size.y){
   // The ordinary framebuffer already has MSAA. Match coverage in the cached
   // pass as well on moderate viewports, without a second huge MSAA surface.
   target.samples=size.x*size.y<=1350000?Math.min(2,renderer.capabilities.maxSamples):0;
   target.setSize(size.x,size.y);valid=false;
  }
  const prev=renderer.getRenderTarget(),clear=renderer.autoClear,bg=scene.background,mask=cam.layers.mask;
  try{
   renderer.autoClear=true;
   if(!valid||!previous.equals(vp)){
    cam.layers.set(STATIC);renderer.setRenderTarget(target);renderer.render(scene,cam);
    previous.copy(vp);valid=true;
   }
   renderer.setRenderTarget(prev);renderer.render(copyScene,copyCamera);
   renderer.autoClear=false;scene.background=null;cam.layers.set(MOVING);renderer.render(scene,cam);
  }finally{
   cam.layers.mask=mask;renderer.setRenderTarget(prev);renderer.autoClear=clear;scene.background=bg;
  }
  return true;
 }
 return {draw,dispose(){target.dispose();quad.geometry.dispose();material.dispose();}};
}
