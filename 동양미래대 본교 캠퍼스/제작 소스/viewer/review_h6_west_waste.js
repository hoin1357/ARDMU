// V07 51.267 s and the separate west-lobby still (52): the lower,
// tapered bin is on the vending-machine side of a taller, wheeled
// two-slot rack. Internal depths, caster spacing and dimensions are estimates.
export function drawH6WestWaste(item, s) {
  if (s.floorId !== '6h-1f' || item.kind !== 'appliance' ||
      item.name !== '회색 쓰레기통 + 스텐 2구 컵/분리수거대' ||
      item.x !== 20.79 || item.y !== 17.7 || item.w !== .62 ||
      item.d !== .76 || (item.rot || 0) !== 0) return false;

  const steel = '#b3b5b2', dark = '#323737', rubber = '#373a39';
  function corners(x,y,w,d,c,z) {
    const l=x-w/2,r=x+w/2,b=y-d/2,t=y+d/2;
    return [[l+c,b,z],[r-c,b,z],[r,b+c,z],[r,t-c,z],
      [r-c,t,z],[l+c,t,z],[l,t-c,z],[l,b+c,z]];
  }
  function join(mat,a,b) {
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length; s.face(mat,[a[i],a[j],b[j],b[i]]);
    }
  }

  // The bin has a flared, separate rim. Its tapered sides lead into an
  // actual shallow opening rather than a dark patch laid on a flat top.
  const by=-.21;
  const foot=corners(0,by,.394,.243,.019,.009);
  const shoulder=corners(0,by,.424,.278,.023,.566);
  const lip=corners(0,by,.446,.300,.025,.571);
  const rim=corners(0,by,.446,.300,.025,.597);
  const mouth=corners(0,by,.325,.174,.014,.597);
  const inset=corners(0,by,.315,.166,.013,.522);
  s.face(s.color,foot.slice().reverse());
  join(s.color,foot,shoulder); join(s.color,shoulder,lip);
  join(s.color,lip,rim); join(s.color,rim,mouth); join(dark,mouth,inset);
  s.face(dark,inset);

  // Centre divider splits a single recessed top deck into two visible slots.
  // No labels, removable containers or obscured device behind the rack.
  const cy=.165, w=.477, d=.395, z0=.079, h=.812;
  const base=corners(0,cy,w,d,.006,z0);
  const top=corners(0,cy,w,d,.006,h);
  const slot=corners(.034,cy,.296,.300,.004,h);
  const low=corners(.034,cy,.291,.295,.004,.708);
  s.face(steel,base.slice().reverse()); join(steel,base,top);
  join(steel,top,slot); join(dark,slot,low); s.face(dark,low);
  s.box(steel,.034,cy,.784,.296,.034,h-.784);
  for(const x of [-.197,.197])for(const y of [cy-.151,cy+.151]){
    s.beam(rubber,[x-.011,y,.035],[x+.011,y,.035],.034,12);
    s.box(steel,x,y,.056,.014,.020,.023);
  }
  // Identical registered collision envelope, even across the small gap.
  s.block(0,0,item.w,item.d,.83);
  return true;
}
