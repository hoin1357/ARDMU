// Geometry is laid out in metric plan coordinates (east, north, up). A single
// indexed mesh per finish keeps large libraries of chairs and shelves cheap.
export function createPlanShapes(T, group, materialFor, floorId) {
  const batches = new Map();
  function face(key, points, uvs) {
    if (points.length < 3) return;
    const xyz = points.map(([x,y,h])=>[x,h,-y]);
    let nx=0, ny=0, nz=0;
    for (let i=0;i<xyz.length;i++) {
      const p=xyz[i], q=xyz[(i+1)%xyz.length];
      nx+=(p[1]-q[1])*(p[2]+q[2]); ny+=(p[2]-q[2])*(p[0]+q[0]); nz+=(p[0]-q[0])*(p[1]+q[1]);
    }
    const n=Math.hypot(nx,ny,nz);
    if (n<1e-8) return;
    if (!batches.has(key)) batches.set(key,{positions:[], normals:[], uvs:[], indices:[]});
    const batch=batches.get(key), start=batch.positions.length/3;
    for(let i=0;i<xyz.length;i++) {
      const [x,y,h]=points[i];
      const uv=uvs?.[i] ?? (Math.abs(ny)>=Math.max(Math.abs(nx),Math.abs(nz))?[x,y]:
        Math.abs(nx)>Math.abs(nz)?[y,h]:[x,h]);
      batch.positions.push(...xyz[i]); batch.uvs.push(...uv); batch.normals.push(nx/n,ny/n,nz/n);
    }
    for(let i=1;i<xyz.length-1;i++) batch.indices.push(start,start+i,start+i+1);
  }
  function side(key,p,q,r,s) {
    const w=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]);
    face(key,[p,q,r,s],[[0,p[2]],[w,q[2]],[w,r[2]],[0,s[2]]]);
  }
  function shell(key,bottom,top) {
    face(key,bottom.slice().reverse()); face(key,top);
    bottom.forEach((p,i)=>{const j=(i+1)%bottom.length;side(key,p,bottom[j],top[j],top[i]);});
  }
  function box(key,x,y,z,w,d,h,angle=0) {
    if(w<=0 || d<=0 || h<=0) return;
    const cs=Math.cos(angle*Math.PI/180), sn=Math.sin(angle*Math.PI/180);
    const bottom=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+u*cs-v*sn,y+u*sn+v*cs,z]);
    shell(key,bottom,bottom.map(([u,v])=>[u,v,z+h]));
  }
  function cylinder(key,x,y,z,rb,rt,h,count=16) {
    if(h<=0 || Math.max(rb,rt)<=0) return;
    const bottom=[],top=[];
    for(let i=0;i<count;i++) {
      const t=i*2*Math.PI/count, cs=Math.cos(t),sn=Math.sin(t);
      bottom.push([x+rb*cs,y+rb*sn,z]); top.push([x+rt*cs,y+rt*sn,z+h]);
    }
    shell(key,bottom,top);
  }
  function beam(key,from,to,r,n=8) {
    const axis=new T.Vector3(...to).sub(new T.Vector3(...from)).normalize();
    const u=new T.Vector3().crossVectors(Math.abs(axis.z)<.85?new T.Vector3(0,0,1):new T.Vector3(0,1,0),axis).normalize();
    const v=new T.Vector3().crossVectors(axis,u), ends=[[],[]];
    for(let i=0;i<n;i++){
      const theta=2*Math.PI*i/n, offset=u.clone().multiplyScalar(r*Math.cos(theta)).addScaledVector(v,r*Math.sin(theta));
      for(let j=0;j<2;j++){const p=j?to:from;ends[j].push([p[0]+offset.x,p[1]+offset.y,p[2]+offset.z]);}
    }
    shell(key,...ends);
  }
  function finish(){
    for(const [key,b] of batches){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(b.positions,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(b.normals,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(b.uvs,2)); geo.setIndex(b.indices);
      geo.computeBoundingSphere();
      const isFloor=key.startsWith('floor:');
      const mesh=new T.Mesh(geo,materialFor(isFloor?key.slice(6):key));
      if(isFloor)mesh.userData.plan_floor_surface=true;
      mesh.name=floorId+' '+key; mesh.userData.campus_plan_floor=floorId;
      mesh.receiveShadow=true; group.add(mesh);
    }
    batches.clear();
  }
  return {face,box,cylinder,beam,finish};
}
