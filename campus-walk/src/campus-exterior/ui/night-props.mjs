import {AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, Group, Mesh,
 MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace, TorusGeometry,
 ExtrudeGeometry, Shape, ShapeGeometry, TubeGeometry, Vector3, Scene, OrthographicCamera, WebGLRenderTarget,
 HemisphereLight, DirectionalLight} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createHand} from './night-hand.mjs';

export {group, mesh, parts, texture, halo, garment, round};

// Feet use survey elevations. Aim is the height of the clue above that datum.
export const positions = {
 bag:{x:15.61,y:.03,z:.71,r:'floor:lib-1f',aim:.98},
 book:{x:25.85,y:13.03754,z:-5.56,r:'floor:lib-4f',aim:1.18},
 phone:{x:-27.46,y:12.94,z:-41.43,r:'base',aim:.51}
};
const half=Math.PI/2;
const smooth=t=>{const a=Math.min(1,Math.max(0,t));return a*a*(3-2*a);};
function group(parent,name,x=0,y=0,z=0,yaw=0){
 const obj=new Group();
 obj.name=name;obj.position.set(x,y,z);obj.rotation.y=yaw;parent.add(obj);
 return obj;
}
function mesh(parent,geo,material,x=0,y=0,z=0){
 const obj=new Mesh(geo,material);
 obj.position.set(x,y,z);parent.add(obj);
 return obj;
}
const round=(w,h,d,r)=>r?new RoundedBoxGeometry(w,h,d,2,r):new BoxGeometry(w,h,d);
const path=(pts,r)=>new TubeGeometry(new CatmullRomCurve3(pts.map(p=>new Vector3(...p))),Math.max(8,pts.length*3),r,6);

// Bake tiny fixed fittings together. Only moving parts need separate draws.
function parts(parent,options={}){
 const batch=[];
 function add(g,color,x,y,z,rx=0,ry=0,rz=0){
  if(g.index)g=g.toNonIndexed();
  g.deleteAttribute('uv');
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
  const tint=new Color(color),rgb=new Float32Array(g.attributes.position.count*3);
  const shade=g.getAttribute('shade');
  for(let i=0;i<rgb.length;i+=3){
   const level=shade?shade.getX(i/3):1;
   rgb[i]=tint.r*level;rgb[i+1]=tint.g*level;rgb[i+2]=tint.b*level;
  }
  g.deleteAttribute('shade');
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));
  batch.push(g);
 }
 return {
  box:(c,x,y,z,w,h,d,r,...angles)=>add(round(w,h,d,r),c,x,y,z,...angles),
  oval:(c,x,y,z,w,h,d,...angles)=>add(new SphereGeometry(1,18,12).scale(w,h,d),c,x,y,z,...angles),
  cord:(c,pts,r)=>add(path(pts,r),c,0,0,0),
  ring:(c,x,y,z,r,t,...angles)=>add(new TorusGeometry(r,t,6,24),c,x,y,z,...angles),
  add,
  finish(){
   const mat=new MeshStandardMaterial({vertexColors:true,roughness:.78,...options});
   mesh(parent,mergeGeometries(batch),mat);
   return mat;
  }
 };
}
function texture(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d'),w,h);
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 return map;
}
function halo(parent,x,y,z,w,h,color,opacity,flat=true){
 const map=texture(128,128,c=>{
  const grad=c.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'#fff');grad.addColorStop(.3,'#ffffffba');
  grad.addColorStop(.65,'#ffffff37');grad.addColorStop(1,'#ffffff00');
  c.fillStyle=grad;c.fillRect(0,0,128,128);
 });
 const mat=new MeshBasicMaterial({map,transparent:true,depthWrite:false,color,opacity});
 const plane=mesh(parent,new PlaneGeometry(w,h),mat,x,y,z);
 if(flat)plane.rotation.x=-half;
 return mat;
}
// Hold the contact point in prop space. The elbow stays relative to the
// camera, including when the reader turns or picks something up sideways.
// Inventory copies never need a rig.
function grasp(hands,parent,side,pose,socket){
 if(!hands)return ()=>{};
 let hand;
 const sign=side==='left'?-1:1,v=new Vector3();
 return (camera,reach,closed,x,y,z,rx,ry,rz)=>{
  if(!reach){
   if(hand)hand.root.visible=false;
   return;
  }
  if(!hand){hand=createHand(parent,side);hands.push(hand);}
  const {root}=hand;
  root.visible=true;
  hand.pose(pose,closed);
  root.rotation.set(rx,ry,rz,'ZXY');
  root.position.set(x,y,z).sub(v.fromArray(socket).applyQuaternion(root.quaternion));
  parent.updateWorldMatrix(true,false);
  v.set(sign*.24,-.43,-.34).applyQuaternion(camera.quaternion).add(camera.position);
  root.position.lerp(parent.worldToLocal(v),1-reach);
  root.position.y+=.047*Math.sin(reach*Math.PI);
  v.set(sign*.34,-.49,-.12).applyQuaternion(camera.quaternion).add(camera.position);
  parent.worldToLocal(v);
  hand.elbow(v.x,v.y,v.z);
 };
}
export function backpack(parent,hands){
 const {x,y,z}=positions.bag;
 const bag=group(parent,'창가 끝 책상의 가방',x,y+.75,z,2.95);
 const canvas=texture(512,512,(c,w,h)=>{
  c.fillStyle='#667080';c.fillRect(0,0,w,h);
  for(let i=0;i<512;i+=3){
   c.fillStyle=i%2?'#89969d61':'#06091d85';c.fillRect(i,0,1,h);
   c.fillStyle=i%2?'#cbd7e141':'#181c2855';c.fillRect(0,i,w,1);
  }
  const line=c.createLinearGradient(0,0,w,h);
  for(const [u,value] of [[0,.44],[.24,.02],[.29,.19],[.36,.02],[.71,.01],[.83,.25],[.92,.06],[1,.38]])
   line.addColorStop(u,'rgba(10,22,40,'+value+')');
  c.fillStyle=line;c.fillRect(0,0,w,h);
 });
 const cloth=new MeshStandardMaterial({roughness:.92,map:canvas});
 function padded(w,h,d,r,y,z){
  const g=new RoundedBoxGeometry(w,h,d,5,r),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),v=pos.getY(i),u=v/h+.5;
   pos.setX(i,x*(1.05-.17*u*u+.04*Math.sin(50*v+x*45)));
   pos.setZ(i,pos.getZ(i)+.004*Math.sin(75*v-32*x)+.002*Math.cos(61*x+100*v));
  }
  g.computeVertexNormals();mesh(bag,g,cloth,0,y,z).rotation.x=-.092;
 }
 padded(.256,.357,.148,.064,.184,0);
 padded(.231,.182,.072,.035,.125,.074);
 const {box,cord,oval,ring,finish}=parts(bag);
 const seam=0x202633,thread=0x97928a,steel=0xb1bdc2;
 box(0x313641,0,.039,.012,.25,.072,.162,.031);
 cord(seam,[[-.044,.354,-.06],[-.038,.382,-.058],[0,.395,-.058],[.038,.382,-.058],[.044,.354,-.06]],.009);
 for(const s of [-1,1]){
  cord(seam,[[s*.059,.339,-.062],[s*.099,.29,-.115],[s*.118,.141,-.132],[s*.113,.06,-.068]],.019);
  cord(0x515962,[[s*.104,.225,-.015],[s*.129,.182,.006],[s*.152,.038,-.025],[s*.106,.004,-.04]],.006);
  box(0x252a30,s*.128,.13,.012,.015,.02,.038,.003,.13);
  const edge=[[s*.104,.061,.091],[s*.119,.15,.078],[s*.12,.252,.045],[s*.091,.318,.038],[0,.344,.038]];
  cord(0x2f3441,edge,.0047);
  cord(0x888b8c,edge.map(([u,v,w])=>[u,v+.002,w+.003]),.0013);
  box(0x303641,s*.073,.234,.076,.021,.084,.009,.003,-.093);
  box(0x151923,s*.073,.26,.082,.028,.027,.008,.004,-.094);
  box(0x595c67,s*.073,.262,.087,.019,.012,.003,.001,-.094);
  box(0x363942,s*.073,.204,.104,.02,.038,.006,.002,-.37);
 }
 for(const offset of [-.041,.013]){
  const pts=[[-.125,.11,offset+.016],[-.123,.291,offset-.004],[-.102,.343,offset-.012],[0,.362,offset-.014],
    [.102,.343,offset-.012],[.123,.291,offset-.004],[.125,.11,offset+.016]];
  cord(seam,pts,.005);
  cord(0x76777d,pts.map(([u,v,w])=>[u,v+.002,w+.004]),.0017);
 }
 cord(seam,[[-.11,.127,.094],[-.092,.177,.102],[0,.184,.106],[.101,.178,.099],[.111,.115,.094]],.0046);
 cord(seam,[[-.095,.274,.07],[0,.292,.066],[.091,.284,.069]],.0046);
 for(let i=-12;i<=12;i++){
  const x=.0067*i,y=.294-.0001*i*i;
  box(0x878c92,x,y,.071,.004,.003,.002);
 }
 const strap=[[-.081,.257,.082],[-.073,.304,.103],[-.047,.311,.111],[.047,.311,.111],[.073,.304,.103],[.081,.257,.082]];
 cord(0x242e3d,strap,.013);
 cord(0x505862,strap.map(([u,v,w])=>[u,v+.006,w+.011]),.002);
 for(let j=-10;j<=10;j++)box(thread,j*.009,.175-j*j*.00005,.107,.005,.001,.001);
 box(0x967e60,.036,.113,.111,.072,.037,.004,.002,-.1);
 box(0x534c40,.036,.113,.113,.028,.022,.003,.001,0,0,.77);
 oval(0xa69069,.036,.113,.115,.008,.008,.001);
 box(steel,.081,.274,.078,.012,.029,.006,.003,0,0,.31);
 ring(steel,.085,.256,.087,.012,.002);
 finish();
 const key=group(bag,'열쇠고리',.086,.253,.094);
 key.rotation.x=-.29;
 const metal=parts(key,{metalness:.42,roughness:.38});
 metal.ring(steel,0,-.009,0,.011,.002,0,half);
 metal.ring(steel,0,-.031,.002,.02,.0025);
 metal.box(steel,0,-.053,.003,.024,.013,.009,.003);
 metal.finish();
 const tag=parts(key,{roughness:.31,emissive:0x1258c7});
 tag.box(0x2883d3,0,-.091,.005,.038,.077,.011,.005);
 const blue=tag.finish();
 const enamel=parts(key,{roughness:.38,metalness:.22,emissive:0x77b1d8,emissiveIntensity:.42});
 enamel.ring(0xbcddf7,0,-.085,.011,.011,.0016);
 enamel.box(0xc4e4ff,0,-.107,.011,.019,.0016,.0016);
 enamel.ring(0x8acde3,0,-.057,.012,.004,.0015);
 enamel.finish();
 const glow=halo(key,0,-.092,.016,.15,.15,0x51c0ff,.15,false);
 const contact=halo(bag,0,.006,0,.54,.51,0x010615,.64);
 const handle=grasp(hands,bag,'left','handle',[0,.091,-.031]);
 const steady=grasp(hands,key,'right','pinch',[-.036,.113,-.05]);
 const rest=bag.position.clone(),orientation=bag.quaternion.clone(),offset=new Vector3();
 return [bag,(t,pulse,reach,camera)=>{
  bag.position.copy(rest);bag.quaternion.copy(orientation);
  const slide=smooth((reach-.39)/.18),pull=smooth((reach-.47)/.28),leave=smooth((reach-.79)/.25);
  if(slide){
   bag.translateZ(.22*slide);bag.rotateX(.095*slide);
   offset.set(-.026-.17*leave,-.247-.55*leave,-.625+.13*leave).applyQuaternion(camera.quaternion).add(camera.position);
   bag.position.lerp(offset,pull);
   bag.position.y+=.029*slide+.07*Math.sin(pull*Math.PI);
   bag.quaternion.slerp(camera.quaternion,pull);
   bag.rotateY(-.23*pull);bag.rotateZ(.12*pull+.22*leave);
  }
  contact.opacity=.64*(1-slide);
  const tug=Math.sin(slide*Math.PI),hold=smooth((reach-.52)/.2)*(1-smooth((reach-.84)/.19));
  bag.scale.y=1-.035*tug;
  key.rotation.x=-.29-.32*tug;
  key.rotation.z=(Math.sin(t*3.95)*(.095+.06*Math.sin(t*1.34))+.34*Math.sin(pull*Math.PI)-.28*tug)*(1-hold);
  key.rotation.y=Math.sin(t*2.86)*.33*(1-hold)+.47*tug;
  handle(camera,smooth((reach-.04)/.31),smooth((reach-.26)/.13),-.012,.314,.111,-1.89,-.09,.04);
  steady(camera,hold,smooth((hold-.64)/.36),.013,-.093,.006,-half,0,-half);
  blue.emissiveIntensity=1.04+.16*Math.sin(t*2.4)+pulse;
  glow.opacity=.12+.032*Math.sin(t*3)+pulse*.28;
  cloth.emissive.setRGB(.008,.014,.021).multiplyScalar(1+pulse*6);
 }];
}

function bookCover(c,w,h){
 c.fillStyle='#123c42';c.fillRect(0,0,w,h);
 for(let i=0;i<h;i+=3){
  c.fillStyle=i%2?'#aac8b31c':'#071e3270';c.fillRect(0,i,w,1);
 }
 for(let i=0;i<w;i+=3){
  c.fillStyle=i%2?'#dec69717':'#09081138';c.fillRect(i,0,1,h);
 }
 c.fillStyle='#082025aa';c.fillRect(14,0,7,h);
 c.strokeStyle='#d8bc87';c.lineWidth=2;c.strokeRect(35,24,w-59,h-48);
 c.strokeRect(41,30,w-71,h-60);
 c.translate(w/2+5,0);c.fillStyle='#ebd4aa';c.textAlign='center';
 c.font='600 16px Georgia';c.fillText('D M U    ·    1 9 6 5',0,88);
 c.font='bold 43px "Batang",serif';c.fillText('야간 열람실',-14,185,222);
 c.font='italic 18px Georgia';c.fillText('The Reading Room',0,226);
 // Blind-stamped arch and a single lit window.
 c.lineWidth=2;
 for(let i=0;i<9;i++){
  const r=74-i*6;c.beginPath();c.moveTo(-r,408);c.lineTo(-r,343);
  c.arc(0,343,r,Math.PI,2*Math.PI);c.lineTo(r,408);c.stroke();
 }
 c.fillRect(-85,408,170,2);c.fillRect(-7,326,14,37);
 c.font='500 18px "Batang",serif';c.fillText('도 서 관 문 고',0,477);
}
function flyleaf(c,w,h){
 const paper=c.createLinearGradient(0,0,w,0);
 for(const [p,color] of [[0,'#827b68'],[.07,'#a39e8d'],[.64,'#b1ad9d'],[.88,'#9c9889'],[.98,'#777366'],[1,'#423f38']])paper.addColorStop(p,color);
 c.fillStyle=paper;c.fillRect(0,0,w,h);
 c.fillStyle='#473b2c13';
 for(let i=0;i<22000;i++)c.fillRect((i*317.5)%w,(i*31.7+i*i*.037)%h,1.7,1);
 c.translate(w*.48,h*.68);c.rotate(-.064);
 c.strokeStyle=c.fillStyle='#6a302aab';c.lineWidth=3;
 c.strokeRect(-106,-34,212,68);c.lineWidth=1;c.strokeRect(-101,-29,202,58);
 c.textAlign='center';c.font='bold 20px serif';c.fillText('동양미래대학교',0,-4);
 c.font='bold 19px serif';c.fillText('도 서 관',0,20);
}
// Each strip keeps its printed width as the sheet bends. The free edge
// follows the binding a little late, and the lower corner is last to settle.
function leaves(body){
 const columns=22,rows=4;
 const paper=texture(416,512,flyleaf);
 const sheets=[0,1].map(i=>{
  const geo=new PlaneGeometry(.201,.252,columns,rows);
  const {position,uv}=geo.attributes;
  const color=new Float32BufferAttribute(new Float32Array(position.count*3),3);
  geo.setAttribute('color',color);
  for(let k=0;k<uv.count;k++)uv.setX(k,1-uv.getX(k));
  const material=new MeshBasicMaterial({map:i?paper:null,color:i?0xffffff:0xbbb09b,side:DoubleSide,vertexColors:true});
  const sheet=mesh(body,geo,material,-.103,0,.019-i*.0002);
  sheet.frustumCulled=false;
  return {position,color,sheet};
 });
 let last=0;
 return open=>{
  for(const {sheet} of sheets)sheet.visible=open>.012;
  if(open<=.012||last===open){last=open;return;}
  last=open;
  sheets.forEach(({position,color,sheet},i)=>{
   sheet.position.z=.019-i*.0002+.007*smooth(open*3);
   const phase=smooth((open-.034-.094*i)/(.92-.065*i));
   const bow=Math.sin(phase*Math.PI);
   for(let row=0;row<=rows;row++){
    let x=0,z=0;
    for(let col=0;col<=columns;col++){
     const k=row*(columns+1)+col,u=col/columns;
     const angle=Math.min(open*2.82,Math.max(0,phase*(2.786-i*.066)+bow*(.76-1.42*u-.21*row/rows)));
     if(col){x+=.201/columns*Math.cos(angle);z+=.201/columns*Math.sin(angle);}
     position.setX(k,x);position.setZ(k,z);
     const shade=(.81+.19*Math.abs(Math.cos(angle)))*(.77+.23*smooth(u*6));
     color.setXYZ(k,shade,shade,shade);
    }
   }
   position.needsUpdate=color.needsUpdate=true;
  });
 };
}
export const diaryLines=['새벽 1시 12분','웃을 때 몸을 낮추고 지나갔다.','멀어진 줄 알았는데,','노래가 들리자마자 뛰어왔다.','','책상 밑에 숨었다.','발소리가 멎어도 숨을 참아야 한다.'];
// The same single sheet is seen inside the binding and in the inventory.
export function diaryPage(){
 return texture(768,952,(c,w,h)=>{
  const shade=c.createLinearGradient(0,0,w,h);
  shade.addColorStop(0,'#d7c7a4');shade.addColorStop(.36,'#f4ebd1');shade.addColorStop(1,'#e4d7b9');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  for(let i=0;i<32000;i++){
   c.fillStyle=i%3?'#6446290e':'#ffffed38';c.fillRect((791*i)%w,(13.77*i+i*i*.0001)%h,3,2);
  }
  for(let x=0;x<w;x+=5)c.clearRect(x,0,5,4+8*Math.abs(Math.sin(x*8.1)));
  for(let x=32;x<w;x+=54){
   c.beginPath();c.roundRect(x,18,17,23,4);c.fillStyle='#70563884';c.fill();
   c.clearRect(x,0,15,39);
  }
  c.fillStyle='#748a9f64';
  for(let y=148;y<h;y+=97)c.fillRect(24,y,w-48,2);
  c.fillStyle='#b663542e';c.fillRect(61,61,2,h-89);
  const crease=c.createLinearGradient(0,448,0,492);
  for(const [stop,color] of [[0,'#aa8b5300'],[.43,'#987d5326'],[.56,'#fffdf28e'],[1,'#feebd100']])crease.addColorStop(stop,color);
  c.fillStyle=crease;c.fillRect(0,448,w,44);
  diaryLines.forEach((s,i)=>{
   if(!s)return;
   c.save();c.translate(i?82+8*Math.sin(i*11):489,133+i*97);
   c.rotate(.014*Math.sin(7.76*i)-.009);c.transform(1,0,-.065,1,0,0);
   c.fillStyle=i?'#172639':'#794a3a';c.font='bold '+(i?40:34)+'px "Batang","AppleMyungjo",serif';
   c.fillText(s,0,0,i?655:225);
   if(i===6){
    c.beginPath();c.moveTo(297,17);c.quadraticCurveTo(472,5,631,10);
    c.lineWidth=3;c.strokeStyle='#81372de0';c.stroke();
   }
   c.restore();
  });
 });
}
function markedBook(parent,hands){
 const {x,y,z}=positions.book;
 const book=group(parent,'야간 열람실',x,y+1.18,z,-half);
 const body=group(book,'표지',0,0,.012);body.rotation.x=-.088;
 const {box,finish}=parts(body);
 box(0xe9dec3,0,0,0,.207,.256,.036,.003);
 box(0x113c41,0,0,-.021,.216,.266,.006,.002);
 box(0x164444,-.106,0,0,.012,.267,.048,.006);
 for(let i=0;i<6;i++)box(0xb3a189,0,.1283,-.015+.006*i,.2,.0006,.0008);
 const cloth=finish();
 const spine=group(body,'책등',-.106,0,.021);
 const front=group(spine,'앞표지',.106,0,-.021);
 mesh(front,round(.216,.266,.006,.002),new MeshStandardMaterial({color:0x113c41}),0,0,.021);
 const print=group(body,'친구의 일기 한 장',0,0,.0184);
 mesh(print,new PlaneGeometry(.17,.211),new MeshBasicMaterial({map:diaryPage(),alphaTest:.4}),0,0,.0003);
 const turn=leaves(body);
 const support=grasp(hands,body,'right','book',[0,.061,-.043]);
 const turnCover=grasp(hands,front,'left','pinch',[.036,.113,-.05]);
 const cover=texture(384,528,bookCover);
 const ink=new MeshStandardMaterial({map:cover,emissiveMap:cover,emissive:0xffebc1,roughness:.71});
 mesh(front,new PlaneGeometry(.215,.265),ink,0,0,.0244);
 const red=0xe52327;
 const tab=group(front,'책갈피',.075,.139,.027);
 const ribbon=parts(tab,{emissive:0x9d111c});
 ribbon.box(red,0,-.087,0,.021,.188,.002,.0008);
 ribbon.box(red,0,0,-.015,.021,.014,.032,.005,.28);
 for(const k of [-1,1])ribbon.box(red,.005*k,-.183,0,.011,.022,.002,.0005,0,0,k*.28);
 ribbon.cord(0xf45b3b,[[-.01,-.189,.002],[-.01,-.039,.002],[-.01,0,-.001],[-.01,.001,-.027]],.00065);
 const silk=ribbon.finish();
 const light=halo(book,0,.02,.063,.47,.49,0xffcc7a,.09,false);
 const rest=book.position.clone(),orientation=book.quaternion.clone(),offset=new Vector3();
 return [book,(t,pulse,pull,open,camera)=>{
  book.position.copy(rest);book.quaternion.copy(orientation);
  if(pull){
   const travel=smooth((pull-.19)/.81);
   const rise=Math.sin(travel*Math.PI),weight=Math.sin(open*Math.PI);
   offset.set(open*.091+.025*rise,-.044+.026*open+.067*rise-.014*weight,-Math.max(.49,.422/camera.aspect)).applyQuaternion(camera.quaternion);
   book.position.lerp(offset.add(camera.position),travel);
   book.quaternion.slerp(camera.quaternion,travel);
   book.rotateZ(.092*rise-.063*weight+.019*open);
   book.rotateX(.058*rise-.082*weight);
   tab.rotation.x=-.24*rise-.18*weight;
   tab.rotation.z=.147*rise-.18*weight;
  }else{
   tab.rotation.set(0,0,0);
  }
  spine.rotation.y=-open*2.84;
  turn(open);
  support(camera,smooth(pull/.175),smooth((pull-.055)/.13),.128-.019*smooth(open*5),-.083,-.002,0,Math.PI,half);
  const flip=smooth((pull-.38)/.55);
  turnCover(camera,flip,smooth((flip-.6)/.4),.044,-.127+.008*open,.021,-half,0,1.92+.57*open);
  print.visible=open>0;
  const slip=smooth((open-.61)/.39);
  print.position.set(.003*slip,.009*slip,.0184+.002*slip+.004*Math.sin(slip*Math.PI));
  print.rotation.z=.014+.042*slip;
  const glow=.53+.11*Math.cos(t*2.36);
  silk.emissiveIntensity=glow+.7+pulse*.8;
  ink.emissiveIntensity=glow+.23+pulse;
  cloth.emissive.setRGB(.04,.027,.011).multiplyScalar(glow+pulse*5);
  light.opacity=(glow*.08+pulse*.18)*(1-pull);
 }];
}
// A fractured student card with a frayed blue lanyard.
export function studentId(parent,hands){
 const {x,z}=positions.phone,y=positions.phone.y+positions.phone.aim-.007;
 const id=group(parent,'갈라진 학생증',x,y,z);
 const hardware=parts(id,{metalness:.58,roughness:.39});
 hardware.ring(0x9eaab3,0,.0045,.0668,.0115,.0014,half-.25);
 hardware.box(0xadbac0,0,.006,.086,.022,.008,.014,.002);
 hardware.box(0x455362,0,.006,.09,.014,.009,.002);
 hardware.finish();
 const loop=new CatmullRomCurve3([[0,.005,.09],[-.017,.009,.117],[-.075,.005,.145],[-.106,.005,.119],
  [-.08,.006,.076],[-.047,.008,.079],[-.029,.004,.118],[.018,.01,.172],[.069,.004,.157],
  [.077,.007,.118],[.069,.005,.073],[.093,.005,.026]].map(p=>new Vector3(...p)));
 const strip=[],triangles=[],weave=[],widths=[-.0085,-.0075,.0075,.0085];
 for(let i=0;i<=88;i++){
  const p=loop.getPointAt(i/88),t=loop.getTangentAt(i/88);
  for(const [j,d] of widths.entries()){
   strip.push(p.x+t.z*d,p.y+Math.sin(i*.27)*d*.24,p.z-t.x*d);
   weave.push(...(j===0||j===3?[.26,.56,1]:[.006,.15,.62]));
   const n=i*4+j;
   if(i&&j<3)triangles.push(n-4,n,n-3,n-3,n,n+1);
  }
 }
 const fabric=new BufferGeometry(),thread=new Float32BufferAttribute(strip,3);
 fabric.setAttribute('position',thread);
 fabric.setAttribute('color',new Float32BufferAttribute(weave,3));
 fabric.setIndex(triangles);fabric.computeVertexNormals();
 mesh(id,fabric,new MeshStandardMaterial({roughness:.86,emissive:0x05193c,vertexColors:true,side:DoubleSide})).frustumCulled=false;
 const end=group(id,'해진 끈 끝',.093,.005,.026),lace=parts(end);
 for(let i=0;i<11;i++){
  const x=-.008+.0015*i,z=-.004+.00074*i;
  lace.cord(i%3?0x2579ca:0x98ccec,[[x,0,z+.003],[x+.003,0,z-.003],[x+.004+.002*Math.sin(i),-.001,z-.004-.001*(i%5)]],.00053);
 }
 lace.finish();
 // As the clip lifts, the loose end peels off the stone last.
 const length=loop.getLength();
 let lifted=false;
 function hang(lift,time,tilt){
  if(!lift&&!tilt&&!lifted)return;
  lifted=lift>0||tilt>0;
  const slope=Math.tan(.53*tilt);
  for(let i=0;i<=88;i++){
   const u=i/88,s=u*length,free=smooth((lift-.53*u)/.47);
   const angle=.53+.25*lift+.1*Math.sin(time*8-3*u);
   const swing=.081*u*Math.sin(time*9-3*u);
   for(let j=0;j<4;j++){
    const a=i*4+j,n=a*3,still=1-free;
    const rest=strip[n+1]+Math.max(0,strip[n]-.04)*slope;
    thread.setXYZ(a,strip[n]*still+free*(swing+widths[j]),
     rest*still+free*(.005-s*Math.sin(angle)),strip[n+2]*still+free*(.09+s*Math.cos(angle)));
   }
  }
  end.position.fromBufferAttribute(thread,thread.count-4);end.position.x+=.0085;
  end.rotation.x=Math.PI*smooth((lift-.53)/.47);
  thread.needsUpdate=true;fabric.computeVertexNormals();
 }
 const print=texture(384,580,(c,w,h)=>{
  c.fillStyle='#ebede8';c.fillRect(0,0,w,h);
  const band=c.createLinearGradient(0,0,w,112);
  band.addColorStop(0,'#113371');band.addColorStop(1,'#117dc9');
  c.fillStyle=band;c.fillRect(0,0,w,114);
  c.fillStyle='#fff';c.font='bold 38px sans-serif';c.fillText('동양미래대학교',23,58);
  c.font='bold 15px Arial';c.fillText('DONGYANG MIRAE UNIVERSITY',25,88);
  c.fillStyle='#15396c';c.font='bold 39px sans-serif';c.fillText('학 생 증',26,173);
  c.font='bold 16px Arial';c.fillText('STUDENT ID',230,171);
  c.fillStyle='#bed1df';c.fillRect(25,206,143,181);c.fillStyle='#293d55';
  c.beginPath();c.ellipse(97,270,43,52,0,0,Math.PI*2);c.fill();
  c.beginPath();c.moveTo(27,387);c.quadraticCurveTo(93,252,166,387);c.fill();
  c.fillStyle='#20334d';c.font='bold 21px sans-serif';c.fillText('학번',193,237);
  c.font='23px monospace';c.fillText('2024 1•••',193,271);
  c.fillStyle='#54657a';for(let i=0;i<3;i++)c.fillRect(194,320+i*20,142-i*17,6);
  c.fillStyle='#182734';for(let i=0;i<74;i++)c.fillRect(27+i*4.45,424,1+(i*7%11)%3,57);
  c.fillStyle=band;c.fillRect(0,505,w,75);
  c.fillStyle='#0d2741';c.beginPath();c.roundRect(149,533,86,19,8);c.fill();
 });
 const face=new MeshStandardMaterial({map:print,roughness:.41,emissiveMap:print,emissive:0xffffff});
 // Cut through the plastic, so the split also reads from the back in the bag.
 const crack=[[0,347],[64,309],[105,327],[177,264],[192,284],[273,230],[292,249],[384,208]];
 for(const upper of [true,false]){
  const shape=new Shape(),v=upper?0:580;
  for(const [u,h] of [[0,v],...crack,[384,v]]){
   const x=(u/384-.5)*.084,y=(.5-h/580)*.127;
   if(!u&&h===v)shape.moveTo(x,y);else shape.lineTo(x,y);
  }
  shape.closePath();
  const piece=group(id,'학생증 조각',upper?-.002:0,.001,upper?-.004:0,upper?-.054:0);
  const backing=new ExtrudeGeometry(shape,{depth:.0038,bevelSize:.00055,bevelThickness:.00045,bevelSegments:1});
  mesh(piece,backing,new MeshStandardMaterial({color:0xc7cdd2,roughness:.49})).rotation.x=-half;
  const label=new ShapeGeometry(shape),uv=label.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/.084+.5,uv.getY(i)/.127+.5);
  mesh(piece,label,face,0,.0045,0).rotation.x=-half;
 }
 const contact=halo(id,0,.0004,.025,.19,.29,0x020710,.64);
 const rimMap=texture(320,400,(c,w,h)=>{
  c.beginPath();c.roundRect(68,59,184,282,8);
  c.strokeStyle='#f4fcff';c.shadowColor='#46c8ff';
  for(const width of [64,38,15]){
   c.shadowBlur=width;c.lineWidth=width*.4;c.stroke();
  }
 });
 const rim=new MeshBasicMaterial({map:rimMap,blending:AdditiveBlending,transparent:true,depthWrite:false});
 mesh(id,new PlaneGeometry(.16,.2),rim,-.001,.003,-.002).rotation.x=-half;
 const reflected=halo(id,-.001,.001,-.002,.34,.385,0x58b9ff,0);
 reflected.blending=AdditiveBlending;
 const hold=grasp(hands,id,'left','card',[0,.063,-.024]),offset=new Vector3();
 const rest=id.quaternion.clone();
 return [id,(time,pulse,camera,reach)=>{
  const lift=smooth((reach-.31)/.31),leave=smooth((reach-.64)/.2);
  const near=camera?1-smooth((Math.hypot(camera.position.x-x,camera.position.z-z)-1.7)/5.2):0;
  rim.opacity=near*(.98+.21*Math.cos(time*4.3))*(1-smooth(reach/.25));
  reflected.opacity=.35*rim.opacity;
  contact.opacity=.64*(1-lift);
  face.emissiveIntensity=.28+.035*Math.sin(time*2)+pulse*.25+.18*near;
  id.position.set(x,y,z);id.rotation.set(0,0,0);
  if(lift){
   offset.set(-.023-.19*leave,-.012-.435*leave,-.345).applyQuaternion(camera.quaternion).add(camera.position);
   id.position.lerp(offset,lift);
   id.position.y+=.072*Math.sin(lift*Math.PI);
   id.quaternion.copy(rest).slerp(camera.quaternion,lift);
   id.rotateX(1.15*lift);id.rotateY(.17*lift);
  }
  // Straighten the fingers before they slide under the lifted edge.
  const grip=smooth((reach-.095)/.105),tilt=smooth((reach-.17)/.119)*(1-lift);
  id.rotateZ(-.53*tilt);id.position.y+=.023*tilt;
  hang(lift,time,tilt);
  hold(camera,smooth((reach-.022)/.197),grip,-.041-.14*(1-smooth((reach-.19)/.118)),.003+.017*(1-grip),.005,0,half,-half);
 }];
}

// Sweep a single fabric shell around each bent limb. The inner elbow and
// knee compress, while the outer seams stretch across the joint.
function garment(p,color,rows,fold=.004,detail=42){
 const spline=new CatmullRomCurve3(rows.map(([x,y,z])=>new Vector3(x,y,z)),false,'catmullrom',.38);
 const xyz=[],shade=[],indices=[],sides=24;
 const tangent=new Vector3(),u=new Vector3(1,0,0),v=new Vector3(),at=new Vector3(),q=new Vector3();
 for(let i=0;i<=detail;i++){
  const t=i/detail;
  spline.getPoint(t,at);spline.getTangent(t,tangent);
  u.addScaledVector(tangent,-tangent.dot(u)).normalize();
  v.crossVectors(u,tangent).normalize();
  const f=t*(rows.length-1),j=Math.min(rows.length-2,Math.floor(f));
  const a=rows[j],b=rows[j+1];
  const r=a[3]+(b[3]-a[3])*(f-j),d=(a[4]??a[3])+((b[4]??b[3])-(a[4]??a[3]))*(f-j);
  for(let k=0;k<sides;k++){
   const angle=k*Math.PI*2/sides,s=Math.sin(angle),c=Math.cos(angle);
   const ridge=Math.sin(55*t+3.6*s+1.4*Math.sin(3*angle+16*t));
   const tuck=Math.min(1,Math.sin(t*Math.PI)*3)*(.7+.3*Math.cos(11*t));
   const crease=fold*tuck*(ridge+.6*Math.sin(7*angle+5*t)+.34*Math.sin(108*t+3*c));
   q.copy(at).addScaledVector(u,s*(r+crease)).addScaledVector(v,c*(d+crease));
   xyz.push(q.x,q.y,q.z);
   const cavity=Math.min(.4,Math.max(0,-ridge)*.46*tuck);
   shade.push((1-cavity)*(.78+.22*Math.max(0,c))*(.96+.04*Math.sin(17*k+22*i)));
   if(!i)continue;
   const ia=(i-1)*sides+k,ib=(i-1)*sides+(k+1)%sides;
   indices.push(ia,ib,ia+sides,ib,ib+sides,ia+sides);
  }
 }
 const geo=new BufferGeometry();
 geo.setAttribute('position',new Float32BufferAttribute(xyz,3));
 if(fold)geo.setAttribute('shade',new Float32BufferAttribute(shade,1));
 geo.setIndex(indices);geo.computeVertexNormals();
 p.add(geo,color,0,0,0);
}
// Original book jackets, white placeholder lines and display lettering share
// merged mesh batches. Keep the furniture and the rest of the signs intact.
function plainCovers(model){
 const restore=[],v=new Vector3(),color=new Color();
 function hideFaces(obj,hide){
  const geo=obj?.geometry;
  if(!geo?.index)return;
  const indices=geo.index.array,keep=[];
  for(let i=0;i<indices.length;i+=3){
   v.fromBufferAttribute(geo.attributes.position,indices[i]).applyMatrix4(obj.matrixWorld);
   if(!hide(v,indices[i]))keep.push(indices[i],indices[i+1],indices[i+2]);
  }
  if(keep.length===indices.length)return;
  const replacement=geo.clone().setIndex(keep);obj.geometry=replacement;
  restore.push(()=>{obj.geometry=geo;replacement.dispose();});
 }
 // The cafe walls and the display by the desk store the page blocks
 // separately. Their corners are inset a few mm from the jackets.
 const corners=[],paper=[];
 const original=p=>p.x<25.929||p.y>14.07&&Math.abs(p.z-positions.book.z)<.118;
 const expo=p=>p.x>24.16&&p.x<25.43&&p.z> -15.58&&p.z< -15.4&&p.y>13.52&&p.y<14.23;
 model?.getObjectByName('DMU_FLOOR_lib-4f')?.traverse(o=>{
  const batch=Number(/^geometry_(\d+)_/.exec(o.name)?.[1]);
  if(batch===152||batch===251)paper.push(o);
  else if([155,157,159,254,255,258].includes(batch)){
   const pos=o.geometry.attributes.position;
   for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
    if(batch<200||v.x>=25.929)corners.push(v.clone());
   }
   hideFaces(o,()=>true);
  }else if([154,156,158,160,162,165,167].includes(batch))hideFaces(o,()=>true);
  else if(batch>=252&&batch<=259)hideFaces(o,original);
  // Catalogue by the stairway. Keep its wood rails and the cream copies.
  else if(batch===235)hideFaces(o,expo);
  // The lower pair overlaps by 3 mm at the shared edge.
  else if(batch===236)hideFaces(o,p=>p.x>24.763&&!(p.y<13.82&&Math.abs(p.x-24.767)<.001));
  else if(batch>=237&&batch<=242)hideFaces(o,()=>true);
  else if(o.userData.dmuLettering)hideFaces(o,expo);
  else if(o.name==='Fittings lib-4f objects'){
   const colors=o.geometry.attributes.color;
   hideFaces(o,(p,i)=>{
    const {x,y,z}=p;
    if(expo(p))return [0xc27652,0x425481].includes(color.fromBufferAttribute(colors,i).getHex());
    if(x>8.6&&x<14.9&&z> -1.35&&z< -1.25&&y<13.8)
     return [0x22272b,0xe6e0d2,0x495266].includes(color.fromBufferAttribute(colors,i).getHex());
    if((x>31.34&&x<31.51&&z> -24.49&&z< -21.48)||(z< -24.63&&z> -24.8&&x>28.24&&x<31.27))
     return [0x22272b,0xeee9df,0xc59346,0x875140,0x244971,0x99956b].includes(color.fromBufferAttribute(colors,i).getHex());
    return false;
   });
  }
 });
 for(const o of paper)hideFaces(o,p=>o.name.startsWith('geometry_251_')&&original(p)||
  corners.some(q=>Math.abs(p.z-q.z)<.009&&Math.abs(p.y-q.y)<.009&&Math.abs(p.x-q.x)<.05));
 model?.getObjectByName('DMU_FLOOR_lib-1f')?.traverse(o=>{
  if(o.userData.dmuLettering)hideFaces(o,p=>Math.abs(p.x-35.703)<.001&&p.z< -2&&p.z> -6.8&&p.y>.93);
  if(o.name==='Fittings lib-1f objects')hideFaces(o,({x,y,z},i)=>{
   if(x>35.22&&x<35.54&&z> -6.66&&z< -6.44&&y>.515&&y<.605)return true;
   if(x>35.275&&x<35.303&&z> -6.4&&z< -6.21&&y>.57&&y<.58)return true;
   if(x<35.7||x>35.94||z< -6.8||z> -2.13||y<.93||y>2.4)return false;
   // The bottom volume in the horizontal stack is teal. Remove the
   // stack together so the other books don't float above the shelf.
   if(y>=1.436&&y<1.61&&z> -5.02&&z< -4.65)return true;
   const c=color.fromBufferAttribute(o.geometry.attributes.color,i).getHex();
   if(c===0xe6e0d2&&y>2.024&&z> -3.47&&z< -3.10)return true;
   return c===0x437579||c===0x193d63||c===0x889ca1||
    c===0xf5f1e7&&x>35.717&&x<35.721||c===0xcda863&&x<35.71;
  });
 });
 return ()=>restore.forEach(fn=>fn());
}

// Move only the two long pulls on the closed 402 office door. The original
// fittings batch is in survey coordinates, shared with the daytime walk.
function officeHandles(model){
 const attr=model.getObjectByName('Fittings 1h-4f objects')?.geometry.attributes.position;
 const vertices=[];
 for(let i=0;i<(attr?.count||0);i++){
  const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i);
  if(Math.abs(Math.abs(x-57.73)-.085)<.016&&y>14.31&&y<14.99&&z< -16.89&&z> -16.94)
   vertices.push({i,x,z});
 }
 let last=0;
 return t=>{
  const amount=t>0&&t<1.22?Math.sin(t*39)*Math.sin(t*7.73)*Math.sin(t*2.57):0;
  if(amount===last||!vertices.length)return;
  last=amount;
  for(const {i,x,z} of vertices)attr.setZ(i,z+amount*(x>57.73?.043:-.022));
  attr.needsUpdate=true;
 };
}

// 402 교육지원팀. The panel faces down the corridor, clear of the door plate.
const tv={x:55.55,y:15.235,z:-16.905,r:'floor:1h-4f'};
function officeDisplay(parent){
 const set=group(parent,'402호 벽걸이 TV',tv.x,tv.y,tv.z,Math.PI);
 const casing=parts(set,{roughness:.42,metalness:.24});
 casing.box(0x26292c,0,0,-.07,.34,.29,.082,.012);
 casing.box(0x464c54,0,-.006,-.029,.837,.495,.052,.016);
 casing.box(0x14171b,0,-.006,-.017,.833,.492,.032,.01);
 casing.box(0x555963,0,-.241,.001,.056,.004,.002);
 for(let i=0;i<32;i++)casing.box(0x080b0e,(i-15.5)*.02,-.253,-.027,.011,.0015,.016);
 casing.finish();
 const led=new MeshBasicMaterial({color:0xdd3927});
 mesh(set,round(.011,.005,.002,.001),led,.365,-.24,.001);
 const glow=halo(set,0,0,-.06,1.92,1.22,0x5abaff,.25,false);
 const glass=new MeshBasicMaterial({color:0x000000,toneMapped:false});
 mesh(set,new PlaneGeometry(.8,.45),glass,0,0,.0004);
 const sheen=texture(512,288,(c,w,h)=>{
  const glare=c.createLinearGradient(0,0,w,h);
  for(const [u,a] of [[0,.16],[.29,.04],[.30,0],[.81,0],[1,.035]])glare.addColorStop(u,'rgba(125,160,186,'+a+')');
  c.fillStyle=glare;c.fillRect(0,0,w,h);
  c.fillStyle='#080d1436';for(let i=0;i<h;i+=3)c.fillRect(0,i,w,1);
 });
 mesh(set,new PlaneGeometry(.8,.45),new MeshBasicMaterial({map:sheen,transparent:true,depthWrite:false,opacity:.7,toneMapped:false}),0,0,.0008);
 let film,on=false;
 function television(renderer,copy){
  const target=new WebGLRenderTarget(512,288,{colorSpace:SRGBColorSpace});
  const studio=new Scene(),lens=new OrthographicCamera(-1.92,1.92,2.03,-.13,.1,8);
  lens.position.z=4;
  studio.background=texture(768,432,(c,w,h)=>{
   const backdrop=c.createLinearGradient(0,0,w,h);
   backdrop.addColorStop(0,'#0d356a');backdrop.addColorStop(.58,'#147ac3');backdrop.addColorStop(1,'#6ed8ee');
   c.fillStyle=backdrop;c.fillRect(0,0,w,h);
   c.lineWidth=2;
   for(let n=0;n<19;n++){
    c.strokeStyle='#b8f6ff28';c.beginPath();c.moveTo(0,302+n*6);
    c.bezierCurveTo(470,520-n*4,340,44+n*7,768,31+n*8);c.stroke();
   }
   c.fillStyle='#e9f7ff';c.font='900 79px Arial';c.fillText('DMU',53,198);
   c.fillStyle='#e2f6ff';c.font='700 35px "Malgun Gothic",sans-serif';c.fillText('동양미래대학교',55,251);
   c.font='600 14px Arial';c.fillText('DONGYANG MIRAE UNIVERSITY',56,275);
  });
  const light=new DirectionalLight(0xfff9ed,2.38);light.position.set(-1.7,2.08,2.9);
  const rim=new DirectionalLight(0xb0ecff,3);rim.position.set(1.3,1.3,-1);
  const actor=copy.actor,body=actor.getObjectByName('Body'),head=actor.getObjectByName('Head');
  const arms=['ArmL','ArmR'].map(n=>actor.getObjectByName(n));
  const legs=['LegL','LegR'].map(n=>actor.getObjectByName(n));
  studio.add(actor,light,rim,new HemisphereLight(0xcfeeff,0xafcce3,1.16));
  const shadow=group(studio,'발밑 그림자',.78,.025,-.7);
  const contact=halo(shadow,0,0,0,1.56,.235,0x00173b,.54,false);
  actor.scale.setScalar(1.1);
  glass.map=target.texture;glass.needsUpdate=true;
  // A four-beat sidestep, two raised fists and a hop on the last beat.
  // Draw only when the screen is powered and near the player's floor.
  let last=-1;
  function draw(time){
   const frame=Math.floor(time*20);
   if(frame===last)return;
   last=frame;
   const beat=(time%2.4)/.6,phase=Math.PI*beat,step=Math.sin(phase);
   const hop=beat>3?Math.sin((beat-3)*Math.PI):0;
   const up=hop*hop,lift=Math.sin(phase-.52);
   body.position.set(0,.046*step*step+.122*up,0);
   actor.position.x=.79+.146*step;
   shadow.position.x=actor.position.x;
   body.rotation.set(-.035+.08*Math.sin(2*phase),.37*step,-.09*step);
   head.rotation.set(.036+.082*Math.sin(2*phase-.5),-.22*step,.214*lift);
   for(let i=0;i<2;i++){
    const sign=i?1:-1,kick=Math.max(0,step*sign);
    arms[i].rotation.set(-.63-.35*Math.cos(phase),0,sign*(.94+.89*lift*sign+.88*up));
    legs[i].rotation.set(-.82*kick-.29*up,0,sign*(.08+.36*kick));
   }
   contact.opacity=.52-.27*up;
   const previous=renderer.getRenderTarget();
   try{renderer.setRenderTarget(target);renderer.render(studio,lens);}
   finally{renderer.setRenderTarget(previous);}
  }
  draw(0); // Prepare the TV shaders before the player reaches the corridor.
  film={draw,dispose(){
   copy.dispose();studio.background.dispose();contact.map.dispose();contact.dispose();
   shadow.children[0].geometry.dispose();
   glass.map=null;target.dispose();
  }};
 }
 function update(time,active,player){
  set.visible=player?.r===tv.r&&player.z<tv.z&&Math.hypot(tv.x-player.x,tv.z-player.z)<20;
  if(!set.visible)return;
  const play=!!(active&&film);
  if(play!==on){
   on=play;glass.color.setHex(on?0xd9edff:0x000000);led.color.setHex(on?0xabdefe:0xdb3423);
  }
  glow.opacity=on?.21+.032*Math.sin(time*10.47):0;
  if(on&&(tv.x-player.x)*Math.sin(player.yaw)-(tv.z-player.z)*Math.cos(player.yaw)>-.55)film.draw(time);
 }
 return {television,update,dispose(){film?.dispose();}};
}

export function createNightProps({scene,model,camera}){
 const root=group(scene,'심야 단서');
 const monitor=officeDisplay(root);
 const hands=[];
 const [bookMesh,book]=markedBook(root,hands),[cardMesh,card]=studentId(root,hands);
 const [bagMesh,bag]=backpack(root,hands);
 root.traverse(o=>{
  if(o.isMesh&&o.material.isMeshStandardMaterial&&!o.material.transparent)o.castShadow=o.receiveShadow=true;
 });
 const restore=plainCovers(model),rattle=officeHandles(model);
 let lastHint='',start=0,frame;
 function update(state={}){
  frame=state;
  const {time=0,clues=0,highlight='',player,pull=0,open=0,handle=0,reach=0,phoneReach=0,tvOn=false}=state;
  rattle(handle);
  if(highlight!==lastHint){lastHint=highlight;start=time;}
  const pulse=Math.sin(Math.PI*Math.min(1,Math.max(0,time-start)/1.35));
  const near=(p,d)=>!player||Math.hypot(player.x-p.x,player.y-p.y,player.z-p.z)<d;
  monitor.update(time,tvOn,player);
  bookMesh.visible=(clues<2||pull>0)&&near(positions.book,22);
  cardMesh.visible=clues<3&&near(positions.phone,28);
  if(bookMesh.visible)bookMesh.traverse(o=>{if(o.receiveShadow)o.castShadow=!pull;});
  bagMesh.visible=clues<1&&near(positions.bag,24);
  if(bagMesh.visible)bag(time,highlight==='bag'?pulse:0,reach,camera);
  if(bookMesh.visible)book(time,highlight==='book'?pulse:0,pull,open,camera);
  if(cardMesh.visible)card(time,highlight==='phone'?pulse:0,camera,phoneReach);
  root.updateMatrixWorld(true);
 }
 // The walker has just placed the eyes. Reach from that position, then
 // follow the hands back out without moving the player's collision capsule.
 const previous=camera.quaternion.clone();
 function lean(cam,key,t){
  const p=positions[key];
  if(!p)return;
  const cardPick=key==='phone',bagPick=key==='bag';
  const weight=smooth(t/(bagPick?.35:.29))*(1-smooth((t-(bagPick?.4:.31))/(bagPick?.38:.33)));
  if(!weight)return;
  const eye=cam.position,dist=Math.max(.01,Math.hypot(eye.x-p.x,eye.z-p.z));
  const toward=weight*Math.max(0,1-(cardPick?.54:.665)/dist);
  eye.x+=(p.x-eye.x)*toward;
  eye.z+=(p.z-eye.z)*toward;
  eye.y+=(p.y+p.aim+(cardPick?.43:bagPick?.39:.22)-eye.y)*weight;
  previous.copy(cam.quaternion);
  cam.lookAt(p.x,p.y+p.aim,p.z);cam.quaternion.slerp(previous,1-weight);
  if(cardPick)card(frame.time,0,cam,t);
  else if(bagPick)bag(frame.time,0,t,cam);
  else book(frame.time,0,frame.pull,frame.open,cam);
  root.updateMatrixWorld(true);
 }
 update();
 function dispose(){
  root.removeFromParent();
  hands.forEach(hand=>hand.dispose());
  rattle(0);restore();monitor.dispose();
  root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});
 }
 return {positions,tv,television:monitor.television,update,lean,dispose};
}
