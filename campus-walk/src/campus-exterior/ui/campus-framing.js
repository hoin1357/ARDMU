// Fit the *occupied* campus rather than the empty corners of the rectangular
// neighbourhood. Perspective is kept: points toward the camera need more room.
import {Vector3,MathUtils} from 'three';
export function campusHomeDirection(aspect,approach) {
  if(approach&&aspect>=.95){
    const along=approach[0].clone().sub(approach[1]);
    return new Vector3(-along.z,0,along.x).normalize().setY(.88).normalize();
  }
  // Keep the long axis of the campus horizontal on a big display, and turn it
  // lengthwise on a phone. The 17° portrait bearing also keeps Hall 7 clear
  // of the top-right controls. A continuous turn avoids a jump on foldables.
  const t=MathUtils.clamp((aspect-.62)/(2.05-.62),0,1);
  const a=MathUtils.degToRad(17+68*t);
  return new Vector3(Math.cos(a),1.05,Math.sin(a)).normalize();
}
export function campusHomeFit(boxes,target,off,right,up,tanV,aspect) {
  const p=new Vector3(),tanX=tanV*aspect*.90,tanY=tanV*.88;
  let posX=-Infinity,negX=-Infinity,posY=-Infinity,negY=-Infinity;
  for(const box of boxes)for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
    p.set(x,y,z).sub(target);
    const d=p.dot(off),u=p.dot(right)/tanX,v=p.dot(up)/tanY;
    posX=Math.max(posX,d+u);negX=Math.max(negX,d-u);
    posY=Math.max(posY,d+v);negY=Math.max(negY,d-v);
  }
  if(!Number.isFinite(posX))return null;
  // For each axis, opposing frustum bounds give both the minimum distance and
  // centered target; no search, magic campus coordinates or camera tilt.
  const distance=Math.max(1,(posX+negX)/2,(posY+negY)/2);
  const center=target.clone().addScaledVector(right,(posX-negX)*tanX/2)
                             .addScaledVector(up,(posY-negY)*tanY/2);
  return {center,distance};
}

// Position the bus lane above the bottom controls and leave the roof labels
// below the header. Solve the two perspective bounds in camera space.
export function fitBusApproach(anchors,approach,target,off,right,up,tanV,aspect,height){
  // Reserve at least 100 px for the desktop toolbar and the bus in short windows.
  const bottom=tanV*MathUtils.clamp(1-200/height,.25,.66);
  const top=tanV*.86,side=tanV*aspect*.90;
  let upper=-Infinity,lower=Infinity,left=-Infinity,rightmost=-Infinity;
  const p=new Vector3();
  for(const point of [...anchors,...approach]){
    p.copy(point).sub(target);
    const z=p.dot(off),y=p.dot(up);
    upper=Math.max(upper,y+z*top);
    lower=Math.min(lower,y-z*bottom);
    const u=p.dot(right)/side;
    left=Math.max(left,z-u);rightmost=Math.max(rightmost,z+u);
  }
  // In portrait the road runs along the left edge. Include the crossing
  // without sacrificing the opposite row of buildings to the narrow crop.
  const portrait=aspect<.95;
  if(portrait)target.addScaledVector(right,(rightmost-left)*side/2);
  const distance=Math.max(portrait?(left+rightmost)/2:Math.max(left,rightmost),(upper-lower)/(top+bottom));
  // Slide the pivot back along the sightline to retain its campus height.
  const shift=lower+distance*bottom,slide=shift*up.y/off.y;
  target.addScaledVector(up,shift).addScaledVector(off,-slide);
  // Leave space for both carriageways, including the lanes below the stop.
  return (distance+slide)*(portrait?1.12:1.22);
}

// Startup gets its own camera pose; pressing Full view still fits the original
// complete extent. Keep the campus roof centres on screen (not the many empty
// corners of their AABBs). Nearer peripheral walls are allowed to bleed out.
export function overviewOpeningDistance(fullDistance,wide,target,off,right,up,tanV,aspect,anchors) {
  let distance=fullDistance*(wide?.50:.74);
  const d=new Vector3(),tanH=tanV*aspect;
  for(const anchor of anchors) {
    d.copy(anchor).sub(target);
    distance=Math.max(distance,d.dot(off)+Math.max(Math.abs(d.dot(right))/(tanH*.92),Math.abs(d.dot(up))/(tanV*.87)));
  }
  return Math.min(fullDistance,distance);
}
