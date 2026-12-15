import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three';

// The shell is batched by colour, so one draw can include paving, parapets
// and vertical walls. Keep the survey triangles and walking masks intact.
const plaza=1,path=2,basket=3,landing=4,asphalt=5,deck=6,turf=7,lawn=8,
 court=9,stone=10,soil=11,terrain=12,alley=13,yard=14,stairs=15,inlays=16,h7bed=17;
const finishes=new Map();
function add(kind,ids){
 for(const id of ids.split(' '))finishes.set('exterior_'+id+'@1',kind);
}
add(plaza,'156_156_156 156_156_144 180_168_168 156_144_120 180_168_144 180_144_120 168_132_120');
add(inlays,'204_204_192');
add(path,'120_120_108 156_156_132');
add(basket,'168_156_132 120_96_72');
add(landing,'204_192_168 192_156_144 204_192_180 192_180_156 144_144_144');
add(asphalt,'96_108_108 108_108_108 72_72_72 96_84_84 192_108_84 84_108_144');
add(deck,'168_144_120 156_132_108');
add(turf,'72_84_72 84_96_60');
add(lawn,'120_132_60');
add(court,'84_108_132 108_132_156');
add(stone,'180_168_156 108_96_72');
add(soil,'180_168_132 96_96_72 132_108_72');
add(terrain,'168_168_156');
add(yard,'168_144_108 132_120_96 108_96_96 84_84_72 120_108_84 108_96_84');
add(h7bed,'120_96_84');

function surface(mesh){
 const n=mesh.name.replace('Exterior fittings · ','');
 if(mesh.userData.dmuPlazaPavers||n==='Tree surround')return plaza;
 if(n==='H23 photo pave')return alley;
 if(n==='H7 court paving')return stone;
 if(n==='H3 east walk')return basket;
 if(/^(Field paving|4H graded field paving|H8 pavement infill)$/.test(n))return path;
 if(/^(Library landing|Library access ramp|H8 second landing|H1 paving|5H stone apron|Ground floor reveal|Hall 4 · field-side stone approach and landing)$/.test(n))return landing;
 if(/^(H3 asphalt repair|H3 rear apron|Rear court|Gyeongin-ro)$/.test(n))return asphalt;
 if(n==='Terrace planter')return lawn;
 if(/^(H7 planted bank|H7 stair bed soil|H2 topsoil|H8 planting bed|H4 potting soil|Field bed)$/.test(n))return soil;
 if(/^(H7 granite tread|Granite tread|H8_west_stone_nosings_v42|H3 east step|H7 shutter apron|Lower landing)$/.test(n))return stairs;
 return finishes.get(n);
}

// A single repeating sheet supplies mineral chips, stains and the elongated
// fibres in the two kinds of grass. Alpha contains fallen ginkgo fans (P55).
function grainSheet(){
 const n=512,bytes=new Uint8Array(n*n*4);
 let state=1425;
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<bytes.length;i+=4){
  bytes[i]=random()*256;bytes[i+1]=random()*256;bytes[i+2]=random()*256;
 }
 for(let j=0;j<27000;j++){
  const x=random()*n,y=random()*n,dx=random()-.5,length=3+random()*9,value=random()*255;
  for(let k=0;k<length;k++)bytes[(((y+k&511)*n)+(x+k*dx&511))*4+2]=value;
 }
 for(let j=0;j<42;j++){
  const x=random()*n,y=random()*n,a=random()*6.28,c=Math.cos(a),s=Math.sin(a),r=3+random()*4;
  for(let u=-8;u<=8;u++)for(let v=-8;v<=8;v++){
   const h=u*c-v*s,w=Math.abs(u*s+v*c);
   if((h>0&&h>w*.58&&h*h+w*w<r*r*(w<.6?.67:1))||(h<0&&h>-4&&w<.47))
    bytes[((y+v&511)*n+(x+u&511))*4+3]=140+random()*115;
  }
 }
 const map=new DataTexture(bytes,n,n);
 map.wrapS=map.wrapT=RepeatWrapping;
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
 return map;
}

const ground=/* glsl */`
uniform sampler2D groundGrain;
uniform int groundKind;
float groundRand(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
void shadeGround(inout vec3 paint,inout vec3 normal,inout float rough,vec3 p){
 // P57. Suppress just the old rotated inlay faces on the Hall 4 slope.
 // The continuous paver grid below supplies the pale stones instead.
 if(groundKind==${inlays}){
  // Keep both diagonal stripes through the H4 apron (P55).
  float stripe=abs(abs(p.x+74.418+.12*(p.z+54.))-.36);
  if(p.x> -74.5&&p.x< -69.34&&p.z> -59.0&&p.z< -49.49&&p.y>11.8&&p.y<12.4&&stripe>.075)discard;
  return;
 }
 vec3 wn=inverseTransformDirection(normal,viewMatrix);
 if(wn.y<.77)return;
 int kind=groundKind;
 vec2 q=p.xz;
 bool west=p.x< -60.0;
 bool hall5=false;
 bool seventh=p.x< -125.0 && p.z< -137.0 && p.y>18.0;
 // The lower end of the shutter ramp crosses the 17.1 m landing datum.
 bool ramp=kind==${basket}&&p.x< -135.&&p.z< -135.;
 if(p.y>((seventh||ramp)?22.6:17.1))return;
 if((kind==${terrain}||kind==${asphalt}) && p.x< -38.&&p.x> -62.&&p.z< -90.&&p.z> -100.){
  // V23. Follow the grade of the existing approach all the way to
  // the stone apron. The red courses run perpendicular to Hall 5.
  vec2 front5=mat2(.97545,-.22021,.22021,.97545)*(q+vec2(41.32,94.51));
  if(front5.x> -2.52&&front5.x<1.72&&front5.y>2.06&&front5.y<2.36){
   // The warning stripe crosses several patches at different grades.
   kind=${stone};paint=vec3(.76,.455,.062);
  }else if(kind==${terrain}&&front5.x> -20.4&&front5.x< -3.04&&front5.y> -.16&&front5.y<1.57){
   q=front5;hall5=true;
   if(q.y>1.43){kind=${stone};paint=vec3(.5,.477,.425);}
   else{
    kind=${basket};
    paint=mod(q.x+3.24,1.6)<.2?vec3(.369,.193,.126):vec3(.308,.278,.225);
   }
  }else if(kind==${terrain}&&front5.y>=1.57&&front5.x< -3.04){
   kind=${asphalt};paint=vec3(.114,.099,.10);
  }
 }
 if(kind==${terrain}){
  kind=${stone};
  if(p.x< -153.0 && p.x> -178.0 && p.z< -71.0 && p.z> -127.0 && p.y>12.5){
   kind=${path};paint=vec3(.18,.18,.165);
  }else if(p.x>64.0 && p.x<95.0 && p.z< -61.0 && p.z> -84.5 && p.y>9.0)kind=${landing};
 }else if(kind==${yard}||kind==${h7bed}){
  if(kind==${h7bed}&&seventh&&p.x> -146.13&&p.x< -139.66&&p.z> -152.78&&p.z< -141.03&&p.y>21.46)kind=${soil};
  else if(seventh)kind=${path};
  else if(p.x>64.0 && p.z< -57.0 && p.y>8.0)kind=${basket};
  else kind=${soil};
 }else if(kind==${deck}){
  // V24. The bench beside the runnel follows the water's long edge.
  if(p.x> -18.0 && p.x< -5.0 && p.z> -31.0 && p.z< -17.0){
   if(p.x> -14.94&&p.x< -14.4)q=q.yx;
  }else if(p.x< -120.0 && p.z< -121.0)kind=${basket};
  else return;
 }
 if(kind==${turf} && p.z< -110.0)return;
 if(kind==${plaza}&&p.x< -24.&&p.z> -65.0&&p.y>12.7)
  paint=mix(paint,vec3(.305,.296,.272),.68);
 // The pitch, fence, paving and western staircase share a ~13° bearing.
 if(west && !seventh && !hall5)q=mat2(.9748,-.222,.222,.9748)*(q+vec2(77.08,82.36));
 // P59. The old triangular turf patch projected through the paved walk.
 // Follow the actual stepped kerb around the planted strip at the bend.
 if((kind==${soil}||kind==${stone})&&q.x> -76.&&q.x< -13.&&q.y>42.22&&q.y<50.65&&p.y>12.29&&p.y<12.54){
  float kerb=45.79-.265*clamp(5.-floor((q.x+63.22)/1.97),0.,5.);
  if(q.x< -63.2||q.x> -13.96||q.y>kerb||q.y<43.17){kind=${path};paint=vec3(.226,.223,.211);}
 }
 vec4 chip=texture2D(groundGrain,q/.92);
 vec4 grit=texture2D(groundGrain,q*.245);
 float stain=(texture2D(groundGrain,q*.019).g-.5)*.34
            +(texture2D(groundGrain,q*.004).r-.5)*.22
            +(texture2D(groundGrain,q*.00145).g-.5)*.16;
 float grain=(chip.r-.5)*.72+(grit.g-.5)*.33;
 vec2 bump=(chip.rg-.5)*.19+(grit.rg-.5)*.075;
 float aa=max(.00045,max(length(dFdx(q)),length(dFdy(q))));
 float fade=1.-smoothstep(.025,.15,aa);
 // The public pavement runs obliquely across several surveyed grades,
 // including the former triangular dirt strips. Work in metres from the
 // crossing kerb so the warning blocks and joints meet on both sides.
 bool forecourt=false;
 // The thin survey strip between the side street and the kerb is asphalt.
 if(groundKind==${terrain}&&p.x>15.8&&p.x<37.1&&p.z>15.46+.17*p.x&&p.z<25.6&&p.y<.36){
  kind=${asphalt};paint=vec3(.108,.106,.109);
 }
 if(p.x>15.1&&p.x<52.4&&p.y>.32&&p.y<.96&&p.z>(p.x<36.6?10.33:9.73-(p.x-40.)*.105)&&p.z<23.3){
  vec2 curb=mat2(.864,-.504,-.504,-.864)*(p.xz-vec2(42.,19.79));
  float u=curb.x,v=curb.y;
  float verge=min(v,(17.28+.17*p.x-p.z)*.986);
  bool square=p.x<29.&&p.z>11.53;
  if((groundKind==${plaza}||groundKind==${landing}||groundKind==${terrain}||groundKind==${soil})&&
     (verge>-.25||groundKind==${plaza})&&!(p.x<29.&&p.z<11.53)){
   kind=${plaza};forecourt=true;
   q=square?mat2(.984,-.178,.178,.984)*(p.xz-vec2(22.14,14.415)):p.xz;
   paint=vec3(.372,.365,.34);
   if(square&&min(abs(q.x-3.39),abs(q.y-2.52))<.3)paint=vec3(.22,.236,.222);
   if(!square&&min(abs(p.x-37.92-.14*(p.z-10.)),abs(p.x-44.03-.14*(p.z-10.)))<.245)paint=vec3(.275,.162,.125);
   if(verge<2.47){
    q=v<verge+.01?curb:mat2(.986,-.168,.168,.986)*p.xz;
    paint=verge<.15?vec3(.465,.451,.423):vec3(.17,.191,.219);
    if(verge>.32&&mod(floor(q.x/.3),4.)==0.&&mod(floor(q.y/.3),4.)==1.)paint=vec3(.38,.39,.38);
   }
   // Ribbed guide strips, studded junctions and the two wide warning
   // pads at the lowered kerb. Keep the signal and lamp bases clear.
   float along=verge-2.32,entry=p.x-42.15;
   float spur=min(abs(u+1.1),abs(u-5.58));
   bool walk=u> -5.8&&u<8.72;
   bool gate=abs(entry)<.134&&v>2.28;
   bool studs=walk&&((v>.22&&v<.72&&abs(u-2.56)>.73)||
     (abs(along)<.36&&(spur<.38||abs(entry)<.38))||
     (abs(v-1.36)<.15&&abs(mod(u+.16,1.8)-.9)<.15));
   if(studs||abs(along)<.14||gate||(spur<.14&&v>.34&&v<2.4)){
    vec2 rib=fract(q/.06)-.5;
    float ridge=studs?length(rib):abs(fract((gate?entry:spur<.14&&v<2.4?u:along)/.064)-.5);
    paint=vec3(.9,.478,.036)*(1.+.22*fade*(.5-smoothstep(.16,.36,ridge)));
   }
  }
 }
 if(kind==${lawn}||kind==${turf}){
  // V06, V17, V24. Muted blue-green artificial turf, dry patches in
  // the actual grass. Keep all existing stripe and boundary geometry.
  if(kind==${lawn}){
   paint=mix(vec3(.115,.163,.04),vec3(.38,.276,.109),smoothstep(-.20,.22,stain+.055));
   // V17: dormant grass, exposed soil along the inner stone kerbs.
   if(p.x> -17.1&&p.x<37.4&&p.z> -57.55&&p.z< -39.5){
    vec2 edges=min(vec2(p.x+17.,37.36-p.x),vec2(abs(p.x-9.89)-3.38,8.98-abs(p.z+48.5)));
    float fringe=1.-smoothstep(.095,.265,min(edges.x,edges.y)+.11*(grit.b-.5));
    paint=mix(vec3(.236,.166,.071),vec3(.407,.275,.142),smoothstep(-.2,.18,stain));
    paint=mix(paint,vec3(.12,.075,.041),fringe*.72);
    paint*=1.+(texture2D(groundGrain,q.yx/1.76).b-.5)*.57;
   }
  }
  else paint=paint.g<.105?vec3(.045,.154,.081):vec3(.061,.197,.104);
  paint*=1.+grain*.53+(chip.b-.5)*.64+(grit.b-.5)*.69+stain*.54;
  rough=.96;bump*=1.55;
 }else if(kind==${asphalt}||kind==${soil}||kind==${stone}||kind==${stairs}){
  float rock=smoothstep(.77,.99,grit.r)*smoothstep(.42,.75,chip.r);
  if(kind==${soil}){
   // Broken turf and maple litter between the rocks, not bare pavers.
   vec4 mulch=texture2D(groundGrain,q.yx*.17);
   float moss=smoothstep(-.09,.16,stain+.28*(mulch.b-.5));
   vec3 earth=mix(vec3(.138,.081,.035),vec3(.087,.111,.032),moss);
   // P42, V20. The pale compacted court is separate from the beds.
   if(seventh&&p.z< -161.&&paint.r>.34)earth=vec3(.411,.296,.173);
   float leaf=max(grit.a,mulch.a);
   paint=mix(mix(paint,earth,.84),vec3(.52,.29,.076),leaf*fade);
   grain+=.47*(grit.b-.5);
  }
  // P11–13. Pale exposed aggregate and the darker strip along the kerb.
  if(kind==${asphalt}&&p.x> -42.01&&p.x<60.&&p.z< -89.86&&p.z> -96.&&p.y>12.61&&p.y<12.71){
   float edge=smoothstep(.02,.61,p.z+94.78+.34*stain);
   paint=mix(paint,vec3(.123,.113,.102),.76)*(.77+.23*edge+.65*stain);
  }
  paint*=max(.38,1.+grain*(kind==${stone}?.42:1.)+stain*.72+rock*.32);
  rough=clamp(.82+stain+chip.g*.08,.54,1.);
 }else{
  // P02, P22, P36. Pairs of bricks alternate across the alley.
  // P26–29. Both colours of the plaza band follow the same module.
  bool weave=kind==${basket};
  bool plank=kind==${deck};
  bool field=kind==${path};
  if(weave && p.x< -60. && p.z< -110.)paint*=vec3(.85,.72,.74);
  vec2 pitch=vec2(forecourt?.30:.20);
  if(plank)pitch=vec2(1.86,.133);
  if(kind==${landing})pitch=vec2(.54,.30);
  if(kind==${alley})pitch=vec2(.116);
  if(kind==${court})pitch=vec2(.32);
  if(seventh&&field)pitch=vec2(.216,.112);
  // V17 00:15. Larger squares continue beneath the yellow hatching.
  bool lane=kind==${plaza}&&abs(p.x-9.89)<3.391&&abs(p.z+48.5)<8.981;
  if(lane){pitch=vec2(.30);q+=vec2(-9.89,48.5);}
  else if(!west&&!hall5&&!forecourt)q-=vec2(63.2,-52.65);
  if(weave){
   if(mod(dot(floor(q/pitch),vec2(1.)),2.)<1.)pitch.x*=.5;
   else pitch.y*=.5;
  }
  if(plank||kind==${landing}||(field&&p.z> -40.))q.x+=mod(floor(q.y/pitch.y),2.)*pitch.x*.5;
  vec2 cell=floor(q/pitch),uv=fract(q/pitch)-.5;
  float rnd=groundRand(cell);
  vec2 edge=(.5-abs(uv))*pitch;
  float d=min(edge.x,edge.y)+(chip.g-.5)*.002;
  float joint=lane?.004:plank?.0014:kind==${court}?.00065:kind==${landing}?.0013:.0027;
  float gap=(1.-smoothstep(joint-aa*.52,joint+aa*.52,d))*min(1.,joint*3./aa)*fade;
  float wear=(1.-smoothstep(.002,.012,d))*fade;
  if(field&&!seventh){
   // P47, P55, P57. Half-offset pale stones between the long borders.
   float lightCell=step(3.,mod(cell.x+cell.y,4.))*step(3.,mod(cell.y-cell.x+2.,4.));
   paint=mix(paint,vec3(.47,.457,.39),lightCell*.53*fade);
  }
  if(kind==${court}){
   paint=paint.g<.192?vec3(.087,.126,.283):vec3(.184,.287,.458);
   grain*=.13;stain*=.28;
  }
  if(plank){
   float lines=texture2D(groundGrain,q*vec2(.005,.35)).b-.5;
   grain=.16*grain+lines*.29;stain*=.4;
  }
  float varied=kind==${court}?.065:weave?.49:field?.32:.21;
  paint*=max(.37,1.+grain*.64+stain*.85+(rnd-.5)*varied*fade);
  // Catch the light on the small bevel just inside each mortar joint.
  float lip=max(0.,1.-abs(d-joint-.0025)/(.0025+aa))*(1.-gap)*fade;
  paint*=1.-gap*.68-wear*.12+lip*.12/(1.+145.*aa);
  rough=clamp(.67+stain+gap*.30+(rnd-.5)*.16*fade,.39,1.);
  bump-=sign(uv)*step(edge,edge.yx)*(wear-gap)*.28;
 }
 if(kind==${path}||kind==${basket}||kind==${asphalt}||kind==${stone}){
  float leaves=texture2D(groundGrain,q*.29).a*smoothstep(-.05,.17,stain);
  paint=mix(paint,vec3(.69,.39,.058),leaves*fade);
 }
 if((west||hall5)&&!seventh)bump=mat2(.9748,.222,-.222,.9748)*bump;
 normal=normalize(normal+mat3(viewMatrix)*vec3(bump.x,0.,bump.y));
}
`;

export function finishGround(model){
 const sheet=grainSheet(),seen=new Set();
 model.traverse(mesh=>{
  const mat=mesh.material;
  if(!mesh.isMesh||!mat?.isMeshStandardMaterial||mat.transparent||seen.has(mat))return;
  const kind=surface(mesh);
  if(!kind)return;
  seen.add(mat);
  // Replace the old coarse grid where a new module would otherwise overlap
  // it. Retain the distinct warm/cool albedos of the existing bands.
  if(mat.map&&mat.map.name==='Approximate campus plaza stone joints'){
   const [r,g,b]=mat.map.mipmaps.at(-1).data;
   mat.color.setHex((r<<16)|(g<<8)|b);mat.map=null;
  }else if(kind===alley){mat.color.setHex(0xbdb6a8);mat.map=null;}
  const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  if(mat.userData.paintFinish||!Object.hasOwn(mat,'onBeforeCompile')){
   mat.userData.paintFinish=(mat.userData.paintFinish||'')+'ground'+kind;
  }
  mat.customProgramCacheKey=()=>key+'-ground60';
  mat.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.uniforms.groundGrain={value:sheet};
   shader.uniforms.groundKind={value:kind};
   shader.fragmentShader=shader.fragmentShader
    .replace('void main() {',ground+'\nvoid main() {')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     shadeGround(diffuseColor.rgb,normal,roughnessFactor,cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz);`);
  };
  mat.needsUpdate=true;
 });
 return seen.size;
}
