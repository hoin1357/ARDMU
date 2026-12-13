import {grid} from './survey-fit-v49.mjs';
import {details,levelUpPoster} from './detail-kit-v58.mjs';
import {glaze} from './glass-v59.mjs';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';
import {BoxGeometry,BufferGeometry,CanvasTexture,DoubleSide,Float32BufferAttribute,Matrix4,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,SRGBColorSpace,TextureLoader} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const doors=[-35.02,-39.02,-43.02,-47.02,-52.02,-57.02,-61.22,-65.42,-69.62,-74.02];

// The central mint door faces the two leaves of the emergency stair.
// The grid is registered 70 cm west and 2 cm north of the floor export.
const clubZ=-52.02,leafName='Door_h4_ccc',tableX=-52.83;
const lockerX=-52.53,shelfX=-53.88,storageZ=-54.945;
export function registerClubRoom(data){
 const floor='4h-6f',f=data.worldNav.floors[floor];
 grid(data,floor,[-f.matrix[12],f.base,-f.matrix[14]],[
  [-55.85,-55.24,clubZ-.22,clubZ+.22,true]
 ]);
 data.doors.push({id:'h4-ccc',label:'4호관 6층 · CCC 동아리방',floor,interiorOnly:true,leaves:[{
  node:leafName,hinge:[-55.6,30.45,clubZ-.472],end:[-55.6,30.45,clubZ+.472],
  top:32.626,angle:Math.PI/2,thickness:.052
 }]});
 f.walkBlocks??=[];
 for(const [id,bounds] of [
  ['table',[tableX-1.2,clubZ-.4,tableX+1.2,clubZ+.4]],
  ...[-1,1].map(s=>['chairs-'+s,[tableX-1.118,clubZ+s*.62-.236,tableX+1.118,clubZ+s*.62+.236]]),
  ['lockers',[lockerX,storageZ,lockerX+1.64,storageZ+.464]],
  ['shelf',[shelfX,storageZ,shelfX+1.28,storageZ+.35]]
 ])f.walkBlocks.push({id:'ccc-'+id,bounds,low:30.35,high:30.57,radius:.22});
}

function clubDoor(model,floor){
 // Only remove this leaf, its two handles and the four edge strips from
 // the shared batches. Keep the jambs, lintel and right sidelight fixed.
 const z=clubZ;
 for(const id of ['32_4','35_4','36_3'])
  trim(floor.getObjectByName('geometry_'+id),[[-55.69,-55.51,30.455,32.629,z-.474,z+.474]]);
 const {group,box,finish}=details(model,'4h-6f');
 const edge=0x8fa88f,pull=0x2b3030,metal=0x909793;
 box(0xa3bb9e,-55.621,-55.579,z-.467,z+.467,30.462,32.626);
 for(const u of [z-.469,z+.444])box(edge,-55.626,-55.574,u,u+.025,30.462,32.626);
 for(const h of [30.462,32.598])box(edge,-55.626,-55.574,z-.446,z+.446,h,h+.028);
 for(const h of [30.72,31.53,32.36])box(metal,-55.596,-55.555,z-.477,z-.456,h,h+.107);
 for(const side of [-1,1]){
  const x=-55.6+side*.044;
  box(metal,x-.022,x+.022,z+.331,z+.38,31.344,31.444);
  box(0x606566,x-.032,x+.032,z+.344,z+.371,31.381,31.412);
  box(metal,x-.045,x+.045,z+.214,z+.359,31.393,31.418);
 }
 box(pull,-55.686,-55.667,z+.342,z+.361,31.51,31.763);
 for(const y of [31.51,31.743])box(pull,-55.68,-55.618,z+.342,z+.361,y,y+.02);
 const poster=levelUpPoster(group,-55.626,31.997,z-.015);
 poster.rotation.y=Math.PI;
 poster.scale.setScalar(.82);
 finish();
 group.name=leafName;
}

// Facing the right-hand wall, the three prints run from +X to -X.
// The 1552 x 656 atlas has an 8 px bleed around each unframed sheet.
function eventPosters(group,box){
 const map=new TextureLoader().load('ccc-posters.webp');
 map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const faces=[],height=.88,y=32.06,z=-49.088;
 let x=-51.28;
 for(const [u,w] of [[8,480],[504,512],[1032,512]]){
  const width=height*w/640;
  const face=new PlaneGeometry(width,height).rotateY(Math.PI).translate(x-width/2,y,z);
  const uv=face.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setXY(j,(u+uv.getX(j)*w)/1552,(8+uv.getY(j)*640)/656);
  faces.push(face);
  box(0xe3dfd6,x-width,x,z+.001,z+.009,y-height/2,y+height/2);
  x-=width+.096;
 }
 const art=new Mesh(mergeGeometries(faces),new MeshBasicMaterial({map}));
 art.name='CCC · 여름수련회 · RE:CHILL · 금식수련회';
 art.userData.dmuLettering=true;
 group.add(art);
}

function meetingRoom(group,box,sign){
 const white=0xf7f7f4,edge=0xd9dcd9,metal=0x888e90,ink=0x48505a,z=storageZ;
 // The 16 square doors sit proud of a recessed plinth and thin reveal.
 const x=lockerX;
 box(edge,x+.035,x+1.605,z+.01,z+.4,30.45,30.53);
 box(0x929898,x,x+1.64,z,z+.438,30.53,32.17);
 box(white,x,x+1.64,z,z+.462,32.17,32.191);
 box(white,x-.018,x,z,z+.456,30.53,32.19);
 box(white,x+1.64,x+1.658,z,z+.456,30.53,32.19);
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){
  const a=x+col*.41+.003,b=30.533+row*.41;
  box(white,a,a+.404,z+.437,z+.464,b,b+.404);
  box(ink,a+.338,a+.38,z+.464,z+.47,b+.167,b+.237);
  box(metal,a+.346,a+.372,z+.47,z+.477,b+.203,b+.23);
  for(let k=0;k<3;k++){
   const y=b+.052+k*.013;
   box(metal,a+.045,a+.159,z+.464,z+.466,y,y+.005);
  }
 }
 // Two columns, four open tiers. Leave most of each cubby visible.
 const l=shelfX;
 box(edge,l,l+1.28,z,z+.016,30.512,32.138);
 box(edge,l+.024,l+1.256,z,z+.31,30.45,30.51);
 for(let k=0;k<=4;k++){
  const y=30.51+k*.4;
  box(white,l,l+1.28,z,z+.35,y,y+.028);
 }
 for(const a of [l,l+.627,l+1.254])box(white,a,a+.026,z,z+.35,30.538,32.11);
 for(const [col,row,count] of [[0,0,4],[1,1,6],[0,2,5],[1,3,3]]){
  for(let i=0;i<count;i++){
   const a=l+.037+col*.627+i*.049,b=30.538+row*.4;
   box([0x6c8799,ink,0xb56f5a,0xbab4a0][(row+i)%4],a,a+.046,z+.045,z+.31,b,b+.266+(i%3)*.018);
   box(0xf1ece3,a+.007,a+.039,z+.31,z+.312,b+.05,b+.096);
  }
 }
 // Existing rear whiteboard, clear of the lockers and chair aisles.
 box(metal,-50.836,-50.794,clubZ-.87,clubZ+.87,31.45,32.57);
 box(0xeae9df,-50.841,-50.836,clubZ-.84,clubZ+.84,31.48,32.54);
 sign(-50.846,32.12,clubZ,-Math.PI/2,.64,.25,'CCC',0x384e64);
 box(0x575d5e,-50.9,-50.816,clubZ-.85,clubZ+.85,31.465,31.492);
 for(let i=0;i<3;i++)box([ink,0x944d46,0x576ea2][i],-50.886,-50.853,clubZ-.29+i*.2,clubZ-.13+i*.2,31.492,31.517);
 eventPosters(group,box);
}

function trim(mesh,cuts){
 const {geometry}=trimVolumes(mesh,cuts);
 if(geometry)mesh.geometry=geometry;
}

// V04 00:08–18. The privacy print thins out around shoulder height.
// Share a single sheet across the windows, keeping the dot pitch in metres.
function privacyPrint(group,panes){
 const c=document.createElement('canvas');
 c.width=c.height=512;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#f6f7f0';
 const pitch=c.width/96;
 for(let j=0;j<96;j++)for(let i=0;i<96;i++){
  const r=pitch*.435*Math.min(1,(j+1)/34);
  ctx.beginPath();
  ctx.arc((i+.5)*pitch,(j+.5)*pitch,r,0,Math.PI*2);
  ctx.fill();
 }
 const map=new CanvasTexture(c);
 map.flipY=false;map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const pos=[],uv=[],idx=[];
 for(const [x,start,end] of panes)for(let z=start;z<end;z+=1.6){
  const i=pos.length/3,Z=Math.min(z+1.6,end),u=(Z-z)/1.6;
  pos.push(x,30.54,z,x,32.14,z,x,32.14,Z,x,30.54,Z);
  uv.push(0,1,0,0,u,0,u,1);
  idx.push(i,i+1,i+2,i,i+2,i+3);
 }
 const geo=new BufferGeometry();
 geo.setAttribute('position',new Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
 geo.setIndex(idx);
 const film=new Mesh(geo,new MeshBasicMaterial({map,side:DoubleSide,transparent:true,opacity:.87,depthWrite:false,forceSinglePass:true}));
 film.name='Club room window print';film.userData.dmuLettering=true;
 film.renderOrder=2;group.add(film);
}

function glazing(floor,group,box){
 const node=id=>floor.getObjectByName('geometry_'+id);
 // The old green infill hid a second set of clear panes. Use the actual
 // glass, including the narrow stair return and the window behind the lift.
 node('88_3').removeFromParent();
 for(const id of ['0_4','2_4','4_4','8_4','29_3','30_4'])glaze(node(id),.135,0xaccfc9);
 // The white leaves on the opposite side have separate vision lights,
 // but the exported slabs ran across the openings between the two skins.
 const cuts=doors.filter(z=>z!==clubZ).map(z=>[-58.24,-58.16,30.66,32.457,z-.305,z+.003]);
 trim(node('37_4'),cuts);
 // The partition centres differ from the door midpoints. Facing a room
 // from the corridor, the right window runs toward +Z on the mint row
 // and toward -Z on the white row. The bay opposite CCC is the stair.
 const ends=[-33.02,-37.02,-41.02,-45.02,-49.02,-55.02,-59.02,-63.22,-67.52,-71.82,-76.52];
 const mint=0xa7bfa7,edge=0x789487,frame=0x515855;
 const panes=[],westCuts=[],eastCuts=[],pos=[],idx=[];
 for(const [i,z] of doors.entries()){
  const lower=ends[i+1],upper=ends[i];
  panes.push([-55.617,z+.89,upper-.06]);
  eastCuts.push([-55.62,-55.58,30.52,33.42,lower,z-.49]);
  cuts.push([-55.65,-55.55,30.44,33.51,lower+.02,z-.54]);
  box(mint,-55.664,-55.55,lower,z-.48,30.45,33.5);
  box(0x777770,-55.675,-55.545,lower,z-.54,30.451,30.563);
  box(mint,-55.664,-55.56,z-.48,z+.48,32.69,33.49);
  box(mint,-55.664,-55.56,z+.48,z+.89,30.51,33.49);
  box(edge,-55.662,-55.554,z+.878,z+.902,30.51,33.49);
  box(frame,-55.65,-55.55,upper-.078,upper,30.525,33.41);
  if(z===clubZ)continue;
  if(z===-57.02){
   // This white door already has two glazed returns. Close the left one.
   box(0xedeae3,-58.26,-58.14,z+.475,upper,30.45,33.5);
   box(0x777770,-58.271,-58.129,z+.52,upper,30.451,30.563);
   panes.push([-58.183,-58.40,-57.52]);
   continue;
  }
  // Keep the recessed fire cabinet on a solid pier.
  const a=z===-65.42?-66.59:lower+.09,b=z-.54;
  westCuts.push([-58.28,-58.12,30.45,33.5,a,b]);
  for(const u of [a,b])box(frame,-58.263,-58.137,u-.023,u+.023,30.45,33.5);
  box(frame,-58.26,-58.14,a,b,30.45,30.563);
  box(frame,-58.26,-58.14,a,b,33.41,33.5);
  const k=pos.length/3;
  pos.push(-58.2,30.54,a,-58.2,33.42,a,-58.2,33.42,b,-58.2,30.54,b);
  idx.push(k,k+1,k+2,k,k+2,k+3);
  panes.push([-58.183,a+.023,b-.023]);
 }
 trim(node('25_4'),cuts);
 trim(node('30_4'),eastCuts);
 for(const id of ['27_3','28_4'])trim(node(id),westCuts);
 // Preserve the shared skylight glass indices used by the lift fit.
 const geo=new BufferGeometry();
 geo.setAttribute('position',new Float32BufferAttribute(pos,3));
 geo.setIndex(idx);geo.computeVertexNormals();
 const glass=new Mesh(geo,node('29_3').material);
 glass.name='West club windows';glass.userData.dmuGlass=true;group.add(glass);
 privacyPrint(group,panes);
}

function clubBridge(floor,group,box){
 // V04 00:23–31. A fluted translucent sheet spans the five bays on
 // the left. The narrow bars of the original model are the flutes.
 const frame=0xd5d5ce;
 trim(floor.getObjectByName('geometry_47_4'),[[-58.31,-58.26,30.50,30.83,-83.47,-76.53]]);
 const pane=new Mesh(new PlaneGeometry(6.85,1.55),new MeshBasicMaterial({
  color:0xb9c5c9,transparent:true,opacity:.76,depthWrite:false,side:DoubleSide,forceSinglePass:true
 }));
 pane.name='Club bridge fluted glazing';
 pane.rotation.y=Math.PI/2;pane.position.set(-58.275,31.625,-80.02);
 pane.userData.dmuGlass=true;group.add(pane);
 for(const y of [30.82,32.41])box(frame,-58.34,-58.244,-83.46,-76.58,y,y+.046);
 box(frame,-58.13,-57.78,-83.43,-82.92,30.45,30.73);
 box(frame,-58.23,-57.78,-83.43,-83.055,30.73,31.45);
 box(frame,-58.31,-58.22,-83.15,-83.038,30.85,32.42);
 box(0x45494a,-58.224,-58.198,-83.14,-83.048,31.8,31.982);
 for(let i=0;i<4;i++)box(0x7b8181,-58.198,-58.194,-83.12,-83.068,31.83+.037*i,31.844+.037*i);

 // The U-shaped opening in the near screen looks into a planted bed,
 // with the continuous fence and the air conditioning units behind it.
 box(frame,-55.51,-55.16,-82.724,-80.192,30.45,31.02);
 box(0x656853,-55.492,-55.18,-82.685,-80.231,31.02,31.034);
 // Small sprays of lanceolate leaves. One indexed mesh joins the
 // floor batch, with no billboards or additional foliage textures.
 const pos=[],idx=[],rgb=[];
 for(let i=0;i<21;i++){
  const x=-55.406+.071*(i%3),z=-82.55+.108*i;
  const top=31.92+Math.sin(i*3.73)*.27+i%3*.095;
  const lean=.135*Math.sin(2.23*i);
  const stalk=box(0x748356,x-.007,x+.007,z-.007,z+.007,31.026,top);
  stalk.rotation.x=lean;
  for(let j=0;j<5;j++)for(let k=-1;k<=1;k++){
   const y=top-.16*j-.045,a=i*2.61+j*2.37+k*.73;
   const u=Math.cos(a),v=Math.sin(a),h=.092+.063*Math.sin(i+j*2+k);
   const b=z+(y-stalk.position.y)*Math.tan(lean);
   const m=pos.length/3,mid=x+.062*u,t=b+.086*v;
   pos.push(x,y,b, mid-.022*v,y+.65*h,t+.022*u, mid+.022*v,y+.65*h,t-.022*u,
    x+.134*u,y+h,b+.194*v, mid,y+.65*h+.012,t, mid,y+.65*h-.008,t);
   idx.push(m,m+1,m+4,m,m+4,m+2,m+1,m+3,m+4,m+3,m+2,m+4,
    m,m+5,m+1,m,m+2,m+5,m+1,m+5,m+3,m+3,m+5,m+2);
   const c=.75+.35*Math.sin(i*11+j*2+k*7);
   for(let q=0;q<6;q++)rgb.push(.092*c,.192*c,.075*c);
  }
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('color',new Float32BufferAttribute(rgb,3));
 g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(pos.length/3*2),2));
 g.setIndex(idx);g.computeVertexNormals();
 box(frame,0,0,0,0,0,0).geometry=g;
}

function liftLanding(model,floor,box){
 // V04 00:36–46. The old flat shaft cap covered half the curved skylight
 // and its inner wall crossed both the stairs and the call panel.
 const cap=[-57.87,-50.56,30.44,35.3,-89.30,-86.38];
 const stair=[-55.11,-51.38,28.1,30.45,-86.43,-86.38];
 for(const mesh of model.getObjectByName('DMU_EXTERIOR').children){
  if(mesh.isMesh&&/exterior_(168_180_168|204_204_192|96_120_108)@1/.test(mesh.name))trim(mesh,[cap,stair]);
 }
 const wall=0xd5d5cb,orange=0xc77853;
 // Set the return behind the bin so it clears the corridor door.
 box(wall,-57.34,-57.22,-84.97,-83.61,30.45,33.49);
 box(wall,-57.34,-56.635,-85.08,-84.97,30.45,33.49);
 box(wall,-56.635,-56.525,-85.974,-84.97,30.45,33.49);
 box(wall,-56.635,-56.525,-89.22,-87.466,30.45,33.49);
 box(wall,-56.708,-56.524,-87.466,-85.974,32.79,33.49);
 for(const z of [-89.12,-83.71]){
  box(orange,-52.86,-52.68,z-.088,z+.088,28.12,33.26);
 }
 box(orange,-52.798,-52.742,-89.12,-83.71,33,33.26);
 for(const y of [32.982,33.26])box(orange,-52.86,-52.68,-89.12,-83.71,y,y+.024);
 // V04 00:39–44. The return wall runs to the half-landing. The old
 // skirting and guardrail ran through the 6/5 plate on this solid wall.
 trim(floor.getObjectByName('geometry_43_4'),[[-51.69,-51.62,29.29,30.28,-88.79,-84.05]]);
 box(wall,-51.634,-51.38,-89.14,-83.69,29.295,33.26);
 const move=new Matrix4().makeTranslation(0,.62,1.09);
 for(const id of ['96_4','97_4','98_4','99_3','100_3','101_4']){
  const plate=floor.getObjectByName('geometry_'+id);
  plate.matrix.copy(plate.parent.matrixWorld).invert().multiply(move).multiply(plate.matrixWorld);
  plate.matrixAutoUpdate=false;
 }
 for(const z of [-88.70,-84.14]){
  box(orange,-51.807,-51.635,z-.018,z+.018,29.295,33.26);
  for(const dz of [-.089,.089])box(orange,-51.821,-51.635,z+dz-.01,z+dz+.01,29.295,33.26);
 }
 box(orange,-51.82,-51.632,-88.80,-84.04,33.015,33.26);
 for(const y of [33,33.26])box(orange,-51.843,-51.626,-88.80,-84.04,y,y+.016);
 for(const z of [-88.72,-84.12])for(const x of [-52.799,-51.821])for(const y of [33.06,33.132,33.204])
  box(0x8c5136,x-.014,x,z-.014,z+.014,y-.014,y+.014);
}

function terraceDoor(model,box){
 // The export places the opaque outer skin 2.2 m beyond the paired doors.
 // Carry the existing opening through to the terrace, with solid returns.
 const skin=model.getObjectByName('DMU_EXTERIOR').getObjectByName('exterior_168_168_156@1');
 trim(skin,[[-57.90,-55.90,30.44,32.74,-30.84,-30.80]]);
 const stone=0xd1cfc4;
 for(const x of [-57.90,-55.90])box(stone,x-.044,x+.044,-32.93,-30.78,30.45,32.73);
 box(stone,-57.944,-55.856,-32.93,-30.78,32.73,32.82);
}

// Combine one pair of tables and eight chairs once. Sharing this mesh's
// geometry lets the renderer cull each room independently of its neighbours.
function seating(){
 const parts=[];
 function piece(x,y,z,w,h,d,r=0,tilt=0){
  const g=r?new RoundedBoxGeometry(w,h,d,1,r):new BoxGeometry(w,h,d).toNonIndexed();
  parts.push(g.rotateX(tilt).translate(x,y,z));
 }
 for(const end of [-1,1]){
  const x=end*.6;
  piece(x,.733,0,1.195,.038,.8,.009);
  for(const side of [-1,1]){
   piece(x,.677,side*.332,1.071,.072,.03);
   piece(x+side*.533,.677,0,.032,.074,.646);
   for(const foot of [-1,1]){
    piece(x+foot*.531,.358,side*.328,.043,.712,.043);
    piece(x+foot*.531,.009,side*.328,.048,.018,.048);
   }
   for(const offset of [-.3,.3]){
    const u=x+offset;
    piece(u,.438,side*.62,.436,.042,.427,.02);
    piece(u,.731,side*.833,.427,.263,.034,.016,side*.115);
    for(const leg of [-1,1]){
     const v=u+leg*.171;
     piece(v,.015,side*.62,.025,.03,.394);
     piece(v,.22,side*.443,.025,.407,.025);
     piece(v,.34,side*.803,.025,.64,.025,0,side*.043);
    }
   }
  }
 }
 const mesh=new Mesh(mergeGeometries(parts),new MeshStandardMaterial({color:0xf9f9f6,roughness:.96}));
 mesh.name='Fittings 4h-6f · matte white desks and chairs';
 return mesh;
}

function clubFurniture(group,box){
 const steel=0x525859,ivory=0xe0ded3,set=seating();
 for(const [i,z] of doors.entries())for(const side of [1,-1]){
  const west=side<0,back=west?-63.10:-50.80;
  if(west&&z===clubZ)continue; // Central stairwell
  const desks=set.clone();
  desks.position.set(z===clubZ?tableX:west?-60.75:-53.10,30.45,z);
  group.add(desks);
  const u=back-side*.22,v=z+(i%2?1.22:-1.21);
  for(const q of [-1,1])box(0xfff9e4,u-side*2.67-.65,u-side*2.67+.65,z+.88*q-.053,z+.88*q+.053,33.449,33.47);
  if(z===clubZ)continue; // Separate storage and rear board in meetingRoom()
  box(0xb9b5a8,u-.21,u+.21,v-.483,v+.483,30.45,32.24);
  for(const s of [-1,1]){
   const h=u-side*.216,k=v+s*.236;
   box(ivory,h-.014,h+.014,k-.226,k+.226,30.52,32.218);
   box(steel,h-side*.024-.01,h-side*.024+.01,k-s*.19-.012,k-s*.19+.012,31.15,31.29);
  }
  const a=back-side*.018,b=z+(i%2?-.49:.49);
  box(0x838987,a-.016,a+.016,b-1,b+1,31.45,32.57);
  box(i%3?0xb6c5c9:0xeae9df,a-side*.018-.003,a-side*.018+.003,b-.966,b+.966,31.476,32.545);
 }
 // V04 00:01. Taped parcel against the skirting beyond the CCC door.
 box(0xb2906d,-55.99,-55.68,-43.97,-43.56,30.451,30.682);
 box(0xd9c2a8,-55.992,-55.678,-43.79,-43.743,30.451,30.685);
}

// V04, 0–3 s. The range plate sits before the CCC door.
// The small club names on the other door plates cannot be resolved.
export function detailClubs(model){
 const {box,sign,tileGrid,part,finish,group}=details(model,'4h-6f');
 const floor=model.getObjectByName('DMU_FLOOR_4h-6f');
 glazing(floor,group,box);
 clubBridge(floor,group,box);
 liftLanding(model,floor,box);
 terraceDoor(model,box);
 clubFurniture(group,box);
 clubDoor(model,floor);
 meetingRoom(group,box,sign);
 const left=-Math.PI/2,right=-left,steel=0x8d928f,white=0xeeeae0,dark=0x373639;
 // The three blank plates shared one frame and one face batch. The west
 // frame crossed the door. Move it into the blank wall bay beside it.
 for(const id of ['65_4','66_4'])floor.getObjectByName('geometry_'+id).removeFromParent();
 box(0xaaa69c,-58.14,-58.119,-46.16,-45.15,31.29,32.52);
 box(0xe2dfd4,-58.119,-58.113,-46.14,-45.17,31.31,32.50);
 box(steel,-55.699,-55.662,clubZ-1.09,clubZ-.66,31.76,31.997);
 sign(-55.702,31.88,clubZ-.875,left,.424,.232,'601 ~ 611  →\n←  612 ~ 624',0x464645,white);
 // V04 00:12–13. Red header notice on the mint pier, next to the
 // two smaller sheets on the glass. No names or small print resolved.
 const notice=(z,y,w,h,color,x=-55.668)=>part(new PlaneGeometry(w,h).rotateY(left),color,x,y,z);
 notice(-60.534,32.184,.291,.407,0xe7dfc9);
 notice(-60.534,32.354,.291,.065,0xa74538,-55.671);
 for(let i=0;i<5;i++){
  const y=32.282-.057*i;
  notice(-60.636,y,.035,.034,i%2?0x986b4e:0x647e6b,-55.671);
  notice(-60.514,y,.163-.009*i,.011,0x8a8272,-55.671);
  notice(-60.537,y-.017,.117,.005,0x918c7d,-55.671);
 }
 // Slim aluminium plates, paper notices and long pulls on the green side.
 for(const z of doors){
  box(steel,-55.685,-55.657,z+.56,z+.76,31.806,31.936);
  box(0xc5c6bc,-55.689,-55.685,z+.566,z+.754,31.814,31.928);
  if(z===clubZ){
   sign(-55.694,31.875,z+.66,left,.174,.091,'CCC',0x3b4651);
   continue;
  }
  box(dark,-55.683,-55.656,z+.353,z+.369,31.511,31.76);
  for(const y of [31.51,31.742])box(dark,-55.682,-55.617,z+.353,z+.37,y,y+.018);
  if(z>-50||z<-70)continue;
  const w=z+.97;
  box(white,-55.622,-55.617,w,w+.207,31.56,31.855);
  box(0xe2e1d9,-55.622,-55.617,w+.22,w+.427,31.572,31.867);
  if(z===-57.02||z===-61.22||z===-65.42){
   notice(w+.101,31.815,.151,.018,0x676d71,-55.625);
   notice(w+.324,31.767,.149,.114,z===-61.22?0x98a9b7:0xb8b8a5,-55.625);
   for(let i=0;i<6;i++){
    notice(w+.097,31.777-i*.029,i===5?.097:.147,.005,0x98988d,-55.625);
    if(i<3)notice(w+.322,31.675-i*.028,.142,.006,0x848881,-55.625);
   }
  }
 }
 for(const z of doors){
  if(z===clubZ)continue;
  const mid=z+.68;
  box(steel,-58.141,-58.114,mid-.094,mid+.094,31.78,31.91);
 }

 // V04, 15 s. Recessed cabinet between the white doors, just before
 // the DO GOOD THINGS wall. Keep the passage clear around the handle.
 box(0xbab8ad,-58.14,-58.125,-67.39,-66.65,30.653,32.158);
 box(white,-58.125,-58.118,-67.371,-66.669,30.676,31.772);
 box(white,-58.125,-58.118,-67.371,-66.669,31.785,32.137);
 sign(-58.113,31.975,-67.02,right,.26,.26,'●',0xac2c21);
 sign(-58.113,32.016,-67.214,right,.102,.12,'●',0xcb3c2d);
 sign(-58.114,31.28,-67.02,right,.134,.71,'소\n화\n전',0x932f29);
 box(steel,-58.105,-58.091,-66.751,-66.73,31.063,31.279);
 for(const y of [31.07,31.26])box(steel,-58.118,-58.09,-66.751,-66.73,y,y+.012);
 box(0x972518,-58.117,-58.103,-67.324,-67.12,31.67,31.727);
 box(0xdad6cb,-58.117,-58.103,-67.324,-67.12,31.463,31.67);

 // V04, 45–47 s. Blue floor numeral and call panel left of the glazed lift.
 box(steel,-56.524,-56.50,-85.496,-85.17,31.46,32.19);
 box(0x757870,-56.5,-56.489,-85.477,-85.189,31.48,32.17);
 box(steel,-56.525,-56.486,-85.843,-85.721,31.383,31.858);
 box(dark,-56.487,-56.477,-85.836,-85.729,31.625,31.848);
 sign(-56.521,32.393,-85.777,right,.237,.331,'6',0x204783);
 sign(-56.475,31.739,-85.783,right,.094,.133,'⌄',white);
 box(0x3a4954,-56.486,-56.463,-85.814,-85.751,31.509,31.572);
 // The logo sits on the back window, with the open entrance in front.
 sign(-58.318,31.72,-86.72,right,.66,.19,'DONGYANG MIRAE\nUNIVERSITY',0xdbdfda);

 // Four joints across the corridor including the outside edge. The exposed
 // landing uses larger modules and ends at the open stair, not over it.
 tileGrid(-58.1,-55.65,-76.405,-33.092,30.452,.6,.6,0x4b3f36,.0025);
 tileGrid(-56.53,-55.108,-89.25,-83.565,30.452,.71,.91,0x9d9f9e,.005);
 finish();
}
