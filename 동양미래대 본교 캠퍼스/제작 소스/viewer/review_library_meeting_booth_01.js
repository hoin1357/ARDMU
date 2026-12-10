// Library 4F, west meeting bar. The physical 01 is the NORTH end of the row,
// not the drawing's provisional "#1" at the south window. Two filmed views
// fix that ordering and the opposing upholstered benches / broad table end.
// Widths, heights and recesses are estimates inside the existing shell.
export function drawLibraryMeetingBooth01(item, sh, wood) {
  if (sh.floorId !== 'lib-4f' || item.kind !== 'study_booth' ||
      item.x !== 8.2 || item.y !== 7.1 || item.w !== 2 || item.d !== 1.8 ||
      (item.rot || 0) !== 0 || item.name !== '반폐쇄형 칸막이 부스 #3') return false;

  // x grows toward the east aisle. The front of every new component is
  // recessed at least .35 m from the original open end at x=+1.00.
  const rear = -.92, front = .64, length = front - rear, mid = (rear + front) / 2;
  const topBottom = .72, topH = .045, width = .68;
  sh.box(wood, mid, 0, topBottom, length, width, topH);
  sh.box(wood, front - .026, 0, .018, .052, width, topBottom - .018);
  // One tight envelope per fixture. This is not a new wall at the entry.
  sh.block(mid, 0, length, width, topBottom + topH);

  // Wide, recessed lower rail and upholstered seats, not free-standing
  // dining chairs. A sloping front to each backrest keeps the seat visible.
  const seatRear = -.928, seatFront = .65, run = seatFront - seatRear;
  const seatMid = (seatRear + seatFront) / 2, outer = .832, inner = .423;
  for (const side of [-1, 1]) {
    const Y = d => side * d;
    const centre = Y((inner + outer) / 2);
    sh.box('#444a4d', seatMid - .015, Y((inner + outer) / 2 + .014), 0,
      run - .050, outer - inner - .050, .093);
    // Closed upholstered seat with a softened upper/front edge. These are
    // geometry profiles, not painted stripes or photographic textures.
    const seat = [[inner + .021,.082], [outer,.082], [outer,.438],
      [inner + .026,.438], [inner + .008,.431], [inner,.416], [inner,.102]];
    const back = [[outer-.101,.437],[outer,.437],[outer, .866],
      [outer-.014,.881],[outer-.048,.881],[outer-.063,.867]];
    const prism = points => {
      // A positive y/z polygon has its outward cap normal along +x.
      const yz = points.map(([y,z]) => [Y(y),z]);
      if (side < 0) yz.reverse();
      const a = yz.map(([y,z]) => [seatRear,y,z]);
      const b = yz.map(([y,z]) => [seatFront,y,z]);
      sh.face(sh.color, a.slice().reverse()); sh.face(sh.color, b);
      for (let i=0; i<yz.length; i++) {
        const j=(i+1)%yz.length;
        sh.face(sh.color,[a[i],a[j],b[j],b[i]]);
      }
    };
    prism(seat); prism(back);
    sh.block(seatMid, centre, run, outer - inner, .881);
  }
  return true;
}
