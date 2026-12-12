import {CanvasTexture,CylinderGeometry,Mesh,MeshStandardMaterial,PlaneGeometry,
 QuadraticBezierCurve3,SphereGeometry,SRGBColorSpace,TubeGeometry,Vector3} from 'three';

// V17 00:29–46, R28. Paint and the dark stone border occupy the same
// continuous surface. Mipmaps soften the diagonal strokes in distant views.
function fireLane(){
 const canvas=document.createElement('canvas');
 canvas.width=384;canvas.height=1024;
 const c=canvas.getContext('2d');
 c.translate(192,512);
 c.scale(384/6.78,1024/17.96);
 const dark='#646365',light='#a29d99',ochre='#edb34e',white='#dfdedd';
 const rect=(fill,x,z,w,h)=>{c.fillStyle=fill;c.fillRect(x,z,w,h);};
 const stroke=(color,width,x,z,X,Z)=>{
  c.beginPath();c.moveTo(x,z);c.lineTo(X,Z);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
 };
 rect(dark,-3.4,-9,6.8,18);
 rect(light,-2.7,-8.2,5.4,16.4);
 c.save();
 c.beginPath();c.rect(-2.7,-8.2,5.4,16.4);c.rect(-1.9,-7.4,3.8,14.8);c.clip('evenodd');
 for(let i=-11;i<=11;i+=1.5)stroke(ochre,.54,-3,i+3,3,i-3);
 c.restore();
 rect(dark,-2.7,-.22,5.4,.44);
 for(let i=-2;i<=2;i++)rect(white,i*.86-.17,-.027,.34,.054);
 // Markings are read from Hall 3 towards the library.
 c.rotate(Math.PI);
 c.fillStyle=white;c.font='900 64px "Malgun Gothic", sans-serif';
 c.textAlign='center';c.textBaseline='middle';
 c.save();c.scale(.014,.021);
 c.fillText('소방차',0,-49);c.fillText('전   용',0,49);
 c.restore();
 for(const z of [-4.4,4.4]){
  rect(dark,-1.2,z-1.2,2.4,2.4);
  rect(light,-.94,z-.94,1.88,1.88);
  stroke(white,.19,-.3,z-.56,-.3,z+.65);
  c.beginPath();c.moveTo(-.3,z-.55);c.lineTo(.1,z-.55);
  c.arc(.1,z-.22,.33,-Math.PI/2,Math.PI/2);c.lineTo(-.3,z+.11);c.stroke();
  c.beginPath();c.arc(0,z,.88,0,2*Math.PI);
  c.strokeStyle=ochre;c.lineWidth=.18;c.stroke();
  stroke(ochre,.15,-.5,z-.74,.5,z+.74);
 }
 const map=new CanvasTexture(canvas);
 map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const slab=new Mesh(new PlaneGeometry(6.78,17.96),new MeshStandardMaterial({map,roughness:.85}));
 slab.name='Plaza fire lane';slab.userData.dmuPlazaPavers=true;
 slab.rotation.x=-Math.PI/2;slab.position.set(9.89,12.93,-48.5);
 return slab;
}

function guideRope({group,block}){
 const metal=new MeshStandardMaterial({color:0xa8a8a2,metalness:.52,roughness:.38});
 const cord=new MeshStandardMaterial({color:0xd9c486,roughness:.84});
 const x=6.78;
 function add(geo,material,y,z){
  const m=new Mesh(geo,material);m.name='Plaza rope barrier';
  m.position.set(x,y,z);group.add(m);
 }
 for(let i=0;i<=6;i++){
  const z=-39.68-i*2.94;
  add(new CylinderGeometry(.044,.147,.046,16),metal,12.953,z);
  add(new CylinderGeometry(.024,.026,.65,10),metal,13.30,z);
  add(new SphereGeometry(.047,10,7),metal,13.64,z);
  block(x-.03,x+.03,z-.03,z+.03,12.7,13.66);
  if(!i)continue;
  const curve=new QuadraticBezierCurve3(new Vector3(),new Vector3(0,-.50,1.47),new Vector3(0,0,2.94));
  add(new TubeGeometry(curve,12,.011,5,false),cord,13.58,z);
 }
}

// The original 12 timber rims and the top caps of the stone bases were
// coplanar. Replace the paper-thin rims with individual solid seat boards.
function treeSeats(part,{box,cut}){
 cut(part('120_84_72'),[-15,13.32,-58,35,13.324,-39]);
 cut(part('48_48_48'),[-15,13.321,-58,35,13.323,-39]);
 const mat=new MeshStandardMaterial({color:0x625f57,roughness:.94});
 for(const [z,xs] of [
  [-40.51,[17.688]],[-40.63,[-13.38,-5.49,2.27,25.57]],[-40.75,[33.22]],
  [-56.4,[-5.73,17.566,25.33,33.34]],[-56.52,[-13.5,2.03]]
 ])for(const x of xs){
  for(const s of [-1,1]){
   const u=x+s*.817,w=z+s*.817;
   for(let i=0;i<6;i++){
    const tint=i%3===0?0x795041:0x835646;
    const a=x-.93+i*.31,b=z-.705+i*.235;
    box('Plaza seat',tint,a,a+.305,13.315,13.365,w-.112,w+.112);
    box('Plaza seat',tint,u-.112,u+.112,13.315,13.365,b,b+.23);
   }
  }
  box('Tree surround',mat,x-1.32,x+1.32,12.974,13.012,
   Math.max(-57.34,z-1.32),Math.min(-39.64,z+1.32));
 }
}

export function fitLawn(part,tools){
 const bounds=[6.56,12.92,-57.47,13.22,12.936,-39.53];
 tools.cut(part('84_96_84'),bounds);
 tools.cut(part('180_168_168'),bounds);
 tools.group.add(fireLane());
 guideRope(tools);
 treeSeats(part,tools);
}
