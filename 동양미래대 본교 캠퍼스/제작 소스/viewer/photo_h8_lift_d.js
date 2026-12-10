// Hall 8 / V11 00:06. Non-interactive fittings for the existing 1F car.
// V09's closed leaf is evidence of a stop, not a new permanent obstruction.
import {createPlanShapes} from './plan_geometry_shapes.js';
import {createPlanSigns} from './plan_geometry_signs.js';

export const h8LiftPhotoDName='photoReview/Hall8/1F/lift-D';

// The first-floor car opens north. The field landing currently opens south;
// the footage doesn't justify putting this pair on that other jamb.
export function addH8LiftPhotoD(T, level) {
 const p=level?.plan, cab=p?.lifts?.[0];
 if(p?.id!=='inside8f1'||!cab||cab.face!=='N'||!level.group||level.group.getObjectByName(h8LiftPhotoDName))return null;
 const [e,n,h]=p.origin, a=p.angle;
 if(![e,n,h,a,cab.x,cab.y,cab.w,cab.h,cab.opening].every(Number.isFinite))return null;
 const shoulder=(cab.w-cab.opening)/2;
 if(shoulder<.33)return null;
 const cx=cab.x+cab.w/2, doorV=cab.y+cab.h;
 // The packed first-floor return wall, not the schematic interior lining,
 // is the visible support at -.1725 m in the fitted doorway frame.
 const u=cx-cab.opening/2-shoulder*.66, jambV=doorV-.1755;
 const root=new T.Group();root.name=h8LiftPhotoDName;
 root.userData={floorId:p.id,reviewId:'H8-LIFT-D',nonInteractive:true,
    physicalDimensionsApproximate:true,reference:'V11 00:06.000'};
 root.position.set(e,h,-n);root.rotation.y=a;
 const palette={
   steel:['#777e7e',.30,.67], darkEdge:['#333a3c',.43,.44], darkGlass:['#222b31',.23,.34],
   blue:['#20477e',.76,.0], ivory:['#e3e0d6',.83,.0], rule:['#bdbab0',.83,.0],
   lines:['#656962',.92,.0], frame:['#7b807d',.45,.36], border:['#a6a59a',.8,.0],
 };
 const mats=new Map();
 function mat(key){
  if(!mats.has(key)){
   const [color,roughness,metalness]=palette[key];
   const m=new T.MeshStandardMaterial({color,roughness,metalness});m.name='H8 lift D / '+key;mats.set(key,m);
  }
  return mats.get(key);
 }
 function part(id, geom) {
  const o=new T.Group();o.name=id;o.userData={reviewId:id,nonInteractive:true};
  const b=createPlanShapes(T,o,mat,p.id);geom(b,o);b.finish();root.add(o);
 }
 part('H8-LIFT-D-screen-off',(b)=>{
  b.box('steel',u,jambV,0.065,.254,.005,2.04);
  b.box('steel',u,jambV-.009,1.714,.238,.013,.287);
  b.box('darkEdge',u,jambV-.017,1.725,.224,.008,.265);
  b.box('darkGlass',u,jambV-.022,1.733,.210,.002,.249);
 });
 part('H8-LIFT-D-directory',(b,g)=>{
  const w=.228, rear=jambV-.009, y=jambV-.026;
  const z=1.093, foot=.069, stripe=.050, row=.087;
  b.box('frame',u,rear,z,w+.009,.021,foot+stripe+4*row+.011);
  b.box('border',u,y,z+.005,w,.013,foot+stripe+4*row);
  b.box('blue',u,y-.008,z+.008,w-.009,.003,foot-.006);
  b.box('ivory',u,y-.008,z+foot,w-.009,.003,4*row);
  b.box('blue',u,y-.008,z+foot+4*row,w-.009,.003,stripe-.005);
  const ink=createPlanSigns(T,g), yInk=y-.012;
  ink('INFORMATION',u-.023,yInk,z+foot+4*row+.010,.142,.029,-90,null,'#edece4');
  for (const [j,label] of ['B1','1F','2F','3F'].entries()){
   const base=z+foot+j*row;
   if(j)b.box('rule',u,y-.011,base-.001,w-.013,.001,.002);
   ink(label,u-.080,yInk,base+.026,.035,.028,-90,null,'#323b3e');
   // Deliberately no copies of tiny ads, logos, or operating controls.
   const lines=j===1?3:j===2?2:1;
   for(let k=0;k<lines;k++){
    const len=j===0?.066:j===1?.127-k*.017:j===2?.117-k*.026:.075;
    b.box('lines',u-.046+len/2,y-.011,base+.040-.013*k,len,.001,.005);
   }
  }
  ink.finish();
 });
 level.group.attach(root);
 root.updateMatrixWorld(true);
 return root;
}
