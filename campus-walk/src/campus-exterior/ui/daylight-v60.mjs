import {
 BackSide,BoxGeometry,Color,CubeCamera,DataTexture,FogExp2,HalfFloatType,LinearFilter,Mesh,PCFShadowMap,
 RepeatWrapping,Scene,ShaderMaterial,UnsignedByteType,Vector3,WebGLCubeRenderTarget
} from 'three';
import {midnight} from './night-light.mjs';
import {isIOS} from './ios-compat.js';

// V06 and V17. Two layers of broken cloud with a clearer upper sky.
// A small, repeatable noise tile supplies detail even when looking straight
// up. The low resolution cubemap is only needed for material reflections.
function skyDome(renderer,direction){
 const bytes=new Uint8Array(256*256*4);
 let seed=29572;
 for(let i=0;i<bytes.length;i++)bytes[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24;
 const tile=new DataTexture(bytes,256,256);
 tile.wrapS=tile.wrapT=RepeatWrapping;tile.minFilter=tile.magFilter=LinearFilter;tile.needsUpdate=true;
 const mat=new ShaderMaterial({
  uniforms:{sunDir:{value:direction},grain:{value:tile},capture:{value:true},evening:{value:false},afterHours:{value:false},dawn:{value:0}},
  side:BackSide,depthWrite:false,defines:{OCTAVES:7},
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
    #ifdef USE_REVERSED_DEPTH_BUFFER
     gl_Position.z=0.;
    #endif
   }`,
  fragmentShader:`
   varying vec3 ray;
   uniform vec3 sunDir;
   uniform bool capture;
   uniform sampler2D grain;
   uniform bool evening,afterHours;
   uniform float dawn;
   vec4 noiseTile(vec2 p){
    vec2 f=fract(p);
    return texture2D(grain,(floor(p)+f*f*(3.-2.*f)+.5)/256.);
   }
   const mat2 turn=mat2(1.68,-1.28,1.28,1.68);
   float cloud(vec2 p){
    float sum=0.,k=.51;
    for(int i=0;i<OCTAVES;i++){
     sum+=k*noiseTile(p).r;
     p=turn*p+vec2(1.6,5.5);
     k*=.49;
    }
    return sum;
   }
   // One continuous stereographic projection across the visible hemisphere.
   vec3 stars(vec3 d){
    vec2 p=d.xz/(1.+d.y)*86.;
    vec4 seed=texture2D(grain,(floor(p)+.5)/256.);
    vec2 gap=fract(p)-(.15+.70*seed.xy);
    float size=.045+.050*seed.z;
    float core=exp(-dot(gap,gap)/(size*size));
    return mix(vec3(.60,.78,1.),vec3(1.,.82,.62),seed.x)*core
      *smoothstep(.953,1.,seed.a)*smoothstep(.12,.48,d.y)*(.12+.46*seed.z);
   }
   vec3 moon(vec3 d,float gap){
    // The bright limb and the maria are resolved in camera space instead
    // of being enlarged from a few cubemap texels.
    vec3 c=vec3(.155,.24,.44)*exp(-gap*24.)+vec3(.018,.036,.076)*exp(-gap*4.);
    if(gap<.019){
     vec2 p=vec2(dot(d,vec3(.15,0.,.989)),dot(d,vec3(-.432,.90,.0655)))/.016;
     float f=noiseTile(p*3.).x*.66+noiseTile(p*9.).y*.34;
     float z=sqrt(max(0.,1.-dot(p,p)));
     float lit=smoothstep(-.04,.17,z-.36*p.x);
     c+=vec3(.98,.98,.91)*(1.-smoothstep(.0146,.0163,gap))*(.63+.48*f)*lit;
    }
    return c;
   }
   // A distant silhouette, not a second set of buildings in the walk grid.
   vec3 district(vec3 c,float u,float h,float nearRow){
    vec4 block=noiseTile(vec2(floor(u),18.+nearRow));
    float width=fract(u);
    float roof=-.028+.009*block.y+pow(block.x,2.)*.049;
    if(width<.09||width>.93)roof-=.04;
    else if(width<.24||width>.71)roof-=.003*block.b;
    float depth=block.g+.26*nearRow;
    vec3 base=evening?vec3(.013,.022,.045):vec3(.47,.56,.642);
    vec2 grid=vec2(u*(9.+nearRow),h*249.);
    vec2 cell=fract(grid);
    float glass=step(.3,cell.x)*step(.3,cell.y);
    base*=1.-.16*depth-.082*step(.76,width)-.044*glass;
    if(evening){
     float light=noiseTile(floor(grid)).w;
     base+=mix(vec3(.42,.248,.135),vec3(.24,.33,.45),step(.72,block.b))
      *glass*smoothstep(.78,1.,light)*smoothstep(.1,.38,block.a)*smoothstep(-.068,-.05,h);
    }
    float fade=smoothstep(-.113,-.074,h);
    return mix(c,base,(1.-smoothstep(roof-.0017,roof+.0017,h))*fade);
   }
   vec3 horizon(vec3 c,vec3 d){
    // Atmospheric perspective beyond the last mapped roof. Continuous
    // azimuth sampling also keeps the reflected skyline free of a seam.
    float h=d.y;
    if(h>.13)return c;
    vec2 r=d.xz;
    vec2 n=noiseTile(r*4.).rg*.047+noiseTile(r*13.).rg*.018
      +noiseTile(r*48.).rg*.007+noiseTile(r*182.).rg*.003;
    vec3 farHill=evening?vec3(.016,.03,.064):vec3(.51,.615,.715);
    vec3 nearHill=evening?vec3(.009,.018,.04):vec3(.394,.505,.601);
    c=mix(c,farHill,1.-smoothstep(n.x+.023,n.x+.029,h));
    c=mix(c,nearHill,1.-smoothstep(n.y-.002,n.y+.002,h));
    vec3 low=evening?vec3(.006,.012,.028):vec3(.33,.422,.479);
    if(h<-.39)return low;
    float az=atan(d.x,d.z)/6.283185+.5;
    float altitude=max(0.,cameraPosition.y-12.);
    c+=(evening?vec3(.018,.009,.005):vec3(.052,.043,.029))*(1.-smoothstep(.0,.05,abs(h)));
    c=district(c,az*178.,h+.00082*altitude,0.);
    c=district(c,az*122.,h+.00154*altitude+.04,1.);
    return mix(c,low,smoothstep(.01,.39,-h));
   }
   void main(){
    vec3 d=normalize(ray);
    float h=max(d.y,0.);
    vec3 haze=evening?vec3(.077,.092,.157):vec3(.79,.868,.933);
    vec3 high=evening?vec3(.002,.005,.019):vec3(.037,.193,.501);
    bool sunny=!evening&&!capture;
    if(sunny){
     haze=vec3(.75,.889,1.);
     high=vec3(.019,.22,.68);
    }
    vec3 c=mix(haze,high,1.-exp(-(evening?5.1:sunny?4.85:3.65)*h));
    float veil=0.,silver=0.;
    if(h>.015){
     vec2 p=vec2(1.48,1.88)*d.xz/(h+.055)+vec2(9.2,5.8);
     float n=cloud(p);
     float cover=sunny?n-.072:n;
     float k=smoothstep(.486,.744,cover)*smoothstep(.03,.13,h);
     float rim=smoothstep(.451,.633,cover)*(1.-k);
     float cirrus=smoothstep(.49,.69,cloud(turn*vec2(.168,.54)*p+8.));
     veil=k;silver=rim+.2*cirrus;
     float s=max(0.,dot(d,sunDir));
     if(evening){
      vec3 lunar=normalize(vec3(.89,.436,-.135));
      float gap=distance(d,lunar);
      float beam=exp(-gap*4.);
      c+=stars(d);
      c+=moon(d,gap);
      c+=vec3(.005,.009,.017)*cirrus;
      c+=vec3(.018,.026,.041)*beam*rim;
      vec3 vapor=vec3(.016,.025,.046)+vec3(.039,.054,.074)*beam;
      c=mix(c,vapor*(1.4-n*.83),k*.91);
     }else{
      float facing=pow(s,8.);
      k*=smoothstep(.026,sunny?.39:.267,distance(d,sunDir));
      c+=vec3(1.,.91,.75)*(.218*facing+.48*pow(s,151.)+7.*pow(s,9200.));
      float edge=clamp((n-cloud(p+sunDir.xz*.13))*2.5,-.3,.3);
      vec3 vapor=mix(vec3(.995,.995,.986),vec3(.43,.528,.679),smoothstep(.603,.862,n));
      vapor+=edge*.43+.17*facing;
      c=mix(c,vec3(.946,.973,1.),cirrus*(sunny?.082:.154));
      c=mix(c,vapor,k);
      c+=vec3(1.,.97,.92)*rim*(.085+.19*facing);
     }
    }
    c=horizon(c,d);
    if(afterHours){
     c*=vec3(.43,.58,.65);
     c=mix(vec3(.007,.018,.037),c,smoothstep(-.015,.18,h));
     if(dawn>0.){
      // Reuse the same cloud cover as the night sky, with low sunlight
      // at the azimuth of the static campus shadow map.
      vec3 east=normalize(vec3(sunDir.x,.32,sunDir.z));
      float s=max(0.,dot(d,east));
      vec3 morning=mix(vec3(1.,.65,.40),vec3(.103,.38,.77),1.-exp(-3.1*h));
      morning=mix(morning,vec3(.95,.84,.78),veil*.82);
      morning+=vec3(1.,.74,.4)*(.21*silver+.4*pow(s,10.)+.78*pow(s,196.)+5.*pow(s,5000.));
      morning=mix(morning,vec3(.59,.53,.51),1.-smoothstep(-.04,.065,d.y));
      c=mix(c,morning,dawn);
     }
    }
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 });
 const cube=new Mesh(new BoxGeometry(2,2,2),mat);
 cube.name='Campus sky';cube.frustumCulled=false;
 // Draw after opaque objects, so the depth test skips hidden sky indoors.
 cube.renderOrder=10000;
 const sky=new Scene();
 sky.add(cube);
 const hdr=!isIOS&&(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float'));
 const target=new WebGLCubeRenderTarget(isIOS?128:256,{type:hdr?HalfFloatType:UnsignedByteType,depthBuffer:false});
 // Keep the shared reflection probe neutral for interiors and night scenes.
 new CubeCamera(.1,5,target).update(renderer,sky);
 mat.uniforms.capture.value=false;
 return {cube,texture:target.texture,dispose(){
  cube.removeFromParent();cube.geometry.dispose();mat.dispose();tile.dispose();target.dispose();
 }};
}

export function lightCampus(scene,model,renderer,sky,sun){
 const direction=new Vector3(-.55,.89,.76).normalize();
 const env=skyDome(renderer,direction);
 scene.background=null;scene.add(env.cube);
 scene.fog=new FogExp2(0xcadbe6,.00162);
 sun.color.setHex(0xfff0d9);
 sun.target.position.set(-28,11,-82);
 scene.add(sun.target);
 sun.position.copy(sun.target.position).addScaledVector(direction,360);
 // Fixed projection, independent of the floor masks and the camera frustum.
 // The sun remains in place during a doorway crossing. Never rebake a
 // campus-wide shadow when a single door or lift starts to move.
 const size=Math.min(renderer.capabilities.maxTextureSize,isIOS?1024:4096);
 const sm=sun.shadow;
 sm.mapSize.set(size,size);
 Object.assign(sm.camera,{left:-199,right:199,top:179,bottom:-179,near:12,far:690});
 sm.camera.updateProjectionMatrix();
 sm.bias=-.00023;sm.normalBias=.052;sm.radius=1.25;
 renderer.shadowMap.type=PCFShadowMap;renderer.shadowMap.autoUpdate=false;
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
 const gameLight=midnight(scene,model,sky,sun);
 let lastRoom,lastEvening;
 return {
  setQuality(low){
   lastRoom=undefined;
   scene.environment=!low&&env.texture.type===HalfFloatType?env.texture:null;
   renderer.shadowMap.enabled=sun.castShadow=!low;
   renderer.shadowMap.needsUpdate=!low;
   if(low&&sm.map){sm.map.dispose();sm.map=null;}
   const skyMaterial=env.cube.material;
   skyMaterial.defines.OCTAVES=low?3:7;skyMaterial.needsUpdate=true;
   gameLight.setQuality(low);
  },
  update(inside,cam){
   const active=gameLight.update(inside,cam.position);
   env.cube.material.uniforms.afterHours.value=active;
   env.cube.material.uniforms.dawn.value=gameLight.dawn;
   if(active){
    env.cube.material.uniforms.evening.value=true;
    lastRoom=undefined;
    return;
   }
   const night=scene.userData.evening,height=Math.max(0,cam.position.y-55);
   scene.fog.density=(night?.002:inside?.00132:.00112)/(1.+height*.0062);
   if(scene.userData.lowPower&&cam.userData.walk){
    scene.fog.density=(inside?.021:.011)/(1.+height*.035);
   }
   if(lastRoom===inside&&lastEvening===night)return;
   lastRoom=inside;lastEvening=night;
   env.cube.material.uniforms.evening.value=night;
   scene.fog.color.setHex(night?0x142039:0xcadbe6);
   sky.intensity=inside?(night?.74:1.03):night?.262:1.08;
   sky.color.setHex(inside?0xfffbf5:night?0x9bbdff:0xdcecff);
   sky.groundColor.setHex(inside?0xe2dace:night?0x7487a5:0xdbc9b1);
   sun.intensity=night?.118:inside?1.42:4.35;
   // Without the sun map keep shaded entrances and interiors out of full sun.
   if(scene.userData.lowPower){
    sky.intensity*=1.16;
    sun.intensity*=inside?.35:.75;
   }
   sun.color.setHex(night?0x89aaff:inside?0xffecd0:0xffefd6);
   scene.environmentIntensity=night?.044:inside?.216:.55;
  },
  dispose(){gameLight.dispose();env.dispose();sun.shadow.dispose();scene.environment=null;scene.background=new Color(0xe7eeeb);scene.fog=null;}
 };
}
