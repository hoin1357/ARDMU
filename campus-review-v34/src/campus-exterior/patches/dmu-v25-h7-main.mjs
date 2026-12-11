// v25: H7 main forecourt entrance only. Follows the registered v23 courtyard.
// Original Dec 4 161252 58.5,60.5,61.5,62.5,63.5,64.0 s and
// basketball→H7 60.5–62.0 s plus survey stills 41/42/44. No source images
// or H7 interior are included. The bounded doorway reveal is exterior-only.
export const frame={
  x:-147.60,n:161.42,phi:.99/Math.hypot(.99,35.63),co:35.63/Math.hypot(.99,35.63)
};
export const place=(u,d,y)=>[frame.x-frame.phi*u+frame.co*d,y,-frame.n-frame.co*u-frame.phi*d];
export const local=(x,y,z)=>[-frame.phi*(x-frame.x)+frame.co*(-z-frame.n),
  frame.co*(x-frame.x)+frame.phi*(-z-frame.n),y];
export const review=[
  {name:'정면',eye:place(-.12,6.80,23.15),target:place(-.02,.30,23.02),f:284},
  {name:'6호관 쪽에서 본 주현관',eye:place(-4.70,4.35,23.17),target:place(-.7,.35,23.03),f:264},
  {name:'흙마당 방향에서 본 주현관',eye:place(4.95,8.75,23.18),target:place(.13,.29,23.03),f:316},
];
export function apply(T,root) {
  const tag='h7MainEntranceV25';
  if(root.userData[tag])return root.userData[tag];
  root.updateMatrixWorld(true);
  let hall;const idx=new Map();
  root.traverse(o=>{if(o.userData.campus_id==='H7'&&o.userData._sourceIndex===4559)hall=o;if(Number.isInteger(o.userData._sourceIndex))idx.set(o.userData._sourceIndex,o)});
  const old=hall?.getObjectByName('7호관 · 주현관과 마당의 돌포장/흙마당 테두리');
  const ids=[4427,4429,4430,4431,4432,4434,4435,4436,4459,4473,4530,4531,4532,4533,4534,4535,4536,4537];
  const oldNames=['현관 차양의 얇은 판금 하단','현관 차양의 편평한 청회색 판','현관 차양의 판금 이음',
    '실제 네 칸 주현관의 잿빛 유리','실제 네 칸 주현관의 위 유리 반사','실제 네 칸 주현관의 낮은 유리 반사',
    '금속 문짝 테두리와 아래 판','금속 문짝 테두리와 위 판','두 문 중앙의 금속 가로 프레임','주현관 네 면의 세로 문틀',
    '현관 문짝의 세로 손잡이','돌참 앞 배수 이음과 닫힌 가장자리','회녹색 현관 돌참 실제 줄눈'];
  const oldMeshes=oldNames.map(n=>old?.children.find(o=>o.name==='7호관 · '+n));
  const tucked=[4438,4468].map(i=>idx.get(i));
  if(!root.userData.h7CourtV23?.applied||ids.some(i=>!idx.get(i))||oldMeshes.some(o=>!o?.isMesh)||
    !/바깥 문틀/.test(idx.get(4436)?.userData._sourceName??'')||tucked.some(o=>!o?.isMesh))
    return {applied:false,reason:'Exact v23 courtyard and v24 H7 facade not present'};
  const group=new T.Group(); group.name='7호관 · 바깥 주현관과 얕은 돌계단';
  group.userData={dmuExteriorPatch:true,reviewId:tag,component_role:'survey_exterior'};
  group.matrix.copy(hall.matrixWorld).invert();group.matrixAutoUpdate=false;
  const floor=21.687,head=23.858,plateLo=23.892,plateHi=24.642,doorD=.081,nose=1.905;
  const portalW=1.665, wallD=.246, rear=-.515;
  // Split just the two known side-facing primitive faces within the threshold/
  // door rectangle; the rest of the wall and all other levels stay as-is.
  function hole(o) {
    const a=o.geometry.attributes.position, normals=o.geometry.attributes.normal, I=o.geometry.index;
    const inv=o.matrixWorld.clone().invert(), nmat=new T.Matrix3().getNormalMatrix(o.matrixWorld);
    const backNorm=new T.Matrix3().getNormalMatrix(inv);
    const cut=(r,f)=>{
      let out=[];if(!r.length)return out;let p=r.at(-1),s=f(p);
      for(const q of r){const t=f(q);if((s>=0)!==(t>=0)){const j=s/(s-t);out.push(p.map((v,i)=>v+(q[i]-v)*j));}if(t>=0)out.push(q);p=q;s=t;}
      return out;
    };
    const F=[v=>v[0]+portalW,v=>portalW-v[0],v=>v[2]-(floor-.020),v=>head+.045-v[2]];
    const xyz=[], uvNormal=[], Q=new T.Vector3();
    const tri=(r)=>{
      for(let j=1;j<r.length-1;j++){
        const bs=[r[0],r[j],r[j+1]].map(p=>new T.Vector3(...place(p[0],p[1],p[2])).applyMatrix4(inv));
        if(new T.Triangle(...bs).getArea()<1e-8)continue;
        for(let k=0;k<3;k++)xyz.push(...bs[k].toArray());
        for(const x of [r[0],r[j],r[j+1]])uvNormal.push(...Q.set(x[3],x[4],x[5]).applyNormalMatrix(backNorm).toArray());
      }
    };
    let hostCut=0;
    for(let i=0;i<(I?.count??a.count);i+=3){
      const r=[0,1,2].map(j=>{
        const k=I?I.getX(i+j):i+j, p=local(...Q.fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld).toArray());
        const n=normals?Q.fromBufferAttribute(normals,k).applyNormalMatrix(nmat).toArray():[frame.co,0,-frame.phi];
        return [...p,...n];
      });
      if(!r.every(p=>p[1]>-.24&&p[1]<.24)||r.every(p=>p[0]<-portalW)||r.every(p=>p[0]>portalW)||r.every(p=>p[2]>head+.045)||r.every(p=>p[2]<floor-.02)){tri(r);continue;}
      let inside=r;
      for(const f of F){if(inside.length<3)break;inside=cut(inside,f);}
      if(inside.length<3){tri(r);continue;}
      hostCut++;
      inside=r;
      for(const f of F){if(inside.length<3)break;tri(cut(inside,v=>-f(v)));inside=cut(inside,f);}
    }
    if(hostCut<1)return null;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(uvNormal,3));g.computeBoundingSphere();
    return {g,hostCut};
  }
  const exclusions=tucked.map(hole);
  if(exclusions.some(v=>!v))return {applied:false,reason:'No exact front-face portal intersection found; no source mutated'};
  const colors={plate:'#b3bec8',plateLight:'#b7c2cd',metalEdge:'#a3afb8',joint:'#879299',
    roof:'#adb5b7',underside:'#a6a08e',uJoint:'#7f7b6d',lamp:'#d2d0b5',
    stone:'#a5a29a',stone2:'#aaa8a0',stone3:'#a1a098',grout:'#89867b',
    red:'#926b60',redAlt:'#9f7467',redDark:'#896256',mortar:'#b39c8b',
    reveal:'#9c9689',rubber:'#55554a',frame:'#a4a59c',steel:'#bebfb5',
    tint:'#8b9b91',tint2:'#849491',back:'#7c8272',warm:'#aaa58c',shade:'#75776c',
    dark:'#76796e',tactile:'#c5ac68',dots:'#d2b571',tactile2:'#b8a16d'};
  const stock=new Map(), bucket=new Map();
  const mat=(c)=>{
    if(!stock.has(c)){
      const clear=/^tint/.test(c);
      stock.set(c,new T.MeshStandardMaterial({name:clear?'출입구 유리 '+c:c,color:colors[c],side:T.DoubleSide,
        transparent:clear,opacity:clear?(c==='tint'?.41:.48):1,depthWrite:!clear,
        roughness:clear?.43:.89,metalness:['steel','frame','plate','plateLight'].includes(c)?.12:0}));
    }
    return stock.get(c);
  };
  function q(name,c,a,b,d,e,walk=false){
    const k=name+'#'+c;
    if(!bucket.has(k))bucket.set(k,{name,c,p:[],walk});
    const p=bucket.get(k).p;
    for(const x of [a,b,d,a,d,e])p.push(...place(...x));
  }
  function face(n,c,u0,u1,d,z0,z1){q(n,c,[u0,d,z0],[u1,d,z0],[u1,d,z1],[u0,d,z1]);}
  function top(n,c,u0,u1,d0,d1,z,walk=false){q(n,c,[u0,d0,z],[u0,d1,z],[u1,d1,z],[u1,d0,z],walk);}
  function box(n,c,u0,u1,d0,d1,lo,hi){
    const a=[u0,d0,lo],b=[u1,d0,lo],d=[u1,d1,lo],e=[u0,d1,lo];
    const A=[u0,d0,hi],B=[u1,d0,hi],D=[u1,d1,hi],E=[u0,d1,hi];
    q(n,c,a,b,d,e);q(n,c,A,E,D,B);q(n,c,a,A,B,b);q(n,c,b,B,D,d);q(n,c,d,D,E,e);q(n,c,e,E,A,a);
  }
  // Anchor the door 16.5 cm behind the flanking facade. A small, sealed
  // exterior reveal conveys real glass depth without modeling any room.
  face('유리로 보이는 제한된 후퇴면','back',-portalW,portalW,rear,floor,head+.033);
  face('유리 뒤 바닥과 하단의 따뜻한 반사면','warm',-portalW,portalW,rear+.012,floor+.003,22.325);
  top('유리 바로 안쪽에서 끝나는 어두운 바닥','shade',-portalW,portalW,rear,doorD+.007,floor-.002);
  top('문틀 상단의 뒤쪽 마감','reveal',-portalW,portalW,rear,.20,head+.038);
  for(const side of [-1,1]){
    const a=side<0?-2.27:portalW,b=side<0?-portalW:2.29;
    box('벽에 맞물린 주현관의 석재 사각 하단','stone',a,b,.132,wallD,21.518,22.464);
    box('문 옆 수직 기둥의 붉은 벽돌 바탕','mortar',a,b,.171,.229,22.463,head+.067);
    for(let row=0;row<18;row++){
      const lo=22.474+row*.079,hi=Math.min(lo+.068,head+.035);
      if(hi<=lo)continue;
      const sz=.198,offset=(row%2)*.095;
      for(let j=-1;j<5;j++){
        const start=Math.max(a+.004,a+.008+j*sz+offset),end=Math.min(b-.003,a+(j+1)*sz+offset-.009);
        if(end-start>.016)face('문 옆의 실제 갈색 붉은 벽돌면',row%7===0?'redAlt':row%5===0?'redDark':'red',start,end,.237,lo,hi);
      }
    }
    for(const h of [21.917,22.452])face('기둥 하부 돌판을 나눈 좁은 이음','grout',a+.005,b-.004,wallD+.003,h-.007,h+.007);
    const u=side*portalW;
    q('문설주의 실제 깊이와 맞댄 벽 모서리','reveal',[u,rear,floor-.010],[u,wallD,floor-.010],[u,wallD,head+.039],[u,rear,head+.039]);
    box('금속 벽쪽 테두리의 면 바닥','frame',u-.024,u+.024,doorD-.049,doorD+.055,floor,head);
  }
  box('회색 받침 위로 물러난 가로 문틀','frame',-portalW,portalW,doorD-.028,.231,head-.026,head+.042);
  const bay=[-1.604,-.879,.007,.863,1.604];
  for(let i=0;i<4;i++){
    const a=bay[i]+.048,b=bay[i+1]-.048;
    face('닫힌 주출입문의 깊이 있는 투과 유리 '+(i+1),i===0||i===3?'tint2':'tint',
      a,b,doorD,floor+.057,head-.071);
    box('유리 중앙의 실물 수평 금속 띠','steel',a-.011,b+.011,doorD-.016,doorD+.022,22.770,22.826);
    box('유리 아래, 위의 금속 문짝 테두리','frame',a-.009,b+.009,doorD-.039,doorD+.045,floor+.022,floor+.066);
    box('유리 아래, 위의 금속 문짝 테두리','frame',a-.009,b+.009,doorD-.039,doorD+.045,head-.079,head-.037);
  }
  for(const u of bay){
    box('각 유리칸 사이의 얇은 검은 패킹','rubber',u-.045,u+.045,doorD-.018,doorD+.018,floor+.019,head-.042);
    box('문 네 칸의 은회색 입체 세로 프레임','frame',u-.030,u+.030,doorD-.028,doorD+.057,floor+.014,head-.030);
  }
  for(const u of [-.065,.075]){
    box('중앙 유리문 두 짝의 당김 손잡이','steel',u-.012,u+.012,doorD+.085,doorD+.119,22.134,23.079);
    for(const h of [22.16,23.051])box('손잡이를 붙이는 낮은 받침','frame',u-.012,u+.012,
      doorD+.034,doorD+.094,h-.016,h+.016);
  }
  // Measured surface sequence from the step silhouettes, not survey heights.
  // A one-rise rectangular landing with the short sloping gray left tie-in.
  const stepL=-2.098,stepR=2.130,edge=1.484,bk=.058,low=21.578;
  box('한 단으로 이어진 주현관의 화강석 돌참과 계단코','stone',stepL,stepR,bk,edge,floor-.151,floor-.032);
  top('주현관 앞 한 단 돌참의 닫힌 보행면','grout',stepL,stepR,.285,edge-.011,floor-.002,true);
  const sections=[stepL,-1.411,-.71,.01,.706,1.408,stepR];
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1]+.007,b=sections[i]-.007;
    top('회색 돌참의 이어진 판석',i%3===0?'stone2':'stone',a,b,bk,.845,floor+.008);
    top('회색 돌참의 이어진 판석',i%3===1?'stone3':'stone2',a,b,.855,edge-.009,floor+.008);
  }
  box('한 단 낮은 계단코의 평평한 접합','stone2',stepL,stepR,edge-.042,edge+.019,floor-.035,floor+.008);
  q('돌참 옆의 짧은 회색 경사 접속판','stone2',[stepL-.309,1.711,low],[stepL,1.713,low],
    [stepL,1.289,floor+.003],[stepL-.309,1.289,floor+.003],true);
  q('경사 접속판 옆 막힌 마감','stone',[stepL-.309,1.712,low-.031],[stepL-.309,1.710,low],
    [stepL-.309,1.289,floor+.003],[stepL-.309,1.289,low-.011]);
  // Original photos show a long yellow band outside the rise and a band on
  // the landing interrupted by two gray pads, not the v24 black central mat.
  const bt0=.795,bt1=.991;
  for(const [a,b] of [[-1.866,-1.40],[-.84,.30],[.87,1.878]])
    top('돌참에 박힌 노란 촉지도 띠','tactile',a,b,bt0,bt1,floor+.014);
  for(const [a,b] of [[-1.40,-.84],[.30,.87]])
    top('노란 띠 사이 회녹색 석재의 빈 두 칸','stone3',a,b,bt0,bt1,floor+.014);
  const deck=(u,d)=>21.587-.015*(d-1.55)+.002*u;
  q('계단 앞 마당 바닥에 붙은 긴 점형 노란 띠','tactile2',
    [-1.907,1.655,deck(-1.907,1.655)+.027],[1.987,1.655,deck(1.987,1.655)+.027],
    [1.987,1.823,deck(1.987,1.823)+.027],[-1.907,1.823,deck(-1.907,1.823)+.027]);
  for(let i=0;i<34;i++)for(let j=0;j<2;j++){
    const u=-1.854+i*.111,d=1.702+j*.070,h=deck(u,d)+.038;
    for(let k=0;k<8;k+=2){const p=(i)=>[u+.015*Math.cos(i*Math.PI/4),d+.014*Math.sin(i*Math.PI/4),h];
      q('점형 띠의 낮고 둥근 돌기','dots',[u,d,h],p(k),p(k+1),p(k+2));}
  }
  // True projecting canopy. Replace the overly deep-color fascia skins;
  // preserve the pictured label's exact placement and its independent mesh.
  box('차양 상판의 연회색 닫힌 면','roof',-2.469,2.469,.149,nose-.012,plateHi-.030,plateHi);
  box('벽에 닿는 차양의 회베이지 밑판','underside',-2.458,2.458,.147,nose-.023,plateLo,plateLo+.027);
  box('차양 전면 판재 뒤쪽의 얕은 줄눈','joint',-2.469,2.469,nose-.032,nose-.019,plateLo+.013,plateHi-.010);
  for(const [lo,hi] of [[plateLo+.031,24.480],[24.492,plateHi-.028]]){
    const cuts=[-2.466,-1.79,-.648,.924,2.466];
    for(let k=1;k<cuts.length;k++){
      const a=cuts[k-1]+.005,b=cuts[k]-.005;
      box('두 줄로 나뉜 연청회색 차양 앞판',k%3===0?'plateLight':'plate',a,b,nose-.018,nose,lo,hi);
    }
  }
  for(const u of [-2.467,2.438])box('연청회색 차양의 건물쪽 측면 리턴','plate',
    u,u+.029,.148,nose,plateLo+.018,plateHi-.004);
  for(const [lo,hi] of [[plateHi-.032,plateHi+.003],[plateLo+.008,plateLo+.031]])
    box('차양 위아래의 얇게 접힌 코핑','metalEdge',-2.476,2.476,nose-.034,nose+.007,lo,hi);
  for(const u of [-1.34,0,1.34]){
    const ring=(r,i,z)=>[u+Math.cos(i*Math.PI/8)*r,.90+Math.sin(i*Math.PI/8)*r,z];
    for(let j=0;j<16;j++){
      q('차양 밑의 작은 원형 매입등 받침','uJoint',ring(.068,j,plateLo-.010),ring(.068,j+1,plateLo-.010),
        ring(.052,j+1,plateLo-.010),ring(.052,j,plateLo-.010));
      const name='차양 밑의 작은 원형 매입등',k=name+'#lamp';
      if(!bucket.has(k))bucket.set(k,{name,c:'lamp',p:[],walk:false});
      for(const v of [[u,.9,plateLo-.006],ring(.052,j,plateLo-.006),ring(.052,j+1,plateLo-.006)])bucket.get(k).p.push(...place(...v));
    }
  }
  let triCount=0;
  for(const {name,c,p,walk} of bucket.values()){
    if(!p.every(Number.isFinite))throw Error('Nonfinite v25 entrance geometry');
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.computeVertexNormals();g.computeBoundingSphere();
    const m=new T.Mesh(g,mat(c));
    m.name='7호관 · '+name;m.userData={...group.userData,부위:m.name};
    if(walk){m.userData.component_role='walk_surface';m.userData.dmuV25CourtWalk=true;}
    group.add(m);triCount+=p.length/9;
  }
  for(const i of ids)idx.get(i).visible=false;
  for(const o of oldMeshes)o.visible=false;
  for(const [i,m] of tucked.entries())m.geometry=exclusions[i].g;
  hall.add(group);
  root.updateMatrixWorld(true);
  return root.userData[tag]={applied:true,parts:group.children.length,triangles:triCount,holeTriangles:exclusions.map(v=>v.hostCut),
    retiredSource:ids,retiredOlderEntranceParts:oldMeshes.length,door:{plane:doorD,jambPlane:wallD,clearPanes:4,back:rear,closed:true},
    landing:{h:floor,stepHeightApprox:floor-low,leftApproach:true,bounds:[stepL,stepR,bk,edge]},noIndoorModel:true,
    otherBuildingChanged:false,retainsMainPorchLabel:true};
}

