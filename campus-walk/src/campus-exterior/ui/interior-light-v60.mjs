import {Box3,Color,Data3DTexture,DataTexture,LinearFilter,LinearMipmapLinearFilter,RedFormat,RGFormat,Vector3} from 'three';
import {nightCabin,nightCircuit,nightFalloff,nightFixture} from './night-light.mjs';
import {isIOS,releaseCanvas} from './ios-compat.js';

// The fitted lamps are batches of disconnected fixtures. Weld the duplicated
// face corners for the light calculation only, without touching any indices.
function fixtures(mesh){
 const {index,attributes:{position:p}}=mesh.geometry;
 const points=new Map(),parents=new Int32Array(p.count),boxes=new Map(),v=new Vector3();
 const at=i=>index?index.getX(i):i;
 const root=i=>{while(parents[i]!==i)i=parents[i];return i;};
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
  const key=Math.round(v.x*1000)+','+Math.round(v.y*1000)+','+Math.round(v.z*1000);
  if(!points.has(key))points.set(key,i);
  parents[i]=points.get(key);
 }
 for(let t=0;t<(index?.count??p.count);t+=3){
  const a=root(at(t));
  parents[root(at(t+1))]=a;parents[root(at(t+2))]=a;
 }
 for(let i=0;i<p.count;i++){
  const k=root(i);
  if(!boxes.has(k))boxes.set(k,new Box3());
  boxes.get(k).expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld));
 }
 return {boxes,root};
}

// Bake once per storey. Short radii distinguish the close pairs at the
// entrances from broad strip lights. The extra height axis keeps light on the
// walls and furniture at the correct level and isolates overlapping floors.
function field(box,circuit){
 const size=box.getSize(new Vector3()),origin=box.min;
 const density=isIOS?1.6:3.2;
 const nx=Math.min(isIOS?128:252,Math.ceil(size.x*density)),nz=Math.min(isIOS?128:252,Math.ceil(size.z*density));
 const ny=Math.min(isIOS?8:12,Math.ceil(size.y*(isIOS?1.2:1.85)));
 const step=size.clone().divide(new Vector3(nx,ny,nz));
 const bytes=new Uint8Array(nx*nz*ny*4),map=new Data3DTexture(bytes,nx,nz,ny);
 map.minFilter=map.magFilter=LinearFilter;
 map.needsUpdate=true;
 const lamps=[];
 function light(x,y,z,color,power,spread,reach,glow=0,hue=color,level=.38){
  lamps.push({x,y,z,color,power,spread,reach,glow,hue,level});
  paint(x,y,z,color,power,spread,reach,glow);
 }
 circuit.refresh.push(on=>{
  bytes.fill(0);
  for(const {x,y,z,color,power,spread,reach,glow,hue,level} of lamps){
   if(on&&!level)continue;
   paint(x,y,z,on?hue:color,power*(on?level:1),spread,reach,glow);
  }
  map.needsUpdate=true;
 });
 function paint(x,y,z,color,power,spread,reach,glow){
  const px=x-origin.x,py=y-origin.y,pz=z-origin.z;
  for(let j=0;j<ny;j++){
   const dy=py-(j+.5)*step.y;
   if(dy>reach||dy<-.7)continue;
   const radius=spread+Math.max(0,dy)*.55;
   const x0=Math.max(0,Math.floor((px-radius)/step.x)),x1=Math.min(nx,(px+radius)/step.x);
   const z0=Math.max(0,Math.floor((pz-radius)/step.z)),z1=Math.min(nz,(pz+radius)/step.z);
   const inv=1/(radius*radius);
   const intensity=power*Math.min(1,1+dy/.7,2.5*(1-dy/reach))/(1+.12*dy*dy);
   for(let k=z0;k<z1;k++){
    const dz=(k+.5)*step.z-pz;
    for(let i=x0;i<x1;i++){
     const dx=(i+.5)*step.x-px;
     const w=1-(dx*dx+dz*dz)*inv;
     if(w<=0)continue;
     const q=w*w*intensity,b=4*(i+nx*(k+nz*j));
     bytes[b]+=Math.round((255-bytes[b])*q*color.r);
     bytes[b+1]+=Math.round((255-bytes[b+1])*q*color.g);
     bytes[b+2]+=Math.round((255-bytes[b+2])*q*color.b);
     if(glow)bytes[b+3]+=Math.round((255-bytes[b+3])*q*glow);
    }
   }
  }
 }
 return {light,uniforms:{roomLight:{value:map},roomMin:{value:origin},roomSpan:{value:size},afterHours:circuit.enabled,nightTrail:circuit.trail}};
}

// V01/V28 rings and triangles, P15 twin spots, V04 and V07 strip lights.
// Only map the observed polished aisles. Bounds in world metres followed by
// texels/m, luminaire elevation(s), reflection strength and a mip bias.
const aisles={
 '1h-4f':[42,-30,32,16,32,16.27,16.49,.66,.65],
 '3h-1f':[-10,-79,66,12,21,16.14,0,.58,.9],
 '6h-1f':[-155,-128,81,25,15,15.5,0,.38,1.55]
};
function reflectedLights(meshes,settings,night=false){
 const [x,z,w,h,basePpm,y,y2,strength,bias]=settings;
 const ppm=isIOS?Math.max(4,Math.round(basePpm*.5)):basePpm;
 const width=Math.max(1,Math.round(w*ppm)),height=Math.max(1,Math.round(h*ppm));
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const data=new Uint8Array(width*height*(y2?2:1));
 if(ctx){
  ctx.setTransform(ppm,0,0,ppm,-x*ppm,-z*ppm);
  const a=new Vector3(),b=new Vector3(),c=new Vector3();
  for(const mesh of meshes){
   if(y2&&mesh.material.name==='Plan lamp')continue;
   const {index,attributes:{position:p}}=mesh.geometry;
   const vertex=(v,i)=>v.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
   const second=y2&&mesh.material.name!=='Plan hqRing';
   ctx.fillStyle=second?'#0f0':'#f00';
   ctx.beginPath();
   for(let i=0;i<(index?.count??p.count);i+=3){
    if(night&&!mesh.geometry.attributes.nightFlux.getX(index?index.getX(i):i))continue;
    vertex(a,i);vertex(b,i+1);vertex(c,i+2);
    if(Math.abs(a.y-(second?y2:y))>.18||(b.x-a.x)*(c.z-a.z)<=(c.x-a.x)*(b.z-a.z))continue;
    ctx.moveTo(a.x,a.z);ctx.lineTo(b.x,b.z);ctx.lineTo(c.x,c.z);ctx.closePath();
   }
   ctx.fill();
  }
  const rgba=ctx.getImageData(0,0,width,height).data;
  for(let i=0,j=0;i<rgba.length;i+=4){
   data[j++]=rgba[i]*rgba[i+3]/255;
   if(y2)data[j++]=rgba[i+1]*rgba[i+3]/255;
  }
 }
 releaseCanvas(canvas);
 const map=new DataTexture(data,width,height,y2?RGFormat:RedFormat);
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 return {fixtureMask:{value:map},fixtureBounds:{value:[x,z,w,h]},fixtureParams:{value:[y,y2,strength,bias]}};
}

function illuminate(m,uniforms,polished){
 m.customProgramCacheKey=()=>polished?'dmu-lobby-reflection':'dmu-room-light';
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader='varying vec3 roomPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\n roomPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader=`
   ${nightFalloff}
   varying vec3 roomPoint;
   uniform highp sampler3D roomLight;
   uniform bool afterHours;
   uniform vec3 roomMin,roomSpan;
   uniform sampler2D fixtureMask;
   uniform bool fixtureReflections;
   uniform vec4 fixtureBounds,fixtureParams;
  `+shader.fragmentShader.replace('#include <lights_fragment_maps>',`
   #include <lights_fragment_maps>
   vec3 nRoom=inverseTransformDirection(normal,viewMatrix);
   vec4 localLight=texture(roomLight,((roomPoint-roomMin)/roomSpan).xzy);
   if(afterHours)localLight*=lampPower(roomPoint);
   irradiance+=localLight.rgb*(2.8+0.65*nRoom.y);
   reflectedLight.indirectDiffuse+=localLight.a*vec3(.023,.06,.19);
   ${polished?`
    vec3 ray=roomPoint-cameraPosition;
    if(fixtureReflections && nRoom.y>.9 && ray.y<-.05 && dot(ray,ray)<196.){
     vec2 slope=ray.xz/-ray.y;
     vec2 offset=roomPoint.xz-fixtureBounds.xy;
     vec2 uv=(offset+slope*(fixtureParams.x-roomPoint.y))/fixtureBounds.zw;
     float gleam=texture2D(fixtureMask,uv,fixtureParams.w).r;
     if(afterHours)gleam*=lampPower(roomPoint+vec3(slope.x,1.,slope.y)*(fixtureParams.x-roomPoint.y));
     if(fixtureParams.y>0.){
      uv=(offset+slope*(fixtureParams.y-roomPoint.y))/fixtureBounds.zw;
      gleam+=texture2D(fixtureMask,uv,fixtureParams.w).g;
     }
     float shine=(1.-smoothstep(6.,14.,length(ray)))*fixtureParams.z*(1.-.62*roughnessFactor);
     vec3 tint=afterHours?vec3(.51,.77,.96):vec3(1.,.94,.84);
     reflectedLight.indirectSpecular+=tint*gleam*shine;
    }`:''}
  `);
 };
}

const emitter=/^(Plan (lamp|hqRing|hqDownlight|libCafeGlobe|boothLight|certificateShade)|lamp|light|Campus Commons  lamp|HQ-review-bayLight|photo-h1-abulb|h4-central-photo(strip|globe)|H3 rear photo bulb|H8 public shell lens|d-lounge(warmStrip|opal))$/;
function lampColor(id,name){
 if(name==='Plan boothLight')return 0x62bcff;
 if(/bayLight|abulb|Globe|globe|Shade|warmStrip|photostrip|^lamp$/.test(name))return 0xffd798;
 if(id==='4h-6f'||id==='3h-1f'||id.startsWith('inside8'))return 0xf3f7ff;
 if(id.startsWith('lib-')||id==='1h-4f')return 0xffefd7;
 return 0xfff7eb;
}

export async function finishRoomLights(model,pause){
 const circuit=nightCircuit(model);
 model.updateMatrixWorld(true);
 const floors=[];
 model.traverse(node=>{if(node.userData.dmuFloor)floors.push(node);});
 let last=performance.now();
 for(const floor of floors){
  const id=floor.userData.dmuFloor;
  const lamps=[],surfaces=new Set();
  floor.traverse(mesh=>{
   let m=mesh.material;
   if(!mesh.isMesh||!m.isMeshStandardMaterial||m.transparent||!m.visible||mesh.userData.dmuLettering)return;
   for(let o=mesh;o!==floor;o=o.parent)if(o.userData.dmuWashroom)return;
   if(m.vertexColors){
    if(mesh.name.startsWith('Lift '))return nightCabin(circuit,mesh);
    if(!mesh.name.startsWith('Fittings '))return;
    m=mesh.material=m.clone(); // Shared by the printed cases across all floors.
   }
   if(emitter.test(m.name))lamps.push(mesh);
   else if(!m.emissive.getHex()&&m.metalness<.55&&m.roughness>.08)surfaces.add(m);
  });
  if(!lamps.length)continue;
  const {light,uniforms}=field(new Box3().setFromObject(floor),circuit);
  for(const mesh of lamps){
   const m=mesh.material,color=new Color(lampColor(id,m.name));
   m.emissive.copy(color);m.emissiveIntensity=1.55;
   const p=new Vector3(),s=new Vector3();
   const {boxes,root}=fixtures(mesh);
   const {flux,hue}=nightFixture(circuit,mesh,boxes,root);
   for(const [key,b] of boxes){
    b.getCenter(p);b.getSize(s);
    const span=Math.max(s.x,s.z);
    if(span<.02||s.y>.7)continue;
    const longX=s.x>s.z,length=Math.max(0,span-.8);
    const count=1+Math.ceil(length/1.3);
    const power=span<.2?.48:span<.65?.67:.78;
    for(let i=0;i<count;i++){
     const d=length*(i/(count-1||1)-.5);
     light(p.x+(longX?d:0),p.y,p.z+(longX?0:d),color,power,span<.2?.72:1.3,6.5,0,hue,flux[key]/255);
    }
   }
  }
  // V14 / V26 / V12 and the history gallery stills. These screens, display
  // cases and accent lamps light the immediately adjacent finishes only.
  if(id==='1h-1f'){
   for(const x of [56.62,58.26])light(x,2.58,-12.08,new Color(0xffe1a9),.9,.54,2.15);
   light(62.5,2.6,-15.54,new Color(0xffce35),.78,1,3.4);
   light(55.75,.78,-15.69,new Color(0x456bff),.79,.95,1.35,.42);
   for(const z of [-17.75,-16.74,-15.73])light(38.71,1.92,z,new Color(0x4387ff),.82,1.12,2.5,.88);
  }
  if(id==='lib-1f')for(const x of [32,33.5,35])light(x,1.95,-19.3,new Color(0x3a68ff),.86,1.65,2.9,1);
  // P70. Keep the blue spill at the shop-facing LED surface, clear of
  // the timber pier and the glass doors on the other side of the soffit.
  if(id==='inside8f1')for(let i=-2;i<=2;i++)light(-103.39+i*1.1,2.62,-47.22+i*.25,new Color(0x9e8dff),.7,1.06,4.8,.3);
  if(aisles[id]){
   uniforms.fixtureReflections=circuit.reflections;
   Object.assign(uniforms,reflectedLights(lamps,aisles[id]));
   const day=uniforms.fixtureMask.value.image.data;
   let night;
   circuit.refresh.push(on=>{
    if(on)night??=reflectedLights(lamps,aisles[id],true).fixtureMask.value.image.data;
    uniforms.fixtureMask.value.image.data=on?night:day;
    uniforms.fixtureMask.value.needsUpdate=true;
   });
  }
  for(const m of surfaces)illuminate(m,uniforms,aisles[id]&&(/^Plan (tile|neutralFloor|hqPolishedFloor)$/.test(m.name)||
   (id==='6h-1f'&&!m.name&&m.map&&m.roughness<.4)));
  if(performance.now()-last>32){
   await pause();
   last=performance.now();
  }
 }
}
