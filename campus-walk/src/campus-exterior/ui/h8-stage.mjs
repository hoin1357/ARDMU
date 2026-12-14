import {BoxGeometry,Color,CylinderGeometry,DataTexture,Float32BufferAttribute,LinearFilter,LinearMipmapLinearFilter,Mesh,MeshBasicMaterial,PlaneGeometry,RepeatWrapping,SRGBColorSpace} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A small repeating veneer swatch. The long axis follows the apron and treads.
function veneer(){
 const w=512,h=256,pixels=new Uint8Array(w*h*4);
 let seed=307;
 const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5;
 for(let j=0;j<h;j++){
  const line=8*noise();
  for(let i=0;i<w;i++){
   const u=i*Math.PI*2/w,v=j+.73*Math.sin(u*2+j*.08)+1.45*Math.sin(u-j*.05);
   const n=245+line+4*Math.sin(v*1.78)+4*Math.sin(v*.54)+14*noise();
   const k=(w*j+i)*4;
   pixels[k]=pixels[k+1]=pixels[k+2]=Math.min(255,n);
   pixels[k+3]=255;
  }
 }
 const map=new DataTexture(pixels,w,h);
 map.wrapS=map.wrapT=RepeatWrapping;
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.colorSpace=SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true;
 return map;
}

// Local +X points towards the rear entrance. The pale surround, black drape
// and suspended equipment are the permanent fittings visible above the court.
export function buildStage(group,{width,length,height,stageDepth}){
 const front=stageDepth-length,r=width/2,opening=.39*width,deck=.86,lintel=5.64;
 const metal=[],timber=[];
 // Bake the light falloff into the static batches. Camera movement still
 // reveals real depth around the pleats, stair nosings, yokes and reveals.
 function add(g,color,wood=false,shade){
  const {position:p,normal:n,uv}=g.attributes,colors=new Float32Array(p.count*3);
  const base=new Color(color);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const face=.68+.31*n.getY(i)+.16*n.getX(i)+.047*n.getZ(i);
   const side=Math.min(1,(r-Math.abs(z))*1.9);
   const light=face*(.8+.2*side)*(.66+.34*Math.min(1,y/.3))*(shade?shade(x,y,z):1);
   colors[i*3]=base.r*light;colors[i*3+1]=base.g*light;colors[i*3+2]=base.b*light;
   if(wood)uv.setXY(i,(Math.abs(n.getZ(i))>.5?x:z)/2.12,(Math.abs(n.getY(i))>.5?x:y)/.83);
  }
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  (wood?timber:metal).push(g);
 }
 function box(c,x,X,z,Z,y,Y,wood=false){
  add(new BoxGeometry(X-x,Y-y,Z-z).translate((x+X)/2,(y+Y)/2,(z+Z)/2),c,wood);
 }
 // The raised apron has recessed slats and a hardwood trim. Its five
 // equal rises use the same extents as the 1F walking surface.
 const edge=r-1.25;
 box(0x403027,-stageDepth,0,-r,r,0,deck-.033);
 box(0x6d482e,-.015,.018,-edge,edge,.024,.09,true);
 for(let j=0;j<8;j++){
  const y=.102+j*.082;
  box(j%3===1?0xb47c50:0xb98253,0,.027,-edge,edge,y,y+.068,true);
  box(0xd3a272,.024,.029,-edge,edge,y+.06,y+.068,true);
 }
 for(let j=-4;j<=4;j++){
  const z=edge*j/4;
  box(0x784e30,.028,.034,z-.009,z+.009,.086,.76);
 }
 box(0x91623d,0,.04,-edge,edge,.76,.824,true);
 box(0xd0a166,-stageDepth,.046,-r,r,.824,deck-.006,true);
 for(let j=0;j<17;j++){
  const x=.046-j*.124;
  const plank=new PlaneGeometry(width,.122,36,1).rotateX(-Math.PI/2).rotateY(Math.PI/2).translate(x-.061,deck,0);
  add(plank,[0xc99862,0xd7aa76,0xd3a56c,0xd2a368,0xd9ac73][j%5],true,
   (x,y,z)=>1.07-.75*Math.exp(-(x+2.05)*2.1)-.21*(Math.abs(z)/r)**5);
 }
 for(const sign of [-1,1]){
  const center=sign*(r-.625),z=center-.625,Z=center+.625;
  for(let j=0;j<5;j++){
   const x=1.4-.28*j,y=deck*(j+1)/5;
   box(0xa87549,x-.28,x-.018,z,Z,0,y-.035,true);
   box(0x61422f,x-.02,x-.014,z,Z,y-.056,y-.035);
   box(0xd6ac78,x-.28,x,z,Z,y-.035,y,true);
   box(0x8b7359,x-.002,x+.002,z,Z,y-.028,y-.008);
   for(const d of [.027,.047])box(0x474341,x-d-.011,x-d,z+.034,Z-.034,y,y+.002);
  }
 }

 // Deep pocket behind the proscenium. Leave the full-height black return
 // in place so grazing views through either side of the curtain stay dark.
 box(0x100f14,-stageDepth,-2.22,-r,r,deck-.006,height);
 box(0xb2aa9e,-2.22,0,-r,r,height-.12,height);
 box(0xaaa9a3,-2.22,-1.63,-r,r,lintel,height-.12);
 function plaster(z,Z,y,Y){
  const g=new PlaneGeometry(Z-z,Y-y,Math.ceil((Z-z)*5),Math.ceil((Y-y)*5)).rotateY(Math.PI/2);
  g.translate(-1.62,(y+Y)/2,(z+Z)/2);
  add(g,0xe4e3dd,false,(x,y,z)=>{
   const wash=Math.exp(-((Math.abs(z)-opening+.65)**2+(y-6.1)**2)*.61);
   const shadow=Math.exp(-((Math.abs(z)-opening-.64)**2*5+(y-4.93)**2*2));
   return 1.18+.44*wash-.49*shadow-.28*Math.exp(-(y-deck)*3)-.61*Math.exp((y-height)*.57);
  });
 }
 plaster(-r,r,lintel,height-.12);
 box(0x7a7874,-2.18,-1.607,-opening,opening,lintel-.035,lintel+.008);
 for(const s of [-1,1]){
  const z=s*(opening+r)/2,a=(r-opening)/2;
  box(0xd0ccc2,-2.22,-1.63,z-a,z+a,deck,lintel);
  plaster(z-a,z+a,deck,lintel);
  // Terminate the long walls at the curtain recess, with a narrow joint
  // where the raised platform meets the gymnasium.
  for(const [y,Y,c] of [[0,4.2,0xc9aa77],[4.2,height,0xe6e5de]]){
   const wall=new PlaneGeometry(2.22,Y-y,10,8).rotateY(s===1?Math.PI:0).translate(-1.11,(y+Y)/2,s*r);
   add(wall,c,y===0,(x,y)=>1.7*(1-.44*Math.exp(-Math.abs(x+1.62)*2)-.29*Math.exp(-Math.abs(y-deck)*3)));
  }
  const side=s*(r-.009);
  box(0x978570,-1.62,0,side-.009,side+.009,deck,deck+.095);
  box(0xb29a7e,-1.62,0,side-.009,side+.009,4.169,4.2);
  box(0xab9570,-.84,-.828,side-.009,side+.009,deck,4.2);
  box(0x8a8074,-1.62,-1.599,z-a,z+a,deck,deck+.105);
  box(0xaba9a3,-1.622,-1.612,s*opening-.027,s*opening+.027,deck,lintel);
  box(0xb6b4af,-1.62,-1.615,z-.006,z+.006,deck+.105,height-.12);
 }
 for(let j=-5;j<=5;j++){
  const z=opening*j/5;
  box(0xbcbab4,-1.62,-1.615,z-.006,z+.006,lintel,height-.12);
 }
 // The variable fullness and less regular hem keep the closed velvet drape
 // from looking like a repeating flat corrugated surface.
 const drop=lintel-deck,span=opening*2+.18;
 const cloth=new PlaneGeometry(span,drop,512,12).rotateY(Math.PI/2);
 const p=cloth.attributes.position,rgb=new Float32Array(p.count*3);
 for(let j=0;j<p.count;j++){
  const z=p.getZ(j),v=.5-p.getY(j)/drop;
  const a=19.4*z+.68*Math.sin(3*z)+.64*Math.sin(z*6+v*2.2)+v*v*.72*Math.cos(8*z);
  const fold=.075*Math.sin(a)+.018*Math.sin(2*a+.8)+.024*Math.sin(5*z);
  p.setXYZ(j,-2.03+fold,lintel-v*(drop-.012-.008*Math.cos(z*10)),z);
  const ridge=Math.max(0,Math.sin(a-.36));
  const shade=(.62+.38*Math.sin(Math.PI*v))*(.84+.16*Math.sin(z*3.4+v))*(.64+.36*Math.min(1,Math.abs(z)*11));
  const c=shade*(.004+.048*(fold+.113)+.007*ridge**3);
  rgb[j*3]=c*.94;rgb[j*3+1]=c*.86;rgb[j*3+2]=c*1.04;
 }
 cloth.computeVertexNormals();
 cloth.setAttribute('color',new Float32BufferAttribute(rgb,3));metal.push(cloth);

 // The terminal girder takes the longitudinal trusses and supply runs.
 // It sits entirely over the apron, on the stage side of the hall joint.
 box(0x827f7b,-.305,-.017,-r,r,height-1.46,height-.095);
 for(const y of [height-.12,height-1.47]){
  box(0x575657,-.34,.006,-r,r,y-.088,y+.088);
  box(0x918a80,-.34,.014,-r,r,y-.087,y-.069);
 }
 for(let j=-8;j<=8;j++){
  const z=j*width*.984/16;
  box(0x6b6867,-.032,-.002,z-.024,z+.024,height-1.38,height-.204);
 }
 // Twin battens, short drops and pairs of ellipsoidals angled at the apron.
 const rail=0x282930,black=0x191a20;
 const track=height-2.13;
 box(0x3f3d3d,-1.62,-.88,-opening-.7,opening+.7,track,track+.175);
 box(0x29292a,-1.15,-.86,-opening-.7,opening+.7,track-.036,track);
 for(let j=-4;j<=4;j++){
  const z=j*opening/4;
  box(0x585554,-1.12,-1.05,z-.04,z+.04,track+.17,height-.1);
  box(0x17181c,-.99,-.872,z-.18,z+.18,track-.083,track-.03);
  box(0x4c4944,-.93,-.87,z-.102,z+.102,track-.105,track-.081);
 }
 for(const y of [6.44,6.59]){
  add(new CylinderGeometry(.035,.035,opening*2+.86,10).rotateX(Math.PI/2).translate(-.61,y,0),rail);
 }
 for(const j of [-1,-.5,0,.5,1]){
  const z=opening*j;
  box(0x4c4c4b,-.63,-.59,z-.017,z+.017,6.43,height-.12);
  box(rail,-1.62,-.56,z-.037,z+.037,6.42,6.49);
 }
 for(const s of [-1,1]){
  const z=s*(opening+.64);
  box(rail,-1.62,-.58,z-.3,z+.3,6.01,6.09);
  for(const d of [-.2,.2])box(black,-.77,-.742,z+d-.012,z+d+.012,5.65,6.04);
  for(let i=0;i<4;i++){
   const y=5.52-i*.217,x=-.55-i*.027;
   box(black,x-.58,x,z-.304,z+.304,y-.104,y+.104);
   box(0x34363a,x,x+.012,z-.28,z+.28,y-.084,y+.084);
   box(0x141519,x+.012,x+.017,z-.095,z+.095,y-.078,y+.078);
   for(const d of [-.285,.285])box(0x48494b,x+.012,x+.018,z+d-.005,z+d+.005,y-.1,y+.1);
  }
  for(let j=0;j<4;j++)for(const d of [-.104,.104]){
   const u=s*opening*(.114+j*.232)+d;
   box(rail,-.636,-.584,u-.018,u+.018,6.21,6.47);
   const a=-.36-d*1.1;
   for(const [radius,y,h,color] of [[.082,0,.248,rail],[.091,-.133,.05,black],[.062,-.16,.008,0x635f57]]){
    add(new CylinderGeometry(radius,radius,h,10).translate(0,y,0).rotateZ(a).translate(-.61,6.186,u),color);
   }
  }
 }
 for(const [parts,name,map] of [[metal,'proscenium',null],[timber,'apron',veneer()]]){
  const mesh=new Mesh(mergeGeometries(parts),new MeshBasicMaterial({map,vertexColors:true}));
  mesh.name='B307 '+name;
  mesh.position.x=front;
  group.add(mesh);
 }
}
