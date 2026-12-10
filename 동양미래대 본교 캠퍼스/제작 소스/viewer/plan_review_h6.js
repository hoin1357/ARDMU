// 6호관 1층 동측 학생 라운지: 현장 영상에 보이는 형태를 배치한 검토용 추정.
// Floor-local metres: u=east, v=north, h=up. No guessed back rooms or entrances.
// Each object keeps a named, independent placement for later visual corrections.
export const hall6Review = Object.freeze({
  study: {id:'H6-1F-EST-STUDY-01-04', u:87.10, v0:4.14, v1:9.155,
    head:2.18, top:2.88, bays:4},
  printer: {id:'H6-1F-EST-PRINT-REVEAL', back:79.472, front:80.145,
    v0:5.465, v1:7.670, head:2.11, top:2.485},
  notice: {id:'H6-1F-EST-NOTICE-RECESS', back:79.495, front:80.145,
    v0:7.710, v1:9.575, bottom:.92, top:2.52}
});
export const hall6ReviewColors=Object.freeze({
  glass:'#b1c0bb', transom:'#a8b8b1', edge:'#646b67', trim:'#a2a49c',
  hardware:'#4c524e', timber:'#c9ad8b', backing:'#b9a081', panel:'#e6e6df'
});
export function addHall6Review(drawing, b) {
  if (drawing.id !== '6h-1f') return;
  const c=hall6ReviewColors;
  const box=(mat,x,y,z,w,d,h)=>b.box(mat,x,y,z,w,d,h);
  const s=hall6Review.study, L=s.v1-s.v0, step=L/s.bays;
  // Seen: four marked bays, a perpendicular return at the vestibule and the
  // blind beyond the last bay. The west-facing line is estimated relative
  // to that return: it must clear the already-placed two-panel table and
  // bar seats. The existing partition at v=9.2 and all furniture stay put.
  const edge=.043, metal=.070;
  for(const z of [.032,s.head,s.top-.046])
    box(c.trim,s.u,(s.v0+s.v1)/2,z,metal,L,.046);
  for(let i=0;i<=s.bays;i++){
    const v=s.v1-i*step;
    box(c.edge,s.u,v,.078,metal,edge,s.top-.124);
  }
  for(let i=0;i<s.bays;i++){
    const v=s.v1-(i+.5)*step;
    // Closed presentation of the fronts (not four accessible rooms): the
    // incoming film establishes neither the interior depth nor a walk path.
    box(c.glass,s.u,v,.078,.021,step-edge-.005,s.head-.083);
    box(c.transom,s.u,v,s.head+.046,.021,step-edge-.005,s.top-s.head-.097);
    // Visible tall pull with stand-offs; do not imply a particular hinge side.
    const pull=v+step*.32;
    for(const z of [.88,1.16])
      box(c.hardware,s.u-.044,pull,z,.066,.022,.023);
    box(c.hardware,s.u-.072,pull,.87,.020,.022,.32);
    b.sign?.(String(i+1).padStart(2,'0'),s.u-.014,v,s.head+.235,.23,.105,180,null,'#f6f5ee');
  }
  b.centerBlock?.(s.u,(s.v0+s.v1)/2,.071,L+.044,s.top);
  // Printer and PC share a single opening in the footage. Keep the original
  // machine, desk, closed adjacent cabinet and chair; add the casing only.
  const p=hall6Review.printer, depth=p.front-p.back, width=p.v1-p.v0;
  const midU=(p.front+p.back)/2, midV=(p.v0+p.v1)/2, side=.058;
  box(c.timber,midU,midV,p.head,depth,width,p.top-p.head);
  for(const v of [p.v0+side/2,p.v1-side/2])
    box(c.timber,midU,v,.012,depth,side,p.head-.012);
  box(c.backing,p.back+.012,midV,.055,.024,width-2*side,p.head-.055);
  // The white board is set back from the surrounding timber, directly above
  // the existing fixed bench. Give it two side reveals and a soffit, without
  // filling the opening or placing a slab through the existing bench.
  const n=hall6Review.notice, d=n.front-n.back, w=n.v1-n.v0;
  const u=(n.front+n.back)/2, v=(n.v1+n.v0)/2;
  box(c.panel,n.back+.027,v,n.bottom+.052,.040,w-.11,n.top-n.bottom-.105);
  for(const vv of [n.v0+.0225,n.v1-.0225])
    box(c.timber,u,vv,n.bottom,d,.045,n.top-n.bottom);
  box(c.timber,u,v,n.top-.068,d,w-.09,.068);
  // Small set-back at the board base, not another full-depth bench.
  box(c.backing,n.back+.065,v,n.bottom,.13,w-.09,.052);
}
