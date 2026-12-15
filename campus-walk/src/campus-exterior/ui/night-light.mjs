import {AdditiveBlending,BufferAttribute,BufferGeometry,Color,InstancedMesh,MathUtils,Matrix4,Mesh,PlaneGeometry,Points,ShaderMaterial,SpotLight,Vector3,Vector4} from 'three';
import {glow} from './evening-lights-v60.mjs';

// Keep the room volumes in their original texture slots. Repainting on a mode
// change avoids a second set of volume textures on memory-limited phones.
const circuits=new WeakMap();
export const afterHours=scene=>!(scene.userData.nightGraduation>=.9);
export function nightCircuit(model){
 if(!circuits.has(model))circuits.set(model,{enabled:{value:false},reflections:{value:true},graduation:{value:1},supply:{value:1},trail:{value:new Vector4(0,0,0,0)},refresh:[],halos:[],emitters:new Set()});
 return circuits.get(model);
}

// A single soft-edged outage follows the pursuer. Sample the same field for
// diffusers, halos, bounced light and floor reflections without rebaking.
export const nightFalloff=`
 uniform vec4 nightTrail;
 float lampPower(vec3 point){
  if(nightTrail.w<=0.)return 1.;
  vec3 d=point-nightTrail.xyz;
  return 1.-nightTrail.w*(1.-smoothstep(31.,61.,dot(d,d)));
 }
`;

const white=new Color(0xb4e2f5),blue=new Color(0x98c1ff),warm=new Color(0xffc487);

// Whole fixtures switch together, including their diffuse spill and their
// reflections on the tiles. Nearby bulbs on a track share a circuit.
export function nightFixture(circuit,mesh,boxes,root){
 const m=mesh.material;
 circuit.emitters.add(m);
 // Some fitted floors reuse a diffuser mesh at a different elevation.
 if(mesh.geometry.hasAttribute('nightFlux'))mesh.geometry=mesh.geometry.clone();
 const g=mesh.geometry;
 const flux=new Uint8Array(g.attributes.position.count),fault=new Uint8Array(flux.length);
 const p=new Vector3(),s=new Vector3();
 const amber=/bayLight|abulb|Globe|globe|Shade|warmStrip|photostrip|^lamp$/.test(m.name);
 const hue=amber?warm:m.name==='Plan boothLight'?blue:white;
 for(const [key,box] of boxes){
  box.getCenter(p);box.getSize(s);
  const {x,y,z}=p;
  const bank=Math.floor((x+1.1)/3.6)*5+Math.floor(z/3.4)*3+Math.round(y);
  const entrance=y<5&&x>44&&x<53&&z> -20;
  const desk=y<4&&Math.abs(x-15.61)<.15&&Math.abs(z+1.26)<.15;
  const glass=y<4&&Math.abs(x-34.5)<.65&&Math.abs(z-1.5)<.45;
  const hall=y<2&&Math.abs(x+106.02)<.15&&Math.abs(z+56.62)<.15;
  const lift6=Math.abs(x+80.23)<1&&Math.abs(z+113.53)<2;
  const span=Math.max(s.x,s.z);
  // A few low-power strips bridge the long unlit stretches on the escape
  // routes. Follow the actual slant of the sixth building's corridor.
  const classroom=y>16&&y<16.3&&Math.abs(z+77.25)<.65&&Math.abs(x+24.88)<.4;
  const aisle=y>15&&y<16.4&&(
   (Math.abs(z+77.25)<.65&&x> -20&&x<4&&Math.round(x/3.5)%2===0)||
   (Math.abs(x+56.9)<.2&&z> -86&&z< -57&&span>.4)||
   (x> -132&&x< -84&&Math.abs(z+119.91-(x+135.72)*.226)<.65&&span>1))||
   (y>33&&y<34&&Math.abs(x+56.9)<.75&&z> -70&&z< -59);
  const lit=desk||glass||classroom||hall||(entrance?x>48:Math.abs(bank)%7<(amber?3:2));
  if(!lit&&!aisle)continue;
  // The paired strips at the sixth building overlap in the survey mesh.
  // The desk and auditorium pools below include the direct key light.
  const level=!lit?.12:lift6?.13:desk||hall?.26:glass||classroom?.42:span<.2?.73:amber?.54:.57;
  const weak=!amber&&!hall&&!classroom&&(lift6||desk||entrance||Math.abs(bank)%5===1);
  fault[key]=weak?1:0;
  flux[key]=Math.round(255*level);
  if(span>=.06&&span<=3&&s.y<.52)
   circuit.halos.push([x,box.min.y-.025,z,Math.min(2.2,.86+span*.6),hue,level,weak]);
 }
 for(let i=0;i<flux.length;i++){flux[i]=flux[root(i)];fault[i]=fault[root(i)];}
 g.setAttribute('nightFlux',new BufferAttribute(flux,1,true));
 g.setAttribute('nightFault',new BufferAttribute(fault,1));
 m.customProgramCacheKey=()=> 'night-diffuser';
 m.onBeforeCompile=shader=>{
  shader.uniforms.afterHours=circuit.enabled;
  shader.uniforms.lampHue={value:hue};
  shader.uniforms.supply=circuit.supply;
  shader.uniforms.nightTrail=circuit.trail;
  shader.vertexShader=nightFalloff+'uniform float supply; attribute float nightFlux,nightFault; varying float flux;\n'+shader.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    flux=nightFlux*mix(1.,supply,nightFault)*lampPower((modelMatrix*vec4(position,1.)).xyz);`);
  shader.fragmentShader='uniform bool afterHours; uniform vec3 lampHue; varying float flux;\n'+shader.fragmentShader
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(afterHours){
     totalEmissiveRadiance=lampHue*flux*1.88;
     diffuseColor.rgb*=.38+flux*.5;
    }`);
 };
 return {flux,hue};
}

// One batch of soft, depth-tested lamp halos for the entire campus.
function haze(scene,{halos:rows,trail}){
 const material=glow();
 material.uniforms.nightTrail=trail;
 material.vertexShader=nightFalloff+material.vertexShader.replace('hue=instanceColor;','hue=instanceColor*lampPower(instanceMatrix[3].xyz);');
 const mesh=new InstancedMesh(new PlaneGeometry(),material,rows.length);
 mesh.name='Night diffusers';
 const matrix=new Matrix4(),rgb=new Color(),weak=[];
 rows.forEach(([x,y,z,w,hue,level,unstable],i)=>{
  mesh.setMatrixAt(i,matrix.makeScale(w,w,w).setPosition(x,y,z));
  mesh.setColorAt(i,rgb.copy(hue).multiplyScalar(level*.78));
  if(unstable)weak.push([i,rgb.clone()]);
 });
 mesh.dimmer=amount=>{
  for(const [i,color] of weak)mesh.setColorAt(i,rgb.copy(color).multiplyScalar(amount));
  mesh.instanceColor.needsUpdate=true;
 };
 scene.add(mesh);
 return mesh;
}

// The key lights are in separate sight lines. Reuse a single shadow frustum,
// fading out before the next throw. Positions and aim points in survey metres.
const accents=[
 // Source, aim, tint, power, throw, half angle, range, weak circuit.
 [47.34,2.58,-5.95, 48.56,1.13,-7.10, 0xa9d6ff,3.65,5.8,.92,11,true],
 [15.61,2.91,-1.26, 15.61,.96,.71, 0xc5e8ff,9.5,5.9,.57,11,true],
 [75.26,3.32,-34.56, 76.95,1.28,-34.12, 0xd2f4ee,4.7,5.45,1.02,10,true],
 [24.3,15.58,-6.51, 25.82,14.17,-5.58, 0xffdfaf,2.75,4.6,.62,10],
 [-25.64,18.42,-40.78, -27.63,14.12,-41.91, 0xffd298,37,10,.68,36],
 [9.16,16,-71.03, 11.14,14.27,-68.91, 0xb4e0fa,5.8,6.5,.84,11,true],
 [-80.26,15.27,-113.51, -82.08,13.89,-112.53, 0xbae5f9,3.25,4.5,.79,10,true],
 [-103.34,1.94,-42.13, -104.2,.04,-41.26, 0xbce5ff,5.7,4.45,.78,16]
];

// The dial shares a material with other facades. Fit a warm backlight in
// the 6 mm gap behind the original hands, leaving the survey mesh intact.
function clockDial(scene){
 const material=new ShaderMaterial({
  transparent:true,depthWrite:false,blending:AdditiveBlending,
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   varying vec2 dial;
   void main(){
    dial=position.xy/.436;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <logdepthbuf_pars_fragment>
   varying vec2 dial;
   void main(){
    #include <logdepthbuf_fragment>
    float r=length(dial);
    float aa=max(.002,fwidth(r)*.5);
    float face=1.-smoothstep(1.-aa,1.+aa,r);
    float marks=cos(12.*atan(dial.y,dial.x));
    float ticks=smoothstep(.92-aa,.97+aa,marks)*smoothstep(.76-aa,.76+aa,r)*(1.-smoothstep(.93-aa,.93+aa,r));
    float rim=smoothstep(.91,1.,r);
    float glow=exp(-1.55*r*r);
    float light=face*(.64+.22*rim)*(1.-.95*ticks)+.075*glow;
    gl_FragColor=vec4(vec3(1.,.82,.54)*light,1.);
    #include <colorspace_fragment>
   }`
 });
 const dial=new Mesh(new PlaneGeometry(2.55,2.55),material);
 dial.name='Plaza clock backlight';
 dial.position.set(-27.755,18.602,-42.898);
 dial.rotation.y=Math.PI/2;dial.updateMatrixWorld();
 scene.add(dial);
 return dial;
}

// Sparse dust drifting through the lit volume. Particles stay in world space
// as the player turns. Nearby specks fall out of focus and fade away.
function dust(light){
 const geo=new BufferGeometry();
 let seed=173;
 const coords=Float32Array.from({length:96*3},()=>((seed=seed*16807%2147483647)/2147483647)-.5);
 geo.setAttribute('position',new BufferAttribute(coords,3));
 const material=new ShaderMaterial({
  transparent:true,depthWrite:false,blending:AdditiveBlending,
  uniforms:{source:{value:light.position},aim:{value:light.target.position},hue:{value:light.color},
   clock:{value:0},power:{value:0}},
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   uniform vec3 source,aim;
   uniform float clock,power;
   varying float strength;
   void main(){
    float t=clock*(.41+.24*position.z)+position.x*32.;
    vec3 shift=position+vec3(.12*sin(t),.22*cos(.65*t),.1*sin(t*.8));
    vec3 p=mix(source,aim,.62+position.y*.56)+shift*1.48;
    vec4 eye=viewMatrix*vec4(p,1.);
    float d=-eye.z;
    strength=.25*power*smoothstep(.38,1.1,d)*(1.-smoothstep(1.7,5.5,d))*
     (1.-smoothstep(.18,.63,length(shift)))*(.8+.2*sin(t*1.27));
    gl_PointSize=clamp((3.1+position.y)/max(.35,d),1.4,6.);
    gl_Position=projectionMatrix*eye;
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <logdepthbuf_pars_fragment>
   varying float strength;
   uniform vec3 hue;
   void main(){
    #include <logdepthbuf_fragment>
    vec2 p=gl_PointCoord*2.-1.;
    gl_FragColor=vec4(hue,strength*max(0.,1.-dot(p,p)));
    #include <colorspace_fragment>
   }`
 });
 const motes=new Points(geo,material);
 motes.frustumCulled=false;motes.visible=false;
 return motes;
}

function keyLight(scene,sun){
 const light=new SpotLight(0xffffff,0,4,.8,.68);
 const shadow=light.shadow,size=768;
 shadow.mapSize.set(size,size);
 shadow.camera.userData.localFrustum=shadow.getFrustum();
 shadow.camera.near=.12;
 shadow.normalBias=.009;shadow.bias=-.00036;shadow.radius=2.4;
 shadow.intensity=.9;shadow.autoUpdate=false;
 light.castShadow=true;
 scene.add(light);
 const motes=dust(light);
 scene.add(motes);
 let active,previous=0;
 function enable(restore){
  // The daylight pass is a static campus-wide bake. Only update the small
  // local map, including when a door moves or an object leaves the shelf.
  const auto=sun.shadow.autoUpdate,before=scene.onBeforeRender;
  sun.shadow.autoUpdate=false;
  scene.onBeforeRender=function(renderer,...args){
   before.call(this,renderer,...args);
   if(shadow.needsUpdate)renderer.shadowMap.needsUpdate=true;
  };
  restore.push(()=>{
   sun.shadow.autoUpdate=auto;
   scene.onBeforeRender=before;
   light.intensity=0;active=null;shadow.needsUpdate=false;
   motes.visible=false;
  });
 }
 function update(eye,supply,now){
  light.intensity=0;
  motes.visible=false;
  // The stage key reuses the small shadow map during the final sequence.
  const stage=scene.userData.nightStageKey;
  for(let i=stage?.[7]>0?-1:0;i<accents.length;i++){
   const site=i<0?stage:accents[i];
   const [x,y,z,u,v,w,tint,power,reach,angle,range,weak]=site;
   const distance=Math.hypot(x-eye.x,y-eye.y,z-eye.z);
   if(distance>=range||Math.abs(eye.y-y)>(i<0?6:5))continue;
   light.intensity=power*(weak?supply:1)*(1-MathUtils.smoothstep(distance,range*.63,range));
   if(distance<6&&!scene.userData.lowPower){
    motes.visible=true;
    motes.material.uniforms.power.value=light.intensity/power;
    motes.material.uniforms.clock.value=scene.userData.nightLightTime||0;
   }
   if(active!==site){
    light.color.setHex(tint);
    light.distance=reach;light.angle=angle;
    light.position.set(x,y,z);light.target.position.set(u,v,w);
    light.updateMatrixWorld();light.target.updateMatrixWorld();
   }
   if(light.castShadow&&(active!==site||now-previous>100)){
    shadow.needsUpdate=true;previous=now;
   }
   active=site;
   return;
  }
  active=null;
 }
 return {enable,update,setQuality(low){
  light.castShadow=!low;
  shadow.needsUpdate=!low&&!!active;
  if(low&&shadow.map){shadow.map.dispose();shadow.map=null;}
 },dispose(){
  light.removeFromParent();light.dispose();
  motes.removeFromParent();motes.geometry.dispose();motes.material.dispose();
 }};
}

// Cabin panels share the vertex-coloured fittings atlas with the campus.
// Give them a separate shader so the steel changes only during the game.
export function nightCabin(circuit,mesh){
 const m=mesh.material=mesh.material.clone();
 m.customProgramCacheKey=()=> 'night-cabin';
 m.onBeforeCompile=shader=>{
  shader.uniforms.afterHours=circuit.enabled;
  shader.vertexShader='varying vec3 cabPoint;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n cabPoint=position;');
  shader.fragmentShader='uniform bool afterHours; varying vec3 cabPoint;\n'+shader.fragmentShader
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(afterHours){
     if(cabPoint.y>2.18&&diffuseColor.r>.82)totalEmissiveRadiance=vec3(.50,.69,.75);
     else{
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      vec3 look=normalize(vViewPosition);
      float grain=fract(sin(floor(cabPoint.y*1157.))*15831.31)-.5;
      vec3 ray=inverseTransformDirection(reflect(-look,normal),viewMatrix);
      float band=.5+.5*sin(9.*dot(ray,vec3(.68,.12,.64))+.45);
      float edge=pow(1.-abs(dot(normal,look)),3.);
      roughnessFactor=.4+.17*grain;
      metalnessFactor=.36;
      float fromRoof=smoothstep(.36,2.18,cabPoint.y);
      vec3 overhead=vec3(.61,.84,1.)*(.065+fromRoof*.21+.25*max(n.y,0.));
      totalEmissiveRadiance+=diffuseColor.rgb*overhead*(.34+band*.52+edge*.9+grain*.085);
     }
    }`);
 };
}

export function midnight(scene,model,sky,sun){
 const circuit=nightCircuit(model);
 // Keep the light count stable when starting or leaving a night game, since
 // changing that count would recompile all visible material programs.
 const local=keyLight(scene,sun);
 const outdoor=new Color(0x95bddb),indoor=new Color(0xa4c8dc);
 const street=new Color(0x566b87),floor=new Color(0x5d728a);
 const air=new Color(0x172e40),room=new Color(0x142633);
 const dawnSky=new Color(0xf2f5ff),dawnGround=new Color(0xf0c69c),dawnAir=new Color(0xffe5cc);
 const dawnSun=new Color(0xffdcaa);
 const trail=circuit.trail.value;
 let mist,dial,adapt=0,last,previous,restore=[],lastTime=0,previousDawn;
 function switchOn(){
  mist??=haze(scene,circuit);
  dial??=clockDial(scene);
  mist.visible=!scene.userData.lowPower;dial.visible=true;
  local.enable(restore);
  const seen=new Set(),casters=[];
  model.traverse(o=>{
   if(o.receiveShadow&&!o.castShadow&&!o.material?.transparent){
    casters.push(o);o.castShadow=true;
   }
   const m=o.material;
   if(!m||seen.has(m))return;
   seen.add(m);
   // The exterior lettering is restored by the evening switch itself.
   if(m.isMeshBasicMaterial&&o.userData.dmuLettering&&!o.userData.hallLighting&&m.map&&o.name!=='Fittings outside lettering'){
    const saved=m.color.clone();
    restore.push(()=>m.color.copy(saved));
    m.color.multiplyScalar(o.name.startsWith('Lift ')? .64:.22);
   }else if(m.emissive?.getHex()&&!circuit.emitters.has(m)){
    const saved=m.emissiveIntensity;
    restore.push(()=>m.emissiveIntensity=saved);
    m.emissiveIntensity*= /exit|green/i.test(m.name)?.74:.29;
   }
  });
  restore.push(()=>{for(const o of casters)o.castShadow=false;});
 }
 function update(inside,eye,on=!!scene.userData.nightGame){
  const progress=scene.userData.nightGraduation||0;
  circuit.graduation.value=on?progress:1;
  // The normal interior bake can come back once the last bank is lit,
  // before the doors reopen. Preserve the warm sky until the title cut.
  const night=on&&afterHours(scene);
  if(night!==circuit.enabled.value){
   circuit.enabled.value=night;
   if(night)switchOn();
   else{
    mist.visible=dial.visible=false;
    for(const fn of restore)fn();
    restore=[];lastTime=trail.w=0;
   }
   for(const fn of circuit.refresh)fn(night);
  }
  if(!on){last=previous=previousDawn=undefined;return false;}
  const now=performance.now();
  // A partial voltage drop on one bank, with a slower return. Use the game
  // clock so pausing, disabling flash effects or leaving the tab stops it.
  const time=scene.userData.nightLightTime||0,phase=time%17.6;
  const dt=MathUtils.clamp(time-lastTime,0,.12);
  if(time<lastTime)trail.w=0;
  lastTime=time;
  const enemy=scene.userData.nightPursuit;
  if(enemy&&enemy.y>12&&Math.abs(eye.y-enemy.y-1.55)<2){
   // Centre the drop seven metres behind the actor, never ahead of the
   // runner. Looking over one's shoulder cannot reverse its direction.
   const dx=enemy.x-eye.x,dz=enemy.z-eye.z,scale=7/Math.max(.8,Math.hypot(dx,dz));
   trail.x=enemy.x+dx*scale;trail.y=enemy.y+1.55;trail.z=enemy.z+dz*scale;
   trail.w=MathUtils.damp(trail.w,.9+.09*enemy.close,8,dt);
  }else if(trail.w>0){
   trail.w=MathUtils.damp(trail.w,0,2.4,dt);
   if(trail.w<.002)trail.w=0;
  }
  const brownout=.45*MathUtils.smoothstep(phase,6.02,6.4)*(1-MathUtils.smoothstep(phase,6.53,7.44));
  const supply=progress>0?1:1-Math.max(brownout,scene.userData.nightDip||0);
  if(night&&circuit.supply.value!==supply){
   circuit.supply.value=supply;mist.dimmer(supply);
  }
  const dawn=MathUtils.smoothstep(progress,.12,1);
  if(night)local.update(eye,supply,now);
  if(last===undefined)adapt=Number(inside);
  else{
   const dt=Math.min(.1,(now-last)*.001);
   adapt+=(Number(inside)-adapt)*(1-Math.exp(-5.3*dt));
  }
  last=now;
  if(Math.abs(previous-adapt)<.0001&&previousDawn===dawn)return true;
  previous=adapt;previousDawn=dawn;
  scene.fog.color.lerpColors(air,room,adapt).lerp(dawnAir,dawn);
  scene.fog.density=MathUtils.lerp((.018+.015*adapt)*(scene.userData.lowPower?1.5:1),.004-.002*adapt,dawn);
  sky.color.lerpColors(outdoor,indoor,adapt).lerp(dawnSky,dawn);
  sky.groundColor.lerpColors(street,floor,adapt).lerp(dawnGround,dawn);
  sky.intensity=MathUtils.lerp(.229+.088*adapt,1.08+.08*adapt,dawn);
  sun.color.setHex(0xb2ceff).lerp(dawnSun,dawn);
  sun.intensity=MathUtils.lerp(.32-.15*adapt,3.82-2.31*adapt,dawn);
  scene.environmentIntensity=MathUtils.lerp(.024+.005*adapt,.46-.22*adapt,dawn);
  return true;
 }
 return {update,setQuality(low){
  previous=undefined;
  circuit.reflections.value=!low;
  local.setQuality(low);
  if(mist)mist.visible=circuit.enabled.value&&!low;
 },get dawn(){return previousDawn||0;},dispose(){
  update(false,null,false);
  local.dispose();
  if(mist){
   mist.removeFromParent();
   mist.geometry.dispose();mist.material.dispose();mist.dispose();
   dial.removeFromParent();dial.geometry.dispose();dial.material.dispose();
  }
 }};
}
