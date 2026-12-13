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

 shutter(skin,{cut,group,surface});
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

// 16:12:01 / 16:12:05. The brick apron extends to the narrow concrete
// strip at the shutter. All three old planes crossed at the bend.
function shutter(skin,{cut,group,surface}){
 const left=-156.67,front=-140.14,strip=-144.78,rear=-146.58;
 const patch=[left,16.53,rear,-145.42,17.54,front];
 for(const id of ['156_156_132','120_96_72','v25brick_120_96_72','v25brick_108_96_84','v25brick_120_96_84','v25brick_132_96_84'])cut(skin(id),patch);
 cut(skin('144_144_144'),[-152.15,16.78,-142.43,-144.84,17.91,-140.37]);
 cut(skin('168_168_156'),[-152.18,16.875,-141.008,-152.01,16.96,-140.51]);
 const edge=z=>-145.42+Math.min(0,z+140.94)*.115;
 const level=(x,z)=>{
  const lane=16.955+(x+150.74)*(x< -150.74 ? .041 : .10);
  return lane+(17.35-lane)*Math.max(0,Math.min(1,(z-front)/(-145.86-front)));
 };
 const pos=[],rgb=[],palette=[0x766055,0x836154,0x715a50,0x805e51,0x786353,0xa49e92,0x60554a].map(c=>new Color(c));
 function tile(x,X,z,Z,c,offset=0){
  const corners=[[x,z],[Math.min(X,edge(z)),z],[Math.min(X,edge(Z)),Z],[x,Z]];
  for(const i of [0,1,2,0,2,3]){
   const [u,v]=corners[i];
   pos.push(u,level(u,v)+offset,v);rgb.push(...palette[c].toArray());
  }
 }
 const rows=39,step=(front-strip)/rows;
 for(let j=0;j<rows;j++){
  const z=front-j*step,Z=z-step;
  for(let i=0;i<47;i++){
   const x=left+i*.24;
   if(x>=edge(Z)-.01)break;
   tile(x,x+.24,z,Z,6,-.005);
   tile(x+.003,x+.237,z-.003,Z+.003,(i*7+j*3+i*j)%5);
  }
 }
 for(const z of [strip,-145.86])tile(left,-145.4,z,z===strip?-145.86:rear,5);
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('color',new Float32BufferAttribute(rgb,3));
 g.computeVertexNormals();
 const paving=new Mesh(g,new MeshStandardMaterial({vertexColors:true,roughness:.94}));
 paving.name='H7 shutter apron';group.add(paving);
 surface(left+.3,-145.68,-145.36,-137.75,16.32,17.79,(x,z)=>x<edge(z)-.28?level(x,z):undefined);
 surface(-152,-150.78,-137.76,-136.61,16.42,17.51,x=>level(x,front));
}

// P39–44 and V13 33–53 s. The grooved lane ends against a curving
// rock border. Beyond it the planting rises to the masonry boundary.
function garden(skin,{box,cut,group,block,surface}){
 const globe=new SphereGeometry(1,8,5),mats=new Map();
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
  plant(x,y+.037,z,.21,.18+.081*Math.sin(i*5),.236,[0x958979,0x837970,0xa49b8b][i%3]);
  plant(x-.37,y+.122,z+.1,.352,.206+.064*Math.sin(i*4),.362,hedge[i%5]);
 }
 block(-147.56,-146.09,-181.62,-169.62,21.51,22.08);
 for(let i=0;i<10;i++){
  const z=-126.8-i*.55;
  plant(-164.43+i*.135,13.23+i*.3,z,.52,.45,.53,hedge[i%5]);
 }
 // [distance north, ramp edge, ramp level, inside wall, soil level].
 const bank=[
  [142.91,-136.39,18.74,-134.25,19.18],[144,-136.7,18.81,-134.02,19.43],
  [146,-136.9,18.92,-133.3,19.65],[147.5,-137.02,18.99,-132.6,20.14],
  [149,-137.28,19.15,-132.35,20.57],[150.5,-137.65,19.49,-132.1,20.92],
  [151.94,-137.94,19.88,-131.84,21.12],[152.55,-137.96,20.11,-131.72,21.17],
  [153.1,-137.85,20.4,-131.64,21.2],[154.6,-137.02,20.82,-131.4,21.28],
  [156.5,-136.31,21.29,-131.08,21.36],[157.23,-136.28,21.44,-130.97,21.41]
 ];
 const soil=[];
 const point=([s,x,y,X,Y],f)=>{
  const crest=.32*Math.max(0,1-Math.abs(149.91-s)/2.68);
  return [x+(X-x)*f,y+(Y-y)*f+.13+(.18+crest)*Math.sin(Math.PI*Math.sqrt(f)),-s];
 };
 for(let j=1;j<bank.length;j++){
  const a=bank[j-1],b=bank[j],n=Math.ceil((b[0]-a[0])/.51);
  for(let i=0;i<7;i++){
   const p=point(a,i/7),q=point(b,i/7),r=point(a,(i+1)/7),t=point(b,(i+1)/7);
   soil.push(...p,...r,...t,...p,...t,...q);
  }
  for(let k=0;k<n;k++){
   const p=a.map((v,i)=>v+(b[i]-v)*(k+.5)/n);
   const [s,x,y]=p;
   plant(x+.16,y+.09,-s,.26,.19+.075*Math.sin(s*5),.32,[0x958979,0x837970,0xa49b8b][(j+k)%3]);
   const [u,v]=point(p,.22);
   if(k%2===0)plant(u,v+.14,-s,.57,s<148 ? .37 : .72,.66,hedge[(j+k)%5]);
   if(k===1||k===3){
    const [m,h]=point(p,.75);
    plant(m,h+.2,-s,.74,.56,.82,hedge[(j+2*k)%5]);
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
