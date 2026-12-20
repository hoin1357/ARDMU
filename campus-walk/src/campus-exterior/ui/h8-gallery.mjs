import {BoxGeometry,BufferGeometry,CanvasTexture,Color,CylinderGeometry,DoubleSide,Float32BufferAttribute,Mesh,MeshBasicMaterial,PlaneGeometry,SRGBColorSpace} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {isIOS,textureContext} from './ios-compat.js';

// Facing the back of the court, the booth is left of the seating recess.
// The entrance piers below set its centre, slightly off the court centreline.
const centre=1.075,left=centre-6.37,right=centre+6.37,top=6.25,deck=3.28;

function panelling(width,height){
 const canvas=document.createElement('canvas');
 canvas.width=isIOS?1024:2048;canvas.height=isIOS?512:1024;
 const c=textureContext(canvas),w=width/2;
 c.scale(canvas.width/width,canvas.height/(height-2.8));c.translate(w,height);
 let seed=824;
 const rand=()=>((seed=Math.imul(16807,seed)>>>0)/4294967296);
 c.fillStyle='#a58255';c.fillRect(-w,-height,width,height);
 for(let u=-w;u<w;u+=width/19){
  const v=Math.floor(rand()*11);
  c.fillStyle='rgb('+(209+v)+','+(180+v)+','+(133+v)+')';
  c.fillRect(u+.008,-height,width/19-.009,height);
  for(let i=0;i<100;i++){
   c.fillStyle=i%2?'#7a541911':'#fff5bb1a';
   c.fillRect(u+rand()*width/19,-height,.002+rand()*.012,height);
  }
 }
 for(let y=4.2;y<height;y+=2.1){
  c.fillStyle='#5839124a';c.fillRect(-w,-y,width,.009);
 }
 const shade=c.createLinearGradient(0,-height,0,-2.8);
 for(const [pos,color] of [[0,'#130e09bc'],[.18,'#15100b74'],[.38,'#6138181c'],[.68,'#fff8c708'],[1,'#37291c85']])shade.addColorStop(pos,color);
 c.fillStyle=shade;c.fillRect(-w,-height,width,height);
 for(let i=-2;i<=2;i++){
  const x=i*width*.19,g=c.createRadialGradient(x,-7.4,0,x,-7.4,2.2);
  g.addColorStop(0,'#fff8d14a');g.addColorStop(1,'#ffebc900');
  c.fillStyle=g;c.fillRect(x-2.2,-9.6,4.4,4.4);
 }
 c.shadowColor='#4c301ea8';c.shadowOffsetX=1;c.shadowOffsetY=4;c.shadowBlur=4;
 c.font='900 italic .45px Arial';c.fillStyle='#145089';c.fillText('DMU',3.25,-6.785);
 c.font='bold .328px "Malgun Gothic",sans-serif';c.fillStyle='#332f2d';c.fillText('동양미래대학교',4.59,-6.8);
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 return map;
}

export function buildGallery(group,{width,height}){
 const w=width/2,xyz=[],rgb=[],indices=[],color=new Color(),cube=new BoxGeometry(),cylinder=new CylinderGeometry(1,1,1,12);
 function point(x,y,z,l){
  xyz.push(x,y,z);rgb.push(color.r*l,color.g*l,color.b*l);
 }
 function add(g,c,x,y,z,sx=1,sy=1,sz=1,shade){
  const {position:p,normal:n}=g.attributes,offset=xyz.length/3;
  color.setHex(c);
  for(let i=0;i<p.count;i++){
   const a=x+p.getX(i)*sx,b=y+p.getY(i)*sy,d=z+p.getZ(i)*sz;
   const light=.8-.19*n.getX(i)+.25*n.getY(i)+.09*n.getZ(i);
   point(a,b,d,light*(shade?shade(a,b,d):1));
  }
  for(const k of g.index.array)indices.push(offset+k);
 }
 const box=(c,x,X,y,Y,z,Z)=>add(cube,c,(x+X)/2,(y+Y)/2,(z+Z)/2,X-x,Y-y,Z-z);
 function panel(z,Z,y,Y){
  const plane=new PlaneGeometry(Z-z,Y-y).rotateY(-Math.PI/2).translate(-.016,(y+Y)/2,(z+Z)/2);
  const {uv,position:p}=plane.attributes;
  for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getZ(i)/width,(p.getY(i)-2.8)/(height-2.8));
  return plane;
 }
 // A single continuous veneer sheet around the recess and control booth.
 const booth=-w+.52;
 const sheets=[panel(-w,w,top,height),panel(-w,booth,deck,top),panel(booth+2.05,left,deck,top),
  panel(booth,booth+2.05,deck,4.33),panel(booth,booth+2.05,5.79,top),panel(right,w,deck,top)];
 const wall=new Mesh(mergeGeometries(sheets),new MeshBasicMaterial({map:panelling(width,height),side:DoubleSide}));
 wall.name='B307 gallery surround';group.add(wall);

 const steel=0x6f7479;
 box(0x2a2a2d,-.01,.13,4.32,5.8,booth-.01,booth+2.06);
 for(let i=0;i<2;i++){
  const g=new PlaneGeometry(.99,1.41,6,10).rotateY(-Math.PI/2);
  add(g,0x60737a,-.025,5.06,booth+.515+1.02*i,1,1,1,
   (x,y,z)=>.28+.31*(y-4.33)+.11*Math.sin(z*5+y*4));
 }
 box(0x3d4044,-.112,.01,4.274,4.334,booth-.05,booth+2.1);
 box(0x9f9d97,-.021,.04,2.80,deck,-w,left);
 box(0x9f9d97,-.021,.04,2.80,deck,right,w);
 box(0xb4b2ab,-1.45,.001,2.833,deck,left,right);
 box(0x8f8b82,-1.45,.001,2.80,2.833,left,left+.06);
 box(0x8f8b82,-1.45,.001,2.80,2.833,right-.06,right);
 box(0x8f8b82,-1.45,-1.414,2.80,2.833,left,right);
 box(0x777371,-.015,.001,2.80,2.833,left,right);
 const underside=new PlaneGeometry(right-left,1.45,90,14).rotateX(Math.PI/2).rotateY(-Math.PI/2);
 add(underside,0xe4e4dc,-.725,2.829,centre,1,1,1,(x,y,z)=>{
  const dz=z-centre-Math.round((z-centre)/2.185)*2.185;
  return (.53+.59*Math.exp(-6*((x+.7)**2+dz*dz)))*Math.min(1,.51-x);
 });
 for(let i=-2;i<=2;i++){
  const z=centre+2.185*i;
  add(cylinder,0x625e59,-.7,2.824,z,.1,.012,.1);
  add(cylinder,0xffffff,-.7,2.812,z,.081,.011,.081,()=>2);
 }
 box(0x82817f,-1.45,-1.41,deck-.059,deck,left,right);
 for(const s of [-1,1]){
  const edge=s<0?left:right;
  box(0x9c9b94,0,1.9,deck,top,edge-.018,edge+.018);
  box(0x777474,-.049,0,deck,top,edge-.023,edge+.023);
 }
 box(0x918f8a,-.04,1.9,top,top+.11,left,right);
 const back=new PlaneGeometry(right-left,top-deck,100,25).rotateY(-Math.PI/2);
 add(back,0x264895,1.895,(top+deck)/2,centre,1,1,1,(x,y,z)=>{
  const edge=Math.min(1,(z-left)*2,(right-z)*2,(y-deck)*.53+.13);
  const pool=Math.exp(-(((z-centre)-Math.round((z-centre)/3.95)*3.95)**2*2.35+(y-top+.17)**2*1.8));
  return (.47+1.75*pool+.21*(y-deck))*edge;
 });
 for(const z of [centre-2.27,centre+2.27])box(0x132d58,1.87,1.89,deck,top,z-.012,z+.012);
 for(let i=-1;i<=1;i++)for(const x of [.21,1.37]){
  const z=centre+3.95*i;
  add(cylinder,0x565459,x,top-.008,z,.107,.022,.107);
  add(cylinder,0xffffff,x,top-.025,z,.082,.018,.082,()=>2);
 }
 // Continuous moulded seat pan and back. Curl the corners in at the
 // shoulder, turn the edges up and shade the concave join under the back.
 const profile=[[-.226,.388,.174,.51],[-.235,.426,.197,1.05],[-.158,.439,.216,1.26],[.082,.398,.22,.71],
  [.163,.405,.218,.41],[.203,.481,.215,.61],[.242,.724,.207,.99],[.256,.798,.2,1.21],[.27,.816,.169,1.39],[.297,.799,.17,.71]];
 function seat(x,y,z,tint){
  color.setHex(tint);
  const cols=8;
  for(let i=0;i<profile.length;i++){
   const [a,b,r,light]=profile[i];
   for(let k=0;k<=cols;k++){
    const t=2*k/cols-1,o=xyz.length/3,q=t*t;
    point(x+a-.05*q*(i>4?1:0),y+b+q*(i<=4?.03:i>=7?-.029:0),z+r*t,light*(1-.27*q));
    if(i&&k)indices.push(o-cols-2,o-cols-1,o,o-cols-2,o,o-1);
   }
  }
  box(0x593520,x-.092,x+.162,y,y+.37,z-.045,z+.045);
 }
 for(let j=0;j<4;j++){
  const x=-.75+j*.73,y=deck+j*.299;
  if(j)box(0x66625e,x-.39,1.89,deck,y,left,right);
  for(let block=-1;block<=1;block++){
   const z=centre+block*4.28;
   box(0x553829,x-.18,x+.1,y+.324,y+.375,z-1.7,z+1.7);
   for(let k=-3;k<=3;k++)seat(x,y,z+.484*k,[0xffad3e,0xfda335,0xf5a644][(k+6+j)%3]);
  }
  if(j)for(const s of [-1,1]){
   const z=centre+s*2.14;
   box(0xb8b0a0,x-.75,x-.385,y-.299,y-.15,z-.424,z+.424);
   box(0xd3cbb4,x-.39,x-.341,y,y+.009,z-.424,z+.424);
  }
 }
 // Steel cap rail, spigots and clear laminated panels.
 for(let i=0;i<=10;i++){
  const z=left+.055+(right-left-.11)*i/10;
  box(steel,-1.403,-1.365,deck,deck+.981,z-.021,z+.021);
  box(0x35373c,-1.45,-1.326,deck,deck+.074,z-.046,z+.046);
 }
 for(const y of [deck+.07,deck+.967])box(steel,-1.432,-1.35,y,y+.043,left,right);
 box(0xc5c8c8,-1.437,-1.432,deck+.988,deck+1.008,left,right);
 const glass=new Mesh(new PlaneGeometry(right-left,.867).rotateY(-Math.PI/2),new MeshBasicMaterial({
  color:0x73a6c3,transparent:true,opacity:.16,depthWrite:false,side:DoubleSide}));
 glass.name='B307 balcony glass';glass.position.set(-1.399,deck+.54,centre);group.add(glass);
 const g=new BufferGeometry().setIndex(indices);
 g.setAttribute('position',new Float32BufferAttribute(xyz,3));g.setAttribute('color',new Float32BufferAttribute(rgb,3));
 const fittings=new Mesh(g,new MeshBasicMaterial({vertexColors:true,side:DoubleSide}));
 fittings.name='B307 gallery seats, balustrade and control booth';group.add(fittings);
}
