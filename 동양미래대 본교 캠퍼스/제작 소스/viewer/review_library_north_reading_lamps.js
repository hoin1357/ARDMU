// Four distinct shades are visible toward the east end, with the stair behind
// the north glazing. Slot positions on the registered seven-seat table and
// all dimensions are estimates. Do not repeat onto the other three seats.
export function addLibraryNorthReadingLamps(item,sh,top) {
  if (sh.floorId !== 'lib-4f' || item.kind !== 'study_table' ||
      item.name !== '북측 유리벽 열람대 (7석)' || item.x !== 21.6 ||
      item.y !== 9.15 || item.w !== 7.2 || item.d !== .65 ||
      item.seats?.[0] !== 0 || item.seats?.[1] !== 7 || (item.rot || 0) !== 0) return;

  // As on the neighbouring filmed desk: a low circular foot, thin stem,
  // and tapered, open lampshade. No extra light source or walk obstacle.
  const silver = 'frame', shade = '#f0e9d8', y = .095;
  const pitch = item.w / 7, n = 24;
  for (let slot = 0; slot < 4; slot++) {
    const x = slot * pitch;
    sh.cylinder(silver,x,y,top,.069,.069,.009,24);
    sh.cylinder(silver,x,y,top+.009,.069,.052,.013,24);
    sh.cylinder(silver,x,y,top+.022,.005,.005,.285,12);
    const ring = (i,r,z) => {
      const a = i * Math.PI * 2 / n;
      return [x + r*Math.cos(a), y + r*Math.sin(a), top + z];
    };
    // Double-walled 3 mm shell rather than a solid cone with filled ends.
    for (let i = 0; i < n; i++) {
      const j = (i+1)%n;
      const rimAt = k=>[ring(k,.159,.218),ring(k,.085,.425),
        ring(k,.082,.425),ring(k,.156,.218)];
      const a = rimAt(i), b = rimAt(j);
      for (let k = 0; k < 4; k++) {
        const next = (k+1)%4;
        sh.face(shade,[a[k],b[k],b[next],a[next]]);
      }
    }
    // A minimal spoke pair connects the supported shade to its stem. Its
    // hidden structure is not used as evidence for measured fixture identity.
    for (const sign of [-1,1])
      sh.beam(silver,[x,y,top+.305],[x+sign*.121,y,top+.314],.0016,6);
  }
}
