import {BoxGeometry,CanvasTexture,Color,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,PlaneGeometry,SRGBColorSpace,Vector4} from 'three';
import {buildings} from './context-wall-layout.mjs';
import {nativeWallPlan} from './native-wall-layout-v38.mjs';
import {fitShoppingStreet} from './gyeongin-fronts-v63.mjs';
import {fitShopRoofs} from './gocheok-roofs.mjs';
import {fitGocheokLane} from './gocheok-lane.mjs';

// P47/48: the stairwell windows are shorter than the living-room windows.
// The actual occupancy, blinds and individual condensers are illustrative.
// The registered facade UVs are two bays by two storeys, including the returns.
const windows=`
 uniform float townNight;
 uniform vec4 opening;
 uniform float apartment;
 float cityHash(vec2 p){
  vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
 }
 float cityWindow(inout vec3 color,inout vec3 light,vec3 viewNormal){
  vec2 q=vMapUv*2.,idx=floor(q),cell=fract(q),aa=max(fwidth(q),vec2(.001));
  vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  float wall=abs(dot(p.xz,inverseTransformDirection(viewNormal,viewMatrix).xz));
  vec2 seed=idx+floor(wall*.174+.5)*vec2(17.,3.);
  float r=cityHash(seed),b=cityHash(seed+28.7);
  vec4 rect=opening;
  float band=1.-smoothstep(.0,.04+aa.y,cell.y);
  if(apartment>0.){
   float col=mod(idx.x,6.);
   bool stair=col==1.||col==4.;
   bool ochre=col==3.;
   color=vec3(.74,.729,.684);
   if(apartment==1.){
    if(stair)rect=vec4(.23,.78,.52,.74);
    else if(ochre){rect=vec4(.04,.96,.39,.76);color=vec3(.555,.43,.295);}
    else{rect=vec4(.026,.974,.35,.785);color=vec3(.28,.266,.25);}
   }else{
    rect=vec4(.058,.94,.196,.91);
    color*=.91;
   }
   color*=1.-.17*band;
  }
  vec2 span=rect.yw-rect.xz;
  vec2 uv=(cell-rect.xz)/span;
  vec2 edge=(.5-abs(uv-.5))*span;
  float d=min(edge.x,edge.y),pix=max(aa.x,aa.y);
  float windowMask=smoothstep(-.46*pix,.46*pix,d);
  float trim=1.-smoothstep(.012,.017+pix,abs(d));
  float paneCount=apartment==2.?4.:3.;
  float rail=abs(fract(uv.x*paneCount+.5)-.5)/paneCount;
  float sash=(1.-smoothstep(.004,.012+aa.x,rail))*min(1.,.022/aa.x);
  if(apartment==2.)sash=max(sash,1.-smoothstep(.009,.016+aa.y,abs(uv.y-.41)));
  float blind=smoothstep(.53+.65*b,.57+.65*b,uv.y);
  float pane=cityHash(seed*4.+floor(uv.x*paneCount));
  vec3 glass=mix(vec3(.012,.018,.031),vec3(.125,.21,.22),r*.71+pane*.29);
  glass=mix(glass,vec3(.32,.323,.29),blind*.74);
  glass*=.65+.35*smoothstep(.0,.127,1.-uv.y);
  vec3 frame=apartment>0.?vec3(.71,.704,.67):vec3(.26,.27,.26);
  color=mix(color,mix(glass,frame,sash),windowMask);
  color=mix(color,frame,trim*min(1.,.036/pix));
  float lit=step(.64,b)*(.31+.55*r)*(1.-sash)*(1.-blind*.68);
  light+=mix(vec3(1.,.573,.253),vec3(.77,.85,.97),step(.7,r))*lit*windowMask*townNight;
  return windowMask*(1.-sash);
 }`;

const front=[[.14,.87,.26,.81],[.15,.85,.28,.80],[.12,.89,.22,.81],[.18,.83,.28,.82],[.055,.944,.20,.86]];
function shadeWindows(o,kind,night){
 const rect=kind<5?front[kind]:kind<12?[.22,.78,.33,.79]:[.29,.74,.40,.78];
 const m=o.material;
 m.customProgramCacheKey=()=>'town-bays-60';
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{townNight:night,opening:{value:new Vector4(...rect)},apartment:{value:kind>=22?kind-21:0}});
  shader.fragmentShader=shader.fragmentShader.replace('void main() {',windows+'\nvoid main() {')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    float glass=cityWindow(diffuseColor.rgb,totalEmissiveRadiance,normal);
    roughnessFactor=mix(roughnessFactor,.21,glass);
    metalnessFactor=.35*glass;`);
 };
}

export function finishNeighborhood(model){
 const night={value:0},ex=model.getObjectByName('DMU_EXTERIOR');
 if(!ex)return night;
 // Skip all registered street photography and the solid party-wall materials.
 ex.traverse(o=>{
  if(!o.isMesh||!o.userData.dmuContextWallsInferred)return;
  const k=Number(o.name.match(/^교외 소재 추정 (\d+)$/)?.[1]);
  if(k<5||k>=7&&k<=16||k===22||k===23)shadeWindows(o,k,night);
 });

 // P60/61, V12, R37/38. Keep each rooftop feature inside its own footprint.
 // Detail shapes share one instanced draw. Local -Z is the outward normal.
 const parts=[];
 function edge(x,z,X,Z,y){
  const length=Math.hypot(X-x,Z-z),c=(X-x)/length,s=(Z-z)/length;
  function box(u,h,v,w,H,d,color){
   parts.push([x+u*c-v*s,y+h+H*.5,z+u*s+v*c,c,s,w,H,d,color]);
  }
  return {box,length,c,s};
 }
 // Roadview 1213080955. The narrow upper lane is already surveyed. Skin
 // only the two exposed sides of the salmon-coloured house behind H3.
 // Keep the eaves and the barred windows clear of the existing curb.
 const house=buildings[275][4][0];
 for(const side of [1,2]){
  const [x,z]=house[side],[X,Z]=house[side+1];
  const {box,length:w}=edge(x*.01,z*.01,X*.01,Z*.01,3.51);
  box(w/2,-.89,-.037,w,3.82,.086,0xb97964);
  box(w/2,-.93,-.071,w,.93,.13,0x8b857c);
  box(w/2,2.89,-.097,w+.16,.21,.264,0x426f60);
  box(w/2,3.1,-.104,w+.19,.054,.312,0xb3b6a5);
  const n=side===1?2:4;
  for(let i=0;i<n;i++){
   const u=w*(i+.5)/n;
   box(u,.62,-.095,1.89,1.61,.061,0xe7dfca);
   box(u,.72,-.134,1.73,1.42,.025,0x455456);
   box(u,.61,-.155,1.97,.109,.141,0xada99e);
   box(u,1.68,-.173,1.84,.041,.049,0xd5d3c6);
   for(let j=-4;j<=4;j++)box(u+j*.175,.72,-.163,.032,1.42,.031,0xd9dcd0);
  }
 }
 // P31/P34 and 1213081015. The chamfered corner across the rear gate
 // has dark standing seams, not brick. Match the surveyed blue window
 // arc and close the conspicuous open top above the corner panes.
 const block=buildings[375][4][0];
 for(const side of [1,3]){
  const [x,z]=block[side],[X,Z]=block[side+1];
  const {box,length:w}=edge(x*.01,z*.01,X*.01,Z*.01,12.13);
  box(w/2,-.77,-.04,w,10.58,.096,0x525354);
  box(w/2,9.75,-.11,w+.08,.147,.28,0x919392);
  const n=Math.ceil(w/.49);
  for(let i=0;i<=n;i++)box(w*i/n,.01,-.112,.035,9.78,.073,0x3e4244);
  for(const y of [3.08,5.96,8.38]){
   const u=w*(side===1?.38:.69);
   box(u,y,-.112,2.48,1.13,.061,0xc9c6b8);
   box(u,y+.08,-.161,2.33,.978,.041,0x394448);
   for(const j of [-.39,.39])box(u+j,y,-.187,.049,1.13,.031,0xaaa9a2);
  }
 }
 const bay=[[-63.81,-126.02],[-63.64,-125.04],[-63.81,-124.48],[-64.34,-124.061],[-65.11,-124.005],[-65.81,-124.273],[-66.52,-124.29]];
 for(let i=1;i<bay.length;i++){
  const {box,length:w}=edge(...bay[i-1],...bay[i],12.1);
  box(w/2,-.48,.114,w+.02,2.99,.28,0x47474a);
  box(w/2,2.5,.093,w+.023,7.37,.218,i===1||i===bay.length-1?0x494a4c:0x648689);
  box(0,2.42,-.056,.062,7.5,.089,0x393e41);
  for(const y of [2.47,5.05,7.47,9.86])box(w/2,y,-.07,w+.038,.083,.104,0x363b3b);
  box(w/2,9.94,.68,w+.04,.099,1.61,0x818582);
 }
 const roofs=ex.userData.v36Roofs;
 const eligible=new Set([...(roofs?.sampledRoofIds||[]),...(roofs?.estimatedRoofIds||[])]);
 const shopRoofs=fitShopRoofs(ex);
 for(const [id,low,high,,rings] of buildings){
  if(!eligible.has(id)||shopRoofs.has(id)||rings.length!==1||high-low<4100)continue;
  const ring=rings[0].map(([x,z])=>[x*.01,z*.01]);
  if(ring.some(([x,z])=>x< -310||x>185||z< -320||z>166))continue;
  const area=ring.reduce((a,[x,z],i)=>{const [X,Z]=ring[(i+1)%ring.length];return a+x*Z-X*z;},0);
  if(Math.abs(area)<65)continue;
  if(area<0)ring.reverse();
  let best;
  for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[X,Z]=ring[(i+1)%ring.length],w=Math.hypot(X-x,Z-z);
   if(w<.39)continue;
   const side=edge(x,z,X,Z,high*.001);
   side.box(w*.5,-.02,.083,w,.41,.17,0xaba99f);
   if(!best||best.length<w)best={...side,x,z};
  }
  if(!best||best.length<5.8)continue;
  const {box,length:w,c,s,x,z}=best;
  // Require the complete stair-head/plant area to clear every parcel edge,
  // even on short or concave roofs. Avoid roof photography selected above.
  const variant=Math.abs(Math.round(x*37+z*23))%11;
  const u=3+(w-6)*(.15+.07*variant),v=3.1+.22*(variant%4),px=x+u*c-v*s,pz=z+u*s+v*c;
  if(ring.some(([a,b],i)=>{
   const [X,Z]=ring[(i+1)%ring.length],dx=X-a,dz=Z-b;
   const t=Math.max(0,Math.min(1,((px-a)*dx+(pz-b)*dz)/(dx*dx+dz*dz||1)));
   return Math.hypot(a+dx*t-px,b+dz*t-pz)<2.85;
  }))continue;
  const tall=high-low>16000,h=tall?2.74:1.89+.07*(variant%5),width=2.21+.19*(variant%5);
  if(tall||variant>=3){
   const body=tall?0xc8c5bc:[0xb5ab98,0x92705e,0xb0a099,0xbbbbb3][variant%4];
   box(u-.48,0,v,width,h,2.38,body);
   box(u-.48,h,v,width+.18,.125,2.55,[0x898a86,0x53766f,0x596c77][variant%3]);
   box(u-.88,.01,v-1.21,.83,h-.18,.065,0x69645d);
   box(u-.48,h-.69,v+1.212,width*.53,.38,.05,0x526266);
  }
  for(const offset of variant%3===0?[]:variant%2?[0]:[-.65,.65]){
   const side=variant<3?u:u+1.75;
   box(side,.035,v+offset,.83,.89,.96,0xd5d1c8);
   box(side,.925,v+offset,.64,.021,.64,0x545956);
  }
 }

 // P48. Raised balcony slab, guard rail and condensing units on the
 // apartment faces overlooking the basketball court. The end wall reads 104.
 for(const [name,refs] of Object.entries(nativeWallPlan)){
  if(!name.startsWith('native-apt-'))continue;
  for(let i=0;i<refs.length;i+=2){
   const [,,kind,[a,b,d]]=refs[i],x=a[0]/1e4,z=a[2]/1e4,y=d[1]/1e4;
   const {box,length:w,c,s}=edge(x,z,b[0]/1e4,b[2]/1e4,y);
   box(w/2,0,.1,w,.49,.21,0xd1d0c9);
   if(kind===20){
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=108;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#314e76';ctx.font='bold 94px Arial';ctx.textAlign='center';ctx.fillText('104',128,89);
    const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;
    const sign=new Mesh(new PlaneGeometry(5.7,2.4),new MeshStandardMaterial({map,alphaTest:.4}));
    sign.name='농구장 맞은편 104동';sign.userData.dmuLettering=true;
    sign.position.set(x+c*w*.5+s*.042,y-6.8,z+s*w*.5-c*.042);sign.rotation.y=Math.atan2(s,-c);ex.add(sign);
   }
   if(kind===22&&w>24){
    // Stairhead profile visible above the parapets in P47 and P48.
    const mid=w*.52;
    box(mid,0,4.46,5.8,3.18,4.62,0xc6af94);
    box(mid,3.18,4.46,6.12,.17,4.88,0xe3d5c7);
    box(mid-.84,0,2.11,1.22,2.25,.13,0x897762);
    box(mid+.86,2.09,2.11,1.12,.42,.13,0x52585b);
    box(mid+.94,3.35,3.22,.078,1.78,.076,0x888987);
   }
   if(kind!==23)continue;
   const height=y-a[1]/1e4,floors=Math.round(height/3.04),step=height/floors;
   const n=Math.round(w/4.30),bay=w/n;
   for(let k=0;k<=n;k++)box(k*bay,-height,-.09,.16,height,.24,0xe0ddd6);
   for(let j=0;j<floors;j++){
    const h=-height+j*step;
    box(w*.5,h,-.11,w,.22,.33,0xcac9c1);
    box(w*.5,h+1.15,-.245,w,.053,.057,0x767a78);
    for(let k=0;k<n;k++){
     if((k*23+j*13)%7>3)continue;
     const u=bay*(k+.82);
     box(u,h+.24,-.4,.81,.57,.4,0xe4e2d9);
     box(u-.06,h+.31,-.614,.45,.43,.045,0x74797a);
    }
   }
  }
 }
 fitShoppingStreet(ex,edge,night);
 fitGocheokLane(model);
 const mesh=new InstancedMesh(new BoxGeometry(),new MeshStandardMaterial({roughness:.76}),parts.length);
 const mat=new Matrix4(),tint=new Color();
 parts.forEach(([x,y,z,c,s,w,h,d,color],i)=>{
  mesh.setMatrixAt(i,mat.set(c*w,0,-s*d,x,0,h,0,y,s*w,0,c*d,z,0,0,0,1));
  mesh.setColorAt(i,tint.setHex(color));
 });
 mesh.name='교외 옥상과 발코니 · 사진 기반 추정';
 mesh.userData.dmuLettering=true;
 mesh.castShadow=mesh.receiveShadow=true;
 ex.add(mesh);
 return night;
}
