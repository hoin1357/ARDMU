// Fit the *occupied* campus rather than the empty corners of the rectangular
// neighbourhood. Perspective is kept: points toward the camera need more room.
import {Vector3,MathUtils} from 'three';
export function campusHomeDirection(aspect) {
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
