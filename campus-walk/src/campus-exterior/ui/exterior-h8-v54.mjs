import {CircleGeometry,CylinderGeometry,DodecahedronGeometry,Matrix4,Mesh,MeshStandardMaterial} from 'three';
import {h8StairLocal,h8StairWorld} from './hall8-exterior-stairs-v41.mjs';
import {room} from './survey-fit-v49.mjs';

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
 part('porch canopy',0xa8a8a8,-3.77,-.315,16.02,16.676,.258,3.72);
 part('porch canopy',0xa8a8a8,-.315,1.81,16.016,16.678,1.495,3.72);
 for(const [x,z] of [[-3.09,.65],[1.54,1.848]]){
  for(const w of [z-.13,z+.11])part('canopy flange',steel,x-.114,x+.114,7.86,16.025,w,w+.02);
  part('canopy post',steel,x-.012,x+.012,7.86,16.025,z-.11,z+.11);
 }
 const [cx,cz]=h8StairWorld(6.08,-1.856);
 const post=new Mesh(new CylinderGeometry(.105,.105,9.93-5.63,16),new MeshStandardMaterial({color:steel}));
 post.name='H8 turn column';post.position.set(cx,7.78,cz);group.add(post);
 // Form ties on the exposed concrete and the landing joints are the
 // repeating scale references in P63 and V12 41–43 s.
 const mark=new CircleGeometry(.016,8),ink=new MeshStandardMaterial({color:0x77796f});
 function tie(x,y,z,side=false){
  const [a,b]=h8StairWorld(x,-z),face=new Mesh(mark,ink);
  face.name='H8 form tie';face.position.set(a,y,b);
  face.rotation.y=yaw-(side?Math.PI/2:0);group.add(face);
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
