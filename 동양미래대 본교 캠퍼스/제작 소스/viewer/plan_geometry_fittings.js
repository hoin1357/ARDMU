import {drawH6WestWaste} from './review_h6_west_waste.js';
import {drawH6LoungePrinter} from './review_h6_lounge_printer.js';
const steel = '#b3b5b2';
const graphite = '#323737';
const paper = '#efede3';
const rubber = '#373a39';

// Local horizontal axes for framed and front-facing objects. A flush item with
// no documented front gets a finish on each face so its wall can occlude one.
function panel(item, s) {
  const alongX = item.w >= item.d;
  const width = alongX ? item.w : item.d;
  const depth = alongX ? item.d : item.w;
  const point = (along, across) => alongX ? [along, across] : [across, along];
  const name = item.name;
  const faces = alongX
    ? (/북벽|북측 대리석 벽/.test(name) ? [-1] : /남벽/.test(name) ? [1] : [1, -1])
    : (/동벽|STUDY ROOM/.test(name) ? [-1] : /서벽/.test(name) ? [1] : [1, -1]);
  return {
    width, depth, faces,
    box(color, along, across, bottom, width, depth, height) {
      s.box(color, ...point(along, across), bottom, ...(alongX ? [width, depth] : [depth, width]), height);
    },
    text(label, along, across, bottom, width, height, sign, color, background) {
      const angle = alongX ? (sign > 0 ? 90 : 270) : (sign > 0 ? 0 : 180);
      s.text(label, ...point(along, across), bottom, width, height, angle, color, background);
    }
  };
}

function television(item, s) {
  const p = panel(item, s);
  const height = p.width * 9 / 16;
  p.box('#232627', 0, 0, 1.2, p.width, p.depth, height);
  for (const face of p.faces) {
    const information = item.name.includes('INFORMATION');
    const y = (p.depth / 2 + 0.006) * face;
    p.box(information ? '#30678e' : '#273136', 0, y, 1.218, p.width - 0.044, 0.012, height - 0.04);
    if (information) p.text('ⓘ  INFORMATION', 0, y + face * 0.009, 1.38, p.width * 0.8, 0.12, face, '#eff8ff');
  }
}

function board(item, s) {
  const p = panel(item, s);
  const name = item.name;
  const standing = /배너|입간판|이젤|스탠드/.test(name);
  const cabinet = /소화전|경보판/.test(name);
  const bottom = standing ? 0.23 : cabinet ? 0.47 : 1.04;
  const height = standing ? 1.24 : cabinet ? 0.85 : Math.min(1.18, p.width * 0.87);
  const depth = standing ? 0.045 : Math.min(0.09, p.depth);
  if (standing) {
    p.box(steel, 0, 0, 0.014, p.width * 0.82, p.depth * 0.90, 0.038);
    p.box(graphite, 0, 0, 0.05, 0.045, 0.05, bottom);
    s.block(0, 0, item.w * 0.85, item.d * 0.85, bottom + height);
  }
  p.box(cabinet ? steel : '#7c8584', 0, 0, bottom, p.width, depth, height);
  const title = name.includes('D-Lounge') ? 'D-Lounge'
    : name.includes('총동문회') ? '총동문회'
    : name.includes('입시지원팀') ? '원서접수처'
    : name.includes('층별 안내판') ? '층별 안내'
    : name.includes("숫자 '1'") ? '1' : '';
  for (const face of p.faces) {
    const y = (depth / 2 + 0.005) * face;
    const faceColor = /화이트보드|유리\/화이트/.test(name) ? '#eeeeea'
      : cabinet && item.color === 'red' ? '#aa514b' : s.color;
    p.box(faceColor, 0, y, bottom + 0.026, p.width - 0.052, 0.01, height - 0.052);
    if (cabinet || title) {
      if (title) p.text(title, 0, y + 0.012 * face, bottom + height * 0.57, p.width * 0.81, height * 0.22, face, '#fffaf1');
      continue;
    }
    if (/(공지|게시판|포스터)/.test(name) && !name.includes('화이트')) {
      const sheets = Math.max(1, Math.floor(p.width / 0.42));
      const pitch = p.width / (sheets + 1);
      for (let i = 1; i <= sheets; i++) {
        const x = -p.width / 2 + i * pitch;
        p.box(i % 4 === 0 ? '#e3d9c4' : paper, x, y + 0.009 * face, bottom + height * 0.32, pitch * 0.7, 0.006, height * 0.48);
      }
    }
  }
}

function artWall(item, s) {
  const p = panel(item, s);
  const name = item.name;
  if (name.includes('스트링')) {
    p.box('#edcb6b', 0, 0, 2.13, p.width, p.depth, 0.09);
    for (let i = 0; i < 23; i++) {
      const x = p.width * ((i + 0.5) / 23 - 0.5);
      p.box(i % 3 === 0 ? '#df8d9f' : '#eac757', x, -p.depth * 0.44, 0.10, 0.017, 0.017, 2.03);
      p.box(i % 3 === 0 ? '#efb3c3' : '#f3d281', x, p.depth * 0.44, 0.10, 0.017, 0.017, 2.03);
    }
    return;
  }
  if (name.includes('반아치')) {
    // The offset staves follow a half arch in its vertical plane.
    for (let i = 0; i < 18; i++) {
      const angle = Math.PI * i / 17;
      p.box('#484541', Math.cos(angle) * p.width * 0.43, 0, 0.09 + Math.sin(angle) * 1.45, p.width * 0.13, p.depth * 0.80, 0.26);
    }
    return;
  }
  const tv = name.includes('칠판');
  const highSign = name.includes('학생서비스센터');
  const neon = item.kind === 'neon_sign';
  const height = highSign ? 0.53 : neon ? 0.29 : tv ? 1.21 : 1.65;
  const bottom = highSign ? 1.96 : neon ? 1.55 : tv ? 0.91 : 0.49;
  const depth = Math.min(0.11, p.depth);
  const label = ['DO GOOD THINGS.', 'SOCIAL HUB', 'DONG YANG', 'The Way to the Future', 'INFORMATION', '학생서비스센터', '온빛마루', '1965']
    .find(value => name.includes(value));
  p.box(tv ? '#506460' : s.color, 0, 0, bottom, p.width, depth, height);
  for (const face of p.faces) {
    let y = (depth / 2 + 0.008) * face;
    if (name.includes('루버')) {
      const count = Math.ceil(p.width / 0.095);
      for (let i = 0; i < count; i++) {
        p.box('#6f8275', p.width * ((i + 0.5) / count - 0.5), y, bottom, 0.036, 0.033, height);
      }
      y += 0.023 * face;
    }
    if (label) {
      const lightText = !highSign && !neon;
      p.text(label, 0, y + face * 0.012, bottom + height * 0.36, p.width * 0.84, height * (neon ? 0.59 : 0.25), face, lightText ? '#eff2e5' : '#206557');
    } else if (tv) {
      p.box('#171e20', 0, y, bottom + 0.045, 2.15, 0.033, 1.13);
      p.box('#2c373b', 0, y + face * 0.023, bottom + 0.066, 2.10, 0.014, 1.086);
    } else if (name.includes('액자')) {
      const count = name.includes('4연작') ? 4 : 2;
      const slot = p.width / count;
      const frameWidth = slot * 0.81;
      const accents = ['#cc8d76', '#748e9b', '#cba84d', '#7d9991'];
      for (let i = 0; i < count; i++) {
        const x = -p.width / 2 + slot * (i + 0.5);
        p.box('#373736', x, y, 1.03, frameWidth, 0.03, frameWidth * 0.8);
        p.box(accents[i], x, y + face * 0.022, 1.05, frameWidth - 0.04, 0.012, frameWidth * 0.8 - 0.04);
      }
    } else if (name.includes('입체 모형')) {
      for (let i = 0; i < 6; i++) {
        const x = p.width * (i - 2.5) / 7;
        p.box('#f2eee4', x, y + face * 0.025, 1.03 + (i % 3) * 0.15, p.width * 0.13, 0.07, 0.28 + (i % 2) * 0.12);
      }
    } else if (name.includes('원형')) {
      // Narrow horizontal sections form a circular graphic in the wall plane.
      for (let i = 0; i < 20; i++) {
        const t = ((i + 0.5) / 20) * 2 - 1;
        const chord = Math.sqrt(1 - t * t);
        p.box('#d27b4a', -0.40, y, 0.73 + i * 0.07, chord * 1.4, 0.015, 0.071);
        p.box('#475150', 0.61, y + face * 0.01, 1.01 + i * 0.045, chord * 0.9, 0.019, 0.046);
      }
    }
  }
}

function kiosk(item, s) {
  const p = panel(item, s);
  const name = item.name;
  if (name.includes('배너')) return board(item, s);
  if (name.includes('발광 전시대')) {
    s.box('#9caeba', 0, 0, 0, item.w, item.d, 0.10);
    s.box('#447d9d', 0, 0, 0.10, item.w * 0.90, item.d * 0.9, 0.71);
    s.box('#94ddeb', 0, 0, 0.81, item.w, item.d, 0.085);
    s.block(0, 0, item.w, item.d, 0.89);
    return;
  }
  if (name.includes("'6'")) {
    p.box('#829297', 0, 0, 0, p.width, p.depth, 0.16);
    for (const face of [1, -1]) p.text('6', 0, face * 0.008, 0.16, p.width * 0.96, 1.69, face, '#1e61b8');
    s.block(0, 0, item.w, item.d, 1.48);
    return;
  }
  const directory = /촉지/.test(name);
  const height = directory ? 1.13 : 1.67;
  p.box(graphite, 0, 0, 0.014, p.width, p.depth, 0.065);
  p.box(s.color, 0, 0, 0.079, p.width * 0.82, p.depth * 0.71, height - 0.079);
  for (const face of p.faces) {
    const y = face * (p.depth * 0.355 + 0.011);
    p.box(directory ? '#e4e5d8' : '#293b42', 0, y, height * 0.56, p.width * 0.66, 0.022, height * 0.37);
    if (name.includes('증명발급')) {
      p.text('증명발급', 0, y + face * 0.016, height * 0.78, p.width * 0.47, 0.09, face, '#f4f5e7');
      p.box('#272c2c', 0, y, height * 0.37, p.width * 0.46, 0.025, 0.055);
    }
  }
  s.block(0, 0, item.w * 0.91, item.d * 0.85, height);
}

// V03 14.267/14.500 and V23 47.771/48.004 show the SAME registered
// receptacles: the broad steel one stands in front of the cooler, the
// smaller white one farther back, next to the wall. Move each body and
// blocker together. Offsets and sizes are estimated, not surveyed.
function hall3WestBins(item,s) {
  if(s.floorId!=='3h-1f' || item.y!==13.35)return false;
  const silver=item.x===43.35 && item.name==='은색 원통형 휴지통';
  const white=item.x===44.45 && item.name==='소형 백색 보조/배수통';
  if(!silver&&!white)return false;
  const dx=(silver?44.32:44.18)-item.x, dy=(silver?13.315:13.55)-item.y;
  const r=silver?.109:.072, base=silver?.104:.061, h=silver?.320:.230;
  const lip=silver?.004:.005, inset=silver?.026:.010, n=24;
  const at=(rr,z,k)=>[dx+rr*Math.cos(2*Math.PI*k/n),dy+rr*Math.sin(2*Math.PI*k/n),z];
  const ring=(rr,z)=>Array.from({length:n},(_,k)=>at(rr,z,k));
  // No copied labels, plumbing or new finishes. The small bin's top is
  // partly occluded: keep its inset shallow instead of inventing contents.
  s.face(s.color,ring(base,0).reverse());
  for(let k=0;k<n;k++){
    const j=(k+1)%n, a=at(r,h,k), b=at(r,h,j);
    const c=at(r-lip,h,j), d=at(r-lip,h,k);
    s.face(s.color,[at(base,0,k),at(base,0,j),b,a]);
    s.face(s.color,[a,b,c,d]);
    s.face(s.color,[d,c,at(r-lip,h-inset,j),at(r-lip,h-inset,k)]);
  }
  s.face('#424743',ring(r-lip,h-inset));
  s.block(dx,dy,2*r,2*r,h);
  return true;
}
function appliance(item, s) {
  if(drawH6WestWaste(item,s))return;
  if(hall3WestBins(item,s))return;
  const name = item.name;
  const p = panel(item, s);
  const r = Math.min(item.w, item.d) / 2;
  if(name==='D-Study 복도 끝 매입 점검함'){
    p.box('#797b73',0,0,.19,p.width,p.depth,1.74);
    for(const sign of [-1,1]){
      p.box('#a9a99d',sign*p.width*.237,.009,.219,p.width*.466,.009,1.68);
      for(const z of [.36,1.69])p.box('#747568',sign*p.width*.448,.016,z,.017,.016,.060);
    }
    for(const z of [.96,1.08])p.box('#686b64',.043,.020,z,.019,.020,.032);
    return;
  }
  if(name==='벽면 매립 도서반납 슬롯'){
    p.box('#84847e',0,0,1.01,p.width,p.depth,.59);
    p.box('#2c3031',0,-.008,1.035,p.width-.047,.008,.544);
    p.box('#474946',0,-.013,1.045,p.width-.065,.006,.055);
    return;
  }
  if (/스텐 함|소화전|분전함/.test(name) || name.includes('도서반납') && !name.includes('소화기')) {
    p.box('#adb0ac', 0, 0, 0.83, p.width, Math.min(0.09, p.depth), 0.62);
    if (name.includes('도서반납')) {
      for (const face of p.faces) p.box('#424749', 0, face * 0.05, 1.13, p.width * 0.72, 0.012, 0.062);
    }
    if (name.includes('층표지')) {
      for (const face of p.faces) p.text('6', 0, face * 0.051, 1.56, p.width * 0.66, 0.30, face, '#2b6695');
    }
    return;
  }
  if (name.includes('소화기')) {
    s.cylinder('#5d5d58', 0, 0, 0.006, r * 0.87, r * 0.87, 0.039);
    s.cylinder(s.color, 0, 0, 0.046, r * 0.57, r * 0.61, 0.36);
    s.cylinder(s.color, 0, 0, 0.406, r * 0.61, r * 0.24, 0.06);
    s.box('#60635e', 0, 0, 0.466, r * 0.93, 0.042, 0.042);
    return;
  }
  if (/휴지통|보조\/배수통/.test(name)) {
    const count = name.includes('2개') ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const y = (i - (count - 1) / 2) * item.d / count;
      s.cylinder(s.color, 0, y, 0, r * 0.90, r * 0.96, 0.55);
      s.cylinder('#424743', 0, y, 0.551, r * 0.76, r * 0.76, 0.007);
    }
    s.block(0, 0, item.w * 0.87, item.d * 0.85, 0.55);
    return;
  }
  if (/북카트/.test(name)) {
    for (const z of [0.13, 0.44, 0.77]) s.box(s.color, 0, 0, z, item.w, item.d * 0.93, 0.036);
    for (const side of [-1, 1]) p.box(s.color, side * p.width * 0.47, 0, 0.1, 0.028, p.depth, 0.77);
    s.block(0, 0, item.w, item.d, 0.87);
    return;
  }
  if (name.includes('실외기')) {
    for (let i = 0; i < 3; i++) {
      const y = item.d * ((i + 0.5) / 3 - 0.5);
      s.box('#abafab', 0, y, 0.11, item.w * 0.78, item.d * 0.26, 0.88);
      s.cylinder('#626b67', 0, y, 0.99, 0.34, 0.34, 0.03, 16);
      s.block(0, y, item.w * 0.78, item.d * 0.26, 0.99);
    }
    return;
  }
  // Low recycling bins share a carcass with distinct top apertures.
  const count = Math.max(2, Math.floor(p.width / 0.56));
  p.box(s.color, 0, 0, 0.03, p.width, p.depth, 0.80);
  for (let i = 0; i < count; i++) {
    const x = p.width * ((i + 0.5) / count - 0.5);
    p.box(graphite, x, 0, 0.832, p.width * 0.67 / count, p.depth * 0.54, 0.016);
  }
  s.block(0, 0, item.w, item.d, 0.83);
}

// V03 14.267 / V23 47.771, 48.004: the cooler faces back towards the
// lobby (+plan x). The two paddles share one recessed cup bay; the sides
// have no second tap bank. Only the registered west-corridor unit changes.
// Local profiles are estimates; retain the anchor, overall height & blocker.
function hall3Cooler(item, s) {
  const shell='#e5e5df', spout='#535d5a';
  const depth=item.w*.90, width=item.d*.69, face=depth/2;
  const recess=.078, rear=face-recess, cheek=.013;
  s.box(rubber,0,0,0,depth-.022,width-.016,.055);
  s.box(shell,0,0,.055,depth,width,.460);
  // Tray runs beyond the lip of the lower cupboard. There is no solid
  // shell behind the dispensing bay's front plane.
  s.box(shell,.010,0,.515,depth+.020,width+.010,.036);
  s.box(steel,face-.026,0,.551,.080,width-.028,.006);
  s.box(shell,-recess/2,0,.551,depth-recess,width,.250);
  // Face only, against the rear wall of the bay.
  s.box(steel,rear+.001,0,.557,.002,width-2*cheek,.243);
  for(const side of [-1,1])
    s.box(shell,face-recess/2,side*(width-cheek)/2,.551,recess,cheek,.250);
  s.box(shell,0,0,.801,depth,width,.234);
  for(const sign of [-1,1]) {
    const y=sign*width*.205, nose=rear+.043;
    s.beam(spout,[rear+.002,y,.726],[nose,y,.726],.013,12);
    s.cylinder(steel,nose,y,.698,.010,.010,.028,12);
    s.box(steel,nose-.004,y,.683,.018,.017,.021);
    s.box(shell,nose+.006,y,.652,.016,.059,.039);
  }
  s.block(0,0,item.w*.88,item.d*.88,1.03);
}
function water(item, s) {
  if(s.floorId==='3h-1f' && item.name==='백색 냉온 정수기' &&
     item.x===43.9 && item.y===13.35)return hall3Cooler(item,s);
  const p = panel(item, s);
  const width = p.width * 0.9, depth = p.depth * 0.84;
  p.box(rubber, 0, 0, 0, width, depth, 0.055);
  p.box('#e5e5df', 0, 0, 0.055, width, depth, 0.98);
  for (const face of p.faces) {
    const y = (depth / 2 + 0.007) * face;
    p.box('#535d5a', 0, y, 0.57, width * 0.63, 0.018, 0.26);
    p.box('#648ca0', -width * 0.13, y + 0.019 * face, 0.77, 0.045, 0.04, 0.04);
    p.box('#b27c6a', width * 0.13, y + 0.019 * face, 0.77, 0.045, 0.04, 0.04);
    p.box(steel, 0, y + 0.024 * face, 0.56, width * 0.63, 0.08, 0.022);
  }
  s.block(0, 0, item.w * 0.88, item.d * 0.88, 1.03);
}

function vending(item, s) {
  const p = panel(item, s);
  p.box(rubber, 0, 0, 0, p.width * 0.94, p.depth * 0.93, 0.10);
  p.box(s.color, 0, 0, 0.1, p.width, p.depth, 1.74);
  const digital = item.name.includes('터치스크린');
  for (const face of p.faces) {
    const y = face * (p.depth / 2 + 0.009);
    p.box('#263b41', -p.width * 0.075, y, 0.75, p.width * 0.70, 0.018, 0.87);
    if (!digital) {
      const wrappers = ['#577d91', '#ded6bd', '#89a890', '#b47860'];
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 4; col++) {
          p.box(wrappers[(col + row) % 4], p.width * ((col - 1.5) * 0.145 - 0.075), y + face * 0.014, 0.80 + row * 0.265, p.width * 0.098, 0.018, 0.147);
        }
      }
    }
    p.box('#303a3a', p.width * 0.36, y, 1.02, p.width * 0.105, 0.034, 0.28);
    p.box('#222e2c', 0, y, 0.32, p.width * 0.57, 0.03, 0.17);
    if (/pepsi/i.test(item.name)) p.text('pepsi.', 0, y + face * 0.02, 1.66, p.width * 0.60, 0.108, face, '#ffffff');
  }
  s.block(0, 0, item.w, item.d, 1.84);
}

function printer(item, s) {
  if(drawH6LoungePrinter(item,s))return;
  const p = panel(item, s);
  p.box('#deded8', 0, 0, 0.055, p.width, p.depth, 0.67);
  p.box('#3c4241', 0, 0, 0.725, p.width * 0.91, p.depth * 0.85, 0.105);
  p.box('#edebe4', 0, 0, 0.83, p.width, p.depth * 0.92, 0.115);
  p.box('#b9bcb8', 0, -p.depth * 0.1, 0.945, p.width * 0.72, p.depth * 0.61, 0.057);
  p.box('#464e4e', p.width * 0.24, p.depth * 0.32, 0.947, p.width * 0.25, 0.10, 0.021);
  for (const z of [0.21, 0.40]) p.box('#b6b9b4', 0, p.depth / 2, z, p.width * 0.86, 0.008, 0.013);
  s.block(0, 0, item.w, item.d, 0.94);
}

function robot(item, s) {
  const table = '#dddeda', arm = '#45494a', joint = '#363a3c';
  s.box('#737a77', 0, 0, 0.045, item.w * 0.78, item.d * 0.72, 0.08);
  s.box(table, 0, 0, 0.125, item.w * 0.88, item.d * 0.82, 0.675);
  s.box(table, 0, 0, 0.80, item.w, item.d, 0.052);
  s.cylinder(joint, -0.15, 0, 0.852, 0.118, 0.11, 0.12);
  s.cylinder(arm, -0.15, 0, 0.972, 0.074, 0.063, 0.35);
  s.cylinder(joint, -0.15, 0, 1.322, 0.09, 0.09, 0.11);
  s.box(arm, 0.008, 0, 1.344, 0.315, 0.096, 0.083);
  s.cylinder(joint, 0.17, 0, 1.292, 0.075, 0.075, 0.14);
  s.cylinder(arm, 0.17, 0, 1.154, 0.041, 0.05, 0.138);
  s.block(0, 0, item.w, item.d, 0.85);
}

// Clip 14 at 00:03.667–04.000. The walnut trough supports a mixed canopy:
// upright broad blades above arching sprays of paired, much smaller leaflets.
function studyPlanter(item,s) {
  const height=.94, rim=.027, soil=height-.035;
  s.box('veneer:#654532',0,0,.023,item.w,item.d,height-.023);
  s.box('#493d31',0,0,0,item.w-.044,item.d-.044,.023);
  // Set the soil inside the raised lip, including along both short ends.
  s.box('#494435',0,0,height,item.w-2*rim,item.d-2*rim,.006);
  for(const sign of [-1,1]){
    s.box('veneer:#73533b',0,sign*(item.d-rim)/2,height,item.w,rim,.032);
    s.box('veneer:#73533b',sign*(item.w-rim)/2,0,height,rim,item.d-2*rim,.032);
  }
  s.block(0,0,item.w,item.d,height+.032);

  const greens=['#244b26','#32582b','#446b32','#38632f','#285530'];
  function blade(base,angle,length,width,droop,tilt,color,split){
    const u=Math.cos(angle),v=Math.sin(angle);
    // Bend along the midrib and roll across it. The drooping tips remain
    // legible from eye level along the aisle, where flat blades look edge-on.
    function point(t,side=0){
      const spread=Math.sin(Math.PI*t)**.72;
      const inset=split && (t===.52||t===.78)?.42:1;
      const w=side*width*spread*inset;
      return [base[0]+u*length*t-v*w,base[1]+v*length*t+u*w,
        base[2]+width*.65*Math.sin(Math.PI*t)-droop*t*t+w*tilt-Math.abs(w)*.40];
    }
    const stations=split?[0,.13,.34,.48,.52,.60,.73,.78,.84,1]:[0,.31,.65,1];
    for(let j=1;j<stations.length;j++){
      const a=stations[j-1],b=stations[j];
      for(const side of [-1,1]){
        const contour=[point(a),point(b),point(b,side),point(a,side)];
        if(!a)contour.pop();
        if(b===1)contour.splice(2,1);
        if(side<0)contour.reverse();
        s.face(color,contour);
        // Give the underside a shallow belly so two-sided export also has
        // a physically distinct surface at grazing angles.
        const back=contour.map(([x,y,z])=>[x,y,z-.002]).reverse();
        s.face('#274c2a',back);
      }
    }
  }
  const clumps=Math.round(item.w/.24);
  for(let i=0;i<clumps;i++){
    const x=item.w*((i+.5)/clumps-.5),y=.105*Math.sin(i*2.83);
    const tall=(i%5===1||i%5===3);
    for(let k=0;k<9;k++){
      const a=i*2.17+k*2.40,u=Math.cos(a),v=Math.sin(a);
      const size=.16+.034*((3*i+k)%5);
      const z=height+.11+.050*((i+2*k)%5)+(tall&&k<4?.19:0);
      const crown=[x+u*(.05+.014*(k%4)),y+v*.07,z];
      s.beam('#375939',[x,y,soil],crown,.0036,5);
      blade(crown,a,size,size*(tall?.39:.31),size*(.26+.14*(k%4)),
        .72*Math.sin(i+1.3*k),greens[(i+k)%5],tall&&k<6);
    }
    for(let k=0;k<4;k++){
      const a=i*1.79+k*2.09,u=Math.cos(a),v=Math.sin(a);
      const length=.23+.026*((i+k)%4),lift=.16+.032*((i*3+k)%5);
      function stalk(t){return [x+u*length*t,y+v*length*t,height+.026+lift*Math.sin(t*2.66)];}
      let last=stalk(0);
      for(let j=1;j<=7;j++){
        const t=j/7,tip=stalk(t);
        s.beam('#50663c',last,tip,.0025,4);
        const size=.113*(1-.60*t);
        for(const side of [-1,1])blade(tip,a+side*.98,size,size*.21,size*.28,side*.44,greens[(i+k+2)%5],false);
        last=tip;
      }
    }
  }
}

function planter(item, s) {
  if(item.name==='진입 통로 긴 다크월넛 화단')return studyPlanter(item,s);
  const p = panel(item, s);
  const name = item.name;
  const outdoor = name.includes('소나무');
  const row = p.width > p.depth * 2;
  const pots = name.includes('화분 열');
  const count = row ? Math.max(2, Math.round(p.width / (outdoor ? 2.6 : 1.0))) : 1;
  const round = name.includes('원통') || pots;
  const height = outdoor ? 0.18 : round ? 0.45 : 0.50;
  const radius = p.depth * 0.42;
  const pot = ['green', 'white'].includes(item.color) ? '#e2e0d7' : s.color;
  if (!round) {
    p.box(outdoor ? '#aaa79b' : pot, 0, 0, 0, p.width, p.depth, height);
    p.box('#5c5442', 0, 0, height, p.width * 0.96, p.depth * 0.88, 0.015);
    s.block(0, 0, item.w, item.d, height);
  }
  for (let i = 0; i < count; i++) {
    const along = p.width * ((i + 0.5) / count - 0.5);
    const x = item.w >= item.d ? along : 0, y = item.w >= item.d ? 0 : along;
    if (round) {
      s.cylinder(pot, x, y, 0, radius * 0.76, radius, height);
      s.cylinder('#514a39', x, y, height, radius * 0.87, radius * 0.87, 0.007);
      s.block(x, y, 1.55 * radius, 1.55 * radius, height);
    }
    const stem = outdoor ? 0.72 : name.includes('야자수') ? 0.82 : 0.35;
    s.cylinder('#776b50', x, y, height, radius * 0.14, radius * 0.085, stem, 8);
    // Library street planter: one opaque, rounded mass above the original
    // stem, not individual angular leaf clusters. Other buildings are unchanged.
    if(outdoor&&s.floorId==='lib-1f'&&s.crown){
      s.crown(x,y,height+.40,1.07,1.09,1.09,i);
      continue;
    }
    const colors = ['#49664b', '#638158', '#486e53', '#718655'];
    for (let leaf = 0; leaf < 7; leaf++) {
      const angle = (leaf * 137.5 + i * 23) * Math.PI / 180;
      const reach = (outdoor ? 0.68 : radius * 0.86) * (leaf === 6 ? 0.35 : 1);
      const lx = x + Math.cos(angle) * reach, ly = y + Math.sin(angle) * reach;
      const z = height + stem * (0.59 + leaf * 0.08);
      const size = outdoor ? 0.53 : radius * 0.74;
      s.cylinder(colors[leaf % 4], lx, ly, z, size * 0.35, size, size * 0.55, 7);
      s.cylinder(colors[leaf % 4], lx, ly, z + size * 0.55, size, size * 0.10, size * 0.92, 7);
    }
  }
}

const fittings = {
  board, display_wall: artWall, neon_sign: artWall, tv_screen: television,
  kiosk, appliance, water, vending, printer, robot_arm: robot, planter
};

export function addFitting(item, shape) {
  // A restroom symbol spans an entire room on these drawings. Its entrances
  // and walls are architectural elements; there are no measured fixture points.
  fittings[item.kind]?.(item, shape);
}
