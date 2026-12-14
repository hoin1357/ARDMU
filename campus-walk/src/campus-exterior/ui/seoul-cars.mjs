import {BufferGeometry,CanvasTexture,Color,DoubleSide,DynamicDrawUsage,Euler,Float32BufferAttribute,InstancedMesh,Matrix4,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,SRGBColorSpace} from 'three';

const dark=0x191e22,chrome=0xbac1c4,white=0xffffff,glass=0x24343c;
const axle=1.421,radius=.342;
const sides=[-1,1];

// A single vertex-colour batch per finish. The body receives the per-car
// paint tint while glass, chrome, lights and rubber retain their colours.
function panels(){
 const xyz=[],rgb=[],uv=[],index=[],c=new Color();
 function quad(color,a,b,d,e,tex,upper){
  const n=xyz.length/3;
  for(const p of [a,b,d,e]){
   c.setHex(upper&&p[1]>a[1]+.1?upper:color);
   xyz.push(...p);rgb.push(c.r,c.g,c.b);
  }
  if(tex)uv.push(...tex);
  index.push(n,n+1,n+2,n,n+2,n+3);
 }
 function geometry(){
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));
  if(uv.length)g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(index);g.computeVertexNormals();
  return g;
 }
 return {quad,geometry};
}

// The sill rises over each wheel arch. A narrower, swept glasshouse and
// the long roof/short tailgate distinguish the two silhouettes.
function shell(suv){
 const body=panels(),trim=panels(),paint=body.quad,fixed=trim.quad;
 const lift=suv?.075:0,waist=.88+lift,roof=suv?1.635:1.445;
 const rear=suv?-2.163:-1.929,topRear=suv?-1.858:-1.064,topFront=suv?.438:.274;
 for(const s of sides){
  const p=(x,y,z)=>[x,y,z*s];
  const side=(draw,color,x,X,y,Y,z,Z=z)=>draw(color,p(x,y,z),p(X,y,z),p(X,Y,Z),p(x,Y,Z));
  for(const x of [-axle,axle]){
   let prev;
   for(let i=0;i<=12;i++){
    const t=Math.PI*i/12;
    const a=p(x-.389*Math.cos(t),radius+.389*Math.sin(t),.924);
    if(prev){
     paint(white,prev,a,p(a[0],waist-.064,.934),p(prev[0],waist-.064,.934));
     fixed(dark,prev,a,p(a[0],a[1],.68),p(prev[0],prev[1],.68));
    }
    prev=a;
   }
   side(fixed,dark,x-.389,x+.389,.233,.735,.689);
  }
  for(const [x,X] of [[-2.18,-1.81],[-1.032,1.032],[1.81,2.18]]){
   side(paint,white,x,X,radius,waist-.064,.924,.934);
   side(paint,0xcfd3d6,x,X,.229,radius,.882,.924);
   side(fixed,dark,x,X,.173,.229,.847,.882);
  }
  side(paint,white,-2.18,1.07,waist-.064,waist,.934,.872);
  side(paint,white,1.07,2.18,waist-.064,waist,.934,.872);
  side(fixed,chrome,-1.035,1.035,.228,.245,.889,.896);
  for(const x of [-.273,1.028])side(fixed,0x454647,x-.005,x+.005,.343,waist-.064,.927,.937);
  for(const x of [-1.023,-.138]){
   side(fixed,dark,x,x+.173,waist-.159,waist-.122,.935);
   side(fixed,chrome,x-.004,x+.177,waist-.152,waist-.129,.939);
  }
  const post=(a,b,w,col,z=.877)=>fixed(col,p(a,waist,z),p(a+w,waist,z),p(b+w,roof-.048,.714),p(b,roof-.048,.714));
  const A=p(rear,waist,.872),B=p(1.07,waist,.872),C=p(topFront,roof-.048,.708),D=p(topRear,roof-.048,.708);
  fixed(glass,A,B,C,D,null,0x506675);
  side(fixed,chrome,rear+.035,1.04,waist,waist+.018,.879,.874);
  post(-.251,-.297,.09,dark);
  post(-1.245,suv?-1.191:-.886,.053,dark);
  paint(white,A,p(rear+(suv?.163:.346),waist,.879),p(topRear+.13,roof-.049,.716),D);
  paint(white,B,C,p(topFront-.064,roof-.049,.715),p(.981,waist,.882));
  side(paint,white,topRear,topFront,roof-.048,roof,.708,.631);
  if(suv)side(fixed,chrome,-1.674,.21,roof-.011,roof+.036,.614);
  // Mirror foot, body-colour cap and silvered rear face.
  side(fixed,dark,.876,.968,waist+.036,waist+.109,.855,1.014);
  side(paint,white,.759,.914,waist+.096,waist+.194,1.064,1.033);
  paint(white,p(.759,waist+.194,1.033),p(.914,waist+.194,1.033),p(.972,waist+.171,.885),p(.753,waist+.17,.885));
  fixed(0x93a6ac,p(.759,waist+.096,1.064),p(.754,waist+.194,1.033),p(.753,waist+.17,.885),p(.753,waist+.093,.894));
  fixed(dark,p(.914,waist+.096,1.064),p(.914,waist+.194,1.033),p(.972,waist+.171,.885),p(.966,waist+.086,.914));
  // Rounded corners, flared bumpers and wraparound light clusters.
  for(const d of sides){
   const end=(x,y,z)=>p(x*d,y,z);
   const strip=(draw,col,x,X,z,Z,y,Y)=>draw(col,end(x,y,z),end(X,y,Z),end(X,Y,Z),end(x,Y,z));
   paint(white,end(2.18,.229,.882),end(2.376,.229,.666),end(2.376,.342,.666),end(2.18,.342,.924));
   paint(white,end(2.18,.342,.924),end(2.376,.342,.666),end(2.376,waist-.064,.666),end(2.18,waist-.064,.934));
   strip(paint,white,2.376,2.39,.666,0,.232,waist-.064);
   strip(fixed,dark,2.18,2.376,.89,.666,.18,.235);
   strip(fixed,dark,2.376,2.39,.666,0,.18,.235);
   paint(white,end(2.18,waist-.064,.934),end(2.376,waist-.064,.666),end(2.313,waist,.655),end(2.18,waist,.872));
   paint(white,end(2.376,waist-.064,.666),end(2.39,waist-.064,0),end(2.33,waist,0),end(2.313,waist,.655));
   const y=.647+lift;
   strip(fixed,dark,2.176,2.383,.94,.669,y-.067,y+.084);
   strip(fixed,d>0?0x738288:0x9b1015,2.176,2.388,.947,.672,y-.053,y+.059);
   if(d>0){
    for(let k=0;k<3;k++)strip(fixed,0xe2e7e6,2.21+k*.059,2.249+k*.059,.91-k*.077,.86-k*.077,y-.042,y+.021);
   }
   strip(fixed,0x21262a,2.192,2.341,.923,.723,.278,.415);
  }
  // Windshield, backlight, hood and deck. The centreline bows out
  // from the side posts instead of using a flat screen across the car.
  for(const [x,X,sign] of [[1.07,topFront,1],[rear,topRear,-1]]){
   const a=p(x,waist,.872),b=p(X,roof-.048,.708),c=p(X+sign*.09,roof+.015,0),d=p(x+sign*.118,waist+.028,0);
   fixed(glass,a,b,c,d,null,0x5b7485);
   const edge=(u,v)=>u.map((n,i)=>n*.933+v[i]*.067+(i===0?sign*.004:.002));
   fixed(dark,a,edge(a,b),edge(d,c),d);
   fixed(dark,b,edge(b,a),edge(c,d),c);
   paint(white,a,d,p(2.33*sign,waist,0),p(2.313*sign,waist,.655));
   paint(white,a,p(2.313*sign,waist,.655),p(2.18*sign,waist,.872),a);
   paint(white,b,c,p(X,roof+.015,0),p(X,roof,.631));
  }
  paint(white,p(topRear,roof,.631),p(topFront,roof,.631),p(topFront,roof+.015,0),p(topRear,roof+.015,0));
  // Split projector housings and trapezoidal lower air intake.
  const face=(col,x,y,Y,z,Z)=>fixed(col,p(x,y,z),p(x,y,Z),p(x,Y,Z),p(x,Y,z));
  face(dark,2.393,.298,.58,0,.643);
  for(let i=0;i<6;i++)face(0x4b5055,2.397,.302+i*.05,.312+i*.05,0,.632-i*.018);
  face(0x24292d,2.396,.581,.734+lift,0,.671);
  face(0x677579,2.397,.612+lift,.697+lift,.413,.675);
  face(chrome,2.398,.622+lift,.674+lift,.46,.529);
  face(chrome,2.398,.622+lift,.674+lift,.551,.629);
  face(chrome,2.398,.65+lift,.663+lift,0,.095);
  face(chrome,2.398,.666+lift,.678+lift,0,.059);
  face(chrome,2.398,.632+lift,.645+lift,0,.059);
  face(0x7d1415,-2.395,.637+lift,.725+lift,0,.678);
  face(dark,-2.395,.281,.322,.34,.63);
  face(chrome,-2.396,.344,.357,0,.629);
 }
 fixed(dark,[-2.18,.222,-.874],[2.18,.222,-.874],[2.18,.222,.874],[-2.18,.222,.874]);
 // Taper the nose into the hood while leaving the arches, lights and
 // axle heights in their original planes.
 const parts=[body.geometry(),trim.geometry()];
 for(const g of parts){
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i);
   if(x>1.1&&y>=waist-.001)p.setY(i,y-(x-1.1)*.038);
  }
  g.computeVertexNormals();
 }
 return parts;
}

// One atlas for the small registration plates and both projector lamps.
function fittings(){
 const sheet=document.createElement('canvas'),c=sheet.getContext('2d');
 sheet.width=256;sheet.height=96;
 c.fillStyle='#f0f3e9';c.fillRect(0,0,256,64);
 c.fillStyle='#255791';c.fillRect(0,0,17,64);
 c.fillStyle='#222728';c.font='bold 50px "Malgun Gothic",sans-serif';
 c.fillText('128가 0326',21,50,227);
 c.fillStyle='#e5f1fd';c.fillRect(0,64,256,32);
 const trim=panels(),brakes=panels();
 for(const s of sides){
  const x=s*2.408;
  trim.quad(white,[x,.406,s*.26],[x,.406,-s*.26],[x,.518,-s*.26],[x,.518,s*.26],
   [.005,.35,.995,.35,.995,.99,.005,.99]);
  const rear=(y,z)=>[-2.405,y,s*z];
  brakes.quad(white,rear(.647,.322),rear(.647,.686),rear(.705,.686),rear(.705,.322));
  brakes.quad(white,rear(.647,.686),[-2.203,.647,s*.925],[-2.203,.705,s*.925],rear(.705,.686));
  const front=(y,z)=>[2.403,y,s*z];
  trim.quad(white,front(.683,.304),front(.683,.689),front(.717,.689),front(.717,.304),
   [.02,.02,.98,.02,.98,.25,.02,.25]);
  trim.quad(white,front(.683,.689),[2.214,.683,s*.915],[2.214,.717,s*.915],front(.717,.689),
   [.02,.02,.98,.02,.98,.25,.02,.25]);
 }
 const map=new CanvasTexture(sheet);map.colorSpace=SRGBColorSpace;
 return [trim.geometry(),map,brakes.geometry()];
}

function wheel(){
 const {geometry,quad}=panels();
 const pt=(t,r,z)=>[Math.sin(t)*r,Math.cos(t)*r,z];
 for(let i=0;i<20;i++){
  const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
  const band=(r,z,R,Z,col)=>quad(col,pt(a,r,z),pt(b,r,z),pt(b,R,Z),pt(a,R,Z));
  band(radius,-.107,radius,.08,0x16191a);
  band(radius,.08,.308,.113,0x262729);
  band(.308,.113,.231,.111,0x1d1e20);
  band(.231,.111,.215,.115,chrome);
  band(.216,.108,0,.108,0x323537);
  band(.066,.121,0,.13,0x8b9396);
  if(i%2)quad(chrome,pt(a,.215,.117),pt(b,.215,.117),pt(b+.32,.062,.124),pt(a+.15,.062,.124));
 }
 return geometry();
}

// P24. Bake the same shell and wheel colours into the fixed court batch.
// There is no route, animation, or instance update for parked vehicles.
export function parkedCar(suv,color){
 const [body,trim]=shell(suv),tint=new Color(color),paint=body.attributes.color;
 for(let i=0;i<paint.count;i++)
  paint.setXYZ(i,paint.getX(i)*tint.r,paint.getY(i)*tint.g,paint.getZ(i)*tint.b);
 const parts=[body,trim],rim=wheel();
 for(const s of sides)for(const x of [-axle,axle])
  parts.push(rim.clone().rotateY(s<0?Math.PI:0).translate(x,radius,.799*s));
 return parts;
}

// One instance buffer per batch, shared by both directions. The route
// supplies only cars in view, so no per-frame bounding sphere rebuild.
export function createCars(scene,capacity){
 const batches=[];
 function batch(label,g,m,n=capacity){
  const mesh=new InstancedMesh(g,m,n);
  mesh.name='경인로 · '+label;mesh.layers.set(1);mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.count=0;mesh.visible=false;scene.add(mesh);batches.push(mesh);
  return mesh;
 }
 const metal=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.26,metalness:.29});
 const detail=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.31,metalness:.16});
 const models=[false,true].map(suv=>{
  const [body,trim]=shell(suv),name=suv?'SUV':'세단';
  return [batch(name,body,metal),batch(name+' 창과 몰딩',trim,detail)];
 });
 const tyres=batch('휠',wheel(),detail,capacity*4);
 const [lamps,map,stops]=fittings();
 const lights=batch('차폭등과 번호판',lamps,new MeshBasicMaterial({map,side:DoubleSide}));
 const brakes=batch('제동등',stops,new MeshBasicMaterial({side:DoubleSide}));
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=64;
 const ctx=canvas.getContext('2d');
 ctx.filter='blur(5px)';ctx.fillStyle='#141520d9';ctx.fillRect(13,11,102,42);
 const shade=batch('접지 그림자',new PlaneGeometry(5.76,2.73).rotateX(-Math.PI/2).translate(0,.029,0),
  new MeshBasicMaterial({map:new CanvasTexture(canvas),transparent:true,depthWrite:false}));
 const colors=[0xf9f8f4,0x37383d,0xbec1c6,0x243b52,0xe7e6e1,0x807b72,0x742326,0xabb1b3,0x222529].map(x=>new Color(x));
 const on=new Color(0xff301a),off=new Color(0x88191c);
 // setColorAt allocates the instance colour attribute on its first call.
 // Include it in the initial shader compile, even with no traffic in view.
 for(const [body] of models)body.setColorAt(0,colors[0]);
 brakes.setColorAt(0,off);
 const m=new Matrix4(),w=new Matrix4(),e=new Euler(),axles=[-axle,axle];
 function begin(){for(const mesh of batches)mesh.count=0;}
 function put(index,position,yaw,pitch,roll,braking,distance=0){
  const suv=index%5===1||index%5===3;
  const [body,trim]=models[+suv];
  m.makeRotationFromEuler(e.set(roll,yaw,pitch,'YZX')).setPosition(position);
  body.setColorAt(body.count,colors[index%colors.length]);
  body.setMatrixAt(body.count++,m);trim.setMatrixAt(trim.count++,m);
  shade.setMatrixAt(shade.count++,m);
  for(const s of sides)for(const x of axles){
   w.makeRotationFromEuler(e.set(0,s<0?Math.PI:0,-distance/radius,'ZYX')).setPosition(x,radius,.799*s);
   tyres.setMatrixAt(tyres.count++,w.premultiply(m));
  }
  if(suv)m.elements[13]+=.075;
  lights.setMatrixAt(lights.count++,m);
  brakes.setColorAt(brakes.count,braking?on:off);brakes.setMatrixAt(brakes.count++,m);
 }
 function end(){
  for(const mesh of batches){
   mesh.visible=mesh.count!==0;
   if(!mesh.visible)continue;
   mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
 }
 return {begin,put,end};
}
