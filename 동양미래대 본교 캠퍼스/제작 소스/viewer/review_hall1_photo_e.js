// Hall 1, three reversible, floor-local corrections (u,v,height; metres).
// Only the visible section is reconstructed. A drawing anchor is not a survey.
export const hall1PhotoEItems=[
 ['hq-lobby-six-panel','1h-1f','광폭계단 왼쪽 · 벽걸이 3×2 전광판',[6.82,9.69,1.52],[10.1,9.69,178],'사진 두 방향에서 문과 직각인 벽에 붙은 화면 6칸. 화면 내용·계절 장식 제외; 폭과 벽면 끝 추정.'],
 ['hq-lounge-side-desks','1h-1f','103호 · 긴 테이블 옆 벽면 일렬 좌석',[26.28,13.28,.76],[25.02,14.53,-49],'창가 식재대 맞은편 검은 상판·좌석. 보이는 구간만 배치; 개수·폭·유리 투명도 추정.'],
 ['hq-amber-booth-glass','1h-4f','노란 셀프존 · 1·2·3번 부스의 투명한 정면',[30.61,4.30,1.14],[33.55,5.8,-153],'보이는 각진 검은 틀과 황색 유리. 기존 번호·위치·충돌 유지. 안 쪽 좌석 규격·보이지 않는 뒷면 추정.']
];
const floor1='1h-1f',floor4='1h-4f';
const chairU=[24.86,25.53,26.20,26.87,27.54];
const boothNumbers=new Map([[5.6,'3'],[4.3,'2'],[3.0,'1']]);
function isBooth(row){return row?.kind==='study_booth'&&row.x===30.1&&row.w===1&&row.d===1.1&&boothNumbers.has(row.y)&&row.name.startsWith('노란 아치형 개별 부스');}
const screen={u:6.816,v:9.69,w:3.04,h:1.14,z:.85,d:.052};
// The backing reaches the closed stair-side return. Its library-side jamb
// is untouched. The same six panels move together to the photographed
// centre of the resulting full-height face, not into the library opening.
const screenWall={u:screen.u-.048,v0:7.31,v1:11.994,width:.085,z:.012,height:3.45};
// Called only for the original three source items by numberedBooths. Drawing
// item, closed collision, number and orientation are unchanged. No door event.
export function buildPhotoEBooth(b,item){
 if(!isBooth(item))return false;
 const {x,y,w,d}=item,front=x+w*.5,back=x-w*.5,bot=.035,top=2.123,t=.026,k='#34332b',railY=d*.5-.016;
 // A square perimeter, rather than a uniformly opaque box. Three fronts
 // remain independent objects; the daylight and seats are visible behind.
 for(const s of [-1,1]){
   b.box(k,front-.013,y+s*railY,bot,t,t,top-bot);
   b.box(k,back+.014,y+s*railY,bot,t,t,top-bot);
   for(const z of [bot,top-t])b.box(k,x,y+s*railY,z,w-.010,t,t);
 }
 for(const z of [bot,top-t])b.box(k,front-.014,y,z,t,d,t);
 b.box('#c9a842',back+.015,y,.038,.03,d-.055,top-.065);
 // Compact chair visible through the amber front. Shape/size are estimates.
 const sx=x-.105,sy=y+.04;
 for(const a of [-1,1])for(const c of [-1,1])
   b.beam('#48483d',[sx+a*.16,sy+c*.16,.015],[sx+a*.12,sy+c*.13,.44],.012,7);
 b.box('#8c9557',sx,sy,.432,.35,.37,.043);
 b.box('#929960',sx-.157,sy,.464,.033,.355,.218);
 b.sign(boothNumbers.get(y),front+.024,y,.122,.50,.48,0,null,'#f1eee5');
 b.centerBlock(x,y,w,d,2.14);return true;
}
// Use the existing nav builder for the short sections actually occupied. Side
// furnishing starts past the recorded diagonal entry to preserve its clearance.
export function addPhotoECollision(drawing,b){
 if(drawing.id!==floor1)return;
 const wall=screenWall;
 b.centerBlock(wall.u,(wall.v0+wall.v1)/2,wall.width,wall.v1-wall.v0,wall.height+wall.z);
 // Short dark return behind the existing approach, rather than a solid
 // partition across the earlier library route.
 b.centerBlock(5.31,11.974,3.02,.085,3.46);
 b.centerBlock(26.22,13.133,3.55,.420,.75);
 for(const x of chairU)b.centerBlock(x,13.598,.405,.405,.788);
}
// Layer-local meshes: no edits to merged shared materials, structural floors,
// pictures in the hallway, map, furniture outside the three source targets.
export function createHall1PhotoE(T,drawing){
 if(drawing?.id!==floor1&&drawing?.id!==floor4)return null;
 const out=new T.Group();out.name='review-estimate/hall1-photo-e/'+drawing.id;
 const mats=new Map(),mat=(key,col,opt={})=>{if(!mats.has(key)){
   const m=new T.MeshStandardMaterial({color:col,roughness:.68,metalness:.10,...opt});
   m.name='HQ-photo-E-'+key;mats.set(key,m);}return mats.get(key);};
 const charcoal=mat('charcoal',0x383a3c), seal=mat('seal',0x23272b,{roughness:.86}),
   whiteMetal=mat('edge',0x798084,{metalness:.55,roughness:.46}), shell=mat('shell',0x272a2b,{side:T.DoubleSide}),
   leg=mat('leg',0x383a3d,{roughness:.54,metalness:.44}),
   screenMat=mat('inactive-content',0x5a91a7,{emissive:0x24516e,emissiveIntensity:.48,roughness:.34,metalness:.16}),
   gloss=mat('lounge-glazing',0x8b9b93,{transparent:true,opacity:.19,roughness:.14,metalness:.15,depthWrite:false,side:T.DoubleSide}),
   amber=mat('amber',0xc8a943,{transparent:true,opacity:.26,roughness:.19,metalness:.07,depthWrite:false,side:T.DoubleSide});
 const up=new T.Vector3(0,1,0), vec=(p)=>new T.Vector3(p[0],p[2],-p[1]);
 const quat=new T.Quaternion(),identity=new T.Matrix4();
 function addItem(id,action){
   const row=hall1PhotoEItems.find(r=>r[0]===id);if(row[1]!==drawing.id)return;
   const g=new T.Group();g.name='estimate/'+id;g.userData={reviewId:id,floor:drawing.id,estimate:true,label:row[2]};const batches=new Map();
   const raw=(m,geo,mt=identity)=>{
     const b=batches.get(m)||{p:[],n:[],f:[]};batches.set(m,b);
     const off=b.p.length/3,p=geo.attributes.position,n=geo.attributes.normal,ix=geo.index,v=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(mt);
     for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mt);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();b.n.push(v.x,v.y,v.z);}
     for(let i=0;i<(ix?ix.count:p.count);i++)b.f.push((ix?ix.getX(i):i)+off);geo.dispose();
   };
   const box=(m,u,v,z,w,d,h)=>raw(m,new T.BoxGeometry(w,h,d),new T.Matrix4().makeTranslation(u,z+h/2,-v));
   const beam=(m,p,q,r)=>{const a=vec(p),c=vec(q),delta=c.sub(a);const l=delta.length();
     const mt=new T.Matrix4().compose(a.addScaledVector(delta,.5),quat.setFromUnitVectors(up,delta.normalize()),new T.Vector3(1,1,1));
     raw(m,new T.CylinderGeometry(r,r,l,8),mt);};
   const quad=(m,a,b,c,d)=>{const vert=[a,b,c,a,c,d].flatMap(t=>[t[0],t[2],-t[1]]);const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(vert,3));geom.computeVertexNormals();raw(m,geom);};
   action(box,beam,quad);
   for(const [m,b] of batches){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));geo.setIndex(b.f);geo.computeBoundingBox();geo.computeBoundingSphere();const mesh=new T.Mesh(geo,m);mesh.name=id+'/'+m.name;mesh.userData={reviewId:id,campus_plan_floor:drawing.id,estimate:true};mesh.receiveShadow=!m.transparent;mesh.castShadow=!m.transparent;g.add(mesh);}
   out.add(g);
 }
 addItem('hq-lobby-six-panel',(box)=>{
   const {u,v,w,h,z}=screen;
   // Front is east. Independent mounting strip alongside, not on top of
   // the closed service door at the stair's west side. No publicity artwork.
   const wall=screenWall;
   box(charcoal,wall.u,(wall.v0+wall.v1)/2,wall.z,wall.width,wall.v1-wall.v0,wall.height);
   box(charcoal,5.31,11.974,.012,3.02,.085,3.45);
   box(seal,u+.012,v,z-.020,.044,w+.042,h+.040);
   const dw=w/3,dh=h/2,gap=.013;
   for(let c=0;c<3;c++)for(let r=0;r<2;r++)box(screenMat,u+.041,v-w/2+(c+.5)*dw,z+r*dh+gap/2,.015,dw-gap,dh-gap);
 });
 addItem('hq-lounge-side-desks',(box,beam,quad)=>{
   // Opposite the planted window. Do not duplicate the east wall or tables.
   const u=26.22,v=13.133,w=3.55;
   box(seal,u,v,.713,w,.42,.043);box(charcoal,u,v-.176,.593,w-.035,.053,.123);
   box(whiteMetal,u,v+.202,.711,w,.013,.015);
   for(const end of [u-w/2+.055,u+w/2-.055])box(charcoal,end,v-.051,.015,.043,.296,.70);
   box(charcoal,u,v-.20,.757,w,.029,.038);
   quad(gloss,[u-w/2,v-.205,.795],[u+w/2,v-.205,.795],[u+w/2,v-.205,2.67],[u-w/2,v-.205,2.67]);
   for(const x of [u-w/2,u+w/2])box(charcoal,x,v-.205,.775,.034,.04,1.907);
   box(charcoal,u,v-.205,2.653,w+.035,.04,.03);
   for(const x of chairU){
     const y=13.598;for(const s of [-1,1])for(const t of [-1,1])beam(leg,[x+s*.192,y+t*.187,.018],[x+s*.145,y+t*.145,.433],.013);
     for(const s of [-1,1])beam(leg,[x+s*.16,y-.147,.398],[x+s*.16,y+.145,.398],.012);
     box(shell,x,y,.422,.385,.372,.041);
     const coords=[-1,-.83,-.56,0,.56,.83,1].map(t=>{const a=Math.abs(t),yy=y+.181-.042*a*a;return [[x+t*.174,yy,.462],[x+t*.203,yy+.062,.815-.083*a**3]];});
     for(let j=1;j<coords.length;j++){const [a,b]=coords[j-1],[c,d]=coords[j];quad(shell,a,c,d,b);}
   }
 });
 addItem('hq-amber-booth-glass',(_box,_beam,quad)=>{
   for(const i of drawing.furniture.filter(isBooth)){
     const a=i.x-i.w/2+.022,e=i.x+i.w/2-.006,l=i.y-i.d/2+.026,r=i.y+i.d/2-.026,z=.068,h=2.089;
     quad(amber,[e,l,z],[e,r,z],[e,r,h],[e,l,h]);
     for(const y of [l,r])quad(amber,[a,y,z],[e,y,z],[e,y,h],[a,y,h]);
   }
 });
 return out;
}
