import {BoxGeometry,CanvasTexture,CatmullRomCurve3,Color,CubeCamera,CylinderGeometry,Data3DTexture,Float32BufferAttribute,
 LinearFilter,LinearMipmapLinearFilter,MathUtils,Mesh,MeshBasicMaterial,RedFormat,Scene,WebGLCubeRenderTarget,
 PlaneGeometry,SRGBColorSpace,TorusGeometry,TubeGeometry,Vector3} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createSeoulBus} from './seoul-bus.mjs';
import {createTraffic} from './traffic.mjs';
import {createTrafficSignals} from './traffic-signals.mjs';
import {textureContext} from './ios-compat.js';

const ease=MathUtils.smoothstep,halfPi=Math.PI/2;

// The public route model normally only passes a street-level camera. Dress
// the inside of a separate 160 for the close-up, without touching day traffic.
function saloon(body){
 const trim=[],signs=[],steel=0xc3c9c8,black=0x171d21,rail=0xe0e1db;
 const material=body.getObjectByName('160 · 차체').material;
 const glass=body.getObjectByName('160 · 창유리').material;
 glass.opacity=.33;
 function add(g,color,x,y,z){
  const colors=new Float32Array(g.attributes.position.count*3),c=new Color(color);
  for(let i=0;i<colors.length;i+=3)c.toArray(colors,i);
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  trim.push(g.translate(x,y,z));
 }
 function box(color,x,y,z,w,h,d,r=0,rx=0,rz=0){
  const g=r?new RoundedBoxGeometry(w,h,d,r>.029?2:1,r):new BoxGeometry(w,h,d).toNonIndexed();
  if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);
  add(g,color,x,y,z);
 }
 function rod(color,x,y,z,r,l,axis='y'){
  const g=new CylinderGeometry(r,r,l,r>=.019?20:r>.008?12:8).toNonIndexed();
  if(axis==='x')g.rotateZ(halfPi);
  if(axis==='z')g.rotateX(halfPi);
  add(g,color,x,y,z);
 }
 function tube(color,x,y,z,r,path){
  const curve=new CatmullRomCurve3(path.map(p=>new Vector3(...p)));
  const nearGrip=color===0x687e98&&x< -1.8&&x> -3;
  add(new TubeGeometry(curve,nearGrip?24:18,r,nearGrip?16:12).toNonIndexed(),color,x,y,z);
 }
 const sheet=document.createElement('canvas');
 sheet.width=sheet.height=1536;
 const ctx=textureContext(sheet);
 ctx.scale(sheet.width/1024,sheet.height/1024);
 function ink(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
 function type(text,color,x,y,size,w){
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
  ctx.font='bold '+size+'px "Malgun Gothic",sans-serif';ctx.fillText(text,x,y,w);
 }
 function sign(u,v,w,h,x,y,z,width,height,yaw=-halfPi,lean=0){
  const g=new PlaneGeometry(width,height),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(u+2+(w-4)*uv.getX(i))/1024,1-(v+2+(h-4)*(1-uv.getY(i)))/1024);
  signs.push(g.rotateY(yaw).rotateZ(lean).translate(x,y,z));
 }
 ink('#0d1519',0,0,1024,1024);
 // A matrix of individual emitters behind smoked acrylic, sampled once.
 const led=document.createElement('canvas');
 led.width=160;led.height=27;
 const grid=led.getContext('2d');
 grid.textBaseline='middle';grid.fillStyle='#fff';
 grid.font='bold 13px "Malgun Gothic",sans-serif';grid.fillText('이번 정류장',3,14,49);
 grid.font='bold 20px "Malgun Gothic",sans-serif';grid.fillText('동양미래대',59,14,97);
 const pixels=grid.getImageData(0,0,160,27).data;
 for(let i=0;i<160*27;i++){
  const u=i%160,v=Math.floor(i/160),x=6.4*u,y=6.4*v;
  const power=Math.min(1,pixels[i*4+3]/177);
  ink('#1e292a',x+1,y+1,4.4,4.4);
  if(!power)continue;
  ctx.globalAlpha=power;
  ink(u<55?'#458544':'#a05a19',x,y,6.35,6.35);
  ink(u<55?'#b5ff96':'#ffd17d',x+.55,y+.55,5.3,5.3);
  ctx.globalAlpha=1;
 }
 ink('#134f52',0,186,644,135);type('↓  내리는 문    Exit','#b4e0cc',322,252,74,562);
 ink('#eb2d2c',663,186,361,135);type('STOP','#441b1b',843,254,87,310);
 ink('#1c516d',0,337,642,175);type('160','#cbd8d5',120,427,129,195);
 type('도봉산역  ⇄  온수동','#b1c7ce',431,408,44,336);type('서울 간선버스','#9caeb5',430,463,28,245);
 ink('#196369',660,337,364,175);type('하차 태그','#c6e2de',842,400,57,284);
 type('Tap your card','#8ebfc0',842,461,31,300);
 // All in-cabin labels share the LED display atlas.
 ink('#bac7c7',0,521,408,221);ink('#1d5b95',0,521,408,52);
 type('버스 이용 안내','#d7eafa',204,549,27,310);
 for(const [i,label] of ['이동 시 손잡이를 꼭 잡아 주세요','하차 전 교통카드를 태그해 주세요','내리실 때 발밑을 조심하세요'].entries()){
  const y=603+i*49;
  ink('#1e6295',21,y-13,24,24);type(i+1,'#eaf4f2',33,y,17,20);
  type(label,'#1e3744',225,y,21,320);
 }
 ink('#b8c7c6',416,521,325,220);
 type('교통약자 배려석','#25415c',578,560,32,268);
 for(let i=0;i<3;i++){
  const x=487+92*i;
  ctx.fillStyle=['#df8c44','#4384a0','#b4586d'][i];
  ctx.beginPath();ctx.arc(x,646,39,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#e5eded';ctx.beginPath();ctx.arc(x,629,7,0,Math.PI*2);ctx.fill();
  ink('#e5eded',x-7,638,14,20);ink('#e5eded',x-3,651,18,8);ink('#e5eded',x+9,655,7,15);
 }
 type('먼저 양보해 주세요','#386186',578,711,21,270);
 ink('#1a282d',758,521,266,105);
 ctx.strokeStyle='#ffce56';ctx.lineWidth=5;
 for(const r of [18,33,48]){
  ctx.beginPath();ctx.arc(870,574,r,-.83,.83);ctx.stroke();
 }
 ctx.strokeRect(839,551,31,49);
 ink('#dec582',758,633,266,104);type('발 빠짐 주의','#35271f',891,685,37,213);
 ink('#adbfc7',0,758,1024,243);ink('#1a5591',0,758,140,243);
 type('160','#e2ebec',70,864,63,124);type('간선','#dcedfc',70,918,27,128);
 ink('#285889',182,887,779,8);
 for(const [i,n] of ['도봉산역','종로','여의도','영등포역','구로역','동양미래대','개봉역','오류동','온수동'].entries()){
  const x=187+i*96;
  type(n,'#1b3651',x,832,22,88);
  ctx.fillStyle=i===5?'#c74d22':'#285889';ctx.beginPath();ctx.arc(x,891,15,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#d8e9e8';ctx.beginPath();ctx.arc(x,891,8,0,Math.PI*2);ctx.fill();
  if(i===5)type('현 위치','#ab401a',x,945,19,100);
 }
 box(black,-.54,2.433,0,.12,.264,1.077,.022);
 box(0x2e373b,-.601,2.433,0,.01,.212,1.029,.004);
 for(const s of [-1,1])for(const t of [-1,1])rod(steel,-.601,2.433+s*.09,.521*t,.005,.006,'x');
 sign(0,0,1024,176,-.608,2.433,0,1.004,.176);
 box(0x293439,-.202,2.498,.714,.781,.138,.048,.015);
 sign(0,186,644,135,-.202,2.498,.688,.749,.121,Math.PI);
 sign(0,337,642,175,3.776,1.923,-.521,.951,.258);
 sign(0,521,408,221,3.776,1.549,-.519,.632,.342);
 box(0x879397,3.77,2.282,-.52,.04,.053,1.36);
 for(const z of [-1.15,.113])box(0x879397,3.765,1.462,z,.04,1.708,.034);
 // Driver shield, door-side guard, fare reader facing the front stairs.
 box(black,4.083,1.107,.174,.67,1.075,.053,.024);
 box(steel,4.083,1.656,.174,.68,.031,.051);
 rod(steel,4.41,1.92,.174,.018,.58);
 box(0x26353b,4.31,1.716,.322,.29,.383,.162,.049);
 box(0xd49c34,4.31,1.673,.4,.242,.205,.019,.009);
 sign(660,337,364,175,4.31,1.815,.405,.218,.084,0);
 sign(758,521,266,105,4.31,1.681,.412,.13,.089,0);
 box(black,3.596,2.294,.158,.116,.247,.462,.05,.12);
 box(0x64767a,3.537,2.294,.158,.01,.205,.422,.005,.12);
 rod(black,3.633,2.494,.158,.021,.25);
 // Rear validator housing, status window and stainless mounting bracket.
 box(black,-1.022,1.635,.559,.147,.293,.233,.039);
 box(0x164752,-1.098,1.636,.559,.016,.251,.195,.008);
 box(0xf5a629,-1.108,1.581,.559,.013,.116,.155,.006);
 box(0x363534,-1.116,1.582,.559,.006,.063,.097,.003);
 sign(758,521,266,105,-1.1195,1.582,.559,.096,.061);
 sign(660,337,364,175,-1.109,1.698,.559,.175,.084);
 for(const z of [.532,.55,.568])rod(0x75c697,-1.108,1.755,z,.004,.018,'x');
 box(0xf6af32,-.201,.579,1.02,1.335,.006,.044);
 for(let i=0;i<6;i++)box(black,-.201,.58,.986-.022*i,1.33,.007,.009);
 box(0x1f282c,-.202,2.316,1.138,1.445,.127,.148,.015);
 sign(758,633,266,104,-.202,2.32,1.062,.274,.102,Math.PI);
 // Sliding leaves carry their own glazing gaskets and printed safety film.
 const sliding=body.children.filter(o=>o.position.x<1&&o.children.some(m=>m.name==='출입문'));
 for(const leaf of sliding){
  const side=Math.sign(leaf.position.x+.202),start=trim.length;
  for(const d of [-1,1]){
   box(black,d*.272,1.003,-.02,.022,1.802,.024,.009);
   box(0x32383a,d*.283,1.003,-.034,.014,1.811,.014,.006);
   box(black,d*.327,1.003,-.04,.014,2,.018,.006);
   box(black,0,1.003+d*.893,-.02,.543,.027,.023,.01);
   for(const y of [.086,1.916])rod(steel,d*.292,y,-.04,.006,.006,'z');
  }
  for(const y of [.456,1.644]){
   box(0x404748,side*.205,y,-.048,.188,.05,.04,.015);
   rod(black,side*.13,y,-.047,.029,.045);
   rod(steel,side*.254,y,-.07,.007,.006,'z');
  }
  leaf.add(new Mesh(mergeGeometries(trim.splice(start)),material));
  const film=document.createElement('canvas');
  film.width=768;film.height=240;
  const print=film.getContext('2d');
  print.fillStyle='#43746c';print.fillRect(0,0,768,240);
  print.strokeStyle='#a2c3b8';print.lineWidth=4;print.strokeRect(11,11,746,218);
  print.textAlign='center';print.fillStyle='#d5e2dc';print.font='bold 86px "Malgun Gothic",sans-serif';
  print.fillText('문에 기대지 마세요',384+side*69,137,541);
  print.font='bold 38px Arial';print.fillText('Do not lean on door',384+side*69,191);
  print.translate(384-side*289,120);print.scale(-side,1);
  print.lineWidth=16;print.strokeStyle='#d5e2dc';
  print.beginPath();print.moveTo(-56,0);print.lineTo(48,0);print.moveTo(1,-51);print.lineTo(52,0);print.lineTo(1,51);print.stroke();
  const label=new CanvasTexture(film);label.colorSpace=SRGBColorSpace;label.anisotropy=4;
  const sticker=new Mesh(new PlaneGeometry(.48,.154),new MeshBasicMaterial({map:label,color:0x929fa7}));
  sticker.rotation.y=Math.PI;sticker.position.set(0,1.714,-.01);
  const outward=sticker.clone();
  outward.rotation.y=0;outward.position.z=.021;
  leaf.add(sticker);
  sliding.find(other=>other!==leaf).add(outward);
 }
 // 24-seat low floor layout. The wheel platforms flank the narrow rear
 // steps. Keep the whole middle doorway and its opposite wheelchair bay open.
 const blue=0x24458d,orange=0xff9326,rose=0xb82252,rim=0xf0b634;
 const steps=[[-1.08,.725],[-2.76,.865],[-3.59,1.021]];
 for(const [front,top] of steps){
  box(0x344253,(-5.14+front)/2,(top+.575)/2,0,front+5.14,top-.575,.54,.006);
  box(rim,front-.027,top+.002,0,.043,.004,.524);
 }
 box(0x2d3841,-4.838,.966,0,1.024,.775,2.229,.035);
 box(0x344253,-4.02,.845,0,.71,.543,2.164,.014);
 for(const d of [-.89,-.13]){
  box(rim,d,.58,-.55,.095,.005,.948);
 }
 for(const z of [-1.013,-.08])box(rim,-.51,.58,z,.793,.005,.022);
 // Bend the padding and its shell together. RoundedBoxGeometry has no
 // intermediate vertices on flat panels, so sample a rounded grid instead.
 function seatBack(x,y,z,color,pad){
  const g=new BoxGeometry(pad ? .122 : .091,pad ? .529 : .552,pad ? .443 : .46,4,8,8).toNonIndexed();
  const a=g.attributes.position,n=g.attributes.normal;
  const inset=pad ? new Vector3(.012,.203,.16) : new Vector3(.014,.214,.177);
  const p=new Vector3(),delta=new Vector3(),normal=new Vector3();
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i);
   delta.copy(p);
   for(const k of ['x','y','z'])delta[k]-=MathUtils.clamp(p[k],-inset[k],inset[k]);
   normal.copy(delta).normalize();
   p.sub(delta).addScaledVector(normal,pad ? .049 : .032);
   const {x:r,y:h,z:d}=p,q=(h+.276)/.552;
   const width=.965-.043*Math.cos(h*14),arch=.033*(1-4*(q-.5)**2);
   const slope=-.15-.478*(q-.5);
   normal.set(normal.x,normal.y-slope*normal.x,normal.z-1.54*d*normal.x).normalize();
   a.setXYZ(i,r+d*d*.77-.083*q+arch,h-d*d*.31*q,d*width);
   n.setXYZ(i,normal.x,normal.y,normal.z);
  }
  add(g,color,x,y,z);
 }
 function seat(x,z,base,fabric=blue,folded=false){
  const y=base+.38,head=0x687e98,shell=0x354d5d;
  const first=trim.length;
  seatBack(x-.161,y+.311,z,shell,false);
  seatBack(x-.097,y+.313,z,fabric,true);
  if(folded){
   box(shell,x+.02,y+.183,z,.079,.451,.453,.036);
   box(fabric,x-.036,y+.183,z,.085,.407,.446,.041);
   rod(black,x,y,z,.044,.492,'z');
  }else{
   box(shell,x,y-.038,z,.453,.079,.453,.037);
   box(fabric,x+.014,y+.016,z,.452,.086,.446,.042);
  }
  tube(head,x-.221,y+.552,z,.021,[[0,0,-.14],[-.006,.05,-.139],[-.012,.085,-.111],[-.018,.098,-.064],[-.022,.102,0],[-.018,.098,.064],[-.012,.085,.111],[-.006,.05,.139],[0,0,.14]]);
  for(const k of [-1,1]){
   rod(shell,x-.224,y+.565,z+.14*k,.027,.027);
   rod(black,x-.24,y+.493,z+.136*k,.011,.015,'x');
   rod(steel,x-.248,y+.493,z+.136*k,.006,.003,'x');
   box(black,x-.25,y+.493,z+.136*k,.002,.002,.009);
  }
  box(shell,x-.206,y+.28,z,.042,.276,.322,.02,0,.134);
  box(0x253238,x-.221,y+.278,z,.023,.261,.304,.011,0,.134);
  box(0x587185,x-.244,y+.407,z,.031,.024,.324,.012,0,.134);
  if(fabric!==blue)sign(416,521,325,220,x-.236,y+.266,z,.228,.151,-halfPi,.134);
  box(0x2b353a,x-.083,base+.174,z,.104,.35,.159,.019);
  box(0x1d2328,x-.083,base+.02,z,.229,.04,.314,.01);
  if(fabric!==blue)for(const s of [-1,1])box(0x39414b,x-.042,y+.176,z+.229*s,.308,.042,.045,.02);
  for(let i=first;i<trim.length;i++)trim[i].translate(0,0,-z).scale(1,1,.885).translate(0,0,z);
 }
 for(const s of [-1,1]){
  const z=s*.529;
  box(black,-.54,2.588,.395*s,.073,.078,.069,.009);
  box(steel,0,2.571,.754*s,10.57,.079,.159,.029);
  box(0xb7bcb9,0,2.525,.971*s,10.57,.147,.386,.047);
  box(0x92989a,0,2.524,.767*s,10.57,.135,.11,.024,-s*.52);
  for(let i=0;i<6;i++){
   const x=-4.19+1.627*i;
   box(0x6b7170,x,2.604,.357*s,.542,.051,.199,.024);
   box(0x384249,x,2.59,.357*s,.511,.027,.16,.013);
   for(const end of [-1,1]){
    rod(black,x+end*.252,2.581,.357*s,.006,.006);
    box(0x829091,x+end*.268,2.605,.357*s,.014,.04,.131,.005);
   }
   box(0x8b9191,x-.739,2.601,.37*s,.018,.032,.74,.006);
   box(0x666c6e,x-.739,2.516,.905*s,.005,.132,.35,.001);
   box(0x8a9091,x,2.446,.952*s,.31,.026,.16,.012);
   for(const u of [-.072,.072]){
    for(const d of [-1,1])rod(black,x+u*1.84,2.432,s*.952+.056*d,.005,.005);
    rod(steel,x+u,2.432,.952*s,.058,.022);
    rod(0x363b3d,x+u,2.42,.952*s,.045,.017);
    rod(steel,x+u,2.41,.952*s,.013,.015);
    for(const a of [-.018,0,.018])box(0x868c8b,x+u+a,2.411,.952*s,.006,.009,.068);
   }
  }
  // Wheel housings, scuff boards and sliding window runners.
  box(0x344253,-2.695,.846,s*.67,3.231,.546,.851,.023);
  box(rim,-1.104,1.118,s*.67,.041,.008,.837);
  box(0x344253,3.124,.846,s*.847,1.336,.546,.618,.042);
  box(rim,2.494,1.117,s*.847,.037,.008,.571);
  box(0x516578,1.456,.654,s*.859,1.947,.157,.503,.035);
  for(const [a,b] of s===1?[[-5.2,-.884],[.49,3.72]]:[[-5.2,3.7]]){
   const x=(a+b)/2;
   box(0xb3bab8,x,.93,s*1.085,b-a,.697,.028);
   box(0x353f42,x,1.279,s*1.121,b-a,.055,.161,.015);
   box(steel,x,1.306,s*1.104,b-a,.012,.069);
   box(0x353c40,x,.614,s*1.044,b-a,.072,.056);
   box(0x909c9f,x,2.495,s*1.16,b-a,.242,.098);
   box(0x939ea0,x,2.354,s*1.162,b-a,.027,.082);
  }
  for(const x of [-3.49,-1.911,-.886,.482,2.103,3.704]){
   for(const d of [-1,1]){
    box(black,x+.052*d,1.848,s*1.176,.026,1.076,.046,.008);
    box(0x565d5c,x+.043*d,1.848,s*1.147,.009,1.076,.017,.004);
    rod(steel,x,1.848+d*.489,s*1.123,.007,.006,'z');
   }
   box(0xaeb6ba,x,1.848,s*1.161,.084,1.076,.074,.013);
   box(0x323b41,x-.024,1.848,s*1.16,.013,1.076,.024);
   rod(0x303237,x,1.704,s*1.128,.046,.026,'z');
   rod(0xf22928,x,1.704,s*1.11,.036,.017,'z');
   sign(663,186,361,135,x,1.704,s*1.1,.056,.023,s>0?Math.PI:0);
  }
  box(0x717b7e,-1.95,2.515,s*.704,1.132,.149,.022);
  sign(0,758,1024,243,-1.8,2.515,s*.691,.807,.132,s>0?Math.PI:0);
  sign(416,521,325,220,-2.35,2.515,s*.691,.278,.132,s>0?Math.PI:0);
  // Four on the back bench, three paired rows either side of the well.
  for(const z of [.22,.658])seat(-4.08,z*s,1.121);
  for(const x of [-3.343,-2.508,-1.654])for(const z of [.459,.884])seat(x,z*s,1.12);
  seat(3.074,.834*s,1.12);
  if(s<0){
   seat(-.595,-.875,.575,orange,true);seat(.113,-.875,.575,orange);
   box(0x263642,-.957,1.431,-.798,.115,.309,.49,.056);
   for(const y of [1.31,1.55])rod(rail,-.966,y,-.815,.018,.658,'z');
  }
  for(const x of [.955,1.812])seat(x,.865*s,.732,s>0?orange:rose);
  // Blue dividers and bent rails mark the high-to-low floor transitions.
  box(0x283c52,-1.126,1.371,.678*s,.045,.496,.756,.018);
  tube(rail,-1.113,1.119,.674*s,.017,[[0,0,-.404],[0,.498,-.404],[0,.547,-.36],[0,.547,.36],[0,.498,.404],[0,0,.404]]);
  rod(rail,2.426,1.47,.824*s,.018,.597,'z');
  rod(rail,2.426,1.106,1.042*s,.018,.735);
  rod(rail,.551,1.451,.835*s,.018,.618,'z');
  rod(rail,.551,1.354,1.133*s,.021,.209);
  rod(rail,.42,2.352,z,.021,6.36,'x');
  for(const x of [-2.76,-1.022,.551,2.426,3.592]){
   tube(rail,x,2.352,z,.021,[[0,0,0],[0,.085,0],[0,.163,s*.045],[0,.201,s*.137],[0,.206,s*.189]]);
   rod(black,x,2.352,z,.032,.059);
  }
  for(const x of [-1.022,.551,2.426,3.592]){
   rod(rail,x,1.461,z,.021,1.786);
   for(const y of [.61,2.352]){
    rod(steel,x,y,z,.031,.062);
    rod(black,x,y-.032,z,.028,.005);
    rod(black,x,y+.032,z,.028,.005);
   }
   rod(steel,x,2.352,z,.029,.104,'x');
   rod(black,x,.585,z,.063,.019);
   if(x!==.551)continue;
   box(black,x,1.66,z,.081,.153,.082,.027);
   box(0x354145,x-.04,1.658,z,.012,.124,.069,.005);
   rod(0x100909,x-.05,1.642,z,.033,.011,'x');
   rod(0xe2341b,x-.058,1.642,z,.028,.014,'x');
   sign(663,186,361,135,x-.066,1.642,z,.045,.017);
   for(const y of [1.575,1.746])rod(0x6e7677,x,y,z,.026,.021);
  }
  // No low-hanging straps across the sliding door or the rear step well.
  const hooks=s>0?[-.747,.932,1.357,1.788,2.141,2.772]:[-.747,-.29,.145,.932,1.357,1.788,2.141,2.772];
  for(const [i,x] of hooks.entries()){
   rod(black,x,2.352,z,.032,.049,'x');
   box(0xc1c3b9,x,2.257,z,.036,.175,.015,.004);
   box(0x929a9a,x,2.192,z,.043,.053,.034,.008);
   rod(steel,x,2.2,z,.005,.037,'z');
   const loop=new TorusGeometry(.071,.014,12,32).scale(.819,1.06,1),p=loop.attributes.position;
   for(let j=0;j<p.count;j++){
    const h=p.getY(j),t=Math.max(0,-h-.048);
    p.setXY(j,p.getX(j)*(1-3*h),h+14*t*t);
   }
   loop.computeVertexNormals();
   add(loop.toNonIndexed(),[0x318659,0xf4ba26,0x335ba4,0xca3435][(i+(s>0?2:0))%4],x,2.1,z);
  }
 }
 const map=new CanvasTexture(sheet);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const labels=new Mesh(mergeGeometries(signs),new MeshBasicMaterial({map}));
 const fittings=new Mesh(mergeGeometries(trim),material);
 body.add(labels,fittings);
 const volume=cabinVolume(fittings.geometry);
 const reflection=new WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:LinearMipmapLinearFilter});
 // Local strip-light falloff, road lights sweeping across the seats, and
 // straps swinging on their own pivots. No extra lights in the campus pass.
 const ride={value:new Vector3()};
 material.onBeforeCompile=shader=>{
  shader.uniforms.busRide=ride;
  shader.uniforms.busSolid={value:volume};
  shader.uniforms.cabinImage={value:reflection.texture};
  const vars='uniform vec3 busRide; varying vec3 busP,busN,busEye;\n';
  shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   busP=position;busN=normal;
   busEye=(vec4(cameraPosition-modelMatrix[3].xyz,0.)*modelMatrix).xyz;
   if(position.x>-.86 && position.y>1.99 && position.y<2.34 && abs(abs(position.z)-.529)<.023){
    transformed.x+=(2.352-position.y)*(busRide.y+.018*sin(busRide.z+position.x*.53));
   }`);
  shader.fragmentShader=vars+`
   uniform highp sampler3D busSolid;
   uniform samplerCube cabinImage;
   float imprint(vec3 pos,float level){
    return textureLod(busSolid,(pos+vec3(6.,-.25,1.5))/vec3(12.,2.5,3.),level).r;
   }
   float stipple(vec3 p){
    p=fract(p*vec3(.1031,.103,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.x+p.y)*p.z);
   }
  `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float across=abs(busP.z);
   vec3 n=normalize(busN),eye=normalize(busEye-busP);
   vec3 refl=reflect(-eye,n);
   float dx=max(abs(mod(busP.x+5.0035,1.627)-.8135)-.24,0.);
   float offset=across-.357;
   float lamp=1./(1.+6.*dx*dx+9.*offset*offset+2.6*pow(abs(2.61-busP.y),2.));
   float high=smoothstep(.55,2.35,busP.y);
   float sweep=pow(max(0.,cos((busP.x+busRide.x)*.44+busP.y*.65)),8.);
   float area=.029+.12*high+.12*max(n.y,0.)+.51*lamp;
   float grain=stipple(floor(busP*850.))-.5;
   float face=abs(dot(n,eye)),edge=pow(max(0.,1.-face),3.);
   float gloss=pow(max(0.,1.-abs(refl.z*.78-refl.x*.43-.1)),12.);
   float shine=.018*edge+.014*gloss;
   vec3 key=normalize(vec3(-.46,1.,sign(busP.z)*(.357-across)*3.8));
   float bevel=max(0.,dot(n,key));
   // Sample contact shade in the fixed cabin frame, independent of bus motion.
   float nearShade=imprint(busP+.055*n,1.15);
   float softShade=imprint(busP+.108*n,2.1);
   float shadow=imprint(busP+.07*n+.145*key,2.);
   float occlusion=1.-min(.67,.75*nearShade+.9*softShade+.58*shadow);
   float pole=min(min(abs(busP.x+1.022),abs(busP.x-.551)),min(abs(busP.x-2.426),abs(busP.x-3.592)));
   // Granulated vinyl catches the two light strips along the worn aisle.
   if((busP.y<.59 || (busP.x< -1.05 && busP.y<1.03 && across<.27)) && n.y>.8){
    vec2 cell=fract(busP.xz*35.)-.5;
    float tread=1.-smoothstep(.18,.34,length(cell));
    vec3 seed=fract(floor(busP.xzx*427.)*vec3(.1031,.1030,.0973));
    seed+=dot(seed,seed.yzx+33.33);
    float stone=fract((seed.x+seed.y)*seed.z);
    area+=.18*exp(-pow(across*2.75,2.));
    area*=1.-.25*tread*clamp(1.-fwidth(busP.x)*32.,0.,1.);
    float offsetX=abs(mod(busP.x+1.6,.81)-.405);
    occlusion*=(1.-.92*smoothstep(.33,.85,across))*(1.-.91*exp(-length(vec2(pole,across-.53))*12.));
    occlusion*=1.-.48*exp(-10.*offsetX)*smoothstep(.4,.72,across);
    float track=abs(abs(busP.z+refl.z*2.04/max(.18,refl.y))-.357);
    shine+=.06*exp(-track*5.)*(.45+stone);
    area*=.74+.49*stone;
   }
   // Recessed panels, stop bells and powder-coated stanchions.
   if(pole<.084 && abs(across-.529)<.104 && busP.y>.591){
    float socket=smoothstep(.058,.158,abs(busP.y-1.66))*smoothstep(.015,.09,abs(busP.y-2.352));
    area*=.58+.77*bevel+.12*face;
    if(abs(busP.y-1.66)>.09)occlusion*=.55+.45*socket;
    if(busP.y<.75)occlusion*=.55+.45*smoothstep(.58,.75,busP.y);
    shine+=(.14*gloss+.36*pow(gloss,4.)+.056*edge)*(.18+high)*(.36+socket);
    if(diffuseColor.r>.58 && diffuseColor.g<.08)area+=.65;
   }
   if(busP.x>-.86 && busP.y>2.012 && busP.y<2.35 && abs(across-.529)<.038 && pole>.085){
    area*=.53+.87*bevel;
    shine+=.28*pow(max(0.,refl.y),18.);
   }
   // Stippled cushion upholstery, polished corners and soft underside shadows.
   bool cloth=abs(diffuseColor.b-.266)<.003||abs(diffuseColor.b-.019)<.002||abs(diffuseColor.b-.084)<.002;
   if(across>.238 && busP.y<2.21 && busP.y>.591){
    area*=.54+.62*bevel+.13*face;
    area*=.88+.12*cos(busP.x*7.9);
    occlusion*=.45+.55*smoothstep(.55,1.36,busP.y);
    shine+=.073*pow(max(0.,refl.y),21.)+.045*gloss;
    if(cloth){
     float warp=sin(busP.z*1030.)*sin((busP.x+busP.y)*970.);
     vec2 dash=fract(vec2(busP.z+busP.y*.65,busP.x+busP.y)*vec2(33.,22.));
     area*=1.+.12*warp+.52*step(.86,dash.x)*step(.5,dash.y);
    }
   }
   if(busP.y>2.551){
    area*=.6+1.49*lamp;
    area*=.74+.26*smoothstep(.0,.064,abs(dx-.076));
    shine+=.024*lamp;
   }
   // The light reflected by a glossy edge is brightest when its ray hits
   // the diffuser overhead. The vinyl shells have a much broader highlight.
   float height=max(0.,2.58-busP.y);
   vec2 hit=busP.xz+refl.xz*height/max(.04,refl.y);
   vec2 offLed=max(vec2(0.),abs(vec2(mod(hit.x+5.0035,1.627)-.8135,abs(hit.y)-.357))-vec2(.25,.075));
   float ledDist=length(offLed)/(.3+height);
   float rail=step(.53,diffuseColor.r)*step(.47,diffuseColor.b);
   float inside=step(.56,busP.y)*step(across,1.198);
   float reflectionWeight=smoothstep(.03,.26,refl.y)*inside*(1.-smoothstep(4.24,5.1,abs(hit.x)));
   shine+=reflectionWeight*mix(.075*exp(-6.*ledDist),.46*exp(-29.*ledDist),rail);
   float wear=stipple(floor(busP*vec3(17.,670.,96.)));
   if(cloth){
    // Matt woven covers catch light along the seam, never like hard plastic.
    shine*=.18;
    float fibre=sin(busP.z*2230.+busP.x*1310.)*sin(busP.y*1890.);
    area*=.98+.065*fibre+.11*grain;
   }
   float softEdge=pow(max(0.,1.-face),2.);
   vec3 reflected=textureLod(cabinImage,refl,3.72-1.95*rail).rgb;
   vec3 sky=vec3(.63,.83,.99)*area+vec3(.34,.158,.051)*sweep*(.13+across*.63);
   sky*=.89+.15*bevel+.13*lamp;
   totalEmissiveRadiance+=diffuseColor.rgb*sky*(.74+.28*face+grain*.15+.035*wear);
   totalEmissiveRadiance+=reflected*inside*(.031+.11*softEdge+.065*rail)*(cloth?.07:1.);
   totalEmissiveRadiance+=vec3(.76,.85,.94)*shine*(.91+grain*.21);
   totalEmissiveRadiance*=occlusion;
   diffuseColor.rgb*=occlusion;
  `);
 };

 // A second, virtual pair of ceiling strips in the side glass. Projecting
 // from the eye keeps the reflections attached to the cabin as it brakes.
 glass.onBeforeCompile=shader=>{
  shader.uniforms.cabinImage={value:reflection.texture};
  const vars='varying vec3 pane,passenger;\n';
  shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   pane=position;
   passenger=(vec4(cameraPosition-modelMatrix[3].xyz,0.)*modelMatrix).xyz;`);
  shader.fragmentShader=vars+'uniform samplerCube cabinImage;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(abs(pane.z)>1.19){
    vec2 ray=(pane.xy-passenger.xy)/max(.05,abs(pane.z-passenger.z));
    float dust=fract(52.982*fract(dot(floor(pane.xy*670.),vec2(.06711,.00584))));
    vec3 reflectedRay=normalize(vec3(ray,-sign(pane.z)));
    vec3 bounds=vec3(5.3,1.01,1.18);
    vec3 travel=(sign(reflectedRay)*bounds-(pane-vec3(0.,1.58,0.)))/(reflectedRay+1e-6);
    vec3 cabin=pane+min(travel.x,min(travel.y,travel.z))*reflectedRay-vec3(-1.68,1.72,0.);
    float fresnel=pow(1.-abs(reflectedRay.z),3.);
    float film=.5+.24*sin(23.*pane.x+sin(8.*pane.y))+.12*sin(68.*pane.x+pane.y*1.8);
    totalEmissiveRadiance+=textureLod(cabinImage,cabin,.75+film).rgb*(.24+.39*fresnel);
    for(int i=0;i<2;i++){
     vec2 pt=pane.xy+ray*(.856+float(i)*.714);
     float dx=max(abs(mod(pt.x+5.0035,1.627)-.8135)-.24,0.);
     float falloff=abs(pt.y-2.61)+dx;
     float glow=.44*(1.-smoothstep(.013,.039,falloff))+.14*exp(-falloff*9.);
     totalEmissiveRadiance+=vec3(.83,.9,1.)*glow*(1.-smoothstep(4.6,4.95,abs(pt.x)));
     pt=pane.xy+ray*(.684+float(i)*1.058);
     float frame=min(min(abs(pt.x+1.022),abs(pt.x-.551)),min(abs(pt.x-2.426),abs(pt.x-3.592)));
     float pole=1.-smoothstep(.016,.045,min(frame,abs(pt.y-2.352)));
     totalEmissiveRadiance+=vec3(.10,.108,.111)*pole*(.3+.7*smoothstep(1.,2.3,pt.y))*(1.-smoothstep(3.8,4.3,abs(pt.x)));
    }
    totalEmissiveRadiance+=vec3(.008,.013,.018)*(dust+film*.47);
   }`);
 };
 return {ride,prepare(renderer){
  // Capture only the fixed cabin fittings once. Neither the glass itself
  // nor campus geometry participates in the reflection capture.
  const cabin=new Scene(),finish=new MeshBasicMaterial({vertexColors:true});
  const camera=new CubeCamera(.045,12,reflection);
  camera.position.set(-1.68,1.72,0);
  cabin.add(new Mesh(fittings.geometry,finish),labels.clone(),camera);
  camera.update(renderer,cabin);
  finish.dispose();
 },dispose(){volume.dispose();reflection.dispose();}};
}

// Sample the fixed fittings at 32 cells/metre, then let mip levels provide
// progressively wider contact shadows without a screen-space render pass.
function cabinVolume(geometry){
 const data=new Uint8Array(384*80*96),p=geometry.attributes.position;
 const a=new Vector3(),b=new Vector3(),c=new Vector3();
 for(let i=0;i<p.count;i+=3){
  a.fromBufferAttribute(p,i);
  b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);
  const rows=Math.max(1,Math.ceil(36*b.length())),cols=Math.max(1,Math.ceil(36*c.length()));
  for(let row=0;row<=rows;row++){
   const j=row/rows;
   for(let col=0;col<=cols*(1-j);col++){
    const k=col/cols;
    const x=Math.floor(192+32*(a.x+b.x*j+c.x*k));
    const y=Math.floor(-8+32*(a.y+b.y*j+c.y*k));
    const z=Math.floor(48+32*(a.z+b.z*j+c.z*k));
    data[x+384*(y+80*z)]=255;
   }
  }
 }
 const field=new Data3DTexture(data,384,80,96);
 field.format=RedFormat;field.magFilter=LinearFilter;field.minFilter=LinearMipmapLinearFilter;
 field.generateMipmaps=true;field.needsUpdate=true;
 return field;
}

export function createNightBus({scene,gate,nav}){
 const {body,setDoors,wheels,radius}=createSeoulBus(true),{ride,prepare,dispose:disposeCabin}=saloon(body);
 const {road,platform,length}=createTraffic().fleet[0].lane;
 const signal=createTrafficSignals(scene),lights=scene.getObjectByName('경인로 · 횡단보도 신호')?.geometry;
 const original=lights&&{...lights.drawRange};
 const eye=new Vector3(),ahead=new Vector3(),rear=new Vector3();
 // Walk down the platform to its lowered nose, follow the zebra crossing,
 // then pass between the open pedestrian gates along the tactile paving.
 const exit=10,wait=2.45,duration=39+wait;
 const route=new CatmullRomCurve3([
  [86.683,11.125],[77.90,15.72],[70.89,19.49],[65.06,22.38],[59.79,25.29],
  [57.32,27.09],[55.88,27.94],[54.50,26.68],[49,20.33],[47.67,18.84],
  [43.1,16.06],[42.14,14.32],[42.06,8.5],[gate.x,1.1]
 ].map(([x,z])=>new Vector3(x,nav.sample({r:'base',y:z<2?gate.y:.69},x,z,true),z)));
 route.points.push(new Vector3(gate.x,gate.y,gate.z));
 route.arcLengthDivisions=640;
 const distance=route.getLength(),speed=distance/(duration-wait-exit-.8);
 // The sixth bend is the dropped kerb on the island. Ease to a stop
 // before stepping onto the zebra crossing, without freezing traffic.
 const crossing=exit+.325+route.getLengths(1400)[600]/speed;
 function walk(t,sway){
  const u=t-crossing,brake=.46;
  const delay=u< -brake?0:u<0?(u+brake)**2/(2*brake):
   u<wait-brake?u+brake/2:u<wait?wait-(wait-u)**2/(2*brake):wait;
  const left=duration-t,elapsed=t-exit-delay;
  const s=left<.95?distance-speed*left**2/1.9:speed*(elapsed<.65?elapsed**2/1.3:elapsed-.325);
  const pace=Math.min(1,elapsed/.65,left/.95,Math.max(0,-u/brake,1+(u-wait)/brake));
  const step=ease(pace,0,1)*sway,stride=s*2*Math.PI/1.02+28;
  route.getPointAt(s/distance,eye);
  route.getPointAt(Math.min(1,(s+2.65)/distance),ahead);
  // Settle on the playable heading before the look-ahead vector vanishes.
  const yaw=MathUtils.lerp(gate.yaw,Math.atan2(ahead.x-eye.x,eye.z-ahead.z),ease(left,.45,2.2));
  const tilt=ease(left,.12,2.08);
  const lateral=.026*Math.sin(stride*.5)*step;
  return {x:eye.x+Math.cos(yaw)*lateral,y:eye.y+.021*Math.sin(stride)*step,z:eye.z+Math.sin(yaw)*lateral,
   yaw:yaw+.008*Math.sin(stride*.5+.21)*step,
   pitch:-.095-.106*(1-ease(elapsed,0,1.9))+.079*ease(s,33,43)*(1-ease(s,58,66))+.005*Math.sin(stride-.17)*step,
   stride,speed:pace*speed,tilt};
 }
 const landing=walk(exit,0);
 body.visible=false;scene.add(body);
 function update(t,motion=true){
  body.visible=t>=0&&t<27;
  if(t<0){if(lights)lights.setDrawRange(original.start,original.count);return null;}
  // The day traffic simulation pauses at night. The bus clears the zebra
  // before the pedestrian signal changes and the player steps onto it.
  signal.set(t<crossing-1.2?'green':t<crossing+.8?'yellow':t<crossing+1.8?'clear':'red');
  if(t>=duration)return {...gate,pitch:-.095,stride:0,speed:0,tilt:0};
  const sway=Number(motion);
  if(!body.visible)return walk(t,sway);
  const remaining=Math.max(0,6.95-t),leaving=Math.max(0,t-11.72);
  const d=platform-.765*remaining*remaining+(leaving<6?.75*leaving**2:9*(leaving-3));
  road.getPointAt((d-2.2625)/length,rear);road.getPointAt((d+3.1375)/length,ahead);
  body.position.lerpVectors(rear,ahead,2.2625/5.4);ahead.sub(rear);
  const brake=Math.max(0,t-6.95),settle=Math.sin(brake*8.4)*Math.exp(-brake*3.5);
  const movement=remaining/6.95*sway;
  body.rotation.set(-.015,Math.atan2(-ahead.z,ahead.x),Math.atan2(ahead.y,Math.hypot(ahead.x,ahead.z))-.014*settle*sway,'YZX');
  setDoors(ease(t,7.25,8.1)*(1-ease(t,10.48,11.46)));
  for(const wheel of wheels)wheel.rotation.z=-d/radius;
  ride.value.set(d,sway*(.104+.024*Math.sin(t*3.6)-.104*ease(t,6.93,7.26)-.23*settle),3.2*t*sway);
  body.updateMatrixWorld(true);
  if(t>=exit)return walk(t,sway);
  // +X goes down the aisle, +Z exits through the sliding middle door.
  const aisle=ease(t,5.96,8.33),out=ease(t,8.1,exit),drop=ease(t,8.88,9.39);
  const stride=(3.31*aisle+2.69*out)*28/6;
  const pace=Math.max(4*aisle*(1-aisle),4*out*(1-out));
  const land=sway*Math.max(0,t-9.34);
  const along=-3.36+3.31*aisle+.073*settle*sway;
  const deck=.14*(1-ease(along,-3.04,-2.55))+.15*(1-ease(along,-1.48,-.94));
  eye.set(along,
   2.062+deck+.012*movement*Math.sin(t*12.2)+.021*pace*sway*Math.sin(stride)-.33*drop-.076*Math.sin(land*14)*Math.exp(-land*6),
   .017+2.69*out+.034*movement*Math.sin(t*2.4));
  eye.applyMatrix4(body.matrixWorld);
  const angle=(.1+.008*movement*Math.sin(2.44*t)+1.47*ease(t,7.21,8.63))*(1-ease(t,9.02,exit));
  const dip=ease(t,8.22,8.94)*(1-ease(t,9.01,exit));
  ahead.set(Math.cos(angle),-.052-.22*deck-.142*ease(t,1.03,2.66)-.19*dip-.028*settle*sway,Math.sin(angle)).applyQuaternion(body.quaternion);
  const pose={x:eye.x,y:eye.y-1.57,z:eye.z,yaw:Math.atan2(ahead.x,-ahead.z),pitch:Math.atan2(ahead.y,Math.hypot(ahead.x,ahead.z)),
   stride,speed:pace*1.85,tilt:ease(t,8.1,9.86)};
  // Blend the moving bus frame into the surveyed kerb at the last footfall.
  if(t>9.7){
   const blend=ease(t,9.7,exit);
   for(const key of ['x','y','z','yaw','pitch'])pose[key]=MathUtils.lerp(pose[key],landing[key],blend);
  }
  return pose;
 }
 function dispose(){
  disposeCabin();
  if(lights)lights.setDrawRange(original.start,original.count);
  body.removeFromParent();
  const resources=new Set();
  body.traverse(o=>{
   if(o.isMesh){resources.add(o.geometry);resources.add(o.material);if(o.material.map)resources.add(o.material.map);}
  });
  for(const resource of resources)resource.dispose();
 }
 return {update,dispose,duration,crossing,prepare};
}
