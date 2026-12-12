import {BoxGeometry,BufferGeometry,CanvasTexture,CylinderGeometry,DodecahedronGeometry,Float32BufferAttribute,Group,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,Object3D,PlaneGeometry,SRGBColorSpace,Vector3} from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';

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
    if(Math.abs(v.x+14.2)>.26||Math.abs(v.z+30.13)>.26||Math.abs(v.y-13.18)>.24)continue;
    v.x-=1.65;v.z+=.86;
   }
   v.applyMatrix4(local);p.setXYZ(i,v.x,v.y,v.z);
  }
  p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
 }
 // V24 00:04. The scattered cubes have thin projecting metal seat caps.
 mesh(group,mergeGeometries(seats.slice(6).map(([x,z])=>box(x,13.173,z,.495,.467,.495))),
  new MeshStandardMaterial({color:0xb9b8b0,roughness:.83}),'잔디밭 각석');
 mesh(group,mergeGeometries(seats.map(([x,z])=>box(x,13.422,z,.512,.031,.512))),
  new MeshStandardMaterial({color:0xd6d4d0,metalness:.54,roughness:.29}),'각석 상판');
 // V24 00:09–00:12 shows a second row along the library side.
 const furniture=shell.getObjectByName('exterior_204_204_192@1'),g=furniture.geometry;
 const p=g.attributes.position,v=new Vector3(),positions=[];
 for(let i=0;i<g.index.count;i+=3){
  v.fromBufferAttribute(p,g.index.getX(i)).applyMatrix4(furniture.matrixWorld);
  if(v.x< -11.64||v.x> -9.72||v.z< -29.04||v.z> -21.15||v.y<13.17||v.y>13.97)continue;
  for(let j=0;j<3;j++){
   v.fromBufferAttribute(p,g.index.getX(i+j)).applyMatrix4(furniture.matrixWorld);
   positions.push(v.x+3.25,v.y,v.z);
  }
 }
 const row=new BufferGeometry();row.setAttribute('position',new Float32BufferAttribute(positions,3));row.computeVertexNormals();
 mesh(group,row,new MeshStandardMaterial({color:0xeeeede,roughness:.54,metalness:.18}),'테이블과 의자');
 const steel=[];
 for(const z of posts)for(const x of [-12.77,-8.32]){
  steel.push(new CylinderGeometry(.068,.068,3.18,16).translate(x,14.76,z),
   new CylinderGeometry(.105,.12,.017,20).translate(x,13.182,z));
 }
 steel.push(box(-10.54,16.351,-25.08,4.69,.017,9.68));
 mesh(group,mergeGeometries(steel),new MeshStandardMaterial({color:0xdbdeda,metalness:.83,roughness:.19}),'반사 차양과 원기둥');
 mesh(group,box(-7.705,13.004,-30.626,3.15,.112,.344),new MeshStandardMaterial({color:0xb5926e}),'데크 계단');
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
 const small=renderer.capabilities.maxTextureSize<8192||navigator.deviceMemory<=4||matchMedia('(pointer:coarse)').matches;
 const r=new Reflector(new PlaneGeometry(right-left,back-front),{textureWidth:small?384:768,textureHeight:small?256:512,multisample:0,clipBias:.0001});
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
  const near=distance<21&&camera.position.y>level;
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
