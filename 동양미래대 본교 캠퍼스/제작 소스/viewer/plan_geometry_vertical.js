import {addH4ClubRectRail} from './photo_h4_6f_d.js';
import {headquartersAtrium,headquartersFlight,headquartersStairHall,headquartersStairLanding} from './plan_hq_stair.js';
import {addLibraryAtrium, libraryAtrium, libraryHeadroom, libraryLandings} from './plan_library_stair.js';
import {westStair,buildWestStair} from './plan_hq_west.js';
import {addHall4OrangeCheek} from './plan_film_hall4.js';
import {h4DenseBPlate} from './review_h4_dense_b.js';
import {addH4EstimatedLowerRail,addH4EstimatedDoor} from './plan_review_h4.js';
import {addHqGroundStairEdges} from './plan_film_hqground.js';

// Plan coordinates are metres east, north and up. Rectangles start at their SW corner.
import {drawBlueFlight,drawBlueStairEnclosure,isLibraryBlueFlight} from './review_library_photo_e.js';

const STEEL = 'frame';
const DARK_STEEL = '#586469';
const ORANGE = '#bb632f';
const RISER = 0.165;
const EDGE = 0.055;

function frame(rect) {
  const horizontal = rect.dir === 'E' || rect.dir === 'W';
  const sign = rect.dir === 'W' || rect.dir === 'S' ? -1 : 1;
  const length = horizontal ? rect.w : rect.h;
  const width = horizontal ? rect.h : rect.w;
  const centerX = rect.x + rect.w / 2, centerY = rect.y + rect.h / 2;
  const point = (s, t = 0) => horizontal
    ? [centerX + sign * (s - length / 2), centerY + t]
    : [centerX + t, centerY + sign * (s - length / 2)];
  return { length, width, point, horizontal };
}

function section(b, f, start, finish, t, width, bottom, height, material) {
  const p = f.point((start + finish) / 2, t);
  const along = finish - start;
  b.box(material, p[0], p[1], bottom, f.horizontal ? along : width, f.horizontal ? width : along, height);
}

function slab(b, f, start, finish, top, material) {
  if (finish <= start) return;
  section(b, f, start, finish, 0, f.width, top - 0.2, 0.2, material);
  const p = f.point((start + finish) / 2);
  const along = finish - start;
  b.tread(p[0], p[1], f.horizontal ? along : f.width, f.horizontal ? f.width : along, top);
}

function rail(b, a, c, color = STEEL, radius = 0.027) {
  b.beam(color, a, c, radius);
}

function balustrade(b, a, c, color = STEEL) {
  const length = Math.hypot(c[0] - a[0], c[1] - a[1]);
  if (length < 0.04) return;
  const intervals = Math.max(1, Math.round(length / 1.05));
  for (let i = 0; i <= intervals; i++) {
    const t = i / intervals;
    b.cylinder(color, a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t,
      a[2] + (c[2] - a[2]) * t - 0.09, 0.023, 0.023, 1.04, 8);
  }
  const bars = color === DARK_STEEL ? [0.24,0.46,0.68,0.94] : [0.48,0.94];
  for (const h of bars) {
    rail(b, [a[0], a[1], a[2] + h], [c[0], c[1], c[2] + h], color, h < .9 && color === DARK_STEEL ? .013 : .027);
  }
  const z = Math.min(a[2], c[2]);
  b.block((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Math.abs(c[0] - a[0]) + EDGE,
    Math.abs(c[1] - a[1]) + EDGE, 1.02 + Math.abs(c[2] - a[2]), z - 0.03);
}

function linePoint(f, s, t, z) {
  return [...f.point(s, t), z];
}

function flightProfile(stair, opts) {
  const f = frame(stair);
  const start = opts.start || 0;
  const inset = opts.joinStart ? opts.turnDepth : opts.inset ?? 0.24;
  const endLanding = opts.joinEnd ? opts.turnDepth : opts.endLanding ?? Math.min(1.0, f.length * 0.23);
  const end = f.length - endLanding;
  const count = opts.count || Math.max(5, Math.round((end - inset) / 0.315));
  const rise = opts.rise ?? (opts.down ? -RISER : RISER);
  const height = start + count * rise;
  return {f,start,inset,end,count,rise,height};
}

function hall3Handrails(b, f, start, end, top) {
  // Photo 17 has one wall-side steel tube to the west and a timber cap
  // above the east guard. Both stop where the seats begin on the landing.
  for(const hand of [-1,1]){
    const t=hand*(f.width/2-.055);
    for(let i=0;i<=3;i++){
      const s=start+(end-start)*i/3, z=top*i/3;
      b.cylinder('frame',...f.point(s,t),z,.017,.017,.93,10);
    }
    const bars=hand<0?[.91]:[.24,.48,.70,.93];
    for(const h of bars){
      const cap=hand>0&&h===.93;
      rail(b,linePoint(f,start,t,h),linePoint(f,end,t,top+h),cap?'#a47b4a':'frame',cap?.039:.018);
    }
    const [x,y]=f.point((start+end)/2,t);
    b.block(x,y,.05,end-start,top+.96,0);
  }
}

function stairFlight(b, stair, opts) {
  const {f,start,inset,end,count,rise,height} = flightProfile(stair, opts);
  const width = (end - inset) / count;
  slab(b, f, 0, inset, start, opts.stone);
  for (let i = 0; i < count; i++) {
    const s = inset + width * i;
    const top = start + (i + 1) * rise;
    slab(b, f, s, s + width, top, opts.stone);
    // Photo 17: each charcoal tread has a much darker, nearly black face.
    if(opts.central3)section(b,f,s-.003,s,0,f.width,top-rise,rise,'#202022');
    // Recess the contrasting anti-slip strip into the front of each tread.
    const nose = opts.down ? s + width - 0.052 : s + 0.032;
    if (!(opts.northEntrance && opts.joinEnd) || i===0)
      section(b, f, nose, nose + 0.024, 0, f.width - 0.15, top, 0.003, opts.strip);
  }
  slab(b, f, end, f.length, height, opts.stone);
  if(opts.central3){
    hall3Handrails(b,f,inset,end,height);
    section(b,f,inset+.025,inset+.055,0,f.width-.25,RISER+.004,.003,'#c59b46');
    return height;
  }
  if(opts.hqGroundLobby){
    addHqGroundStairEdges(b,stair,{inset,end,height});
    return height;
  }
  if (opts.headquartersOpen) {
    headquartersFlight(b,f,{...opts,start,inset,end,height});
    return height;
  }
  const side = f.width / 2 - 0.045;
  // For the library's opaque cheeks preserve every old collision call; do not
  // add an open rail in front of the solid walls. Preserve old collision.
  const sideRailing=opts.libraryBlue?{cylinder(){},beam(){},block:(...a)=>b.block(...a)}:b;
  if(opts.libraryBlue)drawBlueFlight(b,f,{inset,end,start,height});
  for (const t of [-side, side]) {
    // Both outer edges of the 401 fire stair meet a wall. At 00:27.75
    // only the steel guard between the ascending and descending runs is visible.
    if ((opts.tower || opts.hall6Landing) && Math.sign(t) !== (opts.down ? 1 : -1)) continue;
    if (opts.lobby4) {
      if(t>0){addHall4OrangeCheek(b,f,f.width/2,inset,end,start,height);continue;}
      // Photo 86: the compiled continuous south partition is the outer
      // cheek. Its independent collision and finish also enclose the landing.
      continue;
    }
    // The two inner rails stop at the common landing for the 180-degree turn.
    const isInside = Math.sign(t) === opts.innerSide;
    const doorClearance = opts.northEntrance && t > 0 ? 0.71 : 0;
    if(opts.hall4Club6Inner && opts.joinEnd && isInside) {
      // V04 36.000. Change the single visible rail, not its route footprint.
      const mask={cylinder(){},beam(){},block:(...args)=>b.block(...args)};
      balustrade(mask,linePoint(f,0,t,start),linePoint(f,inset,t,start),opts.rail);
      balustrade(mask,linePoint(f,inset,t,start),linePoint(f,end,t,height),opts.rail);
      addH4ClubRectRail(b,f,t,{inset,end,start,height,count,rise});
      continue;
    }
    if(opts.northEntrance && opts.joinEnd && isInside) {
      // H4 review estimate: only the visible inner side of the low run.
      // Reuse both original collision calls exactly; add no new doorway/route.
      const collisionOnly={cylinder(){},beam(){},block:(...args)=>b.block(...args)};
      balustrade(collisionOnly,linePoint(f,0,t,start),linePoint(f,inset,t,start),opts.rail);
      balustrade(collisionOnly,linePoint(f,inset,t,start),linePoint(f,end,t,height),opts.rail);
      addH4EstimatedLowerRail(b,f,t,{inset,end,start,height,count,rise});
      continue;
    }
    if (!doorClearance && !(opts.joinStart && isInside)) {
      balustrade(sideRailing, linePoint(f, 0, t, start), linePoint(f, inset, t, start), opts.rail);
    }
    const s0=Math.max(inset,doorClearance);
    const z0=start+(height-start)*(s0-inset)/(end-inset);
    balustrade(sideRailing, linePoint(f, s0, t, z0), linePoint(f, end, t, height), opts.rail);
    if (!(opts.joinEnd && isInside)) {
      balustrade(sideRailing, linePoint(f, end, t, height), linePoint(f, f.length, t, height), opts.rail);
    }
  }
  if (!opts.joinEnd && !opts.lobby4 && !opts.sealed) {
    balustrade(sideRailing, linePoint(f, f.length - EDGE, -side, height),
      linePoint(f, f.length - EDGE, side, height), opts.rail);
  }
  return height;
}

function layout(d) {
  const stairs = d.stairs || [];
  const flights = [];
  const paired = new Set();
  const pairs = [];
  const addPair = (first, second, down) => {
    if (!stairs[first] || !stairs[second]) return;
    pairs.push({ a: stairs[first], c: stairs[second], index: first, down });
    paired.add(first); paired.add(second);
  };
  if (d.id === '4h-1f') addPair(2, 3, false);
  if (d.id === '4h-6f') addPair(1, 2, true);
  if (d.id === '1h-4f') {
    addPair(2, 1, false);
    const pair = pairs.find(p=>p.index===2);
    // 13 anti-slip nosings resolve in the straight-on 00:15.375 view.
    // The plan's common landing is as deep as one flight is wide.
    if(pair){
      // In the map both tread runs end on the same transverse line. The
      // second flight continues past it only for the flat closed-top apron.
      const frontApron=.24, topApron=1.0;
      pair.c={...pair.c,h:pair.c.h+topApron-frontApron};
      Object.assign(pair,{headquartersOpen:true,sealed:true,count:13,landingDepth:2.05});
    }
  }
  stairs.forEach((original, i) => {
    if (paired.has(i)) return;
    if(d.id==='lib-4f' && (i===1 || i===2))return; // one continuous central stair
    const central3 = d.id === '3h-1f' && i === 0;
    // The official HQ floor map shows three north–south lanes across the
    // western stairwell and a side-by-side UP/DN pair in the northern tower.
    const hqWest = d.id === '1h-4f' && i === 0;
    if(hqWest){
      flights.push({stair:{...original,...westStair},index:i,hqWest:true,down:true,sealed:true,
        count:westStair.count,rise:-westStair.rise,inset:westStair.entry,endLanding:westStair.landing});
      return;
    }
    const stair = original;
    if(stair.photoRole==='field-exit'){
      const inset=.18, count=stair.risers;
      flights.push({stair,index:i,fieldExit:true,down:true,count,inset,
        endLanding:stair.w-inset-count*stair.going,rise:stair.landingZ/count});
      return;
    }
    const hall6Landing = d.id==='6h-1f' && stair.label.includes('복도 계단');
    if(hall6Landing){
      // The 12 s east view and west photo 50 show ten visible risers to the
      // upper landing. The lower return disappears below its soffit.
      flights.push({stair,index:i,hall6Landing,down:stair.label.endsWith('하행'),
        count:10,endLanding:stair.h-.24-10*.29,sealed:true});
      return;
    }
    const lobbyEleven = d.id === '4h-1f' && i === 0;
    const towerReturn = d.id === '1h-4f' && i === 3;
    const libraryReturn = d.id === 'lib-4f' && i === 0;
    const lobby4 = d.id === '4h-1f' && i === 0;
    if(towerReturn){
      // In the filmed doorway the visitor stands on the flat vestibule
      // before the two flights split. The school map puts the first nosing
      // ~2.6 m past that door, with a ~1.5 m clear half-landing at the far end.
      const core=d.zones.find(z=>z.name.startsWith('북측 타워 계단'));
      const gap=.11, side=.10, width=(core.w-2*side-gap)/2;
      const lane={...stair,x:core.x+side,y:core.y+2.38,w:width,h:core.h-2.38-side};
      const profile={sealed:true,rail:DARK_STEEL,tower:true,count:13,endLanding:1.50};
      flights.push({...profile,stair:lane,index:i,down:true},
        {...profile,stair:{...lane,x:lane.x+width+gap},index:stairs.length,down:false});
      return;
    }
    const count = isLibraryBlueFlight(d,stair) ? stair.risers
      : central3 ? (stair.risers ?? 10) : lobbyEleven ? 11 : undefined;
    const endLanding = central3 ? stair.h-.24-count*(stair.going ?? .25) : undefined;
    flights.push({stair,index:i,down:libraryReturn || /DN|하행/.test(stair.label),count,endLanding,
      central3,lobby4,hqWest,sealed:d.id==='lib-4f'||d.id==='1h-4f'});
  });
  return { flights, pairs };
}

function turnBridge(pair) {
  const { a, c } = pair;
  const f = frame(a);
  // The depth leaves a clear turning space across both flights.
  const depth = pair.landingDepth ?? Math.min(1.05, f.length * 0.27);
  let bridge;
  if (f.horizontal) {
    const low = a.y < c.y ? a : c, high = low === a ? c : a;
    bridge = { x: a.dir === 'E' ? a.x + a.w - depth : a.x, y: low.y + low.h, w: depth, h: high.y - low.y - low.h };
  } else {
    const low = a.x < c.x ? a : c, high = low === a ? c : a;
    bridge = { x: low.x + low.w, y: a.dir === 'N' ? a.y + a.h - depth : a.y, w: high.x - low.x - low.w, h: depth };
  }
  return { depth, bridge };
}

export function planStairVoids(drawing) {
  const { flights, pairs } = layout(drawing);
  const library=libraryAtrium(drawing);
  return [...flights.map(s => s.stair), ...pairs.flatMap(p => [p.a, p.c, turnBridge(p).bridge]),
    ...(library?[library]:[]),
    ...(drawing.id==='4h-1f'?[hall4CounterLanding,...hall4RearLanding(drawing),...hall4RearDivider(drawing)]:[])]
    .filter(r => r.w > 0.001 && r.h > 0.001)
    .map(({x, y, w, h}) => ({ x, y, w, h }));
}

export function planStairCeilingHoles(drawing,stairHoles){
  const atrium=headquartersAtrium(drawing);
  if(atrium)return [...stairHoles,atrium];
  if(drawing.id==='4h-1f'){
    // The rear flight sits below the filmed dark soffit. Keep the ceiling
    // over both the flight and its common threshold landing.
    const rear=drawing.stairs.find(s=>s.photoRole==='field-exit');
    if(rear){
      const covered=[rear,...hall4RearLanding(drawing),...hall4RearDivider(drawing)];
      return stairHoles.filter(h=>!covered.some(r=>h.x===r.x&&h.y===r.y));
    }
  }
  return drawing.id==='4h-6f'?[...stairHoles,{x:9.17,y:58.5,w:7.24,h:5.79}]:stairHoles;
}

export function planStairLandings(drawing) {
  const {flights, pairs} = layout(drawing);
  function record(index, label, down, first, last) {
    const depth = last.f.length - last.end;
    // Stay clear of the end rail and its collision radius even on short landings.
    const fromEnd = Math.max(depth / 2, Math.min(0.46, depth * 0.68));
    return {index, label, down, entry: first.f.point(first.inset / 2),
      landing: last.f.point(last.f.length - fromEnd), height: last.height};
  }
  const single = flights.map(o => {
    const run = flightProfile(o.stair, o);
    const point=record(o.index, o.stair.label, o.down, run, run);
    // The middle is a lower return, not an upper stair entrance.
    if(o.hqWest)point.entry=[westStair.x+westStair.w-.96,westStair.y-.40];
    return point;
  });
  for (const {a,c,index,down,count} of pairs) {
    const turnDepth = turnBridge({a,c}).depth;
    const first = flightProfile(a, {down,count, turnDepth, joinEnd: true});
    const last = flightProfile(c, {down,count, turnDepth, joinStart: true, start: first.height});
    single.push(record(index, a.label, down, first, last));
  }
  if(drawing.id==='lib-4f')single.push(...libraryLandings(drawing));
  return single.sort((a,b) => a.index - b.index);
}

export function planStairHeadrooms(drawing, baseHeight) {
  const {flights,pairs}=layout(drawing);
  const clear=[];
  const add=(r,top)=>clear.push({x:r.x,y:r.y,w:r.w,h:r.h,top});
  const roofAt=endHeight=>Math.max(baseHeight,endHeight+2.52);
  for(const f of flights) add(f.stair,roofAt(flightProfile(f.stair,f).height));
  for(const pair of pairs) {
    if(drawing.id==='4h-6f') continue; // north stairs share the arched roof.
    const {a,c,down,count}=pair;
    const turnDepth=turnBridge(pair).depth;
    const first=flightProfile(a,{down,count,turnDepth,joinEnd:true});
    const last=flightProfile(c,{down,count,turnDepth,joinStart:true,start:first.height});
    const top=roofAt(last.height);
    const atrium=pair.headquartersOpen&&headquartersAtrium(drawing);
    for(const r of atrium?[atrium]:[a,c,turnBridge(pair).bridge]) add(r,top);
  }
  if(drawing.id==='4h-1f') add(hall4CounterLanding,roofAt(11*RISER));
  if(drawing.id==='4h-6f') {
    for(let i=0;i<archSections;i++){
      const a=archPoint(i,clubCore.west,baseHeight),c=archPoint(i+1,clubCore.west,baseHeight);
      add({x:clubCore.west,y:a[1],w:clubCore.east-clubCore.west,h:c[1]-a[1]},Math.min(a[2],c[2])-.047);
    }
  }
  if(drawing.id==='lib-4f')clear.push(libraryHeadroom(drawing));
  return clear.concat(planDeckHeadrooms(drawing));
}

function stairwellShell(b, rect, low, high, archOverhead = false, westLanding = false, roof='ceiling') {
  const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
  // Close the gap below surrounding floors. The railings follow the sloped run.
  function lining(bottom, height) {
    if (height < 0.025) return;
    for (const sign of [-1,1]) {
      if (!(westLanding && sign < 0)) b.box('wall', cx + sign * rect.w / 2, cy, bottom, 0.055, rect.h, height);
      b.box('wall', cx, cy + sign * rect.h / 2, bottom, rect.w, 0.055, height);
    }
  }
  const roomCeiling = b.ceilingHeight || 3.15;
  if (low < 0) lining(low - 0.28, -low + 0.27);
  if (archOverhead) return;
  const overhead = Math.max(roomCeiling, high + 2.52);
  lining(roomCeiling, overhead - roomCeiling);
  b.box(roof, cx, cy, overhead, rect.w, rect.h, 0.09);
}

function sealLanding(b,rect,z){
  const f=frame(rect),[x,y]=f.point(f.length-.055);
  const top=Math.max(b.ceilingHeight||3.05,z+2.52)+.09;
  const bottom=z-.21, width=f.width+.02;
  const w = f.horizontal ? .13 : width, d = f.horizontal ? width : .13;
  b.box('wall',x,y,bottom,w,d,top-bottom);
  b.block(x,y,w,d,top-bottom,bottom);
  b.box('baseboard',x,y,z,w+(f.horizontal?.021:0),d+(f.horizontal?0:.021),.11);
}

function pairOfFlights(b, pair, style, northEntrance, archOverhead, atrium) {
  const { a, c, down } = pair;
  const { depth, bridge } = turnBridge(pair);
  const f = frame(a);
  const inward = f.horizontal ? Math.sign(c.y - a.y) : Math.sign(c.x - a.x);
  const shared={...style,headquartersOpen:pair.headquartersOpen,sealed:pair.sealed,count:pair.count,down};
  const landing = stairFlight(b, a, { ...shared, joinEnd: true, turnDepth: depth, innerSide: inward, northEntrance, hall4Club6Inner:archOverhead });
  const height = stairFlight(b, c, { ...shared, start: landing, joinStart: true, turnDepth: depth, innerSide: -inward });
  if (bridge.w > 0.001 && bridge.h > 0.001) {
    b.box(style.stone, bridge.x + bridge.w / 2, bridge.y + bridge.h / 2, landing - 0.2, bridge.w, bridge.h, 0.2);
    b.tread(bridge.x + bridge.w / 2, bridge.y + bridge.h / 2, bridge.w, bridge.h, landing);
  }
  const farS = f.length - EDGE;
  const farFirst = linePoint(f, farS, -inward * (f.width / 2 - 0.045), landing);
  const second = frame(c);
  const farSecond = linePoint(second, EDGE, inward * (second.width / 2 - 0.045), landing);
  if(pair.headquartersOpen)headquartersStairLanding(b,farFirst,farSecond);
  else balustrade(b, farFirst, farSecond, style.rail);
  if(pair.sealed)sealLanding(b,c,height);
  const x = Math.min(a.x, c.x), y = Math.min(a.y, c.y);
  const bounds = { x, y, w: Math.max(a.x + a.w, c.x + c.w) - x, h: Math.max(a.y + a.h, c.y + c.h) - y };
  if(northEntrance) {
    addH4EstimatedDoor(b,c,height);
    // H4 ground-floor film 00:06–00:08: the warm-grey side wall runs
    // beside the orange rail. The two rising flights extend south of the
    // outer core's east wall, over a modelling cut in the ground slab.
    const cx=x+bounds.w/2, cy=y+bounds.h/2, lining=.075, top=b.ceilingHeight;
    b.box('stone',cx,cy,-.108,bounds.w,bounds.h,.095);
    // At y=59.50 the 2.20 m corridor doorway and sidelight end at
    // x=12.25. The surveyed NE classroom bank begins there. Its north wall
    // also closes the view beyond the southwest corner of the upper flight.
    const east=x+bounds.w, corridorEdge=12.25;
    for(const [wx,wy,w,h] of [[cx,y-lining/2,bounds.w+lining,lining],
      [east+lining/2,cy,lining,bounds.h+lining],
      [(east+corridorEdge)/2,59.50-lining/2,east-corridorEdge,lining]]){
      b.box('wall',wx,wy,-.10,w,h,top+.10);
      b.centerBlock(wx,wy,w,h,top+.10,-.10);
      b.box('baseboard',wx,wy,0,w+.009,h+.009,.103);
    }
  }
  stairwellShell(b,atrium||bounds,Math.min(0,height),Math.max(0,height),archOverhead,false,atrium?'#d1cecb':'ceiling');
}

const hall4CounterLanding={x:0.76,y:24.96,w:2.04,h:2.08};

// The two pairs of field doors are on the same landing. It also runs
// under the south side of the upper stair's landing (photo 86, 00:39).
function hall4RearLanding(drawing) {
  const s=drawing.stairs.find(stair=>stair.photoRole==='field-exit');
  if(!s)return [];
  const upper=drawing.stairs[0], toe=s.x+s.w-.18-s.risers*s.going;
  return [
    {x:s.x,y:upper.y+upper.h,w:toe-s.x,h:s.y-upper.y-upper.h},
    {x:s.x,y:hall4CounterLanding.y+hall4CounterLanding.h,w:upper.x-s.x,
      h:upper.y+upper.h-hall4CounterLanding.y-hall4CounterLanding.h},
  ];
}

function hall4RearDivider(drawing) {
  const s=drawing.stairs.find(stair=>stair.photoRole==='field-exit');
  if(!s)return [];
  const upper=drawing.stairs[0], top=s.x+s.w, toe=top-.18-s.risers*s.going;
  return [{x:toe,y:upper.y+upper.h,w:top-toe,h:s.y-upper.y-upper.h}];
}

function hall4RearApproach(b,drawing,flight){
  const {stair:s}=flight;
  const {f,inset,end,count,rise,height}=flightProfile(s,flight);
  const first=s.x+s.w-inset, toe=s.x+s.w-end;
  const left=s.y, right=s.y+s.h, top=s.x+s.w;
  slab(b,f,0,inset,0,'hall4LobbyGranite');
  for(let i=0;i<count;i++){
    const start=inset+i*s.going, z=(i+1)*rise;
    slab(b,f,start,start+s.going,z,'charcoalTile');
    section(b,f,start+s.going-.036,start+s.going-.013,0,f.width-.10,z,.003,'#b5afa1');
  }
  slab(b,f,end,f.length,height,'hall4LobbyGranite');
  section(b,f,.035,.15,0,f.width-.16,.001,.004,'#bd953f');
  for(const r of hall4RearLanding(drawing)){
    const x=r.x+r.w/2,y=r.y+r.h/2;
    b.box('hall4LobbyGranite',x,y,height-.20,r.w,r.h,.20);
    b.tread(x,y,r.w,r.h,height);
  }
  // 38.5 s shows the handrail fixed to the right edge of the sign's
  // orange divider. The second rail follows the white north wall. No
  // free-standing rail divides the fieldward flight from its landing.
  const orange='#b8653e', split=drawing.stairs[0].y+drawing.stairs[0].h;
  function panel(x0,x1,z0,z1,back=split){
    const lower=height-.20, cl=left-.008;
    b.face(orange,[[x1,cl,lower],[x0,cl,lower],[x0,cl,z0],[x1,cl,z1]]);
    b.face(orange,[[x1,cl,z1],[x0,cl,z0],[x0,back,z0],[x1,back,z1]]);
    b.face(orange,[[x0,cl,lower],[x0,back,lower],[x0,back,z0],[x0,cl,z0]]);
    b.centerBlock((x0+x1)/2,(left+back)/2,x1-x0,left-back,Math.max(z0,z1)-lower,lower);
    if(back!==split)b.face(orange,[[x0,back,lower],[x1,back,lower],[x1,back,z1],[x0,back,z0]]);
  }
  // In 38.80 s the horizontal return of the left rail is 42–52%
  // of the right rail. Its orange support ends just before the tube.
  panel(toe-1.85,toe,height+.86,height+.86,left-.085);
  panel(toe,first,height+.86,.86);
  panel(first,top,.86,.86);
  // Fill only the visible sub-floor faces where the landing drops below
  // the base of the existing north partition and upper stair.
  const upper=drawing.stairs[0], eastEnd=upper.x+upper.w;
  b.box('wall',(s.x+2.80)/2,27.04,height,.075+2.80-s.x,.075,-height);
  b.box('wall',(2.80+eastEnd)/2,split,height,eastEnd-2.80,.07,-height);
  b.centerBlock((2.80+eastEnd)/2,split,eastEnd-2.80,.07,-height,height);
  for(const side of [-1,1]){
    const y=side<0?left+.074:right-.075, edge=side<0?toe-2.45:s.x+.16;
    const hand=.88;
    rail(b,[top-.015,y,hand],[first,y,hand]);
    rail(b,[first,y,hand],[toe,y,height+hand]);
    if(edge<toe)rail(b,[toe,y,height+hand],[edge,y,height+hand]);
    if(side>0){
      for(const x of [first,toe,(toe+s.x)/2,s.x+.24]){
        const foot=x>=toe?height*(first-x)/(first-toe):height;
        b.cylinder('frame',x,y,foot,.017,.017,hand,10);
      }
    }else{
      for(const x of [first,(first+toe)/2,toe,toe-.90,toe-1.80]){
        const z=hand+height*Math.min(1,(first-x)/(first-toe))-.055;
        rail(b,[x,left-.008,z],[x,y,z],'frame',.013);
      }
    }
  }
  // Photo 86: the charcoal soffit spans the same passage as the glass
  // doors. Its pitched underside falls toward the back of the landing.
  const far=s.x+.13, lo=split, hi=right, zNear=3.12, zFar=height+2.43;
  b.face('#535653',[[far,hi,zFar],[top,hi,zNear],[top,lo,zNear],[far,lo,zFar]]);
  for(const side of [lo,hi]){
    const edge=[[far,side,zFar],[top,side,zNear],[top,side,zNear+.12],[far,side,zFar+.12]];
    b.face('#727570',side===hi?edge.reverse():edge);
  }
}

function windowCounter(b) {
  const r=hall4CounterLanding, h=11*RISER;
  const cx=r.x+r.w/2, cy=r.y+r.h/2;
  b.box('charcoalTile',cx,cy,h-0.2,r.w,r.h,0.2);
  b.tread(cx,cy,r.w,r.h,h);
  const ceiling=h+2.52;
  b.box('ceiling',cx,cy,ceiling,r.w,r.h,0.08);
  // Finish the two raised platform edges without closing the west window.
  for (const y of [r.y,r.y+r.h]) {
    const roomCeiling=b.ceilingHeight||3.18;
    b.box('wall',cx,y,roomCeiling,r.w,.075,ceiling-roomCeiling);
    if(y!==r.y){
      b.box('wall',cx,y,0,r.w,.075,h+.12);
      b.block(cx,y,r.w,.075,h+.12);
    }
  }
  balustrade(b,[2.8,27.04,h],[2.8,27.94,h]);
  b.box('oak',1.13,cy,h+.77,.46,1.94,.065);
  for (const y of [cy-.87,cy+.87]) b.box('oak',1.13,y,h,.4,.06,.77);
  for (const y of [cy-.48,cy+.47]) {
    b.box('#434442',1.69,y,h+.42,.40,.41,.054);
    // Photo 86: a clear gap under each rounded back pad and two exposed
    // rear uprights continuing to the floor. Tubing and pitch are estimates.
    const profile=[[-.158,.603],[.158,.603],[.178,.608],[.19,.624],
      [.195,.643],[.195,.816],[.19,.839],[.175,.854],[.15,.86],
      [-.15,.86],[-.175,.854],[-.19,.839],[-.195,.816],[-.195,.643],
      [-.19,.624],[-.178,.608]];
    const layer=offset=>profile.map(([v,z])=>
      [1.851+(z-.603)*.103+offset,y+v,h+z]);
    const front=layer(-.016),back=layer(.016),pad='#494b49';
    b.face(pad,front.slice().reverse()); b.face(pad,back);
    for(let i=0;i<profile.length;i++){
      const j=(i+1)%profile.length;
      b.face(pad,[front[i],front[j],back[j],back[i]]);
    }
    for(const s of [-1,1]){
      const rearJoint=[1.858,y+s*.153,h+.444];
      b.beam('frame',[1.871,y+s*.182,h+.001],rearJoint,.010,10);
      b.beam('frame',rearJoint,[1.890,y+s*.153,h+.824],.010,10);
      b.beam('frame',[1.51,y+s*.185,h+.001],
        [1.541,y+s*.158,h+.444],.011,10);
    }
    b.block(1.69,y,.40,.41,.86,h);
  }
  b.block(1.13,cy,.46,1.94,.84,h);

}

function carFace(id, cab) {
  if (id.startsWith('4h')) return 'E';
  if (id.startsWith('1h')) return 'W';
  if (id === '6h-1f') return cab.label.startsWith('EV#1') ? 'E' : 'W';
  return 'S';
}

function hall4Landing(b, f, id) {
  const [x,y] = f.point(f.length + 0.018);
  if (id === '4h-1f') {
    section(b, f, f.length + 0.045, f.length + 0.73, 0, 1.42, 0.012, 0.012, 'rubber');
    b.sign('1',x,y - f.width/2 + 0.25,1.55,0.21,0.29,0,null,'#206199');
  } else {
    const s = f.length + 0.34, width = 1.2;
    section(b, f, s-0.15,s+0.15,0,width,0.008,0.01,'#d0a63f');
    for(let row=0;row<4;row++) for(let col=0;col<16;col++) {
      const [u,v]=f.point(s+(row-1.5)*0.072,(col-7.5)*0.073);
      b.cylinder('#d6ae48',u,v,0.018,0.014,0.011,0.005,8);
    }
  }
  b.sign(id==='4h-1f'?'1':'6',x,y,2.17,0.29,0.105,0,'#202624','#efaa76');
}

function car(b, d, cab) {
  const face = carFace(d.id, cab);
  const f = frame({ ...cab, dir: face });
  const z = 2.34;
  const skin = 0.065;
  const opening = Math.min(f.width - 0.31, 1.30);
  const panel = (s1, s2, t, width, bottom, height, mat, solid = false) => {
    section(b, f, s1, s2, t, width, bottom, height, mat);
    if (!solid) return;
    const [x, y] = f.point((s1 + s2) / 2, t);
    b.block(x, y, f.horizontal ? s2 - s1 : width, f.horizontal ? width : s2 - s1, height, bottom);
  };
  // The cabin's floor is flush; its threshold and door tracks are drawn below a centimetre.
  panel(0, f.length, 0, f.width, 0.006, 0.008, '#7b7e78');
  panel(f.length - 0.13, f.length, 0, opening, 0.014, 0.006, '#bbc1bd');
  for (const dm of [0.035, 0.075]) panel(f.length - dm - 0.009, f.length - dm, 0, opening, 0.02, 0.002, DARK_STEEL);
  panel(0, f.length, 0, f.width, z, 0.07, '#c1c7c6');
  panel(0.16, f.length - 0.16, 0, f.width * 0.57, z - 0.035, 0.035, 'lamp');
  for (const side of [-1, 1]) {
    const t = side * (f.width / 2 - skin / 2);
    panel(0, f.length, t, skin, 0, z, '#a7afac', true);
    for (let k = 1; k <= 2; k++) {
      const s = (f.length / 3) * k;
      panel(s - 0.004, s + 0.004, t - side * 0.034, 0.008, 0.16, 2.09, '#758181');
    }
    const fascia = (f.width - opening) / 2;
    panel(f.length - skin, f.length, side * (opening + fascia) / 2, fascia, 0, z, '#899495', true);
  }
  if(d.id==='3h-1f'){
    // Only the shaft footprint is documented here; this building has no
    // second registered stop. Keep its hall doors closed across the tracks.
    for(const side of [-1,1])
      panel(f.length-.037,f.length-.012,side*opening/4,opening/2-.006,.016,2.114,'frame',true);
    panel(f.length-.042,f.length-.032,0,.012,.016,2.114,DARK_STEEL);
  }
  const panoramic = d.id === '4h-6f';
  // The shaft and cab have separate west faces. Mount the opaque pane just
  // behind the cab's transoms and braces, leaving the boarding side clear.
  if (panoramic) {
    panel(-0.052,-0.040,0,f.width,.245,1.865,'glass');
    panel(0, skin, 0, f.width, 0, 0.25, DARK_STEEL);
    panel(0, skin, 0, f.width, 2.10, 0.24, DARK_STEEL);
    panel(0, skin, 0, 0.037, 0.25, 1.85, DARK_STEEL);
    panel(-0.022,0.012,0,f.width,1.10,.053,DARK_STEEL);
    // The diagonal steelwork sits behind the handrail on the cabin side.
    for(const sign of [-1,1]) {
      rail(b,linePoint(f,-.035,sign*(f.width/2-.055),.25),
        linePoint(f,-.035,-sign*(f.width/2-.055),2.10),DARK_STEEL,.022);
    }
    const p = f.point(skin / 2), w = f.horizontal ? skin : f.width, h = f.horizontal ? f.width : skin;
    b.block(p[0], p[1], w, h, z, 0);
  } else {
    panel(0, skin, 0, f.width, 0, z, '#959f9e', true);
    panel(skin, skin + 0.012, 0, f.width - 0.25, 1.04, 1.08, '#bac5c6');
  }
  rail(b, linePoint(f, 0.14, -f.width / 2 + 0.15, 0.89), linePoint(f, 0.14, f.width / 2 - 0.15, 0.89));
  panel(f.length - 0.11, f.length, 0, f.width, 2.13, 0.21, '#889494');
  if (d.id.startsWith('4h')) hall4Landing(b, f, d.id);
  b.lifts.push({ ...cab, face, entrySide: face, opening });
}

const archSections = 18;
const clubCore = {west:9.17, east:16.41, south:58.5, north:64.29};
function archPoint(i,x,eave) {
  const a=Math.PI*i/archSections, {south,north}=clubCore;
  return [x, (south+north)/2-(north-south)/2*Math.cos(a), eave+1.35*Math.sin(a)];
}
function glazedArch(b) {
  // Looking east down the stair at 35–43 s, both side beams converge on
  // the crossbeam above the landing. Curved dark ribs span the stair;
  // the orange straight steel carries the barrel from the lift to the landing.
  const {west,east,south,north}=clubCore, eave=b.ceilingHeight||3.15;
  const length=east-west, width=north-south, middle=(south+north)/2;
  const point=(i,x)=>archPoint(i,x,eave);
  for(let bay=0;bay<=3;bay++){
    const x=west+bay*length/3;
    for(let i=0;i<archSections;i++)rail(b,point(i,x),point(i+1,x),DARK_STEEL,.047);
  }
  for(let i=3;i<archSections;i+=3)rail(b,point(i,west),point(i,east),DARK_STEEL,.028);
  // The gables carry a three-spoke fan above the orange crossbeam.
  for(const x of [west,east]){
    for(const i of [4,9,14])rail(b,[x,middle,eave],point(i,x),DARK_STEEL,.032);
  }
  for(let i=0;i<archSections;i++){
    const a=point(i,west),c=point(i+1,west);
    b.face('glass',[[west,a[1],a[2]+.05],[east,a[1],a[2]+.05],
      [east,c[1],c[2]+.05],[west,c[1],c[2]+.05]]);
    for(const x of [west,east])b.face('glass',[[x,a[1],eave],[x,c[1],eave],
      [x,c[1],c[2]],[x,a[1],a[2]]]);
  }
  // H-beams on the inside faces of the structural walls. At the corners
  // the crossbeam terminates against the side beam.
  const inset=.17, flange=.15, depth=.24, cx=(west+east)/2;
  for(const y of [south+inset,north-inset]){
    for(const z of [eave-depth,eave-.025])b.box(ORANGE,cx,y,z,length-.18,flange,.025);
    b.box(ORANGE,cx,y,eave-depth+.025,length-.18,.04,depth-.05);
  }
  for(const x of [west+inset,east-inset]){
    const span=width-2*inset-flange;
    for(const z of [eave-depth,eave-.025])b.box(ORANGE,x,middle,z,flange,span,.025);
    b.box(ORANGE,x,middle,eave-depth+.025,.04,span,depth-.05);
  }
}

export function addPlanVertical(drawing, builder) {
  const { flights, pairs } = layout(drawing);
  if(drawing.id==='lib-4f')addLibraryAtrium(builder,drawing);
  const style = { stone: 'stone', strip: '#66665f', rail: STEEL };
  for (const flight of flights) {
    if(flight.hqWest){buildWestStair(builder);continue;}
    if(flight.fieldExit){hall4RearApproach(builder,drawing,flight);continue;}
    const libraryBlue=isLibraryBlueFlight(drawing,flight.stair);
    const stone=libraryBlue?'#454a50':flight.hall6Landing?'hall6Granite':flight.central3||flight.lobby4?'charcoalTile':flight.tower?'#b1ab8f':style.stone;
    const strip = libraryBlue ? '#87909d' : flight.lobby4 ? '#d4d3c3' : flight.tower ? '#4b483b' : style.strip;
    const height = stairFlight(builder, flight.stair, { ...style, ...flight, stone, strip, libraryBlue,
      hqGroundLobby:drawing.id==='1h-1f'&&flight.index===0,libraryFourth:drawing.id==='lib-4f' });
    if(libraryBlue)drawBlueStairEnclosure(builder,frame(flight.stair),height);
    else stairwellShell(builder, flight.stair, Math.min(0,height), Math.max(0,height),false,flight.lobby4);
    if(flight.sealed)sealLanding(builder,flight.stair,height);
    if(flight.hall6Landing){
      const s=flight.stair, f=frame(s);
      const [x,y]=f.point(f.length-.14);
      // The outer side of each run meets the stairwell lining. Only the
      // central side carries an exposed handrail in both filmed stair halls.
      const wallX=flight.down?s.x:s.x+s.w, cy=s.y+s.h/2;
      builder.box('wall',wallX,cy,0,.055,s.h,builder.ceilingHeight);
      builder.block(wallX,cy,.055,s.h,builder.ceilingHeight);
      // Only the window-facing half-landing is visible in each return.
      const bottom=height+.16, width=s.w-.14;
      builder.box('frame',x,y,bottom,width,.042,2.13);
      builder.box('hqStairWindow',x,y-.027,bottom+.045,width-.08,.024,2.04);
      for(const at of [.51,1.18])builder.box('frame',x,y-.046,bottom+at,width-.06,.029,.041);
      if(!flight.down)section(builder,f,.247,.270,0,f.width-.10,RISER+.004,.003,'#b49644');
    }
    // Small emergency lamp on the rear wall of the fire stair beside 401.
    if(flight.tower && flight.down) {
      const f=frame(flight.stair),[x,y]=f.point(f.length-.15);
      // The two opaque recesses in the north wall establish the depth of
      // the descending lane; the solid end wall is continuous behind them.
      builder.box('frame',x,y,height+.035,.84,.055,1.58);
      builder.box('hqStairWindow',x,y-.033,height+.105,.75,.025,1.43);
      builder.box('frame',x,y,.38,.86,.05,.99);
      builder.box('hqStairWindow',x,y-.03,.43,.77,.023,.89);
      builder.box('frame',x,y-.046,.43,.028,.025,.89);
      builder.box('#62615a',x,y,-.018,.42,.04,.135);
      builder.box('#ede8c9',x,y-.025,0,.38,.018,.105);
      builder.box('#2e8a64',x,y-.037,0,.063,.012,.105);
    }
    if(flight.lobby4) {
      const f=frame(flight.stair);
      section(builder,f,0.276,0.302,0,f.width-.16,RISER+.004,.003,'#ba9c44');
      windowCounter(builder);
    }
  }
  for (const pair of pairs) {
    const pairStyle=pair.headquartersOpen?{stone:'hqStairStone',strip:'hqStairMetal',rail:STEEL}:
      {...style,stone:drawing.id==='4h-6f'&&pair.index===1?h4DenseBPlate:style.stone,strip:drawing.id==='4h-6f'&&pair.index===1?'#788181':style.strip,rail:drawing.id.startsWith('4h')?ORANGE:STEEL};
    pairOfFlights(builder,pair,pairStyle,drawing.id==='4h-1f',drawing.id==='4h-6f',pair.headquartersOpen&&headquartersAtrium(drawing));
    if(pair.headquartersOpen)headquartersStairHall(builder,drawing,pair);
  }
  if (drawing.id === '4h-6f') {
    glazedArch(builder);
    addFilmedDeck(builder,drawing);
  }
  for (const cab of drawing.elevators || []) car(builder, drawing, cab);
}

// The 6F rooftop bridge, facing north in the survey film at 00:22–00:29.
function planDeckHeadrooms(d) {
  if (d.id !== '4h-6f') return [];
  const deck=d.zones.find(z=>z.name.includes('옥상 목재 데크 브리지'));
  if (!deck) return [];
  const bands=4, bays=5, length=deck.h/bays/bands, result=[];
  for(let bay=0;bay<bays;bay++) for(let band=0;band<bands;band++){
    const t=Math.min((band+1)/bands,Math.max(band/bands,0.5));
    result.push({x:deck.x-0.34,y:deck.y+(bay*bands+band)*length,w:deck.w+0.68,
      h:length,top:2.90-0.27*4*t*(1-t)});
  }
  return result;
}

function addFilmedDeck(b, d) {
  if (d.id !== '4h-6f') return;
  const deck = d.zones.find(z => z.name.includes('옥상 목재 데크 브리지'));
  if (!deck) return;
  const west = deck.x - 0.55, east = deck.x + deck.w + 0.55;
  const south = deck.y, north = deck.y + deck.h, mid = (south + north) / 2;
  const cream = '#dedbd2', scrim = '#d1cfc9', runningRail = 2.0, top = 2.93;
  const bays = 5, span = deck.h / bays;

  // Two-sided surfaces are intentional for the opaque fabric and thin metal
  // strands; both sides of the bridge are visible from the floor overview.
  function sheet(material, corners) {
    b.face(material, corners);
    b.face(material, [...corners].reverse());
  }

  // Repeating transverse hems support the cloth. Each span sags lengthwise
  // between rods, whereas its two long edges stay clear of the side screens.
  const left = west + 0.21, right = east - 0.21;
  const fabric = '#eeeae1';
  const clothPoint = (x, start, t) => [x, start + t * span,
    top - 0.03 - 0.27 * 4 * t * (1 - t)];
  for (let bay = 0; bay < bays; bay++) {
    const start = south + bay * span;
    for (let slice = 0; slice < 8; slice++) {
      const a = slice / 8, c = (slice + 1) / 8;
      sheet(fabric, [clothPoint(left,start,a), clothPoint(right,start,a),
        clothPoint(right,start,c), clothPoint(left,start,c)]);
    }
    b.beam(cream, [west,start,top+0.01], [east,start,top+0.01], 0.026);
  }
  b.beam(cream, [west,north,top+0.01], [east,north,top+0.01], 0.026);
  for (const x of [west,east]) {
    b.box(cream, x, mid, top-0.035, 0.095, deck.h, 0.095);
    b.box(cream, x, mid, runningRail-0.035, 0.085, deck.h, 0.07);
    for (let i=0; i<=bays; i++) b.box(cream,x,south+i*span,0,0.10,0.095,top);
  }

  // On the west the translucent panels have a fine *vertical* flute. The large
  // rectangular grid is their rigid metal frame, visible against the daylight.
  b.box(cream,west,mid,0.018,0.075,deck.h,0.08);
  b.box('glass',west,mid,0.098,0.023,deck.h,runningRail-0.135);
  for (let i=1; i<Math.floor(deck.h / 0.048); i++) {
    b.box('#c7cecb',west+0.015,south+i*0.048,0.098,0.006,0.005,runningRail-0.135);
  }

  // Expanded metal on the east is truly perforated. Clip each diagonal ribbon
  // to a rectangular mesh panel, keeping the plant and roof equipment visible.
  function meshBay(start, end, low, high) {
    const length = end - start, height = high - low, slope = 1.72;
    for (const direction of [1,-1]) {
      for (let offset = -height/slope; offset < length; offset += 0.061) {
        const u0 = Math.max(0, offset), u1 = Math.min(length, offset + height/slope);
        if (u1-u0 < 0.001) continue;
        const z0 = low + (u0-offset)*slope, z1 = low + (u1-offset)*slope;
        const y0 = direction>0 ? start+u0 : end-u0;
        const y1 = direction>0 ? start+u1 : end-u1;
        const r = 0.0038;
        sheet(scrim, [[east,y0,z0-r],[east,y1,z1-r],[east,y1,z1+r],[east,y0,z0+r]]);
      }
    }
  }
  b.box(cream,east,mid,0.018,0.075,deck.h,0.08);
  for(let i=0; i<bays; i++) {
    meshBay(south+i*span+0.043,south+(i+1)*span-0.043,0.098,runningRail-0.035);
  }

  // The floor boards cross the walking direction. Round white recessed lamps
  // sit in the outermost boards, just inboard of the two gravel drains.
  const xc = deck.x + deck.w/2;
  for (let i=1; i<Math.ceil(deck.h / 0.143); i++) {
    const y=south+i*0.143;
    if(y<north-0.018) b.box('#685747',xc,y,0.001,deck.w,0.005,0.002);
  }
  for (const x of [deck.x+0.15, deck.x+deck.w-0.15]) {
    for (let i=0; i<5; i++) {
      const y=south+(i+0.5)*deck.h/5;
      b.cylinder('frame',x,y,0.002,0.048,0.048,0.008,16);
      b.cylinder('lamp',x,y,0.01,0.033,0.033,0.003,16);
    }
  }

  // Exposed angular stone chips on a charcoal-grey bed in both channels.
  // A fixed generator keeps the aggregate still when the floor is revisited.
  let seed=1741;
  const random=()=>{ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
  const tones=['#95999b','#a7a9a8','#898e91','#b1b1ab','#74797b'];
  for (const x0 of [west, deck.x+deck.w]) {
    b.box('#929596',x0+0.275,mid,0.001,0.55,deck.h,0.008);
    for(let i=0; i<370; i++){
      const x=x0+0.026+random()*0.498, y=south+0.033+random()*(deck.h-0.066);
      const r=0.011+random()*0.014, h=0.014+random()*0.015, ang=random()*Math.PI;
      const ring=Array.from({length:4},(_,k)=>{
        const a=ang+k*Math.PI/2, scale=k%2?0.72:1;
        return [x+r*Math.cos(a)*scale,y+r*Math.sin(a)*scale,0.01];
      });
      const tint=tones[Math.floor(random()*tones.length)], tip=[x-0.002,y+0.003,h];
      ring.forEach((p,k)=>b.face(tint,[p,ring[(k+1)%4],tip]));
    }
  }
}
