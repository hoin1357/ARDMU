import {Box3,Ray,Triangle,Vector3} from 'three';

// The resident model has over two million triangles. Index short, consecutive
// runs of faces so the index can share the loaded vertex and index buffers.
const run=24*3,skin=.002;
const half=new Vector3(.15,.83,.15),mid=.86; // feet + .03 through eye + .12

export async function createFlightCollision(model,pause){
 const chunks=[],a=new Vector3(),b=new Vector3(),c=new Vector3(),box=new Box3();
 function vertex(out,g,i){
  return out.fromBufferAttribute(g.position,g.index?g.index[i]:i).applyMatrix4(g.matrix);
 }
 model.updateMatrixWorld(true);
 const meshes=[];
 model.traverse(mesh=>{
  if(!mesh.isMesh||mesh.material.visible===false||mesh.userData.dmuLettering)return;
  // DoorRig sweeps moving leaves in their current pose. Floor groups can be
  // hidden by the camera frustum, so parent visibility is not a collision mask.
  for(let p=mesh;p;p=p.parent)if(p.userData.dmuMovingDoor)return;
  meshes.push(mesh);
 });
 let last=performance.now();
 for(const mesh of meshes){
  const geom=mesh.geometry,position=geom.attributes.position,index=geom.index?.array;
  const count=index?.length??position.count,ranges=new Float32Array(6*Math.ceil(count/run));
  const g={mesh,position,index,matrix:mesh.matrixWorld,count,ranges,bounds:new Box3()};
  for(let start=0,k=0;start<count;start+=run,k+=6){
   const end=Math.min(start+run,count);box.makeEmpty();
   for(let j=start;j<end;j++)box.expandByPoint(vertex(a,g,j));
   box.min.toArray(ranges,k);box.max.toArray(ranges,k+3);g.bounds.union(box);
  }
  chunks.push(g);
  if(performance.now()-last>32){
   await pause();
   last=performance.now();
  }
 }

 // Narrow-phase callbacks consume a,b,c directly. Recheck the mesh flag for
 // split indoor/outdoor surfaces whose visibility changes between views.
 const nearby=new Box3(),candidates=[];
 function visit(test,includeHidden=false){
  const {min:l,max:h}=box;
  // Most camera and flight probes stay within a few metres of the last
  // one. Reuse their broad phase only while it encloses the entire sweep.
  if(!nearby.containsBox(box)){
   nearby.copy(box).expandByScalar(5);
   candidates.length=0;
   for(const g of chunks)if(g.bounds.intersectsBox(nearby))candidates.push(g);
  }
  for(const g of candidates){
   if((!includeHidden&&!g.mesh.visible)||!g.bounds.intersectsBox(box))continue;
   const r=g.ranges;
   for(let k=0,start=0;k<r.length;k+=6,start+=run){
    if(r[k]>h.x||r[k+3]<l.x||r[k+1]>h.y||r[k+4]<l.y||r[k+2]>h.z||r[k+5]<l.z)continue;
    const end=Math.min(start+run,g.count);
    for(let i=start;i<end;i+=3){
     vertex(a,g,i);vertex(b,g,i+1);vertex(c,g,i+2);
     if(Math.min(a.x,b.x,c.x)>h.x||Math.max(a.x,b.x,c.x)<l.x||
        Math.min(a.y,b.y,c.y)>h.y||Math.max(a.y,b.y,c.y)<l.y||
        Math.min(a.z,b.z,c.z)>h.z||Math.max(a.z,b.z,c.z)<l.z)continue;
     if(test(g.mesh))return true;
    }
   }
  }
  return false;
 }
 const ray=new Ray(),point=new Vector3();
 function blockedLine(from,to){
  ray.origin.copy(from);ray.direction.subVectors(to,from).normalize();
  box.makeEmpty().expandByPoint(from).expandByPoint(to).expandByScalar(skin);
  const length=ray.origin.distanceTo(to)-skin;
  return visit(()=>ray.intersectTriangle(a,b,c,false,point)&&point.distanceTo(ray.origin)<length);
 }
 function isTranslucent(m){
  if(!m)return false;
  if(Array.isArray(m))return m.every(x=>x&&(x.alphaTest>0||(x.transparent&&x.opacity<.75)));
  return m.alphaTest>0||(m.transparent&&m.opacity<.75);
 }
 function rayDistance(from,to){
  ray.origin.copy(from);
  const length=ray.origin.distanceTo(to);
  if(length<1e-5)return 0;
  ray.direction.subVectors(to,from).divideScalar(length);
  box.makeEmpty().expandByPoint(from).expandByPoint(to).expandByScalar(skin);
  let best=length;
  visit(()=>{
   if(ray.intersectTriangle(a,b,c,false,point)){
    const dist=point.distanceTo(ray.origin);
    if(dist<best)best=dist;
   }
   return false;
  });
  return best;
 }
 function cameraRayDistance(from,to){
  ray.origin.copy(from);
  const length=ray.origin.distanceTo(to);
  if(length<1e-5)return 0;
  ray.direction.subVectors(to,from).divideScalar(length);
  box.makeEmpty().expandByPoint(from).expandByPoint(to).expandByScalar(skin);
  let best=length;
  visit(mesh=>{
   if(isTranslucent(mesh.material))return false;
   if(ray.intersectTriangle(a,b,c,false,point)){
    const dist=point.distanceTo(ray.origin);
    if(dist<best)best=dist;
   }
   return false;
  });
  return best;
 }

 // Continuous separating-axis test for a translating box and a two-sided
 // triangle. Intersect the time intervals on all 13 axes, including the
 // nine edge cross products. A zero-thickness window still stops a fast move.
 const center=new Vector3(),delta=new Vector3(),axisNormal=new Vector3(),hitNormal=new Vector3();
 const ab=new Vector3(),ac=new Vector3(),bc=new Vector3(),face=new Vector3();
 let enter,leave,first;
 function axis(x,y,z){
  const pa=a.x*x+a.y*y+a.z*z,pb=b.x*x+b.y*y+b.z*z,pc=c.x*x+c.y*y+c.z*z;
  const r=half.x*Math.abs(x)+half.y*Math.abs(y)+half.z*Math.abs(z);
  const lo=Math.min(pa,pb,pc)-r,hi=Math.max(pa,pb,pc)+r;
  const v=delta.x*x+delta.y*y+delta.z*z;
  if(Math.abs(v)<1e-12)return lo<=0&&hi>=0;
  const near=(v>0?lo:hi)/v,far=(v>0?hi:lo)/v;
  if(near>enter){enter=near;axisNormal.set(x,y,z).multiplyScalar(v>0?-1:1);}
  leave=Math.min(leave,far);
  return enter<=leave&&leave>0&&enter<first;
 }
 function edges(e){return axis(0,-e.z,e.y)&&axis(e.z,0,-e.x)&&axis(-e.y,e.x,0);}
 function sweep(){
  a.sub(center);b.sub(center);c.sub(center);
  ab.subVectors(b,a);ac.subVectors(c,a);bc.subVectors(c,b);face.crossVectors(ab,ac);
  if(face.lengthSq()<1e-16)return;
  enter=-Infinity;leave=Infinity;
  if(!axis(1,0,0)||!axis(0,1,0)||!axis(0,0,1)||!axis(face.x,face.y,face.z)||
     !edges(ab)||!edges(ac)||!edges(bc))return;
  // A pre-existing overlap at a walk spawn must not trap the camera.
  if(enter<0&&-enter>=leave)return;
  first=Math.max(0,enter);hitNormal.copy(axisNormal).normalize();
  return first===0;
 }
 const start=new Vector3(),end=new Vector3();
 function move(state,x,y,z,rig,slide=true){
  start.copy(state);delta.set(x,y,z).sub(start);
  if(!Number.isFinite(delta.lengthSq()))return false;
  for(let pass=0;pass<3&&delta.lengthSq()>1e-12;pass++){
   center.copy(start);center.y+=mid;
   box.makeEmpty().expandByPoint(center).expandByPoint(end.addVectors(center,delta)).expandByVector(half);
   first=1;visit(sweep);
   end.copy(start).addScaledVector(delta,first);
   if(rig?.blocks(start,end)){
    let lo=0,hi=first;
    for(let j=0;j<12;j++){
     const t=(lo+hi)/2;
     if(rig.blocks(start,end.copy(start).addScaledVector(delta,t)))hi=t;else lo=t;
    }
    start.addScaledVector(delta,lo);break;
   }
   if(first===1){start.copy(end);break;}
   start.addScaledVector(delta,Math.max(0,first-skin/delta.length()));
   if(!slide)break;
   delta.multiplyScalar(1-first).addScaledVector(hitNormal,-delta.dot(hitNormal));
  }
  if(start.distanceToSquared(state)<1e-12)return false;
  state.x=start.x;state.y=start.y;state.z=start.z;return true;
 }
 move.blockedLine=blockedLine;
 move.rayDistance=rayDistance;
 move.cameraRayDistance=cameraRayDistance;
 // Ease under nearby lintels before the lens reaches their edge. The
 // vertical ray still provides a hard limit for sloping ceilings.
 const ceiling=new Triangle(a,b,c);
 const headroom=new Box3(),margin=new Vector3(3,.3,3),ceilings=[];
 move.cameraHeight=(x,z,feet,height)=>{
  let y=feet+height;
  if(height<=1.4)return y;
  const reach=height>1.8?1.35:0;
  ray.origin.set(x,feet+1.25,z);ray.direction.set(0,1,0);
  box.min.set(x-reach,feet+1.25,z-reach);box.max.set(x+reach,y+.16,z+reach);
  // A turning camera repeatedly probes the same patch of ceiling. Record
  // its world triangles once, but still test the current visibility mask.
  if(!headroom.containsBox(box)){
   headroom.copy(box).expandByVector(margin);
   box.copy(headroom);ceilings.length=0;
   visit(mesh=>{ceilings.push({mesh,a:a.clone(),b:b.clone(),c:c.clone()});},true);
  }
  for(const face of ceilings){
   if(!face.mesh.visible)continue;
   a.copy(face.a);b.copy(face.b);c.copy(face.c);
   if(ray.intersectTriangle(a,b,c,false,point))y=Math.min(y,point.y-.16);
   else if(reach&&a.y>feet+1.9&&a.y<y+.16&&Math.abs(a.y-b.y)+Math.abs(a.y-c.y)<.001){
    ceiling.closestPointToPoint(ray.origin,point);
    const t=Math.hypot(point.x-x,point.z-z)/reach;
    if(t<1)y=Math.min(y,a.y-.16+(feet+height-a.y+.16)*t*t*(3-2*t));
   }
  }
  return y;
 };
 return move;
}
