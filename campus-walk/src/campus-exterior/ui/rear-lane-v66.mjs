import {DataTexture,LinearFilter,LinearMipmapLinearFilter,Matrix4,MeshStandardMaterial,RepeatWrapping,SRGBColorSpace} from 'three';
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

export function fitRearLane(model,{box}){
 alley(model,box);
 retainingWall(box);
 gateWindow(model);
 laneGable(model);
}
