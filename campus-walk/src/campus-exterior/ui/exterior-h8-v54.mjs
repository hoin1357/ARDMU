import {CanvasTexture,CircleGeometry,CylinderGeometry,DodecahedronGeometry,Matrix4,Mesh,MeshStandardMaterial,RepeatWrapping,SRGBColorSpace} from 'three';
import {h8StairLocal,h8StairWorld} from './hall8-exterior-stairs-v41.mjs';
import {room} from './survey-fit-v49.mjs';
import {details} from './detail-kit-v58.mjs';

// The shopfront and the outside stair share a 13° grid. Here z grows
// towards the street. Dimensions are fitted to the existing tread edges.
export function fitHall8(model,{box,cut,group,block,surface}){
 const yaw=-13*Math.PI/180;
 function part(label,color,x,X,y,Y,z,Z){
  const [a,b]=h8StairWorld((x+X)/2,-(z+Z)/2);
  return box('H8 '+label,color,a-(X-x)/2,a+(X-x)/2,y,Y,b-(Z-z)/2,b+(Z-z)/2,yaw);
 }
 // P64–65: the outer guard continues straight along the edge of the
 // second landing. Cut just the old inset return, in the stair's frame.
 const [x0,z0]=h8StairWorld(0,0);
 const local=new Matrix4().makeRotationY(-yaw).multiply(new Matrix4().makeTranslation(-x0,0,-z0));
 const shell=model.getObjectByName('DMU_EXTERIOR');
 function crop(o,...bounds){
  if(!o)return;
  const mesh={geometry:o.geometry,matrixWorld:local.clone().multiply(o.matrixWorld)};
  if(cut(mesh,...bounds))o.geometry=mesh.geometry;
 }
 for(const id of ['156_168_180','132_132_120'])
  crop(shell.getObjectByName('exterior_'+id+'@1'),[-3.255,3.395,-1.45,-1.015,4.44,.042]);
 // V12 72–78 s. The old road sheet cut through the first riser while
 // its return at the driveway left a triangular hole. Trim only the
 // approach, preserving every step and the wall along the outside edge.
 for(const id of ['168_168_156','156_156_144'])
  crop(shell.getObjectByName('exterior_'+id+'@1'),[-17.55,-.91,-1.675,-10.087,-.25,4.405]);
 stairFoot(part,surface);
 // Replace the misplaced isolated post with the pier beside the flight.
 // Face the two existing signs towards the door approach as in P65.
 shell.getObjectByName('v41 indoor visibility · exterior_132_132_120@1 · inside8f2')?.removeFromParent();
 const porch=room(model,'inside8f2',[x0,0,z0,13]);
 porch.part(['geometry_9_7','geometry_10_7','geometry_11_6','geometry_21_6','geometry_22_7'],
  new Matrix4().makeTranslation(1.35,0,-.46).multiply(new Matrix4().makeRotationY(-Math.PI/3)).multiply(new Matrix4().makeTranslation(-1.965,0,.14)));
 // The square vestibule overlay used to project over the last two treads.
 crop(porch.node('geometry_8_7'),[-1.91,3.33,1.85,-1.076,3.41,2.33],[1.65,3.33,1.85,1.91,3.41,2.33]);
 const tile=0xbeb5a7,cement=0xb9b8ab,rail=0x94a2aa;
 part('second landing',tile,-3.34,1.65,3.37,3.405,-1.45,1.85);
 part('second landing',tile,-1.075,1.65,3.37,3.405,1.85,3.65);
 part('third landing',tile,-3.34,1.65,7.85,7.885,-1.45,3.65);
 for(const y of [3.51,4.37]){
  part('outer rail',rail,-3.32,-3.27,y-.025,y+.025,-.04,1.87);
  part('rail return',rail,-3.3,-2.65,y-.025,y+.025,1.835,1.885);
 }
 for(let i=1;i<=16;i++){
  const z=-.04+1.90*i/16,r=i%8?.013:.032;
  part('outer picket',rail,-3.295-r,-3.295+r,3.40,4.38,z-r,z+r);
 }
 for(let i=1;i<=6;i++){
  const x=-3.295+.645*i/6;
  part('return picket',rail,x-.015,x+.015,3.4,4.38,1.845,1.875);
 }
 // P63 and V12 40–46 s. The stair side is a solid continuation of
 // the third-floor facade, with a single return at the half landing.
 // Retire the sloping screen and rail embedded in its bottom edge.
 const concreteWall=shell.getObjectByName('exterior_132_132_120@1');
 crop(concreteWall,[1.63,5.42,-.11,7.83,10.37,.041],[7.64,5.44,-.11,7.83,8.16,1.912]);
 crop(shell.getObjectByName('exterior_156_168_180@1'),[5.9,5.62,-.012,7.68,6.67,.089]);
 part('stair side',cement,1.646,7.817,-.75,12.15,-1.46,.076);
 part('landing return',cement,7.632,7.817,-.75,10.19,.076,1.906);
 // P64, V12 52–54 s. The floor under the flight extends behind the
 // sign pier, with the sloping soffit visible through the railing.
 part('understair slab',tile,1.65,7.66,3.225,3.405,-1.45,1.85);
 part('stair pier',cement,1.37,1.665,3.40,7.85,.074,1.85);
 part('outer pier',cement,-1.74,-1.43,3.40,7.73,.49,.80);
 part('pier fixture',0xd8d9cf,1.245,1.38,5.15,5.38,.64,1.53);
 part('handrail',rail,1.265,1.315,4.25,4.30,.49,1.89);
 for(const z of [.49,1.85])part('handrail return',rail,1.265,1.405,4.25,4.30,z,z+.04);
 // P61 and P68. Extend the existing high canopy to the edge of the
 // third-floor balcony. Put its steel posts on the two railing lines.
 const steel=0x7f8991;
 part('porch canopy',0xa8a8a8,-3.77,-.26,16.02,16.676,.254,3.72);
 part('porch canopy',0xa8a8a8,-.26,1.81,16.016,16.678,1.495,3.72);
 for(const [x,z] of [[-3.09,.65],[1.54,1.848]]){
  for(const w of [z-.13,z+.11])part('canopy flange',steel,x-.114,x+.114,7.86,16.025,w,w+.02);
  part('canopy post',steel,x-.012,x+.012,7.86,16.025,z-.11,z+.11);
 }
 const [cx,cz]=h8StairWorld(6.08,-1.856);
 const post=new Mesh(new CylinderGeometry(.105,.105,9.93-5.63,16),new MeshStandardMaterial({color:steel}));
 post.name='H8 turn column';post.position.set(cx,7.78,cz);group.add(post);
 // Form ties on the exposed concrete and the landing joints are the
 // repeating scale references in P63 and V12 41–43 s.
 const fittings=details(model,null,[x0,0,z0,13]);
 fittings.group.name='H8 west landings';
 const mark=new CircleGeometry(.016,8);
 function tie(x,y,z,side=false){
  const face=fittings.part(mark.clone(),0x77796f,x,y,z);
  if(side)face.rotation.y=-Math.PI/2;
 }
 for(let y=3.71;y<10.29;y+=.48){
  for(let x=1.93;x<7.63;x+=.60)tie(x,y,.078);
  for(let z=.29;z<1.86;z+=.60)tie(7.63,y,z,true);
  if(y>7.87)for(let z=-1.12;z<.05;z+=.60)tie(1.644,y,z,true);
 }
 for(const [x,X,y,z,Z] of [[-3.33,1.65,3.405,-1.44,1.85],[-1.07,1.65,3.405,1.85,3.65],
  [-3.33,1.65,7.885,-1.44,3.65],[5.96,7.63,5.636,.08,3.64]]){
  for(let a=x+.82;a<X-.10;a+=.82)part('tile joint',0x9d978d,a,a+.009,y,y+.002,z,Z);
  for(let b=z+.61;b<Z-.10;b+=.61)part('tile joint',0x9d978d,x,X,y,y+.002,b,b+.009);
 }
 // V12 47–53 s. Screened equipment opposite the sign pier.
 // The old wall is present in both the masonry and concrete batches.
 for(const id of ['108_108_96','132_132_120'])
  crop(shell.getObjectByName('exterior_'+id+'@1'),[1.63,3.22,4.32,8.25,7.32,4.67]);
 fieldElevation(fittings.box,tie);
 liftApron(fittings,surface);
 streetPorch(fittings,shell,crop);
 condenserBay(part,fittings);
 landingSigns(model,fittings,part);
 fittings.finish();
 // V12 00:46. Link the two existing end posts across the landing.
 for(const y of [5.77,6.61])part('turn guard',rail,5.936,7.63,y-.021,y+.021,3.604,3.646);
 for(let i=1;i<14;i++){
  const x=5.944+i*.12;
  part('turn picket',rail,x-.012,x+.012,5.76,6.62,3.613,3.637);
 }
 part('turn grip',rail,5.94,7.62,6.406,6.441,3.552,3.587);
 for(const x of [6.06,7.504])part('grip bracket',rail,x-.015,x+.015,6.396,6.42,3.56,3.639);
 for(const x of [1.63,3.05,4.47,5.89])part('screen post',0x393633,x-.04,x+.04,3.22,5.14,3.76,3.84);
 for(let i=0;i<12;i++){
  const y=3.245+i*.153;
  part('equipment screen',0x745443,1.63,5.89,y,y+.125,3.78,3.82);
  part('screen end',0x745443,1.615,1.666,y,y+.125,3.82,4.23);
 }
 for(const x of [3.73,4.51]){
  part('notice frame',0x353637,x-.019,x+.019,3.405,5.25,.245,.288);
  part('notice foot',0x353637,x-.02,x+.02,3.405,3.438,.139,.478);
 }
 part('notice frame',0x353637,3.73,4.51,5.229,5.254,.245,.288);
 part('notice panel',0xd0cbc1,3.746,4.494,3.72,5.23,.248,.277);
 part('notice heading',0x933d35,3.78,4.46,4.11,4.26,.277,.281);
 part('notice foot',0x33496b,3.78,4.46,3.75,4.08,.277,.281);
 // P67, P68: close the slot between the plinth and the exposed stringer.
 part('landing support',0x848478,-3.339,-1.07,-.76,3.23,.02,1.849);
 part('slab edge',0x99998b,-3.34,-1.07,3.23,3.38,.024,1.846);
 // The underside of the exported stair is a sloped sheet. Close its
 // street-facing flank below each of the 24 original risers.
 for(let i=0;i<24;i++){
  // Keep the infill 2 cm behind the exposed stone risers.
  const x=-10.07+.31*i;
  part('stringer base',0x848478,x,x+.31,-.93,-.616+.159*i,1.838,3.64);
 }
 part('landing return',0x848478,-2.63,-1.07,-.93,3.03,1.838,3.64);
 const stone=0x737361,earth=0x635343;
 part('long planter',stone,-9.72,-3.33,-.75,-.48,.71,1.82);
 part('planter return',stone,-5.05,-3.33,-.75,-.39,-3.69,.71);
 part('planting bed',earth,-9.62,-3.35,-.5,-.445,-.66,1.75);
 part('planting bed',earth,-4.95,-3.35,-.41,-.355,-3.58,-.65);
 // The stair sampler already rejects points off either edge. The return
 // planted bed beside the tactile path is on the ordinary outdoor surface.
 for(const z of [-3.1,-2,-.9,.2]){
  const [a,b]=h8StairWorld(-4.19,-z);
  block(a-.82,a+.82,b-.57,b+.57,-1.1,-.1);
 }
 const crown=new DodecahedronGeometry(),leaves=new MeshStandardMaterial({color:0x51683b,flatShading:true});
 function shrub(x,y,z,w,h,d){
  const [a,b]=h8StairWorld(x,-z),o=new Mesh(crown,leaves);
  o.name='H8 west planting';o.position.set(a,y,b);o.rotation.y=yaw;o.scale.set(w,h,d);group.add(o);
 }
 for(let k=0;k<6;k++)shrub(-9.06+.91*k,-.31,1.03,.66,.38+.07*(k%3),.69);
 for(let k=0;k<4;k++)shrub(-8.8+1.18*k,-.33,-.03,.76,.37+.09*(k%2),.58);
 part('trunk',0x635443,-4.32,-4.17,-.39,.63,-2.23,-2.08);
 shrub(-4.25,.78,-2.16,.75,.56,1.08);
 shrub(-4.12,-.23,-.45,.69,.54,.81);
 // R26–27: open arcade under a continuous beam. Reuse the set-back
 // glazing and piers. Stop at the existing 1F door surround on the right.
 const trim=0x465356,metal=0x8a9494,concrete=0xccc9bc;
 part('portico soffit',0x797c75,-23.45,-2.43,2.65,3.1,-5.92,-4.61);
 part('portico beam',concrete,-23.46,-2.42,2.62,3.61,-4.76,-4.696);
 for(const x of [-18.19,-11.93,-4.44])
  part('pier return',concrete,x-.234,x+.234,-.748,2.65,-4.99,-4.692);
 for(const [x,X] of [[-18.44,-18.055],[-12.18,-11.66]])
  part('shop reveal',trim,x,X,-.746,2.65,-5.94,-5.74);
 for(const [x,X,n] of [[-23.45,-18.44,6],[-18.055,-12.18,6],[-11.66,-8.55,4]]){
  part('threshold',trim,x,X,-.719,-.61,-5.93,-5.81);
  part('transom',trim,x,X,1.61,1.675,-5.93,-5.805);
  for(let i=1;i<n;i+=2){
   const p=x+(X-x)*i/n;
   part('shop mullion',metal,p-.027,p+.027,-.715,2.65,-5.93,-5.82);
  }
 }
 // The two upper window bands already have 18 bays and fins. Their
 // horizontal rails were almost flush with the panes in the export.
 for(const y of [5.266,9.306])part('sash rail',trim,-23.62,-1.84,y-.023,y+.023,-4.713,-4.616);
 const trunk=new CylinderGeometry(.057,.132,1,9),branch=new CylinderGeometry(.018,.065,1,7);
 for(const [x,y] of [[-22,15.1],[-17.8,15.5],[-13.45,14.95],[-9.25,15.3]]){
  const stem=part('field tree',0x635443,x-.1,x+.1,12.11,y,-5.71,-5.51);
  stem.geometry=trunk;stem.scale.y=y-12.11;
  for(let k=0;k<6;k++){
   const arm=part('field tree',0x635443,x-.05,x+.05,y-.97,y-.07,-5.66,-5.56);
   arm.geometry=branch;arm.scale.y=1.33;
   arm.rotateY(k*2.4+x).rotateZ(.8);
   arm.translateY(.51);
  }
  shrub(x,y+.22,-5.61,2.05,1.12,1.63);
  const [a,b]=h8StairWorld(x,5.61);
  block(a-.1,a+.1,b-.1,b+.1,12,13);
 }
}

// P58, P61 and V12 00:03–00:23. The roof of the third-floor landing
// stops short of the lift. The adjacent terrain was only a thin diagonal
// sheet. Join the three edges without capping any of the stair flights.
function liftApron({box,tileGrid,part},surface){
 const zinc=0x9da8ae,iron=0x535e62,stone=0xb6afa2;
 const rear=-3.36,front=12.94,edge=.06,level=12.359;
 box(stone,rear,front,-4.635,edge,12.215,level);
 box(0xaca89d,rear,1.61,-8.56,-4.635,12.06,12.408);
 tileGrid(rear,front,-4.63,edge,level+.002,.84,.6,0x928d83,.006);
 tileGrid(rear,1.61,-8.56,-4.635,12.41,.84,.6,0x908d85,.006);
 // The guard turns into the existing post at the top of the last run.
 // Leave the original stair/portal samplers in charge at each end.
 const end=11.348;
 box(iron,rear,end,edge-.124,edge+.01,level,level+.092);
 for(const y of [level+.19,level+1.047])box(zinc,rear,end,edge-.085,edge-.03,y,y+.045);
 for(let i=0;i<=108;i++){
  const x=rear+(end-rear)*i/108,r=i%9?.012:.028;
  box(zinc,x-r,x+r,edge-.058-r,edge-.058+r,level+.09,level+1.054);
  if(i%9===0)box(iron,x-.058,x+.058,edge-.114,edge-.002,level+.09,level+.112);
 }
 // Stop the low rail at the existing field fence behind the shaft.
 for(let j=0;j<=4;j++){
  const z=-4.75+j*1.19;
  box(zinc,rear-.023,rear+.023,z-.023,z+.023,level,level+1.07);
 }
 for(const y of [.24,.53,.82,1.054])box(zinc,rear-.023,rear+.023,-4.78,.02,level+y,level+y+.039);
 // Panel lines and lower flashing on the rear lift enclosure. The return
 // is skewed by 1.7 degrees relative to the stair, following the glass.
 const skin=0x596568;
 for(const y of [12.47,13.68,14.91,15.96]){
  box(skin,1.492,6.835,-4.207,-4.152,y,y+.022).rotation.y=.0299;
  box(skin,1.51,1.555,-7.44,-4.106,y,y+.022).rotation.y=.0299;
 }
 for(const x of [1.59,2.89,4.19,5.49,6.79]){
  const z=-4.106-(x-1.59)*.0299;
  box(skin,x-.012,x+.012,z-.034,z,12.439,16.012);
 }
 for(const z of [-4.125,-5.227,-6.329,-7.43]){
  const x=1.59+(z+4.115)*.03;
  box(skin,x-.023,x+.015,z-.012,z+.012,12.408,16.012);
 }
 box(iron,6.815,12.868,-4.355,-4.166,level,12.556).rotation.y=.0299;
 // The two conifer crowns stop above the paving beside the pitch.
 for(const [x,z] of [[5.35,-9.92],[10.66,-10.06]]){
  part(new CylinderGeometry(.065,.093,.71,8),0x584533,x,12.702,z);
  part(new CylinderGeometry(.374,.392,.058,14),0x564c3c,x,12.405,z);
  part(new CylinderGeometry(.409,.421,.044,14),0x797870,x,12.398,z);
 }
 // Dark, panelled underside with recessed lights over the lift flank.
 box(0x56595a,-.38,12.777,-4.4,1.255,15.968,16.009);
 for(let i=0;i<9;i++){
  const x=-.38+i*1.462;
  box(0x343a3c,x,x+.01,-4.4,1.255,15.963,15.969);
  if(i%2)part(new CylinderGeometry(.072,.072,.012,10),0xfff5d5,x+.73,15.961,-2.95);
 }
 for(const z of [-2.84,-1.41,.02])box(0x343a3c,-.38,12.777,z,z+.012,15.963,15.969);
 surface(-104,-84,-41,-26,11.81,12.86,(a,b)=>{
  const [x,v]=h8StairLocal(a,b),z=-v;
  if(x<rear-.22||x>front||z< -8.56||z>1.43)return;
  if(x<end+.23&&z>-.24)return null;
  if(z>-.25||x>12.61)return;
  if(z< -4.635){
   if(x>1.3)return;
   return 12.408;
  }
  if(x<rear+.23||x>1.3&&z< -3.89-.03*(x-1.59))return null;
  return level;
 });
}

// P67 and V12 01:16–01:23. The pedestrian strip passes a dark granite
// recess before the glass door. The old two rails floated across the shop
// windows, with disconnected ends in the middle of the entrance apron.
function streetPorch({box,part,tileGrid},shell,crop){
 for(const id of ['144_144_144','156_156_156','168_168_156'])
  crop(shell.getObjectByName('exterior_'+id+'@1'),[-9.79,-.798,-4.67,-4.72,.249,-3.64]);
 const tile=0x797977,sill=0xada99c,seam=0x60605e,trim=0x555c5c,ochre=0xd1a249;
 box(tile,-11.76,-4.23,-5.915,-3.34,-.81,-.734);
 box(tile,-8.56,-4.96,-7.22,-5.915,-.81,-.734);
 tileGrid(-11.76,-4.23,-5.915,-3.34,-.732,.61,.61,seam,.005);
 tileGrid(-8.56,-4.96,-7.22,-5.915,-.732,.61,.61,seam,.005);
 box(sill,-11.76,-4.23,-3.34,-3.19,-.79,-.737);
 box(ochre,-6.897,-6.613,-6.595,-2.99,-.738,-.718);
 for(let i=0;i<4;i++)box(0xe2b358,-6.862+i*.063,-6.843+i*.063,-6.595,-3.09,-.719,-.712);
 box(ochre,-7.608,-5.908,-6.872,-6.589,-.734,-.716);
 box(ochre,-5.66,-5.12,-6.872,-6.589,-.734,-.716);
 // The glazing is set back from the concrete beam. Continue the dark
 // ceiling and stainless reveals to the original door, clear of its sweep.
 box(0x4d5052,-11.693,-4.465,-5.916,-4.76,2.545,2.654);
 box(0x4d5052,-8.54,-4.987,-7.16,-5.91,2.324,2.393);
 for(const x of [-8.497,-5.015]){
  box(trim,x-.046,x+.046,-7.152,-5.889,-.748,2.369);
  box(0x8a9193,x-.051,x+.051,-5.911,-5.866,-.745,2.37);
 }
 for(const x of [-11.21,-10.09,-8.97,-7.85,-6.73,-5.61]){
  box(0x343a3c,x,x+.012,-5.915,-4.76,2.535,2.547);
  part(new CylinderGeometry(.061,.061,.016,12),0xfff6d8,x+.28,2.534,-5.342);
 }
 for(const x of [-7.99,-6.772,-5.554])
  part(new CylinderGeometry(.065,.065,.016,12),0xfff6d8,x,2.316,-6.633);
 // Linear drain along the kerb, split at the tactile crossing.
 for(const [x,X] of [[-11.78,-6.936],[-6.576,-4.28]]){
  box(0x333837,x,X,-3.179,-3.107,-.76,-.739);
  for(const z of [-3.177,-3.148,-3.119])box(0x737772,x,X,z,z+.01,-.739,-.735);
 }
}

// P61, P67–68. Folded aluminium fins project beyond the dark gaskets.
// The service wing and entrance roof are skewed relative to the stair.
function fieldElevation(box,tie){
 const shadow=0x50595c,zinc=0xb4b9b8,edge=0x848e91;
 for(const [y,Y] of [[3.65,6.69],[7.89,10.55]]){
  box(shadow,-23.66,-1.81,-4.79,-4.55,Y-.065,Y+.01);
  box(edge,-23.66,-1.81,-4.76,-4.48,y-.066,y+.014);
  box(zinc,-23.66,-1.81,-4.51,-4.465,y-.079,y-.043);
  for(let i=0;i<=18;i++){
   const x=-23.625+i*1.2105,z=-4.529-i*.0018;
   box(0x626d72,x-.047,x+.047,z-.195,z+.064,y+.015,Y-.03);
   box(zinc,x-.034,x+.034,z+.058,z+.082,y+.02,Y-.036);
  }
 }
 for(const y of [2.88,3.37,6.97,7.51]){
  for(let x=-23.05;x<-3.4;x+=1.21)tie(x,y,y<3.4?-4.69:-4.675);
 }
 box(shadow,-23.45,-2.45,-4.96,-4.71,2.604,2.656);
 for(const x of [-18.19,-11.93,-4.44])
  box(0x91928b,x-.25,x+.25,-5.02,-4.67,-.735,-.572);
 // Continuous drip and flashed parapet across the change of grid.
 function run(x,z,X,Z,y,Y,depth,color){
  const mid=(x+X)/2,r=Math.hypot(X-x,Z-z)/2;
  box(color,mid-r,mid+r,(z+Z-depth)/2,(z+Z+depth)/2,y,Y).rotation.y=Math.atan2(z-Z,X-x);
 }
 for(const [y,Y] of [[2.972,3.884],[6.924,7.956],[10.572,11.204]]){
  run(-41.18,-4.22,-24.03,-4.59,y-.035,y+.004,.095,shadow);
  run(-41.18,-4.25,-24.03,-4.62,Y-.04,Y+.025,.21,zinc);
 }
 run(-41.18,-4.5,-24.03,-4.87,12.135,12.207,.31,edge);
 box(edge,-24.03,-2.57,-5.02,-4.61,12.14,12.207);
 // P58 and P68. Panelled soffit, narrow drip reveal and folded coping
 // around the high stair canopy and adjoining field-side entrance.
 for(const [x,z,X,Z] of [[-3.77,-4.85,-3.77,3.72],[-3.77,3.72,1.81,3.72],
  [1.81,3.72,1.81,1.54],[1.81,1.54,16.79,1.275],[16.79,1.275,16.47,-9.44],
  [16.47,-9.44,-.59,-9.146],[-.59,-9.146,-.47,-4.855],[-.47,-4.855,-3.77,-4.855]]){
  run(x,z,X,Z,16.001,16.063,.075,shadow);
  run(x,z,X,Z,16.63,16.72,.132,edge);
  const count=Math.round(Math.hypot(X-x,Z-z)/1.42);
  for(let i=1;i<count;i++){
   const a=x+(X-x)*i/count,b=z+(Z-z)*i/count;
   box(0x757e82,a-.012,a+.012,b-.012,b+.012,16.063,16.631);
  }
 }
 box(0x686e73,-3.75,-.29,-4.84,3.7,15.989,16.023);
 box(0x686e73,-.29,1.79,1.52,3.7,15.989,16.023);
 for(let i=1;i<6;i++){
  const z=3.72-i*1.43;
  box(shadow,-3.75,i===1?1.79:-.29,z-.008,z+.008,15.983,15.99);
 }
 for(const x of [-2.38,-.98,.42])box(shadow,x-.008,x+.008,x>0?1.53:-4.84,3.7,15.982,15.99);
 for(const [x,z] of [[-3.09,.65],[1.54,1.848]]){
  box(edge,x-.185,x+.185,z-.187,z+.187,7.88,7.944);
  box(edge,x-.173,x+.173,z-.178,z+.178,15.89,16.012);
 }
}

// Small repeating swatches for the stone cages and horizontal fan grilles.
function swatch(size,draw){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 draw(canvas.getContext('2d'));
 const map=new CanvasTexture(canvas);
 map.colorSpace=SRGBColorSpace;map.wrapS=map.wrapT=RepeatWrapping;map.anisotropy=4;
 return new MeshStandardMaterial({map,roughness:.87});
}

function condenserBay(part,{box,sign}){
 // V12 00:45–51. Two rows of top-discharge cabinets, facing the stair.
 // The stair and landings retain their original footprint and clearance.
 const stone=swatch(256,c=>{
  let seed=1227;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  c.fillStyle='#49433e';c.fillRect(0,0,256,256);
  for(let i=0;i<1450;i++){
   const x=rnd()*268-6,y=rnd()*268-6,r=3+8*rnd();
   c.fillStyle='hsl('+(18+26*rnd())+',9%,'+(23+40*rnd())+'%)';c.beginPath();
   for(let k=0;k<6;k++)c.lineTo(x+r*(.5+rnd())*Math.cos(k*1.047),y+r*Math.sin(k*1.047));
   c.fill();c.fillStyle='#211a1640';c.lineTo(x,y);c.lineTo(x+r,y);c.fill();
  }
  for(let i=0;i<256;i+=16){
   c.fillStyle='#26272a8c';c.fillRect(i,0,2,256);c.fillRect(0,i,256,2);
   c.fillStyle='#d9d6c8ba';c.fillRect(i,0,1,256);c.fillRect(0,i,256,1);
  }
 });
 function cage(x,X,y,Y,z,Z){
  const {uv,normal}=part('stone cage',stone,x,X,y,Y,z,Z).geometry.attributes;
  for(let i=0;i<uv.count;i++)
   uv.setXY(i,uv.getX(i)*(Math.abs(normal.getX(i))>.5?Z-z:X-x)/1.28,uv.getY(i)*(Math.abs(normal.getY(i))>.5?Z-z:Y-y)/1.28);
 }
 cage(1.61,8.3,3.21,7.33,5.44,5.62);
 for(const x of [1.6,8.13])cage(x,x+.17,3.21,7.33,4.32,5.44);
 box(0x676258,1.6,8.3,4.36,5.45,7.315,7.36);
 box(0x87837d,1.62,8.24,3.68,5.45,3.19,3.32);
 const fan=swatch(128,c=>{
  c.fillStyle='#c6c6ba';c.fillRect(0,0,128,128);
  c.fillStyle='#3f4648';c.beginPath();c.arc(64,64,59,0,Math.PI*2);c.fill();
  c.save();c.translate(64,64);c.fillStyle='#8a9191';
  for(let i=0;i<3;i++){
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(44,-61,55,-6);
   c.quadraticCurveTo(55,15,0,0);c.fill();c.rotate(2*Math.PI/3);
  }
  c.restore();c.fillStyle='#bfc4c1';c.beginPath();c.arc(64,64,11,0,Math.PI*2);c.fill();
  for(let i=3;i<128;i+=6){c.fillRect(i,0,1.8,128);if(i%18===3)c.fillRect(0,i,128,1.8);}
 });
 for(const [x,z,y,n] of [[4.18,5.04,5.28,1],[5.39,5.04,5.28,2],[6.69,5.04,5.28,2],[7.76,5.04,5.28,1],
                        [4.27,4.25,4.99,2],[5.55,4.25,4.99,1],[6.74,4.25,4.99,2],[7.8,4.25,4.99,1]]){
  const w=.294*n+.014,b=z-.302;
  box(0x424644,x-w,x+w,b,z+.3,3.32,3.45);
  box(0xd3ccbc,x-w,x+w,b,z+.3,3.45,y);
  for(let i=0;i<n;i++){
   const a=x+(i-(n-1)/2)*.585;
   part('fan guard',fan,a-.287,a+.287,y,y+.032,z-.287,z+.287);
  }
  const l=z>5?x+.04:x-w+.054;
  box(0x383f43,l,x+w-.04,b-.01,b,3.5,y-.37);
  for(let i=1;i<6;i++)box(0x969a98,l,x+w-.04,b-.021,b-.01,3.5+i*.17,3.515+i*.17);
  for(let u=l+.116;u<x+w-.062;u+=.14)box(0x949892,u,u+.012,b-.025,b-.01,3.5,y-.37);
  box(0xe5d492,x+w-.24,x+w-.067,b-.012,b,y-.21,y-.113);
  sign(x-w+.14,y-.17,b-.01,Math.PI,.122,.068,'LG',0x983c42);
 }
 // V12 00:55–57. The low cage beneath the weathered concrete is
 // distinct from the taller wire baskets flanking the steps.
 cage(-1.065,1.58,3.398,3.923,4.054,4.35);
 for(const [x,X,y] of [[-10.098,-6.9,3.395],[-6.9,-3,5.13],[-3,-1.067,7.05]])
  cage(x,X,-.698,y,4.305,4.387);
 part('landing wall',0x878275,-1.07,1.59,3.916,7.045,4.306,4.368);
 for(const x of [-.86,-.28,.3,.88,1.46])
  for(let y=3.95;y<7;y+=.49)box(0x534f4a,x-.014,x+.014,4.3,4.307,y,y+.028);
 box(0x43433f,-.61,-.546,4.144,4.226,3.8,4.042);
 box(0x383b3e,-.637,-.52,4.122,4.244,4.04,4.113);
}

function landingSigns(model,{box,sign},part){
 // V12 00:35–36. The small plate is on the concrete to the left of
 // INFORMATION. The much longer restaurant sign stays inside on the return.
 const blue=0x264e99,ink=0x343944,white=0xf1f1ed;
 box(ink,-2.548,-2.19,-1.46,-1.427,8.896,9.165);
 sign(-2.369,9.07,-1.423,0,.31,.067,'CCTV 촬영중',0xd3a598);
 // V12 00:16–20. Reverse face of the blue 8, and warning studs all
 // the way to the stair, without adding hundreds of small cylinders.
 box(blue,15.687,15.731,-4.77,-3.944,12.68,14.047);
 box(white,15.678,15.689,-4.75,-3.956,12.711,14.021);
 const face=-Math.PI/2;
 sign(15.672,13.856,-4.35,face,.663,.132,'INFORMATION',white,blue);
 sign(15.672,13.431,-4.35,face,.66,.643,'3F    구내식당\n2F    서점 · 모닝글로리 · 카페\n1F    대강당 · 국민은행\n      CU편의점 · 서브웨이\nB1    주차장',ink);
 sign(15.672,12.959,-4.35,face,.542,.071,'DONGYANG MIRAE UNIVERSITY',blue);
 const dots=swatch(96,c=>{
  c.fillStyle='#cca24b';c.fillRect(0,0,96,96);
  for(let x=8;x<96;x+=16)for(let y=8;y<96;y+=16){
   for(const [off,color] of [[1,'#956b35'],[-1,'#f5d278'],[0,'#d6aa55']]){
    c.fillStyle=color;c.beginPath();c.arc(x,y+off,4,0,2*Math.PI);c.fill();
   }
  }
 });
 for(const [x,X,z,Z] of [[11.703,11.997,.49,1.92],[11.683,11.977,1.92,3.57],[12,17.855,.49,.79]]){
  const {uv}=part('warning studs',dots,x,X,12.367,12.371,z,Z).geometry.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(X-x)/.3,uv.getY(i)*(Z-z)/.3);
 }
 // V12 00:07–15. Keep the three X-banners to the sides of the
 // vestibule. Only the legible headings and product lines are printed.
 for(const [x,z,s,bg] of [[12.02,-5.259,-1,0x554798],[11.24,-5.259,-1,0xffdb59],[11.62,-7.585,1,0x66b7df]]){
  const a=s<0?Math.PI:0;
  box(bg,x-.329,x+.329,z-.012,z+.012,12.578,14.32);
  for(const k of [-1,1]){
   box(0xc5c5bf,x-.009,x+.009,z-s*.037-.008,z-s*.037+.008,12.525,14.364).rotation.z=k*.355;
   box(0x555661,x+k*.3-.021,x+k*.3+.021,z-.069,z+.069,12.54,12.579);
  }
  const print=(y,h,text,fg,bg,w=.642)=>sign(x,y,z+s*.016,a,w,h,text,fg,bg);
  if(s>0){
   print(14.181,.263,'박카스 신제품 출시!',white,blue);
   print(13.933,.224,'얼 박',0xc9383c,white);
   print(13.702,.221,'피로회복',white,blue);
   print(13.358,.402,'따끈한 국물에\n꼬치오뎅 한 입!',0xa5332d,0xffbd7a,.499);
   print(12.854,.161,'Drink Your Energy!',white);
  }else if(bg===0xffdb59){
   print(14.135,.342,'모닝글로리\n할인 매장',ink,white);
   print(13.802,.29,'8호관 2층',0xcb342c,white);
   print(13.185,.84,'출력  컬러출력\n제본\n사무용품\n생활용품\n전산용품',ink);
   print(12.658,.139,'morning glory',white,blue);
  }else{
   print(14.01,.586,'100% 인턴십 기회\n놓치지 마세요!',white,0x363468);
   box(0x976a9e,x-.3,x+.3,z-.02,z-.011,13.34,13.65);
   box(white,x-.32,x+.32,z-.02,z-.011,13.051,13.312);
   for(let i=0;i<4;i++)box(0x9786c2,x-.236,x+.236,z-.018,z-.011,12.655+i*.092,12.675+i*.092);
  }
 }
 // Print directly on each moving leaf. Local +X points back outdoors.
 for(const [name,x,z] of [['Door_v35_h8_field_entrance_L',12.915,-6.311],['Door_v35_h8_field_entrance_R',12.89,-7.14],
                         ['Door_h8-lift-inner_0',10.216,-6.251],['Door_h8-lift-inner_1',10.192,-7.04]]){
  const leaf=model.getObjectByName(name);
  for(const s of [1,-1])sign(x+s*.017,13.818,z,s*Math.PI/2+.0297,.598,.147,'DONGYANG MIRAE\nUNIVERSITY',white,null,leaf);
 }
}

function stairFoot(part,surface){
 const left=-17.55,right=-10.087,tread=-.749;
 const rows=[[-1.675,-.738],[1.54,-.726],[3,-.516],[4.405,-.508]];
 // Match the top two triangles of each paving strip. The drive climbs
 // on the left, but the first tread stays level across its full width.
 function height(u,v){
  const t=(right-u)/(right-left);
  for(let i=1;i<rows.length;i++){
   const [z,y]=rows[i-1],[Z,Y]=rows[i];
   if(v<=Z+.001)return tread+t*(y-tread)+Math.min(t,(v-z)/(Z-z))*(Y-y);
  }
 }
 function pad(x,X,z,Z,tactile=false){
  const o=part(tactile?'tactile':'pavement infill',tactile?0xc89e42:0xa4a29b,x,X,tactile?.002:-.39,tactile?.014:0,z,Z);
  const p=o.geometry.attributes.position;
  for(let j=0;j<p.count;j++){
   const u=p.getX(j)<0?x:X,v=p.getZ(j)<0?z:Z;
   p.setY(j,p.getY(j)+height(u,v));
  }
  o.geometry.computeVertexNormals();
 }
 for(let i=1;i<rows.length;i++)pad(left,right,rows[i-1][0],rows[i][0]);
 part('tactile',0xc89e42,-12.02,-11.73,-.749,-.731,-2.82,-1.675);
 pad(-12.02,-11.73,-1.675,1.54,true);
 pad(-12.02,-11.73,1.54,1.87,true);
 pad(-11.73,-10.85,1.54,1.87,true);
 pad(-10.85,-10.55,1.54,1.69,true);
 pad(-10.85,-10.55,1.69,3.52,true);
 surface(-119,-108,-38,-28,-1.08,-.19,(x,z)=>{
  const [u,d]=h8StairLocal(x,z);
  if(u<left||u>right||-d< -1.675||-d>4.405)return;
  if(-d>4.15||u< -14.59&&-d>3.31)return null;
  return height(u,-d);
 });
}
