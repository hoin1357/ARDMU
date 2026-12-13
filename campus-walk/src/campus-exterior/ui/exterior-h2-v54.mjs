import {CylinderGeometry, DodecahedronGeometry, Float32BufferAttribute, IcosahedronGeometry, Mesh, MeshStandardMaterial, Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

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
 // by more than four metres at the corner. Keep the two outer wings,
 // re-seat the inner L on the actual window lines and close its soffit.
 reshape('216_216_204',v=>{
  if(v.y<30.19||v.y>30.48)return;
  if(Math.abs(v.x-97.232)<.01&&Math.abs(v.z+80.106)<.01)v.set(96.78,v.y,-82.74);
  if(Math.abs(v.x-64.904)<.01&&Math.abs(v.z+83.93)<.01)v.z=-82.966;
  if(Math.abs(v.x-64.696)<.01&&Math.abs(v.z+83.954)<.01)v.z=-82.967;
  if((Math.abs(v.x-98.84)<.01&&Math.abs(v.z+82.186)<.01)||
     (Math.abs(v.x-99.048)<.01&&Math.abs(v.z+82.162)<.01))v.set(99.05,v.y,-85.684);
 });
 const eave=part('216_216_204').material,lintel=part('132_120_108').material;
 slab('H2 soffit',eave,64.696,99.05,-85.923,-82.98,.136,()=>30.213,0,.24);
 slab('H2 soffit',eave,96.78,99.05,-82.74,-57.06,.137,()=>30.213,5.104);
 slab('H2 head',lintel,67.35,98.76,-85.132,-84.813,.812,()=>30.114,0,.22);
 slab('H2 head',lintel,98.052,98.373,-84.64,-62.6,.812,()=>30.114,4.383);
 // Keep the piers aligned with the sashes. The other row doubled
 // their widths and left a lone hanging pier over the west brickwork.
 cut(part('204_192_168'),[65,26,-85,102.38,30,-62.48]);
 reshape('204_204_192',v=>{
  if(v.y>29.98&&v.y<30.01&&v.x>67&&v.x<102.38&&v.z> -85&&v.z< -62.48)v.y=30.102;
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
}
