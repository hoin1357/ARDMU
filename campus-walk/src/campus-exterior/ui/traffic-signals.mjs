import {CanvasTexture,CylinderGeometry,Mesh,MeshBasicMaterial,PlaneGeometry,SRGBColorSpace} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {details} from './detail-kit-v58.mjs';

const name='경인로 · 횡단보도 신호',phases=['green','yellow','red','clear'];
const ink=0x202526,post=0x4c5554;

// One small self-lit sheet: red, amber, green and the two pedestrian figures.
function lenses(){
 const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
 sheet.width=480;sheet.height=96;
 for(const [i,c] of ['#ff3021','#ffbd17','#14f39d','#ff3220','#22ffad'].entries()){
  ctx.setTransform(1,0,0,1,i*96+48,48);
  ctx.fillStyle=ctx.strokeStyle=ctx.shadowColor=c;ctx.shadowBlur=8;
  ctx.beginPath();ctx.arc(0,i<3?0:-20,i<3?29:6,0,2*Math.PI);ctx.fill();
  if(i<3)continue;
  const walk=i===4;
  ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();
  ctx.moveTo(0,-10);ctx.lineTo(walk?-3:0,6);
  ctx.moveTo(-13,walk?5:8);ctx.lineTo(-9,walk?1:-8);ctx.lineTo(0,-10);
  ctx.lineTo(9,walk?-1:-8);ctx.lineTo(13,walk?-1:8);
  ctx.moveTo(walk?-15:-5,23);ctx.lineTo(walk?-3:0,6);ctx.lineTo(7,walk?13:6);ctx.lineTo(walk?13:6,23);
  ctx.stroke();
 }
 const map=new CanvasTexture(sheet);map.colorSpace=SRGBColorSpace;
 return new MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
}

// Local +X faces the approaching vehicles and +Z points across the road.
// Both ends of the crossing have pedestrian heads. Only the two diagonally
// opposite posts carry the long arms over their respective approach lanes.
export function fitTrafficSignals(model,{block}){
 const lamps=[[],[],[],[],[]];
 for(const [x,y,z,angle,arm] of [
  [50.46,.636,14.69,-33,true],[42.34,.453,21.59,-42,false],
  [68.514,-.101,48.493,132,true],[72.131,.089,44.854,146,false]
 ]){
  block(x-.18,x+.18,z-.18,z+.18,y-.2,y+2.5);
  const k=details(model,null,[x,y,z,angle]);
  function lamp(i,u,h,v){
   const ped=i>2,g=new PlaneGeometry(.51,.51).rotateY(ped?0:Math.PI/2).translate(u,h,v);
   g.applyMatrix4(k.group.matrix);
   const uv=g.attributes.uv;
   for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))/5);
   lamps[i].push(g);
  }
  const H=arm?6.87:3.43;
  k.part(new CylinderGeometry(arm?.096:.064,arm?.155:.09,H+.17,12),post,0,(H-.17)/2,0);
  k.part(new CylinderGeometry(.182,.21,.63,12),ink,0,.204,0);
  k.box(ink,-.218,.218,.16,.39,1.98,2.92);
  k.box(post,-.05,.05,.065,.18,2.14,2.74);
  for(const [i,h] of [[3,2.675],[4,2.225]]){
   k.part(new CylinderGeometry(.18,.18,.052,16),0x101515,0,h,.41).rotation.x=Math.PI/2;
   k.box(ink,-.197,.197,.39,.615,h+.18,h+.215);
   lamp(i,0,h,.443);
  }
  if(arm){
   k.box(post,-.075,.075,-.24,12.5,6.06,6.21);
   k.box(post,-.037,.037,0,5.1,6.37,6.44).rotation.x=.1;
   for(const v of [3.49,10.87]){
    k.box(ink,-.111,.112,v-.676,v+.676,5.31,5.87);
    k.box(post,-.055,.055,v-.35,v+.35,5.85,6.14);
    for(let i=0;i<3;i++){
     const d=v+(1-i)*.416;
     k.part(new CylinderGeometry(.178,.178,.064,16),0x101515,.14,5.595,d).rotation.z=Math.PI/2;
     k.box(ink,.113,.33,d-.19,d+.19,5.776,5.816);
     lamp(i,.178,5.595,d);
    }
   }
   k.box(0x31638b,-.075,.075,5.42,9,5.11,5.96);
   k.sign(.082,5.546,7.21,Math.PI/2,3.41,.716,'경인로   Gyeongin-ro',0xeeeae0);
  }
  // Campus kerb at the side-street junction, July 2026 Roadview.
  if(arm&&angle<0){
   k.box(post,-.078,.078,.095,2.12,4.68,4.75);
   k.box(0x265482,-.055,.055,.22,2.11,4.23,4.68);
   k.sign(.066,4.46,1.165,Math.PI/2,1.69,.31,'경인로47길',0xf5f0df);
   k.box(0xe6b239,-.052,.052,.16,.99,3.51,3.98);
   k.box(post,-.04,.04,.08,.21,3.65,3.84);
   k.sign(.063,3.75,.575,Math.PI/2,.65,.29,'100m',0x262729);
  }
  k.finish();
 }
 // Each phase draws four traffic lights and four pedestrian indicators.
 // A phase change only selects a range in the shared index buffer.
 const faces=[[2,3],[1,3],[0,4],[0,3]].flatMap(pair=>pair.flatMap(i=>lamps[i]));
 const lights=new Mesh(mergeGeometries(faces),lenses());
 lights.name=name;lights.layers.set(1);
 lights.geometry.setDrawRange(0,48);model.add(lights);
}

export function createTrafficSignals(scene){
 const lights=scene.getObjectByName(name);
 return {set(phase){
  lights?.geometry.setDrawRange(48*phases.indexOf(phase),48);
 }};
}
