import {BoxGeometry,CanvasTexture,CylinderGeometry,DodecahedronGeometry,Group,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,Object3D,PlaneGeometry,SRGBColorSpace,Vector3} from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';
import {isIOS} from './ios-compat.js';

// V24 00:04–00:09, P89, R03. The long channel sits between the steel
// canopy posts and the narrow timber seat. Dimensions follow the deck grid.
const left=-14.39,right=-12.98,front=-30.09,back=-21.23,level=13.126,deck=13.172;
const posts=[-29.8,-27.44,-25.076,-22.712,-20.352],tables=[-28.65,-26.26,-23.78,-21.53];
const seats=[[-19.83,-20.14],[-18.42,-22.28],[-16.8,-25.94],[-15.69,-27.51],[-15.85,-29.27],[-11.72,-31.51],
 [-16.05,-23.6],[-17.36,-24.46],[-19.47,-22.84],[-21.84,-20.41],[-16.93,-22.06]];

export function plazaWaterWalk(s,x,z){
 if(x< -22.5||x> -5.97||z< -32.1||z> -19.5||s.y<12.57||s.y>13.48)return;
 if(x>left-.19&&x<right+.19&&z>front-.18&&z<back+.18)return null;
 if(seats.some(([u,v])=>Math.abs(x-u)<.46&&Math.abs(z-v)<.46))return null;
 if(x>=left-.643&&x<=left&&z> -30.453&&z< -19.963)return deck+.042;
 if(x> -14.94&&z> -30.46&&z< -19.96){
  if((Math.abs(x+12.77)<.25||Math.abs(x+8.32)<.25)&&posts.some(t=>Math.abs(t-z)<.25))return null;
  if((Math.abs(x+10.68)<1.11||Math.abs(x+7.43)<1.11)&&tables.some(t=>Math.abs(t-z)<.52))return null;
  return deck;
 }
 if(x> -9.28&&x< -6.13&&z> -30.8&&z<=-30.46)return 13.06;
}

function mesh(group,g,m,name){
 const o=new Mesh(g,m);o.name='한볕뜰 · '+name;group.add(o);return o;
}
const box=(x,y,z,w,h,d)=>new BoxGeometry(w,h,d).translate(x,y,z);

// V24 00:09–12. One repeated pair of wire chairs and a folding table.
function deckTables(shell,group){
 const furniture=shell.getObjectByName('exterior_204_204_192@1');
 const {geometry}=trimVolumes(furniture,[[-11.68,-9.68,13.173,14,-29.07,-21.1]]);
 if(geometry)furniture.geometry=geometry;
 const parts=[box(0,.74,0,.688,.032,.698)];
 function rod(x,y,z,X,Y,Z,r=.011){
  const a=new Vector3(x,y,z),b=new Vector3(X,Y,Z);
  const g=new CylinderGeometry(r,r,a.distanceTo(b),5,1,true);
  g.applyMatrix4(new Matrix4().lookAt(a,b,new Vector3(0,1,0)).multiply(new Matrix4().makeRotationX(Math.PI/2)));
  parts.push(g.translate((x+X)/2,(y+Y)/2,(z+Z)/2));
 }
 for(const s of [-1,1]){
  for(const d of [-1,1]){
   rod(s*.284,.012,d*.26,-s*.276,.731,d*.243,.014);
   const z=d*.231;
   for(const x of [.469,.886])rod(x*s,.032,z,s*(x+.021),.436,z);
   rod(.469*s,.03,z,.886*s,.03,z);
   rod(.49*s,.438,z,.899*s,.438,z);
  }
  for(let i=0;i<=10;i++){
   const z=(i-5)*.046;
   rod(.48*s,.443,z,.88*s,.443,z,.006);
   rod(.88*s,.443,z,.93*s,.486,z,.006);
   rod(.93*s,.486,z,.991*s,.813-.0016*(i-5)**2,z,.006);
  }
  rod(.48*s,.437,-.236,.48*s,.437,.236);
  rod(.883*s,.437,-.236,.883*s,.437,.236);
  for(let i=-5;i<5;i++)
   rod(.991*s,.813-.0016*i*i,.046*i,.991*s,.813-.0016*(i+1)**2,.046*(i+1),.009);
 }
 const row=new InstancedMesh(mergeGeometries(parts),new MeshStandardMaterial({color:0xf4f3ed,roughness:.54,metalness:.15}),2*tables.length);
 row.name='한볕뜰 · 테이블과 철제 의자';
 let i=0;
 for(const z of tables)for(const x of [-10.68,-7.43])row.setMatrixAt(i++,new Matrix4().makeTranslation(x,deck,z));
 group.add(row);
}

// A few vertices of the terrain under the lawn protruded above the grass
// and through the timber step. Keep the shared exterior face order intact.
function seating(shell,group){
 for(const id of ['204_204_180','180_180_168','96_96_72']){
  const o=shell.getObjectByName('exterior_'+id+'@1'),g=o.geometry,p=g.attributes.position;
  const v=new Vector3(),local=o.matrixWorld.clone().invert();
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
   if(id==='96_96_72'){
    if(v.x< -24.1||v.x> -14.9||v.z< -30.1||v.z> -20.9||v.y<12.915||v.y>13.22)continue;
    v.y=12.907;
   }else{
    // The corner seat belongs beside the deck, clear of the channel.
    if(Math.abs(v.y-13.18)>.24)continue;
    if(Math.abs(v.x+14.2)<.26&&Math.abs(v.z+30.13)<.26){
     v.x-=1.65;v.z+=.86;
    }else if(!seats.some(([x,z])=>Math.abs(v.x-x)<.26&&Math.abs(v.z-z)<.26))continue;
    if(v.y>13.39)v.y=13.334;
   }
   v.applyMatrix4(local);p.setXYZ(i,v.x,v.y,v.z);
  }
  p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
 }
 // V24 00:04. The scattered cubes have thin projecting metal seat caps.
 mesh(group,mergeGeometries(seats.slice(6).map(([x,z])=>box(x,13.137,z,.495,.395,.495))),
  new MeshStandardMaterial({color:0xb9b8b0,roughness:.83}),'잔디밭 각석');
 mesh(group,mergeGeometries(seats.map(([x,z])=>box(x,13.343,z,.512,.023,.512))),
  new MeshStandardMaterial({color:0xd6d4d0,metalness:.54,roughness:.29}),'각석 상판');
 deckTables(shell,group);
 const steel=[];
 for(const z of posts)for(const x of [-12.77,-8.32]){
  steel.push(new CylinderGeometry(.068,.068,3.18,16).translate(x,14.76,z),
   new CylinderGeometry(.105,.12,.017,20).translate(x,13.182,z));
 }
 for(const z of posts){
  steel.push(box(-10.54,16.321,z,4.69,.05,.027));
  for(const x of [-12.77,-8.32])
   steel.push(new CylinderGeometry(.093,.093,.012,12).translate(x,16.288,z));
 }
 for(let i=0;i<4;i++)for(let j=0;j<3;j++)
  steel.push(box(-12.102+j*1.563,16.351,-28.71+i*2.42,1.553,.017,2.408));
 // V24 00:14. Folded cladding covers the panel edges on all four sides.
 for(const x of [-12.923,-8.157])steel.push(box(x,16.31,-25.08,.074,.146,9.76));
 for(const z of [-29.995,-20.165])steel.push(box(-10.54,16.31,z,4.84,.146,.074));
 steel.push(new CylinderGeometry(.042,.042,.115,12).translate(-6.067,13.61,-30.68));
 mesh(group,mergeGeometries(steel),new MeshStandardMaterial({color:0xdbdeda,metalness:.83,roughness:.19}),'반사 차양과 원기둥');
 const steps=[box(-7.705,13.004,-30.626,3.15,.112,.344),box(-7.705,12.934,-30.923,3.15,.034,.25)];
 mesh(group,mergeGeometries(steps),new MeshStandardMaterial({color:0xb5926e}),'데크 계단');
 // V24 00:06. Three parallel boards overhang the recessed stone base.
 const rim=[];
 for(let i=0;i<3;i++)rim.push(box(left-.108-i*.214,13.192,-25.208,.209,.044,10.49));
 for(const y of [13.018,13.118])rim.push(box(-15.007,y,-25.208,.136,.096,10.49));
 mesh(group,mergeGeometries(rim),new MeshStandardMaterial({color:0xb99671,roughness:.79}),'수로 목재 벤치');
}

function caution(group){
 const c=document.createElement('canvas');c.width=256;c.height=382;
 const a=c.getContext('2d');
 a.fillStyle='#eeefeb';a.fillRect(0,0,256,382);
 a.fillStyle='#334863';a.fillRect(12,13,232,14);
 a.beginPath();a.moveTo(128,58);a.lineTo(225,222);a.lineTo(31,222);a.closePath();
 a.fillStyle='#f9cd31';a.fill();a.strokeStyle='#1e2023';a.lineWidth=11;a.stroke();
 a.beginPath();a.arc(151,138,13,0,2*Math.PI);a.fillStyle='#222';a.fill();
 a.beginPath();a.moveTo(104,126);a.lineTo(137,153);a.lineTo(106,174);a.lineTo(90,148);a.moveTo(137,153);a.lineTo(159,183);a.moveTo(106,174);a.lineTo(147,196);a.lineCap='round';a.stroke();
 a.fillStyle='#f9d949';a.fillRect(9,274,238,91);
 a.fillStyle='#242525';a.textAlign='center';a.font='bold 38px Malgun Gothic';a.fillText('넘어짐 주의',128,333);
 const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;
 const stand=new Group();group.add(stand);stand.position.set(-14.187,level,-27.84);
 const plastic=new MeshStandardMaterial({color:0xffb329,roughness:.44}),label=new MeshStandardMaterial({map});
 const panel=mergeGeometries([box(0,.017,0,.36,.034,.027),box(0,.345,0,.34,.43,.027),box(0,.625,0,.34,.042,.027),
 ...[-1,1].map(d=>box(d*.14,.317,0,.054,.62,.027))]);
 const face=new PlaneGeometry(.269,.405).translate(0,.346,.0145);
 for(const d of [-1,1]){
  const leaf=new Group();stand.add(leaf);leaf.position.z=d*.18;
  leaf.rotation.order='YXZ';leaf.rotation.y=d<0?Math.PI:0;leaf.rotation.x=-.283;
  mesh(leaf,panel,plastic,'수경 시설 표지');mesh(leaf,face,label,'넘어짐 주의');
 }
}

function waterSurface(renderer,schedule){
 if(isIOS){
  const r=new Mesh(new PlaneGeometry(right-left,back-front),new MeshStandardMaterial({color:0x1b272c,roughness:.14,metalness:.65}));
  r.name='한볕뜰 · 잔물결';r.rotation.x=-Math.PI/2;r.position.set((right+left)/2,level,(front+back)/2);
  r.userData.dmuLettering=true;
  return r;
 }
 const r=new Reflector(new PlaneGeometry(right-left,back-front),{textureWidth:768,textureHeight:512,multisample:0,clipBias:.0001});
 r.name='한볕뜰 · 잔물결';r.rotation.x=-Math.PI/2;r.position.set((right+left)/2,level,(front+back)/2);
 r.userData.dmuLettering=true;
 const m=r.material;
 m.uniforms.time={value:0};m.uniforms.strength={value:0};m.uniforms.evening={value:false};
 m.vertexShader='varying vec3 point;\n'+m.vertexShader.replace('#include <logdepthbuf_vertex>','point=(modelMatrix*vec4(position,1.)).xyz;\n#include <logdepthbuf_vertex>');
 m.fragmentShader=`
 #include <logdepthbuf_pars_fragment>
 varying vec3 point;
 varying vec4 vUv;
 uniform float time,strength;
 uniform bool evening;
 uniform sampler2D tDiffuse;
 void main(){
  #include <logdepthbuf_fragment>
  vec2 p=point.xz;
  float t=time, a=sin(p.x*7.+p.y*9.+t*.87), b=sin(p.x*13.-p.y*4.-t*1.21);
  vec2 wave=vec2(a+.65*sin(p.x*28.+b+p.y*16.+t*1.9),b+.57*sin(p.y*31.+a-t*1.62));
  wave+=.25*sin(p.xy*vec2(81.,67.)+p.yx*31.+a+b+t*2.37);
  vec3 V=normalize(cameraPosition-point);
  float angle=clamp(V.y+wave.y*.011,0.,1.);
  vec2 uv=vUv.xy/max(vUv.w,.001)+wave*vec2(.0014,.0026);
  vec3 sky=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
  float seam=abs(p.x+13.685+wave.x*.003);
  vec3 bed=vec3(.018,.024,.027)+.009*(a*.4+b*.2)+.065*(1.-smoothstep(.021,.029,seam));
  if(evening)bed*=vec3(.21,.24,.33);
  float edge=min(.705-abs(p.x+13.685),4.43-abs(p.y+25.66));
  vec3 water=mix(bed,sky,(.13+.72*pow(1.-angle,2.5))*strength);
  water*=.60+.4*smoothstep(.0,.055,edge);
  gl_FragColor=vec4(water,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
 // Reuse the texture while the observer rests. Only the waves need a tick.
 const render=r.onBeforeRender,prev=new Matrix4(),vp=new Matrix4();
 let pending=false,lastEvening;
 r.onBeforeRender=function(gl,scene,camera){
  const distance=camera.position.distanceTo(r.position);
  const near=!scene.userData.lowPower&&distance<21&&camera.position.y>level;
  const evening=Boolean(scene.userData.evening);
  m.uniforms.evening.value=evening;
  m.uniforms.strength.value=near?Math.min(1,(21-distance)/6):0;
  if(!near)return;
  m.uniforms.time.value=performance.now()*.001;
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(lastEvening!==evening||!prev.equals(vp)){
   render.call(r,gl,scene,camera);prev.copy(vp);lastEvening=evening;
  }
  if(schedule&&!pending&&distance<12&&camera.userData.walk&&!document.hidden){
   pending=true;
   setTimeout(()=>{pending=false;if(!document.hidden&&!gl.getContext().isContextLost())schedule();},67);
  }
 };
 return r;
}

export function addPlazaWater(model,scene,renderer,schedule){
 const shell=model.getObjectByName('DMU_EXTERIOR'),floor=shell.getObjectByName('exterior_168_144_120@1');
 const {geometry}=trimVolumes(floor,[[left,right,13.16,13.18,front,back]]);
 if(!geometry)return;
 floor.geometry=geometry;
 const group=new Group();group.name='한볕뜰 · 수경 시설';
 group.matrix.copy(model.matrixWorld).invert();group.matrixAutoUpdate=false;model.add(group);
 seating(shell,group);
 const w=right-left,d=back-front,x=(left+right)/2,z=(front+back)/2;
 const trim=[box(x,13.042,z,w,.024,d)];
 trim.push(new CylinderGeometry(.035,.041,.636,10).translate(-6.067,13.243,-30.68));
 // The small metal fittings break the reflection in front of the gravel.
 for(let i=0;i<6;i++){
  const v=front+.68+i*1.12;
  trim.push(new CylinderGeometry(.102,.12,.08,12).translate(x,level-.028,v),
   new CylinderGeometry(.036,.049,.032,10).translate(x,level+.024,v));
 }
 for(const u of [left,right])trim.push(box(u,13.109,z,.022,.128,d));
 for(const v of [front,back])trim.push(box(x,13.109,v,w,.128,.022));
 mesh(group,mergeGeometries(trim),new MeshStandardMaterial({color:0x262727,roughness:.49}),'수로 턱');
 const rocks=new InstancedMesh(new DodecahedronGeometry(1,0),new MeshStandardMaterial({color:0x383b3e,roughness:.49}),20*24);
 rocks.name='한볕뜰 · 검은 자갈';rocks.userData.dmuLettering=true;
 const rock=new Object3D();let seed=24;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<rocks.count;i++){
  rock.position.set(left+.045+(i%20)*.069+(random()-.5)*.031,level+random()*.025,back-.042-Math.floor(i/20)*.067+(random()-.5)*.027);
  rock.rotation.set(.25*random(),6.28*random(),.3*random());rock.scale.set(.043+.017*random(),.022+.015*random(),.037+.013*random());
  rock.updateMatrix();rocks.setMatrixAt(i,rock.matrix);
 }
 group.add(rocks,waterSurface(renderer,schedule));caution(group);
 group.updateMatrixWorld(true);
}
