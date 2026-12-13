import {CanvasTexture,CylinderGeometry,DoubleSide,Group,Matrix4,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,Quaternion,RepeatWrapping,SphereGeometry,SRGBColorSpace,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// The painted goal lines run at 13.2°, slightly skewed from the apron in P55–56.
const yaw=13.2*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw),ox=-77.08,oz=-82.36;
const goals=[[-2.25,1],[-71.66,-1]],middle=21.03,half=3.8,turf=12.408,radius=.111;
const u=(x,z)=>(x-ox)*c+(z-oz)*s,v=(x,z)=>(z-oz)*c-(x-ox)*s-middle;

function texture(w,h,paint){
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;paint(canvas.getContext('2d'));
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;
 return map;
}

function fitGoals(model,group){
 // Remove only the old filled net and stays in the shared exterior batches.
 // Keep the original padded blue uprights and the painted pitch markings.
 const inverse=group.matrixWorld.clone().invert(),p=new Vector3();
 for(const id of ['228_228_216','216_216_204']){
  const part=model.getObjectByName('exterior_'+id+'@1');
  const g=part.geometry,a=g.attributes.position,ix=g.index.array,keep=[];
  const transform=new Matrix4().multiplyMatrices(inverse,part.matrixWorld),mask=new Uint8Array(a.count);
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(transform);
   if(p.y<-.035||p.y>2.5||Math.abs(p.z)>3.94)continue;
   if((p.x>-2.4&&p.x<-.54)||(p.x>-73.23&&p.x< -71.5))mask[i]=1;
  }
  for(let i=0;i<ix.length;i+=3){
   if(!mask[ix[i]]||!mask[ix[i+1]]||!mask[ix[i+2]])keep.push(ix[i],ix[i+1],ix[i+2]);
  }
  g.setIndex(keep);
 }
 const frame=[],nets=[],up=new Vector3(0,1,0);
 function tube(a,b,r){
  const start=new Vector3(...a),end=new Vector3(...b);
  const cylinder=new CylinderGeometry(r,r,start.distanceTo(end),r>.04?14:8);
  cylinder.applyQuaternion(new Quaternion().setFromUnitVectors(up,end.clone().sub(start).normalize()));
  const center=start.lerp(end,.5);
  frame.push(cylinder.translate(center.x,center.y,center.z));
 }
 function net(w,h,fn){
  const g=new PlaneGeometry(1,1,16,12),{position,uv}=g.attributes;
  for(let i=0;i<position.count;i++){
   const x=uv.getX(i),y=uv.getY(i);
   position.setXYZ(i,...fn(x,y));
   uv.setXY(i,x*Math.round(w/.117),y*Math.round(h/.117));
  }
  g.computeVertexNormals();nets.push(g);
 }
 for(const [line,dir] of goals){
  const back=line+dir*1.4,top=line+dir*.87;
  tube([line,2.405,-half],[line,2.405,half],.06);
  tube([back,.035,-half],[back,.035,half],.035);
  tube([top,2.31,-half],[top,2.31,half],.019);
  for(const z of [-half,half]){
   tube([line,0,z],[line,2.41,z],.058);
   tube([line,2.41,z],[top,2.31,z],.029);
   tube([top,2.31,z],[back,.035,z],.026);
   tube([line,.035,z],[back,.035,z],.035);
   tube([line,1.92,z],[top,2.31,z],.019);
   net(1.25,2.38,(x,y)=>[line+dir*x*(1.4-.53*y),.035+y*(2.37-.095*x),z+Math.sign(z)*.06*Math.sin(Math.PI*x)*Math.sin(Math.PI*y)]);
  }
  const bow=x=>Math.sin(x*Math.PI);
  net(half*2,2.34,(x,y)=>[back+dir*(.18*bow(x)*bow(y)-.53*y),.035+y*2.275-.055*bow(x)*y,(x*2-1)*half]);
  net(half*2,.88,(x,y)=>[line+dir*.87*y,2.405-y*.095-bow(x)*(.055*y+.046*bow(y)),(x*2-1)*half]);
 }
 const weave=texture(64,64,ctx=>{
  ctx.strokeStyle='#faf9eb';ctx.lineWidth=3.2;ctx.strokeRect(0,0,64,64);
 });
 weave.wrapS=weave.wrapT=RepeatWrapping;weave.anisotropy=4;
 const posts=new Mesh(mergeGeometries(frame),new MeshStandardMaterial({color:0xf6f4ed,roughness:.58,metalness:.14}));
 posts.name='운동장 · 골대 프레임';
 const netting=new Mesh(mergeGeometries(nets),new MeshStandardMaterial({map:weave,side:DoubleSide,roughness:1,transparent:true,depthWrite:false}));
 netting.name='운동장 · 골망';netting.material.forceSinglePass=true;
 group.add(posts,netting);
}

// Project the faces of a truncated icosahedron onto the leather. The three
// largest vertex projections identify the containing icosahedron triangle.
function football(){
 const phi=(1+Math.sqrt(5))/2,q=1/Math.hypot(1,phi),k=1/Math.sqrt(5),axes=[];
 for(const a of [-q,q])for(const b of [-q*phi,q*phi])axes.push([0,a,b],[b,0,a],[a,b,0]);
 const map=texture(512,256,ctx=>{
  const image=ctx.createImageData(512,256),pixels=image.data;
  for(let j=0;j<256;j++)for(let i=0;i<512;i++){
   const lon=(i+.5)*Math.PI/256,lat=(j+.5)*Math.PI/256;
   const x=Math.cos(lon)*Math.sin(lat),y=Math.cos(lat),z=Math.sin(lon)*Math.sin(lat);
   let a=-1,b=-1,d=-1;
   for(const axis of axes){
    const h=x*axis[0]+y*axis[1]+z*axis[2];
    if(h>a){d=b;b=a;a=h;}else if(h>b){d=b;b=h;}else if(h>d)d=h;
   }
   const scale=(1+2*k)/(a+b+d),tip=(a*scale-k)/(1-k)-2/3;
   const seam=tip>0?tip:Math.min(-tip,(d*scale-k)/(1-k));
   const n=(j*512+i)*4,value=(tip>0?30:240)*(.38+.62*Math.min(1,seam*61));
   pixels[n]=value;pixels[n+1]=value+2;pixels[n+2]=value+(tip>0?6:-6);pixels[n+3]=255;
  }
  ctx.putImageData(image,0,0);
 });
 const ball=new Mesh(new SphereGeometry(radius,40,24),new MeshStandardMaterial({map,roughness:.56}));
 ball.name='운동장 · 축구공';ball.userData.dmuLettering=true;ball.receiveShadow=true;
 ball.position.y=radius;ball.rotation.set(.3,.2,.6);
 const shade=texture(64,64,ctx=>{
  const g=ctx.createRadialGradient(32,32,1,32,32,32);
  g.addColorStop(0,'#07170bde');g.addColorStop(.52,'#07170b5c');g.addColorStop(1,'#07170b00');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
 });
 const shadow=new Mesh(new PlaneGeometry(.4,.36),new MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}));
 shadow.userData.dmuLettering=true;shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;
 const body=new Group();body.add(ball,shadow);body.position.x=-11.5;
 // Use live frustum bounds for both meshes as they roll away from kickoff.
 body.userData.dmuMovingBall=true;
 return {ball,body};
}

export function fitPitch(model,tools){
 const pitch=new Group();
 pitch.position.set(ox-s*middle,turf,oz+c*middle);pitch.rotation.y=-yaw;
 tools.group.add(pitch);pitch.updateMatrixWorld(true);fitGoals(model,pitch);
 const {body,ball}=football(),pos=body.position,axis=new Vector3();
 const start=pos.x;
 pitch.add(body);
 let vx=0,vz=0,last=0,match=null;
 function push(state,dx,dz){
  if(match?.locked||state.r!=='base'||Math.abs(state.y-turf)>.25)return;
  const x=pos.x-u(state.x,state.z),z=pos.z-v(state.x,state.z),r=Math.hypot(x,z);
  if(r>.48||r<.001)return;
  const toward=((c*dx+s*dz)*x+(c*dz-s*dx)*z)/(r*Math.hypot(dx,dz));
  if(!(toward>.06)||vx*x+vz*z>r*2.5)return;
  const power=(2.3+3.9*toward)*(match?.running?1.78:1);
  vx=x*power/r;vz=z*power/r;
  if(match){
   // Blend the boot's forward momentum into a direct strike. A glancing
   // touch still sends the ball off the side of the foot.
   const follow=power*toward/Math.hypot(dx,dz);
   vx=(vx+follow*(c*dx+s*dz))/(1+toward);
   vz=(vz+follow*(c*dz-s*dx))/(1+toward);
   match.kick();
  }else last=performance.now();
 }
 function spin(dx,dz){
  axis.set(dz,0,-dx);
  const distance=axis.length();
  if(distance)ball.rotateOnWorldAxis(axis.normalize(),distance/radius);
 }
 function step(dt){
  const oldX=pos.x,oldZ=pos.z;
  pos.x+=vx*dt;pos.z+=vz*dt;
  if(Math.abs(pos.z)>20.52){pos.z=Math.sign(pos.z)*20.52;vz*=-.52;}
  for(const [line,dir] of goals){
   const depth=(pos.x-line)*dir,side=Math.sign(pos.z),offset=Math.abs(pos.z)-half;
   if(depth<-.24)continue;
   const dist=Math.hypot(depth,offset);
   if(dist<.235&&dist>0){
    const nx=dir*depth/dist,nz=side*offset/dist,hit=Math.min(0,vx*nx+vz*nz);
    pos.x+=nx*(.235-dist);pos.z+=nz*(.235-dist);vx-=1.64*hit*nx;vz-=1.64*hit*nz;
   }else if(depth>0){
    // The ball can enter either goal, but cannot pass through the side nets.
    const inside=Math.abs(oldZ)<half;
    if(match&&inside&&depth>radius&&(oldX-line)*dir<=radius)match.goal();
    if(inside?offset>-radius:offset<radius){
     pos.z=side*(half+(inside?-radius:radius));vz*=-.32;
    }
    const limit=inside?1.27:1.05;
    if(depth>limit){
     pos.x=line+dir*limit;
     // The tensioned net returns the ball far enough to reach it again.
     vx=-dir*Math.max(inside?1.68:1.05,Math.abs(vx)*(inside?.36:.56));
    }
   }
  }
  spin(pos.x-oldX,pos.z-oldZ);
  const drag=Math.max(0,1-1.65*dt/(Math.hypot(vx,vz)||.001));
  vx*=drag;vz*=drag;
 }
 function advance(dt){
  if(!vx&&!vz)return false;
  const n=Math.ceil(dt*80);
  for(let i=0;i<n;i++)step(dt/n);
  body.updateMatrixWorld(true);
  return !!(vx||vz);
 }
 function update(){
  if(match||!vx&&!vz)return false;
  const now=performance.now(),dt=Math.min(.25,(now-last)*.001);last=now;
  return advance(dt);
 }
 // The game steps the same pitch on its pause-aware simulation clock.
 function setMatch(events){
  match=events;vx=vz=0;
  function roll(x,z){
   spin(x-pos.x,z-pos.z);pos.x=x;pos.z=z;body.updateMatrixWorld(true);
  }
  return {body,ball,advance,roll,start,stop(){vx=vz=0;},centre:(goals[0][0]+goals[1][0])/2};
 }
 function sample(state,x,z){
  if(Math.abs(state.y-turf)>.25)return;
  const a=u(x,z),b=Math.abs(v(x,z));
  if(b>half+.34)return;
  for(const [line,dir] of goals){
   const depth=(a-line)*dir;
   if(depth<-.34||depth>1.64)continue;
   if(Math.hypot(depth,b-half)<.34||depth>=0&&(Math.abs(b-half)<.23||depth>1.02))return null;
   if(depth>=-.34&&b<half)return turf;
  }
 }
 return model.userData.pitch={push,update,sample,setMatch};
}
