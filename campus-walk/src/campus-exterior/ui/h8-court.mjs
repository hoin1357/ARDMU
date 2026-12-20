import {
 BoxGeometry,CanvasTexture,Color,CylinderGeometry,DoubleSide,Float32BufferAttribute,
 Mesh,MeshBasicMaterial,PlaneGeometry,Quaternion,SRGBColorSpace,TorusGeometry,Vector3
} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {isIOS,textureContext} from './ios-compat.js';

// B307 has timber below the basketball mounts, perforated acoustic
// panels on the left and a row of high windows opposite. Bake the
// grazing light, fixings and panel seams into the two wall sheets.
function lining(span,H,s){
 const canvas=document.createElement('canvas');
 canvas.width=isIOS?1280:2560;canvas.height=Math.round(canvas.width*H/span);
 const c=textureContext(canvas,{alpha:false}),w=canvas.width,h=canvas.height,k=w/span;
 let seed=139;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 c.scale(k,k);
 const rect=(color,x,y,W,Y)=>{c.fillStyle=color;c.fillRect(x,H-y-Y,W,Y);};
 function pool(x,y,r,color){
  const g=c.createRadialGradient(x,H-y,0,x,H-y,r);
  g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
  rect(g,x-r,y-r,2*r,2*r);
 }
 function edge(x,y,X,Y,opacity){
  const grad=c.createLinearGradient(x,H-y,X,H-Y);
  for(const [t,a] of [[0,1],[.23,.55],[1,0]])grad.addColorStop(t,'rgba(30,23,20,'+a*opacity+')');
  rect(grad,Math.min(x,X),Math.min(y,Y),Math.abs(X-x)||span,Math.abs(Y-y)||H);
 }
 rect('#ebebe5',0,4.18,span,H-4.18);
 const panels=24,d=span/panels;
 for(let i=0;i<panels;i++){
  const u=i*d;
  for(let j=0;j<2;j++){
   const y=2.1*j,t=Math.round(10*rand());
   rect('rgb('+(205+t)+','+(175+t)+','+(127+t)+')',u,y,d+.02,2.11);
   for(let a=0;a<120;a++){
    const b=u+rand()*d;
    rect(rand()<.5?'#fce5b520':'#854e2711',b,y,.004+rand()*.014,2.093);
   }
   for(const x of [u+.055,u+d-.055])for(const Y of [y+.066,y+1.05,y+2.034])
    rect('#876b45',x,Y,.013,.013);
   rect('#755b4136',u,y,d,.009);
  }
  rect('#7d574352',u,0,.011,4.2);
  rect('#f4d9b070',u+.01,0,.009,4.2);
  for(let j=0;j<6;j++){
   const y=4.2+j*1.14;
   rect('#deded7',u,y,d,1.14);
   rect('#f5f4ee',u+.007,y+.006,d-.014,1.126);
   for(let r=0;r<2;r++)for(let q=0;q<2;q++){
    const t=Math.round(7*rand());
    rect('rgb('+(220+t)+','+(219+t)+','+(212+t)+')',u+.054+r*d/2,y+.05+q*.57,d/2-.108,.47);
   }
  }
 }
 // Soft shadow cones cast by the trusses and the folded hoop assembly.
 for(let i=0;i<8;i++){
  pool(span*(i+.5)/8,6.55,4.65,'rgba(255,252,234,.27)');
  pool(span*(i+.5)/8,3.43,3.68,'rgba(255,246,217,.19)');
  pool(span*i/8,8.86,1.56,'rgba(30,24,22,.32)');
 }
 pool(span*.5+.16,2.78,1.42,'rgba(73,45,31,.39)');
 pool(span*.5+.12,3.44,1.68,'rgba(63,39,29,.26)');
 for(const x of [3.9,span-4.6])pool(x,2.35,1.65,'rgba(255,251,223,.33)');
 edge(0,0,0,.38,.37);edge(0,H,0,H-2.7,.68);
 edge(0,0,2.5,0,.32);edge(span,0,span-3.5,0,.4);
 // The small variations in reflectance belong to the surface, so the
 // texture stays still when walking past it.
 const pixels=c.getImageData(0,0,w,h);
 for(let i=0;i<pixels.data.length;i+=4){
  const noise=(rand()-.5)*(i<4*w*k*(H-4.2)?12:8);
  for(let j=i;j<i+3;j++)pixels.data[j]+=noise;
 }
 c.putImageData(pixels,0,0);
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 if(s===1){map.repeat.x=-1;map.offset.x=1;}
 return map;
}

export function buildWalls(group,{width,length,height:H,stageDepth},doors){
 const span=length-stageDepth,r=width/2,parts=[],glass=[];
 const dark=0x474443,steel=0x858481,white=0xf7f6ee;
 function solid(g,color,opacity=false,falloff){
  const {position:p,normal:n}=g.attributes,colors=new Float32Array(p.count*3),base=new Color(color);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
   const angle=.84+.21*n.getY(i)-.075*n.getX(i)-.09*Math.sign(z)*n.getZ(i);
   const shadow=(1-.25*Math.exp(-y*4))*(1-.19*Math.exp(-Math.abs(x+span)*2));
   const grade=color===0xffffff?1:angle*shadow*(falloff?falloff(x,y,z):1);
   colors[3*i]=base.r*grade;colors[3*i+1]=base.g*grade;colors[3*i+2]=base.b*grade;
  }
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  (opacity?glass:parts).push(g);
 }
 function box(col,x,y,z,w,h,d,transparent=false){
  solid(new BoxGeometry(w,h,d).translate(x,y,z),col,transparent);
 }
 const up=new Vector3(0,1,0);
 function rod(col,a,b,radius=.015,sides=8){
  const p=new Vector3(...a),q=new Vector3(...b),g=new CylinderGeometry(radius,radius,p.distanceTo(q),sides);
  // Align the cylinder's long axis with the two attachment points.
  g.applyQuaternion(new Quaternion().setFromUnitVectors(up,q.clone().sub(p).normalize()));
  solid(g.translate(...p.lerp(q,.5).toArray()),col);
 }
 box(0x675744,-span/2,-.066,0,span,.132,width);
 for(const s of [-1,1]){
  const z=s*r;
  const surface=new Mesh(new PlaneGeometry(span,H),new MeshBasicMaterial({map:lining(span,H,s),side:DoubleSide}));
  surface.name='B307 wall lining';
  surface.position.set(-span/2,H/2,z);if(s===1)surface.rotation.y=Math.PI;
  group.add(surface);
  const trim=(y,h,inset,d,c)=>box(c,-span/2,y,z-inset*s,span,h,d);
  trim(.067,.115,.019,.04,0xa68b6c);trim(.125,.011,.022,.046,0xe5cfac);
  trim(4.21,.057,.022,.048,0x9e8f7b);
  if(s<0){
   // High window mullions and translucent glazing. Partial shades leave
   // the last bay by the stage exposed as in the unoccupied setup.
   const pitch=span/8;
   for(let i=0;i<8;i++){
    const a=-span+pitch*(i+.5),w=pitch-.29;
    box(0x807b73,a,6.242,z+.033,w+.14,4.04,.07);
    for(let j=0;j<4;j++){
     const x=a+(j-1.5)*w/4;
     for(let k=0;k<3;k++){
      const y=4.73+[0,1.12,2.64][k],h=[.87,1.27,1.68][k];
      box([0x6a8588,0x799498,0xa6c4ca][k],x,y,z+.073,w/4-.046,h,.04);
      box([0x556d73,0x829fa0,0xc3dade][k],x,y+h*.25,z+.098,w/4-.046,h*.35,.02);
     }
     box(0x525b5b,x-w/8,6.22,z+.104,.037,3.94,.065);
    }
    for(const y of [4.3,5.18,6.52,8.19])box(0x555856,a,y,z+.113,w+.055,.048,.062);
    if(i>0){
     const bottom=i===1?5.29:4.34;
     for(const t of [-1,1]){
      const x=a+t*w*.25;
      const blind=new PlaneGeometry(w*.5-.025,8.26-bottom,16,26);
      const pos=blind.attributes.position;
      blind.translate(x,(8.26+bottom)/2,z+.19);
      for(let k=0;k<pos.count;k++)pos.setZ(k,z+.19+.01*Math.sin(pos.getY(k)*6));
      solid(blind,i%3?0xc4c6cb:0xbec1c5,false,(u,y)=>{
       const edge=1-.23*Math.pow(Math.abs(u-x)*4/w,6);
       const roll=1-.36*Math.exp((y-8.26)*2.55)-.16*Math.exp((bottom-y)*5);
       const mullion=Math.exp(-Math.pow((u-x)*7,2))+.64*Math.exp(-Math.pow((y-6.52)*6,2));
       return edge*roll*(.95-.14*mullion+.034*Math.sin(9*u+y));
      });
      box(0x777675,x,bottom,z+.195,w*.5-.024,.032,.035);
     }
    }
    box(0x5f5c54,a,8.26,z+.16,w+.06,.105,.14);
   }
  }
  // Solid service doors and illuminated emergency markers at stage end.
  const u=-span+3.9;
  box(dark,u,1.128,z-s*.023,2.35,2.255,.052);
  for(const side of [-1,1]){
   const x=u+side*.567;
   box(0xd4ba93,x,1.104,z-s*.054,1.123,2.195,.058);
   box(0x9f8a64,x,1.06,z-s*.093,.916,.079,.025);
   box(0xdfdfd4,x,1.07,z-s*.134,.904,.048,.054);
   box(0x877962,x+side*.355,2.112,z-s*.106,.32,.073,.06);
   for(const y of [.24,1.24,2.07])box(steel,x+side*.554,y,z-s*.092,.027,.116,.038);
  }
  box(0x786749,u,2.291,z-s*.076,2.45,.112,.164);
  box(white,u,2.454,z-s*.077,.43,.18,.12);
  box(0x45ab89,u,2.454,z-s*.146,.35,.138,.023);
  box(0xffffff,u,2.454,z-s*.16,.21,.047,.007);
  for(const x of [-6.52,-span+8.15]){
   box(0x807657,x,3.75,z-s*.063,.156,.127,.126);
   box(white,x,3.748,z-s*.136,.127,.107,.056);
   box(0xdac29d,x,.42,z-s*.008,.22,.135,.024);
   for(const q of [-.056,.056])box(steel,x+q,.42,z-s*.028,.055,.049,.022);
  }
  hoop(s);
 }
 // Backboards are transparent acrylic mounted on a hinged steel frame.
 function hoop(s){
  const u=-span/2,z=s*r,here=(x,y,t)=>[u+x,y,z-s*t];
  for(const side of [-1,1]){
   const x=side*.64;
   box(0xbcbaba,...here(x,3.64,.086),.115,1.68,.15);
   for(const y of [3.17,3.94,4.36]){
    box(0xf2f1e8,...here(x,y,.18),.156,.17,.114);
    rod(white,here(x,y,.225),here(x,Math.min(y,4.01),1.26),.04);
   }
   rod(white,here(x,4.35,.2),here(-x,3.16,1.25),.029);
   rod(white,here(x,3.16,1.255),here(x,4.04,1.255),.036);
   for(const y of [3.16,4.02])rod(white,here(0,y,1.26),here(x,y,1.26),.033);
  }
  box(0x90c6c8,...here(0,3.475,1.315),1.8,1.05,.033,true);
  for(const [w,h,y,rail] of [[1.8,1.05,3.475,.044],[.59,.45,3.27,.042]]){
   for(const k of [-1,1]){
    box(white,...here(k*w/2,y,1.343),rail,h,.044);
    box(white,...here(0,y+k*h/2,1.343),w+rail,rail,.044);
   }
  }
  box(0xd36736,...here(0,3.045,1.39),.18,.15,.15);
  box(0xb04c2a,...here(0,3.041,1.453),.146,.062,.175);
  solid(new TorusGeometry(.228,.013,8,36).rotateX(Math.PI/2).translate(...here(0,3.05,1.72)),0xe05d30);
  const at=(j,k)=>{const a=(j+k*.5)*Math.PI/6,t=.227-.095*Math.sin(k*.32);return here(t*Math.cos(a),3.035-k*.073,1.72+t*Math.sin(a))};
  for(let j=0;j<12;j++)for(let k=0;k<6;k++)for(const q of [0,-1])rod(0xede9d9,at(j,k),at(j+q,k+1),.0036,4);
 }
 // Leave the three operable wood pairs clear under the projecting gallery.
 let end=-r;
 for(const z of [...doors].reverse().concat(r+1.51)){
  const stop=z-1.51,w=stop-end;
  box(0xb7b2aa,.044,1.4,(end+stop)/2,.116,2.8,w);
  for(let a=end+.192;a<stop;a+=.45)for(let y=.32;y<2.7;y+=.53)
   box(0x807d77,-.017,y,a,.006,.022,.022);
  box(0x877960,-.024,.055,(end+stop)/2,.021,.109,w);
  end=z+1.51;
  if(z>r)break;
  box(0xbab6ae,.07,2.522,z,.17,.556,3.02);
  box(0x55504b,.079,2.236,z,.175,.027,3.067);
  box(0xf8fff6,-.03,2.43,z,.096,.159,.395);
  box(0x43a986,-.082,2.43,z,.016,.125,.344);
  box(0xffffff,-.092,2.43,z,.012,.042,.189);
  for(const dir of [-1,1]){
   box(0x706458,.098,1.115,z+dir*1.515,.238,2.23,.028);
   box(0xaaa9a0,-.012,1.115,z+dir*1.544,.033,2.23,.035);
  }
 }
 for(const [list,mat] of [[parts,new MeshBasicMaterial({vertexColors:true})],[glass,new MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.22,depthWrite:false})]]){
  const mesh=new Mesh(mergeGeometries(list),mat);
  mesh.name=list===parts?'B307 fixtures':'B307 backboard glazing';
  group.add(mesh);
 }
}
