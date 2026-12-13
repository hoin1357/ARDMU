import {CylinderGeometry, DodecahedronGeometry, DoubleSide, Float32BufferAttribute, IcosahedronGeometry, Mesh, MeshStandardMaterial, Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {parkedCar} from './seoul-cars.mjs';
import {details} from './detail-kit-v58.mjs';

// P23 / P90. Work along each face's own baseline. The wing on the
// right of the court is skewed, and its short stair windows only occur
// in the upper course. Give the flat sashes a recess and a projecting sill.
function courtyardWindows(panel){
 function wing(x,z,X,Z,divisions,bays){
  const length=Math.hypot(X-x,Z-z),dx=(X-x)/length,dz=(Z-z)/length;
  const yaw=-Math.atan2(dz,dx),side=dz>dx;
  function strip(color,u,U,y,Y,back,front){
   const c=(u+U)/2,d=(back+front)/2,w=(U-u)/2,h=(front-back)/2;
   const a=x+c*dx-d*dz,b=z+c*dz+d*dx;
   panel(color,a-w,a+w,b-h,b+h,y,Y).rotation.y=yaw;
  }
  // Aluminium pressure caps and the folded flashing under the curtain wall.
  for(const y of [20.902,25.998])strip(0xb5bab7,-.053,length+.053,y,y+.08,-.055,.11);
  strip(0x444947,-.045,length+.045,20.824,20.902,-.13,.076);
  for(const u of [0,length])strip(0xa9b1b1,u-.042,u+.042,20.982,25.998,-.19,.09);
  for(let i=1;i<divisions;i++){
   const u=length*i/divisions;
   strip(0xa9b1b1,u-.028,u+.028,20.982,25.998,-.02,.077);
  }
  // The masonry glazing is set back from the upper aluminium grid.
  const d=-.143;
  for(const [start,end,upperOnly] of bays){
   const u=side?(start-z)/dz:(start-x)/dx,U=side?(end-z)/dz:(end-x)/dx;
   for(const y of [11.834,15.37,side?18.962:18.906]){
    if(y<18&&(upperOnly||U-u<1.1))continue;
    const Y=y+(y>18?1.8:side?1.856:1.92);
    strip(0x434746,u-.056,U+.056,Y-.008,Y+.054,d-.04,d+.08);
    for(const a of [u-.055,U-.004])strip(0x535957,a,a+.059,y,Y,d-.043,d+.069);
    strip(0x92928b,u-.101,U+.101,y-.066,y+.008,d-.046,d+.17);
   }
  }
 }
 wing(67.43,-84.32,96.278,-84.12,27,[[67.896,70.056,true],[70.984,73.376],[74.248,76.64],
  [77.512,79.784],[80.6,82.936],[83.92,86.192],[87.008,89.4],[90.272,92.664],[93.656,95.808]]);
 wing(97.822,-83.24,104.502,-49.664,31,[[-83.74,-82.916],[-82.028,-81.252],[-80.364,-79.548],
  [-78.716,-77.892],[-77.06,-76.292],[-75.228,-72.956],[-71.95,-69.64],[-68.724,-66.364],
  [-65.476,-63.116],[-62.2,-59.804],[-59.008,-56.584],[-55.668,-53.364],[-52.476,-50.172]]);
}

// P23–25, P90–91 and R24. The exterior is batched by material. Work on
// the original vertices so neither the landing nor the booth is duplicated.
export function fitHall2(model,{box,block,group,cut,surface}){
 const exterior=model.getObjectByName('DMU_EXTERIOR');
 const part=id=>exterior.getObjectByName('exterior_'+id+'@1');
 const p=new Vector3();
 function reshape(id,edit){
  const o=part(id),g=o.geometry,src=g.attributes.position,inv=o.matrixWorld.clone().invert();
  const dst=new Float32BufferAttribute(new Float32Array(src.count*3),3);
  for(let i=0;i<src.count;i++){
   p.fromBufferAttribute(src,i).applyMatrix4(o.matrixWorld);
   edit(p,i);
   p.applyMatrix4(inv);
   dst.setXYZ(i,p.x,p.y,p.z);
  }
  g.setAttribute('position',dst);
  g.computeBoundingBox();g.computeBoundingSphere();
 }

 // R37–38. The two streets meet at the low end of the rear parking court.
 // Keep the original gate, tactile tiles and road, grading the bank below
 // them. The survey had a 90 cm step across the footway at z = -86.
 const front=z=>107.366+(z+89.668)*.19942;
 const grades=[[-109,.78],[-104.898,.546],[-104.17,.498],[-102,.394],[-100,.394],
  [-96,.454],[-92,.52],[-89,.554],[-86,.618],[-83,.71],[-79,1.06],
  [-77,1.292],[-74,1.49],[-67,1.53],[-61,1.49],[-58,1.444],[-54,1.58],
  [-46,1.59],[-35,1.672],[-27,1.67],[-25,1.63]];
 function pavement(z){
  for(let i=1;i<grades.length;i++){
   const [Z,Y]=grades[i];
   if(z>Z)continue;
   const [a,b]=grades[i-1];
   return b+(Y-b)*(z-a)/(Z-a);
  }
  return 1.63;
 }
 const court=x=>1.61-Math.max(0,x-98.2)*.164;
 // Pull the terrain below both the roadway and its kerb. Do not lower
 // the upper 1H entrance landing, five metres above the roadside path.
 function grade(v){
  const {x,z,y}=v,u=x-front(z);
  if(y<0||y>7.4)return;
  if(z>=-109.7&&z< -92.8&&x>=77&&x<106.5)v.y=Math.min(y,court(x)-.16);
  if(z>=-109.7&&z< -24.8&&u>(z< -94.4?-.42:-1.16)&&u<8)v.y=Math.min(v.y,pavement(z)-.48);
  if(z>=-47.9&&z< -23.7&&u>=-6.36&&u<-.28){
   // Preserve the upper ends of the long triangles beside the 1H walk.
   // Moving the ends to the kerb keeps the path supported up to its lip.
   if(z< -40&&u< -5&&y>6){
    v.x=front(z)-6.61;v.y=Math.max(6.35,y);
   }else v.y=Math.min(v.y,1.23);
  }
 }
 reshape('72_72_72',v=>{
  if(v.x>102&&v.x<106.4&&v.z>-99.4&&v.z<-95.4&&v.y<1.5)v.y=Math.min(v.y,court(v.x)-.04);
 });
 // Four corners of a graded strip. Offset each end so consecutive faces
 // share their edges, including where the road is not axis aligned.
 function slab(name,color,x,X,z,Z,depth,top,skewX=0,skewZ=0){
  const m=box(name,color,x,X,-depth,0,z,Z),a=m.geometry.attributes.position;
  for(let i=0;i<a.count;i++){
   const u=a.getX(i),v=a.getZ(i),dx=v>0?skewX:0,dz=u>0?skewZ:0;
   const h=top(m.position.x+u+dx,m.position.z+v+dz);
   a.setXYZ(i,u+dx,a.getY(i)+h,v+dz);
  }
  m.geometry.computeVertexNormals();
 }
 const curb=0xb1afa3,brick=0xb18875;
 // P23, P90–91. The long eave diverged from the top row of windows
 // by more than four metres at the corner. Seat the inner L on the
 // actual window lines and close its soffit.
 // R37–38. The street-side eave was skewed several metres away from
 // the piers. Follow the slight fall of the rear window line and keep
 // the inset between the two runs of white capping.
 const rear=[
  [78.864,-93.754,78.864,-95.3],[78.816,-91.578,78.816,-92.98],
  [67.624,-92.906,67.624,-93.06],[90.368,-92.394,90.368,-95.22],
  [90.32,-90.314,90.32,-92.90],[107.36,-90.378,107.36,-95.10],
  [108.032,-88.218,105.04,-92.79],[105.04,-88.858,105.04,-92.79]
 ];
 reshape('216_216_204',v=>{
  if(v.y<30.19||v.y>30.48)return;
  for(const [x,z,X,Z] of rear)if(Math.abs(v.x-x)<.01&&Math.abs(v.z-z)<.01){
   v.set(X,v.y,Z);return;
  }
  if(Math.abs(v.x-97.232)<.01&&Math.abs(v.z+80.106)<.01)v.set(96.78,v.y,-82.74);
  if(Math.abs(v.x-64.904)<.01&&Math.abs(v.z+83.93)<.01)v.z=-82.966;
  if(Math.abs(v.x-64.696)<.01&&Math.abs(v.z+83.954)<.01)v.z=-82.967;
  if((Math.abs(v.x-98.84)<.01&&Math.abs(v.z+82.186)<.01)||
     (Math.abs(v.x-99.048)<.01&&Math.abs(v.z+82.162)<.01))v.set(99.05,v.y,-85.684);
 });
 // Bring the matching recess back behind the courtyard corner. One
 // inverted deck triangle otherwise leaves a diagonal parapet across it.
 const deck=[[67.512,-92.824,-93.21],[77.984,-91.584,-93.13],
  [77.936,-89.784,-91.91],[90.368,-88.312,-91.82],
  [90.416,-90.112,-93.04],[106.992,-88.152,-92.94]];
 reshape('192_192_180',v=>{
  if(Math.abs(v.y-30.176)>.01)return;
  for(const [x,z,Z] of deck)if(Math.abs(v.x-x)<.01&&Math.abs(v.z-z)<.01)v.z=Z;
 });
 const eave=part('216_216_204').material,lintel=part('132_120_108').material;
 slab('H2 soffit',eave,64.99,107.36,-95.31,-92.85,.14,()=>30.214,0,.28);
 slab('H2 soffit',eave,105.04,107.36,-92.79,-56.674,.14,()=>30.214,7.408);
 slab('H2 rear inset',0x9c9b95,78.818,90.364,-94.85,-91.81,.18,()=>30.245,0,.08);
 slab('H2 head',lintel,65.09,106.32,-94.72,-94.32,.78,()=>30.108,0,.27);
 slab('H2 sill',eave,70.27,98.06,-94.818,-94.345,.13,()=>26.038,0,.19);
 slab('H2 head',lintel,108.94,109.31,-79.94,-64.28,.78,()=>30.108,3.12);
 slab('H2 soffit',eave,64.696,99.05,-85.923,-82.98,.136,()=>30.213,0,.24);
 slab('H2 soffit',eave,96.78,99.05,-82.74,-57.06,.137,()=>30.213,5.104);
 slab('H2 head',lintel,67.35,98.76,-85.132,-84.813,.812,()=>30.114,0,.22);
 slab('H2 head',lintel,98.052,98.373,-84.64,-62.6,.812,()=>30.114,4.383);
 // Seat both open-terrace crossbeams in the skewed side eaves.
 reshape('180_180_168',v=>{
  if(v.y<30.03||v.y>30.25||v.z< -62.01||v.z> -58.67)return;
  if(v.x>104.56&&v.x<105.23)v.x-=1.36;
  if(v.x>112.36&&v.x<113.04)v.x+=.3;
 });
 // Keep the piers aligned with the sashes. The other row doubled
 // their widths and left a lone hanging pier over the west brickwork.
 cut(part('204_192_168'),[65,26,-85,102.38,30,-62.48],[103.21,26,-56.54,103.59,30,-56.25]);
 reshape('204_204_192',v=>{
  if(v.x<67||v.x>114||v.z< -95||v.z> -54.8)return;
  // At the open end the terrace is narrower than the eave.
  if(v.y>=26&&v.y<30.28){
   if(v.x>102.4&&v.x<102.9&&v.z> -55.4)v.x+=1.61;
   if(v.x>113.48&&v.z> -58&&v.z< -57.6)v.x-=.34;
   if(v.x>103.3&&v.x<103.71&&v.z> -60.9&&v.z< -60.45)v.x-=.13;
  }
  if(v.y>29.98&&v.y<30.01)v.y=30.102;
  if(v.y>26.02&&v.y<26.11)v.y=v.z> -62&&v.x>102?25.144:26.023;
 });
 // P25. Replace only the opaque infill between the four original
 // posts. Retain the frame, roof supports and lettering on the glass.
 cut(part('168_180_180'),[73.305,10.14,-68.06,76.488,12.29,-68.03],
  ...[73.276,76.524].map(x=>[x-.012,10.14,-69.87,x+.012,12.29,-68.068]));
 cut(part('108_132_144'),[73.08,12.52,-70.1,76.73,12.54,-67.84]);
 const glass=new MeshStandardMaterial({color:0xb0c5c1,transparent:true,opacity:.18,depthWrite:false});
 for(const x of [73.276,76.524])
  box('H2 shelter glass',glass,x-.008,x+.008,10.166,12.27,-69.882,-68.052);
 box('H2 shelter glass',glass,73.29,76.51,10.166,12.27,-68.054,-68.038);
 for(let i=0;i<3;i++){
  const x=73.096+i*1.208;
  box('H2 shelter glass',glass,x,x+1.2,12.522,12.538,-70.084,-67.852);
 }
 // P23–24 and P91. The red L and narrow white edges follow the grade
 // of the inset strip in the brick court. Stop before the tree bed.
 const route=[[86.03,10.1036],[87,10.076],[88.48,10.041],[90,9.985],
  [91.5,9.956],[93,9.923],[94.43,9.916],[96,9.857],[97.34,9.858]];
 for(let i=1;i<route.length;i++){
  const [x,y]=route[i-1],[X,Y]=route[i];
  const level=(u,v)=>y+(u-x)/(X-x)*(Y-y)+.013-(v+76.56)*(x>=94?.045:.016);
  slab('H2 court border',0xe2dcc7,x,X,-76.559,-75.957,.05,level);
  slab('H2 court paving',0xa74735,i===1?x+.058:x,X,-76.501,-76.015,.016,(u,v)=>level(u,v)+.005);
 }
 for(const [x,X,color,offset,z] of [[86.03,86.608,0xe2dcc7,0,-75.957],[86.088,86.55,0xa74735,.005,-76.015]]){
  slab('H2 court paving',color,x,X,z,-68.81,.039,
   (u,v)=>10.107-(u-86.03)*.017-Math.min(.01,(v-z)*.004)+offset);
 }
 // P91 and P24. The stone strip had no landing and dipped behind the
 // right stair cheek. Open its upper end at the door, preserve all treads.
 const head=-83.09,toe=-76.56,left=95.94,right=97.49;
 const ramp=z=>11-(z-head)*(11-9.882)/(toe-head);
 const granite=0xbcb8af,edge=0x785242;
 cut(part('108_84_60'),[95.25,10.1,-84.26,96.12,11.15,-82.19]);
 cut(part('72_48_48'),[95.24,10.1,-82.222,96.12,11.15,-82.18]);
 box('H2 stair return',edge,95.28,left,10.12,11.095,head,-82.208);
 for(const y of [10.412,10.656,10.912])
  box('H2 stair seam',0x483030,95.279,left,y-.005,y+.005,-82.208,-82.202);
 box('H2 landing',granite,95.267,right+.086,9.62,11,-84.233,head);
 slab('H2 ramp',granite,left,right,head,toe,.47,(_,z)=>ramp(z));
 for(let i=1;i<12;i++){
  const z=head+(toe-head)*i/12;
  slab('H2 ramp joint',0x89847d,left+.069,right-.069,z,z+.009,.008,(_,v)=>ramp(v)+.003);
 }
 // The second handrail follows the first at elbow height. Short returns
 // and round feet share one material and are batched with the exterior.
 const steel=new MeshStandardMaterial({color:0xcdd1ce,metalness:.38,roughness:.31});
 function pipe(x,z,y,Z,Y,r){
  const axis=new Vector3(0,Y-y,Z-z);
  const mesh=new Mesh(new CylinderGeometry(r,r,axis.length(),10),steel);
  mesh.name='H2 ramp rails';
  mesh.position.set(x,(Y+y)/2,(Z+z)/2);
  mesh.quaternion.setFromUnitVectors(new Vector3(0,1,0),axis.normalize());
  group.add(mesh);
 }
 for(const x of [left,right]){
  slab('H2 ramp kerb',edge,x-.073,x+.073,head,toe,1.42,(_,z)=>ramp(z)+.139);
  slab('H2 ramp coping',0x957363,x-.079,x+.079,head,toe,.033,(_,z)=>ramp(z)+.162);
  for(let i=0;i<6;i++){
   const z=head+.086+i*(toe-head-.286)/5,y=ramp(z);
   pipe(x,z,y+.156,z,y+.196,.057);
   pipe(x,z,y+.187,z,y+.898,.021);
  }
  for(const h of [.682,.897]){
   pipe(x,head,ramp(head)+h,toe,ramp(toe)+h,.024);
   pipe(x,toe,ramp(toe)+h,toe+.18,ramp(toe)+h,.024);
   if(x===right)pipe(x,-84.164,11+h,head,11+h,.024);
  }
  if(x===right){
   pipe(x,-84.164,11.15,-84.164,11.906,.023);
   pipe(x,-84.164,11.152,-84.164,11.194,.057);
  }else pipe(x,head,11.672,head,11.907,.023);
  pipe(x,toe+.18,ramp(toe)+.668,toe+.18,ramp(toe)+.912,.023);
  block(x-.075,x+.075,x===right?-84.23:head,toe+.18,9.48,12);
 }
 block(95.29,left,head,-82.208,9.65,11.62);
 surface(left,right,head,toe,9.53,11.24,(_,z)=>ramp(z));
 surface(94.97,right,-84.094,head,10.62,11.29,()=>11);
 block(95.3,right,-84.29,-84.209,9.48,12);
 box('H2 landing kerb',edge,right-.073,right+.073,9.52,11.16,-84.233,head);
 for(let i=1;i<grades.length;i++){
  const [a]=grades[i-1],[b]=grades[i],x=front(a),dx=front(b)-x;
  // Reuse the pink pavement and the tactile inserts by the gate.
  if(a>=-104.898&&a< -86)continue;
  const strip=(name,color,u,U,d,h)=>slab(name,color,x+u,x+U,a,b,d,(_,z)=>pavement(z)+h,dx);
  strip('H1 paving',brick,-.28,3.02,.62,0);
  strip('Kerb',curb,3.02,3.2,.32,.012);
  strip('Tactile path',0xd2a23e,1.39,1.66,.025,.009);
  for(let j=0;j<4;j++)strip('Tactile rib',0xeab94f,1.41+.065*j,1.445+.065*j,.012,.018);
 }
 // The base of the exported brick shell ends at y=1.528 even on the
 // descending grade. Close the opening under the projecting stair tower.
 slab('H2 plinth',0x857f75,106.31,107.16,-94.45,-89.7,1.61,()=>1.71,.93);
 slab('H2 plinth',0x857f75,106.57,107.44,-89.7,-73.4,1.61,()=>1.71,3.25);
 box('H2 plinth',0x857f75,97.9,107.16,.05,1.71,-94.51,-94.35);
 block(105.14,106.05,-100.24,-94.4,-.1,2.4);
 surface(103.4,124,-109,-25,-.1,2.65,(x,z)=>{
  const u=x-front(z);
  if(u>3.19||u<-.24)return;
  if(z< -100.2&&x<105.33)return Math.max(pavement(z),court(x));
  if(z>=-94.65&&z<=-48.2&&u<(z< -89.49?.962:.32))return null;
  return pavement(z);
 });

 // Rear alley from the end of 3H, then the diagonal parking bays and
 // the blue canopy visible against the neighbouring roofs in both photos.
 const lane=x=>-110.45+(x-65.2)*1.55/14.8,level=x=>1.68-(x-65.2)*.07/14.8;
 slab('H3 rear apron',0x565653,65.2,80,-110.45,-107.04,.84,level,0,1.55);
 slab('Kerb',curb,65.2,80,-107.23,-107.04,.24,x=>level(x)+.11,0,1.55);
 surface(65.2,80,-110.45,-105.49,.75,2.2,(x,z)=>{
  const d=z-lane(x);
  if(d>=0&&d<=3.41)return level(x)+(d>3.22?.11:0);
 });
 for(const [x,X,z] of [[77,80,-105.49],[80,98.2,-108.9],[98.2,105.33,-108.9]]){
  slab('H3 rear apron',0x565653,x,X,z,-94.4,.74,court);
  surface(x,X,z,-94.88,.05,2.25,court);
 }
 slab('H3 rear apron',0x565653,105.33,106.34,-99.9,-94.4,.35,()=>court(105.33));
 for(let i=0;i<=5;i++){
  const x=81.3+i*2.66;
  slab('Parking line',0xe7e0ca,x,x+.09,-99.46,-95.13,.03,()=>1.625,2.12);
  if(i<5)box('Parking stop',0x464642,x+2.28,x+3.88,1.61,1.74,-95.77,-95.58);
 }
 box('Parking line',0xe7e0ca,81.3,94.69,1.597,1.626,-99.55,-99.46);
 box('Rear shelter',0x537c94,91.3,98.36,4.13,4.31,-114.75,-109.16);
 for(const x of [91.53,98.13])for(const z of [-114.51,-109.4]){
  box('Shelter post',0x787b78,x-.074,x+.074,.62,4.13,z-.074,z+.074);
  block(x-.074,x+.074,z-.074,z+.074,.5,2);
 }

 // Use the same twig atlas as the other street trees. Keep the walking
 // strip between the trunks and the brick facade clear at every grade.
 const crowns=[];
 function tree(x,z,y,h,r){
  box('Edge tree trunk',0x594b3b,x-.125,x+.125,y-.65,y+h,z-.125,z+.125);
  block(x-.125,x+.125,z-.125,z+.125,y-.8,y+1);
  crowns.push(new DodecahedronGeometry(1,1).scale(r,r*1.24,r*.96).translate(x,y+h,z));
 }
 for(const z of [-87.6,-79,-70.5,-62,-53.6,-44.8,-36.2,-28]){
  const x=front(z)+2.59;
  slab('H2 topsoil',0x6e5e45,x-.46,x+.46,z-.62,z+.62,.06,(_,v)=>pavement(v)+.018);
  tree(x,z,pavement(z),4.95+.53*Math.sin(z),1.77+.17*Math.cos(z));
 }
 tree(74.72,-100.45,1.55,6.39,3.63);
 box('H2 topsoil',0x6e5e45,77,78.36,1.48,1.624,-104.07,-102.5);
 tree(77.63,-103.3,1.61,4.22,2.31);
 // Planted bank between the vehicle entrance and the parallel street.
 const bank=[[-47.6,6.66],[-40,6.57],[-34,5.36],[-29,4.16],[-24,2.75]];
 reshape('180_168_168',grade);
 for(let i=1;i<bank.length;i++){
  const [z,h]=bank[i-1],[Z,H]=bank[i],x=front(z),dx=front(Z)-x;
  const crest=(_,v)=>h+(H-h)*(v-z)/(Z-z);
  slab('Kerb',curb,x-6.86,x-6.56,z,Z,2.8,crest,dx);
  slab('H2 topsoil',0x6e5e45,x-6.56,x-.44,z,Z,2.8,
   (u,v)=>crest(u,v)-.08-(u-front(v)+6.56)*(crest(u,v)-1.95)/6.12,dx);
  slab('Kerb',curb,x-.44,x-.25,z,Z,.64,()=>1.95,dx);
 }
 const end=front(-24)-6.86;
 slab('Kerb',curb,end,end+6.61,-24.14,-23.96,1.05,u=>2.75-.8*(u-end)/6.61,.035);
 surface(108,121,-47.6,-24,.94,7.32,(x,z)=>{
  const u=x-front(z);
  if(u>=-7.06&&u<=-.06)return null;
 });
 for(const args of [[112.77,-43,4.8,6.04,2.41],[114.32,-38.12,4,5.21,2.77],
  [113,-33.75,4.21,5.7,2.88],[115.85,-28.73,2.78,4.62,2.47],[117,-25.92,2.52,3.71,1.92]])tree(...args);
 for(let j=0;j<22;j++){
  const z=-46.2+j;
  crowns.push(new DodecahedronGeometry(1,1).scale(.8,.47+.2*Math.sin(z),.78).translate(front(z)-1.17,2.23-(z+25)*.019,z));
 }
 const foliage=new Mesh(mergeGeometries(crowns),new MeshStandardMaterial({color:0x60723a,roughness:1}));
 foliage.name='Street trees';group.add(foliage);
 // Close the triangular gaps under the booth and bevel the granite lip
 // between the road and the upper apron. Use its grade in both directions.
 slab('Kerb',curb,89.98,92.35,-46.42,-46.12,.75,x=>7.74-(x-90)*.078);
 const lip=(x,z)=>7.21+(-45.91-z)*.84-(x-93.4)*.022;
 slab('Kerb',curb,92.35,94.72,-46.31,-45.91,.42,lip);
 surface(92.35,94.72,-46.31,-45.91,6.96,7.74,lip);

 // Pull the entire rounded planter end back behind the curved booth glass.
 // Preserve the arc, shortening only the straight run after the last shrub.
 for(const id of ['228_192_156','168_168_156','192_180_132']){
  reshape(id,(v,i)=>{
   if(id==='168_168_156')grade(v);
   if(v.x<60.9||v.x>91.81||v.z< -49.44||v.z> -46.62||v.y<8.63||v.y>13.95)return;
   const shift=Math.min(3.04,Math.max(0,(v.x-84.31)*.5));
   v.x-=shift;v.y+=.1*shift;
   // The sidewall's bottom edge must meet the lower carriageway.
   if(id==='228_192_156'&&i<284&&i%4<2)v.y-=1.55;
  });
 }

 // Stand both complete trees at the original planting points. Retire only
 // the two old placeholder forks, preserving bicycle racks and undergrowth.
 cut(part('72_60_48'),[78.32,10,-66.76,79.4,14.3,-65.88],[78.44,10,-81.2,79.73,14.26,-80.51]);
 const trees=[
  [82.937,12.606,-79.314,77.84,10.25,-81.68,.54,.44],
  [79.562,12.494,-61.246,78.612,10.12,-66.224,.83,.83]
 ];
 function plant(v,[x,y,z,X,Y,Z,width,depth]){
  const t=Math.min(1,Math.max(0,v.y-y));
  v.set(X+(v.x-x)*(1+(width-1)*t),Y+(v.y-y)*1.27,Z+(v.z-z)*(1+(depth-1)*t));
 }
 reshape('84_72_72',(v,i)=>{
  if(i>=106930&&i<119510)plant(v,trees[+(i>=113220)]);
 });
 for(const [t,id,start] of [[0,'120_60_48',10108],[1,'108_84_60',2214]]){
  reshape(id,(v,i)=>{if(i>=start&&i<start+722)plant(v,trees[t]);});
 }
 for(const [,,,x,y,z] of trees)block(x-.2,x+.2,z-.2,z+.2,y-.4,y+1);

 // Raise the existing stair cheeks without touching the sixteen treads.
 const slope=(12.878-10.654)/(70.53-64.378);
 reshape('156_132_120',(v,i)=>{
  if(i>=96&&i<736&&v.y>12.82-(v.x-64.378)*slope)v.y+=.36;
 });
 const stone=0xb18e7f,cap=0xc8a898;
 for(const [z,d] of [[-78.704,-1],[-70.036,1]]){
  // P22: the north planter returns on the stair cheek, clear of the lane.
  const shift=d<0 ? .28 : 0;
  const coping=box('H2 stair coping',cap,64.17+shift,70.74,12.126-shift*slope/2,12.212-shift*slope/2,z-.17,z+.17);
  coping.rotation.z=-Math.atan(slope);
  const end=z+d*1.35;
  box('H2 landing cheek',stone,64.1+shift,64.38+shift,12.01,13.24,Math.min(z,end)-.14,Math.max(z,end)+.14);
  box('H2 landing coping',cap,64.07+shift,64.4+shift,13.24,13.326,Math.min(z,end)-.17,Math.max(z,end)+.17);
  const edge=z+d*.138;
  box('H2 raised bed',stone,64.38,66.54,10.28,12.66,Math.min(edge,end),Math.max(edge,end));
  box('H2 topsoil',0x6e5e45,64.39,66.48,12.66,12.69,Math.min(edge,end)+.03,Math.max(edge,end)-.03);
  block(64.1+shift,66.54,Math.min(z,end)-.14,Math.max(z,end)+.14,10.28,13.2);
 }
 const crown=new IcosahedronGeometry(1,1),leaves=new MeshStandardMaterial({color:0x52673a,roughness:1});
 for(const [x,y,z,r] of [[65,13.1,-79.58,.85],[65.8,12.98,-79.44,.73],[65.1,13.05,-69.22,.86],[66.2,12.82,-69.21,.84],
  [84.9,10.48,-48.02,.95],[85.94,10.3,-48.16,.89],[87.05,10.25,-47.93,.98],[87.94,10.12,-48.13,.7]]){
  const shrub=new Mesh(crown,leaves);shrub.name='H2 planter shrub';
  shrub.position.set(x,y,z);shrub.scale.set(r,.78*r,.93*r);group.add(shrub);
 }

 // P23–24. Two vehicles point towards the trees. Retire the block car
 // from its four original batches, not the fence and the bicycle stands.
 for(const id of ['48_48_48','168_180_180','72_96_96','144_60_72'])
  cut(part(id),[83.35,10.05,-73.01,85.36,11.74,-68.52]);
 const fixed=details(model,null),panel=fixed.box,{sign}=fixed,east=Math.PI/2;
 courtyardWindows(panel);
 const cars=[];
 for(const [x,y,z,suv,paint] of [[81.02,10.127,-71.43,true,0x343640],[84.35,10.078,-70.91,false,0x262933]]){
  for(const g of parkedCar(suv,paint))
   cars.push(g.rotateY(-east).translate(x,y,z));
  const h=y+.46+(suv?.075:0);
  for(const d of [-1,1])
   sign(x,h,z+d*2.412,d<0?Math.PI:0,.514,.113,suv?'157가 2672':'136나 0453',0x1b2532,0xe2e3de);
  block(x-.94,x+.94,z-2.35,z+2.35,y-.45,y+1.65);
 }
 const parked=new Mesh(mergeGeometries(cars),new MeshStandardMaterial({vertexColors:true,side:DoubleSide,metalness:.25,roughness:.285}));
 parked.name='H2 parked cars';group.add(parked);

 // Keep the nosings parallel to the surveyed treads, including the
 // slight skew of the main entrance against the lines of the court.
 for(const [z,y] of [[-82.274,10.35],[-82.59,10.51],[-82.902,10.67],[-83.218,10.838],[-83.534,11]]){
  panel(0x6f6c63,91.202,95.214,z-.066,z-.026,y-.002,y+.004).rotation.y=-.007;
  for(let x=92.157;x<95;x+=1.036)
   panel(0x8c877f,x,x+.006,z-.29,z-.033,y-.005,y+.002);
 }
 for(let i=0;i<3;i++){
  const x=91.407+i*1.78;
  panel(0x494b4d,x-.164,x+.164,-83.867,-83.642,13.795,13.832);
  panel(0xfef6cf,x-.121,x+.121,-83.842,-83.666,13.79,13.796);
 }

 // Match the soil and court at the inside of the curved kerb. The two
 // original triangulations shared the same edge well outside the bed.
 for(const id of ['96_96_72','168_144_108'])reshape(id,v=>{
  if(v.x<93.9||v.x>95.13||v.y<8.6||v.y>9.13)return;
  if(Math.abs(v.z+61.496)<.01)v.set(93.12,8.753,-61.468);
  if(Math.abs(v.z+61.54)<.01)v.set(93.29,8.746,-61.49);
  if(Math.abs(v.z+63)<.01)v.set(93.22,8.965,-63);
  if(Math.abs(v.z+64.64)<.01)v.set(93.05,9.159,-64.48);
 });
 // Extend only the underside of each coping stone to meet the sloping
 // footway. Twenty vertices per block, followed by the four end vertices.
 reshape('240_204_192',(v,i)=>{
  if(i>=160&&i<584&&(i%20>=12||i>=582))v.y-=.37;
 });

 // R24. The stone is set into a dense bed with a slightly inclined face.
 const face=.327;
 sign(92.05,10.74,-60.971,face,1.427,.227,'동 양 미 래 대 학 교',0x413730);
 sign(92.05,10.451,-60.971,face,1.297,.127,'DONGYANG MIRAE UNIVERSITY',0x51473e);
 const shrubs=[];
 function shrub(x,y,z,w,h,d){
  shrubs.push(crown.clone().scale(w,h,d).translate(x,y,z));
 }
 for(let i=0;i<20;i++){
  const x=83.9+i*.455;
  shrub(x,10.3-(x-84)*.085,-61.21+.125*Math.sin(i*2),.68,.59+.115*Math.sin(i),.69);
 }
 for(let i=0;i<13;i++){
  const z=-61.94-.51*i,x=92.66-.19*i;
  shrub(x,9.886+.055*i,z,.63+.11*Math.sin(i*1.3),.52+.06*Math.cos(i),.69);
 }
 for(const [x,y,z] of [[87.35,9.88,-63.45],[84.97,10.04,-64.11]]){
  panel(0x514738,x-.064,x+.064,z-.073,z+.073,y-.12,y+1.89);
  shrub(x,y+.218,z,.83,.444,.87);
  for(let i=0;i<3;i++){
   const a=i*2+x;
   shrub(x+.47*Math.sin(a),y+.96+i*.36,z+.44*Math.cos(a),.9-.12*i,.4,.79-.095*i);
  }
 }

 // R24. Recess the triangulated embankment behind a continuous granite
 // return. Keep the curved kerb, red footway and 1H plaza above it.
 reshape('156_156_156',v=>{
  if(v.x>67.69&&v.x<93.81&&v.z>=-38.31&&v.z< -36.91&&v.y>6.5&&v.y<12.93){
   if(v.z< -37.1)v.y=6.28;
   else if(v.x>87.9)v.y=Math.min(v.y,12.72);
  }
 });
 const cladding=part('192_168_156').material,shade=0x76625c;
 box('H1 ramp return',cladding,67.68,93.807,6.028,12.925,-38.316,-36.934);
 box('H1 ramp coping',cladding,67.692,93.83,12.842,12.933,-38.41,-36.93);
 for(let i=0;i<=20;i++){
  const x=67.83+1.29*i;
  panel(shade,x,x+.013,-38.322,-38.314,6.31,12.843);
 }
 for(let y=6.575;y<12.8;y+=.785){
  panel(shade,67.685,93.815,-38.323,-38.314,y,y+.013);
  panel(shade,93.803,93.815,-38.322,-36.94,y,y+.013);
 }
 block(67.688,93.807,-38.316,-36.93,6,12.66);
 // Deep portal trim, two-lane fascia and the joints in the facing above.
 box('H1 parking fascia',cladding,67.704,67.788,10.614,12.934,-46.648,-38.275);
 box('H1 parking return',cladding,67.704,67.788,8.634,10.614,-39.701,-38.275);
 for(let i=1;i<9;i++){
  const z=-46.218+.942*i;
  panel(shade,67.783,67.794,z,z+.014,z>-39.68?9.14:10.62,12.934);
 }
 for(let i=-2;i<4;i++)
  panel(shade,67.783,67.794,i<=0?-39.682:-46.63,-38.303,10.614+i*.58,10.629+i*.58);
 panel(0x1f2840,67.706,67.904,-46.19,-39.665,9.824,10.622);
 for(const z of [-39.73,-46.125]){
  panel(0x615855,67.71,68.12,z-.089,z+.089,7.44,9.83);
  for(let i=0;i<5;i++)
   panel(0xe3ad50,68.118,68.131,z-.086,z+.086,7.61+i*.24,7.726+i*.24);
 }
 panel(0x2d3032,67.725,68.11,-46.123,-39.756,9.748,9.825);
 panel(0x141b21,67.69,67.741,-46.02,-39.85,7.52,9.742);
 for(const z of [-42.985,-45.87,-40.017])
  panel(0x313940,67.736,67.758,z-.057,z+.057,7.512,9.762);
 for(const z of [-41.424,-44.477]){
  panel(0xc7c4ac,67.906,68.006,z-.62,z+.62,9.732,9.748);
  sign(67.916,10.202,z,east,2.25,.441,z< -43?'Ⓟ   주차   ↑':'↓   출차   Ⓟ',0xeff1f2);
 }
 // Follow the actual crest of each parapet. The grade is not linear,
 // so a constant-height cap would float at the curved vehicle entrance.
 const retaining=part('132_132_132'),positions=retaining.geometry.attributes.position;
 for(const side of [-1,1]){
  const crest=new Map();
  for(let i=0;i<positions.count;i++){
   p.fromBufferAttribute(positions,i).applyMatrix4(retaining.matrixWorld);
   if(p.x<67.69||p.x>90.01||p.y<6||p.y>11.1||Math.abs(p.z-(side<0?-46.23:-39.65))>.09)continue;
   if(!crest.has(p.x)||p.y>crest.get(p.x).y)crest.set(p.x,p.clone());
  }
  const row=[...crest.values()].sort((a,b)=>a.x-b.x);
  for(let i=1;i<row.length;i++){
   const a=row[i-1],b=row[i],x=a.x,X=b.x,z=a.z+side*.119;
   slab('H1 garage lining',cladding,x,X,a.z-side*.006-.018,a.z-side*.006+.018,a.y-5.9,u=>a.y+(b.y-a.y)*(u-x)/(X-x),0,b.z-a.z);
   slab('H1 parking coping',cladding,x,X,z-.168,z+.168,.089,u=>a.y+.075+(b.y-a.y)*(u-x)/(X-x),0,b.z-a.z);
   const bottom=7.591-.032*(x-68);
   if(a.y<bottom+.22)continue;
   const at=a.z-side*.026;
   panel(shade,x-.008,x+.008,at-.006,at+.006,bottom-.16,a.y);
   if(i%3===0&&a.y>bottom+.43){
    panel(0x686663,x-.104,x+.104,at-.027,at+.027,bottom+.204,bottom+.382);
    panel(0xd8d2bc,x-.069,x+.069,at-.03,at+.03,bottom+.243,bottom+.328);
   }
  }
 }
 // The guard kiosk's existing rounded glazing is a 24-sided ellipse.
 for(let k=0;k<12;k++){
  const a=k*Math.PI/6;
  const x=90.32+1.064*Math.cos(a),z=-47.64+.849*Math.sin(a);
  panel(0xb8b6af,x-.023,x+.023,z-.023,z+.023,8.593,9.639);
 }
 const roof=fixed.part(new CylinderGeometry(.31,1.238,.315,24),0x604e49,90.32,10.139,-47.64);
 roof.scale.z=.806;
 for(const y of [8.357,9.58,9.893]){
  const band=fixed.part(new CylinderGeometry(1.121,1.121,.061,24),0xb0afaa,90.32,y,-47.64);
  band.scale.z=.81;
 }
 const kiosk=.76;
 panel(0x424647,90.787,91.354,-46.99,-46.895,8.406,9.564).rotation.y=kiosk;
 sign(91.11,9.438,-46.902,kiosk,.507,.155,'주차장 이용안내',0xffffff,0x20365a);
 sign(91.11,8.905,-46.902,kiosk,.507,.888,'차단기 앞\n일시 정지\n\n서행 운전\n\n보행자 주의',0x394555,0xd3d9d9);
 // Carry the low evergreen hedge down the slope and around the booth.
 for(let i=0;i<37;i++){
  const x=68.1+i*.55,y=12.63-Math.min(16,x-68)*.146-Math.max(0,x-84)*.111;
  shrub(x,y,-47.32+.152*Math.cos(i),.78,.533+.089*Math.sin(2*i),.758);
  shrub(x,y-.11,-48.576+.124*Math.sin(i),.852,.54+.13*Math.cos(i),.741);
 }
 const planting=new Mesh(mergeGeometries(shrubs),leaves);
 planting.name='H2 planter shrub';group.add(planting);
 fixed.finish();
}
