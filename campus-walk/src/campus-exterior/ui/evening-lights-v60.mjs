import {AdditiveBlending,BoxGeometry,Color,CylinderGeometry,DataTexture,Group,
 InstancedMesh,LinearFilter,Matrix4,MeshBasicMaterial,PlaneGeometry,ShaderMaterial} from 'three';

// One texel per 25 cm. R/G hold warm and cool light, B is the receiving
// level in decimetres. Clip each footprint at the actual facade or field.
function pools(){
 const w=1152,h=832,data=new Uint8Array(w*h*4),map=new DataTexture(data,w,h);
 map.minFilter=map.magFilter=LinearFilter;map.needsUpdate=true;
 function add(x,y,z,r,power,clip,cool=false){
  const cx=(x+176)*4-.5,cz=(z+192)*4-.5;
  for(let j=Math.ceil(cz-4*r);j<=cz+4*r;j++)for(let i=Math.ceil(cx-4*r);i<=cx+4*r;i++){
   const dx=(i-cx)*.25,dz=(j-cz)*.25,q=(dx*dx+dz*dz)/(r*r);
   if(q>=1||clip&&!clip(x+dx,z+dz))continue;
   const k=4*(j*w+i),a=Math.round(255*power*(1-q)**2/(1+2*q)),channel=k+Number(cool);
   data[channel]=Math.min(255,data[channel]+a);
   if(a>data[k+3]){data[k+2]=Math.round(y*10);data[k+3]=a;}
  }
 }
 return {add,map};
}

const spill=/* glsl */`
 if(dmuDusk){
  vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec3 pool=texture2D(dmuPool,(p.xz+vec2(176.,192.))/vec2(288.,208.)).rgb;
  if(dmuGoal>0.){
   vec2 q=p.xz+vec2(117.86,70.325);
   vec2 edge=abs(mat2(.974,-.228,.228,.974)*q)-vec2(34.7,20.55);
   pool.g*=1.+dmuGoal*(1.-smoothstep(0.,2.,max(edge.x,edge.y)));
  }
  float rise=p.y-pool.b*25.5;
  float facing=dot(normal,viewMatrix[1].xyz);
  float weight=1.-smoothstep(.48,2.58,abs(rise));
  irradiance+=PI*weight*clamp(.28+.72*facing,0.,1.)*
   (pool.r*vec3(1.,.732,.445)+pool.g*vec3(.735,.879,1.));
 }`;

// Depth-tested, camera-facing falloff at the diffuser, including walk mode's
// logarithmic depth buffer. The billboard never needs an extra render pass.
export function glow(){
 return new ShaderMaterial({
  transparent:true,depthWrite:false,blending:AdditiveBlending,
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   varying vec2 point;
   varying vec3 hue;
   void main(){
    point=position.xy*2.;hue=instanceColor;
    vec4 center=modelViewMatrix*instanceMatrix[3];
    center.xy+=position.xy*instanceMatrix[0].x;
    gl_Position=projectionMatrix*center;
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <logdepthbuf_pars_fragment>
   varying vec2 point;
   varying vec3 hue;
   void main(){
    #include <logdepthbuf_fragment>
    float d=dot(point,point);
    float falloff=max(0.,1.-d);
    gl_FragColor=vec4(hue,falloff*falloff*(.56/(1.+65.*d)+.064/(1.+6.*d)));
    #include <colorspace_fragment>
   }`
 });
}

export function eveningLights(model){
 const {add,map}=pools(),night={value:false},seen=new Set(),print=new Set();
 const goal=model.userData.fieldLight={value:0};
 function receiver(mesh){
  const m=mesh.material;
  if(!m?.isMeshStandardMaterial||m.transparent||seen.has(m)||mesh.userData.dmuLettering)return;
  seen.add(m);
  const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-outdoor-dusk60';
  m.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.uniforms.dmuPool={value:map};shader.uniforms.dmuDusk=night;shader.uniforms.dmuGoal=goal;
   shader.fragmentShader='uniform sampler2D dmuPool;\nuniform bool dmuDusk;\nuniform float dmuGoal;\n'+shader.fragmentShader
    .replace('#include <lights_fragment_end>',spill+'\n#include <lights_fragment_end>');
  };
  m.needsUpdate=true;
 }
 for(const n of ['DMU_EXTERIOR','Exterior survey v54'])model.getObjectByName(n)?.traverse(receiver);
 model.getObjectByName('한볕뜰 · 수경 시설')?.traverse(receiver);
 model.traverse(o=>{
  if(o.name==='Fittings outside lettering'&&o.material?.isMeshBasicMaterial)print.add(o.material);
 });
 model.traverse(o=>{if(o.userData.dmuPlazaPavers||o.name==='H23 photo pave')receiver(o);});
 model.getObjectByName('DMU_FLOOR_lib-1f')?.traverse(o=>{
  if(/^Plan (outdoorTile|tile|oak|e9e7e0|444a4d|veneerd8bb8e|aaa79b)$/.test(o.material?.name))receiver(o);
 });

 const round=[],boxes=[],halos=[];
 function lamp(x,y,z,r,h,size,cool=false){
  round.push([x,y,z,r,h,r,cool]);
  halos.push([x,y-h*.5-.012,z,size,size,size,cool]);
 }
 // Square glazed lantern on the sloping main gate's granite post.
 boxes.push([96.309,7.62,-27.061,.856,1.02,.848,true,.242]);
 halos.push([96.309,7.62,-27.061,4.7,4.7,4.7,true]);
 add(96.309,4.33,-27.061,6.2,.47,(x,z)=>x>95.66+.246*(z+27.06),true);
 // Plaza lanterns, the path above the stands and the upper Hall 7 court.
 // Diffuse spill from the library along the covered tables. Let the
 // reflected furniture carry the colour into the adjacent water channel.
 for(const z of [-28.65,-26.26,-23.78,-21.53]){
  add(-11.75,13.17,z,4.85,.123,(u,v)=>v> -30.52&&v< -19.89);
 }
 for(const [x,y,z] of [[61.70,16.23,-62.20],[17.61,16.97,-64.64],[.09,16.97,-64.64],[59.65,16.97,-48.05]]){
  lamp(x,y,z,.123,.225,2.9);
  add(x,y-4.05,z,7.7,.52,(u,v)=>v> -67.9&&u<63.2);
 }
 for(const [x,z] of [[-147.657,-109.675],[-131.304,-105.91],[-110.641,-101.152],[-92.028,-96.867]]){
  lamp(x,17.77,z,.147,.032,2.65);
  add(x,12.48,z,7.8,.55,(u,v)=>v-.23*u> -78.8);
 }
 for(const [x,y,z] of [[-146.36,25.33,-150.68],[-133,25.091,-176],[-135.59,25.145,-160.95]]){
  lamp(x,y,z,.184,.22,2.75,true);
  add(x,y-3.56,z,6.35,.41,u=>u> -147.3,true);
 }
 lamp(-136.24,22.196,-138.105,.18,.029,2.6);
 add(-136.24,17.87,-138.105,5.75,.44,(u,v)=>v> -141.5);

 // The four paired floodlights point into the pitch on its 13° grid.
 for(const [x,z] of [[-148.49,-55.237],[-131.02,-51.117],[-113.66,-47.05],[-96.077,-42.933]]){
  for(const side of x> -100?[-1,0,1]:[-1,1]){
   const u=x+.66*side,v=z+.155*side;
   boxes.push([u+.023,28.03,v-.097,.53,.36,.085,true,-.227]);
   halos.push([u+.048,27.97,v-.205,4.6,4.6,4.6,true]);
  }
  add(x+4.2,12.41,z-18.2,27,.245,(u,v)=>{
   const a=.9748*u+.222*v,b=.9748*v-.222*u;
   return a> -167.2&&a< -88.2&&b> -63.65&&b< -16.7;
  },true);
 }

 // Recessed fixtures below the surveyed entry soffits, H3, H4, H5 and H8.
 function entry(centres,y,r,ground,clip){
  for(const [x,z] of centres){lamp(x,y,z,r,.016,1.18+2*r);add(x,ground,z,3.55+2*r,.32+.24*r,clip);}
 }
 entry([[7.55,-65.54],[11.67,-65.54]],15.113,.792,12.96,(x,z)=>z> -67.83);
 entry([-84.91,-82.22,-79.53,-76.84].map(z=>[62.95,z]),15.258,.082,12.1,x=>x>62.53);
 entry([-53.64,-54.9,-56.16].map(x=>[x,-90.26]),15.403,.043,12.8,(x,z)=>z< -89.29);
 entry([[-45.87,-53.78],[-44.47,-53.56],[-45.87,-51.19],[-44.37,-49.86]],15.461,.058,12.93,
  (x,z)=>x> -46.25&&z> -56.36&&z< -49.11+Math.max(0,x+43.48)*.76);
 entry([[-40.369,-93.55],[-43.242,-94.199]],15.812,.0855,12.77,(x,z)=>z> -94.51+.225*(x+41.32));
 entry([[-85.504,-33.747],[-85.787,-31.946],[-83.226,-34.604],[-83.499,-33.237],[-84.239,-29.341]],16.003,.066,12.54,
  (x,z)=>.974*(x+104.8)+.225*(z+39.7)>19.62||.974*(z+39.7)-.225*(x+104.8)>2.78);
 // P07 / P09, two square downlights under the studio sign.
 for(const [x,z] of [[-26.026,-95.911],[-23.898,-95.489]]){
  boxes.push([x,15.469,z,.09,.018,.10,false,-.1955]);
  halos.push([x,15.44,z,1.14,1.14,1.14]);
  add(x,12.83,z,3.35,.29,(u,v)=>v> -96.59+.198*(u+27.76));
 }

 // E181232 / E181241. The centre tables retain four square dark bases.
 for(const x of [18.692,24.292,29.892,35.492]){
  boxes.push([x,1.106,5.59,.144,.148,.137]);
  halos.push([x,1.106,5.59,2.15,2.15,2.15]);
  add(x,.14,5.59,2.55,.64);
 }
 // Concealed strips under the terrace counters and along the low wall.
 for(const x of [20.63,30.63]){
  boxes.push([x,.715,7.174,7.47,.026,.038]);
  for(const u of [x-3.61,x+3.61]){
   boxes.push([u,.883,7.395,.148,.215,.148]);
   halos.push([u,.945,7.31,1.45,1.45,1.45]);
   add(u,.09,7.19,2,.48);
  }
  for(let i=-5;i<=5;i++)add(x+.665*i,.03,6.96,1.69,.34);
 }
 for(const x of [16.23,19.03,21.83,24.63,27.43,30.23]){
  boxes.push([x,.714,2.106,.864,.018,.033]);
  add(x,.04,2.34,2.47,.44,(u,v)=>v>1.25);
 }
 const group=new Group();
 group.name='Outdoor evening lamps';group.visible=false;
 group.matrix.copy(model.matrixWorld).invert();group.matrixAutoUpdate=false;
 function batch(geometry,rows,material){
  const mesh=new InstancedMesh(geometry,material,rows.length),matrix=new Matrix4();
  mesh.userData.dmuLettering=true;
  rows.forEach(([x,y,z,w,h,d,cool,yaw=0],i)=>{
   mesh.setMatrixAt(i,matrix.makeRotationY(yaw).scale({x:w,y:h,z:d}).setPosition(x,y,z));
   mesh.setColorAt(i,new Color(cool?0xd9eeff:0xffe3b2).multiplyScalar(material.isShaderMaterial?1:1.55));
  });
  group.add(mesh);
  return mesh;
 }
 const core=new MeshBasicMaterial({toneMapped:false});
 batch(new CylinderGeometry(1,1,1,16),round,core);
 batch(new BoxGeometry(),boxes,core);
 const bloom=batch(new PlaneGeometry(),halos,glow());
 model.add(group);group.updateMatrixWorld(true);
 return (enabled,low)=>{
  night.value=group.visible=!!enabled;
  bloom.visible=!low;
  for(const m of print)m.color.setScalar(enabled ? .26 : 1);
 };
}
