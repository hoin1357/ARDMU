import {details} from './detail-kit-v58.mjs';
import {lobbyPosts,lawnPosts} from './library-gates-v64.mjs';
import {Vector3} from 'three';

const ivory=0xe6e0d2, ink=0x22272b, red=0xbc3345, blue=0x374970, metal=0x959c9f;
const half=Math.PI/2;

// Only unmask the study room glazing. Outer windows share both original
// material batches and must retain their existing finish and visibility.
function studyWindows(model,id,fixed,leaves,axis,at){
 const floor=model.getObjectByName('DMU_FLOOR_'+id),pane=n=>floor.getObjectByName('geometry_'+n);
 const mesh=pane(fixed),g=mesh.geometry,p=g.attributes.position,pt=new Vector3();
 const glass=mesh.material.clone(),keep=[],front=[];
 glass.transparent=true;glass.opacity=.2;glass.depthWrite=false;
 for(const key of leaves)pane(key).material=glass;
 const index=i=>g.index?g.index.getX(i):i;
 const inside=i=>Math.abs(pt.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)[axis]-at)<.025;
 for(let i=0;i<(g.index?.count??p.count);i+=3){
  const a=index(i),b=index(i+1),c=index(i+2);
  const dest=inside(a)&&inside(b)&&inside(c)?front:keep;
  dest.push(a,b,c);
 }
 const panels=mesh.clone();panels.name='Study room windows';
 panels.material=glass;panels.geometry=g.clone().setIndex(front);
 mesh.geometry=g.clone().setIndex(keep);mesh.parent.add(panels);
}

// V26 00:53–57, turning from the blue bench to the terrace. The display
// is open-backed. The depth of the desk behind the shelves is inferred.
function studentCenter(box,sign){
 const white=0xf5f1e7,mint=0xbecfc5,steel=0x65696b,navy=0x193d63,gold=0xcda863;
 const front=(z,y,w,h,text,fg=ink,bg)=>sign(35.579,y,z,-half,w,h,text,fg,bg);
 // Stone joints and lettering above the two pots beside the glass door.
 for(const [z,Z] of [[-9.54,-7.92],[-2.12,1.15]]){
  box(metal,35.575,35.591,z,Z,.032,.112);
  for(const y of [.73,1.44,2.15,2.86])box(0xbdb8ae,35.586,35.59,z,Z,y,y+.005);
 }
 front(-8.72,1.702,1.23,.205,'학생홍보센터');
 front(-8.72,1.536,1.14,.084,'STUDENT PROMOTION CENTER',steel);
 for(const [z,h,r] of [[-9.02,.39,.143],[-8.43,.58,.107]]){
  const x=35.31;
  box(white,x-r,x+r,z-r,z+r,.043,h);
  box(0x4b3b30,x-r+.02,x+r-.02,z-r+.02,z+r-.02,h,h+.009);
  for(let j=-1;j<=1;j++){
   const u=z+j*.086;
   box(0x586042,x-.007,x+.007,u-.006,u+.006,h,h+.52-.09*j).rotation.x=.15*j;
   box(j?0x38563a:0x4d703f,x-.045,x+.045,u-.016,u+.016,h-.036,h+.247).rotation.x=j*.94;
   box(0x527646,x-.019,x+.019,u-.03,u+.03,h-.034,h+.167).rotation.z=j?1:-.91;
   if(r<.14){
    const top=h+.497-.09*j,tip=u+.034*j;
    for(const a of [-.83,.83])box(0xd58a99,x-.021,x+.012,tip-.013,tip+.013,top-.042,top+.042).rotation.x=a;
    box(0xffdb8b,x-.032,x-.02,tip-.012,tip+.012,top-.01,top+.01);
   }
  }
 }

 // Satin film, chrome rails and a pull with two short stand-offs.
 for(const z of [-7.914,-6.812,-4.47,-2.126])
  box(steel,35.589,35.634,z-.012,z+.012,.04,2.451);
 for(const y of [.039,2.42])box(metal,35.575,35.654,-7.922,-2.118,y,y+.035);
 box(steel,35.583,35.65,-7.922,-7.748,.044,.127);
 for(const y of [.998,1.455])box(steel,35.493,35.646,-6.964,-6.937,y,y+.024);
 box(steel,35.486,35.516,-6.965,-6.936,.967,1.506);
 box(metal,35.484,35.488,-6.961,-6.955,.967,1.506);
 front(-7.355,1.587,1.06,.122,'학생홍보센터',navy,0xe6ede9);
 front(-6.95,1.709,.112,.045,'당기세요',ink,white);

 // White cubbies, journals, presentation copies and award plaques.
 box(mint,35.649,35.978,-6.8,-2.13,.081,.91);
 for(let j=0;j<=6;j++){
  const z=-6.792+j*.774;
  box(white,35.661,35.972,z-.012,z+.012,.91,2.42);
 }
 for(const y of [.91,1.415,1.92,2.402])box(white,35.65,35.991,-6.8,-2.13,y,y+.022);
 const covers=[navy,0xaf5d46,0x437579,0xe3ba66,0xefe4c8,0x605b6a,0x889ca1];
 for(let j=0;j<6;j++)for(let k=0;k<3;k++){
  const z=-6.405+j*.774,y=.932+k*.505,n=j+6*k;
  if(n===8||n===16){
   for(let i=0;i<4;i++){
    const u=z+i*.015,v=y+i*.041;
    box(covers[(i+j)%7],35.713,35.938,u-.154,u+.154,v,v+.041);
    box(ivory,35.711,35.713,u-.15,u+.15,v+.005,v+.036);
   }
  }else if(n%4===1){
   box(ink,35.704,35.858,z-.135,z+.135,y,y+.048);
   box(gold,35.741,35.782,z-.103,z+.103,y+.048,y+.365);
   box(0x5a4634,35.736,35.741,z-.095,z+.095,y+.056,y+.357);
   sign(35.733,y+.229,z,-half,.154,.105,n===5?'공 로 패':'감 사 패',gold);
  }else if(n%3===0){
   const color=covers[n%covers.length];
   box(color,35.707,35.755,z-.126,z+.126,y,y+.342);
   sign(35.703,y+.265,z,-half,.205,.082,n===6?'동양미래대':'DMU',color===0xefe4c8?navy:white);
   box(gold,35.702,35.707,z-.126,z+.126,y+.069,y+.081);
  }else{
   for(let i=0;i<4+n%3;i++){
    const u=z-.283+.056*i+.17*(j%2),h=.238+((n*3+i)%5)*.025;
    box(covers[(n+i)%7],35.72,35.939,u,u+.053,y,y+h);
    box(white,35.718,35.72,u+.006,u+.047,y+.032,y+.064);
   }
  }
 }
 // Cross-braced booklet stand on the hall side of the door.
 for(const x of [35.226,35.515]){
  for(const z of [-6.647,-6.219])box(ivory,x,x+.032,z,z+.032,.033,.48);
  for(const a of [-.87,.87])box(ivory,x,x+.027,-6.43,-6.403,.019,.545).rotation.x=a;
 }
 box(white,35.201,35.571,-6.677,-6.16,.48,.516);
 for(const [z,h,c] of [[-6.55,.594,navy],[-6.303,.566,gold]]){
  box(ivory,35.237,35.524,z-.103,z+.103,.516,h);
  box(c,35.234,35.527,z-.106,z+.106,h,h+.006);
  box(white,35.276,35.302,z-.09,z+.09,h+.006,h+.008);
 }
 front(-6.42,.811,.316,.191,'동양미래대학교\n홍보 책자',navy,white);

 // Worktop, monitor, chair, copier and the back-wall noticeboard.
 box(0xc0a483,36.164,36.731,-8.65,-7.04,.745,.788);
 box(white,36.207,36.696,-8.61,-8.157,.045,.745);
 box(steel,36.34,36.554,-7.851,-7.488,.789,.814);
 box(steel,36.425,36.48,-7.712,-7.634,.81,1.156);
 box(ink,36.396,36.447,-7.947,-7.386,.955,1.29);
 box(0x314458,36.389,36.397,-7.936,-7.397,.97,1.28);
 box(steel,36.184,36.312,-7.863,-7.479,.788,.807);
 box(steel,35.973,36.028,-7.734,-7.674,.042,.503);
 box(navy,35.772,36.159,-7.906,-7.502,.47,.533);
 box(navy,35.754,35.813,-7.906,-7.502,.513,.987);
 box(0xd4d3ce,36.154,36.706,-7.006,-6.383,.07,1.061);
 for(const y of [.304,.514,.73,.952])box(steel,36.146,36.154,-6.962,-6.427,y,y+.018);
 box(ink,36.347,36.706,-6.995,-6.395,1.061,1.179);
 box(white,36.129,36.724,-7.002,-6.38,1.179,1.252);
 box(0x748989,36.69,36.735,-6.28,-3.51,1.084,2.102);
 for(let i=0;i<5;i++){
  const z=-5.949+i*.479;
  box(i===2?gold:white,36.683,36.69,z-.154,z+.154,1.54-i%2*.12,1.962-i%2*.12);
 }
}

function study(model){
 const {box,sign,tileGrid,finish}=details(model,'lib-1f');
 studentCenter(box,sign);
 studyWindows(model,'lib-1f','97_7',['17_10','19_10'],'z',-15.66);
 // V14 00:04.8. Glass door numbers and the printed notice are separate
 // from the wall graphics visible through them.
 for(const [x,n] of [[16.23,3],[20.73,5]]){
  sign(x-.299,1.509,-15.63,0,.184,.127,'STUDY\nROOM',ink);
  sign(x-.147,1.509,-15.63,0,.11,.19,n,ink);
  box(ink,x-.399,x-.095,-15.642,-15.636,1.412,1.427);
  box(ink,x-.399,x-.095,-15.642,-15.636,1.38,1.396);
  box(0xf4efdf,x-.04,x+.288,-15.638,-15.63,1.49,1.794);
  sign(x+.041,1.676,-15.626,0,.154,.188,'스터디룸\n방음이\n안돼요!',ink);
  for(let i=0;i<3;i++)box(metal,x-.013,x+.092,-15.631,-15.628,1.527+i*.014,1.532+i*.014);
  // Simplified profile on the right half of the quiet reminder.
  box(0xcc7657,x+.146,x+.259,-15.63,-15.627,1.493,1.56);
  sign(x+.202,1.625,-15.626,0,.164,.235,'●',ink);
  sign(x+.189,1.601,-15.624,0,.117,.157,'●',0xf6c297);
  sign(x+.18,1.607,-15.622,0,.066,.05,'• •',ink);
  sign(x+.207,1.686,-15.622,0,.064,.075,'✿',ivory);
  box(0xf6c297,x+.169,x+.186,-15.625,-15.622,1.517,1.586);
 }
 sign(16.88,1.656,-18.088,0,1.13,1.19,'WAKE\nUP\nAND\nFIGHT',blue);
 sign(20.81,1.84,-19.288,0,1.13,1.03,'THINK\nOUT SIDE\nTHE',0x987736);
 sign(20.81,1.163,-19.288,0,.92,.34,'BOX',ink);
 for(const y of [1.335,2.385])box(ink,20.188,21.43,-19.296,-19.285,y,y+.025);
 for(const x of [20.188,21.405])box(ink,x,x+.025,-19.296,-19.285,1.36,2.385);

 // V14 00:04. Yellow warning tiles inside the turn by the service panel.
 // Keep the timber floor on the study side and the WC entrance open.
 const brass=0xd5a947,navy=0x273d53;
 tileGrid(11.58,15.7,-17.06,-15.61,.033,.60,.60,0xc0bdb4);
 for(let i=0;i<4;i++){
  const x=14.29+i*.302;
  box(brass,x,x+.298,-15.97,-15.672,.031,.037);
  for(let j=0;j<5;j++)for(let k=0;k<5;k++){
   const u=x+j*.055+.026,v=-15.945+k*.055;
   box(0xeac25c,u,u+.027,v,v+.027,.037,.042);
  }
 }
 // Project a two-sided marker past the study-room frame. The yellow
 // strip leads to a second turn beyond the end of the wood floor.
 box(navy,15.666,15.706,-15.522,-14.994,2.13,2.414);
 sign(15.71,2.274,-15.248,half,.438,.199,'화장실  →\nRESTROOM',ivory);
 sign(15.662,2.274,-15.248,-half,.438,.199,'←  화장실\nRESTROOM',ivory);
 box(navy,14.64,15.635,-17.07,-17.044,1.406,1.75);
 sign(15.138,1.577,-17.04,0,.942,.18,'←   화장실     RESTROOM',ivory);
 box(0x684631,11.58,11.604,-16.89,-14.928,.11,2.99);
 sign(11.608,1.72,-16.211,half,.47,.252,'WC',ivory);
 // Square tiles stop at the wood threshold and at the dark vending bay.
 tileGrid(22.43,34.43,-17.1,-15.02,.032,.6,.6,0xc3bfb7);
 tileGrid(22.43,24.71,-15.02,-7.7,.032,.6,.6,0xc3bfb7);
 tileGrid(24.71,34.43,-9.78,-7.7,.032,.6,.6,0xc3bfb7);
 tileGrid(34.43,43.55,-16.2,-11,.032,.6,.6,0xbebcb6);
 for(const [x,X,z] of [[22.49,25.03,-17.104],[26.24,29.16,-17.104],[38.56,43.53,-16.194]]){
  for(let u=x;u<X;u+=.9)box(0xc6c3b9,u,u+.004,z-.004,z,.12,3.025);
  for(let y=.48;y<3;y+=.45)box(0xc6c3b9,x,X,z-.004,z,y,y+.004);
 }
 for(const y of [2.28,2.73])box(0xc6c3b9,25.03,26.24,-17.108,-17.104,y,y+.004);
 box(0xc6c3b9,25.19,25.194,-17.108,-17.104,2.27,3.025);
 // V26 00:25–31. The scrolling strip sits over the timber door. Keep
 // the original vertical D-Study plate and extend the overhead legend.
 box(ink,22.57,22.59,-15.51,-13.43,2.86,2.991);
 sign(22.595,2.924,-14.47,half,1.15,.117,'D-Study 열린학습공간',0xf2f2f5);
 sign(22.499,.945,-16.1,half,.164,.12,'소화기\n↓↓',red,ivory);
 sign(39.83,.94,-16.19,0,.164,.12,'소화기\n↓↓',red,ivory);

 // V26 00:25.45. The pinboard has a dark exhibition poster on the left
 // and two notices on the right; the small print is illegible.
 box(0x383f48,26.56,28.27,-17.102,-17.043,1.03,1.975);
 for(const x of [26.58,27.41,28.234])box(metal,x,x+.018,-17.045,-17.028,1.03,1.975);
 for(const x of [26.853,27.666])sign(x,1.936,-17.037,0,.412,.057,'NOTICE BOARD',ivory);
 box(0x342b3f,26.686,27.271,-17.04,-17.031,1.096,1.889);
 sign(26.978,1.775,-17.023,0,.545,.162,'subspace',0xf3e7e5);
 sign(26.964,1.401,-17.023,0,.528,.659,'◎',0xbca2ad);
 sign(26.98,1.409,-17.021,0,.432,.455,'✦',0xf3d2a8);
 for(const [x,y,h] of [[27.485,1.54,.34],[27.48,1.14,.31]]){
  box(ivory,x,x+.257,-17.042,-17.03,y,y+h);
  box(blue,x+.018,x+.237,-17.03,-17.024,y+h-.066,y+h-.035);
  for(let i=0;i<3;i++)box(metal,x+.018,x+.2,-17.03,-17.024,y+.032+i*.032,y+.04+i*.032);
 }
 for(const x of [26.691,27.266,27.593])for(const y of [1.108,1.872])
  box(x<27.3?0xd1a350:blue,x-.013,x+.013,-17.026,-17.013,y-.013,y+.013);
 box(ink,27.643,27.718,-17.024,-17.021,1.179,1.306);
 box(ivory,27.65,27.711,-17.021,-17.018,1.195,1.298);
 // V26 00:02.5. Board beside the entry gate.
 box(0x343943,39.999,40.787,-16.195,-16.146,1.098,1.998);
 box(0x343943,40.794,41.569,-16.195,-16.146,1.098,1.998);
 sign(40.212,1.95,-16.139,0,.25,.072,'1F',ivory);
 for(const y of [1.414,1.555,1.632,1.829])box(metal,40.063,40.487,-16.146,-16.142,y,y+.006);
 for(const x of [40.063,40.227,40.481])box(metal,x,x+.006,-16.146,-16.142,1.414,1.835);
 for(let i=0;i<6;i++)box(metal,40.55,40.743,-16.146,-16.142,1.45+i*.066,1.466+i*.066);
 for(const y of [1.17,1.205,1.24])box(metal,40.067,40.727,-16.146,-16.142,y,y+.009);
 sign(41.176,1.956,-16.139,0,.532,.061,'NOTICE BOARD',ivory);
 for(const [x,y,w,h] of [[40.834,1.463,.353,.425],[41.21,1.463,.324,.425],[40.832,1.14,.23,.284],[41.076,1.14,.21,.284],[41.3,1.14,.217,.284]]){
  box(ivory,x,x+w,-16.146,-16.136,y,y+h);
  box(x<41.07?red:blue,x+.01,x+w-.01,-16.136,-16.132,y+h-.05,y+h-.025);
  for(let i=1;i<4;i++)box(metal,x+.022,x+w-.028,-16.136,-16.132,y+i*.044,y+i*.044+.008);
 }
 // Three tiers and the return bin in the vending recess, V26 00:40–42.
 box(0x286852,24.96,26.292,-11.78,-11.727,.144,1.857);
 box(0xd6e7ed,25.014,26.228,-11.727,-11.71,.79,1.807);
 const cans=[0x804552,0xc7d9e2,0x5782b0,0xe1bc67,0x769968,0x586977];
 for(let j=0;j<3;j++){
  const y=.872+.309*j;
  box(metal,25.02,26.22,-11.711,-11.68,y-.064,y-.018);
  for(let i=0;i<10;i++){
   const x=25.05+i*.119;
   box(cans[(i+j*2)%cans.length],x,x+.074,-11.71,-11.691,y,y+.178);
   box(ivory,x+.017,x+.057,-11.71,-11.691,y+.178,y+.195);
   box(ink,x+.012,x+.062,-11.681,-11.674,y-.057,y-.025);
  }
 }
 box(ink,26.022,26.219,-11.73,-11.68,.53,.747);
 box(red,26.059,26.18,-11.68,-11.674,.663,.708);
 box(ink,25.25,25.939,-11.73,-11.674,.264,.403);
 box(0x327a99,25.968,26.274,-11.724,-11.456,.03,.435);
 box(0x398cb0,25.953,26.289,-11.735,-11.444,.435,.465);
 box(0x173d51,25.98,26.26,-11.706,-11.468,.465,.47);
 // V26 00:47–53. The three wall plates line up with desk grommets.
 for(const x of [30.42,31.565,32.71]){
  box(0xbab5a5,x-.063,x+.063,-10.177,-10.082,.773,.779);
  for(const dx of [-.035,.035])box(ink,x+dx-.012,x+dx+.012,-10.15,-10.111,.779,.782);
  box(red,x-.045,x+.045,-10.311,-10.303,.834,.842);
 }
 // V14 00:36–39. Entry readers are on the rounded ends of the gates.
 for(const z of lobbyPosts){
  box(ink,41.35,41.406,z-.055,z+.055,.75,.85);
  sign(41.347,.8,z,-half,.096,.105,'↓',0x42f8ad);
  box(0x4767ac,41.35,41.37,z-.015,z+.015,.148,.594);
 }
 finish();
}

function readingRoom(model){
 const {box,sign,tileGrid,finish}=details(model,'lib-4f',[0,13.03754,0]);
 studyWindows(model,'lib-4f','34_9',['12_11','14_11','16_9','18_11'],'x',32.93);
 // V15 00:16–23. Preserve the original STUDY ROOM 1–4 lettering.
 // Room 4 has the red outline graphic; the others have whiteboards.
 for(const z of [-12.943,-9.923,-6.893]){
  box(ink,33.562,35.82,z+.007,z+.034,.869,1.985);
  box(0xe7e6db,33.584,35.798,z+.034,z+.042,.891,1.963);
  box(metal,33.564,35.82,z+.036,z+.103,.855,.89);
  for(const x of [33.642,33.824,33.983])box(x<33.8?blue:red,x,x+.122,z+.054,z+.074,.89,.908);
 }
 for(const y of [1.05,2.402])box(red,33.83,35.05,-3.882,-3.869,y,y+.039);
 for(const x of [33.83,35.014])box(red,x,x+.036,-3.882,-3.869,1.05,2.441);
 sign(34.45,1.751,-3.864,0,1.137,1.266,'THINK\nOUT OF THE\nBOX',ink);
 tileGrid(30.03,36.82,-13,-.85,.002,.6,.6,0xbdbbb5);
 tileGrid(15.48,22.02,-27.72,-18.24,.002,.6,.6,0xc1beb8);
 tileGrid(24.84,36.79,-27.72,-18.24,.002,.6,.6,0xc7c4bd);
 tileGrid(16.03,36.79,-18.24,-15.95,.002,.6,.6,0xb9b8b4);
 tileGrid(27.03,36.79,-15.95,-13,.002,.6,.6,0xb9b8b4);
 tileGrid(25.43,30.03,-10.44,-.85,.002,.6,.6,0xbdbbb5);
 for(const [x,Z] of [[21.863,-18.24],[15.494,-20.445]]){
  for(let z=-27.74;z<Z;z+=.9)box(0xc5c3ba,x,x+.002,z,z+.005,.119,3.05);
  for(let y=.45;y<3;y+=.45)box(0xc5c3ba,x,x+.002,-27.74,Z,y,y+.005);
 }
 // V15 00:01–03. Numbered bays under a two-row jacket display.
 box(0xc3ab84,7.925,8.034,-8.756,-2.32,0,2.93);
 sign(8.042,2.515,-5.539,half,3.97,.354,'Beyond The Dream',ink);
 const covers=[0xa14a39,0x353841,0xddd7c9,0xaf8e45,0x70556d,0x4c674f,0x414861];
 for(let i=0;i<10;i++)for(let j=0;j<2;j++){
  const y=1.646+j*.338,z=-7.226+i*.375;
  box(0x987449,8.033,8.154,z-.103,z+.103,y-.03,y);
  box(covers[(i*3+j)%covers.length],8.066,8.09,z-.076,z+.076,y,y+.216).rotation.z=.17;
  box(ivory,8.105,8.109,z-.04,z+.04,y+.02,y+.049);
 }
 for(let i=0;i<3;i++){
  const z=-8.715+i*2.3;
  sign(10.044,1.352,z+.107,half,.102,.109,'0'+(i+1),ink,ivory);
  box(0xcb9d43,8.093,8.113,z+.03,z+1.78,.775,1.478);
  if(!i)continue; // Existing full-size seats in bay 01.
  for(const side of [1,-1]){
   const end=side===1?z+.034:z+1.764;
   const mid=end+side*.154;
   box(0x60544b,8.541,9.748,mid-.123,mid+.123,.023,.349);
   box(0xdbbc76,8.535,9.766,mid-.154,mid+.154,.349,.456);
   box(0xd5ac61,8.535,9.766,end+side*.052-.047,end+side*.052+.047,.456,.924);
  }
 }
 // V15 00:40–43. Reader heads, indicator panels, desk and chair at the
 // lawn gates. Both counters share the same footprint in their own frame.
 for(const x of lawnPosts){
  box(ink,x-.058,x+.058,-22.871,-22.843,.692,.817);
  sign(x,.755,-22.839,0,.11,.113,'↓',0x42f8ad);
  box(blue,x-.072,x+.072,-23.675,-23.620,.95,1.032);
  for(let i=-1;i<=1;i++)box(ivory,x+i*.032-.009,x+i*.032+.009,-23.62,-23.616,.98,1.008);
 }
 sign(15.576,.955,-22.145,half,.155,.113,'소화기\n↓↓',red,ivory);
 finish();
 for(const [x,z,a] of [[21.22,-21.6,0],[35.4,-16.71,90]]){
  const {box,finish}=details(model,'lib-4f',[x,13.03754,z,a]);
  box(ivory,-.503,-.478,-.797,.797,.025,.964);
  for(const v of [-.781,.781])box(ivory,-.482,.482,v-.015,v+.015,.025,.973);
  box(ivory,-.505,-.239,-.8,.8,.991,1.026);
  for(const v of [-.678,.678])box(ivory,-.24,.495,v-.122,v+.122,.991,1.026);
  box(0x35373a,-.14,.293,-.217,.217,.43,.479);
  box(0x45484a,.26,.319,-.206,.206,.48,.85);
  box(metal,.036,.076,-.022,.022,.055,.43);
  for(const v of [-.159,.159])box(metal,-.109,.247,v-.019,v+.019,.009,.044);
  box(metal,.044,.07,-.171,.171,.03,.058);
  finish();
 }
}

export function detailLib(model){
 study(model);
 readingRoom(model);
}
