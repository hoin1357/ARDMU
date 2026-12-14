import {BufferGeometry,Color,CylinderGeometry,DoubleSide,Float32BufferAttribute,Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,SRGBColorSpace,TextureLoader} from 'three';
import {bulletins,details,levelUpPoster} from './detail-kit-v58.mjs';
import {h8} from './survey-fit-v49.mjs';
import {westStops} from './lift-west-v59.mjs';
import {hallBays,hall8KioskOffset} from './h8-atm-v57.mjs';

export function detailH8(model){
 const {box,sign,tileGrid,finish,group,part}=details(model,'inside8f1',h8);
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
 // P70. Span both door pairs up to the lower ceiling over the kiosk.
 // The screen is approximately seven times wider than it is tall.
 box(0xbabaae,-3.684,2.65,-8.75,-7.5,2.87,3.99);
 box(ink,-3.684,2.027,-7.5,-7.455,2.87,3.764);
 const display=(x,y,z,w,h,text,fg,bg)=>sign(-.828+(x+.23)*1.26,3.317+(y-3.297)*1.03,z,0,w*1.26,h*1.03,text,fg,bg);
 display(-.23,3.297,-7.45,4.47,.815,'',paper,0x9195e9);
 for(const [x,y,w,h,text] of [[-1.492,3.483,1.734,.158,'제18회 대학생 전문대학'],[-1.1,3.228,2.547,.282,'창의설계 경진대회 수상']]){
  display(x+.009,y-.009,-7.445,w,h,text,0x393885);
  display(x,y,-7.442,w,h,text,paper);
 }
 for(const [x,title,awards] of [[.57,'전문대학 동영상 부문','대상  생명화학공학과 BIOCHEM\n동상  생명화학공학과\n장려상  바이오융합공학과 단비'],
   [1.381,'전문대학 PPT 부문','동상  바이오융합공학과 A+\n장려상  생명화학공학과 NUKE\n바이오융합공학과 Lavor\n바이오융합공학과 바이오스\n바이오융합공학과 FOOD_ING']]){
  display(x,3.243,-7.444,.764,.417,awards,ink,0xe5d8ec);
  display(x,3.479,-7.438,.594,.105,title,paper,0x403c93);
 }
 display(1.871,3.522,-7.444,.228,.047,'동양미래대학교',blue);
 display(1.871,3.23,-7.444,.18,.216,'★',0xef9c43);
 // P78. Recessed frames, flush timber lintel, ten upper panes and a
 // continuous pier. Keep the upper level visible through the glass.
 const [left,right]=hallBays,axis=(left.b+right.a)/2;
 const bronze=0x483927,frame=0x2c2c2a;
 box(bronze,-3.785,3.78,-9.515,-9.24,2.462,2.487);
 for(const [a,b] of [[-3.785,left.a],[left.b,right.a],[right.b,3.78]])
  box(bronze,a-.004,b+.004,-9.498,-9.401,0,.072);
 for(const {a,b,pairs} of hallBays){
  for(const u of [a,b]){
   box(bronze,u-.013,u+.013,-9.49,-9.19,.018,2.464);
   box(frame,u-.014,u+.014,-9.489,-9.4,4.047,5.775);
  }
  for(let i=1;i<5;i++){
   const u=a+(b-a)*i/5;
   box(frame,u-.012,u+.012,-9.478,-9.41,4.049,5.775);
  }
  box(frame,a,b,-9.485,-9.403,4.038,4.07);
  box(frame,a,b,-9.485,-9.403,5.682,5.795);
  for(const {mid,id} of pairs)for(const i of [0,1]){
   const door=floor.getObjectByName('Door_'+id+'_'+i),x=mid+(i?.295:-.295);
   sign(x,1.39,-9.149,0,.403,.049,'DONGYANG MIRAE',paper,null,door);
   sign(x,1.351,-9.149,0,.275,.024,'U N I V E R S I T Y',paper,null,door);
  }
 }
 const lamp=new MeshStandardMaterial({name:'lamp',color:0xffefd7});
 for(const x of [-2.92,-.81,.65,2.26]){
  part(new CylinderGeometry(.009,.009,.55,8),frame,x,5.586,-8.63);
  part(new CylinderGeometry(.129,.136,.159,24),x< -2?0xffe4aa:0xe8e6da,x,5.262,-8.63);
  const bulb=new Mesh(new CylinderGeometry(.123,.123,.012,24),lamp);
  bulb.position.set(x,5.18,-8.63);group.add(bulb);
 }
 box(frame,axis-2.345,axis+2.345,-9.585,-9.497,2.636,3.99);
 const map=new TextureLoader().load('h8-lobby.webp');
 map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const screen=new Mesh(new PlaneGeometry(4.648,1.328),new MeshBasicMaterial({map}));
 screen.rotation.y=front;screen.position.set(axis,3.313,-9.588);
 screen.userData.dmuLettering=true;group.add(screen);
 box(0xb7af9f,axis-.376,axis-.126,-9.497,-9.489,1.152,1.336);
 box(0x892d2a,axis-.376,axis-.126,-9.499,-9.496,1.312,1.336);
 for(let i=0;i<5;i++)box(0x5e594d,axis-.35+i%2*.026,axis-.15,-9.499,-9.496,1.18+i*.024,1.185+i*.024);
 sign(-3.758,2.829,-17.02,-side,.685,.231,'강  당',ink);
 // V12 2:44. The planter has a dark reveal beneath a projecting stone cap.
 box(0x48403c,-3.712,-.14,-29.49,-29.37,.248,.268);
 box(0xb7ab9d,-3.719,-.134,-29.49,-29.36,.268,.287);
 // The short return stops at the first riser. Only the far end wraps
 // around the landing.
 for(const [x,z] of [[-3.665,-30.604],[-.185,-32.01]]){
  box(0x48403c,x-.057,x+.057,z,-29.49,.248,.268);
  box(0xb7ab9d,x-.06,x+.06,z,-29.49,.268,.287);
 }
 // V12 2:34. Both flights have ten 152 mm rises. The first edge
 // is yellow and the remaining non-slip strips are dark graphite.
 for(let i=0;i<10;i++){
  const x=-3.797+.308*i,u=-.663-.308*i,y=.152*(i+1);
  box(i?0x373638:0xd6a640,x,x+.033,-31.755,-30.685,y+.002,y+.005);
  box(0x373638,u-.033,u,-32.915,-31.845,y+1.522,y+1.525);
 }
 box(0x836957,-1.27,-.183,-32.026,-31.986,.241,1.345);
 for(const key of ['897','898'])floor.getObjectByName('geometry_'+key).visible=false;
 atriumGarden(group,box);
 // P80. The glass panels already show the salad, wrap and soup artwork.
 // Add the two posters at the door and the adjacent shop identifier.
 const yellow=0xffc72c,green=0x165039;
 function subway(x,y,z,w,h){
  sign(x,y,z+w*.171,-side,w*.508,h,'SUB',yellow);
  sign(x,y,z-w*.151,-side,w*.572,h,'WAY',paper);
 }
 subway(-3.867,2.478,-.92,1.198,.245);
 // The signs, pull bars and glass swing as one leaf. The original
 // jambs and fixed adverts stay on the storefront.
 function leaf(name,keys){
  const g=new Group();g.name=name;floor.add(g);
  for(const key of keys)g.attach(floor.getObjectByName('geometry_'+key));
  return g;
 }
 leaf('Door_h8_cu',['20_6','21_5','22_6']);
 for(const [i,z] of [-.883,-1.657].entries()){
  const door=leaf('Door_h8_subway_'+i,i?['16_6','17_6','18_6']:['13_6','14_6','15_6']);
  const poster=details(model,'inside8f1',h8);
  const print=(y,w,h,text,fg,bg)=>poster.sign(-3.938,y,z,-side,w,h,text,fg,bg);
  poster.box(ink,-3.96,-3.944,z-.265,z+.265,.22,.942);
  poster.box(ink,-3.96,-3.944,z-.268,z+.268,.938,1.034);
  poster.sign(-3.938,.985,z+.078,-side,.232,.1,'SUB',yellow);
  poster.sign(-3.938,.985,z-.069,-side,.261,.1,'WAY',paper);
  print(.834,.46,.106,'랩 컬렉션',paper);
  for(const [h,col] of [[.393,0xc68c4d],[.442,0x729142],[.488,0xb86547],[.539,0xd6a159]])
   poster.box(col,-3.944,-3.939,z-.171,z+.171,h,h+.046);
  poster.box(green,-3.96,-3.944,z-.237,z+.237,1.102,1.498);
  print(1.338,.444,i?.188:.146,i?'이달의 베스트메뉴\n잠봉 플러스':'동양미래대점',paper);
  poster.finish();
  door.add(poster.group);
 }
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
 // V09 0–6 s, P75. The two boards face opposite directions.
 box(steel,5.586,5.6,.485,3.045,2.01,2.077);
 box(blue,5.6,5.608,.485,.979,2.01,2.077);
 sign(5.61,2.044,.745,-side,.395,.055,'동양미래대학교',paper);
 levelUpPoster(group,5.594,1.53,2.622);
 bulletins(group,[
  ['recruit',5.594,1.677,2.079,-side,.344],
  ['valley',5.594,1.595,.867,-side,.566],
  ['gifts',5.594,1.73,1.549,-side,.618],
  ['note',5.594,1.325,1.367,-side,.208],
  ['guide',5.594,1.325,1.713,-side,.208],
  ['purple',-.311,1.546,-40.27,side,.42,.63],
  ['guide',-.311,1.52,-39.62,side,.19],
  ['light',-.311,1.546,-38.885,side,.41,.63],
  ['dark',-.311,1.546,-38.46,side,.41,.63],
  ['note',-.311,1.52,-37.88,side,.19]
 ]);
 historyDisplay(floor,group);
 for(const [z,label] of [[1.47,'MEN'],[3.28,'WOMEN']])sign(8.238,1.398,z,side,.128,.028,label,paper);
 // V12 1:58. A third cabinet sits below the notice beside the timeline.
 for(const [x,z,a] of [[8.217,1.088,side],[-5.312,-36.587,0],[3.658,-29.593,side]]){
  function panel(col,u,y,w,h,d=.012){
   const cx=x+Math.cos(a)*u+Math.sin(a)*d/2,cz=z-Math.sin(a)*u+Math.cos(a)*d/2;
   box(col,cx-w/2,cx+w/2,cz-d/2,cz+d/2,y-h/2,y+h/2).rotation.y=a;
  }
  panel(0x747978,0,.808,.563,.963);
  panel(ink,0,1.084,.561,.007,.016);
  panel(ink,-.213,.695,.017,.115,.021);
  panel(red,-.101,1.197,.092,.108,.043);
  panel(0xdf535a,.158,1.204,.059,.058,.052);
  panel(paper,-.185,.989,.14,.138,.016);
  panel(ink,-.224,1.184,.019,.124,.024);
  sign(x+.017*Math.sin(a),.695,z+.017*Math.cos(a),a,.112,.489,'소\n화\n전',ink);
  if(z===-29.593)continue;
  sign(x-.013*Math.sin(a),1.681,z-.013*Math.cos(a),a,.466,.044,'피난안내도',paper,red);
  for(let i=0;i<4;i++)panel(ink,-.182,1.614-i*.05,.047,.01,.005);
  panel(steel,.069,1.539,.252,.01,.005);
  panel(steel,.188,1.537,.011,.18,.005);
 }
 // V09 and V12. Portrait kiosk and the recessed KB terminal.
 const kiosk=2.73+hall8KioskOffset;
 box(blue,kiosk-.141,kiosk+.141,-7.001,-6.995,1.289,1.393);
 box(0xe4f2f4,kiosk-.141,kiosk+.141,-7.001,-6.995,.948,1.045);
 for(const x of [kiosk-.126,kiosk-.036,kiosk+.054])box(blue,x,x+.072,-6.996,-6.992,.97,1.02);
 box(ink,3.904,3.985,-6.898,-6.888,1.256,1.268);
 for(let i=0;i<3;i++)for(let j=0;j<4;j++){
  const x=3.915+i*.022,y=1.186-j*.024;
  box(steel,x,x+.016,-6.916,-6.89,y,y+.016);
 }
 sign(-.311,1.98,-38.02,side,.388,.059,'동양미래대학교',paper);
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
  // V12 2:39. The dark blue facets wrap around inset screens.
  box(0xe0e3e7,x-1.63,x+2,-26.985,-26.975,.05,2.3);
  box(0x263c67,x+.03,x+1.23,-26.994,-26.985,.41,1.61).rotation.z=.7854;
  for(let j=0;j<4;j++){
   const u=x-1.455+.232*j,h=[.27,.22,.321,.186][j];
   box(0x3c4659,u,u+.228,-26.993,-26.985,.06,h);
   for(let k=0;k<3;k++)box(0x9bafbb,u+.01,u+.215,-26.999,-26.993,h-.03-k*.032,h-.018-k*.032);
  }
  box(ink,x+.303,x+.96,-27.014,-26.99,1.044,1.481);
  box(0x353b45,x+.325,x+.938,-27.021,-27.014,1.064,1.461);
  sign(x+.63,.934,-27.004,front,.767,.086,'DONGYANG MIRAE',paper);
  sign(x-1.795,1.838,-27.056,front,.244,.113,'60th',blue);
  for(let row=0;row<4;row++)box(0x596476,x-1.419,x-.56+row*.066,-26.99,-26.985,1.19-row*.062,1.207-row*.062);
  if(i!==1)continue;
  for(const u of [x-.81,x-.27,x+.27,x+.81]){
   box(0xb46539,u-.251,u+.251,-29.899,-29.378,.47,.507);
   box(0xb46539,u-.237,u+.237,-29.922,-29.875,.497,.852).rotation.x=-.09;
  }
 }
 finish();
 // V12 0:06–0:09. Dark tiled landing, call plate, fire cabinet and notice.
 // Work in sill coordinates to leave both the sliding leaves and glazing free.
 const stop=westStops.find(s=>s.id==='h8-upper');
 const upper=details(model,stop.floor,[stop.x,stop.y,stop.z,-stop.yaw*180/Math.PI]);
 const landing=model.getObjectByName('DMU_FLOOR_inside8f4');
 for(const id of ['19_9','20_9','44_7'])landing.getObjectByName('geometry_'+id).visible=false;
 for(const id of ['21_8','22_9']){
  const wall=landing.getObjectByName('geometry_'+id);
  wall.material=wall.material.clone();wall.material.color.setHex(0x393b3b);
 }
 upper.box(ink,-.29,.29,.063,.078,2.161,2.262);
 upper.box(steel,-.878,-.605,.027,.061,.928,1.493);
 upper.box(0xeee6cf,-.867,-.616,.061,.064,.941,1.481);
 upper.box(0xb6bab9,.632,1.02,.081,.096,.303,1.208);
 upper.box(ink,.641,1.011,.096,.098,.989,1);
 upper.box(paper,.651,.821,.098,.101,.843,.971);
 upper.box(steel,.656,.683,.098,.126,.56,.705);
 upper.box(red,.815,.908,.098,.128,1.047,1.146);
 upper.box(red,.941,.99,.098,.132,1.106,1.159);
 upper.box(paper,.568,.62,.033,.049,.318,.403);
 upper.sign(.578,1.029,.084,0,.071,.074,'▼',blue,paper);
 upper.sign(.896,.65,.1,0,.076,.39,'소\n화\n전',ink);
 upper.tileGrid(-2.18,1.04,.06,3.21,.002,.61,.61,0x635b54,.005);
 upper.finish();
}

// P71/P72 and V12 01:49–52. Keep the three white backings and 18 mm joints.
// The 35 entries follow the exhibit's dates, with fine print reconstructed
// from the university chronology and Dongyang newspaper no. 268, pp. 28–31.
function historyDisplay(floor,group){
 for(const key of ['117_4','118_4','119_3','120_4'])
  floor.getObjectByName('geometry_'+key).visible=false;
 const pos=[],uv=[],indices=[];
 for(let i=0;i<3;i++){
  const z=-29.261+4.1*i,end=z+4.082,n=i*4;
  pos.push(3.624,.846,z, 3.624,.846,end, 3.624,2.196,end, 3.624,2.196,z);
  // The artwork is stacked vertically in a square atlas with bleed margins.
  const u=7/4096,v=1-(7+1365*i)/4096,b=v-1350/4096;
  uv.push(u,b,1-u,b,1-u,v,u,v);
  indices.push(n,n+1,n+2,n,n+2,n+3);
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new Float32BufferAttribute(uv,2));
 g.setIndex(indices);
 const map=new TextureLoader().load('h8-history.webp');
 map.colorSpace=SRGBColorSpace;map.anisotropy=8;
 const board=new Mesh(g,new MeshBasicMaterial({map,color:0xeeeeec}));
 board.name='8호관 · 60년 역사의 힘으로 미래를 그리다';
 board.userData.dmuLettering=true;group.add(board);
}

function atriumGarden(group,box){
 const pos=[],rgb=[],indices=[],color=new Color();
 let seed=87;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function leaf(x,y,z,a,l,w,h,tint){
  const start=pos.length/3,c=Math.cos(a),s=Math.sin(a);
  color.setHex(tint).multiplyScalar(.75+rand()*.47);
  for(const [u,v,r] of [[0,0,0],[.41,1,.27],[.78,.68,.18],[1,0,0],[.78,-.68,.18],[.41,-1,.27],[.52,0,.4]]){
   pos.push(x+c*u*l-s*v*w,y+h*u+r*l,z+s*u*l+c*v*w);
   rgb.push(color.r,color.g,color.b);
  }
  for(let i=0;i<6;i++)indices.push(start+6,start+i,start+(i+1)%6);
 }
 for(let i=0;i<24;i++){
  const x=i<16?-3.31+i*.188:-.5,z=i<16?-30.22+rand()*.32:-30.41-(i-16)*.165;
  const h=i<16?.19+rand()*.16+Math.min(1,i/11)*.71:.57+rand()*.29;
  box(0x425433,x-.013,x+.013,z-.013,z+.013,.22,.22+h);
  for(let j=0;j<12;j++){
   const l=i<16?.24+rand()*.175:.174+rand()*.093;
   leaf(x,.22+h*(.16+.84*j/11),z,j*2.4+i,l,l*.34,rand()*.28-.17,j%2?0x264931:0x346344);
  }
 }
 for(let i=0;i<74;i++){
  const x=-3.416+rand()*3.022,z=-29.571-rand()*.412;
  for(let j=0;j<6;j++)leaf(x,.226,z,i+j*1.047,.114+rand()*.09,.059,.052+rand()*.114,j%2?0x62834c:0x395937);
  if(i%3===0)for(let j=0;j<5;j++)leaf(x,.368,z,j*1.256,.046,.025,.028,j%2?0xed9c9d:0xc34c64);
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('color',new Float32BufferAttribute(rgb,3));
 g.setIndex(indices);g.computeVertexNormals();
 const plants=new Mesh(g,new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.81}));
 plants.name='Hall 8 atrium planting';group.add(plants);
}
