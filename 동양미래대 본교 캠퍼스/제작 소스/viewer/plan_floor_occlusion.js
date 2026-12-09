// Use the measured footprints at floor level to soften indirect light beside
// partitions and under furniture. All pieces of a floor share one UV atlas.
export function applyFloorOcclusion(T,group,obstacles){
  const slabs=group.children.filter(mesh=>mesh.userData.plan_floor_surface);
  if(!slabs.length)return;
  const bounds=new T.Box3();
  for(const mesh of slabs){
    mesh.geometry.computeBoundingBox();
    bounds.union(mesh.geometry.boundingBox);
  }
  const x0=bounds.min.x-.5,y0=-bounds.max.z-.5;
  const spanX=bounds.max.x-x0+.5,spanY=-bounds.min.z-y0+.5;
  const nx=Math.max(8,Math.min(768,Math.ceil(spanX*7)));
  const ny=Math.max(8,Math.min(768,Math.ceil(spanY*7)));
  const pixels=new Uint8Array(nx*ny*4).fill(255);
  for(const q of obstacles){
    if(q.bottom>.20||q.top<.18)continue;
    const reach=Math.min(.65,.14+q.top*.14);
    const [left,bottom,right,top]=q.bounds;
    const lowX=Math.max(0,Math.floor((left-reach-x0)*nx/spanX));
    const highX=Math.min(nx-1,Math.ceil((right+reach-x0)*nx/spanX));
    const lowY=Math.max(0,Math.floor((bottom-reach-y0)*ny/spanY));
    const highY=Math.min(ny-1,Math.ceil((top+reach-y0)*ny/spanY));
    for(let j=lowY;j<=highY;j++)for(let i=lowX;i<=highX;i++){
      const dx=x0+(i+.5)*spanX/nx-q.x,dy=y0+(j+.5)*spanY/ny-q.y;
      const a=Math.max(0,Math.abs(dx*q.cs+dy*q.sn)-q.hw);
      const b=Math.max(0,Math.abs(-dx*q.sn+dy*q.cs)-q.hd);
      const distance=Math.hypot(a,b);
      if(distance>=reach)continue;
      const shade=Math.round(255*(1-.32*(1-distance/reach)**2));
      const offset=4*(j*nx+i);
      if(shade<pixels[offset])pixels[offset]=pixels[offset+1]=pixels[offset+2]=shade;
    }
  }
  const map=new T.DataTexture(pixels,nx,ny,T.RGBAFormat);
  map.name=group.name+' 바닥 간접광';map.channel=1;
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  for(const mesh of slabs){
    const geom=mesh.geometry,pos=geom.getAttribute('position');
    const uv=new Float32Array(2*pos.count);
    for(let i=0;i<pos.count;i++){
      uv[2*i]=(pos.getX(i)-x0)/spanX;
      uv[2*i+1]=(-pos.getZ(i)-y0)/spanY;
    }
    geom.setAttribute('uv1',new T.BufferAttribute(uv,2));
    mesh.material=mesh.material.clone();
    mesh.material.aoMap=map;
  }
}
