// Hall 4 ground floor, user-review estimates only. Private field media not embedded.
// All coordinates are drawing metres (x=east, y=north, z=up). The existing upper
// and lower flights, their slab heights, landing, rails elsewhere and doors stay put.
const EST_ORANGE = '#bb632e'; // separate review mesh; not the old generic tube batch
export const h4ReviewKeys = Object.freeze({
  rail: EST_ORANGE, surround: '#999995', leaf: '#a6a5a1',
  seam: '#646560', frame: '#858681', handle: '#4c4b40'
});

// Square closed section with vertical mitre planes, so horizontal and inclined
// parts meet cleanly at the heel without overlaid caps or open side edges.
function chainCap(b, line, halfWidth=.025, thickness=.046) {
  const ring=(p)=>[
    [p[0],p[1]-halfWidth,p[2]-thickness],[p[0],p[1]+halfWidth,p[2]-thickness],
    [p[0],p[1]+halfWidth,p[2]],[p[0],p[1]-halfWidth,p[2]]
  ];
  const rings=line.map(ring);
  b.face(EST_ORANGE,[...rings[0]].reverse());
  for(let i=0;i<rings.length-1;i++) {
    for(let j=0;j<4;j++) {
      const k=(j+1)%4;
      b.face(EST_ORANGE,[rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j]]);
    }
  }
  b.face(EST_ORANGE,rings.at(-1));
}
export function addH4EstimatedLowerRail(b, f, t, {inset,end,start,height,count,rise}) {
  const p=(s,z)=>[...f.point(s,t),z];
  const h=.942, x0=.011, x1=inset, di=(end-inset)/count;
  chainCap(b,[p(x0,start+h),p(x1,start+h),p(end,height+h)]);
  const post=(s,bottom,top,width,depth)=>{
    const [x,y]=f.point(s,t);
    b.box(EST_ORANGE,x,y,bottom,width,depth,top-bottom);
  };
  // Low end forms an open rectangular return, followed by square pickets.
  post(x0+.017,start-.008,start+h-.046,.034,.041);
  post(x1-.018,start-.008,start+h-.046,.034,.041);
  // One bar per model tread is a spacing estimate, not an observed bar count.
  for(let i=0;i<count;i++) {
    const s=inset+(i+.47)*di, tread=start+(i+1)*rise;
    const cap=start+h+(height-start)*(s-inset)/(end-inset);
    post(s,tread-.009,cap-.046,.021,.031);
  }
  post(end-.017,height-.009,height+h-.046-(height-start)*.017/(end-inset),.034,.041);
}
// V24 5s: the gray leaf, jamb, hinges and small knob are visible directly
// beneath the return flight. The review face is closed, not a new opening, nav
// surface or inferred room; size and sidedness in this old stair bay are estimates.
export function addH4EstimatedDoor(b, upper, height) {
  const x=upper.x+.33, y=upper.y+upper.h/2, w=upper.h-.15;
  const underside=height-.2, h=Math.min(1.62,underside-.13), d=.034, leafW=Math.min(.73,w-.16);
  b.box(h4ReviewKeys.surround,x,y,.008,d,w,underside-.018);
  const z0=.019, face=x-d/2-.008;
  b.box(h4ReviewKeys.seam,face,y,z0,.014,leafW+.033,h+.027);
  b.box(h4ReviewKeys.leaf,face-.012,y,z0+.007,.013,leafW,h-.002);
  const frameX=face-.013;
  for(const sign of [-1,1])b.box(h4ReviewKeys.frame,frameX,y+sign*(leafW/2+.028),z0,.026,.026,h+.044);
  b.box(h4ReviewKeys.frame,frameX,y,z0+h+.03,.026,leafW+.083,.022);
  // Hinges at the left edge and a small round knob near the opposite edge.
  for(const frac of [.24,.78]) b.cylinder(h4ReviewKeys.frame,frameX-.015,y+leafW*.49,z0+h*frac,.009,.009,.047,8);
  const ky=y-leafW*.405, kz=z0+h*.48;
  b.beam(h4ReviewKeys.handle,[frameX-.012,ky,kz],[frameX-.047,ky,kz],.018,10);
  b.beam(h4ReviewKeys.handle,[frameX-.044,ky,kz],[frameX-.070,ky,kz],.025,12);
}
