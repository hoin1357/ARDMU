// Hall 4, 6F. Independently viewed V04 06.767–07.000 and 19.767–23.000.
// Feet, pivots, play-path thresholds, glazing and fire-door behaviour are unchanged.
// The two outlines below supplement the standard font *only on these particular signs*.
// Noto Sans regular outline artwork © 2015 Google LLC, SIL Open Font License 1.1.
// https://openfontlicense.org/open-font-license-official-text/
const printOnly={"c":[123,[[[77,-3,60,-1,44,5,36,11,28,18,22,28,18,39,15,53,14,68,15,84,18,97,23,109,29,119,36,126,45,132,61,138,78,140,99,138,107,135,114,132,108,114,93,118,78,120,65,119,55,114,47,107,42,97,38,84,37,68,38,53,42,40,47,30,55,23,65,18,77,17,87,17,96,19,112,25,112,5,97,-1,88,-2]]]],",":[69,[[[49,27,45,13,40,-3,27,-33,10,-33,14,-18,18,-1,21,15,23,30,47,30]]]]};

export function addH4DenseARoofLeaf(b,d,end){
  if(d.photoRole!=='club-roof-door'||d.orient!=='H'||d.w!==1.8)return;
  const join=d.x,front=d.y-.034,ink='#d8d5ca';
  // 22.267 / 22.500: two smaller lines above 'ma', visibly attached to the
  // rotating west leaf. 21.000 / 21.500: the literal 's,' at the start of the
  // east leaf continues the second line. No invisible punctuation is invented.
  if(end<0){
    // Left-aligned to the same side of the leaf; these offsets are estimates.
    b.sign('Some people',join-.508,front,1.846,.638,.086,-90,null,ink,0,printOnly);
    b.sign('dream of succes',join-.409,front,1.731,.803,.086,-90,null,ink,0,printOnly);
  }else{
    b.sign('s,',join+.051,front,1.719,.083,.077,-90,null,ink,0,printOnly);
  }
}

export function addH4DenseAFixed(b,drawing){
  if(drawing.id!=='4h-6f')return;
  const roof=drawing.doors.find(d=>d.photoRole==='club-roof-door');
  if(roof?.orient==='H'&&roof.w===1.8){
    // 21.767: a slim silver strip remains attached to the floor when the
    // west leaf opens. Only the visible half; do not form a step or extend
    // under the latched door. Base is above the floor and top is 4.5 mm.
    const left=roof.x-roof.w/2+.007,right=roof.x-.009,edge=roof.y;
    const profile=[[-.026,.0015],[-.021,.0045],[.011,.0045],[.017,.0015]];
    for(let i=1;i<profile.length;i++){
      const [y0,s0]=profile[i-1],[y1,s1]=profile[i];
      b.face(i===2?'#a5a6a0':'#838685',[[left,edge+y0,s0],[right,edge+y0,s0],
        [right,edge+y1,s1],[left,edge+y1,s1]]);
    }
  }
  const stair=drawing.doors.find(d=>d.photoRole==='club-central-stair');
  if(!stair)return;
  // Locate the short white bay immediately north of the black stair reader.
  // The next bay is blue glass. No line of sight into the stair is changed.
  const wall=drawing.walls.find(w=>w.kind==='int'&&w.x1===stair.x&&w.x2===stair.x&&
    Math.abs(w.y1-(stair.y+stair.w/2+.40))<.015&&Math.abs(w.y2-30)<.015);
  if(!wall)return;
  const plane=wall.x1+.060,center=wall.y2-.25,foot=1.17;
  // Narrow ivory face and the rocker relief seen on the lower half of it;
  // no labels, wiring or functioning switches are inferred from the film.
  b.box('#cfcbc0',plane+.004,center,foot,.008,.078,.129);
  b.box('#e4dfd3',plane+.009,center,foot+.003,.006,.073,.123);
  b.box('#ddd8cd',plane+.013,center,foot+.022,.004,.039,.058);
  b.box('#b1aea4',plane+.015,center,foot+.026,.002,.032,.003);
}
