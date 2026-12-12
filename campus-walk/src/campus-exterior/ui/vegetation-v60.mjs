import {Box3,BufferGeometry,CanvasTexture,Color,DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial,RepeatWrapping,Sphere,SRGBColorSpace,Vector3} from 'three';

// P23–25, 41–44, 47 and 88–89. The deciduous branches are already modelled.
// Use their late autumn palette, leaving gaps through to the trunks and sky.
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

// Four different twig silhouettes share one alpha-tested atlas. Light and dark
// sides of each leaf give the sprays contrast even under diffuse skylight.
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
      const s=j?.48+r()*.47:1;
      twig(x+s*(X-x),y+s*(Y-y),a+j*(.61+.55*r())+.37*(r()-.5),len*(.59+.24*r()),depth-1);
     }
     return;
    }
    for(let k=0;k<(pine?24:7);k++){
     const t=r(),v=120+131*r(),f=a+(k%2?-1:1)*(.28+1.3*r());
     const w=(pine?1.1:2.9)*(1+r()),h=(pine?10:4.5)*(1+r());
     c.save();
     c.translate(x+(X-x)*t,y+(Y-y)*t);c.rotate(f);
     c.fillStyle='rgb('+v+','+(v+4)+','+(v*(.78+.22*r()))+')';
     c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-w*1.65,-h*.7,0,-h*2);
     c.quadraticCurveTo(w*1.65,-h*.7,0,0);c.fill();
     c.fillStyle='rgba(30,22,13,.24)';c.beginPath();c.moveTo(0,0);
     c.quadraticCurveTo(-w*1.65,-h*.7,0,-h*2);c.fill();c.restore();
    }
   }
   for(let k=-1;k<=1;k++)twig(128,229,.74*k+.24*(r()-.5),k?53:65,3);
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
const h7Leaves=new Set([0x4a5239,0x535b3d,0x555a3f,0x454f39,0x655d42,0x9d7640,0x8d7044,0xad8849]);
// P44. Both clipped trees by the sign. Skip the first 18 field triangles
// sharing the last material, and the woodland behind the right-hand tree.
const topiary={'84_108_72':[92,13588,7],'60_84_48':[0,1536,2],'96_108_72':[0,768,2],'84_96_60':[18,786,2]};

// The packed branch batches span opposite ends of the campus. Share their
// buffers but test one tree at a time against the camera, including mirrors.
function separateTrunks(mesh,count,faces){
 const g=mesh?.geometry,step=faces*3;
 if(!g?.index||g.index.count<step*count)return;
 const p=g.attributes.position,v=new Vector3();
 for(let i=0;i<count;i++){
  const start=i*step,end=i===count-1?g.index.count:start+step;
  const chunk=i?new BufferGeometry():g;
  if(i){
   for(const [k,attr] of Object.entries(g.attributes))chunk.setAttribute(k,attr);
   chunk.setIndex(g.index);
   const child=new Mesh(chunk,mesh.material);
   child.userData.dmuTrunkRange=true;
   mesh.add(child);
  }
  chunk.setDrawRange(start,end-start);
  const box=chunk.boundingBox=new Box3();
  for(let k=start;k<end;k++)box.expandByPoint(v.fromBufferAttribute(p,g.index.getX(k)));
  chunk.boundingSphere=box.getBoundingSphere(new Sphere());
 }
}

export function finishVegetation(model){
 const shell=model.getObjectByName('DMU_EXTERIOR');
 if(!shell)return;
 let seed=2488;
 const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const foliage=surface(r,false),bark=surface(r,true);
 const pos=[],uv=[],normal=[],color=[],index=[];
 const box=new Box3(),center=new Vector3(),span=new Vector3(),p=new Vector3(),n=new Vector3();
 const u=new Vector3(),v=new Vector3(),corner=new Vector3(),tint=new Color();
 function spray(s,pine){
  const yaw=tau*r(),pitch=(r()-.5)*2.42;
  u.set(Math.cos(yaw),0,Math.sin(yaw)).multiplyScalar(s);
  v.set(-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),Math.cos(yaw)*Math.sin(pitch)).multiplyScalar(s*(pine?.79:1));
  n.y+=.47;n.normalize();
  if(corner.crossVectors(u,v).dot(n)<0)u.negate();
  const variant=pine?2:[0,1,3][Math.floor(r()*3)];
  const first=pos.length/3;
  for(let l=0;l<4;l++){
   const right=l&1,top=l>>1;
   corner.copy(p).addScaledVector(u,right-.5).addScaledVector(v,top-.5);
   pos.push(corner.x,corner.y,corner.z);
   normal.push(n.x,n.y,n.z);
   uv.push(((variant&1)+right)*.5,((variant<2?1:0)+top)*.5);
   const light=top?1.12:.53;
   color.push(tint.r*light,tint.g*light,tint.b*light);
  }
  index.push(first,first+1,first+2,first+2,first+1,first+3);
 }
 const leafSize=722; // 18 rings of 40 vertices plus the poles, dmu-tree-round.mjs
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
  const sample=i=>p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
  for(let j=cut;j<end;j+=4320){
   const lo=ix[j];
   box.makeEmpty();
   for(let i=lo;i<lo+leafSize;i++)box.expandByPoint(sample(i));
   box.getCenter(center);box.getSize(span);
   const pine=id==='84_96_48'||id==='84_96_36';
   const width=Math.max(span.x,span.z),scale=Math.min(width,span.y*1.35);
   const size=Math.max(.30,Math.min(1.45,scale*.206+.20));
   const density=pine?18:10;
   const cards=Math.min(340,Math.ceil(density*(span.x*span.y+span.x*span.z+span.y*span.z)/(size*size*3)));
   // The two courtyard maples differ sharply in hue in P24.
   const palette=center.x>75&&center.z< -60?(center.z< -74?0xb67846:0xedaf3d):base;
   for(let k=0;k<cards;k++){
    const ring=Math.floor(18*Math.acos(1-2*r())/Math.PI);
    sample(lo+ring*40+Math.floor(r()*40));
    n.subVectors(p,center).normalize();
    const radial=.32+.66*Math.sqrt(r());
    p.lerp(center,1-radial);
    tint.setHex(palette).multiplyScalar((1.21+1.50*r())*radial);
    spray(size*(.77+.46*r()),pine);
   }
  }
 }
 model.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material)||o.material.map||!o.geometry.drawRange.count)return;
  const id=o.name.match(/^exterior_(\d+_\d+_\d+)@1$/)?.[1];
  if(id==='72_60_60'||id==='84_72_72'||/h7_v42_bench_tree_bark|Edge tree trunk$/.test(o.name))roughen(o,bark,true);
  else if(hedges.has(id)||/(?:Library|Plaza|Field) hedge$|H2 planter shrub$|Street trees$/.test(o.name)||
   (o.name.endsWith('H7 planting')&&h7Leaves.has(o.material.color.getHex()))){
   roughen(o,foliage,false);
  }
  if(topiary[id]){
   const {position,normal}=o.geometry.attributes;
   const indices=o.geometry.index.array;
   const [first,end,step]=topiary[id];
   for(let k=first*3;k<end*3;k+=step*3){
    const i=indices[k];
    p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);
    n.fromBufferAttribute(normal,i).transformDirection(o.matrixWorld);
    tint.setHex(0x6f813c).multiplyScalar(.9+1.35*r());
    spray(.14+.12*r(),true);
   }
  }
 });
 separateTrunks(shell.getObjectByName('exterior_72_60_60@1'),18,9608);
 separateTrunks(shell.getObjectByName('exterior_84_72_72@1'),25,6768);
 if(!index.length)return;
 const geo=new BufferGeometry();
 for(const [name,data] of Object.entries({position:pos,normal,color,uv}))
  geo.setAttribute(name,new Float32BufferAttribute(data,name==='uv'?2:3));
 geo.setIndex(index);
 const leaves=new Mesh(geo,new MeshStandardMaterial({map:sprays(r),side:DoubleSide,alphaTest:.36,roughness:.96,vertexColors:true}));
 // Fade edge-on sprays before their silhouettes collapse into long slivers.
 leaves.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
   vec3 faceN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
   diffuseColor.a*=smoothstep(.10,.34,abs(dot(faceN,normalize(vViewPosition))));
   #include <alphatest_fragment>`);
 };
 leaves.name='Autumn foliage';
 leaves.userData.dmuLettering=true;
 leaves.castShadow=leaves.receiveShadow=true;
 shell.add(leaves);
}
