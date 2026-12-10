// Library 1F: photo review of D-Study and the Blue Cube. All lengths are
// visual estimates in plan metres, not surveyed measurements.
export function drawLibraryLamp(b,d) {
  const east=d.w>d.d,L=Math.max(d.w,d.d)-.20,seg=L*.47;
  const xyz=(along,side,z)=>[d.x+(east?along:-side),d.y+(east?side:along),z];
  for(const n of [-.25,.25]){
    const mid=L*n; const lo=mid-seg/2,hi=mid+seg/2;
    // The close end at V14 00:12 has a flat narrow cap, a wide lower lip,
    // tapered end planes, and two dark stems with round feet.
    for(const a of [mid-.37*seg,mid+.37*seg]){
      const [x,y]=xyz(a,0,0);
      b.cylinder('#303132',x,y,.745,.032,.032,.009,12);
      b.cylinder('#313233',x,y,.754,.016,.015,.225,12);
    }
    const beneath=.970,base=.991,lip=1.005,cap=1.266;
    b.box('#383b3b',...xyz(mid,0,beneath),east?seg:.104,east?.104:seg,base-beneath);
    const profile=[[-.094,base],[.094,base],[.094,lip],[.044,cap],[-.044,cap],[-.094,lip]];
    const rings=[lo,hi].map(s=>profile.map(([t,z])=>xyz(s,t,z)));
    b.face('#d4d1c5',rings[0].slice().reverse()); b.face('#d4d1c5',rings[1]);
    for(let i=0;i<6;i++){const j=(i+1)%6;
      b.face(i===0?'#53514b':i===3?'#b7b5a8':i===2||i===4?'#e8e5d7':'#a4a496',
        [rings[0][i],rings[0][j],rings[1][j],rings[1][i]]);
    }
  }
}
export function drawLibraryDeskEnds(s,item,top) {
  const w=item.w,d=item.d;
  // Aisle-facing ends of all three central desks are visible at 00:18.
  // Equal shoulders on the far ends are estimates; no enclosed footwells.
  for(const sign of [-1,1]){
    s.box(s.color,0,sign*(d/2-.027),.009,w-.008,.050,top-.054);
    s.box('#554032',0,sign*(d/2-.028),.007,w-.024,.044,.022);
  }
  for(const side of [-1,1])s.box('frame',side*(w*.5-.10),0,0,.048,.048,top-.045);
}
export function drawReadingChair(s,cx,cy,w,d,angle,color,seat=.45) {
  const a=angle*Math.PI/180,C=Math.cos(a),S=Math.sin(a);
  const p=(x,y,z)=>[cx+x*C-y*S,cy+x*S+y*C,z];
  const box=(m,x,y,z,l,t,h,rot=0)=>s.box(m,...p(x,y,z),l,t,h,angle+rot);
  const beam=(m,x,y,z,X,Y,Z,r,n=6)=>s.beam(m,p(x,y,z),p(X,Y,Z),r,n);
  const cyl=(m,x,y,z,rb,rt,h,n=10)=>s.cylinder(m,...p(x,y,z),rb,rt,h,n);
  // The caster base and arms are visible; the count of hidden spokes and
  // backs is conventional, not a new count of occupied positions.
  const dark='#393b3b',rubber='#2b2b2c',uphol='#3b3b3c';
  cyl(dark,0,0,.069,.022,.029,seat-.089,10);
  const r=Math.min(w,d)*.447;
  for(let k=0;k<5;k++){const t=(k*72+16)*Math.PI/180,x=r*Math.cos(t),y=r*Math.sin(t);
    beam(dark,0,0,.112,x,y,.057,.014);
    cyl(rubber,x,y,.018,.025,.026,.037,8);
  }
  const outline=[[-.42,-.44],[-.29,-.50],[.29,-.50],[.42,-.44],[.48,-.22],[.48,.31],[.38,.45],[-.38,.45],[-.48,.31],[-.48,-.22]];
  const layers=[[seat-.050,.93],[seat-.034,1],[seat+.003,.94]].map(([z,k])=>outline.map(([x,y])=>p(x*w*k,y*d*k,z)));
  s.face(uphol,layers[0].slice().reverse());s.face('fabric:'+uphol,layers[2]);
  for(let k=0;k<2;k++)for(let i=0;i<outline.length;i++){const j=(i+1)%outline.length;
    s.face(uphol,[layers[k][i],layers[k][j],layers[k+1][j],layers[k+1][i]]);
  }
  const back=[[-.32,.04],[-.42,.075],[-.488,.315],[-.463,.374],[-.37,.399],[.37,.399],[.463,.374],[.488,.315],[.42,.075],[.32,.04]];
  const rect=back.map(([x,h])=>[x*w,d*.405+h*.11-.12*Math.abs(x)*w,h+seat]);
  const front=rect.map(([x,y,z])=>p(x,y,z)),rear=rect.map(([x,y,z])=>p(x,y+.023,z));
  s.face('fabric:'+uphol,front.slice().reverse());s.face(dark,rear);
  for(let i=0;i<rect.length;i++){const j=(i+1)%rect.length;s.face(rubber,[front[i],front[j],rear[j],rear[i]]);}
  for(const side of [-1,1]){
    const x=side*.479*w;
    box(dark,x,.075*d,seat-.029,.022,.031,.152);
    box(rubber,x,-.024*d,seat+.119,.035,d*.56,.028);
  }
  // Identical dimensions to the registered four-leg chair's obstacle.
  s.block(cx,cy,w*.9,d*.87,seat+.25,0,angle);
}
export function drawStudyHeader(b,entrance,under) {
  const {x,jambs:[a,c]}=entrance,mid=(a+c)/2, width=c-a+.24;
  b.box('#22262b',x+.129,mid,under-.129,.019,width,.116);
  const label=b.sign.addIlluminated??b.sign;
  label('D-Study',x+.145,mid,under-.112,.57,.078,0,null,'#e6edf2');
}
function prism(b,f,a,c,t0,t1,la,lc,ha,hc,m) {
  const pt=(s,t,z)=>[...f.point(s,t),z],a0=pt(a,t0,la),a1=pt(a,t1,la),c0=pt(c,t0,lc),c1=pt(c,t1,lc);
  const A0=pt(a,t0,ha),A1=pt(a,t1,ha),C0=pt(c,t0,hc),C1=pt(c,t1,hc);
  for(const q of [[a1,c1,c0,a0],[A0,C0,C1,A1],[a0,c0,C0,A0],[c1,a1,A1,C1],[a1,a0,A0,A1],[c0,c1,C1,C0]])b.face(m,q);
}
export function drawBlueFlight(b,f,{inset,end,start,height}) {
  const side=f.width/2-.073, tWall=.12;
  for(const hand of [-1,1]){
    const t=hand*side;
    // V18 00:34.267–38.267: both blue strips run on these solid walls.
    for(const [a,c,za,zc] of [[.025,inset,start,start],[inset,end,start,height],[end,f.length-.055,height,height]]){
      if(c-a<.005)continue;
      const edge=t-hand*tWall/2;
      const wrap=(outer,inner,low,high,m)=>prism(b,f,a,c,Math.min(edge-hand*outer,edge-hand*inner),Math.max(edge-hand*outer,edge-hand*inner),
        za+low,zc+low,za+high,zc+high,m);
      wrap(.002,.044,.830,.964,'#263348');
      wrap(.0445,.047,.846,.903,'boothLight');
      wrap(.047,.053,.902,.914,'#acc8ce');
      wrap(.047,.052,.920,.958,'#667484');
    }
  }
  // V18 00:35 and 00:59 show a yellow first edge on the respective flights.
  const [x,y]=f.point(inset+.035,0);
  b.box('#d5a947',x,y,start+.165+.004,.034,f.width-.25,.003);
}
// Library ground floor only. The two sides and the far landing form one
// solid U around the modelled flight. Do not drop a fourth wall across the
// aisle-facing mouth or model speculative 2F rooms above the sealed end.
export function drawBlueStairEnclosure(b, f, height) {
  const half=f.width/2, tSide=half-.073, tWall=.12;
  const far=f.length, top=Math.max(b.ceilingHeight||3.05,height+2.52);
  const wall='#313e52';
  for(const side of [-tSide,tSide]){
    prism(b,f,0,far,side-tWall/2,side+tWall/2,0,0,top,top,wall);
    const [x,y]=f.point(far/2,side);
    b.block(x,y,f.horizontal?far:tWall,f.horizontal?tWall:far,top);
  }
  // Close the end under and above the landing, not the visible treads.
  const face=far-.065, back=far+.005, span=half-.012;
  prism(b,f,face,back,-span,span,0,0,top,top,wall);
  const [x,y]=f.point((face+back)/2,0);
  b.block(x,y,f.horizontal?back-face:span*2,f.horizontal?span*2:back-face,top);
  const [cx,cy]=f.point(far/2,0);
  b.box('ceiling',cx,cy,top,f.horizontal?far:f.width,f.horizontal?f.width:far,.09);
}

// User's marked overhead: two parallel runs, left one above the vending
// recess and right one below. V18 00:34–42 and 00:59–63 ground the openings
// and wall-mounted seating; the dimensions and upper ends are estimates.
export const isLibraryBlueFlight=(d,s)=>d.id==='lib-1f' && /^library-blue-cube-[ab]$/.test(s.photoRole??'');

export function drawLibraryCubeCenter(drawing,b,addFurniture) {
  const a=drawing.stairs.find(s=>s.photoRole==='library-blue-cube-a');
  const c=drawing.stairs.find(s=>s.photoRole==='library-blue-cube-b');
  const niche=drawing.zones.find(z=>z.name.startsWith('자판기·정수기 오목 니치'));
  if(!a||!c||!niche)return;
  const top=b.ceilingHeight, wall='#313e52', base='#28333e', fabric='fabric:#454c71';
  const x0=a.x, x1=c.x+c.w, y0=c.y+c.h, y1=a.y+a.h-.013;
  function solid(m,l,r,s,n,h,z=0){
    b.box(m,(l+r)/2,(s+n)/2,z,r-l,n-s,h);
    b.centerBlock((l+r)/2,(s+n)/2,r-l,n-s,h,z);
  }
  // This full-height backing continues the left flight's outside wall; the
  // short return stops before the right-hand stair mouth. Both seat backs
  // underlap their wall by 6 mm so no light gap can open between them.
  const seam=a.x+a.w;
  solid(wall,seam,x1,y1-.12,y1,top);
  solid(wall,x1-.12,x1,y0,y1-.12,top);
  b.box('boothLight',(x0+x1)/2,y1+.007,top-.17,x1-x0,.017,.020);
  b.box('boothLight',x1+.008,(y0+y1)/2,top-.17,.017,y1-y0,.020);
  function attachedBench(l,r,s,n){
    solid(base,l,r,s,n,.382,.008);
    b.box(fabric,(l+r)/2,(s+n)/2,.39,r-l,n-s,.065);
    b.centerBlock((l+r)/2,(s+n)/2,r-l,n-s,.455);
  }
  const depth=.45;
  attachedBench(x0+.12,x1,y1-.006,y1+depth);
  attachedBench(x1-.006,x1+depth,y0+.12,y1+depth);
  b.box('fabric:#304052',x1+.55,y1+.53,.001,1.46,1.16,.006);

  // V18 00:40.501: recess shares its north wall with the left stair.
  // The dark door at the far end is closed; there is no through passage.
  const nx=niche.x+niche.w, sy=niche.y, ny=niche.y+niche.h;
  solid(wall,niche.x,nx,sy,sy+.12,top);
  solid(wall,nx-.12,nx,sy+.12,ny,top);
  const dy=sy+(ny-sy)*.44;
  b.box('#26313d',nx-.131,dy,.035,.022,1.04,2.10);
  b.box('#404b54',nx-.147,dy-.38,.94,.019,.060,.156);
  b.box('#283c4d',(niche.x+nx)/2,(sy+ny)/2,top-.052,niche.w,niche.h,.052);

  // Keep the video desk and its three existing chairs, against the actual
  // south cheek, not floating into the through route along D-Study glass.
  const lo=c.x+.11, hi=x1-.14, face=c.y+.013, deskDepth=.44, h=.74;
  const mid=(lo+hi)/2, width=hi-lo, y=face-deskDepth/2+.006;
  solid('#34485e',lo,hi,y-deskDepth/2,y+deskDepth/2,.044,h-.044);
  for(const ex of [lo+.025,hi-.025])
    b.box('#344354',ex,y,.012,.042,deskDepth-.014,h-.056);
  for(const k of [-.33,0,.33])
    b.box('#e7e2d6',mid+k*width*.88,face-.010,.763,.123,.012,.072);
  const chairs=[-.32,0,.32].map(k=>({kind:'chair',name:'1F 영상 벽카운터 회전 의자',
    x:mid+k*width,y:face-.60,w:.42,d:.42,rot:180,color:'dark',libraryPhotoChair:true}));
  addFurniture({...drawing,furniture:chairs},b);
}
