import {
 AdditiveBlending,BoxGeometry,CanvasTexture,CircleGeometry,CylinderGeometry,ExtrudeGeometry,Group,Path,Shape,
 LatheGeometry,MathUtils,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,
 Quaternion,SRGBColorSpace,TorusGeometry,Vector2,Vector3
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

// Meniscus, lower caustic and a pair of pin lights on each cold droplet.
// Bake them into the print once so they rotate with the can in the bag.
function condensation(c,w,h){
 let seed=713;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const bead=document.createElement('canvas');bead.width=bead.height=64;
 const ctx=bead.getContext('2d');
 const g=ctx.createRadialGradient(34,42,0,32,31,24);
 for(const [t,color] of [[0,'#ecfffeaf'],[.48,'#7bb9ef55'],[.8,'#07112945'],[.94,'#0107149e'],[1,'#acdfffaa']])g.addColorStop(t,color);
 disk(ctx,32,33,25,'#0013318c');disk(ctx,32,31,24,g);
 disk(ctx,23,19,5,'#f9ffff');disk(ctx,31,17,2,'#ffffff99');
 for(let i=0;i<1850;i++){
  const x=random()*w,y=random()*h,r=.55+Math.pow(random(),5)*6.2;
  if(x>394&&x<629&&y>113&&y<441&&r>2.6&&random()<.86)continue;
  const height=r*(.94+random()*.27);
  c.drawImage(bead,x-r,y-height,2*r,2*height);
 }
}

// Wrap the graphic around the actual cylinder. The face sits on its +Z meridian.
function sodaPrint(face){
 return texture(1024,640,(c,w,h)=>{
  const bg=c.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,'#03224b');bg.addColorStop(.18,'#005bb5');bg.addColorStop(.72,'#1a85dd');bg.addColorStop(1,'#032e75');
  c.fillStyle=bg;c.fillRect(0,0,w,h);
  for(let i=0;i<3;i++){
   c.fillStyle=['#68d8fa','#f8fcff','#054091'][i];c.beginPath();c.moveTo(0,h);
   for(let x=0;x<=w;x+=4)c.lineTo(x,472+i*28+Math.sin(x*Math.PI/256)*41);
   c.lineTo(w,h);c.fill();
  }
  for(let i=1;i<42;i++){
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
  c.lineWidth=1;c.strokeStyle='#f1f7ffe5';c.strokeRect(737,106,197,293);
  text(c,'동그래 블루소다',836,131,20);
  text(c,'탄산음료   |   250 mL',836,160,15);
  for(let y=182;y<381;y+=10){
   c.fillStyle='#daebf9a1';c.fillRect(749,y,153+(y*59%24),2);
  }
  for(let y=1;y<h;y+=2){
   c.fillStyle='rgba(0,14,45,'+(.037+.024*Math.sin(17.31*y))+')';c.fillRect(0,y,w,1);
  }
  condensation(c,w,h);
 });
}

// The bag has no HDR environment and the corridor is almost dark. Recreate
// the two long strips in the cooler glass from the reflected view vector.
function coating(material){
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 ray=reflect(-geometryViewDir,normal);
   float edge=pow(1.-saturate(dot(normal,geometryViewDir)),2.);
   float strip=dot(ray,vec3(.69,.05,-.72));
   float narrow=exp(-490.*strip*strip), wide=exp(-26.*strip*strip);
   float right=exp(-155.*pow(abs(ray.x+.86*ray.z),2.));
   float line=.52*narrow+.34*wide+.13*right+.18*edge;
   vec3 light=vec3(.75,.89,1.);
   #ifdef USE_MAP
    float shade=saturate(normal.z+.22*normal.y-.23*normal.x);
    outgoingLight=outgoingLight*(.34+.66*shade)+light*(line*.205+.042*edge);
   #else
    float band=.5+.5*sin(ray.y*8.+ray.x*4.);
    float ambient=.045+.22*band+.13*saturate(ray.y)+.12*edge;
    outgoingLight+=diffuseColor.rgb*(ambient+line)*light;
   #endif
   #include <opaque_fragment>`);
 };
 return material;
}

function lid(c,w,h){
 const steel=c.createLinearGradient(45,0,w-10,h);
 for(const [x,col] of [[0,'#727988'],[.31,'#a8b4c0'],[.43,'#f3f5f6'],[.69,'#87929c'],[1,'#53606d']])steel.addColorStop(x,col);
 c.fillStyle=steel;c.fillRect(0,0,w,h);
 c.translate(w/2,h/2);
 for(let i=1;i<252;i++){
  c.strokeStyle=i%3?'#ffffff1c':'#10162427';c.lineWidth=.5;
  c.beginPath();c.arc(0,0,i,.11*i,.11*i+5.3);c.stroke();
 }
 c.lineWidth=4;c.strokeStyle='#273140';c.beginPath();c.arc(0,0,250,0,Math.PI*2);c.stroke();
 c.fillStyle='#050d2066';c.shadowBlur=14;c.shadowColor='#010816';
 c.beginPath();c.roundRect(-79,-170,166,252,72);c.fill();
 c.shadowBlur=0;c.fillStyle='#8b97a7';c.beginPath();c.roundRect(-50,-148,103,80,41);c.fill();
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
 const alu=coating(new MeshStandardMaterial({color:0xbac5d0,metalness:.83,roughness:.32}));
 const rim=coating(new MeshStandardMaterial({color:0xe8edf5,metalness:.88,roughness:.24}));
 const ink=coating(new MeshStandardMaterial({map,emissiveMap:map,emissive:0xb1c2d2,roughness:.32,metalness:.26}));
 const groove=basic({color:0x242d36});
 mesh(can,new CylinderGeometry(.0305,.0305,.115,80,1,true,-Math.PI),ink);
 // Turn the recessed base, double seam and scored lid in millimetres.
 const lathe=(points,mat)=>mesh(can,new LatheGeometry(points.map(([r,y])=>new Vector2(r*.001,y*.001)),80),mat);
 lathe([[0,-62.7],[14,-63.2],[21,-64.2],[23,-65.9],[24,-66.3],[25,-66.2],[25.7,-65.7],[26,-64.2],[27.5,-62.4],[30,-59.8],[30.5,-58.4],[30.5,-57.5]],alu);
 lathe([[30.5,57.5],[30.5,58.5],[30.15,59.5],[27.6,62.8],[26.2,63.5],[26,65.1],[26.9,65.5],[27.2,66.2],[27,66.9],[26.5,67.2],[25.9,67.15],[25.4,66.5],[25,64.6],[24,63.85],[23,63.85],[22.6,64.35],[22.2,64.9],[21.8,65.1]],rim);
 const stamp=texture(512,512,lid);
 const plate=new MeshStandardMaterial({map:stamp,emissiveMap:stamp,emissive:0xb2b4bb,metalness:.65,roughness:.44});
 mesh(can,new CircleGeometry(.02181,80).rotateX(-half),plate,0,.0651,0);
 const seal=new TorusGeometry(.009,.00022,6,48).scale(1,1.12,1).rotateX(-half).translate(0,.06514,.010);
 const recess=new TorusGeometry(.0234,.00034,6,72).rotateX(-half).translate(0,.064,0);
 mesh(can,mergeGeometries([seal,recess]),groove);
 const tab=new Shape();
 tab.moveTo(7,-4);tab.quadraticCurveTo(7,-7,0,-7);tab.quadraticCurveTo(-7,-7,-7,-4);
 tab.lineTo(-8,10);tab.bezierCurveTo(-8,18,8,18,8,10);tab.lineTo(7,-4);
 for(const [y,rx,ry] of [[9.6,5.45,4.1],[.4,3.5,2.35]]){
  const hole=new Path();hole.absellipse(0,y,rx,ry,0,Math.PI*2);tab.holes.push(hole);
 }
 const metal=new ExtrudeGeometry(tab,{depth:.6,bevelThickness:.22,bevelSize:.32,bevelSegments:2,curveSegments:12});
 metal.scale(.001,.001,.001).rotateX(-half+.021).translate(0,.06565,0);
 const pin=new CylinderGeometry(.00215,.00295,.00165,24).translate(0,.06587,0);
 mesh(can,mergeGeometries([metal,pin.toNonIndexed()]),rim);
 return can;
}

// The shadow follows the thumb on the moving can only, never its shelf twin.
function gripShade(c){
 c.translate(156,141);c.scale(77,48);c.rotate(-.14);
 const g=c.createRadialGradient(0,0,.31,0,0,1);
 g.addColorStop(0,'#000b1bac');g.addColorStop(.58,'#02070e82');g.addColorStop(1,'#06102200');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);
}

const pressDelay=.7;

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

export function createVending({scene,camera,model,portrait,click}){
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
 const shadow=mesh(pickup,new CylinderGeometry(.03056,.03056,.06,40,1,true,-.76,2.45),
  basic({map:texture(256,256,gripShade),transparent:true,depthWrite:false}));
 const grasp=createHand(pickup,'right',0x93acf0),press=createHand(bank,'right',0x92abe5);
 let lastTime=0,wrongAt=-10,reflectedAt=null,disposed=false;
 // Decode the can print alongside the collection thumbnails, before the chase.
 const url=portrait?.(),can=createSodaCan(()=>url);
 pickup.add(can);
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
 function prepare(draw){
  const visible=bank.visible;
  bank.visible=true;reflection.visible=!!reflection.material.map;
  try{draw();}finally{bank.visible=visible;reflection.visible=false;}
 }
 let selectedX=0,selectedY=0;
 const from=new Vector3(),to=new Vector3(),ray=new Vector3(),viewRotation=new Quaternion();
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
 function update({time,elapsed=0,used,active,reflected=false}){
  if(time<lastTime||elapsed>0||!active)wrongAt=-10;
  if(lastTime<wrongAt+.44&&time>=wrongAt+.44)click?.();
  lastTime=time;
  const d=Math.max(0,elapsed-pressDelay);
  bank.visible=Math.abs(camera.position.y-vending.y)<4&&camera.position.distanceToSquared(bank.position)<600;
  // Hide the can under the reaching hand until the new grip is below frame.
  const inChute=d>.53&&d<1.035;
  pickup.visible=inChute||d>=1.31&&d<3.6;
  if(!bank.visible&&!pickup.visible)return;
  const tap=elapsed>0?elapsed:time-wrongAt;
  const lit=active&&!used&&elapsed<.57;
  highlight.material.opacity=lit?.33+.14*Math.sin(time*3.2):.04;
  blue.material.color.setScalar(lit?1:.18);
  blue.position.z=.022-.005*smooth(.41,.5,elapsed)*(1-smooth(.57,.66,elapsed));
  error.visible=elapsed===0&&tap>.44&&tap<1.08;
  error.material.opacity=2.8*(1-smooth(.6,1.08,tap));
  lcd.material.color.setScalar(error.visible?1:used?.1:.53);
  flap.rotation.x=1.46*smooth(.35,.56,d)*(1-smooth(1.14,1.48,d));
  if(d<.45){
   const reach=smooth(0,.47,tap)*(1-smooth(.56,1.04,tap));
   press.place(camera,'point',reach,.5,elapsed>0?0:error.position.x,
    elapsed>0?vending.aim:error.position.y,blue.position.z+.05*(1-reach),.284,-.06-.10*reach);
  }else{
   const reach=smooth(.47,1.02,d)*(1-smooth(1.04,1.32,d));
   press.place(camera,'point',reach,0,-.127,.466,.041,.409,-.1);
  }
  if(reflected&&reflectedAt===null)reflectedAt=time;
  if(!reflected)reflectedAt=null;
  const show=reflected?smooth(0,.49,time-reflectedAt):0;
  reflection.visible=show>0&&!!reflection.material.map;
  reflection.material.opacity=.64*show;
  reflection.position.y=1.303-.056*(1-show)+.006*Math.sin(time*2.3);
  pane.material.opacity=.47+show*.47;
  bank.updateMatrixWorld(true);
  if(!pickup.visible)return;
  shadow.visible=!inChute;
  if(inChute){
   grasp.hide();
   const fall=Math.min(1,(d-.53)/.15);
   const hop=Math.abs(Math.sin((d-.68)*25))*.021*(1-smooth(.68,.93,d));
   const rollOut=.041*smooth(.66,.94,d);
   pickup.position.set(.031*(1-fall),.296+.089*(1-fall*fall)+(d>.68?hop:0),-.009+rollOut)
    .applyQuaternion(bank.quaternion).add(bank.position);
   pickup.quaternion.copy(bank.quaternion);
   pickup.rotateZ(-half);
   can.rotation.y=-2.62+.33*(1-fall);
  }else{
   // The can, thumb and sleeve travel together with a fixed contact point.
   const away=1-smooth(1.31,1.98,d)+smooth(3.22,3.6,d);
   const depth=Math.max(.255,.143/camera.aspect)/Math.tan(camera.fov*Math.PI/360)*.65;
   const travel=Math.max(.31,.19/camera.aspect);
   const roll=-.054-.35*away;
   pickup.position.set(.001+.09*away,-.004-travel*away,-depth-.07*away)
    .applyQuaternion(camera.quaternion).add(camera.position);
   pickup.quaternion.copy(camera.quaternion);
   pickup.rotateZ(roll);
   pickup.rotateX(.17);
   can.rotation.y=0;
   shadow.position.y=.035;
   shadow.rotation.y=-.47;
   grasp.place(camera,'can',1,1,.003,.035,-.004,.268,roll+.04);
  }
  pickup.updateMatrixWorld(true);
 }
 // Keep the shoulders close to the machine through both reaches, then
 // stand up once. The player's collision body stays at the original spot.
 function lean(t){
  const press=smooth(0,.47,t)*(1-smooth(1.54,1.86,t));
  if(press){
   to.set(0,1.42,.59).applyQuaternion(bank.quaternion).add(bank.position);
   camera.position.lerp(to,press);
   viewRotation.copy(camera.quaternion);
   camera.lookAt(vending.x,vending.y+vending.aim,vending.z);
   camera.quaternion.slerp(viewRotation,1-press);
  }
  t-=pressDelay;
  const weight=smooth(.16,.82,t)*(1-smooth(1.17,1.78,t));
  if(!weight)return;
  to.set(0,.765,.52).applyQuaternion(bank.quaternion).add(bank.position);
  camera.position.lerp(to,weight);
  viewRotation.copy(camera.quaternion);
  camera.lookAt(vending.x,vending.y+.33,vending.z);
  camera.quaternion.slerp(viewRotation,1-weight);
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
 return {update,prepare,lean,button,seesBlue,wrong,dispose};
}
