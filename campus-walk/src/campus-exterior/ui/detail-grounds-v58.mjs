import {CylinderGeometry,Mesh,MeshStandardMaterial,PlaneGeometry,SphereGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {details} from './detail-kit-v58.mjs';

const paper=0xf3f1e9,metal=0xa5a7a5,navy=0x1e3567,ink=0x24292f;
const east=Math.PI/2,south=Math.PI;

// P07, P09 and P10. Two distinct names on opposite ends of the studio fascia.
function studio(model){
 const {box,sign,finish}=details(model,null,[-27.76,12.83,-95.7,11.20]);
 // P07. Green roller shades behind the blue frames stop at different heights.
 for(const [u,U,hem] of [[-6.45,-5.08,1.41],[-5,-3.63,1.38],[-3.10,-1.73,1.36],[-1.65,-.29,1.72]]){
  box(0xa7bd99,u+.025,U-.025,-1.559,-1.55,hem,2.57);
  box(0x7e9181,u+.024,U-.024,-1.563,-1.538,hem,hem+.022);
  box(0xb6b7ac,U-.061,U-.055,-1.54,-1.533,1.55,2.53);
 }
 // Recessed bed between the existing kerb, brick wall and tree supports.
 box(0x634b35,-6.48,-.38,-1.497,-.578,-.141,-.13);
 for(let i=0;i<22;i++){
  const x=-6.39+i*.276,z=-.75+.071*Math.sin(i*5);
  for(let j=-1;j<=1;j++){
   const h=.104+.094*Math.sin(i*11+j*9)**2;
   box(j===0?0x485931:0x5f713e,x+j*.046-.013,x+j*.046+.013,z-.02,z+.02,-.134,h-.134).rotation.z=-j*.68;
  }
 }
 sign(1.49,3.074,.035,0,2.54,.347,'PDLAB* STUDIO',0x303740);
 sign(7.24,2.826,.034,0,1.54,.16,'피디랩스타스튜디오',0xf5f3ea);
 for(const x of [2.132,3.341,6.17,7.385]){
  sign(x,1.22,-.921,0,.65,.156,'DONGYANG MIRAE\nUNIVERSITY',0xe0e0d9);
 }
 for(const x of [2.13,6.24]){
  sign(x,1.56,-.919,0,.148,.124,'금연',ink,paper);
  sign(x,1.608,-.918,0,.142,.016,'',ink,0xa23634);
 }
 for(const x of [1.66,3.83,6.16]){
  box(0xccc8bd,x-.067,x+.067,-.61,-.477,2.659,2.685);
  box(paper,x-.045,x+.045,-.59,-.49,2.647,2.659);
 }
 finish();
 const gate=details(model,null);
 gate.sign(-17.99,13.806,-94.755,0,.379,.076,'폐기장 사용 안내',paper,navy);
 gate.sign(-17.99,13.67,-94.755,0,.378,.18,'',ink,paper);
 for(let i=0;i<4;i++)
  gate.box(0x626968,-18.144,-17.867+i%2*.049,-94.754,-94.752,13.609+i*.031,13.615+i*.031);
 gate.finish();
}

// P08. Side plaque, rainwater pipe and recessed lights at Hall 5.
function fifth(model){
 const {box,sign,tileGrid,finish}=details(model,null,[-41.32,12.827,-94.51,12.72]);
 box(metal,1.706,2.099,.388,.417,1.16,1.81);
 sign(1.90,1.473,.419,0,.34,.48,'동양미래대학교\n\n5 호 관',paper,navy);
 box(0x888782,2.265,2.33,.39,.463,.012,3.215);
 for(const h of [.23,1.4,2.8])box(0x675e54,2.252,2.345,.382,.47,h,h+.028);
 box(0xb4b6b4,-2.97,-2.326,.383,.455,.789,1.51);
 // V23 00:05–08. Blue floor plan below the small metal plaque.
 sign(-2.648,1.148,.46,0,.61,.61,'',paper,0x294487);
 sign(-2.648,1.39,.464,0,.56,.071,'5호관 층별 안내',paper);
 for(const [a,b] of [[-2.893,-2.879],[-2.713,-2.701],[-2.59,-2.58],[-2.43,-2.414]])
  box(0xbbc9db,a,b,.464,.468,1.068,1.298);
 for(const y of [1.064,1.131,1.196,1.293])box(0xbbc9db,-2.892,-2.415,.465,.47,y,y+.009);
 for(let i=0;i<3;i++)box(0xa5bbd4,-2.9,-2.53+.135*(i%2),.461,.463,.898+i*.046,.909+i*.046);
 box(0xb8b3a6,-2.88,-2.41,.392,.431,1.613,1.85);
 sign(-2.645,1.723,.435,0,.437,.127,'동양미래대학교',ink);
 // V23 first pane close-up. Only the film on the left bank is printed.
 for(let i=0;i<4;i++){
  const x=-19.73+(i+.5)*7.81/4;
  sign(x,1.719,-.103,0,.386,.074,'TUTORING',paper);
  box(paper,x-.19,x+.19,-.106,-.102,1.661,1.673);
 }
 for(const [i,x] of [-1.61,-.51,.95].entries()){
  const target=i<2?model.getObjectByName('Door_5h-lobby_'+i):undefined;
  sign(x,1.21,-.057,0,.59,.126,'DONGYANG MIRAE\nUNIVERSITY',paper,undefined,target);
 }
 tileGrid(-3.04,2.2,.4,1.56,.002,.52,.55,0x969286);
 finish();
}

function notices(model){
 const {box,sign,finish}=details(model,null);
 // P32. The rear display case has two blue mastheads and metal clips.
 const yaw=east-.232;
 for(const [x,z] of [[-68.23,-109],[-67.99,-110.03]]){
  sign(x+.027,14.468,z+.006,yaw,.96,.231,'',paper,0x192e5d);
  sign(x+.03,14.468,z+.007,yaw,.58,.094,'동양미래대학교',paper);
  for(const side of [-1,1])box(metal,x+side*.093+.019,x+side*.093+.052,z-side*.394-.027,z-side*.394+.027,14.275,14.305);
 }
 // P33 and P45. Identical fall warnings viewed from opposite sides of campus.
 for(const [x,y,z,a] of [[-67.575,13.682,-113.46,east-.222],[-157.737,17.26,-134.70,-east-.222]]){
  const label=(u,v,w,h,t,c)=>sign(x+u*Math.cos(a),y+v,z-u*Math.sin(a),a,w,h,t,c);
  label(.057,.064,.46,.139,'추락위험',paper);
  label(-.235,.068,.132,.165,'⚠',0xe34833);
  label(.012,-.066,.587,.094,'난간에 오르지 마시오',paper);
 }
 // R09, P44. The notice case is on the left brick pier, beneath the
 // address plaque. A pair of paper notices is fixed to the glazing.
 box(0x554840,-147.304,-147.27,-159.73,-159.197,22.58,22.993);
 sign(-147.266,22.79,-159.464,east,.492,.368,'',paper,0xd8dbd6);
 for(let i=0;i<3;i++){
  const z=-159.321-i*.145;
  sign(-147.261,22.798,z,east,.129,.21,'',ink,[paper,0xe1dbe9,paper][i]);
  box(i===1?navy:0x976547,-147.257,-147.254,z-.058,z+.058,22.85,22.877);
  for(let j=0;j<3;j++)box(0x99a0a5,-147.257,-147.254,z-.052,z+.048,22.753+j*.029,22.76+j*.029);
 }
 sign(-147.398,22.969,-163.372,east,.354,.202,'동양미래대학교',paper,navy);
 for(const [x,z,target] of [[-147.479,-160.936,model.getObjectByName('Door_7h-lobby_0')],[-147.519,-162.658]]){
  sign(x,22.981,z,east+.027,.322,.283,'',ink,0xe4dfbd,target);
  for(let i=0;i<4;i++)sign(x+.004,22.951+i*.033,z+(i%2)*.042,east+.027,.27-(i%2)*.084,.01,'',ink,0x878375,target);
 }
 finish();
}

// P25, P27 and P28. A glass stair shelter, mounted lettering and wayfinding
// blades, in the same directions as the survey. Omit illegible small print.
function plaza(model){
 const {box,sign,finish}=details(model,null);
 const gray=0x686e70;
 for(const [x,y,z,a,w,t] of [
  [45.62,16,-31.988,south+.344,1,'‹    2  호관'],
  [44.72,15.819,-31.706,south+.265,.833,'3  호관   ›'],
  [44.556,15.65,-31.827,south-.022,1.15,'4·5·6·7  호관    ›'],
  [44.556,15.475,-31.827,south-.022,1.15,'8  호관           ›'],
  [44.556,15.302,-31.827,south-.022,1.15,'운 동 장          ›']])
  sign(x,y,z,a,w,.153,t,paper,gray);
 box(ink,39.84,40.616,-33.611,-33.56,15.251,15.53);
 sign(40.224,15.436,-33.615,south,.686,.173,'1  주차장',paper);
 sign(40.224,15.312,-33.615,south,.57,.075,'Parking Entrance',paper);
 // The same campus headline is visible on the other glass shelter at H2.
 for(const [x,z,y,a] of [[38.523,-33.551,14.895,south],[73.26,-68.944,11.962,-east]]){
  sign(x,y,z,a,1.56,.175,"CREATE WHAT’S NEXT",paper);
  sign(x,y-.142,z,a,1.55,.107,'The future begins at Dongyang Mirae University',paper);
 }
 sign(38.514,14.385,-33.551,south,1.46,.172,'Every choice you make today\nbecomes a new possibility for tomorrow.',paper);
 sign(38.514,14.043,-33.551,south,1.46,.172,'And even now,\nwe continue moving forward into the future.',paper);
 for(const x of [35.49,36.89,38.29,39.64,41.06]){
  box(metal,x-.02,x+.02,-33.566,-33.539,15.452,15.619);
  box(0xb4b5b3,x-.043,x+.043,-33.601,-33.512,15.596,15.626);
 }
 finish();
}

// P46–47. The court planting narrows towards the blue playing surface.
// The posts follow the back of the surveyed bed, clear of the stair route.
function courtGarden(model){
 const origin=[-69.623,0,-104.911,12.787];
 const {box,part,group,finish}=details(model,null,origin);
 // Follow the exposed edge of the Hall 6 paving down to the court.
 // The short return at the drain keeps the gutter clear of the wall.
 const lip=[[-83.0412,12.6843,19.7694],[-81.0151,13.0711,19.7602],
  [-80.8892,13.0975,19.7587],[-80.5927,13.1766,19.7545],
  [-80.5994,13.203,20.1617],[-79.8938,13.3876,20.1728],[-78.7229,13.7216,20.1685]];
 for(let i=1;i<lip.length;i++){
  const [x,y,z]=lip[i-1],[X,Y,Z]=lip[i];
  for(const [drop,depth,color] of [[0,.065,0x979792],[.065,.083,0x585855],[.083,null,0xaaa79d]]){
   const g=new PlaneGeometry(),p=g.attributes.position;
   p.setXYZ(0,x,y-drop,z);p.setXYZ(1,X,Y-drop,Z);
   p.setXYZ(2,x,depth===null?12.3:y-depth,z);
   p.setXYZ(3,X,depth===null?12.3:Y-depth,Z);
   g.computeVertexNormals();
   part(g,color,0,0,0);
  }
 }
 // Continue the metal lining of the stair flank over the exposed end wall.
 box(0x454b4c,-90.35,-90.286,1.38,8.979,12.71,16.132);
 for(let i=0;i<6;i++){
  const z=1.39+1.264*i;
  for(let j=0;j<3;j++){
   const y=12.979+1.05*j;
   box((i+j)%3?0x828789:0x808687,-90.371,-90.344,z,z+1.256,y,y+1.042);
  }
 }
 box(0x4b5051,-90.366,-90.343,1.38,8.98,12.74,12.97);
 box(0x72787a,-90.37,-90.05,8.963,9.007,12.74,16.127);
 const shrubs=[];
 const fence=model.getObjectByName('DMU_H6_SPORT_FIELD_WOVEN_NET');
 const edge=[[-102.43,13.55,-.06],[-101.78,13.29,1.74],[-100.74,13.1,4.64],
  [-100.19,12.99,7.93],[-99.82,12.94,10.64],[-99.46,12.88,13.31]];
 const panels=[];
 for(const [i,[x,y,z]] of edge.entries()){
  box(0x5a625f,x-.029,x+.029,z-.029,z+.029,y-.12,y+1.94);
  if(!i)continue;
  const [u,h,v]=edge[i-1],length=Math.hypot(x-u,z-v);
  for(const [rise,r,color] of [[-.13,.081,0x88877d],[.12,.072,0xa29f94],[1.07,.016,0x555e5e],[1.84,.026,0x828a89]]){
   const rail=box(color,-r,r,-length/2,length/2,rise-(rise<0?.23:r),rise+(rise<0?.23:r));
   rail.geometry.rotateY(Math.atan2(x-u,z-v));
   const p=rail.geometry.attributes.position;
   for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)+p.getZ(j)*(y-h)/(z-v));
   rail.position.set((u+x)/2,(h+y)/2+rise,(v+z)/2);
  }
  if(!fence)continue;
  const g=new PlaneGeometry(1,1),{position:p,uv}=g.attributes;
  for(let j=0;j<4;j++){
   const t=j%2,a=j<2?1.84:.15;
   p.setXYZ(j,t?x:u,(t?y:h)+a,t?z:v);
   uv.setXY(j,t*length/.57,a/.285);
  }
  panels.push(g);
 }
 if(panels.length){
  const net=new Mesh(mergeGeometries(panels),fence.material);
  net.name='Court garden · woven fence';
  group.add(net);
 }
 let seed=377;
 const next=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
 function crown(x,z,y,r,h){
  // Same 54-vertex proxy as the upper stair garden. The vegetation pass
  // replaces each crown with sprays from the common atlas.
  shrubs.push(new SphereGeometry(1,8,5).scale(r,h,r).translate(x,y,z));
 }
 for(const [x,z,y,r] of [[-100.31,2.31,13.16,.58],[-99.98,3.52,13.14,.43],[-99.99,4.48,13.07,.58],
  [-99.16,7.06,12.99,.44],[-99.31,9.87,12.94,.51],[-98.95,11.36,12.91,.41]]){
  part(new CylinderGeometry(.042,.068,.65,7),0x514337,x,y+.23,z);
  crown(x,z,y+.57,r,r*1.16);
  crown(x+.27,z-.15,y+.31,.31,.29);
 }
 for(let i=0;i<37;i++){
  const z=1.05+next()*11.9;
  crown(-96.86-.017*z+.2*next(),z,13.012-.011*z,.08+next()*.14,.085+next()*.158);
 }
 const hedge=new Mesh(mergeGeometries(shrubs),new MeshStandardMaterial({color:0x454f39,roughness:.98}));
 hedge.name='H7 planting';
 group.add(hedge);
 // Two gathered leaf sacks by the second tree.
 for(const [x,z,color] of [[-98.12,8.48,0xaa4b34],[-98.61,8.34,0xc1a13e]]){
  const g=new CylinderGeometry(1,1,.78,11,6),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const k=p.getY(i)/.78+.5,r=[.18,.24,.25,.225,.202,.051,.095][Math.round(k*6)]*(.91+.15*next());
   p.setXYZ(i,r*p.getX(i)+k*k*.08,p.getY(i),p.getZ(i)*r*.89);
  }
  g.computeVertexNormals();
  part(g,color,x,13.315,z);
  part(new CylinderGeometry(.063,.063,.028,8),0x554334,x+.055,13.574,z);
 }
 finish();
}

export function detailGrounds(model,{block}){
 courtGarden(model);
 studio(model);fifth(model);notices(model);plaza(model);
 // P65, on the door glass itself, so the decals swing with the leaves.
 const porch=details(model,'inside8f2',[-99.85,0,-31.10,13]);
 for(const [i,x] of [-.454,.454].entries()){
  const leaf=model.getObjectByName('Door_h8-second_'+i);
  porch.sign(x,4.634,-1.503,0,.68,.157,'DONGYANG MIRAE\nUNIVERSITY',paper,null,leaf);
  if(!i)porch.sign(x-.13,4.883,-1.502,0,.143,.062,'금연',0xa92630,paper,leaf);
 }
 porch.tileGrid(-1.412,1.413,-3.37,-1.57,3.406,.59,.59,0x958f84);
 porch.finish();
 const upper=details(model,'inside8f3',[-99.85,0,-31.10,13]);
 upper.tileGrid(-1.412,1.413,-3.37,-1.57,7.886,.59,.59,0x958f84);
 upper.finish();
 // P23 and P24. The tiered timber seat and white end blocks start beyond
 // the blue numeral, ending before the wider landing by the ramp.
 const {box,finish}=details(model,null);
 for(let i=0;i<2;i++){
  const z=-82.48-i*.57,h=10.591+i*.39;
  box(0x765446,81.02,85.18,z-.58,z,9.995,h);
  for(let j=0;j<5;j++)box(0x92684c,81.02,85.18,z-.55+j*.11,z-.45+j*.11,h,h+.037);
  for(const x of [81.01+i*.46,83.92-i*.28])box(0xe1ded5,x,x+.61,z-.57,z+.021,h-.364,h+.055);
 }
 block(81.01,85.18,-83.63,-82.458,9.6,11.12);
 finish();
}
