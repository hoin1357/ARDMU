import {CanvasTexture,CylinderGeometry,DataTexture,LinearFilter,LinearMipmapLinearFilter,Matrix4,Mesh,MeshStandardMaterial,RepeatWrapping,SRGBColorSpace} from 'three';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';
import {details} from './detail-kit-v58.mjs';

// A strip in world coordinates. Each end follows its own ground level,
// so the paving, retaining wall and window sills meet on the slope.
function strip(box,name,mat,[x,y,z],[X,Y,Z],height,depth,rake=0){
 const mesh=box(name,mat,x,X,y,y+height,z-depth,z);
 const p=mesh.geometry.attributes.position;
 for(let i=0;i<p.count;i++){
  const end=p.getX(i)>0,top=p.getY(i)>0;
  p.setZ(i,p.getZ(i)+(end?Z-z:0)-(top?rake:0));
  if(end)p.setY(i,p.getY(i)+Y-y);
 }
 mesh.geometry.computeVertexNormals();
 return mesh;
}

// At the 5H bend the coarse hillside cuts through the surveyed asphalt.
// Shear the crop into the street frame. Leave the road triangles and the
// matching walk heights alone, including the steeper crossfall at the turn.
function alley(model,box){
 const terrain=model.getObjectByName('DMU_EXTERIOR').getObjectByName('exterior_168_168_156@1');
 const frame=new Matrix4().set(1,0,0,0, .112,1,0,-5.24, -.231,0,1,109.14, 0,0,0,1);
 const {geometry}=trimVolumes({geometry:terrain.geometry,matrixWorld:frame.multiply(terrain.matrixWorld)},[
  [-60,-15,-.85,.89,-1.04,3.10],
  [-66,-60,-.35,.89,2.95,4.58]
 ]);
 if(geometry)terrain.geometry=geometry;
 // Back the joint between the two independently triangulated road sections.
 strip(box,'Rear court',0x62615f,[-53,10.94,-117.96],[-51.2,10.76,-117.54],.09,5.03);
 // Follow each surveyed basement opening down the hill, including the
 // uneven lower sills. The projecting frames stop behind the kerb.
 const steel=0x697277;
 for(const [x,y,z,X,Y,Z,h] of [
  [-40.904,10.162,-115.226,-37.6,9.594,-114.45,12.09],
  [-36.6,9.442,-114.218,-33.2,9.106,-113.426,11.602],
  [-32.296,9.034,-113.218,-28.8,8.802,-112.394,11.298],
  [-27.8,8.674,-112.162,-24.4,8.386,-111.37,10.89],
  [-23.296,8.338,-111.114,-19.496,7.842,-110.258,10.338]
 ]){
  strip(box,'5H sill',steel,[x,y-.032,z],[X,Y-.032,Z],.067,.10);
  for(const level of [h-.53,h-.018])strip(box,'5H transom',steel,[x,level,z],[X,level,Z],.046,.06);
  for(let i=0;i<=4;i++){
   const a=x+(X-x)*i/4,b=z+(Z-z)*i/4;
   box('5H mullion',steel,a-.022,a+.022,y+(Y-y)*i/4,h,b-.052,b+.015);
  }
 }
}

// P37–39. The existing individual rocks stop at the upper stair landing.
// A small repeating field of irregular stones continues across the blank
// backing there. The same texture is used on the street-facing return.
function masonry(brick=false){
 const data=new Uint8Array(256*128*4);
 let seed=37;
 const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const cells=Array.from({length:40},()=>[.14+.72*random(),.14+.72*random(),61+random()*56]);
 for(let y=0;y<128;y++)for(let x=0;x<256;x++){
  const k=(y*256+x)*4;
  if(brick){
   const row=y>>4,u=(x+(row%2)*16)%256;
   const t=(u<2||y%16<2?79:102+.42*cells[(u>>5)+8*(row%5)][2])+random()*24-12;
   data[k]=t;data[k+1]=t;data[k+2]=t*.91;data[k+3]=255;
   continue;
  }
  const u=(x+random()*.96)/25.6,v=(y+random()*.96)/32,i=Math.floor(u),j=Math.floor(v);
  let d=9,e=9,t=0;
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
   const [dx,dy,shade]=cells[(a+10)%10+10*((b+4)%4)];
   const r=(a+dx-u)**2+(b+dy-v)**2;
   if(r<d){e=d;d=r;t=shade;}
   else if(r<e)e=r;
  }
  const ridge=Math.min(1,(e-d)*6.8);
  const tone=Math.max(16,46+(t-46)*ridge+random()*47-23-18*d);
  data[k]=tone;data[k+1]=tone*.974;data[k+2]=tone*.851;data[k+3]=255;
 }
 const map=new DataTexture(data,256,128);
 map.colorSpace=SRGBColorSpace;map.wrapS=map.wrapT=RepeatWrapping;
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 return new MeshStandardMaterial({map,roughness:.98});
}

function retainingWall(box){
 const rock=masonry();
 // Trace the top of the masonry, not the stair treads. The short incline
 // between the two landings has a larger drop on the campus side.
 const stations=[[-136.592,18.31,-134.74],[-107.78,17.95,-128.127],[-96.12,14.72,-125.447],
                 [-85.776,14.594,-125.15],[-69.95,14.4,-121.512]];
 for(let i=1;i<stations.length;i++){
  const a=stations[i-1],b=stations[i],height=i===2?1.96:1.645;
  const foot=([x,y,z])=>[x,y-height,z+.245];
  const wall=strip(box,'H6 stonework',rock,foot(a),foot(b),height,.69,.245);
  const uv=wall.geometry.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)*Math.round((b[0]-a[0])/3.2));
  strip(box,'H6 coping',0x858174,a,b,.063,.74);
 }
 // The higher brickwork ends part way along the walk before the planted bank.
 const brick=masonry(true);
 brick.map.repeat.x=6;
 strip(box,'H6 brickwork',brick,[-119.95,18.1,-130.982],[-108.404,17.96,-128.323],.82,.32);
 strip(box,'H6 coping',0x858174,[-119.95,18.91,-130.959],[-108.404,18.77,-128.3],.058,.366);
}

// P35: horizontal sliding panes below the green transom of the information
// window. Keep the pedestrian opening beside the white gate clear.
function gateWindow(model){
 const {box,sign,finish}=details(model,null,[-58.208,12.696,-112.812,103.36]);
 const trim=0xd2d2c8;
 box(0x44595a,-1.15,1.15,.018,.032,1,2.53);
 for(const x of [-1.19,1.14])box(trim,x,x+.05,.02,.09,.94,2.58);
 for(const y of [.95,1.49,2.53])box(trim,-1.17,1.17,.03,.095,y,y+.05);
 box(trim,-.028,.028,.03,.09,.98,1.5);
 for(const x of [-1.125,.05])box(0x263636,x,x+1.075,.034,.042,1.03,1.46);
 sign(0,2.16,.05,0,1.45,.215,'INFORMATION',0x182725);
 finish();
}

// P33–35. The small gate stands open at a right angle to the vehicle
// gate. Mount both notices on the leaf, keeping the gap next to it clear.
function gateNotices(model){
 const {box,sign,finish}=details(model,null);
 const paper=0xf1eee6,red=0xa42528,ink=0x25282c;
 function face(x,y,z,a){
  const c=Math.cos(a),s=Math.sin(a);
  return (u,v,w,h,d,color,text)=>{
   const X=x+u*c+d*s,Z=z-u*s+d*c;
   if(text)sign(X,y+v,Z,a,w,h,text,color);
   else box(color,X-w/2,X+w/2,Z-.003,Z+.003,y+v-h/2,y+v+h/2).rotation.y=a;
  };
 }
 const parking=face(-61.44,13.376,-118.674,-.235);
 parking(0,0,.431,.342,.02,red);
 parking(0,-.022,.419,.236,.026,paper);
 parking(0,.132,.367,.073,.031,paper,'- NO PARKING -');
 parking(.042,-.018,.302,.118,.034,ink,'주차금지');
 parking(-.149,-.018,.097,.119,.034,red,'⊘');
 for(let i=-4;i<=4;i++)parking(i*.043,-.156,.021,.027,.029,paper);
 function notice(label,title){
  label(0,0,.384,.328,.009,paper);
  label(0,.113,.363,.078,.015,ink);
  label(0,.113,.343,.072,.02,paper,title);
  // Only the headings are legible. Preserve the two-colour line layout.
  for(let i=0;i<5;i++){
   const w=[.279,.246,.17,.259,.14][i];
   label(w*.5-.157,.04-i*.033,w,.011,.016,i===2||i===4?red:0x636568);
  }
  label(0,-.132,.071,.013,.016,0x455882);
 }
 for(const [y,title] of [[13.49,'이용 안내'],[13.154,'흡연 금지']])
  notice(face(-57.555,y,-117.176,-1.817),title);
 notice(face(-73.89,14.722,-122.581,-.226),'흡연 금지');
 finish();
}

// Return the dark metal siding around the exposed end of the two-storey
// block across the lane. The vents and downpipe positions are estimates.
function laneGable(model){
 const {box,finish}=details(model,null,[-83.844,14.448,-127.362,12.99]);
 const zinc=0x91908a,steel=0x53595b;
 box(0x686661,-.01,.077,-5.6,0,-.72,.42);
 box(steel,-.01,.045,-5.6,0,.42,6.91);
 for(let i=0;i<=8;i++){
  const z=-.696*i-.018;
  box(0x707678,.044,.071,z-.018,z+.018,.42,6.91);
 }
 box(zinc,-.02,.16,-5.65,.05,6.88,6.96);
 for(const y of [2.28,5.46]){
  box(zinc,.069,.123,-3.51,-2.06,y,y+.71);
  box(0x262e31,.123,.132,-3.46,-2.11,y+.04,y+.67);
  for(let i=0;i<6;i++)box(steel,.132,.18,-3.46,-2.11,y+.07+i*.1,y+.12+i*.1);
 }
 box(zinc,.07,.178,-.34,-.23,.04,6.9);
 for(const y of [.46,2.48,4.5,6.52])box(steel,.05,.196,-.364,-.211,y,y+.053);
 finish();
}

// V08 00:05–00:25, V21 00:10. The two blue panels face the foot of
// the stairs. Follow the existing rail down to the next flight.
function rearWalk(model,block){
 const {box,sign,group,finish}=details(model,null,[-138.54,16.764,-132.062,12.99]);
 const silver=0xa9b5be,paper=0xeee9df;
 for(const x of [-1.08,0,1.08]){
  box(silver,x-.038,x+.038,-.187,-.113,-.058,2.12);
  box(0x808a8c,x-.069,x+.069,-.209,-.09,-.035,.018);
 }
 for(const x of [-.54,.54]){
  box(0xbac1c5,x-.51,x+.51,-.162,-.108,.37,1.94);
  sign(x,1.786,-.167,Math.PI,1.012,.278,'DMU  동양미래대학교',paper,0x213776);
  for(let i=0;i<12;i++){
   const u=x+.4*Math.sin(i*13.17+x),y=.45+(i*7%12)*.1;
   box(0x939b9d,u,u+.061,-.167,-.162,y,y+.019).rotation.z=Math.sin(i);
  }
 }
 box(paper,-.314,-.145,-.171,-.162,1.215,1.457);
 box(0x475372,-.292,-.229,-.175,-.171,1.365,1.423);
 for(let i=0;i<4;i++)box(0x798396,-.291+i%2*.023,-.166,-.175,-.171,1.26+i*.026,1.268+i*.026);
 box(0xd96e4b,.299,.629,-.17,-.162,1.184,1.452);
 // V08 00:06. One corner of the orange flyer hangs away from the
 // board. Its small lettering and the neighbouring code are omitted.
 box(0xfcc494,.321,.593,-.176,-.17,1.362,1.429);
 for(let i=0;i<6;i++)box(i%2?0x923429:paper,.371+i*.04,.395+i*.04,-.182,-.176,1.351,1.416-i%3*.01);
 const fold=box(0xd1d6dd,.316,.627,-.191,-.184,1.037,1.427);
 const pos=fold.geometry.attributes.position;
 for(let i=0;i<pos.count;i++){
  if(pos.getX(i)>0&&pos.getY(i)<0)pos.setY(i,.195);
  else if(pos.getY(i)>0&&pos.getX(i)<0)pos.setY(i,.018);
  else if(pos.getY(i)<0)pos.setZ(i,pos.getZ(i)-.12);
 }
 fold.geometry.computeVertexNormals();
 block(-139.59,-137.48,-132.35,-132.07,16.42,17.1);
 for(const x of [-12.7,1.78,10.1,19.63,28.34]){
  const y=.802-x*.012;
  box(0x302f35,x-.341,x+.341,-.071,-.044,y-.151,y+.151);
  sign(x+.233,y+.061,-.077,Math.PI,.159,.167,'⚠',0xec523a);
  sign(x-.065,y+.064,-.077,Math.PI,.443,.133,'추락위험',paper);
  sign(x,y-.071,-.077,Math.PI,.61,.096,'난간에 오르지 마시오',paper);
 }
 // The iron covers sit flush with the darker brick strip. A single
 // small shared face keeps the concentric casting and holes off the mesh.
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d');
 function disc(x,y,r,fill){
  ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
 }
 ctx.fillStyle='#473b34';ctx.fillRect(0,0,128,128);
 for(const [r,t] of [[63,'#98857b'],[60,'#493936'],[57,'#966551'],[46,'#634e43'],[44,'#895741'],[25,'#6f463a'],[22,'#ab7f63']])disc(64,64,r,t);
 for(let i=0;i<16;i++){
  const x=64+Math.sin(i*Math.PI/8)*39,y=64+Math.cos(i*Math.PI/8)*39;
  disc(x,y,5,'#b88468');disc(x,y,3.5,'#382e2a');
 }
 const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const cover=new Mesh(new CylinderGeometry(.34,.34,.024,24),new MeshStandardMaterial({map,roughness:.92}));
 for(const x of [5.35,29.92]){
  const lid=cover.clone();lid.name='H6 lane cover';
  lid.position.set(x,.016-.0122*x,-1.32);lid.rotation.z=-.0122;group.add(lid);
 }
 for(const x of [7.1,24.15]){
  const y=-.0122*x,z=-2.89;
  box(0x454548,x-.056,x+.056,z-.056,z+.056,y-.05,y+4.58);
  box(silver,x-.097,x+.097,z-.097,z+.097,y-.03,y+.19);
  box(0x525455,x-.04,x+.04,z,z+1.15,y+4.61,y+4.699).rotation.x=-.18;
  box(0x494f51,x-.147,x+.147,z+.923,z+1.445,y+4.59,y+4.746);
  box(paper,x-.122,x+.122,z+.967,z+1.409,y+4.57,y+4.59);
  box(0x253b4e,x-.013,x+.013,z+.075,z+.706,y+1.85,y+3.59);
  // P36 and V08 00:10. The lime field and central blue motif are
  // visible from both directions along the lane.
  for(const side of [-1,1]){
   const label=(h,w,H,text,color,depth=.018)=>sign(x+side*depth,y+h,z+.39,side*Math.PI/2,w,H,text,color);
   label(3.392,.59,.149,'G-Valley',paper);
   label(2.839,.592,.715,'●',0xb6c954);
   label(2.83,.302,.311,'◆',0x254162,.022);
   label(2.878,.21,.173,'◆',0x4b8aa4,.026);
   label(2.329,.576,.102,'동양미래대학교',paper);
  }
  for(let i=0;i<4;i++)box(0x828e9b,x-.017,x+.017,z+.101,z+.681,y+1.901+i*.047,y+1.929+i*.047);
  for(const h of [1.84,3.59])box(silver,x-.03,x+.03,z,z+.739,y+h,y+h+.029);
  const u=-138.54+.9744*x-.2248*z,v=-132.062+.2248*x+.9744*z;
  block(u-.08,u+.08,v-.08,v+.08,15.95,17.1);
 }
 finish();
}

export function fitRearLane(model,{box,block}){
 alley(model,box);
 retainingWall(box);
 rearWalk(model,block);
 gateWindow(model);
 gateNotices(model);
 laneGable(model);
}
