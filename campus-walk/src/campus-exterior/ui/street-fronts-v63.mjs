import {BoxGeometry,BufferGeometry,CanvasTexture,CatmullRomCurve3,CylinderGeometry,DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial,RingGeometry,SRGBColorSpace,Vector3} from 'three';
import {details} from './detail-kit-v58.mjs';
import {fitDomeApproach,walkableQuad} from './gocheok-approach.mjs';
import {fitTrafficSignals} from './traffic-signals.mjs';
import {h8StairLocal,h8StairWorld} from './hall8-exterior-stairs-v41.mjs';
import {isIOS,textureContext} from './ios-compat.js';

const steel=0x454d4e,alloy=0x929a98,paper=0xeeeae0,yellow=0xeab447,navy=0x213957;

// The outer lane follows the measured campus kerb then transitions into
// the bridge coordinate system at its outer through lane (v = -15.406).
export const outerLane=[
 [-31,-.646,166],[-28,-.622,151],[-24,-.573,134],[-20,-.525,117],
 [-15,-0.51,105],[-8,-0.48,89],[0,-0.48,76.54],[8,-0.492,67.35],
 [16,-0.487,57.54],[24,-0.368,47.98],[32,-0.113,38.58],[38,0.174,31.92],
 [44,0.358,25.62],[49,0.488,20.33],[54,0.614,16.58],[60,0.737,13.23],
 [66,0.847,10.24],[73,0.969,6.48],[81.8,1.065,1.88],[90,1.159,-2.6],
 [97,1.313,-6.19],[106,1.475,-10],[112,1.547,-12.4],[119,1.579,-15.6],
 [126,1.567,-19.1],[135,1.516,-22.5],[145,1.395,-25.04],[155,1.267,-27.64],
];
for(let s=0;s<=180;s+=10)outerLane.push([
 171.7137+.9580209*s-.2866983*15.406,
 1.16+.17*s/203+.41*Math.sin(s/203*Math.PI),
 -16.0933-.2866983*s-.9580209*15.406
]);

const curve=new CatmullRomCurve3(outerLane.map(p=>new Vector3(...p)));
const end=outerLane.findIndex(p=>p[0]>165),count=outerLane.length-1;
export const slope=x=>Math.max(0,Math.min(1,(167.29683-x)/46))*Math.min(.015,Math.max(-.005,(x+4)*.00073));
export const offset=(p,a,v)=>new Vector3(p.x-Math.sin(a)*v,p.y-slope(p.x)*v,p.z+Math.cos(a)*v);
function heading(i){
 if(i>=end*4)return -.29078;
 const d=curve.getTangent(Math.max(0,i)/(4*count));
 return Math.atan2(d.z,d.x);
}
export function bearing(i,v){
 const a=heading(i);
 return a+(heading(i-8)-2*a+heading(i+8))*.25*Math.max(0,v/32.906);
}

// R36, looking north from the dome. The baked export included two
// parked coaches through the middle barrier, and broken zebra stripes.
// Keep the triangle order of the shared shell for the visibility masks.
function clearRoad(model){
 const p=new Vector3();
 for(const id of ['108_132_144','168_180_180','144_144_132','48_48_48','84_84_72',
  '204_204_192','24_72_156','72_96_96','72_120_72','84_144_96']){
  const o=model.getObjectByName('exterior_'+id+'@1'),g=o.geometry,ix=g.index;
  for(let i=0;i<ix.count;i+=3){
   let remove=true;
   for(let j=0;j<3;j++){
    p.fromBufferAttribute(g.attributes.position,ix.getX(i+j)).applyMatrix4(o.matrixWorld);
    const {x,y,z}=p,v=z+.462*x;
    const coach=x>79&&x<106&&v>50.6&&v<55.4&&y>.54&&y<3.72;
    const rail=id==='168_180_180'&&x>73&&x<106.4&&v>56.5&&v<57.6&&y>.55&&y<1.34;
    const stripe=id==='204_204_192'&&x>44.6&&x<70.5&&z>17.51&&z<48.74&&y>-.83&&y<.55;
    if(!coach&&!rail&&!stripe){remove=false;break;}
   }
   if(remove)ix.setX(i+1,ix.getX(i)).setX(i+2,ix.getX(i));
  }
  ix.needsUpdate=true;
 }
 // At the expansion joint the former access road protruded through
 // the new deck. Lower only its old triangles, not the bridge or water.
 const bank=model.getObjectByName('안양천 수면 · 제방 · 자전거길과 산책로');
 if(bank){
  const a=bank.geometry.attributes.position;
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
   if(x>149&&x<181&&z> -35&&z< -10&&y>1&&y<1.61)a.setY(i,y-.36);
  }
  a.needsUpdate=true;
 }
}

// R12 and R36. The steel divider stops short of the crossing, leaving
// the double yellow line exposed. Posts and reflectors follow the bend.
function streetHardware(model,rows,positions){
 const {box,part,finish}=details(model);
 const centre=i=>new Vector3().fromArray(positions,i*18+9);
 const tube=(colour,x,y,z,h,r,R=r)=>part(new CylinderGeometry(r,R,h,10),colour,x,y+h/2,z);
 function rail(a,b,h,w,d,colour){
  const p=a.clone().lerp(b,.5),v=b.clone().sub(a),l=v.length()/2;
  const m=box(colour,p.x-l,p.x+l,p.z-d/2,p.z+d/2,p.y+h,p.y+h+w);
  m.rotation.order='YXZ';m.rotation.y=-Math.atan2(v.z,v.x);
  m.rotation.z=Math.atan2(v.y,Math.hypot(v.x,v.z));
 }
 for(const [first,last] of [[10,46],[61,rows.length-1]])for(let i=first;i<=last;i++){
  const p=centre(i);
  if(i>first){
   const q=centre(i-1);
   rail(p,q,-.06,.18,.42,0x898783);
   for(const h of [.39,.79])rail(p,q,h,.096,.108,0x929798);
  }
  tube(steel,p.x,p.y+.08,p.z,.84,.052);
  tube(alloy,p.x,p.y+.88,p.z,.06,.064);
  if(i%3===1)tube(yellow,p.x,p.y+.62,p.z,.114,.054);
 }
 // The domed silver lights sit behind the kerb on the campus side.
 for(const [x,z,y] of [[62.7,7.63,.82],[91.04,-7.91,1.21],[128.54,-23.16,1.55]]){
  tube(alloy,x,y-.22,z,8.82,.082,.136);
  tube(steel,x,y-.24,z,.72,.188);
  tube(steel,x,y+7.78,z,.33,.112);
  const p=new Vector3(x,y+7.89,z),q=new Vector3(x+.88,y+8.55,z+1.98);
  rail(p,q,0,.102,.109,alloy);
  rail(q,new Vector3(x+1.36,y+8.57,z+3.08),-.078,.17,.45,steel);
  rail(q,new Vector3(x+1.36,y+8.57,z+3.08),-.105,.028,.383,paper);
 }
 finish();
}

// Paint in lane metres on the asphalt itself. The same continuous grid
// follows the bend past the shops, the stop and the bridge expansion joint.
function roadPaint(length,cross,stop){
 const canvas=document.createElement('canvas');
 canvas.width=isIOS?288:576;
 canvas.height=Math.min(isIOS?2048:4096,Math.round(canvas.width*length/35));
 const c=textureContext(canvas);
 const white='#d8d6ca',amber='#d1a64d';
 c.scale(canvas.width/35,canvas.height/length);
 c.translate(2.094,0);
 function rect(col,x,z,w,h){c.fillStyle=col;c.fillRect(x,z,w,h);}
 rect('#5c5b5c',-2.094,0,35,length);
 // Wheel tracks and occasional strips of renewed asphalt.
 for(let k=0;k<10;k++){
  const v=k<5?k*3.288:30.812-(9-k)*3.288;
  for(const u of [-.92,.92]){
   const fade=c.createLinearGradient(v+u-.44,0,v+u+.44,0);
   fade.addColorStop(0,'#39383800');fade.addColorStop(.5,'#38363542');fade.addColorStop(1,'#39383800');
   rect(fade,v+u-.44,0,.88,length);
  }
  for(let j=0;j<4;j++)rect(j%2?'#2d2a2915':'#bab5af11',v-1.24,((k*31+j*67)%length),2.46,1.4+(j*7+k)%10);
 }
 for(const u of [-1.715,32.41])rect('#d4cfb9',u,0,.13,length);
 for(let i=0;i<4;i++)for(const v of [1.644+3.288*i,29.168-3.288*i]){
  for(let end=length;end>0;end-=11){
   if(end<cross-4||end>cross+9)rect(white,v-.078,end-4.6,.156,4.6);
  }
 }
 for(const v of [14.9,15.91]){
  rect(amber,v-.075,0,.15,cross-4.4);rect(amber,v-.075,cross+4.4,.15,length-cross-4.4);
 }
 for(let i=0;i<33;i++)rect(white,-1.45+i*1.04,cross-3.24,.5,6.48);
 rect(white,-1.56,cross+5,16.35,.46);rect(white,16,cross-5.46,16.29,.46);
 function stencil(v,t,reverse,kind){
  c.save();c.translate(v,t);if(reverse)c.rotate(Math.PI);
  c.fillStyle=white;
  if(kind==='arrow'){
   c.beginPath();c.moveTo(0,-2.4);c.lineTo(-.67,-.18);c.lineTo(-.13,-.54);c.lineTo(-.13,2.4);
   c.lineTo(.13,2.4);c.lineTo(.13,-.54);c.lineTo(.67,-.18);c.closePath();c.fill();
  }else{
   c.scale(.023,.044);c.textAlign='center';c.textBaseline='middle';c.font='bold 54px "Malgun Gothic",sans-serif';
   c.fillText(kind,0,0);
  }
  c.restore();
 }
 for(const side of [-1,1]){
  for(let k=0;k<5;k++){
   if(side<0&&k===3)continue;
   const lane=side<0?3.288*k:30.812-3.288*k;
   stencil(lane,cross-side*14,side>0,'arrow');
   stencil(lane,cross-side*68,side>0,'arrow');
  }
 }
 // Keep-clear box in front of the 경인로47길 junction, on the approach
 // west of the zebra stripes. Bake it into the asphalt to avoid flicker.
 c.save();
 c.translate(-1.61,cross-19.8);
 c.strokeStyle=amber;c.lineWidth=.15;
 c.strokeRect(0,0,9.65,9.56);
 c.beginPath();c.rect(0,0,9.65,9.56);c.clip();
 for(let i=-8;i<=8;i+=2){
  c.beginPath();c.moveTo(i,0);c.lineTo(i+9.56,9.56);c.stroke();
 }
 c.restore();
 // Broken blue line and red boarding lane at the median shelter.
 rect('#874947',11.54,cross+5.6,3.19,stop-cross+20);
 for(let j=-3;j<=5;j++)rect('#4989bb',11.58,stop+j*4.7-1.54,.16,3.08);
 for(const z of [stop-11,stop+11])rect(white,11.78,z,2.79,.13);
 for(let j=-3;j<=3;j++)rect(white,11.84,stop+j*3.15-.84,.12,1.68);
 stencil(13.152,stop-3,false,'버스');stencil(13.152,stop+3,false,'정류장');
 for(const z of [length-1.4,length-1.04])rect('#323438',-2.094,z,35,.19);
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=8;
 return map;
}

function gyeonginRoad(model,tools){
 const {group}=tools;
 clearRoad(model);
 // Width, elevation and centre line agree with the five lanes each way
 // on the bridge. Smooth the skew of the far kerb around the crossing.
 const rows=[],point=new Vector3(),pos=[],uv=[],index=[];
 let length=0,cross,stop;
 for(let i=0;i<=end*4;i++){
  const t=i/(4*count),p=curve.getPoint(t);
  if(i)length+=p.distanceTo(point);
  point.copy(p);
  if(i===13*4)cross=length;
  if(i===18*4)stop=length;
  rows.push({p,angle:heading(i),length});
 }
 const offsets=[-2.094,0,7,15.406,25,32.906];
 for(let i=0;i<rows.length;i++){
  const {p,length:s}=rows[i];
  for(let j=0;j<offsets.length;j++){
   const v=offsets[j],at=offset(p,bearing(i,v),v);
   if(v<0)at.y+=Math.max(0,1-Math.abs(p.x-56)/12)*.09;
   const {x,y,z}=at;
   if(j===offsets.length-1)rows[i].kerb=new Vector3(x,y,z);
   pos.push(x,y,z);uv.push((v+2.094)/35,1-s/length);
   if(i&&j){
    const k=pos.length/3-1,m=k-offsets.length;
    index.push(m-1,m,k,k,k-1,m-1);
   }
  }
 }
 const mesh=new BufferGeometry();
 mesh.setAttribute('position',new Float32BufferAttribute(pos,3));
 mesh.setAttribute('uv',new Float32BufferAttribute(uv,2));mesh.setIndex(index);mesh.computeVertexNormals();
 const road=new Mesh(mesh,new MeshStandardMaterial({map:roadPaint(length,cross,stop),roughness:.89}));
 road.name='Gyeongin-ro';group.add(road);
 streetHardware(model,rows,pos);
 fitTrafficSignals(model,tools);
 busStop(model,tools,rows);
 fitDomeApproach(model,rows,tools);
}

// R36, R38. Leave the storefronts in their surveyed positions. Their
// thresholds, the red lane and the terrace corner are on different grades.
function frontWalk({box,surface,block}){
 // [x, storefront, kerb, paving height], west to east.
 // Start with the narrow seam beside the H8 driveway, then widen to the shopfronts.
 const shops=[[-129,-10.28,-10.07,-.274],[-125,-9.32,-9.04,-.311],
  [-123,-8.82,-8.53,-.31],[-120,-8.16,-7.77,-.297],
  [-115,-7.08,-6.68,-.3],[-114.4,-10.31,-6.55,-.11],
  [-110,-9.29,-5.56,-.16],[-100,-7.01,-2.77,-.108],
  [-96.64,-6.41,-2.26,-.081],[-90,-4.9,-1.26,-.03],[-79.87,-2.58,1.27,-.008],
  [-72.83,-3.06,2.81,.014],[-70,-2.47,3.43,.009],[-64.38,-1.31,4.73,-.028],
  [-64.01,-.56,4.81,-.032],[-63.31,-.12,4.97,-.035],[-62.62,-.08,5.13,-.038],
  [-61.54,2.42,5.38,-.044],[-50,5.2,8.03,-.085],[-39.47,7.73,10.56,-.082],
  [-35.07,9.82,11.57,-.068],[-30,10.84,12.73,-.032],[-22.81,12.26,14.17,.041],
  [-18.76,12.34,14.98,.061],[-12,13.5,16.31,.125],[-3.23,15.08,17.69,.245],
  // Leave room beside the projecting shop windows at the library corner.
  [1.04,17.2,18.62,.31],[11,18.74,20.2,.43],
  [11.37,17.35,20.26,.44],[16.26,17.44,20.7,.49],[17.55,18.89,19.06,.451]];
 for(let i=1;i<shops.length;i++){
  const a=shops[i-1],b=shops[i],x=a[0],X=b[0];
  for(const curb of [false,true]){
   const m=box('H1 paving',curb?0x918e85:0xb5b1a6,x,X,-.56,0,-.5,.5);
   const p=m.geometry.attributes.position;
   for(let j=0;j<p.count;j++){
    const [,z,Z,y]=p.getX(j)>0?b:a;
    p.setZ(j,p.getZ(j)>0?(curb?Z:Z-.14):(curb?Z-.14:z));
    p.setY(j,p.getY(j)+y+(curb?.012:0));
   }
   m.geometry.computeVertexNormals();
  }
  surface(x,X,Math.min(a[1],b[1])-.1,Math.max(a[2],b[2])+.08,-.87,.83,(u,v)=>{
   const t=(u-x)/(X-x),front=a[1]+t*(b[1]-a[1]),road=a[2]+t*(b[2]-a[2]);
   if(u>=-114.4&&u<11.37&&v<front+(u>.8?.49:.33))return null;
   if(v<front)return;
   if(v<=road+.045)return a[3]+t*(b[3]-a[3]);
  });
 }
 // Keep the two striped poles out of the route through the alley.
 for(const [x,z] of [[-100.25,-5.17],[-97.48,-4.54]])block(x-.15,x+.15,z-.15,z+.15,-.53,2);
 // The back court and the alley are below the library.
 box('Rear court',0x928e81,-1.45,4.71,.18,.864,-4.3,.12);
 block(-6.7,-.58,-8.55,-2.83,-.5,1.7);
 surface(-1.45,4.71,-4.3,.12,.54,1.2,()=>.864);
 // Two missing strips in the original walking mesh. Keep to the inside
 // of each curb and stop short of the fixed bicycle rack and gateposts.
 surface(26.74,37.43,10.39,18.47,.22,.99,(x,z)=>{
  const back=16.06-x*.157,front=x<31.55?13.61+x*.08:21.63-x*.175;
  if(z<back+.05||z>front+2.3)return;
  const h=.655-(z-back)*.031;
  // Ease onto the higher street grade across the former tree strip.
  const t=Math.min(1,Math.max(0,(z-front+1.2)/1.9));
  return h+t*(.63+.012*(x-31)-.05*(z-front)-h);
 });
 surface(43.94,51.42,7.92,13.47,.29,1.16,(x,z)=>{
  const back=16.06-x*.157-Math.max(0,x-50.18)*.14;
  if(z>=back+.06&&z<=35.78-.508*x)return .74+(x-45)*.013-(z-back)*.033;
 });
}

// The exported sidewalk bends and changes grade at the curb. Use the same
// elevation for the top of a paving strip and for its raised markings.
function strip(box,colour,x,X,z,Z,low,high,thickness=.025){
 const o=box(colour,x,X,z,Z,low-thickness,low);
 const p=o.geometry.attributes.position;
 for(let j=0;j<p.count;j++)if(p.getZ(j)>0)p.setY(j,p.getY(j)+high-low);
 o.geometry.computeVertexNormals();
}

// V02, R12. Follow both original gateposts and leave the open leaves and
// the sculpture in place. The two temporary banners face the street.
function pedestrianGate(model){
 const {box,sign,finish,group}=details(model);
 const a=Math.atan2(.77,7.29);
 for(const [x,z] of [[36.63,9.17],[43.92,8.4]]){
  box(alloy,x-.043,x+.043,z-.043,z+.043,2.79,5.68);
  box(steel,x-.094,x+.094,z-.094,z+.094,2.79,2.92);
 }
 for(const [y,bg,title] of [[5.03,0x264b78,'2027학년도 산업체위탁 과정 운영'],[3.92,0x268073,'2027학년도 수시2차 신입생 모집']]){
  for(const h of [y-.49,y+.49])box(alloy,36.55,44,8.771,8.799,h-.02,h+.02).rotation.y=a;
  // V02 00:00–00:02. Only the lower banner's small line is legible.
  if(y>4)sign(40.275,y,8.785,a,7.29,.98,title,paper,bg);
  else{
   sign(40.275,y+.124,8.785,a,7.29,.732,title,paper,bg);
   sign(40.275,y-.366,8.785,a,7.29,.248,'모집기간 : 2026. 11. 11.(수) ~ 2026. 11. 25.(수)',paper,bg);
  }
 }
 // A stainless threshold follows the gate across the junction where the
 // two original paving grades intersect (the silver strip in V02).
 for(let j=0;j<7;j++){
  const dz=(j-3)*.071,top=.723+(j%2)*.004;
  const plate=box(j%2?0x858a88:0xa9adab,37.21,44.29,9.645+dz,9.716+dz,top-.073,top);
  plate.rotation.order='YXZ';plate.rotation.y=a;plate.rotation.z=.013;
 }
 // Continue the existing tactile path to the public sidewalk.
 const run=[[-3.38,.236],[-.996,.321],[2.004,.425],[5.004,.554],[8.09,.666],[9,.699],[9.42,.753],[9.92,.755]];
 for(let i=1;i<run.length;i++){
  const [z,y]=run[i-1],[Z,Y]=run[i];
  strip(box,0xcfa44f,42.024,42.28,z,Z,y,Y);
  for(let x=42.04;x<42.26;x+=.062)strip(box,0xe3b151,x,x+.034,z,Z,y+.01,Y+.01,.012);
 }
 // Existing black stone plaque at the vehicle gate.
 sign(97.955,4.989,-21.943,Math.atan2(4.032,-.992),3.97,.655,'동 양 미 래 대 학 교',0xe6dfc7);
 finish();
 // In V02 the ink shows through the unbacked fabric when walking out.
 for(const mesh of group.children)if(mesh.userData.dmuLettering)mesh.material.side=DoubleSide;
}

// The two street trees stand behind the display wires, in the paved
// forecourt. Move each packed trunk, branch set and crown as a unit before
// binding collisions or sampling the upper branches in finishVegetation.
function gateTrees(model,{box},block){
 const p=new Vector3();
 for(const [id,first,end] of [['96_96_84',40782,44022],['84_96_48',73440,77760],['84_72_72',487314,507600]]){
  const mesh=model.getObjectByName('exterior_'+id+'@1'),g=mesh.geometry;
  const pos=g.attributes.position,local=mesh.matrixWorld.clone().invert();
  for(const i of new Set(g.index.array.subarray(first,end))){
   p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
   if(p.x<29||p.x>39||p.z<12||p.z>19)continue;
   if(id==='84_72_72'){p.x-=.7;p.z-=2.78;}
   else p.z-=3.12;
   p.y-=.105;p.applyMatrix4(local);
   pos.setXYZ(i,p.x,p.y,p.z);
  }
  pos.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
 }
 for(const [x,z,y] of [[31.39,13.16,.636],[34.51,12.73,.667]]){
  box(0x494039,x-.58,x+.58,z-.58,z+.58,y-.13,y);
  for(const s of [-1,1]){
   box(steel,x-.64,x+.64,z+s*.61-.03,z+s*.61+.03,y-.13,y+.02);
   box(steel,x+s*.61-.03,x+s*.61+.03,z-.58,z+.58,y-.13,y+.02);
  }
  block(x-.17,x+.17,z-.17,z+.17,.1,3);
 }
}

// Gocheok rest area west of the pedestrian gate. Retain the open steel
// spokes of the original canopy. The sign and the slatted seats face out.
function gocheokShelter({box,part,sign},block){
 const x=22.14,z=14.415,iron=0x303136,wood=0x874734;
 function round(r,y,Y,col,u=x,v=z){
  return part(new CylinderGeometry(r,r,Y-y,24),col,u,(y+Y)/2,v);
 }
 part(new CylinderGeometry(2.44,2.44,.36,64,1,true),iron,x,3.29,z);
 part(new RingGeometry(2.01,2.44,64).rotateX(-Math.PI/2),0x777a7c,x,3.471,z);
 part(new CylinderGeometry(2.45,2.45,.039,64,1,true),alloy,x,3.46,z);
 round(.29,.45,.88,iron);
 round(.195,.87,3.23,0x3b5031);
 for(let j=0;j<14;j++){
  const a=j*Math.PI/7;
  round(.016,.87,3.235,j%3?0x495138:0x897b54,x+.22*Math.sin(a),z+.22*Math.cos(a));
 }
 for(let y=1;y<3.23;y+=.39)round(.246,y,y+.022,steel);
 block(x-.24,x+.24,z-.24,z+.24,.25,3.2);
 const face=z+1.97;
 box(iron,x-1,x+1,face-.09,face+.09,3.45,4.22);
 box(iron,x-.69,x+.69,face-.09,face+.09,4.2,4.53);
 for(const u of [x-.69,x+.69])round(.31,4.13,4.31,iron,u,face).rotation.x=Math.PI/2;
 sign(x-.24,4.12,face+.095,0,1.49,.4,'그라운드');
 sign(x+.49,3.755,face+.095,0,.87,.44,'고척');
 round(.196,4.19,4.23,0xbc2938,x+.63,face+.104).rotation.x=Math.PI/2;
 for(const a of [0,Math.PI/2,.55])box(iron,x+.442,x+.818,face+.126,face+.133,4.202,4.217).rotation.z=a;
 // Three arcs with a gap between the seats. Bend each plank in plan.
 for(const start of [-.6,1.49,3.58]){
  for(let j=0;j<4;j++){
   const g=new BoxGeometry(1,.077,.105,16),pos=g.attributes.position;
   for(let i=0;i<pos.count;i++){
    const a=start+(pos.getX(i)+.5)*1.53,r=1.29+.114*j+pos.getZ(i);
    pos.setXYZ(i,r*Math.sin(a),pos.getY(i),r*Math.cos(a));
   }
   g.computeVertexNormals();part(g,j%2?wood:0x743e30,x,.947,z);
  }
  for(let i=0;i<6;i++){
   const a=start+.095+i*.268,u=x+1.46*Math.sin(a),v=z+1.46*Math.cos(a);
   if(i===0||i===5)box(iron,u-.065,u+.065,v-.214,v+.214,.43,.919).rotation.y=a;
   block(u-.14,u+.14,v-.14,v+.14,.27,.99);
  }
 }
 for(const [u,v] of [[18.24,13.22],[18.64,14.69],[19.65,15.76]]){
  round(.26,.44,.932,iron,u,v);round(.285,.93,.98,wood,u,v);
  for(let j=-2;j<=2;j++){
   const w=Math.sqrt(.279**2-(j*.095)**2);
   box(0x41261f,u-w,u+w,v+j*.095-.005,v+j*.095+.005,.98,.983);
  }
 }
 // Rear seat and the dark brick plinth below the five ventilation grilles.
 box(iron,17.6,27.18,11.38,11.79,.45,.95);
 for(let i=0;i<4;i++)box(wood,17.57,27.21,11.35+i*.122,11.46+i*.122,.95,1.01);
 block(17.6,27.18,11.38,11.79,.2,1.01);
 for(const u of [19.8,24.14])box(steel,u-.022,u+.022,10.64,10.7,.65,2.51);
 sign(21.97,2.18,10.71,0,4.42,.59,'금연  ·  금주 구역',0x2f3a40,0xe1c55d);
 const a=Math.atan2(1,.18);
 for(let j=0;j<6;j++)box(j%2?0x464849:0x535353,12.544,19.38,13.41,13.55,.475+j*.098,.57+j*.098).rotation.y=a;
 box(steel,12.5,19.42,13.385,13.6,1.061,1.125).rotation.y=a;
 box(0x8f3739,12.5,19.42,13.405,13.55,2.80,2.84).rotation.y=a;
 box(alloy,12.5,19.42,13.395,13.57,3.21,3.29).rotation.y=a;
 sign(16.133,3.016,13.213,a,2.77,.33,'그라운드 고척',0x2f3436);
}

// The outer pair hangs between the camera pole and the street light.
// Use the two campus notices from V02 for the changing street copy.
function streetBanners({part,box,sign},block){
 const dark=0x3d4244,L=26.12,R=44.31,z=17.64;
 for(const x of [L,R]){
  const col=x===L?dark:alloy;
  part(new CylinderGeometry(.081,.136,7.45,12),col,x,4.07,z);
  part(new CylinderGeometry(.186,.225,.23,12),col,x,.61,z);
  for(const y of [1.4,3.49,4.72,5.08,6.43,7.22])part(new CylinderGeometry(.137,.137,.048,12),steel,x,y,z);
  block(x-.105,x+.105,z-.105,z+.105,.22,3);
 }
 box(dark,L-.343,L+.343,z+.05,z+.25,3,4.36);
 sign(L,3.68,z+.251,0,.59,1.246,'구로구',paper,0x347094);
 box(dark,L-.55,L+.55,z-.046,z+.046,6.78,6.87);
 for(const x of [L-.47,L+.47])part(new CylinderGeometry(.094,.072,.21,12),alloy,x,6.69,z);
 // Road name blade and projecting lamp.
 box(alloy,R-.035,R+.035,z,z+2.92,7.64,7.72);
 box(steel,R-.177,R+.177,z+2.37,z+3.24,7.56,7.68);
 box(paper,R-.152,R+.152,z+2.42,z+3.2,7.54,7.563);
 box(alloy,R,R+2.63,z-.03,z+.03,6.57,6.63);
 box(alloy,R+.16,R+2.61,z-.027,z+.027,6.015,6.59);
 sign(R+1.385,6.303,z+.03,0,2.41,.541,'경 인 로 4 7 길\nGyeongin-ro 47-gil',paper,0x183e7b);
 for(const [x,y,w,back] of [[32.55,5.75,9.78,0xafc4d6],[33.94,4.081,9.04,0xdcb8ae]]){
  for(const h of [y-.63,y+.63])box(alloy,L,R,z-.01,z+.01,h-.011,h+.011);
  box(paper,x-w/2,x+w/2,z-.016,z+.016,y-.63,y+.63);
  box(back,x-w/2+.04,x+w/2-.04,z-.022,z-.016,y-.595,y+.595);
 }
 const blue=0x1d5aa9,red=0xb63f44;
 sign(28.66,5.75,z+.021,0,1.92,1.19,'2027\n학년도',paper,blue);
 sign(32.23,5.75,z+.021,0,5.22,1.19,'신입생 모집',paper,blue);
 sign(36.12,5.75,z+.021,0,2.56,1.19,'동양미래대학교',paper,blue);
 sign(30.7,4.081,z+.021,0,2.48,1.19,'수시 2차',paper,red);
 sign(34.01,4.081,z+.021,0,4.14,1.19,'11.11. ~ 11.25.',0xffe39c,red);
 sign(37.24,4.081,z+.021,0,2.32,1.19,'동양미래\n대학교',navy,paper);
}

function gateForecourt(model,{block,cut}){
 // Remove the old blank panels, their lines and the six pale cylinders.
 for(const [id,...bounds] of [
  ['144_144_132',[26.9,3.3,16,38.5,6.4,17.5]],
  ['84_96_96',[23.7,.6,17.4,23.88,7,17.59],[43.71,.6,15.63,43.89,7.26,15.81],
   [23.7,4.65,15.63,43.89,6.46,17.59]],
  ['192_180_144',[17.92,.51,12.9,25.1,1,16.4]],
  ['84_84_72',[17.92,.94,12.9,25.1,1,16.4]]
 ])cut(model.getObjectByName('exterior_'+id+'@1'),...bounds);
 const k=details(model);
 gateTrees(model,k,block);
 gocheokShelter(k,block);
 streetBanners(k,block);
 // Flush iron covers in the granite approach, and at the lowered kerb.
 for(const [x,y,z] of [[39.6,.732,12.13],[41.2,.735,12.13],[41.15,.568,19],[32.53,.654,16.8]]){
  const pitch=z<14?0:z>18?.026:.059;
  k.part(new CylinderGeometry(.341,.341,.036,32),0x514d46,x,y-.018,z).rotation.x=pitch;
  k.part(new RingGeometry(.293,.312,32).rotateX(-Math.PI/2),0x252929,x,y+.003,z).rotation.x=pitch;
  for(let j=-4;j<=4;j++){
   const w=Math.sqrt(.281**2-(j*.06)**2);
   k.box(steel,x-w,x+w,z+j*.06-.007,z+j*.06+.007,y-.01-j*.06*pitch,y+.005-j*.06*pitch);
  }
 }
 // Beside the signal, not in the two tactile paths.
 k.box(0x903c2c,43.14,43.52,17.92,18.3,.57,.625);
 k.part(new CylinderGeometry(.036,.16,.54,16),0xc93c24,43.33,.895,18.11);
 k.part(new CylinderGeometry(.07,.091,.084,16),paper,43.33,1.01,18.11);
 block(43.23,43.43,18.01,18.21,.2,1.16);
 k.finish();
}

// R36 and Seoul stop 17-007, westbound. The island sits between
// passenger traffic and the bus lane. Lower its nose at the crossing.
function boardingIsland(rows,worldBox,surface){
 const point=(i,v)=>{
  const a=offset(rows[i].p,bearing(i,v),v);
  a.y+=i===54?.013:i===55?.073:.163;
  return a;
 };
 const line=(a,b,axis,t)=>a[axis]+t*(b[axis]-a[axis]);
 for(let i=54;i<83;i++){
  const A=point(i,8.3),B=point(i+1,8.3),C=point(i,11.46),D=point(i+1,11.46);
  function plate(name,col,u,U,y,Y){
   const m=worldBox(name,col,-.5,.5,-.5,.5,-.5,.5),p=m.geometry.attributes.position;
   for(let j=0;j<p.count;j++){
    const a=p.getX(j)>0?B:A,b=p.getX(j)>0?D:C,t=((p.getZ(j)>0?U:u)-8.3)/3.16;
    p.setXYZ(j,line(a,b,'x',t),line(a,b,'y',t)+(p.getY(j)>0?Y:y),line(a,b,'z',t));
   }
   m.geometry.computeVertexNormals();
  }
  plate('H1 paving',0xa7a49c,8.3,11.46,-.21,0);
  plate('Platform kerb',0xdad6c6,11.26,11.46,-.18,.008);
  plate('Platform tactile',0xd3a24c,10.92,11.19,0,.014);
  if(i>55&&i<82){
   for(const y of [.46,.935])plate('Platform rail',alloy,8.37,8.438,y,y+.066);
   plate('Platform rail',steel,8.34,8.46,0,.117);
   const p=point(i,8.4);
   worldBox('Platform post',steel,p.x-.055,p.x+.055,p.y,p.y+1.04,p.z-.055,p.z+.055);
  }
  // Sample the same four corners as the slab. Leave the lowered end
  // open to the crossing and keep the raised rail out of the walk lane.
  walkableQuad(surface,C,A,B,D,i>55&&i<82&&[A,B]);
 }
}
function busStop(model,{box:worldBox,surface},rows){
 const anchor=offset(rows[72].p,bearing(72,9.57),9.57);
 const x=anchor.x,z=anchor.z,a=bearing(72,9.57)*180/Math.PI,c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);
 const {box,sign,finish}=details(model,null,[x,0,z,a]);
 const glass=new MeshStandardMaterial({color:0x9cbfc1,roughness:.28,opacity:.31,transparent:true,depthWrite:false});
 const panes=(u,U,v,V,y,Y)=>{
  const X=x+c*(u+U)/2-s*(v+V)/2,Z=z+s*(u+U)/2+c*(v+V)/2;
  worldBox('Shelter glass',glass,X-(U-u)/2,X+(U-u)/2,y,Y,Z-(V-v)/2,Z+(V-v)/2,-a*Math.PI/180);
 };
 box(steel,-5.1,5.1,-.75,1.33,3.62,3.82);
 box(0x646b6d,-5,5,-.69,1.27,3.82,3.87);
 box(0xc0bfad,-4.99,4.99,-.62,1.25,3.59,3.62);
 box(navy,-5.09,5.09,1.315,1.38,3.35,3.82);
 sign(-1.17,3.585,1.395,0,5.3,.392,'동양미래대학.구로성심병원',paper);
 sign(3.69,3.585,1.395,0,1.7,.295,'17-007',paper);
 box(navy,-5.09,5.09,-.78,-.714,3.36,3.82);
 sign(0,3.58,-.79,Math.PI,7.92,.374,'동양미래대학 · 구로성심병원     17-007',paper);
 for(const u of [-3.97,-1.98,0,1.98,3.97])box(paper,u-.757,u+.757,.56,.75,3.565,3.592);
 box(steel,-2.72,-.83,-.13,.089,2.68,3.403);
 box(0x192b2d,-2.684,-.87,.089,.113,2.735,3.355);
 // Roadview 1212732276. Keep the route colours, without inventing
 // a timetable or filling the rear information panels with advertising.
 for(let i=-5;i<=5;i+=2){
  box(steel,i-.055,i+.055,-.5,-.39,.86,3.62);
  box(steel,i-.043,i+.043,-.53,1.36,3.46,3.59);
  box(alloy,i-.091,i+.091,-.54,-.35,.88,1.22);
  if(i===5)break;
  if(i===3){
   box(steel,i+.025,i+1.975,-.49,-.36,1.4,3.37);
   box(paper,i+.105,i+1.895,-.355,-.344,1.48,3.25);
   box(navy,3.105,4.895,-.344,-.336,2.99,3.25);
   for(let j=0;j<4;j++){
    const y=2.7-j*.31;
    box(j>1?0x529062:0x486f9c,3.19,4.81,-.344,-.337,y,y+.038);
    for(let k=0;k<7;k++)box(steel,3.22+k*.25,3.27+k*.25,-.337,-.332,y-.018,y+.058);
   }
   box(0xb4c2bd,3.105,4.895,-.508,-.49,1.48,3.25);
   for(const [j,col] of [0x35699c,0x5d9947,0xaf4140].entries())
    box(col,3.106,4.894,-.52,-.508,3.03-j*.208,3.23-j*.208);
  }else{
   panes(i+.05,i+1.95,-.48,-.435,1.25,3.47);
   box(alloy,i+.05,i+1.95,-.49,-.425,1.23,1.27);
   box(0x9eb5af,i+.05,i+1.95,-.49,-.425,2.28,2.33);
  }
 }
 for(const u of [-3.5,.5]){
  for(let j=0;j<5;j++)box(0x8e6950,u,u+2.9,-.26+j*.094,-.18+j*.094,1.57,1.63);
  for(const i of [u+.14,u+1.45,u+2.76])box(steel,i-.045,i+.045,-.27,.21,.84,1.57);
 }
 surface(x-5.73,x+5.73,z-3.5,z+3.5,.25,2.4,(X,Z)=>{
  const u=(X-x)*c+(Z-z)*s,v=(Z-z)*c-(X-x)*s;
  if(Math.abs(u)<5.26&&Math.abs(v+.445)<.285)return null;
  if(v>-.46&&v<.43&&((u> -3.72&&u<-.38)||(u>.28&&u<3.62)))return null;
 });
 boardingIsland(rows,worldBox,surface);
 // Original pavement at the campus-side bicycle rack.
 surface(73.5,90,-7,4,.55,1.6,(X,Z)=>{
  const edge=(78.1-X)*(X<78.1?.54:.583);
  if(Z>=edge&&Z<=edge+1.33)return .95+(X-78.1)*.015;
 });
 finish();
}

// R26–27 and P61. This lane, unlike the main approach, is in the rotated
// west stair frame. Leave both sides of the parking island passable.
function shopLane(model,{surface,box:worldBox}){
 const [x,z]=h8StairWorld(0,0);
 const {box,sign,finish}=details(model,null,[x,0,z,13]);
 // The two tenant signs are already on the ground floor in glass-west.
 sign(-18.08,11.32,-4.55,0,5.69,.95,'동양미래대학교',0x253133);
 sign(-21.62,11.32,-4.55,0,1.23,.69,'DMU',paper,0x216b9c);
 // Keep the clinker surface in the existing exterior paving batch. The
 // left edge rises against the adjoining shop at the street end.
 const road=(colour,u,U,v,V,y,Y)=>{
  const [X,Z]=h8StairWorld((u+U)/2,-(v+V)/2);
  return worldBox('H8 pavement infill',colour,X-(U-u)/2,X+(U-u)/2,y,Y,Z-(V-v)/2,Z+(V-v)/2,-13*Math.PI/180);
 };
 const lane=[[-.55,-.738],[1.54,-.726],[3,-.516],[10.74,-.474],[14.92,-.291],[17.5,-.242]];
 for(let i=1;i<lane.length;i++){
  const [v,y]=lane[i-1],[V,Y]=lane[i];
  strip(road,0xa4a29b,-22.06,-17.55,v,V,y,Y,.24);
  strip(road,0xb6b2a8,-23.2,-22.06,v,V,y+.205,Y+.205,.27);
  for(const u of [-21.96,-17.79])strip(box,yellow,u,u+.096,v,V,y+.012,Y+.012);
 }
 for(const [v,y] of [[3.14,-.497],[13.8,-.318]]){
  for(let i=0;i<12;i++){
   const u=-21.82+i*.332;
   strip(box,i%2?0xe3ded1:yellow,u,u+.332,v,v+.54,y,y+(v<4 ? .005 : .024));
  }
 }
 const mid=-20.09;
 box(0x4b4c47,mid-.39,mid+.39,4.31,10.05,-.61,-.315);
 for(let i=0;i<8;i++)for(const u of [mid-.4,mid+.34])
  box(0xd9a238,u,u+.06,4.41+i*.7,4.75+i*.7,-.524,-.31);
 for(const v of [4.8,8.47]){
  for(const u of [mid-.195,mid+.195])box(alloy,u-.033,u+.033,v-.033,v+.033,-.32,2.44);
  box(steel,mid-.26,mid+.26,v-.217,v+.217,-.315,.93);
  box(paper,mid-.226,mid+.226,v-.24,v+.24,.53,.89);
  box(0x243136,mid-.133,mid+.133,v+.24,v+.251,.62,.77);
 }
 for(let j=-3;j<=3;j++){
  const u=mid+j*.15,y=2.57-j*j*.025;
  box(j%3?0x5183a9:alloy,u-.079,u+.079,4.13,9.11,y-.022,y+.022).rotation.z=-j*.289;
 }
 for(const v of [4.15,4.8,6.64,8.47,9.08])box(alloy,mid-.53,mid+.53,v-.024,v+.024,2.29,2.34);
 for(const u of [mid-.29,mid+.29])box(steel,u-.019,u+.019,9.77,9.81,-.315,1.4);
 box(paper,mid-.304,mid+.304,9.768,9.823,.01,1.39);
 box(0xb84239,mid-.3,mid+.3,9.823,9.832,.99,1.38);
 box(navy,mid-.3,mid+.3,9.823,9.832,.02,.3);
 surface(-130,-115,-38,-16,-1.25,.44,(X,Z)=>{
  const [u,d]=h8StairLocal(X,Z),v=-d;
  if(u< -23.2||u> -17.55||v<-.55)return;
  if(Math.abs(u-mid)<.61&&v>4.09&&v<10.27)return null;
  for(let i=1;i<lane.length;i++){
   const [w,y]=lane[i-1],[W,Y]=lane[i];
   if(v<=W)return y+(Y-y)*(v-w)/(W-w)+(u< -22.06 ? .205 : 0);
  }
 });
 finish();
}

export function fitStreetFronts(model,tools){
 gyeonginRoad(model,tools);
 frontWalk(tools);
 pedestrianGate(model);
 gateForecourt(model,tools);
 shopLane(model,tools);
}
