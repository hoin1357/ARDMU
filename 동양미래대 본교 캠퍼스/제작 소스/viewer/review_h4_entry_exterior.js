// Photo 01 shows six similar small fixtures on the plaza vestibule plinth.
// Extend the five recorded units without editing either of the campus GLBs.
const base='01번 정문 바깥 안내대와 송수구 · ';
const scope='h4-entry-photo01';
const expected=[['송수구 원형 배관',660,132],['송수구 적색 마개',1080,216]];

function onlyEndUnit(T,mesh,indexCount,unitCount){
  const source=mesh.geometry, index=source.getIndex(), pos=source.getAttribute('position');
  if (!index || index.count!==indexCount || !pos) return null;
  // The source mesh has metric plan vertices. This plane is in the clear
  // between units five and four in both of the verified source GLBs.
  const cut=-45.245, refs=[];
  for(let i=0;i<index.count;i+=3){
    const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)];
    const hits=ids.filter(k=>pos.getX(k)<cut).length;
    if(hits&&hits!==3)return null;
    if(hits)refs.push(...ids);
  }
  if(refs.length!==unitCount)return null;
  const shape=new T.BufferGeometry();
  for(const name of ['position','normal','uv','color']){
    const attr=source.getAttribute(name); if(!attr)continue;
    const values=[];
    for(const k of refs)for(let j=0;j<attr.itemSize;j++){
      values.push(attr.getComponent(k,j)-(name==='position'&&j===0?.43:0));
    }
    shape.setAttribute(name,new T.Float32BufferAttribute(values,attr.itemSize));
  }
  shape.computeBoundingBox();
  return shape;
}

export function addHall4EntryExteriorReview(T,model){
  if(model.children.some(n=>n.userData.reviewId===scope))return null;
  const pairs=new Map(), cap=[];
  model.traverse(o=>{
    if(!o.isMesh||o.userData.component_role!=='survey_exterior')return;
    const label=o.userData['부위'];
    if(label===base+'송수구 돌 두겁')cap.push(o);
    for(const [name] of expected)
      if(label===base+name)pairs.set(name,[...(pairs.get(name)??[]),o]);
  });
  if(cap.length!==1||expected.some(([n])=>pairs.get(n)?.length!==1))return null;
  const extra=new T.Group();
  extra.name='4호관 정문 바깥 · 흰 턱의 여섯 번째 작은 설비';
  extra.userData={campus_id:'H4',component_role:'exterior_detail',reviewId:scope,estimate:true};
  model.updateMatrixWorld(true);
  const inverse=model.matrixWorld.clone().invert();
  const common=pairs.get(expected[0][0])[0].matrixWorld;
  if(!expected.every(([name])=>pairs.get(name)[0].matrixWorld.equals(common))||
     !common.equals(cap[0].matrixWorld))return null;
  for(const [name,count,unit] of expected){
    const donor=pairs.get(name)[0],g=onlyEndUnit(T,donor,count,unit);
    if(!g)return null;
    const o=new T.Mesh(g,donor.material);o.name=name+' · 제6 추정';
    o.userData={estimate:true,reviewId:scope,component_role:'exterior_detail'};
    extra.add(o);
  }
  // The label plates are visible, but their lettering is not copied.
  const plate=new T.BoxGeometry(.138,.043,.009);
  const label=new T.MeshStandardMaterial({color:0x493a32,roughness:.66,metalness:.24});
  label.name='작은 짙은 벽부 판';
  for(let i=0;i<6;i++){
    const o=new T.Mesh(plate,label);
    o.name='벽부 판 '+(i+1);o.position.set(-43.74-.43*i,13.483,-49.425);
    o.userData={estimate:true,reviewId:scope,component_role:'exterior_detail'};
    extra.add(o);
  }
  extra.applyMatrix4(inverse.multiply(common));
  model.add(extra);
  return extra;
}

// Photo 57: the white ribbed panel stands on one of the existing stone plinths,
// not in the doorway or on the path. Its length, depth and pitch are estimates.
export function addHall4FieldsidePanelReview(T,model){
  const scope='h4-fieldside-photo57',donors=[];
  if(model.children.some(n=>n.userData.reviewId===scope))return null;
  model.traverse(o=>{
    if(o.isMesh&&o.userData['부위']==='4호관 후문 현장 석재참과 화단 · 좌대 상판')donors.push(o);
  });
  if(donors.length!==1)return null;
  const anchor=donors[0], g=anchor.geometry, p=g.attributes.position;
  if(!p||g.getIndex()?.count!==66)return null;
  g.computeBoundingBox();
  const box=g.boundingBox,close=(a,b)=>Math.abs(a-b)<.012;
  if(!close(box.min.x,-69.72)||!close(box.max.x,-66.50)||!close(box.max.y,13.023)||
     !close(box.min.z,-54.06)||!close(box.max.z,-48.14))return null;
  // Detect the intended one of the two otherwise identical stone blocks.
  let right=0;
  for(let i=0;i<p.count;i++)if(p.getZ(i)>-49&&Math.abs(p.getY(i)-13.023)<.012)right++;
  if(right<4)return null;
  const group=new T.Group();
  group.name='4호관 운동장 쪽 · 흰색 세로살판';
  group.userData={campus_id:'H4',component_role:'exterior_detail',reviewId:scope,estimate:true};
  const white=new T.MeshStandardMaterial({color:0xe1e4e4,roughness:.63,metalness:.17});
  const gray=new T.MeshStandardMaterial({color:0xb6c0c0,roughness:.69,metalness:.11});
  const x0=-69.10,x1=-66.72,mid=(x0+x1)/2,len=x1-x0;
  const z=-48.39,bottom=13.023,top=bottom+.70;
  const piece=(name,m,x,y,zz,w,h,d)=>{
    const m0=new T.Mesh(new T.BoxGeometry(w,h,d),m);
    m0.name=name;m0.position.set(x,y,zz);m0.userData={reviewId:scope,estimate:true,component_role:'exterior_detail'};
    group.add(m0);
  };
  piece('흰 상부 귀틀',white,mid,top-.014,z,len,.029,.180);
  piece('아래 가로 지지대',gray,mid,bottom+.025,z,len,.046,.142);
  const count=35;
  for(let i=0;i<count;i++){
    const x=x0+.041+(len-.082)*i/(count-1);
    piece('세로 흰 살 '+(i+1),white,x,(bottom+top)/2+.014,z,.039,.642,i>30?.151:.126);
  }
  for(const x of [x0+.019,x1-.019])piece('끝 세로 마감',white,x,(bottom+top)/2,z,.035,.70,.160);
  model.updateMatrixWorld(true);
  group.applyMatrix4(model.matrixWorld.clone().invert().multiply(anchor.matrixWorld));
  model.add(group);
  return group;
}
