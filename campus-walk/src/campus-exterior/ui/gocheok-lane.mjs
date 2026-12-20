import {BufferGeometry,CanvasTexture,DoubleSide,Float32BufferAttribute,Mesh,MeshLambertMaterial,SRGBColorSpace,Vector3} from 'three';
import {isIOS,textureContext} from './ios-compat.js';

// 2025 Seoul orthophoto R37 and August 2026 Roadview 1212986275, 6279,
// 6287 and 1213082933. Bake the paint in the local street frame once.
const along=x=>.22*x+14;
const island=[[-63.3,11.6],[-62.5,10.9],[-40,16.1],[-39.8,16.8],[-61.9,25.3],[-63,24.6]];
function roadPaint(){
 const canvas=document.createElement('canvas'),density=isIOS?8:16;
 canvas.width=216*density;canvas.height=42*density;
 const c=textureContext(canvas),px=canvas.width/216;
 const pale='#faf8ef',gold='#f6be31';
 function path(points){
  c.beginPath();for(const [x,z] of points)c.lineTo(x,z);
 }
 function line(points,col=pale,w=.16){
  path(points);c.lineWidth=w;c.strokeStyle=col;c.stroke();
 }
 function paint(points,col){
  path(points);c.fillStyle=col;c.fill();
 }
 function rect(x,z,w,h,col){c.fillStyle=col;c.fillRect(x,z,w,h);}
 function marking(x,z,angle,kind){
  c.save();c.translate(x,z);c.rotate(angle);
  if(kind==='diamond'){
   line([[-1.82,0],[0,-.64],[1.82,0],[0,.64],[-1.82,0]],pale,.22);
  }else if(kind==='arrow'){
   rect(-1.5,-.105,2.06,.21,pale);
   paint([[.54,-.48],[1.79,0],[.54,.48]],pale);
  }else{
   c.rotate(Math.PI/2);c.scale(.035,.05);
   c.font='bold 37px "Malgun Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';
   c.fillStyle=pale;c.fillText('일방',0,-21);c.fillText('통행',0,21);
  }
  c.restore();
 }
 function crossing(x,z,angle,width,col){
  c.save();c.translate(x,z);c.rotate(angle);
  c.clearRect(-1.86,-width/2,3.72,width);
  for(let i=-width/2+.1;i<width/2-.24;i+=.87)rect(-1.82,i,3.64,.45,col);
  for(const k of [-1,1])rect(2.3*k-.09,-width/2,.18,width,col);
  c.restore();
 }
 c.setTransform(px,-.22*px,0,px,186*px,-14*px);
 // Maintain the broken kerb lines on both sides west of the crossing.
 const north=[[-184,-20.94],[-136,-11.35],[-129,-9.77],[-120,-7.46],[-110,-5.24],[-100,-2.44],[-90,-.93],[-80,1.59],[-70,3.75],[-50,8.36],[-30,13.02],[-12,16.63],[17,21.18],[26,23.57]];
 c.setLineDash([2.2,1.3]);line(north,gold,.15);
 line([[-184,-15.64],[-136,-5.84],[-120,-1.85],[-100,2.03],[-80,6.04],[-75,7.51]],gold,.15);
 c.setLineDash([]);
 for(const x of [-164,-128,-93,7]){
  const z=x*.22+22.3;
  marking(x,z,.216,'oneway');
  c.save();c.translate(x-4.34,z-.96);c.rotate(1.79);
  c.beginPath();c.arc(0,0,1.35,0,Math.PI*2);c.lineWidth=.16;c.strokeStyle=pale;c.stroke();
  c.scale(.04,.04);c.font='bold 37px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=pale;c.fillText('20',0,2);c.restore();
 }
 crossing(-80.1,3.89,.232,5.3,gold);
 // A triangular refuge between the fork and the lower, two-way branch.
 const gore=[[-64,12.9],[-63.5,10.12],[-62.2,9.84],[-29.6,17.56],[-39.9,19.6],[-63,26.1]];
 c.save();path(gore);c.clip();
 for(let x=-65;x<-25;x+=1.56)line([[x,9],[x+8,25]],gold,.16);
 c.restore();line([...gore,gore[0]],gold,.18);
 line([[-75.15,7.82],[-74.5,10.4],[-73.3,28.5]],gold);
 line([[-69.23,11.67],[-68.49,24.8]],gold,.18);
 line([[-69.23,11.67],[-64.27,11.54]],pale,.35);
 line([[-73.5,24.86],[-68.49,24.8]],pale,.35);
 line([[-63,26.1],[-37,16.4]],gold);
 line([[-66,34.6],[-34,22.17],[-28,21.2]],gold);
 for(const [x,z,a] of [[-87,1.7,.22],[-60.3,7.6,3.37],[-66.3,15.8,1.52],[-71.4,21.88,-1.63],[-8,23.5,.19],[-14.2,17.7,3.32]])marking(x,z,a,'arrow');
 for(const [x,z,a] of [[-54.1,9.87,.22],[-32.2,14.35,.19],[-59.1,27.77,-.36],[-57.3,31.34,-.36]])marking(x,z,a,'diamond');
 crossing(-48.75,11.2,.23,5.05,gold);
 crossing(-46.6,22.25,-.39,5.92,gold);
 crossing(-24.16,17.75,.196,7.64,pale);
 crossing(-77.5,33.64,-.38,6.84,gold);
 c.setLineDash([3.1,1.45]);line([[-21,19],[-1.4,22.6],[1,22.95]],pale,.14);
 line([[10.8,24.72],[23,26.1]],pale,.14);c.setLineDash([]);
 // The refuge is raised separately but shares the texture and draw.
 paint(island,'#a9a298');c.save();c.clip();
 for(let x=-64;x< -39;x+=.42)rect(x,10,.037,18,'#706a64');
 for(let z=10;z<27;z+=.42)rect(-64,z,27,.037,'#706a64');
 c.restore();line([...island,island[0]],'#d9cfbc',.41);
 // Unused edge of the sheet supplies the solid colours for the curb.
 c.resetTransform();
 for(const [i,col] of ['#756f66','#d8cdb5','#954336','#efbc4d','#b5b9b7','#444747','#596936'].entries())rect(i*24,canvas.height-26,24,26,col);
 // Keep a neutral colour around the stroke edges for mip filtering.
 c.globalCompositeOperation='destination-over';
 rect(0,0,canvas.width,canvas.height,'#faf8ef08');
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=8;
 return map;
}

export function fitGocheokLane(model){
 const ex=model.getObjectByName('DMU_EXTERIOR'),road=ex.getObjectByName('exterior_192_108_84@1');
 if(!road)return;
 // The base also includes the vertical edges at the pavement seams.
 road.material=road.material.clone();
 road.material.color.setRGB(.119,.128,.136);
 const map=roadPaint(),xyz=[],uv=[],v=new Vector3();
 function vertex([x,y,z],col){
  xyz.push(x,y,z);
  if(col===undefined)uv.push((x+186)/216,1-(z-along(x))/42);
  else uv.push((12+24*col)/map.image.width,13/map.image.height);
 }
 function tri(a,b,c,col){vertex(a,col);vertex(b,col);vertex(c,col);}
 function quad(a,b,c,d,col){tri(a,b,c,col);tri(c,d,a,col);}
 // Copy only the existing road surface, following its surveyed crossfall
 // exactly. Keep its original indices and the collision mesh intact.
 const g=road.geometry,p=g.attributes.position,ix=g.index,transform=ex.matrixWorld.clone().invert().multiply(road.matrixWorld);
 const edge=new Map();
 for(let i=0;i<ix.count;i+=3){
  const points=[];
  for(let j=0;j<3;j++){
   const {x,y,z}=v.fromBufferAttribute(p,ix.getX(i+j)).applyMatrix4(transform);
   if(x< -136.01||x>27.03||z<along(x)+2||z>along(x)+15||y>1||y< -1)break;
   points.push([x,y+.022,z]);
  }
  if(points.length!==3)continue;
  const [[x,,z],[u,,s],[X,,Z]]=points;
  if((s-z)*(X-x)-(u-x)*(Z-z)<.001)continue;
  tri(...points);
  for(const a of points){
   if(a[0]< -80.01||a[0]>-19.97)continue;
   if(!edge.has(a[0])||edge.get(a[0])[2]<a[2])edge.set(a[0],a);
  }
 }
 function strip(rows){
  for(let i=1;i<rows.length;i++)for(let k=1;k<rows[i].length;k++)
   quad(rows[i-1][k-1],rows[i-1][k],rows[i][k],rows[i][k-1]);
 }
 // Western end, from the entrance to the apartment fence past the café.
 const west=[[-184,-21.35,-.46,-.52,-.54],[-180,-20.49,-.48,-.55,-.65],[-176,-19.69,-.49,-.59,-.87],
  [-168,-18.12,-.52,-.65,-1.04],[-160,-16.49,-.57,-.73,-1.19],[-152,-14.9,-.6,-.8,-1.26],
  [-148,-14.15,-.59,-.74,-1.12],[-144,-13.33,-.54,-.66,-.97],[-140,-12.55,-.53,-.56,-.75],
  [-135.996,-11.702,-.208,-.264,-.304]];
 strip(west.map(([x,z,y,m,Y])=>[[x,y,z],[x,(y+m)/2,z+1.55],[x,m,z+3.1],[x,(m+Y)/2,z+4.65],[x,Y,z+6.2]]));
 // Match the lower road by the southern shop fronts. Keep the plane
 // below all thresholds and feather its shoulders down to the old grade.
 const stations=[[-80.1,30.5,-1.71,38.14,-2.04],[-75.56,28.7,-1.58,36.37,-1.9],
  [-73.3,9.9,-.4,35.5,-1.83],[-68,9.5,-.24,33.4,-1.7],[-64,10,-.25,31.82,-1.56],
  [-50,13.2,-.32,26.35,-1.1],[-38,16,-.22,21.8,-.8],[-30,19.7,-.24,21.44,-.59],[-19.95,23,-.24,23.21,-.4]];
 const roadRows=[];
 for(const a of [...edge.values()].sort((a,b)=>a[0]-b[0])){
  const x=a[0],i=stations.findIndex(b=>b[0]>x),l=stations[i-1],r=stations[i],t=(x-l[0])/(r[0]-l[0]);
  const blend=k=>l[k]+(r[k]-l[k])*t;
  const end=[x,blend(4)+.055,blend(3)];
  const start=x< -73.4?[x,blend(2),blend(1)]:a;
  roadRows.push([start,[x,(start[1]+end[1])*.5+.04,(start[2]+end[2])*.5],end,[x,end[1]-.27,end[2]+.12]]);
 }
 strip(roadRows);
 const refuge=(x,z)=>-.08-.056*(z-10.6-.219*(x+63));
 const rim=island.map(([x,z])=>[x,refuge(x,z),z]);
 for(let i=0;i<rim.length;i++){
  const p=rim[i],q=rim[(i+1)%rim.length],foot=([x,y,z])=>[x,y-.64,z];
  tri([-55,refuge(-55,16.5),16.5],q,p);
  quad(p,q,foot(q),foot(p),0);
 }
 const pavingCount=xyz.length/3;
 // The heart-shaped marker and the open ball frame at the fork, reduced
 // to flat bands. The relief and the lettering are too small at this scale.
 function pedestal(x,z,h,H,r,R,col,aspect=1,n=6){
  const y=refuge(x,z),angle=2*Math.PI/n;
  const side=(j,v,w)=>[x+Math.sin(j*angle)*w*aspect,y+v,z+Math.cos(j*angle)*w];
  for(let i=0;i<n;i++){
   quad(side(i,h,r),side(i+1,h,r),side(i+1,H,R),side(i,H,R),col);
   tri([x,y+H,z],side(i,H,R),side(i+1,H,R),col);
  }
 }
 for(const [x,z] of [[-60,12.75],[-57.8,13.26],[-53.7,14.14],[-60.2,22.9]]){
  pedestal(x,z,-.08,.4,.39,.66,1);pedestal(x,z,.4,.71,.61,.31,6);
 }
 for(const [x,z] of [[-61.8,12.01],[-62,20.46],[-52.4,20.46],[-50.7,19.81],[-49,19.16],[-47.3,18.5]]){
  pedestal(x,z,-.04,.79,.088,.085,5);pedestal(x,z,.79,.88,.085,.085,3);
 }
 const y=refuge(-61,16);
 function point(u,h,d=0){return [-61+u*.17+d*.985,y+h,16-u*.985+d*.17];}
 pedestal(-61,16,-.12,.23,1.51,1.51,0,.46,12);
 pedestal(-61,16,.23,.3,1.61,1.61,1,.46,12);
 pedestal(-61,16,2.04,2.2,.49,.49,4,.46,12);
 const heart=[[0,.28],[.61,.8],[.9,1.24],[.97,1.6],[.86,1.94],[.63,2.09],[.3,2.12],[0,1.91]];
 for(const k of [-1,1])for(let i=1;i<heart.length;i++){
  const p=(j,f,d)=>point(heart[j][0]*k*f,1.32+(heart[j][1]-1.32)*f,d);
  for(const v of [-.21,.21])quad(p(i-1,1,v),p(i,1,v),p(i,.64,v),p(i-1,.64,v),1);
  for(const f of [1,.64])quad(p(i-1,f,-.21),p(i,f,-.21),p(i,f,.21),p(i-1,f,.21),f===1?4:2);
 }
 for(let i=0;i<16;i++){
  const p=(j,r,f)=>point(Math.cos(j*Math.PI/8)*r*f,2.82+Math.sin(j*Math.PI/8)*r,Math.cos(j*Math.PI/8)*r*(1-f));
  for(const f of [0,.55,1])quad(p(i,.65,f),p(i+1,.65,f),p(i+1,.6,f),p(i,.6,f),4);
  const ring=(j,h)=>point(.64*Math.cos(j*Math.PI/8),h,.64*Math.sin(j*Math.PI/8));
  quad(ring(i,2.77),ring(i+1,2.77),ring(i+1,2.89),ring(i,2.89),3);
 }
 const geo=new BufferGeometry();
 geo.userData.walkFaces=Array.from({length:pavingCount/3},(_,i)=>i*3);
 geo.setAttribute('position',new Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
 geo.computeVertexNormals();
 const material=new MeshLambertMaterial({map,color:road.material.color,side:DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec4 paint=texture2D(map,vMapUv,-.4);
   vec2 metres=vMapUv*vec2(216.,42.);
   vec2 cell=floor(metres*85.);
   float grain=fract(52.982*fract(dot(cell,vec2(.06711,.00584))))-.5;
   float footprint=length(fwidth(metres));
   float fade=1.-smoothstep(.008,.05,footprint);
   vec3 asphalt=diffuseColor.rgb*(1.+.34*fade*grain);
   float ink=max(0.,(paint.a*255.-8.)/247.);
   float edge=clamp(.7*fwidth(ink),.14,.48);
   float coverage=mix(smoothstep(.5-edge,.5+edge,ink),ink,smoothstep(.29,.9,footprint));
   diffuseColor.rgb=mix(asphalt,paint.rgb,coverage);
  `);
 };
 const mesh=new Mesh(geo,material);
 mesh.name='경인로47길 · 회색 아스팔트와 삼각지';mesh.receiveShadow=true;mesh.userData.dmuLettering=true;ex.add(mesh);
}
