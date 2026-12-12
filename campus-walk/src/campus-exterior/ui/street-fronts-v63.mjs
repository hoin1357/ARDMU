import {DoubleSide,MeshStandardMaterial} from 'three';
import {details} from './detail-kit-v58.mjs';
import {h8StairLocal,h8StairWorld} from './hall8-exterior-stairs-v41.mjs';

const steel=0x454d4e,alloy=0x929a98,paper=0xeeeae0,yellow=0xeab447,navy=0x213957;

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
  sign(40.275,y+.124,8.785,a,7.29,.732,title,paper,bg);
  sign(40.275,y-.366,8.785,a,7.29,.248,'동양미래대학교     DONGYANG MIRAE UNIVERSITY',paper,bg);
 }
 // A stainless threshold follows the gate across the junction where the
 // two original paving grades intersect (the silver strip in V02).
 for(let j=0;j<7;j++){
  const dz=(j-3)*.071,top=.723+(j%2)*.004;
  const plate=box(j%2?0x858a88:0xa9adab,37.21,44.29,9.645+dz,9.716+dz,top-.073,top);
  plate.rotation.order='YXZ';plate.rotation.y=a;plate.rotation.z=.013;
 }
 // Continue the existing tactile path to the public sidewalk.
 const run=[[-4.43,.202],[-.996,.321],[2.004,.425],[5.004,.554],[8.09,.666],[9,.699],[9.42,.753],[9.92,.755],[10.8,.746],[13,.761],[14,.716],[15,.695],[17,.633]];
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

// R12 and R36 show the waiting shelter along the steel guardrail opposite
// the buses. Its back is offset from the verge, leaving a continuous path.
function busStop(model,{box:worldBox,surface}){
 const x=81,z=-1.68,a=-24.5,c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);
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
 sign(3.69,3.585,1.395,0,1.7,.295,'BUS STOP',paper);
 for(let i=-5;i<=5;i+=2){
  box(steel,i-.055,i+.055,-.5,-.39,.86,3.62);
  box(steel,i-.043,i+.043,-.53,1.36,3.46,3.59);
  box(alloy,i-.091,i+.091,-.54,-.35,.88,1.22);
  if(i===5)break;
  if(i===3){
   box(steel,i+.025,i+1.975,-.49,-.36,1.4,3.37);
   box(paper,i+.105,i+1.895,-.355,-.344,1.48,3.25);
   sign(4,3.07,-.33,0,1.71,.25,'버스 노선 안내',paper,navy);
   for(let j=0;j<4;j++){
    const y=2.7-j*.31;
    box(j%2?0x529062:0x486f9c,3.19,4.81,-.344,-.337,y,y+.038);
    for(let k=0;k<7;k++)box(steel,3.22+k*.25,3.27+k*.25,-.337,-.332,y-.018,y+.058);
   }
   sign(4,2.415,-.505,Math.PI,1.77,1.8,'BUS\n동양미래대학\n구로성심병원',paper,navy);
  }else{
   panes(i+.05,i+1.95,-.48,-.435,1.25,3.47);
   box(alloy,i+.05,i+1.95,-.49,-.425,1.23,1.27);
   box(0x9eb5af,i+.05,i+1.95,-.49,-.425,2.28,2.33);
  }
 }
 for(const u of [-3.5,.5]){
  for(let j=0;j<5;j++)box(0x8e6950,u,u+2.9,-.26+j*.094,-.18+j*.094,1.43,1.49);
  for(const i of [u+.14,u+1.45,u+2.76])box(steel,i-.045,i+.045,-.27,.21,.84,1.43);
 }
 surface(75,87,-6,2,.25,2.4,(X,Z)=>{
  const u=(X-x)*c+(Z-z)*s,v=(Z-z)*c-(X-x)*s;
  if(Math.abs(u)<5.26&&Math.abs(v+.445)<.285)return null;
  if(v>-.46&&v<.43&&((u> -3.72&&u<-.38)||(u>.28&&u<3.62)))return null;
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
 sign(mid,1.185,9.842,0,.603,.39,'주차 안내',paper,0xb84239);
 sign(mid,.645,9.842,0,.6,.61,'교내 차량\n서행',navy);
 sign(mid,.166,9.842,0,.6,.28,'동양미래대학교',paper,navy);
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
 pedestrianGate(model);
 busStop(model,tools);
 shopLane(model,tools);
}
