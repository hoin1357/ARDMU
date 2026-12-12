import {details} from './detail-kit-v58.mjs';
import {h8} from './survey-fit-v49.mjs';

export function detailH8(model){
 const {box,sign,tileGrid,finish}=details(model,'inside8f1',h8);
 const front=Math.PI,side=-Math.PI/2,ink=0x252934,paper=0xf4f3ea,blue=0x184883,red=0xa72c39,steel=0x878c91;

 // P71, P75, P79. Continue the square joints through the two lobbies,
 // stepping up 2 mm on the rebuilt side corridors.
 const tiles=(x,X,z,Z,y=.002)=>tileGrid(x,X,z,Z,y,.6,.6,0x888981,.004);
 tiles(-4.2,3.78,-33.6,0);
 tiles(-6,-4.2,-26.4,-9.6);
 tiles(3.78,8.33,-7.2,0);
 tiles(5.4,10.83,0,5.15,.004);
 tiles(0,3.71,-36.6,-33.6);
 tiles(-4.2,0,-41.4,-33.6,.004);
 tiles(-36,-4.2,-36.6,-27,.004);

 // P70 and P78 show different faces. The shop side sits on the leading
 // edge of the soffit, between the pier and the return above the kiosk.
 const floor=model.getObjectByName('DMU_FLOOR_inside8f1');
 for(const key of ['101_6','104_5','105_6','192_5','193_5','194_5','195_5','196_5','100_5','255_3','256_3'])
  floor.getObjectByName('geometry_'+key).visible=false;
 box(0xbabaae,-2.487,2.027,-8.75,-7.5,2.87,3.99);
 box(ink,-2.487,2.027,-7.5,-7.455,2.87,3.724);
 sign(-.23,3.297,-7.45,0,4.47,.815,'',paper,0x9195e9);
 for(const [x,y,w,h,text] of [[-1.492,3.483,1.734,.158,'제18회 대학생 전문대학'],[-1.1,3.228,2.547,.282,'창의설계 경진대회 수상']]){
  sign(x+.009,y-.009,-7.445,0,w,h,text,0x393885);
  sign(x,y,-7.442,0,w,h,text,paper);
 }
 for(const [x,title,awards] of [[.57,'전문대학 동영상 부문','대상  생명화학공학과 BIOCHEM\n동상  생명화학공학과\n장려상  바이오융합공학과 단비'],
   [1.381,'전문대학 PPT 부문','동상  바이오융합공학과 A+\n장려상  생명화학공학과 NUKE\n바이오융합공학과 Lavor\n바이오융합공학과 바이오스\n바이오융합공학과 FOOD_ING']]){
  sign(x,3.243,-7.444,0,.764,.417,awards,ink,0xe5d8ec);
  sign(x,3.479,-7.438,0,.594,.105,title,paper,0x403c93);
 }
 sign(1.871,3.522,-7.444,0,.228,.047,'동양미래대학교',blue);
 sign(1.871,3.23,-7.444,0,.18,.216,'★',0xef9c43);
 sign(1.249,3.665,-9.601,front,1.737,.444,'G-valley',paper);
 sign(1.111,3.336,-9.601,front,2.182,.211,'2026 제3회 지·산·학 한마당',paper);
 sign(1.322,3.105,-9.601,front,1.793,.144,'BUSINESS CONNECT 2026',paper);
 sign(-1.974,3.807,-9.601,front,.573,.086,'동양미래대학교',paper);
 for(const [size,color,depth] of [[1.128,0xddec66,.61],[.685,0x67f1d8,.616],[.324,ink,.622]])
  sign(-1.384,3.431,-9-depth,front,size,size,'●',color);
 sign(-3.758,2.829,-17.02,-side,.685,.231,'강  당',ink);
 // P77. A small no-entry disc and two lines on each centre leaf.
 for(const z of [-16.45,-17.97]){
  sign(-5.986,1.51,z+.038,-side,.074,.074,'⊖',red);
  for(const h of [1.498,1.52])box(steel,-5.992,-5.988,z-.07,z-.006,h,h+.009);
 }
 // P80. The glass panels already show the salad, wrap and soup artwork.
 // Add the two posters at the door and the adjacent shop identifier.
 const yellow=0xffc72c,green=0x165039;
 function subway(x,y,z,w,h){
  sign(x,y,z+w*.171,-side,w*.508,h,'SUB',yellow);
  sign(x,y,z-w*.151,-side,w*.572,h,'WAY',paper);
 }
 subway(-3.867,2.478,-.92,1.198,.245);
 for(const z of [-.848,-1.656]){
  box(ink,-3.96,-3.944,z-.264,z+.264,.219,.942);
  box(green,-3.96,-3.944,z-.237,z+.237,1.102,1.498);
  box(ink,-3.96,-3.943,z-.268,z+.268,.938,1.034);
  subway(-3.94,.985,z,.456,.1);
  sign(-3.939,.843,z,-side,.469,.109,'랩 컬렉션',paper);
  for(const [h,col] of [[.393,0xc68c4d],[.442,0x729142],[.488,0xb86547],[.539,0xd6a159]])
   box(col,-3.944,-3.939,z-.171,z+.171,h,h+.046);
 }
 sign(-3.94,1.338,-1.656,-side,.444,.188,'이달의 베스트메뉴\n잠봉 플러스',paper);
 sign(-3.94,1.338,-.848,-side,.442,.146,'동양미래대점',paper);
 for(const z of [-2.616,-3.806])subway(-3.921,1.053,z,.47,.101);
 sign(-3.919,1.15,-3.785,-side,.55,.08,'SUBWAY SOUP',ink,paper);
 sign(-4.39,1.105,-6.744,-side,.31,.164,'Smoothie\n과일스무디',red,paper);
 // P079, P081. The information room is behind the locker bank.
 sign(3.68,1.66,-.019,front,.29,.108,'안 내 실',blue,paper);
 sign(3.68,1.57,-.019,front,.29,.073,'관계자 외 출입금지',red,paper);
 box(steel,3.72,3.995,-.067,-.016,1.891,1.94);
 box(ink,3.66,3.94,-.041,-.017,1.955,1.977);
 sign(2.957,1.944,.111,front,.279,.179,'안내\nINFORMATION',paper,blue);
 for(const x of [2.62,2.91,3.2]){
  box(paper,x-.076,x+.076,-.479,-.455,1.45,1.582);
  for(let i=0;i<3;i++)box(steel,x-.049,x+.05-i*.01,-.481,-.479,1.55-i*.03,1.556-i*.03);
 }
 sign(4.293,1.939,.113,front,.184,.123,'↑↓',ink);
 box(ink,4.203,4.383,.103,.12,1.71,1.87);
 for(const x of [4.242,4.293,4.344]){
  box(paper,x-.013,x+.013,.097,.103,1.807,1.834);
  box(paper,x-.017,x+.017,.097,.103,1.74,1.797);
 }
 sign(9.611,1.24,-4.573,side,.242,.183,'출 입\n금 지',red,paper);
 // Paired M/W pictograms on the corner above the waste station.
 for(const [z,isWoman] of [[-.116,false],[-.014,true]]){
  box(ink,8.25,8.27,z-.016,z+.016,1.97,2.007);
  box(ink,8.25,8.27,z-.027,z+.027,1.872,1.96);
  if(isWoman)box(ink,8.25,8.27,z-.037,z+.037,1.854,1.903);
  for(const d of [-.014,.014])box(ink,8.25,8.27,z+d-.008,z+d+.008,1.801,1.879);
  sign(8.247,1.783,z,side,.056,.048,isWoman?'W':'M',ink);
 }
 sign(9.168,.997,-.198,front,.174,.133,'종이류',ink,paper);
 sign(8.802,1.085,-.198,front,.178,.134,'남은 음료는\n비워\n주세요',ink,paper);
 for(const [i,txt] of ['플라스틱','캔 류','종이류'].entries()){
  const x=8.6+.315*i;
  box(0x454748,x-.153,x+.153,-.645,-.635,.105,.712);
  box(steel,x-.145,x+.145,-.639,-.615,.031,.069);
  sign(x,.65,-.649,front,.212,.064,txt,ink,paper);
 }
 // V09 0–6 s. The board facing the toilets has a large dark poster,
 // a light horizontal one and two small sheets. Keep illegible copy blank.
 box(steel,5.586,5.6,.485,3.045,2.01,2.077);
 box(blue,5.6,5.608,.485,.979,2.01,2.077);
 box(0x253335,5.586,5.593,.58,1.156,1.257,2.01);
 box(0x748b54,5.593,5.6,.594,1.14,1.5,1.915);
 box(0x9bb7ce,5.586,5.593,1.224,1.873,1.525,1.938);
 for(const z of [.826,.981]){
  for(let i=0;i<5;i++)box(steel,5.593,5.598,z,z+.12-i*.004,1.431-i*.032,1.44-i*.032);
 }
 box(paper,5.593,5.598,.592,.692,1.355,1.456);
 for(const z of [1.29,1.423,1.556,1.689])box(paper,5.593,5.599,z,z+.098,1.591,1.677);
 for(const z of [1.232,1.588]){
  box(paper,5.586,5.593,z,z+.208,1.222,1.515);
  box(z<1.4?red:blue,5.593,5.598,z+.012,z+.196,1.477,1.506);
 }
 for(const [z,label] of [[1.47,'MEN'],[3.28,'WOMEN']])sign(8.238,1.398,z,side,.128,.028,label,paper);
 // Both recessed cabinets have the same arrangement turned a quarter turn.
 for(const [x,z,a] of [[8.217,1.088,side],[-5.312,-36.587,0]]){
  function panel(col,u,y,w,h,d=.012){
   const cx=x+Math.cos(a)*u+Math.sin(a)*d/2,cz=z-Math.sin(a)*u+Math.cos(a)*d/2;
   box(col,cx-w/2,cx+w/2,cz-d/2,cz+d/2,y-h/2,y+h/2).rotation.y=a;
  }
  panel(0x747978,0,.808,.563,.963);
  panel(ink,0,1.084,.561,.007,.016);
  panel(ink,-.213,.695,.017,.115,.021);
  panel(red,-.101,1.197,.092,.108,.043);
  panel(paper,-.185,.989,.14,.138,.016);
  panel(ink,-.224,1.184,.019,.124,.024);
  sign(x+.017*Math.sin(a),.695,z+.017*Math.cos(a),a,.112,.489,'소\n화\n전',ink);
  sign(x-.013*Math.sin(a),1.681,z-.013*Math.cos(a),a,.466,.044,'피난안내도',paper,red);
  for(let i=0;i<4;i++)panel(ink,-.182,1.614-i*.05,.047,.01,.005);
  panel(steel,.069,1.539,.252,.01,.005);
  panel(steel,.188,1.537,.011,.18,.005);
 }
 // V09 and V12. Portrait kiosk and the recessed KB terminal.
 box(blue,2.589,2.871,-7.001,-6.995,1.289,1.393);
 box(0xe4f2f4,2.589,2.871,-7.001,-6.995,.948,1.045);
 for(const x of [2.604,2.694,2.784])box(blue,x,x+.072,-6.996,-6.992,.97,1.02);
 box(ink,3.904,3.985,-6.898,-6.888,1.256,1.268);
 for(let i=0;i<3;i++)for(let j=0;j<4;j++){
  const x=3.915+i*.022,y=1.186-j*.024;
  box(steel,x,x+.016,-6.916,-6.89,y,y+.016);
 }
 // P75. Paired dark/light prints and two smaller notes over the green seats.
 for(const [z,color] of [[-40.27,0x783e6a],[-38.885,0xd2d2e6],[-38.46,0x393349]]){
  box(color,-.308,-.3,z-.21,z+.21,1.231,1.861);
  for(let i=0;i<4;i++)box(paper,-.312,-.308,z-.167,z+.123+i*.008,1.731-i*.046,1.745-i*.046);
 }
 for(const z of [-39.62,-37.88])box(0xc8cfde,-.312,-.302,z-.095,z+.095,1.39,1.65);
 for(const [i,txt] of ['플라스틱','종이류','일반쓰레기'].entries())
  sign(3.071,.645,-34.544+i*.4,side,.358,.117,txt,ink,paper);
 // V12 2:23. Paired taps, drip grilles and the small cup bin.
 for(const x of [-8.99,-8.54]){
  box(0x828989,x-.174,x+.174,-36.586,-36.18,.003,.053);
  box(paper,x-.17,x+.17,-36.18,-36.092,.704,.77);
  box(paper,x-.17,x+.17,-36.18,-36.096,1.109,1.303);
  for(const d of [-.074,.074]){
   box(steel,x+d-.034,x+d+.034,-36.162,-36.108,1.037,1.114);
   box(d>0?blue:red,x+d-.026,x+d+.026,-36.107,-36.094,1.076,1.108);
   box(ink,x+d-.012,x+d+.012,-36.155,-36.131,1.006,1.038);
  }
  for(let i=0;i<7;i++)box(steel,x-.126+i*.04,x-.114+i*.04,-36.154,-36.109,.799,.804);
 }
 box(steel,-8.849,-8.683,-36.162,-36.011,0,.336);
 box(ink,-8.838,-8.694,-36.154,-36.019,.336,.342);

 // V12 2:38–2:40. Numbered exhibition returns opposite the benches.
 // Keep the first four stools blue. The next bank has orange seat backs.
 for(const [i,x] of [-11.6,-16.3,-21,-25.7,-30.4].entries()){
  box(paper,x-1.95,x-1.64,-27.05,-26.925,.04,2.52);
  sign(x-1.795,2.415,-27.056,front,.23,.134,'0'+(i+1),ink,paper);
  box(ink,x-2,x-1.604,-27.144,-26.958,.002,.051);
  if(i!==1)continue;
  for(const u of [x-.81,x-.27,x+.27,x+.81]){
   box(0xb46539,u-.251,u+.251,-29.899,-29.378,.47,.507);
   box(0xb46539,u-.237,u+.237,-29.922,-29.875,.497,.852).rotation.x=-.09;
  }
 }
 finish();
}
