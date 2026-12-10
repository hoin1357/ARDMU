import {h4DenseBCoreFloor,h4DenseBPlate} from './review_h4_dense_b.js';
// The elevator-corridor film crosses the lobby at 00:34–00:46. On the club
// floor, 00:03–00:06 records the stair portal and 00:16–00:20 the mural.
export function hall4FilmFloor(id, zone) {
  if(h4DenseBCoreFloor(id,zone))return h4DenseBPlate;
  if (id === '4h-6f' && zone.name.includes('옥상 목재 데크 브리지')) return 'clubRoofBoards';
  if (id === '4h-6f' && /동아리 복도|중앙 계단실|중앙 계단 상부/.test(zone.name)) return 'hall4ClubFloor';
  if (id === '4h-1f' && /^(북측 복도|남측 복도|중앙 로비|동측 정문 출입부|중앙 계단·)/.test(zone.name)) return 'hall4LobbyGranite';
}

export function hall4FilmCeiling(id, zone) {
  if (id === '4h-1f' && /^(북측 복도|남측 복도|중앙 로비|동측 정문 출입부)/.test(zone.name)) return 'hall4OpenSoffit';
  if (id === '4h-6f' && /동아리 복도/.test(zone.name)) return 'hall4ClubCeiling';
}

export function omitFilmHall4(drawing, item) {
  if(drawing.id==='4h-1f')return item.name==='단차형 목재 플린스 벤치' ||
    item.name==='통합 사각 화분 + 야자수 식물';
  return drawing.id === '4h-6f' && item.name.includes('DO GOOD THINGS.');
}

// Keep the filmed enclosure continuous up the pitch; its top is not a
// staircase. The solid occupies the same edge as the original cheek wall.
export function addHall4OrangeCheek(b, f, t, inset, end, start, height) {
  const half=.044, cover=.72, orange='#b8653e';
  const profile=[[0,start+cover],[inset,start+cover],[end,height+cover],[f.length,height+cover]];
  const point=(s,offset,z)=>[...f.point(s,t+offset),z];
  for(let i=1;i<profile.length;i++){
    const [[s0,z0],[s1,z1]]=profile.slice(i-1,i+1);
    const corners=[point(s0,-half,start),point(s1,-half,start),point(s1,-half,z1),point(s0,-half,z0)];
    const back=[point(s0,half,start),point(s1,half,start),point(s1,half,z1),point(s0,half,z0)];
    // The westward flight reverses the local along coordinate.
    b.face(orange,[...corners].reverse()); b.face(orange,back);
    b.face(orange,[corners[3],back[3],back[2],corners[2]]);
    if(i===1)b.face(orange,[corners[0],back[0],back[3],corners[3]]);
    if(i===profile.length-1)b.face(orange,[corners[1],corners[2],back[2],back[1]]);
    const [x,y]=f.point((s0+s1)/2,t);
    b.centerBlock(x,y,s1-s0,2*half,Math.max(z0,z1)-start,start);
  }
}

function lobby(b,drawing) {
  // Photo 82 shows the lower cross-seat at the camera end and the higher
  // arm extending towards the entrance. The pots sit where the two meet.
  // Each plinth has its own footprint, leaving both side aisles walkable.
  const seats=[
    [18.04,27.24,.9,1.70,.38],
    [19.28,27.13,2.02,.76,.49],
  ];
  for(const [x,y,width,depth,top] of seats){
    b.box('#555552',x,y,.012,width-.12,depth-.13,top-.095);
    b.box('wood',x,y,top-.083,width,depth,.083);
    b.centerBlock(x,y,width,depth,top);
  }
  b.centerBlock(18.32,27.17,.64,.64,.97);
  // Photo 86 and the turn at 00:38.5 show a free-standing two-panel sign,
  // set across the divider. Only the upper panel is lettered.
  const x=8.90, y=28.46, w=1.30, orange='#b86239';
  b.box(orange,x,y,.16,.095,w,.49);
  b.box(orange,x,y,.675,.095,w,.425);
  for(const off of [-.58,.58]) b.box('#76452e',x-.014,y+off,-.012,.043,.042,.727);
  b.centerBlock(x,y,.095,w,1.1,0,0);
  const face=x+.053, ink='#f1dbba';
  b.sign('장애인 화장실은',face,y-.12,.91,.60,.071,0,null,ink);
  b.sign('2층에 있습니다.',face,y-.12,.831,.60,.071,0,null,ink);
  b.sign('우측 30m 승강기 이용바랍니다.',face,y-.12,.757,.75,.049,0,null,ink);
  b.box(ink,face+.003,y+.298,.881,.006,.163,.020);
  const right=y+.47, middle=.891;
  for(const direction of [-1,1]){
    const vertices=[[right-.106,middle+direction*.083],[right-.088,middle+direction*.093],
      [right+.004,middle],[right-.026,middle]];
    b.face(ink,(direction===1?vertices.reverse():vertices).map(([v,h])=>[face+.008,v,h]));
  }
  // Polished neutral stone panels behind the north lobby notice boards.
  const wall=drawing.walls.find(w=>w.kind==='int' && w.y1===31.49 && w.y2===31.49 && Math.abs(w.x1-12.25)<.02);
  if(wall){
    const bays=5, pitch=(wall.x2-wall.x1)/bays;
    for(let i=0;i<bays;i++) b.box('hall4LobbyMarble',wall.x1+(i+.5)*pitch,wall.y1-.064,.115,
      pitch-.008,.010,b.ceilingHeight-.126);
  }
}

// Clip the ends of a diagonal band to the edges of its wall panel.
function clipY(points,edge,side){
  const out=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],c=points[(i+1)%points.length];
    const da=(a[0]-edge)*side,dc=(c[0]-edge)*side;
    if(da>=0)out.push(a);
    if(da*dc<0)out.push([edge,a[1]+da*(c[1]-a[1])/(da-dc)]);
  }
  return out;
}

function stripedHeader(b,x,y0,y1,z,h,period,width,rise,paint,base) {
  b.box(base,x-.014,(y0+y1)/2,z,.028,y1-y0,h);
  for(let y=y0-rise-period;y<y1+period;y+=period){
    const poly=clipY(clipY([[y,z],[y+width,z],[y+width+rise,z+h],[y+rise,z+h]],y0,1),y1,-1);
    if(poly.length>=3)b.face(paint,poly.map(([v,u])=>[x+.002,v,u]));
  }
}

function exitLight(b,x,y,z,front) {
  // Flat running-person pictogram on the green emergency fitting. The stair
  // frame is seen head-on at 00:04.75; the second fitting faces the corridor.
  const nx=Math.cos(front),ny=Math.sin(front);
  const box=(mat,q,h,w,d,t)=>b.box(mat,x-ny*q,y+nx*q,h,w,d,t,front*180/Math.PI+90);
  box('#889991',0,z-.012,.28,.061,.245);
  const p=(s,u)=>[x+nx*.033-ny*s,y+ny*.033+nx*s,z+u];
  b.face('#63bca0',[p(-.123,0),p(.123,0),p(.123,.213),p(-.123,.213)]);
  const stripe=(s1,h1,s2,h2,r=.010)=>b.beam('#eef9e4',p(s1,h1),p(s2,h2),r,6);
  stripe(-.017,.153,.003,.105,.016);stripe(.005,.105,-.026,.066);stripe(-.026,.066,-.070,.044);
  stripe(.004,.106,.044,.086);stripe(.044,.086,.035,.040);
  stripe(-.012,.140,-.042,.127);stripe(-.042,.127,-.061,.145);
  stripe(-.004,.145,.036,.152);stripe(.036,.152,.055,.132);
  stripe(-.018,.174,-.019,.176,.014);
}

import {addH4DenseARoofLeaf,addH4DenseAFixed} from './photo_h4_dense_a.js';

export function addHall4RoofLeafGraphic(b,d,end) {
  // At 00:19.875 "ma" turns away with the open west leaf. The east leaf
  // carries "ke" and the small "others", followed by "it" on the fixed wall.
  const x=d.x+end*d.w/4, y=d.y-.034, ink='#d8d5ca';
  b.sign(end<0?'ma':'ke',x,y,1.29,d.w*.415,.43,-90,null,ink);
  if(end>0)b.sign('others',x,y,1.73,.35,.083,-90,null,ink);
  addH4DenseARoofLeaf(b,d,end);
}

function rooftopLettering(b,drawing) {
  const d=drawing.doors.find(d=>d.photoRole==='club-roof-door');
  if(!d)return;
  const left=d.x-d.w/2, right=d.x+d.w/2, ink='#d8d5ca', surround='#88887e';
  const wallY=d.y-.070;
  for(const [a,c] of [[9.5,left],[right,12.1]])b.box(surround,(a+c)/2,wallY,0,c-a,.018,2.26);
  b.box(surround,10.8,wallY,2.25,2.60,.018,b.ceilingHeight-2.25);
  b.sign('it',right+.247,wallY-.014,1.29,.30,.43,-90,null,ink);
  b.sign('happen',right+.525,wallY-.014,1.46,.34,.043,-90,null,ink,90);
  exitLight(b,d.x,d.y-.105,2.29,-Math.PI/2);
}

function clubFloor(b,drawing) {
  addH4DenseAFixed(b,drawing);
  const central=drawing.doors.find(d=>d.orient==='V'&&d.x===9.5&&d.y===26.8);
  if(central){
    const front=central.x+.086, base=2.23, top=b.ceilingHeight-.025;
    const left=central.y-central.w/2-.40, right=central.y+central.w/2+.40;
    stripedHeader(b,front,left,right,base,.083,.158,.075,-.05,'#dea535','#302e2a');
    stripedHeader(b,front,left,right,base+.083,top-base-.083,.35,.14,.69,'#aac9aa','#dfdfd4');
    exitLight(b,front+.039,central.y,2.65,0);
  }
  // The photographed words start near the floor and fill a wall bay in
  // three rows; the face sits flush with the white wall and the next jamb.
  const mural=drawing.furniture.find(f=>f.name.includes('DO GOOD THINGS.'));
  if(mural){
    const south=45.09,north=48.51,cx=9.565,cy=(south+north)/2;
    b.box('#878780',cx,cy,.109,.012,north-south,b.ceilingHeight-.122);
    const left=south+.155,h=.795;
    for(const [word,base,w] of [['DO',2.04,1.20],['GOOD',1.10,2.37],['THINGS.',.18,3.03]]){
      b.sign(word,cx+.008,left+w/2,base,w,h,0,null,'#e3e2da');
    }
  }
  // Sage-painted fixed bays on the opposite bank. Leave each narrow
  // sidelight to the building's glass material and every door leaf to its
  // proper door state, instead of painting over the opening.
  const doors=drawing.doors.filter(d=>d.orient==='V'&&Math.abs(d.x-12.1)<.01);
  for(const wall of drawing.walls){
    if(!['glass','mint'].includes(wall.kind)||Math.abs(wall.x1-12.1)>.01||Math.abs(wall.x2-12.1)>.01)continue;
    const lo=Math.min(wall.y1,wall.y2),hi=Math.max(wall.y1,wall.y2);
    if(lo<8||hi>51.5||hi-lo<.65)continue;
    const afterDoor=doors.some(d=>Math.abs(d.y+d.w/2-lo)<.025);
    const beforeDoor=doors.some(d=>Math.abs(d.y-d.w/2-hi)<.025);
    const left=lo+(afterDoor?.43:.012),right=hi-(beforeDoor?.37:.012);
    if(right-left>.16)b.box('#9fbb9f',12.044,(left+right)/2,.06,.016,right-left,b.ceilingHeight-.08);
  }
  rooftopLettering(b,drawing);
  const core=drawing.doors.find(d=>d.photoRole==='club-core-door');
  if(core) {
    const west=core.x-core.w/2-core.fixedPanelWidth, panel=core.fixedPanelWidth;
    exitLight(b,core.x-panel/2,core.y-.118,2.29,-Math.PI/2);
    // The narrow closed panel and its closer flank the wide hinged leaf.
    // Its real structural backing comes from the compiled core wall.
    for(const side of [-1,1]){
      const face=core.y+side*.097;
      b.box('frame',west+panel/2,face,.012,panel,.010,2.156);
      b.box('#b4b6b4',west+panel/2,face+side*.009,.037,panel-.036,.012,2.095);
      b.box('frame',west+panel/2,face+side*.040,2.024,panel*.75,.052,.064);
    }
  }
}

import {h4PhotoEFixed} from './review_h4_photo_e.js';

export function addFilmHall4(drawing,b){
  h4PhotoEFixed(drawing,b);
  if(drawing.id==='4h-1f')lobby(b,drawing);
  if(drawing.id==='4h-6f')clubFloor(b,drawing);
}
