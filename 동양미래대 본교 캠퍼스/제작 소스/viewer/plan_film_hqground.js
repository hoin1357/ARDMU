// Clip "도서관1층과연결된1호관1층": main stair and booth at 00:44–47,
// exposed ceiling from 00:48, with both rails and the service duct at 01:06–12.
// At 00:44.375 and 00:45.875 the counter front stands about one tread
// behind the first riser, whose drawing position is at y=11.64.
const boothFront = 11.98;
const charcoal = '#343536';
const ceiling = '#383a3a';
const darkMetal = '#292b2d';

function informationBooth(b) {
  const x = 14.40, w = 2.80, depth = 2.20;
  const centerY = boothFront + depth / 2;
  const left = x - w / 2, right = x + w / 2;
  const openingLeft = left + .22, openingRight = right - .61;
  const inset = .26, ledge = .87, lintel = 2.17, height = 3.52;
  const openingX = (openingLeft + openingRight) / 2;
  const openingWidth = openingRight - openingLeft;
  b.box(charcoal,x,centerY,0,w,depth,ledge);
  b.box(charcoal,x,centerY,lintel,w,depth,height-lintel);
  b.box(charcoal,(left+openingLeft)/2,centerY,ledge,openingLeft-left,depth,lintel-ledge);
  b.box(charcoal,(openingRight+right)/2,centerY,ledge,right-openingRight,depth,lintel-ledge);
  b.box('#181a1b',openingX,centerY+inset/2,ledge,openingWidth,depth-inset,lintel-ledge);
  b.box('#242628',openingX,boothFront+.026,lintel-.18,openingWidth,.052,.18);
  b.box('#555654',openingX,boothFront+inset/2-.015,ledge-.018,openingWidth,inset+.03,.025);
  const displayX = openingLeft + .37;
  b.box('#171a20',displayX,boothFront+inset-.038,1.12,.53,.06,.40);
  b.box('#3375ad',displayX,boothFront+inset-.074,1.15,.48,.012,.34);
  for(let i=0;i<3;i++)b.box('#8ba3b3',displayX-.025,boothFront+inset-.083,1.23+i*.066,.28-i*.045,.007,.012);
  b.sign('INFORMATION',openingX,boothFront-.01,2.01,1.17,.115,-90,null,'#e1e2de');
  // Raised circular information mark against the dark surround, visible above the monitor.
  const ringCenter = 2.53, r=.145;
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12, c=(i+1)*Math.PI/12;
    const point=t=>[openingX+r*Math.cos(t),boothFront-.025,ringCenter+r*Math.sin(t)];
    b.beam('#c9ccca',point(a),point(c),.015,6);
  }
  b.sign('i',openingX,boothFront-.028,ringCenter-.125,.08,.25,-90,null,'#d0d3d0');
  b.centerBlock(x,centerY,w,depth,height);
}

// At 00:45.875 the upper handrail follows dark glazing against the counter.
// The western wall returns into the first flight; the upper landing has a
// further dark window behind it. All three share the surveyed stair footprint.
export function addHqGroundStairEdges(b,stair,{inset,end,height}){
  const west=stair.x, east=west+stair.w, south=stair.y, north=south+stair.h;
  const startY=south+inset, endY=south+end,wallHeight=b.ceilingHeight;
  const wingLeft=6.8;
  b.box(charcoal,(wingLeft+west)/2,boothFront,0,west-wingLeft,.12,wallHeight);
  b.centerBlock((wingLeft+west)/2,boothFront,west-wingLeft,.12,wallHeight);
  b.box(charcoal,west-.045,(boothFront+north)/2,0,.09,north-boothFront,wallHeight);
  b.centerBlock(west-.045,(boothFront+north)/2,.09,north-boothFront,wallHeight);

  const x=east+.043,cap=.93;
  for(const [y0,y1,h0,h1] of [[startY,endY,0,height],[endY,north,height,height]]){
    for(const side of [-1,1]){
      const fx=x+side*.045;
      const corners=[[fx,y0,0],[fx,y1,0],[fx,y1,h1+cap],[fx,y0,h0+cap]];
      b.face('#3d4647',side<0?corners.reverse():corners);
    }
    b.face('#586164',[[x-.045,y0,h0+cap],[x+.045,y0,h0+cap],[x+.045,y1,h1+cap],[x-.045,y1,h1+cap]]);
    b.beam('#81898a',[x,y0,h0+cap],[x,y1,h1+cap],.022,8);
    b.box('#778181',x,y0,0,.087,.032,h0+cap);
    b.centerBlock(x,(y0+y1)/2,.09,y1-y0,h1+cap);
  }
  b.box('#354348',(west+east)/2,north-.055,height,stair.w,.09,2.52);
  b.centerBlock((west+east)/2,north-.055,stair.w,.09,2.52,height);
  for(let i=0;i<=3;i++)b.box('#424b4d',west+stair.w*i/3,north-.112,height,.036,.033,2.52);
  b.box('#596264',(west+east)/2,north-.116,height+.85,stair.w,.025,.035);
}

function stairCanopy(b, q) {
  // The black soffit covers the approach to the stairs; the stair void above
  // the treads must stay open. Small round inset lights follow the front lip.
  const lip=q ? q.y+q.h : 8.565, end=q?.canopyEnd??11.395;
  const left=q?.westSoffit??6.92, right=q ? q.x+q.w : 16.36;
  b.box(ceiling,(left+right)/2,(lip+end)/2,q?.soffit??3.365,right-left,end-lip,.135);
  b.box('#6c6c66',(left+right)/2,end+.010,3.366,right-left,.035,.024);
  for(const y of [9.17,10.68])for(const x of [8.11,10.50,12.89,15.28]){
    b.cylinder('#222525',x,y,3.352,.080,.080,.018,12);
    b.cylinder('lamp',x,y,3.349,.052,.053,.008,12);
    if(y>10)b.filmLight(x,y,3.34);
  }
}

function exposedCeiling(b) {
  const start=16.12, end=36.72, length=end-start, center=(start+end)/2;
  b.box('#363839',center,11.15,3.46,length,2.99,.05);
  b.box('#62625e',center,11.23,3.18,length,.33,.205);
  b.beam('#555858',[start,11.63,3.29],[end,11.63,3.29],.079,12);
  for(let x=start+.29;x<end-.2;x+=2.32){
    b.box('#4a4b48',x,11.23,3.17,.04,.348,.225);
    b.box('#4a4c4c',x,11.11,3.34,.20,2.83,.135);
  }
  for(const y of [10.20,12.11]){
    b.box(darkMetal,center,y,3.04,length-.10,.047,.036);
    for(let i=0;i<10;i++){
      const x=start+.85+i*2.04;
      b.cylinder(darkMetal,x,y,3.068,.013,.013,.39,6);
      b.cylinder('#242627',x,y,2.884,.051,.047,.156,10);
      b.cylinder('lamp',x,y,2.880,.033,.033,.012,10);
      if((i+(y>11?1:0))%2===0)b.filmLight(x,y,2.87);
    }
  }
  // The side soffits are roughly 1.20 door heights over the floor in
  // the 01:02.625 view. Services between them occupy the higher centre.
  for(const [x0,x1,y] of [[28.5,33.8,12.27],[27.0,36.9,10.03]]){
    b.box(ceiling,(x0+x1)/2,y,2.60,x1-x0,.24,.92);
  }
}

// At 01:13.5 the camera turns from the exposed ceiling into this white hall.
// The 01:34 reverse view shows the rectangular reveals receding in sequence.
function towerCeiling(b) {
  const x=36.89, width=5.31, depth=3.34;
  for(const y of [14.62,18.75,22.88]){
    for(const side of [-1,1]){
      const edgeX=x+side*width/2, edgeY=y+side*depth/2;
      b.box('#80817e',x,edgeY,3.48,width+.082,.082,.04);
      b.box('#80817e',edgeX,y,3.48,.082,depth-.082,.04);
      b.box('lamp',x,edgeY,3.475,width+.026,.026,.01);
      b.box('lamp',edgeX,y,3.475,.026,depth-.026,.01);
    }
    b.filmLight(x,y,3.46);
  }
}

function loungeCeiling(b) {
  // At 00:55–59 a deep charcoal pelmet covers the bar while the tables are
  // lit by black tracks mounted below pale exposed beams.
  b.box('#303335',17.93,16.78,2.83,2.14,5.72,.61);
  for(const y of [14.75,16.55,18.35]){
    for(const x of [18.25,18.48,18.71]){
      b.cylinder('lamp',x,y,2.818,.046,.046,.014,12);
    }
    b.filmLight(18.48,y,2.8);
  }
  for(const y of [14.01,17.01,19.95]){
    b.box('#c2c1b4',23.75,y-.14,3.27,8.94,.21,.23);
    b.box(darkMetal,23.75,y,3.17,8.94,.045,.044);
    for(let i=0;i<6;i++){
      const x=19.70+1.60*i;
      b.cylinder(darkMetal,x,y,3.004,.062,.058,.17,10);
      b.cylinder('lamp',x,y,2.996,.041,.040,.010,10);
      if(i===1||i===4)b.filmLight(x,y,2.98);
    }
  }
}

export function hasFilmHqLights(id,x,y) {
  return id==='1h-1f' && ((x>=16.12&&x<=36.72&&y>=9.65&&y<=12.65)||
    (x>=6.92&&x<=16.36&&y>=8.565&&y<=11.395)||
    (x>=33.8&&x<=40&&y>=12.65&&y<=24.6)||
    (x>=16.8&&x<=28.5&&y>=12.65&&y<=20.75));
}

export function omitFilmHqGround(drawing,item) {
  return drawing.id==='1h-1f' && item.name.includes('INFORMATION 매립 블루 모니터');
}

export function addFilmHqGround(drawing,b) {
  if(drawing.id!=='1h-1f')return;
  // The drawing stops its walkable floor at the two unsurveyed north bays
  // but places the existing exterior walls at their far edges. Complete just
  // the visible structural planes up to those walls. The stair shaft and
  // landing lie outside both rectangles and retain all their headroom.
  for(const z of drawing.zones){
    if(!/^(연결부 북측 부속실|로비 북측 배면실)/.test(z.name))continue;
    const cx=z.x+z.w/2,cy=z.y+z.h/2;
    b.box('ceiling',cx,cy,b.ceilingHeight,z.w,z.h,.085);
    b.box('neutralFloor',cx,cy,-.09,z.w,z.h,.09);
  }
  informationBooth(b);
  stairCanopy(b,drawing.hqEntryVoid);
  exposedCeiling(b);
  towerCeiling(b);
  loungeCeiling(b);
}
