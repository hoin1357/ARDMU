import {AlwaysDepth, BufferGeometry, DoubleSide, Float32BufferAttribute, LessEqualDepth, MeshBasicMaterial, PlaneGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector3} from 'three';
import {garment, group, halo, mesh, parts, round, texture} from './night-props.mjs';

// In the lobby, a pace and a half inside the street doors.
export const corner={x:-104.2,y:-.75,z:-41.26,r:'floor:inside8f1',aim:.7};
export const chaseStart={...corner,x:-104.03,z:-41.63};
const pi=Math.PI,half=pi/2;
const ease=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const fleece=0xaaa9a6,rib=0x838483;

// Project one small tile of cotton fibres onto the finished clothing pieces.
// The coordinates stay in garment space as the hood and shoulders move.
function weave(pieces){
 const map=texture(192,192,(ctx,w,h)=>{
  const tile=ctx.createImageData(w,h);
  let seed=1387;
  for(let i=0;i<w*h;i++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   const light=210+(seed>>>27)+12*Math.sin(pi*(i%w+Math.floor(i/w)*.5));
   tile.data.fill(light,i*4,i*4+3);tile.data[i*4+3]=255;
  }
  ctx.putImageData(tile,0,0);
 });
 map.wrapS=map.wrapT=RepeatWrapping;
 for(const piece of pieces){
  const {geometry,material}=piece.children[0],p=geometry.attributes.position;
  const uv=new Float32Array(2*p.count);
  for(let i=0;i<p.count;i++){
   uv[2*i]=(p.getX(i)+.61*p.getZ(i))*2.27;
   uv[2*i+1]=(p.getY(i)+.18*p.getZ(i))*2.27;
  }
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
  material.map=map;
 }
}

// Cut the hood around the face, leaving extra fabric over the crown and
// across the nape. All coordinates here are in the mascot's Head space.
function hoodShell(parent){
 const hood=group(parent,'두 겹 후드'),cloth=parts(hood,{side:DoubleSide,roughness:1});
 const xyz=[],shade=[],index=[],n=80,rows=46,hem=[],top=[],bottom=[];
 for(let i=0;i<=rows;i++){
  const t=i/rows;
  for(let j=0;j<n;j++){
   const a=j*2*pi/n,s=Math.sin(a),c=Math.cos(a);
   const rim=.98-.16*s+.058*Math.sin(2*a);
   const b=rim+t*(pi-rim);
   const sn=Math.sin(b),cs=Math.cos(b);
   const gather=Math.max(0,.48-s*sn),fold=Math.sin(14*a+2.5*Math.sin(b*3+a));
   const crease=Math.sin(22*b+7*sn*s+2*c);
   const ridge=.008*Math.sin(4*a+3*b)+gather*(.015*fold+.016*crease)+.005*Math.sin(57*b+8*a);
   const radius=sn*(1+ridge);
   const p=[.69*radius*c,.388+.482*radius*s-.032*gather*sn,-.014+.56*cs*(1+sn*ridge)];
   xyz.push(...p);
   shade.push((.95+.06*Math.sin(29*i+17*j)-.12*gather*(1-crease))*(i===1?.73:1));
   if(!i)hem.push(p);
   if(j===20)top.push(p);
   if(j===60)bottom.push(p);
   if(!i)continue;
   const k=n*(i-1)+j,l=n*(i-1)+(j+1)%n;
   index.push(k,k+n,l,l,k+n,l+n);
  }
 }
 const geo=new BufferGeometry();
 geo.setAttribute('position',new Float32BufferAttribute(xyz,3));
 geo.setAttribute('shade',new Float32BufferAttribute(shade,1));
 geo.setIndex(index);geo.computeVertexNormals();cloth.add(geo,fleece,0,0,0);
 cloth.cord(0x4c5053,[...hem,hem[0]],.027);
 cloth.cord(0xb6b5b2,[...hem,hem[0]],.021);
 // Walk the seam from the hood opening over the crown to the bottom edge.
 const join=[...top,...bottom.reverse().slice(1)];
 cloth.cord(0x858581,join,.009);
 cloth.cord(0xb6b6b2,join.map(([x,y,z])=>[x+.013,y+.002,z-.003]),.004);
 cloth.finish();
 return hood;
}

function sweatshirt(body){
 const sweatshirt=group(body,'회색 후드 집업'),p=parts(sweatshirt);
 garment(p,fleece,[[0,.258,0,.286,.177],[0,.31,-.01,.319,.186],[0,.352,-.004,.337,.211],
  [0,.4,.002,.333,.214],[0,.488,0,.317,.207],[0,.56,-.012,.329,.219],
  [0,.634,-.013,.34,.202],[0,.691,-.011,.307,.179],[0,.735,0,.166,.148]],.009,58);
 garment(p,rib,[[0,.243,0,.28,.169],[0,.267,0,.306,.184],[0,.3,-.004,.314,.194]],.002,10);
 p.oval(0x8d8d88,0,.697,-.057,.251,.105,.194);
 for(const s of [-1,1]){
  garment(p,fleece,[[s*.015,.752,-.172,.077],[s*.148,.712,-.132,.086],[s*.21,.691,-.025,.061],
   [s*.147,.671,.127,.061],[s*.086,.633,.178,.039],[s*.004,.599,.211,.014]],.005,32);
  p.cord(0x6f7072,[[s*.237,.686,-.113],[s*.264,.607,-.154],[s*.302,.52,-.088]],.0037);
  p.cord(0x8a8988,[[s*.222,.32,.147],[s*.147,.407,.192],[s*.118,.455,.202]],.004);
  p.ring(0x57585b,s*.091,.633,.217,.011,.003);
  const y=.39+.024*s;
  p.cord(0xe0dbd2,[[s*.091,.633,.221],[s*.076,.561,.242],[s*.093,.472,.231],[s*.075,y,.237]],.0048);
  p.box(0x383b40,s*.075,y,.237,.01,.027,.012,.003);
 }
 p.cord(0x5f6162,[[0,.251,.189],[-.003,.399,.222],[.008,.502,.215],[0,.6,.22]],.006);
 p.box(0xa2a3a1,.004,.571,.229,.016,.043,.009,.003);
 p.finish();
 return sweatshirt;
}

function makeFriend(root,double){
 const {actor,face}=double;
 const figure=group(root,'8호관 입구',corner.x,corner.y,corner.z);
 figure.add(actor);
 const body=actor.getObjectByName('Body'),head=actor.getObjectByName('Head');
 const hood=hoodShell(head),jacket=sweatshirt(body);
 const limbs=[-1,1].map(s=>{
  const arm=actor.getObjectByName(s<0?'ArmL':'ArmR'),leg=actor.getObjectByName(s<0?'LegL':'LegR');
  const sleeve=group(arm,'늘어진 소매'),p=parts(sleeve);
  garment(p,fleece,[[s*.131,-.344,0,.075],[s*.135,-.292,0,.104],[s*.11,-.226,0,.12],
   [s*.084,-.171,0,.125],[s*.069,-.086,0,.122],[s*.037,-.026,0,.115],
   [s*.021,.05,0,.084],[.002,.073,0,.006]],.006,41);
  garment(p,rib,[[s*.131,-.368,0,.068],[s*.131,-.342,0,.081],[s*.132,-.318,0,.094]],.002,9);
  p.finish();
  const knee=group(figure,'접어 올린 무릎',s*.16,0,0),denim=parts(knee);
  garment(denim,0x394152,[[0,.12,.013,.092],[s*.019,.214,.13,.109],
   [s*.036,.28,.219,.103],[s*.036,.293,.276,.085],[s*.03,.245,.315,.078],
   [s*.016,.154,.317,.078],[s*.005,.094,.308,.072],[0,.061,.299,.055]],.004,38);
  denim.oval(0x252c36,.003,.056,.324,.073,.055,.123);
  denim.oval(0x8c8f92,.003,.02,.324,.073,.018,.122);
  denim.finish();
  return {s,arm,leg,sleeve,knee};
 });
 const contact=halo(figure,0,.009,0,1.63,1.17,0x02040d,.76);
 const weight=halo(figure,0,.01,0,.81,.63,0x01030a,.8);
 weave([hood,jacket,...limbs.map(l=>l.sleeve)]);
 const normal=actor.scale.x;
 // A sob reaches the shoulders first. They stop abruptly before the head
 // turns. The head and shoulders lead the feet by different amounts.
 function pose(time,t,player){
  const still=1-ease(t,.08,.7),stand=ease(t,2.2,3.56),turn=ease(t,2.22,3.26);
  const sob=still*Math.max(0,Math.sin(time*2.25))**3*(.65+.35*Math.sin(time*18));
  const gasp=still*Math.sin(time*4.5)*.012+.054*sob;
  const lift=ease(t,1.65,2.3),expand=ease(t,2.66,3.42),shock=ease(t,3.09,3.39);
  const bend=(1-stand)*(.47+gasp-.104*lift);
  const toss=ease(t,2.55,2.97),drop=ease(t,3.38,3.81),lunge=ease(t,3.34,3.57)*(1-ease(t,3.57,4.46));
  const step=ease(t,4.06,4.6),walk=Math.sin(step*2*pi);
  if(step>0&&jacket.parent===body)root.attach(jacket);
  if(step===0&&jacket.parent!==body)body.add(jacket);
  figure.position.x=corner.x+(chaseStart.x-corner.x)*step;
  figure.position.z=corner.z+(chaseStart.z-corner.z)*step;
  const bearing=Math.atan2(player.x-figure.position.x,player.z-figure.position.z);
  const back=-.47;
  const arc=Math.atan2(Math.sin(bearing-back),Math.cos(bearing-back)),side=Math.sign(arc);
  figure.rotation.y=back+arc*turn;
  actor.scale.setScalar(.89+(normal-.89)*stand);
  body.position.set(.016*(1-stand)+.032*walk,-.105*(1-stand)+gasp*.42-.018*walk*walk,-.2*(1-stand)+.073*lunge);
  body.rotation.set(bend+.113*lunge,side*.54*ease(t,2.03,2.76)*(1-turn)-.111*walk,.04*(1-stand)-.046*sob);
  head.scale.set(.415+.585*expand,.561+.439*expand,.505+.495*expand);
  head.rotation.set((.31+gasp)*(1-lift)-.123*lunge,side*1.31*ease(t,1.94,2.69)*(1-ease(t,2.63,3.14)),
   -.104*(1-stand)+.202*ease(t,2.61,2.97)*(1-shock)-.11*lunge,'YXZ');
  head.position.y=.752-.09*(1-lift)+.031*lunge;
  face(shock);
  for(const {arm,leg,s,sleeve,knee} of limbs){
   arm.rotation.set((-1.65+s*.096-gasp)*(1-stand)-(1.03+s*.52)*lunge-.49*s*walk,0,
    s*(-.41*(1-stand)+(.152*stand+.21*lunge)*(1-ease(t,3.68,4.56))));
   leg.rotation.set(-1.17*(1-stand)-bend+.58*s*walk,0,s*.17*(1-stand));
   leg.position.y=.261+.049*Math.max(0,s*walk);
   knee.visible=stand<.93;
   knee.scale.set(1-.56*stand,1-.53*stand,1-.95*stand);
   sleeve.scale.set(1-.86*drop,1-.87*drop,1-.86*drop);
   sleeve.position.set(.116*s*drop,-.21*drop,0);
  }
  // Pull the rim wide over both eyes before the fabric falls behind the
  // shoulders. Rotating a rigid cap here would pull its hem across the face.
  const fall=ease(t,2.95,3.4),cap=1-.71*fall,stretch=Math.sin(pi*toss);
  hood.rotation.x=-.071*toss;
  hood.position.set(0,.079*stretch-.018*toss-.138*fall,-.41*toss-.014*fall);
  hood.scale.set((1+.17*toss+.058*stretch)*cap,(1+.065*toss)*cap,(1-.52*toss)*cap);
  if(jacket.parent===body){
   jacket.scale.set(1+.03*drop,1-.78*drop,1-.63*drop);
   jacket.position.set(-.26*drop,-.049*drop,-.28*drop);
  }
  contact.opacity=.77-.14*stand;
  weight.opacity=.85-.26*stand;
 }
 function setChasing(escape){
  if(figure.visible===!escape)return;
  // The shirt stays on the floor when the animated double yields to the
  // chase rig. A retry of this scene puts it back on the shoulders.
  if(escape)root.attach(jacket);
  else body.add(jacket);
  figure.visible=!escape;
 }
 return {pose,setChasing,undress:()=>figure.add(hood,jacket,...limbs.map(l=>l.sleeve))};
}

function handset(parent){
 const phone=group(parent,'주인공의 휴대폰'),p=parts(phone,{roughness:.31,metalness:.33});
 p.add(round(.075,.157,.036,.01).scale(1,1,.25),0xb4c5ce,0,0,0);
 p.add(round(.073,.155,.036,.01).scale(1,1,.08),0x0e131b,0,0,.0034);
 p.box(0xc3d0df,.037,.015,0,.002,.025,.004,.001);
 p.box(0x202933,.017,.057,-.005,.031,.033,.006,.003);
 for(const y of [.05,.064])p.oval(0x0c1624,.022,y,-.008,.006,.006,.0015);
 p.finish();
 const map=texture(300,630,(c,w,h)=>{
  c.beginPath();c.roundRect(0,0,w,h,28);c.clip();
  const grad=c.createLinearGradient(0,0,160,h);
  grad.addColorStop(0,'#1c2735');grad.addColorStop(1,'#101923');
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  c.fillStyle='#080c15';c.beginPath();c.roundRect(103,9,94,24,12);c.fill();
  c.fillStyle='#dcefff';c.font='bold 26px sans-serif';c.textAlign='center';c.fillText('친구',150,82);
  c.fillStyle='#d0e3f3';c.fillRect(107,614,86,5);
  c.fillStyle='#f8dc78';c.beginPath();c.roundRect(177,180,105,55,[16,16,3,16]);c.fill();
  c.fillStyle='#191f25';c.font='bold 25px sans-serif';c.fillText('너야?',229,217);
  c.fillStyle='#abc7e9';c.beginPath();c.arc(34,286,20,0,2*pi);c.fill();
  c.fillStyle='#384657';c.beginPath();c.roundRect(65,265,210,65,[16,16,16,3]);c.fill();
  c.fillStyle='#f1f7ff';c.font='bold 27px sans-serif';c.fillText('드디어 왔구나',170,308);
  c.fillStyle='#97a9ba';c.beginPath();c.roundRect(29,541,242,32,16);c.fill();
 });
 const screen=new MeshBasicMaterial({map,alphaTest:.35});
 mesh(phone,new PlaneGeometry(.069,.148),screen,0,0,.0051);
 return {phone,screen};
}

function firstPerson(root,camera){
 const view=group(camera,'강당 1인칭');
 const loader=new TextureLoader();
 // Each action has its own set of 50 drawings. Extend the cotton beyond
 // the frame edge without stretching the painted fingertips or wrist.
 function sequence(parent,name,left=false,over=null){
  const map=over?.material.map??loader.load('./night-'+name+'.webp');
  map.colorSpace=SRGBColorSpace;
  const release=name==='release';
  const material=new MeshBasicMaterial({map,transparent:true,alphaTest:.24,
   depthFunc:release&&!over?LessEqualDepth:AlwaysDepth,toneMapped:false,fog:false});
  const index={value:0};
  material.onBeforeCompile=shader=>{
   shader.uniforms.exposure=index;
   shader.fragmentShader='uniform float exposure;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 p=1.72*vec2(vMapUv.x,1.-vMapUv.y);
    if(LEFT_ARM)p.x=1.72-p.x;
    float dist=max(0.,max(p.x,p.y)-.967);
    float s=p.x-p.y;
    p-=vec2(1.,1.)*dist;
    if(dist>0.&&min(p.x,p.y)<.46)discard;
    p+=vec2(-1.,1.)*smoothstep(.0,.53,dist)*.12*s;
    if(LEFT_ARM)p.x=1.-p.x;
    p=clamp(p,.007,.99);
    if(FINGERTIPS){
     // The pad of the thumb overlaps the top right edge of the display.
     // Follow its arc as the player lets go, keeping the palm behind it.
     float open=smoothstep(15.,23.,exposure);
     vec2 tip=vec2(.551+.067*open,.211-.037*open);
     vec2 axis=vec2(.786,.38)-tip;
     float u=clamp(dot(p-tip,axis)/dot(axis,axis),0.,1.);
     float radius=.065+.015*u;
     float gap=length(p-tip-u*axis);
     if(gap>radius)discard;
     diffuseColor.a*=1.-smoothstep(radius-.008,radius,gap);
    }
    vec2 uv=(p+vec2(mod(exposure,10.),floor(exposure/10.)))/vec2(10.,5.);
    vec4 ink=texture2D(map,vec2(uv.x,1.-uv.y));
    float cloth=smoothstep(0.,.15,dist);
    vec3 sleeve=vec3(.014,.028,.066)*(.86-.39*abs(s));
    ink.rgb=mix(ink.rgb,sleeve,cloth);
    diffuseColor*=ink;
   `.replaceAll('LEFT_ARM',left?'true':'false').replace('FINGERTIPS',over?'true':'false'));
  };
  material.customProgramCacheKey=()=>over?'night-thumb':left?'night-left':'night-right';
  const pic=mesh(parent,new PlaneGeometry(1.72,1.72).translate(left?-.36:.36,-.36,0),material);
  pic.renderOrder=15;pic.frustumCulled=false;
  return {pic,at(amount){
   index.value=Math.max(0,Math.min(49,Math.round(amount*49)));
  }};
 }
 const reachHand=sequence(view,'reach',true);
 const runners=[sequence(view,'sprint-left',true),sequence(view,'sprint')];
 function arm(seq,phase,x,y,size,angle){
  const h=.48*Math.tan(camera.fov*pi/360)/camera.zoom;
  const {pic}=seq;
  pic.position.set(x*h,(.5-y)*h,-.24);
  pic.scale.setScalar(size*h);pic.rotation.z=angle;
  const lamp=Math.hypot(camera.position.x+106.02,camera.position.z+56.62);
  pic.material.color.setHex(0xadbcd4).multiplyScalar(.85+.35*(1-ease(lamp,1,5)));
  seq.at(phase);
 }
 const grip=group(view,'휴대폰을 쥔 위치'),{phone,screen}=handset(grip);
 const releaseHand=sequence(grip,'release');
 const holding=releaseHand.pic;
 const thumb=sequence(grip,'release',false,holding);
 thumb.pic.renderOrder=16;
 holding.scale.setScalar(.193);
 holding.material.color.setHex(0xa9bbd3);
 const reflection=group(root,'바닥에 번진 액정 불빛');
 const pool=halo(reflection,0,.001,0,.63,.54,0x91dfff,.25);
 const start=new Vector3(),drift=new Vector3(),startQ=new Quaternion(),endQ=new Quaternion();
 const xAxis=new Vector3(1,0,0),yAxis=new Vector3(0,1,0),zAxis=new Vector3(0,0,1),spin=new Quaternion();
 const floor=corner.y+.015;
 function fly(t){
  if(phone.parent!==root){
   root.attach(phone);
   start.copy(phone.position);startQ.copy(phone.quaternion);
   drift.set(0,0,-1).applyQuaternion(camera.quaternion);drift.y=0;drift.normalize();
   const yaw=Math.atan2(-drift.x,-drift.z);
   drift.multiplyScalar(.63).addScaledVector(new Vector3().crossVectors(drift,yAxis),-.21);
   endQ.setFromAxisAngle(yAxis,yaw+.43).multiply(spin.setFromAxisAngle(xAxis,-half));
  }
  // Fixed-time ballistic flight keeps the two impacts on their audio cues
  // even if a frame is dropped. The second bounce loses most of its energy.
  const u=Math.min(1,t/.58),bounce=Math.max(0,Math.min(1,(t-.58)/.16)),slide=ease(t,.58,.91);
  phone.position.copy(start).addScaledVector(drift,u+.24*slide);
  phone.position.y=start.y+(floor-start.y)*u+4.905*(.58**2*u*(1-u)+.16**2*bounce*(1-bounce));
  phone.quaternion.copy(startQ).slerp(endQ,u).multiply(spin.setFromAxisAngle(zAxis,2*pi*u+.18*slide));
  phone.quaternion.multiply(spin.setFromAxisAngle(xAxis,.31*Math.sin(pi*bounce)));
  const flare=ease(t,.4,.57)*(1-.52*ease(t,.61,.96));
  reflection.visible=true;reflection.position.set(phone.position.x,floor-.009,phone.position.z);
  pool.opacity=.33*flare;
  screen.color.setScalar(.89-.56*slide+.13*Math.cos(t*97)*flare);
 }
 function reset(){
  view.visible=reflection.visible=false;
  if(phone.parent!==grip){
   grip.add(phone);phone.position.set(0,0,0);phone.quaternion.identity();screen.color.setScalar(1);
  }
 }
 function show(t,escape,running,stride,pace,motion){
  if(!escape&&t<3.45&&phone.parent!==grip)reset();
  view.visible=true;
  const tan=Math.tan(camera.fov*pi/360)/camera.zoom;
  const margin=Math.min(1.72,camera.aspect),narrow=1-ease(margin,.5,1.18);
  const reach=ease(t,.09,1.1)*(1-ease(t,2.25,2.95));
  reachHand.pic.visible=!escape&&reach>0;
  holding.visible=!escape&&t>=2.78&&t<4.17;
  for(const runner of runners)runner.pic.visible=false;
  if(!escape){
   const touch=ease(t,.96,1.29)*(1-ease(t,2.21,2.55));
   const curl=.54*ease(t,.1,1.04)+.26*ease(t,1.04,1.48)+.20*ease(t,2.22,2.81);
   arm(reachHand,curl,-.43+.192*reach+.029*narrow,1.33-.68*reach-.021*touch-.005*touch*Math.sin(11*t),
    .50-.057*reach+.01*touch,.20*reach-.14*touch);
   const rise=ease(t,2.78,3.26),jerk=ease(t,3.26,3.45),release=ease(t,3.45,4.17);
   const d=(.209-.036*rise+.012*jerk+.033*narrow)/tan;
   grip.position.set((.45-.14*jerk-.25*narrow)*margin*tan*d,(-1.7+1.21*rise+.12*jerk)*tan*d,-d);
   grip.rotation.set(-.07,-.11,-.045-.17*jerk,'YXZ');
   // The phone detaches at the instant the fingers open. Its flight continues
   // independently while the startled hand pulls back towards the right hip.
   const opening=.22*ease(t,2.78,3.26)+.26*ease(t,3.26,3.50)+.52*ease(t,3.50,4.08);
   releaseHand.at(opening);
   holding.position.set(.001+.093*release,-.041-.245*release,-.006);
   holding.rotation.z=.09*jerk-.43*release;
   thumb.pic.visible=holding.visible&&t<3.45;
   if(thumb.pic.visible){
    thumb.at(opening);thumb.pic.position.copy(holding.position);
    thumb.pic.scale.copy(holding.scale);thumb.pic.rotation.copy(holding.rotation);
    thumb.pic.material.color.copy(holding.material.color);
   }
   phone.visible=t>=2.78;
  }else{
   thumb.pic.visible=false;
   const power=pace*(running?1:.56)*(motion?1:.62);
   for(let i=0;i<2;i++){
    const s=i*2-1,step=stride*.5+(i===0?.045:0),swing=s*Math.sin(step),lag=s*Math.cos(step);
    const lift=power*(.50+.48*swing-.035*lag);
    const hand=runners[i];hand.pic.visible=lift>.03;
    if(hand.pic.visible)arm(hand,i===0?26/49:24/49,s*(margin*(.429-.116*lift)+.055-.042*lag*power),
     1.244-.396*lift-.013*lag*power,.465+.061*lift-.056*narrow,s*(.02+.23*lift-.082*lag*power));
   }
  }
  if(t>=3.45||escape)fly(escape?1.3:t-3.45);
  view.updateWorldMatrix(true,true);
 }
 return {view,reset,show,frames:[reachHand,releaseHand,...runners].map(hand=>hand.pic.material.map)};
}

export function createFinale({scene,camera,monster}){
 const root=group(scene,'8호관 입구');
 root.visible=false;
 let friend,double,pov,attached=false;
 function update({time,player,active,elapsed=0,running=false,stride=0,pace=0,motion=true}){
  const reveal=active==='reveal',escape=active==='escape';
  root.visible=active==='friend'||reveal||escape;
  if(!root.visible){if(pov)pov.view.visible=false;return;}
  if(!friend){
   double=monster.double();friend=makeFriend(root,double);
   if(!camera.parent){scene.add(camera);attached=true;}
   pov=firstPerson(root,camera);
  }
  friend.setChasing(escape);
  if(!escape)friend.pose(time,reveal?elapsed:0,player);
  if(reveal||escape)pov.show(elapsed,escape,running,stride,pace,motion);
  else pov.reset();
  root.updateMatrixWorld(true);
 }
 function dispose(){
  if(pov)root.add(pov.view);
  if(attached)scene.remove(camera);
  // The GLB shares materials with the live pursuer. Only free the added
  // wardrobe, hands, screen and ground effects owned by this scene.
  friend?.undress();double?.dispose();
  root.removeFromParent();
  const maps=new Set();
  root.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material.map)maps.add(o.material.map);o.material.dispose();}});
  for(const map of maps)map.dispose();
 }
 return {update,dispose,get frames(){return pov?.frames||[];}};
}
