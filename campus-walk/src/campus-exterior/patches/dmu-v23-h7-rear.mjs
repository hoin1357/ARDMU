/**
 * 7호관의 6호관 쪽 외피와 낮은 셔터. v22 이후 독립 검토 패치.
 * 원본 37·38·39·41, 161443 05.38/07.15/08.76/09.57, 161227 00.4~06.77,
 * 농구장에서7호관가는길 27.93/30.32/30.76/31.82에서 각각 보이는 부위.
 * H6의 검은 돌출 유리부, H7 옆의 상부 현관 및 경사로/앞마당은 건드리지 않는다.
 * 문 안으로 통하는 공간을 만들지 않는다. 얕은 창턱·개구부 비례는 추정.
 */
const TAG='dmuV23H7RearSkin'; 
const A=[-67.82,112.43],U=[-.9743760753623417,.22492501808709525],D=[U[1],-U[0]];
const world=(s,d,h)=>[A[0]+U[0]*s+D[0]*d,h,-(A[1]+U[1]*s+D[1]*d)];
const site=p=>[(p.x-A[0])*U[0]+(-p.z-A[1])*U[1],(p.x-A[0])*D[0]+(-p.z-A[1])*D[1],p.y];
function plane(P,Q,side=1){
  const L=Math.hypot(Q[0]-P[0],Q[1]-P[1]),u=[(Q[0]-P[0])/L,(Q[1]-P[1])/L],n=[-side*u[1],side*u[0]];
  return {L,P,u,n,world:(a,d,h)=>world(P[0]+a*u[0]+d*n[0],P[1]+a*u[1]+d*n[1],h),
          at:p=>{const [s,d,h]=site(p),x=s-P[0],z=d-P[1];return [x*u[0]+z*u[1],x*n[0]+z*n[1],h]}};
}
const gray=plane([94.0919,5.8662],[94.6752,15.9129]), glass=plane([93.9399,12.603],[94.2141,16.3382]), crown=plane([94.214,12.3145],[94.7284,16.3214]),
      wingReturn=plane([93.7026,-.8375],[94.0919,5.8662]), brick=plane([94.6752,15.9129],[87.3134,17.8997]), shutter=plane([81.8692,11.6763],[88.704,9.5400],-1);
export const b=Object.freeze({gray,glass,shutter});
const targets=new Map([[4423,'둥근 연결동 · 외곽'],[4425,'외곽 · 통로 상'],[4433,'수직 유리띠'],[4438,'본체 · 외곽'],[4440,'옥탑 · 외곽'],[4457,'연결동 유리띠 창틀'],[4458,'연결동 유리띠 창틀'],[4540,'셔터 뒷막'],[4541,'건물 안쪽 닫힌 마감'],[4542,'금속 문설주'],[4543,'회색 문턱'],[4544,'낮은 회색 지붕'],[4545,'녹색 차양 가장자리 틀'],[4546,'닫힌 회색 금속 셔터'],[4547,'닫힌 회색 양개문'],[4549,'상부 흰 턱의 마감'],[4550,'셔터 상부 금속함'],[4551,'셔터와 옆문 위 흰 턱'],[4552,'양개문 중앙 닫힘선'],[4553,'연녹색 출입구 차양'],[4554,'옆문 위 마감'],[4555,'작은 지붕의 흰 사각 기둥'],[4556,'전면 기둥과 닫힌 옆면'],[4557,'전면 기둥과 닫힌 옆면'],[4558,'차양 아래면']]);
const retire=[4433,4457,4458,4540,4542,4545,4546,4547,4550,4551,4552,4553,4554,4557,4558];
const clr={ash:'#797d79',plinth:'#817377',joint:'#989c91',frameStone:'#c9bea0',reveal:'#a59f89',muntin:'#87918c',light:'#99a6a2',innerGlass:'#41595c',lowerGlass:'#49686a',cap:'#aaa99b',tower:'#848681',
           blueA:'#4d7479',blueB:'#5a858a',blueC:'#628b8e',blueD:'#426369',brick:'#a17867',mortar:'#a68878',beige:'#c4bd9c',corner:'#8d8d83',pele:'#aeb1a8',
           fascia:'#afafa4',column:'#989e95',eaveFrame:'#567773',green:'#519293',edgeMetal:'#65716d',shutter:'#727e7d',slat:'#65716e',closePanel:'#a9aca2',service:'#65777a',rust:'#a26f53',rubber:'#505857'};
export const windowH=[22.62,26.11,29.60,33.09,36.58];
const wt=4.64,wf=.88,wg=.394,hf=.962,hg=.619;
const doorHead=19.59,doorFoot=17.345, recess=[5.19,7.05],roll=[1.70,4.92],access=[.16,1.54];
export const viewpoints={
 upperBack:{eye:world(69.6,4.62,18.64),target:world(94.15,11.25,28.44),verticalFovDeg:61.5},
 lowerDoors:{eye:world(77.3,7.55,18.91),target:shutter.world(3.72,0,19.44),verticalFovDeg:60.0}
};
export function apply(T,root){
 if(root.userData[TAG])return {...root.userData[TAG],repeat:true};
 root.updateWorldMatrix(true,true);
 const ids=new Map(),found=new Map(),created=[],staged=[];
 let hall=null;
 root.traverse(o=>{const v=o.userData||{};if(v.campus_id==='H7')hall=o;if(targets.has(v._sourceIndex))ids.set(v._sourceIndex,o);});
 if(!hall)return {applied:false,reason:'H7 root missing'};
 const fail=e=>({applied:false,reason:String(e?.message||e)});
 function mesh(i){
  if(found.has(i))return found.get(i);
  const o=ids.get(i),p=o?.userData||{},accepted=[o?.name,p._sourceName,p['부위']].some(n=>n?.includes(targets.get(i)));
  if(!accepted)throw Error('rear H7 anchor name '+i);
  const part=o.isMesh?[o]:o.children.filter(q=>q.isMesh&&!Number.isInteger(q.userData?._sourceIndex));
  if(part.length!==1||!part[0].geometry?.attributes.position||Array.isArray(part[0].material))throw Error('rear H7 anchor mesh '+i);
  found.set(i,part[0]);return part[0];
 }
 const normals=(o,p)=>{const a=o.geometry.attributes.position,v=new T.Vector3(),v2=[];for(let k=0;k<a.count;k++)v2.push(p.at(v.fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld)));return v2};
 const construct=new Map(),mats=new Map();
 const worldTri=(name,mat,p)=>{
  if(p.flat().some(x=>!Number.isFinite(x)))throw Error('invalid H7 point '+name);
  const a=new T.Vector3(...p[0]),b=new T.Vector3(...p[1]).sub(a),c=new T.Vector3(...p[2]).sub(a);
  if(b.cross(c).lengthSq()<1e-14)throw Error('degenerate H7 face '+name);
  if(!construct.has(name))construct.set(name,{mat,pts:[]});
  const q=construct.get(name);if(q.mat!==mat)throw Error('H7 mixed material in '+name);
  for(const v of p)q.pts.push(...v);
 };
 function g(P){
  const tr=(n,m,...q)=>worldTri(n,m,q.map(p=>P.world(...p)));
  const quad=(n,m,a,b,c,d)=>{tr(n,m,a,b,c);tr(n,m,a,c,d)};
  const rect=(n,m,a,b,d,y,Y,flip=false)=>{
   if(flip)quad(n,m,[b,d,y],[a,d,y],[a,d,Y],[b,d,Y]);
   else quad(n,m,[a,d,y],[b,d,y],[b,d,Y],[a,d,Y]);
  };
  function box(n,m,a,b,d,D,y,Y){
   rect(n,m,a,b,D,y,Y);rect(n,m,a,b,d,y,Y,true);
   quad(n,m,[a,D,y],[a,d,y],[a,d,Y],[a,D,Y]);quad(n,m,[b,d,y],[b,D,y],[b,D,Y],[b,d,Y]);
   quad(n,m,[a,d,Y],[b,d,Y],[b,D,Y],[a,D,Y]);quad(n,m,[a,D,y],[b,D,y],[b,d,y],[a,d,y]);
  }
  function rod(n,m,a,b,r,width=10){
   const p=new T.Vector3(...P.world(...a)),q=new T.Vector3(...P.world(...b)),v=q.clone().sub(p).normalize(),N=v.clone().cross(new T.Vector3(Math.abs(v.y)>.8?1:0,Math.abs(v.y)>.8?0:1,0)).normalize(),M=v.clone().cross(N);
   const e=(p,i)=>{const h=i*2*Math.PI/width;return p.clone().addScaledVector(N,r*Math.cos(h)).addScaledVector(M,r*Math.sin(h)).toArray()};
   for(let i=0;i<width;i++){const a=e(p,i),b=e(q,i),c=e(q,i+1),d=e(p,i+1);worldTri(n,m,[a,b,c]);worldTri(n,m,[a,c,d]);}
  }
  return {tr,quad,rect,box,rod};
 }
 try {
  for(const i of targets.keys())mesh(i);
  // By source footprint rather than triangle number: remove only the original
  // outside skin of this face, leaving all the returns, base and main volume.
  const outer=mesh(4423),p=normals(outer,gray),src=outer.geometry.index;
  if(!src||src.count!==42)throw Error('different rear shell topology');
  let kept=[],oldFace=[];
  for(let i=0;i<src.count;i+=3){
   const z=[src.getX(i),src.getX(i+1),src.getX(i+2)];
   if(z.every(k=>Math.abs(p[k][1])<.008&&p[k][0]>=-.03&&p[k][0]<=gray.L+.03))oldFace.push(i/3);else kept.push(...z);
  }
  if(oldFace.length!==2)throw Error('unexpected count for the rear face '+oldFace.length);
  const o=outer.geometry.clone();o.setIndex(kept);staged.push([outer,o]);
  const s=normals(mesh(4546),shutter);if(!s.some(([u,d,h])=>d<-.01&&h>=17.33&&h<=17.36))throw Error('different shutter sill position');
  const gp=normals(mesh(4433),glass);if(gp.length<4||gp.some(v=>Math.abs(v[1])>.035||v[0]<-.08||v[0]>glass.L+.08))throw Error('different tower glazing footprint');

  // Existing rear shape remains at the same coordinates; five apertures are
  // left as holes through the exterior skin and closed by their inset glazing.
  const F=g(gray),R=F.rect,B=F.box,Q=F.quad;
  R('회색 뒷면 · 아랫단','plinth',0,gray.L,.001,18.05,19.23);
  R('회색 뒷면 · 작은 창 열의 왼쪽','ash',0,wt-wf,.001,19.23,37.86);
  R('회색 뒷면 · 작은 창 열의 오른쪽','ash',wt+wf,gray.L,.001,19.23,37.86);
  let y0=19.23;
  for(let i=0;i<windowH.length;i++){
   const h=windowH[i],a=wt-wf,z=wt+wf,k=wt-wg,l=wt+wg,yl=h-hf,yh=h+hf,lo=h-hg,hi=h+hg,front=.048,back=-.182,n='베이지 석재 · 다섯 개 작은 창';
   R('회색 뒷면 · 층간 벽판','ash',a,z,.001,y0,yl);
   R(n,'frameStone',a,k,front,yl,yh);R(n,'frameStone',l,z,front,yl,yh);
   R(n,'frameStone',k,l,front,yl,lo);R(n,'frameStone',k,l,front,hi,yh);
   // Border returns close the shallow stone offset, not a room.
   Q(n,'frameStone',[a,.001,yl],[a,front,yl],[a,front,yh],[a,.001,yh]);
   Q(n,'frameStone',[z,front,yl],[z,.001,yl],[z,.001,yh],[z,front,yh]);
   Q(n,'frameStone',[a,.001,yl],[z,.001,yl],[z,front,yl],[a,front,yl]);
   Q(n,'frameStone',[a,front,yh],[z,front,yh],[z,.001,yh],[a,.001,yh]);
   Q('작은 창 · 안쪽 사면','reveal',[k,front,lo],[k,front,hi],[k,back,hi],[k,back,lo]);
   Q('작은 창 · 안쪽 사면','reveal',[l,back,lo],[l,back,hi],[l,front,hi],[l,front,lo]);
   Q('작은 창 · 안쪽 사면','reveal',[k,back,hi],[k,front,hi],[l,front,hi],[l,back,hi]);
   Q('작은 창 · 안쪽 사면','reveal',[k,front,lo],[k,back,lo],[l,back,lo],[l,front,lo]);
   R('작은 창 · 뒤로 들어간 윗유리','innerGlass',k,l,back-.002,lo+.334,hi);
   R('작은 창 · 아래 여닫이 유리','lowerGlass',k,l,back-.005,lo,lo+.334);
   B('작은 창 · 가는 금속틀','muntin',k,k+.046,back-.01,back+.039,lo,hi);
   B('작은 창 · 가는 금속틀','muntin',l-.046,l,back-.01,back+.039,lo,hi);
   B('작은 창 · 가는 금속틀','muntin',k,l,back-.01,back+.039,lo+.29,lo+.33);
   B('작은 창 · 가는 금속틀','muntin',k,l,back-.01,back+.039,hi-.039,hi);
   B('작은 창 · 바깥쪽 낮은 턱','reveal',k-.034,l+.034,back,.083,lo-.033,lo+.002);
   y0=yh;
  }
  R('회색 뒷면 · 층간 벽판','ash',wt-wf,wt+wf,.001,y0,37.86);
  R('회색 뒷면 · 얇은 층간 이음','joint',.40,9.91,.017,31.255,31.287);
  const wR=g(wingReturn),wL=wingReturn.L;
  // Adjacent continuation of the same H7 grey face only. The dark projecting
  // bay on the H6 side seen behind it belongs to a separate H6 wall.
  wR.rect('회색 뒷면 · 연결동 되돌이','ash',0,wL,.011,19.235,37.86);
  wR.rect('회색 뒷면 · 연결동 아랫단','plinth',0,wL,.012,19.066,19.239);
  wR.rect('연결동 되돌이 · 한쪽 밝은 세로띠','frameStone',wL-.218,wL-.024,.022,19.235,35.854);

  // Tall blue vertical connector: preserve its outline and lower connection.
  // 4 vertical bays set at the pre-existing plane; no view into rooms.
  const blue=g(glass),end=glass.L,H0=24.22,H1=38.68;
  const cut=[24.22,25.36,26.53,27.75,28.93,30.23,31.38,32.60,33.78,34.94,36.15,37.36,38.68];
  const tone=['blueA','blueB','blueC','blueD'];
  for(let j=0;j<4;j++)for(let i=0;i<cut.length-1;i++){
   const q=tone[(j+((i+1)%3===0?1:0))%tone.length];
   blue.rect('세로 유리띠 · '+q,q,end*j/4,end*(j+1)/4,.013,cut[i],cut[i+1]);
  }
  for(let j=0;j<=4;j++){const u=end*j/4,m=j===0||j===4?.066:.044;blue.box('세로 유리띠 · 실체 창틀','light',u-m/2,u+m/2,.013,.062,H0,H1);}
  for(let i=0;i<cut.length;i++){const h=cut[i],m=i%3===0?.078:.042;blue.box('세로 유리띠 · 실체 창틀','light',0,end,.014,.063,h-m/2,h+m/2);}
  g(crown).rect('유리띠 위 옥탑 · 회색 몸체','tower',.002,crown.L-.002,.012,38.70,43.63);
  g(crown).rect('유리띠 위 옥탑 · 밝은 두겁','cap',.002,crown.L-.002,.016,43.48,43.63);

  // Brick and beige turn of the main educational wing. No edits beneath Y25;
  // the narrow side entrance and its cantilever have their own geometry.
  const W=g(brick),wh=28.824,L=brick.L;
  W.rect('본관 뒤쪽 짧은 되돌이 · 낮은 벽돌 띠','brick',.009,L-.012,.019,25.012,wh);
  W.rect('본관 뒤쪽 짧은 되돌이 · 위의 베이지 면','beige',.009,L-.012,.019,wh,40.206);
  W.rect('본관 뒤쪽 짧은 되돌이 · 중간 회색 면','corner',L-2.774,L-.013,.029,wh,31.94);
  for(let h=25.17;h<wh;h+=.169) W.rect('되돌이 벽돌 · 가느다란 수평 이음','mortar',.009,L-.012,.023,h,h+.010);
  W.rod('본관 뒤쪽 모서리 · 백색 수직 물홈통','pele',[L-.14,.124,28.12],[L-.14,.124,39.985],.063);
  W.rod('본관 뒤쪽 모서리 · 백색 수직 물홈통','pele',[L-.14,.124,28.12],[L-.14,.240,27.81],.063);

  // Below the high terrace. Looking squarely at it from the low brick landing,
  // increasing U reads right-to-left: white closed panel, roll-up shutter,
  // then the recessed blue-grey double-leaf bay on the other side.
  const J=g(shutter),len=shutter.L;
  J.box('낮은 세 칸 · 흰 콘크리트 윗턱','fascia',.020,len-.02,-.225,.021,19.705,20.876);
  J.box('낮은 세 칸 · 얕은 아래 인방','column',access[0],roll[1],-.180,.020,doorHead-.018,19.725);
  J.box('낮은 세 칸 · 세로 벽기둥','column',0,access[0],-.219,.021,16.64,19.706);
  J.box('낮은 세 칸 · 세로 벽기둥','column',access[1],roll[0],-.232,.024,16.64,19.706);
  J.box('낮은 세 칸 · 세로 벽기둥','column',roll[1],recess[0],-.527,.024,16.64,19.706);
  J.box('낮은 세 칸 · 세로 벽기둥','column',recess[1],len,-.575,.024,16.64,19.706);
  J.box('밝은 오른쪽 막힘 판','closePanel',access[0],access[1],-.072,.009,doorFoot-.019,19.63);
  J.box('회색 롤링 셔터 · 바탕','shutter',roll[0],roll[1],-.209,-.186,doorFoot,doorHead);
  for(let i=1; i<29; i++){
   const h=doorFoot+(doorHead-doorFoot)*i/29;
   J.rect('회색 롤링 셔터 · 실제 가로살','slat',roll[0]+.059,roll[1]-.059,-.157,h-.008,h+.008);
  }
  // These reveals continue to each photo-visible closed face, so the eye sees
  // depth rather than 3 rectangles painted on one plane.
  for(const u of [roll[0]+.026,roll[1]-.052])J.box('롤링 셔터 · 외곽 가이드','edgeMetal',u-.029,u+.029,-.199,-.091,doorFoot-.008,doorHead);
  J.box('롤링 셔터 · 외곽 가이드','edgeMetal',roll[0]-.002,roll[1]+.006,-.196,-.070,doorHead-.09,doorHead+.019);
  const r0=recess[0]+.058, r1=recess[1]-.037, rMid=(r0+r1)/2,rd=-.559,rh=19.421;
  J.box('안쪽 청회색 양짝 닫힌 문','service',r0,rMid-.008,rd-.037,rd,doorFoot-.003,rh);
  J.box('안쪽 청회색 양짝 닫힌 문','service',rMid+.008,r1,rd-.037,rd,doorFoot-.003,rh);
  J.box('안쪽 양짝문의 얕은 들어감','rubber',r0-.043,r1+.041,rd-.060,rd-.035,doorFoot,rh+.025);
  J.box('안쪽 양짝문의 콘크리트 측면','column',r1,r1+.06,rd,.025,doorFoot-.03,19.70);
  J.box('안쪽 양짝문의 윗반자','column',r0,r1,rd,.025,rh,19.72);
  // Actual canopy is in two shallow bowed segments, rather than a level bar.
  // No beams or floor added above the shutter-top parapet.
  function canopy(a,z,curve){
   for(let i=0;i<curve.length-1;i++){
    const [d,h]=curve[i],[df,hf]=curve[i+1];
    J.quad('초록 차양 · 이어진 곡면','green',[a,d,h],[z,d,h],[z,df,hf],[a,df,hf]);
    for(const c of [a+.032,z-.032,(a+z)/2])J.rod('초록 차양 · 곡면 틀','eaveFrame',[c,d,h-.028],[c,df,hf-.028],.020,8);
   }
   for(const pi of [0,Math.floor(curve.length/2),curve.length-1]){const [d,h]=curve[pi];J.rod('초록 차양 · 곡면 틀','eaveFrame',[a,d,h-.016],[z,d,h-.016],.030,8);}
  }
  canopy(.065,4.998,[[-.194,19.845],[.025,19.827],[.262,19.788],[.496,19.722],[.682,19.633]]);
  canopy(5.031,len+.001,[[-.80,19.597],[-.563,19.628],[-.279,19.642],[.028,19.624],[.313,19.565],[.480,19.49]]);
  const r=len-.119;
  J.box('낮은 셔터 왼쪽 작은 적갈색 패널','rust',r+.104,r+.90,-.265,-.213,17.263,19.875);
  J.rod('차양 밑 작은 회색 배수관','edgeMetal',[r,-.128,17.37],[r,-.128,19.64],.040);
  J.rod('차양 밑 작은 회색 배수관','edgeMetal',[r,-.128,19.64],[r+.16,-.45,19.729],.040);

  const G=new T.Group();G.name='7호관 · 6호관 쪽 뒷면과 낮은 셔터';G.userData={dmuExteriorPatch:true,reviewId:TAG,component_role:'survey_exterior',estimate:true};
  G.matrix.copy(hall.matrixWorld).invert();G.matrixAutoUpdate=false;
  let tri=0;
  for(const [name,group] of construct){
   if(!mats.has(group.mat)){
    const c=clr[group.mat];if(!c)throw Error('missing H7 material '+group.mat);
    mats.set(group.mat,new T.MeshStandardMaterial({color:c,name:'H7 rear / '+group.mat,side:T.DoubleSide,roughness:.92,transparent:group.mat==='green',opacity:group.mat==='green'?.86:1}));
   }
   const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(group.pts,3));
   g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();const m=new T.Mesh(g,mats.get(group.mat));m.name=name;m.userData={reviewId:TAG,dmuExteriorPatch:true,estimate:true};G.add(m);created.push(m);tri+=group.pts.length/9;
  }
  for(const [o,g] of staged)o.geometry=g;
  for(const i of retire)mesh(i).visible=false;
  hall.add(G);root.updateMatrixWorld(true,true);
  return root.userData[TAG]={applied:true,estimate:true,facePolygonsRebuilt:oldFace.length,smallRecessedWindows:5,closedBays:['왼쪽 안쪽 청회색 양짝 개구부','가운데 롤링 셔터','오른쪽 밝은 막힌 판'],shutterWidthM:+(roll[1]-roll[0]).toFixed(3),glassBays:4,highestWallPreserved:true,rearSillPrototypeM:doorFoot,sourceIDs:{modified:[4423],hidden:retire,kept:[4424,4425,4438,4440,4541,4543,4544,4549,4555,4556]},newMeshes:created.length,newTriangles:tri};
 }catch(e){for(const q of created)q.geometry.dispose();return fail(e);}
}

