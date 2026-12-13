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

// V31 1:46 front-on and P08 from the side. The fascia ends over the
// two piers. Keep the recessed lights fixed and centre the raised type
// separately so narrowing the overhang doesn't squeeze the lettering.
function entranceCanopy(exterior,angle){
 const frame=new Matrix4().makeRotationY(-angle).setPosition(-41.32,12.827,-94.51);
 const inverse=frame.clone().invert(),p=new Vector3();
 for(const id of ['132_144_144','108_108_96','84_96_96','96_96_96','228_228_216']){
  const o=exterior.getObjectByName('exterior_'+id+'@1');
  const local=inverse.clone().multiply(o.matrixWorld),world=local.clone().invert();
  const pos=o.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(local);
   if(p.x< -3.54||p.x>3.52||p.z<-.20||p.z>1.49||p.y<2.99||p.y>3.52)continue;
   if(id==='228_228_216'){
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
 entranceCanopy(exterior,angle);
 const material=exterior.getObjectByName('Hall 5 · observed red-brown brick faces')?.material;
 function part(name,color,x,X,y,Y,z,Z){
  const u=(x+X)/2,v=(z+Z)/2,dx=-41.32+(c-1)*u-s*v,dz=-94.51+s*u+(c-1)*v;
  return box(name,color,x+dx,X+dx,y,Y,z+dz,Z+dz,-angle);
 }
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
 brickEntry(exterior,tools);
}
