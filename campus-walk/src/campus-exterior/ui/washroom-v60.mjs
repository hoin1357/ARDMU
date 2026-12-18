import {
 BoxGeometry,Color,CylinderGeometry,DataTexture,DoubleSide,Float32BufferAttribute,
 Group,HemisphereLight,LatheGeometry,LinearFilter,LinearMipmapLinearFilter,Mesh,
 MeshStandardMaterial,Path,PlaneGeometry,RepeatWrapping,Scene,Shape,ShapeGeometry,
 SRGBColorSpace,Vector2,Vector3
} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {isIOS} from './ios-compat.js';

// Local metres, facing -Z from the entrance. The supplied sketch fixes the
// arrangement and counts. Dimensions are estimates shared with the walk grid.
const templates=new Map(),half=Math.PI/2;
let finishes;
function surfaces(){
 // Uneven fragments in the orange stone, dark oak figure and fine wall grout.
 // Draw each finish once for every instance of the room.
 function hash(x,y){
  let k=Math.imul(x,374761393)+Math.imul(y,668265263)|0;
  k=Math.imul(k^k>>>13,1274126177);
  return ((k^k>>>16)>>>0)/4294967296;
 }
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y);
  let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
  return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;
 }
 function texture(n,sample){
  const bytes=new Uint8ClampedArray(n*n*4);
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++){
   const rgb=sample(x,y,hash(x+309,y));
   bytes[k++]=rgb[0];bytes[k++]=rgb[1];bytes[k++]=rgb[2];bytes[k++]=255;
  }
  const t=new DataTexture(new Uint8Array(bytes.buffer),n,n);
  t.colorSpace=SRGBColorSpace;t.wrapS=t.wrapT=RepeatWrapping;
  t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;
  t.anisotropy=4;t.generateMipmaps=true;t.needsUpdate=true;
  return t;
 }
 const tile=texture(768,(x,y,r)=>{
  if(x%128<2||y%128<2)return [139+15*r,118+15*r,105+15*r];
  const seed=hash(x>>7,y>>7),u=x/25+seed*166,v=y/25+seed*85;
  const w=noise(u*2,v*2)*.35+noise(u*7,v*7)*.15;
  const a=u+w+noise(u*.65,v*.72),b=v+w+noise(u*.8,v*.6+8);
  const stone=noise(a,b)*.67+.33*noise(a*2,b*2);
  const vein=Math.abs(stone-.43);
  const t=(noise(a*.26,b*.26)-.5)*25+(stone-.5)*60+(noise(a*4,b*4)-.5)*25+
   (seed-.5)*12+(r-.5)*24+(stone>.59?16:0)+(vein<.018?-26:vein<.042?14:0);
  return [199+t,110+t,60+t*.88];
 });
 const wood=texture(512,(x,y,r)=>{
  const q=x+noise(x/80,y/180)*12+noise(x/16,y/81)*2.3;
  const t=(noise(q*.04,0)-.5)*26+(noise(q*.19,y/139)-.5)*23+
   (noise(q*.7,y*.057)-.5)*19+Math.sin(q*1.69)*3+(r-.5)*10;
  return [158+t,107+t,68+t*.9];
 });
 const wall=texture(256,(x,y,r)=>{
  const t=x===0||y%128===0?-35:r*4;
  return [230+t,226+t,214+t];
 });
 function mat(name,roughness,map,metalness=0){
  const m=new MeshStandardMaterial({vertexColors:true,roughness,map:map||null,metalness,side:DoubleSide});
  m.name='WC '+name;
  return m;
 }
 const stone=mat('matte tile',.94,tile),oak=mat('oak',.53,wood);
 stone.bumpMap=tile;stone.bumpScale=.0006;
 oak.bumpMap=wood;oak.bumpScale=.00025;
 const ceramic=mat('porcelain',.18);
 const lamp=mat('diffuser',.45);lamp.emissive.setHex(0xfffbef);
 return {stone,oak,ceramic,lamp,paint:mat('enamel',.63),clay:mat('wall',.49,wall),steel:mat('steel',.24,null,.66)};
}

function build(male){
 const room=new Group();
 let pieces=new Map();
 room.name=male?'Men washroom':'Women washroom';
 room.userData.dmuWashroom=true;
 const {stone,oak,ceramic,lamp,paint,clay,steel}=finishes??=surfaces();
 const white=0xfffef9,chrome=0xe1e5e6,dark=0x34393b;
 const lights=[[-2.07,-.79],[-1.92,-2.56],[-1.92,-4.95],[-.45,-3.02],[-.45,-5.30],[-.4,-.79]];
 function add(g,m,c,x,y,z,angle=0){
  g.rotateY(angle).translate(x,y,z);
  const {position:p,normal:n,uv}=g.attributes,rgb=new Color(c),colors=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
   const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i);
   const u=Math.abs(n.getX(i))>.65?Z:X;
   if(m===stone)uv.setXY(i,X/1.92,Z/1.92);
   if(m===clay)uv.setXY(i,u/.60,Y/.60);
   if(m===oak)uv.setXY(i,(uv.getX(i)*.46+.13*z+.07*x),Y*.45);
   // Bake the six ceiling panels and the falloff under the fixtures instead of
   // introducing point lights for every copy of the washroom in the campus.
   let k=1.26+.21*n.getY(i);
   if(m===ceramic)k*=.94+.13*n.getX(i)+.13*n.getZ(i);
   if(m===steel)k*=1.33+.61*n.getY(i)+.25*n.getX(i);
   if(m===clay||m===stone||m===oak||m===paint){
    const edge=Math.min(X+3.26,.56-X,-Z-.04,Z+6.36,Y,2.57-Y);
    const fade=m===stone?Math.min(X+3.26,.56-X,-Z-.04,Z+6.36):edge;
    k=.95+.33*Math.min(1,Math.max(0,fade)*4);
    for(const [a,b] of lights)k+=.48/(1+(X-a)**2+(Z-b)**2+(2.4-Y)**2*.32);
    if(m===stone){
     const stall=X>-1.18&&Z<-1.55;
     k*=stall?.78:1;
     if(X<-2.59&&(Z>-1.62||male))k*=Math.min(1,.4+(X+3.26));
     if(Z<-1.52)k*=.67+.33*Math.min(1,Math.abs(X+1.16)*4.7);
    }else k*=.76+.24*Math.min(1,Y*2.7);
   }
   colors[i*3]=rgb.r*k;colors[i*3+1]=rgb.g*k;colors[i*3+2]=rgb.b*k;
  }
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  if(!g.index)g.setIndex(Array.from({length:p.count},(_,i)=>i));
  if(!pieces.has(m))pieces.set(m,[]);
  pieces.get(m).push(g);
 }
 function box(m,c,x,y,z,w,h,d,r=0,angle=0){
  add(r?new RoundedBoxGeometry(w,h,d,1,r):new BoxGeometry(w,h,d),m,c,x,y,z,angle);
 }
 function tube(x,y,z,r,h,axis='y',c=chrome,m=steel){
  const g=new CylinderGeometry(r,r,h,14);
  if(axis==='x')g.rotateZ(half);
  if(axis==='z')g.rotateX(half);
  add(g,m,c,x,y,z);
 }
 function bowl(x,z,w,d,profile,c=white){
  const g=new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),24);
  add(g.scale(w,1,d),ceramic,c,x,0,z);
 }
 // Hall 1 uses the same fixtures but has an L-shaped footprint. Cut the
 // vestibule out of both horizontal planes so they don't cover the corridor.
 function slab(x,X,z,Z){
  const plane=n=>new PlaneGeometry(X-x,Z-z,Math.ceil((X-x)*n),Math.ceil((Z-z)*n));
  add(plane(8).rotateX(-half),stone,white,(x+X)/2,.003,(z+Z)/2);
  add(plane(5).rotateX(half),paint,0xecebe4,(x+X)/2,2.565,(z+Z)/2);
 }
 function wall(x,z,w,h,angle,y=1.285){
  add(new PlaneGeometry(w,h,Math.ceil(w*5),Math.ceil(h*5)),clay,white,x,y,z,angle);
 }
 function shell(sideEntry){
  const near=sideEntry?-1.53:0;
  slab(-3.3,.60,-6.40,near);
  wall(-3.26,-3.2,6.4,2.57,half);
  wall(.56,(-6.4+near)/2,6.4+near,2.57,-half);
  wall(-1.35,-6.36,3.9,2.57,0);
  box(paint,0x826856,-3.25,.052,-3.2,.016,.10,6.32);
  box(paint,0x826856,.55,.052,(-6.36+near)/2,.016,.10,6.32+near);
  box(paint,0x826856,-1.35,.052,-6.345,3.8,.10,.022);
  if(sideEntry){
   slab(-3.3,-1,-1.53,0);
   wall(-2.13,-.04,2.26,2.57,Math.PI);
   wall(-.215,-1.52,1.57,2.57,0);
   // The two tiled returns terminate at the door jambs (0.88 m clear).
   wall(-1.01,-.18,.36,2.57,-half);
   wall(-1.01,-1.37,.34,2.57,-half);
   wall(-1.01,-.78,.86,.38,-half,2.38);
   box(paint,0x826856,-2.13,.052,-.05,2.26,.10,.022);
  }else{
   wall(-1.93,-.04,2.66,2.57,Math.PI);
   wall(-.02,-.04,1.16,.37,Math.PI,2.385);
   box(paint,0x826856,-1.93,.052,-.05,2.66,.10,.022);
  }
  for(const [x,z] of lights){
   if(sideEntry&&x>-1&&z>-1.53)continue;
   box(paint,chrome,x,2.543,z,.35,.044,.9);
   box(lamp,white,x,2.518,z,.311,.01,.856);
  }
 }
 for(const z of [-1.76,-5.99]){
  box(paint,white,-2.01,2.55,z,.36,.023,.30);
  for(let k=-5;k<=5;k++)box(paint,0x575e5c,-2.01,2.535,z+k*.022,.291,.006,.011);
 }
 // Five timber cubicles. Fixed leaves swing INTO alternate cubicles.
 for(let i=0;i<=5;i++){
  const z=-1.53-i*.96;
  box(oak,white,-.302,1.061,z,1.702,1.858,.032);
  box(oak,white,-1.157,1.061,z+(i?0:.038),.038,1.858,i?.19:.266);
  tube(-1.15,.067,z,.022,.132);
  tube(-1.15,.01,z,.056,.017);
  if(i===5)break;
  const center=z-.48,pivot=z-.86,a=i%2?0:1.43;
  function door(m,c,dx,dz,y,w,h,d){
   box(m,c,-1.157+Math.cos(a)*dx+Math.sin(a)*dz,y,pivot+Math.cos(a)*dz-Math.sin(a)*dx,w,h,d,0,a);
  }
  door(oak,white,0,.38,1.061,.031,1.846,.76);
  for(const y of [.31,1.78]){
   door(steel,chrome,-.021,.029,y,.014,.091,.06);
   tube(-1.181,y,pivot-.002,.011,.098);
   box(steel,chrome,-1.18,y,pivot-.034,.012,.091,.052);
  }
  const latch=new CylinderGeometry(.047,.047,.051,18).rotateZ(half);
  add(latch,steel,chrome,-1.157+Math.sin(a)*.675,1.065,pivot+Math.cos(a)*.675,a);
  door(paint,dark,-.028,.675,1.065,.009,.032,.036);
  door(paint,0x47866a,-.033,.675,1.065,.004,.015,.022);
  door(steel,chrome,.038,.65,1.065,.024,.022,.119);
  // Pedestal, bowl, seat, cistern and flush button.
  bowl(.095,center,.306,.19,[[.57,.006],[.59,.04],[.51,.14],[.57,.202],[.86,.27],[.98,.32],[1,.363],[.94,.386],[.84,.386],[.77,.356],[.6,.27],[.28,.201],[0,.20]]);
  bowl(.091,center,.3,.188,[[.84,.383],[.97,.39],[1,.407],[.96,.425],[.77,.425],[.73,.41],[.79,.39],[.84,.383]]);
  bowl(.095,center,.12,.079,[[0,.224],[1,.224]],0xb9d2d2);
  box(ceramic,white,.443,.581,center,.202,.408,.358,.036);
  box(ceramic,white,.443,.795,center,.214,.031,.374,.014);
  tube(.442,.818,center,.031,.012);
  box(steel,chrome,-.37,.666,center-.442,.244,.235,.066,.011);
  tube(-.37,.659,center-.367,.082,.145,'x',white,paint);
  box(paint,0xf7f6f1,-.37,.597,center-.282,.145,.134,.004);
 }
 box(steel,chrome,-1.156,2.01,-3.93,.054,.052,4.987);
 // Men's fixtures line the wall opposite the cubicles. Curve the splashback
 // continuously into the returns on both sides and flare out over the bowl.
 if(male)for(let i=0;i<4;i++){
  const z=-2.126-i*1.075;
  bowl(-3.05,z,.204,.183,[[.43,.196],[.56,.239],[.79,.304],[.99,.429],[1,.474],[.95,.495],[.87,.492],[.79,.453],[.64,.368],[.27,.318],[0,.317]]);
  const shell=new PlaneGeometry(1,1,24,12),{uv,position:p}=shell.attributes;
  for(let j=0;j<p.count;j++){
   const a=uv.getX(j)*Math.PI*2,h=uv.getY(j),s=Math.sin(a),c=Math.cos(a);
   const r=(1-h)**2,side=s*s;
   const x=c<0?-.131-.048*Math.abs(c):-.144+.064*c+.139*side**3*(.35+r)+.015*h;
   p.setXYZ(j,Math.max(-.17,x)+.054*r,.419+h*.674-.043*side**4*h**2,.179*s*(1-.17*r));
  }
  shell.computeVertexNormals();
  add(shell,ceramic,white,-3.074,0,z);
  box(ceramic,white,-3.196,1.067,z,.142,.108,.35,.048);
  tube(-3.05,.323,z,.042,.007);
  box(steel,chrome,-3.132,.969,z,.028,.135,.10,.01);
  box(paint,0x222629,-3.116,.981,z,.012,.049,.054,.005);
  tube(-3.119,.90,z,.016,.05);
 }
 // Recessed basin bowls occupy cutouts in the stone counter.
 box(paint,0x757169,-3.012,.074,-.812,.447,.148,1.54);
 box(paint,0xaaa69e,-2.755,.428,-.812,.034,.616,1.54);
 for(const z of [-.063,-1.565])box(paint,0xaaa69e,-2.986,.428,z,.497,.616,.033);
 box(paint,0x757169,-2.716,.739,-.812,.038,.124,1.54);
 box(steel,chrome,-2.73,.428,-.812,.012,.616,.009);
 box(paint,0xded8ca,-3.227,.842,-.812,.055,.216,1.54);
 const plate=new Shape();
 plate.moveTo(-3.26,.04);plate.lineTo(-3.26,1.58);plate.lineTo(-2.676,1.58);plate.lineTo(-2.676,.04);
 box(paint,0xdad6ca,-2.686,.793,-.81,.02,.065,1.54);
 box(paint,0xdad6ca,-2.969,.793,-1.573,.581,.065,.014);
 for(let i=0;i<2;i++){
  const z=-.428-i*.77;
  const cut=new Path();cut.absellipse(-2.93,-z,.224,.301,0,Math.PI*2);
  plate.holes.push(cut);
  bowl(-2.93,z,.237,.318,[[.88,.747],[.967,.784],[1,.821],[.97,.844],[.91,.85],[.85,.84],[.77,.808],[.67,.753],[.47,.709],[.21,.688],[0,.688]]);
  tube(-2.93,.69,z,.039,.006);
  tube(-3.169,.917,z,.029,.18);
  tube(-3.169,.831,z,.045,.013);
  box(steel,chrome,-3.084,1.003,z,.21,.042,.04,.014);
  tube(-2.993,.976,z,.016,.035);
  box(steel,chrome,-3.148,1.047,z,.106,.013,.037,.005);
 }
 add(new ShapeGeometry(plate).rotateX(-half),paint,0xdad6ca,0,.826,0);
 box(steel,chrome,-3.236,1.588,-.818,.051,1.063,1.51);
 box(lamp,white,-3.202,2.129,-.818,.033,.039,1.51);
 // Hand dryer on the first partition, facing the washbasins.
 box(paint,white,-1.265,1.13,-1.519,.197,.399,.293,.041);
 box(steel,dark,-1.268,.932,-1.519,.15,.019,.22);
 box(paint,0x596064,-1.363,1.183,-1.519,.008,.048,.123);
 box(paint,0x65b3c8,-1.37,1.183,-1.519,.008,.014,.049);
 // Share every tap, bowl and cubicle between the two plans. Only the
 // envelope and its finishes differ; keep one batch per material.
 const fixtures=pieces;
 for(const material of [ceramic,oak,steel]){
  const mesh=new Mesh(mergeGeometries(fixtures.get(material)),material);
  mesh.name=material.name;room.add(mesh);fixtures.delete(material);
 }
 return [false,true].map(sideEntry=>{
  const variant=room.clone();
  pieces=new Map();
  shell(sideEntry);
  for(const [m,parts] of pieces){
   const mesh=new Mesh(mergeGeometries(parts.concat(fixtures.get(m)||[])),m);
   mesh.name=m.name;variant.add(mesh);
  }
  return variant;
 });
}

export function createWashroom(male,width=1,depth=1,sideEntry=false){
 if(!templates.has(male))templates.set(male,build(male));
 const room=templates.get(male)[Number(sideEntry)].clone();
 // The bays differ in width and depth. Keep the floor tiles square in metres.
 if(width!==1||depth!==1)for(const mesh of room.children){
  const floor=mesh.material===finishes.stone;
  if(!floor&&mesh.material!==finishes.clay)continue;
  const {normal,uv}=(mesh.geometry=mesh.geometry.clone()).attributes;
  for(let i=0;i<uv.count;i++){
   const u=Math.abs(normal.getX(i))>.65?depth:width;
   uv.setXY(i,uv.getX(i)*u,uv.getY(i)*(floor?depth:1));
  }
 }
 if(isIOS){
  const mirror=new Mesh(new PlaneGeometry(1.47,1.015),new MeshStandardMaterial({color:0xc9d1ce,metalness:.88,roughness:.12}));
  mirror.position.set(-3.208,1.588,-.818);mirror.rotation.y=half;
  room.add(mirror);
  return room;
 }
 // Restrict the vanity mirror to this room. A reflection never issues a
 // second render of all campus floors, doors and neighbourhood buildings.
 const inside=new Scene(),copy=room.clone(),eye=new Vector3(),origin=new Vector3();
 copy.matrixAutoUpdate=false;
 inside.background=new Color(0xaaa89f);
 inside.add(copy,new HemisphereLight(0xfffcf5,0xe2d6ca,1.28));
 const mirror=new Reflector(new PlaneGeometry(1.47,1.015),{color:0xb5bcb8,textureWidth:512,textureHeight:384,multisample:0});
 mirror.position.set(-3.208,1.588,-.818);mirror.rotation.y=half;
 const reflect=mirror.onBeforeRender.bind(mirror);
 mirror.onBeforeRender=(renderer,scene,camera)=>{
  if(eye.setFromMatrixPosition(camera.matrixWorld).distanceToSquared(origin.setFromMatrixPosition(mirror.matrixWorld))>56)return;
  copy.matrix.copy(room.matrixWorld);copy.matrixWorldNeedsUpdate=true;
  reflect(renderer,inside,camera);
 };
 room.add(mirror);
 return room;
}
