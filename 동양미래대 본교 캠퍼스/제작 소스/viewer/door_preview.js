import {registerWalkViewPortal} from './walk_view_target.js';

// Render the connected scene through the aperture, using the same rigid
// doorway-to-doorway transform as the walker. Each pixel follows the main
// camera's actual ray even when the two sets of jambs have different widths.
export function createDoorPreview(T,{scene,model,levels,renderer,profiles={},roomLighting,lampCount=4,outdoors}) {
  if (!renderer?.isWebGLRenderer) return {update(){},hide(){},dispose(){}};

  const room = new T.Scene(), eye = new T.PerspectiveCamera();
  eye.userData.walkPortalPreview=true;
  room.matrixWorldAutoUpdate=false;
  const preparedRoots=new WeakSet();
  const skyColor = new T.Color(0xd7e2eb);
  const dark = new T.Color(0x393a37);
  const fill = new T.HemisphereLight();
  const sun = new T.DirectionalLight(0xfff4e6,1.72);
  sun.position.set(-.58,1,.57);room.add(fill,sun,sun.target);
  const spots = Array.from({length:lampCount},()=>{
    const light = new T.SpotLight();
    light.angle = Math.PI*.49;light.penumbra = .62;room.add(light,light.target);
    return light;
  });
  const target = new T.WebGLRenderTarget(192,256,{
    type:T.UnsignedByteType,internalFormat:'RGBA8',colorSpace:T.SRGBColorSpace,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:true,stencilBuffer:false
  });
  // Three r180 uses this flag for an offscreen final display. It enables the
  // regular per-material exposure, sky and fog transfer, just as on canvas.
  // The texture stores the finished sRGB bytes in a linear RGBA8 attachment.
  target.isXRRenderTarget=true;
  const material = new T.ShaderMaterial({
    toneMapped:false,
    uniforms:{image:{value:target.texture},sampleProjection:{value:new T.Matrix4()}},
    vertexShader:`uniform mat4 sampleProjection;varying vec4 projected;varying vec2 depthZW;
      void main(){
        vec4 p=vec4(position,1.0);
        projected=sampleProjection*p;
        gl_Position=projectionMatrix*modelViewMatrix*p;
        // Keep triangles that straddle the eye plane. Their visible pixels
        // still use the true doorway depth for occlusion in the main scene.
        depthZW=gl_Position.zw;
        gl_Position.z=0.0;
      }`,
    fragmentShader:`uniform sampler2D image;
      varying vec4 projected;varying vec2 depthZW;
      void main(){
        vec2 coord=clamp(projected.xy/projected.w*.5+.5,0.0,1.0);
        gl_FragDepth=clamp(.5*depthZW.x/depthZW.y+.5,0.0,1.0);
        gl_FragColor=sRGBTransferEOTF(vec4(texture2D(image,coord).rgb,1.0));
        #include <colorspace_fragment>
      }`
  });
  const patch = new T.Mesh(new T.PlaneGeometry(1,1),material);
  patch.name = '열린 문 너머';patch.visible = false;patch.raycast=()=>{};
  patch.userData.doorPickThrough=true;
  scene.add(patch);
  const frustum = new T.Frustum(), clip = new T.Matrix4(), crop = new T.Matrix4();
  const corner = new T.Vector4(), buffer = new T.Vector2(), previousBuffer = new T.Vector2();
  const forward = new T.Vector3(), up = new T.Vector3(0,1,0), rotation = new T.Quaternion();
  const cameraPosition = new T.Vector3();
  const receiver = new T.Vector3(), lastReceiver = new T.Vector3(Infinity,Infinity,Infinity);
  const lastFeet = new T.Vector3(), lastCameraPosition = new T.Vector3();
  const plane = new T.Plane(), coefficients = new T.Vector4(), opposite = new T.Vector4();
  const lastWorld = new T.Matrix4(), lastProjection = new T.Matrix4();
  let lastSide=null,lastDestination=null,lastExposure=null,lastDayProfile=null;
  let litLevel=null,destinationExposure=1,wholeAperture=false;
  registerWalkViewPortal(patch,()=>{
    if(!lastSide || !lastDestination)return null;
    const level=levels.get(lastDestination.area);
    return {root:level&&!level.plan.openAir?level.group:model,eye,projection:material.uniforms.sampleProjection.value};
  });

  function hide(){
    patch.visible=false;lastSide=null;
  }
  function illuminate(level,side,destination,feet) {
    const enclosed=level && !level.plan.openAir;
    sun.visible=!enclosed;
    for(const spot of spots)spot.visible=Boolean(enclosed && roomLighting);
    if(enclosed){
      const profile=profiles[level.plan.id]||{};
      const dx=(feet?.x??cameraPosition.x)-side.x,dz=(feet?.z??cameraPosition.z)-side.z;
      const depth=dx*side.nx+dz*side.nz,offset=dx*side.nz-dz*side.nx;
      const y=destination.y+(feet?feet.y-side.y:0);
      receiver.set(destination.x-destination.nz*offset-destination.nx*depth,y,
        destination.z+destination.nx*offset-destination.nz*depth);
      if(depth>1 || level.nav?.height(receiver.x,receiver.z)===null){
        // A virtual eye can still be many metres outside the room. Sample
        // its lobby at the sill so the room's fixture occlusion stays valid.
        const lateral=T.MathUtils.clamp(offset,-destination.width*.48,destination.width*.48)*
          (1-T.MathUtils.smoothstep(depth,0,1));
        receiver.set(destination.x-destination.nz*lateral+destination.nx*.025,y,
          destination.z+destination.nx*lateral+destination.nz*.025);
      }
      if(litLevel!==level || receiver.distanceToSquared(lastReceiver)>=.0324){
        if(roomLighting)destinationExposure=roomLighting(level,receiver,fill,spots);
        else{
          fill.color.setHex(profile.sky??0xf0f0eb);fill.groundColor.setHex(profile.ground??0xb8b4ae);
          fill.groundColor.multiplyScalar(profile.groundGain??1);fill.intensity=profile.bounce??1.2;
          destinationExposure=profile.exposure??1;
        }
        lastReceiver.copy(receiver);litLevel=level;
      }
      room.background=dark;room.backgroundIntensity=1;room.fog=null;
      room.environment=level.probeTarget?.texture??outdoors?.environment??null;
      room.environmentIntensity=profile.reflection??.76;
    }else{
      const profile=outdoors?.profile;
      fill.color.setHex(profile?.sky??0xe1e9f3);fill.groundColor.setHex(profile?.ground??0xada397);
      fill.intensity=profile?.fill??.94;sun.color.setHex(profile?.sun??0xfff4e6);sun.intensity=profile?.direct??1.72;
      if(outdoors?.sun){
        const original=outdoors.sun;
        original.getWorldPosition(sun.position);original.target.getWorldPosition(sun.target.position);
        sun.shadow=original.shadow;sun.castShadow=Boolean(original.castShadow && original.shadow.map);
      }
      room.background=outdoors?.sky??skyColor;room.backgroundIntensity=outdoors?.backgroundIntensity??1;
      room.environment=outdoors?.environment??null;room.environmentIntensity=profile?.environment??.76;
      room.fog=outdoors?.fog??null;destinationExposure=outdoors?.exposure??1;litLevel=null;
    }
  }
  function fitToAperture(side){
    // Crop in screen space to spend pixels only on the visible rectangle.
    // A doorway straddling the eye plane may cover the entire viewport.
    let left=1,right=-1,bottom=1,top=-1;
    wholeAperture=true;
    for(const u of [-.5,.5])for(const v of [0,1]){
      corner.set(side.x+side.nz*side.width*u,side.y+side.height*v,
        side.z-side.nx*side.width*u,1).applyMatrix4(clip);
      if(corner.w<=.00001){left=bottom=-1;right=top=1;wholeAperture=false;break;}
      left=Math.min(left,corner.x/corner.w);right=Math.max(right,corner.x/corner.w);
      bottom=Math.min(bottom,corner.y/corner.w);top=Math.max(top,corner.y/corner.w);
    }
    wholeAperture=wholeAperture && left> -1 && right<1 && bottom> -1 && top<1;
    left=Math.max(-1,left-2/buffer.x);right=Math.min(1,right+2/buffer.x);
    bottom=Math.max(-1,bottom-2/buffer.y);top=Math.min(1,top+2/buffer.y);
    if(right<=left || top<=bottom)return false;
    const width=right-left,height=top-bottom;
    crop.makeScale(2/width,2/height,1);
    crop.elements[12]=-(right+left)/width;crop.elements[13]=-(top+bottom)/height;
    const px=width*buffer.x*.5,py=height*buffer.y*.5;
    const scale=Math.min(1,1280/Math.max(px,py));
    // Keep the allocation through small changes in apparent size. Walking
    // towards a door should not recreate its framebuffer on every step.
    const capacity=(size,current)=>{
      if(size<=current && size>current*.4)return current;
      return Math.min(1280,Math.max(32,2**Math.ceil(Math.log2(size))));
    };
    const w=capacity(px*scale,target.width),h=capacity(py*scale,target.height);
    if(target.width!==w||target.height!==h)target.setSize(w,h);
    return true;
  }
  function clipAtDestination(destination){
    // Replace only the projection's near plane. X, Y and W stay identical
    // to the main camera so this cut never changes perspective or UVs.
    plane.normal.set(destination.nx,0,destination.nz);
    forward.set(destination.x, destination.y, destination.z).addScaledVector(plane.normal,.003);
    plane.setFromNormalAndCoplanarPoint(plane.normal,forward).applyMatrix4(eye.matrixWorldInverse);
    coefficients.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    opposite.set(Math.sign(coefficients.x)||1,Math.sign(coefficients.y)||1,1,1)
      .applyMatrix4(eye.projectionMatrixInverse);
    const alignment=coefficients.dot(opposite);
    if(alignment<=.000001)return;
    coefficients.multiplyScalar(2/alignment);
    const e=eye.projectionMatrix.elements;
    e[2]=coefficients.x-e[3];e[6]=coefficients.y-e[7];
    e[10]=coefficients.z-e[11];e[14]=coefficients.w-e[15];
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
  }
  function update(camera,side,destination,feet){
    if(!camera?.isPerspectiveCamera || !side || !destination){hide();return;}
    camera.updateWorldMatrix(true,false);
    cameraPosition.setFromMatrixPosition(camera.matrixWorld);
    const dx=cameraPosition.x-side.x,dz=cameraPosition.z-side.z;
    const depth=dx*side.nx+dz*side.nz;
    if(depth<0){hide();return;}
    patch.scale.set(side.width,side.height,1);
    patch.rotation.y=Math.atan2(side.nx,side.nz);
    // A mask coincident with the eye has zero projected area at a straight-on
    // view. Keep it a fraction of a millimetre beyond the viewer at the seam.
    const bias=Math.max(0,.0005-depth);
    patch.position.set(side.x-side.nx*bias,side.y+side.height*.5,side.z-side.nz*bias);
    patch.updateMatrixWorld(true);
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip);
    if(!frustum.intersectsObject(patch)){hide();return;}
    patch.visible=true;
    renderer.getDrawingBufferSize(buffer);
    // At a fixed eye, rays through every point of a fully captured aperture
    // stay unchanged when the player turns their head. Its projective texture
    // remains valid in the new view without redrawing the campus.
    const sameView=lastWorld.equals(camera.matrixWorld) || wholeAperture && lastCameraPosition.equals(cameraPosition);
    if(side===lastSide && destination===lastDestination && sameView && (!feet||lastFeet.equals(feet)) &&
       lastProjection.equals(camera.projectionMatrix) && previousBuffer.equals(buffer) &&
       lastExposure===renderer.toneMappingExposure && lastDayProfile===outdoors?.profile)return;
    if(!fitToAperture(side)){hide();return;}
    const level=levels.get(destination.area);
    const root=level&&!level.plan.openAir?level.group:model;
    const lateral=dx*side.nz-dz*side.nx;
    eye.position.set(destination.x-destination.nz*lateral-destination.nx*depth,
      destination.y+cameraPosition.y-side.y,destination.z+destination.nx*lateral-destination.nz*depth);
    rotation.setFromAxisAngle(up,Math.atan2(side.nx,-side.nz)-Math.atan2(destination.nx,-destination.nz)-Math.PI);
    camera.getWorldQuaternion(eye.quaternion).premultiply(rotation);
    eye.updateMatrixWorld(true);
    eye.near=camera.near;eye.far=camera.far;eye.layers.mask=camera.layers.mask;
    eye.projectionMatrix.multiplyMatrices(crop,camera.projectionMatrix);
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    // Combine the large campus coordinates on the CPU with double precision.
    material.uniforms.sampleProjection.value.multiplyMatrices(crop,clip).multiply(patch.matrixWorld);
    clipAtDestination(destination);
    illuminate(level,side,destination,feet);
    const oldTarget=renderer.getRenderTarget(),visible=root.visible;
    // Borrow the existing geometry for this synchronous pass. Its parent,
    // animation state and world transforms remain owned by the walk scene.
    // The same model already has main-scene transforms. Initialise it once
    // in case a direct interior link makes this pass its very first render.
    if(!preparedRoots.has(root)){root.updateWorldMatrix(true,true);preparedRoots.add(root);}
    for(const lightOrTarget of room.children)lightOrTarget.updateMatrixWorld();
    room.children.push(root);root.visible=true;
    const shadows=renderer.shadowMap,refreshShadows=shadows?.needsUpdate,autoShadows=shadows?.autoUpdate;
    const sourceExposure=renderer.toneMappingExposure;
    try{
      // Reuse the campus sun's existing shadow atlas. Pending rebakes belong
      // to the main campus pass, which sees the full set of shadow casters.
      if(shadows){shadows.autoUpdate=false;shadows.needsUpdate=false;}
      renderer.toneMappingExposure=destinationExposure;
      renderer.setRenderTarget(target);
      renderer.render(room,eye);
    }finally{
      renderer.toneMappingExposure=sourceExposure;
      if(shadows){shadows.autoUpdate=autoShadows;shadows.needsUpdate=refreshShadows;}
      renderer.setRenderTarget(oldTarget);
      root.visible=visible;room.children.pop();
    }
    lastWorld.copy(camera.matrixWorld);lastProjection.copy(camera.projectionMatrix);previousBuffer.copy(buffer);
    lastCameraPosition.copy(cameraPosition);if(feet)lastFeet.copy(feet);
    lastSide=side;lastDestination=destination;lastExposure=renderer.toneMappingExposure;lastDayProfile=outdoors?.profile;
  }
  return {update,hide,dispose(){
    patch.removeFromParent();patch.geometry.dispose();material.dispose();target.dispose();room.clear();
  }};
}
