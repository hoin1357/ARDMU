import {DodecahedronGeometry,Mesh,MeshStandardMaterial,Shape,ShapeGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fitStreetFronts} from './street-fronts-v63.mjs';

// R37 and R38, rectified campus images: origin (852.5,1035), 0.239 m/px.
// Keep the surveyed street and roof polygons. The trees obscure the rear
// footprints, so the party walls, roof heights and rear court are estimates.
export function fitStreetEdge(model,{box,cut,group,block,surface}){
 fitStreetFronts(model,{box,group,block,surface,cut});
 const stone=0xaaa69b,glass=0x45595c,metal=0x696d68,trim=0xd2cbb8;
 function edge(name,color,x,z,X,Z,y,Y,d){
  const a=(x+X)/2,b=(z+Z)/2,w=Math.hypot(X-x,Z-z)/2;
  return box(name,color,a-w,a+w,y,Y,b-d/2,b+d/2,-Math.atan2(Z-z,X-x));
 }
 // R37/38, P58–61. Pick up the ribs of the H8 landing on the outside.
 // Leave the narrow ground-level lane between the buildings unobstructed.
 const bays=[[-79.254,-23.006],[-75.151,-22.641],[-70.991,-21.98],[-66.242,-21.474],[-62.504,-21.193],[-58.105,-21.404]];
 for(let i=1;i<bays.length;i++){
  const [x,z]=bays[i-1],[X,Z]=bays[i];
  edge('Terrace beam',stone,x,z-.22,X,Z-.22,11.67,12.14,.37);
  edge('Drain channel',metal,x,z-.05,X,Z-.05,12.014,12.116,.104);
  if(i===bays.length-1)continue;
  box('Terrace pier',stone,X-.26,X+.26,.12,11.69,Z-.77,Z-.17);
  box('Pier foot',metal,X-.3,X+.3,.12,1.06,Z-.81,Z-.13);
  block(X-.3,X+.3,Z-.81,Z-.13,-1,11.72);
  if(i%2===0){
   box('Rain pipe',metal,X-.07,X+.07,.5,12.05,Z-.15,Z-.01);
   for(let j=1;j<12;j+=2.35)box('Pipe collar',stone,X-.11,X+.11,j,j+.054,Z-.17,Z+.01);
  }
 }
 // The ramp climbs 51 cm between its two landings. Match the grade of
 // the parapet and the bed independently at both ends to keep soil off it.
 // x, outer edge, elevation, inside edge
 const boundary=[
  [-58.105,-21.404,12.367,-22.35],[-47,-20.36,12.886,-22.62],
  [-45.88,-20.13,12.92,-23.09],[-39.9,-18.78,12.92,-23.046],
  [-31.21,-16.72,12.92,-22.964],[-27.962,-16.72,12.92,-22.899],
  [-26.767,-16.72,12.92,-22.635],[-24.235,-16.72,12.92,-22.442],
  [-23.154,-16.72,12.92,-22.82],[-21.87,-16.72,12.92,-23.514],
  [-20.508,-16.72,12.92,-25.017],[-19.119,-16.72,12.92,-27.268],
  [-17.897,-16.72,12.92,-29.562],[-14.94,-16.72,12.92,-30.11],
  [-6.76,-16.72,12.92,-19.45],[-.96,-18.85,12.92,-22.46]
 ];
 for(let i=1;i<boundary.length;i++){
  const [x,z,h,back]=boundary[i-1],[X,Z,H,Back]=boundary[i];
  const seated=x>=-31.21&&X<=-6.76,lawn=x>=-45.88&&X<=-14.94;
  // Shear the two ends of each strip onto the same joint plane. At bends
  // even the inside faces of the coping and handrails stay connected.
  function strip(name,color,low,high,inside,outside,farInside=inside,farOutside=outside){
   const mesh=box(name,color,x,X,h+low,h+high,z+inside,z+outside);
   const p=mesh.geometry.attributes.position;
   for(let j=0;j<p.count;j++)if(p.getX(j)>0){
    p.setZ(j,p.getZ(j)+Z-z+(p.getZ(j)<0?farInside-inside:farOutside-outside));
    p.setY(j,p.getY(j)+H-h);
   }
   mesh.geometry.computeVertexNormals();
  }
  strip('Terrace return',seated?0x6e6658:0x827d6d,.08-h,0,-.45,.03);
  // Follow the surveyed paving edge up to the first run of timber seats.
  // The last section is tucked below the existing lawn beside the library.
  strip('Terrace planter',0x6f743f,-.67,lawn?.054:-.04,back-z,-.08,Back-Z);
  if(lawn){
   strip('Terrace curb',stone,-.24,.078,back-z,back-z+.14,Back-Z,Back-Z+.14);
   surface(x,X,Math.min(back,Back),Math.max(z,Z)-1.1,12.58,13.24,(u,v)=>{
    const t=(u-x)/(X-x);
    if(v>=back+(Back-back)*t&&v<=Math.min(-19.46,z+(Z-z)*t-1.1))return h+.054;
   });
  }
  if(seated)continue;
  strip('Retaining wall cap',stone,0,.12,-.33,.15);
  strip('Boundary rail',metal,.98,1.04,-.031,.031);
  strip('Boundary rail',metal,.42,.46,-.023,.023);
  const hedge=X<=-31.21;
  if(hedge)strip('Terrace hedge',0x4b632e,-.06,i===1?.41:.52,-.87,-.34);
  surface(x,X,Math.min(z,Z)-1.12,Math.max(z,Z)+.31,h-.54,H+1.03,(u,v)=>{
   const d=v-z-(Z-z)*(u-x)/(X-x);
   if(d>=(hedge?-1.1:-.27)&&d<=.27)return null;
  });
  const count=Math.ceil(Math.hypot(X-x,Z-z)/1.38);
  for(let j=(i===1||!hedge?0:1);j<=count;j++){
   const u=x+(X-x)*j/count,v=z+(Z-z)*j/count,y=h+(H-h)*j/count;
   box('Boundary post',metal,u-.035,u+.035,y+.12,y+1.02,v-.035,v+.035);
  }
 }
 // Buildings between the green roof and the library. Fronts run with
 // the road. The rooftop boxes are set back from the visible parapets.
 function building(x,z,w,d,h,angle,body,roof){
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  function part(name,col,u,U,v,V,y,Y){
   const ox=x+(u+U)*c/2-(v+V)*s/2,oz=z+(u+U)*s/2+(v+V)*c/2;
   return box(name,col,ox-(U-u)/2,ox+(U-u)/2,y,Y,oz-(V-v)/2,oz+(V-v)/2,-a);
  }
  part('Street building',body,0,w,0,d,-.6,h);
  // The alley passes between these rotated footprints. A world-aligned
  // block across the corners would close the lane on its downhill side.
  surface(x-s*d-.28,x+c*w+.28,z-.28,z+s*w+c*d+.28,-.6,h,(X,Z)=>{
   const u=(X-x)*c+(Z-z)*s,v=(Z-z)*c-(X-x)*s;
   if(u>-.22&&u<w+.22&&v>-.22&&v<d+.22)return null;
  });
  part('Waterproof roof',roof,-.055,w+.055,-.055,d+.055,h,h+.13);
  for(const v of [0,d-.15])part('Parapet',stone,0,w,v,v+.15,h+.13,h+.51);
  for(const u of [0,w-.15])part('Parapet',stone,u,u+.15,.15,d-.15,h+.13,h+.51);
  const n=Math.max(2,Math.floor(w/2.5)),pitch=w/n;
  for(let y=h-2.57;y>.85;y-=3.03){
   for(const v of [0,d]){
    const face=v?1:-1;
    for(let j=0;j<n;j++){
     const u=pitch*(j+.5),r=pitch*.32;
     part('Window surround',trim,u-r-.07,u+r+.07,v-.045,v+.045,y-.075,y+1.48);
     part('Street window',glass,u-r,u+r,v+face*.05-.021,v+face*.05+.021,y,y+1.4);
     part('Street mullion',metal,u-.027,u+.027,v-.08,v+.08,y,y+1.4);
    }
   }
   for(let j=1.9;j<d-1.15;j+=3.12)
    part('Side window',glass,-.036,.016,j-.81,j+.81,y,y+1.33);
  }
  part('Stair head',body,w*.16,w*.6,d*.26,d*.26+2.58,h+.13,h+1.93);
  part('Stair cap',stone,w*.16-.12,w*.6+.12,d*.26-.12,d*.26+2.7,h+1.93,h+2.06);
  for(const u of [w-.86,w-1.87]){
   part('Roof vent',trim,u-.29,u+.29,1.12,1.7,h+.13,h+.72);
   part('Vent grille',metal,u-.24,u+.24,1.17,1.65,h+.72,h+.744);
  }
 }
 building(-16.4,-1.93,6.45,14.2,9.67,10,0xa79480,0xbbbbb0);
 building(-8.89,-4.3,8.36,17.72,12.54,10,0x917367,0x7e9696);
 building(.98,.34,5.75,12.72,9.24,9,0xc6bbaa,0x939891);
 // Rear wings at the two setback roofs, with the narrow access court
 // visible in both dates between them. Retain the existing lane opening.
 building(-56.26,-15.72,6.83,8.67,10.53,13,0xac9284,0x8d9993);
 building(-31.1,-9.2,8.08,8.08,11.03,13,0x948273,0x517365);
 building(-40.37,-9.8,7.07,8.4,8.74,13,0x997567,0x60877e);
 box('Library side wing',0x8a7769,-6.7,-.58,-.2,9.35,-8.55,-2.83);
 box('Side wing cap',0x8f9a99,-6.79,-.5,9.35,9.51,-8.63,-2.75);
 for(const y of [2.01,5.04,7.74]){
  for(const x of [-6.29,-4.44,-2.59])box('Side wing glass',glass,x,x+1.44,y,y+1.17,-8.6,-8.54);
 }
 const parapet=[[-56.05,-6.71],[-41.98,-2.27],[-39.19,4.58],[-39.48,7.74],[-61.54,2.43],[-56.05,-6.71]];
 // Correct the nearly black sampled areas with roof finishes seen in R38.
 function roof(points,y,color){
  const shape=new Shape();
  for(const [j,[x,z]] of points.entries())if(j)shape.lineTo(x,-z);else shape.moveTo(x,-z);
  const g=new ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,y,0);
  const mesh=new Mesh(g,new MeshStandardMaterial({color,roughness:.9}));
  mesh.name='Street roof finish';group.add(mesh);
  for(let j=1;j<points.length;j++)edge('Roof coping',stone,...points[j-1],...points[j],y-.055,y+.34,.17);
 }
 roof(parapet,12.02,0x689684);
 roof([[-35.07,9.84],[-32.21,-2.17],[-27.71,-.23],[-22.75,8.05],[-22.8,12.27],[-35.07,9.84]],15.65,0x557560);
 box('Stair enclosure',0xaa9781,-33.02,-30.62,15.61,17.43,3.48,8.73,-.221);
 box('Flat cap',0xc8c8c0,-33.14,-30.5,17.43,17.53,3.36,8.85,-.221);
 for(const z of [4.29,6.29,8.29]){
  box('Rooftop fan',metal,-28.23,-27.07,15.64,16.16,z-.53,z+.53,-.221);
  box('Fan trim',0x464d46,-28.10,-27.2,16.16,16.19,z-.39,z+.39,-.221);
 }
 box('Roof access',0x646863,-51.76,-46.5,11.98,13.77,-2.53,.64,-.223);
 box('Roof access cap',0x92948b,-51.88,-46.38,13.77,13.91,-2.65,.76,-.223);
 // R38 shows a paved court and a low blue canopy behind the shops.
 // Step its uphill edge into the bank instead of exposing the terrain seam.
 edge('Rear court',0x928e81,-50.7,-10.37,-39.3,-7.64,.16,2.04,6.24);
 edge('Court back wall',0x827f6f,-49.88,-13.51,-38.52,-10.8,.18,4.71,.26);
 const bank=model.getObjectByName('DMU_EXTERIOR').getObjectByName('exterior_168_168_156@1');
 cut(bank,[-49.83,1.95,-16.38,-38.74,8.08,-10.74]);
 edge('Court planting',0x59653c,-49.61,-15.01,-38.58,-12.36,.18,4.62,3.17);
 box('Upper bank',0x54613e,-49.85,-38.71,.18,6.22,-16.62,-14.07);
 for(const v of [0,2.47,4.94])
  edge('Parking stripe',trim,-49.57-v*.232,-12.54+v*.972,-44.6-v*.232,-11.35+v*.972,2.04,2.05,.079);
 edge('Yard canopy',0x527379,-49.65,-12.2,-38.84,-9.61,4.65,4.84,2.73);
 for(let i=0;i<4;i++)for(const z of [-1.15,1.15]){
  const x=-49.04+3.21*i,v=-12.08+.77*i+z;
  box('Canopy post',metal,x-.058,x+.058,.41,4.65,v-.058,v+.058);
 }
 // The crowns follow the dark band in the aerial photographs. Keep them
 // on the outside of the path, clear of the existing canopy and stairs.
 const trees=[
  [-50.2,-17.39,5.2,15.28,2.84],[-45.9,-17.42,6.3,15.73,3.35],[-41.1,-15.73,4.4,11.06,3.14],
  [-48.1,-15.51,4.7,7.02,2.24],[-44.1,-14.92,4.2,7.34,2.3],[-40.75,-14.11,4.2,7.22,2.16],
  [-37.4,-15.95,3.7,12.05,2.93],[-33.31,-14.55,2,11.19,3.46],[-29.1,-12.39,1.2,9.65,3.32],
  [-24.68,-12.19,1.25,10.28,3.71],[-19.59,-11.65,1.1,10.69,3.52],[-14.9,-11.81,1.1,9.64,3.72],
  [-10.84,-12.31,1.1,10.72,3.03],[-7.3,-13.65,1,10.02,2.73],[-3.54,-13.51,1,9.35,2.67],
  [-34.1,-9.39,.5,7.26,2.63],[-19.51,-6.83,.7,8.02,2.89],[-12.18,-6.52,.9,7.58,2.98],
  // V10 00:24–46. Crowns above the parapet and the two planted
  // strips flanking the glazed entrance to parking 4.
  [-55.1,-18.74,6.4,16.72,2.85],[-33.02,-27.52,12.9,16.82,2.14],
  [-30.76,-27.55,12.9,15.74,1.65],[-31.19,-32.18,12.9,16.38,1.94],
  [-28.14,-32.18,12.9,16.93,1.77]
 ];
 const crowns=[[],[],[],[]];
 for(const [i,[x,z,y,Y,r]] of trees.entries()){
  box('Edge tree trunk',0x594b3b,x-.16,x+.16,y-1.3,Y,z-.16,z+.16);
  for(let j=0;j<4;j++){
   const a=i*2.31+j*2.09,d=j===3?0:r*.44,t=j===3 ? .72 : .66;
   crowns[(i+j)%4].push(new DodecahedronGeometry(1,1).rotateY(a).scale(r*t,r*(t+.08),r*t)
    .translate(x+Math.cos(a)*d,Y+(j===3?r*.31:-r*.3),z+Math.sin(a)*d));
  }
 }
 for(const [i,color] of [0x536537,0x485932,0x60723a,0x67763c].entries()){
  const mesh=new Mesh(mergeGeometries(crowns[i]),new MeshStandardMaterial({color,roughness:1}));
  mesh.name='Street trees';group.add(mesh);
 }
}
