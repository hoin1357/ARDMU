// Yard survey 25: estimate only the small physical bridge from the broad
// glass roof to the four existing frame corners. Packed and full models use
// the same source tags. A regenerated model already has these fastenings.
const stem='2호관 안마당 현장 대조 · ';
const roofLabel=stem+'화단 옆 옅은 유리 지붕';
const frameLabel=stem+'화단 옆 차양 윗틀';
const regenLabel=stem+'유리 차양 지붕 모서리 연결구';
const runtime='review-estimate/h2/courtyard-canopy-roof-fasteners';
export function addHall2CanopyFasteners(T,model){
 if(!model)return null;
 let baked=false,existing=null;const roofs=[], frames=[];
 model.traverse(o=>{
   if(o.name===runtime)existing=o;
   if(!o.isMesh||o.userData.component_role!=='survey_exterior')return;
   const role=o.userData['부위'];
   if(role===roofLabel)roofs.push(o);
   if(role===frameLabel)frames.push(o);
   if(role===regenLabel)baked=true;
 });
 if(existing||baked||roofs.length!==1||frames.length!==1||roofs[0].parent!==frames[0].parent)return existing;
 const roof=roofs[0], f=frames[0];
 roof.geometry.computeBoundingBox();f.geometry.computeBoundingBox();
 const roofBox=roof.geometry.boundingBox, frame=f.geometry.boundingBox;
 const gap=roofBox.min.y-frame.max.y;
 if(roof.position.distanceTo(f.position)>.004||roof.quaternion.angleTo(f.quaternion)>.001||
    roof.scale.distanceTo(f.scale)>.001||gap<.078||gap>.121)return null;
 const width=frame.max.x-frame.min.x,depth=frame.max.z-frame.min.z;
 if(Math.abs(width-3.38)>.025||Math.abs(depth-1.98)>.025)return null;
 const g=new T.Group();g.name=runtime;g.userData={estimate:true,reviewId:'h2-shelter-roof-fasteners'};
 const metal=new T.MeshStandardMaterial({color:0xa9b0af,roughness:.25,metalness:.77});
 metal.name='H2 estimated metal retainer';
 const pin=new T.CylinderGeometry(.026,.026,gap+.006,10);
 const plate=new T.CylinderGeometry(.044,.044,.018,12);
 function put(geom,x,y,z){const m=new T.Mesh(geom,metal);m.position.set(x,y,z);g.add(m);}
 for(const x of [frame.min.x+.065,frame.max.x-.065])for(const z of [frame.min.z+.065,frame.max.z-.065]){
  put(pin,x,frame.max.y+gap/2-.001,z);
  put(plate,x,roofBox.min.y-.008,z);
 }
 roof.add(g);return g;
}
