// H7 upper, separate side entrance only. This patch is downstream of h7 v18.
// X, n=-Z, height=Y in metres. Relative section estimated from original photos/video;
// does not add interior rooms, gate/door opening or any new walking collision.
export function apply(T,root) {
  const key='h7UpperSideEntranceV23';
  if(root.userData[key])return root.userData[key];
  root.updateMatrixWorld(true);
  let hall;
  root.traverse(o=>{if(o.userData.campus_id==='H7')hall=o});
  const legacy=hall?.getObjectByName('7호관 · 위쪽 옆현관과 연결 마당');
  const gone=['옆현관의 물끊기 문턱','옆현관의 닫힌 유리문 바탕','옆현관 유리 네 면',
    '옆현관 은빛 문틀','기존 옆현관 회청색 차양','옆현관 차양 하부'];
  const replaced=gone.map(n=>legacy?.children.find(o=>o.name==='7호관 · '+n));
  if(!root.userData.h7ForecourtV18?.applied||replaced.some(o=>!o?.isMesh||!o.visible))
    return {applied:false,reason:'Missing registered v18/v22 upper side entrance; no mutation'};

  const parent=new T.Group(); parent.name='7호관 · 위쪽 옆문 입체 차양과 들어간 유리 출입구';
  parent.userData={dmuExteriorPatch:true,reviewId:key,component_role:'survey_exterior'};
  parent.matrix.copy(hall.matrixWorld).invert(); parent.matrixAutoUpdate=false;
  const stock=new Map();
  const palette={
    neutral:'#aab1b1', edge:'#bac2c2', seams:'#838f93', soffit:'#747972',
    beam:'#7e8685', plaster:'#bdbcb0', bevel:'#c9c8bd', joint:'#777c76',
    jamb:'#898c7e', aluminum:'#a2aaa1', rubber:'#383f39', glass:'#50655f',
    shadowGlass:'#3d514a', shadow:'#50544b', cavity:'#69695a', floor:'#959085',
    tiled:'#a29d92', grout:'#7d776b'
  };
  const material=(id)=>{
    if(!stock.has(id)){
      const glass=/glass/i.test(id);
      stock.set(id,new T.MeshStandardMaterial({name:glass?'옆출입문 유리 '+id:id,color:palette[id],
        side:T.DoubleSide,roughness:glass?.42:.86,transparent:glass,opacity:glass?(id==='glass'?.50:.66):1,
        depthWrite:!glass,metalness:/edge|aluminum/.test(id)?.12:0}));
    }
    return stock.get(id);
  };
  const bins=new Map();
  function quad(name,mat,a,b,c,d){
    const k=name+'#'+mat;
    if(!bins.has(k))bins.set(k,{name,mat,xyz:[]});
    const dst=bins.get(k).xyz;
    for(const q of [a,b,c,a,c,d])dst.push(q[0],q[2],-q[1]);
  }
  function prism(name,mat,r,h0,h1){
    const a=r.map(p=>[...p,h0]),b=r.map(p=>[...p,h1]);
    quad(name,mat,a[3],a[2],a[1],a[0]);quad(name,mat,b[0],b[1],b[2],b[3]);
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(name,mat,a[i],a[j],b[j],b[i]);}
  }
  function rect(name,mat,x0,x1,a,b,lo,hi){prism(name,mat,[[x0,a],[x1,a],[x1,b],[x0,b]],lo,hi);}
  const deck=22.214,sill=22.236,header=24.187,soffit=24.337,fasciaHi=24.680;
  // The curtain ribbon above is slightly skewed from the brick return. Door
  // glass is behind its panel nose, rather than floating over the old facade.
  const glassX=n=>-156.1835+.1550*(n-148)-.090;
  const wallX=n=>-156.6997+.1705*(n-148);
  const brickN=x=>149.23+(x+156.49)*(.28/7.62)-.038;
  const left=146.04,right=149.154,outerLeft=145.36;
  const nose=-154.527, edgeRight=brickN(nose)+.024;
  function doorBand(name,mat,a,b,h0,h1,d0,d1){
    prism(name,mat,[[glassX(a)+d0,a],[glassX(a)+d1,a],[glassX(b)+d1,b],[glassX(b)+d0,b]],h0,h1);
  }
  function pane(name,mat,a,b,h0,h1,depth=0){
    quad(name,mat,[glassX(a)+depth,a,h0],[glassX(b)+depth,b,h0],
      [glassX(b)+depth,b,h1],[glassX(a)+depth,a,h1]);
  }
  function wallPlane(name,mat,n,x0,x1,lo,hi){quad(name,mat,[x0,n,lo],[x1,n,lo],[x1,n,hi],[x0,n,hi]);}

  // Only the shallow, shadowed reveal seen in the glass. The original outer
  // wall is kept entirely and conceals the unobserved space behind this pocket.
  // The backing is 0.38–0.43 m behind the panes, not flush with them.
  quad('유리 뒤 한 뼘 들어간 현관의 어두운 뒤면','shadow',
    [wallX(left)+.018,left,sill],[wallX(right)+.018,right,sill],
    [wallX(right)+.027,right,soffit],[wallX(left)+.027,left,soffit]);
  wallPlane('유리 뒤 왼편의 짧은 벽선','cavity',left,wallX(left)+.026,glassX(left)+.028,sill,header);
  wallPlane('유리 뒤 오른편 벽돌 접점의 그림자','shadow',right,wallX(right)+.026,glassX(right)+.047,sill,header);
  prism('옆문 아래의 이어진 문턱 안쪽','floor',
    [[wallX(left)+.024,left],[glassX(left)+.635,left],[glassX(right)+.635,right],[wallX(right)+.024,right]],deck-.041,sill);
  // Pale tile inset at the threshold, not a floating slab or raised step.
  const tilesX1=nose+.155,tilesX0=-156.065, t0=145.833,t1=brickN(nose+.065)-.022;
  rect('문 앞 흰 회색 타일 참','tiled',tilesX0,tilesX1,t0,t1,deck+.002,deck+.024);
  for(let x=tilesX0+.31;x<tilesX1-.045;x+=.32)
    rect('타일 참의 얇은 가로 줄눈','grout',x-.006,x+.006,t0,t1,deck+.0241,deck+.028);
  for(let n=t0+.33;n<t1-.04;n+=.35)
    rect('타일 참의 얇은 세로 줄눈','grout',tilesX0,tilesX1,n-.006,n+.006,deck+.0241,deck+.028);

  // Squared light-colored left reveal. In the lower photo the overhang and
  // the pier are separated in silhouette; there is no matching free post
  // on the brick side. The plate edge abuts brick at that end.
  const jambFront=nose-.33;
  const backL=wallX(left)-.02;
  rect('난간 끝 위로 올라가는 연회색 사각 기둥','plaster',jambFront-.29,jambFront,145.73,146.10,deck-.021,soffit+.012);
  prism('왼쪽 기둥에서 후퇴한 문틀까지의 벽면','plaster',
    [[backL,145.82],[jambFront-.29,145.82],[jambFront-.29,146.105],[backL,146.105]],deck-.012,soffit+.010);
  rect('왼쪽 기둥 옆 모서리 접힘','bevel',jambFront+.001,jambFront+.013,145.73,145.755,deck+.018,soffit-.02);
  rect('기둥과 난간 끝의 수직 맞댐','joint',jambFront+.007,jambFront+.015,146.079,146.10,deck+.029,soffit-.016);
  doorBand('벽돌 쪽 금속 좁은 마감','jamb',right-.037,right+.050,sill,soffit,-.027,.062);

  // Four divisions (two center door leaves + side glazing), an inset gasket,
  // pull rails, low kicks and header strip; glass stays closed but transmits.
  const bay=[left+.047,146.66,147.50,148.34,right-.035];
  for(let i=0;i<bay.length-1;i++){
    const a=bay[i]+.031,b=bay[i+1]-.031;
    pane('옆현관 투과 유리 '+(i+1),i===3?'shadowGlass':'glass',a,b,sill+.13,header-.044);
    doorBand('옆문 유리의 낮은 하부 보호틀','jamb',a,b,sill+.015,sill+.14,-.022,.031);
    if(i===1||i===2){
      doorBand('양쪽 문짝의 은회색 수평 손잡이','aluminum',a+.095,b-.061,23.206,23.246,.073,.090);
      doorBand('손잡이받침','jamb',a+.099,a+.132,23.198,23.257,.032,.082);
      doorBand('손잡이받침','jamb',b-.095,b-.063,23.198,23.257,.032,.082);
    }
  }
  for(const n of bay){
    doorBand('옆문 세로 프레임의 유리 고무 홈','rubber',n-.033,n+.033,sill,header,-.017,.027);
    doorBand('옆문 문짝의 돌출 금속 세로틀','aluminum',n-.024,n+.024,sill,header,.020,.065);
  }
  for(const h of [sill+.054,header-.040])
    doorBand('옆문의 돌출 금속 가로틀','aluminum',left+.01,right-.01,h-.026,h+.026,.023,.071);
  doorBand('유리문과 상부 차양 사이의 안쪽 물림','beam',left-.015,right+.044,header-.008,soffit+.005,-.044,.102);
  const glassOutside=n=>glassX(n)+.135;
  rect('차양 아래 문보다 앞쪽의 안으로 접힌 음영띠','shadow',nose-.24,nose-.20,146.098,edgeRight-.026,soffit-.018,soffit+.018);

  // Folded aluminum fascia from two independent views. The solid top and
  // underside are separated by a perimeter box section, not an opaque block
  // in front of the door. Panel seams are actual reveals, not painted lines.
  const roof=[
    [wallX(outerLeft)-.039,outerLeft],[nose,outerLeft],
    [nose,edgeRight],[wallX(right)-.035,brickN(wallX(right))+.024]
  ];
  prism('차양 건물 접점까지 닿는 불투명 윗판','neutral',roof,fasciaHi-.032,fasciaHi);
  prism('옆현관 차양 밑면 반환 패널','soffit',
    [[glassOutside(outerLeft)-.052,outerLeft+.034],[nose-.029,outerLeft+.034],
     [nose-.029,edgeRight-.020],[glassOutside(right)-.052,brickN(glassOutside(right))+.006]],
    soffit+.001,soffit+.020);
  rect('옆문 차양 앞면의 숨은 조인트 바탕','seams',nose-.038,nose-.022,outerLeft,edgeRight,soffit+.017,fasciaHi-.018);
  const span=edgeRight-outerLeft,cuts=[outerLeft,outerLeft+span*.33,outerLeft+span*.682,edgeRight];
  for(let i=0;i<cuts.length-1;i++)
    rect('차양 전면의 접힌 금속 판재 '+(i+1),'neutral',nose-.022,nose,
      cuts[i]+(i===0?0:.008),cuts[i+1]-(i===2?0:.008),soffit+.048,fasciaHi-.034);
  for(const [id,h0,h1] of [['윗 코핑',fasciaHi-.035,fasciaHi+.004],['아래 물끊기',soffit+.002,soffit+.035]])
    rect('회청색 앞 차양 '+id,'edge',nose-.041,nose+.017,outerLeft-.012,edgeRight+.014,h0,h1);
  const sideA=wallX(outerLeft)+.06;
  rect('하부에서도 보이는 차양 측면 가로판','neutral',sideA,nose-.019,outerLeft,outerLeft+.036,soffit+.035,fasciaHi-.031);
  rect('차양 좌측 끝의 접힌 모서리','edge',sideA,nose-.014,outerLeft-.008,outerLeft+.038,soffit+.004,soffit+.035);
  for(const h of [soffit+.016,fasciaHi-.023]){
    const n=brickN(nose-.02);
    prism('벽돌과 차양이 붙는 곳의 얇은 마감띠','beam',
      [[glassOutside(right)-.11,brickN(glassOutside(right))-.033],[nose-.02,n-.033],
       [nose-.02,n+.024],[glassOutside(right)-.11,brickN(glassOutside(right))+.024]],h-.014,h+.014);
  }

  let triangles=0;
  for(const {name,mat,xyz} of bins.values()){
    if(!xyz.every(Number.isFinite))throw Error('Nonfinite H7 side geometry');
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.computeVertexNormals();g.computeBoundingBox();
    const m=new T.Mesh(g,material(mat));m.name='7호관 · '+name;
    m.userData={...parent.userData,부위:m.name,observationalEstimate:true};
    parent.add(m);triangles+=xyz.length/9;
  }
  for(const m of replaced)m.visible=false;
  hall.add(parent);
  root.updateMatrixWorld(true);
  return root.userData[key]={applied:true,parts:parent.children.length,triangles,retired:gone,
    sample:'20261204_161443 3.5–8.5 s, below/front #38 #39 #41',estimated:true,
    physicalOpening:false,walkCollisionChanged:false,indoorChanged:false,
    glTF:{realTransparentPanes:4,nominalOpacity:[.5,.66]},
    pose:{nose,xAtCenter:glassX(148),top:fasciaHi,underside:soffit,landingHeight:deck,north:[outerLeft,edgeRight]}};
}

