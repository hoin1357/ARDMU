import {addPlanFurniture} from './plan_geometry_furniture.js';
import {addLibraryGateDesk} from './plan_library_office.js';
import {addFilmHqGround, omitFilmHqGround, hasFilmHqLights} from './plan_film_hqground.js';

// Library–headquarters film, 00:06–00:23.62. Pendant stems on the south
// window bars come from the original model. The new soffit meets those stems.
const walnut = 'veneer:#684631';
const ivory = '#d6cdb8';
const inStudy = (x,y) => x>=7 && x<=28.1 && y>=7.5 && y<=17.2 ||
  x>=6.9 && x<=14.8 && y>17.2 && y<=24.4;
const inBlueCube = (x,y) => x>=14.8 && x<=36 && y>=17.2 && y<=25;
const studyDesk = item => item.kind==='study_table' && /D-Study.*열람대/.test(item.name);
const blueBooth = item => item.kind==='study_booth' && item.name.includes('동측 매립');
const blueSeats = item => item.kind==='sofa' && (item.name.startsWith('Blue Cube') ||
  /^(동북측|서측) 라운지 좌석/.test(item.name));

export function groundFilmFloor(id,zone) {
  if(id==='1h-1f' && zone.name.startsWith('웰컴라운지'))return 'charcoalTile';
  if(id==='lib-1f' && zone.type==='floor_wood' && zone.name.includes('D-Study'))return 'readingOak';
  if(id==='lib-1f' && zone.name.startsWith('D-Lounge'))return 'fabric:#263c77';
  if(id==='lib-1f' && zone.name.startsWith('Blue Cube Lounge'))return 'cubeGreigeTile';
}

export function hasFilmGroundLights(id,x,y) {
  return id==='lib-1f' && (inStudy(x,y)||inBlueCube(x,y)) || hasFilmHqLights(id,x,y);
}

export function omitFilmGround(drawing,item) {
  return drawing.id==='lib-1f' && (studyDesk(item)||blueBooth(item)||blueSeats(item)||item.name.startsWith('D-Lounge ')) ||
    omitFilmHqGround(drawing,item);
}

function twinDownlight(b,x,y,z,alongY=false) {
  for(const d of [-.075,.075]){
    const cx=x+(alongY?0:d),cy=y+(alongY?d:0);
    b.cylinder('#8f8e85',cx,cy,z,.053,.053,.025,12);
    b.cylinder('lamp',cx,cy,z-.003,.041,.041,.012,12);
  }
  b.filmLight(x,y,z-.06);
}

function cassette(b,x,y,z) {
  b.box('#c2c0b7',x,y,z,.82,.82,.035);
  b.box('#aaaaa1',x,y,z-.009,.48,.48,.012);
  for(let i=0;i<4;i++){
    const s=i%2?1:-1, horizontal=i<2;
    b.box('#63645f',x+(horizontal?0:s*.345),y+(horizontal?s*.345:0),z-.007,
      horizontal?.63:.035,horizontal?.035:.63,.012);
  }
}

function readingRoom(drawing,b) {
  const top=b.ceilingHeight, under=top-.082;
  // Split cream panels run from the west wing around the corner of the main hall.
  for(const [x0,x1,y0,y1] of [[7,28.1,7.5,17.2],[6.9,14.8,17.2,22.5],[6.9,14.8,22.5,24.4]]){
    b.box('#b7b1a4',(x0+x1)/2,(y0+y1)/2,under+.019,x1-x0,y1-y0,.025);
    const entry=y0===22.5;
    const count=Math.ceil((x1-x0)/(entry?.91:2.45)),w=(x1-x0)/count;
    for(let i=0;i<count;i++){
      const cx=x0+(i+.5)*w;
      b.box(entry?'#c5b59d':'#ddd5c7',cx,(y0+y1)/2,under,w-(entry?.035:.024),y1-y0,.023);
      if(entry)twinDownlight(b,cx,23.45,under-.025,true);
      else for(let y=y0+2.5;y<y1-.35;y+=3.25)twinDownlight(b,cx,y,under-.025);
    }
  }
  for(const [x,y] of [[10.8,16],[19.4,13.5],[24.7,14],[10.9,21.2]])cassette(b,x,y,under-.038);

  // The light wash rolls down in a quarter arc above the continuous window
  // blind. Its crosswise ribs remain visible over the bright lower lip.
  const left=7.10,right=25.48,r=.64,lower=top-.70,startY=9.22;
  function arcAt(t){const a=t*Math.PI/2;return [startY-r*Math.sin(a),lower+r*Math.cos(a)];}
  const bays=8;
  for(let bay=0;bay<bays;bay++){
    const a=left+(right-left)*bay/bays,c=left+(right-left)*(bay+1)/bays;
    for(let j=0;j<12;j++){
      const [y0,z0]=arcAt(j/12),[y1,z1]=arcAt((j+1)/12);
      b.face(ivory,[[a,y0,z0],[c,y0,z0],[c,y1,z1],[a,y1,z1]]);
      if(bay)b.beam('#96836a',[a,y0,z0-.012],[a,y1,z1-.012],.012,5);
    }
  }
  b.box('#786653',(left+right)/2,8.28,lower-.018,right-left,.65,.09);
  b.box('lamp',(left+right)/2,8.58,lower+.015,right-left,.036,.046);

  // Lowered roller shades cover the upper part of each window in the film.
  // The opaque window material and the clear space of the southeast door remain intact.
  const wide=(right-left)/9;
  for(let i=0;i<9;i++){
    const x=left+(i+.5)*wide;
    b.box('#c6bbab',x,7.574,1.58,wide-.026,.027,lower-1.58);
    b.box('#8c8172',x,7.591,1.565,wide-.026,.025,.019);
  }

  // At 00:06 the white square sconces repeat across a floor-to-ceiling walnut wall.
  for(const [x,lo,hi] of [[7.104,7.61,15.99],[6.979,16.01,22.87]]){
    const n=Math.ceil((hi-lo)/1.08),w=(hi-lo)/n;
    for(let i=0;i<n;i++){
      const y=lo+(i+.5)*w;
      b.box(walnut,x,y,.018,.034,w-.012,under-.018);
      if(i%2===1){
        b.box('#ad9e88',x+.026,y,1.63,.045,.25,.285);
        b.box('lamp',x+.056,y,1.659,.025,.21,.23);
      }
    }
    b.box('veneer:#533a2a',x+.019,(lo+hi)/2,.02,.035,hi-lo,.19);
  }
  for(const x of [14.8,22]){
    b.box(walnut,x,8.3,.02,.79,.79,under-.02);
    b.box('veneer:#513828',x,8.3,.01,.825,.825,.16);
  }
  const {x,jambs:[south,north]}=drawing.studyEntrance ?? {x:14.8,jambs:[22.5,24.4]};
  for(const y of [south-.08,north+.08]){
    b.box(walnut,x,y,.008,.24,.16,under-.008);
    b.box('#453b32',x-.12,y,.008,.032,.16,under-.008);
  }
  b.box(walnut,x,(south+north)/2,under-.145,.24,north-south+.32,.15);
}

function deskLamps(drawing,b) {
  const desks=drawing.furniture.filter(studyDesk);
  // Reuse the exact tabletops, chairs and collisions; replace the former flat
  // divider with the photographed ivory box on two steel feet above a black rail.
  addPlanFurniture({...drawing,furniture:desks.map(d=>({...d,name:'열람실 책상'}))},b);
  for(const d of desks){
    const xAxis=d.w>d.d, len=Math.max(d.w,d.d)-.20;
    function part(mat,s,base,along,across,h){
      b.box(mat,d.x+(xAxis?s:0),d.y+(xAxis?0:s),base,xAxis?along:across,xAxis?across:along,h);
    }
    for(const n of [-.25,.25]){
      const seg=len*.47;
      for(const foot of [-.37,.37])part('#313232',n*len+foot*seg,.745,.023,.028,.20);
      part('#393738',n*len,.935,seg,.117,.090);
      part('#e6dcc5',n*len,1.025,seg,.142,.245);
      part('#a99c82',n*len,1.27,seg,.142,.011);
    }
  }
}

function loungeCeiling(drawing,b) {
  const top=b.ceilingHeight-.078;
  // 00:29.20–00:33.70. Dark polished modules border the open stair core.
  // The lining goes to the four edges of the actual flight cut in addSurfaces.
  // The outline of the larger furnishing zone formerly left white strips here.
  const stair=drawing.stairs.find(s=>s.label==='중앙 동계단 UP');
  const left=stair.x, right=left+stair.w, south=stair.y, north=south+stair.h;
  const cubeCeiling=[
    [14.8,17.2,28.1,south],[14.8,south,left,north],
    [right,south,28.1,north],[14.8,north,28.1,25],
  ];
  for(const [x0,y0,x1,y1] of cubeCeiling){
    b.box('#292d36',(x0+x1)/2,(y0+y1)/2,top+.028,x1-x0,y1-y0,b.ceilingHeight-top-.028);
    const nx=Math.ceil((x1-x0)/1.5),ny=Math.ceil((y1-y0)/1.55);
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
      const w=(x1-x0)/nx,d=(y1-y0)/ny,cx=x0+(i+.5)*w,cy=y0+(j+.5)*d;
      b.box('blueCubeMetal',cx,cy,top,w-.013,d-.013,.028);
      if(i%2===0 && j%2===0)twinDownlight(b,cx,cy,top-.023);
    }
  }
  // The bright eastern exit changes to black recessed lighting slots, 00:35.80.
  for(const y of [19.65,22.05,24.12]){
    b.box('#262627',32.03,y,top,7.74,.19,.028);
    for(const x of [29.1,31.15,33.2,35.2])twinDownlight(b,x,y,top-.019);
  }
}

function loungeSeating(drawing,b) {
  const seats=drawing.furniture.filter(blueSeats);
  const corner=seats.find(s=>s.name.startsWith('동북측 라운지 좌석'));
  const loose=seats.filter(s=>s!==corner);
  addPlanFurniture({...drawing,furniture:loose.map(s=>({...s,color:'#28364e'}))},b);
  const booths=drawing.furniture.filter(blueBooth).sort((a,c)=>a.y-c.y);
  const top=b.ceilingHeight-.078, skin=.06, casing='#263342', back='#243343';
  function panel(material,x,y,z,w,d,h){
    b.box(material,x,y,z,w,d,h);
    b.centerBlock(x,y,w,d,h,z);
  }
  // 29.50 s: the first recess has a desk and chair. The next has a lower
  // light band and a brass toe strip. Both openings share a flush full-height
  // surround. Their old 2 m shells exposed the ceiling and the flight behind.
  let lastEdge;
  for(const [index,s] of booths.entries()){
    const x=s.x-.20, y=s.y, depth=s.w, length=s.d, west=x-depth/2;
    const lo=y-length/2, hi=y+length/2, clear=length-2*skin;
    const head=2.20;
    if(lastEdge!==undefined && lo>lastEdge){
      panel(casing,x,(lo+lastEdge)/2,0,depth,lo-lastEdge,top);
      b.box('frame',x+depth/2+.004,(lo+lastEdge)/2,.015,.008,.026,top-.015);
    }
    panel(back,west+skin/2,y,0,skin,clear,top);
    for(const edge of [lo+skin/2,hi-skin/2])panel(casing,x,edge,0,depth,skin,top);
    panel(casing,x+skin/2,y,head,depth-skin,clear,top-head);
    const front=west+skin;
    if(index===0){
      const deskDepth=.58, deskX=front+deskDepth/2;
      panel(casing,deskX,y,.71,deskDepth,clear,.045);
      for(const edge of [lo+skin+.025,hi-skin-.025])
        panel(casing,deskX,edge,0,deskDepth,.05,.71);
      addPlanFurniture({...drawing,furniture:[{kind:'chair',name:'동측 매립 부스 의자',
        x:front+.74,y,w:.45,d:.45,rot:-90,color:'#24282b'}]},b);
      b.box('boothLight',front+.009,y,head-.045,.018,clear-.05,.026);
    }else{
      panel('#202d3b',front+.31,y,.008,.62,clear,.37);
      b.box('fabric:#364458',front+.31,y,.378,.62,clear,.071);
      b.box('boothLight',front+.009,y,1.08,.018,clear-.05,.034);
      b.box('#b58646',front+.626,y,.084,.012,clear-.045,.028);
    }
    b.box('fabric:#304052',x+.15,y,.002,depth+.30,length,.005);
    lastEdge=hi;
  }
  if(corner){
    // 33.70 s: the metal side and padded seat meet; the blue seat projects
    // past the north end of the tall panel. Its inlay continues into the aisle.
    const edge=corner.x+corner.w/2, depth=.60, lo=corner.y-corner.d/2;
    const backX=edge-depth, west=booths[0].x-.20-booths[0].w/2;
    const end=corner.y+corner.d/2-.22;
    panel(casing,(west+backX)/2,(lastEdge+end)/2,0,backX-west,end-lastEdge,top);
    if(lo>lastEdge)panel(casing,(edge+backX)/2,(lo+lastEdge)/2,0,depth,lo-lastEdge,top);
    panel('#28333e',edge-depth/2,corner.y,.007,depth-.024,corner.d-.024,.381);
    b.box('fabric:#414b66',edge-depth/2,corner.y,.388,depth,corner.d,.068);
    b.box('boothLight',backX+.006,(lo+end)/2,top-.16,.012,end-lo,.019);
    b.box('fabric:#304052',backX+(depth+.65)/2,corner.y,.002,depth+.65,corner.d,.005);
  }
  for(const seat of loose){
    const adjustedY=/^Blue Cube 북.*연속 라운지 벤치/.test(seat.name)?seat.y+.68:seat.y;
    b.box('fabric:#3d4a59',seat.x,adjustedY,.002,seat.w+.06,seat.d+.17,.005);
  }
}

// The east connection (35.75-38.50 s) has four machines. The south exit
// (22.75-25.25 s) uses two of the same rounded housings rotated 90 degrees.
function libraryGateBody(b,x,y,depth,alongX) {
  const half=depth/2, width=.16, r=.18, top=1.01, rim=.031, foot=.018;
  const point=(u,v,z)=>alongX?[x+u,y+v,z]:[x-v,y+u,z];
  const angle=alongX?0:90, rings=[];
  for(const sign of [-1,1]){
    for(let i=0;i<=6;i++){
      const t=(sign<0?i:6-i)*Math.PI/12;
      const u=sign*(half-r+r*Math.cos(t)),z=top-r+r*Math.sin(t);
      rings.push([point(u,-width/2,foot),point(u,width/2,foot),point(u,width/2,z-rim),
        point(u,width/2,z),point(u,-width/2,z),point(u,-width/2,z-rim)]);
    }
  }
  const first=rings[0],last=rings[rings.length-1];
  b.face('#323739',[first[4],first[3],first[1],first[0]]);
  b.face('#323739',[last[0],last[1],last[3],last[4]]);
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],c=rings[i];
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;
      b.face(j===1||j===5?'hqGateSteel':'#323739',[a[j],a[k],c[k],c[j]]);
    }
  }
  for(const sign of [-1,1]){
    const [cx,cy]=point(sign*(half+.002),0,0);
    b.box('#4269df',cx,cy,.064,.007,.032,.43,angle);
  }
  b.box('#323739',x,y,0,depth-.024,width-.018,foot,angle);
  b.centerBlock(x,y,alongX?depth:width,alongX?width:depth,top,0);
}

function bookGates(drawing,b) {
  for(const d of drawing.doors.filter(d=>d.kind==='gate')){
    const lanes=d.lanes??1;
    const alongX=d.orient==='V';
    for(let i=0;i<=lanes;i++){
      const span=d.w*(i/lanes-.5),x=d.x+(alongX?0:span),y=d.y+(alongX?span:0);
      libraryGateBody(b,x,y,d.bodyDepth??.76,alongX);
    }
    if(d.bookDetector){
      const {x,y,spacing}=d.bookDetector;
      for(const side of [-1,1]){
        const at=y+side*spacing/2;
        // Tall RF portals stand separately in front of the low speed gates.
        b.box('frame',x,at,.01,.46,.068,.18);
        for(const edge of [-1,1])b.box('frame',x+edge*.20,at,.17,.050,.047,1.43);
        b.box('frame',x,at,1.57,.45,.047,.066);
        b.centerBlock(x,at,.46,.068,1.636,0);
      }
    }
  }
}

// 31.50–35.13 s: a continuous band of screens and a low display case fill
// the western bay. The eastern wall has two illuminated tiers and two carts.
function exhibitionBays(b) {
  const blue='#293c76', silver='#b2b4b3';
  const left=23.89, right=28.12, back=28.41, width=right-left, mid=(left+right)/2;
  b.box(blue,mid,back,0,width,.17,2.94);
  b.box('#c6cece',mid,back-.094,1.92,width,.021,1.02);
  const screens=4, cell=width/screens;
  for(let i=0;i<screens;i++){
    const x=left+cell*(i+.5);
    b.box('#232f48',x,back-.104,1.16,cell-.008,.028,.78);
    b.box(i<2?'#91adf3':'#b3ccfa',x,back-.123,1.18,cell-.033,.015,.732);
    // The film resolves the contrasting information panels, not their text.
    if(i>=2){
      b.box('#e2e8f2',x,back-.135,1.27,cell*.83,.013,.48);
      b.box('#6a66a5',x,back-.145,1.67,cell*.52,.009,.065);
    }
  }
  b.centerBlock(mid,back,width,.235,2.94);
  // Review estimate: the carpet is visible under the pale exhibition case
  // between two dark end supports. The right return/depth is partly hidden.
  for(const dx of [-1.10,1.10])
    b.box('#575d63',26.67+dx,27.99,0,.142,.47,.55);
  b.box('#c4c9c8',26.67,27.96,.55,2.86,.66,.095);
  b.box('#8997a5',26.67,28.21,.645,2.82,.030,.24);
  b.centerBlock(26.67,27.99,2.86,.66,.89);
  // A row of small, coloured exhibits is visible without legible inscriptions.
  const pieces=['#7fada3','#7096a8','#94ac64','#b27156','#759aa6','#587f82'];
  for(let i=0;i<pieces.length;i++){
    b.box(pieces[i],25.53+i*.44,27.93,.645,.11+(i%2)*.06,.115,.10+(i%3)*.045);
  }

  // On the east side the light is inside each recess; the shelf fronts
  // face the centre of the room. The glass-fronted wall behind is continuous.
  const wallX=30.73,cy=26.56,len=2.36;
  b.box(blue,wallX,cy,0,.19,len,1.76);
  b.box('#e7ddc8',wallX-.11,cy,.57,.04,len-.06,1.16);
  for(const z of [.53,1.11,1.72]){
    b.box('#b6b3a9',wallX-.23,cy,z,.43,len,.055);
    b.box('hqRing',wallX-.34,cy,z-.012,.12,len-.05,.016);
  }
  const covers=['#678083','#656963','#afb2b0','#7b716e'];
  for(const z of [.59,1.17])for(let i=0;i<5;i++){
    b.box(covers[i%4],wallX-.21,cy-.94+i*.47,z,.065,.22,.30+(i%2)*.045);
  }
  b.centerBlock(wallX-.16,cy,.51,len,1.78);

  for(const [x,metal] of [[29.97,'#d4b651'],[30.55,'#cbcbc5']]){
    const y=28.19;
    b.box('#323b43',x,y,.10,.50,.58,.08);
    for(const edge of [-.225,.225]){
      b.beam(metal,[x+edge,y+.22,.15],[x+edge,y+.22,1.01],.022,8);
      for(const longitudinal of [-.21,.21])b.box('#384048',x+edge,y+longitudinal,.012,.062,.08,.11);
    }
    for(const h of [.43,.68,1.0])b.beam(metal,[x-.225,y+.22,h],[x+.225,y+.22,h],.021,8);
    b.centerBlock(x,y,.50,.58,1.025);
  }
}

export function addFilmGround(drawing,b) {
  if(drawing.id==='1h-1f')addFilmHqGround(drawing,b);
  if(drawing.id!=='lib-1f')return;
  readingRoom(drawing,b);
  deskLamps(drawing,b);
  loungeCeiling(drawing,b);
  loungeSeating(drawing,b);
  bookGates(drawing,b);
  exhibitionBays(b);
  // Field correction on screenshot 115806. The east entrance faces west:
  // place the counter on the visitor's left, between the gate and south wall.
  addLibraryGateDesk(b,33.72,34.70,18.67,19.99);
}
