// V12-03 02:39.000, 02:39.267 and 02:39.500: only the first blue row
// beside the inlet of the window exhibition corridor. Dimensions are model-relative estimates.
// No images, no navigation mutations. The already-modelled spine and T feet remain.
export const h8BlueBenchEId='photo-review/Hall8/1F/window-blue-caps-E';
export const h8BlueBenchERef={u:38.20,v:-6.77,pitch:.384,gap:.022,
  block:[37.928,-7.565,38.472,-5.975,.015,.77]};
const nativeName='창가 파랑 연결 의자 · V12-03 앞 4쿠션';
const oldName='창가 파랑 연결 의자';
const state=new WeakMap();

function cap(T) {
  // Rings of rounded rectangles make a low, softly crowned pad rather than a dining-chair shell.
  const dims=[
    [.392,.217,.151,.045],[.401,.239,.171,.057],[.418,.248,.181,.065],
    [.441,.246,.178,.067],[.455,.231,.165,.066],[.464,.191,.128,.056],
  ];
  const p=[], faces=[], arc=6, count=4*(arc+1);
  for(const [z,ru,rv,r] of dims){
    for(let corner=0;corner<4;corner++){
      const cu=(corner===0||corner===3?1:-1)*(ru-r);
      const cv=(corner<2?1:-1)*(rv-r);
      for(let j=0;j<=arc;j++){
        const a=Math.PI*.5*(corner+j/arc);
        p.push(cu+r*Math.cos(a),z,-(cv+r*Math.sin(a)));
      }
    }
  }
  for(let k=0;k<dims.length-1;k++)for(let i=0;i<count;i++){
    const j=(i+1)%count,a=k*count+i,b=k*count+j,c=b+count,d=a+count;
    faces.push(a,b,c,a,c,d);
  }
  const bottom=p.length/3, top=bottom+1, last=(dims.length-1)*count;
  p.push(0,.392,0,0,.467,0);
  for(let i=0;i<count;i++){const j=(i+1)%count; faces.push(bottom,j,i,top,last+i,last+j);}
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setIndex(faces);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}

const close=(a,b)=>Math.abs(a-b)<.001;
const isPart=(o,label)=>o?.isMesh&&o.userData.survey_level==='inside8f1'&&
  o.userData['부위']?.endsWith(' · '+label);

export function applyH8BlueBenchE(T,level) {
  const p=level?.plan,g=level?.group;
  if(!g||p?.id!=='inside8f1')return null;
  if(state.has(g))return state.get(g).added;
  if(g.getObjectByName(h8BlueBenchEId))return null;
  const {u,v,pitch,block}=h8BlueBenchERef;
  if(!p.blocks?.some(b=>block.every((x,i)=>close(x,b[i]))))return null;
  const [ox,on,h]=p.origin??[],a=p.angle;
  if(![ox,on,h,a].every(Number.isFinite))return null;
  const targets=[];let baked=false;
  g.traverse(o=>{
    if(isPart(o,nativeName))baked=true;
    if(isPart(o,oldName)&&o.material?.name==='현장사진 · waiting_blue')targets.push(o);
  });
  // Reject a different model rather than clipping an adjacent row or the metal hardware.
  if(baked||targets.length!==1)return null;
  const mesh=targets[0],old=mesh.geometry,xyz=old.attributes?.position,idx=old.index;
  if(!xyz||xyz.itemSize!==3||(idx?.count??xyz.count)!==3*720)return null;
  if(old.groups.length>1||(old.groups.length&&old.groups[0].start!==0))return null;
  if(old.drawRange.start!==0||old.drawRange.count<720*3)return null;
  g.updateWorldMatrix(true,true);
  const c=Math.cos(a),s=Math.sin(a),reading=new T.Vector3(),points=[];
  for(let i=0;i<xyz.count;i++){
    reading.fromBufferAttribute(xyz,i).applyMatrix4(mesh.matrixWorld);
    const x=reading.x-ox,n=-reading.z-on;
    const du=c*x+s*n-u,dv=-s*x+c*n-v,y=reading.y-h;
    points.push(Math.abs(du)<.293&&Math.abs(dv)<.823&&y>.384&&y<.785);
  }
  const keep=[];let removed=0;
  for(let i=0;i<720*3;i+=3){
    const j=idx?idx.getX(i):i,k=idx?idx.getX(i+1):i+1,l=idx?idx.getX(i+2):i+2;
    const hits=Boolean(points[j])+Boolean(points[k])+Boolean(points[l]);
    if(hits===3)removed++;
    else if(hits===0)keep.push(j,k,l);
    else return null;
  }
  if(removed!==240||keep.length!==3*480)return null;

  const cut=old.clone();
  cut.setIndex(keep);cut.clearGroups();cut.setDrawRange(0,keep.length);
  // The retained triangles, vertex arrays, buffer features and material remain exactly the same.
  const added=new T.Group(),shape=cap(T),upholstery=mesh.material.clone();
  added.name=h8BlueBenchEId;
  added.userData={reviewId:h8BlueBenchEId,estimate:true,nonInteractive:true,padCount:4,replacedTriangles:removed};
  upholstery.name='H8 1F window bench E / cobalt upholstery';
  upholstery.color.setHex(0x315699);upholstery.roughness=.56;upholstery.metalness=0;
  for(let i=0;i<4;i++){
    const pad=new T.Mesh(shape,upholstery);
    pad.name='h8-blue-bench-cap-E-'+(i+1);pad.castShadow=mesh.castShadow;pad.receiveShadow=mesh.receiveShadow;
    pad.userData.estimate=true;pad.position.set(u,0,-(v+(i-1.5)*pitch));added.add(pad);
  }
  added.position.set(ox,h,-on);added.rotation.y=a;
  g.attach(added);
  mesh.geometry=cut;
  state.set(g,{added,mesh,old,cut,shape,upholstery});
  return added;
}

export function removeH8BlueBenchE(level) {
  const g=level?.group,k=g&&state.get(g);
  if(!k||k.mesh.geometry!==k.cut)return false;
  k.mesh.geometry=k.old;k.added.removeFromParent();
  k.cut.dispose();k.shape.dispose();k.upholstery.dispose();state.delete(g);
  return true;
}
