import {addH6EastCeilingFins,useH6WestLiftDoorD,addH6WestCoverD} from './photo_h6_lifts_d.js';
import {addHall6Review} from './plan_review_h6.js';
import {h6WestFixed} from './review_h6_photo_e.js';
// Hall 6. The two lift lobbies have different ceilings and finishes in the
// entrance walkthrough (00:14–00:16 and 00:50–00:53). The retained red
// diagonal lights and exposed services belong to the main corridor.
export function hall6FilmFloor(id, zone) {
  if (id !== '6h-1f') return;
  if (zone.name.startsWith('동측 정문 방풍실')) return 'h6VestibuleFloor';
  if (zone.name.startsWith('서중부 남측 비상계단')) return 'hall6Granite';
  if (/중앙 메인 복도|서측 승강장 #2|동측 승강장 #1/.test(zone.name)) return 'hall6Floor';
}

export function hall6FilmCeiling(id, zone) {
  if (id !== '6h-1f') return;
  if (zone.name.startsWith('중앙 메인 복도')) return 'hall6Plenum';
  if (/승강장 #[12]|동측 오픈 학생 라운지/.test(zone.name)) return '#bcbcb6';
}

export function hall6FilmOwnsLights(id,x,y) {
  if (id !== '6h-1f') return false;
  if ((x>=20.30 && x<=26 && y>=12.5 && y<=18.43)||
      (x>=74 && x<=80 && y>=12.5 && y<=20)) return true;
  return x>=79.4 && x<=90.2 && y>=2.2 && y<=(x<85.8?9.7:9.2);
}

export function omitFilmHall6(drawing, item) {
  return drawing.id==='6h-1f' && item.name.startsWith('붙박이 목재 풀하이트 수납장');
}

function strip(b,x,y,z,width,depth) {
  b.box('#575956',x,y,z,width+.024,depth+.024,.012);
  b.box('lamp',x,y,z-.009,width,depth,.011);
}

function liftHallCeiling(b, west) {
  const lo=west?20.30:74, hi=west?26:80;
  const far=west?18.43:20, near=12.50, centre=(far+near)/2;
  b.box('#c0c0ba',(lo+hi)/2,centre,2.72,hi-lo,far-near,.09);
  if (west) {
    // Low service band above the vending machines, recessed pin spots along
    // the timber wall, then a luminous U returning above the far window.
    b.box('#cecac2',20.75,centre,2.61,.90,far-near,.11);
    for(const y of [13.04,14.16,15.28,16.40,17.52]) {
      b.cylinder('#545751',20.73,y,2.58,.055,.055,.032,12);
      b.cylinder('lamp',20.73,y,2.578,.039,.039,.005,12);
      b.filmLight?.(20.73,y,2.55);
    }
    for(const x of [21.32,23.35]) strip(b,x,15.50,2.70,.036,5.52);
    strip(b,22.335,18.25,2.70,2.06,.036);
    for(const y of [14.2,16.1,17.8]) b.filmLight?.(23.30,y,2.62);
  } else {
    addH6EastCeilingFins(b,lo,hi,near,far);
    // Strips run across this lobby; in the west lobby they run lengthwise.
    for(let i=0;i<7;i++) {
      const y=13.04+i*1.03;
      strip(b,77.95,y,2.70,3.76,.051);
      if (i%2===0) b.filmLight?.(77.95,y,2.64);
    }
  }
}

function liftFront(b, cab) {
  const east=cab.label.startsWith('EV#1');
  const facing=east?1:-1, x=east?cab.x+cab.w:cab.x, cy=cab.y+cab.h/2;
  const surface=(mat,out,y,z,w,h,thick)=>b.box(mat,x+facing*out,y,z,thick,w,h);
  // No second H6 floor is modelled. Both pairs of hall doors remain shut.
  for(const side of [-1,1]) {
    surface('frame',.012,cy+side*.324,.024,.638,2.10,.035);
    surface('#575953',.034,cy+side*.669,.018,.041,2.14,.045);
  }
  surface('#62645d',.009,cy,.019,.017,2.11,.035);
  surface('frame',.018,cy,2.135,1.38,.13,.050);
  surface('#343733',.048,cy,2.163,.33,.068,.013);
  b.centerBlock(x,cy,.105,1.38,2.20);

  if(!useH6WestLiftDoorD(b,cab,surface)){
    const across=cy+cab.h/2-.26;
    surface('#696b65',.109,across,.96,.10,.22,.025);
    surface('frame',.127,across,1.033,.032,.038,.015);
  }
  b.box('#c59843',x+facing*.53,cy,.003,.31,.43,.009);
  for(let i=-2;i<=2;i++)for(let j=-3;j<=3;j++)
    b.cylinder('#d1a54c',x+facing*.53+i*.055,cy+j*.055,.012,.014,.012,.006,8);
}

function shaftWall(b, west, cabs) {
  // The cars sit behind one flush wall. In the first player comparison, the
  // gaps between the boxes exposed their side panels to the corridor.
  const x=west?23.7:76.2, side=west?-1:1, face=x+side*.058;
  const back=west?26:74, finish=west?'hall6Granite':'hall6Wood';
  const near=12.5, far=west?18.43:20, top=2.72, head=2.27;
  const centres=cabs.map(cab=>cab.y+cab.h/2).sort((a,c)=>a-c), half=.69;
  const returns=(a,c)=>{
    if(c<=a)return;
    for(const [bottom,height] of [[.093,.81],[.909,head-.909]]) {
      b.box(finish,face,(a+c)/2,bottom,.074,c-a-.004,height);
    }
    b.box('baseboard',face,(a+c)/2,.001,.081,c-a,.092);
    b.centerBlock(face,(a+c)/2,.09,c-a,head);
    if(!west) {
      for(let y=a+.038;y<c-.02;y+=.045)
        b.box('#957a55',face+side*.040,y,.105,.012,.013,head-.105);
    }
  };
  let edge=near;
  for(const centre of centres){
    returns(edge,centre-half);
    edge=centre+half;
  }
  returns(edge,far);
  b.box(finish,face,(near+far)/2,head,.074,far-near,top-head);
  // End the corridor's wall at the front edge of the shaft reveal.
  b.box(finish,(face+back)/2,near+.035,0,Math.abs(back-face),.077,top);
  b.centerBlock((face+back)/2,near+.035,Math.abs(back-face),.077,top);
  b.box('baseboard',(face+back)/2,near-.010,0,Math.abs(back-face),.022,.09);
  if(!west) {
    for(let p=back+.03;p<face-.02;p+=.045)
      b.box('#957a55',p,near-.008,.10,.013,.017,top-.10);
  }
  // The two stationary access covers have a raised lower sill and a pair
  // of small knobs; neither is an additional lift or walkable doorway.
  const covers=west?[[17.60,.92]]:[[18.68,1.12]];
  if(centres.length===2) {
    const gap=centres[1]-centres[0]-2*half;
    covers.push([(centres[0]+centres[1])/2,Math.min(gap-.18,.76)]);
  }
  const facing=face+side*.052, finishPanel=west?'#a7a49c':'#c4ac88';
  for(const [y,width] of covers){
    if(west)addH6WestCoverD(b,facing,y,width);
    b.box(west?'#696b67':'#8d785b',facing,y,.23,.027,width,1.96);
    for(const sign of [-1,1]){
      b.box(finishPanel,facing+side*.018,y+sign*width*.243,.26,.017,width*.47,1.88);
      b.box('frame',facing+side*.032,y+sign*.068,1.12,.022,.032,.044);
    }
  }
}

function rearWindow(b, west) {
  const start=west?20.30:74, end=west?26:80;
  const left=west?21.36:76.35, right=west?23.21:79.63, center=(left+right)/2;
  const y=west?18.345:19.881, h=2.65;
  // In the film the last bay of both lift lobbies is a tall six-light
  // opening. Its opaque pane covers the old high-sill schematic window.
  for(const [a,c] of [[start,left],[right,end]]) {
    const trim=a===start?'hall6Wood':west?'#c2c0b8':'hall6Granite';
    b.box(trim,(a+c)/2,y,0,c-a,.046,h);
    b.box('baseboard',(a+c)/2,y-.025,0,c-a,.022,.092);
  }
  b.box('#8799a2',center,y,.065,right-left,.035,h-.065);
  for(const x of [left,center,right]) b.box('frame',x,y-.035,.045,.057,.063,h-.045);
  for(const z of [.045,.71,1.16,h-.05]) b.box('frame',center,y-.034,z,right-left,.063,.048);
}

function entryLounge(b) {
  // At 00:09–00:10 the corridor stone meets oak at a stainless strip. The
  // blind above the window tables is horizontal timber, not a bare pane.
  b.box('frame',82.60,9.693,.001,6.36,.023,.004);
  for(const [a,c] of [[79.87,83.12],[83.16,86.45],[86.49,89.72]]) {
    for(let k=0;k<35;k++)
      b.box(k%3===2?'#a58461':'#b69771',(a+c)/2,2.325,.97+k*.046,c-a,.055,.029);
    b.box('#826b53',(a+c)/2,2.315,2.575,c-a,.067,.044);
  }
  for(const x of [80.80,82.85,84.90,86.95,89.0]) {
    const end=x<85.8?9.63:9.14;
    strip(b,x,(2.28+end)/2,b.ceilingHeight-.032,.057,end-2.28);
    for(const y of [4.2,7.8]) b.filmLight?.(x,y,b.ceilingHeight-.10);
  }
  // The flush cabinet between the printer and vending recess has slab
  // fronts. The long upholstered waiting bench backs on to this joinery.
  b.box('hall6Wood',79.76,4.75,0,.65,1.40,2.48);
  for(const sign of [-1,1]) b.box('hall6Wood',80.093,4.75+sign*.35,.091,.018,.687,2.38);
  b.box('#797877',79.53,8.64,.46,.15,1.78,.41);
}

export function addFilmHall6(drawing,b) {
  if (drawing.id!=='6h-1f') return;
  for(const west of [false,true]) {
    const cabs=drawing.elevators.filter(cab=>cab.label.startsWith(west?'EV#2':'EV#1'));
    if(!cabs.length)continue;
    liftHallCeiling(b,west);
    rearWindow(b,west);
    shaftWall(b,west,cabs);
    for(const cab of cabs)liftFront(b,cab);
  }
  b.centerBlock(26.29,7.13,.43,.84,2.02,.02);
  entryLounge(b);
  addHall6Review(drawing,b);h6WestFixed(b,drawing);
}
