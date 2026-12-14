import {AlwaysDepth, BoxGeometry, BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Matrix3, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion, Shape, Vector3} from 'three';
import {group, halo, mesh, texture} from './night-props.mjs';

const heavy=(hits,total)=>hits>=total-1;
export const punch={contact:.28,stop:(hits,total=7)=>heavy(hits,total)?.08:.065,cooldown:.68};
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const split=[[0,.12],[-.023,.091],[.016,.078],[-.041,.045],[.008,.051],[-.014,.012],[.043,-.009],[.009,-.012],[.018,-.044],[-.038,-.078],[-.01,-.072],[-.046,-.12]];

// Both halves share the same continuous grain and a matching splintered edge.
function timber(side){
 const outline=new Shape();
 outline.moveTo(side*.96,.12);
 for(const [x,y] of split)outline.lineTo(x,y);
 outline.lineTo(side*.96,-.12);
 const g=new ExtrudeGeometry(outline,{depth:.045,bevelEnabled:false}).translate(0,0,-.0225);
 const {uv,position:p}=g.attributes;
 for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/1.92,.5+p.getY(i)/.24);
 return g;
}

function grain(c,w,h){
 let seed=808;
 const noise=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
 const pixels=c.createImageData(w,h);
 for(let x=0;x<w;x++){
  const ripple=4*Math.sin(x*.006)+1.7*Math.sin(x*.021);
  for(let y=0;y<h;y++){
   const dx=(x<w*.5?x-376:x-1180)*.38,dy=x<w*.5?y-91:y-141;
   const r=Math.hypot(dx,dy),knot=Math.max(0,1-r/56);
   const v=y+ripple+Math.sin(y*.09+x*.012)+dy*knot*2;
   const ring=Math.sin(v*.48+1.3*Math.sin(v*.19)+Math.sin(x*.04)*.25);
   const light=1-.075*ring-.15*ring**8+.05*Math.sin(v*2.4)+.19*(noise()-.5)+
    knot*(.17*Math.cos(r*1.2)-.24)-.13*Math.abs(2*x/w-1)+(y<3?.22:y>h-5?-.35:0);
   const i=4*(y*w+x);
   pixels.data[i]=146*light;pixels.data[i+1]=127*light;pixels.data[i+2]=109*light;pixels.data[i+3]=255;
  }
 }
 c.putImageData(pixels,0,0);
 for(let i=0;i<1900;i++){
  c.fillStyle=noise()<.5?'#201b1823':'#e0d5c41d';
  c.fillRect(noise()*w,noise()*h,noise()*96,noise()*1.5);
 }
}

function damage(map,base,hits,total){
 const c=map.image.getContext('2d');
 c.putImageData(base,0,0);
 map.needsUpdate=true;
 // The four B307 pulls only cast shadows while the wood is held in place.
 if(hits<total)for(const x of [-.81,-.7,.7,.81]){
  const shade=c.createLinearGradient(768+800*x-38,0,768+800*x+38,0);
  shade.addColorStop(0,'#10090400');shade.addColorStop(.51,'#100904ac');shade.addColorStop(1,'#10090400');
  c.fillStyle=shade;c.fillRect(768+800*x-38,0,76,192);
 }
 if(!hits)return;
 c.save();c.translate(768,96);c.scale(800,-800);
 // Leave a narrow strip of raw wood on the lit side of each torn fibre.
 // Spread the crack across the available blows, reaching full depth one
 // beat before the board breaks on every difficulty.
 c.lineJoin='bevel';
 const depth=7*Math.min(1,hits/(total-1)),span=Math.round(depth);
 const seam=new Path2D();
 for(const [x,y] of split.slice(Math.max(0,5-span),7+span))seam.lineTo(x,y);
 c.lineWidth=.012+.0023*depth;
 c.save();c.translate(-.004,.003);c.strokeStyle='#ffdb99';c.stroke(seam);c.restore();
 c.strokeStyle='#080609';c.stroke(seam);
 function tear(index,side,length,width,tilt){
  const [x,y]=split[index];
  const skew=(index%4-1.5)*.21;
  const fibres=[[0,.26],[.24,.5+skew],[.19,.12],[.56,.32-skew],[.49,-.06],
   [.75,.11],[.71,-.04],[1,0],[.64,-.2],[.72,-.31],[.3,-.28+skew],[.36,-.67],[0,-.76]];
  const slit=new Path2D();
  for(const [u,v] of fibres)slit.lineTo(x+side*u*length,y+tilt*u+v*width);
  slit.closePath();
  c.save();c.translate(0,.0035);c.fillStyle='#ffcf96';c.fill(slit);c.restore();
  c.fillStyle='#080609';c.fill(slit);
  c.beginPath();c.moveTo(x+side*length*.26,y+tilt*.26);
  c.lineTo(x+side*length*.52,y+tilt*.52-width*.96);
  c.lineTo(x+side*length*.41,y+tilt*.41-width*.93);
  c.lineTo(x+side*length*.84,y+tilt*.84-width*1.49);
  c.lineWidth=.003;c.stroke();
 }
 tear(5,-1,.088+.079*depth,.016+.003*depth,.019);
 tear(6,1,.059+.073*depth,.012+.002*depth,.028);
 if(depth>=3)tear(8,-1,.058*(depth-1),.014,-.032);
 if(depth>=4)tear(4,1,.108*(depth-3),.018,.024);
 if(depth>=5)tear(2,-1,.086*(depth-3),.013,.013);
 if(heavy(hits,total)){
  tear(9,1,.143*(depth-4),.017,-.023);
  tear(6,-1,.24,.014,-.022);
 }
 c.restore();
}

// Mirror the closed grip that shows the back of the hand. The origin is
// between the first two knuckles so the wrist stays behind the contact.
function makeFist(camera){
 const map=texture(864,864,c=>{
  const img=new Image();
  img.onload=()=>{
   const n=img.width/10;
   c.save();c.translate(288,0);c.scale(-1,1);
   c.drawImage(img,n*9,n*4,n,n,0,0,288,288);
   c.restore();
   const fade=c.createLinearGradient(214,214,230,230);
   fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
   c.globalCompositeOperation='destination-out';c.fillStyle=fade;c.fillRect(0,0,288,288);
   c.globalCompositeOperation='destination-over';
   const cloth=c.createLinearGradient(162,288,270,180);
   for(const [v,color] of [[0,'#050e1d'],[.44,'#10203e'],[.82,'#192f50'],[1,'#122342']])cloth.addColorStop(v,color);
   c.fillStyle=cloth;c.beginPath();c.moveTo(173,255);c.quadraticCurveTo(172,283,204,312);
   c.lineTo(733,864);c.lineTo(864,864);c.lineTo(864,743);c.lineTo(276,183);c.lineTo(245,170);
   c.fill();map.needsUpdate=true;
  };
  img.src='./night-sprint-left.webp';
 });
 const arm=mesh(camera,new PlaneGeometry(3,3).translate(1.14,-1.29,0),
  new MeshBasicMaterial({map,color:0xb9c6da,transparent:true,alphaTest:.35,depthFunc:AlwaysDepth,toneMapped:false,fog:false}));
 arm.renderOrder=18;arm.frustumCulled=false;arm.visible=false;
 return arm;
}

// The metal pulls share a draw call with the door frame. Only move vertices
// in the two handle pairs, without disturbing the hinges or the walk mesh.
function handleRattle(door,root){
 const pulls=[],p=new Vector3();
 const toBoard=root.matrix.clone().invert();
 for(const leaf of door.leaves)for(const obj of leaf.obj.children){
  if(!obj.isMesh)continue;
  const pos=obj.geometry.attributes.position,indices=[];
  const transform=toBoard.clone().multiply(leaf.rest).multiply(obj.matrix);
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(transform);
   if(Math.abs(Math.abs(p.x)-.75)<.11&&p.y>-.283&&p.y<.437&&p.z>.035)indices.push(i);
  }
  if(!indices.length)continue;
  const offset=new Vector3(Math.sign(leaf.a[2]-door.center[2])*.009,-.012,-.016)
   .applyMatrix3(new Matrix3().setFromMatrix4(transform.invert()));
  pulls.push({pos,indices,offset,rest:pos.clone()});
 }
 let last=0;
 return strength=>{
  if(strength===last)return;
  last=strength;
  for(const {pos,indices,offset,rest} of pulls){
   for(const i of indices){
    p.fromBufferAttribute(rest,i).addScaledVector(offset,strength);
    pos.setXYZ(i,p.x,p.y,p.z);
   }
   pos.needsUpdate=true;
  }
 };
}

export function createPlank({scene,camera,door}){
 const [x,y,z]=door.center,[ax,,az]=door.leaves[0].a;
 const root=group(scene,'대강당 중앙문 빗장',x,y+.863,z,Math.atan2(z-az,ax-x));
 const board=group(root,'나무판',0,0,.089);
 const map=texture(1536,192,grain);
 const base=map.image.getContext('2d').getImageData(0,0,1536,192);
 const wood=new MeshBasicMaterial({map,color:0x696873});
 const edge=new MeshBasicMaterial({color:0x4c413a});
 const solid=mesh(board,new BoxGeometry(1.92,.24,.045,32),[edge,edge,edge,edge,wood,wood]);
 const verts=solid.geometry.attributes.position,flat=verts.clone();
 const flex=Array.from({length:verts.count},(_,i)=>Math.max(0,1-(flat.getX(i)/.71)**2)**2);
 const debris=group(board,'갈라진 나무판');
 const halves=[-1,1].map(side=>mesh(debris,timber(side),[wood,edge]));
 const shadow=mesh(root,new PlaneGeometry(1.97,.276),new MeshBasicMaterial({color:0x0a0706,transparent:true,opacity:.53,depthWrite:false}),0,-.014,.061);
 const mark=group(board,'주먹 그림자',.042,-.023,.025);
 const contact=halo(mark,0,0,0,.46,.22,0x06060a,0,false);
 const splinter=new MeshBasicMaterial({color:0xac8155});
 const chips=Array.from({length:18},(_,i)=>{
  const shape=new Shape();
  shape.moveTo(-.02,0);shape.lineTo(.021+.005*(i%10),.003);shape.lineTo(-.01,.009+.003*(i%4));
  return mesh(board,new ExtrudeGeometry(shape,{depth:.008,bevelEnabled:false}),i%4?splinter:edge);
 });
 const motes=new Float32BufferAttribute(new Float32Array(78*3),3);
 const dust=new Points(new BufferGeometry().setAttribute('position',motes),
  new PointsMaterial({map:contact.map,color:0xd3b18b,size:.021,transparent:true,depthWrite:false}));
 dust.frustumCulled=false;board.add(dust);
 root.visible=false;
 root.updateMatrix();
 const target=new Vector3();
 const inverse=new Quaternion();
 let fist,rattle,last=-1,lastTotal,broken=-1,bend=0;
 function update({active,hits,total=7,swing,time}){
  if(!active){rattle?.(0);root.visible=false;if(fist)fist.visible=false;return;}
  fist??=makeFist(camera);
  rattle??=handleRattle(door,root);
  // Pause the contact pose only. The chase and the player's motion continue.
  const landed=swing>=punch.contact,blow=Math.min(total,landed?hits:hits+1);
  const stop=punch.stop(blow,total),age=swing-punch.contact-stop;
  const shown=landed&&age<0?hits-1:hits;
  const strong=heavy(blow,total),progress=(blow-1)/(total-3);
  const power=strong?1.395-.035*(total-blow):1+.14*progress;
  if(last!==shown||lastTotal!==total){
   damage(map,base,shown,total);
   last=shown;lastTotal=total;broken=shown===total?time:-1;
  }
  const t=broken<0?0:time-broken;
  root.visible=t<.65;shadow.visible=solid.visible=shown<total;debris.visible=shown===total;
  if(!root.visible){fist.visible=false;return;}
  const recoil=age>0&&age<.28?power*Math.exp(-age*13):0;
  rattle(recoil*Math.sin(age*99));
  // Limit inward travel at the door face, then let the centre spring out.
  const deflection=solid.visible?Math.min(.044,.084*recoil*Math.sin(age*57)):0;
  const sag=deflection*.73;
  if(bend!==deflection){
   bend=deflection;
   for(let i=0;i<verts.count;i++){
    verts.setY(i,flat.getY(i)-sag*flex[i]);
    verts.setZ(i,flat.getZ(i)-bend*flex[i]);
   }
   verts.needsUpdate=true;
   mark.position.set(.042,-.023-sag,.025-bend);
  }
  if(debris.visible){
   for(const [i,piece] of halves.entries()){
    const side=i*2-1;
    piece.position.set(side*t*.68,-.84*t-5.7*t*t,.88*t);
    piece.rotation.set((1.55+side*.31)*t,-side*t*1.24,side*t*2.64);
   }
  }
  const flight=debris.visible?t:age;
  const scatter=flight>=0&&flight<.32;
  const count=strong?chips.length-(total-blow):8+Math.round(4*progress);
  for(const [i,piece] of chips.entries()){
   piece.visible=scatter&&i<count;
   if(!piece.visible)continue;
   const u=flight,side=(i+hits)%2?1:-1;
   const size=(.51+.1*(i%5))*power*(1-ease((u-.21)/.11));
   piece.scale.setScalar(size);
   piece.position.set(side*(.026+u*power*(1.25+.31*(i%6))),
    .035+u*(.52+Math.sin(i*5+hits)*1.74-7.6*u),.045+u*(.43+.085*(i%7)));
   piece.rotation.set(i+25*u,i*10*u,i*.74+20*u);
  }
  dust.visible=scatter;
  if(scatter){
   dust.material.opacity=.94*(1-flight/.32)**1.15;
   for(let i=0;i<motes.count;i++){
    const phi=i*2.4+hits,radius=(.028+flight*(1.7+1.32*Math.sin(i*1.9+hits)))*power;
    motes.setXYZ(i,radius*Math.cos(phi),.026+radius*.65*Math.sin(phi)-2.9*flight**2,.04+flight*(.35+.1*(i%4)));
   }
   motes.needsUpdate=true;
  }
  root.updateMatrixWorld(true);
  const guard=ease(swing/.096)*(1-ease((swing-.493)/(punch.cooldown-.493)));
  fist.visible=guard>0;
  contact.opacity=0;
  if(!fist.visible)return;
  // Accelerate through the arc, with no ease-out before the knuckles land.
  const wind=ease((swing-.047)/.108)*(1-ease((swing-.155)/.094));
  const thrust=Math.max(0,Math.min(1,(swing-.164)/(punch.contact-.164)));
  const extend=thrust**2*(1-ease((age-.04)/.15));
  const away=1-extend,rest=1-guard;
  const arc=4*extend*away,outward=landed?0:arc;
  // The shoulder leads the hand. One hard jolt on contact, then the
  // opposite kick as the wood releases, with the knuckles still pinned.
  const lunge=ease((swing-.147)/.133)*(1-ease((age-.015)/.195));
  const slam=landed?power*(1-ease((swing-punch.contact)/stop)):0;
  const kick=recoil*Math.sin(age*76),side=blow%2?1:-1;
  camera.translateZ(.103*wind-.167*lunge-.038*slam+.117*kick);
  camera.rotateX(-.028*slam+.046*kick);
  camera.rotateY(.012*wind+side*(.01*slam+.021*recoil*Math.sin(age*97)));
  camera.rotateZ(-.018*wind+.012*lunge+.016*slam-.02*side*kick);
  if(solid.visible)contact.opacity=.95*extend**3;
  target.set(0,.005-sag,.113-bend).applyQuaternion(root.quaternion).add(root.position);
  const h=.48*Math.tan(camera.fov*Math.PI/360)/camera.zoom;
  const point=fist.position.copy(target).sub(camera.position).applyQuaternion(inverse.copy(camera.quaternion).invert());
  if(point.z>=0){fist.visible=false;return;}
  const reach=1+.365*extend-.09*wind-.046*slam-.069*kick;
  point.multiplyScalar(-.24*reach/point.z);
  point.x+=h*(Math.min(.39,camera.aspect*.29)*(away+.39*outward+.22*wind)+.24*rest);
  point.y+=h*(.15*outward-.031*arc-.14*away-.54*rest-.059*wind);
  fist.scale.setScalar(h*.585);
  fist.rotation.z=-.12+.26*extend-.12*outward-.08*rest-.14*wind+.049*slam+.145*kick;
  fist.updateWorldMatrix(true,false);
 }
 function dispose(){
  rattle?.(0);
  root.removeFromParent();
  root.traverse(o=>o.geometry?.dispose());
  map.dispose();wood.dispose();edge.dispose();shadow.material.dispose();
  contact.map.dispose();contact.dispose();
  splinter.dispose();dust.material.dispose();
  if(fist){fist.removeFromParent();fist.geometry.dispose();fist.material.map.dispose();fist.material.dispose();}
 }
 return {update,dispose};
}
