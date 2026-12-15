import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three';

// The survey shells batch triangles by colour. Keep those batches intact:
// the visibility cuts, collision checks and moving doors depend on their indices.
// Units here are metres, estimated from the openings and course counts in the photos.
const finishes=new Map();
function register(kind,keys){
 for(const rgb of keys.split(' '))finishes.set(rgb,kind);
}
// P26–29. The pink granite slabs and the west wall in P05 already have
// individual panel gaps modelled in 3D. Don't project a second grid over them.
register(1,'192_168_156 192_168_144 192_156_144 204_168_156 156_132_132 180_144_132 180_156_144');
register(2,'156_96_84 144_96_84 180_132_120 144_108_96 156_120_108');
register(3,'192_192_180 204_192_180 180_180_168 180_168_156 168_156_144 192_192_192');
register(4,'204_156_108');
register(5,'216_216_216 180_192_180 168_168_168 180_192_192');
register(9,'204_216_204 192_204_192 228_204_168');
register(6,'72_84_84 84_84_96 60_72_72 84_96_96 132_144_144 144_144_144');
register(7,'228_168_132 168_108_84');
register(8,'168_168_156 132_132_120 204_204_192 180_168_144 204_192_168 192_192_156');
register(11,'132_120_108');
register(12,'108_108_96');

// One linear, mipmapped grain field shared by stone, concrete, clay and metal.
// RGB supplies inclusions and small slopes. Bake the distance to the stone
// joints of the stair retaining wall once in alpha instead of per fragment.
function grainField(){
 const data=new Uint8Array(256*256*4);
 let seed=125028;
 for(let i=0;i<data.length;i++){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  data[i]=seed>>>24;
 }
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const u=x/32,v=y/32;
  let nearest=10,next=10;
  for(let j=(y>>5)-1;j<=(y>>5)+1;j++)for(let i=(x>>5)-1;i<=(x>>5)+1;i++){
   const s=((j&7)*8+(i&7))*4;
   const dx=i+.1+data[s]/320-u,dy=j+.1+data[s+1]/320-v,d=dx*dx+dy*dy;
   if(d<nearest){next=nearest;nearest=d;}
   else if(d<next)next=d;
  }
  data[(y*256+x)*4+3]=Math.min(255,(next-nearest)*470);
 }
 const map=new DataTexture(data,256,256);
 map.wrapS=map.wrapT=RepeatWrapping;
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 return map;
}

const varyings=`
varying vec3 vMasonryPos;
varying vec3 vMasonryNormal;
`;
const surface=`
uniform int masonryFinish;
uniform sampler2D masonryGrain;
void shadeWall(inout vec3 tint,inout vec3 viewNormal,inout float rough,inout float metal){
 vec3 p=vMasonryPos;
 vec3 n=normalize(vMasonryNormal);
 // Shared base batches also carry pavement and distant neighbourhood walls.
 if(abs(n.y)>=.35||p.x< -168.||p.x>116.||p.z< -193.||p.z>9.||
    (p.z> -20.&&p.x< -3.)||(p.z< -122.&&p.x> -67.))return;
 bool across=abs(n.z)>=abs(n.x);
 vec3 tangent=normalize(vec3(n.z,0.,-n.x));
 tangent*=across?sign(n.z):-sign(n.x);
 vec2 uv=vec2(dot(p,tangent),p.y);
 vec2 footprint=max(fwidth(uv),vec2(.0002));
 float pixel=max(footprint.x,footprint.y);
 int k=masonryFinish;
 // P29. The entrance return at the fourth-floor cut exposes the wall
 // backing. Continue the actual slab pitch from the courses above it.
 bool ramp=k==11&&p.x>62.48&&p.x<62.56&&p.z< -29.55&&p.z> -36.96&&p.y>13.47&&p.y<16.63;
 if(k==11&&!ramp)return;
 if(ramp){
  tint=vec3(.527,.392,.332);
  uv=vec2(p.z+36.93,p.y-12.918);
 }
 bool plinth=k==1&&p.z< -37.07&&p.x>62.4&&p.y>12.8&&p.y<13.93;
 if(plinth){
  tint=mix(tint,vec3(.505,.36,.312),.64);
  uv.y-=12.91;
 }
 bool hall8=p.x< -73.&&p.z> -47.&&p.y<16.;
 float transverse=dot(p.xz-vec2(-99.85,-31.10),vec2(-.22495,.97437));
 bool retaining=hall8&&(k==8||k==12)&&abs(transverse-4.51)<.16&&p.x> -116.&&p.x< -84.;
 if(k==12&&!retaining)return;
 bool hall3=p.x> -42.&&p.x<63.&&p.z< -64.&&p.z> -91.;
 bool hall5=p.x> -62.&&p.x< -1.&&p.z< -92.;
 bool brick=k==2;
 bool granite=k==1||ramp;
 bool coated=k==4||k==5||k==7||k==9||(k==8&&hall3)||(k==3&&hall5);
 bool stone=k==3&&!hall8&&!hall5;
 // Brushed aluminium jambs keep a satin finish. Their narrow faces
 // need neither stone relief nor the four wall texture lookups.
 if(k==6){rough=.38;metal=.55;return;}
 // P08, P13, P23, P29. Read the fine aggregate only while it resolves.
 // Slow changes in firing colour, runoff and mineral patches remain at
 // street distance. Offset the vertical wash to break up repeated bands.
 vec4 clouds=texture2D(masonryGrain,mat2(.003,.0017,-.0017,.003)*uv)-.5;
 vec4 flecks=texture2D(masonryGrain,mat2(.036,-.019,.019,.036)*uv)-.5;
 vec4 wash=texture2D(masonryGrain,uv*vec2(.032,.0017)+clouds.rg*.002)-.5;
 vec4 fine=vec4(0.),grains=vec4(0.);
 if(pixel<.033){
  grains=texture2D(masonryGrain,mat2(.42,.25,-.25,.42)*uv)-.5;
  if(pixel<.011)fine=texture2D(masonryGrain,uv*1.64)-.5;
 }
 float streak=max(0.,wash.r+.37*wash.g-.086);
 float patina=clouds.g*.11+flecks.b*.12+flecks.r*.055-streak*(hall8?.32:.17);
 float grain=.55*fine.r+.35*grains.r+.1*flecks.g;
 vec2 slope=vec2(0.);
 rough=granite?.57:brick?.82:coated?.43:.78;
 metal=coated?.20:.015;
 if(granite||stone){
  if(granite)tint*=vec3(1.015,1.047,1.045);
  tint*=1.+patina+.58*grain+.36*smoothstep(.22,.4,grains.g)-.54*smoothstep(.23,.44,grains.b);
  tint+=vec3(.028,.008,-.021)*grains.r;
 }else if(coated){
  tint*=1.+.68*patina+.058*fine.r-.095*streak;
 }else{
  tint*=1.+patina+.30*grain-.22*smoothstep(.29,.46,grains.b);
 }
 // P23/P08/P44 and V23: stretcher bond. P05/P13: long pressed
 // terracotta strips and silver cassettes with narrow recessed joints.
 if(brick||stone||(k==5&&!hall5)||k==7||(k==8&&hall3)||ramp||plinth){
  vec2 pitch=brick?vec2(.208,.078):ramp?vec2(1.298,.933):plinth?vec2(.76,.52):
             stone?vec2(.92,.61):k==7?vec2(1.38,.48):vec2(1.52,.61);
  vec2 course=uv/pitch;
  if(brick)course.x+=.5*mod(floor(course.y),2.);
  vec2 side=fract(course)-.5;
  vec2 edge=(.5-abs(side))*pitch;
  float halfWidth=brick?.005:ramp?.014:.0041;
  // Exact subpixel coverage of a straight joint. Applying a second
  // width fade made the mortar disappear a few metres from the wall.
  vec2 seam=clamp((halfWidth+.5*footprint-edge)/footprint,vec2(0.),min(vec2(1.),2.*halfWidth/footprint));
  float nearFace=1.-smoothstep(.24,.81,max(footprint.x/pitch.x,footprint.y/pitch.y));
  float joint=max(seam.x,seam.y)*nearFace;
  vec2 variation=textureLod(masonryGrain,(floor(course)+.5)/256.,0.).rg-.5;
  tint*=1.+variation.x*(brick?.56:.12)*nearFace;
  if(brick){
   // P08/P23 show brown fired clay with a pale sand-cement bed.
   tint*=vec3(.78,.89,.87)+vec3(.25,.081,-.073)*variation.y*nearFace;
   tint*=1.-.33*smoothstep(.27,.48,variation.y)*nearFace;
   tint=mix(tint,vec3(.34,.305,.264)*(1.+.24*grain),mix(.143,joint,nearFace)*.91);
  }else tint*=1.-joint*(stone?.47:.65);
  // Fine relief fades to a filtered line before it falls below a pixel.
  vec2 bevel=1.-smoothstep(vec2(.0002),vec2(.0045),abs(edge-halfWidth));
  slope+=sign(side)*bevel*(brick?.42:.24)*(1.-smoothstep(.003,.019,pixel));
  rough=mix(rough,.9,joint);
 }
 // P65 and P68. Existing H8 stair returns already have raised tie discs.
 // Give only the adjacent unmarked poured faces a recessed form-tie pattern.
 if(retaining){
  vec2 stoneUV=uv/vec2(3.8,2.45)+flecks.rg*.014;
  float ridge=texture2D(masonryGrain,stoneUV).a;
  float lip=smoothstep(.025,.27,ridge);
  float mineral=texture2D(masonryGrain,uv*.019).r-.5;
  tint=vec3(.124,.121,.108)*(.58+.28*lip+.31*ridge+.49*grain+.41*mineral+patina*1.65);
  slope+=flecks.rg*(.64-.33*lip);
 }else if(hall8&&(k==3||k==8)&&(transverse<.14||transverse>3.72)){
  vec2 d=mod(uv,vec2(.60,.48))-vec2(.30,.24);
  float tie=(1.-smoothstep(.013,.019+pixel,length(d)))*(1.-smoothstep(.014,.047,pixel));
  tint*=1.-tie*.56;
  slope+=d*tie*12.;
 }
 if(brick||k==4){
  float ground=hall5||k==4?12.72:p.x< -115.?21.5:10.;
  float wet=1.-smoothstep(.02,.43,abs(p.y-ground)+flecks.g*.10);
  tint*=1.-wet*(.23+wash.r*.13);
  rough-=wet*.125;
 }
 slope+=(fine.gb+.48*grains.gb)*(granite?.24:brick?.21:coated?.024:.13);
 viewNormal=normalize(viewNormal+mat3(viewMatrix)*(tangent*slope.x+vec3(0.,slope.y,0.)));
 rough=clamp(rough+.13*grains.b+.09*flecks.r,.23,.98);
}
`;

function coat(material,kind,grain){
 const compile=material.onBeforeCompile,baseKey=material.customProgramCacheKey();
 if(!Object.hasOwn(material,'onBeforeCompile'))material.userData.paintFinish='masonry'+kind;
 material.onBeforeCompile=function(shader,renderer){
  compile.call(this,shader,renderer);
  shader.uniforms.masonryFinish={value:kind};
  shader.uniforms.masonryGrain={value:grain};
  shader.vertexShader=varyings+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   vMasonryPos=(modelMatrix*vec4(transformed,1.)).xyz;
   vMasonryNormal=inverseTransformDirection(transformedNormal,viewMatrix);
  `);
  shader.fragmentShader=varyings+shader.fragmentShader
   .replace('#include <common>','#include <common>\n'+surface)
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    shadeWall(diffuseColor.rgb,normal,roughnessFactor,metalnessFactor);
   `);
 };
 material.customProgramCacheKey=()=>baseKey+'|masonry60';
 material.needsUpdate=true;
}

export function finishMasonry(model){
 const shell=model.getObjectByName('DMU_EXTERIOR');
 if(!shell)return 0;
 const grain=grainField(),coated=new Set();
 function finish(o,kind){
  const m=o?.material;
  if(!kind||!m?.isMeshStandardMaterial||m.transparent||coated.has(m))return;
  // P08. The four earlier painted trial faces and entry returns share a
  // material. Replace their low-resolution pattern with the new clay finish.
  if(o.userData.dmuCampusMasonryV42){m.map=null;m.color.setHex(0x895545);}
  if(m.map)return;
  coat(m,kind,grain);coated.add(m);
 }
 shell.traverse(o=>{
  const key=/^exterior_(\d+_\d+_\d+)@1$/.exec(o.name);
  if(key)finish(o,finishes.get(key[1]));
  if(o.userData.dmuCampusMasonryV42)finish(o,2);
 });
 model.getObjectByName('Exterior survey v54')?.traverse(o=>{
  if(o.userData.dmuCampusMasonryV42)finish(o,2);
  else if(/H8 (stair side|landing return|stair pier|outer pier)|H7 (projecting sill|tower return)/.test(o.name))finish(o,10);
  else if(/Terrace (return|beam|pier)|Retaining wall cap|H1 plaza parapet|H2 (raised bed|landing cheek)|4H lift front sill/.test(o.name))finish(o,3);
  else if(/H[1678] (mullion|canopy flange|parking post|post|rail|handrail|turn column)/.test(o.name))finish(o,6);
 });
 return coated.size;
}
