import {AlwaysDepth,Box3,BoxGeometry,CircleGeometry,CylinderGeometry,DirectionalLight,Group,HemisphereLight,
 MeshStandardMaterial,OrthographicCamera,PlaneGeometry,Quaternion,Scene,Sprite,SpriteMaterial,SRGBColorSpace,TextureLoader,Vector3,Vector4,WebGLRenderer} from 'three';
import {backpack,diaryPage,group,halo,mesh,parts,studentId,texture} from './night-props.mjs';
import {createSodaCan} from './night-vending.mjs';
import {createHand} from './night-hand.mjs';

export const earbud={x:-24.60,y:13,z:-80.45,r:'floor:3h-1f',aim:.763};
export const watch={x:-53.78,y:30.45,z:-52.02,r:'floor:4h-6f',aim:.762};
const half=Math.PI/2;
const ease=(t,a,b)=>{const s=Math.max(0,Math.min(1,(t-a)/(b-a)));return s*s*(3-2*s);};

function earphone(){
 const bud=new Group(),p=parts(bud,{roughness:.27,emissive:0xfff9ea,emissiveIntensity:.02});
 const vents=parts(bud,{roughness:.46});
 const white=0xf8fbfd,ink=0x14181d;
 p.oval(white,0,.011,0,.0098,.0105,.0102);
 p.oval(white,-.006,.012,.002,.009,.008,.007);
 p.oval(0xe1e5e7,-.014,.011,.002,.004,.0055,.006);
 vents.oval(ink,-.0174,.011,.002,.0005,.0028,.0035);
 p.box(white,.0054,-.0028,.0033,.008,.029,.008,.0038,-.06,0,-.085);
 vents.oval(ink,.0007,.012,.01015,.0037,.00145,.00028,.08,-.04,.33);
 vents.oval(ink,-.008,.009,.00864,.00087,.001,.0004);
 vents.oval(ink,.0056,.0125,-.008,.0018,.0017,.0006,-.06,-.58);
 vents.box(0x9ea4a5,.0044,-.016,.004,.007,.0021,.0069,.001,-.05,0,-.085);
 vents.oval(ink,.0045,-.0171,.004,.0016,.00021,.0016);
 vents.finish();
 return {bud,shell:p.finish()};
}

function wristwatch(){
 const root=new Group(),leather=parts(root,{roughness:.72,emissive:0x2f170c});
 const metal=parts(root,{roughness:.24,metalness:.44,emissive:0x3f4249});
 const steel=0xcacdd4,dark=0x495669,brass=0xe8c68a;
 for(const side of [-1,1]){
  leather.add(new BoxGeometry(.022,.006,.085,1,1,12),0x5c2c1f,0,.0038,.064*side);
  leather.add(new BoxGeometry(.020,.003,.083,1,1,12),0x793d28,0,.006,.064*side);
  for(const edge of [-1,1]){
   metal.box(steel,.012*edge,.007,.021*side,.003,.007,.014,.0014,.13*side);
   for(let j=0;j<16;j++)leather.box(0xcfab86,.0086*edge,.0075,(.028+.0048*j)*side,.0007,.00045,.0029);
  }
 }
 for(let i=0;i<7;i++)leather.oval(0x261611,0,.0075,.052+.0073*i,.0013,.0004,.0017);
 for(const z of [-.074,-.085])leather.box(0x492419,0,.006,z,.024,.011,.006,.002);
 metal.box(steel,0,.005,-.115,.026,.003,.003,.0014);
 for(const x of [-.0115,.0115])metal.box(steel,x,.005,-.108,.003,.004,.015,.0014);
 metal.box(steel,0,.008,-.109,.0026,.003,.013,.0011,-.24);
 metal.add(new CylinderGeometry(.024,.022,.010,48),dark,0,.006,0);
 metal.ring(steel,0,.0095,0,.0223,.0022,half);
 metal.ring(brass,0,.0114,0,.020,.00072,half);
 metal.add(new CylinderGeometry(.003,.003,.005,16),brass,.025,.006,0,0,0,half);
 leather.finish();metal.finish();
 const dial=texture(512,512,c=>{
  c.translate(256,256);
  const sheen=c.createLinearGradient(-128,-218,90,222);
  ['#759ab3','#274a63','#112439','#2b526d'].forEach((s,i)=>sheen.addColorStop(i/3,s));
  c.fillStyle=sheen;c.fillRect(-256,-256,512,512);
  for(let i=0;i<60;i++){
   c.fillStyle=i%5?'#aabec5':'#ffefc7';
   if(i%15===0)c.fillRect(-10,-246,20,28);
   else if(i%5===0)c.fillRect(-7,-245,14,24);
   else c.fillRect(-2,-245,4,14);
   c.rotate(Math.PI/30);
  }
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff5d1';
  c.font='bold 48px Georgia,serif';
  for(let i=1;i<=12;i++){
   const angle=i*Math.PI/6;
   c.fillText(i,181*Math.sin(angle),-181*Math.cos(angle));
  }
  c.font='bold 23px Georgia,serif';c.fillText('M I R A E',0,88);
  c.font='14px Arial';c.fillText('QUARTZ',0,113);
  function pointer(a,w,l,color){
   c.save();c.rotate(a*Math.PI/30);c.fillStyle=color;
   c.fillRect(-w/2,-l,w,l+29);c.restore();
  }
  pointer(50,23,139,'#ffcc72');pointer(0,16,155,'#fff7e4');pointer(0,6,220,'#ff604a');
  c.fillStyle='#e8c68a';c.beginPath();c.arc(0,0,14,0,Math.PI*2);c.fill();
 });
 const face=mesh(root,new CircleGeometry(.0201,48),new MeshStandardMaterial({map:dial,emissiveMap:dial,emissive:0xdadada,roughness:.48}),0,.0117,0);
 face.rotation.x=-half;
 return {timepiece:root,dial};
}

function note(){
 const paper=new Group();
 const face=diaryPage();
 for(const side of [1,-1]){
  const g=new PlaneGeometry(.14,.17354,24,28),v=g.attributes.position;
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i);
   v.setZ(i,side*(.0018*Math.sin(x*side*57+y*30)+Math.abs(y)*.075));
   if(side<0)g.attributes.uv.setX(i,1-g.attributes.uv.getX(i));
  }
  g.computeVertexNormals();
  const map=side>0?face:texture(768,952,c=>{
   c.drawImage(face.image,0,0);c.globalCompositeOperation='source-in';
   c.fillStyle='#ede0bf';c.fillRect(0,0,768,952);
  });
  const page=mesh(paper,g,new MeshStandardMaterial({map,alphaTest:.4,roughness:1}),0,0,.0001*side);
  if(side<0)page.rotation.y=Math.PI;
 }
 return paper;
}

// The reaching hand covers the prop before the grip changes below the frame.
// Keep the final atlas cell and the live watch dial together during inspection.
function heldClues(root,camera,dial){
 const loader=new TextureLoader();
 const film=['watch','earbud'].map(key=>{
  const map=loader.load('./night-'+key+'-frames.webp');
  map.colorSpace=SRGBColorSpace;
  return map;
 });
 const lens={value:new Vector4()},extent={value:2};
 const ink=new SpriteMaterial({map:film[0],transparent:true,alphaTest:.11,depthFunc:AlwaysDepth,
  toneMapped:false,fog:false});
 ink.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{lens,extent,dial:{value:dial}});
  shader.fragmentShader='uniform vec4 lens;uniform float extent;uniform sampler2D dial;\n'+
   shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 uv=vec2(vMapUv.x,1.-vMapUv.y)*extent;
    float run=.5*(uv.x+uv.y),across=uv.x-uv.y;
    uv-=max(0.,max(uv.x,uv.y)-.965);
    if(min(uv.x,uv.y)<.007)discard;
    vec2 st=(uv+vec2(9.,4.))/vec2(10.,5.);
    vec4 art=texture2D(map,vec2(st.x,1.-st.y));
    // One continuous outline past the cuff, independent of the finger pose.
    float sleeve=smoothstep(.705,.783,run),axis=abs(across+.045);
    float radius=.271+.088*smoothstep(.71,1.31,run);
    vec3 cloth=vec3(.022,.037,.079)*(1.08-.65*smoothstep(.0,radius,axis));
    art=mix(art,vec4(cloth,1.-smoothstep(radius-.006,radius+.006,axis)),sleeve);
    art.a=smoothstep(.12,.85,art.a);
    diffuseColor*=art;
    if(lens.z>0.){
     vec2 p=uv*418.-lens.xy;
     p/=lens.zw;
     float r=length(p);
     vec3 print=texture2D(dial,vec2(.5)+vec2(.5,-.5)*p).rgb;
     // Keep the fingers in front of the rim.
     float edge=(1.-smoothstep(.966,1.,r))*smoothstep(-.003,.009,art.b-art.r);
     diffuseColor.rgb=mix(diffuseColor.rgb,print,edge*(1.-smoothstep(.033,.056,art.r)));
    }
   `);
 };
 const art=new Sprite(ink);
 root.add(art);art.visible=false;art.frustumCulled=false;art.renderOrder=63;
 art.name='한 손으로 들어 올리는 단서';
 const sweep=createHand(root,'right',0xa9bacd),from=new Vector3(),eye=new Quaternion();
 function hide(){sweep.hide();art.visible=false;}
 function place(small,center,t){
  const u=2*Math.tan(camera.fov*Math.PI/360);
  const start=small?.08:.18,end=small?.76:1.07;
  if(t>start&&t<end){
   const w=1-ease(t,start,small?.5:.72),pull=ease(t,small?.52:.75,end);
   from.copy(center).sub(camera.position).applyQuaternion(eye.copy(camera.quaternion).invert());
   const h=-from.z*u;
   from.x+=((small?-.133:-.158)+.40*w+.095*pull)*h;
   from.y+=((small?.10:.12)-.84*w-.85*pull)*h;
   from.multiplyScalar(-.185/from.z).applyQuaternion(camera.quaternion).add(camera.position);
   sweep.place(camera,'point',1,0,from.x,from.y,from.z,
    .185*u*((small?.51:.602)+.14*w+.15*pull),(small?-.1:-.064)+.26*w-.22*pull);
  }
  const up=small?.70:1.015;
  if(t<up)return;
  const lift=ease(t,up,small?1.24:1.665),w=1-lift,phase=Math.sin(lift*Math.PI);
  const exit=small?ease(t,1.94,2.44):ease(t,3.17,3.78);
  const unit=.18*u;
  art.visible=true;
  ink.map=film[Number(small)];
  ink.color.setHex(small?0x7f9fc7:0xb0bfd2).multiplyScalar(.97);
  if(small)lens.value.set(.109*418,.265*418,0,0);
  else lens.value.set(151,187,49,50);
  const width=Math.min(small?.61:.884,camera.aspect*1.48)*(1-.235*w-.094*exit);
  ink.rotation=(small?.04:-.032)-.31*w+.105*phase-.21*exit;
  art.position.set((small?.036:-.034)+.17*w+.13*exit-.035*phase,
   (small?-.018:-.009)-.948*w-.95*exit+.036*phase,-1/u)
   .multiplyScalar(unit).applyQuaternion(camera.quaternion).add(camera.position);
  extent.value=Math.max(2,.88/width);
  art.center.set(lens.value.x/(418*extent.value),1-lens.value.y/(418*extent.value));
  art.scale.setScalar(extent.value*unit*width);
 }
 return {hide,place,frames:[...film,...Object.values(sweep.maps)],dispose(){sweep.dispose();ink.dispose();for(const map of film)map.dispose();}};
}

function createPickups(scene,camera){
 const root=group(scene,'남겨진 물건'),{bud,shell}=earphone(),{timepiece,dial}=wristwatch();
 root.add(bud,timepiece);
 const held=heldClues(root,camera,dial);
 const items=[
  {id:'earbud',required:4,obj:bud,pos:earbud,center:new Vector3(earbud.x,13.761,earbud.z),w:.08,h:.062},
  {id:'club',required:5,obj:timepiece,pos:watch,center:new Vector3(watch.x,watch.y+.753,watch.z),w:.15,h:.29}
 ];
 for(const item of items){
  const {center,w,h,id}=item;
  const contact=group(root,'접지',center.x,center.y-(id==='earbud'?.010:.001),center.z);
  halo(contact,0,0,0,w,h,0x03060a,.76);
  const spread=id==='earbud'?2.6:1.5;
  item.light=halo(contact,0,.001,0,w*spread,h*spread,0xf7e7b6,.13);
  item.contact=contact;
 }
 function update({time,player,clues,stage,pickup,elapsed}){
  held.hide();
  for(const {obj,pos,id,center,contact,required,light} of items){
   const small=id==='earbud',t=pickup===id?elapsed:0;
   const dist=Math.hypot(player.x-pos.x,player.z-pos.z);
   obj.visible=t<(small?.47:.68)&&clues<required&&player.r===pos.r&&dist<17;
   contact.visible=obj.visible;
   if(obj.visible){
    obj.position.copy(center);obj.scale.setScalar(1);
    if(small)obj.rotation.set(-half,1.81,.23,'YXZ');
    else obj.rotation.set(0,-half+.24,0);
    contact.rotation.y=obj.rotation.y;
   }
   if(t>0&&t<(small?2.44:3.78))held.place(small,center,t);
   if(!obj.visible)continue;
   const pulse=.5+.5*Math.cos(time*3);
   const fade=1-ease(t,.32,.46);
   light.opacity=stage===id?(.09+.18*pulse)*fade:0;
   if(small){
    const glow=stage===id?(1-ease(dist,1.1,4.4))*fade:0;
    light.opacity+=.16*glow;
    shell.emissiveIntensity=.02+(.49+.32*pulse)*glow;
   }
  }
  // The campus renderer disables automatic scene matrix updates.
  if(bud.visible||timepiece.visible||pickup)root.updateMatrixWorld(true);
 }
 return {root,update,timepiece,held};
}

const labels=[
 ['가방','도서관 1층 쪽문','파란 키링이 달린 가방'],
 ['일기','도서관 4층','책 사이에 끼워 둔 친구의 일기 한 장'],
 ['학생증','광장 시계탑','줄이 끊긴 학생증'],
 ['이어폰','3호관 114호','한쪽만 남은 무선 이어폰'],
 ['손목시계','4호관 6층 동방','10시 정각에 멈춘 손목시계'],
 ['음료수','6호관 1층','동그래 블루소다']
];

// The phone pauses the walk loop. Only draw on inspection, drag, and resize.
function inspectBag(mount,portrait,{timepiece}){
 const panel=document.createElement('div');
 panel.innerHTML=`<style>
 .ng-objects{height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;padding:.8em 1em;box-sizing:border-box}
 .ng-objects .slot{display:flex;justify-content:space-between;color:#a8b5bc;font-size:.9em}
 .ng-objects .slot b{font-weight:600;font-variant-numeric:tabular-nums;color:#f1e4bd;letter-spacing:.09em}
 .ng-objects .object{position:relative;overflow:hidden;background:radial-gradient(ellipse at center,#8292ac2b,transparent 72%)}
 .ng-objects canvas{display:block;position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none;filter:drop-shadow(.05em .47em .36em #03040966)}
 .ng-objects canvas:active{cursor:grabbing}
 .ng-objects .caption{text-align:center;font-size:.97em;line-height:1.5;margin-bottom:.98em}
 .ng-objects small{color:#a8b5bc;font-size:.82em;display:block}
 .ng-objects .slots{display:grid;grid-template-columns:repeat(3,1fr);gap:.42em}
 #night .ng-objects button{font-size:.86em;height:2.95em;border:1px solid #dbe9fb1e;border-radius:.42em;background:#9fbeda08;color:#c7d0d8}
 #night .ng-objects button:disabled{color:#84919c;cursor:default}
 #night .ng-objects button[aria-pressed=true]{border-color:#e8d7a88f;color:#f1e4bd;background:#efdb9a16}
 </style><div class="slot"><span></span><b></b></div>
 <div class="object"><canvas tabindex="0" aria-label="물건 돌려보기"></canvas></div>
 <div class="caption"><div></div><small></small></div><div class="slots"></div>`;
 panel.className='ng-objects';mount.append(panel);
 const el=s=>panel.querySelector(s);
 const canvas=el('canvas'),view=el('.object'),world=new Scene(),cam=new OrthographicCamera(-1,1,1,-1,.01,20);
 const turn=group(world,'회전축'),objects=[];
 const key=new DirectionalLight(0xfff1db,1.88),rim=new DirectionalLight(0x9fd6ff,2.1);
 key.position.set(2,4,4);rim.position.set(-3,1,-2);
 world.add(new HemisphereLight(0xeaf3ff,0x998d88,1.5),key,rim);
 cam.position.z=6;
 let renderer,selected=-1,drag,frame,active=false,count=0;
 function draw(w,h){
  if(!w)w=h=640/renderer.getPixelRatio();
  const ratio=renderer.getPixelRatio();
  if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))renderer.setSize(w,h,false);
  cam.right=Math.max(1,w/h);cam.left=-cam.right;
  cam.top=Math.max(1,h/w);cam.bottom=-cam.top;cam.updateProjectionMatrix();
  renderer.render(world,cam);
 }
 function render(){
  frame=0;
  if(renderer&&active&&count&&view.clientWidth&&view.clientHeight)draw(view.clientWidth,view.clientHeight);
 }
 function schedule(){if(!frame&&active)frame=requestAnimationFrame(render);}
 const observer=new ResizeObserver(schedule);observer.observe(view);
 function model(i){
  if(objects[i])return objects[i];
  const holder=group(turn,labels[i][0]);
  let obj;
  if(i===0||i===2){
   const [item,pose]=(i===0?backpack:studentId)(holder);
   if(!i)pose(0,0,0,null);else pose(0,0,null,0);
   obj=item;
   // The strap grip, contact shadows and tabletop halo belong to the scene.
   obj.children.slice().forEach(o=>{if(!o.visible||o.material?.transparent)obj.remove(o);});
  }else obj=i===1?note():i===3?earphone().bud:i===4?timepiece.clone():createSodaCan(portrait,schedule);
  holder.add(obj);obj.visible=true;obj.position.set(0,0,0);obj.rotation.set(i===2||i===4?half:0,0,0);
  const bounds=new Box3().setFromObject(obj,true);
  obj.position.sub(bounds.getCenter(new Vector3()));
  const size=bounds.getSize(new Vector3());
  holder.scale.setScalar(1.7/Math.max(size.x,size.y,size.z));
  holder.visible=false;objects[i]=holder;
  return holder;
 }
 // Reuse the bag viewer for transparent pickup images. Decode the can's
 // portrait in advance so the first photograph has the printed mascot.
 model(5);
 const thumbs=[];
 function display(i){
  for(const obj of objects)if(obj)obj.visible=false;
  model(i).visible=true;
  turn.rotation.set([.13,.025,.04,.22,.08,.13][i],[.37,-.035,.11,.44,-.14,.03][i],0);
 }
 // Read pixels and encode each preview while loading, never on a pickup frame.
 let disposed=false;
 async function prepare(){
  // A second WebGL context is optional. Keep the clues and their descriptions
  // available if the browser has exhausted its graphics resources.
  try{
   const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
   if(!context)return;
   renderer=new WebGLRenderer({canvas,context,alpha:true});
  }catch{return;}
  renderer.setPixelRatio(Math.max(1.5,devicePixelRatio));
  for(let i=0;i<labels.length;i++){
   display(i);draw();
   const blob=await new Promise(resolve=>canvas.toBlob(resolve)).catch(()=>null);
   if(disposed)return;
   model(i).visible=false;
   if(blob)thumbs[i]=URL.createObjectURL(blob);
  }
 }
 function select(i){
  selected=i;
  for(let j=0;j<6;j++){
   if(objects[j])objects[j].visible=false;
   const b=buttons[j];
   b.disabled=j>=count;b.textContent=b.disabled?'—':labels[j][0];
   b.setAttribute('aria-pressed',String(j===i));
   b.setAttribute('aria-label',b.disabled?'아직 찾지 못한 물건':labels[j][0]);
  }
  const label=labels[i];
  el('.slot span').textContent=label?.[1]||'가방이 비어 있다';
  el('.slot b').textContent='0'+count+' / 06';
  el('.caption div').textContent=label?.[2]||'아직 찾은 물건이 없다.';
  el('small').textContent=label&&renderer?'드래그해서 돌려보기':'';
  canvas.hidden=!label||!renderer;
  if(!renderer){view.style.display='grid';view.style.placeItems='center';view.textContent=label?.[0]||'';return;}
  if(!label)return;
  display(i);
  schedule();
 }
 const buttons=labels.map((_,j)=>{
  const b=document.createElement('button');b.type='button';b.onclick=()=>select(j);el('.slots').append(b);return b;
 });
 canvas.onpointerdown=e=>{
  if(!count||e.button!==0)return;
  try{canvas.setPointerCapture(e.pointerId);}catch{}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};
 };
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const factor=5/Math.max(1,view.clientWidth);
  turn.rotation.y+=(e.clientX-drag.x)*factor;turn.rotation.x+=(e.clientY-drag.y)*factor;
  drag.x=e.clientX;drag.y=e.clientY;schedule();
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null;};
 canvas.onkeydown=e=>{
  const step={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];
  if(step){e.preventDefault();turn.rotation.x+=step[0]*.2;turn.rotation.y+=step[1]*.2;schedule();}
 };
 function close(){active=false;drag=null;cancelAnimationFrame(frame);frame=0;}
 return {
  open(n){active=true;const changed=count!==n;count=n;select(changed||selected<0?count-1:selected);},
  close,prepare,thumbnail:i=>thumbs[i]||'',
  dispose(){
   disposed=true;close();observer.disconnect();panel.remove();renderer?.dispose();
   thumbs.forEach(url=>URL.revokeObjectURL(url));
  },world
 };
}

export function createCollection({scene,camera,mount,portrait}){
 const loose=createPickups(scene,camera),bag=inspectBag(mount,portrait,loose);
 return {open:bag.open,close:bag.close,prepare:bag.prepare,frames:loose.held.frames,thumbnail:bag.thumbnail,update:loose.update,dispose(){
  loose.held.dispose();
  const resources=new Set();
  for(const root of [loose.root,bag.world])root.traverse(o=>{
   if(o.isMesh){resources.add(o.geometry);resources.add(o.material);if(o.material.map)resources.add(o.material.map);}
  });
  resources.forEach(r=>r.dispose());
  loose.root.removeFromParent();bag.dispose();
 }};
}
