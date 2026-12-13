import {MeshStandardMaterial,SphereGeometry} from 'three';
import {details} from './detail-kit-v58.mjs';

const iron=0x414748,zinc=0x9ca4a3;

// The kerbs at the entrance are aligned to Hall 4. The trench, drain
// covers and south walk follow the playing field's different bearing.
export function fitFieldEdge(model,tools,x,z,angle,part){
 hall4Rear(model,tools);
 const local=details(model,null,[x,0,z,angle*180/Math.PI]);
 well(local.box);
 hall6Corner(local,part);
 boundary(local.box,tools.surface,x,z,angle,part);
 local.finish();
}

// P55–57. G-Valley pennant, hedge, transom and granite coping.
function hall4Rear(model,tools){
 const {box,sign,finish}=details(model,null);
 const stone=0xb6ada1,graphite=0x343936;
 box(0x303635,-68.762,-66.39,-56.85,-51.84,13.835,13.878);
 box(graphite,-66.52,-66.4,-56.42,-52.27,13.57,13.85);
 for(const z of [-56.46,-54.42,-52.34]){
  box(graphite,-66.505,-66.45,z,z+.085,11.39,13.69);
  box(0xe1e1d1,-68.18,-67.68,z-.04,z+.11,13.825,13.84);
 }
 box(0x343534,-68.78,-68.74,-56.865,-51.818,13.88,13.925);
 sign(-68.794,14.056,-52.123,-Math.PI/2,.31,.46,'4',0x252628);
 for(const z of [-57.05,-51.64]){
  box(stone,-69.76,-66.4,z-.252,z+.252,12.346,12.389);
  for(const x of [-68.59,-67.45])box(0x655d54,x,x+.012,z-.22,z+.22,11.39,12.346);
 }
 for(let i=0;i<26;i++){
  const x=-69.06+i*.091;
  box(0xf3f3ea,x,x+.024,-51.76,-51.51,12.397,13.056);
 }
 // The hedges stay outside the walkable graded apron and the door sweep.
 for(const [x,start,end] of [[-69.88,-68.45,-57.38],[-68.58,-51.3,-46.4]]){
  tools.block(x-.36,x+.36,start,end,11.18,13.4);
  tools.box('Field hedge',0x576934,x-.34,x+.34,11.82,12.691,start,end);
  for(let z=start;z<end-.1;z+=.56){
   const h=12.709+.038*Math.sin(z*9.7);
   tools.box('Field hedge',Math.sin(z)>0?0x66763f:0x778344,x-.35,x+.35,12.55,h,z,Math.min(z+.554,end));
  }
 }
 const x=-69.93,z=-60.45;
 box(0x616259,x-.07,x+.07,z-.07,z+.07,12.24,16.2);
 box(zinc,x-.09,x+.09,z-.09,z+.09,12.375,12.93);
 box(0x7d827e,x-.98,x+.09,z-.043,z+.043,16.06,16.14);
 box(0x545855,x-1.16,x-.66,z-.126,z+.126,15.98,16.075);
 box(0xe4e1d1,x-1.103,x-.711,z-.091,z+.091,15.962,15.98);
 for(const y of [14.08,15.68])box(iron,x-.84,x,z-.017,z+.017,y,y+.031);
 box(0x22232d,x-.79,x-.12,z-.011,z+.011,14.11,15.68);
 for(const side of [-1,1]){
  const angle=side>0?0:Math.PI;
  sign(x-.455,15.39,z+side*.017,angle,.659,.19,'G-Valley');
  sign(x-.455,14.877,z+side*.017,angle,.637,.65,'◆',0x385577,0x9caf5a);
  sign(x-.455,14.317,z+side*.017,angle,.643,.17,'동양미래대학교');
 }
 finish();
}

function well(box){
 const seam=0x666c69,slate=0x636e71;
 // P56. The galvanised bend curves above the grating, with a flange
 // between each manufactured section. The aperture points along +u.
 box(zinc,.99,1.44,10.5,11.17,10.69,12.844);
 const u=1.703,y=12.84,r=.49;
 for(let i=0;i<8;i++){
  const a=(i+.5)*Math.PI/16,x=u-r*Math.cos(a),h=y+r*Math.sin(a);
  box([0xabafb0,0xb9bcbb,0xb3b7b8][i%3],x-.225,x+.225,10.5,11.17,h-.071,h+.071).rotateZ(-a);
 }
 box(zinc,u,2.56,10.5,11.17,13.105,13.555);
 for(const x of [1.695,2.143,2.556])box(slate,x,x+.028,10.479,11.19,13.086,13.577);
 box(iron,2.58,2.602,10.51,11.16,13.121,13.541);
 for(let i=0;i<6;i++)box(0x888f91,2.6,2.685,10.522,11.15,13.16+i*.068,13.178+i*.068).rotateZ(-.32);

 box(0x383c3b,.58,2.16,9.38,23.58,10.692,11.014);
 for(let i=0;i<24;i++){
  const x=.617+i*.065;
  box(0x858983,x,x+.022,9.38,23.58,11.012,11.058);
 }
 for(let i=0;i<70;i++){
  const v=9.398+i*.205;
  box(i%7?0x747b79:0x4c5051,.575,2.165,v,v+(i%7?.023:.062),11.023,11.066);
 }
 for(const x of [.53,2.21]){
  box(0x7e7968,x-.063,x+.063,9.282,23.68,11.06,11.284);
  box(0xbab4a7,x-.074,x+.074,9.28,23.68,12.52,12.56);
  for(let i=0;i<=10;i++){
   const v=9.34+i*1.43;
   box(seam,x-.061,x+.061,v-.056,v+.056,12.559,12.588);
   if(i%2===1)box(seam,x-.059,x+.059,v-.009,v+.009,11.07,12.515);
  }
 }
 // Tensioned dark wire screen behind the low planting.
 for(let i=0;i<9;i++){
  const v=8.65+i*1.7;
  box(iron,2.347,2.378,v,v+.032,12.405,13.396);
 }
 for(let i=0;i<5;i++){
  const h=12.64+i*.182;
  box(iron,2.358,2.368,8.65,22.27,h,h+.011);
  box(iron,.49,2.365,8.65,8.662,h,h+.011);
 }
 for(let i=0;i<9;i++)box(iron,.49+i*.232,.503+i*.232,8.65,8.663,12.41,13.385);

 // P55. Drain covers lie flush with the paving, between the two stripes.
 for(const v of [5.255,17.882]){
  const u=6.055+v*.1045;
  box(slate,u-.271,u+.271,v-.291,v+.291,12.37,12.379);
  box(0x323837,u-.251,u+.251,v-.27,v+.27,12.379,12.382);
  for(let i=0;i<10;i++){
   const x=u-.238+i*.05;
   box(zinc,x,x+.019,v-.262,v+.262,12.382,12.389);
  }
  box(slate,u-.25,u+.25,v-.014,v+.014,12.384,12.391);
 }
}

// V06 00:09–17. The pitch side of the stair has a full-height screen.
// The sign and planter mark the two sides of the access to the stands.
function hall6Corner({box,sign},part){
 const glass=new MeshStandardMaterial({color:0x98b8bf,roughness:.28,transparent:true,opacity:.53,depthWrite:false});
 part('shelter glass',glass,-10.17,-3.32,15.427,15.468,-3.84,-.51);
 part('shelter screen',glass,-9.94,-3.66,12.683,15.302,-.62,-.599);
 for(let i=0;i<=12;i++){
  const x=-9.94+6.28*i/12;
  box(0x808787,x-.018,x+.018,-.65,-.582,12.67,15.32);
 }
 box(0x4c4d46,-10.047,-10.036,-.966,-.665,13.488,13.74);
 sign(-10.051,13.614,-.815,-Math.PI/2,.27,.206,'주 의',0x923423,0xe5decf);
 for(const x of [-9.94,-3.66]){
  for(const v of [-3.48,-.82]){
   box(0x868a85,x-.068,x+.068,v-.065,v+.065,12.403,15.321);
   box(0x717370,x-.103,x+.103,v-.1,v+.1,12.409,12.534);
   box(0xb9b6aa,x-.092,x+.092,v-.087,v+.087,12.534,12.594);
  }
  box(0x979c9c,x-.064,x+.064,-3.82,-.51,15.156,15.312);
 }
 for(const v of [-3.83,-2.18,-.56])
  box(0xa0a4a3,-10.2,-3.29,v-.05,v+.05,15.301,15.47);
 for(let i=0;i<=8;i++){
  const x=-10.17+i*.853;
  box(0xb3b7b5,x-.032,x+.032,-3.88,-.51,15.321,15.484);
 }
 // Heel-proof grates on the sheltered side of the tile line.
 box(0x736d5d,-10.2,-3.31,-4.2,-3.85,12.407,12.415);
 for(let i=0;i<13;i++){
  const x=-10.19+i*.528;
  box(0xb1a790,x,x+.517,-4.178,-3.874,12.414,12.423);
  for(let j=0;j<4;j++){
   const v=-4.128+j*.065;
   box(0x655e53,x+.052,x+.458,v,v+.017,12.421,12.426);
  }
 }
 // V06 lamp and pennant by the twin boards.
 box(0x826954,-15.84,-14.65,-8.5,-7.24,12.44,12.75);
 box(0x694838,-15.9,-14.61,-8.56,-7.21,12.75,12.807);
 box(zinc,-15.24,-15.14,-7.89,-7.79,12.8,16.323);
 box(0x838780,-15.234,-15.146,-7.89,-6.78,16.21,16.286);
 box(0x656866,-15.284,-15.096,-6.964,-6.31,16.183,16.257);
 box(0x22232d,-15.204,-15.174,-7.718,-7.069,14.21,15.76);
 for(const y of [14.18,15.76])box(iron,-15.207,-15.17,-7.79,-7.025,y,y+.033);
 for(const side of [-1,1]){
  const x=-15.19+side*.022;
  sign(x,15.49,-7.396,side*Math.PI/2,.62,.17,'G-Valley');
  sign(x,14.987,-7.396,side*Math.PI/2,.62,.626,'◆',0x385577,0x9caf5a);
  sign(x,14.432,-7.396,side*Math.PI/2,.62,.17,'동양미래대학교');
 }
}

// R37–38. Follow the surveyed, slightly arched edge of the retaining
// wall, not the straight white pitch line. P59–60 show the louvres at H8.
// Keep the view from the far corner open above the rail.
function boundary(box,surface,ox,oz,theta,part){
 const c=Math.cos(theta),s=Math.sin(theta);
 // First point is the end of courtGuard in the H8 stair frame. The
 // previous 8 m return cut through the basketball court's circulation.
 const path=[[-92.062,33.127,12.59],[-86.58,36.41,12.53],[-78.89,40.81,12.45],
  [-73.35,44.02,12.4],[-69.68,45.46,12.42],[-62.61,47.47,12.42],
  [-53.78,49.99,12.42],[-52.02,50.49,12.42],[-46.45,50.38,12.43],[-38.03,50.21,12.41],
  [-29.29,50.03,12.4],[-20.41,50.03,12.4],[-13,50.05,12.4]];
 const segments=[];
 for(let i=1;i<path.length;i++){
  const [x,z,y]=path[i-1],[X,Z,Y]=path[i],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz);
  const a=dx/L,b=dz/L,angle=-Math.atan2(dz,dx),high=Math.max(y,Y);
  segments.push({x,z,a,b,L});
  function rail(color,start,end,width,h,H){
   const u=x+a*(start+end)/2,v=z+b*(start+end)/2,w=(end-start)/2;
   box(color,u-w,u+w,v-width/2,v+width/2,h,H).rotateY(angle);
  }
  // Below the H8 shop windows only the parapet is exposed.
  rail(0x928c7e,-.035,L+.035,.285,11.96,high+.118);
  rail(0xbfb8aa,-.051,L+.051,.327,high+.118,high+.17);
  // R26–27. The white pickets above the shops replace the timber
  // screen here and follow the same bend as the coping.
  const shop=X>=-29.29,wood=!shop&&X>=-46.45,count=Math.ceil(L/1.96);
  for(let j=0;j<count+(i===path.length-1?1:0);j++){
   const d=j*L/count;
   rail(shop?0xb2b9b7:0x343738,d-.037,d+.037,.087,high+.165,high+(wood?1.604:1.208));
   rail(iron,d-.074,d+.074,.164,high+.17,high+.211);
  }
  if(shop){
   for(const h of [.283,1.161])rail(0xc5cbc8,-.027,L+.027,.065,high+h,high+h+.052);
   for(let j=1;j<count*9;j++){
    if(j%9===0)continue;
    const d=L*j/(count*9);
    rail(0xaeb9b8,d-.015,d+.015,.031,high+.332,high+1.163);
   }
  }else if(wood){
   for(let j=0;j<9;j++){
    const h=high+.216+j*.154;
    rail([0x51443a,0x635144,0x58473a][(j+i)%3],.031,L-.031,.04,h,h+.129);
   }
  }else{
   for(const h of [.426,.645,.861,1.16])
    rail(h===1.16?zinc:iron,-.034,L+.034,.052,high+h,high+h+.05);
  }
 }
 // Follow the lower surveyed return independently of the coping:
 // the foot of the wall is offset at the service lane. Recessed seams,
 // a shaded plinth and drip edge break up the blank retaining face.
 const foot=[[-108.32,19.98,4.91],[-103.56,25.76,2.94],[-99.57,29.12,2.17],
  [-96.29,31.2,1.76],[-92.56,33.42,1.54],[-86.37,37.1,.48],[-80.21,40.77,-.48],
  [-73.35,44.06,-.92],[-69.68,45.51,-1],[-62.61,47.52,-1.12],[-53.78,50.04,-1.31],[-52.02,50.54,-1.41]];
 for(let i=1;i<foot.length;i++){
  const [x,z]=foot[i-1],[X,Z,low]=foot[i],a=-Math.atan2(Z-z,X-x),L=Math.hypot(X-x,Z-z);
  const n=Math.ceil(L/2.7),top=i<4?12.53:12.37;
  function panel(color,u,U,d,D,y,Y){
   const mid=(u+U)*.5,w=(U-u)*.5,h=(D-d)*.5;
   const p=x+Math.cos(a)*mid+Math.sin(a)*(D+d)*.5,q=z-Math.sin(a)*mid+Math.cos(a)*(D+d)*.5;
   return box(color,p-w,p+w,q-h,q+h,y,Y).rotateY(a);
  }
  panel(0x6f6e63,-.026,L+.026,-.17,.031,low,top);
  for(let j=0;j<n;j++){
   const panelMesh=panel([0xaaa99e,0xb0aca2,0xaba99e][(i*2+j)%3],j*L/n+.017,(j+1)*L/n-.017,.022,.061,low,top-.083);
   const {position,color}=panelMesh.geometry.attributes;
   for(let k=0;k<position.count;k++)if(position.getY(k)<0)
    color.setXYZ(k,color.getX(k)*.56,color.getY(k)*.56,color.getZ(k)*.53);
  }
  panel(0x89887e,-.033,L+.033,-.21,.099,top-.15,top-.075);
  for(let y=3.4;y<top;y+=3.15)if(y>low)panel(0x807e74,.012,L-.012,.06,.071,y,y+.026);
 }
 // Keep the walk trace on the pavement behind the net. Only reject
 // attempts to step through the handrail, not the H8 stair or road below.
 surface(-176,-98,-82,-32,11.87,13.18,(x,z)=>{
  const u=c*(x-ox)+s*(z-oz),v=c*(z-oz)-s*(x-ox);
  for(const line of segments){
   const du=u-line.x,dv=v-line.z,d=du*line.a+dv*line.b;
   if(d>=-.24&&d<=line.L+.24&&Math.abs(dv*line.a-du*line.b)<.32)return null;
  }
 });

 // End the long planting strip before the court narrows and the path
 // bends. Shallow returns and joints separate it from the stone footway.
 const crown=new SphereGeometry(1,7,4);
 for(let i=0;i<25;i++){
  const u=-63.2+i*1.97,v=45.8-(i<5?(5-i)*.265:0);
  const h=12.475-i*.001;
  box(0xaba79a,u,u+1.953,v-.095,v+.03,12.35,h);
  if(i<5)box(0xaba79a,u+1.954,u+2.05,v-.095,v+.295,12.35,h);
  part('bed',0x847860,u,u+1.969,12.311,h-.045,43.19,v-.093);
  if(i%6!==4){
   for(let j=0;j<5;j++){
    const left=u+.044+j*.372,mid=v-.76+.22*Math.sin(i*5+j*4);
    const top=h+.39+.12*Math.cos(i*7+j);
    const leaf=part('hedge',[0x56613b,0x636939,0x697541][(i+j)%3],left,left+.52,h-.064,top,mid-.34,mid+.319);
    leaf.geometry=crown;
    leaf.scale.set(.371,(top-h)*.709,.425);
    leaf.rotateY(.33*Math.sin(j*5+i));
   }
  }
 }
 for(const [x,v] of [[-63.2,44.496],[-14.04,45.82]])box(0xaba79a,x,x+.09,43.18,v,12.354,12.483);
 box(0xa29a8b,-63.18,-13.95,43.09,43.19,12.344,12.48);
}
