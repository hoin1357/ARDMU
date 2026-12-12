import {glaze} from './glass-v59.mjs';
import {room,h6,h8} from './survey-fit-v49.mjs';
import {details} from './detail-kit-v58.mjs';

function studyTable(box,x,z,seat=0x456c83){
 box(0xc9aa81,x,x+1.7,z,z+.7,.73,.78);
 for(const u of [x+.08,x+1.56])for(const v of [z+.07,z+.58])box(0x444b4d,u,u+.045,v,v+.045,.02,.73);
 for(const u of [x+.23,x+1.04]){
  box(seat,u,u+.42,z-.38,z+.07,.42,.48);
  box(seat,u,u+.42,z-.39,z-.34,.48,.88);
  for(const p of [u+.02,u+.37])for(const v of [z-.36,z])box(0x41484c,p,p+.035,v,v+.035,.02,.42);
 }
}

function hall6Windows(model){
 const {cut}=room(model,'6h-1f',h6),{box,finish}=details(model,'6h-1f',h6);
 // P52 / V07. The west lightwell is recessed 1.66 m from the facade.
 // Both the interior wall and the daytime exterior have backing faces.
 const west=[-68.82,-67.01,.87,2.55,-8.86,-7.25];
 const lounge=[-10.39,-.41,.88,2.54,8.94,10.12];
 for(const name of ['geometry_84_4','H6 exterior geometry_84_4','exterior_156_180_168@1',
                    'v41 indoor visibility · exterior_108_132_144@1 · 6h-1f']){
  const o=model.getObjectByName(name);if(o)cut(o,west);
 }
 cut(model.getObjectByName('exterior_108_132_144@1'),west,lounge);
 // The original photographed door header extends over the new transom.
 cut(model.getObjectByName('exterior_48_48_36@1'),[-77.05,-72.53,1.72,3.49,8.77,8.92]);
 for(const name of ['exterior_192_192_192@1','exterior_204_192_180@1'])cut(model.getObjectByName(name),lounge);
 // Revise only the half-raised sections, retaining the original oak blinds.
 for(const name of ['geometry_198_4','geometry_199_4'])cut(name,[-9.95,-4.53,.93,1.43,8.71,8.84]);
 for(const [x,X,y,Y,z,Z] of [west,lounge]){
  for(const u of [x,X])box(0xc7c6bf,u-.021,u+.021,z,Z,y,Y);
  for(const v of [y,Y])box(0xc7c6bf,x,X,z,Z,v-.02,v+.02);
 }
 // Through the corridor sidelight. Table and chair proportions follow
 // the adjoining reading room in V07. The rear rows are estimates.
 for(const x of [-48.5,-46.35])for(const z of [3.65,5.56])studyTable(box,x,z);
 finish();
}

function hall8Shops(model){
 const shop=room(model,'inside8f1',h8),{box,sign,tileGrid,finish}=details(model,'inside8f1',h8);
 // V12 00:07–00:23. Both flanks of the upper lift vestibule face
 // outdoors. Clear the duplicate exterior strips only at sill height.
 for(const name of ['v41 indoor visibility · exterior_120_132_132@1 · inside8f4','exterior_108_132_144@1']){
  const side=model.getObjectByName(name);
  if(side)shop.cut(side,[13.74,19.71,13.38,15.93,-.72,-.23],[13.74,19.71,13.38,15.93,2.66,3.13]);
 }
 shop.cut('geometry_325_2',[.015,8.048,.05,2.49,-41.76,-41.56]);
 // R26–27: keep the portico's existing mullions, transoms and piers.
 // The original tinted panels share a campus-wide exterior material.
 const bays=[[-16.71,-11.68],[-11.30,-5.42],[-4.90,-1.79]];
 const cuts=bays.map(([x,X])=>[x,X,.12,3.29,-.04,1.50]);
 for(const name of ['exterior_84_108_108@1','exterior_168_168_156@1'])
  shop.cut(model.getObjectByName(name),...cuts);
 shop.cut(model.getObjectByName('H8_1F_preserved_exterior_infill'),[-16.73,-1.82,.012,2.88,-4.5,1.5]);
 shop.cut('geometry_219_5',[-7.04,-4.22,.48,2.42,-.04,.28],[8.78,9.1,.002,3.1,-8.72,-5.46]);
 // V12 01:31–01:33, behind the KB kiosk return. The obsolete wall
 // clipped the right-hand leaf. Finish the vestibule at the next pier.
 box(0x969792,8.06,11,-8.76,-5.46,-.05,.009);
 tileGrid(8.06,11,-8.72,-5.46,.011,.6,.6,0x646865);
 box(0x8f928e,8.06,11,-8.76,-5.46,3.054,3.126);
 box(0x7f827f,8.89,11,-8.82,-8.72,.008,3.065);
 box(0x535951,10.93,11,-8.76,-5.46,.008,3.065);
 for(const z of [-8.68,-8.13,-7.09,-6.05,-5.5])box(0x9da5a3,10.88,10.935,z-.022,z+.022,.01,2.46);
 box(0x9da5a3,10.88,10.935,-8.7,-5.48,2.41,2.46);
 box(0xeaece2,9.42,9.57,-7.17,-7.02,3.038,3.06);
 for(const [x,X] of bays)
  glaze(shop.box('geometry_304_2',x,X,1.345,1.36,.12,3.29),.21,0x78959a);
 // The street plan stops at the windows and the indoor plan at the
 // counter wall. Close that gap before revealing the display bays.
 box(0xc7bdab,-16.76,-1.79,-.01,1.37,-.03,.013);
 box(0xded9cd,-16.76,-1.79,-.01,1.37,2.87,2.94);
 box(0xc7bdab,-16.76,-10.42,-4.55,.01,-.03,.013);
 box(0xded9cd,-16.76,-10.42,-4.55,.01,2.87,2.94);
 box(0xdad6c7,-16.76,-10.42,-4.58,-4.46,.01,2.87);
 box(0xdad6c7,-16.82,-16.71,-4.58,1.37,.01,2.87);
 box(0xdad6c7,-1.86,-1.79,.12,1.37,.01,2.87);
 box(0x465356,-16.72,-1.79,1.31,1.375,2.86,3.32);
 sign(-10.895,3.914,2.7,0,.613,.37,'SUB',0xffc72c);
 sign(-10.307,3.914,2.7,0,.651,.37,'WAY',0xffffff);
 sign(-3.972,3.914,2.7,0,.855,.436,'CU',0xffffff);
 sign(-4.597,3.914,2.7,0,.574,.186,'Nice to',0xc6ec32);
 // The windows look into the seating area on the left and the rear of
 // the convenience store on the right. The obscured fitout is estimated.
 for(const x of [-15.96,-13.48,-9.77]){
  studyTable(box,x,-.43,0x53634e);
  studyTable(box,x,-2.58,0x53634e);
  box(0xfff9e4,x+.12,x+1.58,-1.68,-1.35,2.845,2.87);
 }
 box(0x746658,-16.66,-10.51,-4.465,-4.4,.015,1.09);
 for(let x=-16.61;x<-10.56;x+=.29)box(0xaa8a64,x,x+.24,-4.4,-4.375,.09,1.022);
 box(0xddddcf,-4.14,-1.92,.27,.58,.03,1.75);
 const goods=[0xc17540,0x78648a,0xf5d974,0x478473,0x9f4951,0xf0e8cd];
 for(let row=0;row<4;row++){
  const y=.24+row*.36;
  box(0xc5c8bd,-4.14,-1.92,.55,.81,y,y+.03);
  for(let i=0;i<11;i++){
   const x=-4.095+i*.195;
   box(goods[(row*3+Math.floor(i/2))%goods.length],x,x+.16,.6,.78,y+.03,y+.24+i%2*.04);
   box(0xeae2c8,x,x+.16,.78,.786,y+.12,y+.16);
  }
 }
 // P80: menu lightboxes and ingredient trays behind the stickers.
 for(const [i,title] of ['SANDWICH','SALAD','SIDES','DRINKS'].entries()){
  const z=-.795-.67*i;
  sign(-7.017,2.31,z,Math.PI/2,.61,.1,title,0xffcf48,0x124e39);
  box(0xe9dec5,-7.025,-7.018,z-.305,z+.305,1.99,2.25);
  for(let j=0;j<4;j++)box(0x6a6453,-7.018,-7.012,z-.22,z+.22-.02*j,2.03+j*.054,2.044+j*.054);
 }
 for(const [i,color] of [0x889555,0xab4a3a,0xe9d690,0x6a914a,0xd89b64,0x6f9341].entries()){
  const z=-.44-i*.32;
  box(0xb9bdba,-7.05,-6.66,z-.16,z+.14,.89,.95);
  box(color,-7,-6.7,z-.13,z+.11,.95,.975);
 }
 box(0x333436,-6.98,-6.66,-3.08,-2.67,.89,1.02);
 box(0x222326,-6.81,-6.76,-3.06,-2.69,1.02,1.29);
 // V09/V12 only show the corridor side. The labelled room bays had no
 // floor or partitions behind their glass. Keep the door recesses clear.
 box(0xc8c6be,6.6,10.73,-22.35,-9.93,-.08,.012);
 box(0xe4e4dd,6.6,10.73,-22.35,-9.93,2.679,2.75);
 box(0xd8d6d1,10.65,10.73,-22.35,-9.93,.012,2.68);
 for(const z of [-22.32,-19.83,-16.52,-13.08,-9.96]){
  box(0xd8d6d1,6.6,10.65,z-.045,z+.045,.012,2.68);
  box(0x777b76,6.6,10.65,z-.054,z+.054,.012,.11);
 }
 for(const z of [-18.18,-14.8,-11.54]){
  studyTable(box,7.91,z-.22,0x555c60);
  box(0x626965,10.60,10.65,z-1.01,z+1.01,.93,2.1);
  box(0xeeefeb,10.589,10.60,z-.98,z+.98,.963,2.067);
  box(0x838783,10.5,10.6,z-.86,z+.86,.926,.96);
  box(0xfffdf1,7.9,9.6,z-.23,z+.23,2.652,2.68);
 }
 finish();
}

// P65–66. The stair entrances use a separate origin, with an inner
// screen at the end of each landing. Preserve both outer door poses.
function stairLobbies(model){
 const origin=[-99.85,0,-31.1,13];
 for(const [id,y,back,rear] of [
  ['inside8f2',3.4,'geometry_14_7','geometry_25_7'],
  ['inside8f3',7.88,'geometry_8_8','geometry_18_8']
 ]){
  const porch=room(model,id,origin),{box,sign,tileGrid,finish}=details(model,id,origin);
  porch.cut(back,[-1.407,1.407,y+.022,y+2.32,-3.53,-3.38]);
  porch.cut(rear,[-1.407,1.407,y+.001,y+2.6,-4.66,-4.43]);
  if(id==='inside8f3'){
   glaze(porch.box('geometry_23_7',-1.41,1.41,-3.39,-3.37,y+.022,y+2.32),.15);
   for(const x of [-.87,0,.87])box(0x596363,x-.022,x+.022,-3.41,-3.35,y,y+2.33);
   box(0x596363,-1.42,1.42,-3.41,-3.35,y+2.28,y+2.34);
  }
  for(const x of [-.079,.079])box(0x9aa4a4,x-.018,x+.018,-3.35,-3.298,y+.75,y+1.61);
  // Beyond the second screen only the first section of hall is visible
  // in the photos. Keep the original landing limit for the walk model.
  box(0x87877e,-2.4,1.48,-5.94,-3.4,y-.08,y+.003);
  tileGrid(-1.41,1.41,-5.74,-3.4,y+.006,.59,.59,0x6b6a63);
  box(0x9c9d93,-2.4,1.48,-5.94,-3.4,y+2.6,y+2.66);
  box(0x94938b,1.404,1.49,-5.94,-3.4,y,y+2.64);
  box(0x94938b,-1.49,-1.404,-4.62,-3.4,y,y+2.64);
  box(0x545958,-2.4,-2.32,-5.94,-4.6,y,y+2.6);
  box(0x767872,-2.4,1.48,-6,-5.94,y,y+2.65);
  box(0x444d4d,-2.4,1.48,-5.94,-5.89,y,y+.1);
  for(const x of [-1.31,-.33,.65])box(0x686962,x,x+.009,-5.94,-5.931,y+.1,y+2.6);
  for(const z of [-3.84,-4.81,-5.67])box(0xfffff7,.18,.34,z-.072,z+.072,y+2.575,y+2.6);
  box(0x336445,.02,.56,-5.94,-5.91,y+2.056,y+2.262);
  sign(.29,y+2.16,-5.901,0,.48,.153,'← EXIT',0xffffff);
  finish();
 }
}

export function glassWest(model){
 // The floor exports and the separate rear elevation use the same pane
 // material. The latter is swapped into view when approaching from outside.
 model.getObjectByName('DMU_FLOOR_6h-1f').traverse(o=>{
  if(!o.isMesh)return;
  const m=o.material;
  if(['Plan glass','Plan hqStairWindow','Plan 8799a2','Plan 819093'].includes(m.name)||
      m.transparent&&[0xb8c7c8,0x8eb0b9,0x54676a].includes(m.color.getHex()))
   glaze(o,.12);
  else if(m.name==='prop_colaglass'||m.name.endsWith(' glassCase'))glaze(o,.48,m.color.getHex());
 });
 // Subway, CU, auditorium screens, corridor partitions and stair landings.
 for(const f of [1,2,3,4]){
  model.getObjectByName('DMU_FLOOR_inside8f'+f)?.traverse(o=>{
   if(!o.isMesh)return;
   const name=o.material.name;
   if(name==='glass'||name==='clear upper pane'||name==='pane')glaze(o,.13);
   else if(name==='tint')glaze(o,.18,0x719298);
   else if(name==='waiting_frost'||name==='frosted')glaze(o,.26,0xc9dad7);
  });
 }
 model.traverse(o=>{
  if(!o.isMesh)return;
  if(/^Door_v35_h8_/.test(o.name)&&o.material.name.endsWith('glass'))glaze(o,.13);
  if((o.name.includes('Door_v35_h6_court_')&&o.material.color.getHex()===0x738a8d)||
     (o.name.startsWith('Door_v35_h6_west_inner_')&&o.material.name==='Plan glass')||
     /^H6_rear_(fixed_(left|right)|transom)$/.test(o.name))glaze(o,.12);
 });
 hall6Windows(model);
 hall8Shops(model);
 stairLobbies(model);
}
