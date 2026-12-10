// Reversible, photo-guided review geometry for the existing Hall 1 floor groups.
// Dimensions/locations use the existing model frame, not a survey. No pictures,
// floor portals, destination floors, functional fire equipment or door events.
import {hall1PhotoBays,hall1PhotoBReviewItems,hall1PhotoBDirectory,drawHall1PhotoBays,addHall1PhotoBSeatCollision,createHall1PhotoB} from './review_hall1_photo_b.js';
export const hall1ReviewItems = [
 ...hall1PhotoBReviewItems,
 ['hq-west-guard','1h-4f','도서관 연결문 앞 세 갈래 계단 · 가운데 가로난간',[3.4,14.17,0.85],[4.8,12.05,123],'보이는 가로 손스침과 가로살. 양끝 체결·높이는 추정. 3층 출입 미구현.'],
 ['hq-social-sash','1h-4f','소셜허브 두 문 사이 창 · 중간 가로틀',[24.2,21.76,1.51],[26.45,20.1,140],'사진의 하부 가로틀. 간격·깊이는 현행 창틀에 맞춘 추정.'],
 ['hq-social-edge','1h-4f','소셜허브 곡선 카펫 경계 · 금속 띠',[30.69,18.05,.01],[29.1,15.65,54],'카펫과 타일 사이의 얇은 띠. 단면과 폭 추정.'],
 ['hq-vest-dots','1h-4f','광장 방풍실 · 소셜허브 쪽 끝문 바닥 돌기띠',[21.8,21.08,.015],[20.4,19.05,53],'안문 앞뒤와 바깥문 실내 쪽 세 영역. 수량·간격·높이는 추정.'],
 ['hq-tower-return','1h-4f','401호 옆 계단 · 중앙 받침판과 짧은 반환 손잡이',[37.65,24.58,.6],[37.56,23.1,87],'첫 단 안쪽의 두 기둥을 잇는 받침판과 짧은 반환. 참 이후 미확인.'],
 ['hq-service-glass','1h-4f','학생서비스센터 · 양개문 옆 고정 유리칸',[19.56,9.79,1.46],[18.4,11.62,-57],'기존 출입문의 연결통로 쪽 고정유리만. 유리 폭과 깊이 추정.'],
 ['hq-mint-shells','1h-4f','곡면 라운지 · 민트 의자의 굽은 등받이',[38.44,7.64,.68],[39.47,7.99,196],'기존 자리와 좌판·다리는 유지하고 등받이에 굽은 상부 셸 추가. 동일 의자 수는 추정.'],
 ['hq-lounge-joints','1h-4f','곡면 라운지 · 붉은 벤치 사이 연결부',[40.69,5.74,.33],[40.37,7.29,-76],'모델의 세 모듈 사이만 잇는 좌석·하부. 숨은 접합과 실제 길이 추정.'],
 ['hq-screen-heads','1h-4f','무인증명발급기 · 두 전면과 받침틀',[28.07,4.64,1.20],[26.32,4.76,-4],'번호 부스 열과 평행한 화면 두 개와 다른 받침. 간격·치수·방향은 같은 구역 내 추정.'],
 ['hq-ground-door','1h-1f','광폭계단 오른쪽 · 안내창 옆 닫힌 문',[15.67,11.94,1.1],[14.17,9.82,54],'안내창 옆 닫힌 문과 손잡이. 위치·폭은 추정, 열림이나 뒤 공간은 추가하지 않음.'],
 ['hq-ground-service','1h-1f','광폭계단 왼쪽 · 어두운 벽의 서비스 문',[8.11,11.90,1.02],[9.77,9.78,127],'첫 단 옆 정면에서 보이는 닫힌 문. 배면·개폐는 미구현.'],
 ['hq-tower-plinth','1h-1f','승강기 옆 회색 방화문 안 · 난간 받침과 짧은 손스침',[44.95,23.40,.63],[44.7,22.86,70],'상행 첫 단에 붙은 네모 받침과 손스침. 실제 하행이나 접합은 재현하지 않음.'],
 ['hq-corridor-pipes','1h-1f','밝은 끝벽 앞 긴 복도 · 가로 배관 두 줄',[32.9,11.24,3.13],[30.79,11.29,0],'사각 보 아래에 따로 보이는 두 원형 배관. 설치 위치·지름·끝단은 추정.'],
 ['hq-gray-transom','1h-1f','긴 복도 끝 회색 양개문 · 바로 위 좁은 고창',[35.75,9.99,2.45],[34.28,11.48,-43],'옆 벽창과 구분되는 양개문 윗창. 벽 개구를 새 통로로 만들지 않음.'],
 ['hq-welcome-brace','1h-1f','103호 · 중앙 공동테이블 짧은 면 바닥 러너와 상부 가로대',[20.32,16.8,.34],[19.12,15.43,47],'카운터 쪽 기존 두 다리에 바닥에 가까운 가로대와 상판 바로 아래 가로대를 맞춤. 단면·높이 추정, 반대 끝은 유지.'],
 ['hq-window-planter','1h-1f','103호 창가 · 화분 앞 이어진 식재대 턱',[21.56,20.11,.47],[21.69,18.62,96],'실사진 분홍 상단과 낮은 앞면, 기존 화분 유지. 보이는 중간 구간의 폭·끝 추정.'],
 ['hq-welcome-lintel','1h-1f','103호 입구 · 고정 기둥 사이 상부 띠',[20.62,12.73,2.96],[20.46,11.20,85],'기둥과 맞닿는 낮은 입구 띠. 문이나 새 칸막이는 추가하지 않음.'],
 ['hq-history-ledge','1h-1f','1965 연혁벽 · 낮은 전시 턱',[18.92,5.57,.22],[19.30,7.01,-104],'낮은 상판과 앞면. 너비·깊이와 통로 오른쪽 경계 추정.'],
 ['hq-gallery-seats','1h-1f','웰컴갤러리 · 화면 오른편 두 칸과 연혁 옆 직각 한 칸',[24.21,5.515,1.10],[24.36,7.19,-95],'여러 사진에서 두 칸–지도–연혁이 같은 쪽, 한 칸은 직각 반환벽. 절대 위치·치수 추정.'],
 ['hq-gallery-screen-bay-cheeks','1h-1f','웰컴갤러리 · 화면 쪽 매입석의 짙은 안쪽 반환판',[25.64,5.57,1.15],[24.77,7.18,-65],'화면 옆 한 칸의 좌우 안쪽 입체 판. 원본 두 시야에서 보인 안쪽 반환과 밝은 외부 틀을 구분. 사면 깊이·두께 추정.'],
 ['hq-gallery-screen','1h-1f','웰컴갤러리 통로 끝 · 벽면 화면 테두리',[26.90,6.94,1.52],[25.05,6.94,0],'뒤쪽 벽에 보이는 화면과 외곽틀. 매입 여부·깊이는 미확인.'],
];
export const hall1CenterBarrier = {floor:'1h-4f',center:[3.4,14.17],size:[2.64,.068,1.02],bottom:0};
export function createHall1Review(T,floorId) {
 const root=new T.Group();root.name='review-estimate/'+floorId;
 root.userData={estimate:true,campus_plan_floor:floorId};
 const matCache=new Map(), up=new T.Vector3(0,1,0), tr=new T.Matrix4();
 const asP=([x,y,z])=>new T.Vector3(x,z,-y);
 const materials={metal:[0x686e70,.50,.35],frame:[0x4b5051,.55,.28],steel:[0xabb0ad,.46,.35],
   wood:[0x9c784e,.62,.04], dark:[0x323435,.79,.02], shadow:[0x181c1e,.76,.02],
   door:[0x393a3b,.74,.05],glass:[0x586c73,.41,.16], wall:[0xd1cec7,.86,.01],
   bench:[0x795942,.85,.01],seat:[0x554844,.85,.01], edge:[0x847c67,.62,.19],
   tread:[0xb29758,.79,.02], stripe:[0xb68185,.81,.02], slate:[0x484b4b,.81,.01],
   bayLight:[0xf0d59d,.80,.04],mint:[0x91b7a8,.91,.01],crimson:[0xa3454c,.87,.01],ivory:[0xd7d6d2,.83,.02],lcd:[0x3b515b,.46,.12]};
 function material(key){if(!matCache.has(key)){
   const [color,roughness,metalness]=materials[key];
   const m=new T.MeshStandardMaterial({color,roughness,metalness});m.name='HQ-review-'+key;matCache.set(key,m);
 }return matCache.get(key);}
 let batches, prefix;
 // Batch by item/material. Each add-on can be removed or repositioned independently.
 function accumulate(key,geo,center,quat) {
   const normalM=new T.Matrix3();tr.compose(center,quat||new T.Quaternion(),new T.Vector3(1,1,1));
   normalM.getNormalMatrix(tr);const p=geo.attributes.position,n=geo.attributes.normal,ind=geo.index;
   const set=batches.get(key)||{p:[],n:[],i:[]};batches.set(key,set);
   const offset=set.p.length/3,a=new T.Vector3(),nn=new T.Vector3();
   for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i).applyMatrix4(tr);set.p.push(a.x,a.y,a.z);
     nn.fromBufferAttribute(n,i).applyMatrix3(normalM).normalize();set.n.push(nn.x,nn.y,nn.z);}
   for(let j=0;j<(ind?ind.count:p.count);j++)set.i.push(offset+(ind?ind.getX(j):j));
   geo.dispose();
 }
 const box=(mat,x,y,z,w,d,h,az=0,tilt=0)=>{ // z is base, rotation around local east (tilt) before heading
   if(!(w>0&&d>0&&h>0))throw Error('Invalid box '+prefix);
   const q=new T.Quaternion().setFromAxisAngle(up,az*Math.PI/180);
   if(tilt)q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),tilt*Math.PI/180));
   accumulate(mat,new T.BoxGeometry(w,h,d),asP([x,y,z+h/2]),q);
 };
 const beam=(m,a,b,r,n=10)=>{const start=asP(a),end=asP(b),v=end.clone().sub(start);
   if(v.length()<.0001)throw Error('Invalid bar '+prefix);
   const q=new T.Quaternion().setFromUnitVectors(up,v.clone().normalize());
   accumulate(m,new T.CylinderGeometry(r,r,v.length(),n),start.addScaledVector(v,.5),q);
 };
 const post=(m,x,y,z0,z1,r)=>beam(m,[x,y,z0],[x,y,z1],r);
 const panel=(m,verts,indices)=>{const pos=[];for(const t of indices){const [x,y,z]=verts[t];pos.push(x,z,-y);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();
   accumulate(m,g,new T.Vector3());};
 const offsetZ=(p,d)=>[p[0],p[1],p[2]+d];
 function el(id,fn){
   const item=hall1ReviewItems.find(r=>r[0]===id);if(!item||item[1]!==floorId)return;
   prefix=id;batches=new Map();fn();const g=new T.Group();g.name='estimate/'+id;
   g.userData={estimate:true,reviewId:id,label:item[2],floor:floorId};
   for(const [key,b] of batches){const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));geo.setIndex(b.i);geo.computeBoundingBox();geo.computeBoundingSphere();
     const mesh=new T.Mesh(geo,material(key));mesh.name=id+'/'+key;mesh.receiveShadow=true;mesh.userData={estimate:true,reviewId:id,campus_plan_floor:floorId};g.add(mesh);
   }root.add(g);
 }
 function flushDoor(x,y,w,h){ // projects slightly forward from the existing closed wall
   box('shadow',x,y,.012,w,.043,h);
   box('door',x,y-.027,.031,w-.065,.026,h-.062);
   for(const side of [-1,1])box('frame',x+side*(w/2-.013),y-.026,.015,.026,.033,h-.018);
   box('frame',x,y-.026,h-.012,w,.033,.032);
   box('steel',x+w*.345,y-.055,.917,.038,.034,.176);
   beam('steel',[x+w*.345,y-.078,1.02],[x+w*.23,y-.078,1.02],.012);
 }
 el('hq-west-guard',()=>{
   const a=2.030,b=4.770,y=14.170;
   beam('wood',[a,y,.965],[b,y,.965],.033,16);
   for(const z of [.259,.482,.705])beam('metal',[a,y,z],[b,y,z],.013,10);
   // The two cap ends land on the existing divider posts, not the side flights.
   for(const x of [2.725,3.40,4.075]){post('frame',x,y,.03,.945,.018);box('steel',x,y,.015,.059,.060,.025);}
 });
 el('hq-social-sash',()=>{
   box('frame',24.20,21.765,1.443,.112,1.54,.047);box('steel',24.249,21.765,1.491,.019,1.54,.013);
 });
 el('hq-social-edge',()=>{
   const pts=[[31,22.63],[31,19.35],[30.96,18.85],[30.84,18.36],[30.65,17.9],[30.39,17.47],[30.06,17.09],[29.68,16.76],[29.25,16.5],[28.79,16.31],[28.3,16.19],[27.8,16.15],[24.26,16.15]];
   for(let i=1;i<pts.length;i++){const [x,y]=pts[i-1],[u,v]=pts[i],l=Math.hypot(u-x,v-y);box('edge',(x+u)/2,(y+v)/2,.005,l+.002,.034,.009,Math.atan2(v-y,u-x)*180/Math.PI);}
 });
 el('hq-vest-dots',()=>{
   for(const cy of [20.44,21.06,23.05]){
     for(let tile=0;tile<6;tile++){
       const x=21.8+(tile-2.5)*.285;
       box('slate',x,cy,.004,.281,.285,.007);
       for(let iy=0;iy<4;iy++)for(let ix=0;ix<4;ix++)post('edge',x+(ix-1.5)*.064,cy+(iy-1.5)*.064,.011,.018,.012);
     }
   }
 });
 el('hq-tower-return',()=>{
   box('metal',37.65,24.58,.01,.227,.425,.069);
   box('steel',37.65,24.58,.079,.240,.438,.016);
   for(const x of [37.556,37.744])post('steel',x,24.63,.09,.925,.021);
   beam('steel',[37.556,24.63,.919],[37.556,24.485,.935],.027);
   beam('steel',[37.556,24.485,.935],[37.744,24.485,.935],.027);
   beam('steel',[37.744,24.485,.935],[37.744,24.63,.919],.027);
 });
 el('hq-service-glass',()=>{
   // The nearest door centre is u20.9; glass on its library-facing (lower-u) side,
   // kept outside the door opening. The back stays opaque, rather than creating a passage.
   const x=19.725,y=9.824,w=.782,h=2.152;
   box('frame',x,y,.052,w,.065,h);box('glass',x,y+.036,.088,w-.079,.016,h-.079);
   for(const sx of [-1,1])box('steel',x+sx*(w/2-.018),y+.05,.063,.032,.032,h-.019);
 });
 // Thin, shaped neutral shells fitted only over the generic upper backs;
 // leave the four legs of each modelled seat untouched.
 el('hq-mint-shells',()=>{
   for(const y of [5.5,7.2,8.8])for(let i=0;i<2;i++){
     const a=-(45+i*180)*Math.PI/180,u=38+Math.cos(a)*.62,v=y+Math.sin(a)*.62,az=a-Math.PI/2;
     const P=(dx,dy,h)=>[u+dx*Math.cos(az)-dy*Math.sin(az),v+dx*Math.sin(az)+dy*Math.cos(az),h];
     const a0=[],a1=[];for(let j=0;j<9;j++){const t=-1+j*.25,wing=t*t, width=.197*t;
        a0.push(P(width,.151-.047*wing,.455+.038*wing));a1.push(P(width*1.04,.236-.059*wing,.765-.04*wing));}
     for(let j=0;j<8;j++){const face=[a0[j],a0[j+1],a1[j+1],a1[j]];
       const back=face.map(([x,y,z])=>[x-.020*Math.sin(az),y+.020*Math.cos(az),z]);
       panel('mint',[...face,...back],[0,1,2,0,2,3,4,6,5,4,7,6,3,2,6,3,6,7,0,4,5,0,5,1]);
       if(j===0)panel('mint',[face[0],face[3],back[3],back[0]],[0,1,2,0,2,3]);
       if(j===7)panel('mint',[face[1],back[1],back[2],face[2]],[0,1,2,0,2,3]);
     }
   }
 });
 el('hq-lounge-joints',()=>{
   const b=[[39.2,4.9,2.6,18],[42.1,6.7,2.8,45],[44,9.6,2.6,72]];
   function pt([u,v,w,a],s,t,z){const r=a*Math.PI/180;return[u+s*Math.cos(r)-t*Math.sin(r),v+s*Math.sin(r)+t*Math.cos(r),z];}
   for(let i=0;i<2;i++){const l=b[i],r=b[i+1];
     const bridge=(key,t1,t2,z0,z1)=>{const pts=[pt(l,l[2]/2-.035,t1,z0),pt(r,-r[2]/2+.035,t1,z0),pt(r,-r[2]/2+.035,t2,z0),pt(l,l[2]/2-.035,t2,z0)];
       panel(key,[...pts,...pts.map(p=>offsetZ(p,z1-z0))],[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7]);};
     bridge('slate',-.24,.23,.02,.105);bridge('crimson',-.34,.33,.105,.420);bridge('crimson',-.33,-.20,.42,.615);
   }
 });
 el('hq-screen-heads',()=>{
   // The booth row runs north/south. Each screen's long edge follows that
   // row (v), and both heads face west toward the common writing aisle.
   const x=28.07;
   for(const [y,nearBooth] of [[5.25,false],[4.03,true]]){
     const w=nearBooth?.56:.67, width=nearBooth?.63:.69;
     box('frame',x,y,.012,width,.51,.077,90);
     if(nearBooth){
       box('steel',x+.012,y,.089,.335,.341,.502,90);
       box('slate',x+.026,y,.591,.205,.219,.279,90);
       box('shadow',x,y,.87,.374,.242,.088,90);
     }else{
       box('ivory',x+.013,y,.089,.608,.466,.808,90);
       box('dark',x-.224,y+.177,.146,.139,.025,.673,90);
       box('frame',x-.226,y-.121,.293,.211,.022,.053,90);
       box('shadow',x-.224,y,.802,.489,.023,.050,90);
     }
     const tilt=nearBooth?12:21,h=nearBooth?.474:.505,z=nearBooth?.905:.882;
     const planes=(mat,localY,localV,thick,ww,hh)=>{
       const angle=tilt*Math.PI/180;
       // Keep the inset pane parallel to, and outside, the angled bezel.
       const dy=Math.cos(angle)*localY-Math.sin(angle)*localV;
       const dz=Math.sin(angle)*localY+Math.cos(angle)*localV;
       box(mat,x-.100-dy,y,z+h/2+dz-hh/2,ww,thick,hh,90,tilt);
     };
     planes('frame',0,0,.122,w+.075,h+.085);
     planes('lcd',.068,.003,.018,w-.032,h-.026);
     box('dark',x-.145,y,.834,.41,.096,.042,90);
   }
 });
 el('hq-ground-door',()=>flushDoor(15.662,11.947,.806,2.142));
 el('hq-ground-service',()=>flushDoor(8.105,11.893,.850,2.19));
 el('hq-tower-plinth',()=>{
   const x=44.95,y=23.53;
   box('slate',x,y,.135,.191,.314,.141);box('steel',x,y,.276,.184,.30,.016);
   post('frame',x,y,.292,1.07,.032);beam('steel',[x,y-.13,1.02],[x,y,1.08],.032);
   beam('steel',[x,y,1.08],[x,y+.72,1.39],.032);
 });
 el('hq-corridor-pipes',()=>{
   for(const [x,r] of [[32.55,.046],[33.12,.038]]){
     beam('metal',[x,10.072,3.113],[x,12.245,3.113],r,14);
     for(const y of [10.22,12.086])beam('steel',[x,y-.026,3.113],[x,y+.026,3.113],r+.009,14);
   }
 });
 el('hq-gray-transom',()=>{
   const x=35.75,y=9.994,w=1.77, z=2.236,h=.363;
   box('frame',x,y,z,w,.069,h);box('glass',x,y+.038,z+.030,w-.071,.015,h-.065);
   box('steel',x,y+.046,z+h-.025,w,.033,.031);box('metal',x,y+.046,z+.022,.034,.027,h-.048);
 });
 el('hq-welcome-brace',()=>{
   // V14 57.767 and the individual 103 still: an open metal rectangle,
   // not a raised footrest. Only the photographed west end is refined.
   // Keep both registered legs, their table centre and all collision.
   const x=20.32,y=16.80,insideSpan=.855;
   box('steel',x,y,.002,.042,insideSpan,.034);
   box('steel',x,y,.649,.043,insideSpan,.050);
 });
 el('hq-window-planter',()=>{
   const x=21.325,w=6.52;
   box('shadow',x,20.213,.012,w-.058,.117,.087);
   box('slate',x,20.19,.099,w-.026,.156,.321);
   box('stripe',x,20.128,.420,w,.194,.045);
   for(const s of [-1,1])box('slate',x+s*(w/2-.035),20.315,.112,.036,.326,.302);
 });
 el('hq-welcome-lintel',()=>{
   box('dark',21.67,12.747,2.88,9.46,.243,.285);
   box('slate',21.67,12.60,2.891,9.46,.052,.058);
 });
 el('hq-history-ledge',()=>{
   box('shadow',18.80,5.531,.010,3.27,.271,.057);box('slate',18.80,5.556,.067,3.34,.316,.167);
   box('ivory',18.80,5.563,.234,3.37,.331,.045);
 });
 el('hq-gallery-seats',()=>drawHall1PhotoBays(box));
 const screenBay=hall1PhotoBays.find(a=>a.id==='near-screen'&&a.u===25.64&&a.v===5.515&&a.w===1.40&&a.dir===90);
 if(screenBay)el('hq-gallery-screen-bay-cheeks',()=>{
   // 162117 looks into the near (screen-side) opening. 181337 is the
   // reverse side of the same bench. A thin lip turns into a deeper solid
   // cheek; the outer bright jamb, cushion, hood and light stay in place.
   for(const side of [-1,1]){
     const rim=[[.649,.233],[.634,.233],[.627,.213],[.615,-.171],[.649,-.171]]
       .map(([s,t])=>[side*s,t]);
     if(side<0)rim.reverse();
     const verts=[.522,1.774].flatMap(z=>rim.map(([s,t])=>[screenBay.u+s,screenBay.v+t,z]));
     const idx=[],n=rim.length;
     for(let i=1;i<n-1;i++)idx.push(0,i+1,i,n,n+i,n+i+1);
     for(let i=0;i<n;i++){const j=(i+1)%n;idx.push(i,j,n+j,i,n+j,n+i);}
     panel('dark',verts,idx);
   }
 });
 el('hq-gallery-screen',()=>{
   box('shadow',26.884,6.99,.978,.085,1.29,.799);
   box('lcd',26.833,6.99,1.007,.029,1.224,.739);
   box('metal',26.814,6.99,1.746,.023,1.29,.030);
 });
 if(floorId==='1h-1f')root.add(createHall1PhotoB(T));
 return root;
}

export function addHall1ReviewCollision(drawing,b) {
 if(drawing.id!=='1h-4f')return;
 const {center,size,bottom}=hall1CenterBarrier;b.centerBlock(...center,...size,bottom);
}
// Called at the top of addPlanFurniture's per-original loop. Replace ONLY the
// two tagged kiosk dummies and the generic Hall 1 gallery bench. Retain the
// originals in Git and the normal floor plan: this is an editable review version.
export function replaceHall1ReviewFurniture(drawing,item,b) {
 if(hall1PhotoBDirectory(drawing,item))return true; // superseded portrait panel has no floor obstruction
 if(drawing.id==='1h-1f'&&item.kind==='bench'&&item.name==='화이트 벽면 매립 고정 벤치 + DMU 1F 입체 안내도'&&item.x===23.2&&item.y===8.7){
   addHall1PhotoBSeatCollision(b); // matching footprints at the corrected three seats and their individual tables
   return true;
 }
 if(drawing.id!=='1h-4f'||item.kind!=='kiosk'||item.y!==4.65)return false;
 const a=item.name==='자동증명발급기 키오스크 #1'&&item.x===27.2;
 const c=item.name==='자동증명발급기 키오스크 #2'&&item.x===28.4;
 if(!a&&!c)return false;
 // Same two units, side by side along the documented row axis; no ghost
 // obstacles left at the old front/back positions and no extra door routes.
 b.centerBlock(28.07,a?5.25:4.03,.53,a?.69:.63,a?1.46:1.43);
 return true;
}

