import {
 BufferGeometry, Color, DataTexture, DirectionalLight, DoubleSide, Float32BufferAttribute, Group,
 HemisphereLight, LinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera,
 PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderTarget
} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const delta=x=>Math.atan2(Math.sin(x),Math.cos(x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const point=({x,y,z,r})=>({x,y,z,r});
const TAU=Math.PI*2;

// Bind each copy independently. Rigs share the cheek and lip morph geometry,
// never a per-frame vertex buffer or the same expression.
function bindFace(head){
 const smile=head.children.find(o=>o.name.startsWith('미소'));
 const skin=head.children.find(o=>o.name.startsWith('머리')),mouth=head.getObjectByName('Gape');
 const pupils=head.children.filter(o=>o.name.includes('눈동자'));
 const whites=head.children.filter(o=>o.name.includes('흰자'));
 return (amount,yaw=0,pitch=0,contraction=amount,drop=0)=>{
  const t=clamp(amount);
  smile.visible=t<.035;mouth.visible=!smile.visible;
  mouth.morphTargetInfluences[0]=t*(1-drop);
  mouth.morphTargetInfluences[1]=t*drop;
  skin.morphTargetInfluences[0]=t;
  for(const white of whites)white.position.y=.429+.038*t;
  for(const pupil of pupils){
   pupil.position.x=.303*Math.sign(pupil.position.x)+.041*yaw;
   pupil.position.y=.433+.038*t-.052*clamp(pitch,-.55,.55);
   pupil.scale.setScalar(.94-.715*ease(contraction*1.3));
  }
 };
}

function morphShape(g,position){
 const original=g.attributes.position,normal=g.attributes.normal;
 g.setAttribute('position',position);g.deleteAttribute('normal');g.computeVertexNormals();
 (g.morphAttributes.normal??=[]).push(g.attributes.normal);
 (g.morphAttributes.position??=[]).push(position);
 g.setAttribute('position',original);g.setAttribute('normal',normal);
}

function openMouth(head){
 const skin=head.children.find(o=>o.name.startsWith('머리'));
 const p=skin.geometry.attributes.position,c=skin.geometry.attributes.color,cheeks=p.clone();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i)+skin.position.y,z=p.getZ(i);
  if(z<=0)continue;
  const socket=Math.hypot((Math.abs(x)-.323)/.236,(y-.43)/.236);
  const shade=1-.48*ease((1.27-socket)/.53);
  c.setXYZ(i,c.getX(i)*shade,c.getY(i)*shade,c.getZ(i)*shade);
  const u=x/.538;
  const gap=Math.abs(y-(.052+.265*u*u))-.157*Math.max(0,1-u*u);
  const sink=.57*ease((.065-gap+.034*ease((x-.08)/.1))/.105)*ease((1.06-Math.abs(u))/.14);
  cheeks.setZ(i,z*(1-sink));
 }
 morphShape(skin.geometry,cheeks);skin.updateMorphTargets();

 // The original coral smile stretches around both cheeks. Each loop wraps
 // around the opening, from the lower jaw through the lip to the dark throat.
 const profile=[
  [1,.016,-.243,0x19324a],[1,.055,-.174,0x365c74],[1,.071,-.090,0x5694b9],
  [1,.067,-.033,0x5a99bf],[1,.056,.005,0x4d7998],[1,.045,.022,0x39495e],
  [1,.037,.036,0x884e53],[1,.025,.043,0xb56a65],[1,.012,.037,0x743b41],
  [1,0,.026,0x411820],[.98,0,.011,0x56252b],[.945,0,-.004,0x210a11],
  [.912,0,-.017,0x301017],[.84,0,-.033,0x19060b],[.72,0,-.066,0x2e0911],
  [.55,0,-.096,0x10040a],[.42,0,-.129,0x1b060c],[.23,0,-.15,0x060204],[0,0,-.17,0x010103]
 ];
 const verts=[],wide=[],open=[],colors=[],stretched=[],indices=[],n=128;
 for(const [k,[radius,rim,depth,tint]] of profile.entries()){
  const color=new Color(tint),coral=new Color(k<4||k>10?tint:k===10?0xc1605c:0xf6a39f);
  for(let i=0;i<n;i++){
   const a=i*TAU/n,u=Math.cos(a),v=Math.sin(a);
   const fold=Math.sin(a*22+Math.sin(a*7)*1.5)+.5*Math.sin(49*a);
   const x=u*radius,y=v*radius,bulge=.002*radius*fold;
   verts.push(-.026+.145*x+.59*rim*u,.204+.037*x+.072*x*x+.002*y+.67*rim*v,
    .445+.023*x+depth*(k>=11?.073:.78)+.25*bulge);
   const px=.538*x+.47*rim*u,py=.052+.265*x*x+.157*y*Math.abs(v)+rim*v+bulge;
   const pz=.391+.037*y-.153*x*x+depth+bulge;
   wide.push(px,py,pz);
   // The mouth corners stay pinned as the lower lip pulls down past the chin.
   open.push(px,py-.127*(1-x**4)*(1-y),pz);
   const stain=1+.11*fold+.12*Math.sin(a*5);
   colors.push(coral.r,coral.g,coral.b);
   stretched.push(color.r*stain,color.g*stain,color.b*stain);
   if(k){
    const curr=k*n+i,next=k*n+(i+1)%n;
    indices.push(curr-n,next-n,curr,curr,next-n,next);
   }
  }
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(verts,3));
 g.setAttribute('color',new Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeVertexNormals();
 morphShape(g,new Float32BufferAttribute(wide,3));
 morphShape(g,new Float32BufferAttribute(open,3));
 const tint=new Float32BufferAttribute(stretched,3);
 g.morphAttributes.color=[tint,tint];
 const split=11*n*6;
 g.addGroup(0,split,0);g.addGroup(split,indices.length-split,1);
 const mouth=new Mesh(g,[new MeshStandardMaterial({vertexColors:true,roughness:.32,side:DoubleSide}),
  new MeshBasicMaterial({vertexColors:true,side:DoubleSide})]);
 mouth.name='Gape';head.add(mouth);
}

function shadow(){
 const size=64,bytes=new Uint8Array(size*size*4);
 for(let i=0;i<bytes.length/4;i++){
  const x=(i%size-31.5)/32,y=(Math.floor(i/size)-31.5)/32;
  bytes[i*4+3]=158*clamp(1-x*x-y*y)**2;
 }
 const map=new DataTexture(bytes,size,size);
 map.minFilter=map.magFilter=LinearFilter;map.needsUpdate=true;
 const mesh=new Mesh(new PlaneGeometry(1.95,1.33),new MeshBasicMaterial({map,transparent:true,depthWrite:false}));
 mesh.rotation.x=-Math.PI/2;mesh.position.y=.011;
 return mesh;
}

// A reflection belongs to the two moving glass leaves. Reproject the actor
// through each pane's current normal. Handles and mullions still write depth.
function glassReflection(renderer,bank){
 const group=new Group(),view=new OrthographicCamera(-1.2,1.2,2.2,-.2,.1,6);
 const image=new WebGLRenderTarget(384,384);
 const studio=new Scene(),key=new DirectionalLight(0xc1e7ff,1.3);
 key.position.set(-.8,1,.18);view.position.z=4;
 studio.add(key,new HemisphereLight(0xadcaed,0x52687c,.96));
 const material=new ShaderMaterial({
  uniforms:{face:{value:image.texture},source:{value:new Vector3()},strength:{value:0}},
  depthWrite:false,transparent:true,
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   varying vec3 glassPoint,glassNormal;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    glassPoint=world.xyz;
    glassNormal=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*world;
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <common>
   #include <logdepthbuf_pars_fragment>
   varying vec3 glassPoint,glassNormal;
   uniform vec3 source;
   uniform sampler2D face;
   uniform float strength;
   void main(){
    #include <logdepthbuf_fragment>
    vec3 ray=reflect(normalize(glassPoint-cameraPosition),normalize(glassNormal));
    if(ray.z<.03)discard;
    vec2 where=glassPoint.xy+ray.xy*(source.z-glassPoint.z)/ray.z;
    vec2 uv=.5+(where-source.xy)*vec2(-1.,1.)/2.4;
    if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))discard;
    vec4 ink=texture2D(face,uv);
    vec4 ghost=texture2D(face,uv+vec2(.008,.003));
    vec3 rgb=ink.rgb*vec3(.67,.88,1.05)+ghost.rgb*.11;
    float fade=strength*smoothstep(.04,.55,uv.y)*(.96+.04*sin(glassPoint.x*163.));
    gl_FragColor=vec4(rgb,fade*max(ink.a,.18*ghost.a));
    #include <colorspace_fragment>
   }`
 });
 for(const l of bank.leaves){
  const width=Math.abs(l.b[0]-l.a[0]);
  const pane=new Mesh(new PlaneGeometry(width-.08,2.23),material);
  pane.geometry.translate((l.b[0]-l.a[0])*.5,1.165,.014);
  pane.position.fromArray(l.a);pane.renderOrder=9;group.add(pane);
 }
 let last=-1;
 function draw(actor,player,time){
  const swing=ease(bank.t);
  group.visible=player.z>bank.center[2]&&swing<.37&&time<3.5;
  if(!group.visible)return;
  group.children.forEach((o,i)=>o.rotation.y=bank.leaves[i].angle*swing);
  material.uniforms.source.value.set(bank.center[0]+.54,bank.center[1]+1,bank.center[2]+1.54);
  material.uniforms.strength.value=.83*ease(time/.26)*(1-ease((time-2.55)/.91));
  if(time>=last&&time-last<1/30)return;
  last=time;
  const prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),color=renderer.getClearColor(new Color());
  studio.add(actor);
  try{
   renderer.setRenderTarget(image);renderer.setClearColor(0,0);renderer.render(studio,view);
  }finally{
   renderer.setRenderTarget(prev);renderer.setClearColor(color,alpha);
   studio.remove(actor);
  }
 }
 return {group,draw,dispose:()=>image.dispose()};
}

// Render the actual altered face, including its recessed mouth, onto the
// unlit glass of the phone. No duplicate portrait asset or extra WebGL context.
function portrait(renderer,head,amount=1){
 if(!renderer?.isWebGLRenderer||!head)return '';
 const size=512,scene=new Scene(),view=new PerspectiveCamera(33,1,.01,5);
 const face=head.clone(),rim=new DirectionalLight(0xb0dbff,2);
 bindFace(face)(amount);
 face.rotation.set(.031*amount,-.13*amount,.028*amount);face.position.set(.008*amount,-.396+.058*amount,0);
 rim.position.set(-.65,.19,-.28);view.position.z=2.68;
 const fill=new DirectionalLight(0xb1d9ff,.61);fill.position.set(1,-.4,.64);
 if(!amount){
  fill.position.set(-.48,.72,1);fill.color.setHex(0xfff8ef);fill.intensity=2.42;
 }
 scene.add(face,rim,fill,new HemisphereLight(0x97b1ca,0x1f2d40,.81));
 const target=new WebGLRenderTarget(size,size,{colorSpace:SRGBColorSpace});
 const prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),color=renderer.getClearColor(new Color());
 const pixels=new Uint8Array(size*size*4);
 try{
  renderer.setRenderTarget(target);renderer.setClearColor(0,0);
  renderer.render(scene,view);
  renderer.readRenderTargetPixels(target,0,0,size,size,pixels);
 }finally{
  renderer.setRenderTarget(prev);renderer.setClearColor(color,alpha);target.dispose();
 }
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d'),img=ctx.createImageData(size,size);
 for(let i=0;i<size;i++)img.data.set(pixels.subarray(i*4*size,(i+1)*4*size),(size-i-1)*4*size);
 ctx.putImageData(img,0,0);
 if(!amount)return canvas.toDataURL();
 // The inner and outer surfaces of the black cover glass give two faintly
 // offset reflections. Keep the mouth readable as the phone moves out of focus.
 ctx.globalAlpha=.17;ctx.globalCompositeOperation='lighter';ctx.drawImage(canvas,3,-2);
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 const glass=ctx.createLinearGradient(0,0,size,size*.4);
 for(const [stop,alpha] of [[0,0],[.23,.019],[.24,.067],[.37,.009],[.65,0],[.76,.026],[1,0]])
  glass.addColorStop(stop,'rgba(178,204,227,'+alpha+')');
 ctx.fillStyle=glass;ctx.fillRect(0,0,size,size);
 return canvas.toDataURL();
}

export function createNightMonster({scene,renderer,nav,rig,lifts,camera,route,blockedLine,atClosedDoor,tuning={},onEvent=()=>{}}){
 const root=new Group(),contact=shadow();
 const soles=[contact.clone(),contact.clone()];
 root.add(...soles);
 root.name='DonggraeNight';root.visible=false;root.add(contact);scene.add(root);
 let loading,actor,body,head,face,arms,sleeves,legs,reflection,disposed=false;
 function double(){
  const copy=actor.clone();
  copy.scale.setScalar(1.23);
  const face=bindFace(copy.getObjectByName('Head'));
  face(0);
  return {actor:copy,face,dispose:()=>copy.removeFromParent()};
 }
 function dispose(){
  disposed=true;hide();root.removeFromParent();reflection?.dispose();
  const resources=new Set();
  root.traverse(o=>{
   if(!o.isMesh)return;
   resources.add(o.geometry);
   for(const m of [o.material].flat()){
    resources.add(m);
    for(const t of Object.values(m))if(t?.isTexture)resources.add(t);
   }
  });
  for(const r of resources)r.dispose();
 }
 function load(){
  return loading??=new GLTFLoader().loadAsync(new URL('./donggrae.glb?v=b1c9d8e',location.href).href).then(({scene:asset})=>{
   actor=asset;body=asset.getObjectByName('Body');head=asset.getObjectByName('Head');
   arms=['ArmL','ArmR'].map(n=>asset.getObjectByName(n));
   // The arms are single pieces. Bow each elbow out and down around the jaw
   // while keeping the shoulder and cuff attached at both ends.
   sleeves=arms.map(arm=>{
    const sleeve=arm.children.find(o=>o.name.startsWith('긴팔'));
    const bent=sleeve.geometry.attributes.position.clone(),side=Math.sign(arm.position.x);
    for(let i=0;i<bent.count;i++){
     const arc=Math.sin(Math.PI*clamp(-(bent.getY(i)+sleeve.position.y)/.294));
     bent.setX(i,bent.getX(i)+side*.195*arc);
     bent.setZ(i,bent.getZ(i)-.214*arc);
    }
    morphShape(sleeve.geometry,bent);sleeve.updateMorphTargets();
    return sleeve;
   });
   legs=['LegL','LegR'].map(n=>asset.getObjectByName(n));
   head.position.y+=.043;
   for(const part of body.children)if(part.name.startsWith('셔츠')){
    part.position.y-=.063;part.position.z+=.007;
   }
   openMouth(head);
   const glint=new Mesh(new SphereGeometry(.006,8,6),new MeshBasicMaterial({color:0xbccbd3}));
   for(const child of head.children){
    if(child.name.includes('흰자')){
     child.material.emissive.setHex(0x222b32);
     child.material.roughness=.31;
    }
    if(!child.name.includes('눈동자'))continue;
    child.material.roughness=.21;
    const side=Math.sign(child.position.x);
    child.position.set(.303*side,.433,.514);
    child.rotation.set(.33,-.42*side,0);
    const shine=glint.clone();shine.position.set(-.016,.019,.014);child.add(shine);
   }
   face=bindFace(head);face(0);
   asset.scale.setScalar(1.23);root.add(asset);
   asset.traverse(o=>{
    if(o.material?.isMeshStandardMaterial&&!o.material.transparent)o.castShadow=o.receiveShadow=true;
   });
   if(disposed)dispose();
   else if(pos)show(pos,{mode:role,player:target});
  }).catch(error=>{loading=null;throw error;});
 }

 let role,mode='hidden',pos,spawn,target,path,door,doorWait,repath,sightCheck,seen,lost,age,clock;
 let stride,weight,turn,look,pitch,lean,grin,eyeYaw,eyePitch,catchStart,reach,hand,inspection;
 let exposure,watchDuration;
 let broken,clearFor,entrance,via;
 let hiddenTime=0,glanceAt=0,glanceEnd=0,patrolWait=0,inHall=false;
 function change(next,signal=next){
  if(mode===next)return;
  mode=next;age=0;
  if(next!=='chase'){broken=false;clearFor=0;}
  if(next==='stare')exposure=0;
  if(signal)onEvent(signal,point(pos));
 }
 function hide(){
  mode='hidden';role=null;root.visible=false;
  root.scale.setScalar(1);
  if(actor&&actor.parent!==root)root.add(actor);
  if(reflection)reflection.group.visible=false;
  pos=target=spawn=path=entrance=via=null;
  hiddenTime=glanceAt=glanceEnd=patrolWait=0;inHall=false;
 }
 function show(p,{mode:action='stare',player}={}){
  if(!p)return hide();
  hide();role=action;mode='idle';pos=point(p);
  spawn=point(pos);
  turn=Number.isFinite(p.yaw)?(Math.PI-p.yaw):player?angle(pos,player):0;
  if(player&&(role==='chase'||role==='field'||role==='ambush'))turn=angle(pos,player);
  if(role==='glass')turn=Math.PI;
  if(role==='reflection')turn=0;
  target=player&&role!=='hunt'?point(player):null;
  if(role==='watch'){
   target=p.to??null;
   if(target){
    turn=angle(pos,target);
    watchDuration=Math.max(.2,p.duration??2);
   }else if(player)turn=angle(pos,player);
  }
  clock=age=lost=doorWait=repath=sightCheck=stride=weight=look=pitch=lean=grin=inspection=0;
  exposure=clearFor=0;broken=false;
  reach=eyeYaw=eyePitch=0;hand=1;door=catchStart=null;seen=false;path=[];
  root.visible=true;root.position.copy(pos);root.rotation.set(0,turn,0);
  if(!body)return;
  actor.scale.setScalar(1.23);
  contact.visible=soles[0].visible=soles[1].visible=role!=='reflection';
  if(role==='reflection'){
   const bank=rig?.list().find(d=>d.id==='h3-plaza');
   if(!bank||!renderer?.isWebGLRenderer)return hide();
   if(!reflection){reflection=glassReflection(renderer,bank);root.add(reflection.group);}
   actor.removeFromParent();
  }
  if(role==='warning')warn();
  else change(role==='field'?'chase':['lift','glass','corridor','ambush'].includes(role)?'stare':role,role==='stare'?'stare':null);
  pose(0,0,player);
 }
 function warn(sound){
  if(!pos||mode==='catch'||mode==='chase'||role==='barrier')return;
  if(role==='inspect'||role==='watch')role='hunt';
  // A scripted noise gives one last known point, never a view through a wall.
  if(sound){target=point(sound);path=[];repath=0;lost=0;}
  change('warning','tilt');
 }
 function inspect(goal){
  if(!pos||!goal)return;
  role='inspect';target=point(goal);path=[];door=null;seen=false;
  age=inspection=doorWait=repath=sightCheck=lost=0;
  change('search',null);
 }
 function hear(p){
  if(!pos||role==='inspect'||role==='barrier'||!['hunt','search','retreat'].includes(mode))return false;
  if(p.r&&p.r!==pos.r||Math.abs(pos.y-p.y)>1.5||dist(pos,p)>12)return false;
  // A door handle may be about a metre above its floor. Its sound gives the
  // last known position only, never line of sight or the player's next step.
  target={x:p.x,y:p.r?p.y:pos.y,z:p.z,r:p.r??pos.r};
  path=[];door=null;doorWait=lost=repath=sightCheck=0;
  change('hunt',null);
  return true;
 }
 // Walk layers can change before the player's foot crosses the panel.
 // Work from the actual side of the pursuer, even on diagonal approaches.
 function doorSide(d,offset,r){
  const [x,y,z]=d.center,{a,b}=d.leaves[0],dx=b[0]-a[0],dz=b[2]-a[2];
  const k=offset*Math.sign((x-pos.x)*dz-(z-pos.z)*dx||1)/Math.hypot(dx,dz);
  return {x:x-k*dz,y,z:z+k*dx,r};
 }
 // The player has already cleared and shut this gate. Keep the pursuer on
 // their original side, including while the physical leaf is still moving.
 function barrier(p){
  if(!p||!pos||mode==='catch'||['barrier','glass','lift','inspect','reflection'].includes(role)||role==='watch'&&!p.door)return false;
  role='barrier';seen=false;path=[];door=entrance=via=null;
  age=doorWait=repath=lost=clearFor=0;
  // Stand in front of the handles, outside the swing of the opening leaves.
  const pane={x:p.x,y:pos.y,z:p.z,r:pos.r};
  target=p.door?{...doorSide(p.door,1.19,pos.r),door:pane}:pane;
  // The 1F gate is just around a shelf. A straight run into the shelf
  // would stop the footsteps before they reached the gate.
  if(dist(pos,target)<12)path=route?.path(pos,target,12)||[];
  change('chase',null);
  return true;
 }
 // Follow the actual threshold when a player slips inside or reopens a
 // barrier. A doorway is the only clue across nav layers, never a wall.
 function resume(player,d){
  if(!pos||mode==='catch'||Math.abs(player.y-pos.y)>1.8)return false;
  role='chase';seen=broken=false;path=[];door=entrance=via=null;
  lost=doorWait=repath=clearFor=sightCheck=0;
  target=point(player);
  if(d?.goal&&pos.r!==player.r){
   entrance={door:d,until:clock+9,from:doorSide(d,1,pos.r),to:doorSide(d,-1,player.r)};
   if(dist(pos,entrance.from)<.53)entrance.from=null;
   target=entrance.to;
  }
  change('chase');return true;
 }
 function calm(){
  if(!pos||mode==='catch')return;
  change('stare',null);lost=0;path=[];
 }
 function caught(){
  if(!pos||mode==='catch')return;
  if(camera){
   const local=new Vector3().copy(pos).sub(camera.position).applyQuaternion(camera.quaternion.clone().invert());
   catchStart={side:Math.sign(local.x)||1,front:local.z<-.28,grin,arms:arms.map(a=>a.rotation.x)};
  }
  change('catch');
 }
 function behind(player,distance=6){
  let best=null;
  for(const a of [0,.34,-.34,.69,-.69,1.06,-1.06,1.35,-1.35,1.49,-1.49]){
   const step=point(player),dx=-Math.sin(player.yaw+a)*.1,dz=Math.cos(player.yaw+a)*.1;
   for(let i=0;i<distance*10&&nav.advance(step,dx,dz,false);i++);
   if(dist(step,player)>=Math.min(2.45,distance-.05)){
    // A valid player capsule can still leave the mascot's head in a wall.
    // Walk back along the same tested segment until the shoulders fit.
    const clear=point(step);
    for(let i=0;i<10;i++){
     if([[-.43,0],[.43,0],[0,.43],[0,-.43]].every(([x,z])=>nav.advance(point(clear),x,z,false))){
      if(dist(clear,player)>.78*distance)return clear;
      if(!best||dist(clear,player)>dist(best,player))best=clear;
      break;
     }
     if(dist(clear,player)<2.55||!nav.advance(clear,-dx,-dz,false))break;
    }
   }
  }
  return best;
 }
 function visible(player,crouching=false){
  if(pos.r!==player.r||Math.abs(pos.y-player.y)>2||rig?.blocks(pos,player)||lifts?.blocks(pos,player))return false;
  return !blockedLine?.({x:pos.x,y:pos.y+1.4,z:pos.z},{x:player.x,y:player.y+(crouching?.76:1.34),z:player.z});
 }
 function stepTo(goal,speed,dt,slide=path.length>0){
  if(!goal||dist(pos,goal)<.055)return 0;
  const bend=Math.abs(delta(angle(pos,goal)-turn));
  const length=dist(pos,goal),step=Math.min(length,speed*dt*(1-.4*ease((bend-.5)/1.3))),old=point(pos);
  const x=(goal.x-pos.x)*step/length,z=(goal.z-pos.z)*step/length;
  const next=point(pos);
  // A grid diagonal can graze the inside of a corner between samples.
  // On a planned detour allow the same wall slide as the player.
  if(!nav.advance(next,x,z,slide)||lifts?.blocks(pos,next))return 0;
  // A swinging door can stop a wide face before the walker's much smaller
  // collision disk reaches the threshold. The real leaf must open first.
  if(step>0&&rig?.blocks(pos,{...next,x:next.x+x*.41/step,z:next.z+z*.41/step}))return 0;
  Object.assign(pos,point(next));
  const heading=angle(old,pos);
  turn+=delta(heading-turn)*(1-Math.exp(-dt*8));
  return dist(old,pos);
 }
 function pursue(dt,speed,waypoint=null){
  if(waypoint!==via){via=waypoint;path=[];repath=0;}
  const goalPoint=via||target;
  if(!goalPoint)return 0;
  repath-=dt;
  while(path.length&&dist(pos,path[0])<.12)path.shift();
  // Keep the corners of a valid detour while the target runs ahead. A
  // moving target only invalidates the last leg, not the bend ahead of us.
  if(path.length&&(path.length===1||pos.r==='base')&&repath<=0&&dist(path[path.length-1],goalPoint)>1.2)path=[];
  if(!path.length&&dist(pos,goalPoint)<.055)return 0;
  const goal=path[0]||goalPoint;
  const moved=stepTo(goal,speed,dt);
  if(moved){door=null;doorWait=0;return moved;}
  if(role!=='barrier'&&atClosedDoor&&rig?.blocks(pos,goal)){
   const panel=rig.nearest({...pos,yaw:Math.PI-angle(pos,goal)},0,blockedLine);
   if(panel&&!panel.goal){
    if(panel!==door){
     door=panel;doorWait=0;
     const [x,,z]=door.center;
     hand=Math.sign((x-pos.x)*Math.cos(turn)-(z-pos.z)*Math.sin(turn))||1;
    }
    turn+=delta(angle(pos,goal)-turn)*(1-Math.exp(-dt*6));
    if((doorWait+=dt)>.96){atClosedDoor(panel);doorWait=0;}
    return 0;
   }
  }
  door=null;doorWait=0;
  if(repath<=0){
   repath=.36;
   // Use the walkable edges of the two raised beds by the clock tower
   // only if the direct step failed. stepTo still sweeps
   // every move and a blocked crossing falls back to ordinary pathfinding.
   if(!via&&!path.length&&pos.r==='base'&&target.r==='base'){
    if(pos.x> -26.6&&pos.x< -23&&pos.z> -52.65&&pos.z< -42&&target.x> -23&&target.z< -51){
     path=[{x:-26.84,z:-52.62},target];
     return 0;
    }
    if(pos.x> -15&&pos.x< -13.5&&pos.z> -57.29&&pos.z< -55.5&&target.x> -10&&target.z< -59){
     path=[{x:-13.45,z:-57.29},{x:-11.35,z:-57.29},target];
     return 0;
    }
   }
   path=route?.path(pos,goalPoint,clamp(dist(pos,goalPoint)+1,12,26))||[];
  }
  return 0;
 }
 // The glazed partition is narrower than the turns at either end. Line up
 // with the free lane before crossing, including on the return to the shrub.
 const glass=rig?.list().find(d=>d.id==='h8-hall-right');
 const hallSide=route.lobby(1.14,-10.9),shopSide=route.lobby(1.14,-6.5);
 function throughGlass(){
  if(!glass||!target)return null;
  const [x,,z]=glass.center,dx=(shopSide.x-hallSide.x)/4.4,dz=(shopSide.z-hallSide.z)/4.4;
  const depth=(target.x-x)*dx+(target.z-z)*dz,side=Math.sign(depth);
  const here=side*((pos.x-x)*dx+(pos.z-z)*dz);
  if(here>1.44||Math.abs(depth)<.02)return null;
  const offAxis=Math.abs((pos.x-x)*dz-(pos.z-z)*dx);
  if(here<0&&Math.hypot(pos.x-x,pos.z-z)<2.5&&!glass.goal)atClosedDoor?.(glass);
  if(here< -1.3&&(here<(side>0?-1.92:-2.85)||offAxis>.38))return side>0?hallSide:shopSide;
  return Math.abs(depth)>1.44?(side>0?shopSide:hallSide):null;
 }
 const facing=(player,d,crouching)=>d<.8||d<(crouching?11:17)&&Math.abs(delta(angle(pos,player)-turn-look))<(crouching?.86:1.04);
 function patrolHall(dt,player,running,moving,crouching,concealed){
  const d=dist(pos,player);
  // A passing glance only becomes a chase if the actual face is turned
  // towards a clear sightline. A sound gives a location, not a live lock.
  if(!concealed&&facing(player,d,crouching)&&visible(player,crouching)){
   lost=sightCheck=repath=0;path=[];seen=true;target=point(player);change('chase');
   return 0;
  }
  if(!concealed&&moving&&!crouching&&d<(running?5.2:2.4)){
   target=point(player);change('hunt',null);
  }
  if(!glanceAt)glanceAt=clock+1.55+Math.random()*2.15;
  if(clock>=glanceAt){
   glanceEnd=clock+.45+Math.random()*.44;
   glanceAt=glanceEnd+1.7+Math.random()*2.7;
  }
  if(!concealed&&mode==='search'&&clock<glanceEnd){
   turn+=clamp(delta(angle(pos,player)-turn),-dt*3.6,dt*3.6);
   return 0;
  }
  if(!target||dist(pos,target)<.24||age>13){
   if(target&&age<=13&&(patrolWait-=dt)>0)return 0;
   const away=dist(pos,route.targets.escape)<5.2;
   target=away?route.lobby(-2.78+Math.random()*.88,-1.38-Math.random()*.83)
    :route.lobby(-2.93+Math.random()*.95,-15.72-Math.random()*2.98);
   patrolWait=(away?1.35:.23)+Math.random()*.52;
   change('search',null);
   age=repath=0;path=[];
  }
  return pursue(dt,mode==='hunt'?3.05:2.48,throughGlass());
 }
 function move(dt,player,running,moving,boarding,crouching,finalChase,concealed){
  const d=dist(pos,player);
  inHall=finalChase;
  hiddenTime=finalChase&&concealed?hiddenTime+dt:0;
  if(role==='reflection'||role==='lift'||role==='glass')return 0;
  // The study door unlocks its walk strip as the glass swings open.
  // Keep the actor inside until the next step really clears the doorway.
  if(role==='watch'){
   if(target){
    const t=ease(age/watchDuration);
    const dx=spawn.x+(target.x-spawn.x)*t-pos.x,dz=spawn.z+(target.z-spawn.z)*t-pos.z;
    if(!nav.advance(pos,dx,dz,false))return 0;
    if(t===1)target=null;
    return Math.hypot(dx,dz);
   }
   turn+=clamp(delta(angle(pos,player)-turn),-dt*1.8,dt*1.8);
   return 0;
  }
  if(role==='barrier'){
   if(mode==='chase'){
    if(!broken&&age>=.3){broken=true;onEvent('breakSight',point(pos));}
    const gap=dist(pos,target),stop=target.door?.08:.77;
    while(path.length&&dist(pos,path[0])<.12)path.shift();
    const moved=gap>stop+.01&&age<2.45?stepTo(path[0]||target,Math.min(tuning.chase??6.1,(gap-stop)/dt),dt):0;
    // Re-sample once if a shortened path clips the corner of the stairwell.
    if(!moved&&gap>1.85&&gap<12&&age<2.45&&!repath){
     repath=1;path=route?.path(pos,target,12)||[];
     if(path.length>1)return 0;
    }
    if(!moved&&age>=.33){
     if(gap<1.85){target.hit=true;onEvent('impact',point(pos));}
     change('search');
    }
    return moved;
   }
   if(mode==='search'&&!target.door&&age>3.15){target=spawn;path=[];change('retreat','lost');}
   return mode==='retreat'?pursue(dt,1.48):0;
  }
  // The desk sequence owns the reveal. A footstep or a clear ray underneath
  // the desk must never redirect this actor away from the scripted mark.
  if(role==='inspect'){
   if(dist(pos,target)>.16)return pursue(dt,1.78);
   inspection+=dt;
   turn+=delta(angle(pos,player)-turn)*(1-Math.exp(-dt*3.7));
   return 0;
  }
  if(entrance){
   if(entrance.door.goal&&clock<entrance.until&&player.r===entrance.to.r&&pos.r!==player.r&&Math.abs(pos.y-player.y)<1.8){
    if(entrance.from&&dist(pos,entrance.from)<.19)entrance.from=null;
    return pursue(dt,tuning.chase??6.1,entrance.from);
   }
   if(pos.r===player.r)target=point(player);
   entrance=null;path=[];sightCheck=0;
  }
  const checking=hiddenTime>=15;
  if(checking&&mode!=='chase'){
   path=[];target=point(player);lost=sightCheck=repath=0;change('chase');
  }
  if(finalChase&&(mode==='search'||mode==='hunt'))return patrolHall(dt,player,running,moving,crouching,concealed);
  const field=role==='field'&&pos.r==='base'&&player.r==='base'&&Math.abs(pos.y-player.y)<1.8;
  // A completed escape earns a search at the last sighting. Footsteps on
  // the other side of a corner must not silently restart the same chase.
  // Walking back into reach still exposes the player.
  if(mode==='search'&&lost>=(tuning.loss??2)&&d>3.25){
   if(age>4){target=spawn;path=[];change('retreat','lost');}
   return pursue(dt,1.17);
  }
  const heard=!concealed&&moving&&!crouching&&pos.r===player.r&&d<(running?15:7)&&Math.abs(player.y-pos.y)<1.5;
  sightCheck-=dt;
  if(sightCheck<=0||d<1.25||finalChase&&seen&&!facing(player,d,crouching)){
   // On the pitch a runner is visible from the opposite gate. A brief
   // obstruction can hide their silhouette but not their footsteps.
   const range=mode==='chase'?Infinity:role==='corridor'?30:12;
   seen=checking||!concealed&&(field||d<=range)&&(!finalChase||facing(player,d,crouching))&&visible(player,finalChase&&crouching);
   // At the last known corner, a fresh footfall gives a new bearing. It
   // never counts as sight or extends the time the player needs to escape.
   const footfall=mode==='chase'&&heard&&target&&dist(pos,target)<1.1;
   if(seen||field&&moving||footfall)target=point(player);
   sightCheck=.092;
  }
  // A one-frame glimpse through the end of a shelf shouldn't reset the
  // getaway timer. Require a clear view again before resuming the chase.
  clearFor=seen?clearFor+dt:0;
  if(seen&&(!broken||clearFor>=.19||d<1.8)||field&&(moving||target&&dist(pos,target)>1.2)){
   lost=0;
   if(broken){broken=false;onEvent('reacquired',point(pos));}
  }else{
   lost+=dt;
   if(mode==='chase'&&!broken&&lost>=.3){broken=true;onEvent('breakSight',point(pos));}
  }
  if(mode==='hunt'||mode==='search'||mode==='retreat'){
   if(seen){path=[];change('stare');}
   else if(heard){target=point(player);change('hunt',null);}
   else if(mode==='hunt'&&lost>2.6&&(!target||dist(pos,target)<.25))change('search');
  }
  if(mode==='stare'){
   if(!seen){
    if(role!=='ambush'&&lost>.42)change('hunt',null);
    return 0;
   }
   // Keep the aisle clear. The smile follows a crouching player until
   // the encounter's exit cue. Running always breaks that protection.
   turn+=clamp(delta(angle(pos,player)-turn),-dt*3.2,dt*3.2);
   if(!moving||crouching&&!running){exposure=0;return 0;}
   exposure+=dt;
   if(running||d<3.65||exposure>.6+.34*(tuning.warning??.9))warn();
  }
  if(mode==='warning'){
   if(seen&&age>.22)turn+=clamp(delta(angle(pos,target)-turn),-dt*3,dt*3);
   if(age>=(tuning.warning??.9)){change('chase');lost=0;path=[];sightCheck=0;}
  }
  if(mode==='chase'){
   if(lost>=(concealed?1.05:finalChase&&crouching?.08:tuning.loss??2)){
    if(finalChase){
     // Listen where sight was lost, rather than following a silent player
     // through cover or instantly turning onto the next patrol leg.
     target=crouching&&!concealed?point(pos):null;
     path=[];via=null;patrolWait=target?.8+Math.random()*.6:0;
     glanceEnd=glanceAt=0;
    }
    change('search');return 0;
   }
   // Recheck both ends of the last step. Never accept a cached line of sight
   // as a capture across glass, a newly closed leaf, or another walk layer.
   const touches=()=>(!concealed||checking)&&age>=.14&&pos.r===player.r&&Math.hypot(pos.x-player.x,pos.y-player.y,pos.z-player.z)<=.85
    &&visible(player,finalChase&&crouching)&&(dist(pos,player)<.02||nav.advance(point(pos),player.x-pos.x,player.z-pos.z,false));
   if(touches()){caught();return 0;}
   const stands=field&&target?.x< -130&&target.z< -95.4&&pos.x< -121;
   const chase=finalChase?tuning.chase-1.8:tuning.chase??6.1,boost=field?8.4*ease((d-10)/6):0;
   // Recover ground lost at the rail, then ease back just above sprint pace
   // so a clean run leaves time to operate the rear door.
   const approach=Math.min(5.5,chase-.35);
   const pace=stands?approach+(chase-approach)*ease((d-5.1)/1.8)+1.4*ease((d-6.2)/3):chase;
   const rush=(pace+boost)*(.22+.78*ease(age/Math.max(.1,tuning.launch??.5)));
   // Listen at the blind turn as the car approaches. Keep sight, sound
   // and the search timer live, even during the guaranteed boarding window.
   const speed=boarding>0?Math.min(rush,Math.max(.26,(d-2.45)/boarding)):rush;
   // Steer past the post outside hall 4 and both ends of the hall 6 stair.
   // The straight line to the player cuts through the stands' railing.
   const waypoint=field&&pos.x> -81&&target?.x< -81?{x:-81.15,z:-80.3}
    :stands&&pos.x> -140&&pos.z> -95.35?{x:-135.14,z:-95.5}
    :stands&&pos.x> -140&&target.z< -99.2&&pos.z> -99.23?{x:-134.27,z:-99.4}:null;
   const moved=waypoint&&stepTo(waypoint,speed,dt,true)||pursue(dt,speed,finalChase?throughGlass():null);
   if(touches())caught();
   return moved;
  }
  if(mode==='search'&&age>4){target=spawn;path=[];change('retreat','lost');}
  if(mode==='hunt'||mode==='search'||mode==='retreat')return pursue(dt,mode==='hunt'?2.18:1.17);
  return 0;
 }

 function pose(dt,moved,player,crouching=false){
  const rush=mode==='chase',grab=mode==='catch',glass=role==='reflection',booth=role==='glass';
  const warning=mode==='warning',still=!moved;
  const phase=stride;
  const runningStride=role==='field'&&dt?Math.max(1.04,moved/dt/5.6):1.04;
  stride+=moved*Math.PI/(rush?runningStride*1.76:.72);
  const wave=Math.cos(stride),breath=Math.sin(clock*1.91+.24*Math.sin(clock*1.17));
  if(Math.floor(phase/Math.PI)!==Math.floor(stride/Math.PI))onEvent('step',point(pos));
  weight+=clamp((still?0:1)-weight,-dt*5.3,dt*6.3);
  const stalking=mode==='stare'&&!booth&&role!=='lift';
  const swing=wave*weight*(rush?1.17:stalking||mode==='hunt'||role==='watch'?.61:.49);
  const search=mode==='search',peering=search&&role==='inspect';
  const hit=role==='barrier'&&search&&target.hit;
  const flinch=hit?Math.sin(Math.PI*clamp(age/.39)):0;
  const tracking=search||mode==='retreat'||mode==='hunt'||rush&&!seen||stalking&&!seen;
  const glance=inHall&&search&&clock<glanceEnd&&hiddenTime===0;
  const focus=tracking&&!glance&&!(peering&&inspection)?via||target?.door||target:player;
  // Keep the planted palm facing the pane. Only the head and eyes follow
  // lateral movement, so a sidestep cannot pull the wrist through the glass.
  const press=booth?ease((clock-.04)/.54):0;
  const againstPane=press*clamp(pos.z-1.24-.825,0,.69);
  const heading=focus&&dist(pos,focus)>.16?delta(Math.atan2(focus.x-pos.x,focus.z-pos.z+againstPane)-turn):0;
  // Stop twice to listen. The eyes settle on each new bearing before the neck.
  const stoop=peering?ease((inspection-.14)/.86):0;
  const scan=peering?.21*Math.sin(inspection*3.2)*stoop:search&&!inHall?.9*ease((age-.16)/.32)-1.8*ease((age-1.17)/.46)
   +1.2*ease((age-2.54)/.38)-.3*ease((age-3.42)/.33):0;
  const gaze=glass?.52:1;
  // First the pupils acquire the moving target, then the head, then the
  // shoulder line. Limit the arc past the shoulder instead of spinning around.
  const desired=clamp((heading+scan)*gaze,-1.06,1.06);
  if(booth&&!dt)look=desired;
  look+=(desired-look)*(1-Math.exp(-dt*(rush?19:6.4)));
  const up=focus?Math.atan2(pos.y-focus.y-(booth?.29:.16)+(crouching&&focus===player?.55:0),Math.max(.8,dist(pos,focus))):0;
  const elevation=up*gaze+.87*stoop;
  pitch+=(clamp(elevation,-.32,.79)-pitch)*(1-Math.exp(-dt*7));
  // The pupils contract first. Shoulders draw back, the smile stretches,
  // then the whole body crouches for the last beat before the sprint.
  const cue=warning?age/(role==='lift'?3:tuning.warning??.9):0;
  const recoil=booth?0:ease(cue/.19)*(1-ease((cue-.22)/.32));
  const brace=booth?0:warning?ease((cue-.34)/.46):rush?1-ease(age/.28):0;
  const lunge=rush&&seen?ease((2.28-dist(pos,player))/1.42):0;
  const windup=.22*brace-.088*recoil+.23*stoop+.15*press-.19*flinch+
   (rush?.21*weight:stalking?.095*ease(age/.28)+.015*breath:booth?.004*breath:.022*breath);
  lean+=(windup-lean)*(1-Math.exp(-dt*12));
  reach+=((door&&!door.goal?ease(doorWait/.5):0)-reach)*(1-Math.exp(-dt*12));
  // Head pivots on its neck, the torso follows the new direction more slowly.
  const landing=weight*Math.pow(Math.abs(wave),6);
  body.rotation.set(lean,-swing*(rush?.175:.148)+.18*scan-hand*.17*reach,.053*swing-.042*brace-.043*press);
  // The round shoes shorten the effective leg as it swings. Drop the hip
  // on impact so the forward sole actually lands with each audible step.
  body.position.y=.006+.003*breath+weight*(rush?.028-.069*wave*wave:.017*(1-wave*wave))
   -landing*(rush?.025:.004)-.064*brace-.074*stoop;
  body.position.x=.041*swing+.079*stoop*Math.sin(inspection*2.4);
  head.position.z=press*(.045-.104*ease(Math.abs(look)/.42));
  head.rotation.set(pitch-lean*.88+.009*breath+.027*landing,look+.092*swing,.043*press+.009*Math.sin(clock*1.63),'YXZ');
  const flick=Math.sin(clock*9.95)*Math.pow(Math.max(0,Math.cos(clock*2.9)),9);
  eyeYaw+=(clamp((heading+scan-look)*2.2+.14*flick,-1,1)-eyeYaw)*(1-Math.exp(-dt*28));
  eyePitch+=(elevation-pitch-eyePitch)*(1-Math.exp(-dt*23));
  const drop=grab?ease((age-.28)/1.68):0;
  if(grab)grin=catchStart.grin+(1-catchStart.grin)*ease(age/.77);
  else if(role==='barrier'&&target.door)grin=hit?Math.max(0,grin-dt*2.9):1;
  else if(rush||hit&&age<.39)grin=1;
  else if(warning)grin=ease((cue-.035)/.645);
  else if(glass)grin=ease((age-.38)/.72);
  else grin=Math.max(0,grin-dt*1.8);
  face(grin,eyeYaw,eyePitch,warning?ease(cue/.36):grin,drop);
  for(let i=0;i<2;i++){
   const sign=i?1:-1;
   const lift=weight*Math.max(0,Math.sin(stride)*sign);
   legs[i].rotation.x=swing*sign-lean;
   legs[i].rotation.z=sign*.13*brace;
   legs[i].position.y=.261+.064*brace+.074*stoop+.057*lift-(rush?.005:.018)*weight*(1-wave*wave);
   const grip=hand===sign?reach:0;
   const palm=i?press:0;
   sleeves[i].morphTargetInfluences[0]=grab?ease(age/.45):0;
   arms[i].scale.set(1+.13*palm,1+.54*palm,1+.13*palm);
   arms[i].rotation.set(-swing*sign*1.39*(1-lunge)-.035*breath*(1-palm)-.26*weight+.43*brace-1.95*grip-1.42*lunge-1.94*palm-1.51*flinch,
    .13*swing-sign*.41*grip,sign*(.037+.21*weight+.34*brace+.18*recoil+.19*palm));
   const sole=soles[i];
   sole.position.set(sign*.157+body.position.x+.28*legs[i].rotation.z,.014,-sign*swing*.194);
   sole.scale.set(.29-.075*lift,.39-.14*lift,1);
  }
  contact.position.z=.094*weight;contact.scale.set(.94,1+.19*weight,1);
  root.position.copy(pos);root.rotation.set(0,turn,0);
  root.position.z-=againstPane;
  if(glass){
   root.position.set(0,0,0);
   reflection.draw(actor,player,clock);
  }
  if(grab&&catchStart){
   // The arms wrap around the lens, then the camera passes the lip plane.
   // Stage this inside the player's clearance, even against a wall.
   contact.visible=soles[0].visible=soles[1].visible=false;
   const {side,front}=catchStart,turnIn=ease(age/.5),grip=ease((age-.52)/.32);
   const pull=ease((age-.74)/1.26),bite=ease((age-1.82)/.87);
   const fit=1-(1-Math.min(1,camera.aspect))*(1-pull),scale=.2;
   head.rotation.set(-lean-.115+.16*drop,-side*.29*(1-turnIn),side*(.14-.21*pull+.07*bite));
   for(let i=0;i<2;i++){
    const reach=ease((age-i*.064)/.69),sign=i?1:-1;
    arms[i].rotation.set(catchStart.arms[i]*(1-reach)-(1.87-.075*grip+.055*pull)*reach,0,sign*(.17-.24*grip));
    arms[i].scale.set(1+.3*reach,1+2.1*reach,1+.3*reach);
   }
   root.scale.setScalar(scale*fit);
   root.quaternion.copy(camera.quaternion);
   root.position.set(0,0,0);root.updateMatrixWorld(true);
   const mouth=new Vector3(0,.052-.127*drop,.391).applyMatrix4(head.matrixWorld);
   root.position.set(side*(front?.16:1.24)*(1-turnIn)*fit,-.17*(1-pull)*fit,-1.49+.38*grip+.27*pull+.865*bite)
    .multiplyScalar(scale).applyQuaternion(camera.quaternion).add(camera.position).sub(mouth);
  }
  root.updateMatrixWorld(true);
 }
 function update(dt,player,{moving=false,running=false,safe=false,boarding=0,crouching=false,finalChase=false,concealed=false}={}){
  if(!pos||!body)return;
  const frozen=safe&&mode!=='catch'&&role!=='lift'&&role!=='reflection'&&role!=='inspect'&&role!=='watch';
  if(frozen)return;
  clock+=dt;age+=dt;
  const moved=mode==='catch'?0:move(dt,player,running,moving,boarding,crouching,finalChase,concealed);
  if(pos)pose(dt,moved,player,crouching);
 }
 // The lobby farewell uses the original actor with pursuit suspended.
 function farewell(p,player,t){
  if(role!=='farewell')show(p,{mode:'farewell',player});
  const raised=ease((t-2.06)/.85)*(1-ease((t-5.35)/.7));
  const turn=ease((t-5.92)/1.05),walk=ease((t-6.42)/.44);
  const travel=Math.max(0,t-6.48)*1.65*walk;
  const swing=walk*Math.sin(t*7.4);
  root.position.set(p.x-Math.sin(p.yaw)*travel,p.y,p.z+Math.cos(p.yaw)*travel);
  const heading=angle(p,player);
  root.rotation.y=heading+delta(-p.yaw-heading)*turn;
  body.position.set(0,.005*Math.sin(3*t)+.031*Math.abs(swing),0);
  body.rotation.set(0,.074*swing,0);
  head.rotation.set(.035*Math.sin(t*2),-.11*turn,.092*raised);
  head.position.z=0;
  face(0,0,0);
  for(let i=0;i<2;i++){
   const sign=i?1:-1;
   legs[i].position.y=.261+.04*Math.max(0,sign*swing);
   legs[i].rotation.set(.53*sign*swing,0,0);
   arms[i].scale.setScalar(1);
   arms[i].rotation.set(-.49*sign*swing-.22*raised*i,0,sign*.08+i*raised*(2.04+.27*Math.sin(t*6.5)));
  }
  root.updateMatrixWorld(true);
 }
 return {load,show,hide,warn,calm,catch:caught,update,behind,inspect,hear,barrier,resume,double,dispose,farewell,reflection:(renderer,t)=>portrait(renderer,head,t),
  get checkingBush(){return hiddenTime>=15;},
  get leavingHall(){
   // Only signal the outbound leg, after crossing the glass partition.
   return mode==='search'&&target&&dist(target,shopSide)<dist(target,hallSide)&&dist(pos,shopSide)<dist(pos,hallSide);
  },
  get mode(){return mode;},get position(){return pos;},
  get danger(){return mode==='chase'||mode==='catch'||mode==='warning'&&role!=='glass';}};
}
