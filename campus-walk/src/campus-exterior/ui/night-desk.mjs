import {AdditiveBlending,CircleGeometry,CylinderGeometry,MathUtils,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,ShaderMaterial,Vector3} from 'three';
import {group,mesh,parts,halo,texture} from './night-props.mjs';
import {questions} from './night-exam.mjs';
import {stageLens} from './h8-auditorium.mjs';

// Both beams end under the parquet. Depth testing cuts each one against
// the actual desk, paper and chair as the camera walks across the court.
function stageSpots(root){
 const lights=group(root,'무대 조명'),level={value:1},lamps=[];
 for(const side of [-1,1]){
  const p=stageLens.clone();p.x*=side;
  const axis=new Vector3(0,.24,0).sub(p).normalize();
  const lens=group(lights,'무대 투광기',p.x,p.y,p.z);
  lens.quaternion.setFromUnitVectors(new Vector3(0,0,1),axis);
  const rim=mesh(lens,new CylinderGeometry(.091,.081,.17,16),new MeshBasicMaterial({color:0x17171a}),0,0,-.08);
  rim.rotation.x=Math.PI/2;
  const glass=new MeshBasicMaterial({color:0xfff4d6,transparent:true,depthWrite:false});
  mesh(lens,new CircleGeometry(.076,18),glass,0,0,.01);
  const bloom=halo(lens,0,0,.014,1.52,1.52,0xffdeaf,1,false);
  bloom.blending=AdditiveBlending;
  lamps.push(glass,bloom);
  const distance=(p.y+1.4)/-axis.y;
  const beam=mesh(lens,new CylinderGeometry(.074,.074+.061*distance,distance,32,1,true),
   new ShaderMaterial({
    uniforms:{level,deck:{value:root.position.y}},transparent:true,depthWrite:false,blending:AdditiveBlending,
    vertexShader:`
     #include <common>
     #include <logdepthbuf_pars_vertex>
     uniform float deck;
     varying vec3 radial,eye;
     varying float travel,depth,above;
     void main(){
      vec4 view=modelViewMatrix*vec4(position,1.);
      vec3 along=normalize(modelViewMatrix[1].xyz);
      eye=view.xyz-along*dot(view.xyz,along);
      radial=mat3(modelViewMatrix)*vec3(position.x,0.,position.z);
      travel=1.-uv.y;
      depth=-view.z;
      above=(modelMatrix*vec4(position,1.)).y-deck;
      gl_Position=projectionMatrix*view;
      #include <logdepthbuf_vertex>
     }`,
    fragmentShader:`
     #include <logdepthbuf_pars_fragment>
     uniform float level;
     varying vec3 radial,eye;
     varying float travel,depth,above;
     void main(){
      #include <logdepthbuf_fragment>
      float chord=smoothstep(.28,1.,-dot(normalize(eye),normalize(radial)));
      float fog=chord*chord*(.05+.22*exp(-6.*travel))*smoothstep(.7,3.,depth)*smoothstep(0.,.57,above);
      gl_FragColor=vec4(1.,.92,.78,level*fog);
     }`
   }),0,0,distance/2);
  beam.rotation.x=-Math.PI/2;
 }
 return progress=>{
  level.value=1-MathUtils.smoothstep(progress,.3,.58);
  lights.visible=level.value>0;
  for(const mat of lamps)mat.opacity=level.value;
  return level.value;
 };
}

// The player leans over the same desk throughout the exam.
export function createExamDesk(scene,{desk,table}){
 const root=group(scene,'B307 · 기말고사',table.x,table.y,table.z,-desk.yaw);
 const spots=stageSpots(root);
 const source=root.localToWorld(stageLens.clone());
 const key=[source.x,source.y,source.z,table.x,table.y+.24,table.z,0xffe8c3,0,29,.089,50];
 const chair=group(root,'의자',0,0,.67),paper=group(root,'답안지',0,.757,.02);
 const barrel=group(root,'볼펜',.15,.761,.026,-.19);
 const frame=parts(root),seat=parts(chair),pen=parts(barrel,{roughness:.39});
 const enamel=0x595954,foot=0x282724,wood=0xbe8c54;
 for(const side of [-1,1]){
  for(const front of [-1,1]){
   const x=.305*side,z=.203*front;
   frame.box(enamel,x,.36,z,.03,.717,.03,.004);
   frame.box(foot,x,.016,z,.035,.032,.035,.005);
   seat.box(enamel,.17*side,.219,.16*front,.025,.436,.025,.004,front*.07);
   seat.box(foot,.17*side,.015,.175*front,.03,.03,.03,.003);
   halo(root,x,.007,z,.25,.22,0x180f09,.62);
   halo(chair,.17*side,.007,.175*front,.17,.15,0x180f09,.69);
  }
  frame.box(enamel,.305*side,.686,0,.032,.069,.42,.005);
  seat.box(enamel,.17*side,.598,.19,.025,.45,.026,.005,.1);
 }
 frame.box(enamel,0,.65,-.19,.61,.151,.024,.007);
 frame.box(enamel,0,.69,.196,.61,.054,.028,.004);
 frame.box(0x7a5230,0,.735,0,.704,.031,.51,.012);
 frame.box(wood,0,.749,0,.7,.012,.5,.005);
 seat.box(wood,0,.445,0,.43,.038,.407,.018);
 seat.box(wood,0,.762,.209,.433,.188,.036,.017,.1);
 halo(root,0,.006,.25,1.62,1.98,0x17100a,.63);
 const map=texture(1400,1000,(c,w,h)=>{
  // Long, gently curved grain and broken pores in the varnished desktop.
  c.fillStyle='#c59765';c.fillRect(0,0,w,h);
  let seed=307;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let y=-16;y<h+16;y++){
   const bend=8*Math.sin(.033*y)+4*Math.sin(.071*y);
   c.strokeStyle=random()<.38?'#ffe3ac':'#613312';
   c.globalAlpha=.03+.12*random();
   c.lineWidth=.38+random()*1.54;
   c.beginPath();c.moveTo(0,y);
   c.bezierCurveTo(w*.42,y+bend,w*.73,y-bend*1.4,w,y+bend*.35);
   c.stroke();
   for(let i=0;i<7;i++){
    c.fillStyle=i%2?'#592d0a':'#ffe0a4';c.fillRect(w*random(),y,2+random()*42,.62);
   }
  }
 });
 // The contact shadow goes with the pen when it leaves the desk.
 halo(barrel,.003,-.005,.004,.028,.19,0x281307,.68);
 const top=mesh(root,new PlaneGeometry(.693,.492),new MeshStandardMaterial({map,emissiveMap:map,emissive:0xffefd4,emissiveIntensity:.52}),0,.7555,0);
 top.rotation.x=-Math.PI/2;
 const fibre=new Image();
 function printSheet(c,result){
  c.fillStyle='#fffdf5';c.fillRect(0,0,512,728);
  if(fibre.naturalWidth)c.drawImage(fibre,0,0,512,728);
  c.fillStyle='#171819';c.font='bold 27px serif';c.textAlign='center';
  c.fillText('동양미래대학교 기말고사',256,65);
  c.font='14px serif';
  for(const y of [79,109,139])c.fillRect(36,y,440,y===109?1:2);
  for(const x of [119,247,331])c.fillRect(x,79,1,60);
  for(const [i,s] of ['교과목명','심야출결','시험 장소','8호관 대강당','응시 인원','1명','시험 문항','총 4문항'].entries())
   c.fillText(s,[77,182,289,403][i%4],99+30*Math.floor(i/4));
  c.textAlign='left';c.font='13px sans-serif';
  c.fillText('※ 문항별로 하나씩 고르세요. 모두 맞혀야 통과합니다.',36,163);
  c.fillRect(36,175,440,1);
  const rows=result?[...questions,result.extra]:questions;
  for(const [i,[title,choices]] of rows.entries()){
   const y=207+i*83;
   c.font='bold 17px serif';c.fillStyle='#171819';
   if(i===4){
    c.fillText('5.',36,y);
    c.drawImage(result.heading,65,y-24,result.heading.width*32/result.heading.height,32);
   }else c.fillText((i+1)+'.  '+title,36,y,431);
   c.fillStyle='#171819';c.font='16px serif';
   for(const [j,label] of choices.entries())c.fillText('①②③'[j]+' '+label,65+j*136,y+35,132);
   if(!result)continue;
   const x=72+136*result.answers[i];
   c.strokeStyle='#13223c';c.lineWidth=3;c.beginPath();
   c.moveTo(x-9,y+27);c.lineTo(x-2,y+36);c.lineTo(x+12,y+15);c.stroke();
   c.strokeStyle='#c12618';c.beginPath();
   if(result.marks[i])c.ellipse(42,y-6,17,19,-.1*i,0,6.6);
   else{c.moveTo(62,y-25);c.lineTo(37,y+12);}
   c.stroke();
  }
  if(result){
   c.fillStyle='#272729';c.font='22px ExamInk, cursive';
   c.fillText('※ 솔직하게 답변해 주시기 바랍니다.',63,614);
   result.lines.forEach((line,i)=>{
    const w=Math.min(422,line.width*35/line.height);
    c.drawImage(line,256-w/2,623+i*35,w,35);
   });
  }
 }
 const sheet=texture(512,728,c=>printSheet(c));
 fibre.onload=()=>{printSheet(sheet.image.getContext('2d'));sheet.needsUpdate=true;};
 fibre.src='./night-paper.webp';
 const stock=new PlaneGeometry(.21,.297,14,18),points=stock.attributes.position;
 for(let i=0;i<points.count;i++){
  const x=points.getX(i),y=points.getY(i);
  points.setZ(i,.0005*Math.sin(x*85+y*32)+.005*Math.pow(x/.105,8)*Math.pow(y/.149,6));
 }
 stock.computeVertexNormals();
 const page=mesh(paper,stock,new MeshStandardMaterial({map:sheet,emissiveMap:sheet,emissive:0xfff4dd,emissiveIntensity:.63}));
 page.rotation.x=-Math.PI/2;
 function section(color,z,near,far,length){
  pen.add(new CylinderGeometry(near,far,length,16),color,0,0,z,Math.PI/2);
 }
 section(0x181c26,.005,.0051,.0051,.11);
 section(0x313646,-.041,.0054,.0054,.033);
 section(0xc4beb0,-.063,.005,.0009,.012);
 section(0xd6d3c7,.061,.0054,.0054,.003);
 section(0x10131a,.066,.005,.005,.007);
 section(0xacaeb4,.072,.003,.003,.006);
 pen.box(0xb3b9c0,0,.0057,.046,.003,.0016,.04,.00065);
 for(const part of [frame,seat,pen]){
  const mat=part.finish();mat.emissive.setHex(0x2d2114);
 }
 root.visible=false;
 return {
  print(result){
   barrel.visible=!result;
   if(result)fibre.onload=null;
   printSheet(sheet.image.getContext('2d'),result);sheet.needsUpdate=true;
  },
  update(active,reading,pull){
   root.visible=active;
   scene.userData.nightStageKey=active?key:null;
   if(!active)return;
   const progress=scene.userData.nightGraduation||0;
   const level=spots(progress);
   key[7]=1010*level;
   page.material.emissiveIntensity=.33-.08*level;
   top.material.emissiveIntensity=.36-.18*level;
   chair.position.z=.67+pull*.19;
   paper.visible=!reading;
   if(reading)barrel.visible=false;
   root.updateMatrixWorld(true);
  },
  dispose(){
   fibre.onload=null;
   delete scene.userData.nightStageKey;
   root.removeFromParent();
   root.traverse(o=>{
    if(!o.isMesh)return;
    o.geometry.dispose();o.material.map?.dispose();o.material.dispose();
   });
  }
 };
}
