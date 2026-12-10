// Hall 8, 1F: gallery bench against the white end wall, not the window/waiting-room seats.
// V12 02:10.767 / 02:11.000 / 02:11.500: two separate frames, each showing two shells,
// an empty pitch, and one shell. Reuse the baked meshes' actual geometry and materials.
// Native rebakes have the marker below and already contain the two local furniture blocks.
const marker='갤러리 연녹색 좌석 2틀 여섯 자리';
const tag='photo-review/Hall8/1F/gallery-green-two-frames';
const slots=[-1.5,-.5,1.5], centres=[31.88,34.06], pitch=.51;
const u0=33.37,v0=-.266,leg0=(1.5-.54)*.53,leg1=(2-.54)*pitch;
const original=[u0-.795,v0-.272,u0+.795,v0+.272,.015,.77];
const members=[
  // label, material suffix, all stock triangles, local stock triangles, single template, type
  ['대기실 녹색 연결 의자','waiting_green',720,240,80,'seat'],
  ['연결의자 받침판','steel',216,36,12,'mount'],
  ['의자 공통 강재 가로대','steel',72,12,12,'rail'],
  ['의자 금속 다리','metal',144,24,12,'leg'],
  ['의자 바닥 T자발','steel',144,24,12,'foot']
];
const states=new WeakMap();
const near=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<.001;
function indexed(src,ii){
  const copy=src.clone();copy.clearGroups();copy.setIndex(ii);copy.setDrawRange(0,ii.length);
  return copy;
}
// A compact template contains only vertices actually referenced by the selected fixture: no
// dormant far-room positions affect culling, export or local bounds. Attribute getters decode
// normalized/quantized data identically in the full and meshopt GLBs.
function template(T,src,indices,transform,pivot){
  const remap=new Map(),unique=[];
  const compact=indices.map(i=>{
    if(!remap.has(i)){remap.set(i,unique.length);unique.push(i);}
    return remap.get(i);
  });
  const out=new T.BufferGeometry();
  for(const [key,attr] of Object.entries(src.attributes)){
    const dest=[];
    for(const i of unique)for(let k=0;k<attr.itemSize;k++)
      dest.push(attr.getComponent(i,k));
    out.setAttribute(key,new T.Float32BufferAttribute(dest,attr.itemSize));
  }
  out.setIndex(compact);out.applyMatrix4(transform);out.translate(-pivot,0,0);
  out.computeBoundingBox();out.computeBoundingSphere();return out;
}
export function applyH8GallerySeats(T,level){
  const g=level?.group,p=level?.plan;
  if(!g||p?.id!=='inside8f1')return null;
  if(states.has(g))return states.get(g).layer;
  if(g.getObjectByName(tag)||!Array.isArray(p.blocks))return null;
  const index=p.blocks.findIndex(b=>b.length===6&&original.every((v,i)=>near(v,b[i])));
  const [x,n,h]=p.origin||[],a=p.angle;
  if(index<0||![x,n,h,a].every(Number.isFinite))return null;
  const all=[];let native=false;
  g.traverse(o=>{
    if(!o.isMesh||o.userData.survey_level!=='inside8f1')return;
    if(o.userData['부위']?.endsWith(' · '+marker))native=true;
    all.push(o);
  });
  if(native)return null;
  g.updateWorldMatrix(true,true);
  const layer=new T.Group();layer.name=tag;layer.position.set(x,h,-n);layer.rotation.y=a;
  layer.updateMatrix();const inv=layer.matrix.clone().invert(),probe=new T.Vector3();
  const prepared=[];
  for(const [part,mat,count,localCount,one,kind] of members){
    const found=all.filter(o=>o.userData['부위']?.endsWith(' · '+part)&&
      o.material?.name?.endsWith(' · '+mat));
    if(found.length!==1)return null;
    const mesh=found[0],src=mesh.geometry,xyz=src.attributes.position,ii=src.index;
    if(!xyz||xyz.itemSize!==3||(ii?.count??xyz.count)!==3*count||src.groups.length>1||
      (src.groups.length&&src.groups[0].start!==0)||src.drawRange.start!==0||src.drawRange.count<3*count)return null;
    const matrix=inv.clone().multiply(mesh.matrixWorld);
    const coord=[],inside=[];
    for(let i=0;i<xyz.count;i++){
      probe.fromBufferAttribute(xyz,i).applyMatrix4(matrix);
      coord.push(probe.x);
      inside.push(Math.abs(probe.x-u0)<.804&&Math.abs(-probe.z-v0)<.292&&probe.y>-.005&&probe.y<.782);
    }
    const keep=[],onePart=[];let removed=0;
    for(let i=0;i<count*3;i+=3){
      const tri=ii?[ii.getX(i),ii.getX(i+1),ii.getX(i+2)]:[i,i+1,i+2];
      const hits=tri.filter(j=>inside[j]).length;
      if(hits===0){keep.push(...tri);continue;}
      if(hits!==3)return null;
      removed++;
      // Pick the middle seat/mount, complete beam, or negative-u leg/foot as templates.
      if(kind==='rail'||tri.every(j=>
        ['seat','mount'].includes(kind)?Math.abs(coord[j]-u0)<.252:coord[j]<u0-.34))
        onePart.push(...tri);
    }
    if(removed!==localCount||onePart.length!==one*3)return null;
    prepared.push({mesh,src,matrix,keep,onePart,kind});
  }
  // Only mutate after every affected source and furniture block has matched.
  const changed=[];
  for(const job of prepared){
    const {mesh,src,matrix,keep,onePart,kind}=job;
    const pivot=u0-(['leg','foot'].includes(kind)?leg0:0);
    const shape=template(T,src,onePart,matrix,pivot),cut=indexed(src,keep);
    changed.push({mesh,src,shape,cut});
    for(let b=0;b<centres.length;b++){
      const centre=centres[b],offsets=['seat','mount'].includes(kind)?slots.map(i=>i*pitch):
        kind==='rail'?[0]:[-leg1,leg1];
      for(let k=0;k<offsets.length;k++){
        const piece=new T.Mesh(shape,mesh.material);
        piece.name='H8-gallery-'+kind+'-'+(b+1)+'-'+(k+1);
        piece.position.x=centre+offsets[k];
        if(kind==='rail')piece.scale.x=(4*pitch-.09)/(3*.53-.09);
        piece.castShadow=mesh.castShadow;piece.receiveShadow=mesh.receiveShadow;
        piece.userData={nonInteractive:true,modelRelativeEstimate:true};
        layer.add(piece);
      }
    }
  }
  const oldBlock=p.blocks[index],boxes=centres.map(u=>[u-2*pitch,v0-.274,u+2*pitch,v0+.287,.015,.772]);
  p.blocks.splice(index,1,...boxes);
  for(const t of changed)t.mesh.geometry=t.cut;
  layer.userData={reviewId:tag,seatCount:6,frameCount:2};g.attach(layer);
  states.set(g,{layer,changed,boxes,oldBlock});return layer;
}
export function removeH8GallerySeats(level){
  const g=level?.group,blocks=level?.plan?.blocks,k=g&&states.get(g);
  if(!k||!blocks||!k.changed.every(t=>t.mesh.geometry===t.cut))return false;
  const j=blocks.indexOf(k.boxes[0]);
  if(j<0||blocks[j+1]!==k.boxes[1])return false;
  blocks.splice(j,2,k.oldBlock);k.layer.removeFromParent();
  for(const t of k.changed){t.mesh.geometry=t.src;t.cut.dispose();t.shape.dispose();}
  states.delete(g);return true;
}
