// The official school map shows two banks of treads separated by one landing.
// In the film (35.9–38.5 s) both full-depth runs cross behind the timber seat.
// Coordinates are drawing metres east, north and up from the fourth floor.
const steps=12, riser=.165, halfRise=steps*riser;
const stone='#9a9690', steel='#555b5c', side='#747577', underside='#5b5b5b';

export function libraryAtrium(drawing) {
  if(drawing.id!=='lib-4f') return null;
  const [,west,east]=drawing.stairs;
  return {x:west.x,y:west.y,w:east.x+east.w-west.x,h:west.h};
}

function lanes(rect) {
  const middle=rect.y+rect.h/2, gap=.13;
  return [[rect.y,middle-gap/2],[middle+gap/2,rect.y+rect.h]];
}

function geometry(d) {
  const [,west,east]=d.stairs, L=west.x, A=west.x+west.w, B=east.x, R=east.x+east.w;
  return {L,A,B,R,lanes:lanes(west),south:west.y,north:west.y+west.h, roof:2*halfRise+2.48};
}

// The two lower exits are sealed beneath the middle landing. The high exits
// are sealed at the outside ends above the entrances from the filmed floor.
export function libraryLandings(d) {
  const {L,A,R,lanes:[back]}=geometry(d);
  const y=(back[0]+back[1])/2;
  return [
    {index:1,label:d.stairs[1].label,down:true,entry:[L+.08,y],landing:[A-.405,y],height:-halfRise},
    {index:2,label:d.stairs[2].label,down:false,entry:[R-.08,y],landing:[L+.405,y],height:2*halfRise},
  ];
}

export function libraryHeadroom(d) {
  return {...libraryAtrium(d),top:geometry(d).roof};
}

function flat(b,x0,x1,y0,y1,h,thickness=.205) {
  b.box(stone,(x0+x1)/2,(y0+y1)/2,h-thickness,x1-x0,y1-y0,thickness);
  b.tread((x0+x1)/2,(y0+y1)/2,x1-x0,y1-y0,h);
}

function slab(b,x0,x1,y0,y1,h0,h1,depth,material=side) {
  const a=[[x0,y0,h0],[x1,y0,h1],[x1,y1,h1],[x0,y1,h0]];
  const c=a.map(([x,y,h])=>[x,y,h-depth]);
  b.face(material,a);b.face(underside,[...c].reverse());
  for(let i=0;i<4;i++)b.face(material,[c[i],c[(i+1)%4],a[(i+1)%4],a[i]]);
}

function guard(b,x0,x1,y,h0,h1) {
  const posts=Math.max(1,Math.round((x1-x0)/1.04));
  for(let i=0;i<=posts;i++) {
    const t=i/posts;
    b.box(steel,x0+(x1-x0)*t,y,h0+(h1-h0)*t-.045,.033,.036,1.00);
  }
  for(const z of [.29,.52,.74,.96])
    b.beam(z>.90?'veneer:#957553':steel,[x0,y,h0+z],[x1,y,h1+z],z>.90?.028:.012,8);
  for(let i=0;i<posts;i++) {
    const a=h0+(h1-h0)*i/posts, c=h0+(h1-h0)*(i+1)/posts;
    b.block(x0+(x1-x0)*(i+.5)/posts,y,(x1-x0)/posts,.06,1.08+Math.abs(a-c),Math.min(a,c)-.08);
  }
}

function flight(b,x0,x1,y0,y1,h0,h1,woodStrip=false) {
  // Twelve rises have eleven intervening treads. The last rise meets the
  // landing. This gives a 0.28 m going within the registered 3.60 m bay.
  const going=(x1-x0)/(steps-1), rise=(h1-h0)/steps;
  const bottom=x=>h0+(h1-h0)*(x-x0)/(x1-x0)-.31;
  // Source views show the timber on the *right* of the visible upward
  // flight, beside the middle railing. The upper far flight is also
  // visible in the closer V21 00:06 crop; both split widths are estimates.
  // No change to the lower flights, landings, guards or normal tread heights.
  const walkY=woodStrip?y0+(y1-y0)*.59:y1;
  const riserFace=(x,from,to,far=y1)=>{
    const p=[[x,y0,from],[x,far,from],[x,far,to],[x,y0,to]];
    b.face(stone,p.reverse());
  };
  // One closed sawtooth profile per flight. Stacked tread boxes underneath
  // a sloping slab left horizontal slivers protruding through its soffit.
  for(let i=0;i<steps-1;i++) {
    const t=h0+rise*(i+1), a=x0+i*going, c=a+going, x=(a+c)/2;
    b.face(stone,[[a,y0,t],[c,y0,t],[c,walkY,t],[a,walkY,t]]);
    b.face(side,[[a,y0,bottom(a)],[c,y0,bottom(c)],[c,y0,t],[a,y0,t]]);
    if(!woodStrip)b.face(side,[[c,y1,bottom(c)],[a,y1,bottom(a)],[a,y1,t],[c,y1,t]]);
    b.tread(x,(y0+walkY)/2,going,walkY-y0,t);
    riserFace(a,t-rise,t,walkY);
    const nose=x+(rise>0?-1:1)*(going/2-.028);
    b.box('#6c6b68',nose,(y0+walkY)/2,t,.023,walkY-y0-.10,.003);
  }
  riserFace(x1,h1-rise,h1,walkY);
  if(woodStrip) {
    // Six visible fronts, not six steps over the whole stair or a new floor.
    // Width and depth are estimates bracketed by existing steel stringers.
    const wood='veneer:#a77e55', stride=(x1-x0)/6;
    for(let k=0;k<6;k++) {
      const a=x0+k*stride,c=a+stride,top=h0+(h1-h0)*k/6;
      const next=h0+(h1-h0)*(k+1)/6;
      b.face(wood,[[a,walkY,top],[c,walkY,top],[c,y1,top],[a,y1,top]]);
      b.face(wood,[[c,walkY,next],[c,y1,next],[c,y1,top],[c,walkY,top]]);
      b.face(wood,[[a,walkY,bottom(a)],[c,walkY,bottom(c)],[c,walkY,top],[a,walkY,top]]);
      b.face(wood,[[c,y1,bottom(c)],[a,y1,bottom(a)],[a,y1,top],[c,y1,top]]);
      b.tread((a+c)/2,(walkY+y1)/2,stride,y1-walkY,top);
    }
  }
  b.face(underside,[[x0,y1,bottom(x0)],[x1,y1,bottom(x1)],[x1,y0,bottom(x1)],[x0,y0,bottom(x0)]]);
  riserFace(x0,bottom(x0),h0-.205);
  riserFace(x1,h1-.205,bottom(x1));
  for(const y of [y0+.035,y1-.035]) {
    // The steel stringer wraps the outside edge. From the bench the edge
    // reads as a continuous diagonal, including across the ends of the treads.
    slab(b,x0,x1,y-.042,y+.042,h0+riser+.012,h1+riser+.012,.49);
    guard(b,x0,x1,y,h0,h1);
  }
}

// Photo-pass uses the current east entry geometry without changing timber
// steps, stone stairs, guards, traversal or the surveyed floor datum.
export function libraryPhotoEastThresholds(drawing) {
  const {R,lanes:[up,down]}=geometry(drawing);
  // Up: the first ordinary tread meets the old timber bank. Stop on the
  // visible, supported stone surface rather than bridge different heights.
  const walkY=up[0]+(up[1]-up[0])*.59;
  return [
    {rising:true,u:R-.09-.029,lowV:up[0]+.104,highV:walkY-.050,h:riser+.0033},
    {rising:false,u:R-.037,lowV:down[0]+.106,highV:down[1]-.111,h:.0022},
  ];
}

function endWall(b,x,y0,y1,bottom,top) {
  b.box('wall',x,(y0+y1)/2,bottom,.10,y1-y0,top-bottom);
  b.block(x,(y0+y1)/2,.10,y1-y0,top-bottom,bottom);
  b.box('baseboard',x,(y0+y1)/2,bottom+.10,.116,y1-y0,.08);
}

export function addLibraryAtrium(b,d) {
  const {L,A,B,R,lanes:[back,front],south,north,roof}=geometry(d);
  // Keep a flat toe at all four entrances. The lower flight shares its
  // footprint with the upper return exactly one storey above it.
  const shelf=.43, toe=.09;
  for(const [x0,x1,west] of [[L,A,true],[B,R,false]]) {
    const outer=west?x0:x1,inner=west?x1:x0;
    const make=(lane,atOuter,atInner)=>{
      const [y0,y1]=lane;
      const upperExit=atOuter===2*halfRise;
      const o=outer+(west?1:-1)*(upperExit?shelf:toe);
      const i=inner+(west?-1:1)*(upperExit?toe:shelf);
      const min=(a,b)=>[Math.min(a,b),Math.max(a,b)];
      flat(b,...min(outer,o),y0,y1,atOuter);
      flat(b,...min(inner,i),y0,y1,atInner);
      const firstFilmedWood=!west && lane===back && atOuter===0 && atInner===halfRise;
      const upperFilmedWood=west && lane===back && atOuter===2*halfRise && atInner===halfRise;
      const filmedWood=firstFilmedWood||upperFilmedWood;
      flight(b,...min(o,i),y0,y1,west?atOuter:atInner,west?atInner:atOuter,filmedWood);
      // Bridge each level end strip to the sloping rail. Reusing the
      // flight posts avoids pairs of coincident uprights at its ends.
      for(const y of [y0+.035,y1-.035])for(const [a,c,h] of [[outer,o,atOuter],[i,inner,atInner]]) {
        for(const z of [.29,.52,.74,.96])
          b.beam(z>.90?'veneer:#957553':steel,[a,y,h+z],[c,y,h+z],z>.90?.028:.012,8);
        b.block((a+c)/2,y,Math.abs(a-c),.06,1.04,h-.06);
      }
    };
    // In clip 15 at 36.375 s the nearer, higher flight falls to the viewer's
    // right and occludes the lower flight behind it at the crossing.
    const up=west?front:back, down=west?back:front;
    make(up,0,halfRise);
    make(down,0,-halfRise);
    make(down,2*halfRise,halfRise);
    // Lower ends are sealed below floor level. The landing face is not a
    // white two-storey wall across the filmed view of the crossing flights.
    endWall(b,inner+(west?-.05:.05),...down,-halfRise-.16,-.04);
    endWall(b,outer+(west?.05:-.05),...down,2*halfRise-.07,roof);
  }
  flat(b,A,B,south,north,halfRise,.28);
  for(const y of [south+.035,north-.035])guard(b,A,B,y,halfRise,halfRise);
  // The film cannot resolve the lower storey. Line the whole cutout below
  // the walking surface, including beneath the landing and both end faces.
  // An open bottom between flights previously exposed the outdoor terrain.
  const low=-halfRise-.32;
  const cx=(L+R)/2,cy=(south+north)/2,ceiling=b.ceilingHeight;
  b.box(stone,cx,cy,low-.12,R-L,north-south,.12);
  for(const x of [L-.025,R+.025])b.box('wall',x,cy,low,.05,north-south,-low);
  for(const y of [south-.025,north+.025])b.box('wall',cx,y,low,R-L+.10,.05,-low);
  b.box('libOpenCeiling',cx,cy,roof,R-L,north-south,.09);
  for(const x of [L,R]) b.box('wall',x,cy,ceiling,.065,north-south,roof-ceiling);
  for(const y of [south,north])b.box('wall',cx,y,ceiling,R-L,.065,roof-ceiling);
  addBenchWall(b,d);
}

function addBenchWall(b,d) {
  const bench=d.furniture.find(v=>v.kind==='bench' && v.name.includes('중앙계단 하부'));
  if(!bench)return;
  const {x,y,w,d:depth}=bench, rear=y-depth/2+.01, front=y+depth/2;
  const ceiling=b.ceilingHeight;
  b.box('veneer:#906848',x,rear,0,w,.09,1.12);
  b.block(x,rear,w,.09,1.12);
  b.box('#77543c',x,rear,1.12,w,.10,.021);
  for(const z of [.712,.915])b.box('#816249',x,rear+.047,z,w,.005,.006);
  for(const offset of [-2.58,0,2.65]){
    b.box('#d8cdbd',x+offset,front+.005,.15,.14,.012,.090);
    for(const dx of [-.033,.033])b.box('#655f54',x+offset+dx,front+.012,.18,.018,.004,.03);
  }
  const edge=x-w/2, panelWidth=1.46, panelX=edge-.88;
  b.box('#31393b',edge-.08,rear,0,.16,.18,ceiling);
  b.block(edge-.08,rear,.16,.18,ceiling);
  b.box('#7c813c',panelX,rear,0,panelWidth,.074,ceiling-.16);
  b.block(panelX,rear,panelWidth,.074,ceiling-.16);
  // 36.375–37.625 s: the dark soffit is continuous from the green panel
  // over the timber seat. It joins the post and the circulation-hall slab.
  const westEnd=panelX-panelWidth/2, eastEnd=x+w/2;
  const center=(westEnd+eastEnd)/2, span=eastEnd-westEnd;
  const {y:stairY,h:stairDepth}=libraryAtrium(d);
  const stairEdge=stairY+stairDepth;
  const hallEdge=d.zones.find(z=>z.name.startsWith('중앙 순환 홀')).y;
  b.box('libOpenCeiling',center,(stairEdge+hallEdge)/2,ceiling-.16,span,hallEdge-stairEdge,.16);
  b.box('#292f30',x,rear+.36,ceiling-.184,w,.035,.024);
  for(const dx of [-3.28,-1.09,1.09,3.28]){
    b.cylinder('#34393a',x+dx,rear+.36,ceiling-.314,.059,.059,.13,12);
    b.cylinder('lamp',x+dx,rear+.36,ceiling-.318,.043,.043,.004,12);
  }
}
