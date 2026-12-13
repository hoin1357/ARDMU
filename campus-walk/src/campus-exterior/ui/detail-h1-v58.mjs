import {CircleGeometry,PlaneGeometry} from 'three';
import {details,levelUpPoster} from './detail-kit-v58.mjs';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';

const east=Math.PI/2,west=-east,north=Math.PI;
const navy=0x243f67,paper=0xf2f0eb,ink=0x34393e;

// V14 74–77 s shows three individual cases. Keep the readable titles,
// colour blocks and relative sizes, without guessing small print or QR codes.
function notices({box,sign,group}){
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
 sheet(-25.006,1.925,.163,.238,paper);
 lines(-25.006,1.859,.154,navy);
 sheet(-25.006,1.602,.172,.256,0xe7bd37);
 lines(-25.006,1.553,.142,ink);
 levelUpPoster(group,70.746,1.628,-25.481);
 for(const [z,c,a] of [[-26.069,paper,0x777086],[-26.475,0x372d44,paper]]){
  sheet(z,2.031,.399,.576,c);
  lines(z,1.958,.328,a);
  for(let j=0;j<4;j++)box(0x9994ae,70.746,70.752,z-.068,z+.068,1.513+j*.041,1.543+j*.041).rotation.x=.24*j;
 }
}

// V14 55–58 s. The machine faces the tables, with a basin and two metal
// shelves against the deep charcoal recess. Stay inside the existing counter.
function lounge({box,part,sign}){
 const steel=0xa8a9a5,coal=0x222429;
 box(coal,53.687,53.706,-26.53,-20.526,.141,2.863);
 box(0x393a3c,53.706,53.716,-26.21,-21.657,.935,1.995);
 for(const y of [1.34,1.67])box(steel,53.977,53.988,-26.217,-21.681,y,y+.035);
 box(steel,53.757,54.442,-22.856,-22.051,.935,.951);
 box(0x1c2225,53.831,54.411,-22.822,-22.085,.951,.953);
 box(steel,53.773,53.805,-22.465,-22.433,.951,1.206);
 box(steel,53.773,54.023,-22.465,-22.433,1.2,1.231);
 box(steel,53.994,54.023,-22.465,-22.433,1.134,1.2);
 for(const z of [-23.16,-23.89,-24.62,-25.35]){
  box(0x16191a,53.716,53.732,z-.083,z+.083,1.055,1.134);
  for(const d of [-.04,.04])part(new CircleGeometry(.026,8),0x5d6163,53.733,1.095,z+d).rotation.y=east;
 }
 box(0x16181b,54.505,54.517,-21.456,-20.646,.159,1.865);
 box(0xb9d7ef,54.517,54.524,-21.444,-20.977,1.023,1.732);
 sign(54.525,1.658,-21.211,east,.465,.139,'COFFEE',paper,navy);
 for(let i=0;i<3;i++){
  const z=-21.415+i*.143;
  box(paper,54.524,54.528,z,z+.122,1.23,1.488);
  box([0x9b584b,0xc59562,0x593c32][i],54.528,54.532,z+.02,z+.099,1.283,1.422);
 }
 box(0x222427,54.517,54.535,-20.914,-20.696,1.159,1.504);
 box(0xeab856,54.535,54.539,-20.894,-20.716,1.354,1.481);
 box(steel,54.518,54.625,-21.445,-20.721,.914,.935);
 box(0x393837,54.524,54.529,-21.392,-20.851,.392,.871);
}

// V27 16 s and V01 25 s. Both steel doors rest open towards the corridor.
function stairDoor({box},x,y,z,width,angle){
 const cs=Math.cos(angle),sn=Math.sin(angle),steel=0xa7aaa7;
 function panel(c,u,U,v,V,b,B){
  const a=(u+U)/2,d=(v+V)/2;
  const X=x-a*cs+d*sn,Z=z+a*sn+d*cs;
  box(c,X-(U-u)/2,X+(U-u)/2,Z-(V-v)/2,Z+(V-v)/2,y+b,y+B).rotation.y=angle;
 }
 panel(0x606068,0,width,-.023,.023,.008,2.16);
 panel(steel,.044,width-.06,-.105,-.065,.91,.978);
 panel(0x8a8e90,.235,width-.06,-.11,-.095,.9,.988);
 for(const t of [.06,width-.11])panel(steel,t,t+.024,-.083,-.017,.924,.959);
 panel(steel,.093,.331,-.086,-.022,2.004,2.074);
 panel(steel,-.104,.214,-.066,-.047,2.074,2.099);
}

// V25 9–14 s and V27 12–22 s. Through the open grey fire door, the
// ascending flight is on the right. The left-hand run drops out of sight.
function stairLobby(floor,{box,sign}){
 const steel=0xa7aaa7,door=0x606068,rail=0x363d42;
 for(const id of [7,8])floor.getObjectByName('geometry_'+id).removeFromParent();
 // Keep the surveyed jamb, the right-hand stair, its nosings and headroom.
 for(const id of [14,26,27]){
  const o=floor.getObjectByName('geometry_'+id);
  const {geometry}=trimVolumes(o,[[80.1,81.75,-.21,3.9,-36.71,-30.002]]);
  if(geometry)o.geometry=geometry;
 }
 box(0xa7adae,80.04,81.75,-30.29,-30.04,.009,.03);
 box(0x444950,80.014,81.75,-36.71,-30.26,-.965,-.911);
 box(0x545964,80.005,81.747,-33.55,-33.49,-.935,3.54);
 box(0x444950,80.213,80.237,-33.51,-30.283,-.929,.029);
 box(0x444950,81.726,81.76,-33.516,-30.29,-.929,.029);
 for(let i=1;i<=5;i++){
  const z=-30.29-(i-1)*.315,y=.03-i*.165;
  box(0x818586,80.018,81.737,z-.315,z,y-.173,y);
  box(rail,80.06,81.69,z-.313,z-.276,y,y+.003);
 }
 box(0x2a3137,80.674,81.086,-33.493,-33.41,.747,.917);
 for(const x of [80.693,80.891])box(0xe0f4f8,x,x+.174,-33.409,-33.402,.766,.897);
 for(let i=0;i<=6;i++){
  const z=-30.29-i*.858,y=.03+i*.448;
  box(rail,81.741,81.773,z-.018,z+.018,y-.05,y+1.001);
 }
 for(const h of [.31,.63,.985]){
  box(rail,81.742,81.774,-35.79,-29.93,1.374+h,1.401+h).rotation.x=.481;
  box(rail,81.651,81.679,-32.302,-30.168,h-.486,h-.457).rotation.x=-.481;
 }
 for(let i=0;i<3;i++){
  const z=-30.29-i*.937,y=-.495*i;
  box(rail,81.653,81.678,z-.016,z+.016,y-.105,y+1.017);
 }
 stairDoor({box},82.28,.03,-29.47,1.09,2.39);
 // The closed utility doors flanking this junction don't open onto a
 // registered room. Add their faces without cutting holes into the lift.
 for(const [x,z] of [[78.174,-29.49],[67.14,-30.39]]){
  box(0x44464c,x-.52,x+.52,z,z+.047,.032,2.254);
  box(door,x-.465,x+.465,z+.047,z+.061,.04,2.186);
  box(steel,x+.324,x+.412,z+.061,z+.076,.843,1.137);
  box(steel,x+.218,x+.382,z+.076,z+.128,.965,.992);
  box(navy,x+.605,x+.849,z+.002,z+.018,1.616,1.67);
  box(0xcccac1,x+.605,x+.849,z+.002,z+.018,1.543,1.616);
 }
 box(door,65.669,65.701,-29.355,-28.343,.055,2.166);
 box(steel,65.703,65.738,-29.254,-29.113,.954,.996);
 box(steel,72.216,72.239,-28.432,-28.394,3.066,3.547);
 box(steel,72.198,72.253,-28.544,-28.282,2.814,3.066);
 sign(72.256,2.94,-28.413,east,.245,.247,'←',0x17755e,paper);
}

function gallery(model){
 const floor=model.getObjectByName('DMU_FLOOR_1h-1f');
 const kit=details(model,'1h-1f');
 const {box,sign,tileGrid,finish}=kit;
 lounge(kit);
 stairLobby(floor,kit);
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
 // V14 49–53 s. Blue display on the approach face, with the two slim
 // metallic support rods on the back of the admissions banner.
 box(0x418ce0,54.723,54.732,-16.008,-15.292,.179,.865);
 for(const [z,y,r] of [[-15.87,.68,.099],[-15.726,.45,.173],[-15.46,.655,.153],[-15.464,.302,.118]]){
  const glow=kit.part(new CircleGeometry(r,12),0x418ce0,54.722,y,z);
  glow.geometry.attributes.color.setXYZ(0,.07,.91,1);
  glow.rotation.y=west;
 }
 for(const side of [-1,1]){
  const z=-14.969+side*.139;
  box(0xadaea5,55.046,55.059,z-.008,z+.008,1.254,1.91).rotation.x=side*.415;
 }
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

// V28 28–31 s. The runner stops short of the two rows of swinging doors.
function plazaDoors({box,part,sign}){
 box(0x302e2c,49.17,59.89,-26.06,-25.01,13.515,13.522);
 for(let i=0;i<13;i++){
  const z=-26.02+.08*i;
  part(new PlaneGeometry(10.63,.022),0x3c3936,54.53,13.523,z).rotation.x=-east;
 }
 for(const x of [51.16,54.73,57.9]){
  box(0x555755,x-.129,x+.129,-27.741,-27.69,16.003,16.266);
  sign(x,16.133,-27.683,0,.237,.239,'⇧',paper,0x18775d);
  for(const z of [-27.21,-29.94]){
   box(0xe5ac38,x-.759,x+.759,z-.146,z+.146,13.515,13.52);
   for(let i=-2;i<=2;i++){
    const u=x+i*.303;
    for(let k=-1;k<=1;k++){
     const a=u+k*.081;
     box(0xf3c65b,a-.02,a+.02,z-.111,z+.111,13.52,13.525);
    }
   }
  }
 }
}

// V28 41–50 s. The library door itself belongs to the connector.
function link({box,part,sign,tileGrid}){
 tileGrid(36.83,43.63,-19.7,-16.7,13.517,.6,.6,0xbdb6ae);
 // Paired one-way arrows at both flights, including the half landing.
 for(const x of [37.855,42.605]){
  box(0xe3aa35,x-.941,x+.941,-21.307,-21.231,13.515,13.52);
  for(const d of [-1,1]){
   const u=x+d*.454;
   for(const [y,z] of [[13.519,-21.086],[11.686,-24.846]]){
    part(new CircleGeometry(.119,18),navy,u,y,z).rotation.x=-east;
    box(paper,u-.012,u+.012,z-.069,z+.069,y,y+.0015);
    for(const side of [-1,1]){
     const a=u+side*.025,b=z-d*.031;
     box(paper,a-.01,a+.01,b-.036,b+.036,y,y+.002).rotation.y=side*d*.78;
    }
   }
  }
 }
 sign(40.24,13.497,-26.703,0,.097,.219,'4\n3',ink,paper);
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

// V01 9–11 s and 19 s, V28 12 s. Low relief on the display closest
// to the lounge. The second top reflects the wall and reads as dark glass.
function exhibition(model,{box,sign}){
 const floor=model.getObjectByName('DMU_FLOOR_1h-4f');
 // The six plain rectangles on the west face are a placeholder for the map.
 const relief=floor.getObjectByName('geometry_107');
 const {geometry}=trimVolumes(relief,[[72.58,72.68,14.5,15.3,-21,-19.3]]);
 if(geometry)relief.geometry=geometry;
 // Keep the same footprints on the relief and the tabletop. Unreadable
 // labels and the precise heights of the miniature buildings are inferred.
 const blocks=[
  [-.43,.21,.38,.18,0],[-.39,.006,.42,.083,0],[-.133,.125,.092,.36,0],
  [.18,.175,.48,.089,.19],[.471,.222,.196,.098,.19],[.558,.087,.091,.259,-.38],
  [.29,-.06,.427,.139,.22],[.008,-.132,.084,.174,-.45],[-.298,-.206,.23,.086,-.44],
  [.22,-.267,.365,.082,-.103],[.519,-.193,.187,.103,.638]
 ];
 box(0x82928e,70.798,71.662,-23.323,-22.077,14.382,14.385);
 for(const [i,[u,v,w,h,a]] of blocks.entries()){
  const z=-20.15+u,y=14.998+v;
  box(0xe8e5da,72.622,72.676,z-w/2,z+w/2,y-h/2,y+h/2).rotation.x=-a;
  const X=71.23+.76*v,Z=-22.7+.85*u;
  box(i%3?0xb4bab2:0x9da6a4,X-h*.38,X+h*.38,Z-w*.425,Z+w*.425,14.385,14.392+(i%4)*.005).rotation.y=a;
 }
 sign(72.667,15.448,-20.553,west,.529,.064,'CAMPUS MAP',ink);
 sign(72.666,14.205,-20.12,west,.975,.07,'동양미래대학교   캠퍼스 안내',ink);
}

function service(model){
 const kit=details(model,'1h-4f');
 const {box,sign,finish}=kit;
 link(kit);
 plazaDoors(kit);
 exhibition(model,kit);
 // V01 24–28 s: steel panic bar on the left, recessed dark panel at right.
 const floor=model.getObjectByName('DMU_FLOOR_1h-4f');
 for(const id of [24,25])floor.getObjectByName('geometry_'+id+'_1').removeFromParent();
 stairDoor(kit,74.83,13.515,-29.012,.984,2.445);
 box(0x24313c,73.975,75.086,-27.136,-27.12,13.562,15.663);
 box(0xb6afa3,74.929,74.953,-27.173,-27.136,14.315,14.641);
 sign(74.345,14.991,-27.141,north,.48,.096,'취업지원센터',paper);
 sign(74.345,14.899,-27.141,north,.48,.076,'CAREER',0xf9ce52);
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
