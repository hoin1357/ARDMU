import {details} from './detail-kit-v58.mjs';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';

const east=Math.PI/2,west=-east,north=Math.PI;
const navy=0x243f67,paper=0xf2f0eb,ink=0x34393e;

// V14 74–77 s shows three individual cases. Keep the readable titles,
// colour blocks and relative sizes, without guessing small print or QR codes.
function notices({box,sign}){
 for(const z of [-21.92,-23.85,-25.78]){
  box(0xa7a9a9,70.688,70.733,z-.95,z+.95,1.045,2.268);
  box(0xc0c6c4,70.733,70.741,z-.936,z+.936,1.061,2.194);
  sign(70.743,2.229,z-.681,east,.513,.073,'DONGYANG MIRAE UNIVERSITY',paper,navy);
 }
 function sheet(z,y,w,h,color){
  box(color,70.741,70.746,z-w/2,z+w/2,y-h,y);
 }
 function lines(z,y,w,c=0x85868b){
  for(let i=0;i<4;i++)box(c,70.746,70.75,z-w*(i===3?.15:.43),z+w*.43,y-i*.033,y+.012-i*.033);
 }
 sheet(-21.38,1.951,.282,.396,0xd2e1f0);
 lines(-21.38,1.801,.254,0x4273ad);
 sheet(-21.803,1.951,.382,.54,0x98aade);
 lines(-21.803,1.916,.318,0x404b7c);
 sign(70.752,1.79,-21.803,east,.308,.082,'모집',0x202448);
 lines(-21.803,1.692,.323,0x4d5781);
 for(const [z,h] of [[-22.439,.46],[-23.666,.82]]){
  sheet(z,2.115,.585,h,0x303341);
  sign(70.753,2.043,z+.068,east,.397,.1,'G-Valley',paper);
  for(let i=-3;i<=3;i++){
   const y=1.817+i*.024;
   box(0x789553,70.746,70.751,z-.221+Math.abs(i)*.026,z+.017,y,y+.019);
  }
  lines(z+.139,1.951,.253,paper);
  for(const u of [-.18,-.102,-.024]){
   box(0xd6d8da,70.746,70.751,z+u+.126,z+u+.164,1.746,1.785);
   box(0x717785,70.746,70.751,z+u+.117,z+u+.174,1.714,1.725);
  }
  if(h>.5)lines(z,1.486,.54,0xcacac9);
 }
 sheet(-22.439,1.647,.587,.435,0xcad3e5);
 box(0x57545c,70.747,70.751,-22.418,-22.18,1.511,1.594).rotation.x=.42;
 box(0xe0be40,70.751,70.753,-22.406,-22.192,1.529,1.576).rotation.x=.42;
 for(let i=0;i<6;i++){
  const z=-22.67+.033*i;
  box([0x424237,0x76864b,0x924f3b][i%3],70.747,70.751,z,z+.031,1.514,1.563+.023*(i%4));
 }
 for(let i=0;i<5;i++){
  const z=-22.669+i*.116;
  box(paper,70.746,70.75,z-.05,z+.05,1.292,1.453);
  box(0x4766a1,70.75,70.754,z-.05,z+.05,1.294,1.315);
  box(ink,70.75,70.754,z-.031,z+.031,1.331,1.368+i%3*.026);
 }
 sheet(-24.445,2.013,.58,.685,paper);
 sign(70.752,1.946,-24.344,east,.326,.1,'LAYERS',ink);
 for(const [i,c] of [0x3d715f,0xba9941,0xc1577b,0x287670,0x255379,0x926178].entries()){
  const y=1.831-i*.059;
  box(c,70.746,70.75,-24.735,-24.155,y,y+.056);
  box(ink,70.75,70.751,-24.735,-24.155,y+.003,y+.009);
 }
 sign(70.753,1.411,-24.58,east,.31,.165,'축적된 시간\n펼쳐질 가능성',paper,ink);
 sheet(-25.194,1.855,.163,.238,paper);
 lines(-25.194,1.789,.154,navy);
 sheet(-25.762,1.873,.172,.256,0xe7bd37);
 lines(-25.762,1.824,.142,ink);
 for(const [z,c,a] of [[-26.069,paper,0x777086],[-26.475,0x372d44,paper]]){
  sheet(z,2.031,.399,.576,c);
  lines(z,1.958,.328,a);
  for(let j=0;j<4;j++)box(0x9994ae,70.746,70.752,z-.068,z+.068,1.513+j*.041,1.543+j*.041).rotation.x=.24*j;
 }
}

function gallery(model){
 const floor=model.getObjectByName('DMU_FLOOR_1h-1f');
 const kit=details(model,'1h-1f');
 const {box,sign,tileGrid,finish}=kit;
 // Tile counts from V14, I162151 and I162159, measured against door spans.
 tileGrid(43.63,53.23,-18.47,-7.05,.032,.8,.8,0xc3bcb4,.005);
 tileGrid(49.83,53.23,-19.03,-18.47,.032,.8,.56,0xc3bcb4,.005);
 tileGrid(53.23,73.63,-19.7,-16.7,.032,.6,.6,0xc0bcb4);
 tileGrid(53.23,63.83,-16.7,-12.04,.032,.6,.6,0xb8b7b1);
 tileGrid(54.28,55.73,-12.04,-10.39,.032,.6,.6,0xb8b7b1);
 tileGrid(53.63,65.33,-27.8,-19.7,.032,.6,.6,0xababaa);
 tileGrid(70.63,76.77,-37.1,-19.7,.032,.6,.6,0xbfbeb5);
 tileGrid(65.63,70.63,-30.45,-27.3,.032,.6,.6,0xbfbeb5);
 tileGrid(76.77,83.63,-29.55,-27.45,.032,.6,.6,0xbfbeb5);
 // I162159. Keep the displayed award but omit the personal names below it.
 for(const z of [-17.745,-16.74,-15.735]){
  for(const y of [.89,1.456])box(0xa0dafa,43.69,43.701,z-.497,z+.497,y,y+.554);
 }
 sign(43.705,1.793,-16.74,east,1.85,.18,'Congratulations!',0x34518a);
 sign(43.705,1.572,-16.74,east,2.82,.206,'2026 전국 대학생 UAM 올림피아드',navy);
 sign(43.705,1.32,-16.74,east,2.65,.313,'우수상 수상',0x20498d);
 sign(43.705,1.066,-16.74,east,1.79,.145,'동양미래대학교',paper,navy);
 sign(43.652,1.51,-14.79,east,.39,.175,'〈 디자인홍보실\n〈 도서관',paper);

 // I181328 and V14 50 s. The application banner is vertical and stands
 // beside the counter. Replace the placard and two blank notice cases.
 for(const id of [9,45,46]){
  const o=floor.getObjectByName('geometry_'+id);
  const {geometry}=trimVolumes(o,[[56.08,56.78,1.01,1.65,-15.74,-15.56],[70.7,70.96,1.06,2.28,-26.76,-20.94]]);
  if(geometry)o.geometry=geometry;
 }
 box(ink,54.94,55.23,-15.28,-14.61,.03,.056);
 box(ink,55.022,55.046,-15,-14.974,.056,1.89);
 box(paper,55.003,55.022,-15.266,-14.67,.116,1.88);
 for(const h of [.097,1.88])box(navy,54.994,55.031,-15.28,-14.656,h,h+.019);
 sign(54.999,1.715,-14.968,west,.596,.33,'입시지원팀',paper,navy);
 sign(54.999,1.005,-14.968,west,.46,1.068,'원\n서\n접\n수\n처',navy);
 sign(54.999,.363,-14.968,west,.544,.081,'대학본부(1호관) 1층 102호',0xa4424a);
 sign(54.999,.229,-14.968,west,.55,.091,'동양미래대학교',navy);
 box(0x9baac1,53.3,53.81,-15.55,-15.46,1.444,1.915);
 sign(53.572,1.678,-15.558,north,.458,.447,'↑ 입시지원팀\n↑ 입시상담실\n← 웰컴갤러리',navy,0xe6efff);
 // Office numbers are from the registered rooms, not the small video lettering.
 sign(55.726,1.73,-11.657,west,.329,.068,'102',paper,navy);
 sign(55.726,1.634,-11.657,west,.329,.124,'입시지원팀',ink,paper);
 sign(54.931,3.078,-19.664,0,1.643,.193,'103    웰컴라운지',paper);
 // Food restrictions appear on the lounge pier and the table cards.
 box(paper,53.58,53.588,-19.246,-18.971,1.33,1.695);
 sign(53.591,1.645,-19.109,east,.249,.053,'음식물 섭취 제한',0x863d3a);
 box(0x70a595,53.588,53.591,-19.104,-18.998,1.437,1.591);
 box(0xd49a83,53.588,53.591,-19.222,-19.116,1.437,1.591);
 sign(53.595,1.519,-19.17,east,.094,.108,'⊘',0x9f3035);

 // I162151: small folded notices on the long tables in the Welcome Lounge.
 for(const [x,z,y] of [[59.13,-23.85,.775],[63.42,-24.45,.8]]){
  box(ink,x-.068,x+.068,z-.094,z+.094,y,y+.015);
  box(paper,x-.013,x+.013,z-.084,z+.084,y+.015,y+.247);
  sign(x-.016,y+.223,z,west,.154,.035,'음식물 섭취 제한',0x8e3c36);
  box(navy,x-.014,x+.014,z-.075,z+.075,y+.183,y+.205);
  for(const a of [0,.02,.04])box(0x999b96,x-.015,x+.015,z-.066,z+.066,y+.139-a,y+.146-a);
 }
 notices(kit);
 sign(76.735,1.411,-21.78,west,.18,.038,'남자화장실',ink,paper);
 sign(76.735,1.411,-25.17,west,.18,.038,'여자화장실',ink,paper);
 // I155826: one plate at the right of the elevator call button.
 sign(76.927,1.901,-33.111,west,.562,.098,'대학본부               1F',paper,navy);
 const directory=['','법인사무국','총장실          부총장실\n학생처장실        부속실\n종합회의실      사무처장실','교무입학처     교무입학처장실\n감사장 / 대외평가실','기획혁신처        산학협력단\n기획혁신처장실   산업기술연구소장실','사무처           소강당','출구(잔디광장)      학생성공지원팀\n학생활동지원팀       교육지원팀\n학생서비스센터     학생서비스센터장실\n현장실습지원센터     취업지원센터\n국제교류센터         강의실','전산실습실      교수연구실\n예비군연대          교양과','강의실','웰컴라운지        웰컴갤러리\n강의실          입시지원팀\n입학상담센터      출구(고척돔 방면)'];
 let top=1.849;
 for(const [i,line] of directory.entries()){
  const h=.061*line.split('\n').length,y=top-h/2;
  sign(76.926,y,-33.437,west,.077,h-.003,(10-i)+'F',paper,0x626877);
  sign(76.925,y,-33.113,west,.565,h-.003,line,ink,0xebeae4);
  top-=h;
 }
 finish();
}

// V28 41–50 s. The library door itself belongs to the connector.
function link({box,sign,tileGrid}){
 tileGrid(36.83,43.63,-19.7,-16.7,13.517,.6,.6,0xbdb6ae);
 sign(42.924,15.101,-16.765,north,.574,.175,'〈 대학본부\n학생서비스센터',ink);
 box(0x444654,39.155,41.157,-16.78,-16.755,13.519,16.56);
 sign(40.653,15.025,-16.787,north,.932,2.693,'STU\nDENT\nSER\nVICE\nCEN\nTER',0xe1dfd8);
 for(let i=0;i<12;i++){
  const z=-16.751-i*.06;
  box(0xcac8bd,36.886,36.934,z-.026,z,13.53,15.695);
 }
 sign(36.94,15.177,-17.231,east,.415,.216,'도서관 〉\n미래나눔',ink,paper);
 box(ink,37.012,37.244,-17.374,-17.009,13.517,13.546);
 box(ink,37.114,37.14,-17.201,-17.177,13.546,14.652);
 box(ink,37.112,37.148,-17.425,-16.955,14.5,14.817);
 sign(37.153,14.658,-17.19,east,.422,.27,'△\n문이 천천히 열립니다\n조심해 주세요',0x27201e,0xeab435);
}

function service(model){
 const kit=details(model,'1h-4f');
 const {box,sign,finish}=kit;
 link(kit);
 // V01 24 s. Keep the big hanging sign. Letter the smaller transom behind it.
 sign(75.889,15.862,-28.102,west,1.61,.132,'동양미래대학교   │   401  취업지원센터',navy,paper);
 // These two back offices are identified by their registered room names.
 for(const [x,n,label] of [[83.35,'401-1','학생성공지원팀'],[88.05,'401-2','현장실습·공학기술교육혁신센터']]){
  sign(x,15.182,-27.165,north,.516,.064,n,paper,navy);
  sign(x,15.086,-27.165,north,.516,.128,label,ink,paper);
 }
 // V28 33–36 s. Narrow vertical bands on the two leaves, long pulls
 // and a yellow threshold behind each freestanding directory.
 for(const x of [48.13,57.73]){
  const plate=x===48.13?49.3:56.57;
  sign(plate,15.182,-16.811,north,.344,.064,'402',paper,navy);
  sign(plate,15.086,-16.811,north,.344,.128,x===48.13?'학생활동지원팀':'교육지원팀',ink,paper);
  for(let i=-8;i<=8;i++){
   if(!i)continue;
   const u=x+i*.076;
   box(0xb5c0bb,u-.015,u+.015,-16.824,-16.796,13.625,15.665);
  }
  for(const side of [-1,1]){
   const u=x+side*.085;
   box(0x2a2e30,u-.014,u+.014,-16.926,-16.895,14.32,14.98);
   for(const y of [14.32,14.95])box(0x2a2e30,u-.014,u+.014,-16.908,-16.705,y,y+.03);
  }
  box(0xdcb442,x-.626,x+.626,-16.94,-16.836,13.517,13.524);
 }
 // V28 18–21 s, V01 5 s. Glass bays are numbered from the window.
 for(let i=0;i<3;i++){
  const z=-10.05-i*1.3;
  sign(67.438,13.979,z,east,.855,.875,String(i+1),paper);
 }
 const colors=[0xe8e3dc,navy,0x4f6e45,0x71444b,0xb2977d,0x617646];
 for(const [i,[x,y,w,h]] of [[66.69,15.495,.313,.351],[67.084,15.417,.367,.353],[66.671,15.08,.381,.68],[67.097,15.039,.412,.58],[66.745,14.347,.284,.365],[67.096,14.404,.377,.287]].entries()){
  box(paper,x-w/2,x+w/2,-13.217,-13.198,y-h,y);
  box(colors[i],x-w*.48,x+w*.48,-13.223,-13.217,y-h*.56,y-.008);
  for(let j=0;j<3;j++)box(0x626976,x-w*.37,x+w*.37,-13.223,-13.217,y-h*(.667+j*.103),y-h*(.643+j*.103));
  if(i===2||i===5)sign(x,y-.06,-13.227,north,.282,.064,'G-Valley',paper);
  if(i===2||i===3){
   for(let j=0;j<3;j++)box(0xc7bf99,-.08+x-j*.017,.08+x+j*.017,-13.227,-13.223,y-.157-j*.039,y-.135-j*.039);
  }
 }
 // Twin display terminals set into the wall behind the counter.
 box(0x948d80,62.68,62.82,-15.865,-13.321,13.53,15.671);
 box(0x393737,62.82,62.85,-15.843,-13.344,13.57,15.609);
 box(0xb9b4aa,62.734,62.903,-15.915,-13.27,15.61,15.798);
 for(const z of [-14.51,-15.362]){
  box(0xc8c7bb,62.85,63.198,z-.304,z+.304,13.536,15.512);
  box(ink,63.198,63.212,z-.27,z+.27,14.327,15.458);
  box(0xb4d4ee,63.212,63.22,z-.238,z+.238,14.679,15.407);
  sign(63.226,15.29,z,east,.474,.135,'증명서 발급',paper,navy);
  for(let k=0;k<4;k++){
   const y=15.12-k*.104;
   box(k===3?0x4d7299:paper,63.22,63.226,z-.18,z+.18,y,y+.059);
  }
  box(0x222627,63.198,63.227,z-.209,z+.209,14.04,14.123);
  box(0xa8a59e,63.198,63.312,z-.233,z+.233,14.015,14.04);
 }
 for(let i=0;i<4;i++){
  const z=-14.041-i*.323;
  box(0x9f9c96,64.917,65.035,z-.152,z+.152,14.004,14.302);
  box(0x4b504d,65.035,65.044,z-.149,z+.149,14.035,14.293);
  box(paper,65.044,65.067,z-.111,z+.111,14.036,14.087);
  box(colors[i],65.067,65.071,z-.111,z+.111,14.083,14.096);
 }
 // V28 frame 552. Stagger the six leaflets on three narrow uprights.
 for(const [i,z] of [-14.02,-14.23,-14.44].entries()){
  box(0xbbb7aa,64.702,64.729,z-.017,z+.017,14.448,15.094);
  for(let j=0;j<2;j++){
   const y=14.509+j*.29+(i===1?.121:0);
   box(0xd4cec1,64.699,64.839,z-.096,z+.096,y,y+.015);
   box(paper,64.729,64.766,z-.066,z+.066,y+.015,y+.218);
   box([0xa79e8f,0x893d4f,0xdf902e,0x7296b1,0x873442,0xc47385][j*3+i],64.766,64.77,z-.062,z+.062,y+.067,y+.213);
   box(paper,64.77,64.774,z-.048,z+.048,y+.144,y+.155);
  }
 }
 finish();
}

export function detailH1(model){
 gallery(model);
 service(model);
}
