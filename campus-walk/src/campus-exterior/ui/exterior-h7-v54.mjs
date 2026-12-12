import {BufferGeometry,Color,CylinderGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,SphereGeometry} from 'three';

export function fitHall7(model,{box,cut,group,surface,block}){
 const exterior=model.getObjectByName('DMU_EXTERIOR');
 const skin=rgb=>exterior.getObjectByName('exterior_'+rgb+'@1');
 // 16:11:13, 16:11:30 and V13. The low soffit starts behind the tower
 // over the landing. Keep the existing stair treads and their walking surface.
 for(const rgb of ['72_72_72','204_204_204'])
  cut(skin(rgb),[-162.53,18.82,-136.81,-157.08,19.08,-130.55]);
 cut(skin('204_204_192'),[-162.36,17.64,-136.8,-160.99,18.87,-132.18]);
 const x=-161.91,z=-133.04,stone=0xc9c6b8,frame=0x576367;
 const hoop=new MeshStandardMaterial({color:frame,roughness:.85});
 const concrete=new MeshStandardMaterial({color:stone,roughness:.9});
 const glass=new MeshStandardMaterial({color:0x82a7a8,roughness:.55});
 function drum(name,material,r,lo,hi){
  const o=new Mesh(new CylinderGeometry(r,r,hi-lo,24),material);
  o.name='H7 '+name;
  o.position.set(x,(hi+lo)/2,z);
  group.add(o);
 }
 drum('projecting sill',concrete,1.99,18.65,19.21);
 drum('stair glazing',glass,1.88,19.21,37.35);
 drum('parapet',concrete,1.92,37.35,38.01);
 drum('coping',hoop,1.96,37.97,38.07);
 // Five levels of curved windows and a narrow transom above each floor.
 for(let i=0;i<5;i++){
  const y=19.21+i*3.628;
  drum('floor band',hoop,1.91,y,y+.11);
  drum('transom',hoop,1.90,y+1.18,y+1.24);
  drum('transom',hoop,1.90,y+1.76,y+1.82);
 }
 for(let i=-5;i<=5;i++){
  const a=i*Math.PI/12,u=x+1.89*Math.sin(a),v=z+1.89*Math.cos(a);
  box('H7 mullion',hoop,u-.032,u+.032,19.18,37.36,v-.045,v+.045,a);
 }
 // The upper connection spans the opening between H7 and H6, set back
 // from the nose of the window bay. Keep the pedestrian return beneath.
 box('H7 landing soffit',stone,-161.7,-157.84,18.82,19.1,-136.23,-133.63);
 box('H7 tower return',stone,-160.46,-159.16,19.08,37.37,-134.68,-131.93);
 box('H7 bridge',stone,-159.63,-157.81,24.01,32.57,-135.78,-131.98);
 for(const y of [24.38,28.27]){
  box('H7 bridge glazing',glass,-159.18,-157.89,y,y+2.25,-132.01,-131.93);
  box('H7 bridge transom',hoop,-159.18,-157.89,y+.52,y+.58,-131.94,-131.91);
  box('H7 bridge frame',hoop,-159.21,-159.14,y,y+2.25,-131.94,-131.91);
 }
 box('H7 bridge sill',stone,-159.39,-157.85,23.93,24.4,-135.77,-131.89);
 // Dark metal cladding on the slanting court-side wall. Use the original
 // corner line so the skirting stays to the right of the last tread.
 const angle=Math.atan2(8.608,2.176);
 for(let i=0;i<5;i++){
  const u=-160.1+(i+.5)*2.176/5,v=-122.738-(i+.5)*8.608/5;
  box('H7 stair side panel',0x81898a,u-.881,u+.881,12.73,32.63,v-.018,v+.018,angle);
 }

 shutter(skin,{cut,group,surface});
 garden(skin,{box,cut,group,block});
}

// 16:12:01 / 16:12:05. The brick apron extends to the narrow concrete
// strip at the shutter. All three old planes crossed at the bend.
function shutter(skin,{cut,group,surface}){
 const left=-156.67,front=-140.14,strip=-144.78,rear=-146.58;
 const patch=[left,16.53,rear,-145.42,17.54,front];
 for(const id of ['156_156_132','120_96_72','v25brick_120_96_72','v25brick_108_96_84','v25brick_120_96_84','v25brick_132_96_84'])cut(skin(id),patch);
 cut(skin('144_144_144'),[-152.15,16.78,-142.43,-144.84,17.91,-140.37]);
 cut(skin('168_168_156'),[-152.18,16.875,-141.008,-152.01,16.96,-140.51]);
 const edge=z=>-145.42+Math.min(0,z+140.94)*.115;
 const level=(x,z)=>{
  const lane=16.955+(x+150.74)*(x< -150.74 ? .041 : .10);
  return lane+(17.35-lane)*Math.max(0,Math.min(1,(z-front)/(-145.86-front)));
 };
 const pos=[],rgb=[],palette=[0x766055,0x836154,0x715a50,0x805e51,0x786353,0xa49e92,0x60554a].map(c=>new Color(c));
 function tile(x,X,z,Z,c,offset=0){
  const corners=[[x,z],[Math.min(X,edge(z)),z],[Math.min(X,edge(Z)),Z],[x,Z]];
  for(const i of [0,1,2,0,2,3]){
   const [u,v]=corners[i];
   pos.push(u,level(u,v)+offset,v);rgb.push(...palette[c].toArray());
  }
 }
 const rows=39,step=(front-strip)/rows;
 for(let j=0;j<rows;j++){
  const z=front-j*step,Z=z-step;
  for(let i=0;i<47;i++){
   const x=left+i*.24;
   if(x>=edge(Z)-.01)break;
   tile(x,x+.24,z,Z,6,-.005);
   tile(x+.003,x+.237,z-.003,Z+.003,(i*7+j*3+i*j)%5);
  }
 }
 for(const z of [strip,-145.86])tile(left,-145.4,z,z===strip?-145.86:rear,5);
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('color',new Float32BufferAttribute(rgb,3));
 g.computeVertexNormals();
 const paving=new Mesh(g,new MeshStandardMaterial({vertexColors:true,roughness:.94}));
 paving.name='H7 shutter apron';group.add(paving);
 surface(left+.3,-145.68,-145.36,-137.75,16.32,17.79,(x,z)=>x<edge(z)-.28?level(x,z):undefined);
 surface(-152,-150.78,-137.76,-136.61,16.42,17.51,x=>level(x,front));
}

// P39–44 and V13 33–53 s. The grooved lane ends against a curving
// rock border. Beyond it the planting rises to the masonry boundary.
function garden(skin,{box,cut,group,block}){
 const globe=new SphereGeometry(1,8,5),mats=new Map();
 function plant(x,y,z,w,h,d,color){
  if(!mats.has(color))mats.set(color,new MeshStandardMaterial({color,roughness:.98}));
  const m=new Mesh(globe,mats.get(color));m.name='H7 planting';
  m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.y=x+z;group.add(m);
 }
 const hedge=[0x4a5239,0x535b3d,0x555a3f,0x454f39,0x655d42];
 // [distance north, ramp edge, ramp level, inside wall, soil level].
 const bank=[
  [142.91,-136.39,18.74,-134.25,19.18],[144,-136.7,18.81,-134.02,19.43],
  [146,-136.9,18.92,-133.3,19.65],[147.5,-137.02,18.99,-132.6,20.14],
  [149,-137.28,19.15,-132.35,20.57],[150.5,-137.65,19.49,-132.1,20.92],
  [151.94,-137.94,19.88,-131.84,21.12],[152.55,-137.96,20.11,-131.72,21.17],
  [153.1,-137.85,20.4,-131.64,21.2],[154.6,-137.02,20.82,-131.4,21.28],
  [156.5,-136.31,21.29,-131.08,21.36],[157.23,-136.28,21.44,-130.97,21.41]
 ];
 const soil=[];
 const point=([s,x,y,X,Y],f)=>{
  const crest=.32*Math.max(0,1-Math.abs(149.91-s)/2.68);
  return [x+(X-x)*f,y+(Y-y)*f+.13+(.18+crest)*Math.sin(Math.PI*Math.sqrt(f)),-s];
 };
 for(let j=1;j<bank.length;j++){
  const a=bank[j-1],b=bank[j],n=Math.ceil((b[0]-a[0])/.51);
  for(let i=0;i<7;i++){
   const p=point(a,i/7),q=point(b,i/7),r=point(a,(i+1)/7),t=point(b,(i+1)/7);
   soil.push(...p,...r,...t,...p,...t,...q);
  }
  for(let k=0;k<n;k++){
   const p=a.map((v,i)=>v+(b[i]-v)*(k+.5)/n);
   const [s,x,y]=p;
   plant(x+.16,y+.09,-s,.26,.19+.075*Math.sin(s*5),.32,[0x958979,0x837970,0xa49b8b][(j+k)%3]);
   const [u,v]=point(p,.22);
   if(k%2===0)plant(u,v+.14,-s,.57,s<148 ? .37 : .72,.66,hedge[(j+k)%5]);
   if(k===1||k===3){
    const [m,h]=point(p,.75);
    plant(m,h+.2,-s,.74,.56,.82,hedge[(j+2*k)%5]);
   }
  }
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(soil,3));g.computeVertexNormals();
 const bed=new Mesh(g,new MeshStandardMaterial({color:0x766450,roughness:1}));
 bed.name='H7 planted bank';group.add(bed);
 // The original autumn crown was a single solid detached from the
 // branches. Retain its trunk and follow the visible branch tips in P41.
 cut(skin('192_144_72'),[-145.55,26.93,-159.56,-139.87,31.13,-151.98]);
 // P41. The two spreading pines stand above a mixed border of short
 // clipped shrubs and longer sprays rising just past the steel handrail.
 for(const [i,[x,y,z,w,h]] of [
  [-144.9,21.78,-142.09,.63,.43],[-143.2,21.75,-142.3,.53,.37],[-141.72,21.82,-142.66,.71,.55],
  [-140.8,21.88,-143.4,.55,.51],[-141.04,21.94,-145.17,.73,.57],[-141.54,21.99,-146.2,.92,.79],
  [-141.37,21.99,-147.59,.8,.63],[-141.59,22.02,-148.9,.78,.82],[-142.17,22.04,-150.28,.67,.49],
  [-143.95,22.03,-150.8,.63,.48],[-145.18,22,-149.94,.68,.76],[-144.05,21.95,-146.34,.58,.56]
 ].entries()){
  plant(x,y+h*.67,z,w,h,w*.88,hedge[i%5]);
 }
 // Shrubs in the raised border behind the two benches.
 for(let i=0;i<24;i++){
  const s=157.66+i*.78,x=-131+(s-157.66)*.171;
  plant(x-.91,21.63,-s,.61,.54+.19*Math.cos(i*2),.65,hedge[i%5]);
 }
 // P43. The brick bed runs behind the benches, with pruned shrubs
 // at the front and a higher wall behind it. The gate below stays clear.
 const yaw=-Math.atan(.171);
 for(let i=0;i<15;i++){
  const s=148.6+i*2.1,x=-132.59+(s-147.5)*.171;
  const top=Math.min(22.96,22.15+i*.205);
  box('H7 boundary',0x837b6d,x-.12,x+.24,18.5,top,-s-1.073,-s+1.073,yaw);
  box('H7 cap',0xa09888,x-.17,x+.27,top,top+.1,-s-1.078,-s+1.078,yaw);
  if(i%2===0)box('H7 boundary pier',0x746e63,x-.2,x+.23,18.5,top+.13,-s-.19,-s+.19,yaw);
  if(s<158)continue;
  const u=x-4.53;
  box('H7 bed curb',0x75604e,u-.08,u+.08,21.19,21.68,-s-1.068,-s+1.068,yaw);
  for(let j=0;j<3;j++)plant(u+.67,21.58,-s-.65+j*.68,.44,.38+.13*Math.sin(j*7+i),.46,hedge[(j+i)%5]);
 }
 for(const [x,z] of [[-134.29,-142.66],[-135.01,-138.2]]){
  for(let i=0;i<7;i++)box('H7 gate pier',i%2?0x888173:0xa49b89,x-.29,x+.27,18.5+i*.28,18.775+i*.28,z-.207,z+.207,yaw);
  box('H7 gate pier cap',0x786e5e,x-.33,x+.34,20.46,20.53,z-.25,z+.25,yaw);
  block(x-.26,x+.26,z-.22,z+.22,18.2,20.53);
 }
 // V13 00:34. The tree and pole stand above the small stair at the
 // downhill end of the gate. Keep the lower brick lane open.
 box('H7 stair bed',0x938d80,-136.22,-132.92,16.87,18.68,-137.58,-134.75,-.22);
 box('H7 stair bed soil',0x746449,-136.22,-132.92,18.68,18.76,-137.58,-134.75,-.22);
 box('H7 stair lamp',0x83857e,-135.7,-135.59,17.35,22.52,-138.16,-138.05);
 box('H7 lamp arm',0x656761,-136.29,-135.58,22.3,22.37,-138.15,-138.06);
 box('H7 lamp hood',0x545751,-136.46,-136.02,22.21,22.31,-138.33,-137.88);
 plant(-136.24,22.2,-138.105,.175,.16,.175,0xd2d2c9);
 for(let j=0;j<2;j++)for(let i=0;i<5;i++)
  plant(-135.52+i*.55-j*.26,19.01,-137.14+i*.12+j*1.2,.52,.47+.12*Math.sin(i),.58,hedge[(i+j)%5]);
 // P39. Ten dark stone treads run across the slope in front of the
 // clipped hedge. Keep the original step rise and the landing's skew.
 for(let i=0;i<10;i++){
  const x=-138.345+(i+.5)*.0703,z=-135.37-(i+.5)*.305,y=17.08+i*.16;
  box('H7 granite tread',0x787570,x-1.27,x+1.27,y-.16,y+.012,z-.151,z+.166,-.229);
 }
 for(let i=0;i<7;i++){
  plant(-139.95-i*.65,18.22-i*.095,-137.91,.42,.32,.42,hedge[i%5]);
  plant(-140.03-i*.6,17.38-i*.032,-136.56-i*.136,.38,.24,.36,hedge[(i+3)%5]);
 }
 houses(box,block);
}

// The two existing hipped roofs behind the wall stopped above grade.
// Their footprints and eaves are retained. Sills and bays are estimates
// from P43 and V13 00:50, with the white end wall visible through P40.
function houses(box,block){
 const frame=0x4f5351;
 for(const [x,X,z,Z,y,brick] of [[-126.39,-119.21,-157.73,-148.07,23.50,0x8c5c4f],[-125.54,-118.66,-170.48,-161.52,23.84,0x93665a]]){
  box('House base',brick,x-.01,X+.01,16.46,y-.14,z-.01,Z+.01);
  box('House facing',brick,x-.044,x,y-1.24,y-.14,z,Z);
  box('House eaves',frame,x-.17,X+.17,y-.16,y+.006,z-.18,Z+.18);
  block(x,X,z,Z,16.46,y);
  for(const s of [z+1.85,(z+Z)*.5,Z-1.85])for(const h of [y-4.49,y-1.83]){
   box('House frame',frame,x-.088,x-.038,h,h+1.28,s-.83,s+.83);
   for(const u of [s-.392,s+.392])box('House pane',0x506469,x-.11,x-.088,h+.08,h+1.2,u-.37,u+.37);
  }
 }
 const a=-Math.atan(1.37/6.69);
 box('Gate house return',0xd5d3ca,-125.69,-125.52,16.51,24.37,-147.09,-140.27,a);
 box('Gate house coping',0xc0beb3,-125.71,-125.49,24.37,24.45,-147.14,-140.22,a);
}
