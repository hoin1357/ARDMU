import {fitLawn} from './plaza-lawn-v63.mjs';
import {parkingStair} from './parking-v67.mjs';
import {details} from './detail-kit-v58.mjs';
import {CylinderGeometry,MeshStandardMaterial,SphereGeometry,TorusGeometry} from 'three';

// Parking entrances on the plaza (161800) and by the field (P30, V06).
// Only the flights visible from outdoors are known. End at a closed landing.
const steel=0x697477,stone=0xb5b2a8;
const plaza=12.92,library=13.03754;
const left=15.05,right=22.25,head=-32.22;

// Walk starts are cached before the exterior meshes are available.
export function libraryApproach(s,x,z){
 if(s.y>=12.6&&s.y<=13.35&&x>=left&&x<=right&&z>=head&&z<=-28.17)return library;
}

// V17 00:00–05, V24 00:22. The broad stair and the ramp meet on one
// stone landing. Split the surveyed level difference over the three edges.
function librarySteps(model,{box,cut,block,surface}){
 const floor=model.getObjectByName('DMU_FLOOR_lib-4f');
 for(const id of ['21_10','22_11'])
  cut(floor.getObjectByName('geometry_'+id),[13.80,13,-28.78,23.25,13.08,-27.73]);
 const run=.35,rise=(library-plaza)/3;
 const granite=0xb59a8d,joint=0x866f68,cream=0xc4aa9b,yellow=0xe2aa4d;
 box('Library landing',granite,13.84,right,12.86,library,head,-27.74);
 surface(13.84,right,head,-28.17,12.6,13.35,()=>library);
 for(let i=1;i<14;i++){
  const x=13.85+i*.60;
  box('Stone joint',joint,x-.004,x+.004,library,library+.002,head,-28.02);
 }
 for(let i=1;i<7;i++){
  const z=head+i*.60;
  box('Stone joint',joint,13.84,right,library,library+.002,z-.004,z+.004);
 }
 for(let i=0;i<3;i++){
  const z=head-i*run,y=library-i*rise;
  if(i){
   box('Library tread',granite,left,right,12.86,y,z,z+run);
   surface(left,right,z,z+run,12.6,13.35,()=>y);
  }
  box('Stone riser',joint,left,right,y-rise,y,z-.007,z);
  box('Tread strip',i===1?0x474449:yellow,left,right,y,y+.004,z+.023,z+.077);
  for(let x=left+1.2;x<right-.1;x+=1.2)
   box('Tread joint',joint,x-.005,x+.005,y,y+.002,z+.077,z+run);
 }
 // Capped cheeks, with the low wall ending before the ramp outlet.
 for(const [x,X,Z] of [[13.84,left,-29.65],[right,22.46,-28.04]]){
  box('Granite cheek',granite,x,X,12.89,13.42,-32.98,Z);
  box('Granite cap',cream,x-.023,X+.023,13.42,13.48,-33.01,Z);
  for(let z=-32.38;z<Z;z+=.6)
   box('Cap joint',joint,x-.026,X+.026,13.42,13.482,z-.005,z+.005);
  block(x,X,-32.98,Z,12.65,13.55);
 }
 // The transverse strip leads to the right-hand pair of doors.
 for(const [z,y] of [[head+.24,library],[head-2*run-.45,plaza]]){
  for(let i=0;i<24;i++){
   const x=left+i*.30;
   box('Warning tile',yellow,x+.003,x+.297,y,y+.007,z,z+.30);
   for(let u=x+.0375;u<x+.3;u+=.075)for(let v=z+.0375;v<z+.3;v+=.075)
    box('Tactile stud',0xc18f40,u-.013,u+.013,y+.007,y+.013,v-.013,v+.013);
  }
 }
 box('Library guidance',yellow,19.66,19.96,library,library+.007,head+.54,-28.46);
 box('Library guidance',yellow,19.66,20.74,library,library+.007,-28.46,-28.16);
 for(let i=0;i<4;i++){
  const x=19.69+i*.077;
  box('Guidance rib',0xcf953f,x,x+.023,library+.007,library+.012,head+.54,-28.46);
 }
 box('Landing drain',steel,13.84,right,library,library+.013,-29.82,-29.765);
 box('Drain slot',0x4b4a49,13.84,right,library+.013,library+.014,-29.802,-29.783);
}
function stair({box,cut,block,surface},ground,x,X,z,Z,h,n){
 const start=x+.66,run=.30,rise=.16,end=start+n*run,bottom=h-n*rise;
 cut(ground,[start,h-.6,z+.16,X-.16,h+.04,Z-.16]);
 box('Stair sill',stone,x,start,h-.28,h,z,Z);
 box('Lower landing',0x858681,end,X,bottom-.18,bottom,z,Z);
 box('Landing end',0xadaea8,X-.16,X,bottom,h,z,Z);
 for(let i=0;i<n;i++){
  const y=h-(i+1)*rise,a=start+i*run;
  box('Granite tread',0xbcbab2,a,a+run,y-.24,y,z+.16,Z-.16);
  box('Tread edge',i?0x8d8b83:0xcead54,a+run-.061,a+run-.012,y,y+.006,z+.16,Z-.16);
 }
 for(const w of [z+.08,Z-.08]){
  box('Stair side',0xbabbb2,x,X,bottom-.2,h+.12,w-.08,w+.08);
  block(x,X,w-.08,w+.08,bottom-.35,h+.44);
  for(const u of [x+.03,(x+X)/2,X-.05]){
   box('Canopy column',steel,u-.066,u+.066,h+.10,h+2.45,w-.066,w+.066);
   if(w<Z-.12)box('Roof beam',steel,u-.06,u+.06,h+2.34,h+2.43,z,Z);
  }
  for(let i=0;i<6;i++){
   const u=x+i*(X-x)/5;
   box('Rail upright',steel,u-.023,u+.023,h+.12,h+1.08,w-.023,w+.023);
  }
  for(const y of [.41,.74,1.06]){
   box('Stair guard',steel,x,X,h+y,h+y+.04,w-.022,w+.022);
   if(w<Z-.12)box('Landing guard',steel,X-.065,X-.025,h+y,h+y+.04,z,Z);
  }
 }
 block(X-.16,X,z,Z,bottom-.35,h+.45);
 // The same numbers drive the tread faces and the walking surface.
 surface(x,X,z,Z,bottom-.38,h+.4,u=>h-rise*Math.min(n,Math.max(0,Math.floor((u-start)/run)+1)));
}

// V10 00:37–51. The entry faces the library, with a trimmed bed on the
// side nearest the bridge. Leave the walkway between the two beds open.
function parkingFour(model,tools,ground){
 const x=-26.95,z=-29.85,h=12.986;
 tools.cut(ground,[x-6.21,8.7,z-1.51,x-1.18,13,z+1.51]);
 parkingStair(model,tools,x,h,z,Math.PI,false);
 const {box,part,sign,finish}=details(model,null,[x,h,z,180]);
 const dark=0x4c5257,trim=0x92989a;
 const glass=new MeshStandardMaterial({color:0x8ca5ad,roughness:.34,opacity:.53,transparent:true,depthWrite:false});
 tools.box('Parking 4 glass',glass,x-6.58,x+.24,h+2.793,h+2.83,z-1.88,z+1.88);
 for(const v of [-1.6,1.6]){
  for(const u of [.12,6.19]){
   box(dark,u-.078,u+.078,v-.078,v+.078,-.071,2.72);
   box(trim,u-.083,u-.078,v-.077,v+.076,.01,2.62);
  }
  box(dark,-.24,6.58,v-.082,v+.082,2.576,2.8);
 }
 for(const u of [-.24,6.49])box(trim,u,u+.09,-1.88,1.88,2.745,2.87);
 for(let i=0;i<=8;i++){
  const u=.054+i*.766;
  box(dark,u,u+.115,-1.84,1.84,2.63,2.8);
 }
 box(dark,.053,6.52,-.072,.072,2.50,2.628);
 box(dark,.018,.053,-1.69,1.69,2.47,2.72);
 sign(.012,2.594,0,-Math.PI/2,.78,.228,'4  주차장',0xf5f4ee,0x32393f);
 const bush=new SphereGeometry(1,9,6);
 for(const v of [-2.35,2.35]){
  box(0x89796b,.29,6.75,v-.62,v+.62,-.07,.037);
  box(0xaca699,.23,6.8,v-.655,v+.655,-.07,.019);
  for(let i=0;i<35;i++){
   const u=x-.55-.172*i,d=z-v+(i%2?.21:-.21)+.06*Math.sin(i*4.2);
   const b=tools.box('Plaza hedge',i%3?0x815a33:0x6c5d36,u-.4,u+.4,h-.057,h+.56,d-.4,d+.4);
   b.geometry=bush;b.scale.set(.427,.34+Math.sin(i*3.8)*.042,.438);
   b.rotation.y=i*2.34;
  }
  tools.block(x-6.81,x-.24,z-v-.66,z-v+.66,12.48,13.69);
 }
 box(0x333436,-.33,.09,-2.17,-1.75,-.065,-.03);
 for(const [a,b,color] of [[0,.31,0xe66933],[.31,.424,0xf9eee1],[.424,.514,0xe66933],[.514,.588,0xf9eee1],[.588,.706,0xe66933]])
  part(new CylinderGeometry(.18-b*.19,.18-a*.19,b-a,12),color,-.12,(a+b)/2-.03,-1.96);
 box(0x56564f,-.136,-.102,-1.975,-1.945,.67,1.04);
 sign(-.14,1.03,-1.96,-Math.PI/2,.38,.2,'주 의',0x9d3224,0xede6d3);
 tools.block(x-.09,x+.33,z+1.75,z+2.17,12.48,13.69);
 finish();
}

// P30, V06 00:00 and V22. There is a continuous painted route next to
// the glazed lift. The stair in the background belongs to the pitch.
function accessibleBay(model,tools){
 const {box,part,sign,finish}=details(model,null,[-63.85,12.632,-90.53]);
 const paint=0xf1e9d3,blue=0x426c97,red=0x9f493c;
 box(0x635d59,-.31,5.25,-.27,4.04,-.35,-.024);
 box(paint,0,4.94,0,3.92,-.027,0);
 box(blue,.075,4.85,1.08,3.84,0,.005);
 box(red,.075,4.85,.077,1.005,0,.005);
 box(paint,0,1.16,-5.1,.03,-.18,-.001);
 box(red,.075,1.085,-5.1,.16,-.001,.003);
 for(let j=0;j<6;j++)box(0xae5544,.08,1.08,-5.07+j*.83,-4.68+j*.83,.003,.006);
 for(let j=0;j<5;j++)box(paint,3.98,4.83,1.16+.522*j,1.211+.522*j,.005,.01);
 box(paint,3.93,4.007,1.08,3.84,.005,.01);
 part(new TorusGeometry(.426,.052,4,23,4.82).rotateZ(.21).rotateX(-Math.PI/2),paint,1.99,.014,2.24).scale.y=.18;
 part(new CylinderGeometry(.144,.144,.012,14),paint,2.037,.014,3.104);
 box(paint,1.986,2.095,2.167,2.92,.009,.021);
 box(paint,2.018,2.56,2.52,2.616,.009,.021);
 box(paint,1.997,2.591,2.166,2.267,.009,.021);
 box(paint,2.615,2.717,1.804,2.254,.009,.021).rotation.y=-.436;
 box(paint,2.703,2.908,1.805,1.898,.009,.021);
 box(steel,1.08,1.129,3.79,3.836,0,1.68);
 box(blue,.824,1.387,3.765,3.84,1.13,1.77);
 sign(1.205,1.553,3.761,Math.PI,.279,.328,'P',paint,0x285c96);
 part(new TorusGeometry(.066,.009,4,16,4.9).rotateZ(1.82),paint,1.008,1.50,3.748);
 part(new SphereGeometry(.023,8,5),paint,1.006,1.643,3.746);
 box(paint,.998,1.013,3.739,3.75,1.506,1.611);
 box(paint,.911,1.011,3.738,3.749,1.503,1.518);
 box(paint,.89,.906,3.739,3.75,1.45,1.516).rotation.z=-.46;
 sign(1.105,1.258,3.761,Math.PI,.51,.13,'장애인전용주차구역',paint,0x285c96);
 for(const u of [5.4,6.77,8.14])box(steel,u,u+.048,.623,.67,-.04,1.01);
 for(const y of [.28,.62,.956])box(0xb8b9b4,5.4,8.188,.62,.673,y,y+.056);
 tools.block(-58.45,-55.66,-89.91,-89.86,12.19,13.86);
 tools.surface(-64.16,-58.6,-90.8,-86.49,12.12,13.06,()=>12.636);
 tools.surface(-63.85,-62.69,-95.63,-90.53,12.12,13.06,()=>12.637);
 finish();
}

// V10 00:15 and 00:38. Shallow rubber sections on both level approaches.
function bridgeThresholds(model,tools){
 const {box,finish}=details(model,null);
 for(const [x,z,y,dir] of [[-59.19,-23.64,12.367,1],[-44.92,-24.4,12.922,-1]]){
  for(let i=0;i<5;i++){
   const v=z+(i-2)*.456,color=i%2?0xc39b4e:0x363639;
   box(color,x-.122,x+.122,v-.225,v+.225,y-.006,y+.04);
   for(const s of [-1,1]){
    const u=x+s*.198,w=v+s*.042;
    box(color,u-.079,u+.079,v-.225,v+.225,y-.001,y+.023).rotation.z=-s*.217;
    box(0xf1eee0,x-.064,x+.064,w-.021,w+.021,y+.04,y+.044).rotation.y=dir*s*.724;
    for(const d of [-1,1]){
     const b=x+d*.088,k=v+s*.165;
     box(0x242526,b-.012,b+.012,k-.012,k+.012,y+.04,y+.042);
    }
   }
  }
  tools.surface(x-.277,x+.277,z-1.14,z+1.14,y-.34,y+.35,
   u=>y+Math.min(.04,(.277-Math.abs(u-x))*.258));
 }
 finish();
}

export function fitPlaza(model,tools){
 const {box,cut,block,surface}=tools;
 const shell=model.getObjectByName('DMU_EXTERIOR');
 const part=id=>shell.getObjectByName('exterior_'+id+'@1');
 fitLawn(part,tools);
 // Retain the 3 parking roof, remove the two thin posts within the new stairs.
 cut(part('120_132_132'),[-26.18,12.93,-63.12,-25.99,15.34,-60.40]);
 stair(tools,part('156_156_156'),-34.02,-26.17,-63.43,-59.66,12.924,18);
 // The old tilted frame was mostly embedded in Hall 4's end wall.
 const apron=part('168_168_156');
 const old=[-64.47,12.65,-88.5,-58.48,15.45,-82.58];
 cut(apron,old,[-63.23,12.42,-88.37,-63.09,12.66,-88.21],[-63.83,12.42,-85.94,-63.65,12.66,-85.79]);
 cut(part('168_180_180'),old);
 cut(part('84_108_144'),[-68,12.46,-93.48,-63,12.66,-88.3]);
 accessibleBay(model,tools);
 parkingFour(model,tools,part('156_144_120'));
 bridgeThresholds(model,tools);

 // V24, 17.35 s. A metal grate spans the void between the west wall and deck.
 box('Library grate support',0x575f5f,-5.97,-.47,12.71,12.92,-30,-18.8);
 for(let i=0;i<48;i++){
  const u=-5.92+i*.114;
  box('Library grate',0x89928f,u,u+.045,12.92,12.948,-29.94,-18.8);
 }
 for(let i=0;i<12;i++){
  const w=-29.95+i;
  box('Grate crosspiece',steel,-5.97,-.47,12.92,12.955,w,w+.045);
 }
 box('Deck return',0x919697,-5.97,-5.78,12.88,14.68,-29.48,-18.79);
 box('Grate end wall',0xaa9e93,-5.97,-.47,12.68,14.05,-19.02,-18.79);
 box('Grate rail',steel,-5.97,-.47,14.05,14.1,-19.02,-18.79);
 box('Planter kerb',0x9b8579,-5.96,-.52,12.89,13.21,-30.51,-29.51);
 for(let i=0;i<12;i++){
  const u=-5.95+i*.45;
  box('Plaza hedge',i%2?0x646e39:0x606a35,u,u+.45,13.21,13.77+(i%3)*.025,-30.46,-29.55);
 }
 block(-5.97,-.5,-30.51,-18.79,12.1,14.75);

 // V24, 21.7 s. The ramp rises to the existing raised sill at the plaza doors.
 librarySteps(model,tools);
 const a=9.28,b=13.84,delta=library-plaza;
 const slope=(name,color,y,t,z,Z)=>{
  const p=box(name,color,a,b,y,y+t,z,Z);
  p.rotation.z=Math.atan2(delta,b-a);
 };
 slope('Library access ramp',0xbab4aa,12.875,.104,-29.51,-28.05);
 surface(a,b,-29.51,-28.05,12.6,13.35,u=>plaza+delta*(u-a)/(b-a));
 for(const w of [-29.58,-28.0]){
  slope('Ramp edge',0xaf978b,12.9,.24,w-.072,w+.072);
  for(const y of [13.60,13.87])slope('Ramp handrail',0x98a3a3,y,.044,w-.024,w+.024);
  for(let j=0;j<=4;j++){
   const u=a+(b-a)*j/4;
   box('Ramp stanchion',steel,u-.025,u+.025,13.05,13.84+delta*j/4,w-.025,w+.025);
  }
  block(a,b,w-.07,w+.07,12.6,13.48);
 }
 // Leave space to turn from the plaza onto the ramp at the hedge end.
 box('Library border',0xa88d80,.28,7.37,12.90,13.32,-30.03,-28.07);
 box('Library hedge',0x5e6d38,.42,7.23,13.32,13.89,-29.89,-28.21);
 block(.28,7.37,-30.03,-28.07,12.54,13.63);
}
