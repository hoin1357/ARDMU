import {details} from './detail-kit-v58.mjs';
import {lobbyPosts,lawnPosts} from './library-gates-v64.mjs';
import {BoxGeometry,BufferGeometry,CylinderGeometry,Float32BufferAttribute,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,SRGBColorSpace,TextureLoader,TorusGeometry,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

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
 // V26 00:56.5. The small wall lettering is distinct from the
 // description of the student promotion office on the glass.
 front(-8.271,1.497,.416,.091,'디자인홍보실');
 for(const [z,h,r] of [[-9.02,.39,.143],[-8.43,.58,.107]]){
  const x=35.41;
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

// V14 00:06–22. The long desks share pairs of facing seats. Each pair
// has a tapered fabric shade on two legs over a recessed socket panel.
function studyDesks(box){
 const wood=0x714b36,brass=0xa38a67;
 function row(x,z,n,pitch,across=false){
  // Work in table coordinates for both orientations.
  function part(c,u,U,v,V,y,Y){
   return across?box(c,x+v,x+V,z+u,z+U,y,Y):box(c,x+u,x+U,z+v,z+V,y,Y);
  }
  if(n===4)for(const u of [0,4.76]){
   const d=across?.596:.571;
   part(wood,u,u+.04,-d,d,.04,.73);
  }
  for(let i=0;i<n;i++){
   const a=(i+.5)*pitch,r=pitch*.44;
   for(const b of [a-r+.077,a+r-.077])part(ink,b-.012,b+.012,-.012,.012,.775,1.085);
   const shade=part(i===1&&n===4?0xf5f7ee:0xe4d8ba,a-r,a+r,-.083,.083,1.079,1.291);
   const g=shade.geometry,p=g.attributes.position;
   for(let j=0;j<p.count;j++)if(p.getY(j)>0){
    if(across)p.setX(j,p.getX(j)*.52);
    else p.setZ(j,p.getZ(j)*.52);
   }
   g.computeVertexNormals();
   part(brass,a-r-.003,a+r+.003,-.048,.048,1.291,1.298);
   part(0x514d45,a-.129,a+.129,-.046,.046,.776,.784);
   for(const b of [a-.075,a,a+.075])part(0x1b1a19,b-.019,b+.019,-.018,.018,.784,.787);
  }
 }
 for(const z of [-11.26,-8.56,-5.56,-2.66])row(16.07,z,4,1.2);
 for(const x of [25.03,28.23,31.43])row(x,-6.16,4,1.2,true);
 row(23.23,-7.14,7,1.4);
 row(22.11,-13.35,3,.96,true);

 // V26 00:32–34. Trailing leaves between the glass and the side counter.
 box(wood,22.214,22.389,-13.341,-10.482,.775,1.053);
 for(let i=0;i<24;i++){
  const z=-13.25+i*.116,h=1.217+.084*Math.sin(i*4);
  box(i%2?0x577038:0x3c6236,22.267,22.308,z-.049,z+.049,1.01,h).rotation.z=.79;
  box(i%3?0x6b863e:0x436832,22.327,22.359,z-.05,z+.05,1.01,h+.042).rotation.z=-.54;
 }
 // V14 00:14–16. Panelled column bases and trim under the roller blinds.
 for(const x of [22.43,29.63]){
  for(const y of [.05,.819])box(wood,x-.407,x+.407,.018,.863,y,y+.078);
  for(const u of [x-.353,x+.324])box(wood,u,u+.029,.029,.046,.897,2.965);
 }
 for(const [x,X] of [[15.33,21.73],[23.13,28.93],[30.33,32.93]]){
  box(wood,x,X,1.051,1.088,.085,.859);
  box(brass,x,X,1.048,1.093,.858,.865);
 }
}

function terrace(model,box,sign){
 // V02 00:13–16. Along the study windows the low continuous white
 // seat has a raised back. Only its ends contain plants.
 clearBay(model.getObjectByName('DMU_EXTERIOR'),['84_96_72','108_120_84','96_108_84'],
  p=>p.x>16.8&&p.x<31.8&&p.z>1.53&&p.z<1.9&&p.y>.48&&p.y<.75,
  id=>'exterior_'+id+'@1');
 const stone=0xe9e8df;
 box(stone,16.19,31.85,1.406,2.032,.444,.504);
 box(stone,16.19,31.85,1.405,1.551,.504,.803);
 box(0xf2f1eb,16.175,31.865,1.401,1.557,.803,.823);
 for(const [a,b] of [[14.68,16.18],[31.86,33.052]]){
  box(stone,a,b,1.922,1.978,.467,.573);
  for(const x of [a,b])box(stone,x-.011,x+.011,1.402,1.922,.467,.575);
 }
 // V02 00:15–20. Attach the print to the moving glass, clear of the
 // pulls and the split down the middle. Keep the existing header text.
 for(let i=0;i<2;i++){
  const leaf=model.getObjectByName('Door_lib-terrace_'+i);
  if(!leaf)continue;
  sign(i?34.98:33.88,1.126,1.259,0,.89,.093,'∪    ∩    ∪    ∩    ∪',0xcad1ce,undefined,leaf);
  if(!i){
   sign(34.004,1.697,1.26,0,.353,.256,'출입문은\n닫아주세요',0x424953,0xf5f4ed,leaf);
   sign(34.112,1.76,1.263,0,.082,.122,'꼭',red,undefined,leaf);
  }
 }
 box(0x402432,33.805,35.055,.382,1.203,.031,.041);
 for(const [x,X] of [[33.253,33.75],[35.11,35.591]]){
  box(0xa7a9a7,x,X,1.459,1.524,.098,.104);
  for(let u=x+.018;u<X-.015;u+=.036)box(ink,u,u+.013,1.471,1.512,.104,.106);
 }
 // V02 00:09–14. A dark runner breaks up the timber walkway at each
 // approach. Keep the outer edges inside the clear lane between tables.
 for(const [x,X] of [[36.31,38.31],[33.24,35.62]]){
  box(0x353338,x,X,2.917,4.187,.068,.078);
  box(0x434147,x+.023,X-.023,2.941,4.163,.078,.081);
 }
 sign(36.21,.491,2.724,0,.211,.072,'CAUTION\nWET FLOOR',ink);
 sign(36.21,.374,2.753,0,.134,.134,'⚠',ink);
 sign(36.21,.253,2.772,0,.246,.082,'미끄럼주의',ink);
 // V14 00:24–26. The narrow white antenna stands beside the office,
 // aligned with the pedestal rather than the moving glass wings.
 box(0x979995,35.076,35.255,-1.422,-.934,.034,.21);
 for(const z of [-1.439,-.971])box(ivory,35.148,35.182,z,z+.035,.21,1.692);
 for(let i=0;i<5;i++){
  const y=.217+i*.362;
  box(ivory,35.148,35.182,-1.404,-.971,y,y+.03);
  if(i<4)for(const z of [-1.296,-1.08])sign(35.164,y+.196,z,-half,.209,.25,'◯',ivory);
 }
 // Blue edge lights, exit marker and reader caps.
 for(const x of [33.69,35.17]){
  box(0x3767dd,x-.015,x+.015,-.733,-.724,.143,.593);
  box(0x4777e4,x-.015,x+.015,.404,.413,.143,.593);
  box(ink,x-.066,x+.066,-.627,-.441,1.04,1.049);
  box(0x9daebd,x-.047,x+.047,-.612,-.459,1.049,1.052);
 }
 box(0xb7c1c2,35.003,35.378,1.075,1.174,2.245,2.511);
 sign(35.19,2.378,1.072,Math.PI,.322,.227,'출구  →',0xffffff,0x079178);
}

// V26 00:06–08, 00:14–16. Keep the sloped frames, acrylic and stands.
// The small HiVE and RISE captions are reconstructed from project records.
function libraryPlaques(group){
 for(const id of ['240_5','241_5','242_5','244_5','250_3','251_3','252_3','254_4','255_4','256_4'])
  group.parent.getObjectByName('geometry_'+id).visible=false;
 // Centre z, width, bottom and top y, corresponding x at the face of each frame.
 const faces=[
  [-18.73,.259,1.298,1.535,38.0315,38.0765],
  [-18.30,.310,1.298,1.528,38.0316,38.0764],
  [-17.83,.296,1.298,1.529,38.0316,38.0764],
  [-17.44,.191,1.298,1.571,38.0313,38.0767],
  [-17.03,.305,1.298,1.521,38.0316,38.0764],
  [-18.71,.260,.804,1.123,38.0312,38.0768],
  [-18.25,.3417,.79265,1.13435,38.0325,38.0815],
  [-17.92,.226,.796,1.056,38.033,38.081],
  [-17.66,.218,.796,1.053,38.033,38.081],
  [-17.33,.299,.804,1.070,38.0314,38.0766],
  [-16.88,.270,.804,1.128,38.0311,38.0769]
 ];
 const pos=[],uv=[],indices=[];
 faces.forEach(([z,w,y,Y,x,X],i)=>{
  const a=z-w/2,b=z+w/2,n=4*i;
  // The round medallion has a raised rim.
  const offset=i===6?.0075:.002;
  x-=offset;X-=offset;
  pos.push(x,y,a, x,y,b, X,Y,b, X,Y,a);
  const u=(i%4*512+6)/2048,v=1-(Math.floor(i/4)*512+6)/1536;
  const U=u+500/2048,V=v-500/1536;
  uv.push(u,V,U,V,U,v,u,v);
  indices.push(n,n+1,n+2,n,n+2,n+3);
 });
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new Float32BufferAttribute(uv,2));
 g.setIndex(indices);
 const map=new TextureLoader().load('library-plaques.webp');
 map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const print=new Mesh(g,new MeshBasicMaterial({map,alphaTest:.2}));
 print.name='도서관 1층 · 동그래 옆 진열장';
 print.userData.dmuLettering=true;group.add(print);
}

function study(model){
 const {box,sign,tileGrid,finish,group}=details(model,'lib-1f');
 // The exterior sill crossed the closed service door into the case aisle.
 // Retract only the indoor edge, keeping the outside end in place.
 const sill=model.getObjectByName('exterior_168_168_156@1');
 const p=sill.geometry.attributes.position,v=new Vector3(),inv=sill.matrixWorld.clone().invert();
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).applyMatrix4(sill.matrixWorld);
  if(v.x<36.56||v.x>37.10||Math.abs(v.y-.824)>.01||Math.abs(v.z+18.004)>.01)continue;
  v.z=-19.86;v.applyMatrix4(inv);
  p.setXYZ(i,v.x,v.y,v.z);
 }
 p.needsUpdate=true;
 studentCenter(box,sign);
 studyDesks(box);
 terrace(model,box,sign);
 libraryPlaques(group);
 const screenBlue=0x263ea7;
 box(screenBlue,31.549,32.55,-19.529,-19.525,1.258,1.914);
 sign(32.049,1.793,-19.52,0,.564,.097,'2학기 기말고사',ivory);
 sign(32.049,1.601,-19.52,0,.982,.215,'시험 부정행위 예방 안내',screenBlue,0xf2f1eb);
 box(0xe24d69,31.594,32.512,-19.525,-19.519,1.347,1.42);
 for(const [x,title] of [[33.11,'시험 전 필수 준수사항'],[34.166,'시험 중 사용 금지 기기'],[35.221,'주요 부정행위']])
  sign(x,1.82,-19.524,0,.768,.131,title,ivory);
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
 tileGrid(22.43,24.71,-15.02,-7.48,.032,.6,.6,0xc3bfb7);
 tileGrid(24.71,34.43,-9.78,-7.48,.032,.6,.6,0xc3bfb7);
 tileGrid(34.43,38.51,-16.2,-11,.032,.6,.6,0xbebcb6);
 for(const [x,X,z] of [[22.49,25.03,-17.104],[26.24,29.16,-17.104],[35.17,36.29,-16.164]]){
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
 sign(36.14,.94,-16.159,0,.164,.12,'소화기\n↓↓',red,ivory);

 // V26 00:25.45. The pinboard has a dark exhibition poster on the left
 // and two notices on the right; the small print is illegible.
 // The narrow cream handbill is fixed directly to the stone beside it.
 box(0xc6a65f,26.224,26.493,-17.103,-17.063,1.296,1.716);
 box(0xf8f3df,26.237,26.48,-17.064,-17.056,1.314,1.697);
 for(let i=0;i<5;i++)box(i===4?0x665441:metal,26.264,26.444-i%2*.063,-17.056,-17.051,1.45+i*.045,1.46+i*.045);
 box(blue,26.401,26.445,-17.056,-17.051,1.345,1.399);
 box(0x383f48,26.56,28.27,-17.102,-17.043,1.03,1.975);
 for(const x of [26.58,27.41,28.234])box(metal,x,x+.018,-17.045,-17.028,1.03,1.975);
 for(const x of [26.853,27.666])sign(x,1.936,-17.037,0,.412,.057,'NOTICE BOARD',ivory);
 box(0x342b3f,26.686,27.271,-17.04,-17.031,1.096,1.889);
 sign(26.978,1.775,-17.023,0,.545,.162,'subspace',0xf3e7e5);
 for(const [x,y,w,h,angle,c] of [[26.941,1.473,.497,.586,.47,0x735875],
  [27.033,1.442,.493,.548,-.46,0xbca2ad],[26.969,1.323,.483,.41,.20,0xe7cab5]])
  sign(x,y,-17.023,0,w,h,'◯',c,undefined,undefined,angle);
 sign(26.98,1.409,-17.019,0,.284,.325,'✦',0xf3d2a8);
 for(const [x,y] of [[26.79,1.237],[27.123,1.515],[26.869,1.588],[27.163,1.264]])
  sign(x,y,-17.015,0,.074,.083,'✧',ivory);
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
 box(0x343943,36.919,37.707,-11.119,-11.07,1.098,1.998);
 box(0x343943,37.714,38.489,-11.119,-11.07,1.098,1.998);
 sign(37.132,1.95,-11.126,Math.PI,.25,.072,'1F',ivory);
 for(const y of [1.414,1.555,1.632,1.829])box(metal,36.983,37.407,-11.123,-11.119,y,y+.006);
 for(const x of [36.983,37.147,37.401])box(metal,x,x+.006,-11.123,-11.119,1.414,1.835);
 for(let i=0;i<6;i++)box(metal,37.47,37.663,-11.123,-11.119,1.45+i*.066,1.466+i*.066);
 for(const y of [1.17,1.205,1.24])box(metal,36.987,37.647,-11.123,-11.119,y,y+.009);
 sign(38.096,1.956,-11.126,Math.PI,.532,.061,'NOTICE BOARD',ivory);
 for(const [x,y,w,h] of [[37.754,1.463,.353,.425],[38.13,1.463,.324,.425],[37.752,1.14,.23,.284],[37.996,1.14,.21,.284],[38.22,1.14,.217,.284]]){
  box(ivory,x,x+w,-11.129,-11.119,y,y+h);
  box(x<37.99?red:blue,x+.01,x+w-.01,-11.133,-11.129,y+h-.05,y+h-.025);
  for(let i=1;i<4;i++)box(metal,x+.022,x+w-.028,-11.133,-11.129,y+i*.044,y+i*.044+.008);
  for(const off of [.034,w-.034])box(0x686663,x+off-.01,x+off+.01,-11.138,-11.133,y+h-.017,y+h-.005);
 }
 // V26 00:02. A two-colour diagram and small exhibit photos break up
 // the text on the two larger sheets. Omit fine print and matrix codes.
 for(let i=0;i<4;i++){
  const x=37.788+i*.07;
  box([0x82485b,0x697151,0x354862,0x947455][i],x,x+.064,-11.139,-11.134,1.665,1.744);
 }
 for(const [x,w,c] of [[38.156,.181,blue],[38.337,.079,0x92969d]]){
  box(c,x,x+w,-11.139,-11.134,1.776,1.791);
  box(c,x,x+w,-11.139,-11.134,1.675,1.689);
  box(c,x,x+.008,-11.139,-11.134,1.683,1.78);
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
 // V26 00:47–53. The stairs are enclosed by the blue lining. Its
 // return, recessed strip and end panel frame the counter underneath.
 box(0x182b43,29.48,33.68,-10.323,-10.321,.89,2.891);
 box(0x243956,29.48,33.68,-10.32,-9.784,2.91,3.033);
 box(0x193049,33.54,33.68,-10.322,-9.785,.031,2.91);
 box(0x4d8ed3,29.56,33.54,-10.32,-10.247,2.864,2.91);
 box(0x9addff,29.56,33.54,-10.313,-10.245,2.869,2.891);
 for(const x of [30.91,32.232])box(0x121e32,x,x+.005,-10.321,-10.319,.891,2.865);
 // The three wall plates line up with desk grommets.
 for(const x of [30.42,31.565,32.71]){
  box(0xbab5a5,x-.063,x+.063,-10.177,-10.082,.773,.779);
  for(const dx of [-.035,.035])box(ink,x+dx-.012,x+dx+.012,-10.15,-10.111,.779,.782);
  box(red,x-.045,x+.045,-10.311,-10.303,.834,.842);
 }
 // V14 00:36–39. Entry readers are on the rounded ends of the gates.
 box(0x839192,38.378,38.489,-13.452,-13.068,2.324,2.589);
 sign(38.375,2.457,-13.26,-half,.331,.217,'출구  →',0xffffff,0x089477);
 for(const z of lobbyPosts){
  box(ink,36.310,36.366,z-.055,z+.055,.75,.85);
  sign(36.307,.8,z,-half,.096,.105,'↓',0x42f8ad);
  box(0x4767ac,36.310,36.330,z-.015,z+.015,.148,.594);
 }
 finish();
}

// I20261203_182355. The two tilted rows on the stair bench carry the
// Expo catalogue, a navy No.269 and cream No.272. Follow the existing
// slope of the books, keeping the text on the shared lettering sheet.
function libraryPrints(box,sign){
 const face=Math.PI;
 for(const x of [24.342,24.626]){
  box(0xf4f1e8,x-.106,x+.106,-15.523,-15.517,.819,1.049).rotation.x=.26;
  sign(x,1.013,-15.511,face,.192,.029,'2026 동양미래EXPO',ink);
  for(const [i,t] of ['동양','미래','EXPO'].entries()){
   const y=.967-i*.053,z=-15.525-i*.014;
   sign(x,y,z,face,.179,.072,t,ink);
   sign(x-.04+i*.035,y,z-.002,face,.082,.084,'✺',0xbcca44);
  }
  box(0xf2dac1,x-.102,x+.102,-15.522,-15.516,.526,.744).rotation.x=.263;
  for(let i=0;i<8;i++){
   const y=.59+i*.014,z=-15.538+i*.0037;
   box(0xc27652,x-.058,x+(i<2||i>4?.062:-.011),z,z+.003,y,y+.007);
  }
  sign(x+.031,.56,-15.55,face,.108,.029,'No.272',0x8a492c);
 }
 for(let i=0;i<9;i++){
  const z=-15.545+i*.006;
  box(0x425481,24.803,24.891+(i%2)*.061,z,z+.003,.842+i*.022,.854+i*.022);
 }
 sign(24.97,.861,-15.546,face,.124,.036,'No.269',0xffda70);
 // I20261203_182405. The sign projects from the corner facing the stairs.
 box(0x888e95,15.377,15.466,-20.416,-19.445,2.332,2.554);
 box(0xe0f0fb,15.466,15.477,-20.39,-19.47,2.352,2.534);
 sign(15.482,2.457,-19.93,half,.764,.155,'톡 톡 마 루',0x263e63,0xe0f0fb);
 sign(15.482,2.377,-19.747,half,.242,.044,'Toktokmaru',0x38516a);
 // V29 00:09.5. A dark floor guide and red-headed safety sheet flank
 // the lift. Neither touches the door, the call panel or their controls.
 box(0x243141,22.225,22.624,-18.284,-18.256,1.085,1.865);
 box(ivory,22.24,22.609,-18.256,-18.251,1.762,1.848);
 sign(22.424,1.804,-18.246,0,.113,.085,'4F',ink);
 for(let i=0;i<7;i++){
  const y=1.143+i*.084;
  box(0xd4d6cf,22.257,22.301,-18.256,-18.25,y,y+.024);
  box(0x87939e,22.329,22.579-.041*(i%3),-18.256,-18.25,y+.006,y+.017);
 }
 box(0xd2bc83,24.37,24.707,-18.285,-18.271,1.397,1.818);
 box(0xf3e5af,24.376,24.701,-18.271,-18.266,1.403,1.762);
 box(0xa83b33,24.37,24.707,-18.271,-18.266,1.762,1.818);
 for(const x of [24.44,24.54,24.64]){
  box(0xe5c777,x-.039,x+.039,-18.266,-18.262,1.55,1.669);
  box(0x90795b,x-.026,x+.026,-18.262,-18.257,1.582,1.627);
 }
 for(const y of [1.465,1.49,1.704])box(0xab8560,24.41,24.662,-18.266,-18.26,y,y+.009);
 box(0xe8af34,23.827,24.415,-17.986,-17.692,.003,.009);
 for(let i=0;i<10;i++)box(0xf0bc51,23.845+i*.058,23.872+i*.058,-17.959,-17.719,.009,.014);
}

// V29 00:01–06. The stair bay has a printed opaque pane between the
// handrail and the tiled pier. All characters use the room's sign atlas.
function stairLanding(floor,group,box,sign){
 const back=Math.PI;
 box(0xaac6c9,26.956,29.34,-10.508,-10.492,.083,3.045);
 box(ink,26.944,29.358,-10.531,-10.489,.005,.085);
 for(const x of [26.95,29.35])box(ink,x-.017,x+.017,-10.525,-10.477,.083,3.045);
 for(const [char,x,y,a,size=.462,color=0x302935] of [
  ['톡',28.67,2.405,15],['린',28.39,2.49,-5,.396],['루',27.77,2.458,20,.49],
  ['온',28.80,2.00,-19,.442],['미',28.41,2.01,15,.61,0x284ca5],
  ['마',28.10,2.265,-17,.412],['래',27.87,1.98,4,.466],['나',27.54,2.20,12],
  ['빛',27.51,1.84,34,.396],['루',28.82,1.552,12,.502],['열',28.47,1.57,-7,.474],
  ['빛',28.08,1.67,-7,.374],['너',27.757,1.565,3,.411],['열',27.426,1.465,-4,.408],
  ['톡',28.76,1.08,-41,.435],['나',28.38,1.155,10,.51,0x14553a],['린',28.08,1.318,-7,.406],
  ['래',27.70,1.103,-19,.561,0xd76125],['미',28.56,.748,10,.49],
  ['온',28.15,.808,-21,.46],['톡',27.81,.814,21,.422]
 ])sign(x,y,-10.513,back,size,size,char,color,undefined,undefined,a*Math.PI/180);
 // V15 00:36–38 / V29 00:10–13. Ribbed lime screen, bench outlets and
 // portable display. Keep the display in its existing recessed footprint.
 box(0xabb54e,16.13,17.56,-15.418,-15.41,.051,2.85);
 for(let x=16.151;x<17.56;x+=.042)box(0x99a540,x,x+.008,-15.423,-15.418,.05,2.85);
 box(ink,16.10,17.57,-15.454,-15.405,.005,.054);
 box(ink,16.092,16.13,-15.454,-15.405,.005,2.89);
 for(const x of [18.17,21.90,24.824]){
  box(ivory,x-.047,x+.047,-16.137,-16.127,.156,.281);
  for(const y of [.191,.248])box(0x5d5953,x-.019,x+.019,-16.141,-16.137,y-.018,y+.018);
 }
 // Sloping face of the existing freestanding kiosk.
 const face=(col,x,w,y,h,offset=0)=>{
  const z=-16.26+(y-.89)*.19+offset;
  box(col,x-w/2,x+w/2,z,z+.004,y-h/2,y+h/2).rotation.x=.188;
 };
 face(0xb3cbd8,16.83,.51,.89,.55,.005);
 face(0x465e82,16.83,.51,1.111,.064);
 face(0x56869d,16.81,.39,.712,.055);
 for(let i=0;i<3;i++)face(i===1?0x599aa4:0x8a9aaa,16.666+i*.16,.135,.918,.146);

 // V29 00:06–08. A shared first tread, then every two 165 mm
 // risers form one deep timber seat on the inner half of each flight.
 const boards=[],old=floor.getObjectByName('geometry_45_7');
 const oak=old.material.clone();oak.color.setHex(0xd4a16a);
 old.removeFromParent();
 for(const [start,dir,z,Z,edge,base] of [
  [26.94,-1,-12.803,-10.693,-11.77,0],[17.72,1,-15.043,-12.933,-13.965,0],
  [21.14,-1,-12.803,-10.693,-11.77,1.98],[23.52,1,-15.043,-12.933,-13.965,1.98]
 ]){
  const board=(i,count,a,b,h,depth)=>{
   const g=new BoxGeometry(.28*count+.006,depth,b-a)
    .translate(start+dir*(.28*(i+count/2)-.003),base+h-depth/2,(a+b)/2);
   // Cut the underside flush with the inclined soffit seen from below.
   const p=g.attributes.position;
   for(let k=0;k<p.count;k++){
    const underside=base-.304+dir*(p.getX(k)-start)*1.98/3.08;
    if(p.getY(k)<underside)p.setY(k,underside);
   }
   g.computeVertexNormals();
   boards.push(g);
  };
  const lo=dir<0?edge:z,hi=dir<0?Z:edge;
  for(let i=0;i<11;i++){
   const y=(i+1)*.165,x=start+dir*.28*i;
   if(!base||!i)board(i,1,i?lo:z,i?hi:Z,y+(i?.006:.001),i?.17:.166);
   if(i%2){
    const a=dir<0?z:edge,b=dir<0?edge:Z;
    board(i,2,a,b,y+.171,.34);
    box(0xe2bc8b,x-.009,x+.009,a,b,base+y+.147,base+y+.171);
   }
   if(!base){
    if(i)box(0xa4a19a,x-.02,x+.02,lo+.04,hi-.04,y+.006,y+.009);
    else{
     // Continue the existing tactile strip across the wider first step.
     const u=x+dir*.031;
     box(0xd4a02f,u-.021,u+.021,z+.07,dir<0?-11.882:Z-.07,y+.006,y+.009);
    }
   }
  }
 }
 const stairs=new Mesh(mergeGeometries(boards),oak);
 stairs.name='Library · oak steps and stepped seating';
 group.add(stairs);
 // V29 00:07.5. The two lower runs share a tiled landing.
 clearBay(floor,['28_11','33_9'],p=>p.y<13.01&&p.z> -15.05&&p.z< -10.69&&
  ((p.x>21.11&&p.x<21.25)||(p.x>23.41&&p.x<23.55)));
 box(0x92847c,21.23,23.43,-15.043,-10.693,-2.185,-1.98);
 for(const [x,z] of [[21.23,-11.748],[23.43,-13.988]])box(0xce9431,x-.016,x+.016,z-.98,z+.98,-1.98,-1.977);
 for(const x of [19.1,21.2,23.4,25.5]){
  box(ink,x-.06,x+.06,-15.05,-10.68,6.282,6.413);
  for(const z of [-14.19,-11.55])box(0xffedc9,x-.05,x+.05,z-.044,z+.044,6.26,6.283);
 }
 for(const x of [17.65,26.98]){
  box(0x956336,x-.046,x+.046,-13.07,-12.65,.91,.954);
  box(ink,x-.021,x+.021,-12.902,-12.852,0,.922);
 }
 for(const x of [22.77,23.81,24.85,25.89,26.93])
  box(ink,x-.017,x+.017,-15.043,-15.003,0,1.116);
 box(0x987451,25.53,26.95,-15.144,-15.044,0,1.115);
 for(let i=0;i<5;i++)box(ink,22.77,26.95,-15.043,-15.003,.181+i*.227,.209+i*.227);
 box(0x946445,22.747,26.985,-15.057,-14.99,1.115,1.154);
}

// A pair of catalogue terminals at each end of the reading area.
// The study-room end already has the computer bodies in the export.
function searchCounter(box,sign,tileGrid,x,mid,front=false){
 const grout=0xc1d7cd,lo=mid-1.25,hi=mid+1.25;
 if(front)box(0x84ada5,x,x+.75,lo,hi,.008,.892);
 box(0x82aba6,x-.008,x,lo,hi,.014,.89);
 for(let i=1;i<20;i++)box(grout,x-.012,x-.008,lo+i*.125,lo+i*.125+.004,.014,.89);
 for(let y=.137;y<.89;y+=.125)box(grout,x-.012,x-.008,lo,hi,y,y+.004);
 tileGrid(x,x+.75,lo,hi,.893,.125,.125,grout,.003);
 for(const z of [mid-.513,mid+.513]){
  if(front){
   box(0xd0d3d1,x+.276,x+.355,z-.33,z+.33,1.002,1.324);
   box(metal,x+.316,x+.346,z-.039,z+.039,.899,1.021);
   box(ink,x+.022,x+.175,z-.226,z+.226,.894,.914);
  }
  box(0x212633,x+.28,x+.286,z-.318,z+.318,1.045,1.298);
  box(0x637493,x+.275,x+.28,z-.318,z+.318,1.275,1.298);
  box(0xe2e7e1,x+.275,x+.28,z-.192,z+.192,1.145,1.167);
  box(0x3376ae,x+.27,x+.275,z+.146,z+.192,1.145,1.167);
  sign(x+.27,1.214,z,-half,.32,.043,'동양미래대학교 도서관',0xf5f7ff);
  for(let i=0;i<7;i++){
   const c=z-.246+i*.082;
   box(i>4?0x4277b3:0x435173,x+.275,x+.28,c-.036,c+.036,1.064,1.111);
  }
  box(0x9da3a4,x+.276,x+.305,z-.33,z+.33,1.002,1.044);
  box(ink,x+.27,x+.276,z-.009,z+.009,1.014,1.032);
  box(metal,x+.192,x+.38,z-.105,z+.105,.894,.902);
  for(let j=0;j<5;j++)box(0x686d71,x+.039+j*.028,x+.042+j*.028,z-.211,z+.211,.914,.916);
  box(0x424647,x+.016,x+.208,z+.23,z+.398,.894,.898);
  box(ink,x+.058,x+.157,z+.27,z+.336,.898,.932);
 }
}

// Only remove the fittings inside each seating bay. Their materials
// also occur in the reading rooms, the window bar and the cafe.
function clearBay(floor,ids,within,name=id=>'geometry_'+id){
 const p=new Vector3();
 for(const id of ids){
  const mesh=floor.getObjectByName(name(id)),g=mesh.geometry,keep=[];
  const at=i=>g.index?g.index.getX(i):i;
  for(let i=0;i<(g.index?.count??g.attributes.position.count);i+=3){
   p.fromBufferAttribute(g.attributes.position,at(i)).applyMatrix4(mesh.matrixWorld);
   if(!within(p))keep.push(at(i),at(i+1),at(i+2));
  }
  if(!keep.length)mesh.visible=false;
  else mesh.geometry=g.clone().setIndex(keep);
 }
}

// I20261203_182405, _182419 and V15 00:49. The wooden compartments
// behind the grey seats support the lamps. Leave the cross aisle between
// the two shorter banks in the same place as the existing walk surface.
function readingBenches(box,part,pad){
 const frame=0x524f4d,oak=0xb68a61,edge=0xa57754,linen=0x999390;
 function lamp(x,z){
  part(new CylinderGeometry(.086,.097,.024,16),metal,x,.824,z);
  part(new CylinderGeometry(.01,.01,.275,8),metal,x,.968,z);
  part(new CylinderGeometry(.109,.185,.215,18),0xf4e9d6,x,1.159,z);
  part(new CylinderGeometry(.178,.18,.009,18),0xddd0b7,x,1.052,z);
 }
 // V30 00:06–10. Two rows of face-out books either side of a bench,
 // below the window sill. Keep the footprint inside the old stacks.
 const covers=[0x474242,0xf0e3ce,0xbba188,0xd5d5c7,0x495266,0x864c40,0x87768a,0xc9bbb2];
 for(const x of [8.63,12.59]){
  box(0x735b47,x,x+2.24,-1.078,-1.046,.02,.8);
  box(oak,x,x+2.24,-1.382,-.943,.758,.812);
  for(let i=0;i<=4;i++){
   const u=x+i*.56;
   box(0x99958c,u-.012,u+.012,-1.415,-.942,.012,.842);
   if(i===4)break;
   for(const j of [0,1]){
    const h=.092+j*.331;
    box(oak,u+.012,u+.548,-1.416,-1.058,h-(j?.038:.083),h);
    for(const k of [0,1]){
     const ix=(i*3+j*2+k+(x>12?3:0))%covers.length;
     const cx=u+.157+k*.244,bh=.235+.014*(ix%4);
     box(covers[ix],cx-.098,cx+.098,-1.317,-1.284,h+.003,h+bh).rotation.x=.24;
     box(ix%2?ink:ivory,cx-.059,cx+.059,-1.309,-1.305,h+bh*.70,h+bh*.76).rotation.x=.24;
    }
   }
  }
 }
 for(const x of [14.54,12.86,10.58])lamp(x,-1.16);
 for(const x of [10.916,11.73,12.544])for(const z of [-1.371,-1.01])
  box(frame,x-.012,x+.012,z-.012,z+.012,.004,.159);
 box(frame,10.89,12.57,-1.391,-.987,.123,.155);
 pad(0x948e89,11.73,.3,-1.198,1.68,.303,.524,.035);
 pad(0xcbb99f,11.73,.626,-1.006,1.68,.363,.128,.018);
 box(0x464647,8.33,15.725,-.786,-.704,1.319,1.391);
 function bank(x,X,back,side,count){
  const w=(X-x)/count,z=back+side*.546,shelf=back+side*.123;
  box(edge,x,X,shelf-.122,shelf+.122,.103,.135);
  box(oak,x,X,shelf-.122,shelf+.122,.788,.812);
  box(edge,x,X,shelf+side*.105-.01,shelf+side*.105+.01,.134,.788);
  box(oak,x,X,shelf-.121,shelf+.121,.424,.45);
  for(let i=0;i<=count;i++){
   const a=x+i*w;
   if(i===0||i===count)box(0xc9c4bc,a-.015,a+.015,shelf-.132,shelf+.132,.013,.823);
   else box(edge,a-.011,a+.011,shelf-.122,shelf+.122,.134,.788);
   for(const offset of [-.239,.239])box(frame,a-.012,a+.012,z+offset-.012,z+offset+.012,.006,.149);
   if(i===count)break;
   const mid=a+w/2;
   box(frame,a,a+w,z-.271,z+.271,.112,.149);
   pad(i%2?0x928c89:linen,mid,.276,z,w-.013,.262,.585,.039);
   pad(0xaaa5a0,mid,.437,z,w-.018,.068,.583,.028);
   if(side>0)pad(linen,mid,.588,z-.219,w-.03,.268,.155,.045).rotation.x=-.096;
   // Wood faces on the chair side, open shelves facing the aisle.
   const face=shelf+side*.126;
   box(i%2?0xb48a64:0xc0976c,a+.007,a+w-.007,face-.007,face+.007,.468,.784);
  }
 }
 bank(10.18,15.55,-16.766,1,6);
 bank(10.18,11.08,-13.521,-1,1);
 bank(13.432,15.03,-13.521,-1,2);
 for(const x of [10.40,12.45,15.325])lamp(x,-16.643);
 for(const x of [10.36,14.86])lamp(x,-13.644);
 // Two loose cushions at the bookshelf end and one by the desk.
 pad(0x807875,10.63,.547,-14.08,.625,.16,.416,.074).rotation.y=-.18;
 pad(0x928982,10.529,.772,-13.89,.51,.448,.166,.078).rotation.set(-.42,.18,.34);
 pad(0x8c8381,14.942,.563,-16.196,.448,.185,.382,.077).rotation.y=.26;
 // The four lime ottomans stay. Use open narrow rods in place of the
 // two dense wire baskets and merge them into this floor's fittings.
 for(const x of [12.542,13.118]){
  const z=-15.143;
  part(new CylinderGeometry(.266,.266,.024,28),0x3b342f,x,.392,z);
  part(new TorusGeometry(.25,.009,4,24),ink,x,.009,z).rotation.x=half;
  for(let i=0;i<24;i++){
   const a=Math.PI*i/12;
   part(new CylinderGeometry(.005,.005,.37,5,1,true),0x34302d,x+Math.sin(a)*.25,.196,z+Math.cos(a)*.25);
  }
 }
}

// V15 00:02–06, V16 00:01, V30 00:10–15. Onbitmaru opens on both
// sides of the catalogue desk. The illuminated logo faces the oak floor
// from the end pier beside the stair, with two switches on its return.
function onbitEntry(floor,group,box,part,tileGrid,sign){
 const inPier=p=>p.x>15.15&&p.x<16.08&&p.z> -7.59&&p.z< -5.48;
 clearBay(floor,['31_10','36_8','78_8','20_11'],inPier);
 function shiftZ(ids,inside,offset,offsetX){
  const p=new Vector3();
  for(const id of ids){
   const mesh=floor.getObjectByName('geometry_'+id),inv=mesh.matrixWorld.clone().invert();
   const g=mesh.geometry.clone(),pos=g.attributes.position;
   for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
    if(!inside(p))continue;
    if(offsetX)p.x+=offsetX(p.x);
    p.z+=offset;p.applyMatrix4(inv);
    pos.setXYZ(i,p.x,p.y,p.z);
   }
   g.computeBoundingBox();g.computeBoundingSphere();mesh.geometry=g;
  }
 }
 shiftZ(['38_7','33_9','138_7','139_7','140_7','141_7','142_6','143_6','144_7','145_7','146_6','147_7'],inPier,-3.315);
 // V15 00:11–14. Tuck the window stools under the desk, leaving a
 // continuous aisle between their backs and the low shelves.
 shiftZ(['70_8','83_7'],p=>p.x>18.91&&p.x<24.91&&p.z> -2.08&&p.z< -1.625,.31);
 // V15 00:05–07. Set the lamp bench against the stair glazing and tuck
 // all seven chairs in. Offset seats 3 and 5 clear of the intermediate legs.
 shiftZ(['31_10','79_8','84_7'],p=>p.x>18.72&&p.x<26.25&&p.z> -10.34&&p.z< -9.54,-.14);
 shiftZ(['70_8','83_7'],p=>p.x>19&&p.x<25.8&&p.z> -9.55&&p.z< -9.12,-.48,
  x=>x>21&&x<22 ? .15 : x>23&&x<24 ? -.15 : 0);
 // Recessed transom and stainless soffit. Vary the brushed steel in the
 // existing vertex-colour batch so the reflections need no extra pass.
 const rail=0x414a4b,sea=0x85afa7,lamps=[];
 box(rail,15.227,16.034,-9.32,-1.713,2.949,3.052);
 box(0x344244,15.58,15.619,-9.32,-1.713,2.57,2.951);
 for(let i=0;i<=6;i++){
  const z=-9.293+i*1.258;
  box(rail,15.223,15.602,z-.017,z+.017,2.573,2.954);
 }
 box(rail,15.219,16.037,-9.32,-1.713,2.538,2.585);
 box(0xd9d8cf,15.226,16.043,-9.32,-1.713,2.494,2.543);
 box(sea,15.24,16.028,-6.727,-4.273,2.441,2.5);
 for(const [z,y] of [[-8.06,2.49],[-6.053,2.437],[-4.95,2.437],[-3.01,2.49]]){
  part(new CylinderGeometry(.069,.069,.012,12),rail,15.64,y,z);
  lamps.push(new CylinderGeometry(.055,.055,.014,12).translate(15.64,y-.003,z));
 }
 for(const z of [-9.291,-6.75,-4.25,-1.74]){
  const g=new BoxGeometry(.82,2.493,.048,2,24,1);
  part(g,0xbcb8b1,15.631,1.247,z);
  const a=g.attributes.position,c=g.attributes.color;
  for(let i=0;i<a.count;i++){
   const y=a.getY(i)+.08*a.getX(i),light=.81+.21*Math.cos(6*y)+.095*Math.sin(16*y)+.054*Math.sin(23*y);
   c.setXYZ(i,c.getX(i)*light,c.getY(i)*light,c.getZ(i)*light);
  }
  box(rail,15.206,15.222,z-.026,z+.026,.002,2.537);
 }
 searchCounter(box,sign,tileGrid,15.26,-5.5,true);
 for(const z of [-6.013,-4.987]){
  box(metal,15.615,15.624,z-.039,z+.039,.907,1.166);
  box(rail,15.615,15.62,z-.186,z+.186,1.258,1.264);
 }
 for(const z of [-9.26,-4.22])box(metal,15.616,15.644,z,z+2.475,.001,.004);
 // Window-side tiled return and the dark frame next to the stair glazing.
 box(sea,15.223,16.032,-1.718,-.781,.002,3.05);
 for(let i=1;i<8;i++)box(0xb8d2c9,15.219,15.223,-1.718+i*.115,-1.715+i*.115,.003,3.05);
 for(let i=1;i<26;i++)box(0xb8d2c9,15.219,15.223,-1.718,-.781,i*.118,i*.118+.003);
 for(const y of [0,2.967])box(rail,16.016,17.05,-10.474,-10.412,y,y+.083);
 box(rail,16.025,16.073,-10.473,-10.415,.08,2.97);
 // The reading room has exposed cable trays and staggered light strips.
 for(const z of [-7.98,-6.84,-4.01,-2.89]){
  box(0x769b99,16.03,28.99,z-.056,z+.056,2.944,3.045);
  box(0x96b8b6,16.05,28.99,z-.073,z+.073,2.93,2.949);
 }
 for(const x of [17.02,20.54,24.06,27.58]){
  box(0x80a39f,x,x+.039,-9.66,-1.78,2.874,2.909);
  for(const z of [-9.45,-5.49,-1.92])box(0x658682,x+.01,x+.025,z,z+.018,2.906,3.05);
 }
 for(const z of [-8.545,-7.015,-5.485,-3.955,-2.425]){
  for(let i=0;i<4;i++){
   const x=16.37+3.14*i+(i%2)*.36;
   box(0x82a4a2,x,x+2.32,z-.039,z+.039,2.814,2.882);
   lamps.push(new BoxGeometry(2.30,.016,.058).translate(x+1.16,2.806,z));
  }
 }
 // The wooden side has dark exposed beams, warm pendant discs over the
 // long table and half-lowered roller shades above the magazine ledge.
 box(0x393838,8.03,15.222,-10.441,-.78,2.932,3.015);
 box(rail,15.144,15.223,-10.441,-.78,2.909,3.025);
 for(const x of [8.79,10.57,12.34,14.13])
  box(0x292c2c,x-.06,x+.06,-10.435,-.784,2.834,2.939);
 for(const z of [-9.65,-7.23,-4.81,-2.39]){
  box(0x303333,8.04,15.218,z-.036,z+.036,2.814,2.853);
  for(const x of [9.61,14.16]){
   part(new CylinderGeometry(.054,.054,.133,10),ink,x,2.766,z);
   lamps.push(new CylinderGeometry(.042,.042,.012,10).translate(x,2.695,z));
  }
 }
 for(const z of [-7.603,-5.503,-3.403]){
  part(new CylinderGeometry(.013,.013,.254,8),ink,11.99,2.805,z);
  part(new CylinderGeometry(.294,.305,.067,24),0x323134,11.99,2.673,z);
  lamps.push(new CylinderGeometry(.278,.278,.011,24).translate(11.99,2.636,z));
 }
 for(const x of [8.35,10.638,12.926]){
  box(0xc1bdb5,x,x+2.273,-.877,-.857,1.89,2.557);
  box(0x92918c,x,x+2.273,-.885,-.85,1.874,1.893);
 }
 const lights=new Mesh(mergeGeometries(lamps),floor.getObjectByName('geometry_32_10').material.clone());
 lights.name='Onbitmaru · ceiling lights';group.add(lights);
}

// V15 00:06–13, V30 00:14–16. Replace the block stools and table bases.
function lounge(model,box,sign,part,group){
 const floor=model.getObjectByName('DMU_FLOOR_lib-4f'),p=new Vector3();
 // One bevel per edge, sharing the room's vertex-colour material.
 function pad(c,x,y,z,w,h,d,r){
  const g=new BoxGeometry(2,2,2,3,3,3),pos=g.attributes.position,norm=g.attributes.normal;
  const corner=new Vector3(),normal=new Vector3();
  for(let i=0;i<pos.count;i++){
   corner.fromBufferAttribute(pos,i);
   normal.set(Math.round(corner.x),Math.round(corner.y),Math.round(corner.z)).normalize();
   const u=Math.sign(corner.x)*(w/2-r),v=Math.sign(corner.y)*(h/2-r),s=Math.sign(corner.z)*(d/2-r);
   pos.setXYZ(i,u+r*normal.x,v+r*normal.y,s+r*normal.z);
   norm.setXYZ(i,normal.x,normal.y,normal.z);
  }
  return part(g,c,x,y,z);
 }
 const byDesk=p=>p.x>10.11&&p.x<15.63&&p.z> -16.82&&p.z< -13.46&&p.y>13.02&&p.y<14.19;
 const within=p=>p.x>18.8&&p.x<25&&p.z> -6.45&&p.z< -4.13&&p.y>13.04&&p.y<13.8;
 const windowBay=p=>p.x>8.60&&p.x<14.86&&p.z> -1.465&&p.z< -.927&&p.y>13.037&&p.y<14.60;
 clearBay(floor,['69_8'],p=>byDesk(p)||windowBay(p));
 clearBay(floor,['71_8','72_8','73_8','74_8','75_7','76_8','77_7'],windowBay);
 clearBay(floor,['84_7','90_8','109_6','275_5','276_4','277_5'],byDesk);
 clearBay(floor,['68_7','80_8','81_7','82_7','70_8'],within);
 clearBay(floor,['31_10'],p=>byDesk(p)||within(p));
 readingBenches(box,part,pad);
 // Retain the six round tabletops, lowering them to match the seat pads.
 const tops=floor.getObjectByName('geometry_79_8'),inv=tops.matrixWorld.clone().invert();
 const g=tops.geometry.clone(),positions=g.attributes.position;
 for(let i=0;i<positions.count;i++){
  p.fromBufferAttribute(positions,i).applyMatrix4(tops.matrixWorld);
  if(!within(p))continue;
  p.y-=.255;
  p.applyMatrix4(inv);
  positions.setXYZ(i,p.x,p.y,p.z);
 }
 g.computeBoundingBox();g.computeBoundingSphere();tops.geometry=g;
 const cream=0xd9c9b6,pink=0xd5a4aa,slate=0x8ca2b7,steel=0x9b9997;
 box(0x958f87,18.91,25.02,-7.747,-2.797,.002,.008);
 for(const x of [20.03,21.93,23.83])for(const z of [-6.043,-4.543]){
  for(const dx of [-.185,.185])for(const dz of [-.185,.185])
   box(steel,x+dx-.01,x+dx+.01,z+dz-.01,z+dz+.01,.013,.44);
  for(const a of [Math.PI/4,-Math.PI/4])box(steel,x-.268,x+.268,z-.01,z+.01,.012,.031).rotation.y=a;
 }
 for(const [x,colors] of [[19.13,[slate,0,pink]],[20.98,[pink,cream,slate]],
  [22.88,[cream,slate,pink]],[24.73,[slate,0,cream]]]){
  colors.forEach((c,i)=>{
   if(!c)return;
   const z=-6.043+i*.75;
   box(c,x-.221,x+.221,z-.22,z+.22,.354,.438);
   box(c,x-.208,x+.208,z-.207,z+.207,.438,.447);
   for(const s of [-.18,.18]){
    box(steel,x+s-.009,x+s+.009,z-.189,z+.189,.014,.031);
    box(steel,x-.171,x+.171,z+s-.009,z+s+.009,.014,.031);
    for(const t of [-.18,.18])box(steel,x+s-.009,x+s+.009,z+t-.009,z+t+.009,.029,.354);
   }
  });
 }
 for(const z of [-8.143,-2.543]){
  sign(18.826,1.437,z,-half,.128,.095,z< -5?'01':'02',ink);
  const seat=z< -5?z+.64:z-.64;
  for(const x of [18.882,24.976])box(0xaaa7a7,x-.05,x+.05,seat-.421,seat+.421,.348,.772);
  box(pink,20.14,20.706,seat-.211,seat+.211,.48,.57).rotation.y=.18;
 }
 // Recessed data plates and the continuous roller shade over the window bar.
 for(let i=0;i<4;i++){
  const x=18.692+i*2.298;
  box(0xbab9ae,x,x+2.291,-.882,-.854,1.51,2.555);
  box(0x9b998f,x,x+2.291,-.89,-.848,1.495,1.517);
 }
 box(ivory,17.24,17.828,-4.429,-3.947,.981,.985);
 box(0x6d8886,17.26,17.803,-4.342,-4.334,.985,.987);
 box(ivory,17.433,17.61,-5.605,-5.323,.981,.99);
 box(0x424448,17.482,17.561,-5.567,-5.365,.99,.994);
 for(const z of [-10.298,-1.042]){
  box(0xe3ded2,18.83,25.028,z-.032,z+.032,.746,.943);
  for(let i=0;i<6;i++){
   const x=19.321+i*1.04,d=z< -5?1:-1;
   box(ivory,x-.083,x+.083,z-.041,z+.041,.782,.874);
   for(const off of [-.038,.038])box(0x474747,x+off-.018,x+off+.018,
    z+d*.043-.004,z+d*.043+.004,.812,.844);
  }
 }
 cafe(floor,group,box,part,pad,sign);
}

// V15 00:24–34. From the library gates the short end of the case is
// visible first. The three rows of jackets face the side aisle.
function cafe(floor,group,box,part,pad,sign){
 // Two separate bookshelf exports occupied the wall niches. Keep the
 // tall display, the cafe script and the books outside the recesses.
 clearBay(floor,['71_8','72_8','73_8','74_8','75_7','76_8','77_7','79_8'],p=>p.z< -20.46);
 clearBay(floor,['31_10','70_8','82_7','83_7','90_8','93_8','94_8','95_8','96_7','97_8'],
  p=>p.x>22.58&&p.x<35.45&&p.z> -27.35&&p.z< -21.66&&p.y<14.32);
 clearBay(floor,['20_11','170_7'],p=>p.x>28.8&&p.x<32.42&&p.z> -22.27&&p.z< -21.68);
 const books=['152_7','153_7','154_7','155_7','156_7','157_6','158_7','159_7',
  '160_7','161_7','162_7','164_6','165_6','166_6','167_7'];
 clearBay(floor,books,p=>p.x>28.8&&p.x<32.42&&p.z> -22.27&&p.z< -21.68);
 box(0x43484a,22.35,36.31,-27.71,-27.652,1.222,1.272);
 const tile=(x,X,z,Z)=>new PlaneGeometry(X-x,Z-z).rotateX(-half).translate((x+X)/2,.004,(z+Z)/2);
 const marble=new Mesh(mergeGeometries([tile(22.06,36.8,-27.71,-21.45),tile(24.9,36.8,-21.45,-19.16)]),
  new MeshStandardMaterial({name:'Plan marble',color:0xece6dd,roughness:.26}));
 marble.name='Library · cafe porcelain';group.add(marble);

 const cream=0xeee9df,soft=0x28262a,bordeaux=0x913242;
 for(const [x,z,Z] of [[22.27,-25.2,-23.2],[36.44,-24.52,-22.16]]){
  box(0xdad6d0,x-.233,x+.233,z,Z,.183,.386);
  pad(0x85776e,x,.434,(z+Z)/2,.472,.092,Z-z,.035);
 }
 const colors=[0xa84943,0xe3d8c8,0x99956b,0x244971,0xeddfcb,0x74586d,0xd2d3cb];
 // Stacks wrap the settee. Each cover leans against the sloping back.
 function shelf(start,back,count,across){
  const width=.5*count;
  const panel=(c,u,U,v,V,y,Y)=>across?
   box(c,start+u,start+U,back-V,back-v,y,Y):box(c,back+v,back+V,start+u,start+U,y,Y);
  panel(0xd6cfc1,0,width,.002,.031,.02,1.173);
  for(let j=0;j<=3;j++){
   const y=.022+j*.369;
   panel(cream,0,width,0,.409,y,y+.033);
  }
  for(let i=0;i<=count;i++){
   const u=i*.5;
   panel(cream,u-.014,u+.014,0,.412,.015,1.217);
   if(i===count)break;
   for(let j=0;j<3;j++){
    const y=.055+j*.369,k=i+count*j;
    const lean=o=>{if(across)o.rotation.x=.37;else o.rotation.z=.37;};
    lean(panel(0xd4cdbf,u+.015,u+.485,.185,.211,y-.007,y+.37));
    if(k===3||k===12)continue;
    const mid=u+.24+.042*Math.sin(k*4),h=.242+.017*(k%4);
    lean(panel(colors[k%7],mid-.097,mid+.097,.219,.249,y,y+h));
    const top=y+h/2;
    const print=k%3===0?cream:ink;
    lean(panel(print,mid-.054,mid+.054,.248,.252,top-.012,top+.008));
    lean(panel(print,mid-.042,mid+.042,.239,.243,top+.019,top+.024));
    lean(panel(k%2?0xc59346:0x875140,mid-.041,mid+.041,.261,.265,top-.046,top-.03));
    lean(panel(cream,mid-.084,mid-.038,.289,.293,top-.118,top-.09));
   }
  }
 }
 shelf(-24.485,31.19,6,false);
 shelf(28.26,-24.485,6,true);
 sign(31.44,1.097,-21.467,0,.162,.12,'01',0x701f26);
 function sofa(x,z,n,w,turn=false){
  const cushion=(c,u,v,h,a,b,t,r)=>turn?pad(c,x-v,h,z+u,b,t,a,r):pad(c,x+u,h,z+v,a,t,b,r);
  for(const u of [.055,w-.055])for(const v of [.08,.793]){
   const X=turn?x-v:x+u,Z=turn?z+u:z+v;
   box(metal,X-.017,X+.017,Z-.017,Z+.017,.006,.131);
  }
  cushion(0x222025,w/2,.431,.219,w,.86,.212,.025);
  cushion(soft,w/2,.113,.66,w,.199,.726,.04);
  for(let i=0;i<n;i++)cushion(i%2?soft:0x2e2b30,(i+.5)*w/n,.535,.387,w/n-.008,.686,.145,.046);
 }
 sofa(28.4,-24.468,2,1.91);
 sofa(31.17,-24.468,3,2.946,true);
 sofa(25.04,-27.321,3,2.49);
 sofa(27.853,-27.321,3,2.539);
 sofa(31.56,-27.321,4,3.56);
 for(const [x,z,c,a] of [[25.45,-26.942,bordeaux,-.24],[27.05,-26.87,0xc5baa5,.28],
  [29.96,-26.946,0x928175,-.25],[32.02,-26.852,bordeaux,.33],[34.61,-26.89,0xaba39b,-.35],
  [28.78,-24.036,0xb59e86,-.5]]){
  pad(c,x,.707,z,.556,.453,.204,.085).rotation.set(-.37,.14,a);
 }
 pad(0xa99b87,30.08,.564,-24.028,.635,.188,.425,.09).rotation.y=.24;
 pad(0xac9d94,30.79,.704,-22.03,.203,.469,.541,.087).rotation.set(.27,.14,-.44);
 for(const [x,z] of [[24.796,-26.84],[30.365,-26.211],[31.75,-26.166],[28.4,-23.229],[35.335,-26.717]]){
  part(new CylinderGeometry(.229,.22,.398,16),x===28.4?soft:bordeaux,x,.206,z);
  part(new CylinderGeometry(.217,.229,.034,16),x===28.4?soft:bordeaux,x,.421,z);
 }
 for(const [x,z] of [[26.33,-25.94],[29.05,-25.94],[33.19,-25.94],[29.35,-23.194],
  [23.352,-24.18],[35.369,-23.392]]){
  part(new CylinderGeometry(.389,.382,.035,18),cream,x,.515,z);
  for(let j=0;j<3;j++){
   const a=j*Math.PI*2/3;
   part(new CylinderGeometry(.012,.015,.51,6,1,true),x===23.352||x===35.369?metal:cream,
    x+.235*Math.sin(a),.253,z+.235*Math.cos(a)).rotation.set(-.193*Math.cos(a),0,.193*Math.sin(a));
  }
 }
 // Bucket chairs at each wall niche, and a low grey chair in the corner.
 for(const [x,z,c,dir] of [[23.24,-23.22,red,-1],[23.24,-25.192,0xe9d99d,1],
  [35.372,-22.461,red,-1],[35.372,-24.348,0xe9d99d,1],[29.279,-22.344,0x848184,-1]]){
  const grey=x===29.279;
  pad(c,x,.427,z,.625,.127,.545,.058);
  // Fold the outer shell back over its rounded rim to form the lining.
  const shell=new CylinderGeometry(1,1,1,14,3,true,-1.38,2.76);
  const rim=shell.attributes.position;
  for(let i=0;i<rim.count;i++){
   const u=rim.getX(i),v=rim.getZ(i),inner=rim.getY(i)>0,top=Math.abs(rim.getY(i))<.4;
   const r=(top?(grey?.367:.414):.286)-(inner?.031:0);
   rim.setXYZ(i,r*u,top?(grey?.797:.976)-(grey?.135:.327)*u*u:.424,r*v*.91);
  }
  shell.computeVertexNormals();
  part(shell,c,x,0,z-dir*.018).rotation.y=dir<0?0:Math.PI;
  if(grey){
   for(const u of [-.19,.19])for(const v of [-.18,.18])
    part(new CylinderGeometry(.011,.009,.383,6,1,true),metal,x+u,.19,z+v).rotation.set(-v,0,u);
  }else{
   part(new CylinderGeometry(.024,.026,.359,8),metal,x,.19,z);
   for(const a of [-.78,.78])box(0x676767,x-.303,x+.303,z-.022,z+.022,.011,.038).rotation.y=a;
  }
 }
 for(const [x,z] of [[27.699,-26.88],[35.409,-26.966]]){
  part(new CylinderGeometry(.157,.156,.522,14),ink,x,.267,z);
  part(new CylinderGeometry(.011,.011,.286,6),metal,x,.666,z);
  part(new CylinderGeometry(.102,.188,.21,14),0xffefd7,x,.846,z);
 }
}

function readingRoom(model){
 const {box,sign,tileGrid,part,finish,group}=details(model,'lib-4f',[0,13.03754,0]);
 studyWindows(model,'lib-4f','34_9',['12_11','14_11','16_9','18_11'],'x',32.93);
 libraryPrints(box,sign);
 stairLanding(model.getObjectByName('DMU_FLOOR_lib-4f'),group,box,sign);
 onbitEntry(model.getObjectByName('DMU_FLOOR_lib-4f'),group,box,part,tileGrid,sign);
 searchCounter(box,sign,tileGrid,28.855,-6.493);
 lounge(model,box,sign,part,group);
 // V15 00:16–23. Preserve the original STUDY ROOM 1–4 lettering.
 // Room 4 has the red outline graphic; the others have whiteboards.
 for(const z of [-12.943,-9.923,-6.893,-3.883]){
  box(ink,33.562,35.82,z+.007,z+.034,.869,1.985);
  box(0xe7e6db,33.584,35.798,z+.034,z+.042,.891,1.963);
  box(metal,33.564,35.82,z+.036,z+.103,.855,.89);
  for(const x of [33.642,33.824,33.983])box(x<33.8?blue:red,x,x+.122,z+.054,z+.074,.89,.908);
 }
 // V29 00:03 / V15 00:16. Room 4 has the graphic on the right,
 // a whiteboard on the left and a charcoal shade behind the screen.
 sign(35.27,1.953,-7.019,Math.PI,1.47,.785,'BLAH',0xe7ba40);
 sign(34.155,1.891,-7.019,Math.PI,.738,.339,'BLAH',ink);
 sign(34.57,1.41,-7.019,Math.PI,.89,.444,'BLA',ink);
 box(0x56595c,32.996,36.715,-.843,-.786,.447,3.047);
 for(const y of [1.05,2.402])box(red,33.83,35.05,-.856,-.843,y,y+.039);
 for(const x of [33.83,35.014])box(red,x,x+.036,-.856,-.843,1.05,2.441);
 sign(34.45,1.751,-.861,Math.PI,1.137,1.266,'THINK\nOUT OF THE\nBOX',ivory);
 for(const x of [30.205,31.686]){
  box(0x75777a,x,x+1.471,-.82,-.788,1.298,2.551);
  box(ink,x,x+1.471,-.826,-.786,1.28,1.304);
 }
 for(const z of [-11.493,-8.473,-5.443,-2.343]){
  box(0xb87f58,33.003,36.687,z-1.372,z+1.372,3.012,3.048);
  box(0x626366,36.661,36.681,z-1.377,z+1.377,1.332,2.96);
  box(0x444749,36.654,36.682,z-1.377,z+1.377,1.31,1.335);
  box(0x4c4d4d,34.57,35.041,z-.045,z+.045,.746,.753);
  for(const x of [34.36,35.228]){
   box(ink,x-.009,x+.009,z-.009,z+.009,2.456,3.015);
   box(ink,x-.092,x+.092,z-.092,z+.092,2.32,2.472);
   box(0xffefd2,x-.081,x+.081,z-.081,z+.081,2.302,2.32);
  }
 }
 tileGrid(30.03,36.82,-13,-.85,.002,.6,.6,0xbdbbb5);
 tileGrid(15.48,22.02,-27.72,-18.24,.002,.6,.6,0xc1beb8);
 tileGrid(22.07,36.79,-27.72,-21.45,.007,.6,.6,0xb7b1ab);
 tileGrid(25.07,36.79,-21.45,-18.24,.007,.6,.6,0xb7b1ab);
 tileGrid(16.03,36.79,-18.24,-15.95,.002,.6,.6,0xb9b8b4);
 tileGrid(27.03,36.79,-15.95,-13,.002,.6,.6,0xb9b8b4);
 tileGrid(25.43,30.03,-10.44,-.85,.002,.6,.6,0xbdbbb5);
 for(const [x,Z] of [[21.863,-18.24],[15.494,-20.445]]){
  for(let z=-27.74;z<Z;z+=.9)box(0xc5c3ba,x,x+.002,z,z+.005,.119,3.05);
  for(let y=.45;y<3;y+=.45)box(0xc5c3ba,x,x+.002,-27.74,Z,y,y+.005);
 }
 // V15 00:01–03 / V30 00:01–04. Numbered bays under a two-row jacket display.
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
  const z=-8.715+i*2.3,center=z+.872;
  sign(10.044,1.352,z+.107,half,.102,.109,'0'+(i+1),ink,ivory);
  box(0xe7c45e,8.093,8.113,z+.03,z+1.71,.768,1.478);
  // Bay 01 has a full-depth desk. The two other bays only have a ledge.
  if(i){
   box(0xd6ac73,8.525,9.67,center-.34,center+.34,.72,.765);
   box(0xc59358,9.618,9.67,center-.34,center+.34,.018,.72);
   box(0x5a493c,9.604,9.653,center-.329,center+.329,.003,.018);
  }
  box(0xbca07d,8.984,9.562,center-.268,center+.268,.7655,.769);
  box(0x342e2b,8.115,8.16,center-.277,center+.277,1.353,1.384);
  box(0xcfac74,8.115,8.196,center-.245,center+.245,1.34,1.39);
  box(0xf3dfb6,8.124,8.186,center-.236,center+.236,1.331,1.34);
  for(const v of [center-.05,center+.05]){
   box(ivory,8.113,8.126,v-.039,v+.039,.789,.896);
   for(const y of [.814,.863])box(0x777068,8.126,8.129,v-.015,v+.015,y,y+.014);
  }
  if(!i)continue;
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
