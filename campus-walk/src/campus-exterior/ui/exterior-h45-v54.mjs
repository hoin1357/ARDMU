import {Matrix4,Vector3} from 'three';
import {fitHall4Doors} from './h4-entry-v55.mjs';

// P04. Trim only the protruding face in front of the glass return. The
// lift car, active entrance leaves and inner vestibule remain independent.
function liftCorner(model,{cut,box}){
 const floor=model.getObjectByName('DMU_FLOOR_4h-1f');
 for(const name of ['geometry_56_3','geometry_57_3'])
  cut(floor.getObjectByName(name),[-58.65,12.74,-89.43,-56.29,15.94,-89.25],
   [-58.65,12.74,-89.28,-58.50,15.94,-86.43]);
 // Wrap the wider ground-floor shaft back to the existing side parapet.
 const glass=0x6c8490,metal=0x405354;
 box('4H lift front return',glass,-58.54,-57.83,13.13,15.94,-89.30,-89.265);
 box('4H lift side return',glass,-58.54,-58.505,13.13,15.94,-89.265,-86.415);
 box('4H lift front sill',0xa39c93,-58.61,-56.27,12.58,13.13,-89.43,-89.24);
 box('4H lift side sill',0xa39c93,-58.61,-58.48,12.58,13.13,-89.24,-86.415);
 box('4H lift corner cap',metal,-58.58,-57.82,15.93,16.005,-89.32,-86.415);
 for(const z of [-89.30,-87.86,-86.44])box('4H lift post',metal,-58.565,-58.495,13.13,15.94,z-.025,z+.025);
 box('4H lift front bar',metal,-58.54,-56.29,14.07,14.11,-89.34,-89.29);
 box('4H lift side bar',metal,-58.565,-58.525,14.07,14.11,-89.30,-86.415);
}

// The field-side second-floor panes and their opaque trim share x=-66.312.
// Cut the twelve lights out of the trim alone, leaving the raised mullions
// at x=-66.328 and the recessed cladding behind the glass untouched.
function rearGlazing(exterior,{cut}){
 const lights=[[-85.892,-83.780],[-82.652,-80.548],[-79.060,-76.956],[-75.548,-73.444],
  [-72.020,-69.908],[-68.596,-66.492],[-65.044,-62.940],[-61.636,-59.532],
  [-49.668,-47.564],[-45.828,-43.724],[-41.844,-39.740],[-38.044,-35.940]];
 cut(exterior.getObjectByName('exterior_192_192_180@1'),
  ...lights.map(([z,Z])=>[-66.313,16.442,z,-66.311,18.018,Z]));
 // Hall 5: on the five inclined lights the small bottom pane intersects
 // a full-height sheet. Keep the sheet and the separate horizontal rail.
 const glass=exterior.getObjectByName('exterior_108_132_144@1');
 const {index,attributes:{position}}=glass.geometry,p=new Vector3();
 for(let i=0;i<index.count;i+=3){
  let lo=Infinity,hi=-Infinity;
  for(let j=0;j<3;j++){
   p.fromBufferAttribute(position,index.getX(i+j)).applyMatrix4(glass.matrixWorld);
   if(p.x< -40||p.x> -21||p.z< -112||p.z> -106){hi=Infinity;break;}
   lo=Math.min(lo,p.y);hi=Math.max(hi,p.y);
  }
  if(Math.abs(lo-20.698)<.003&&Math.abs(hi-21.57)<.003)
   index.setX(i+1,index.getX(i)).setX(i+2,index.getX(i));
 }
 index.needsUpdate=true;
}

// Plaza side. The entry and stair bays interrupt the regular window grid.
function plazaFront(exterior,{box}){
 const metal=exterior.getObjectByName('exterior_192_192_180@1').material;
 const rows=[[13.224,14.824],[16.424,18.056],[19.912,21.632],[23.576,25.336],[27.112,28.88]];
 rows.forEach(([y,top],floor)=>{
  for(let i=0;i<10;i++){
   if((!floor&&i>=3&&i<=6)||(floor===1&&(i===5||i===6)))continue;
   const z=-31-i*3.77;
   box('4H folded sill',metal,-46.41,-46.203,y-.042,y+.018,z-1.385,z+1.385);
   box('4H recessed header',0x405354,-46.394,-46.302,top-.045,top-.012,z-1.344,z+1.344);
  }
 });
 // P01 shows suspended fins below the soffit. Leave the downlights clear.
 const lights=[-49.86,-51.196,-53.564,-53.788];
 for(let i=0;i<47;i++){
  const z=-49.02-.158*i;
  if(lights.some(light=>Math.abs(z-light)<.079))continue;
  box('4H canopy fin',metal,-46.217,-43.49,15.368,15.489,z-.012,z+.012);
 }
}

// V31 1:46 front-on and P08 from the side. The fascia ends over the
// two piers. Keep the recessed lights fixed and centre the raised type
// separately so narrowing the overhang doesn't squeeze the lettering.
function alignBrickFront(exterior,angle){
 const frame=new Matrix4().makeRotationY(-angle).setPosition(-41.32,12.827,-94.51);
 const inverse=frame.clone().invert(),p=new Vector3();
 for(const id of ['132_144_144','108_108_96','84_96_96','96_96_96','228_228_216','168_180_180']){
  const o=exterior.getObjectByName('exterior_'+id+'@1');
  const local=inverse.clone().multiply(o.matrixWorld),world=local.clone().invert();
  const pos=o.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(local);
   if(id==='168_180_180'){
    // V23 shows the vents below the fixed glazing. Lower just the two
    // rows of existing transoms, leaving the surrounding frames intact.
    if(p.x< -19.4||p.x> -2.31||p.z<-.115||p.z>-.099)continue;
    if(Math.abs(p.y-6.039)>.032&&Math.abs(p.y-9.975)>.032)continue;
    p.y-=.77;
   }else if(p.x< -3.54||p.x>3.52||p.z<-.20||p.z>1.49||p.y<2.99||p.y>3.52)continue;
   else if(id==='228_228_216'){
    if(p.z<1.46)continue;
    p.x=p.x*1.34-.33;
    p.y=3.365+(p.y-3.287)*1.34;
   }else{
    p.x=p.x*.785-.34;
    if(p.y>3.04)p.y=3.04+(p.y-3.04)*1.45;
   }
   p.applyMatrix4(world);pos.setXYZ(i,p.x,p.y,p.z);
  }
  pos.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();
 }
}

// P08 and V23. Survey axes run along the diagonal brick front and outward.
function brickEntry(exterior,{box,cut,block,surface}){
 const angle=Math.atan2(5.64,24.984),c=Math.cos(angle),s=Math.sin(angle);
 alignBrickFront(exterior,angle);
 const material=exterior.getObjectByName('Hall 5 · observed red-brown brick faces')?.material;
 function part(name,color,x,X,y,Y,z,Z){
  const u=(x+X)/2,v=(z+Z)/2,dx=-41.32+(c-1)*u-s*v,dz=-94.51+s*u+(c-1)*v;
  return box(name,color,x+dx,X+dx,y,Y,z+dz,Z+dz,-angle);
 }
 const aluminum=exterior.getObjectByName('exterior_168_180_180@1').material;
 const bays=[[-19.382,-18.029],[-17.078,-15.723],[-14.698,-13.346],[-12.205,-10.714],
  [-9.491,-7.999],[-6.753,-5.251],[-3.832,-2.339]];
 for(const [x,X] of bays){
  const mid=(x+X)/2;
  for(const [y,rail,head] of [[17.626,18.068,19.478],[21.578,22.004,23.406]]){
   part('5H sliding vent stile',aluminum,mid-.025,mid+.025,y-.008,rail+.028,-.123,-.076);
   part('5H sill flashing',aluminum,x-.086,X+.086,y-.10,y-.05,-.169,-.015);
   part('5H lintel reveal',0x405354,x-.069,X+.069,head-.054,head,-.154,-.063);
  }
 }
 // Fold the upper edge over the existing horizontal panel joint.
 part('5H fascia cap',aluminum,-3.12,2.43,16.515,16.557,-.16,1.469);
 part('5H fascia return',0x405354,2.397,2.417,16.164,16.187,-.157,1.448);
 // Use the same brick pitch on the returns and the central window pier.
 for(const [a,b,top,depth] of [[-3.05,-2.22,15.84,.39],[1.61,2.35,15.84,.39],[-11.92,-10.86,15.46,.062]]){
  const pier=part('5H brick return',material??0x885444,a,b,12.68,top,-.18,depth);
  const {uv,normal}=pier.geometry.attributes;
  for(let i=0;i<uv.count;i++){
   const width=Math.abs(normal.getX(i))>.5 ? depth+.18 : b-a;
   uv.setXY(i,uv.getX(i)*width/.84,uv.getY(i)*(top-12.68)/.84);
  }
  pier.userData.dmuCampusMasonryV42=true;
  const x=-41.32+c*a,z=-94.51+s*a;
  block(x-s*depth,x+c*(b-a),z-.17,z+s*(b-a)+depth,12,top);
 }
 for(const id of ['240_192_72','180_144_84','228_180_48'])
  cut(exterior.getObjectByName('exterior_'+id+'@1'),[-43.12,12.62,-94.8,-39.41,12.76,-92.23]);
 // The approach slopes across the threshold and buried half the old strips.
 const apron=[-3.04,2.22,12.62,12.827,-.105,1.57];
 part('5H stone apron',0xbab1a3,...apron);
 surface(-44.65,-39.1,-95.31,-92.46,12.25,13.15,(x,z)=>{
  const u=(x+41.32)*c+(z+94.51)*s,v=(z+94.51)*c-(x+41.32)*s;
  if(u>=apron[0]&&u<=apron[1]&&v>=apron[4]&&v<=apron[5])return apron[3];
 });
 const tile=0xe2b647;
 part('5H tactile warning',tile,-1.68,-.38,12.827,12.836,.10,.39);
 part('5H tactile stem',tile,-1.18,-.88,12.827,12.836,.39,1.12);
 part('5H tactile crossbar',tile,-2.15,1.34,12.827,12.836,1.12,1.42);
}

export function fitHall45(model,tools){
 const exterior=model.getObjectByName('DMU_EXTERIOR');
 fitHall4Doors(model,tools);
 liftCorner(model,tools);
 rearGlazing(exterior,tools);
 plazaFront(exterior,tools);
 brickEntry(exterior,tools);
}
