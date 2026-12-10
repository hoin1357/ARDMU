// Optional, additive Hall 1 review candidate. The original generic backing and
// block relief and the round tables sharing its batched material stay untouched.
// The continuous LOWER edge is visible; its interior width and stand-off are
// estimates. No face behind the upper buildings, lettering or route is claimed.
export const hall1MapReviewItem = [
  'hq-map-low-relief','1h-4f','캠퍼스 입체지도 · 오른쪽 아래 꺾인 부조',
  [35.819,12.807,.852],[34.07,12.85,0],
  '원본에서 보이는 아래쪽 꺾임을 기존 지도 벽에 붙였다. 안쪽 폭, 돌출 깊이, 실제 좌표는 추정.'
];
export function createHall1MapReview(T,drawing) {
  if(drawing?.id!=='1h-4f') return null;
  const row=drawing.furniture?.[40];
  if(row?.kind!=='display_wall'||!row.name.includes('캠퍼스 입체 모형')||
     ![row.x,row.y,row.w,row.d].every(Number.isFinite)||row.w>=row.d) return null;
  const [id,floor,label]=hall1MapReviewItem;
  const group=new T.Group();group.name='estimate/'+id;
  group.userData={estimate:true,reviewId:id,label,floor};
  // Along the photographed outline, pairs are normalized front-elevation
  // coordinates (across, rise). Only the outer bend belongs to the observation.
  const profile=[
    [.356,.339,.027],[.428,.333,.033],[.501,.332,.030],
    [.554,.325,.028],[.635,.311,.026],[.681,.303,.025],
    [.699,.311,.027],[.722,.302,.025],[.749,.290,.028],
    [.772,.280,.029],[.813,.294,.028],[.853,.308,.029],
    [.896,.322,.028],[.923,.345,.027],[.952,.378,.025],
    [.984,.411,.023],[1,.438,.014]
  ];
  const span=row.d*.90, x0=row.x-.055+.001, xf=x0-.041, low=.48, scale=1.28;
  // Convert the west-facing panel to Three plan coordinates (u,height,-v).
  const pt=(s,z,x)=>[x,low+z*scale,-(row.y+(.5-s)*span)];
  const sections=profile.map(([s,below,thick])=>[
    pt(s,below,xf),pt(s,below+thick,xf),pt(s,below+thick,x0),pt(s,below,x0)
  ]);
  const pos=[];const triangle=(a,b,c)=>pos.push(...a,...b,...c);
  const quad=(a,b,c,d)=>{triangle(a,b,c);triangle(a,c,d);};
  // Looking from lower station to higher (increasing Three z), these rings
  // wind clockwise. Reverse the side faces so they face outwards.
  for(let i=1;i<sections.length;i++)for(let j=0;j<4;j++){
    const a=sections[i-1],b=sections[i],k=(j+1)%4;quad(a[j],b[j],b[k],a[k]);
  }
  let q=sections[0];quad(q[0],q[1],q[2],q[3]);q=sections[sections.length-1];quad(q[3],q[2],q[1],q[0]);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  const mat=new T.MeshStandardMaterial({color:0xe2ded2,metalness:.05,roughness:.79});
  mat.name='HQ-review-map-warm-ivory';const mesh=new T.Mesh(geo,mat);
  mesh.name=id+'/lower-return';mesh.receiveShadow=true;mesh.castShadow=true;
  mesh.userData={estimate:true,reviewId:id,campus_plan_floor:floor};
  group.add(mesh);return group;
}
