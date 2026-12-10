// The camera sweeps west to east along the south side of the fourth-floor lobby.
// The public frontage, the two office doors and the yellow self-service bay are
// separate on the plan. Keep the trim clear of both doors at x=11.3 and 20.9.
const wallY = 9.65;
const replacements = new Set([
  '학생서비스센터 백라이트 사인', '입식 안내 스탠드(이젤)',
  '스테인리스 라운드 아일랜드 카운터', '은색 원통 휴지통',
  '흰색 사각 테이퍼 화분',
  'DONG YANG 백라이트 전시벽',
  '원형 주름 백색 전시대 #1 (남)', '원형 주름 백색 전시대 #2 (북)',
  '주황 원형 그래픽 + 흑색 원형 벽거울',
  'SOCIAL HUB 백라이트 루버 벽',
]);

import {buildPhotoEBooth} from './review_hall1_photo_e.js';

export function suppressStudentFurniture(id, item) {
  return id === '1h-4f' && (replacements.has(item.name) || isNumberedBooth(item));
}

function isNumberedBooth(item) {
  return item.kind === 'study_booth' && item.name.startsWith('노란 아치형 개별 부스');
}

function roundedSlab(b, material, left, bottom, right, top, radius, z, height) {
  const rim = [];
  const corners = [[right-radius,top-radius,0],[left+radius,top-radius,90],
    [left+radius,bottom+radius,180],[right-radius,bottom+radius,270]];
  for (const [x,y,start] of corners) {
    for (let i=0; i<=8; i++) {
      const a = (start+i*90/8)*Math.PI/180;
      rim.push([x+radius*Math.cos(a),y+radius*Math.sin(a)]);
    }
  }
  const low=rim.map(([x,y])=>[x,y,z]), high=rim.map(([x,y])=>[x,y,z+height]);
  b.face(material,[...low].reverse());
  b.face(material,high);
  for (let i=0;i<rim.length;i++) {
    const j=(i+1)%rim.length;
    b.face(material,[low[i],low[j],high[j],high[i]]);
  }
}

// Each rib has a chamfered nose, as visible in the sideways pass at 00:01.75.
// Make the light/shadow come from real relief even at a shallow camera angle.
function flutedCladding(b,start,end,returnWall=false) {
  const length=end-start, ribs=Math.max(1,Math.round(length/.053));
  const pitch=length/ribs;
  function point(along,relief,z) {
    return returnWall ? [25.879+relief,along,z] : [along,wallY+.080+relief,z];
  }
  for(const [z0,z1] of [[.014,.835],[.842,2.35],[2.357,2.865]]) {
    for(let n=0;n<ribs;n++) {
      const a=start+n*pitch;
      const outline=[[0,0],[.23,0],[.38,.025],[.70,.025],[.83,0],[1,0]];
      for(let k=0;k<outline.length-1;k++) {
        const [u,d]=outline[k], [v,e]=outline[k+1];
        const face=[point(a+u*pitch,d,z0),point(a+u*pitch,d,z1),
                    point(a+v*pitch,e,z1),point(a+v*pitch,e,z0)];
        b.face(k===1?'#d1cec8':k===2?'#eeeae4':'#dfdcd5',returnWall?face.reverse():face);
      }
    }
  }
}

function informationStand(b,x,y) {
  const steel='frame',width=.415;
  b.box('#474748',x,y,0,.34,.29,.025);
  // V20 shows two slim posts under both existing stands; the base and collider stay.
  for(const dx of [-.035,.035])b.box('#363839',x+dx,y,.025,.017,.033,.94);
  for(const [mat,w,h,z] of [[steel,width,.315,.92],['#f0efe8',width-.024,.284,.932]]) {
    b.face(mat,[[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z+.103],[x-w/2,y-h/2,z+.103]].reverse());
  }
  // The placard has a printed heading and three lines, too small to transcribe.
  for (const [shift,w] of [[-.09,.18],[-.005,.26],[.025,.23],[.055,.24]]) {
    const h=.994-shift*.326;
    b.face('#777977',[[x-w/2,y+shift,h],[x+w/2,y+shift,h],
      [x+w/2,y+shift-.006,h+.002],[x-w/2,y+shift-.006,h+.002]].reverse());
  }
  b.centerBlock(x,y,.34,.29,1.03);
}

function front(b) {
  // 00:00.25–01.75, lamps wash a continuous ribbed ivory wall with a narrow
  // horizontal joint, then two entrance leaves, a fixed stripe-film window,
  // a full-height white return and the curved yellow bay. Glass is fully opaque.
  for(const [left,right] of [[6.81,10.57],[12.03,20.12],[21.68,21.99],[25.19,25.865]]) {
    flutedCladding(b,left,right);
  }
  flutedCladding(b,7.71,9.65,true);
  const darkBronze='#424541';
  // The lit characters have a very slim acrylic mounting strip. The flutes
  // remain visible around them, as they do at 00:00.28.
  b.box('#e2ded6',18.67,wallY+.114,1.414,1.56,.016,.345);
  b.sign('학생서비스센터',18.664,wallY+.135,1.505,1.46,.218,90,null,'#797c75');
  b.sign.addIlluminated('학생서비스센터',18.67,wallY+.158,1.513,1.46,.218,90,null,'#fffdf6');
  // 34.011–34.778: the English line is small unlit lettering on this same sign.
  b.sign('STUDENT SERVICE CENTER',18.67,wallY+.136,1.437,1.24,.047,90,null,'#535857');
  informationStand(b,19.74,10.02);
  informationStand(b,12.47,10.01);
  for(const [x,width] of [[11.3,1.40],[20.9,1.50]]) {
    b.box(darkBronze,x,wallY,2.23,width,.12,.455);
    b.box('#536263',x,wallY+.066,2.258,width-.074,.015,.398);
    b.box(darkBronze,x,wallY+.081,2.257,.032,.026,.404);
    b.box('wall',x,wallY,2.685,width,.12,.365);
    b.box('#3f615c',x,wallY+.093,2.465,.263,.045,.144);
    b.box('#b6e9d8',x,wallY+.123,2.476,.235,.016,.12);
    b.box('#eff5e6',x+.043,wallY+.137,2.486,.067,.007,.098);
    b.beam('#47736c',[x-.085,wallY+.144,2.533],[x-.012,wallY+.144,2.533],.006,6);
    b.beam('#47736c',[x-.012,wallY+.144,2.533],[x-.035,wallY+.144,2.555],.006,6);
    b.beam('#47736c',[x-.012,wallY+.144,2.533],[x-.035,wallY+.144,2.512],.006,6);
  }
  // A fluted corner pier, not part of the window, returns around the side of
  // the certificate bay at 00:01.75. Keep the fixed pane short of its cladding.
  b.box(darkBronze,23.594,wallY+.088,.044,3.188,.045,2.67);
  b.box('#626f6c',23.594,wallY+.116,.095,3.108,.017,2.085);
  b.box('#53615f',23.594,wallY+.116,2.226,3.108,.017,.429);
  for(let i=0;i<33;i++) {
    b.box('#86928a',22.08+i*.095,wallY+.132,.48,.038,.008,1.30);
  }
  b.box(darkBronze,23.90,wallY+.14,.083,.032,.034,2.58);
  b.box('#e8e7e0',16.29,10.14,2.851,19.0,1.03,.191);
  for(let x=7.43;x<25.75;x+=1.29) {
    b.cylinder('#999a91',x,10.13,2.842,.057,.057,.012,16);
    b.cylinder('lamp',x,10.13,2.835,.044,.044,.008,16);
  }
}

function certificateBay(b) {
  const yellow='#d6b237',back='#958336';
  // The rounded floor patch echoes the hanging yellow canopy in the 00:04
  // tilt. Its curved front is one surface, without overlapping square corners.
  roundedSlab(b,yellow,25.87,1.38,30.77,10.66,.96,.005,.011);
  roundedSlab(b,'#d9b83d',25.87,1.38,30.77,10.66,.96,2.79,.12);
  const px=27.94,py=7.53;
  b.cylinder('#959691',px,py,2.767,.073,.073,.024,18);
  for(let i=0;i<3;i++) {
    const a=i*Math.PI*2/3;
    b.beam('#aeaba1',[px+.022*Math.cos(a),py+.022*Math.sin(a),2.767],
      [px+.38*Math.cos(a),py+.38*Math.sin(a),2.45],.004,6);
  }
  b.cylinder(back,px,py,2.303,.447,.447,.150,48);
  b.cylinder('certificateShade',px,py,2.311,.451,.451,.132,48);
  b.cylinder('certificateShade',px,py,2.300,.426,.426,.008,48);
  b.box('lamp',26.52,9.67,2.56,1.03,.172,.214);
  b.sign('자동증명발급기',26.44,9.762,2.598,.73,.112,90,null,'#476266');
  b.beam('#476266',[26.9,9.766,2.709],[26.8,9.766,2.615],.009,8);
  b.beam('#476266',[26.8,9.766,2.615],[26.8,9.766,2.676],.009,8);
  b.beam('#476266',[26.8,9.766,2.615],[26.861,9.766,2.615],.009,8);

  // Freestanding two-sided form-writing island. Film 00:04.50 shows rounded
  // steel end cases, a dark kick plate, open knee space and the lower shelf.
  const cx=27.8,cy=7.65,w=.82,d=2.35;
  roundedSlab(b,'#343638',cx-w/2+.035,cy-d/2+.035,cx+w/2-.035,cy+d/2-.035,.30,.02,.077);
  for(const s of [-1,1]){
    const y=cy+s*(d/2-.265);
    roundedSlab(b,'counterSteel',cx-w/2,y-.27,cx+w/2,y+.27,.245,.09,.798);
  }
  b.box('counterSteel',cx,cy,.21,w-.045,d-.39,.055);
  b.box('counterSteel',cx,cy,.265,.045,d-.51,.571);
  roundedSlab(b,'counterSteel',cx-w/2,cy-d/2,cx+w/2,cy+d/2,.305,.888,.039);
  b.box('#777b76',cx,cy,.927,.14,1.36,.014);
  for(const s of [-1,1])b.box('#c2c1b3',cx+.19,cy+s*.41,.93,.21,.27,.005);
  b.centerBlock(cx,cy,w,d,.928);
  b.cylinder('frame',28.48,7.61,0,.145,.145,.439,36);
  b.cylinder('#353634',28.48,7.61,.439,.121,.12,.007,32);
  b.centerBlock(28.48,7.61,.29,.29,.45);
  // 00:04.375: the pot stands in front of the counter's rounded north end.
  taperedPlanter(b,27.60,9.08);
}

function taperedPlanter(b,x,y) {
  // 00:04.25. White taper on small dark castors, with paired glossy leaflets.
  for(const [dx,dy] of [[-.105,-.105],[.105,-.105],[-.105,.105],[.105,.105]]) {
    b.cylinder('#3b3a36',x+dx,y+dy,.015,.026,.026,.038,10);
  }
  b.cylinder('#d1d0c6',x,y,.051,.18,.189,.043,36);
  b.cylinder('#eceae2',x,y,.094,.169,.208,.54,40);
  b.cylinder('#5b5040',x,y,.636,.189,.19,.008,36);
  const greens=['#456337','#647d41','#50703a','#75854d'];
  for(let i=0;i<12;i++) {
    const a=i*2.4,dx=Math.cos(a),dy=Math.sin(a),h=.32+(i%5)*.066,reach=.19+(i%3)*.04;
    const at=t=>[x+dx*(.032+t*t*reach),y+dy*(.032+t*t*reach),.64+h*t];
    for(let j=0;j<4;j++) b.beam('#5b713c',at(j/4),at((j+1)/4),.005,5);
    for(let j=1;j<=4;j++) for(const side of [-1,1]) {
      const [u,v,z]=at(.20+j*.156);
      const a1=dx*.048-dy*side*.078, a2=dy*.048+dx*side*.078;
      const tip=[u+a1,v+a2,z+.028], ridge=[u+a1*.49,v+a2*.49,z+.027];
      const l=[ridge[0]-.22*a2,ridge[1]+.22*a1,ridge[2]-.006];
      const r=[ridge[0]+.22*a2,ridge[1]-.22*a1,ridge[2]-.006];
      const mat=greens[(i+j+(side>0?1:0))%greens.length];
      for(const face of [[[u,v,z],r,tip,ridge],[[u,v,z],ridge,tip,l]]){
        b.face(mat,face);b.face(greens[(i+j+2)%greens.length],[...face].reverse());
      }
    }
  }
  b.centerBlock(x,y,.4,.4,.70);
}

function numberedBooths(drawing,b) {
  // 00:17.12, looking west from the stairs: a straight top over each bay,
  // dark seals around the closed amber panes, and large white numerals low down.
  for(const item of drawing.furniture.filter(isNumberedBooth)) {
    if(buildPhotoEBooth(b,item))continue;
    const {x,y,w,d}=item, faceX=x+w/2, mustard='#d7b440';
    // The plan enumerates these objects north to south. From the east stair
    // the filmed decals read 1, 2, 3 from left to right (01 at 00:17.125).
    const number=String(4-Number(item.name.match(/#(\d+)/)[1]));
    b.box(mustard,x,y,2.045,w,d,.095);
    b.box(mustard,x-w/2+.025,y,0,.05,d,2.045);
    for(const side of [-1,1]) b.box(mustard,x,y+side*(d/2-.027),0,w,.054,2.045);
    b.box('#584e31',faceX-.030,y,.028,.049,d-.097,2.023);
    b.box(number==='1'?'#746b49':'#ac9756',faceX+.002,y,.05,.019,d-.128,1.981);
    b.sign(number,faceX+.025,y,.125,.52,.50,0,null,'#f1eee5');
    b.centerBlock(x,y,w,d,2.14);
  }
}

function exhibitionWall(b) {
  // 00:18.00–21.25. Two opaque glazed display tops sit in sculpted,
  // horizontally ribbed plinths. The overhead bell flares into the oval soffit.
  const cx=34.4;
  roundedSlab(b,'#77766f',32.95,14.32,35.88,19.70,1.40,.009,.023);
  roundedSlab(b,'#e8e7df',32.88,14.21,35.97,19.82,1.47,2.918,.119);
  for(const cy of [15.65,18.35]) {
    for(let i=0;i<9;i++) {
      const r=.52+.216*Math.sin((i+.5)*Math.PI/18), z=.06+i*.085;
      roundedSlab(b,'#d4d1c8',cx-r,cy-r-.276,cx+r,cy+r+.276,r-.012,z,.085);
      roundedSlab(b,'#e6e3da',cx-r-.018,cy-r-.294,cx+r+.018,cy+r+.294,r,z+.012,.053);
    }
    const r=.746;
    roundedSlab(b,'#deded5',cx-r,cy-r-.28,cx+r,cy+r+.28,r-.01,.824,.03);
    b.box('#40555a',cx,cy,.855,.934,1.31,.012);
    b.centerBlock(cx,cy,1.36,1.88,.85);
    const profile=[[2.066,.354],[2.092,.369],[2.23,.374],[2.43,.398],
      [2.61,.437],[2.78,.491],[2.866,.541],[2.908,.572]];
    for(let i=0;i<profile.length-1;i++){
      const [z0,r0]=profile[i],[z1,r1]=profile[i+1];
      b.cylinder('#e4e1d6',cx,cy,z0,r0,r1,z1-z0,48);
    }
    b.cylinder('#85827c',cx,cy,2.058,.353,.355,.013,48);
    b.cylinder('#dedcd3',cx,cy,2.054,.331,.331,.008,48);
  }
  // 00:21.25–23.25: individually backlit, vertically staggered characters.
  const mid=17.45,run=4.94;
  const frontX=y=>35.984-.097*Math.cos(Math.PI*(y-mid)/run);
  for(let i=0;i<18;i++) {
    const y0=mid+run*(i/18-.5),y1=y0+run/18;
    const p=frontX(y0),q=frontX(y1);
    b.face('#b7b1a6',[[p,y0,0],[p,y0,3.04],[q,y1,3.04],[q,y1,0]]);
    b.face('#615f59',[[p-.002,y0,0],[p-.002,y0,.04],[q-.002,y1,.04],[q-.002,y1,0]]);
  }
  for (const [r,word] of ['DONG','YANG'].entries()) {
    for (const [i,letter] of [...word].entries()) {
      const y=mid+.69-i*.46+(r===1?.05:0), x=frontX(y);
      const z=(r===0?1.57:.86)+[.072,0,.085,.17][i];
      b.sign(letter,x-.016,y-.027,z-.045,.39,.444,180,null,'#686965');
      b.sign.addIlluminated(letter,x-.047,y,z,.39,.444,180,null,'#eef6ff');
    }
  }
}

function employmentEntrance(b) {
  // 00:23.75–25.75. An illuminated lintel marks the start of a short white
  // vestibule. The second, closed door sits at the far end of that vestibule.
  const x=36.08,y=21.05;
  b.box('#dcdfdb',x,y,2.25,.18,1.99,.42);
  b.box('lamp',x-.106,y,2.274,.029,1.91,.335);
  b.sign('취업지원센터',x-.13,y+.08,2.397,1.45,.152,180,null,'#38586a');
  b.sign('CAREER DEVELOPMENT SERVICES',x-.13,y+.08,2.32,1.33,.043,180,null,'#556973');
  b.box('#dddeda',37.67,y,2.662,3.03,1.98,.345);
  for(const dx of [.68,1.90,2.8]){
    b.cylinder('#acaeaa',x+dx,y,2.650,.055,.055,.014,16);
    b.cylinder('lamp',x+dx,y,2.645,.045,.045,.008,16);
  }
  b.box('#586263',39.15,y,2.255,.043,1.78,.323);
  b.box('#434d50',39.115,y,2.257,.035,.04,.327);
  b.box('#e4e5de',39.09,y,2.284,.027,1.61,.126);
  b.sign('취업지원센터',39.067,y,2.31,1.13,.061,180,null,'#52636b');
}

function curvedLounge(b) {
  // Film 8.12–13.50 s: a dark reflective ceiling inset follows the row of
  // seats inside a smooth white border. The floor drawing supplies the
  // 8.4 m curve. Trim the inset back from all three edges of that footprint.
  const cx=36.90,cy=12.05,radius=7.65,border=.80,top=b.ceilingHeight;
  const end=Math.asin(border/radius), start=Math.PI/2-end;
  const inset=[[cx+border,cy-border,top-.06]];
  for(let i=0;i<=24;i++){
    const angle=start+(end-start)*i/24;
    inset.push([cx+radius*Math.cos(angle),cy-radius*Math.sin(angle),top-.06]);
  }
  b.face('hqLoungeCanopy',inset.slice().reverse());
  for(let i=0;i<inset.length;i++){
    const a=inset[i],c=inset[(i+1)%inset.length];
    b.face('hqLoungeCanopy',[a,c,[c[0],c[1],top],[a[0],a[1],top]]);
  }
  for(const [x,y,r] of [[38.65,7.0,.36],[39.4,9.65,.40],[41.05,8.38,.43],[42.7,10.05,.36]]){
    b.cylinder('frame',x,y,top-.16,.042,.042,.10,10);
    b.cylinder('#646363',x,y,top-.204,r,r,.054,36);
    b.cylinder('hqDownlight',x,y,top-.209,r-.015,r-.015,.005,36);
    b.filmLight(x,y,top-.212);
  }
  for(const [x,y] of [[37.35,5.80],[37.35,8.05],[37.35,10.20],[38.75,11.65],[40.90,11.65],[43.15,11.65]]){
    b.cylinder('hqDownlight',x,y,top-.018,.06,.06,.018,16);
  }
  // The pink return carries two differently proportioned notices beside
  // the extinguisher. Their print is not legible in the walkthrough.
  for(const [x,w,h] of [[37.12,.27,.38],[37.42,.26,.19]]){
    b.box('#999592',x,11.977,1.60-h/2,w+.015,.018,h+.015);
    b.box('#e6e3dc',x,11.966,1.60-h/2+.005,w,.005,h);
  }
  // 13.50 s, looking south along the west wall: orange circular graphics
  // with smaller dark disks, behind the three round tables and mint seats.
  function disk(x,y,z,r,key){
    const rim=[];
    for(let i=0;i<48;i++){
      const a=i*2*Math.PI/48;
      rim.push([x,y+r*Math.cos(a),z+r*Math.sin(a)]);
    }
    b.face(key,rim);
  }
  for(const [y,r] of [[5.05,.60],[6.85,.66],[8.56,.71]]){
    disk(36.966,y,1.70,r,'#dd7248');
    disk(36.978,y-.34,1.53,r*.51,'hqLoungeCanopy');
  }
}

function socialHub(b) {
  // 32.95 s: closely pitched ribs run from the floor to the ceiling and
  // stop at the door jamb. A small plate carries two left-aligned words.
  const left=26.53,right=30.68,count=109,y=22.58;
  for(let i=0;i<count;i++){
    const x=left+(right-left)*(i+.5)/count;
    b.box('#78894d',x,y,0,.022,.035,b.ceilingHeight);
  }
  b.box('#899164',28.82,y-.024,1.49,1.53,.015,.68);
  b.sign.addIlluminated('SOCIAL',28.82,y-.053,1.84,1.38,.23,270,null,'#eff5ff');
  b.sign.addIlluminated('HUB',28.52,y-.053,1.52,.78,.23,270,null,'#eff5ff');
  // 31.50 s: connected triangular strip lights follow the long dimension
  // of the carpet. The dark upper housing meets the ceiling.
  const h=b.ceilingHeight;
  function strip(a,c){
    const dx=c[0]-a[0],dy=c[1]-a[1],length=Math.hypot(dx,dy)-.025;
    const angle=Math.atan2(dy,dx)*180/Math.PI,x=(a[0]+c[0])/2,y=(a[1]+c[1])/2;
    b.box('#878767',x,y,h-.078,length,.064,.078,angle);
    b.box('hqDownlight',x,y,h-.087,length-.008,.044,.009,angle);
  }
  const zigzag=Array.from({length:7},(_,i)=>[25.16+i*.73,19.50+(i%2)*1.12]);
  for(let i=0;i<zigzag.length-1;i++)strip(zigzag[i],zigzag[i+1]);
  for(let i=0;i<zigzag.length-2;i++)strip(zigzag[i],zigzag[i+2]);
  for(const x of [26.1,28.9])b.filmLight(x,20.05,h-.10);
}

export function buildStudentCenter(drawing,b) {
  if (drawing.id !== '1h-4f') return;
  front(b);
  certificateBay(b);
  numberedBooths(drawing,b);
  exhibitionWall(b);
  employmentEntrance(b);
  curvedLounge(b);
  socialHub(b);
}
