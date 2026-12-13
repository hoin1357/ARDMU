import {BufferAttribute,Vector3} from 'three';

// The opaque envelope batches contain thousands of different sized lights.
// Measure each vertical rectangle in metres, retaining its original index
// buffer and the separate transparent faces cut for the occupied floors.
function paneCoordinates(o){
 const g=o.geometry,p=g.attributes.position,idx=g.index?.array;
 const pane=new BufferAttribute(new Float32Array(p.count*4),4);
 const points=[new Vector3(),new Vector3(),new Vector3()];
 const id=i=>idx?idx[i]:i;
 for(let i=0;i<(idx?.length??p.count);i+=3){
  for(let k=0;k<3;k++)points[k].fromBufferAttribute(p,id(i+k)).applyMatrix4(o.matrixWorld);
  const [a,b,c]=points;
  const x=Math.min(a.x,b.x,c.x),z=Math.min(a.z,b.z,c.z),y=Math.min(a.y,b.y,c.y);
  const dx=Math.max(a.x,b.x,c.x)-x,dz=Math.max(a.z,b.z,c.z)-z;
  const w=Math.hypot(dx,dz),h=Math.max(a.y,b.y,c.y)-y;
  if(w<.17||h<.18)continue;
  for(let k=0;k<3;k++){
   const q=points[k];
   pane.setXYZW(id(i+k),dx>dz?(q.x-x)/dx:(q.z-z)/dz,(q.y-y)/h,w,h);
  }
 }
 g.setAttribute('paneMetric',pane);
}

const varying=`
varying vec4 vPane;
varying vec3 vPanePoint;
`;

// A reflected ray can meet the opposite elevation before it reaches the
// environment. Use the model's long facade spans as cheap reflection proxies.
const reflection=`
uniform float windowEvening;
vec3 windowRandom(vec2 seed){
 vec3 h=fract(vec3(seed.xyx)*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.xxy+h.yzz)*h.zyx);
}
void elevation(inout vec3 hit, vec3 p, vec3 r, vec4 span, float height){
 vec2 axis=span.zw-span.xy, n=vec2(-axis.y,axis.x);
 float den=dot(n,r.xz);
 if(abs(den)<.001)return;
 float t=dot(n,span.xy-p.xz)/den;
 if(t<=1.4||t>=hit.x)return;
 vec3 q=p+r*t;
 float a=dot(q.xz-span.xy,axis)/dot(axis,axis);
 if(q.y<height&&q.y>0.&&a>0.&&a<1.)
  hit=vec3(t,a*length(axis),height-q.y);
}
vec3 reflectedCampus(vec3 p,vec3 r,vec3 sky){
 vec3 hit=vec3(200.,0.,0.);
 elevation(hit,p,r,vec4(-41.,-68.,60.,-68.),29.);
 elevation(hit,p,r,vec4(-46.,-85.,-46.,-26.),33.);
 elevation(hit,p,r,vec4(67.,-84.,98.,-84.),29.);
 elevation(hit,p,r,vec4(98.,-84.,104.,-51.),29.);
 elevation(hit,p,r,vec4(0.,-28.,62.,-28.),27.);
 elevation(hit,p,r,vec4(62.,-37.,94.,-37.),42.);
 elevation(hit,p,r,vec4(-159.,-115.,-72.,-95.),33.);
 elevation(hit,p,r,vec4(-120.,-41.,-83.,-33.),16.);
 vec2 cell=abs(fract(hit.yz/vec2(1.76,3.65))-.5);
 float band=1.-smoothstep(.24,.32,cell.y);
 float glass=band*(1.-smoothstep(.41,.49,cell.x));
 vec3 opposite=mix(vec3(.22,.23,.22),vec3(.042,.064,.073),glass);
 return mix(sky,opposite,smoothstep(0.,.47,hit.z)*.86);
}
`;

// P23–29 / P44 / R05 / R08: the top ribbon has darker spandrels,
// with pale blinds and occasional recessed fluorescent strips behind it.
const finish=`
 if(vPane.z>.16&&vPane.w>.17){
  vec3 p=vPanePoint;
  vec3 n=inverseTransformDirection(normal,viewMatrix);
  vec2 tangent=normalize(vec2(n.z,-n.x)+vec2(.00001));
  tangent*=abs(n.z)>abs(n.x)?sign(n.z):-sign(n.x);
  vec2 count=max(vec2(1.),floor(vPane.zw/vec2(1.52,3.63)+.5));
  vec2 size=vPane.zw/count;
  vec2 uv=fract(vPane.xy*count),xy=uv*size;
  vec2 edge=min(xy,size-xy);
  float d=min(edge.x,edge.y);
  float pixel=clamp(length(fwidth(p)),.001,.22);
  float centre=dot(p.xz,tangent)+size.x*.5-xy.x;
  vec2 seed=floor(vec2(centre,p.y-xy.y)*4.+.5);
  vec3 rnd=windowRandom(seed);
  vec3 ray=normalize(p-cameraPosition);
  vec2 slope=vec2(dot(ray.xz,tangent),ray.y)/max(.15,-dot(ray,n));
  vec3 reflected=reflect(ray,n);
  reflected.y+=(rnd.x-.5)*.008+(uv.y-.5)*.006;
  // Louvres and ceiling are offset from the window, not painted on the glass.
  float blindY=xy.y+.1*slope.y;
  float hem=blindY-(rnd.y*1.45-.15)*size.y;
  float shade=smoothstep(-pixel,pixel,hem);
  float slat=sin(blindY*152.)*.055*(1.-smoothstep(.012,.048,pixel));
  float depth=(size.y-xy.y+.21)/max(.01,slope.y);
  vec2 grid=abs(fract(vec2((centre+xy.x-size.x*.5+slope.x*depth)/2.8,depth/2.3))-.5);
  float lamp=(1.-smoothstep(.19,.24,grid.x))*(1.-smoothstep(.022,.054,grid.y));
  lamp*=step(.85,size.y)*(1.-smoothstep(3.,6.,depth));
  float h2=step(64.,p.x)*step(p.z,-48.)*step(20.,p.y);
  float spandrel=h2*(1.-step(22.51,p.y)+step(24.42,p.y))*step(p.y,26.06);
  vec3 room=mix(vec3(.009,.017,.018),vec3(.059,.105,.104),rnd.z*.6);
  room+=vec3(.40,.45,.40)*lamp*step(.55,rnd.x);
  vec3 blind=vec3(.105,.17,.16)*(.62+.53*rnd.x+slat+.73*h2);
  room=mix(room,blind,shade);
  // P23, P26–29. The reveal shifts with the observer. Keep the existing
  // glass at the front and place the jamb, sill and blind rail behind it.
  if(p.x> -168.&&p.x<116.&&p.z> -193.&&p.z<0.&&(p.z< -20.||p.x> -3.)&&(p.z> -122.||p.x< -67.)){
   vec2 inset=xy+.092*slope;
   vec2 sides=min(inset,size-inset);
   float revealDepth=min(sides.x,sides.y);
   float inner=smoothstep(-pixel,pixel,revealDepth);
   float rail=1.-smoothstep(.009,.018+pixel,abs(hem));
   room*=vec3(.89,.84,.89)*(1.-.39*rail*min(1.,.036/pixel));
   vec3 lining=mix(vec3(.018,.026,.026),vec3(.115,.138,.139),step(inset.y,0.));
   room=mix(lining,room,inner);
  }
  room=mix(room,vec3(.023,.029,.039),spandrel*.96);
  float reveal=smoothstep(.0,.18,edge.x)*smoothstep(.0,.24,size.y-xy.y);
  room*=.48+.52*reveal;
  vec3 sky=vec3(.16,.22,.25)*smoothstep(-.28,.45,reflected.y);
  vec3 bounce=reflectedCampus(p,reflected,sky);
  float rim=pow(saturate(1.-abs(dot(n,ray))),4.);
  vec3 result=room+totalDiffuse*.25+totalSpecular*.61+bounce*(.17+.39*rim);
  if(windowEvening>.001){
   // One switch and colour temperature per room. The smaller opening
   // below the main light belongs to the same room, including in flight.
   float level=p.y-xy.y+size.y*.5;
   float storey=p.z> -39.?(p.x>62.?(level-13.7)/4.71:(level-.29)/4.33):
    (p.x>64.?(level-11.)/3.4:p.x< -67.?(level-12.6)/3.78:(level-12.88)/3.03);
   vec3 lights=windowRandom(floor(vec2(centre/5.7,storey))+vec2(15.,82.));
   float on=step(.47,lights.x)*(1.-spandrel);
   vec3 lampColor=mix(vec3(1.,.59,.29),vec3(.82,.91,1.),smoothstep(.3,.64,lights.y));
   float ceiling=smoothstep(size.y+.14,size.y+.44,xy.y+3.3*slope.y);
   float inside=mix(.32+.35*ceiling+lamp*1.2,.5+slat,shade);
   inside*=(.47+.53*reveal)*(.39+.47*lights.z)*(.87+.16*rnd.x);
   vec3 night=totalSpecular*.72+bounce*.018+totalDiffuse*.13+vec3(.003,.005,.008);
   result=mix(result,night+lampColor*inside*on,windowEvening);
  }
  // Anti-aliased anodised edge and dark compression seal.
  float frame=(1.-smoothstep(.012-pixel*.5,.012+pixel*.5,d))*min(1.,.035/pixel);
  float seal=(1.-smoothstep(.029-pixel*.5,.029+pixel*.5,d))*min(1.,.06/pixel);
  outgoingLight=mix(result*(1.-.68*seal),vec3(.075,.086,.088)*(1.-.89*windowEvening)+totalDiffuse*.7,frame);
 }
`;

function windowShader(shader){
 shader.vertexShader='attribute vec4 paneMetric;\n'+varying+shader.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\nvPane=paneMetric;vPanePoint=(modelMatrix*vec4(transformed,1.)).xyz;');
 shader.fragmentShader=varying+reflection+shader.fragmentShader.replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>');
}

// Entrance glass keeps its real sight line, alpha and lettering. It reflects
// the opposite facade without the blinds or room proxy used upstairs.
function clearShader(shader){
 shader.fragmentShader=reflection+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec3 n=inverseTransformDirection(normal,viewMatrix);
  vec3 r=reflect(normalize(p-cameraPosition),n);
  vec3 sky=mix(vec3(.065,.079,.082),vec3(.44,.59,.71),smoothstep(-.04,.3,r.y));
  vec3 reflection=reflectedCampus(p,r,sky);
  outgoingLight=totalDiffuse*.16+totalSpecular+reflection*mix(.76,.10,windowEvening)+totalEmissiveRadiance;
  #include <opaque_fragment>
 `);
}

export function finishWindows(model){
 model.updateMatrixWorld(true);
 const evening={value:0};
 const bind=compile=>shader=>{
  shader.uniforms.windowEvening=evening;
  compile(shader);
 };
 const clear=bind(clearShader),windows=bind(windowShader);
 model.traverse(o=>{
  const m=o.material;
  if(!o.isMesh||!m?.isMeshStandardMaterial||m.map||o.userData.dmuLettering)return;
  if(m.transparent){
   if(o.userData.dmuGlass||/glass|glazing|\bpane\b|clearPartition|clear upper|유리/i.test(m.name+' '+o.name)){
    m.roughness=/frost|etched/i.test(m.name)?.46:.135;
    m.metalness=.14;
    if(m.opacity<.35&&m.roughness<.2){
     m.onBeforeCompile=clear;
     m.customProgramCacheKey=()=>'survey-clear-60';
    }
   }
  }else if(/exterior_(108_132_144|84_108_108|132_180_180|156_192_192)@1|H23 photo h2-|H3 bridge upper panes|H7 (stair|bridge) glazing/.test(o.name)){
   paneCoordinates(o);
   const pane=o.material=m.clone();
   pane.onBeforeCompile=windows;
   pane.customProgramCacheKey=()=>'survey-windows-60';
   pane.roughness=.15;pane.metalness=.64;
  }
 });
 return evening;
}
