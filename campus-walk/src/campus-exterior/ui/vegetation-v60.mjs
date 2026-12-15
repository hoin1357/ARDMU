import {Box3,BufferAttribute,BufferGeometry,CanvasTexture,Color,CylinderGeometry,DoubleSide,Float32BufferAttribute,Int8BufferAttribute,Mesh,MeshStandardMaterial,Quaternion,RepeatWrapping,Sphere,SphereGeometry,SRGBColorSpace,Uint8BufferAttribute,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Follow the existing branches, with full crowns before the autumn leaf fall.
const tau=Math.PI*2;
function texture(size,paint){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 paint(canvas.getContext('2d'));
 const map=new CanvasTexture(canvas);
 map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 map.wrapS=map.wrapT=RepeatWrapping;
 return map;
}

// Fan out several shoots on each card. Dense centres survive mipmapping
// while the individual leaves around the rim break up the silhouette.
function sprays(r){
 return texture(1024,c=>{
  c.scale(2,2);
  for(let variant=0;variant<4;variant++){
   c.save();c.translate(variant%2*256,(variant>>1)*256);
   c.beginPath();c.rect(3,3,250,250);c.clip();
   const pine=variant===2;
   function twig(x,y,a,len,depth){
    const X=x+len*Math.sin(a),Y=y-len*Math.cos(a);
    c.strokeStyle='#655746';c.lineWidth=depth*.42+.54;
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
    if(depth){
     for(let j=-1;j<=1;j++){
      const s=j?.36+r()*.55:1;
      twig(x+s*(X-x),y+s*(Y-y),a+j*(.48+.52*r())+.34*(r()-.5),len*(.62+.22*r()),depth-1);
     }
     return;
    }
    const count=pine?17:9;
    for(let k=0;k<count;k++){
     const t=(k+r())/count,v=116+100*r()+36*t,f=a+(k%2?-1:1)*(.46+1.18*r());
     const w=(pine?.74:2.32)*(1+r()),h=(pine?6.8:3.86)*(1+r());
     c.save();
     c.translate(x+(X-x)*t,y+(Y-y)*t);c.rotate(f);
     c.fillStyle='rgb('+v+','+(v+4)+','+(v*(.71+.30*r()))+')';
     c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-w*1.65,-h*.7,0,-h*2);
     c.quadraticCurveTo(w*1.65,-h*.7,0,0);c.fill();
     c.fillStyle='rgba(32,41,28,.21)';c.beginPath();c.moveTo(0,0);
     c.quadraticCurveTo(-w*1.65,-h*.7,0,-h*2);c.fill();c.restore();
    }
   }
   for(let k=-2;k<=2;k++)twig(128,224,.51*k+.18*(r()-.5),72-12*Math.abs(k),3);
   for(const sign of [-1,1])twig(128,208,sign*(1.52+r()*.34),41,3);
   twig(128,215,.32*(r()-.5),41,3);
   c.restore();
  }
 });
}

// Tile two sizes of overlapping leaves for the clipped hedges and distant
// woodland. Bark has deeper, predominantly vertical fissures.
function surface(r,bark){
 return texture(512,c=>{
  c.fillStyle=bark?'#887e72':'#464b38';c.fillRect(0,0,512,512);
  for(let i=0;i<14500;i++){
   const x=r()*512,y=r()*512,d=i<3500?2:1;
   const h=d*(2+r()*6)*(bark?2.1:1),w=d*(.6+r()*2.8)*(bark?.55:1);
   const a=bark?.22*Math.sin(y*tau/128+x*tau/64)+.16*r():r()*Math.PI;
   const shade=70+185*r();
   c.fillStyle='rgb('+shade+','+shade+','+(shade*(.73+r()*.27))+')';
   const edge=bark?36:16;
   for(const X of x<edge?[x,x+512]:x>512-edge?[x,x-512]:[x])
    for(const Y of y<edge?[y,y+512]:y>512-edge?[y,y-512]:[y]){
     c.beginPath();c.ellipse(X,Y,w,h,a,0,tau);c.fill();
    }
  }
 });
}

function roughen(mesh,map,bark){
 const g=mesh.geometry,p=g.attributes.position,v=new Vector3();
 const uv=new Float32BufferAttribute(new Float32Array(2*p.count),2);
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
  if(bark)uv.setXY(i,1.32*v.x+1.54*v.z,v.y*.86);
  else uv.setXY(i,v.x*.84+v.y*.63,v.z*.84-v.y*.52);
 }
 g.setAttribute('uv',uv);
 const mat=mesh.material=mesh.material.clone();
 mat.map=mat.bumpMap=map;
 mat.bumpScale=bark?.018:.025;
 mat.roughness=.96;
 mat.color.multiplyScalar(bark?2.6:1.85);
}

// Rounded foliage was appended at the end of each colour batch by pack.mjs.
// The mixed batches also contain hedges, leaf litter or small fittings.
// The H7 court tree was already replaced by individual branch-tip clusters.
const crowns=[
 ['72_96_36',0,18,0x75833d],['120_60_48',0,20,0xc75928],
 ['84_96_36',0,11,0x687d46],['84_96_48',0,23,0x516b40],
 ['108_120_36',0,10,0x91a342],['72_96_72',0,1,0x567460],
 ['144_96_60',0,5,0xb87b40],['84_132_48',0,1,0x699644],
 ['72_96_48',11208,8,0x586b3c],['60_84_60',632,2,0x476147],
 ['60_72_48',7682,3,0x51623d],['108_84_60',48,4,0x9b7040],
 ['192_144_72',3662,2,0xc38c45]
];
const hedges=new Set('72_84_24 72_96_48 120_144_96 60_72_36 84_84_36 108_96_48 36_48_36 60_72_48 132_120_84 192_180_132 120_144_72 60_84_60 84_108_72 72_84_60 60_84_48 96_108_72 72_96_60 108_120_72 84_108_60 84_96_72 108_120_84 96_108_84 120_120_84 96_120_72'.split(' '));
const h7Leaves=new Set([0x4a5239,0x535b3d,0x555a3f,0x454f39,0x655d42]);
// P44. Both clipped trees by the sign. Skip the first 18 field triangles
// sharing the last material, and the woodland behind the right-hand tree.
const topiary={'84_108_72':[92,13588],'60_84_48':[0,1536],'96_108_72':[0,768],'84_96_60':[18,786]};

// Share the packed buffers, but cull distant trees independently even
// in mirrors. The last range takes the rest of the triangles.
function separateRanges(mesh,count,faces){
 const step=faces*3,total=mesh?.geometry.index?.count;
 if(total>=step*count)splitRanges(mesh,Array.from({length:count},(_,i)=>i===count-1?total:(i+1)*step));
}

function splitRanges(mesh,ends){
 const g=mesh.geometry,p=g.attributes.position,v=new Vector3();
 for(let i=0;i<ends.length;i++){
  const start=i?ends[i-1]:0,end=ends[i];
  const chunk=i?new BufferGeometry():g;
  if(i){
   for(const [k,attr] of Object.entries(g.attributes))chunk.setAttribute(k,attr);
   chunk.setIndex(g.index);
   const child=new Mesh(chunk,mesh.material);
   if(mesh.userData.dmuLettering){
    child.userData.dmuLettering=true;
    child.castShadow=child.receiveShadow=true;
   }else child.userData.dmuTrunkRange=true;
   mesh.add(child);
  }
  chunk.setDrawRange(start,end-start);
  const box=chunk.boundingBox=new Box3();
  for(let k=start;k<end;k++)box.expandByPoint(v.fromBufferAttribute(p,g.index.getX(k)));
  chunk.boundingSphere=box.getBoundingSphere(new Sphere());
 }
}

// R37–39 give the rows and spacing. Fit the individual crowns against the
// kerbs, window bays and branch forks in the ground-level views. Coordinates
// are in the registered campus frame, not offsets in the packed colour batches.
function fitCrown(c,r,palette,pine){
 const {x,z}=c;
 if(pine){
  if(Math.abs(z+65.7)<.6&&x<61)return {form:'facade'};
  if(x< -25&&x> -35&&z< -41&&z> -53)return {form:x< -32?'cedar':'pine'};
  if(x< -9&&x> -23&&Math.abs(z+17.2)<.5)return {form:'deck'};
  if((x>60&&Math.abs(z+48)<.5)||(x>40&&Math.abs(z+30.7)<.5)||(x>44&&z> -4))return {form:'pine'};
  if(x< -85&&z> -41&&z< -37)return {form:'spire'};
 }
 // R02, R05, R11, R31. The 12 tree seats and four stone beds around
 // the east lawn fix the roots. The two inner rows remain more rounded.
 if(x> -15&&x<54&&z> -58&&z< -39&&r.y>1){
  const east=x>40,w=east?2.45+.22*Math.cos(x+z):Math.max(2.72,(r.x+r.z)*.65);
  c.y+=east?.36:.17;
  r.set(w,east?1.84:Math.max(1.86,r.y),w*.94);
  palette=east&&x>48&&z> -48?0x9a7338:[0x75963d,0x688a38,0x819c42,0x597e35][Math.abs(Math.round(x+z))%4];
 }else if(Math.abs(x-14.3)<.4&&Math.abs(z+65.6)<.4){
  c.set(14.91,17.13,-65.7);r.set(1.67,1.22,1.12);palette=0x577234;
 }else if(x>76&&x<80&&z< -60){
  // P23–25. Copper tree by the 2, taller yellow tree beside the cars.
  const north=z< -74;
  c.set(north?77.84:78.61,north?15.06:15.34,north?-81.68:-66.22);
  r.set(north?3.26:3.4,north?2.01:2.64,north?2.24:2.96);
  palette=north?0xa47439:0xd9a439;
 }else if(Math.abs(x-65.2)<.6&&Math.abs(z+64.7)<.6){
  c.set(65.65,16.58,-64.85);r.set(2.74,1.91,2.32);palette=0x956139;
 }else if(x< -90&&x> -146&&z< -89&&z> -104){
  // The eight crowns above the H6 stands spread along the seat line.
  const w=1.87+.21*Math.cos(x);
  c.y+=.21*Math.sin(z);r.set(w,2.19+.19*Math.sin(x),w*.86);
  palette=x< -120?0x72833d:0x849442;
 }else if(x< -67&&x> -84&&z< -40&&z> -71&&r.y>1.5){
  // P55–57. Smaller high forks on the net side, broad yellow trees
  // standing either side of the H4 ramp. Keep the stripe below clear.
  const field=x< -75,w=field?1.76+.18*Math.sin(z):2.26;
  c.y+=field?.26:.16;r.set(w,field?1.97:1.88,w*1.04);
  palette=field?[0x85923c,0x79903f,0x928532,0x607836][Math.abs(Math.round(z))%4]:z< -54?0xb16c2b:0xb89136;
 }else if(x< -29&&x> -34&&z< -96&&z> -99){
  // P07. The staked sapling nearer the studio sign reaches the lintel.
  const tall=x> -32;
  c.y=tall?14.83:14.06;r.set(tall?.54:.45,tall?1.47:.93,.42);palette=0x4c643e;
 }else if(x< -164&&z< -118&&z> -123){
  // P46–47. Shared canopy over the two forks at the stair landing.
  c.x+=.27;r.set(2.84,z< -121?1.82:2.05,2.43);palette=z< -121?0x9e7535:0xb88d44;
 }else if(x>41&&x<90&&z> -16&&z<8&&r.y>1.8){
  // R12, V02. The bank along the front road is nearly continuous.
  r.x*=1.31;r.z*=1.28;r.y*=1.09;
  palette=x<53?0x896338:x<70?0x6d8137:0x567332;
 }else if(Math.abs(x+15.3)<.6&&Math.abs(z+17.2)<.5){
  c.set(-15.26,17.91,-17.26);r.set(2.36,1.98,1.97);palette=0x818542;
 }else return {palette,pine};
 return {round:true,palette,pine};
}

function campusTrees(shell,lobes,foliage,bark,cluster,fieldTrees){
 const pads=[],wood=[],up=new Vector3(0,1,0),p=new Vector3(),span=new Vector3();
 function limb(x,y,z,dx,dy,dz,width){
  const axis=new Vector3(dx,dy,dz);
  const g=new CylinderGeometry(width*.52,width,axis.length(),7,1,true);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(up,axis.normalize()));
  wood.push(g.translate(x+dx*.5,y+dy*.5,z+dz*.5));
 }
 function pad(x,y,z,w,h,d){
  // A shaded core keeps each pad round at a distance. Only the outside
  // needs individual sprays, including on the smaller mobile shadow map.
  const g=new SphereGeometry(1,12,7),a=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i);
   p.multiplyScalar(1+.067*Math.sin(7*p.x+z)*Math.cos(6*p.z+x));
   if(p.y<0)p.y*=.56;
   a.setXYZ(i,p.x,p.y,p.z);
   uv.setXY(i,uv.getX(i)*4,uv.getY(i)*1.4);
  }
  g.computeVertexNormals();
  pads.push(g.scale(w,h,d).translate(x,y,z));
  cluster(p.set(x,y+.19*h,z),span.set(w,h*.79,d),0x52692c,true,.23,Math.ceil(w*d*71),[],null,true);
 }
 function tree(x,y,z,s,existing=false,alongZ=false){
  if(!existing)limb(x,y,z,0,s*3.59,0,.093*s);
  for(let k=0;k<3;k++){
   for(const side of [-1,1]){
    const phase=x*3+z+k*2+side;
    const w=s*(.79-k*.066+.09*Math.sin(phase));
    const off=side*s*(.74-k*.14+.13*Math.cos(phase)),skew=.32*s*Math.sin(phase);
    const dx=alongZ?skew:off,dz=alongZ?off:skew;
    const h=y+s*(1.03+k*.86+side*.13*Math.cos(k+z+x));
    if(!existing)limb(x,h-.32*s,z,dx,.32*s,dz,.046*s);
    pad(x+dx,h,z+dz,alongZ?w*.86:w,s*((alongZ?.52:.46)+.055*Math.sin(phase)),alongZ?w:w*.86);
   }
  }
  pad(x+.1*Math.sin(z),y+3.52*s,z,(alongZ?.94:.82)*s,.56*s,(alongZ?1.04:.79)*s);
 }
 // P26, P48, P88 and R27. Stagger the flattened sprays on the ends of
 // spreading boughs. Some trunks are already in the surveyed mesh.
 function pine(x,y,z,h,w,existing=false){
  const lean=.16*Math.sin(x+z),size=.345*w+.13;
  if(!existing)limb(x,y,z,lean,h,0,.092*w);
  for(let i=0;i<9;i++){
   const t=i/9,a=i*2.4+x-z,d=w*(.71-.31*t+.13*Math.sin(i+x));
   const dx=Math.cos(a)*d,dz=Math.sin(a)*d,H=h*(.57+.4*t+.038*Math.cos(i-z));
   const X=x+lean*H/h;
   limb(X,y+H-h*.19,z,dx,h*.19,dz,.033*w);
   cluster(p.set(X+dx,y+H,z+dz),span.set(w*.49,w*.145,w*.46),
    i<4?0x415833:0x526c38,true,size,16);
  }
  cluster(p.set(x+lean,y+h,z),span.set(w*.51,w*.21,w*.48),0x5e753d,true,size,23);
 }
 function fir(x,y,z,h,w){
  for(let i=0;i<7;i++){
   const t=i/7,d=w*(1-.81*t);
   cluster(p.set(x+.08*Math.sin(i),y+h*t,z),span.set(d,h*.112,d*.93),
    i<4?0x304b32:0x415f39,true,.28+d*.32,Math.ceil(17+22*d));
  }
  cluster(p.set(x,y+h*.96,z),span.set(.19*w,.06*h,.19*w),0x49653a,true,.25+.17*w,25);
 }
 function fork(x,y,z,h,w,tone){
  limb(x,y,z,.09,h*.78,0,w*.073);
  for(let i=0;i<5;i++){
   const angle=x+i*2.4,dx=w*.53*Math.cos(angle),dz=w*.47*Math.sin(angle);
   const rise=h*(.34+.035*i);
   limb(x+.05,y+h*.35,z,dx,rise,dz,.039*w);
   cluster(p.set(x+dx,y+h*.35+rise,z+dz),span.set(w*.62,h*.184,w*.59),tone,false,.4+w*.24,31);
  }
 }
 function finishRow(){
  if(wood.length){
   const stems=new Mesh(mergeGeometries(wood),new MeshStandardMaterial({color:0x594336}));
   stems.name='Clipped stems';
   roughen(stems,bark,true);
   shell.add(stems);wood.length=0;
  }
  if(!pads.length)return;
  const crowns=new Mesh(mergeGeometries(pads),new MeshStandardMaterial({
   color:0x526b29,map:foliage,bumpMap:foliage,bumpScale:.014,roughness:.96
  }));
  crowns.material.color.multiplyScalar(1.75);
  crowns.name='Clipped crowns';
  shell.add(crowns);pads.length=0;
 }
 // R05, V17 and R38. Continuous beds beside the blue 3 and behind
 // the parking stair, with an opening for the covered entry.
 for(const {c,radii,form} of lobes)if(form==='facade')tree(c.x,13.03,c.z,(c.y+radii.y-13)/3.86,true);
 for(const x of [-35.1,-25.5,-21.9,-3.1,-.42,2.47,17.6,24.13,28.5,36.6,55.9])
  tree(x,13.03,-65.9,.91+.09*Math.cos(x));
 limb(4.38,13,-66.1,.16,3.97,0,.136);
 for(const side of [-1,1])limb(4.48,15.48,-66.1,side*.88,1.35,.12,.087);
 cluster(p.set(4.56,17.34,-66.1),span.set(1.61,1.05,1.03),0x526b32,false,.76,193);
 finishRow();
 // P27–29 and V24: narrow evergreens behind the parking canopy and
 // low pines next to the library ramp. Leave both landings clear.
 for(const [x,h] of [[25.45,3.6],[27.77,4.1]]){
  limb(x,13,-32.22,0,h,0,.09);
  fir(x,13.94,-32.22,h,1.04);
 }
 fork(32.35,13,-32.26,5.2,1.84,0x936439);
 // P07. The low ball shrub is tucked between the taller stake and door.
 cluster(p.set(-29.08,13.38,-96.89),span.set(.79,.699,.69),0x586e3e,false,.31,163,[],null,true);
 pine(2.23,13.31,-29.27,2.53,1.52);
 pine(5.66,13.31,-29.16,2.12,1.28);
 // P23–26, R04, R24. Follow the descending beds and stop short of
 // the stairs, driveway and parking booth.
 tree(65.43,12.68,-79.46,.62,false,true);
 for(const [x,y,z,h,w] of [[66.94,11.04,-63.59,4.06,1.92],[70.58,10.31,-63.67,3.84,1.98],
   [74.43,10.15,-63.48,3.45,1.94],[81.85,10.08,-64.38,3.25,1.65],[85.8,10.06,-66.84,2.44,1.32]])
  pine(x,y,z,h,w);
 for(const {c,form} of lobes)if(form==='pine'&&c.x>0){
  const h=c.z< -39?2.31:2.03;
  pine(c.x,c.y-h+.78,c.z,h,c.z< -39?1.64:1.24,true);
 }
 finishRow();
 // P88–89, R06 and V10/V24. Central clock bed and library terrace.
 for(const {c,form} of lobes){
  if(form==='cedar')fir(-33.14,15.1,-51.19,7.8,3.19);
  if(form==='pine'&&c.x<0)pine(c.x,13.09,c.z,c.y-11.84,1.33,true);
  if(form==='deck')tree(c.x,13.04,c.z,(c.y+1.33-13.04)/3.52,true);
 }
 for(const x of [-26.55,-29.66,-32.47])tree(x,12.94,-17.43,.88+.06*Math.sin(x));
 fork(-7.46,13.04,-17.47,5.23,1.81,0x718346);
 fork(-23.98,13.04,-17.19,5.96,2.21,0x75883e);
 fork(-33.73,12.96,-36.65,4.78,1.94,0x974632);
 // V10. The bed rises with the ramp before turning into the terrace.
 fork(-38.61,12.96,-19.45,5.78,2.24,0x748243);
 fork(-46.24,12.84,-21.49,6.02,2.49,0x9e6b32);
 fork(-53.02,12.54,-21.62,5.1,1.74,0x8a7036);
 finishRow();
 // P30, P55–58. Parking bay, light well and H8 field entrance.
 fork(-67.82,12.43,-89.21,6.16,2.38,0xad9133);
 for(const {c,form} of lobes){
  if(form==='spire')fir(c.x,13,c.z,3.52,.84);
  if(form==='rail')pine(c.x,12.38,c.z,c.y-11.81,1.76,true);
 }
 for(const {x,y,z,h,w,tone} of fieldTrees){
  if(tone)fork(x,y,z,h,w,tone);
  else pine(x,y,z,h,w);
 }
 finishRow();
 // P38–46 and R09. A tall evergreen behind the spreading pines, and
 // tighter rounded crowns flanking the 7 and at the stair heads.
 for(const [x,z] of [[-146.53,-165.13],[-146.92,-157.58]])tree(x,21.47,z,1,true,true);
 limb(-144.68,21.76,-148.47,0,4.51,0,.14);
 fir(-144.68,22.54,-148.47,5.08,1.61);
 fork(-135.63,19.49,-146.3,4.9,1.78,0x536c33);
 for(const [x,y,z,w] of [[-135.36,21.33,-135.86,1.07],[-164.55,14.55,-127.12,.54],
    [-164.18,16.23,-129.11,.71],[-163.91,18.81,-131.44,.93]]){
  pad(x,y,z,w,w*.79,w*.88);
  pad(x-.09,y-.43*w,z+.1,w*.94,w*.56,w*.83);
 }
 finishRow();
}

// Find the outer twigs in each angular sector and grow sprays along them.
function dressTwigs(shell,lobes,cluster){
 const p=new Vector3(),d=new Vector3(),span=new Vector3();
 const trees=lobes.filter(l=>l.sample&&!l.form&&l.radii.y>.62);
 // Only crowns within five metres can own a twig. Preserve traversal
 // order within each strip so ties and the seeded sprays stay identical.
 const strips=new Map();
 for(const tree of trees){
  for(let j=Math.floor((tree.c.x-5)/10);j<=Math.floor((tree.c.x+5)/10);j++){
   if(!strips.has(j))strips.set(j,[]);
   strips.get(j).push(tree);
  }
 }
 // Only woody ranges in the mixed batches. Skip pergola, trellis and street paving.
 for(const [id,start,end] of [['72_60_60'],['84_72_72'],['247_247_247',0,23750],
   ['72_60_48',53102,84966],['84_60_48',1752,13973],['84_60_48',14263]]){
  const tree=shell.getObjectByName('exterior_'+id+'@1');
  if(!tree)continue;
  const a=tree.geometry.attributes.position;
  for(let i=start||0;i<Math.min(a.count,end||a.count);i+=9){
   p.fromBufferAttribute(a,i).applyMatrix4(tree.matrixWorld);
   let near,dist=3.75;
   const candidates=strips.get(Math.floor(p.x/10));
   if(!candidates)continue;
   for(const l of candidates){
    if(Math.abs(l.c.x-p.x)>5||Math.abs(l.c.z-p.z)>5)continue;
    const k=d.subVectors(p,l.c).divide(l.radii).lengthSq();
    if(k<dist){dist=k;near=l;}
   }
   // A separate tree's cut branches can lie inside the extended search
   // radius. Do not hang isolated sprays beyond a fitted silhouette.
   if(!near||dist<.82||(near.round&&dist>1.65))continue;
   d.subVectors(p,near.c).divide(near.radii);
   if(d.y< -1.35||d.y<0&&d.x*d.x+d.z*d.z<.32)continue;
   const sector=Math.round(Math.atan2(d.z,d.x)*2.4)+(d.y>0?20:0);
   const tips=near.tips??=new Map();
   if(!tips.has(sector)||tips.get(sector).dist<dist)tips.set(sector,{tip:p.clone(),dist});
  }
 }
 for(const {c,radii,palette,pine,tips,round} of trees){
  if(!tips)continue;
  const size=Math.min(1.02,.23+radii.y*.29);
  for(const {tip,dist} of tips.values()){
   span.set(size*.64,size*.52,size*.64);
   cluster(tip.lerp(c,round?.18:.08),span,palette,pine,size,dist>1.38?7:4);
   if(!round&&dist>1.57)cluster(tip.lerp(c,.21),span,palette,pine,size*1.18,5);
  }
 }
 // Beside the front gate this entire tree was left without its crown.
 cluster(p.set(34.45,6.215,12.6),span.set(2.81,2.68,2.85),0x99743d,false,1.1,320);
}

// P42, P44 and V13 00:52–59. Follow the surveyed canopy surface, including
// the steep eastern return, instead of planting a level row at its foot.
function woodedBank(shell,r,cluster){
 const tree=shell.getObjectByName('exterior_84_108_72@1');
 if(!tree)return;
 const g=tree.geometry,a=g.attributes.position;
 const p=new Vector3(),span=new Vector3();
 const tones=[0x65553d,0x6e6047,0x865735,0x756743,0x52522f,0x544937,0x81452c];
 const rgb=new Uint8Array(a.count*3).fill(255),sites=new Set();
 // The top-facing woodland skin is last in this batch, after the clipped pines.
 for(let i=19106;i<a.count;i++){
  p.fromBufferAttribute(a,i).applyMatrix4(tree.matrixWorld);
  const {x,y,z}=p;
  if(z> -173||x> -110)continue;
  const mix=Math.sin(.43*z+.2*x)+.64*Math.sin(x*1.21-.32*z)+.4*Math.cos(z*1.83);
  rgb[3*i]=113+41*mix;rgb[3*i+1]=64+16*mix;rgb[3*i+2]=44+9*mix;
  // A height bin keeps the steep flank covered as closely as the crest.
  const cell=Math.floor(x/3.7)+Math.floor(z/3.7)*100+Math.floor(y/5.7)*10000;
  if(sites.has(cell)||r()>.13)continue;
  sites.add(cell);
  // Taper the fringe at the pergola and the kerb below the ridge.
  const edge=Math.max(.52,Math.min(1,(y-20)*.22));
  const pine=r()<.16,size=(1.76+r()*.98)*edge;
  p.y+=size*(.22+r()*.65);
  span.set(size,size*(pine?1.52:.96),size*.93);
  const tone=pine?0x3d4a30:tones[Math.floor(r()*tones.length)];
  cluster(p,span,tone,pine,size*.96,24);
 }
 g.setAttribute('color',new Uint8BufferAttribute(rgb,3,true));
 tree.material.vertexColors=true;
}

export function finishVegetation(model){
 const shell=model.getObjectByName('DMU_EXTERIOR');
 if(!shell)return;
 let seed=2488;
 const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const foliage=surface(r,false),bark=surface(r,true);
 const pos=[],uv=[],normal=[],color=[],tiles=new Map();
 const box=new Box3(),center=new Vector3(),span=new Vector3(),p=new Vector3(),n=new Vector3();
 const u=new Vector3(),v=new Vector3(),corner=new Vector3(),shade=new Vector3(),tint=new Color();
 function spray(s,pine,index){
  const yaw=tau*r(),pitch=(r()-.5)*2.42;
  u.set(Math.cos(yaw),0,Math.sin(yaw)).multiplyScalar(s);
  v.set(-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),Math.cos(yaw)*Math.sin(pitch)).multiplyScalar(s*(pine?.79:1));
  n.y+=.38;n.normalize();
  if(corner.crossVectors(u,v).dot(n)<0)u.negate();
  const variant=pine?2:[0,1,3][Math.floor(r()*3)];
  // Leave both faces of the angled gate notices clear of the overhanging
  // tree on the campus side. Include the half-diagonal of each leaf card.
  if(p.x>35.5&&p.x<45.1&&p.y>2.4&&p.y<6.6&&
     Math.abs(p.z-8.785+.106*(p.x-40.275))<s*.72+.06)return;
  const first=pos.length/3;
  for(let l=0;l<4;l++){
   const right=l&1,top=l>>1;
   corner.copy(p).addScaledVector(u,right-.5).addScaledVector(v,top-.5);
   pos.push(corner.x,corner.y,corner.z);
   // Round the lighting across each spray instead of lighting it as a flat sheet.
   shade.subVectors(corner,p).multiplyScalar(.82/s).add(n).normalize();
   normal.push(Math.round(127*shade.x),Math.round(127*shade.y),Math.round(127*shade.z));
   uv.push((variant&1)+right,(variant<2?1:0)+top);
   const light=top?1.1:.68;
   color.push(Math.round(63*tint.r*light),Math.round(63*tint.g*light),Math.round(63*tint.b*light));
  }
  index.push(first,first+1,first+2,first+2,first+1,first+3);
 }
 // A crown may have several lobes. Give each overlapping volume to its
 // nearest centre, in units of that lobe's radii. The street trees used
 // to draw four intersecting solid polyhedra over the same branches.
 const lobes=[],leafSize=722; // 18 rings of 40 vertices plus the poles, dmu-tree-round.mjs
 function envelope(mesh,start,count,palette,pine){
  const a=mesh.geometry.attributes.position;
  box.makeEmpty();
  for(let i=start;i<start+count;i++)box.expandByPoint(p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld));
  const c=box.getCenter(new Vector3()),radii=box.getSize(new Vector3()).multiplyScalar(.5);
  const sample=count===leafSize?()=>{
   const ring=Math.floor(18*Math.acos(1-2*r())/Math.PI);
   p.fromBufferAttribute(a,start+1+ring*40+Math.floor(r()*40)).applyMatrix4(mesh.matrixWorld);
   // Fill the wide gaps between the exported lobes; keep the original
   // asymmetry of the outer boughs and the clearance below the crown.
   if(!pine&&radii.y>1){
    delta.subVectors(p,c).divide(radii);
    p.addScaledVector(delta.normalize().multiply(radii).add(c).sub(p),.57);
    p.x+=(p.x-c.x)*.14;p.z+=(p.z-c.z)*.14;
   }
  }:null;
  // R27. Only the four upper trees look out over the railing, the
  // lower row along the foot of the stair remains broadleaf groundcover.
  const shape=sample?fitCrown(c,radii,palette,pine):
   mesh.name==='H8 west planting'&&c.y>14?{form:'rail'}:{palette,pine};
  if(shape.round)box.setFromCenterAndSize(c,span.copy(radii).multiplyScalar(2));
  lobes.push({c,radii,bounds:box.clone(),sample,...shape});
 }
 for(const [id,start,count,base] of crowns){
  const mesh=shell.getObjectByName('exterior_'+id+'@1');
  if(!mesh)continue;
  const g=mesh.geometry,a=g.attributes.position,ix=g.index.array;
  const cut=start?ix.indexOf(start):0;
  // The field well in v57 cuts one intervening shrub from the index buffer.
  const end=ix.length;
  if(cut<0||(end-cut)%4320||a.count<start+count*leafSize)continue;
  // Drawing stops before the smooth envelopes. The original full vertex
  // and index buffers and visibility are retained for flight collisions.
  g.setDrawRange(0,cut);
  for(let j=cut;j<end;j+=4320)envelope(mesh,ix[j],leafSize,base,id==='84_96_48'||id==='84_96_36');
 }
 const delta=new Vector3();
 function cluster(c,radii,palette,pine,size,cards,neighbors=[],sample=null,surfaceOnly=false){
  // Keep the street, lawn and the opposite building in separate batches.
  const key=Math.floor(c.x/24)+','+Math.floor(c.z/24);
  if(!tiles.has(key))tiles.set(key,[]);
  const index=tiles.get(key);
  for(let k=0;k<cards;k++){
   const radial=surfaceOnly?.94+.1*r():.42+.58*Math.sqrt(r());
   if(sample){
    sample();n.subVectors(p,c).normalize();p.lerp(c,1-radial);
   }else{
    const y=2*r()-1,a=tau*r(),w=Math.sqrt(1-y*y);
    n.set(Math.cos(a)*w,y,Math.sin(a)*w);
    p.copy(n).multiply(radii).multiplyScalar(radial).add(c);
   }
   if(neighbors.some(b=>delta.subVectors(p,b.c).divide(b.radii).lengthSq()<radial*radial))continue;
   tint.setHex(palette).multiplyScalar((1.44+1.24*r())*radial);
   spray(size*(.77+.46*r()),pine,index);
  }
 }
 const saved=seed;
 woodedBank(shell,r,cluster);
 seed=saved;
 model.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material)||o.material.map||!o.geometry.drawRange.count)return;
  const id=o.name.match(/^exterior_(\d+_\d+_\d+)@1$/)?.[1];
  const g=o.geometry,a=g.attributes.position;
  if(o.name==='Street trees'&&a.count%432===0){
   // One detail-1 dodecahedron per lobe, merged by colour.
   for(let i=0;i<a.count;i+=432)envelope(o,i,432,o.material.color.getHex(),false);
   g.setDrawRange(0,0);
  }else if(o.name==='H8 west planting'||o.name==='H4 field planting'){
   // The planting envelopes at opposite ends of the field are one per crown.
   envelope(o,0,a.count,0x566c37,false);
   o.visible=false;
  }else if(o.name.endsWith('H7 planting')&&h7Leaves.has(o.material.color.getHex())&&a.count%54===0){
   for(let i=0;i<a.count;i+=54){
    box.makeEmpty();
    for(let j=i;j<i+54;j++)box.expandByPoint(p.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld));
    box.getCenter(center);box.getSize(span).multiplyScalar(.49);
    // A continuous clipped face on the tall bank; use smaller sprays
    // on the groundcover. Both share the existing canopy atlas.
    const width=Math.max(span.x,span.z);
    cluster(center,span,o.material.color.getHex(),false,.24+width*.6,width>.5?36:23);
   }
   g.setDrawRange(0,0);
  }else if(id==='247_247_247'&&a.count===23754){
   // Five pale trunks at the entrance share a batch with the two final
   // paving triangles. Keep the slab on the original white material.
   separateRanges(o,2,g.index.count/3-2);
   roughen(o,bark,true);
   o.material.color.setHex(0xb1a698);
  }else if(id==='36_36_48'){
   roughen(o,bark,true);
   o.material.color.setHex(0x827568);
  }else if(id==='72_60_60'||id==='84_72_72'||/h7_v42_(bench|court)_tree_bark|Edge tree trunk$|H8 trunk$/.test(o.name))roughen(o,bark,true);
  else if(hedges.has(id)||/(?:Library|Plaza|Field|Terrace) hedge$|H2 planter shrub$/.test(o.name)){
   roughen(o,foliage,false);
  }
  if(topiary[id]){
   const ix=g.index.array,[first,end]=topiary[id];
   const keep=new ix.constructor(ix.length-(end-first)*3);
   keep.set(ix.subarray(0,first*3));keep.set(ix.subarray(end*3),first*3);
   g.setIndex(new g.index.constructor(keep,1));
  }
  if(id==='72_60_48'){
   // P41. Autumn leaves at the actual twig ends above the long bench.
   const ix=g.index.array;
   for(let i=2;i<ix.length;i+=42){
    p.fromBufferAttribute(a,ix[i]).applyMatrix4(o.matrixWorld);
    if(p.x< -146||p.x> -135.5||p.z< -161.9||p.z> -151||p.y<26.25)continue;
    cluster(p.clone(),span.set(.61,.46,.62),r()<.46?0xd8a34e:0xba7835,false,.77,4);
   }
  }
  if(['60_72_48','72_84_60','72_96_60'].includes(id)){
   // The sheared ends of the two pines on the raised bed, P41.
   const ix=g.index.array,first={'60_72_48':320,'72_84_60':3940,'72_96_60':0}[id];
   for(let i=first*3;i+1296<=ix.length;i+=1296){
    box.makeEmpty();
    for(let j=i;j<i+1296;j+=3)box.expandByPoint(p.fromBufferAttribute(a,ix[j]).applyMatrix4(o.matrixWorld));
    box.getCenter(center);box.getSize(span);
    if(center.x< -146||center.x> -140||center.z< -151||center.z> -142||span.y>.4)break;
    cluster(center,span.multiplyScalar(.7).addScalar(.09),0x536835,true,.33,38);
   }
  }
 });
 const gardenSeed=seed;
 dressTwigs(shell,lobes,cluster);
 // P42/43: the tall trees beside the benches have no crown meshes.
 // Attach a spray to each secondary fork, leaving their open trunks visible.
 const court=shell.getObjectByName('DMU_H7_photo_detail_v42');
 for(const tip of court?.userData.courtShoots??[]){
  const tall=tip.x> -143;
  const tone=tall?(tip.z< -174?0x8c993f:tip.z< -168?0xc39539:0x859042):0x946531;
  center.copy(tip);center.y+=.12;
  cluster(center,span.set(.54,.42,.54),tone,false,tall?.88:.63,tall?5:8);
 }
 seed=gardenSeed;
 // V13 00:52 / P42-44. Mixed autumn woodland follows the hillside,
 // with a low wine-red maple in front, to the left of the pergola.
 for(let i=0;i<16;i++){
  const x=-152+i*1.66,z=-188.3-r()*2.3;
  cluster(center.set(x,24.9+r()*2.6,z),span.set(2.48,3.6+r(),2.35),
   [0x737733,0x66543b,0x936535,0x6a6637,0x997537][i%5],false,1.6,130);
 }
 for(let i=0;i<9;i++){
  const a=i*2.4,d=i*.24;
  cluster(center.set(-143.7+Math.cos(a)*d,25.4-d*.42,-176.47+Math.sin(a)*d),span.set(1.5,.85,1.28),
   i%2?0x932c28:0x73212a,false,.71,95);
 }
 const fieldTrees=model.getObjectByName('Exterior survey v54')?.userData.fieldTrees??[];
 campusTrees(shell,lobes,foliage,bark,cluster,fieldTrees);
 for(const lobe of lobes){
  const {c,radii,pine,round}=lobe;
  if(lobe.form)continue;
  const neighbors=lobes.filter(b=>b!==lobe&&!b.form&&b.bounds.intersectsBox(lobe.bounds));
  span.copy(radii).multiplyScalar(2);
  const scale=Math.min(Math.max(span.x,span.z),span.y*1.35);
  const size=Math.max(.30,Math.min(round?1.16:1.36,scale*.21+.19));
  const density=round?13:pine?12:10;
  const cards=Math.min(340,Math.ceil(density*(span.x*span.y+span.x*span.z+span.y*span.z)/(size*size*3)));
  cluster(c,radii,lobe.palette,pine,size,cards,neighbors,round?null:lobe.sample);
 }
 separateRanges(shell.getObjectByName('exterior_72_60_60@1'),18,9608);
 separateRanges(shell.getObjectByName('exterior_84_72_72@1'),25,6768);
 if(!pos.length)return;
 const atlas=sprays(r);
 // The library export has one 202-vertex ellipsoid per terrace shrub.
 // Keep the street-side row inside the gate wall's inner face (z=8.42).
 const terrace=model.getObjectByName('lib-1f');
 for(const id of [82,83,84]){
  const shrub=terrace?.getObjectByName('geometry_'+id+'_6');
  const a=shrub?.geometry.attributes.position;
  if(!a||a.count%202)continue;
  for(let i=0;i<a.count;i+=202){
   box.makeEmpty();
   for(let j=i;j<i+202;j++)box.expandByPoint(p.fromBufferAttribute(a,j).applyMatrix4(shrub.matrixWorld));
   box.getCenter(center);box.getSize(span).multiplyScalar(.5);
   const wall=center.z>7;
   if(wall){center.z=7.9;span.z=.26;}
   cluster(center,span,shrub.material.color.getHex(),false,wall?.29:.23,wall?134:76);
  }
  shrub.geometry.setDrawRange(0,0);
 }
 const geo=new BufferGeometry();
 // Keep the full position precision. Normalized bytes are sufficient for
 // shading, and the only UV coordinates are the three atlas boundaries.
 geo.setAttribute('position',new Float32BufferAttribute(pos,3));
 geo.setAttribute('normal',new Int8BufferAttribute(normal,3,true));
 geo.setAttribute('color',new Uint8BufferAttribute(color,3,true));
 geo.setAttribute('uv',new Uint8BufferAttribute(uv,2));
 atlas.repeat.set(.5,.5);
 // Interleave alternating sprays across each tile, so the first half
 // contains every crown. The rest can taper off with distance, without
 // rebuilding buffers or switching a whole tree at once.
 const ends=[],indices=new Uint32Array(pos.length/2),distant=[];
 let cursor=0;
 for(const tile of tiles.values()){
  if(!tile.length)continue;
  for(let offset=0;offset<12;offset+=6){
   for(let i=offset;i<tile.length;i+=12){
    for(let j=0;j<6;j++){
     const index=tile[i+j];
     indices[cursor++]=index;
     if(offset===0)distant.push(index);
    }
   }
  }
  ends.push(cursor);
 }
 geo.setIndex(new BufferAttribute(indices,1));
 const leaves=new Mesh(geo,new MeshStandardMaterial({map:atlas,side:DoubleSide,alphaTest:.32,roughness:.96,vertexColors:true}));
 leaves.material.color.multiplyScalar(255/63);
 // Fade edge-on sprays before their silhouettes collapse into long slivers.
 leaves.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
   vec3 faceN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
   diffuseColor.a*=smoothstep(.24,.53,abs(dot(faceN,normalize(vViewPosition))));
   #include <alphatest_fragment>`).replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   // Both sides of a twig share the canopy's outward-facing normal.
   normal *= faceDirection;`);
 };
 leaves.name='Autumn foliage';
 leaves.userData.dmuLettering=true;
 leaves.castShadow=leaves.receiveShadow=true;
 splitRanges(leaves,ends);
 leaves.traverse(o=>{
  const g=o.geometry,{start,count}=g.drawRange;
  o.onBeforeRender=(_renderer,_scene,camera)=>{
   const distance=g.boundingBox.distanceToPoint(camera.position);
   const detail=Math.max(.5,Math.min(1,1-(distance-38)/148));
   g.setDrawRange(start,6*Math.ceil(count*detail/6));
  };
  o.onAfterRender=()=>g.setDrawRange(start,count);
 });
 shell.add(leaves);
 // The overhead view already uses every other spray. Draw that subset
 // across all tiles at once, sharing the same vertex buffers and atlas.
 const canopy=new BufferGeometry();
 for(const [key,attr] of Object.entries(geo.attributes))canopy.setAttribute(key,attr);
 canopy.setIndex(distant);
 const far=new Mesh(canopy,leaves.material);
 far.name='Autumn foliage · overview';far.userData.dmuLettering=true;
 far.visible=false;far.frustumCulled=false;shell.add(far);
 return high=>{leaves.visible=!high;far.visible=high;};
}
