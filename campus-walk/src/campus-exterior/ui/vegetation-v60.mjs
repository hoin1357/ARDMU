import {Box3,BufferAttribute,BufferGeometry,CanvasTexture,Color,DoubleSide,Float32BufferAttribute,Mesh,MeshStandardMaterial,RepeatWrapping,Sphere,SRGBColorSpace,Uint8BufferAttribute,Vector3} from 'three';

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

// The export shrank its foliage envelopes independently of the branches.
// Find the outer twigs in each angular sector and grow sprays along them.
// Leave bare leaders below the crowns (including the courtyard trees in P43).
function dressTwigs(shell,lobes,cluster){
 const p=new Vector3(),d=new Vector3(),span=new Vector3();
 const trees=lobes.filter(l=>l.sample&&l.radii.y>.62);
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
   if(!near||dist<.82)continue;
   d.subVectors(p,near.c).divide(near.radii);
   if(d.y< -1.35||d.y<0&&d.x*d.x+d.z*d.z<.32)continue;
   const sector=Math.round(Math.atan2(d.z,d.x)*2.4)+(d.y>0?20:0);
   const tips=near.tips??=new Map();
   if(!tips.has(sector)||tips.get(sector).dist<dist)tips.set(sector,{tip:p.clone(),dist});
  }
 }
 for(const {c,radii,palette,pine,tips} of trees){
  if(!tips)continue;
  const size=Math.min(1.02,.23+radii.y*.29);
  for(const {tip,dist} of tips.values()){
   span.set(size*.64,size*.52,size*.64);
   cluster(tip.lerp(c,.07),span,palette,pine,size,dist>1.38?8:4);
   if(dist>1.57)cluster(tip.lerp(c,.21),span,palette,pine,size*1.18,5);
  }
 }
 // Beside the front gate this entire tree was left without its crown.
 cluster(p.set(35.15,6.32,15.38),span.set(3.06,2.68,3.2),0x99743d,false,1.1,320);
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
 const u=new Vector3(),v=new Vector3(),corner=new Vector3(),tint=new Color();
 function spray(s,pine,index){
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
   p.fromBufferAttribute(a,start+ring*40+Math.floor(r()*40)).applyMatrix4(mesh.matrixWorld);
  }:null;
  lobes.push({c,radii,bounds:box.clone(),palette,pine,sample});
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
 function cluster(c,radii,palette,pine,size,cards,neighbors=[],sample=null){
  const key=Math.floor(c.x/40)+','+Math.floor(c.z/40);
  if(!tiles.has(key))tiles.set(key,[]);
  const index=tiles.get(key);
  for(let k=0;k<cards;k++){
   const radial=.36+.63*Math.sqrt(r());
   if(sample){
    sample();n.subVectors(p,c).normalize();p.lerp(c,1-radial);
   }else{
    const y=2*r()-1,a=tau*r(),w=Math.sqrt(1-y*y);
    n.set(Math.cos(a)*w,y,Math.sin(a)*w);
    p.copy(n).multiply(radii).multiplyScalar(radial).add(c);
   }
   if(neighbors.some(b=>delta.subVectors(p,b.c).divide(b.radii).lengthSq()<radial*radial))continue;
   tint.setHex(palette).multiplyScalar((1.21+1.50*r())*radial);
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
    cluster(center,span,o.material.color.getHex(),false,.24+width*.6,width>.5?58:36);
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
    cluster(p.clone(),span.set(.34,.22,.32),r()<.46?0xd8a34e:0xba7835,false,.356,4);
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
    cluster(center,span.multiplyScalar(.7).addScalar(.09),0x536835,true,.33,65);
   }
  }
 });
 const gardenSeed=seed;
 dressTwigs(shell,lobes,cluster);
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
 // P44. Staggered, clipped boughs flanking the doors. Keep the original
 // visible trunks between the tiers instead of stacking solid shapes.
 for(const [x,z] of [[-146.53,-165.13],[-146.92,-157.58]]){
  for(const [y,dz,w,h] of [[22.38,-.3,.94,.29],[22.54,.75,.54,.22],[23.2,.14,1.12,.32],[24.03,-.1,1.21,.33],[24.8,.09,.98,.32],[25.56,0,.79,.45]]){
   cluster(center.set(x,y,z+dz),span.set(.56,h,w),0x687b37,true,.34,Math.round(w*225));
  }
 }
 for(const lobe of lobes){
  const {c,radii,pine}=lobe;
  const neighbors=lobes.filter(b=>b!==lobe&&b.bounds.intersectsBox(lobe.bounds));
  span.copy(radii).multiplyScalar(2);
  const scale=Math.min(Math.max(span.x,span.z),span.y*1.35);
  const size=Math.max(.30,Math.min(1.45,scale*.206+.20));
  const density=pine?18:10;
  const cards=Math.min(340,Math.ceil(density*(span.x*span.y+span.x*span.z+span.y*span.z)/(size*size*3)));
  const palette=c.x>75&&c.z< -60?(c.z< -74?0xb67846:0xedaf3d):lobe.palette;
  cluster(c,radii,palette,pine,size,cards,neighbors,lobe.sample);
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
   cluster(center,span,shrub.material.color.getHex(),false,wall?.29:.23,wall?235:128);
  }
  shrub.geometry.setDrawRange(0,0);
 }
 const geo=new BufferGeometry();
 for(const [name,data] of Object.entries({position:pos,normal,color,uv}))
  geo.setAttribute(name,new Float32BufferAttribute(data,name==='uv'?2:3));
 // Share the foliage buffers across neighbourhoods. Only submit tiles
 // in sight, without simplifying a single crown or changing its shadow.
 const ends=[],indices=new Uint32Array(pos.length/2);
 let cursor=0;
 for(const tile of tiles.values()){
  if(!tile.length)continue;
  indices.set(tile,cursor);cursor+=tile.length;ends.push(cursor);
 }
 geo.setIndex(new BufferAttribute(indices,1));
 const leaves=new Mesh(geo,new MeshStandardMaterial({map:atlas,side:DoubleSide,alphaTest:.36,roughness:.96,vertexColors:true}));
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
 splitRanges(leaves,ends);
 shell.add(leaves);
}
