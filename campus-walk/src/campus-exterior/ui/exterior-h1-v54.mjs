import {CylinderGeometry,Mesh,MeshStandardMaterial,SphereGeometry,Vector3} from 'three';

// R12, R36, R39. The two surveyed edges stop several metres apart behind
// the shelter. Follow both grades up to the wall at the vehicle entrance.
function frontage(model,{box,group,block,surface}){
 const globe=new SphereGeometry(1,8,5);
 const leaves=[0x455630,0x596637].map(color=>new MeshStandardMaterial({color,roughness:1}));
 function shrub(x,y,z,r,i){
  const m=new Mesh(globe,leaves[i%2]);
  m.name='Library hedge';m.scale.set(r,r*(.77+.15*Math.cos(i*7)),r*.9);
  m.position.set(x,y+r*.32,z);m.rotation.y=i*2.4;group.add(m);
 }
 // [x, bank z, bank height, street z, street height]
 const bed=[
  [69.61,-.02,1.27,.08,1.27],[72,-2.25,1.34,-1.27,1.3],
  [75,-5,1.34,-2.95,1.33],[76.4,-6.08,1.51,-3.73,1.37],
  [78,-7.28,2.11,-4.61,1.42],[81,-9.5,2.43,-6.29,1.54],
  [84,-11.72,2.76,-7.98,1.64],[85.66,-12.93,2.75,-8.93,1.82],
  [87,-13.94,2.71,-9.7,1.82],[90,-16.16,3.02,-11.43,1.84],
  [92.64,-18.1,3.31,-13.26,1.92],[93.45,-18.7,3.4,-13.84,1.93],
  [96,-20.48,3.58,-15.65,2],[98.28,-21.98,3.35,-16.77,2.18]
 ];
 for(let i=1;i<bed.length;i++){
  const a=bed[i-1],b=bed[i],x=a[0],X=b[0];
  const soil=box('exterior_96_96_72@1',0x606048,x,X,-.22,0,-.5,.5);
  const p=soil.geometry.attributes.position;
  for(let j=0;j<p.count;j++){
   const end=p.getX(j)>0?b:a,k=p.getZ(j)>0?3:1;
   p.setZ(j,end[k]);p.setY(j,end[k+1]+p.getY(j));
  }
  soil.geometry.computeVertexNormals();
  const count=Math.ceil((X-x)/.87);
  for(let j=0;j<count;j++){
   const t=(j+.5)/count,f=.4+.23*Math.sin(3*i+5*j);
   const [,z,y,Z,Y]=a.map((v,k)=>v+t*(b[k]-v));
   shrub(x+t*(X-x),y+(Y-y)*f,z+(Z-z)*f,.53+.16*Math.sin(i+j*2),i+j);
  }
  surface(x,X,b[1]-.2,a[3]+.2,.8,4,(u,v)=>{
   const t=(u-x)/(X-x);
   if(v>=a[1]+t*(b[1]-a[1])-.2&&v<=a[3]+t*(b[3]-a[3])+.2)return null;
  });
 }
 // V02 1.5–6 s and E181248. A clipped hedge on a low kerb follows the
 // rising path. Lower only the outer lip of the old raised soil bank.
 const bank=model.getObjectByName('exterior_96_96_72@1');
 const pos=bank.geometry.attributes.position,local=bank.matrixWorld.clone().invert(),pt=new Vector3();
 const rise=z=>.441+.038*z;
 for(let i=0;i<pos.count;i++){
  pt.fromBufferAttribute(pos,i).applyMatrix4(bank.matrixWorld);
  if(pt.x<43.92||pt.x>44.59||pt.z< -3.22||pt.z>8.1||pt.y<.73||pt.y>1.06)continue;
  pt.y=rise(pt.z)+.022;
  pt.applyMatrix4(local);
  pos.setXYZ(i,pt.x,pt.y,pt.z);
 }
 pos.needsUpdate=true;
 bank.geometry.computeBoundingSphere();
 const stone=model.getObjectByName('exterior_180_144_132@1').material;
 const curb=box('H1 planting edge',stone,44.117,44.373,.182,.442,-3.21,8.08);
 curb.position.y+=.038*curb.position.z;
 curb.rotation.x=-Math.atan(.038);
 block(44.12,45.13,-3.21,8.08,.1,1.5);
 for(let i=0;i<18;i++){
  const z=-3.19+i*.621,h=rise(z);
  // Let the hedge return behind the trunk at the gate.
  const x=i>=13&&i<=15?44.88:44.331+.032*Math.cos(i*7);
  const bush=box('Library hedge',leaves[i%2],x,x+.706,h-.02,h+.579+.043*Math.sin(i*2),z,z+.637);
  bush.rotation.x=-.038;
 }
 // The boundary wall starts at the banner post and follows the two
 // bends in the surveyed verge. Its far end is obscured by trees.
 const wall=[[44.17,8.397,2.79],[50.18,7.912,2.85],[57.62,5.79,3.006]];
 for(let i=1;i<wall.length;i++){
  const [x,z,y]=wall[i-1],[X,Z,Y]=wall[i];
  const w=Math.hypot(X-x,Z-z),a=Math.atan2(z-Z,X-x);
  const u=(x+X)/2,v=(z+Z)/2,h=(y+Y)/2;
  const pieces=[[stone,.117,.57,h],[0x726560,.153,h,h+.064]];
  for(let j=1;j<=4;j++)pieces.push([0x726560,.12,h-j*.421,h-j*.421+.012]);
  for(const [color,d,lo,hi] of pieces){
   const panel=box('H1 gate wall',color,u-w/2-.018,u+w/2+.018,lo,hi,v-d,v+d,a);
   panel.rotation.order='YXZ';panel.rotation.z=Math.atan2(Y-y,w);
  }
  surface(x-.18,X+.18,Z-.36,z+.36,.1,3,(u,v)=>{
   if(Math.abs(v-z-(u-x)*(Z-z)/(X-x))<.355)return null;
  });
 }
 // The white survey slab extends beyond the end of the library deck.
 // Bed the exposed tree roots on the same side as the original planter.
 box('H1 paving',0xc4aba0,7.31,14.15,-.12,.042,.82,5.54);
 box('H1 planting edge',0xaba79d,7.31,14.15,-.05,.46,5.54,5.72);
 box('H1 coping',0xc4bdb1,7.29,14.17,.46,.53,5.52,5.74);
 box('exterior_96_96_72@1',0x606048,7.31,14.15,-.08,.32,5.72,8.36);
 block(7.31,14.15,5.54,8.36,-.3,1.2);
 for(let j=0;j<7;j++)shrub(7.84+j*.96,.32,6.28,.55,j);
 // Back of the curved seating area, between the bench and the boundary wall.
 for(let j=0;j<22;j++)shrub(17.35+j*.49,.9,10.81,.52+.11*Math.sin(j*1.7),j);
}

// V02 1–8 s. The folded gates park against the banner supports. Keep the
// sloping tactile route and the break that leads out to the terrace clear.
function gateApproach({box,block,group}){
 const steel=0xaba79d,trim=0x606660;
 for(const [x,z,y,n,edge] of [[36.97,9.008,.541,12,38.25],[42.856,8.429,.666,7,43.607]]){
  for(let i=0;i<n;i++){
   const u=x+i*.111;
   box('H1 folded gate',steel,u,u+.048,y+.044,y+1.258,z-.154,z+.154);
  }
  for(const h of [.049,1.234])box('H1 gate rail',trim,x,edge,y+h,y+h+.04,z-.18,z+.18);
  block(x,edge,z-.166,z+.166,.02,2);
 }
 // V02 7.5–9.5 s. The artwork consists of solid weathered half discs.
 // The spacing between the plates is estimated from the oblique view.
 box('H1 sculpture bed',0x606048,36.14,38.673,.05,.505,4.835,7.398);
 box('H1 bed edge',0xaaa293,38.673,38.74,.064,.524,4.81,7.42);
 const rust=new MeshStandardMaterial({color:0x743b32,roughness:.47,metalness:.22});
 const arc=new CylinderGeometry(1,1,.048,28,1,false,-Math.PI/2,Math.PI).rotateX(-Math.PI/2);
 for(const [x,z,r,h,angle] of [[37.247,5.177,.959,1.17,0],[37.99,6.116,.917,1.423,Math.PI/2],[37.114,6.705,.994,1.064,0]]){
  const plate=new Mesh(arc,rust);
  plate.name='H1 terrace sculpture';
  plate.position.set(x,.498,z);plate.scale.set(r,h,1);plate.rotation.y=angle;
  group.add(plate);
 }
 box('H1 sculpture plate',steel,38.235,38.42,.506,.639,4.959,5.096);
 box('H1 sculpture caption',trim,38.226,38.43,.639,.65,4.951,5.103);
 for(const z of [5.009,6.09,7.171]){
  box('H1 belt stand',steel,38.401,38.612,.505,.536,z-.106,z+.106);
  box('H1 belt post',steel,38.491,38.523,.536,1.409,z-.016,z+.016);
  box('H1 post cap',trim,38.478,38.536,1.338,1.46,z-.032,z+.032);
 }
 box('H1 guard ribbon',0xc6444b,38.501,38.515,1.366,1.43,5.037,7.143);
 block(36.14,38.74,4.81,7.42,0,1.9);
}

// Keep the terrace planter, its shrubs and the sculpture beside the approach
// together on the edge of the paving, clear of both door axes.
function fitApproach(model,library,{box,block,cut}){
 const p=new Vector3();
 cut(library.getObjectByName('geometry_167_6'),[37.95,.09,4.95,40.1,1.85,7.21]);
 for(const id of ['82_6','83_6','168_6','169_6','170_6']){
  const mesh=library.getObjectByName('geometry_'+id);
  const g=mesh.geometry,pos=g.attributes.position,inv=mesh.matrixWorld.clone().invert();
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
   if(p.x<36.2||p.z<1.14||p.z>3.05)continue;
   // Leave clearance on the west side for the library terrace door.
   p.x=36.1+(p.x-36.23)*.6;
   p.y+=.33;
   p.applyMatrix4(inv);
   pos.setXYZ(i,p.x,p.y,p.z);
  }
  pos.needsUpdate=true;
  g.computeBoundingBox();g.computeBoundingSphere();
 }
 // Remove the duplicate low hedge in the older exterior export.
 for(const color of ['84_96_72','108_120_84','96_108_84']){
  cut(model.getObjectByName('exterior_'+color+'@1'),[36.05,.14,1.56,40.36,.69,2.24]);
 }
 box('H1 terrace bed foot',0xaaa293,36.1,38.62,.04,.36,1.54,2.64);
 block(36.1,38.62,1.54,2.64,0,1);
 // Keep the central aisle open between the window seats and the four
 // shared tables. The terrace door has a projecting jamb on either side.
 for(const x of [33,35.69])block(x,x+.2,1.25,2.15,-.23,1.23);
 block(14.62,33.1,1.39,1.96,-.23,.74);
 for(let x=15.78;x<31;x+=2.8)block(x,x+.9,2.08,3.23,-.23,.74);
 for(let x=15.33;x<33;x+=5.6)block(x,x+4.2,4.47,6.57,-.23,.74);
 for(const x of [16.88,26.88])block(x,x+7.5,6.73,7.62,-.23,.74);
 block(14.06,14.29,1.61,8.61,-.23,1.6);
 block(14.06,36.85,8.42,8.61,-.23,1.6);
}

// R01/R12/R33/R36 and P27/P29. The library and the two H1 wings have
// different floor pitches. Follow the existing window and louvre levels.
function streetElevations(model,{box,group}){
 const graphite=model.getObjectByName('exterior_72_84_84@1').material;
 const alloy=model.getObjectByName('exterior_168_180_180@1').material;
 // Continuous lower reveal, projecting drip sill and folded leading edge
 // of the sun screen. The plaza side faces -Z.
 function bay(x,X,z,sill,edge,head){
  const d=edge<z?-1:1;
  const s=z+d*.055;
  box('Recess below glazing',graphite,x,X,sill-.113,sill-.018,s-.071,s+.071);
  box('Folded sill',alloy,x-.015,X+.015,sill-.04,sill+.008,s-.123,s+.123);
  if(head){
   box('Shade fascia',graphite,x-.025,X+.025,head-.072,head+.038,edge-.032,edge+.032);
   box('Shade cap',alloy,x-.03,X+.03,head+.038,head+.061,edge-.042,edge+.042);
  }
 }
 for(const [sill,head] of [[4.848,7.604],[9.168,11.924],[13.496,16.316],[17.92,20.732],[22.336,25.148]]){
  bay(7.37,36.578,1.01,sill,1.79,head);
  if(sill<13)continue;
  for(const [frame,edge,end] of [[37.018,37.84,.612],[-.654,-1.43,-21.772]]){
   const start=sill<14&&frame>0?-10.076:-27.524;
   box('Library return fascia',graphite,edge-.032,edge+.032,head-.072,head+.038,start,end);
   box('Library return sill',alloy,frame-.155,frame+.155,sill-.04,sill+.008,start,end);
  }
 }
 for(const [sill,head] of [[4.16,6.964],[8.52,11.18],[12.76,15.668],[17.424,22.444]])
  bay(44.946,75.506,-6.886,sill,-6.17,head);
 for(const [x,sill,head] of [[83.538,5.472,7.692],[83.538,9.944,12.164],[83.538,14.496,16.836],
  [75.154,19.208,21.548],[62.874,23.92,26.26],[62.874,28.632,30.972],[62.874,33.352,35.684],[62.874,38.064,40.404]])
  bay(x,93.482,-19.014,sill,-18.29,head);
 for(const [sill,head] of [[14.32,0],[18.216,20.86],[22.12,24.756],[26.024,28.652],[29.92,32.556],[33.824,36.46],[37.728,40.364]]){
  bay(78.45,93.298,-37.182,sill,-37.87,head);
  for(const [x,X] of [[65.306,67.698],[71.13,73.21],[75.794,76.754]])bay(x,X,-37.182,sill,-37.87,0);
 }
 // The two round plaza corner sections are already in the shell.
 const post=new CylinderGeometry(.168,.168,1,12);
 for(const [x,z,base,top] of [[93.84,-36.98,12.92,41.81],[93.84,-19.1,3.24,41.81],
  [75.78,-7.025,3.97,24.68],[44.65,-7.02,3.4,24.68],[36.85,.87,3.545,26.77],
  [7.17,.87,3.29,26.77],[-.50,-27.81,12.96,26.77],[36.85,-27.81,12.96,26.77]]){
  const corner=new Mesh(post,graphite);
  corner.name='Rounded curtain wall corner';corner.scale.y=top-base;
  corner.position.set(x,(base+top)/2,z);group.add(corner);
 }
 for(const [x,z,top] of [[37.01,.87,26.77],[44.49,-7.02,24.68]])
  box('Entrance stone return',alloy,x-.085,x+.085,3.38,top,z-.42,z+.035);
}

export function fitHall1(model,tools){
 const {box,cut,block}=tools;
 streetElevations(model,tools);
 // R01, V02. The old library plan extends over the outdoor tactile path.
 // Stop at the side facade and leave the registered door frame at z=-10.98.
 const library=model.getObjectByName('DMU_FLOOR_lib-1f');
 fitApproach(model,library,tools);
 frontage(model,tools);
 gateApproach(tools);
 // The exterior plinth at y=.002 spans the first-floor stairwell. Cut
 // only its concealed horizontal patch below the descending flight.
 cut(model.getObjectByName('exterior_192_192_192@1'),[80.23,-.004,-33.526,81.75,.009,-30.29]);
 const approach=[36.79,.02,-9.57,43.66,3.10,1.36];
 for(const name of ['geometry_96_6','geometry_98_7'])cut(library.getObjectByName(name),approach);
 for(const name of ['overhead_86_1','geometry_94_7','geometry_95_7'])
  cut(library.getObjectByName(name),approach,[14.10,3.025,1.24,40.85,3.10,8.76]);
 // Street windows face +Z. Trim only the outside copy of the plan (R12, R36).
 for(const name of ['geometry_42_1','geometry_43_1','overhead_33']){
  const skin=model.getObjectByName('v42-hall1-plaza-outside-'+name);
  if(skin)cut(skin,[82.01,13.49,-19.15,91.36,16.59,-18.68],
   [43.61,13.49,-7.12,73.86,16.59,-6.93]);
 }

 // P29. Retaining edge between the hose connections and the round planter.
 box('H1 plaza parapet',0xc7ae9e,67.68,68.026,12.86,13.97,-47.41,-36.99);
 box('H1 coping',0xb19b90,67.66,68.046,13.97,14.04,-47.43,-36.99);
 block(67.66,68.046,-47.43,-36.99,12.55,14.04);

 // P27/P28. Match the front rail and both planter edges. The right bay
 // (x=39.71..41.06) stays open at the head of the existing stair.
 const frame=0x606660,glass=new MeshStandardMaterial({
  color:0x7fa9a6,transparent:true,opacity:.29,depthWrite:false,roughness:.45
 });
 const front=-33.53,back=-30.36,top=15.48;
 for(const x of [35.39,39.67,41.08]){
  for(const z of [front,back])box('H1 parking post',frame,x-.047,x+.047,12.92,top,z-.047,z+.047);
  box('H1 parking rafter',frame,x-.043,x+.043,top,top+.085,front-.12,back+.12);
 }
 for(const z of [front,back])box('H1 parking header',frame,35.34,41.13,top-.1,top,z-.04,z+.04);
 box('H1 parking frontglass',glass,35.44,39.62,13.16,top-.1,front-.012,front+.012);
 block(35.34,39.72,front-.05,front+.05,12.5,top);
 for(const x of [35.39,41.08]){
  box('H1 parking sideglass',glass,x-.012,x+.012,12.93,top,front+.047,back-.047);
  block(x-.05,x+.05,front-.05,back+.05,12.5,top);
 }
 box('H1 parking rear sideglass',glass,35.44,41.03,12.93,top-.1,back-.012,back+.012);
 block(35.34,41.13,back-.05,back+.05,12.5,top);
 box('H1 parking roof sideglass',glass,35.18,41.28,top+.085,top+.12,front-.2,back+.2);
}
