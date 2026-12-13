import {BufferGeometry,CanvasTexture,Color,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,RepeatWrapping,SRGBColorSpace,Vector3} from 'three';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';

// Match the surveyed roof faces in world metres. Keep their actual pitches,
// ridges and cutouts, including the stepped decks behind the front parapets.
// Material, plan bounds (X,Z), first vertex height, finish, tint, seam angle.
const roofs=[
 ['192_192_192',62,94,-37,-19,41.922,'deck',0xb6b5af],
 ['132_120_120',62,78,-37,-29,45.44,'deck',0xa6978b],
 ['144_144_132',44,76,-19.2,-7,24.768,'deck',0xa7a498],
 ['84_96_108',64,93,-29,-20,42.254,'panel',0xeffaff],
 ['84_84_96',79,92,-36,-29,42.38,'panel',0xe1e4ec],
 ['72_84_96',48,74,-18,-8,25.062,'panel',0xe6f3fa],
 // Library.
 ['144_132_120',-1,37,-28,1,26.8,'deck',0xab9d90],
 ['144_132_120',-1,37,-28,1,30.2,'deck',0xafa194],
 ['72_84_96',13,30,-10,-1,27.03,'panel',0xdbe8f2],
 ['108_132_144',14,28,-16,-9,27.098,'metal',0x859ea8],
 ['156_156_144',21,27,-21,-18,30.414,'metal',0xc3bdb0],
 // Hall 2, two barrel roofs over Hall 3 and the folded Hall 4 sheet.
 ['192_192_180',64,116,-96,-46,30.176,'deck',0xd6d3c5],
 ['192_192_180',64,116,-96,-46,25.152,'deck',0xcac7b9],
 ['168_168_156',99,110,-92,-82,35.955,'deck',0xbebbb0],
 ['204_204_192',-42,61,-90,-68,30.282,'deck',0xcecaba],
 ['180_192_180',-41,6,-89,-69,[33.39,33.88],'metal',0xb4bfb4],
 ['192_192_192',13,56,-89,-69,[30.31,32.21],'metal',0xcac9c7],
 ['192_192_180',-67,-46,-87,-25,30.552,'deck',0xccc8b9],
 ['180_192_192',-66,-47,-82,-30,[33.49,35.41],'metal',0xb4c2c6,Math.PI/2],
 ['168_156_132',-66,-59,-57,-50,35.292,'deck',0xa7a6a1],
 ['132_132_120',-62,-16,-116,-93,24.938,'deck',0xa7a296,.225],
 ['132_132_120',-62,-16,-116,-93,27.674,'deck',0xa69f90,.225],
 ['168_168_168',-45,-19,-111,-103,25.348,'metal',0xb1b7b7,1.796],
 ['132_132_120',-161,-67,-134,-95,32.674,'deck',0xa9a699,.225],
 ['132_132_120',-161,-67,-134,-95,35.49,'deck',0xb6ad9a,.225],
 ['84_84_96',-133,-69,-123,-98,32.732,'panel',0xe5e6ef],
 ['132_132_120',-165,-146,-188,-148,40.234,'deck',0xa09c8f],
 ['168_168_144',-165,-146,-188,-148,43.63,'deck',0xb9b7a2],
 // Only the canopy at Hall 8. Leave the playing surface untouched.
 ['156_156_144',-105,-80,-41,-26,[16.66,16.68],'metal',0xb8bcaf,.225],
 ['156_156_144',-105,-80,-41,-26,[17.75,17.78],'metal',0xc8c8bc,.225]
];

// Small repeating finishes with mipmaps. No per-frame work or image downloads.
function surface(kind){
 const size=kind==='panel'?256:512,c=document.createElement('canvas');
 c.width=c.height=size;
 const ctx=c.getContext('2d');
 let seed=78;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const paint=(color,...rect)=>{ctx.fillStyle=color;ctx.fillRect(...rect);};
 if(kind==='panel'){
  paint('#c5cbd0',0,0,size,size);
  for(let x=0;x<size;x+=128){
   paint('#172436',x+2,2,124,252);
   for(let i=0;i<6;i++)for(let j=0;j<12;j++){
    const t=Math.floor(rand()*10);
    paint('rgb('+(46+t)+','+(65+t)+','+(88+t)+')',x+4+i*20.1,5+j*20.6,19.2,19.7);
   }
   for(let i=0;i<12;i++)paint('#adc2d15c',x+8+i*10,4,.7,248);
   paint('#b5c3cf',x+3,127,122,1.7);
  }
 }else{
  paint('#f6f5f2',0,0,size,size);
  // Wrap the low-frequency staining through tile edges.
  for(let i=0;i<420;i++){
   const x=rand()*size,y=rand()*size,r=rand()*45+4;
   for(const u of [x,x<size/2?x+size:x-size])for(const v of [y,y<size/2?y+size:y-size]){
    const g=ctx.createRadialGradient(u,v,0,u,v,r);
    g.addColorStop(0,kind==='metal'?'#564f4807':'#564f480e');g.addColorStop(1,'#564f4800');
    paint(g,u-r,v-r,2*r,2*r);
   }
  }
  const img=ctx.getImageData(0,0,size,size);
  for(let i=0;i<img.data.length;i+=4){
   const t=(rand()-.5)*(kind==='metal'?9:24);
   for(let j=0;j<3;j++)img.data[i+j]+=t;
  }
  ctx.putImageData(img,0,0);
  if(kind==='metal'){
   for(let x=0;x<size;x+=32){
    paint('rgba(32,40,45,'+rand()*.095+')',x,0,32,size);
    paint('#435158d0',x,0,2.2,size);paint('#ffffff',x+2.3,0,1.8,size);
    paint('#75808a40',x+4,0,4,size);
   }
   paint('#81878970',0,0,size,1.5);
  }else{
   for(let x=0;x<size;x+=64){
    paint('#4e494423',x,0,1,size);paint('#ffffff6e',x+1,0,1,size);
    paint('#615d545e',x,((x/64)%2)*256,64,1.1);
   }
  }
 }
 const map=new CanvasTexture(c);
 map.wrapS=map.wrapT=RepeatWrapping;map.colorSpace=SRGBColorSpace;map.anisotropy=2;
 return map;
}

const point=(x,y,z)=>new Vector3(x,y,z);
const shift=(p,y)=>point(p.x,p.y+y,p.z);
function roofKit(group){
 const batches=new Map(),rgb=new Color();
 function face(kind,tint,pts,uv){
  if(!batches.has(kind))batches.set(kind,{p:[],t:[],c:[],index:[]});
  const {p,t,c,index}=batches.get(kind),i=p.length/3;
  rgb.setHex(tint);
  for(const v of pts){
   p.push(v.x,v.y,v.z);c.push(rgb.r,rgb.g,rgb.b);
   if(uv)t.push(...uv(v));
  }
  index.push(i,i+1,i+2);
  if(pts.length===4)index.push(i,i+2,i+3);
 }
 function band(a,b,width,height,tint,cap=tint){
  const d=point(b.z-a.z,0,a.x-b.x).normalize().multiplyScalar(width);
  const c=b.clone().add(d),e=a.clone().add(d);
  const top=[a,b,c,e].map(p=>shift(p,height));
  face('trim',cap,top);
  const bottom=[a,b,c,e];
  for(const [i,p] of bottom.entries()){
   const j=(i+1)%4;
   face('trim',tint,[p,bottom[j],top[j],top[i]]);
  }
 }
 function finish(){
  for(const [kind,{p,t,c,index}] of batches){
   const g=new BufferGeometry();
   g.setAttribute('position',new Float32BufferAttribute(p,3));
   g.setAttribute('color',new Float32BufferAttribute(c,3));
   if(t.length)g.setAttribute('uv',new Float32BufferAttribute(t,2));
   g.setIndex(index);g.computeVertexNormals();g.computeBoundingBox();
   const mat=new MeshStandardMaterial({vertexColors:true,map:t.length?surface(kind):null,
    roughness:kind==='deck'?.91:kind==='panel'?.34:.64,metalness:kind==='deck'?0:.19});
   const m=new Mesh(g,mat);
   m.name='Campus roof · '+kind;
   m.castShadow=m.receiveShadow=true;group.add(m);
  }
 }
 return {face,band,finish};
}

// The old exterior lid at 15.82 m cut through the fourth-floor lights and
// window heads. Continue the 11 glass bays to a sealed, folded zinc edge.
function loungeRoof(shell,{face,band}){
 const lid=shell.getObjectByName('v41 indoor visibility · exterior_192_192_192@1 · 1h-4f');
 if(lid){
  const {geometry}=trimVolumes(lid,[[75.75,83.71,15.81,15.83,-19.19,-10.67]]);
  if(geometry)lid.geometry=geometry;
 }
 const arc=[[75.45,-10.684],[76.89,-10.772],[77.994,-11.028],[79.05,-11.452],
  [80.042,-12.036],[80.946,-12.764],[81.746,-13.62],[82.426,-14.588],
  [82.97,-15.652],[83.362,-16.788],[83.602,-17.972],[83.69,-19.16]];
 const h=16.64,back=point(75.45,h,-19.16),uv=p=>[p.x/8,p.z/12];
 for(let i=1;i<arc.length;i++){
  const a=point(arc[i-1][0],h,arc[i-1][1]),b=point(arc[i][0],h,arc[i][1]);
  face('metal',0xa4aeaf,[back,a,b],uv);
  const n=point(a.z-b.z,0,b.x-a.x).normalize();
  const A=a.clone().addScaledVector(n,.026),B=b.clone().addScaledVector(n,.026);
  face('trim',i%3===0?0x46565d:0x4c5e65,[shift(a,-.84),shift(b,-.84),b,a]);
  band(shift(A,-.83),shift(B,-.83),.08,.068,0x29373f,0x708087);
  band(shift(A,-.07),shift(B,-.07),.16,.13,0x708087,0xbac3c4);
  band(shift(A,-.78),shift(A.clone().lerp(B,.028),-.78),.06,.72,0x2b373f);
 }
}

function finishFaces(mesh,spec,{face,band}){
 const [,x0,x1,z0,z1,y,kind,tint,angle=0]=spec;
 const [lo,hi]=Array.isArray(y)?y:[y-.002,y+.002];
 const {index,attributes:{position}}=mesh.geometry,edges=new Map();
 const vertex=(i,v)=>v.fromBufferAttribute(position,index.getX(i)).applyMatrix4(mesh.matrixWorld);
 const a=point(),b=point(),c=point(),u=Math.cos(angle),v=Math.sin(angle);
 const span=kind==='deck'?10:8;
 let uv=p=>[(p.x*u+p.z*v)/span,(p.z*u-p.x*v)/16];
 function edge(a,b){
  const key=p=>[p.x,p.y,p.z].map(t=>Math.round(t*1000)).join(',');
  const i=key(a),j=key(b),k=i<j?i+'/'+j:j+'/'+i;
  if(!edges.delete(k))edges.set(k,[a.clone(),b.clone()]);
 }
 for(let i=0;i<index.count;i+=3){
  vertex(i,a);
  if(a.y<lo||a.y>hi)continue;
  vertex(i+1,b);vertex(i+2,c);
  const x=(a.x+b.x+c.x)/3,z=(a.z+b.z+c.z)/3;
  if(x<x0||x>x1||z<z0||z>z1)continue;
  if((b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)<.0001)continue;
  if(kind==='panel'){
   // Each bank is a pair of triangles. Use its own sloping axes, so the
   // module grid ends on a whole cell even on the skew Hall 6 arrays.
   const base=a.clone(),w=b.clone().sub(a),d=c.clone().sub(b);
   if(d.length()<4){
    const cols=Math.round(w.length()/1.07),dot=w.dot(d);
    const ww=w.lengthSq(),dd=d.lengthSq(),det=ww*dd-dot*dot;
    uv=p=>{
     const t=p.clone().sub(base),s=t.dot(w),r=t.dot(d);
     return [(s*dd-r*dot)/det*cols/2,(r*ww-s*dot)/det];
    };
   }
  }
  face(kind,tint,[a,b,c],uv);
  edge(a,b);edge(b,c);edge(c,a);
  // Preserve face IDs that the existing survey and interior masks reference.
  index.setX(i+1,index.getX(i));index.setX(i+2,index.getX(i));
 }
 if(!edges.size)return;
 index.needsUpdate=true;
 for(const [a,b] of edges.values()){
  if(a.distanceTo(b)<.18)continue;
  if(kind==='panel'){
   band(shift(a,-.04),shift(b,-.04),.046,.062,0x74808a,0xc9d1d6);
  }else if(kind==='metal'){
   band(shift(a,-.065),shift(b,-.065),.14,.12,0x677177,0xbac1c1);
  }else{
   // Recessed drainage strip and continuous coping on the original outline.
   band(a,b,.37,.016,0x706f68,0x797972);
   band(a,b,.155,.29,0x938f85,0xd3d0c5);
   band(shift(a,.286),shift(b,.286),.19,.05,0xb8b5ac,0xe0dfd6);
  }
 }
}

// R37–38. Close the service recess between the Hall 4 stair tower and
// the three cut edges of the pitched roof. Start above the sixth floor.
function hall4Return({band,face}){
 const apron=(x,X,z,Z)=>band(point(x,33.35,Z),point(X,33.35,Z),Z-z,1.02,0xa3aaa9,0x90999a);
 apron(-65.06,-58.51,-56.79,-56.664);
 apron(-65.06,-58.51,-50.306,-49.084);
 apron(-59.823,-58.51,-56.664,-50.306);
 band(point(-65.06,34.37,-49.086),point(-58.51,34.37,-49.086),.12,.092,0x667378,0xb4bcbc);
 band(point(-58.51,34.37,-49.206),point(-58.51,34.37,-56.79),.12,.092,0x667378,0xb4bcbc);

 // Round cap on a recessed dark square, visible in both aerial views.
 const x=-61.51,z=-52;
 band(point(x-1.48,35.292,z+1.48),point(x+1.48,35.292,z+1.48),2.96,.097,0x434740);
 const rim=(i,r,y)=>point(x+Math.cos(i*Math.PI/10)*r,y,z+Math.sin(i*Math.PI/10)*r);
 for(let i=0;i<20;i++){
  face('trim',0x827359,[rim(i,1.01,35.385),rim(i,1.01,35.95),rim(i+1,1.01,35.95),rim(i+1,1.01,35.385)]);
  face('trim',0xbcb18b,[rim(i,1.01,35.95),rim(i,.93,36.02),rim(i+1,.93,36.02),rim(i+1,1.01,35.95)]);
  face('trim',0xd3c59b,[rim(i,.93,36.02),point(x,36.065,z),rim(i+1,.93,36.02)]);
 }
}

// Give the existing equipment strips relief. Individual casings and grilles
// are approximate. All fittings share the flashing batch.
function equipment({band,face}){
 // The two wings of Hall 2 have one long run and a shorter pair.
 for(const [x,z,X,Z,h=32.697,count=10] of [[-154.35,-121.43,-137.24,-117.71],
  [-154.87,-119.41,-137.53,-115.52],[-155.27,-117.28,-138.17,-113.45],
  [74,-87.65,94.6,-87.5,30.176,11],[101.74,-79.65,104.62,-66.58,30.176,7],
  [106.06,-79.65,108.72,-66.58,30.176,7]]){
  const a=point(x,h,z),b=point(X,h,Z);
  const u=b.clone().sub(a).normalize(),v=point(u.z,0,-u.x);
  for(let i=0;i<count;i++){
   const mid=a.clone().lerp(b,(i+.5)/count);
   const p=(x,y,z)=>shift(mid,y).addScaledVector(u,x).addScaledVector(v,z);
   band(p(-.71,0,-.52),p(.71,0,-.52),1.04,.16,0x555954);
   band(p(-.66,.16,-.49),p(.66,.16,-.49),.98,.68,0xa7a89e,0xd6d5c8);
   face('trim',0x626967,[p(-.58,.24,-.492),p(.58,.24,-.492),p(.58,.76,-.492),p(-.58,.76,-.492)]);
   const ring=(j,r)=>p(Math.cos(j*Math.PI/6)*r,.845,Math.sin(j*Math.PI/6)*r);
   for(let j=0;j<12;j++)
    face('trim',j%2?0x3e494a:0x515b5b,[ring(j,.09),ring(j,.4),ring(j+1,.4),ring(j+1,.09)]);
  }
 }
 for(const [x,z,Z,w] of [[-162.51,-174.43,-162.28,.63],[-161.4,-174.28,-162.43,.64],
  [-153.56,-165.31,-162.76,.8],[-153.39,-162.28,-160.04,.78]]){
  band(point(x,40.25,z),point(x,40.25,Z),w,.31,0x7f8584,0xb7bcb8);
  for(let t=z+.25;t<Z;t+=1.38)band(point(x-.02,40.26,t),point(x-.02,40.26,t+.064),w+.04,.33,0x696e70,0x8c9395);
 }
}

export function finishCampusRoofs(model){
 const shell=model.getObjectByName('DMU_EXTERIOR'),group=new Group();
 group.name='Roof finishes';
 group.matrix.copy(shell.matrixWorld).invert();group.matrixAutoUpdate=false;shell.add(group);
 const kit=roofKit(group);
 for(const spec of roofs){
  const mesh=shell.getObjectByName('exterior_'+spec[0]+'@1');
  if(mesh?.geometry?.index)finishFaces(mesh,spec,kit);
 }
 loungeRoof(shell,kit);
 hall4Return(kit);
 equipment(kit);
 kit.finish();
}
