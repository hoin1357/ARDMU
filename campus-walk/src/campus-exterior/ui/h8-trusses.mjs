import {
 AdditiveBlending,BoxGeometry,BufferGeometry,CanvasTexture,Color,CylinderGeometry,
 Float32BufferAttribute,Mesh,MeshBasicMaterial,PlaneGeometry,Points,PointsMaterial,SRGBColorSpace,Vector3
} from 'three';
import {isIOS,textureContext} from './ios-compat.js';

// The long axes of the two supply ducts and three pendant runs follow
// the court. The floor finish uses these same lens positions.
const bays=8,duct=.285;
export function hallLamps({width,height,length,stageDepth}){
 const pitch=(length-stageDepth)/bays,lights=[];
 for(let i=0;i<bays;i++)for(const k of [-1,0,1])
  lights.push([-(i+.5)*pitch,height-1.52,k*width*.32]);
 return lights;
}

function ceiling(span,width,lamps){
 const canvas=document.createElement('canvas');
 canvas.width=isIOS?768:1536;canvas.height=isIOS?512:1024;
 const ctx=textureContext(canvas);
 ctx.scale(canvas.width/span,canvas.height/width);
 ctx.fillStyle='#c9c6bf';ctx.fillRect(0,0,span,width);
 const dx=span/Math.round(span/.31),dz=width/Math.round(width/.31);
 for(let i=0;i*dx<span;i++)for(let j=0;j*dz<width;j++){
  const v=181+(i*17+j*31+i*j*3)%8;
  ctx.fillStyle=`rgb(${v},${v-3},${v-10})`;
  ctx.fillRect(i*dx+.028,j*dz+.028,dx-.056,dz-.056);
 }
 // Soft contact bands on the acoustic squares under the joists and ducts.
 function shadow(x,z,r,across,a){
  const g=across?ctx.createLinearGradient(x-r,0,x+r,0):ctx.createLinearGradient(0,z-r,0,z+r);
  g.addColorStop(0,'#201d1c00');g.addColorStop(.5,'rgba(32,29,28,'+a+')');g.addColorStop(1,'#201d1c00');
  ctx.fillStyle=g;
  if(across)ctx.fillRect(x-r,0,2*r,width);else ctx.fillRect(0,z-r,span,2*r);
 }
 for(let i=0;i<=bays;i++){
  shadow(i*span/bays,0,1.18,true,.24);
  shadow(i*span/bays,0,.21,true,.39);
 }
 for(const s of [-1,1]){
  shadow(0,width*(.5+s*.5),.85,false,.34);
  shadow(0,width*(.5+s*duct),1.29,false,.38);
 }
 for(const [x,,z] of lamps){
  const a=x+span,b=width/2-z,g=ctx.createRadialGradient(a,b,0,a,b,2.2);
  g.addColorStop(0,'#e0edff36');g.addColorStop(1,'#e0edff00');
  ctx.fillStyle=g;ctx.fillRect(a-2.2,b-2.2,4.4,4.4);
 }
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const mesh=new Mesh(new PlaneGeometry(span,width),new MeshBasicMaterial({map}));
 mesh.name='H8 acoustic soffit';mesh.rotation.x=Math.PI/2;
 return mesh;
}

// Stamp the sections into a single indexed draw. Shade the flanges,
// undersides and web recesses locally, independent of the exterior sun.
function fittings(height,width){
 const xyz=[],rgb=[],indices=[],p=new Vector3(),n=new Vector3(),color=new Color();
 const cube=new BoxGeometry(),tube=new CylinderGeometry(1,1,1,12),bell=new CylinderGeometry(.38,1,1,16);
 function stamp(g,c,x,y,z,w,h,d,rx=0,rz=0){
  const offset=xyz.length/3,{position,normal}=g.attributes;
  const u=Math.cos(rx),v=Math.sin(rx),a=Math.cos(rz),b=Math.sin(rz);
  color.setHex(c);
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i);n.fromBufferAttribute(normal,i);
   const py=p.y*h*u-p.z*d*v,Y=y+p.x*w*b+py*a;
   const Z=z+p.y*h*v+p.z*d*u;
   xyz.push(x+p.x*w*a-py*b,Y,Z);
   const ny=n.y*u-n.z*v;
   const side=Z/width;
   const light=c===0xffffff?1:(.79+.24*(n.x*a-ny*b)-.25*(n.x*b+ny*a)+.28*(n.y*v+n.z*u))
    *Math.min(1,.51+(height-Y)*.4)*(1-.86*side*side);
   rgb.push(color.r*light*(1+.09*side),color.g*light,color.b*light*(1-.19*side));
  }
  for(const k of g.index.array)indices.push(offset+k);
 }
 const box=(...v)=>stamp(cube,...v);
 const pipe=(c,x,y,z,r,h,rx,rz)=>stamp(tube,c,x,y,z,r,h,r,rx,rz);
 function mesh(){
  const g=new BufferGeometry().setIndex(indices);
  g.setAttribute('position',new Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));
  const m=new Mesh(g,new MeshBasicMaterial({vertexColors:true}));
  m.name='H8 steel trusses, diffusers and high bays';
  return m;
 }
 return {box,pipe,mesh,shade:(x,y,z)=>stamp(bell,0x898888,x,y,z,.175,.158,.175)};
}

// B307 is a baked room. One shared clock switches each row of three high
// bays, its halo, the light on the lining and its reflection on the court.
export const hallFlux=`
 uniform float graduation;
 float bayPower(float u){
  float row=clamp(floor(u*8.),0.,7.);
  return smoothstep(-.012,.012,graduation-.025-.11*row);
 }
 vec3 courtLight(float u){
  float x=8.*u-.5;
  float fill=mix(bayPower((floor(x)+.5)/8.),bayPower((floor(x)+1.5)/8.),smoothstep(0.,1.,fract(x)));
  return mix(vec3(.013,.023,.046),vec3(1.),fill);
 }
`;

export function buildTrusses(group,room,graduation){
 const {width,length,height:H,stageDepth}=room,lamps=hallLamps(room);
 const span=length-stageDepth,pitch=span/bays,d=width/16;
 const panels=ceiling(span,width,lamps);
 panels.position.set(-span/2,H,0);group.add(panels);
 const {box,pipe,mesh,shade}=fittings(H,width);
 const steel=0x615e60,edge=0x787578,web=0x4e4a4e,ivory=0xb9b6a9;
 box(web,-.09,H-.75,0,.18,1.5,width);
 box(edge,-.115,H-1.51,0,.23,.024,width);
 for(let i=1;i<bays;i++){
  const x=-pitch*i;
  for(const [y,h] of [[H-.105,.18],[H-1.39,.23]]){
   box(web,x,y,0,.034,h,width);
   for(const s of [-1,1])box(edge,x,y+s*h/2,0,.245,.023,width);
   for(let k=-8;k<=8;k++)for(const t of [-.061,.061])
    box(steel,x,y,k*d*.984+t,.232,h,.02);
  }
  for(let k=-8;k<=8;k++){
   const z=k*d*.984;
   box(web,x,H-.733,z,.14,1.095,.105);
   for(const sign of [-1,1])box(steel,x+sign*.074,H-.733,z,.015,1.095,.151);
   // Leave the supply openings between the fourth and fifth uprights.
   if(Math.abs(k)<8&&Math.abs(k)!==4){
    const dz=Math.sign(k||1)*d*.984;
    for(const offset of (k?[dz]:[dz,-dz])){
     const rise=Math.abs(k)%2?-1.1:1.1;
     box(steel,x,H-.735,z+offset/2,.143,Math.hypot(offset,rise),.135,Math.atan2(offset,rise));
    }
   }
  }
  for(const k of [-6,-2,2,6]){
   box(steel,x,H-1.53,k*d,.27,.026,.56);
   for(const a of [-1,1])for(let j=-2;j<=2;j++)
    box(web,x+a*.085,H-1.555,k*d+j*.097,.038,.028,.038);
  }
  for(const s of [-1,1]){
   box(steel,x,H-1.068,s*width*.313,.114,.045,width*.021);
   box(steel,x-.47,H-.7,s*3*d,.05,1.68,.046,0,.59);
  }
 }
 for(const k of [-1,0,1])box(steel,-span/2,H-1.051,width*.32*k,span,.067,.06);
 for(const s of [-1,1]){
  box(web,-span/2,H-1.38,s*(width/2-.073),span,.19,.142);
  box(edge,-span/2,H-1.445,s*3*d,span,.057,.062);
  const z=width*duct*s,y=H-.735;
  for(let i=0;i<bays;i++){
   const x=-(i+.5)*pitch;
   pipe(ivory,x,y,z,.295,pitch,0,Math.PI/2);
   // Collar bands and pairs of angled round jet outlets.
   for(const t of [-.28,0,.28]){
    pipe(0x989589,x+t*pitch,y,z,.307,.044,0,Math.PI/2);
    if(t)box(steel,x+t*pitch,H-.265,z,.024,.53,.024);
   }
   for(const f of [-1,1]){
    const u=x+f*pitch*.185,tilt=f*s*.78;
    const jet=(c,r,l,off)=>pipe(c,u,y-off*Math.cos(tilt),z-off*Math.sin(tilt),r,l,tilt);
    jet(ivory,.115,.295,.398);jet(0xe1ddcb,.135,.046,.552);
    jet(0x57544c,.086,.005,.577);
   }
  }
 }
 for(const [x,y,z] of lamps){
  pipe(web,x,y+.314,z,.013,.326);
  pipe(steel,x,y+.224,z,.051,.112);
  shade(x,y+.105,z);
  pipe(0xc8cbd3,x,y+.031,z,.178,.026);
  pipe(0xffffff,x,y,z,.155,.039);
 }
 group.add(mesh());

 const tile=document.createElement('canvas');tile.width=tile.height=96;
 const ctx=tile.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
 g.addColorStop(0,'#eff5ffb0');g.addColorStop(.18,'#dbeaff5e');
 g.addColorStop(.44,'#a3c3ff25');g.addColorStop(1,'#90bcff00');
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
 const glow=new BufferGeometry().setFromPoints(lamps.map(([x,y,z])=>new Vector3(x,y-.05,z)));
 const halos=new Points(glow,new PointsMaterial({map:new CanvasTexture(tile),size:3,
  transparent:true,depthWrite:false,blending:AdditiveBlending}));
 halos.name='H8 high bay halos';group.add(halos);
 for(const obj of group.children){
  // Convert the rotated side walls and translated stage to the same axis.
  obj.updateMatrix();
  obj.material.onBeforeCompile=shader=>{
   shader.uniforms.graduation=graduation;
   shader.uniforms.toHall={value:obj.matrix};
   shader.uniforms.courtLength={value:span};
   shader.vertexShader='uniform mat4 toHall; uniform float courtLength; varying float bay;\n'+shader.vertexShader
    .replace('#include <begin_vertex>',`#include <begin_vertex>
     bay=1.+(toHall*vec4(position,1.)).x/courtLength;`);
   shader.fragmentShader=hallFlux+'varying float bay;\n'+shader.fragmentShader
    .replace('#include <opaque_fragment>',`
     outgoingLight*=${obj.isPoints?'bayPower(bay)':'courtLight(bay)'};
     #include <opaque_fragment>`);
  };
 }
}
