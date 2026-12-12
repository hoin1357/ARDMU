import {CylinderGeometry,Mesh,TorusGeometry} from 'three';
import {details} from './detail-kit-v58.mjs';

// P09–13, V18. The studio, collection gate and cart share the narrow lane
// behind Hall 3. Keep the surveyed cart's original spoked wheels and axles.
export function fitServiceLane(model,{box,block,surface,group}){
 const {box:piece,sign,finish}=details(model,null);
 const iron=0x464a47,steel=0xb9bcb4;
 const chrome=box('Gate latch',steel,-18.24,-17.84,13.58,13.62,-94.796,-94.71).material;
 const rubber=box('Cart rail',0x343432,-9.10,-8.01,12.87,12.91,-93.96,-93.924).material;
 function round(g,m,x,y,z){
  const part=new Mesh(g,m);part.position.set(x,y,z);
  part.name='Service lane fittings';group.add(part);
  return part;
 }
 // Stored cabinets with packing bands, and the round pedestal next to PDLAB.
 for(const x of [-19.32,-18.93]){
  piece(0xe8e4d6,x-.19,x+.19,-94.79,-94.36,12.665,14.11);
  for(const y of [12.88,13.41,13.53,13.92])
   piece(0xc89837,x-.196,x+.196,-94.792,-94.354,y,y+.034);
  piece(0xcc9b3a,x-.027,x+.009,-94.354,-94.35,12.67,14.11);
 }
 for(const [r,y,h] of [[.313,12.68,.042],[.056,13.04,.704],[.264,13.41,.044]])
  round(new CylinderGeometry(r,r,h,20),chrome,-19.43,y,-93.99);
 block(-19.72,-18.73,-94.82,-93.72,12.2,14.45);

 // Pale galvanized panels in front of the old dark backing. The original
 // collection notice remains in front of the door skin and its rolled edges.
 for(let i=0;i<5;i++){
  const x=-19.07+i*1.012;
  piece(i%2?0xa5a7a0:0xb5b6b0,x,x+.983,-94.806,-94.791,12.86,14.47);
  piece(0x717671,x,x+.029,-94.813,-94.776,12.84,14.53);
  for(const y of [13.04,14.23])
   piece(iron,x+.007,x+.114,-94.785,-94.756,y,y+.069);
 }
 piece(iron,-18.091,-18.042,-94.812,-94.729,13.47,13.74);
 for(let i=0;i<25;i++){
  const x=-14+i*3;
  piece(0x646865,x-.049,x+.049,-94.918,-94.805,14.47,14.54);
  piece(0x505655,x-.088,x+.088,-94.956,-94.79,12.807,12.875);
 }
 for(const x of [-12.46,10.9,38.53]){
  piece(steel,x-.228,x+.228,-94.84,-94.797,13.43,13.745);
  sign(x,13.59,-94.79,0,.434,.272,'금연구역\nNO SMOKING',0xa13227,0xf6f5ea);
 }
 block(-18.8,60,-94.96,-94.765,12.1,14.7);

 // Timber handcart, worn steel corners, opening on top, two pulling handles.
 for(const z of [-94.551,-93.954]){
  for(let i=0;i<3;i++){
   const y=12.939+i*.113;
   piece([0x795846,0x95745b,0x866550][i],-9.071,-8.027,z-.021,z+.021,y,y+.108);
  }
  for(const x of [-9.068,-8.63,-8.057])
   piece(iron,x-.021,x+.021,z-.029,z+.029,12.91,13.30);
  piece(iron,-9.105,-7.999,z-.027,z+.027,13.27,13.305);
  piece(iron,-8.1,-7.09,z-.021,z+.021,12.838,12.874).rotation.z=-.32;
  piece(0x262725,-7.32,-7.102,z-.026,z+.026,12.702,12.76).rotation.z=-.32;
 }
 for(const x of [-9.085,-8.02]){
  piece(0x90715d,x-.023,x+.023,-94.55,-93.95,12.925,13.285);
  piece(iron,x-.03,x+.03,-94.579,-93.927,13.278,13.306);
 }
 for(const z of [-93.907,-94.592]){
  round(new TorusGeometry(.256,.029,6,24),rubber,-8.416,12.936,z);
  round(new CylinderGeometry(.044,.044,.076,12),chrome,-8.416,12.936,z).rotation.x=Math.PI/2;
 }
 block(-9.11,-7.086,-94.65,-93.86,12.3,13.65);

 // Return on the collection canopy and the sorting bins along the fence.
 piece(0x4c5855,-.03,7.469,-94.94,-94.41,14.791,14.895).rotation.x=.084;
 piece(0x253033,-.04,7.472,-94.44,-94.405,14.745,14.89);
 for(const x of [.097,3.704,7.308]){
  piece(iron,x-.039,x+.039,-94.783,-94.702,12.65,14.799);
  piece(iron,x-.026,x+.026,-94.951,-94.447,14.61,14.657).rotation.x=-.68;
 }
 for(const [i,label] of ['일반폐기물','플라스틱','캔 · 병류','종이류'].entries()){
  const x=.57+i*.767,paint=[0x555959,0x455f6a,0x3e6d5d,0x8d7653][i];
  piece(0x777b72,x-.33,x+.33,-94.686,-94.018,12.731,13.564);
  piece(paint,x-.36,x+.36,-94.713,-93.988,13.565,13.694);
  piece(iron,x-.188,x+.188,-94.001,-93.964,13.595,13.637);
  sign(x,13.322,-94.009,0,.51,.169,label,0xf6f4e7,paint);
  for(const dx of [-.256,.256])
   round(new CylinderGeometry(.08,.08,.062,10),rubber,x+dx,12.736,-94.53).rotation.z=Math.PI/2;
 }
 block(.018,3.761,-94.78,-93.966,12.1,14.4);

 // The surveyed embankment drops 3–5 m below the asphalt. Close the gap
 // under the fence and the canopy with a continuous return and a coping.
 piece(0x898980,3.02,7.47,-97.275,-94.858,7.43,12.636);
 piece(0xb7b5a9,.002,7.481,-97.315,-94.829,12.51,12.674);
 for(let i=0;i<8;i++){
  const x=.174+i*.884;
  piece(0x71807a,x,x+.853,-97.119,-97.079,12.676,13.648);
  piece(iron,x-.01,x+.032,-97.153,-97.066,12.66,13.731);
 }
 piece(0x3c4948,.086,7.337,-97.147,-97.031,13.642,13.711);
 piece(iron,.042,7.375,-97.307,-97.203,14.741,14.843);
 piece(0x82837d,7.45,60.03,-94.95,-94.65,5.37,12.635);
 piece(0xb7b4a8,7.47,60.03,-95.055,-94.843,12.439,12.633);
 for(let i=0;i<18;i++){
  const x=7.475+i*2.92;
  piece([0x99998f,0x95958c,0x98988c][i%3],x,x+2.894,-94.992,-94.93,6.26,12.393);
  for(const y of [10.03,11.64])
   piece(iron,x+1.432,x+1.522,-95.001,-94.983,y,y+.076);
 }
 for(const x of [7.62,19.04,30.72,42.4,54.08]){
  piece(0x919189,x-.129,x+.129,-95.117,-94.947,6.03,12.438);
  round(new CylinderGeometry(.073,.073,6.11,10),chrome,x,9.392,-95.198);
  for(const y of [9.96,11.94])piece(iron,x-.094,x+.094,-95.265,-95.077,y,y+.038);
 }

 // Fluted soffit and brushed-metal return at the rear door (V18 30–34 s).
 for(let i=0;i<13;i++){
  const z=-91.291+i*.103;
  piece(0x505350,-21.09,-2.45,z,z+.014,15.527,15.54);
 }
 for(const x of [-16.9,-6.54]){
  piece(iron,x-.365,x+.365,-90.81,-90.59,15.467,15.535);
  piece(0xf0eddb,x-.34,x+.34,-90.795,-90.605,15.448,15.468);
 }
 for(const x of [-6.65,-6.41]){
  piece(steel,x-.017,x+.017,-89.974,-89.94,13.32,14.185);
  for(const y of [13.46,14.023])piece(steel,x-.02,x+.02,-89.944,-89.805,y,y+.034);
 }
 sign(-6.54,15.098,-89.887,Math.PI,.65,.165,'3 호 관',0xf9faf5,0x28455b);
 // P13. Partly lowered blue-green roller shades behind the upper panes.
 for(const [x,y] of [[-25.048,14.567],[-20.008,14.31],[-15.152,14.42],[-9.912,14.56],[-5.312,14.34]]){
  piece(0x789597,x,x+2.264,-89.749,-89.735,y,14.845);
  piece(0x445956,x,x+2.264,-89.763,-89.733,y,y+.031);
 }

 // The projection narrows the lane from ~5 m to 2.6 m. Treat the concrete
 // return and the low utility plinth as solids, without a floating ground lip.
 piece(0x908d81,13.32,24.59,-92.245,-92.142,12.61,12.834);
 piece(0xaba89d,24.548,60,-89.95,-89.222,12.38,12.80);
 piece(0x747673,24.552,60,-89.966,-89.93,12.76,12.791);
 for(let i=0;i<24;i++){
  const x=25.03+i*1.5;
  piece(0x797976,x,x+.011,-89.947,-89.26,12.798,12.804);
 }
 for(const x of [13.278,24.651,34.48,46.31,56.82]){
  const z=x<25?-92.02:-89.36;
  const corner=x<25;
  round(new CylinderGeometry(.061,.061,4.47,10),chrome,x,15.018,z);
  if(corner)round(new CylinderGeometry(.066,.066,.206,10),chrome,x+(x<14?.066:-.066),17.23,z).rotation.z=Math.PI/2;
  else round(new CylinderGeometry(.066,.066,.196,10),chrome,x,17.23,z+.066).rotation.x=Math.PI/2;
  for(const y of [12.95,14.3,16.5]){
   round(new CylinderGeometry(.073,.073,.062,10),rubber,x,y,z);
   if(corner)piece(iron,x-.14,x+.14,z-.02,z+.02,y-.019,y+.019);
   else piece(iron,x-.02,x+.02,z,z+.12,y-.019,y+.019);
  }
  const elbow=round(new CylinderGeometry(.06,.06,.26,10),chrome,x,corner?12.79:12.893,z-.08);
  elbow.rotation.x=.835;
 }
 // Utility condensers on short feet, recessed grilles and a common cable run.
 for(const x of [25.6,26.71,47.18,48.29]){
  for(const dx of [-.32,.32])
   piece(iron,x+dx-.055,x+dx+.055,-89.817,-89.355,12.798,12.884);
  piece(0xd8d6cd,x-.505,x+.505,-89.79,-89.327,12.878,13.67);
  round(new CylinderGeometry(.331,.331,.031,24),rubber,x-.111,13.265,-89.801).rotation.x=Math.PI/2;
  for(let j=-6;j<=6;j++){
   const y=13.265+j*.049,w=Math.sqrt(.329**2-(j*.049)**2);
   piece(0xacaea3,x-.111-w,x-.111+w,-89.83,-89.815,y-.007,y+.007);
  }
  piece(0x5b777d,x+.293,x+.435,-89.802,-89.787,13.49,13.56);
  for(let k=0;k<6;k++)
   piece(0x8e908c,x+.279,x+.43,-89.801,-89.786,13.012+k*.039,13.027+k*.039);
 }
 piece(0xa8a8a3,24.55,59.976,-89.348,-89.257,13.057,13.154);
 for(const x of [27.38,48.98]){
  piece(iron,x,x+.442,-89.609,-89.277,12.799,13.578);
  piece(0x973d2d,x+.017,x+.427,-89.63,-89.604,12.819,13.558);
  sign(x+.22,13.323,-89.638,Math.PI,.332,.13,'소 화 기',0xffffff,0x963c2c);
 }
 finish();

 // Blend the previously bare concrete seam into the sloping Hall 5 approach.
 const apron=box('H3 rear apron',0x484848,-41.998,-38.004,12.535,12.648,-93.54,-89.882);
 const pos=apron.geometry.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+.056*(.5-pos.getX(i)/3.994));
 block(-41.56,-7.52,-89.99,-89.82,12.15,14.9);
 block(-5.54,13.36,-89.99,-89.82,12.15,14.9);
 block(13.32,24.59,-92.21,-89.23,12.15,14.9);
 block(24.55,60,-89.4,-89.22,12.15,14.9);
 for(const x of [25.05,46.63])block(x,x+2.84,-89.835,-89.32,12.2,14.75);
 surface(-41.998,-38.004,-92.401,-90.05,12.35,12.96,x=>12.648+.056*(-38.004-x)/3.994);
 surface(-38.004,59.996,-94.767,-89.39,12.31,12.99,(x,z)=>{
  if(x<13.356)return x>=-26.56&&x<=-.32&&z>=-91.068?12.692:12.648+(x+38.004)*.008/51.36;
  if(x<=24.548)return 12.656;
  return z>=-89.95?12.80:12.656+(x-24.548)*.008/35.448;
 });
}
