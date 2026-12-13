import {BufferGeometry,Matrix4,Mesh,MeshStandardMaterial,PlaneGeometry} from 'three';
import {room} from './survey-fit-v49.mjs';
import {glaze} from './glass-v59.mjs';
import {details} from './detail-kit-v58.mjs';

// Measured centres of the old 1.30 m openings, on the lobby wall face.
// The two cars in Hall 1 have different spacing on the upper landing.
export const centreStops=[
 {id:'h1-1',floor:'1h-1f',x:76.97,y:0.03,z:-31.4,yaw:-Math.PI/2,width:1.30,height:2.13,depth:2.1,glass:false},
 {id:'h1-4',floor:'1h-4f',x:70.37,y:13.5151,z:-31.3,yaw:-Math.PI/2,width:1.30,height:2.13,depth:2,glass:false},
 {id:'lib-1',floor:'lib-1f',x:29.93,y:0.03,z:-16.2,yaw:0,width:1.30,height:2.13,depth:2.1,glass:false,callSide:1},
 {id:'lib-4',floor:'lib-4f',x:23.43,y:13.03754,z:-18.283,yaw:0,width:1.30,height:2.13,depth:2.1,glass:false,callSide:1},
 {id:'h4-1',floor:'4h-1f',x:-56.5,y:12.75,z:-87.67,yaw:Math.PI/2,width:1.30,height:2.13,depth:1.72,glass:true,frame:false,callSide:0},
 {id:'h4-6',floor:'4h-6f',x:-56.6,y:30.45,z:-86.72,yaw:Math.PI/2,width:1.30,height:2.13,depth:1.64,glass:true,frame:false,callSide:0},
 {id:'h1-1b',floor:'1h-1f',x:76.97,y:0.03,z:-34.9,yaw:-Math.PI/2,width:1.30,height:2.13,depth:2.1,glass:false},
 {id:'h1-4b',floor:'1h-4f',x:70.37,y:13.5151,z:-34.5,yaw:-Math.PI/2,width:1.30,height:2.13,depth:2,glass:false},
];

// The floor exports had permanent, open cars. Keep the surrounding shaft
// and remove the old floor, threshold and front returns behind the new car.
const oldCars={
 '1h-1f':['18','35','36','37','41','44'],
 '1h-4f':['42_1','80_1','81_1','85_1','88_1'],
 'lib-1f':['96_6','114_4','115_5','116_5','120_5','123_5'],
 'lib-4f':['28_11','58_7','59_7','60_8','64_8','67_8'],
 '4h-1f':[null,'85_2','86_2','87_3','92_3','93_3'],
 '4h-6f':[null,'56_4','57_4']
};

export function fitCentreLifts(model){
 for(const {floor,x,y,z,yaw,id,glass} of centreStops){
  const {remove,box,cut,node}=room(model,floor,[x,y,z,-yaw*180/Math.PI]);
  const [wall,...old]=oldCars[floor];
  if(!id.endsWith('b'))remove(...old.map(k=>'geometry_'+k));
  if(!glass){
   box('geometry_'+wall,-.65,.65,-.12,0,2.17,floor==='1h-1f'?3.52:3.05);
   if(id==='lib-1'){
    // The V26 return and its tiled reveal overlap the left car wall.
    // Leave the display case and the outer corner of the jamb intact.
    const recess=[-.96,-.63,.001,2.26,-1.05,-.076];
    for(const k of ['geometry_96_6','geometry_98_7','Survey lib-1f 37','Survey lib-1f 38','Fittings lib-1f objects'])
     cut(k,recess);
    box('geometry_96_6',-.972,-.953,-.91,-.068,0,2.26);
    box('geometry_96_6',-.972,-.65,-.08,.007,0,2.26);
   }
   continue;
  }
  const lower=id==='h4-1';
  cut(lower?'geometry_54_3':'geometry_25_4',[-1.01,1.01,.84,.94,-1.80,-1.62]);
  if(lower){
   // The original car roof and the lobby ceiling were separate solids.
   remove('overhead_88');
   for(const k of ['geometry_54_3','geometry_55_3','overhead_50'])
    cut(k,[-1.25,1.1,2.28,3.32,-1.94,.018]);
   for(const k of ['geometry_54_3','geometry_55_3'])cut(k,[-.54,.58,3.1,3.2,.017,.10]);
   cut('geometry_56_3',[-1.01,1.01,.38,3.24,-2.06,-1.78]);
   const returns=model.getObjectByName('Exterior fittings · 4H lift front return');
   cut(returns,[-1.01,1.01,.37,2.34,-2.06,-1.99]);
   glaze(returns,.16);
   glaze(box(node('geometry_91_3').material,-1.01,1.01,-2.033,-2.018,.38,2.34),.16);
   cut('geometry_48_3',[-1.1,1.1,1.49,2.34,.001,.04]);
   lowerLanding(model);
  }else fitClubLanding(model);
 }
}

// V05 00:02–04. The call station and the blue number are both on the
// left wall. Keep the reveal fixed to the lobby as the glass car moves.
function lowerLanding(model){
 const {box,sign,finish}=details(model,'4h-1f',[-56.5,12.75,-87.67,-90]);
 const wall=0xe8e5da,metal=0x939693,edge=0x575c5c,navy=0x1b4072;
 box(wall,-1.24,-.677,.001,.048,0,3.185);
 box(wall,.677,1.41,.001,.048,0,3.185);
 box(wall,-.677,.677,-.01,.048,2.48,3.185);
 box(wall,-1.24,-1.156,-1.95,.001,0,3.18);
 box(wall,1.14,1.41,-1.86,.001,0,3.18);
 box(edge,-.51,.51,.601,.736,3.128,3.18);
 box(0xfffaeb,-.49,.49,.614,.723,3.122,3.128);
 for(const u of [-.663,.663]){
  box(metal,u-.014,u+.014,-.026,.057,0,2.48);
  box(edge,u-.005,u+.005,.057,.061,0,2.48);
 }
 box(metal,-.65,.65,-.022,.046,2.13,2.48);
 box(edge,-.677,.677,.046,.058,2.463,2.48);
 box(edge,-.185,.185,.046,.081,2.226,2.341);
 sign(0,2.284,.082,0,.354,.102,'▲  1',0xf2efe8,0x20212a);
 sign(-.882,1.84,.052,0,.22,.31,'1',navy);
 box(edge,-.943,-.821,.048,.063,.928,1.223);
 box(0xb2b6b3,-.938,-.826,.063,.071,.934,1.218);
 sign(-.882,1.165,.072,0,.061,.063,'♿',0xffffff,navy);
 sign(-.882,1.061,.072,0,.071,.077,'▲',0xeeeeeb,edge);
 box(edge,-.909,-.855,.071,.079,.96,1.001);
 box(metal,-.903,-.861,.079,.081,.966,.996);
 finish();
}

// P04, V04 00:45–47. The two measured landings are offset by 95 cm.
// Clear the swept volume through the old facade and retain the window
// returns and braces outside the car.
function glassShaft(model,cut){
 const car=[-58.49,-56.46,12.744,32.81,-88.76,-85.71];
 const upper=[-58.54,-55.1,30.44,32.81,-89.29,-85.71];
 for(const mesh of model.getObjectByName('DMU_EXTERIOR').children){
  if(mesh.isMesh&&/exterior_(168_180_168|108_108_108|192_192_180|180_192_180|216_204_180|96_120_108|108_132_144|132_168_156|192_192_156)@1/.test(mesh.name))
   cut(mesh,car,upper);
 }
 cut(model.getObjectByName('Exterior fittings · 4H lift corner cap'),[-58.47,-57.8,15.90,16.02,-88.81,-86.414]);
 for(const k of ['geometry_19_4','geometry_22_4','geometry_24_4','geometry_44_4'])
  cut(k,[-58.31,-56.58,30.43,30.51,-87.84,-85.69]);

 // Thin glass and bolted steel cross braces on the field-facing side.
 const {box,group,finish}=details(model,null);
 group.name='Hall 4 · panoramic shaft';
 const pane=new Mesh(new PlaneGeometry(3.60,14.45),new MeshStandardMaterial({roughness:.25}));
 pane.rotation.y=Math.PI/2;pane.position.set(-58.53,23.225,-87.48);
 group.add(glaze(pane,.083,0xb8d1d5));
 const frame=0x475456,trim=0x848f8e,dark=0x303c40;
 // Return of the masonry bay at the left jamb, beyond the glass.
 box(0xbfb59d,-58.65,-58.58,-86.44,-85.47,15.94,30.45);
 box(0x777c79,-58.58,-56.36,-85.66,-85.54,15.94,30.45);
 box(0x6a7070,-56.425,-56.36,-88.96,-85.59,29.37,30.45);
 for(const z of [-89.27,-85.69]){
  box(frame,-58.58,-58.47,z-.035,z+.035,15.95,30.46);
  box(trim,-58.475,-58.46,z-.02,z+.02,15.95,30.46);
  box(frame,-57.54,-57.42,z-.022,z+.022,15.95,30.45);
  box(trim,-57.5,-57.46,z-.057,z+.057,15.95,30.45);
 }
 for(let i=0;i<4;i++){
  const y=16.29+3.54*i,mid=y+1.77;
  box(0x608483,-58.58,-58.56,-86.442,-85.47,y-.28,y+.26);
  for(const h of [y,mid])box(frame,-58.56,-58.46,-89.285,-85.67,h-.025,h+.025);
  for(const angle of [Math.PI/4,-Math.PI/4])
   box(frame,-58.46,-58.43,-87.495,-87.445,mid-2.48,mid+2.48).rotateX(angle);
  box(trim,-58.43,-58.405,-87.556,-87.384,mid-.086,mid+.086);
  for(const z of [-87.518,-87.422])for(const h of [mid-.048,mid+.048])
   box(dark,-58.405,-58.393,z-.011,z+.011,h-.011,h+.011);
  // Intermediate landing doors viewed from the moving car.
  const z=-87.67+(i+1)*.19;
  box(0x6a7070,-56.425,-56.36,-88.96,-85.59,i?y-1.08:15.93,y+2.46);
  for(const side of [-1,1]){
   const u=z+side*.33;
   box(0xa6a7a0,-56.46,-56.425,u-.325,u+.325,y+.012,y+2.14);
   box(frame,-56.475,-56.425,u+side*.34-.014,u+side*.34+.014,y,y+2.19);
  }
  for(const h of [y,y+2.16])box(dark,-56.475,-56.425,z-.695,z+.695,h-.018,h+.018);
 }
 finish();
}

// V04, 00:44–46. The metal leaf is held open towards the stair rail.
// The exported closed leaf and waste bin blocked the only way into the hall.
const hingeX=-55.99,hingeZ=-83.61,swing=-108*Math.PI/180;
function fitClubLanding(model){
 const {part,cut,remove,node}=room(model,'4h-6f',[0,0,0]);
 glassShaft(model,cut);
 const door=new Matrix4().makeTranslation(hingeX,0,hingeZ)
  .multiply(new Matrix4().makeRotationY(swing))
  .multiply(new Matrix4().makeTranslation(55.978,0,83.52));
 part(['geometry_16_4','geometry_17_4'],door);
 cut('geometry_70_4',[-56.65,-56.3,30.46,31.34,-84.70,-83.95]);
 remove('geometry_71_4');
 part(['geometry_63_4','geometry_64_4'],new Matrix4().makeTranslation(.12,0,1.12));

 // At the other end of the timber bridge V04 00:21–23 shows just the
 // left half of the lettering swung open, towards the wire screen.
 const hall=new Matrix4().makeTranslation(-58.10,0,-76.60)
  .multiply(new Matrix4().makeRotationY(Math.PI/2))
  .multiply(new Matrix4().makeTranslation(58.137,0,76.52));
 part(['geometry_12_4','geometry_13_4','geometry_14_4','geometry_15_4'],hall);

 // Two overlapping slab edges projected out over the open stair.
 cut('geometry_24_4',[-55.10,-52.53,30.44,30.46,-86.53,-86.31]);
 for(const mesh of model.getObjectByName('DMU_EXTERIOR').children){
  if(mesh.isMesh&&mesh.name.includes('exterior_192_192_180@1'))
   cut(mesh,[-55.11,-51.4,28.10,30.59,-86.48,-86.36]);
 }
 // The 18 curved skylight bays share one glass batch with the windows.
 // Keep the clear panes and frost the roof without adding another texture.
 const glass=node('geometry_29_3'),roof=glass.clone(),g=glass.geometry;
 const index=Array.from(g.index.array);
 roof.geometry=new BufferGeometry();
 for(const [key,a] of Object.entries(g.attributes))roof.geometry.setAttribute(key,a);
 roof.geometry.setIndex(index.splice(396*3,108*3));
 g.setIndex(index);
 roof.name='Club stair skylight';
 glaze(roof,.72,0xb7d2dc).material.name='Frosted stair glass';
 glass.parent.add(roof);

 // The return guard, door tie and surface wiring are visible at 00:36–38.
 const {box,finish}=details(model,'4h-6f'),orange=0xc77853;
 box(orange,-55.152,-55.088,-86.57,-83.92,31.39,31.45);
 for(let i=0;i<7;i++){
  const z=-86.55+i*.43;
  box(orange,-55.139,-55.101,z-.019,z+.019,30.45,31.39);
 }
 box(0xd6d5c6,-55.72,-55.12,-84.51,-84.50,31.41,31.42);
 box(orange,-55.5,-55.1,-83.925,-83.92,30.45,33.47);
 box(orange,-55.33,-55.304,-83.955,-83.925,31.47,33.33);
 box(0xd8dcd7,-55.37,-55.26,-83.99,-83.92,31.41,31.57);
 finish();
}

// The baked mask included the closed leaves. Use the same clearance as
// a lift sill at the jambs, then flare out into the full approach width.
export function clubLanding(x,z,sample){
 if(z>=-77.73&&z<=-76.12&&x>=-58.3&&x<=-55.1){
  const d=Math.abs(z+76.52);
  if(d>.27)return x>=-57.94&&x<=-55.88?30.45:null;
  return x>=-57.94&&x<=-57.40+Math.max(0,d-.10)?30.45:null;
 }
 if(z>=-86.8&&z< -85.6&&x> -55.38&&x<=-55.1)return null;
 if(x< -58.53||x> -55.1||z< -85.6||z> -82.95)return sample(x,z);
 if(z> -83.25)return x>=-57.96&&x<=-55.47?30.45:null;
 if(z>=-83.79)return Math.abs(x+56.5)<=.365+Math.max(0,Math.abs(z+83.52)-.10)?30.45:null;
 const left=z< -84.73?-56.25:-56.98;
 const right=z< -84.84?-55.38:hingeX+(hingeZ-z)/Math.tan(swing)-.18;
 return x>=left&&x<=right?30.45:null;
}
