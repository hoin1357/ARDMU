// Door centres in the survey drawings, in local east/north metres. An entrance
// includes both leaves/banks of its wind lobby, all the way to the public hall.
const entries = {
  '1h-1f': [[12,0]],
  '1h-4f': [[13.5,23.4],[17.5,23.4],[21.8,23.4],[13.5,20.75],[17.5,20.75],[21.8,20.75]],
  'lib-1f': [[36,22],[26.8,7.5]],
  'lib-4f': [[16.2,27],[19.2,27],[36,17.85]],
  '3h-1f': [[48.6,3],[52.8,3],[34.8,24],[0,12.5],[101.4,12.5]],
  '4h-1f': [[23.57,27.66],[.76,28.25],[.76,30.4],[12.8,64.29],[10.8,59.5]],
  // The north roof deck connects the club corridor and the separate lift lobby.
  '4h-6f': [[10.8,8],[10.8,51.5],[11.2,58.5]],
  '6h-1f': [[90.2,11.1],[85.8,12],[85.8,10.2],[15.8,2.2],[15.8,5.2]],
};

// These inferred gaps in a continuous drawing line lead to a stair landing,
// not an office. The vertical model supplies the geometry of each landing.
const stairOpenings = {
  '3h-1f': [[2.4,13.7],[98.7,13.7]],
  'lib-4f': [[7.2,9.68]],
};

// The photographed library study rooms have one door per room. Other spaces
// labelled "study" include an open reading hall and shared circulation.
const studyDoors = {'lib-1f':[5,6,7,8,9], 'lib-4f':[6,7,8,9]};
const stairDoors = {
  '1h-1f':[10], '1h-4f':[7], '4h-6f':[1],
};
const near = (d,x,y) => Math.abs(d.x-x)<.02 && Math.abs(d.y-y)<.02;
const listed = (d,points=[]) => points.some(([x,y])=>near(d,x,y));

function atLift(d,cab) {
  const l=cab.x, r=l+cab.w, b=cab.y, t=b+cab.h;
  if(d.orient==='V')return Math.min(Math.abs(d.x-l),Math.abs(d.x-r))<.36 && d.y>b && d.y<t;
  return Math.min(Math.abs(d.y-b),Math.abs(d.y-t))<.36 && d.x>l && d.x<r;
}

export function planDoorLayout(drawing,d,index=drawing.doors.indexOf(d)) {
  if(d.sealed)return null;
  // Open arches and library lanes have no leaf. Inferred accesses to a named
  // room receive a closed leaf, except where the independent stair/lift model
  // already supplies the threshold.
  const sharedLink=d.source==='registered-library-link';
  // V18 00:53–59: preserve the design corridor's trim but don't spawn a
  // closed leaf in the opening into the wood-floored passage.
  if(d.kind==='open'&&d.keepFrame)return {category:null,kind:'open',width:d.w,serviceOffice:false};
  if(d.kind==='gate'||d.kind==='open'&&!d.inferred&&!sharedLink)return null;
  if(d.inferred&&(listed(d,stairOpenings[drawing.id])||drawing.elevators.some(cab=>atLift(d,cab))))return null;
  const entry=d.source==='exterior-model'||Boolean(d.routeKey)||sharedLink||
    (drawing.id==='4h-6f'&&index===2)||listed(d,entries[drawing.id]);
  const category=d.access
    ? (['entrance','study','stair'].includes(d.access)?d.access:null)
    : entry?'entrance':studyDoors[drawing.id]?.includes(index)?'study':
      stairDoors[drawing.id]?.includes(index)?'stair':null;
  const serviceOffice=drawing.id==='1h-4f'&&listed(d,[[11.3,9.65],[20.9,9.65]]);
  const kind=serviceOffice||sharedLink?'double':d.inferred?'swing':d.kind;
  // The 3.8 m structural gap includes the opaque fixed sidelights. Only the
  // middle 2.2 m matches the opposing library bank.
  const width=sharedLink&&drawing.id==='1h-4f'?2.2:d.w;
  return {category,kind,width,serviceOffice};
}
