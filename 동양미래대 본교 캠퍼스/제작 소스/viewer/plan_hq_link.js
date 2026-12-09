import { buildStudentCenter, suppressStudentFurniture } from './plan_student_center.js';
import { addLibraryCafe, omitLibraryCafeItem } from './plan_library_cafe.js';
import { addLibraryGateDesk, addLibraryOffice, replacesLibraryOfficeItem } from './plan_library_office.js';

export function publicHallFloor(zone,id) {
  if(id==='1h-4f'&&zone.name.startsWith('소셜허브'))return 'hqSocialCarpet';
  if(id==='1h-4f' && /메인 중앙 홀|도서관 4층 연결통로|노란 셀프존|노란 바닥 돌출부|엘리베이터 홀|연결 문턱|DONG YANG 전시대 대좌|남동측 오픈 계단|남동 곡면/.test(zone.name))
    return 'hqPolishedFloor';
  if(id==='lib-4f' && /너나마루/.test(zone.name))return 'libraryMarbleFloor';
  if(id==='lib-4f' && /^(대출·반납 \(Hello|톡톡마루)/.test(zone.name))return 'libraryReadingFloor';
  if(id==='lib-4f' && /^(동측 홀|스터디룸 복도|도서관 정문 로비)/.test(zone.name))return 'libraryGateStone';
  return null;
}

export function publicHallCeiling(zone,id) {
  if(id==='1h-4f'&&zone.name.startsWith('소셜허브'))return '#a0a283';
  if(id==='1h-4f' && zone.name.startsWith('남동 곡면'))return 'hall3LobbyCeiling';
  if(id==='lib-4f' && zone.name.startsWith('도서관 정문 로비'))return 'wall';
  return id==='lib-4f' && /^(중앙 순환 홀|스터디룸 복도|동측 홀|대출·반납 \(Hello|톡톡마루)/.test(zone.name)
    ? 'libOpenCeiling' : null;
}

// A lowered white border frames the exposed black ceiling. Public lobby
// lighting changes at the service alcove, library threshold and stairwell.
export function publicHallLights(id,x,y) {
  if(id==='1h-4f')return x>=6.8 && x<36.1 && y>=9.65 && y<=20.75 ||
    x>=25.8 && x<=30.8 && y<10.75 || x>=36.9 && x<=45.30 && y>=3.65 && y<12.05 ||
    x>=24.2 && x<=30.70 && y>20.75 && y<=22.65;
  if(id!=='lib-4f')return false;
  if(x>=14.6 && x<=21.1 && y>=17.5 && y<=27)return true;
  if(x>=3.85 && x<=14.60 && y>=19.7 && y<=27)return true;
  if(x>=7.2 && x<=14.6 && y>=9.7 && y<19.7)return true;
  if(x>=14.8 && x<=29.2 && y>=0 && y<=9.7)return true;
  if(y>=15.2 && y<=17.5 && x>=15.2 && x<32.2 ||
      y>=0 && y<=17.5 && x>=29.2 && x<=32.2 ||
      y>=13.3 && y<=17.5 && x>=32.2 && x<=36)return true;
  return x>=21.1 && x<=36 && y>=17.5 && y<=27 && !(x>=21.2 && x<=24 && y<=20.7);
}

export function replacesPublicHallFurniture(drawing,item) {
  if(drawing.id==='1h-4f'){
    if(/계단 앞 원목 장테이블|계단 하부 붉은 좌식 마루|흰색 모던 의자/.test(item.name))return true;
    return suppressStudentFurniture(drawing.id,item);
  }
  return drawing.id==='lib-4f' && (omitLibraryCafeItem(drawing,item)||replacesLibraryOfficeItem(item)||item.name.startsWith('정문 안내·경비 데스크'));
}

function annulus(b,cx,cy,h,r,width){
  const count=40, under=h-.045, inner=r-width;
  for(let i=0;i<count;i++){
    const a=2*Math.PI*i/count,c=2*Math.PI*(i+1)/count;
    const p=(angle,radius,z)=>[cx+Math.cos(angle)*radius,cy+Math.sin(angle)*radius,z];
    b.face('hqRing', [p(c,r,under),p(a,r,under),p(a,inner,under),p(c,inner,under)]);
    b.face('hqRing', [p(a,r,under),p(c,r,under),p(c,r,h),p(a,r,h)]);
    b.face('hqRing', [p(c,inner,under),p(a,inner,under),p(a,inner,h),p(c,inner,h)]);
    b.face('#444440',[p(a,r,h),p(c,r,h),p(c,inner,h),p(a,inner,h)]);
  }
}

function hqCeiling(b,lamps){
  const top=b.ceilingHeight,soffit=top-.025;
  // 1호관4층 00:00.125 looking west and 00:18 turning north: an open
  // mechanical bay with rings at staggered positions and ductwork above.
  const bays=[[7.10,10.77,33.15,15.58],[29.94,15.58,33.15,19.35]];
  for(const [x1,y1,x2,y2] of bays){
    const cx=(x1+x2)/2,cy=(y1+y2)/2;
    b.box('#2c2d2e',cx,cy,soffit-.038,x2-x1,y2-y1,.04);
    for(const y of [y1,y2])b.box('#373839',cx,y,soffit-.18,x2-x1,.10,.18);
    for(let x=x1+.45;x<x2;x+=2.35){
      b.box('#393a3b',x,cy,soffit-.13,.12,y2-y1,.12);
    }
    for(const y of [y1+.71,y2-.63]){
      b.beam('#414343',[x1+.1,y,soffit-.13],[x2-.1,y,soffit-.13],.053,8);
    }
  }
  const positions=[
    [8.6,12.0,.47],[10.1,14.25,.40],[12.2,11.85,.56],[14.3,14.2,.50],
    [16.6,12.18,.48],[18.4,14.22,.61],[20.1,11.96,.52],[21.8,14.12,.41],
    [24.3,12.12,.58],[25.7,14.24,.49],[28.0,12.2,.46],[29.4,14.35,.60],
    [31.23,11.97,.53],[31.48,16.4,.56],[31.5,18.65,.46]
  ];
  for(const [x,y,r] of positions){
    const h=soffit-.25;
    for(const sign of [-1,1])b.cylinder('#4d4d49',x+sign*r*.75,y,h,.012,.012,.17,6);
    annulus(b,x,y,h,r,r*.102);
    lamps.push([x,y,h-.06,0xfff1d9,18,10]);
  }
  for(const [x,y] of [[10.1,12.6],[17.2,13.3],[24.2,13.6],[30.3,13.2]]){
    b.box('#414347',x,y,soffit-.16,.76,.72,.09);
    b.box('#292a2b',x,y,soffit-.17,.58,.53,.025);
    for(let i=-3;i<=3;i++)b.box('#535354',x,y+i*.060,soffit-.18,.55,.018,.017);
  }
  for(let x=8.8;x<33;x+=2.65){
    b.cylinder('#37393a',x,13.23,soffit-.15,.060,.060,.11,14);
    b.cylinder('hqDownlight',x,13.23,soffit-.155,.044,.044,.006,14);
  }
  const spots=[];
  for(let x=7.55;x<32;x+=1.92)spots.push([x,10.12],[x,15.98]);
  for(const y of [17.55,19.10])for(const x of [8.1,10.9,14.0,17.2,20.5,23.25,29.6,33.6,35.3])
    spots.push([x,y]);
  for(const [x,y] of spots) {
    if(x>24.15&&x<30 && y>16.1)continue;
    b.cylinder('#635e57',x,y,top-.034,.059,.059,.018,14);
    b.cylinder('hqDownlight',x,y,top-.037,.049,.049,.005,14);
  }
}

function gateBody(b,x,y,length){
  const dark='#343938',steel='hqGateSteel';
  // One perimeter per station rather than overlapping the flat tops of
  // two full end cylinders with a box. The filmed lid has a thin black rim.
  const station=(key,z,r,h)=>{
    const footprint=[];
    for(const sign of [1,-1])for(let i=0;i<=12;i++){
      const a=(sign===1?-.5:.5)*Math.PI+i*Math.PI/12;
      footprint.push([x+sign*(length/2-r)+r*Math.cos(a),y+r*Math.sin(a)]);
    }
    const low=footprint.map(([u,v])=>[u,v,z]), high=footprint.map(([u,v])=>[u,v,z+h]);
    b.face(key,low.slice().reverse());b.face(key,high);
    for(let i=0;i<low.length;i++){
      const j=(i+1)%low.length;b.face(key,[low[i],low[j],high[j],high[i]]);
    }
  };
  station(steel,0,.135,.945);
  station(dark,.945,.141,.038);
  station(steel,.983,.137,.023);
  b.box('#3979bf',x+.41,y-.139,.76,.15,.007,.045);
  b.box('#79ad6d',x-.47,y+.138,.75,.061,.007,.037);
  b.centerBlock(x,y,length,.27,.99);
}

function antenna(b,x,y){
  // Two rounded aluminium book-detection loops in front of the gate bank
  // in 도서관4층온빛마루 00:29.875–31.125. They stand beside the aisle.
  const steel='hqGateSteel',left=x-.44,right=x+.44,bottom=.24,top=1.71,r=.12,depth=.048;
  b.box(steel,x,y,.015,.96,.116,.31);
  for(const u of [left,right])b.beam(steel,[u,y,bottom],[u,y,top-r],depth,10);
  b.beam(steel,[left+r,y,top],[right-r,y,top],depth,10);
  for(const [cx,start] of [[left+r,Math.PI/2],[right-r,0]]) {
    for(let i=0;i<8;i++){
      const at=a=>[cx+r*Math.cos(a),y,top-r+r*Math.sin(a)];
      b.beam(steel,at(start+Math.PI*i/16),at(start+Math.PI*(i+1)/16),depth,10);
    }
  }
  for(const z of [.52,.72,.92])b.beam(steel,[left,y,z],[right,y,z+.135],.022,8);
  b.box('#984649',x,y,top+.024,.115,.078,.022);
  b.centerBlock(x,y,.95,.10,top);
}

function libraryPortal(b,lamps){
  // The common opening is centered on the library's 2.20 m door. The
  // neighbouring 3.80 m opening on the HQ sheet includes the side panels.
  const cy=17.85, edgeX=36;
  for(const dir of [-1,1]){
    const y=cy+dir*1.15;
    b.box('#363b3b',edgeX-.105,y,0,.067,.115,2.23);
    b.box('#919a9a',edgeX-.146,y,.10,.024,.045,2.08);
  }
  b.box('#353a3a',edgeX-.105,cy,2.19,.08,2.40,.115);
  for(const y of [17.29,18.41,19.53])gateBody(b,34.78,y,1.16);
  for(const y of [17.29,18.41])antenna(b,33.56,y);

  // Clip 15, 30.25 s, looks out towards HQ. The dark counter is on
  // the incoming visitor's left (south of the gate), with its closed
  // front facing the library. The two short returns leave a staff opening.
  addLibraryGateDesk(b,34.10,35.08,15.22,16.80);
  // Two flush downlights on the pale side of the study-hall threshold.
  // The same 30.250 s view shows the desk edge on grey and the gates on white.
  for(const x of [33.0,35.15]){
    const h=b.ceilingHeight;
    b.cylinder('#c9c8c2',x,17.1,h-.027,.092,.092,.027,18);
    b.cylinder('lamp',x,17.1,h-.030,.076,.076,.003,18);
    lamps.push([x,17.1,h-.044,0xffefd9,11,7]);
  }
}

// The north entrance is a separate bank from the east interbuilding gate.
// 39.5–42.5 s: looking northwest, the three white aerials stand just inside
// the steel speed gates. The two north facade doors are separate movable banks.
function northLobbyDetector(b,x,y){
  const white='#e6e5df',radius=.048, half=.285, top=1.68, bottom=.20;
  b.box('#b7b3a3',x,y,0,.17,.48,.23);
  for(const sign of [-1,1]){
    b.box(white,x,y+sign*half,bottom+radius,.055,.037,top-bottom-2*radius);
    for(const z of [bottom,top]){
      const zSign=z===top?1:-1;
      const at=t=>[x,y+sign*(half-radius+radius*Math.cos(t)),z-zSign*radius+zSign*radius*Math.sin(t)];
      for(let i=0;i<4;i++)b.beam(white,at(i*Math.PI/8),at((i+1)*Math.PI/8),.021,8);
    }
  }
  for(const z of [bottom,top])b.box(white,x,y,z-.016,.052,2*(half-radius),.034);
  for(const z of [.54,.89,1.26])b.box(white,x,y,z-.016,.052,2*half,.034);
  for(const z of [.38,.73,1.08,1.47]){
    const at=a=>[x,y+.148*Math.cos(a),z+.096*Math.sin(a)];
    for(let i=0;i<16;i++)b.beam('#a8aaa6',at(i*Math.PI/8),at((i+1)*Math.PI/8),.009,6);
  }
  b.centerBlock(x,y,.17,.61,top);
}

function northLobbySpeedGate(b,x,y){
  const steel='hqGateSteel',edge='#303334';
  b.box(edge,x,y,0,.17,1.33,.075);
  b.box('#46494a',x,y,.075,.12,1.21,.825);
  for(const side of [-1,1]){
    b.box(steel,x,y+side*.632,.075,.17,.066,.825);
    b.box('#843e47',x+side*.063,y,.66,.007,.91,.075);
    b.box('#908d84',x+side*.063,y,.089,.007,.98,.13);
  }
  b.box(edge,x,y,.90,.18,1.33,.055);
  b.box(steel,x,y,.955,.157,1.27,.018);
  b.box(edge,x,y+.48,.974,.104,.154,.016);
  b.centerBlock(x,y,.18,1.33,.99);
}

function northLibraryLobby(drawing,b,lamps){
  const northBanks=drawing.doors.filter(d=>d.kind==='gate' && d.orient==='H');
  const [detectors,speed]=northBanks;
  if(!detectors || !speed)return;
  // The first three dividers line up with the readers on the hall side.
  const west=detectors.x-detectors.w/2+.49, east=speed.x+speed.w/2-.63;
  for(let i=0;i<=speed.lanes;i++){
    const x=west+(east-west)*i/speed.lanes;
    northLobbySpeedGate(b,x,speed.y+.48);
    if(i<=detectors.lanes)northLobbyDetector(b,x,detectors.y-.69);
  }
  const desk=drawing.furniture.find(item=>item.name.startsWith('정문 안내·경비 데스크'));
  if(desk){
    const {x,y,w,d}=desk;
    b.box('#c8c6ba',x,y,0,w,d,.91);
    b.box('#eeeae0',x,y,.91,w+.034,d+.034,.047);
    b.centerBlock(x,y,w,d,.957);
    const sideX=x-w/2-.30, sideY=y-.23;
    b.box('#ab947c',sideX,sideY,.705,.56,.93,.028);
    for(const dy of [-.36,.36]){
      for(const dx of [-.215,.215]){
        b.beam('hqGateSteel',[sideX+dx,sideY+dy,0],[sideX-dx,sideY+dy,.705],.013);
      }
    }
    b.centerBlock(sideX,sideY,.56,.93,.733);
  }
  const top=b.ceilingHeight, lampX=(west+east)/2;
  for(const [dx,dy] of [[-.57,0],[0,0],[.57,0],[-.285,-.47],[.285,.47]]){
    b.box('#dddcd5',lampX+dx,22.68+dy,top-.14,.55,.45,.14);
    b.box('hqDownlight',lampX+dx,22.68+dy,top-.145,.51,.41,.005);
  }
  lamps.push([lampX,22.68,top-.18]);
  for(const x of [15.43,20.13])for(const y of [19.8,24.9]){
    b.cylinder('hqDownlight',x,y,top-.014,.073,.073,.014,14);
    lamps.push([x,y,top-.03]);
  }
}

// Give the photographed lobby face its stone finish, and retain the
// existing finish on the opposite side of each shared partition.
export function northLobbyWall(b,drawing,w,height,thickness){
  if(drawing.id!=='lib-4f' || w.kind!=='int' || w.x1!==w.x2 || w.y2!==27)return false;
  const west=w.x1===14.6;
  if(!west && w.x1!==21.1)return false;
  const left=w.x1-thickness/2, right=w.x1+thickness/2, a=w.y1,c=w.y2;
  const base=[[left,a,0],[right,a,0],[right,c,0],[left,c,0]];
  const head=base.map(([x,y])=>[x,y,height]);
  b.face('wall',head);
  b.face('wall',base.slice().reverse());
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    b.face(i===(west?1:3)?'libraryMarbleFloor':'wall',[base[i],base[j],head[j],head[i]]);
  }
  b.box('baseboard',west?left-.005:right+.005,(a+c)/2,0,.01,c-a,.112);
  return true;
}

function headquartersPortal(b){
  const cy=11.543, h=b.ceilingHeight;
  // Beyond the wider opening the west wall backs onto the library. In the
  // independent HQ sheet it ends at the jamb for the other building's plan.
  // Leaving this party wall out revealed the outdoor model behind the stairs.
  const northJamb=cy+1.90, northEnd=19.75,mid=(northJamb+northEnd)/2;
  b.box('wall',.004,mid,0,.14,northEnd-northJamb,h);
  b.box('baseboard',.081,mid,0,.018,northEnd-northJamb,.105);
  b.centerBlock(.004,mid,.14,northEnd-northJamb,h);
  for(const dir of [-1,1]){
    const y=cy+dir*1.50;
    b.box('glass',.043,y,.12,.037,.755,2.06);
    b.box('frame',.043,y,.018,.071,.755,.10);
    b.box('frame',.042,cy+dir*1.10,.0,.095,.055,2.20);
    b.centerBlock(.043,y,.075,.77,2.20);
  }
  b.box('frame',.043,cy,2.18,.13,3.8,.095);
  b.box('wall',.043,cy,2.275,.14,3.80,h-2.275);
  b.box('hqGateSteel',.085,cy,.001,.135,2.15,.004);
}

export function addPublicHallDetails(drawing,b,lamps){
  if(drawing.id==='1h-4f'){
    headquartersPortal(b);
    hqCeiling(b,lamps);
    buildStudentCenter(drawing,b);
  }else if(drawing.id==='lib-4f'){
    libraryPortal(b,lamps);
    northLibraryLobby(drawing,b,lamps);
    addLibraryCafe(drawing,b,lamps);
    addLibraryOffice(drawing,b,lamps);
  }
}
