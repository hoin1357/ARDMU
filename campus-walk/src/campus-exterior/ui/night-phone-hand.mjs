import {CircleGeometry,DirectionalLight,ExtrudeGeometry,Group,HemisphereLight,Mesh,MeshPhongMaterial,
 OrthographicCamera,PCFShadowMap,PointLight,Scene,Shape,ShapeGeometry,WebGLRenderer} from 'three';
import {createHand} from './night-hand.mjs';

// Metres in the same 2:3 frame as .ng-hand. Leave room beyond its right and
// bottom edges for the sleeve when the phone is held up in landscape mode.
const width=.1472,height=width*1.5,extraY=1.15;
const screenHeight=height*.6678,glassZ=.0045;
function outline(w,h,r){
 const x=w/2,y=h/2,p=new Shape();
 p.moveTo(-x+r,-y);p.lineTo(x-r,-y);
 p.absarc(x-r,-y+r,r,-Math.PI/2,0);
 p.lineTo(x,y-r);p.absarc(x-r,y-r,r,0,Math.PI/2);
 p.lineTo(-x+r,y);p.absarc(-x+r,y-r,r,Math.PI/2,Math.PI);
 p.lineTo(-x,-y+r);p.absarc(-x+r,-y+r,r,Math.PI,1.5*Math.PI);
 return p;
}

function phone(parent){
 const rail=new MeshPhongMaterial({color:0x32404b,specular:0xa2bbce,shininess:34});
 const glass=new MeshPhongMaterial({color:0x080b10,specular:0x405065,shininess:65});
 const dark=new MeshPhongMaterial({color:0x040506,specular:0x11181e});
 const metal=new MeshPhongMaterial({color:0x738393,specular:0xd0e5ff,shininess:45});
 function add(g,m,x,y,z){
  const obj=new Mesh(g,m);
  obj.position.set(x,y,z);parent.add(obj);
  return obj;
 }
 function caseLayer(w,h,r,d,b,m,z){
  const g=new ExtrudeGeometry(outline(w-2*b,h-2*b,r-b),{
   depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:4,curveSegments:10
  });
  add(g,m,0,0,z-d/2+b);
 }
 caseLayer(.075,.157,.0117,.0082,.0014,rail,-.0004);
 caseLayer(.0729,.1549,.01065,.0011,.00043,glass,glassZ-.00055);
 add(new ShapeGeometry(outline(.013,.00075,.00037)),dark,0,.0756,glassZ+.00003);
 const button=new ExtrudeGeometry(outline(.0021,.0126,.00098),{
  depth:.00045,bevelSize:.00018,bevelThickness:.00018,bevelSegments:2,curveSegments:5
 });
 for(const [x,y] of [[-.03755,.041],[-.03755,.024],[.03755,.031]]){
  add(button,metal,x,y,0).rotation.y=Math.sign(x)*Math.PI/2;
 }
 // Lower edge, revealed when the wrist is folded forward.
 function edge(g,m,x,offset){
  add(g,m,x,-.0785-offset,-.0004).rotation.x=Math.PI/2;
 }
 edge(new ShapeGeometry(outline(.0104,.0039,.0019)),metal,0,.00002);
 edge(new ShapeGeometry(outline(.0098,.00335,.00165)),dark,0,.00006);
 edge(new ShapeGeometry(outline(.0064,.00062,.0003)),rail,0,.0001);
 const hole=new CircleGeometry(.00077,14);
 for(const side of [-1,1])for(let i=0;i<6;i++)edge(hole,dark,side*(.010+i*.0027),.00005);
}

export function createPhoneHand(mount,screen){
 const scene=new Scene(),rig=new Group();
 const x=width*.4247,y=height*.3989;
 const camera=new OrthographicCamera(-x,width-x,y,y-height*extraY,.01,1);
 camera.position.z=.45;
 const renderer=new WebGLRenderer({alpha:true,antialias:true});
 const canvas=renderer.domElement;
 canvas.style.cssText=`display:block;height:${extraY*100}%;pointer-events:none`;
 mount.append(canvas);
 const key=new DirectionalLight(0xbbdaef,1.36),rim=new DirectionalLight(0xb3cdef,1.16);
 key.position.set(-.13,.25,.35);rim.position.set(-1,.15,-.5);
 key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-.12,right:.12,top:.12,bottom:-.16,near:.05,far:.9});
 key.shadow.camera.updateProjectionMatrix();
 key.shadow.normalBias=.00045;key.shadow.radius=3;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;
 scene.add(rig,new HemisphereLight(0x9cbadc,0x8a819a,.36),key,rim);
 const glow=[.023,-.024,-.067].map(y=>{
  const light=new PointLight(0x6adfff,.002,.1,2);
  light.position.set(0,y,.021);rig.add(light);
  return light;
 });
 phone(rig);
 const hand=createHand(rig,'right');
 hand.root.position.set(.056,-.081,-.029);
 hand.root.rotation.set(Math.PI,0,-2*Math.PI/3,'ZXY');
 hand.pose('phone',1);
 rig.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=true;
  if(o.material.isMeshStandardMaterial){
   o.receiveShadow=true;
   o.material.emissiveIntensity=.22;
   if(o.material.bumpMap)o.material.roughness=.47;
  }
 });
 let lastTilt=-1,lastGlow=-1,ready=false;
 function draw(){if(ready)renderer.render(scene,camera);}
 function update(tilt=0,brightness=0){
  const flash=Math.round(brightness*16)/16;
  if(tilt===lastTilt&&flash===lastGlow)return;
  if(tilt!==lastTilt){
   // Rotate around the wrist while the elbow draws back below the phone.
   const a=1.545*tilt,c=Math.cos(a),s=Math.sin(a);
   rig.rotation.x=-a;
   rig.position.set(0,-.081*(1-c)+.029*s-.011*tilt,-.081*s-.029*(1-c));
   hand.elbow(.361-.055*tilt,-.302,-.018-.148*tilt);
   renderer.shadowMap.needsUpdate=true;
   // The DOM display is the same orthographic plane as the cover glass.
   const offset=-(rig.position.y+glassZ*s)*100/screenHeight;
   screen.style.transform=`var(--ng-lag,translate(0)) translateY(${offset}%) rotateX(${a}rad)`;
   screen.style.opacity=String(Math.min(1,.18+c*2.35));
  }
  lastTilt=tilt;lastGlow=flash;
  for(const light of glow)light.intensity=.006+.005*flash;
  draw();
 }
 function resize(){
  const w=mount.clientWidth;
  ready=w>0;
  if(!ready)return;
  const extraX=Math.max(1.42,.48+innerWidth/(2*w));
  canvas.style.width=extraX*100+'%';
  camera.right=width*extraX-x;
  camera.updateProjectionMatrix();
  const pixels=Math.min(850,Math.ceil(w*Math.max(1.2,devicePixelRatio)));
  renderer.setSize(Math.round(pixels*extraX),Math.round(pixels*1.5*extraY),false);
  draw();
 }
 const observer=new ResizeObserver(resize);
 observer.observe(mount);
 observer.observe(document.documentElement);
 update();
 hand.ready.then(draw);
 return {update,dispose(){
  ready=false;observer.disconnect();hand.dispose();
  const resources=new Set();
  rig.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material);}});
  resources.forEach(r=>r.dispose());
  key.shadow.dispose();canvas.remove();renderer.dispose();
 }};
}
