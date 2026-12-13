import {BoxGeometry,CanvasTexture,CatmullRomCurve3,Color,Float32BufferAttribute,MathUtils,Mesh,MeshBasicMaterial,
 PlaneGeometry,SRGBColorSpace,TorusGeometry,Vector3} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createSeoulBus} from './seoul-bus.mjs';
import {createTraffic} from './traffic.mjs';
import {createTrafficSignals} from './traffic-signals.mjs';

const ease=MathUtils.smoothstep,halfPi=Math.PI/2;

// The public route model normally only passes a street-level camera. Dress
// the inside of a separate 160 for the close-up, without touching day traffic.
function saloon(body){
 const trim=[],signs=[],steel=0x8f9ea0,black=0x151f23;
 const material=body.getObjectByName('160 · 차체').material;
 const glass=body.getObjectByName('160 · 창유리').material;
 glass.opacity=.22;
 function add(g,color,x,y,z){
  const colors=new Float32Array(g.attributes.position.count*3),c=new Color(color);
  for(let i=0;i<colors.length;i+=3)c.toArray(colors,i);
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  trim.push(g.translate(x,y,z));
 }
 function box(color,x,y,z,w,h,d,r=0){
  add(r?new RoundedBoxGeometry(w,h,d,1,r):new BoxGeometry(w,h,d).toNonIndexed(),color,x,y,z);
 }
 const sheet=document.createElement('canvas');
 sheet.width=1024;sheet.height=512;
 const ctx=sheet.getContext('2d');
 function ink(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
 function type(text,color,x,y,size,w){
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
  ctx.font='bold '+size+'px "Malgun Gothic",sans-serif';ctx.fillText(text,x,y,w);
 }
 function sign(u,v,w,h,x,y,z,width,height,yaw=-halfPi){
  const g=new PlaneGeometry(width,height),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(u+2+(w-4)*uv.getX(i))/1024,1-(v+2+(h-4)*(1-uv.getY(i)))/512);
  signs.push(g.rotateY(yaw).translate(x,y,z));
 }
 ink('#0d1519',0,0,1024,512);
 type('이번 정류장','#9fee91',170,97,79,302);
 type('동양미래대','#ffc86e',668,90,127,595);
 for(let x=0;x<1024;x+=5)ink('#090e1390',x,0,1,176);
 for(let y=0;y<176;y+=5)ink('#090e1390',0,y,1024,1);
 ink('#134f52',0,186,644,135);type('↓  내리는 문    Exit','#b4e0cc',322,252,74,562);
 ink('#c03623',663,186,361,135);type('STOP','#ffd795',843,254,101,310);
 ink('#1c516d',0,337,642,175);type('160','#cbd8d5',120,427,129,195);
 type('도봉산역  ⇄  온수동','#b1c7ce',431,408,44,336);type('서울 간선버스','#9caeb5',430,463,28,245);
 ink('#196369',660,337,364,175);type('하차 태그','#c6e2de',842,400,57,284);
 type('Tap your card','#8ebfc0',842,461,31,300);
 box(black,-.54,2.433,0,.12,.254,1.066,.022);
 sign(0,0,1024,176,-.602,2.433,0,1.004,.176);
 sign(0,186,644,135,-.202,2.5,1.169,.792,.161,Math.PI);
 sign(0,337,642,175,3.776,1.923,-.521,.951,.258);
 // Rear validator, tread edges, ceiling channels, grab rail joints and
 // recessed stop switches. Keep the sliding exit clear of the fittings.
 box(black,-1.022,1.635,.559,.14,.278,.216,.033);
 box(0xd79436,-1.099,1.591,.559,.024,.122,.156,.012);
 sign(660,337,364,175,-1.094,1.707,.559,.175,.084);
 box(0xe9a036,-.201,.579,1.02,1.335,.006,.044);
 for(let i=0;i<6;i++)box(black,-.201,.58,.986-.022*i,1.33,.007,.009);
 for(const s of [-1,1]){
  box(black,-.54,2.588,.395*s,.073,.078,.069,.009);
  box(steel,0,2.604,.798*s,10.57,.026,.048);
  box(0x2b3439,0,2.605,.938*s,10.57,.03,.22);
  for(let k=0;k<5;k++)box(0x748286,0,2.588,(.853+.042*k)*s,10.57,.019,.009);
  for(let i=0;i<6;i++)box(steel,-4.19+1.627*i,2.61,.676*s,1.36,.028,.124);
  for(let i=2;i<10;i++){
   const x=-4.14+.768*i;
   add(new TorusGeometry(.069,.016,8,28).toNonIndexed(),0xc4c2aa,x,2.1,.534*s);
   box(black,x,2.199,.534*s,.045,.05,.039,.008);
  }
  for(const x of [-2.71,-1.022,.615,2.15,3.592]){
   for(const y of [.605,2.352,2.571])box(steel,x,y,s*.529,.076,.074,.076,.018);
   if(s===1&&x===-1.022)continue;
   box(black,x,1.664,.529*s,.084,.165,.08,.025);
   box(0xcd4731,x-.043,1.647,.529*s,.017,.067,.059,.008);
   sign(663,186,361,135,x-.043,1.706,.529*s,.068,.026);
  }
  for(const x of [-2.151,-1.38,.99,1.773,2.57,3.321]){
   const y=x< -1.72||x>2.27?1.201:.95;
   box(0x20475b,x-.232,y+.279,.875*s,.068,.528,.501,.032);
   box(x< -1.72?0xd79a30:0x5892ad,x-.188,y+.577,.875*s,.154,.085,.509,.017);
   box(0x1a3a50,x-.268,y+.271,.875*s,.012,.362,.386,.006);
   box(0x39708a,x-.265,y+.476,.875*s,.042,.059,.348,.018);
   box(0x1b2428,x,.601,.875*s,.32,.053,.33,.019);
  }
 }
 const map=new CanvasTexture(sheet);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 body.add(new Mesh(mergeGeometries(signs),new MeshBasicMaterial({map})),new Mesh(mergeGeometries(trim),material));
 // Local strip-light falloff, road lights sweeping across the seats, and
 // straps swinging on their own pivots. No extra lights in the campus pass.
 const ride={value:new Vector3()};
 material.onBeforeCompile=shader=>{
  shader.uniforms.busRide=ride;
  const vars='uniform vec3 busRide; varying vec3 busP,busN;\n';
  shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   busP=position;busN=normal;
   if(position.y>1.99 && position.y<2.35 && abs(abs(position.z)-.534)<.023){
    float hook=-4.14+.768*floor((position.x+4.14)/.768+.5);
    if(abs(hook+1.068)<.01)transformed.x-=.19;
    if(abs(hook+2.604)<.01)transformed.x+=.06;
    transformed.x+=(2.352-position.y)*(busRide.y+.018*sin(busRide.z+hook*.53));
   }`);
  shader.fragmentShader=vars+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float across=abs(busP.z);
   float dx=max(abs(mod(busP.x+4.19+.8135,1.627)-.8135)-.66,0.);
   float offset=across-.676;
   float lamp=1./(1.+26.*dx*dx+32.*offset*offset+3.*pow(abs(2.61-busP.y),2.));
   float high=smoothstep(.55,2.35,busP.y);
   float sweep=max(0.,cos((busP.x+busRide.x)*.44+busP.y*.65));
   float area=(.055+.24*high+.12*max(busN.y,0.)+.72*lamp);
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
   float face=abs(dot(normal,normalize(vViewPosition)));
   float shine=pow(max(0.,1.-face),3.);
   float spec=pow(max(0.,dot(reflect(-normalize(vViewPosition),normal),vec3(-.44,.77,.46))),20.);
   if(busP.y<.59 && busN.y>.8){
    vec2 cell=fract(busP.xz*35.)-.5;
    float tread=1.-smoothstep(.18,.34,length(cell));
    area+=.17*exp(-pow(across*2.75,2.));
    area*=1.-.19*tread*clamp(1.-fwidth(busP.x)*32.,0.,1.);
    area*=1.-.84*smoothstep(.39,.78,across);
   }
   vec3 sky=vec3(.53,.81,.97)*area+vec3(.42,.19,.062)*pow(sweep,8.)*(.23+across*.72);
   totalEmissiveRadiance+=diffuseColor.rgb*sky*(.58+.54*face+grain*.14);
   totalEmissiveRadiance+=vec3(.42,.71,.87)*(.11*lamp*lamp+.065*shine+.085*spec);
  `);
 };
 // A second, virtual pair of ceiling strips in the side glass. Projecting
 // from the eye keeps the reflections attached to the cabin as it brakes.
 glass.onBeforeCompile=shader=>{
  const vars='varying vec3 pane,passenger;\n';
  shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   pane=position;
   passenger=(vec4(cameraPosition-modelMatrix[3].xyz,0.)*modelMatrix).xyz;`);
  shader.fragmentShader=vars+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(abs(pane.z)>1.19){
    vec2 ray=(pane.xy-passenger.xy)/abs(pane.z-passenger.z);
    for(int i=0;i<2;i++){
     vec2 pt=pane.xy+ray*(.537+float(i)*1.352);
     float dx=max(abs(mod(pt.x+5.0035,1.627)-.8135)-.66,0.);
     float falloff=abs(pt.y-2.61)+dx;
     float glow=.32*(1.-smoothstep(.01,.047,falloff))+.11*exp(-falloff*9.);
     totalEmissiveRadiance+=vec3(.83,.9,1.)*glow*(1.-smoothstep(4.6,4.95,abs(pt.x)));
    }
   }`);
 };
 return ride;
}

export function createNightBus({scene,gate,nav}){
 const {body,setDoors,wheels,radius}=createSeoulBus(),ride=saloon(body);
 const {road,platform,length}=createTraffic().fleet[0].lane;
 const signal=createTrafficSignals(scene),lights=scene.getObjectByName('경인로 · 횡단보도 신호')?.geometry;
 const original=lights&&{...lights.drawRange};
 const eye=new Vector3(),ahead=new Vector3(),rear=new Vector3();
 // Walk down the platform to its lowered nose, follow the zebra crossing,
 // then pass between the open pedestrian gates along the tactile paving.
 const exit=10,duration=39;
 const route=new CatmullRomCurve3([
  [86.683,11.125],[77.90,15.72],[70.89,19.49],[65.06,22.38],[59.79,25.29],
  [57.32,27.09],[55.88,27.94],[54.50,26.68],[49,20.33],[47.67,18.84],
  [43.1,16.06],[42.14,14.32],[42.06,8.5],[gate.x,1.1]
 ].map(([x,z])=>new Vector3(x,nav.sample({r:'base',y:z<2?gate.y:.69},x,z,true),z)));
 route.points.push(new Vector3(gate.x,gate.y,gate.z));
 route.arcLengthDivisions=640;
 const distance=route.getLength(),speed=distance/(duration-exit-.8);
 function walk(t,sway){
  const left=duration-t,elapsed=t-exit;
  const s=left<.95?distance-speed*left**2/1.9:speed*(elapsed<.65?elapsed**2/1.3:elapsed-.325);
  const pace=Math.min(1,elapsed/.65,left/.95),step=ease(pace,0,1)*sway,stride=s*2*Math.PI/1.02+28;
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
  signal.set(t<19?'green':t<21?'yellow':t<22?'clear':'red');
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
  eye.set(-3.36+3.31*aisle+.073*settle*sway,
   2.062+.012*movement*Math.sin(t*12.2)+.021*pace*sway*Math.sin(stride)-.33*drop-.076*Math.sin(land*14)*Math.exp(-land*6),
   .017+2.69*out+.034*movement*Math.sin(t*2.4));
  eye.applyMatrix4(body.matrixWorld);
  const angle=(.1+.008*movement*Math.sin(2.44*t)+1.47*ease(t,7.21,8.63))*(1-ease(t,9.02,exit));
  const dip=ease(t,8.22,8.94)*(1-ease(t,9.01,exit));
  ahead.set(Math.cos(angle),-.052-.142*ease(t,1.03,2.66)-.19*dip-.028*settle*sway,Math.sin(angle)).applyQuaternion(body.quaternion);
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
  if(lights)lights.setDrawRange(original.start,original.count);
  body.removeFromParent();
  const resources=new Set();
  body.traverse(o=>{
   if(o.isMesh){resources.add(o.geometry);resources.add(o.material);if(o.material.map)resources.add(o.material.map);}
  });
  for(const resource of resources)resource.dispose();
 }
 return {update,dispose,duration};
}
