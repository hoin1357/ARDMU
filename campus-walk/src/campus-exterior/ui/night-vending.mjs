import {
 AdditiveBlending,BoxGeometry,CanvasTexture,CylinderGeometry,Group,
 LatheGeometry,MathUtils,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,
 SRGBColorSpace,TorusGeometry,Vector2,Vector3
} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createHand} from './night-hand.mjs';

// Centre of the existing three shelves opposite the rear lift, 6호관.
export const vending={x:-135.586,y:12.73,z:-125.573,r:'floor:6h-1f',aim:1.198};
const half=Math.PI/2,angle=half-12.787*Math.PI/180,rows=[.986,1.198,1.429];
const up=new Vector3(0,1,0);
const smooth=(a,b,x)=>MathUtils.smoothstep(x,a,b);
const basic=opts=>new MeshBasicMaterial(opts);
function mesh(parent,geo,material,x=0,y=0,z=0){
 const obj=new Mesh(geo,material);obj.position.set(x,y,z);parent.add(obj);return obj;
}
function texture(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d'),w,h);
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=4;return map;
}
function text(c,label,x,y,size,color='#fff',weight=700){
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
 c.font=weight+' '+size+'px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
 c.fillText(label,x,y);
}
function disk(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}

// Wrap the graphic around the actual cylinder. The face sits on its +Z meridian.
function sodaPrint(face){
 return texture(1024,640,(c,w,h)=>{
  const bg=c.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,'#062956');bg.addColorStop(.18,'#005bb5');bg.addColorStop(.72,'#1a85dd');bg.addColorStop(1,'#032e75');
  c.fillStyle=bg;c.fillRect(0,0,w,h);
  for(let i=0;i<3;i++){
   c.fillStyle=['#68d8fa','#f8fcff','#054091'][i];c.beginPath();c.moveTo(0,h);
   for(let x=0;x<=w;x+=4)c.lineTo(x,472+i*28+Math.sin(x*Math.PI/256)*41);
   c.lineTo(w,h);c.fill();
  }
  for(let i=1;i<90;i++){
   const x=i*139%w,y=i*i*79%h,r=2+i%11;
   disk(c,x,y,r,'#b4eaff47');disk(c,x-1,y-1,r*.73,'#0f6baf88');disk(c,x-r*.5,y-r*.5,r*.22,'#f9ffff');
  }
  text(c,'D M U    •    C A M P U S   S O D A',512,47,14,'#c4eaff');
  disk(c,512,207,133,'#ffd450');disk(c,512,207,123,'#fffcdf');
  if(face)c.drawImage(face,375,70,274,274);
  else{
   disk(c,512,207,110,'#70ccf6');
   for(const x of [462,562]){disk(c,x,198,35,'#fafcff');disk(c,x,195,18,'#04203b');}
   c.strokeStyle='#ff6254';c.lineWidth=13;c.lineCap='round';c.beginPath();c.arc(512,175,87,.64,2.5);c.stroke();
  }
  c.save();c.translate(504,382);c.rotate(-.095);c.transform(1,0,-.1,1,0,0);
  text(c,'동그래',0,5,80,'#03235f',900);text(c,'동그래',0,0,80,'#fff',900);
  text(c,'블 루 소 다',0,60,26,'#ffe264',800);c.restore();
  text(c,'BLUE SODA',512,558,29);text(c,'탄산음료   •   250 mL',512,597,15,'#bddcff');
  text(c,'동그래 블루소다',146,127,27);text(c,'제품명   동그래 소다     |     탄산음료',146,176,13);
  text(c,'개봉 후에는 바로 드세요',146,210,14);
  c.fillStyle='#e2eaf0';c.fillRect(79,238,134,139);
  for(let i=0;i<111;i+=4){c.fillStyle='#142633';c.fillRect(90+i,248,1+i%3,101);}
  text(c,'8 809620 619521',146,362,12,'#142633');
  const sheen=c.createLinearGradient(0,0,w,0);
  for(const [t,col] of [[0,'#000e2440'],[.34,'#00051788'],[.403,'#b3e6ff36'],[.426,'#ffffff60'],[.46,'#ffffff0d'],[.555,'#03102600'],[.614,'#00091f99'],[.7,'#a2dbff30'],[1,'#000e2440']])sheen.addColorStop(t,col);
  c.fillStyle=sheen;c.fillRect(0,0,w,h);
  for(let i=1;i<550;i++){
   const x=i*383%1024,y=i*i*17%641,r=.4+(i%13)**2*.016;
   disk(c,x,y,r,'#011d5055');disk(c,x-.4,y-.6,r*.55,'#d3faffab');
  }
 });
}

export function createSodaCan(portrait,onReady){
 const can=new Group();can.name='동그래 블루소다';
 const map=sodaPrint();
 const url=portrait?.();
 if(url){
  const face=new Image();
  face.onload=()=>{const print=sodaPrint(face);map.image=print.image;map.needsUpdate=true;print.dispose();onReady?.();};
  face.src=url;
 }
 const alu=new MeshStandardMaterial({color:0xb3bdc1,metalness:.5,roughness:.32,emissive:0x60656b});
 const rim=new MeshStandardMaterial({color:0xe9f5ff,metalness:.4,roughness:.18,emissive:0x9da8b0});
 const ink=new MeshStandardMaterial({map,emissiveMap:map,emissive:0xcccccc,roughness:.33,metalness:.22});
 mesh(can,new CylinderGeometry(.0305,.0305,.115,64,1,true,-Math.PI),ink);
 for(const side of [-1,1]){
  const neck=mesh(can,new CylinderGeometry(.0265,.0305,.008,48),alu,0,side*.0615);
  if(side<0)neck.rotation.x=Math.PI;
  mesh(can,new TorusGeometry(.0263,.0014,8,48),rim,0,side*.0655).rotation.x=half;
 }
 mesh(can,new TorusGeometry(.0223,.00055,6,48),alu,0,.0656).rotation.x=half;
 mesh(can,new TorusGeometry(.009,.00048,6,24),rim,0,.0658,.01).rotation.x=half;
 const tab=mesh(can,new TorusGeometry(.0066,.00165,8,24),rim,0,.0668,-.007);
 tab.rotation.x=half;tab.scale.y=1.32;
 mesh(can,new CylinderGeometry(.0024,.0024,.0035,16),rim,0,.066,0);
 return can;
}

function strip(c,w,h){
 c.fillStyle='#17202a';c.fillRect(0,0,w,h);
 for(let i=0;i<8;i++){
  const x=i*128+64;
  disk(c,x,32,24,'#090f12');disk(c,x,32,20,'#687981');disk(c,x,32,17,'#172b32');
  disk(c,x,32,14,'#839598');c.fillStyle='#b6d5cb';c.fillRect(x-8,26,16,4);
  c.fillStyle='#e4ebe5';c.fillRect(x-39,64,78,22);
  text(c,[1200,1000,1200,1000,1500,1000,1000,1500][i]+'원',x,75,16,'#112026');
 }
}
function selector(c,w,h){
 const g=c.createLinearGradient(0,0,0,h);
 g.addColorStop(0,'#c7eeff');g.addColorStop(.28,'#55c8ff');g.addColorStop(.65,'#0375f3');g.addColorStop(1,'#004085');
 c.fillStyle=g;c.beginPath();c.roundRect(0,0,w,h,h/2);c.fill();
 c.lineWidth=6;c.strokeStyle='#e8fbff';c.stroke();
 text(c,'선 택',w/2,h/2,41,'#0a275b',900);
}
// The stock in this cabinet is grouped by material in the campus model.
// Reserve the centre of the middle row for the full-size mascot sample.
function stock(bank,model){
 const original=['310_2','311_1','312_1','314_2','315_2','316_2','317_2','318_2','319_1']
  .map(id=>model.getObjectByName('geometry_'+id)).filter(o=>o?.visible);
 for(const item of original)item.visible=false;
 const flavors=[
  ['COLA','#ba2923','#351d16'],['감귤','#f8a42f','#df7113'],
  ['녹차','#3e8435','#72662e'],['LATTE','#8f5030','#ead5ac'],
  ['레몬','#e1b12b','#e9d992'],['복숭아','#cf6866','#ffdfab'],
  ['보리차','#ad6324','#ad652a'],['사과','#60972d','#c0ca65']
 ];
 const atlas=texture(1024,768,c=>{
  flavors.forEach(([name,band,body],i)=>{
   c.save();c.translate(i%4*256,Math.floor(i/4)*384);
   c.fillStyle=body;c.fillRect(0,0,256,384);
   c.fillStyle=band;c.fillRect(0,132,256,154);
   c.fillStyle='#fff0b6';c.fillRect(0,138,256,3);c.fillRect(0,274,256,2);
   c.fillStyle='#eee7d4';c.fillRect(0,0,256,i%2?15:35);c.fillRect(0,367,256,17);
   c.fillStyle=band;c.fillRect(0,15,256,i%2?5:19);
   text(c,name,128,204,name.length>3?28:35,'#fffceb',900);
   text(c,'ORIGINAL',128,246,10,'#ffecbc');
   const gloss=c.createLinearGradient(0,0,256,0);
   for(const [x,tint] of [[0,'#0007'],[.35,'#0005'],[.42,'#fff5'],[.47,'#fff1'],[.62,'#0007'],[1,'#0007']])gloss.addColorStop(x,tint);
   c.fillStyle=gloss;c.fillRect(0,0,256,384);c.restore();
  });
 });
 const drinks=[];
 const shelves=[[3,6,7,1,4,5,2,1],[4,2,1,null,null,3,5,7],[0,1,6,4,3,7,2,5]];
 shelves.forEach((row,j)=>row.forEach((flavor,i)=>{
  if(flavor===null)return;
  const profile=flavor%2?
   [[0,0],[.024,0],[.028,.05],[.028,.94],[.025,.97],[.026,1],[0,1]]:
   [[0,0],[.023,0],[.027,.06],[.027,.7],[.025,.77],[.014,.86],[.014,.9],[.016,.91],[.016,1],[0,1]];
  const shape=new LatheGeometry(profile.map(p=>new Vector2(...p)),18,-Math.PI);
  const {position,uv}=shape.attributes;
  for(let k=0;k<position.count;k++)uv.setXY(k,(flavor%4+uv.getX(k))/4,(1-Math.floor(flavor/4)+position.getY(k))/2);
  shape.scale(1,.148+j*.012-(flavor%3)*.009,1).translate((i-3.5)*.0805,rows[j]+.013,-.05);
  drinks.push(shape);
 }));
 mesh(bank,mergeGeometries(drinks),new MeshStandardMaterial({map:atlas,emissiveMap:atlas,emissive:0x56504a,roughness:.54}));
 return ()=>{for(const item of original)item.visible=true;};
}
function glass(c,w,h){
 const gloss=c.createLinearGradient(0,0,w,h*.28);
 for(const [x,color] of [[0,'#afebff3e'],[.18,'#bfe6ff16'],[.19,'#e0f2ff42'],[.24,'#c4e0ff1f'],[.27,'#c2e0ff34'],[.28,'#fff0'],[.59,'#fff0'],[.73,'#d4eeff25'],[.77,'#def6ff0a'],[1,'#fff0']])gloss.addColorStop(x,color);
 c.fillStyle=gloss;c.fillRect(0,0,w,h);
 for(let i=1;i<850;i++)disk(c,i*143%w,i*i*79%h,.5+i%3,'#d4faff1c');
}
function spill(c,w,h){
 const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
 g.addColorStop(0,'#c4f5ff');g.addColorStop(.38,'#4099ff83');g.addColorStop(1,'#147bff00');
 c.fillStyle=g;c.fillRect(0,0,w,h);
}

function grip(parent,camera,name){
 const hand=createHand(parent),root=hand.root,elbow=new Vector3();
 root.visible=false;
 if(name==='can')root.rotation.set(Math.PI,0,-half-.18,'ZXY');
 else root.rotation.x=-half;
 function place(visible,x,y,z,amount){
  root.visible=visible;
  if(!visible)return;
  root.position.set(x,y,z);hand.pose(name,amount);
  elbow.set(.26,-.43,-.095).applyQuaternion(camera.quaternion).add(camera.position);
  parent.worldToLocal(elbow);
  hand.elbow(elbow.x,elbow.y,elbow.z);
 }
 return {place,dispose:hand.dispose};
}

export function createVending({scene,camera,model,portrait}){
 const bank=new Group();bank.name='6호관 후면 자판기';
 bank.position.set(vending.x,vending.y,vending.z);bank.rotation.y=angle;scene.add(bank);
 const sheet=(w,h,x,y,z,map,opts={})=>mesh(bank,new PlaneGeometry(w,h),basic({map,...opts}),x,y,z);
 const rail=texture(1024,90,strip);
 for(const y of rows)sheet(.644,.056,0,y-.008,.003,rail,{color:0x8e999f});
 const restoreStock=stock(bank,model);
 const black=new MeshStandardMaterial({color:0x0b141c,roughness:.55});
 mesh(bank,new BoxGeometry(.155,.068,.018),black,0,vending.aim-.006,.007);
 const blue=sheet(.129,.043,0,vending.aim,.019,texture(384,128,selector),{transparent:true});
 const halo=texture(128,128,spill),glow={transparent:true,blending:AdditiveBlending,depthWrite:false};
 const highlight=sheet(.41,.21,0,vending.aim,.031,halo,glow);
 blue.renderOrder=1; // Keep the lettering readable at the peak of the halo.
 const bounce=sheet(.98,.57,0,.004,.068,halo,{...glow,opacity:.19});bounce.rotation.x=-half;
 const error=sheet(.112,.088,0,0,.02,halo,{...glow,color:0xff351d});
 const lcd=sheet(.102,.035,.043,.864,-.059,texture(240,80,c=>{
  c.fillStyle='#120f10';c.fillRect(0,0,240,80);text(c,'1 0 0 0',120,44,51,'#ff664a');
 }));
 sheet(.436,.052,0,.495,-.047,texture(832,102,(c,w,h)=>{
  c.fillStyle='#cad5d6';c.fillRect(0,0,w,h);text(c,'▼       음 료  나 오 는  곳       ▼',w/2,h/2,50,'#213642');
 }),{color:0x869399});
 const pane=sheet(.642,.687,0,1.302,.033,texture(512,512,glass),{transparent:true,depthWrite:false});
 const reflection=sheet(.637,.637,0,1.309,.035,null,{transparent:true,depthWrite:false,color:0xa3c8e5});
 reflection.visible=false;
 const chute=model.getObjectByName('geometry_336_1');
 const closed=chute?.visible;
 if(chute)chute.visible=false;
 const flap=new Group();bank.add(flap);flap.position.set(0,.418,-.022);
 mesh(flap,new BoxGeometry(.438,.12,.008),new MeshStandardMaterial({color:0x34404a,metalness:.48,roughness:.31}),0,-.06,0);
 mesh(bank,new BoxGeometry(.454,.019,.072),black,0,.255,-.002);
 const pickup=new Group();scene.add(pickup);pickup.visible=false;
 const grasp=grip(pickup,camera,'can'),press=grip(bank,camera,'point');
 let can,lastTime=0,wrongAt=-10,reflectedAt=null,disposed=false;
 let selectedX=0,selectedY=0;
 const from=new Vector3(),to=new Vector3(),ray=new Vector3();
 function aim(player,pitch,reach){
  if(player.r!==vending.r)return false;
  from.set(player.x,player.y+1.57,player.z).sub(bank.position).applyAxisAngle(up,-angle);
  ray.set(Math.sin(player.yaw),Math.tan(pitch),-Math.cos(player.yaw)).applyAxisAngle(up,-angle);
  if(ray.z>=-.1||from.z<=0||Math.hypot(from.x,from.z)>reach)return false;
  from.addScaledVector(ray,-from.z/ray.z);
  return true;
 }
 function seesBlue(player,pitch){
  return aim(player,pitch,2.6)&&Math.abs(from.x)<.27&&Math.abs(from.y-(vending.aim+.1))<.23;
 }
 function button(player,pitch){
  if(!aim(player,pitch,1.45))return '';
  const {x,y}=from;
  if(Math.abs(x)>.368||y<.895||y>1.664)return '';
  const row=y<1.128?0:y<1.381?1:2;
  selectedX=(MathUtils.clamp(Math.floor(x/.0805),-4,3)+.5)*.0805;
  selectedY=rows[row];
  return row===1&&Math.abs(x)<.1?'blue':'other';
 }
 function wrong(){wrongAt=lastTime;error.position.set(selectedX,selectedY,.024);}
 function update({time,elapsed,used,active,reflected=false}){
  if(time<lastTime)wrongAt=-10;
  lastTime=time;
  const d=elapsed||0;
  bank.visible=Math.abs(camera.position.y-vending.y)<4&&camera.position.distanceToSquared(bank.position)<600;
  // Inventory acquisition occurs while the can is still in the player's hand.
  pickup.visible=d>.53&&d<3.8;
  if(!bank.visible&&!pickup.visible)return;
  if(!can){
   const url=portrait?.();
   can=createSodaCan(()=>url);pickup.add(can);
   // A vending display uses a fixed sample, independent of the can falling
   // into the chute. Share its print, including the asynchronously loaded face.
   const sample=can.clone();
   sample.scale.setScalar(1.29);
   sample.position.set(0,vending.aim+.10,-.044);
   bank.add(sample);
   if(url){
    const img=new Image();
    img.onload=()=>{
     if(disposed)return;
     reflection.material.map=texture(512,512,c=>{c.translate(512,0);c.scale(-1,1);c.drawImage(img,0,0,512,512);});
     reflection.material.needsUpdate=true;
    };
    img.src=url;
   }
  }
  const lit=active&&!used&&d<.23;
  highlight.material.opacity=lit?.33+.14*Math.sin(time*3.2):.04;
  blue.material.color.setScalar(lit?1:.18);
  blue.position.z=.022-.005*smooth(0,.13,d)*(1-smooth(.13,.26,d));
  error.visible=d===0&&time-wrongAt<.64;
  error.material.opacity=2.8*(1-smooth(.16,.64,time-wrongAt));
  lcd.material.color.setScalar(error.visible?1:used?.1:.53);
  flap.rotation.x=1.46*smooth(.35,.56,d)*(1-smooth(1.14,1.48,d));
  const tap=d>0?d:time-wrongAt;
  const withdraw=1-smooth(0,.13,tap)+smooth(.13,.41,tap);
  press.place(tap>0&&tap<.41,(d>0?0:error.position.x)+.043+.27*withdraw,
   (d>0?vending.aim:error.position.y)-.63*withdraw,.193+.52*withdraw,1-.67*withdraw);
  if(reflected&&reflectedAt===null)reflectedAt=time;
  if(!reflected)reflectedAt=null;
  const show=reflected?smooth(0,.49,time-reflectedAt):0;
  reflection.visible=show>0&&!!reflection.material.map;
  reflection.material.opacity=.64*show;
  reflection.position.y=1.303-.056*(1-show)+.006*Math.sin(time*2.3);
  pane.material.opacity=.47+show*.47;
  bank.updateMatrixWorld(true);
  if(!pickup.visible)return;
  const fall=Math.min(1,(d-.53)/.15),lift=smooth(1.01,1.81,d),lower=smooth(3.37,3.8,d);
  const hop=Math.abs(Math.sin((d-.68)*25))*.021*(1-smooth(.68,.93,d));
  const depth=Math.max(.222,.128/camera.aspect)/Math.tan(camera.fov*Math.PI/360)*.65;
  from.set(.031*(1-fall),.296+.089*(1-fall*fall)+(d>.68?hop:0),-.009+.21*smooth(.98,1.28,d)).applyQuaternion(bank.quaternion).add(bank.position);
  to.set(.001+.002*Math.sin(time*3),-.004-.28*lower+.002*Math.sin(time*4),-depth-.07*lower)
   .applyQuaternion(camera.quaternion).add(camera.position);
  pickup.position.lerpVectors(from,to,lift);
  pickup.quaternion.copy(bank.quaternion).slerp(camera.quaternion,lift);
  pickup.rotateZ(-half*(1-lift)-.054*lift+.02*lift*Math.sin(time*2));
  const turn=1-smooth(1.28,2.13,d);
  pickup.rotateX(.17*lift);
  pickup.rotateY(-1.51*turn+.07*Math.sin(time*3.1));
  can.rotation.y=-1.11*turn+.33*(1-fall);
  const reach=1-smooth(.83,1.075,d);
  grasp.place(d>.83,.078+.13*reach,-.038+.17*reach,-.049+.36*reach,smooth(.95,1.12,d));
  pickup.updateMatrixWorld(true);
 }
 function dispose(){
  disposed=true;
  grasp.dispose();press.dispose();
  restoreStock();
  if(chute)chute.visible=closed;
  const assets=new Set();
  for(const root of [bank,pickup]){
   root.removeFromParent();
   root.traverse(o=>{if(o.isMesh){assets.add(o.geometry);assets.add(o.material);if(o.material.map)assets.add(o.material.map);}});
  }
  for(const asset of assets)asset.dispose();
 }
 return {update,button,seesBlue,wrong,dispose};
}
