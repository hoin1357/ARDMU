// The university's 4F plan shows 13 tread lines and two solid dividers
// across the 6.8 m library-side bay. Its north wall is the back of the
// common landing, rather than a wall standing in front of the treads.
export const westStair = {
  x:.08, y:14.09, w:6.64, h:5.57, dir:'N',
  count:13, rise:.165, going:.255, entry:.17, landing:2.085,
};

const backWall={west:0,east:6.8,y:19.75,depth:.18};

export function isWestStairBackWall(drawing,wall){
  return drawing.id==='1h-4f' && wall.kind==='ext' &&
    wall.y1===backWall.y && wall.y2===backWall.y &&
    Math.min(wall.x1,wall.x2)===backWall.west && Math.max(wall.x1,wall.x2)===backWall.east;
}

export function buildWestStair(b) {
  const {x,y,w,h,count,rise,going,entry}=westStair;
  const right=x+w, rear=y+h, bottom=-count*rise, crown=b.ceilingHeight;
  const dividers=[2.03,4.77], dividerWidth=.25;
  const halfDivider=dividerWidth/2, first=y+entry;
  const end=first+(count+1)*going;
  const lanes=[[x,dividers[0]-halfDivider,0],
    [dividers[0]+halfDivider,dividers[1]-halfDivider,going],
    [dividers[1]+halfDivider,right,0]];

  function slab(left, edge, start, finish, top, strip=false) {
    if(finish<=start)return;
    const cx=(left+edge)/2,cy=(start+finish)/2;
    b.box('stone',cx,cy,top-.20,edge-left,finish-start,.20);
    b.tread(cx,cy,edge-left,finish-start,top);
    if(strip)b.box('#68645e',cx,finish-.038,top,edge-left-.10,.023,.004);
  }
  for(const [left,edge,delay] of lanes){
    const start=first+delay;
    slab(left,edge,y,start,0);
    for(let i=0;i<count;i++){
      const front=start+i*going;
      slab(left,edge,front,front+going,-(i+1)*rise,true);
    }
    slab(left,edge,start+count*going,end,bottom);
  }
  // One uninterrupted landing across all three lanes, including the full
  // width previously occupied by the two dividers.
  slab(x,right,end,rear,bottom);

  for(const railX of dividers){
    const curbTop=.20, lowX=railX-halfDivider, highX=railX+halfDivider;
    // Wedges meet the exposed riser of each neighbouring lane. Build only
    // their boundary faces: intersecting tread/curb boxes left coincident
    // stone faces down both sides and an unsupported last length of rail.
    function curb(start,finish,deck,drop){
      const base=deck-.37, top=deck+curbTop;
      b.face('stone',[[lowX,start,top],[highX,start,top],[highX,finish,top],[lowX,finish,top]]);
      b.face('stone',[[lowX,start,base],[lowX,start,top],[lowX,finish,top],[lowX,finish,base]]);
      b.face('stone',[[highX,start,base],[highX,finish,base],[highX,finish,top],[highX,start,top]]);
      b.face('stone',[[lowX,start,base],[lowX,finish,base],[highX,finish,base],[highX,start,base]]);
      if(start>y)b.face('stone',[[lowX,start,base],[highX,start,base],[highX,start,base+rise],[lowX,start,base+rise]]);
      b.face('stone',[[lowX,finish,top-drop],[lowX,finish,top],[highX,finish,top],[highX,finish,top-drop]]);
    }
    curb(y,first+going,0,rise);
    for(let i=1;i<=count;i++){
      const start=first+i*going;
      curb(start,start+going,-i*rise,i===count?curbTop+.37:rise);
    }
    b.face('stone',[[lowX,y,-.37],[highX,y,-.37],[highX,y,curbTop],[lowX,y,curbTop]]);
    const from=y+.08,to=end-.08;
    for(const height of [.42,.66,.96]){
      b.beam('frame',[railX,from,height],[railX,to,bottom+height],height>.8?.025:.014,10);
    }
    for(let n=0;n<=3;n++){
      const t=n/3,py=from+(to-from)*t;
      const level=Math.max(0,Math.min(count,Math.floor((py-first)/going)));
      b.beam('frame',[railX,py,-level*rise+curbTop],[railX,py,bottom*t+.96],.018,8);
    }
    b.block(railX,(y+end)/2,dividerWidth,end-y,1.05-bottom,bottom-.03);
  }
  // Two wall-mounted handrails, clear of the two central guards. The ends
  // turn back to the lining rather than projecting into the shared landing.
  for(const [wallX,railX] of [[x,x+.085],[right,right-.085]]){
    const from=y+.075,to=first+count*going-.055;
    b.beam('frame',[railX,from,.94],[railX,to,bottom+.94],.025,10);
    for(let n=0;n<=3;n++){
      const t=n/3,py=from+(to-from)*t,pz=.94+bottom*t;
      b.beam('frame',[wallX,py,pz-.065],[railX,py,pz],.015,8);
    }
    for(const [py,pz] of [[from,.94],[to,bottom+.94]]){
      b.beam('frame',[wallX,py,pz],[railX,py,pz],.025,10);
    }
  }

  // A continuous shell joins the actual outside wall; the closure for the
  // unavailable third floor therefore sits behind the full-depth landing.
  const base=bottom-.24,thickness=.11,lining=.026;
  const sides=[[x-thickness/2+lining,y+h/2,thickness,h],[right+thickness/2,y+h/2,thickness,h]];
  for(const [cx,cy,wide,deep] of sides){
    b.box('wall',cx,cy,base,wide,deep,crown-base+.07);
    b.block(cx,cy,wide,deep,crown-base+.07,base);
  }
  // The large fixed window faces the library-side descent. The wall width
  // follows the school plan. Field footage does not resolve sash divisions.
  const cx=(backWall.west+backWall.east)/2, backY=backWall.y, wallWidth=backWall.east-backWall.west;
  const windowWidth=5.52, sill=.18, head=2.36, jamb=(wallWidth-windowWidth)/2;
  b.box('wall',cx,backY,base,wallWidth,backWall.depth,sill-base);
  b.box('wall',cx,backY,head,wallWidth,backWall.depth,crown+.07-head);
  for(const side of [-1,1]){
    b.box('wall',cx+side*(windowWidth+jamb)/2,backY,sill,jamb,backWall.depth,head-sill);
  }
  // Retain the full physical end of the landing, including fixed glazing.
  b.block(cx,backY,wallWidth,backWall.depth,crown-base+.07,base);
  // Keep the existing opaque opening without imposing an undocumented
  // sash pattern. Only its perimeter trim meets the jambs, sill and head.
  const frameWidth=.064,left=cx-windowWidth/2,rightEdge=cx+windowWidth/2;
  const innerWidth=windowWidth-2*frameWidth;
  b.box('glass',cx,backY,sill+frameWidth,innerWidth,.036,head-sill-2*frameWidth);
  for(const edge of [left+frameWidth/2,rightEdge-frameWidth/2]){
    b.box('frame',edge,backY,sill,frameWidth,.085,head-sill);
  }
  for(const z of [sill,head-frameWidth]){
    b.box('frame',cx,backY,z,innerWidth,.085,frameWidth);
  }
  b.box('stone',cx,rear-.063,sill-.060,windowWidth+.17,.126,.060);
  // Continue the skirting down beside the treads. The flat lobby skirting
  // on the existing outer wall ends behind this deeper stair lining.
  for(const wallX of [x+lining+.008,right-.008]){
    for(let i=0;i<count;i++){
      b.box('baseboard',wallX,y+entry+(i+.5)*going,-(i+1)*rise,.018,going,.103);
    }
    const landingY=y+entry+count*going;
    b.box('baseboard',wallX,(landingY+rear)/2,bottom,.018,rear-landingY,.103);
  }
  b.box('baseboard',x+w/2,rear-.0125,bottom,w,.025,.103);
  b.box('ceiling',x+w/2,y+h/2,crown,w,h,.09);
}
