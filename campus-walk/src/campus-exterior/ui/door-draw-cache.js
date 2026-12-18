// A stationary pair of eyes sees the same static campus while a leaf moves.
// Cache its color *and* depth. Passing that depth to the normal renderer
// keeps the moving leaf hidden behind the real jamb, wall and furniture.
import {Scene,OrthographicCamera,Mesh,PlaneGeometry,ShaderMaterial,ShaderChunk,WebGLRenderTarget,DepthTexture,UnsignedIntType,FloatType,AlwaysDepth,NeverDepth,NoBlending,NearestFilter,LinearFilter,SRGBColorSpace,Vector2,Matrix4} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {renderLimit} from './zoom-quality.js';
import {shadeView,viewParams,viewUniforms} from './contact-light-v60.mjs';
import {isIOS} from './ios-compat.js';
const STATIC=0,MOVING=1;
// Three chooses log depth at renderer creation, but reversed depth per program.
// Only the latter can use hardware depth rejection before surface shading.
const nativeDepth=`#ifdef USE_REVERSED_DEPTH_BUFFER
 #undef USE_LOGARITHMIC_DEPTH_BUFFER
#endif
`;
ShaderChunk.logdepthbuf_pars_vertex=nativeDepth+ShaderChunk.logdepthbuf_pars_vertex;
ShaderChunk.logdepthbuf_pars_fragment=nativeDepth+ShaderChunk.logdepthbuf_pars_fragment;
function frontFirst(a,b){
 return a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||b.z-a.z||a.material.id-b.material.id||a.id-b.id;
}
function backFirst(a,b){
 return a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||a.z-b.z||a.id-b.id;
}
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
  if(!o.userData.dmuMovingDoor&&!o.userData.dmuMovingBall)return;
  if(typeof o.userData.dmuMovingDoor==='string')batchHardware(o);
  o.traverse(c=>{if(c.isMesh)c.layers.set(MOVING);});
 });
 // Game meshes are added later, including a few inside the campus model.
 const campus=new WeakSet();
 scene.traverse(o=>campus.add(o));
 return campus;
}
function sceneBuffer(w,h){
 const target=new WebGLRenderTarget(w,h,{minFilter:LinearFilter,magFilter:LinearFilter,depthBuffer:true,stencilBuffer:false});
 target.texture.colorSpace=SRGBColorSpace;target.depthTexture=new DepthTexture(w,h,UnsignedIntType);
 target.depthTexture.minFilter=target.depthTexture.magFilter=NearestFilter;
 return target;
}
export function makeDoorDrawCache(renderer,low,camera,worldScene,campus){
 // iOS WebKit has tight unified-memory limits and fragile MSAA+DepthTexture blits.
 // Render directly to the default framebuffer and let textures upload lazily.
 if(isIOS){
  const level=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const applyFilter=scene=>{
   scene.traverse(o=>{
    const map=o.material?.map;
    if(map?.isTexture&&!map.isRenderTargetTexture&&map.generateMipmaps&&map.anisotropy!==level){
     map.anisotropy=level;map.needsUpdate=true;
    }
   });
  };
  return {
   async compile(scene){applyFilter(scene);},
   warm(){},
   draw(scene,cam){renderer.render(scene,cam);return false;},
   setQuality(_reduced,scene){applyFilter(scene);},
   invalidate(){},
   dispose(){}
  };
 }
 const copyScene=new Scene(),copyCamera=new OrthographicCamera(-1,1,1,-1,0,1);
 const target=sceneBuffer(1,1),maxEdge=renderLimit(renderer);
 // Keep the sharp buffer across short stops to avoid reallocating it on each footstep.
 // Avoid multisampled depth-blit renderbuffers on coarse-pointer mobile GPUs (Mali/Adreno/WebView).
 const sharp=sceneBuffer(1,1);
 const mobileTouch=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
 sharp.samples=mobileTouch?0:Math.min(4,renderer.capabilities.maxSamples);
 const native=camera.isPerspectiveCamera&&renderer.extensions.has('EXT_clip_control');
 const depth=renderer.state.buffers.depth,standardFunc=depth.setFunc;
 function configureDepth(){
  const reverse=low&&native;
  if(reverse===depth.getReversed())return;
  depth.setReversed(reverse);
  depth.setClear(1);
  // r180 inverts ALWAYS to NEVER as well. Keep the depth copy and the
  // game’s foreground sprites unconditional in both projection modes.
  depth.setFunc=reverse?fn=>standardFunc(fn===AlwaysDepth?NeverDepth:fn):standardFunc;
  target.depthTexture.type=sharp.depthTexture.type=reverse?FloatType:UnsignedIntType;
  for(const c of [camera,copyCamera]){
   c._reversedDepth=reverse;
   c.updateProjectionMatrix();
  }
  renderer.setOpaqueSort(reverse?frontFirst:null);
  renderer.setTransparentSort(reverse?backFirst:null);
  const seen=new Set();
  worldScene.traverse(o=>{
   const m=o.material;
   if(!m||seen.has(m))return;
   seen.add(m);
   if(m.polygonOffset){
    m.polygonOffsetFactor*=-1;m.polygonOffsetUnits*=-1;
   }
   m.needsUpdate=true;
  });
 }
 configureDepth();
 // Resolve colour and depth once before the lighting pass. Preserve this
 // sample count while moving and when the physical viewport changes.
 target.samples=low?0:Math.min(4,renderer.capabilities.maxSamples);
 // The door composite still needs depth, even without contact shadows and
 // floor reflections. Use a plain copy on integrated graphics.
 const copy=`varying vec2 uvC;
  uniform sampler2D c,z;
  void main(){
   gl_FragDepth=texture2D(z,uvC).r;
   gl_FragColor=vec4(texture2D(c,uvC).rgb,1.);
   #include <colorspace_fragment>
  }`;
 const material=new ShaderMaterial({uniforms:{c:{value:target.texture},z:{value:target.depthTexture},...viewUniforms()},depthWrite:true,depthTest:true,depthFunc:AlwaysDepth,blending:NoBlending,
  vertexShader:'varying vec2 uvC; void main(){uvC=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:low?copy:shadeView});
 const quad=new Mesh(new PlaneGeometry(2,2),material);quad.frustumCulled=false;copyScene.add(quad);
 const size=new Vector2(),previous=new Matrix4();let valid=false;
 const filtering=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 function filter(map){
  if(!map?.generateMipmaps||map.isRenderTargetTexture)return;
  const level=low?1:filtering;
  if(low?map.anisotropy>level:map.anisotropy<level){
   map.anisotropy=level;map.needsUpdate=true;
  }
 }
 function setQuality(reduced,scene){
  low=reduced;
  scene.traverse(o=>filter(o.material?.map));
  target.dispose();
  sharp.setSize(1,1);
  configureDepth();
  target.samples=low?0:Math.min(4,renderer.capabilities.maxSamples);
  material.fragmentShader=low?copy:shadeView;
  material.needsUpdate=true;valid=false;
 }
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
  renderer.setRenderTarget(target);
  try{renderer.render(scene,view);}
  finally{renderer.setRenderTarget(prev);}
 }
 async function compile(scene,cam,pause){
  // The campus is drawn into the offscreen target, not the display. A
  // different output color space would compile a second set on first draw.
  const prev=renderer.getRenderTarget();
  let linked;
  try{
   renderer.setRenderTarget(target);
   linked=renderer.compileAsync(scene,cam);
  }finally{renderer.setRenderTarget(prev);}
  // The short night-game warm-up below will upload large atlases near
  // the route. Avoid also reserving them for every distant facade at boot.
  const maps=new Set();
  scene.traverseVisible(o=>{
   const map=o.material?.map;
   if(map?.isTexture&&!map.isRenderTargetTexture&&map.image?.width)maps.add(map);
  });
  let last=performance.now();
  for(const map of maps){
   filter(map);
   if(low&&scene.userData.nightGame&&map.image.width*map.image.height>=1e6)continue;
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
 const foreground=[];
 function draw(scene,cam,vp,eligible,zone='',detail=false){
  renderer.getDrawingBufferSize(size);
  // On foot, settledView already rejected camera motion. A tiny residual
  // head bob must not force the full campus through MSAA on every tick.
  const moved=!(detail&&cam.userData.walk)&&!previous.equals(vp);
  const buffer=detail?sharp:target;
  if(material.uniforms.c.value!==buffer.texture){
   material.uniforms.c.value=buffer.texture;material.uniforms.z.value=buffer.depthTexture;
   valid=false;
  }
  // During a camera move, draw both layers together. Split them again on
  // the first stationary frame so the next traffic tick can reuse depth.
  if(low&&!detail&&moved)eligible=false;
  // Sample thin geometry more densely. Only the extra samples are bounded
  // by 4K and 3x CSS density. The lighting pass stays at native resolution.
  const scale=Math.min(2,3/renderer.getPixelRatio(),maxEdge/Math.max(size.x,size.y),
   Math.sqrt(3840*2160/(size.x*size.y)));
  // Near 1:1, keep texel centres aligned instead of interpolating sharp edges.
  const factor=!low&&scale>=1.25?scale:1;
  const w=Math.floor(size.x*factor),h=Math.floor(size.y*factor);
  if(buffer.width!==w||buffer.height!==h){
   buffer.setSize(w,h);valid=false;
  }
  if(!low)viewParams(material.uniforms,cam,size,zone);
  const prev=renderer.getRenderTarget(),clear=renderer.autoClear,bg=scene.background,mask=cam.layers.mask;
  if(!eligible||!valid||moved){
   foreground.length=0;
   if(eligible&&scene.userData.nightGame)scene.traverse(o=>{
    if(!campus.has(o)&&o.layers.mask===1&&(o.isMesh||o.isSprite||o.isPoints||o.isLine))foreground.push(o.layers);
   });
  }
  try{
   // Only change layers for this pass. Portraits, reflections and item
   // previews use the same objects with their own cameras.
   for(const layers of foreground)layers.set(MOVING);
   renderer.autoClear=true;
   if(!eligible||!valid||moved){
    if(eligible)cam.layers.set(STATIC);
    renderer.setRenderTarget(buffer);renderer.render(scene,cam);
    previous.copy(vp);valid=eligible;
   }
   renderer.setRenderTarget(prev);renderer.render(copyScene,copyCamera);
   if(!eligible)return false;
   renderer.autoClear=false;scene.background=null;cam.layers.set(MOVING);renderer.render(scene,cam);
  }finally{
   for(const layers of foreground)layers.set(STATIC);
   cam.layers.mask=mask;renderer.setRenderTarget(prev);renderer.autoClear=clear;scene.background=bg;
  }
  return true;
 }
 return {compile,warm,draw,setQuality,invalidate(){valid=false;},dispose(){target.dispose();sharp.dispose();quad.geometry.dispose();material.dispose();}};
}
