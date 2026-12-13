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
 // V31 01:35–01:43, from the west landing towards Hall 5. The yellow
 // chain sags between the existing four bollards, behind the walking line.
 const posts=[-87.598,-83.5,-79.3,-75];
 const yellow=box('H3 west tread',0xe5be3c,-42.28,-42.195,12.93,12.937,-82.688,-80.919).material;
 for(const [i,z] of posts.entries()){
  for(const y of [13.01,13.182,13.334])
   round(new CylinderGeometry(.053,.053,.055,12),yellow,-45.816,y,z);
  if(!i)continue;
  const start=posts[i-1],step=(z-start)/10;
  for(let j=0;j<10;j++){
   const u=start+j*step;
   const y=13.306-.0074*j*(10-j),dy=.0074*(2*j-9);
   piece(0xe6c93b,-45.828,-45.804,u-.003,u+step+.003,y+dy/2-.013,y+dy/2+.013).rotation.x=-Math.atan2(dy,step);
  }
 }
 block(-45.864,-45.768,-87.642,-74.954,12.64,13.378);
 // Fill the gaps between the exported uprights. Leave the glazing open
 // behind them, so the lab remains visible from the connecting bridge.
 for(const z of [-84.69,-81.922,-79.15,-76.378]){
  for(let i=0;i<8;i++){
   const u=z-.7+i*.2;
   piece(0xaa9e8f,-46.006,-45.984,u-.011,u+.011,13.472,14.706);
  }
  for(const y of [13.516,14.14,14.641])piece(0xb2a799,-45.994,-45.966,z-.838,z+.838,y,y+.023);
 }
 for(const x of [-46.833,-46.015])
  round(new CylinderGeometry(.023,.023,.616,8),chrome,x,13.045,-87.598);
 round(new CylinderGeometry(.024,.024,.862,8),chrome,-46.424,13.338,-87.598).rotation.z=Math.PI/2;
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

 // V18 28–34 s. The fins run out from the wall, interrupted by a round
 // recessed light. The pale square in the fanlight is behind the glass.
 for(let i=0;i<13;i++){
  const z=-91.291+i*.103;
  piece(0x505350,-21.09,-9.91,z,z+.014,15.527,15.54);
  piece(0x505350,-3.04,-2.45,z,z+.014,15.527,15.54);
 }
 piece(0x80817e,-9.91,-3.04,-91.31,-89.97,15.518,15.546);
 for(let i=0;i<65;i++){
  const x=-9.892+i*.107;
  piece(0x373b3a,x,x+.009,-91.309,-89.976,15.513,15.518);
 }
 const lens=box('Rear lamp',0xe1dbca,-6.65,-6.41,14.945,15.204,-89.777,-89.745).material;
 for(const x of [-16.9,-6.54]){
  round(new CylinderGeometry(.121,.117,.035,20),chrome,x,15.498,-90.70);
  round(new CylinderGeometry(.093,.092,.009,20),lens,x,15.48,-90.70);
 }
 piece(0xcbdcda,-6.637,-6.423,-89.781,-89.777,14.956,15.191);
 for(const side of [-1,1]){
  const x=-6.53+side*.077;
  round(new CylinderGeometry(.018,.018,1.19,10),chrome,x,13.82,-89.969);
  for(const y of [13.431,13.825,14.214])
   round(new CylinderGeometry(.019,.019,.113,8),chrome,x,y,-89.914).rotation.x=Math.PI/2;
  const u=-6.53+side*.047;
  piece(steel,u-.018,u+.018,-89.876,-89.81,12.705,14.844);
  piece(iron,u-.009,u+.009,-89.88,-89.876,14.759,14.783);
  sign(-6.53+side*.485,14.025,-89.823,Math.PI,.627,.132,'DONGYANG MIRAE\nUNIVERSITY',0xe3e6e2);
 }
 // V18 30 s. Utility tap and downpipe at the end of the tiled strip.
 round(new CylinderGeometry(.051,.051,2.83,10),chrome,-.162,14.086,-90.113);
 for(const y of [12.813,14.017,15.353])
  piece(iron,-.234,-.09,-90.179,-89.983,y,y+.036);
 round(new CylinderGeometry(.052,.052,.265,10),chrome,-.162,12.775,-90.218).rotation.x=Math.PI/2;
 round(new CylinderGeometry(.018,.018,.162,8),chrome,-.431,13.552,-90.085).rotation.x=Math.PI/2;
 piece(iron,-.479,-.389,-90.138,-90.115,13.584,13.607);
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
 fitRearAlley(box,piece,surface);
 fitPlantYard(piece);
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

// R37–38. The alley descends over five metres along the back of Hall 3.
// Its exported asphalt sank below the terrain between the two bends.
// Sections are x, house side, campus side and finished pavement height.
function fitRearAlley(box,piece,surface){
 const road=[
  [-15,-113.6,-109.42,7.035],[-11,-113,-108.93,6.66],[-8,-112.1,-108.27,6.39],
  [-3,-110.85,-107.21,6.16],[1.04,-109.86,-106.44,6.02],[5.6,-109,-105.39,5.48],
  [8.2,-108.72,-105.24,5.24],[12.7,-108.23,-105.05,4.79],[19.8,-108.25,-104.82,4.46],
  [23.3,-108.32,-104.81,4.12],[29,-108.63,-104.92,3.82],[36,-109,-105.2,3.52],
  [43,-109.38,-105.52,3.22],[51,-109.82,-105.9,2.78],[57.4,-110.24,-106.23,2.22],
  [61,-110.32,-106.59,1.95],[65.2,-110.45,-107.04,1.68]
 ];
 // The pavement overrides the ground sampler. Retain clearance against the
 // oblique house fronts where they overlap its outer edge.
 const fronts=[
  [-15,-112.31,-9.29,-110.87],[-7.11,-110.41,1.82,-108.25],
  [9.5,-109.48,16.37,-107.75],[16.89,-109.35,23.32,-107.57],
  [25.11,-110.88,38.49,-108.21],[42.55,-108.75,47.16,-108.37],
  [47.58,-110.05,52.25,-109.33],[52.52,-110.55,54.73,-110.2]
 ];
 for(let i=1;i<road.length;i++){
  const [x,z,b,y]=road[i-1],[X,Z,B,Y]=road[i];
  // Shear both ends to the same section, including the kerb on the wall side.
  function strip(mesh,outer,inner,h,H,skew=0){
   const p=mesh.geometry.attributes.position;
   for(let j=0;j<p.count;j++){
    const u=p.getX(j)+skew*p.getZ(j),t=(mesh.position.x+u-x)/(X-x);
    const edge=b+t*(B-b);
    const v=p.getZ(j)>0?edge+inner:outer==null?z+t*(Z-z):edge+outer;
    const crossfall=i===1 ? .125*(1-t)*(v-z)/(b-z) : 0;
    p.setXYZ(j,u,p.getY(j)+h+t*(H-h)-crossfall,v);
   }
   mesh.geometry.computeVertexNormals();
  }
  strip(box('H3 rear apron',0x565653,x,X,-.8,0,-.5,.5),null,0,y,Y);
  // Ease the T junction down to the lower side lane instead of leaving
  // a raised asphalt lip across its mouth.
  const junction=x>=1.04&&X<=12.7;
  const toe=u=>5.56-(u-1.04)*.082;
  if(junction){
   const ramp=box('H3 rear apron',0x565653,x,X,-.67,0,-.5,.5);
   const p=ramp.geometry.attributes.position;
   for(let j=0;j<p.count;j++){
    const end=p.getX(j)>0,rim=p.getZ(j)>0;
    p.setY(j,p.getY(j)+(rim?(end?Y:y):toe(end?X:x)));
    p.setZ(j,rim?(end?Z:z):-112);
   }
   ramp.geometry.computeVertexNormals();
  }
  strip(piece(0xb1afa3,x,X,-.5,.5,-.02,.11),-.19,0,y,Y);
  strip(piece(0x41423f,x,X,-.5,.5,-.016,.009),-.325,-.188,y,Y);
  // Two yellow and white speed tables visible in both overhead views.
  if(x===-15||x===23.3){
   const u=x+2.22;
   strip(piece(0xd3a44c,u-1.23,u+1.23,-.5,.5,-.085,.046),-3.23,-.38,y,Y);
   for(const offset of [-.68,0,.68])
    strip(piece(0xe3dec9,u+offset-.135,u+offset+.135,-.5,.5,.042,.054),-3.19,-.42,y,Y,.76);
  }
  // Both exported fence ends were single-sided sheets, 11.66 m apart.
  // Follow the descent from the tall screen to the low brick plinth.
  if(x>=1.04&&x<12.7){
   const cap=u=>u<=5.6?9.48-(u-1.04)*.11:6.15-(u-8.2)*.085;
   const top=cap(x),end=cap(X);
   strip(piece(0x72746b,x,X,-.5,.5,-4.6,0),0,.26,top,end);
   strip(piece(0xb5b6aa,x,X,-.5,.5,-.05,.075),-.038,.3,top,end);
   for(let u=x+.14;u<X;u+=.96){
    const t=(u-x)/(X-x),v=b+t*(B-b),h=top+t*(end-top);
    piece(0x535750,u-.043,u+.043,v-.027,v+.061,y-.7,h);
   }
   if(x===8.2){
    for(let u=x;u<X;u+=.146){
     const t=(u-x)/(X-x),v=b+t*(B-b),h=top+t*(end-top);
     piece(0x64505b,u-.024,u+.024,v+.054,v+.131,h,h+1.526);
    }
    for(const h of [.32,1.33])
     strip(piece(0x554951,x,X,-.5,.5,h,h+.05),.11,.166,top,end);
   }
  }
  surface(x,X,junction?-112:Math.min(z,Z),Math.max(b,B)+.27,Math.min(y,Y)-1,Math.max(y,Y)+.65,(u,v)=>{
   const t=(u-x)/(X-x),edge=b+t*(B-b);
   if(v>=edge-.22)return null;
   for(const [a,c,d,e] of fronts)
    if(u>=a-.22&&u<=d+.22&&v<c+(e-c)*(u-a)/(d-a)+.22)return null;
   const outer=z+t*(Z-z),level=y+t*(Y-y);
   if(v>=outer)return level-(i===1 ? .125*(1-t)*(v-z)/(b-z) : 0);
   if(junction){
    if(u<2.04+.262*(-108.25-v)||u>9.28+.223*(-109.48-v))return null;
    return level+(toe(u)-level)*(outer-v)/(outer+112);
   }
  });
 }
}

// The rear photographs look through the louvres. R37 and R38 provide the
// footprints behind them. Equipment and shelter heights are estimates.
function fitPlantYard(piece){
 const iron=0x48534e,rim=0x9c9f95;
 for(const [x,X,z,Z] of [[-14.9,4.58,-104.33,-97.325],[-14.9,-.04,-97.325,-95.01]]){
  piece(0x87877d,x+.05,X-.05,z+.08,Z,5.22,13.07);
  piece(0xa6a69b,x,X,z,Z,13.049,13.13);
 }
 for(const x of [-13.9,-10.4,-6.9,-3.4,.1,3.6])
  piece(0x73756f,x-.09,x+.09,-104.38,-104.19,6.25,13.062);
 // Three staggered rows of paired fan housings, clear of the bin shelter.
 for(let row=0;row<3;row++){
  for(let i=0;i<(row===2?8:10);i++){
   const x=-12.95+i*1.676,z=-103.18+row*2.58+i*.232;
   function unit(color,dx,w,d,y,Y){
    const u=x+dx,v=z+.138*dx;
    piece(color,u-w/2,u+w/2,v-d/2,v+d/2,y,Y).rotation.y=-.137;
   }
   unit(iron,0,1.48,.77,13.126,13.242);
   unit(i%3?0xb9bcb4:0xabadab,0,1.57,.966,13.23,14.085);
   piece(0x79817b,x-.58,x+.56,z+.472,z+.509,13.34,13.968).rotation.y=-.137;
   piece(0xbfc1b7,x-.036,x+.036,z+.47,z+.518,13.301,14.09).rotation.y=-.137;
   unit(rim,0,1.61,1,14.075,14.148);
   for(const dx of [-.39,.39]){
    unit(0x333936,dx,.584,.6,14.144,14.173);
    unit(0x777f7a,dx,.056,.604,14.17,14.189);
   }
  }
 }
 // A green painted patch previously followed the full slope. Span the
 // lower bank with a folded metal canopy and return the uprights to earth.
 const pitch=.36;
 for(let i=0;i<10;i++){
  const x=7.47+i*2.79;
  piece([0x578c85,0x659a90,0x619489][i%3],x,x+2.79,-104.48,-96.15,8.532,8.637).rotation.x=-pitch;
  piece(0xa8bcb0,x-.025,x+.037,-104.53,-96.1,8.636,8.70).rotation.x=-pitch;
 }
 for(let i=0;i<=10;i+=2){
  const x=7.47+i*2.79;
  piece(iron,x-.082,x+.082,-104.12,-103.95,3.46,7.18);
  piece(iron,x-.082,x+.082,-96.73,-96.55,8,10.032);
  piece(0x63716a,x-.082,x+.082,-104.49,-96.11,8.39,8.55).rotation.x=-pitch;
 }
 piece(0xa7bcb2,7.35,35.49,-104.27,-104.1,6.942,7.18);
 piece(0x6e9991,7.35,35.49,-96.48,-96.32,9.84,10.133);
 // Continue the coping to the brick corner between Halls 2 and 3.
 piece(0xb7b4a8,60.02,65.09,-95.054,-94.85,12.437,12.629);
 piece(0x83857d,64.94,65.11,-94.987,-94.588,4.65,12.462);
 piece(iron,64.87,65.057,-94.905,-94.611,12.626,14.48);
 for(const x of [60.16,62.55,64.88])
  piece(0x98998f,x-.07,x+.07,-95.033,-94.884,6.05,12.469);
}
