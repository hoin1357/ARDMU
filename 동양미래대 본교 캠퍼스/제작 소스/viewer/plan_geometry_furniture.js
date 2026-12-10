import {drawH6PCChair} from './review_h6_pc_chair.js';
import {replaceHall1DenseCSign} from './review_h1_dense_c.js';
import {libraryDenseStudy4} from './review_library_dense_study4.js';
import {h6DenseCabinet} from './review_h6_dense_cabinets.js';
import {isHall3WestPhotoMat} from './review_h3_photo_c.js';
import {hall4DenseCReplacesExt} from './review_h4_dense_c.js';
import {isH6PhotoAIsland,retainH6PhotoAIslandCollider} from './photo_h6_lobby_a.js';
import { addFitting } from "./plan_geometry_fittings.js";
import {isLibraryPhotoAFurniture} from './photo_lib_onbit_a.js';
import {replaceLibraryPhotoCFurniture} from './review_library_photo_c.js';
import {isLibraryPhotoBTerminal,retainLibraryPhotoBTerminalCollider} from "./photo_lib_stair_bench_b.js";

import {drawHall1Room103Shell,isHall1Room103ChairHost} from './photo_h1_103_shell_b.js';
import {drawLibraryDeskEnds,drawReadingChair} from './review_library_photo_e.js';

import {drawLibraryCafeDrum} from './review_library_dense_cafe_drum.js';

const finishes = {
  beige: "#c9bca6", blue: "#5589aa", dark: "#363a3d", dark_wood: "#725443",
  glass: "#a7cbd3", gray: "#939596", green: "#738266", light_wood: "#d8bb8e",
  mint: "#90bfb2", navy: "#425777", orange: "#c46c3a", red: "#ad5357",
  teal: "#458e92", white: "#e9e7e0", wood: "#b38e67", yellow: "#d9af45",
};
const steel = "frame", darkSteel = "#444a4d", paper = "#e3ddd0";
const woodTones = new Set([finishes.wood, finishes.light_wood, finishes.dark_wood, "#c6a880", "#c8ad87"]);
const radians = Math.PI / 180;

// The plan stores object centres and counterclockwise rotations in a metric XY plane.
function localShape(item, builder, floorId) {
  const angle = item.rot || 0, c = Math.cos(angle * radians), s = Math.sin(angle * radians);
  let elevation = /중간참|중층/.test(item.name) ? builder.heightAt?.(item.x, item.y) || 0 : 0;
  // The HQ lounge stools are single cylinders. The lowest face of the
  // generic model is 18 mm above its origin, with no feet below it.
  if(floorId==="1h-4f" && item.name.includes("원통 스툴"))elevation-=.018;
  if(floorId==="1h-4f" && /^소화기 \((곡면 라운지|소셜허브)/.test(item.name))elevation-=.006;
  const x = (dx, dy) => item.x + dx * c - dy * s;
  const y = (dx, dy) => item.y + dx * s + dy * c;
  return {
    floorId,
    crown:builder.crown?(dx,dy,z,rx,ry,h,seed)=>builder.crown(x(dx,dy),y(dx,dy),elevation+z,rx,ry,h,seed):null,
    color: finishes[item.color] || item.color || finishes.wood,
    box(mat, dx, dy, bottom, w, d, h, rot = 0) {
      const finish = woodTones.has(mat) ? "veneer:"+mat : mat;
      builder.box(finish, x(dx, dy), y(dx, dy), elevation + bottom, w, d, h, angle + rot);
    },
    cylinder(mat, dx, dy, bottom, rb, rt, h, sides = 16) {
      builder.cylinder(mat, x(dx, dy), y(dx, dy), elevation + bottom, rb, rt, h, sides);
    },
    face(mat, points) {
      builder.face(mat, points.map(([dx,dy,z])=>[x(dx,dy),y(dx,dy),elevation+z]));
    },
    beam(mat, from, to, radius, sides) {
      const world=([dx,dy,z])=>[x(dx,dy),y(dx,dy),elevation+z];
      builder.beam(mat,world(from),world(to),radius,sides);
    },
    block(dx, dy, w, d, h, bottom = 0, rot = 0) {
      builder.block(x(dx, dy) - w / 2, y(dx, dy) - d / 2, w, d, h, elevation + bottom, angle + rot);
    },
    text(label, dx, dy, bottom, w, h, normal = 0, color = "#242b2d", bg = null) {
      builder.sign(label, x(dx, dy), y(dx, dy), elevation + bottom, w, h, normal + angle, bg, color);
    },
  };
}

function chair(sh, x, y, w, d, angle, color, seat = 0.45, armrests = false) {
  const c = Math.cos(angle * radians), s = Math.sin(angle * radians);
  const part = (mat, dx, dy, z, width, depth, h) =>
    sh.box(mat, x + dx*c - dy*s, y + dx*s + dy*c, z, width, depth, h, angle);
  for (const dx of [-w * .35, w * .35]) for (const dy of [-d * .32, d * .32]) {
    part(darkSteel, dx, dy, 0, .031, .032, seat);
  }
  part(color, 0, 0, seat - .045, w, d, .06);
  part(color, 0, d*.44, seat, w*.96, .05, armrests ? .36 : .29);
  if (armrests) for (const dx of [-w*.46, w*.46]) part(color, dx, 0, seat, .06, d*.76, .19);
  sh.block(x, y, w*.9, d*.87, seat+.25, 0, angle);
}

function monitor(sh, x, y, bottom, sign = 1, angle = 0) {
  const rad = angle*radians, c = Math.cos(rad), s = Math.sin(rad);
  const part = (mat, offset, z, w, d, h) => sh.box(mat, x-offset*s, y+offset*c, bottom+z, w,d,h,angle);
  part(steel, 0, 0, .22,.15,.019);
  part(steel, 0, .019, .045,.042,.115);
  part("#363c40", 0, .125, .48,.04,.28);
  part("#203543", sign*.023, .14, .449,.008,.245);
  part("#40454a", sign*.20, 0, .32,.105,.015);
}

function seatColor(item) {
  return /보라색 시트/.test(item.name) ? "#75627e" : finishes[item.seat_color] || finishes.dark;
}

function exhibitDesk(item, sh) {
  // The 4F film shows horizontal fluting widening toward the dark glazed inset.
  const straight = item.d - item.w, r = item.w / 2;
  function capsule(mat, radius, z, height) {
    sh.box(mat,0,0,z,radius*2,straight+.001,height);
    for (const side of [-1,1]) {
      sh.cylinder(mat,0,side*straight/2,z,radius,radius,height+.0004,32);
    }
  }
  capsule("#c4beb2",r*.72,.025,.045);
  for (let i=0;i<10;i++) {
    const radius = r*(.76+.24*Math.sin((i+1)*Math.PI/20));
    const z = .07 + i*.068;
    capsule("#d6d1c7",radius-.017,z,.068);
    capsule(sh.color,radius,z+.008,.051);
  }
  capsule(sh.color,r,.750,.038);
  capsule("#647770",r-.07,.789,.008);
  sh.block(0,0,item.w*.88,item.d*.84,.798);
  chair(sh,r+.23,0,.44,.43,-90,"#abc1a5");
}

import {addLibraryNorthReadingLamps} from './review_library_north_reading_lamps.js';

function tabletop(item, sh) {
  const {w, d, name} = item;
  if (name.includes("매트")) {
    sh.box("rubber", 0,0,.004,w,d,.012);
    sh.box(item.h3DenseEastMat ? "h3DenseEastMat" : "fabric:"+sh.color, 0,0,.016,w-.04,d-.04,.004);
    return;
  }
  if (/원형.*전시대/.test(name)) {
    exhibitDesk(item,sh);
    return;
  }
  const lampTable = name.startsWith("스탠드 조명 목재 사이드 테이블");
  const tall = /하이|바책상|바테이블/.test(name), top = lampTable ? .53 : tall ? .98 : .745;
  const len = Math.max(w,d);
  const pairs = Math.max(2, Math.ceil(len/2.35));
  const alongX = w>=d;
  // The H6 lounge observation distinguishes two adjacent wooden tops.
  // Both halves share the configured footprint, keeping the original finish.
  if (item.tabletop_join === true) {
    const half=w/2, gap=.004, radius=.036, base=top-.045;
    for (const [lo,hi] of [[-half,-gap/2],[gap/2,half]]) {
      const centers = [[hi-radius,-d/2+radius],[hi-radius,d/2-radius],
        [lo+radius,d/2-radius],[lo+radius,-d/2+radius]];
      const outline = centers.flatMap(([x,y],i)=>Array.from({length:5},(_,j)=>{
        const a=(i-1)*Math.PI/2 + j*Math.PI/8;
        return [x+radius*Math.cos(a),y+radius*Math.sin(a)];
      }));
      sh.face("veneer:"+sh.color,outline.map(([x,y])=>[x,y,top]));
      sh.face("veneer:"+sh.color,outline.slice().reverse().map(([x,y])=>[x,y,base]));
      for (let i=0;i<outline.length;i++) {
        const [x,y]=outline[i], [u,v]=outline[(i+1)%outline.length];
        sh.face("veneer:"+sh.color,[[x,y,base],[u,v,base],[u,v,top],[x,y,top]]);
      }
    }
  } else {
    sh.box(sh.color,0,0,top-.045,w,d,.045);
  }
  if(item.libraryPhotoEnds){
    drawLibraryDeskEnds(sh,item,top);
  } else if (/콘크리트 블록/.test(name)) {
    for (const f of [-.32,.32]) {
      sh.box(sh.color,alongX?f*w:0,alongX?0:f*d,0,alongX?w*.16:w*.75,alongX?d*.75:d*.16,top-.045);
    }
  } else {
    const leg = /흑색 스틸/.test(item.note||"") ? darkSteel : /목재|원목/.test(name) ? finishes.wood : steel;
    for (let i=0; i<pairs; i++) for (const side of [-1,1]) {
      const p=(i/(pairs-1)-.5)*(len-.24), q=side*(Math.min(w,d)*.5-.10);
      sh.box(leg,alongX?p:q,alongX?q:p,0,.048,.048,top-.045);
    }
  }
  sh.block(0,0,w*.97,d*.96,top);
  const seats=item.seats || [];
  const chairShape=isHall1Room103ChairHost(sh,item)?drawHall1Room103Shell:
    item.libraryPhotoSeating?drawReadingChair:chair;
  const southEntry=/^스터디룸 [45] 테이블/.test(name);
  for (let row=0; row<seats.length; row++) {
    const side = row===0 ? 1 : -1;
    for (let i=0; i<seats[row]; i++) {
      // Rooms 4 and 5 have south-facing doors centred between their near chairs.
      const spacing = row===1 && southEntry ? w + .42 : w;
      const x=((i+.5)/seats[row]-.5)*spacing;
      // These observed seats are tucked partly under the paired top.
      const fromEdge = item.tabletop_join === true ? .095 : southEntry ? .045 : .23;
      const hall6PC=drawH6PCChair(item,sh,row,i,x,side*(d/2+fromEdge),seatColor(item));
      if(!hall6PC)
        chairShape(sh,x,side*(d/2+fromEdge),.415,.40,side===1?0:180,seatColor(item),tall?.67:.45);
      if (name.includes("PC")) {
        const v=-side*d*.17;
        // V26 36.273 / 37.007 and V07 10.500: screen and keys face the
        // corrected lounge chair (+u). Turn the existing pair about the
        // midpoint between its two bases, without changing their sizes.
        if(hall6PC) monitor(sh,x-.10,v-.10,top,side,90);
        else monitor(sh,x,v,top,side);
      }
    }
  }
  if (item.window_end_seat === true) {
    chair(sh,w/2+.095,0,.415,.40,-90,seatColor(item));
  }
  if (/PC|모니터/.test(name) && !seats.some(n=>n>0)) monitor(sh,0,0,top,1,alongX?0:90);
  addLibraryNorthReadingLamps(item,sh,top);
  if (lampTable) {
    // Library 4F, 00:47–49. The metal foot and white shade sit on a low side table.
    sh.cylinder(steel,0,0,top,.112,.095,.024,20);
    sh.cylinder(steel,0,0,top+.024,.012,.012,.32,12);
    sh.cylinder("#f0e9d8",0,0,top+.344,.206,.116,.238,28);
  } else if (/양면 열람대|스탠드/.test(name)) {
    sh.box("#c9b9a0",0,0,top,alongX?w-.09:.032,alongX?.032:d-.09,.28);
  }
  if (name.includes("플랜터")) sh.box("#748264",0,0,top,alongX?w*.62:.16,alongX?.16:d*.62,.14);
}

// Review estimate: open tubing seen between the paired sofas. Retain each
// existing furniture ID, transform, cushion/top footprint and walking outline.
function onbitUnderframe(sh, dx, dy, height, width) {
  const m=steel;
  for (const i of [-1,1]) for (const j of [-1,1])
    sh.box(m,i*dx,j*dy,.004,width,width,height-.004);
  for (const i of [-1,1]) {
    sh.box(m,i*dx,0,.014,width,2*dy-width,width);
    sh.box(m,0,i*dy,height-width,2*dx-width,width,width);
  }
}

function roundTable(item, sh, onbit=false) {
  const r=item.r, collisionTop=/사이드|소파|탁자/.test(item.name) ? .49 : .73;
  // V20 06.521–07.521: the pale round top is near ottoman height.
  // The hidden base, centre, diameter and existing collision stay fixed.
  const hubLow=sh.floorId==='1h-4f' && item.name==='민트그린 원형 로우 테이블' &&
    item.x===26.3 && item.y===19.9 && r===.35;
  const top=hubLow?.435:collisionTop;
  const libraryDrum=sh.floorId==='lib-4f' && item.name==='흑색 원통 사이드 테이블 (00:31.6)' &&
    item.x===29.5 && item.y===23.35 && r===.35;
  // Room 103's window-side cafe tables have straight top edges and
  // flat rectangular feet on one slender post. Keep the three existing
  // model anchors, table height and seating; the two proportions are
  // visual estimates, not additional surveyed dimensions.
  const windowSlot=[19.2,21.5,23.8].indexOf(item.x);
  const hqCafe=sh.floorId==='1h-1f' && item.kind==='round_table' &&
    item.y===19.3 && r===.38 && windowSlot>=0 &&
    item.name===`북창 카페 테이블 + 보라색 시트 의자 #${windowSlot+1}`;
  const cafeWidth=1.84*r, cafeDepth=1.52*r;
  if(hqCafe) {
    sh.box(darkSteel,0,0,0,.438,.370,.014);
    sh.cylinder(steel,0,0,.014,.018,.018,top-.043,16);
    sh.box(sh.color,0,0,top-.029,cafeWidth,cafeDepth,.029);
  } else if(libraryDrum) drawLibraryCafeDrum(sh,r,top);
  else {
    if (onbit) onbitUnderframe(sh,r*.62,r*.56,top-.035,.018);
    else {
      sh.cylinder(darkSteel,0,0,.012,r*.53,r*.50,.048,24);
      sh.cylinder(steel,0,0,.06,.047,.043,top-(hubLow?.081:.095));
    }
    if(hubLow) sh.cylinder('#c4d39a',0,0,top-.021,r,r-.004,.021,48);
    else sh.cylinder(sh.color,0,0,top-.035,r,r,.035,32);
  }
  // Use the visible outline here rather than leaving round-table corner gaps.
  if(hqCafe) sh.block(0,0,cafeWidth,cafeDepth,top);
  else {
    sh.block(0,0,1.84*r,1.08*r,collisionTop); sh.block(0,0,1.08*r,1.84*r,collisionTop);
  }
  for (let i=0; i<(item.chairs||0); i++) {
    const a = -((item.chair_phase ?? 45)+i*360/item.chairs);
    chair(sh, Math.cos(a*radians)*(r+.24),Math.sin(a*radians)*(r+.24),.41,.39,a-90,seatColor(item));
  }
}

function stool(item, sh, onbit=false) {
  const r=item.r, tall=/하이|바테이블/.test(item.name), h=tall?.70:.43;
  if (tall) {
    sh.cylinder(darkSteel,0,0,.008,r*.74,r*.70,.04);
    sh.cylinder(steel,0,0,.048,.035,.035,h-.1);
    sh.cylinder(sh.color,0,0,h-.052,r,r,.052,24);
  } else if (onbit) {
    onbitUnderframe(sh,r*.78,r*.75,h-.085,.016);
    sh.box(sh.color,0,0,h-.085,2*r,2*r,.085);
  } else if (item.name.includes("사각")) {
    sh.box("#4a4b4a",0,0,.014,r*1.79,r*1.79,.040);
    sh.box(sh.color,0,0,.054,2*r,2*r,h-.054);
  } else sh.cylinder(sh.color,0,0,.018,r*.94,r,h-.018,24);
  sh.block(0,0,r*1.62,r*1.62,h);
}

// Some shelf banks and benches are drawn parallel to Y. s follows the long side.
function longAxis(item, sh) {
  const xLong=item.w>=item.d;
  return {
    len:Math.max(item.w,item.d), dep:Math.min(item.w,item.d), xLong,
    part(mat,s,t,z,w,d,h) { sh.box(mat,xLong?s:t,xLong?t:s,z,xLong?w:d,xLong?d:w,h); },
  };
}

function sofa(item, sh) {
  const { len,dep,xLong,part }=longAxis(item,sh), name=item.name;
  const backSide=/북향/.test(name) ? -1 : /남향/.test(name) ? 1 : /동향/.test(name) ? -1 : /서향/.test(name) ? 1 : xLong?1:-1;
  if (item.kind==='bench' && name==='남단 동측 목재 매립 벤치 알코브') {
    // Hall 4 south recess: one uninterrupted cap, with a shadowed recessed base.
    // The photos establish relative proportions, not a new surveyed seat height.
    part('#545451',0,.027,.012,len-.018,dep-.054,.373);
    part(sh.color,0,0,.385,len,dep,.055);
  } else if (item.kind==='bench' && name.includes('중앙계단 하부')) {
    // At 37.75 s the power socket is in a single closed seat face.
    part(sh.color,0,0,.009,len,dep,.417);
    part(sh.color,0,0,.426,len+.012,dep+.012,.024);
  } else if (/2단|단차형/.test(name)) {
    part(sh.color,0,0,.015,len,dep,.245);
    part(sh.color,0,backSide*dep*.22,.26,len,dep*.56,.23);
  } else if (/중간참/.test(name)) {
    const n=Math.max(2,Math.round(len/.52));
    part(steel,0,0,.30,len-.1,.075,.08);
    for (let i=0; i<n; i++) {
      const s=((i+.5)/n-.5)*len;
      part(sh.color,s,0,.41,len/n-.045,dep*.79,.065);
      part(sh.color,s,backSide*dep*.34,.475,len/n-.055,.055,.30);
    }
    for (const f of [-.39,.39]) part(steel,f*len,0,0,.07,dep*.63,.34);
  } else {
    const platform=/마루|플랫폼/.test(name), h=platform?.25:.44;
    const hasBack=item.kind==="sofa" && !/아일랜드|플랫폼|좌식 마루|빌트인 벤치/.test(name);
    const cushions=platform?1:Math.max(1,Math.round(len/.95));
    part("#545451",0,0,.015,len-.10,dep-.10,.065);
    const twoTone=name.includes("보라/회색");
    const woodBase = twoTone || /모듈 아일랜드|DONG YANG MIRAE 벽 앞/.test(name);
    const upholstered=(item.kind==="sofa"&&!platform)||name.includes("DONG YANG MIRAE 벽 앞");
    const upholstery=color=>upholstered?"fabric:"+color:color;
    part(woodBase?"#c6a880":upholstery(sh.color),0,0,.08,len,dep,h-.16);
    for (let i=0;i<cushions;i++) {
      const tone=twoTone ? (i%2?"#88868b":"#806c8f") : /모듈 아일랜드.*노랑/.test(name)?"#d4c372":sh.color;
      part(upholstery(tone),((i+.5)/cushions-.5)*len,0,h-.08,len/cushions-.012,dep,.08);
    }
    if (hasBack) {
      const backH = name.includes("하이백")?.76:.43;
      part(upholstery(sh.color),0,backSide*(dep*.5-.075),h,len,.15,backH);
    }
    if (twoTone) part(upholstery("#67646c"),0,0,h,.10,dep*.70,.17);
    if (name.includes("암체어")) for (const side of [-1,1]) {
      part(upholstery(sh.color),side*(len/2-.055),0,h,.11,dep*.76,.175);
    }
  }
  sh.block(0,0,item.w,item.d,.50);
}

function shelf(item, sh) {
  const {len,dep,part,xLong}=longAxis(item,sh), name=item.name;
  const cabinet=/수납|캐비닛/.test(name), display=/전시 진열장/.test(name), grid=/큐비|큐브|격자/.test(name);
  const height=/풀하이트|전고/.test(name)?2.4:/낮은|책자 선반/.test(name)?1.02:display?1.88:1.54;
  const writtenBays=Number(name.match(/(\d+)칸/)?.[1]);
  const writtenRows=Number(name.match(/(\d+)단/)?.[1]);
  const bays=writtenBays || (display?4:Math.max(1,Math.round(len/(grid?.68:.89))));
  const rows=writtenRows || (cabinet?1:height<1.1?2:3);
  const t=.035;
  part(sh.color,0,0,.025,len,dep,.065);
  for (let i=0;i<=bays;i++) part(sh.color,(i/bays-.5)*(len-t),0,.09,t,dep,height-.09);
  for (let i=1;i<=rows;i++) part(sh.color,0,0,.09+(height-.09)*i/rows-t,len,dep,t);
  if (cabinet) {
    for (let i=0;i<bays;i++) {
      const s=((i+.5)/bays-.5)*len;
      for (const side of [-1,1]) {
        part(sh.color,s,side*(dep/2-.01),.1,len/bays-.014,.022,height-.13);
        part(steel,s+len/bays*.32,side*(dep/2+.01),height*.5,.025,.028,.105);
      }
    }
  } else if (display) {
    for (let i=0;i<bays;i++) for (let j=0;j<rows;j++) {
      const s=((i+.5)/bays-.5)*len, z=.09+j*(height-.09)/rows;
      part(darkSteel,s,0,z,.18,.12,.04);
      part(i%2?"#b29a64":"#a4b4b9",s,0,z+.04,.14,.04,.16+(i%3)*.03);
    }
    for (const face of [-1,1]) part("glass",0,face*dep*.49,.09,len-.07,.009,height-.14);
  } else if (!/슬랫/.test(name)) {
    const spines=["#796854","#88715e","#81928a","#b4987c","#7e899e","#a87d75",paper];
    for (let i=0;i<bays;i++) for (let j=0;j<rows;j++) {
      if (grid && (i+j)%3!==0) continue;
      const bay=len/bays, start=(i/bays-.5)*len + Math.min(bay*.18,.13);
      const z=.09+j*(height-.09)/rows;
      const count=Math.max(1,Math.min(5,Math.floor(bay/.115)));
      for (let b=0;b<count;b++) {
        const h=Math.min((height-.09)/rows*.70,.19+((i+j+b)%4)*.028);
        part(spines[(2*i+3*j+b)%spines.length],start+b*.071,0,z,.062,dep*.63,h);
      }
    }
  }
  if (item.short==="01") sh.text("01",0,-dep/2-.006,height-.165,.185,.12,270,"#425456","#e5eae4");
  if (name.includes("책자 선반")) {
    const face=.5*dep+.005;
    sh.text("DMU",xLong?0:face,xLong?face:0,.84,.18,.068,xLong?90:0,"#35678d","#f1ece0");
  }
  sh.block(0,0,item.w,item.d,height);
}

function locker(item,sh) {
  const {len,dep,xLong,part}=longAxis(item,sh), n=item.count||4;
  const color=item.name.includes("연보라")?"#aa9eb5":sh.color;
  const side=item.name.includes("연보라")||item.note?.includes("동벽")?-1:1;
  part("#606e71",0,0,.045,len,dep,1.84);
  for (let i=0;i<n;i++) for (let j=0;j<5;j++) {
    const s=((i+.5)/n-.5)*len, z=.075+j*.36;
    part(color,s,side*(dep/2+.002),z,len/n-.013,.024,.35);
    part(darkSteel,s+len/n*.31,side*(dep/2+.019),z+.139,.040,.016,.057);
  }
  part(color,0,0,1.89,len+.024,dep+.020,.055);
  sh.block(0,0,xLong?len:dep,xLong?dep:len,1.94);
}

function counter(item,sh) {
  const {len,dep,xLong,part}=longAxis(item,sh);
  if (item.name.includes("라운드")) {
    part(sh.color,0,0,.07,len-dep,dep,.81);
    for (const sign of [-1,1]) {
      const pos=sign*(len-dep)/2;
      sh.cylinder(sh.color,xLong?pos:0,xLong?0:pos,.07,dep/2,dep/2,.81,32);
    }
  } else {
    part(sh.color,0,0,.065,len-.08,dep-.065,.79);
    part(sh.color,0,0,.855,len,dep,.05);
  }
  if (item.name.includes("iMac")) {
    for (const f of [-.24,.24]) monitor(sh,xLong?len*f:0,xLong?0:len*f,.905,1,xLong?0:90);
  } else if (item.name.includes("벽선반")) {
    for (const z of [1.31,1.64]) part(sh.color,0,-dep*.33,z,len-.06,dep*.32,.036);
  }
  sh.block(0,0,item.w,item.d,.89);
}

import {drawLibraryMeetingBooth01} from './review_library_meeting_booth_01.js';

function booth(item,sh) {
  const glass=item.color==="glass", arch=item.name.includes("아치"), semi=item.name.includes("반폐쇄");
  // Numbered glass booths form an east-west row. The other booths are stacked
  // north-south on the drawing and open sideways onto their aisle.
  const turn=glass?0:90, w=glass?item.w:item.d, d=glass?item.d:item.w;
  const h=semi?1.48:2.0, t=.055, frame=glass?"#343435":sh.color;
  const part=(mat,s,v,z,ww,dd,hh)=>sh.box(mat,glass?s:-v,glass?v:s,z,ww,dd,hh,turn);
  const solid=(s,v,ww,dd,hh)=>sh.block(glass?s:-v,glass?v:s,ww,dd,hh,0,turn);
  // Glass booths back onto the lounge's south wall. Recessed and semi-open
  // booths back onto the west side, except the yellow booths beside the stairs.
  const back=(glass||arch)?-1:1;
  part(glass?"#c8ad87":sh.color,0,back*(d-t)/2,0,w,t,h);
  solid(0,back*(d-t)/2,w,t,h);
  for (const side of [-1,1]) {
    const s=side*(w-t)/2;
    if (glass) {
      for (const v of [-1,1]) part(frame,s,v*(d-t)/2,0,t,t,h);
      part(frame,s,0,.045,t,d,.044);
      part(frame,s,0,h-.06,t,d,.06);
      part("glass",s,0,.09,.015,d-.058,h-.153);
    } else part(sh.color,s,0,0,t,d,h-(arch?.29:0));
    solid(s,0,t,d,h);
  }
  if (arch) {
    // Short adjoining strips trace the semicircular crown along the ceiling.
    for (let i=0;i<15;i++) {
      const x=((i+.5)/15-.5)*w, z=h-.29+.29*Math.sqrt(1-(2*x/w)**2);
      part(frame,x,0,z-.044,w/15+.001,d,.045);
    }
  } else if (!semi) part(frame,0,0,h-.05,w,d,.05);
  if (drawLibraryMeetingBooth01(item,sh,finishes.light_wood)) return;
  const deskDepth=Math.min(.44,d*.40), pos=back*(d/2-deskDepth/2-t);
  part(finishes.light_wood,0,pos,.72,w-2*t,deskDepth,.045);
  solid(0,pos,w-2*t,deskDepth,.765);
  if (item.short) sh.text(item.short,0,d/2+.008,1.75,.20,.105,90,finishes.white,darkSteel);
  if (arch && item.name.includes("숫자 2")) sh.text("2",d/2-.085,0,1.16,.19,.24,180,sh.color,"#f1ece1");
  if (item.name.includes("LED")) part("#96cfe3",0,back*(d/2-t-.015),1.58,w-.13,.025,.024);
}

const models = {
  chair(item,sh) { chair(sh,0,0,item.w,item.d,0,sh.color,.45,/암체어/.test(item.name)); },
  table:tabletop, desk:tabletop, study_table:tabletop, bar_table:tabletop, round_table:roundTable,
  stool, sofa, bench:sofa, bookshelf:shelf, locker, counter, study_booth:booth,
};

import {isPhotoPassACurtain} from './photo_h1_gallery_a.js';
import {replaceHall1ReviewFurniture} from './review_hall1.js';

import {h4PhotoFurniture,isH4PhotoVending,h4PhotoVendingCenter,h4VendingCollision} from './review_h4_photo_e.js';
import {isH6OldMural} from './review_h6_photo_e.js';
export function addPlanFurniture(drawing,builder) {
  for (const original of drawing.furniture || []) {
    if(replaceHall1DenseCSign(drawing,original,builder))continue;
    if(isH6OldMural(drawing,original))continue;
    if(isHall3WestPhotoMat(drawing,original)||hall4DenseCReplacesExt(drawing,original))continue;
    if(isLibraryPhotoAFurniture(drawing,original)||replaceLibraryPhotoCFurniture(drawing,original,builder))continue;
    if(isPhotoPassACurtain(drawing,original)||replaceHall1ReviewFurniture(drawing,original,builder))continue;
    if(h4PhotoFurniture(builder,drawing,original))continue;
    const h4Machine=isH4PhotoVending(drawing,original);
    let item = h4Machine ? {...original,x:h4PhotoVendingCenter} : original;
    // V03 07.000/07.267: only the face of the east entry mat changes.
    if(drawing.id==='3h-1f'&&item.kind==='table'&&item.name==='동측 정문 대형 현관 매트'&&item.x===52.62&&item.y===4)
      item={...item,h3DenseEastMat:true};
    // Keep the paired bins along the planter, preserve a continuous aisle
    // behind the Blue Cube seats, and pull the joined sectional clear of
    // the narrow management-room approach. Meshes and colliders move together.
    if (drawing.id==="lib-1f" && item.x===7.3 && item.name.includes("휴지통 2개")) {
      item = {...item, x:7.52, y:22.77, rot:90};
    }
    if (drawing.id==="lib-1f" && /^Blue Cube 북.*연속 라운지 벤치/.test(item.name)) {
      item = {...item, y:item.y+.68};
    }
    if (drawing.id==="lib-1f" && /^스터디룸 [45] 테이블/.test(item.name)) {
      item = {...item, y:item.y+.29};
    }
    if (drawing.id==="lib-1f" && item.kind==="study_booth" && item.name.includes("동측 매립")) {
      item = {...item, x:item.x-.20};
    }
    if (drawing.id==="1h-4f" && item.name.includes("L자형 모듈 소파")) {
      item = {...item, y:item.y-.29};
    }
    const shape=localShape(item,builder,drawing.id);
    if(libraryDenseStudy4(drawing,item,shape))continue;
    if(h6DenseCabinet(drawing,item,shape))continue;
    if(isH6PhotoAIsland(drawing,item)){retainH6PhotoAIslandCollider(item,shape);continue;}
    if(h4Machine)shape.block=()=>h4VendingCollision(builder);
    if(isLibraryPhotoBTerminal(drawing,item)){retainLibraryPhotoBTerminalCollider(item,shape);continue;}
    if(drawing.id==='lib-1f' && item.kind==='chair' &&
       (item.name==='D-Study 주 열람홀 블랙 메쉬 의자'||item.libraryPhotoChair)){
      drawReadingChair(shape,0,0,item.w,item.d,0,shape.color,.45);continue;
    }
    const render=models[item.kind] || addFitting;
    const onbit = drawing.id==="lib-4f" && (
      item.kind==="round_table" && /^대리석 원형 탁자 #[1-6]$/.test(item.name) ||
      item.kind==="stool" && /^(네이비|베이지|핑크) 사각 스툴$/.test(item.name));
    if(onbit) render(item,shape,true);
    else render(item,shape);
  }
}
