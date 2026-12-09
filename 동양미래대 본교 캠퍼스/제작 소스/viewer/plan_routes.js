import {planStairLandings} from './plan_geometry_vertical.js';

// Both normals point away from the threshold into the space the walker occupies.
// Coordinates are Three.js metres. A drawn door can sit behind the native facade.
const depth = (s,x,z) => (x-s.x)*s.nx+(z-s.z)*s.nz;
const lateral = (s,x,z) => (x-s.x)*s.nz-(z-s.z)*s.nx;
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const empty = [];

function frame(point,width,height=2.23) {
  const {yaw} = point;
  return {...point,width,height,nx:Math.sin(yaw),nz:-Math.cos(yaw),
    approach:.52,landingY:point.y,walkArea:point.area};
}

function shifted(side,along) {
  return {...side,x:side.x+side.nz*along,z:side.z-side.nx*along};
}

// Adjacent halves of one opening share clearance at the imaginary dividing line.
function half(side,sign) {
  return {...shifted(side,sign*side.width/4),width:side.width/2,sharedEdge:-sign};
}

function clearAt(s,u,r) {
  const left=s.sharedEdge===-1?0:r, right=s.sharedEdge===1?0:r;
  const min=s.clearSpan?.[0]??-s.width/2, max=s.clearSpan?.[1]??s.width/2;
  return u>=min+left && u<=max-right;
}

function calibrateApproach(s,ground,hint=3) {
  // The outdoor collision mesh includes the solid hall footprint and, on some
  // facades, the porch. Follow only the width of the actual door to free paving.
  for(let d=.4;d<=Math.max(7,hint+2);d+=.2) {
    const x=s.x+s.nx*d,z=s.z+s.nz*d,y=ground.height(x,z,s.y+1.5);
    if(!Number.isFinite(y) || Math.abs(y-s.y)>1.45 || ground.blocked(x,z,y,.37)) continue;
    const ahead=ground.height(x+s.nx*.4,z+s.nz*.4,y+.45);
    if(!Number.isFinite(ahead)||Math.abs(ahead-y)>.4)continue;
    const end=ground.height(x+s.nx*.22,z+s.nz*.22,y+.45);
    s.approach=d+.22;s.landingY=Number.isFinite(end)&&Math.abs(end-y)<=.4?end:y;return;
  }
  s.approach=Math.max(.65,hint);
}

export function createPlanRoutes({levels,ground,doorState,facadeDoors}) {
  const sides=new Map(),stairs=new Map();
  function remember(map,id,value) {
    if(!map.has(id)) map.set(id,[]);
    map.get(id).push(value);
  }
  function join(key,label,inner,other,{outsideOnly=false,initialOpen=false}={}) {
    if(!inner||!other)return;
    // Each edge has its own frames, including at split banks.
    const planDoorKeys=[...new Set([inner.planDoorKey,other.planDoorKey].filter(Boolean))];
    // An exterior threshold and its registered interior opening represent the
    // same door even where the original campus and the drawing use different
    // coordinates. The cross-building case has a drawing on both sides.
    const a={...inner,key,label,planDoorKey:inner.planDoorKey||other.planDoorKey};
    const b={...other,key,label,planDoorKey:other.planDoorKey||inner.planDoorKey};
    if(!outsideOnly)remember(sides,a.area,{side:a,destination:b,planDoorKeys,routeKey:key,initialOpen});
    remember(sides,b.area,{side:b,destination:a,planDoorKeys,routeKey:key,initialOpen});
  }
  function local(id,x,y,heading,width) {
    const level=levels.get(id);
    if(!level)return null;
    return frame(level.nav.position([x,y,heading]),width);
  }
  function door(id,index,heading) {
    const d=levels.get(id)?.drawing?.doors[index];
    if(!d)return null;
    return {...local(id,d.x,d.y,heading,d.w),planDoorKey:'plan:'+id+':'+index,doorIndex:index};
  }
  function outside(x,y,z,yaw,width,walkArea,hint,height) {
    const s=frame({x,y,z,yaw,area:null},width,height);
    s.walkArea=walkArea;
    calibrateApproach(s,ground,hint);
    return s;
  }
  function surveyed(legacy,key) {
    const spec=levels.get(legacy)?.plan.doors.find(d=>d.key===key);
    if(!spec?.outer)return null;
    return outside(...spec.outer,spec.outerWidth||spec.width,spec.area||'main',spec.outerApproach,spec.outerHeight||spec.height);
  }
  function street(key,label,id,index,heading,anchor,area,clearSpan) {
    const inner=door(id,index,heading);
    if(!inner)return;
    const [x,y,z,yaw,width=inner.width]=anchor;
    const outer=outside(x,y,z,yaw,width,area);
    outer.clearSpan=clearSpan;
    join(key,label,inner,outer);
  }

  join('hq-lib-1f','1호관 · 도서관 1층 연결문',door('1h-1f',0,0),door('lib-1f',0,180));
  const hqLink=door('1h-4f',11,0),libraryLink=door('lib-4f',4,180);
  if(hqLink && libraryLink){
    // The wider headquarters drawing includes two fixed glazed sidelights.
    // Preview and capsule both use the clear leaves between them.
    hqLink.width=libraryLink.width;
    // The library walk at 30.375 s shows both leaves open behind the security gate.
    join('hq-lib-4f','1호관 · 도서관 4층 연결문',hqLink,libraryLink,{initialOpen:true});
  }

  // Measurements of the native plaza glass banks and the street entrance.
  [52.174,55.842,59.954].forEach((x,i)=>street('hq4-plaza-'+(i+1),'1호관 4층 잔디광장',
    '1h-4f',i,-90,[x,13.5151,-27.24,0,2.2],'main',i===0?[-.62,1.10]:undefined)); // Stone pier at the first bay.
  [16.624,19.573].forEach((x,i)=>street('lib4-plaza-'+(i+1),'도서관 4층 잔디광장',
    'lib-4f',i,-90,[x,13.03754,-27.955,0,2.4],'main'));
  street('hq1-south','1호관 1층 남측 정문','1h-1f',1,90,[50.029,.03,-7.05,Math.PI,2.8],'hqstreet');
  const hqDoors=levels.get('1h-1f')?.drawing.doors||[];
  const linkDoors=hqDoors.map((d,index)=>({d,index}))
    .filter(({d})=>d.orient==='H'&&Math.abs(d.y-3.45)<.04&&d.x<6.8).sort((a,b)=>a.d.x-b.d.x);
  linkDoors.forEach(({index},i)=>{
    const outerX=[39.188,42.33][i];
    if(outerX===undefined)return;
    join('hq1-link-'+(i+1),'1호관 1층 도서관 연결부',door('1h-1f',index,90),
      outside(outerX,.03,-10.98,Math.PI,1.94,'hqstreet'));
  });

  const path=local('lib-1f',34.85,0,90,3.3);
  if(path) {
    // Leave the filmed D-Culture deck and garden in the library scene. The
    // paved part begins at the end of the planter (x=33.2) and ends at x=36.5.
    const streetPath=outside(path.x,path.y,path.z,Math.PI,path.width,'hqstreet');
    // A fixed stone post narrows the approach just beyond the edge of the deck.
    streetPath.clearSpan=[-path.width/2,.67];
    join('lib1-terrace-path','도서관 D-Culture 동측 보도',path,streetPath);
    // A visitor already outside can also approach the south glass door directly.
    join('lib1-terrace','도서관 1층 부출입구',door('lib-1f',2,90),
      outside(27.410,path.y,.834,Math.PI,2.2,'hqstreet'),{outsideOnly:true});
  }

  for(const [index,heading,key,label] of [
    [0,90,'h3-plaza-left','3호관 광장 서측 현관'],[1,90,'h3-plaza','3호관 광장 동측 현관'],
    [14,180,'h3-east','3호관 2호관 방향 쪽문'],
  ])join(key,label,door('3h-1f',index,heading),surveyed('inside3',key));
  const west=door('3h-1f',13,0);
  if(west)join('h3-west','3호관 5호관 방향 쪽문',west,outside(west.x,12.65,west.z,-Math.PI/2,west.width,'main'));
  const rear=door('3h-1f',5,-90);
  if(rear)join('h3-rear','3호관 북측 후면 출입문',rear,outside(rear.x,12.64,rear.z,0,rear.width,'main'));

  // The two photographed entrance banks have a real mullion and independent
  // door leaves. Older drawings represented both sides as one wide aperture.
  const h4Doors=levels.get('4h-1f')?.drawing.doors||[];
  const h4Front=door('4h-1f',0,180);
  for(const [key,side,label] of [['h4-plaza',1,'남측'],['h4-plaza-east',-1,'북측']]){
    const index=h4Doors.findIndex(d=>d.routeKey===key);
    const inner=index>=0?door('4h-1f',index,180):h4Front&&half(h4Front,side);
    join(key,'4호관 광장 쪽 정문 '+label,inner,surveyed('inside4',key));
  }
  for(const index of [1,2]){
    const back=door('4h-1f',index,0);
    if(back)join('h4-field-'+index,'4호관 운동장 쪽 후문',back,outside(back.x,12.71,back.z,-Math.PI/2,back.width,'field'));
  }
  join('h4-lift','4호관 5호관 방향 승강기 현관',door('4h-1f',3,-90),surveyed('inside4','h4-lift'));
  const courtDoor=levels.get('6h-1f')?.drawing.doors.findIndex(d=>d.routeKey==='h6-court'||(d.x===15.8&&d.y===2.2));
  join('h6-court','6호관 운동장 쪽 출입구',door('6h-1f',courtDoor,90),surveyed('inside6','h6-court'));
  const h6East=door('6h-1f',0,180);
  if(h6East){
    const outer=facadeDoors?.get('h6-east')?.outer;
    join('h6-east','6호관 동측 정문',h6East,outer
      ? outside(outer.x,outer.y,outer.z,outer.yaw,outer.width,'field',3,outer.height)
      : outside(h6East.x,12.69,h6East.z,h6East.yaw+Math.PI,h6East.width,'field'));
  }

  const flights=new Map();
  for(const [id,level] of levels)if(level.drawing) {
    flights.set(id,new Map(planStairLandings(level.drawing).map(f=>[f.index,f])));
  }
  function stairLink(a,ai,b,bi) {
    function end(id,index){
      const level=levels.get(id),flight=flights.get(id)?.get(index);
      if(!flight)return null;
      const inward={E:180,W:0,N:-90,S:90}[level.drawing.stairs[index].dir];
      return {id,label:level.drawing.short_name,from:level.nav.position(flight.landing),
        arrival:level.nav.position([...flight.entry,inward])};
    }
    const first=end(a,ai),second=end(b,bi);
    if(!first||!second)return;
    for(const [src,dst] of [[first,second],[second,first]])remember(stairs,src.id,
      {from:src.from,at:dst.arrival,label:'계단으로 '+dst.label+' 이동'});
  }
  stairLink('4h-1f',0,'4h-6f',0);
  stairLink('4h-1f',2,'4h-6f',1);

  function current(area){return sides.get(area)||empty;}
  function isOpen(pair){
    return !pair.planDoorKeys.length || !doorState?.isOpen || doorState.isOpen(pair.planDoorKeys[0]);
  }
  function intersectsLeaf(s,x,z,foot,r) {
    if(s.doorIndex===undefined)return false;
    const level=levels.get(s.area),bank=level?.doorBanks?.get(s.doorIndex);
    if(!bank)return false;
    const [u,v]=level.nav.local(x,z);
    return bank.intersectsLocal(u,v,foot-level.plan.origin[2],r);
  }
  function move(area,from,x,z,r) {
    if(doorState?.blocked?.(area,from,x,z,r))return {blocked:true};
    for(const pair of current(area)){
      const {side:s,destination:t}=pair;
      const v=depth(s,x,z),prior=depth(s,from.x,from.z);
      if(v>s.approach || prior<-.001 || !clearAt(s,lateral(s,x,z),r))continue;
      const floor=s.y+(s.landingY-s.y)*clamp(v/s.approach,0,1);
      if(Math.abs(from.y-floor)>.72)continue;
      // The threshold normally bypasses the legacy building footprint. Do
      // not let that exception bypass a closed leaf, or a leaf parked beside
      // the open doorway, on either side of a registered transition.
      if((v<r+.025 && !isOpen(pair)) || intersectsLeaf(s,x,z,from.y,r))return {blocked:true};
      if(v>=0)return {floor};
      // Use the same rigid transform that projects the room through the door.
      // A narrower destination jamb stops the step at its actual edge.
      const u=-lateral(s,x,z),d=-v;
      if(!clearAt(t,u,r))return {blocked:true};
      const at={x:t.x+t.nx*d+t.nz*u,y:t.y,z:t.z+t.nz*d-t.nx*u,area:t.walkArea};
      if(intersectsLeaf(t,at.x,at.z,at.y,r))return {blocked:true};
      return {at,yawOffset:t.yaw-s.yaw+Math.PI};
    }
    return null;
  }
  function nearby(area,pos){
    let best=null,distance=1.35;
    for(const route of stairs.get(area)||empty){
      const d=Math.hypot(route.from.x-pos.x,route.from.z-pos.z);
      if(d<distance && Math.abs(pos.y-route.from.y)<.6){best=route;distance=d;}
    }
    return best;
  }
  return {move,current,nearby,isOpen};
}
