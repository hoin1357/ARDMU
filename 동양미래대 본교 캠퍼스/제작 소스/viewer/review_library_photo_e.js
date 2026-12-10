// Library 1F: photo review of D-Study and the Blue Cube. All lengths are
// visual estimates in plan metres, not surveyed measurements. The old upper
// landing, tread sequence, plan openings and protected walk paths stay put.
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
  const side=f.width/2-.047, tWall=.070;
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
  // V14 00:30 looks back across a single yellow first-edge inset. The rest
  // of the existing nosings stay grey; geometry and tread heights are fixed.
  const [x,y]=f.point(inset+.035,0);
  b.box('#d5a947',x,y,start+.165+.004,.034,f.width-.25,.003);
}
// Library ground floor only. The two sides and the far landing form one
// solid U around the modelled flight. Do not drop a fourth wall across the
// aisle-facing mouth or model speculative 2F rooms above the sealed end.
export function drawBlueStairEnclosure(b, f, height) {
  const half=f.width/2, tSide=half-.047, tWall=.070;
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
export function drawCornerSeat(b,corner,{edge,depth,lo,end}) {
  const hi=corner.y+corner.d/2,main=edge-depth/2, surface='fabric:#454c71';
  // The same projected free end, seat junction and blue inset are visible
  // in the previous 33.7 s view and V18 63.402. Only one corner is fitted.
  for(const [a,c] of [[lo,end-.004],[end+.004,hi]])
    b.box(surface,main,(a+c)/2,.388,depth,c-a,.068);
  const length=.60,w=.415,centerX=edge+length/2,cy=lo+w/2;
  b.box('#28333e',centerX,cy,.008,length-.02,w-.023,.378);
  b.box(surface,centerX,cy,.388,length-.006,w,.068);
  // A matching, short return is contained by the existing floor inset.
  b.centerBlock(centerX,cy,length,w,.456);
}
export function drawBlueCounter(drawing,b,seat) {
  const st=drawing.stairs.find(x=>x.label==='중앙 동계단 UP');
  if(!st||!seat)return;
  // The glazed D-Study side and the opposite promotion-centre doorway bracket
  // this section near the south-east end of the existing Blue Cube. The
  // precise registration along the opaque face is a reversible estimate.
  const W=seat.w,X=seat.x,outer=st.y+.010,top=.74,dep=.49, Y=outer-.060-dep/2;
  b.box('#34485e',X,Y,top-.044,W,dep,.044);
  b.box('#263242',X,Y-dep/2+.010,top-.092,W-.012,.022,.048);
  for(const sign of [-1,1])b.box('#344354',X+sign*(W/2-.022),Y,.012,.043,dep-.012,top-.056);
  b.centerBlock(X,Y,W,dep,top);
  // Match visible white/amber plates, without reproducing the printed text.
  for(const k of [-1,0,1]){
    const x=X+k*W*.33;
    b.box('#e7e2d6',x,outer-.060,.763,.123,.009,.073);
    b.box('#bf8373',x,outer-.065,.790,.082,.003,.011);
  }
  // Keep the original registered sofa obstacle to preserve local approach
  // clearance for the dark chairs. We model three visible positions, not a
  // claim about the full bay's seat count.
  b.centerBlock(seat.x,seat.y,seat.w,seat.d,.50);
}
export function blueCounterSeats(drawing,b,seat,addFurniture) {
  const st=drawing.stairs.find(x=>x.label==='중앙 동계단 UP'),y=st.y-.728;
  const chairs=[-.32,0,.32].map(k=>({kind:'chair',name:'1F 영상 벽카운터 회전 의자',x:seat.x+k*seat.w,y,
    w:.42,d:.42,rot:180,color:'dark',libraryPhotoChair:true}));
  // They sit inside the former seating band's collision. Duplicate obstacles
  // under the chair bases would serve no purpose.
  addFurniture({...drawing,furniture:chairs},{...b,block:()=>{}});
}
