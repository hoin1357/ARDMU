// Source meshes are in the old H4 survey's north/west axes. The drawing uses
// east/north metres, so unaltered photographed objects turn 90 degrees here.
function register(from, to, match, { turn = 90, scale } = {}) {
  return { from: [...from, 0], to: [...to, 0], turn, match, ...(scale && { scale }) };
}

const lobby = [
  register([-2.81, -5.44], [17, 24.30], /진열장/),
  register([-3.29, -6.296], [16.53, 23.98],
    /로비 (?:벽|천장) 나무살|굽은 목재 루버/, { scale: [1, 0.86, 1] }),
  register([1.8, -4.22], [16.37, 29.67],
    /유리문 쪽 천장 직선 루버|루버 사이 선 조명/),
  register([-1, -4.9], [16.7, 26.54], /구형 펜던트|펜던트 줄/),
  register([-1.85, -5.25], [18.32, 27.17], /벤치 위 화분|로비 양치식물/,
    { turn: 90, scale: [1.12, 1.12, 1] }),
  register([4.255, -8.25], [20.2, 29.84], /게시 안내지|안내지 (?:표제 띠|인쇄 행)$/),
  // #83 and 00:34 face south. The directory is on the right-hand pier,
  // flush against its north face (25.00 m plus half the sign depth).
  register([-4.303, 1.65], [8.68, 25.022], /회색 층별 안내판|층별 안내 줄/),
  // The two-panel orange sign is rebuilt from photo 86 in plan_film_hall4.
];

const corridor = [
  // Both portal frames and their wall returns are built from the measured openings.
  // These two disjoint track rigs were batched together in the survey mesh.
  // Its northern end stops short of the north elevator/stair lobby.
  register([5.14, 0], [10.8, 31.75],
    /검은 선형 조명 레일|복도 설비 덕트|복도 노출 천장보|조명 레일 스포트 본체|스포트 조명 렌즈|레일 직선 확산등/,
    { scale: [1.01, 0.94, 0.985] }),
  register([7.25, 1.266], [9.64, 36.8],
    /청록색 (?:사물함 몸체|굽은 처마|처마 모서리)|개별 청록 사물함|사물함 (?:아래 받침|앞 청록 바닥|자물쇠)/,
    { scale: [5.2 / 3.9, 1, 1] }),
  register([-17.784, 0], [10.8, 0.87], /복도 창 상단 블라인드|채광창 (?:가로|세로) 살/),
];

const lounge = [
  register([-8.95, 3.53], [7.8, 19.6], /라운지 (?:목재 좌대|패브릭 방석)/),
  // Keep the observed west wall between the two open restroom approaches.
  register([-8, 7.013], [4.31, 20.5], /라운지 (?:회색 뒷벽|벽 글자|뒷벽 표찰)|로고 돌출벽/,
    { scale: [0.88, 1, 1] }),
  register([-5.50, 4.35], [6.775, 23.52], /라운지 측면 나무 마감/,
    { scale: [1, 5.15 / 5.45, 1] }),
  register([-5.68, 3.95], [7.12, 23.29], /라운지 음료 기기/),
  // The original survey merged its four fronts. Their separate panes,
  // tracks, handles and moving panes are built together by addHall4BoothDoor.
  register([-11.02, 2.34], [8.6, 17.85],
    /좌석 칸 (?:마루|상판|측면)|칸 안 (?:나무 좌대|회색 방석)|칸막이 안쪽 벽/,
    { scale: [1, 0.93, 1] }),
  register([-8, 4.27], [6.775, 20.515], /라운지 천장|매입등 (?:테두리|확산판)/,
    { scale: [6.63 / 5.12, 5.15 / 5.62, 1] }),
];

// Both faces of each portal in photos 83/87 have a white jamb, a thin
// projecting trim and a finished header. The collision uses the clear span.
export function addHall4CorridorPortal(b,w,height) {
  const mid=(w.x1+w.x2)/2, y=w.y1, clear=w.clearWidth, top=w.headHeight;
  const gap=(w.x2-w.x1-clear)/2, jamb=.076, trim='#cecfc9';
  for(const side of [-1,1]){
    const frameX=mid+side*(clear/2+jamb/2);
    b.box(trim,frameX,y,0,jamb,.145,top);
    b.box('wall',mid+side*(clear/2+(gap+jamb)/2),y,0,gap-jamb,.12,top);
    b.centerBlock(mid+side*(clear+gap)/2,y,gap,.145,top);
  }
  b.box(trim,mid,y,top,clear+2*jamb,.15,.14);
  for(const side of [-1,1])
    b.box('wall',mid+side*(clear/2+(gap+jamb)/2),y,top,gap-jamb,.12,.14);
  b.box('wall',mid,y,top+.14,w.x2-w.x1,.12,height-top-.14);
  b.centerBlock(mid,y,w.x2-w.x1,.15,height-top,top);
}

// Photo 84 and 00:46 in the H4 ground-floor corridor film show four glazed
// seating bays. Dimensions come from hall4_glazing.py's survey, rotated
// into the plan by the lounge registration above.
export function addHall4BoothDoor(b,d,bank) {
  const width=d.w, pitch=width/3, height=d.headHeight;
  const frame='#343435', stile=.026, direction=d.parkSide;
  // Three offset tracks and the handle on the outermost panel are visible
  // in #84. The leaves park inside their own bay, clear of the neighbours.
  for (const side of [-1,1]) {
    const x=d.x+side*(width+.036)/2;
    b.box(frame,x,d.y,.035,.036,.105,height);
    b.centerBlock(x,d.y,.036,.105,height);
  }
  b.box(frame,d.x,d.y,.030,width,.108,.017);
  b.box(frame,d.x,d.y,height,width,.108,.045);
  const border='#deddd7', surroundTop=height+.045;
  const bayPitch=1.20, pier=bayPitch-width-.072;
  b.box(border,d.x,d.y,surroundTop,bayPitch,.108,b.ceilingHeight-surroundTop);
  // Share the narrow white pilaster between adjacent outer jambs.
  b.box(border,d.x-bayPitch/2,d.y,0,pier,.108,surroundTop);
  if(d.photoBay==='01')b.box(border,d.x+bayPitch/2,d.y,0,pier,.108,surroundTop);
  b.sign(d.photoBay+' On Line Study',d.x+.19,d.y+.056,2.41,.54,.081,90,null,frame);
  for (let track=0; track<3; track++) {
    const x=d.x+direction*(1-track)*pitch, y=d.y+(track-1)*.032;
    const bottom=.051, upper=height-.002;
    const moving=track ? bank.beginLeaf({cx:x,cy:y,end:track===1?-1:1,side:1,
      slide:true,slideTravel:direction*track*pitch,length:pitch,bottom,upper}):null;
    const shape=moving||b;
    shape.box('glass',x,y,bottom+stile,pitch-2*stile,.013,upper-bottom-2*stile);
    for (const side of [-1,1])
      shape.box(frame,x+side*(pitch-stile)/2,y,bottom,stile,.024,upper-bottom);
    for (const z of [bottom,upper-stile])
      shape.box(frame,x,y,z,pitch-2*stile,.024,stile);
    if(track===2) for(const side of [-1,1])
      shape.box(frame,x-direction*(pitch/2-.037),y+side*.025,.93,.022,.025,.235);
    if(moving)moving.finish();
    else b.centerBlock(x,y,pitch,.024,upper-bottom,bottom);
  }
}

// The three detailed stations in #85 are a single GLB mesh per component.
// Its near-to-far diagonal has a 1.50 m pitch. Rotate it onto the three
// western plan marks at 2 m pitch, retaining all individual joints and leads.
const stationBank = { turn: 46, scale: [1.33, 1.33, 1] };
const robotRoom = [
  register([-13.84, 3.68], [3.8, 13.5],
    /로봇 (?:작업대|고정판|회전대|상완|수평 팔|회전 관절|손목|도구 끝|집게|케이블)|관절 앞 원판|전완 보호 링|제어함 (?:덮개|손잡이|환기구)/,
    stationBank),
  register([-13.15, 3.42], [5.3, 13.5],
    /컴퓨터 책상|모니터 (?:받침|스탠드|테두리|화면|아래 테)|작업대 (?:키보드|마우스)|실습실 의자|의자 (?:등 지지대|중심 기둥|받침살|바퀴)/,
    stationBank),
  register([-13.8, 1.436], [9.35, 13.50], /하단 에칭 관찰 유리/, { scale: [1.704 / 1.82, 1, 1] }),
  register([-13.8, 2.97], [6.70, 13.5],
    /로봇실 격자 천장|격자 위 면 조명|블라인드 앞 (?:등기구|선 조명)/,
    { scale: [1.28, 1.58, 1] }),
  register([-13.8, 5.308], [0.91, 11.90], /회색 롤 블라인드|블라인드 하단 바/,
    { scale: [1.73, 1, 1] }),
];

export const hall4Details = {
  '4h-1f': {
    // #82/86 face opposite lobby exits. #83/87 face opposite corridor wings.
    // #84/85 look west from the video stations at 00:46 and 00:50.

    sets: [...lobby, ...corridor, ...lounge, ...robotRoom],
    omitFurniture: [
      '단차형 목재 플린스 벤치',
      '통합 사각 화분 + 야자수 식물',
      '백색 유리 전시 진열장 (4베이)',
      '북측 대리석 벽 대형 포스터·게시판',
      '4호관 층별 안내판 (B1F~6F)',
      '청록색 사물함 돌출벽 (109호 앞 · 40칸)',
      '유리 스터디 부스 01 (On Line Study)',
      '유리 스터디 부스 02 (On Line Study)',
      '유리 스터디 부스 03 (On Line Study)',
      '유리 스터디 부스 04 (On Line Study)',
      '중앙 모듈 아일랜드 벤치 (주황)',
      '중앙 모듈 아일랜드 벤치 (노랑)',
      '중앙 모듈 아일랜드 벤치 (회색)',
      '서벽 긴 벤치 (DONG YANG MIRAE 벽 앞)',
      '진녹색 음료 자판기 (북벽 매립)',
      '두산 협동로봇 작업대 #1',
      '두산 협동로봇 작업대 #2',
      '두산 협동로봇 작업대 #3',
      '로봇 제어 PC 워크스테이션 #1',
      '로봇 제어 PC 워크스테이션 #2',
      '로봇 제어 PC 워크스테이션 #3',
    ],
  },
  // The upper level was filmed separately. Its fixtures are in the 6F
  // drawing. No ground-floor photograph or mesh belongs on the roof deck.
  '4h-6f': { sets: [], omitFurniture: [] },
};
