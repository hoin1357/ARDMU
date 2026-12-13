import {BufferGeometry,CanvasTexture,Color,CylinderGeometry,DataTexture,Float32BufferAttribute,LinearFilter,LinearMipmapLinearFilter,Mesh,MeshStandardMaterial,PlaneGeometry,RepeatWrapping,SphereGeometry,SRGBColorSpace,Vector3} from 'three';
import {details} from './detail-kit-v58.mjs';

export function fitHall7(model,{box,cut,group,surface,block}){
 const exterior=model.getObjectByName('DMU_EXTERIOR');
 const skin=rgb=>exterior.getObjectByName('exterior_'+rgb+'@1');
 // 16:11:13, 16:11:30 and V13. The low soffit starts behind the tower
 // over the landing. Keep the existing stair treads and their walking surface.
 for(const rgb of ['72_72_72','204_204_204'])
  cut(skin(rgb),[-162.53,18.82,-136.81,-157.08,19.08,-130.55]);
 cut(skin('204_204_192'),[-162.36,17.64,-136.8,-160.99,18.87,-132.18]);
 const x=-161.91,z=-133.04,stone=0xc9c6b8,frame=0x576367;
 const hoop=new MeshStandardMaterial({color:frame,roughness:.85});
 const concrete=new MeshStandardMaterial({color:stone,roughness:.9});
 const glass=new MeshStandardMaterial({color:0x82a7a8,roughness:.55});
 function drum(name,material,r,lo,hi){
  const o=new Mesh(new CylinderGeometry(r,r,hi-lo,24),material);
  o.name='H7 '+name;
  o.position.set(x,(hi+lo)/2,z);
  group.add(o);
 }
 drum('projecting sill',concrete,1.99,18.65,19.21);
 box('H7 stair tower base',stone,-163.57,-162.11,15.84,18.67,-133.72,-132.14);
 drum('stair glazing',glass,1.88,19.21,37.35);
 drum('parapet',concrete,1.92,37.35,38.01);
 drum('coping',hoop,1.96,37.97,38.07);
 // Five levels of curved windows and a narrow transom above each floor.
 for(let i=0;i<5;i++){
  const y=19.21+i*3.628;
  drum('floor band',hoop,1.91,y,y+.11);
  drum('transom',hoop,1.90,y+1.18,y+1.24);
  drum('transom',hoop,1.90,y+1.76,y+1.82);
 }
 for(let i=-5;i<=5;i++){
  const a=i*Math.PI/12,u=x+1.89*Math.sin(a),v=z+1.89*Math.cos(a);
  box('H7 mullion',hoop,u-.032,u+.032,19.18,37.36,v-.045,v+.045,a);
 }
 // The upper connection spans the opening between H7 and H6, set back
 // from the nose of the window bay. Keep the pedestrian return beneath.
 box('H7 landing soffit',stone,-161.7,-157.84,18.82,19.1,-136.23,-133.63);
 box('H7 tower return',stone,-160.46,-159.16,19.08,37.37,-134.68,-131.93);
 box('H7 bridge',stone,-159.63,-157.81,24.01,32.57,-135.78,-131.98);
 for(const y of [24.38,28.27]){
  box('H7 bridge glazing',glass,-159.18,-157.89,y,y+2.25,-132.01,-131.93);
  box('H7 bridge transom',hoop,-159.18,-157.89,y+.52,y+.58,-131.94,-131.91);
  box('H7 bridge frame',hoop,-159.21,-159.14,y,y+2.25,-131.94,-131.91);
 }
 box('H7 bridge sill',stone,-159.39,-157.85,23.93,24.4,-135.77,-131.89);
 // Dark metal cladding on the slanting court-side wall. Use the original
 // corner line so the skirting stays to the right of the last tread.
 const angle=Math.atan2(8.608,2.176);
 for(let i=0;i<5;i++){
  const u=-160.1+(i+.5)*2.176/5,v=-122.738-(i+.5)*8.608/5;
  box('H7 stair side panel',0x81898a,u-.881,u+.881,12.73,32.63,v-.018,v+.018,angle);
 }

 shutter(skin,{cut,group,surface,box});
 garden(skin,{box,cut,group,block,surface});
 serviceYard(model,block);
 courtApproach(group);
}

// P46 and 16:11:13. The grey walk from the basketball court has a
// dotted warning strip across the bottom step and a ribbed return by H6.
// Map the original inclined quad, retaining the surveyed walking plane.
function courtApproach(group){
 const c=document.createElement('canvas');c.width=240;c.height=1020;
 const ctx=c.getContext('2d');
 const shades=['#979593','#969490','#a19f9a','#8f8e8b','#999791'];
 ctx.fillStyle='#686765';ctx.fillRect(0,0,c.width,c.height);
 for(let row=0;row<68;row++)for(let col=0;col<16;col++){
  const x=15*col,y=15*row,warn=row===1,guide=col===13&&row>1;
  ctx.fillStyle=warn||guide?'#ba984d':(col+3*row)%7===0?'#c8c6bc':shades[(row*17+col*23+col*row)%5];
  ctx.fillRect(x+.4,y+.4,14.2,14.2);
  if(!(warn||guide))continue;
  for(let i=0;i<4;i++){
   const u=x+2+i*3.25;
   ctx.fillStyle='#806333';
   if(guide)ctx.fillRect(u,y+1.4,1.7,12.2);
   else for(let j=0;j<4;j++)ctx.fillRect(u,y+2+j*3.25,1.9,1.9);
   ctx.fillStyle='#edc867';
   if(guide)ctx.fillRect(u,y+1.4,1,11.6);
   else for(let j=0;j<4;j++)ctx.fillRect(u,y+2+j*3.25,1.1,1.1);
  }
 }
 for(const [x,y] of [[166,52],[132,514]]){
  for(const [r,fill] of [[18,'#373937'],[16,'#686460'],[14,'#43403c']]){
   ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='#2d2e2e';
  for(let i=-2;i<=2;i++)ctx.fillRect(x+i*4-1,y-9,2,18);
 }
 const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const g=new PlaneGeometry(3.787,16.518).rotateX(-Math.PI/2),p=g.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,-.184*p.getZ(i)/16.518);
 g.computeVertexNormals();
 const walk=new Mesh(g,new MeshStandardMaterial({map,roughness:.97}));
 walk.name='H7 court paving';walk.position.set(-163.692,12.886,-117.774);
 walk.rotation.y=-.239;group.add(walk);
}

// V19 00:00–00:04 and the reverse view in V21. Keep the stacked
// material on the left apron, clear of the rolling shutter and the ramp.
function serviceYard(model,block){
 const {box,sign,finish}=details(model,null);
 const zinc=0x949c99,frame=0x4a5150;
 box(zinc,-153.88,-153.79,-145.74,-145.63,17.33,20.17);
 for(const y of [17.58,18.82,20.02])box(frame,-153.9,-153.77,-145.77,-145.6,y,y+.046);
 for(const x of [-151.56,-146.98]){
  box(frame,x-.032,x+.032,-145.82,-145.51,19.92,19.997);
  box(0x424a49,x-.104,x+.104,-145.59,-145.37,19.85,19.94).rotation.x=.37;
  box(0xbbbdb1,x-.086,x+.086,-145.56,-145.393,19.835,19.866).rotation.x=.37;
 }
 for(let i=0;i<7;i++){
  const x=-151.43+i*.812;
  box(frame,x-.022,x+.022,-145.9,-145.005,19.984,20.035).rotation.x=.087;
 }
 // Loose sheets, taped cartons and a black-lidded recycling bin.
 const kraft=[0xb8946a,0xc6ac87,0xa98564,0xd9c3a1,0x918173];
 for(let i=0;i<4;i++){
  const x=-155.92+.984*i,z=-144.92+.13*Math.sin(i),y=17.72+.45*Math.sin(i+.4);
  box(kraft[i],x-.48,x+.48,z-.49,z+.49,17.09,y);
  box(0xdfc9a2,x-.047,x+.047,z+.49,z+.496,17.42,y);
  for(let j=0;j<7;j++){
   const w=.42+.2*Math.sin(i+j*1.7),h=y+j*.055;
   const sheet=box(kraft[(i+j)%5],x-w,x+w,z-.523,z+.523,h,h+.048);
   sheet.rotation.set(.074*Math.cos(j+i),.36*Math.sin(j*i+2),.15*Math.sin(i+1));
  }
 }
 for(const [x,y,z,a] of [[-155.1,18.4,-144.59,.35],[-154.3,18.29,-144.46,-.36],[-153.7,17.81,-144.44,.57],[-154.42,17.73,-144.19,.23]]){
  box(0xddc6a3,x-.423,x+.423,z-.37,z+.37,y,y+.031).rotation.set(.66,a,.28);
 }
 box(0xc5ad5b,-152.74,-152.12,-145.045,-144.402,17.225,18.003);
 box(0x303336,-152.77,-152.09,-145.071,-144.37,18.003,18.088);
 box(frame,-152.556,-152.302,-144.848,-144.777,18.088,18.138);
 block(-156.41,-152.09,-145.58,-144.24,16.82,18.54);

 // V20 00:14–00:19. The low retaining wall bends twice under the
 // handrail. Continue the exposed block courses around both bends.
 const edge=[-139.7,-139.76,-139.82,-139.87,-139.91,-139.96,-139.98,-139.93,-139.88,-139.8,-139.78,-139.71,-139.65];
 const stone=[0x999998,0xa4a29b,0x9b9d99,0xa8a7a2,0x969694];
 for(let i=0;i<edge.length-1;i++){
  const x=(edge[i]+edge[i+1])*.5+.017,z=-145.625-i*.45;
  const yaw=Math.atan((edge[i]-edge[i+1])/.45);
  const cap=21.86-i*.025;
  box(0x858586,x-.154,x+.066,z-.235,z+.235,cap,cap+.2).rotation.y=yaw;
  for(let j=0;j<9;j++){
   const y=21.86-(j+1)*.278;
   if(y>cap)continue;
   box(stone[(i*3+j*7)%5],x-.075,x+.037+.009*Math.sin(j+3*i),z-.221,z+.221,y,Math.min(y+.269,cap)).rotation.y=yaw;
  }
  if(i===2||i===9)box(0x313338,x+.028,x+.055,z-.028,z+.028,21.574,21.635).rotation.y=yaw;
 }

 // V21 00:08. Small hand truck, door notices and the broom bucket at the
 // end of the upper path. The two glass leaves in the middle stay clear.
 for(const [i,z] of [-146.502,-147.195,-147.939,-148.734].entries()){
  const x=-156.065+(z+148.74)*-.146;
  box(zinc,x-.072,x+.072,z-.334,z+.334,23.182,23.256).rotation.y=-.146;
  if(i===1||i===2){
   box(0xeeeadd,x+.021,x+.037,z-.123,z+.123,23.454,23.799).rotation.y=-.146;
   for(let j=0;j<4;j++)box(j===0?0x3c5474:frame,x+.04,x+.05,z-.1,z+.1,23.703-j*.055,23.724-j*.055).rotation.y=-.146;
  }
 }
 box(frame,-155.98,-155.91,-146.343,-146.315,22.29,23.03).rotation.z=-.15;
 box(frame,-155.94,-155.54,-146.44,-146.19,22.28,22.341);
 box(0xc89b67,-155.96,-155.28,-149.12,-148.365,22.24,23.249);
 box(0xb38351,-155.279,-155.268,-148.759,-148.726,22.255,23.241);
 box(0x2179af,-155.16,-154.85,-149.071,-148.754,22.23,22.721);
 box(0x309bd1,-155.181,-154.829,-149.09,-148.734,22.687,22.748);
 box(0x12384a,-155.143,-154.867,-149.054,-148.769,22.748,22.752);
 for(let i=-1;i<=1;i++){
  const x=-155.02+.069*i,z=-148.931+i*.034;
  box(i===0?0x548769:0x93754e,x-.013,x+.013,z-.016,z+.016,22.746,23.262).rotation.x=i*.177;
  for(let j=-2;j<=2;j++){
   const v=z+i*.046+j*.024;
   box(j%2?0xbc9c6d:0xa38457,x-.02,x+.02,v-.018,v+.018,23.229,23.612+.019*j).rotation.x=j*.102;
  }
 }
 block(-156.04,-154.83,-149.13,-148.365,22,23.25);

 // V20 00:39–00:46. Metal shoes and signs are fixed to the posts
 // of the two offset pergolas, directly above their existing pavers.
 for(const [x,y,z,notice] of [
  [-144.35,21.578,-180.396,true],[-140.8,21.546,-180.524],[-137.316,21.506,-180.645],
  [-144.46,21.626,-183.51],[-140.91,21.594,-183.64],[-137.43,21.554,-183.76],
  [-136.85,21.474,-178.52,true],[-132.95,21.434,-178.65],[-133.048,21.474,-181.30],[-133.14,21.514,-183.91]
 ]){
  box(zinc,x-.105,x+.105,z-.107,z+.107,y+.035,y+.233).rotation.y=.035;
  for(const u of [x-.064,x+.064])box(frame,u-.012,u+.012,z+.104,z+.119,y+.095,y+.12);
  if(notice){
   box(0xede8d8,x-.201,x+.201,z+.096,z+.127,y+1.35,y+1.643);
   sign(x,y+1.503,z+.13,0,.339,.221,'금 연 구 역\n⊘',0xb54336);
  }
 }
 // P43. A small paper prohibition sign on the far bench. The fine
 // print cannot be resolved in the photograph.
 box(0xe8e6dc,-135.306,-135.296,-168.087,-167.913,21.823,22.066).rotation.z=-.164;
 sign(-135.332,21.947,-168,-Math.PI/2,.114,.124,'⊘',0x884039);
 for(const y of [21.855,22.032])box(0x605b57,-135.331,-135.328,-168.059,-167.941,y,y+.011);
 frontage(box,block);
 finish();
}

// V20 00:48–01:00. The last bay facing the pergola is a tall shutter
// with a glazed head. Follow the slight rake of the existing facade.
function frontage(box,block){
 function part(color,z,Z,d,D,y,Y){
  const x=-148.068+.0278*((z+Z)/2+184);
  box(color,x+d,x+D,z,Z,y,Y).rotation.y=.0278;
 }
 const steel=0x555459,trim=0x3a383b;
 // P41, P44. Recessed frames in the patched render, a lighter lintel
 // over the grilled brick-storey windows and a deeper third-floor rail.
 const windows=[[26.012,27.516,1.646],[29.604,31.756,1.752],
                [33.78,35.156,1.646],[37.516,38.9,1.646]];
 for(let i=0;i<8;i++){
  const z=-183.916+4.498*i;
  for(const [y,Y,r] of windows){
   if(i===0&&y===26.012)continue; // Shutter transom below.
   for(const edge of [z-r,z+r])
    part(0x646865,edge-.034,edge+.034,.035,.143,y,Y);
   part(0x464d4c,z-r-.04,z+r+.04,.04,.15,Y-.048,Y+.018);
   part(0x989c96,z-r-.06,z+r+.06,.045,.195,y-.046,y+.025);
   part(0x6e716b,z-r-.045,z+r+.045,.04,.169,y-.087,y-.045);
   if(y===26.012)part(0xd4cebf,z-r-.09,z+r+.09,.028,.153,Y+.015,Y+.188);
  }
  for(const edge of [z-1.7,z+1.7])
   part(0x474e50,edge-.034,edge+.034,.127,.232,29.685,30.473);
  for(const y of [29.78,30.12,30.444])
   part(0x394549,z-1.755,z+1.755,.157,.237,y-.026,y+.026);
  part(0x929896,z-1.755,z+1.755,.168,.241,30.467,30.486);
 }
 part(0x8d837a,-186.16,-150.2,.018,.139,28.905,28.965);
 part(0xc8bfb0,-186.16,-150.2,.021,.158,28.96,29.02);
 part(0x25272c,-185.82,-182.03,.03,.21,21.58,27.54);
 part(steel,-185.6,-182.25,.208,.24,21.8,25.12);
 for(let i=1;i<8;i++){
  const y=21.8+.415*i;
  part(i%2?0x49484e:0x69686c,-185.6,-182.25,.239,.253,y,y+.022);
 }
 for(const z of [-185.85,-182.29])part(steel,z,z+.29,.06,.52,21.56,27.63);
 part(steel,-185.6,-182.25,.21,.51,25.04,25.58);
 part(trim,-185.6,-182.25,.228,.45,25,25.09);
 part(0x283238,-185.6,-182.25,.21,.26,25.58,27.46);
 for(const z of [-184.79,-183.96,-183.13])part(trim,z,z+.07,.25,.33,25.58,27.46);
 part(steel,-185.84,-182.01,.1,.51,27.43,27.66);
 part(0xadaaa4,-185.6,-182.25,.19,1.08,21.49,21.86);
 part(0x3b3c40,-184.91,-182.94,.34,1.14,21.85,21.886);
 block(-148,-147.55,-185.83,-182,21.5,22.3);
 // The paired seats are on the paving in front of the stone border.
 for(const z of [-175.03,-177.65]){
  const x=-146.1+.0278*(z+175);
  for(const u of [z-.81,z+.81]){
   box(trim,x-.23,x+.24,u-.034,u+.034,22.07,22.136);
   box(trim,x-.224,x-.165,u-.033,u+.033,21.64,22.57);
   box(trim,x+.137,x+.196,u-.033,u+.033,21.64,22.115);
  }
  for(let i=0;i<4;i++){
   const d=x-.165+.112*i,y=22.18+i*.111,wood=i%2?0x88665b:0x795950;
   box(wood,d,d+.104,z-.98,z+.98,22.129,22.17);
   box(wood,x-.17,x-.124,z-.98,z+.98,y,y+.097);
  }
  block(x-.23,x+.28,z-.98,z+.98,21.63,22.61);
 }
 // P46, 16:11:30. Raked retaining wall just outside the left stringer.
 const wall=box(0x605953,-163.16,-162.88,-132.33,-126.13,12.68,13.41);
 wall.rotation.y=-.241;
 const pos=wall.geometry.attributes.position;
 for(let i=0;i<pos.count;i++)
  if(pos.getY(i)>0&&pos.getZ(i)<0)pos.setY(i,pos.getY(i)+3.31);
 wall.geometry.computeVertexNormals();
}

// V13 00:25 and V19 00:04. The original loose pavers overlapped
// the basket-weave finish. Continue the lane material up to the drain.
function shutter(skin,{cut,group,surface,box}){
 const left=-156.67,front=-140.14,strip=-144.78,rear=-146.58;
 const patch=[left,16.53,rear,-145.42,17.54,front];
 for(const id of ['156_156_132','120_96_72'])cut(skin(id),patch);
 for(const id of ['120_96_72','108_96_84','120_96_84','132_96_84'])
  cut(skin('v25brick_'+id),[-161.05,16.26,rear,-135.07,17.56,-131.01]);
 cut(skin('144_144_144'),[-152.15,16.78,-142.43,-144.84,17.91,-140.37]);
 cut(skin('168_168_156'),[-152.18,16.875,-141.008,-152.01,16.96,-140.51]);
 const edge=z=>-145.42+Math.min(0,z+140.94)*.115;
 const level=(x,z)=>{
  const lane=16.94+(x+150.7165)*(x< -150.7165 ? .0487 : .1003);
  return lane+(17.35-lane)*Math.max(0,Math.min(1,(z-front)/(-145.86-front)));
 };
 function paving(name,id,z0,z1,rows){
  const pos=[],step=(z1-z0)/rows;
  // Follow the change of crossfall halfway along the apron.
  function row(z){return [left,-154,-152,-150.7165,-149,-147,edge(z)].map(x=>[x,level(x,z),z]);}
  let prev=row(z0);
  for(let j=1;j<=rows;j++){
   const next=row(z0+j*step);
   for(let k=1;k<next.length;k++)pos.push(...prev[k-1],...prev[k],...next[k],...prev[k-1],...next[k],...next[k-1]);
   prev=next;
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(pos,3));g.computeVertexNormals();
  const mesh=new Mesh(g,skin(id).material);mesh.name=name;group.add(mesh);
 }
 paving('H7 shutter apron','120_96_72',front,strip,6);
 paving('H7 shutter sill','168_168_156',strip,rear,2);
 surface(left+.3,-145.68,-145.36,-137.75,16.32,17.79,(x,z)=>x<edge(z)-.28?level(x,z):undefined);
 surface(-152,-150.78,-137.76,-136.61,16.42,17.51,x=>level(x,front));
 uphill(skin,group,surface,box);
}

// V13 00:32–00:50 and V20. Each row follows the two measured edges
// [wall x/y/z, bed x/y/z]. The old separate groove strips left short
// gaps in the bend. A single continuous surface now supports the walk.
function uphill(skin,group,surface,box){
 const concrete=skin('168_168_156'),grooves=skin('120_120_108');
 // Locate only the two runs of faces in these campus-wide batches.
 // Earlier facade crops can change the start index in either batch.
 function range(mesh,count,x,y,z){
  const g=mesh.geometry,idx=g.index?.array,p=new Vector3();
  if(!idx)return;
  const at=i=>p.fromBufferAttribute(g.attributes.position,idx[i]).applyMatrix4(mesh.matrixWorld);
  for(let i=0;i+count*3<=idx.length;i+=3){
   at(i);
   if(Math.abs(p.x-x)>.006||Math.abs(p.y-y)>.006||Math.abs(p.z-z)>.006)continue;
   const end=i+count*3;
   at(end-1);
   if(Math.abs(p.x+140.55)<.02&&Math.abs(p.z+157.64)<.02&&Math.abs(p.y-21.56)<.02)
    return ()=>{
     const rest=new idx.constructor(idx.length-end+i);
     rest.set(idx.subarray(0,i));rest.set(idx.subarray(end),i);
     g.setIndex(new g.index.constructor(rest,1));
    };
  }
 }
 const a=range(concrete,4616,-145.384,17.504,-140.905);
 const b=range(grooves,9294,-145.37,17.496,-140.905);
 if(!a||!b)return;
 a();b();
 const sections=[
  [-145.50,17.47,-140.91,-145.3,17.47,-137.96],
  [-144.27,17.80,-140.99,-143.36,17.80,-138.08],
  [-143.05,18.12,-141.06,-141.44,18.12,-138.21],
  [-141.58,18.52,-141.16,-139.1,18.52,-138.34],
  [-139.22,18.52,-141.3,-135.35,18.52,-138.58],
  [-139.33,18.58,-141.59,-136.23,18.71,-141.59],
  [-139.58,18.70,-143.2,-136.53,18.74,-143.2],
  [-139.71,18.88,-144.8,-136.74,18.84,-144.8],
  [-139.92,19.12,-147.2,-136.93,18.97,-147.2],
  [-140.09,19.26,-148.8,-137.22,19.10,-148.8],
  [-139.65,19.49,-150.3,-137.51,19.39,-150.3],
  [-140.72,19.91,-151.2,-137.77,19.66,-151.2],
  [-142.02,20.30,-152.4,-137.98,19.98,-152.4],
  [-142.65,20.46,-153.1,-137.82,20.38,-153.1],
  [-141.79,20.86,-154.4,-137.09,20.76,-154.4],
  [-140.78,21.31,-156.4,-136.31,21.24,-156.4],
  [-140.58,21.56,-157.65,-136.29,21.47,-157.65],
 ];
 const pos=[],uv=[],indices=[],faces=[];
 let distance=0;
 function face(i,j,k){
  indices.push(i,j,k);
  const x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2];
  const dx=pos[3*j]-x,dy=pos[3*j+1]-y,dz=pos[3*j+2]-z;
  const X=pos[3*k]-x,Y=pos[3*k+1]-y,Z=pos[3*k+2]-z,det=dx*Z-dz*X;
  faces.push((u,v)=>{
   const m=((u-x)*Z-(v-z)*X)/det,n=((v-z)*dx-(u-x)*dz)/det;
   if(m>=-1e-5&&n>=-1e-5&&m+n<=1.00001)return y+m*dy+n*Y;
  });
 }
 for(let i=0;i<sections.length;i++){
  const p=sections[i],prev=sections[i-1],j=2*i;
  if(prev)distance+=.5*Math.hypot(p[0]+p[3]-prev[0]-prev[3],p[2]+p[5]-prev[2]-prev[5]);
  pos.push(...p);
  uv.push(0,distance/1.68,1,distance/1.68);
  if(i){face(j-2,j-1,j);face(j,j-1,j+1);}
  // V13 00:28. The low stone curb follows the retaining wall uphill.
  if(i){
   const [x,y,z]=prev,[X,Y,Z]=p,h=.5*Math.hypot(X-x,Z-z);
   const u=(x+X)/2,v=(z+Z)/2;
   const kerb=box('H7 ramp curb',0x827b70,u-.102,u+.102,y-.21,y+.129,v-h-.014,v+h+.014,Math.atan2(X-x,Z-z));
   const attr=kerb.geometry.attributes.position;
   for(let k=0;k<attr.count;k++)if(attr.getZ(k)>0)attr.setY(k,attr.getY(k)+Y-y);
   kerb.geometry.computeVertexNormals();
  }
 }
 box('H7 ramp joint',0xb7b0a4,-145.526,-145.37,17.41,17.49,-140.94,-137.94,.068);
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();
 // V20 00:05. Narrow parallel cuts border the transverse grooves.
 const data=new Uint8Array(256*256*4);let seed=37;
 for(let v=0;v<256;v++)for(let u=0;u<256;u++){
  const i=(u+v*256)*4;
  const grain=((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24)-128;
  const edge=Math.min(u,255-u),groove=edge<20?edge%8:v%32;
  const t=151+grain*.31+(groove<2?-73:groove===2?24:0)-Math.max(0,15-edge)*2.2;
  data[i]=t;data[i+1]=t*.946;data[i+2]=t*.87;data[i+3]=255;
 }
 const map=new DataTexture(data,256,256);
 map.wrapS=map.wrapT=RepeatWrapping;map.colorSpace=SRGBColorSpace;
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
 const ramp=new Mesh(g,new MeshStandardMaterial({map,roughness:.98}));
 ramp.name='H7 grooved ramp';group.add(ramp);
 surface(-145.51,-135.34,-157.66,-137.95,17.12,21.76,(x,z)=>{
  for(const height of faces){
   const y=height(x,z);
   if(y!==undefined)return y;
  }
 });
}

// P39–44 and V13 33–53 s. The grooved lane ends against a curving
// rock border. Beyond it the planting rises to the masonry boundary.
function garden(skin,{box,cut,group,block,surface}){
 const globe=new SphereGeometry(1,8,5),mats=new Map();
 // P40, V13. Low, broken granite shoulders, partly buried in the bank.
 // Keep the same vertex at each side of the sphere's UV seam.
 const granite=new MeshStandardMaterial({vertexColors:true,roughness:.97});
 function stone(x,y,z,w,h,d,t){
  const g=globe.clone(),p=g.attributes.position;
  const tones=[],tone=new Color([0x9e978c,0x938e85,0xb1aca2,0x817f79][Math.floor(t*13)%4]);
  for(let i=0;i<p.count;i++){
   const a=p.getX(i),b=p.getY(i),c=p.getZ(i);
   const s=Math.sin(3*a+4*c+4*b+t*7),k=1+.09*s+.051*Math.cos(4*a-2*c+t);
   p.setXYZ(i,(a+.14*b)*k,(.83*b+.082*s+.11*a)*k,(c+.12*a)*k);
   const light=.65+.21*b+.19*s;
   tones.push(tone.r*light,tone.g*light,tone.b*light);
  }
  g.setAttribute('color',new Float32BufferAttribute(tones,3));
  g.computeVertexNormals();
  const rock=new Mesh(g,granite);rock.name='H7 granite border';
  rock.position.set(x,y,z);rock.scale.set(w,h,d);rock.rotation.y=.45*Math.sin(t*7);group.add(rock);
 }
 function plant(x,y,z,w,h,d,color){
  if(!mats.has(color))mats.set(color,new MeshStandardMaterial({color,roughness:.98}));
  const m=new Mesh(globe,mats.get(color));m.name='H7 planting';
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.y=x+z;group.add(m);
 }
 const hedge=[0x4a5239,0x535b3d,0x555a3f,0x454f39,0x655d42];
 // V20. Continue the border past the blue 7 to the shutter, following
 // the rise in the paving under the two seats.
 for(let i=0;i<27;i++){
  const z=-169.67-i*.449,x=-146.19+.0278*(z+169.67);
  const y=21.61+.20*Math.min(1,Math.max(0,(5-Math.abs(z+176))/3));
  stone(x,y+.037,z,.21,.18+.081*Math.sin(i*5),.236,i);
  plant(x-.37,y+.122,z+.1,.352,.206+.064*Math.sin(i*4),.362,hedge[i%5]);
 }
 block(-147.56,-146.09,-181.62,-169.62,21.51,22.08);
 for(let i=0;i<10;i++){
  const z=-126.8-i*.55;
  plant(-164.43+i*.135,13.23+i*.3,z,.52,.45,.53,hedge[i%5]);
 }
 // [distance north, ramp edge, ramp level, inside wall, soil level].
 const bank=[
  [142.91,-136.49,18.74,-134.25,19.18],[143.2,-136.57,18.74,-134.15,19.27],
  [144.8,-136.78,18.84,-133.75,19.52],[147.2,-136.97,18.97,-132.76,20.06],
  [148.8,-137.26,19.1,-132.38,20.51],[150.3,-137.55,19.39,-132.13,20.88],
  [151.2,-137.81,19.66,-131.97,21.03],[152.4,-138.02,19.98,-131.75,21.15],
  [153.1,-137.86,20.38,-131.64,21.2],[154.4,-137.13,20.76,-131.44,21.27],
  [156.4,-136.35,21.24,-131.1,21.36],[157.64,-136.33,21.47,-130.91,21.41]
 ];
 const soil=[],fractions=[0,.045,.14,.29,.43,.57,.71,.86,1];
 const point=([s,x,y,X,Y],f)=>{
  const crest=.32*Math.max(0,1-Math.abs(149.91-s)/2.68);
  return [x+(X-x)*f,y+(Y-y)*f+.13+(.18+crest)*Math.sin(Math.PI*Math.sqrt(f)),-s];
 };
 for(let j=1;j<bank.length;j++){
  const a=bank[j-1],b=bank[j],n=Math.ceil((b[0]-a[0])/.51);
  const left=point(a,0),right=point(b,0),lo=[a[1],a[2]-.09,-a[0]],hi=[b[1],b[2]-.09,-b[0]];
  soil.push(...left,...right,...hi,...left,...hi,...lo);
  // Follow the sharp rise behind the stones. A coarse first span cut
  // below the original concrete shoulder at the steepest corner.
  for(let i=1;i<fractions.length;i++){
   const p=point(a,fractions[i-1]),q=point(b,fractions[i-1]),r=point(a,fractions[i]),t=point(b,fractions[i]);
   soil.push(...p,...r,...t,...p,...t,...q);
  }
  for(let k=0;k<n;k++){
   const p=a.map((v,i)=>v+(b[i]-v)*(k+.5)/n);
   const [s,x,y]=p;
   stone(x+.14+.059*Math.sin(s*3),y+.09,-s,.25+.041*Math.cos(s*7),.225+.095*Math.sin(s*5),.29+.044*Math.sin(s*3),s);
   const [u,v]=point(p,.19+.036*Math.cos(s*2));
   if(k%2===0)plant(u,v+.21,-s,.56,s<148 ? .45 : .64+.22*Math.sin(s),.66,hedge[(j+k)%5]);
   if(k%2===1||n===1){
    const [m,h]=point(p,.68+.091*Math.sin(s*4));
    plant(m,h+.27,-s,.84,.67+.18*Math.sin(s),.81,hedge[(j+2*k)%5]);
   }
   if(j>2&&k===0){
    const [m,h]=point(p,.419+.06*Math.cos(s));
    plant(m,h+.19,-s,.73,.48+.18*Math.cos(s*7),.83,hedge[(j+1)%5]);
   }
  }
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(soil,3));g.computeVertexNormals();
 const bed=new Mesh(g,new MeshStandardMaterial({color:0x766450,roughness:1}));
 bed.name='H7 planted bank';group.add(bed);
 // The original autumn crown was a single solid detached from the
 // branches. Retain its trunk and follow the visible branch tips in P41.
 cut(skin('192_144_72'),[-145.55,26.93,-159.56,-139.87,31.13,-151.98]);
 // P41. The two spreading pines stand above a mixed border of short
 // clipped shrubs and longer sprays rising just past the steel handrail.
 for(const [i,[x,y,z,w,h]] of [
  [-144.9,21.78,-142.09,.63,.43],[-143.2,21.75,-142.3,.53,.37],[-141.72,21.82,-142.66,.71,.55],
  [-140.8,21.88,-143.4,.55,.51],[-141.04,21.94,-145.17,.73,.57],[-141.54,21.99,-146.2,.92,.79],
  [-141.37,21.99,-147.59,.8,.63],[-141.59,22.02,-148.9,.78,.82],[-142.17,22.04,-150.28,.67,.49],
  [-143.95,22.03,-150.8,.63,.48],[-145.18,22,-149.94,.68,.76],[-144.05,21.95,-146.34,.58,.56]
 ].entries()){
  plant(x,y+h*.67,z,w,h,w*.88,hedge[i%5]);
 }
 // Shrubs in the raised border behind the two benches.
 for(let i=0;i<24;i++){
  const s=157.66+i*.78,x=-131+(s-157.66)*.171;
  plant(x-.91,21.63,-s,.61,.54+.19*Math.cos(i*2),.65,hedge[i%5]);
 }
 // P43. The brick bed runs behind the benches, with pruned shrubs
 // at the front and a higher wall behind it. The gate below stays clear.
 perimeter(skin,{box,cut,block,surface,plant,hedge});
 const yaw=-Math.atan(.171);
 for(let i=5;i<15;i++){
  const s=148.6+i*2.1,x=-132.59+(s-147.5)*.171;
  const u=x-4.53;
  box('H7 bed curb',0x75604e,u-.08,u+.08,21.19,21.68,-s-1.068,-s+1.068,yaw);
  for(let j=0;j<3;j++)plant(u+.67,21.58,-s-.65+j*.68,.44,.38+.13*Math.sin(j*7+i),.46,hedge[(j+i)%5]);
 }
 for(const [x,z] of [[-134.29,-142.66],[-135.01,-138.2]]){
  for(let i=0;i<7;i++)box('H7 gate pier',i%2?0x888173:0xa49b89,x-.29,x+.27,18.5+i*.28,18.775+i*.28,z-.207,z+.207,yaw);
  box('H7 gate pier cap',0x786e5e,x-.33,x+.34,20.46,20.53,z-.25,z+.25,yaw);
  block(x-.26,x+.26,z-.22,z+.22,18.2,20.53);
 }
 // V13 00:34. The tree and pole stand above the small stair at the
 // downhill end of the gate. Keep the lower brick lane open.
 box('H7 stair bed',0x938d80,-136.22,-132.92,16.87,18.68,-137.58,-134.75,-.22);
 box('H7 stair bed soil',0x746449,-136.22,-132.92,18.68,18.76,-137.58,-134.75,-.22);
 box('H7 stair lamp',0x83857e,-135.7,-135.59,17.35,22.52,-138.16,-138.05);
 box('H7 lamp arm',0x656761,-136.29,-135.58,22.3,22.37,-138.15,-138.06);
 box('H7 lamp hood',0x545751,-136.46,-136.02,22.21,22.31,-138.33,-137.88);
 plant(-136.24,22.2,-138.105,.175,.16,.175,0xd2d2c9);
 for(let j=0;j<2;j++)for(let i=0;i<5;i++)
  plant(-135.52+i*.55-j*.26,19.01,-137.14+i*.12+j*1.2,.52,.47+.12*Math.sin(i),.58,hedge[(i+j)%5]);
 // P39. Ten dark stone treads run across the slope in front of the
 // clipped hedge. Keep the original step rise and the landing's skew.
 for(let i=0;i<10;i++){
  const x=-138.345+(i+.5)*.0703,z=-135.37-(i+.5)*.305,y=17.08+i*.16;
  box('H7 granite tread',0x787570,x-1.27,x+1.27,y-.16,y+.012,z-.151,z+.166,-.229);
 }
 for(let i=0;i<7;i++){
  plant(-139.95-i*.65,18.22-i*.095,-137.91,.42,.32,.42,hedge[i%5]);
  plant(-140.03-i*.6,17.38-i*.032,-136.56-i*.136,.38,.24,.36,hedge[(i+3)%5]);
 }
 houses(box,block);
}

// P40, P43. Keep the same block courses around both bends and on the
// street side of the wall. One small, repeating, mipmapped material.
function boundaryBlocks(){
 const bytes=new Uint8Array(128*128*4);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const row=y>>4,u=(x+(row%2)*16)%128;
  const joint=u%32===0||y%16===0;
  const grain=(x*67+y*51+x*y*17)%19-9;
  const shade=joint?82:174+grain+Math.sin(row*7+(u>>5)*12.1)*27;
  bytes.set([shade,shade,shade,255],4*(x+128*y));
 }
 const map=new DataTexture(bytes,128,128);
 map.wrapS=map.wrapT=RepeatWrapping;
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 return new MeshStandardMaterial({color:0x938b7b,map,roughness:.98});
}

function perimeter(skin,{box,cut,block,surface,plant,hedge}){
 // Move only the stray terrain vertices. Cutting the ground or the two
 // skins of the wooded slope would open a slit when seen from the street.
 function grade(id,edit){
  const mesh=skin(id),a=mesh.geometry.attributes.position;
  const inv=mesh.matrixWorld.clone().invert(),p=new Vector3();
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
   if(!edit(p))continue;
   p.applyMatrix4(inv);a.setXYZ(i,p.x,p.y,p.z);
  }
  a.needsUpdate=true;
 }
 // The hillside came right through the corner seat under the pergola.
 for(const id of ['84_108_72','72_84_60'])grade(id,p=>{
  if(p.x< -135.4||p.x> -126.56||p.z> -180||p.z< -185||p.y<21.14)return;
  const wall=-185.12+Math.max(0,p.x+133.14)*.395;
  if(p.z<=wall)return;
  p.z=wall-.18-Math.max(0,p.y-21.4)*.33;
  return true;
 });
 // Match the closed gate's threshold at one end of the driveway and the
 // asphalt at the other. The coarse ground used to bury half the lower bars.
 const gate=z=>-134.99-(z+138.28)*.171;
 grade('168_168_156',p=>{
  if(p.z> -137.99||p.z< -143.09||p.y<18.25||p.y>19.13)return;
  const d=p.x-gate(p.z);
  if(d<-.065||d>4.87)return;
  const h=18.53-(p.z+138.28)*.011+d*.017;
  // Intermediate vertices here meet a single long edge on the other
  // triangle. Keep them collinear as the apron climbs back to the bank.
  if(Math.abs(p.x+132.442)<.01&&p.z<=-141.24)
   p.y=18.597-(p.z+141.242)*.193;
  else if(p.x> -130.25-(p.z+139.317)*.2245)
   p.y=Math.min(p.y,18.59-(p.z+139.317)*.023);
  else p.y=Math.min(p.y,h+Math.max(0,-142.12-p.z)*.46);
  return true;
 });
 // Replace both the black backing and the superimposed flat panels.
 cut(skin('60_60_60'),[-134.4,18.34,-182.46,-126.35,23.24,-142.5],[-135.5,17.68,-138.32,-134.81,20.1,-137.21]);
 cut(skin('168_168_156'),[-134.33,20.08,-147.5,-132.35,21.67,-142.5]);
 const blocks=boundaryBlocks();
 function wall(x,z,X,Z,top,base){
  const u=(x+X)/2,v=(z+Z)/2,half=Math.hypot(X-x,Z-z)/2;
  const angle=Math.atan2(x-X,z-Z);
  const panel=box('H7 boundary',blocks,u-.15,u+.15,base,top,v-half-.012,v+half+.012,angle);
  const {position:p,uv}=panel.geometry.attributes;
  for(let i=0;i<p.count;i++)
   uv.setXY(i,(i<8?p.getZ(i):p.getX(i))/1.6,(p.getY(i)+(top+base)/2)/1.6);
  box('H7 cap',0x908675,u-.192,u+.192,top,top+.09,v-half,v+half,angle);
  box('H7 boundary pier',0x726b5d,X-.208,X+.208,base,top+.124,Z-.196,Z+.196,angle);
 }
 wall(-134.91,-138.22,-135.36,-137.29,19.88,17.58);
 wall(-134.19,-142.65,-133.68,-144.82,20.56,18.35);
 wall(-133.68,-144.82,-132.52,-147.5,21.59,18.55);
 for(let i=0;i<7;i++)
  plant(-134.84+i*.18,19.63+i*.152,-143.24-i*.68,.74,.77+.1*Math.sin(i),.64,hedge[i%5]);
 plant(-135.46,19.52,-137.55,.65,.69,.73,hedge[1]);
 const edge=s=>-132.52+(s-147.5)*.17;
 for(let i=0;i<10;i++){
  const a=147.5+3.49*i,b=a+3.49;
  wall(edge(a),-a,edge(b),-b,Math.min(23.04,22.28+i*.38),19.23);
 }
 // A planted edge along the sloping west return. Interpolate between
 // terrain samples so the uphill end never hangs above the lane.
 const levels=[15.94,16.5,16.78,16.79,17,17.5,18,18.36,19.18,20.49,21.26,21.37,21.71];
 for(let i=1;i<levels.length;i++){
  const z=-136-i*4,y=levels[i],low=levels[i-1];
  wall(-169,z+4,-169,z,y+.36,low-.62);
  for(let j=0;j<4;j++){
   const h=y+(low-y)*(j+.5)/4;
   plant(-168.22,h+.44,z+j+.5,.64,.53+.16*Math.sin(i+j),.77,hedge[(i+j)%5]);
  }
 }
 // The slope turns into the wooded bank beyond the gable in R37–38.
 wall(-169,-184,-164,-184,22.18,21.06);
 for(let i=0;i<5;i++)plant(-168.4+i,22.08,-183.1,.84,.68,.8,hedge[i]);
 block(-169.2,-168.06,-184.2,-135.8,15.13,22.1);
 block(-168.06,-164,-184.2,-182.5,20.95,22.74);
 // The route stopped 9 m short of the back of the level court. Follow
 // its surveyed crossfall between the benches, planter and maple.
 surface(-145.11,-136.14,-176.25,-166.85,21.25,21.76,x=>21.50-(x+140)*.016);
 block(-143.98,-143.49,-176.73,-176.16,21.26,22.1);
 block(-137.55,-137.13,-164.49,-164.07,21.26,22.1);
 // P42–43. Keep the route from the ramp to the bench and both sides
 // of the tree open. The sacks and their footprints follow the same grate.
 block(-137.97,-137.39,-158.93,-158.43,21.24,22.1);
 block(-137.86,-136.96,-165.29,-164.32,21.24,22.1);
 block(-137.51,-137.14,-163.84,-163.54,21.24,22.1);
 // Fill the short gap between the turning lane and the iron gate. Keep
 // the gate itself closed and leave the downhill stair landing clear.
 surface(-136.8,-134.21,-142.18,-138.77,18.29,18.94,(x,z)=>{
  const d=gate(z)-x;
  if(d<.36)return null;
  return 18.53-(z+138.28)*.011+d*.032;
 });
}

// The two existing hipped roofs behind the wall stopped above grade.
// Their footprints and eaves are retained. Sills and bays are estimates
// from P43 and V13 00:50, with the white end wall visible through P40.
function houses(box,block){
 const frame=0x4f5351;
 for(const [x,X,z,Z,y,brick] of [[-126.39,-119.21,-157.73,-148.07,23.50,0x8c5c4f],[-125.54,-118.66,-170.48,-161.52,23.84,0x93665a]]){
  box('House base',brick,x-.01,X+.01,16.46,y-.14,z-.01,Z+.01);
  box('House facing',brick,x-.044,x,y-1.24,y-.14,z,Z);
  box('House eaves',frame,x-.17,X+.17,y-.16,y+.006,z-.18,Z+.18);
  block(x,X,z,Z,16.46,y);
  for(const s of [z+1.85,(z+Z)*.5,Z-1.85])for(const h of [y-4.49,y-1.83]){
   box('House frame',frame,x-.088,x-.038,h,h+1.28,s-.83,s+.83);
   for(const u of [s-.392,s+.392])box('House pane',0x506469,x-.11,x-.088,h+.08,h+1.2,u-.37,u+.37);
  }
  // Continue the two storeys around the gable ends. The upper sashes
  // are visible above the wall from the benches in P43.
  for(const [v,side] of [[z,-1],[Z,1]]){
   for(const u of [x+1.86,X-1.86])for(const h of [y-4.49,y-1.83]){
    box('House frame',frame,u-.78,u+.78,h,h+1.28,v-.056,v+.056);
    const pane=v+side*.068;
    for(const w of [u-.367,u+.367])box('House pane',0x506469,w-.341,w+.341,h+.08,h+1.2,pane-.012,pane+.012);
    box('House sill',0xc0beb3,u-.83,u+.83,h-.05,h,v-.14,v+.14);
   }
   box('House downpipe',frame,x-.112,x-.044,18.38,y-.16,v-.05,v+.05);
  }
 }
 const a=-Math.atan(1.37/6.69);
 box('Gate house return',0xd5d3ca,-125.69,-125.52,16.51,24.37,-147.09,-140.27,a);
 box('Gate house coping',0xc0beb3,-125.71,-125.49,24.37,24.45,-147.14,-140.22,a);
 for(let i=0;i<=4;i++){
  const x=-125.015-i*.342,z=-147.02+i*1.672;
  box('Gate house joint',0xc0beb3,x-.02,x+.02,18.42,24.37,z-.019,z+.019,a);
 }
 for(const y of [18.9,21.44,23.97])
  box('Gate house joint',0xc0beb3,-125.725,-125.67,y,y+.035,-147.08,-140.25,a);
 // Street utility mast above the low eaves, P40 and P43.
 box('H7 alley pole',0x85827a,-126.97,-126.75,18.58,27.68,-148.34,-148.12);
 for(const y of [26.77,27.29]){
  box('H7 alley crossarm',frame,-127.63,-126.09,y,y+.074,-148.26,-148.18);
  for(const x of [-127.52,-126.2])box('H7 alley insulator',0xc0beb3,x-.05,x+.05,y+.074,y+.18,-148.27,-148.17);
 }
}
