import {
 BackSide,BoxGeometry,Color,CubeCamera,FogExp2,HalfFloatType,Mesh,PCFShadowMap,
 Scene,ShaderMaterial,UnsignedByteType,Vector3,WebGLCubeRenderTarget
} from 'three';

// The field and plaza photos show a pale blue sky with high broken cloud.
// Render it once. The sky, glossy stone and upper glass share the same sun.
function daylight(renderer,direction,small){
 const sky=new Scene();
 const mat=new ShaderMaterial({
  uniforms:{sunDir:{value:direction}},
  side:BackSide,depthTest:false,depthWrite:false,
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 ray;
   uniform vec3 sunDir;
   float hash(vec2 p){
    vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
   }
   float cloudNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
   }
   float cloud(vec2 p){
    float sum=0.,k=.52;
    for(int i=0;i<7;i++){
     sum+=k*cloudNoise(p);
     p=mat2(1.68,-1.28,1.28,1.68)*p+vec2(1.6,5.5);
     k*=.49;
    }
    return sum;
   }
   void main(){
    vec3 d=normalize(ray);
    float h=max(d.y,0.),s=max(0.,dot(d,sunDir));
    vec3 haze=vec3(.81,.877,.93);
    vec3 c=mix(haze,vec3(.115,.309,.617),1.-exp(-3.25*h));
    if(d.y>0.){
     vec2 p=vec2(1.6,2.05)*d.xz/(h+.055)+vec2(9.2,5.8);
     float n=cloud(p);
     float k=smoothstep(.444,.697,n)*smoothstep(.0,.105,h);
     float shadow=cloud(p+.056*sunDir.xz);
     vec3 scatter=mix(vec3(.995,.998,1.),vec3(.56,.636,.75),smoothstep(.54,.85,shadow));
     c=mix(c,scatter,k*.86);
     c+=vec3(1.,.9,.77)*(.28*pow(s,6.)+.84*pow(s,100.)+7.*pow(s,5600.))*(1.-k*.68);
    }else{
     c=mix(haze,vec3(.46,.527,.60),smoothstep(.01,.32,-d.y));
    }
    gl_FragColor=vec4(c,1.);
   }`
 });
 const cube=new Mesh(new BoxGeometry(2,2,2),mat);
 sky.add(cube);
 const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
 const target=new WebGLCubeRenderTarget(small?128:256,{type:hdr?HalfFloatType:UnsignedByteType,depthBuffer:false});
 new CubeCamera(.1,5,target).update(renderer,sky);
 cube.geometry.dispose();mat.dispose();
 return target;
}

export function lightCampus(scene,model,renderer,sky,sun,small){
 const direction=new Vector3(-.55,.89,.76).normalize();
 const env=daylight(renderer,direction,small);
 if(env.texture.type===HalfFloatType)scene.environment=env.texture;
 scene.background=env.texture;
 scene.fog=new FogExp2(0xcadbe6,.00162);
 sun.color.setHex(0xfff0d9);
 sun.target.position.set(-28,11,-82);
 scene.add(sun.target);
 sun.position.copy(sun.target.position).addScaledVector(direction,360);
 // Fixed projection, independent of the floor masks and the camera frustum.
 // The sun remains in place during a doorway crossing. Never rebake a
 // campus-wide shadow when a single door or lift starts to move.
 const size=Math.min(renderer.capabilities.maxTextureSize,small?1536:4096);
 const sm=sun.shadow;
 sm.mapSize.set(size,size);
 Object.assign(sm.camera,{left:-199,right:199,top:179,bottom:-179,near:12,far:690});
 sm.camera.updateProjectionMatrix();
 sm.bias=small?-.00048:-.00023;sm.normalBias=.052;sm.radius=1.25;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 sun.castShadow=true;
 function visit(o,inRoom=false,moving=false){
  inRoom=inRoom||!!o.userData.dmuFloor;
  moving=moving||!!o.userData.dmuMovingDoor;
  if(o.isMesh){
   const m=o.material;
   const opaque=m&&!m.transparent&&m.depthWrite!==false&&m.visible!==false;
   if(opaque&&!o.userData.dmuLettering){
    o.receiveShadow=true;
    if(!moving&&!inRoom)o.castShadow=true;
   }
  }
  for(const n of o.children)visit(n,inRoom,moving);
 }
 visit(model);
 let lastRoom,lastEvening;
 return {
  update(inside,cam){
   const night=scene.userData.evening,height=Math.max(0,cam.position.y-55);
   scene.fog.density=(night?.002:.00132)/(1.+height*.0062);
   if(lastRoom===inside&&lastEvening===night)return;
   lastRoom=inside;lastEvening=night;
   scene.backgroundIntensity=night?.021:1.;
   scene.fog.color.setHex(night?0x142039:0xcadbe6);
   sky.intensity=inside?(night?.74:1.03):night?.262:.82;
   sky.color.setHex(inside?0xfffbf5:night?0x9bbdff:0xdcecff);
   sky.groundColor.setHex(inside?0xe2dace:night?0x7487a5:0xdbc9b1);
   sun.intensity=night?.118:inside?1.42:2.42;
   sun.color.setHex(night?0x89aaff:0xffecd0);
   scene.environmentIntensity=night?.044:inside?.216:.46;
  },
  dispose(){env.dispose();sun.shadow.dispose();scene.environment=null;scene.background=new Color(0xe7eeeb);scene.fog=null;}
 };
}
