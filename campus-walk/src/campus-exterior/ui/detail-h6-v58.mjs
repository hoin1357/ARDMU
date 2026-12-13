import {BoxGeometry,CanvasTexture,CircleGeometry,CylinderGeometry,DoubleSide,Mesh,MeshBasicMaterial,PlaneGeometry,RingGeometry,SRGBColorSpace} from 'three';
import {details} from './detail-kit-v58.mjs';
import {h6,room} from './survey-fit-v49.mjs';

// V07 01:09. Both rows of doors have white vinyl on the pane, read from
// outside. Share the print but let each of the six hinges carry its own copy.
function doorPrint(model,sign){
 const leaves=[];
 for(const [row,mid,z] of [['Door_v35_h6_court_',-74.02,9.03],['H6_rear_closed_reference_Door_v35_h6_court_',-75.82,9.03],['Door_v35_h6_west_inner_',-74.4,5.9]]){
  for(const side of [-1,1]){
   const leaf=model.getObjectByName(row+(side<0?'L':'R'));
   leaves.push(leaf);
   sign(mid+side*(z>8?.45:.7),1.27,z+.024,0,.60,.146,'DONGYANG MIRAE\nUNIVERSITY',0xffffff,null,leaf);
  }
 }
 return leaves;
}

// V34 00:35.5–37.5. Seven notices above the bench by the print alcove.
// One small sheet for the whole board. Draw the visible headings and
// illustrations only, leaving out faces, codes and contact details.
function loungeNotices(group){
 const page=document.createElement('canvas');
 page.width=768;page.height=552;
 const c=page.getContext('2d'),paper='#f6f6f0',sky='#77c5fb',blue='#234e8e',ink='#18182b';
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const label=(text,x,y,size,color=paper)=>{
  c.fillStyle=color;c.font='bold '+size+'px "Malgun Gothic",sans-serif';c.fillText(text,x,y);
 };
 const lines=(x,y,w,color,n=4)=>{
  for(let i=0;i<n;i++)rect(color,x,y+7*i,w*(1-(i%3)*.105),2);
 };
 const wash=(x,y,w,h,a,b)=>{
  const g=c.createLinearGradient(x,y,x+w*.3,y+h);g.addColorStop(0,a);g.addColorStop(1,b);
  rect(g,x,y,w,h);
 };
 const arc=(color,x,y,X,Y,u,v,w)=>{
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(X,Y,u,v);
  c.strokeStyle=color;c.lineWidth=w;c.stroke();
 };
 wash(7,262,191,286,'#100e21','#502973');
 c.save();c.translate(15,299);c.rotate(-.56);label('WOW',0,0,15,'#d9caf6');c.restore();
 label('✦ Gemini',65,292,15);label('학생 1년 무료',31,320,23,'#c7c4ff');
 lines(38,335,121,'#aaa5ce',2);
 for(const x of [18,108]){
  rect('#3c335f',x,362,78,64);rect('#c6bdf6',x+8,372,59,7);lines(x+9,390,56,'#afa1d5');
 }
 lines(23,445,157,'#c9bfe6',8);
 for(let i=0;i<12;i++)arc('#ce9dff77',9,514+i,97,564-i,196,512+i*1.8,1);
 wash(209,259,163,236,'#3977cf','#0e101c');
 rect('#111325',209,309,163,186);
 for(let i=0;i<19;i++)arc('#8ac3ff66',211+i,265,288,354-i,346+i,260,1);
 label('경기도',222,344,26);label('유일',222,373,27);label('AI캠퍼스',222,399,17,sky);
 lines(222,415,70,'#b9c5e6',7);lines(302,350,59,'#afcef2',7);
 for(let i=0;i<3;i++)rect(['#efd684','#e0decd','#df9f91'][i],302+i*21,415,16,16);
 rect(paper,386,307,188,243);wash(386,307,188,108,'#b8cee1','#34485a');
 for(let i=0;i<9;i++){
  const x=395+i*19,y=324+Math.abs(i-4)*6;
  rect('#d8d7c8',x,y,15,52);
  for(let j=0;j<4;j++)rect('#637e89',x+2,y+5+j*11,11,7);
 }
 arc('#468687',474,412,504,363,570,365,7);
 arc(paper,386,373,450,381,475,415,9);arc(paper,473,418,511,363,574,370,8);
 label('지금 신청하세요!',402,451,17,'#cb5329');lines(405,472,145,blue,8);
 rect(ink,584,254,156,186);lines(598,274,75,paper,3);lines(598,305,62,sky);
 c.save();c.translate(715,279);c.rotate(.48);rect(sky,-3,0,6,74);rect(paper,-7,-6,14,20);c.restore();
 lines(599,368,120,'#aaa7cd',8);
 for(const [x,y,color] of [[279,114,blue],[402,150,ink]]){
  rect('#e1e9ef',x,y,84,108);rect(color,x,y,84,31);lines(x+7,y+45,69,color,7);
 }
 wash(498,18,210,109,'#cad3e3','#edf0f6');
 for(let i=0;i<5;i++){
  c.save();c.translate(522+i*39,56);c.rotate(i%2?.28:-.35);
  rect([blue,'#e4ba3e',ink,'#5d9ab7','#785879'][i],-13,-17,26,34);rect(paper,-7,-10,14,7);c.restore();
 }
 lines(510,94,183,blue,3);
 const map=new CanvasTexture(page);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const sheet=new Mesh(new PlaneGeometry(1.72,1.236),new MeshBasicMaterial({map,alphaTest:.4}));
 sheet.rotation.y=Math.PI/2;sheet.position.set(-10.635,1.606,2.457);
 sheet.name='6호관 · 휴게실 게시판';sheet.userData.dmuLettering=true;group.add(sheet);
}

export function detailH6(model){
 const {part,box,sign,finish,tileGrid,group}=details(model,'6h-1f',h6);
 const {remove,cut,node}=room(model,'6h-1f',h6);
 const right=Math.PI/2,teal=0x205d64,white=0xeeeae2,dark=0x30363a,wood=0xc6a984,steel=0x727876;
 // V34 00:05–07. Address medallion and the three reliefs on the pier.
 // Only the street number and name are legible at this distance.
 const navy=0x1e2b5b;
 part(new CylinderGeometry(.154,.154,.024,24),navy,.36,1.296,7.61).rotation.z=right;
 part(new CircleGeometry(.139,24),white,.374,1.296,7.61).rotation.y=right;
 sign(.378,1.304,7.61,right,.256,.098,'445-6',navy);
 sign(.378,1.233,7.61,right,.116,.033,'경인로',navy);
 box(steel,.344,.386,8.91,9.17,1.084,1.39);
 box(0xb5aea0,.386,.395,8.931,9.149,1.105,1.369);
 box(dark,.394,.413,9.074,9.097,1.193,1.282);
 for(const [z,color] of [[8.617,0x885634],[8.167,0x34453e]]){
  box(color,.349,.389,z-.169,z+.169,1.088,1.505);
  part(new CircleGeometry(.077,14),0xac9065,.394,1.384,z).rotation.y=right;
  for(const [y,w] of [[1.24,.115],[1.212,.088],[1.165,.129],[1.136,.122]])
   box(0xc6af7a,.389,.395,z-w,z+w,y,y+.009);
 }
 // V34 00:14–26. Stone courses stop at the recessed glazed doors.
 for(const x of [-2.28,-2.12]){
  box(steel,x-.013,x+.013,-2.204,-2.17,.015,2.175);
  box(0xbbbab2,x-.015,x+.015,-2.126,-2.098,.79,1.44);
  for(const y of [.82,1.41])box(steel,x-.014,x+.014,-2.18,-2.11,y,y+.024);
 }
 for(const y of [.78,1.56,2.34,3.12,3.9,4.68,5.46,6.24,7.02]){
  for(const [x,X] of y<2.24?[[-4.38,-3.025],[-1.375,-.46]]:[[-4.38,-.46]])
   box(steel,x,X,-1.842,-1.836,y,y+.005);
  box(steel,-4.352,-4.343,y>2.79?-1.83:1.95,7.31,y,y+.005);
 }
 for(const z of [2.91,3.94,4.97,6,7.03])box(steel,-4.352,-4.347,z,z+.005,.02,7.42);
 for(const x of [-3.79,-2.87,-1.49,-.57])box(steel,x,x+.005,-1.842,-1.836,x> -3.025&&x< -1.375?2.24:.11,7.42);
 box(white,-1.27,-.93,-1.838,-1.808,1.48,1.61);
 box(white,-1.15,-1.07,-1.838,-1.808,.99,1.12);
 // Two separate sheets, one for floor listings and one for notices.
 box(dark,-4.35,-4.315,2.19,3.69,.94,1.95);
 for(const z of [2.57,3.31]){
  box(white,-4.316,-4.288,z-.368,z+.368,.947,1.945);
  box(0x247c98,-4.289,-4.283,z-.368,z+.368,1.881,1.945);
 }
 sign(-4.279,1.91,3.5,right,.3,.058,'6호관 층별안내');
 sign(-4.28,1.784,2.57,right,.55,.078,'동양미래대학교',teal);
 box(0xcccad8,-4.288,-4.282,2.248,2.89,1.01,1.56);
 for(let j=0;j<7;j++){
  const y=1.09+j*.111;
  box(steel,-4.289,-4.28,3.49,3.62,y,y+.018);
  box(0x989995,-4.289,-4.28,3.06+(j%3)*.076,3.406,y,y+.012);
  box(0x777888,-4.282,-4.277,2.32+(j%3)*.035,2.83,1.06+j*.069,1.068+j*.069);
 }
 box(0xd6a438,-4.2,-3.91,2.42,3.43,.021,.026);
 for(let j=0;j<4;j++)box(0xe3b451,-2.749+j*.059,-2.722+j*.059,1.04,4.22,.026,.031);
 // P50–53. Continue the corridor's staggered 48 x 96 cm joint pattern
 // across the previously bare lift bays and rear entrance. The substrate
 // stays below the hazard pads and stops short of the lounge floor.
 for(const [x,X,z,Z] of [[-69.88,-66.59,-7.21,-1.4],[-13.89,-10.27,-8.75,-1.4],
                         [-79.11,-71.29,1.4,5.89],[-77.02,-72.56,5.89,8.94]]){
  box(0xbcbab4,x,X,z,Z,.0005,.003);
  const start=Math.floor(x/.48);
  for(let i=start;i*.48<X;i++){
   const left=Math.max(x,i*.48),end=Math.min(X,(i+1)*.48);
   const v=(Math.ceil((z-(i%2)*.48)/.96)*.96)+(i%2)*.48;
   if(v>z)box(0x888884,left-.0025,left+.0025,z,Math.min(v,Z),.003,.005);
   if(v<Z)tileGrid(left,end,v,Z,.005,1,.96,0x888884,.005);
  }
 }
 // V07 00:10, V34 00:30–36. One raised blind, four glazed study booths,
 // two joined maple tables and nine blue chairs, including the end seat.
 for(const key of ['198_4','199_4'])cut('geometry_'+key,[-7.08,-5.48,.92,1.29,8.72,8.84]);
 box(wood,-7.08,-5.48,8.71,8.81,1.28,1.312);
 for(const [x,X] of [[-10.33,-7.08],[-5.48,-4.53]])box(0x977655,x,X,8.816,8.834,.962,2.56);
 box(0x977655,-7.08,-5.48,8.816,8.834,1.29,2.56);
 for(const z of [2.57,3.82,5.08,6.33])sign(-5.719,1.756,z,-right,.54,.06,'ONLINE STUDY ROOM');
 for(const z of [3.64,5.25]){
  box(0xdcb586,-8.075,-7.085,z,z+1.6,.708,.745);
  for(const x of [-7.91,-7.25])for(const v of [z+.105,z+1.495])box(dark,x-.022,x+.022,v-.022,v+.022,.005,.708);
 }
 const back=new BoxGeometry(.028,.344,.4,1,1,5),p=back.attributes.position;
 for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)-1.48*p.getZ(i)**2);
 back.computeVertexNormals();
 const chair=(x,z,yaw)=>{
  const blue=0x2d5c90;
  box(blue,x-.202,x+.202,z-.206,z+.206,.429,.463);
  for(const i of [-1,1])for(const j of [-1,1]){
   const u=x+i*.16,v=z+j*.16;
   box(dark,u-.014,u+.014,v-.014,v+.014,.005,.434).rotation.z=i*.081;
  }
  const u=x+.21*Math.cos(yaw),v=z-.21*Math.sin(yaw);
  part(back.clone(),blue,u,.621,v).rotation.set(0,yaw,-.14,'YXZ');
 };
 for(const z of [4,4.78,5.62,6.42]){
  chair(-8.09,z,Math.PI);chair(-7.07,z,0);
 }
 chair(-7.58,6.96,-right);
 // V34 00:34–36. Green drink dispenser and the adjacent sorting
 // cabinet. Retain the original display stock and printer recess.
 const cabinet=node('geometry_140_4').material.clone();
 cabinet.color.setHex(0x1d6656);
 // V07 00:51. The second machine has a blue wrap on its side only.
 for(const key of ['140_4','340_1','353_1'])node('geometry_'+key).material=cabinet;
 box(0x9fc3de,-9.808,-9.805,7.554,8.31,.764,1.613);
 for(const y of [.8,1.065,1.33]){
  box(white,-9.807,-9.776,7.553,8.312,y-.033,y);
  for(const z of [7.693,7.852,8.012,8.171]){
   box(white,-9.808,-9.794,z-.023,z+.023,y+.147,y+.176);
   box(navy,-9.777,-9.773,z-.028,z+.028,y-.026,y-.011);
  }
 }
 box(white,-9.825,-9.817,7.86,8.289,.527,.736);
 for(let j=0;j<3;j++)box(steel,-9.818,-9.812,7.9,8.248,.57+j*.058,.58+j*.058);
 box(0xe5af45,-9.798,-9.779,7.423,7.482,1.129,1.176);
 for(const [z,Z,h] of [[5.847,6.169,.855],[6.466,6.915,1.14]]){
  box(0x69492e,-10.098,-10.082,z,Z,.704,h);
  box(dark,-10.082,-10.076,z+.017,Z-.017,.718,h-.023);
 }
 box(steel,-9.83,-4.52,8.62,8.89,.914,.967);
 for(const x of [-7.79,-6.50,-5.23]){
  box(white,x-.067,x+.067,8.59,8.63,.77,.862);
  for(const dx of [-.03,.03])box(dark,x+dx-.016,x+dx+.016,8.582,8.592,.8,.832);
 }
 box(0x242834,-10.02,-9.934,3.705,3.769,.743,.769);
 for(let j=0;j<4;j++)box(white,-10.174,-10.166,3.816,4.06-j*.037,1.08-.025*j,1.089-.025*j);
 for(let i=265;i<=274;i++)remove('geometry_'+i+'_2');
 loungeNotices(group);
 // V07 00:16–41. Lintels with small dark transoms, room notice holders
 // and an accessible restroom flag above the tactile approach.
 for(const [x,d] of [[-28.2,1],[-35.2,1],[-42.2,1],[-47.7,1],[-22.7,-1],[-32.7,-1],[-55.2,-1],[-83.7,-1],[-84.7,1]]){
  const trim=(col,u,U,z,Z,y,Y)=>box(col,x+u,x+U,d>0?z:-Z,d>0?Z:-z,y,Y);
  for(const u of [-.55,.49])trim(wood,u,u+.06,-1.41,-1.302,.01,2.61);
  for(const y of [2.16,2.55])trim(wood,-.5,.5,-1.41,-1.302,y,y+.065);
  trim(0x435457,-.5,.5,-1.35,-1.299,2.22,2.55);
  if(x===-84.7)continue;
  trim(steel,.26,.439,-1.38,-1.284,.94,.966);
  trim(wood,.186,.292,-1.381,-1.363,1.285,1.807);
  trim(0x675945,.203,.275,-1.367,-1.358,1.305,1.786);
  trim(steel,-.98,-.69,-1.34,-1.285,1.29,1.71);
  trim(white,-.964,-.706,-1.287,-1.279,1.31,1.69);
  trim(teal,-.941,-.731,-1.282,-1.274,1.602,1.65);
  for(const y of [1.355,1.39,1.425,1.46,1.495,1.53])trim(steel,-.937,-.738,-1.28,-1.274,y,y+.004);
  for(let j=0;j<6;j++)trim(steel,-.937+j*.039,-.934+j*.039,-1.28,-1.274,1.355,1.53);
  // P51 room numbers are illegible. Use the room type, without guessing
  // an individual number, course, lecturer or timetable.
  const yaw=d>0?0:Math.PI;
  sign(x-.836,1.625,-1.27*d,yaw,.2,.041,'시간표');
  trim(teal,-.956,-.721,-1.344,-1.292,1.742,1.893);
  sign(x-.833,1.816,-1.287*d,yaw,.223,.15,x===-55.2?'실험실습실':'강의실',dark,white);
 }
 // P51. Red access-control notice and white no-smoking sheet facing it.
 box(wood,-85.199,-84.201,-1.383,-1.367,.012,2.175);
 sign(-85.43,1.58,-1.284,0,.177,.13,'전산실습실',dark,white);
 sign(-84.84,1.214,-1.353,0,.131,.031,'관계자 외 출입금지',white,0x913838);
 box(white,-83.953,-83.743,1.365,1.377,1.29,1.59);
 sign(-83.848,1.552,1.361,Math.PI,.167,.05,'실내',dark);
 sign(-83.848,1.506,1.361,Math.PI,.167,.045,'금연구역',0x9c352e);
 part(new RingGeometry(.061,.069,24),0x9c352e,-83.848,1.398,1.359).rotation.y=Math.PI;
 box(dark,-83.891,-83.804,1.355,1.363,1.379,1.391);
 box(0x9c352e,-83.854,-83.842,1.351,1.359,1.336,1.46).rotation.z=.79;
 box(dark,-83.461,-83.373,1.335,1.38,1.018,1.208);
 box(steel,-83.451,-83.383,1.327,1.335,1.05,1.188);
 box(white,-84.63,-84.43,1.31,1.34,.98,1.265);
 box(0xdc7337,-84.614,-84.49,1.302,1.312,1.0,1.20);
 box(0xc8bf52,-84.49,-84.44,1.302,1.312,1.0,1.20);
 for(let i=0;i<6;i++)box(white,-84.596,-84.524,1.298,1.307,1.03+i*.025,1.037+i*.025);
 // P51. Two pairs of high panes on opposite sides of the end bay.
 for(const [x,d] of [[-86.1,1],[-88.6,1],[-86.71,-1],[-88.87,-1]]){
  const z=d*1.316;
  box(wood,x-.635,x+.635,z-.036,z+.036,2.15,2.604);
  box(d>0?0x869294:0xb4b4a3,x-.583,x+.583,z-.04,z+.04,2.204,2.552);
  box(0xd8bb95,x-.616,x+.616,z-.061,z+.061,2.164,2.202);
 }
 box(dark,-18.32,-18.277,-1.37,-1.075,2.19,2.52);
 sign(-18.272,2.271,-1.22,right,.25,.066,'WOMEN');
 sign(-18.272,2.394,-1.22,right,.243,.168,'♀ ♿');
 box(dark,-55.414,-55.37,-1.37,-1.075,2.19,2.52);
 sign(-55.363,2.271,-1.22,right,.25,.066,'MEN');
 sign(-55.363,2.394,-1.22,right,.243,.168,'♂ ♿');
 // V07 00:31–36 and 00:49. The corridor sign spans the ceiling.
 // A small green pictogram sits on either side above the passage.
 box(0x242528,-46.87,-46.73,-1.34,1.34,2.36,2.765);
 box(steel,-46.885,-46.715,-.137,.137,2.414,2.688);
 for(const d of [-1,1]){
  const x=-46.8+d*.093;
  sign(x,2.55,0,d*right,.232,.232,' ',white,0x00aa95);
  part(new CircleGeometry(.017,8),white,x+d*.008,2.619,.037).rotation.y=d*right;
  for(const [y,z,l,a] of [[2.563,.002,.08,.56],[2.508,-.04,.068,.92],[2.486,-.08,.045,-1.57],
                         [2.526,.01,.059,-1.37],[2.496,.048,.067,-.37],[2.574,.044,.07,-.92],
                         [2.59,-.006,.063,1.56],[2.57,-.05,.055,.63]])
   box(white,x-.006,x+.006,z-.01,z+.01,y-l/2,y+l/2).rotation.x=a;
 }
 for(const x of [-43,-65]){
  sign(x,.855,1.164,Math.PI,.07,.286,'소\n화\n전',dark);
  box(white,x-.151,x-.039,1.17,1.19,.991,1.12);
  box(0xb44137,x-.151,x-.039,1.165,1.17,1.09,1.12);
  box(steel,x+.097,x+.119,1.153,1.19,.796,.928);
  part(new CylinderGeometry(.042,.042,.027,12),0xa51c24,x+.051,1.222,1.164).rotation.x=right;
 }
 for(const x of [-30.76,-46.12,-62.3]){
  box(steel,x-.16,x+.16,-1.342,-1.271,.29,.461);
  sign(x,.375,-1.264,0,.285,.145,'←',white,0x128166);
 }
 // V07 00:14–15 and 00:51–56. Keep the P.S. cupboards distinct
 // from the single lift. Only the live shaft has a warning pad.
 for(const k of ['178_4','179_4']){
  cut('geometry_'+k,[-67.23,-66.81,-.01,.034,-2.7,-2.18],[-13.67,-13.26,-.01,.034,-2.96,-2.4]);
 }
 cut('geometry_177_4',[-13.95,-13.85,.92,1.26,-3.68,-3.42]);
 // V34 00:45–52. One P.S. cupboard and the maple screen between it
 // and the lift. The wall diagram is schematic, with no guessed numbers.
 box(wood,-13.88,-13.844,-3.37,-1.98,.097,2.421);
 box(wood,-13.859,-13.833,-3.188,-2.152,.29,2.09);
 box(0x866b4e,-13.834,-13.826,-2.677,-2.663,.29,2.09);
 for(const y of [.263,2.093])box(0x916e4c,-13.847,-13.834,-3.206,-2.134,y,y+.022);
 sign(-13.82,1.838,-2.437,right,.18,.085,'P.S');
 for(const z of [-2.72,-2.62])box(steel,-13.833,-13.817,z-.022,z+.022,1.13,1.18);
 box(0x927451,-13.91,-13.841,-4.368,-3.37,.092,2.688);
 for(let j=0;j<20;j++){
  const z=-4.357+j*.05;
  box(wood,-13.842,-13.814,z,z+.032,.096,2.686);
 }
 box(white,-13.816,-13.794,-4.014,-3.77,1.261,1.548);
 sign(-13.791,1.426,-3.892,right,.225,.102,'엘리베이터\n이용 안내',navy);
 box(navy,-13.793,-13.787,-4.014,-3.77,1.271,1.305);
 box(teal,-17.382,-16.425,-1.329,-1.297,1.32,1.78);
 box(white,-17.376,-16.432,-1.298,-1.283,1.328,1.773);
 sign(-16.588,1.717,-1.279,0,.254,.061,'6호관 1F',teal);
 for(const y of [1.423,1.515,1.549,1.643])box(steel,-17.321,-16.49,-1.284,-1.276,y,y+.006);
 for(let i=0;i<=9;i++){
  const x=-17.32+i*.092;
  for(const y of [1.423,1.549])box(steel,x,x+.005,-1.284,-1.276,y,y+.094);
 }
 box(0xb5352e,-16.584,-16.492,-1.278,-1.274,1.562,1.633);
 cut('geometry_177_4',[-66.651,-66.564,.91,1.26,-3.29,-3.10]);
 // P52. A single service panel at either end of the wall, with a dark
 // P.S tag on the left of the seam. Close the false third cupboard.
 const stone=0x8c8b88;
 for(const [z,Z] of [[-7.21,-6.97],[-6.03,-5.391],[-4.009,-2.98],[-1.88,-1.40]]){
  box(stone,-66.657,-66.535,z,Z,.008,2.71);
 }
 box(stone,-66.657,-66.535,-5.391,-4.009,2.25,2.71);
 for(const [z,half,x,y,Y] of [[-2.43,.55,-66.644,.25,2.12],[-6.5,.47,-66.65,.23,2.19]]){
  box(stone,-66.657,-66.535,z-half,z+half,.008,y);
  box(stone,-66.657,-66.535,z-half,z+half,Y,2.71);
  box(steel,x,-66.544,z-.011,z+.011,y,Y);
  for(const dz of [-.045,.045])box(dark,x-.012,x+.014,z+dz-.016,z+dz+.016,.974,1.018);
  sign(x-.008,1.465,z-.288,-right,.167,.067,'P.S',white,0x283a58);
 }
 for(const [x,z,dir] of [[-13.88,-6,1],[-66.669,-3.89,-1]]){
  box(white,x-.025,x+.025,z-.09,z+.09,1.788,2.023);
  sign(x+dir*.031,1.905,z,dir*right,.14,.22,'1',teal);
  box(steel,x-.026,x+.026,z-.052,z+.052,.902,1.171);
  sign(x+dir*.032,1.125,z,dir*right,.078,.078,'♿',white,0x305579);
  for(const y of [.94,.994,1.048])box(dark,x-.031,x+.031,z-.015,z+.015,y-.014,y+.014);
 }
 // Solid duplicate of the vending machine window hid the three shelves.
 remove('geometry_320_1');
 for(const y of [.966,1.18,1.411])box(white,-68.912,-68.899,-5.865,-5.236,y,y+.014);
 box(steel,-69.625,-69.15,-6.977,-6.04,.801,.829);
 for(const z of [-6.77,-6.345]){
  box(dark,-69.57,-69.233,z-.131,z+.131,.828,.841);
  box(0x969895,-69.164,-69.133,z-.134,z+.134,.614,.72);
 }
 // V07 01:01. Match the left strokes to the ink of the concentric D.
 node('geometry_216_4').material=node('geometry_215_4').material;
 sign(-79.11,1.843,4.483,right,.43,.125,'The Key',teal);
 sign(-79.11,1.724,4.323,right,.75,.125,'To The Future',teal);
 const leaves=doorPrint(model,sign);
 finish();
 for(const leaf of leaves)for(const o of leaf.children)if(o.userData.dmuLettering){
  o.material.side=DoubleSide;
 }
}
