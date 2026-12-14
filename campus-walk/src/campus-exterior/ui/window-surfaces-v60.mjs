import {BufferAttribute,Vector3} from 'three';

// Measure in the plane of the glass. The inclined rear windows of Hall 5
// move in both X and Z as they rise. A world-axis bounding box shears the
// sash, and measuring each clipped triangle separately splits the lighting.
function paneCoordinates(o,accept){
 const g=o.geometry,p=g.attributes.position,idx=g.index?.array;
 const pane=new BufferAttribute(new Float32Array(p.count*4),4);
 const origin=new BufferAttribute(new Int16Array(p.count*2),2);
 const parent=new Int32Array(p.count).fill(-1),faces=[];
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),n=new Vector3();
 const point=(v,i)=>v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
 function root(i){
  while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}
  return i;
 }
 // Flat faces in the survey share indices within each pane. Edge caps
 // and adjacent panes have separate normals and vertices.
 for(let i=0;i<(idx?.length??p.count);i+=3){
  const u=idx?idx[i]:i,v=idx?idx[i+1]:i+1,w=idx?idx[i+2]:i+2;
  point(a,u);point(b,v);point(c,w);
  if(accept&&!accept(a))continue;
  n.crossVectors(b.sub(a),c.sub(a));
  const area=Math.hypot(n.x,n.z);
  if(area<.00001||Math.abs(n.y)>area)continue;
  for(const j of [u,v,w])if(parent[j]<0)parent[j]=j;
  const k=root(u);
  parent[root(v)]=parent[root(w)]=k;
  const axis=(Math.abs(n.z)>Math.abs(n.x)?Math.sign(n.z):-Math.sign(n.x))/area;
  faces.push({u,dx:n.z*axis,dz:-n.x*axis,area});
 }
 const spans=[];
 for(const f of faces){
  const k=root(f.u);
  if(!spans[k]||f.area>spans[k].area)spans[k]=f;
 }
 for(let i=0;i<p.count;i++)if(parent[i]>=0){
  const f=spans[root(i)];
  point(a,i);
  const x=f.dx*a.x+f.dz*a.z;
  f.x=Math.min(f.x??Infinity,x);f.X=Math.max(f.X??-Infinity,x);
  f.y=Math.min(f.y??Infinity,a.y);f.Y=Math.max(f.Y??-Infinity,a.y);
  pane.setXY(i,x,a.y);
 }
 const curved=o.name.includes('H7 stair glazing');
 for(let i=0;i<p.count;i++)if(parent[i]>=0){
  const f=spans[root(i)],w=f.X-f.x,h=f.Y-f.y;
  if(w<.17||h<.18)continue;
  // A single origin in centimetres keeps the room switch independent
  // of interpolated normals, triangle winding and the camera position.
  origin.setXY(i,Math.round(100*f.x),Math.round(100*f.y));
  if(curved&&h>17)pane.setXYZW(i,g.attributes.uv.getX(i),g.attributes.uv.getY(i),2*Math.PI*1.88,h);
  else pane.setXYZW(i,(pane.getX(i)-f.x)/w,(pane.getY(i)-f.y)/h,w,h);
 }
 g.setAttribute('paneMetric',pane);
 g.setAttribute('paneOrigin',origin);
}

const varying=`
varying vec4 vPane;
varying vec2 vPaneOrigin;
`;

// One continuous sky/ground reflection on both sides of a building.
// Reflecting the view ray keeps adjacent panes aligned at every angle.
const reflection=`
uniform float windowEvening;
vec3 glassSky(vec3 ray,vec3 n){
 vec3 r=reflect(ray,n);
 float horizon=smoothstep(-.27,.4,r.y);
 float rim=pow(1.-clamp(abs(dot(n,ray)),0.,1.),4.);
 return mix(vec3(.042,.076,.096),vec3(.27,.416,.52),horizon)*(.48+.4*rim);
}
`;

// A continuous reflection covers an entire elevation. Only the lamps
// behind the glass vary by room, with one switch per group of windows.
const finish=`
 if(vPane.z>.16&&vPane.w>.17){
  vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec3 n=inverseTransformDirection(normal,viewMatrix);
  vec3 ray=normalize(p-cameraPosition);
  vec2 count=max(vec2(1.),floor(vPane.zw/vec2(1.52,3.63)+.5));
  vec2 size=vPane.zw/count;
  vec2 xy=fract(vPane.xy*count)*size;
  vec2 edge=min(xy,size-xy);
  float d=min(edge.x,edge.y);
  float pixel=clamp(length(fwidth(p)),.001,.22);
  float reveal=smoothstep(.0,.12,edge.x)*smoothstep(.0,.21,edge.y);
  vec3 reflection=glassSky(ray,n);
  vec3 room=vec3(.012,.022,.03)*(.65+.35*reveal);
  float light=dot(totalDiffuse,vec3(.2126,.7152,.0722));
  vec3 result=room+reflection*(.84+.16*reveal)+light*.13+totalSpecular*.38;
  // Opaque spandrel panels between floors share the glass tint, but
  // never light up like occupied rooms.
  if(windowSpandrel)result=reflection*.64+vec3(.042,.061,.075)+light*.12;
  if(windowEvening>.001){
   vec3 night=result*.085+totalSpecular*.24;
   if(!windowSpandrel){
    vec2 mid=vPaneOrigin+(floor(vPane.xy*count)+.5)*size;
    if(vPane.z<5.5)mid.x=vPaneOrigin.x+vPane.z*.5;
    float centre=mid.x,level=mid.y;
    // Hall 1 has different floor heights on the front and rear.
    float storey=p.z> -39.?(p.x>62.?(p.z< -35.?(level-13.7)/3.9:(level-13.7)/4.71):(level-.29)/4.33):
     (p.x>64.?(level-11.)/3.4:p.x< -67.?(level-12.6)/3.78:(level-12.88)/3.03);
    vec2 roomId=vec2(centre/5.7,storey);
    // Match the surveyed Hall 6 bay grid, including the smaller opening
    // lights, instead of switching halfway across a row of four panes.
    if(p.x< -67.&&p.z< -94.){
     vec2 h6=mat2(.9752,-.22133,.22133,.9752)*(p.xz+vec2(69.623,104.911));
     if(h6.x> -90.&&h6.x<.5&&h6.y> -9.&&h6.y<11.)
      roomId=h6.y>0.?vec2((h6.x+89.81)/6.012,(level-12.73)/3.832):
        vec2((h6.x+88.86)/5.89,(level-12.73)/3.76);
    }
    vec3 lights=windowRandom(floor(roomId)+vec2(15.,82.));
    float ceiling=smoothstep(size.y+.14,size.y+.44,xy.y+3.3*ray.y/max(.15,-dot(ray,n)));
    vec3 lamp=vec3(1.,.81,.63);
    night+=lamp*step(.47,lights.x)*(.21+.13*ceiling)*(.67+.33*reveal)*(.82+.26*lights.z);
   }
   result=mix(result,night,windowEvening);
  }
  float frame=(1.-smoothstep(.016-pixel*.5,.016+pixel*.5,d))*min(1.,.04/pixel);
  float seal=(1.-smoothstep(.03-pixel*.5,.03+pixel*.5,d))*min(1.,.06/pixel);
  outgoingLight=mix(result*(1.-.54*seal),vec3(.052,.066,.077)*(1.-.89*windowEvening)+light*.21,frame);
 }
`;

const roomLight=`
uniform bool windowSpandrel;
vec3 windowRandom(vec2 seed){
 vec3 h=fract(vec3(seed.xyx)*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.xxy+h.yzz)*h.zyx);
}
`;

function windowShader(shader){
 shader.vertexShader='attribute vec4 paneMetric;\nattribute vec2 paneOrigin;\n'+varying+shader.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\nvPane=paneMetric;vPaneOrigin=paneOrigin*.01;');
 shader.fragmentShader=varying+reflection+roomLight+shader.fragmentShader.replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>');
}

// Transparent entrance and corridor panes retain their alpha and real interiors.
function clearShader(shader){
 shader.fragmentShader=reflection+shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 ray=normalize(-(vec4(vViewPosition,0.)*viewMatrix).xyz);
  vec3 n=inverseTransformDirection(normal,viewMatrix);
  outgoingLight=totalDiffuse*.13+totalSpecular*.62+glassSky(ray,n)*mix(1.62,.21,windowEvening)+totalEmissiveRadiance;
  #include <opaque_fragment>
 `);
}

// Extra batches on the rear elevations. Restrict mixed colours to the
// actual windows so the straps on Hall 4 and the street posts stay metal.
const rearGlass={
 '60_72_72':p=>p.x< -66.32&&p.x> -66.4&&p.y>19,
 '72_96_96':p=>p.x< -70&&p.z> -41&&p.z< -15&&p.y<14,
 '48_72_72':p=>p.x<61&&p.z< -67&&p.z> -69,
};
const glazing=/exterior_(108_132_144|84_108_108|132_180_180|156_192_192|36_60_60|60_48_48|84_120_120|84_144_132|156_180_180|72_108_108|72_120_120|96_132_144|96_144_144|72_96_108)@1|H23 photo h2-|H3 bridge upper panes|H7 (stair|bridge) glazing|(?:House pane|Shop window|Street window)$/;
const spandrel=/exterior_(156_180_168|204_216_204|228_204_168)@1|H23 photo h2-(upper|lower)/;

export function finishWindows(model){
 model.updateMatrixWorld(true);
 const evening={value:0};
 const bind=compile=>shader=>{
  shader.uniforms.windowEvening=evening;
  compile(shader);
 };
 const clear=bind(clearShader);
 const paneShader=opaque=>bind(shader=>{
  shader.uniforms.windowSpandrel={value:opaque};
  windowShader(shader);
 });
 const windows=paneShader(false),panels=paneShader(true);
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
  }else{
   const accept=rearGlass[o.name.match(/^exterior_(\d+_\d+_\d+)@1$/)?.[1]];
   const panel=spandrel.test(o.name);
   if(!accept&&!panel&&!glazing.test(o.name))return;
   paneCoordinates(o,accept);
   const pane=o.material=m.clone();
   pane.onBeforeCompile=panel?panels:windows;
   pane.customProgramCacheKey=()=>'survey-windows-60';
   if(!accept){pane.color.setHex(0x637e90);pane.roughness=.22;pane.metalness=.54;}
  }
 });
 return evening;
}
