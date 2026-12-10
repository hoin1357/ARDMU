// Hall 1 4F, library link: the upper corridor is level all the way to the
// library door. Only the two OUTER flights descend to the window landing.
// The center flight is a lower return; its corridor end is below the guard.
// Scale follows the existing bay, not a new field survey.
export const westStair={
  x:.08,y:14.26,w:6.64,h:5.40,dir:'N',count:13,rise:.126,going:.250,
  entry:.075,landing:2.075,
};
export const westGuard={left:2.03,right:4.77,y:westStair.y+.027};

const backWall={west:0,east:6.8,y:19.75,depth:.18};

export function isWestStairBackWall(drawing,wall){
  return drawing.id==='1h-4f' && wall.kind==='ext' &&
    wall.y1===backWall.y && wall.y2===backWall.y &&
    Math.min(wall.x1,wall.x2)===backWall.west && Math.max(wall.x1,wall.x2)===backWall.east;
}

export function buildWestStair(b){
  const {x,y,w,h,count,rise,going,entry}=westStair, {left:a,right:c}=westGuard;
  const right=x+w,rear=y+h,front=y+entry,end=front+count*going;
  const bottom=-count*rise,low=2*bottom,crown=b.ceilingHeight;
  const rim=.12,half=rim/2,stone='stone',edge='#68645e',cap='#a47b4a';
  function slab(left,rightEdge,start,finish,z,strip=0){
    const width=rightEdge-left,depth=finish-start;if(width<=0||depth<=0)return;
    const cx=(left+rightEdge)/2,cy=(start+finish)/2;
    b.box(stone,cx,cy,z-.195,width,depth,.195);b.tread(cx,cy,width,depth,z);
    if(strip)b.box(edge,cx,strip>0?finish-.035:start+.035,z,width-.09,.027,.004);
  }
  // The two high sides share an entrance line and an uninterrupted broad
  // landing. There is no half-step/stagger and no center tread at 4F height.
  for(const [l,r] of [[x,a-half],[c+half,right]]){
    slab(l,r,y,front,0);
    for(let i=0;i<count;i++)slab(l,r,front+i*going,front+(i+1)*going,-(i+1)*rise,1);
    b.box(edge,(l+r)/2,front-.031,.001,r-l-.035,.047,.005);
  }
  slab(x,right,end,rear,bottom);
  for(let i=0;i<count;i++)
    slab(a+half,c-half,front+i*going,front+(i+1)*going,low+i*rise,-1);
  // Slim sill carries the pre-existing transverse guard. The sealed lower
  // end is underneath the corridor, not across the shared window landing.
  slab(a-half,c+half,y,front,0);
  b.box('wall',(a+c)/2,front+.005,low-.21,c-a+rim,.09,-.185-(low-.21));
  b.block((a+c)/2,front+.005,c-a+rim,.09,-.185-(low-.21),low-.21);

  // A shallow stringer edge rather than a solid slab across the central well.
  function stringer(xc,from,to,z0,z1,width){
    const l=xc-width/2,r=xc+width/2;
    const q=[[l,from,z0],[r,from,z0],[r,to,z1],[l,to,z1]];
    const p=q.map(([xx,yy,zz])=>[xx,yy,zz-.22]); b.face(edge,q);b.face(edge,[...p].reverse());
    for(let i=0;i<4;i++){const j=(i+1)%4;b.face(edge,[p[i],p[j],q[j],q[i]]);}
  }
  function handrail(xc,from,to,z0,z1,level){
    const at=(t,z)=>[xc,from+(to-from)*t,z0+(z1-z0)*t+z];
    for(const [height,rad,mat] of [[.24,.010,'frame'],[.45,.010,'frame'],[.66,.012,'frame'],[.94,.033,cap]])
      b.beam(mat,at(0,height),at(1,height),rad,height>.8?14:8);
    for(let i=0;i<=3;i++){
      const t=i/3,[xx,yy]=at(t,0);
      b.beam('frame',[xx,yy,level(yy)-.04],at(t,.94),.017,8);
    }
  }
  const sideHeight=yy=>-Math.min(count,Math.max(0,Math.ceil((yy-front)/going)))*rise;
  const returnHeight=yy=>low+Math.min(count,Math.max(0,Math.floor((yy-front)/going)))*rise;
  for(const [div,outer] of [[a,-1],[c,1]]){
    const xo=div+outer*.040,xi=div-outer*.040;
    stringer(xo,front,end,.035,bottom+.035,.055);
    stringer(xi,front,end,low+.035,bottom+.035,.055);
    handrail(xo,westGuard.y,end,0,bottom,sideHeight);
    handrail(xi,front+.075,end,low,bottom,returnHeight);
    // Narrow U-turn caps meet at the level landing. Four-way travel onto
    // adjoining lanes happens only here; the gray closure stays at 3F end.
    b.beam(cap,[xo,end,bottom+.94],[xi,end,bottom+.94],.033,12);
    b.block(div,(y+end)/2,rim,end-y+.015,1.02-low,low-.03);
  }
  // Bare outer stair walls; the steel/wood guards run around the center,
  // not on the side walls. Keep the original portal and solid far boundary.
  const base=low-.24,thickness=.11,lining=.026;
  for(const cx of [x-thickness/2+lining,right+thickness/2]){
    b.box('wall',cx,y+h/2,base,thickness,h,crown-base+.07);
    b.block(cx,y+h/2,thickness,h,crown-base+.07,base);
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
  for(const wallX of [x+lining+.008,right-.008]){
    for(let i=0;i<count;i++)
      b.box('baseboard',wallX,front+(i+.5)*going,-(i+1)*rise,.018,going,.103);
    b.box('baseboard',wallX,(end+rear)/2,bottom,.018,rear-end,.103);
  }
  b.box('baseboard',x+w/2,rear-.0125,bottom,w,.025,.103);
  b.box('ceiling',x+w/2,y+h/2,crown,w,h,.09);
}
