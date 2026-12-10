// 4H 1F: nine individually inspected owner-video frames. All estimates in the established
// plan coordinates (east, north, up). No source images or part of a photographed plan is embedded.
const ID='4h-1f';
const northVendingX=7.12, originalVendingX=8.10;
const machine='진녹색 음료 자판기 (북벽 매립)';
const tag='4호관 중앙 로비 · 라운지 음료 기기';
const oak='veneer:#bc9b70', paleOak='veneer:#c4a579', grain='veneer:#af906d';
const blue='#385f74', seam='#2f4c5d', returnBlue='#447389';
const C=(b,x,y,w,d,h,z=0)=>b.centerBlock?.(x,y,w,d,h,z);
export const h4PhotoVendingCenter=northVendingX;
export function isH4PhotoVending(drawing,item){return drawing.id===ID&&!drawing.h4PhotoLoungeDisabled&&item.name===machine;}

// Precisely audited native leaf inventory (35 on both packed & full public GLB). Names are
// part labels, not loader-generated node names. Reject incomplete or new/unknown assemblies.
const productParts=new Map([
 ['라운지 음료 기기',1],['진열 음료',9],['안내지 인쇄선',2],
 ...['진열부 확산등 뒤판','상품 선반','선택 버튼 띠','상품 선택 버튼','진열창 유리','진열창 수직 가스켓',
 '상부 결제판','금액 표시기','표시기 점등','지폐 투입 테두리','지폐 투입구','동전 투입 금속링','동전 세로 슬롯',
 '카드 단말기','카드 판독부','안내지','상품 출구 턱','상품 출구 내부','출구 힌지 덮개','환기 그릴',
 '환기 그릴 수평살','진열부 안쪽 차광 테두리','도어 외피'].map(k=>[k,1])]);
function bank(nodes){
 const parts=[],seen=new Map();let body=null;
 for(const o of nodes){
  const name=o.userData?.['부위'];
  if(o.userData?.campus_plan_photo!==ID||typeof name!=='string'||
    !(name===tag||name.startsWith(tag+' · ')))continue;
  if(!o.isMesh||o.children?.length||o.userData.survey_level!=='inside4'||
     o.userData.component_role!=='survey_interior')return null;
  const role=name===tag?'라운지 음료 기기':name.slice(tag.length+3);
  if(!productParts.has(role))return null;
  seen.set(role,(seen.get(role)||0)+1);parts.push(o);
  if(name===tag)body=o;
 }
 if(parts.length!==35||!body||[...productParts].some(([k,v])=>seen.get(k)!==v))return null;
 return {parts,body};
}
function mode(x,h,y,size){
 if(Math.abs(y-23.29)>.045||Math.abs(h-1.02)>.035||Math.abs(size.x-.94)>.025||
   Math.abs(size.y-2.04)>.025||Math.abs(size.z-.34)>.025)return null;
 return Math.abs(x-originalVendingX)<.035?'original':Math.abs(x-northVendingX)<.035?'review':null;
}
// Preflight before plan colliders/wood front are built. Unknown source leaves the entire
// dependent fitted-wall correction off; every independent photo correction stays on.
export function h4BakedLoungeMode(T,nodes){
 const v=bank(nodes);if(!v)return null;
 const g=v.body.geometry;if(!g.boundingBox)g.computeBoundingBox();
 const box=g.boundingBox,c=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
 return mode(c.x,c.y,-c.z,size);
}
// Preserve all 35 original parts; do not duplicate them. Fresh native registrations already
// have the new origin. Both recognized old and current registrations are idempotent.
export function placeH4TaggedVending(T,level){
 if(level?.plan?.id!==ID||level.drawing?.h4PhotoLoungeDisabled)return 0;
 const found=bank(level.group.children);if(!found)return 0;
 level.group.updateWorldMatrix(true,true);
 const box=new T.Box3().setFromObject(found.body),c=level.group.worldToLocal(box.getCenter(new T.Vector3()));
 if(mode(c.x,c.y,-c.z,box.getSize(new T.Vector3()))!=='original')return 0;
 for(const o of found.parts){o.position.x+=northVendingX-originalVendingX;o.updateMatrix();}
 level.group.updateWorldMatrix(true,true);return found.parts.length;
}
// Match the original detailed body and protruding front, not the former .75 m generic depth.
export function h4VendingCollision(b){C(b,northVendingX,23.232,.94,.458,2.04);}

// Simple convex prismatic end/soffit with outward faces, footprint listed CCW.
function prism(b,mat,poly,base,top){
 const pts=h=>poly.map(([x,y])=>[x,y,h]);const lo=pts(base),hi=pts(top);
 b.face(mat,lo.slice().reverse());b.face(mat,hi);
 for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length;b.face(mat,[lo[i],lo[j],hi[j],hi[i]]);}
}
const southWindowMullion='4호관 중앙 로비 · 채광창 세로 살';
export function hideH4SouthWindowMullion(T,nodes){
 // V25 09.001/09.267/09.501: the upper pane is continuous. Released GLBs
 // still carry the old single middle bar. Leave the window and collision intact.
 const matches=nodes.filter(o=>o.isMesh && !o.children?.length &&
   o.userData.campus_plan_photo===ID && o.userData.survey_level==='inside4' &&
   o.userData.component_role==='survey_interior' && o.userData['부위']===southWindowMullion);
 if(matches.length!==1)return 0;
 const o=matches[0],g=o.geometry;
 if(!g?.attributes?.position?.count)return 0;
 if(!g.boundingBox)g.computeBoundingBox();
 const c=g.boundingBox.getCenter(new T.Vector3()),s=g.boundingBox.getSize(new T.Vector3());
 if(Math.abs(c.x-10.790)>.022 || Math.abs(c.y-2.140)>.028 || Math.abs(c.z+.870)>.022 ||
    Math.abs(s.x-.038)>.018 || Math.abs(s.y-.860)>.035 || Math.abs(s.z-.042)>.018)return 0;
 o.visible=false;
 return 1;
}

export function eSouthLocker(b,item){
 const {x,y,w,d}=item;const n=item.count||7,levels=5,face=x+w/2;
 const low=y-d/2,high=y+d/2,top=2.41,doorBottom=.102,dy=d/n,dz=(top-doorBottom)/levels;
 // Do not repurpose the distant north-lobby turquoise bank. Here the closed cabinet faces east
 // towards the existing single-plank recess bench; unseen count follows the existing 7x5 estimate.
 b.box(seam,x,y,.026,w,d,top-.025);
 b.box('#344e59',x+.008,y,.002,w-.043,d-.030,.111);
 for(let i=0;i<n;i++)for(let j=0;j<levels;j++){
   const cy=low+(i+.5)*dy,z=doorBottom+j*dz;
   b.box(blue,face+.006,cy,z,.021,dy-.010,dz-.013);
   const hy=cy-dy*.34,hz=z+dz*.56;
   // Short barrel and notched chrome hasp, not a painted black rectangle.
   b.beam('#818f95',[face+.015,hy,hz],[face+.047,hy,hz],.018,8);
   b.box('#9ba6a6',face+.052,hy,hz-.014,.024,.040,.027);
   b.box('#53646a',face+.063,hy-.009,hz-.009,.008,.006,.015);
   const slotY=cy-dy*.35;
   b.box('#485662',face+.019,slotY,z+dz-.088,.010,.088,.045);
   b.box('#c8c5ac',face+.025,slotY,z+dz-.084,.005,.075,.034);
 }
 b.box(returnBlue,x,y,top,w+.012,d+.01,.19);
 const x0=x-w/2+.006,x1=face+.045;
 prism(b,returnBlue,[[x0,low-.012],[x1-.06,low-.012],[x1,low+.13],[x1,high-.14],[x1-.075,high+.020],[x0,high+.020]],2.60,2.77);
 // V25 02.267–03.500 (approach) and 11.001 (reverse): three visible round
 // covers in the blue underside, distinct from the existing oak downlights.
 // Fit within the existing shallow overhang; no light sources or solids.
 for(const f of [.17,.50,.83]){
   const u=face+.024,v=low+d*f;
   b.cylinder('#aab3b7',u,v,2.591,.018,.018,.009,16);
   b.cylinder('#f1f5f6',u,v,2.587,.013,.013,.004,16);
 }
 // Tall closed return at the north (approach) end; it stays in the cabinet plan strip.
 prism(b,returnBlue,[[x0,high-.063],[x1,high-.063],[x1-.04,high+.016],[x0,high+.016]],.024,2.60);
 // The colored floor edge tapers as it meets the stone, not a raised platform.
 b.face('#52737f',[[x0,low-.032,.010],[face+.22,low-.032,.010],[face+.36,low+.44,.010],
    [face+.39,high-.63,.010],[face+.08,high+.05,.010],[x0,high+.05,.010]]);
 C(b,x+.012,y,(x1-x0),d+.03,2.77);
}
// North bank by room 106 only. In the reference sequence the four left-handed
// columns sit inside a continuous dark reveal. A short circular lock projects
// from each leaf, rather than the generic solid rectangle. Visible proportions
// are estimates; keep the existing five rows, pitch, cabinet and aisle datum.
function h4LilacNorthFront(b,item){
 if(item.kind!=='locker'||item.name!=='연보라색 사물함 돌출벽 북구간 (20칸)'||
    item.x!==11.95||item.y!==52.2||item.w!==.55||item.d!==2.8||
    item.count!==4||(item.rot||0)!==0)return false;
 const {x,y,w,d}=item,paint='#aa9eb5',shadow='#444a4d',face=x-w/2;
 // The old cabinet carcass and top still meet the separate registered canopy.
 b.box('#606e71',x,y,.045,w,d,1.84);
 b.box(paint,x,y,1.89,w+.020,d+.024,.055);
 const lo=.075,step=.36,hi=lo+5*step-.01,pitch=d/item.count,edge=.026;
 // Four folded jambs sit slightly proud of the leaf plane. The exposed dark
 // backing and the deeper perimeter gap are geometric, not a facade texture.
 const sideBase=face-.018,sideDepth=.036,lipW=.017;
 for(const e of [-1,1])b.box(paint,sideBase,y+e*(d/2-lipW/2),lo-.018,sideDepth,lipW,hi-lo+.036);
 for(const h of [lo-.018,hi])b.box(paint,sideBase,y,h,sideDepth,d-2*lipW,.018);
 const faceX=face-.011;
 for(let i=0;i<item.count;i++)for(let j=0;j<5;j++){
  const from=y-d/2+i*pitch+(i===0?edge:.0025);
  const to=y-d/2+(i+1)*pitch-(i===item.count-1?edge:.0025);
  const z0=lo+j*step+(j===0?.006:0),z1=lo+(j+1)*step-(j===4?.018:.0035);
  b.box(paint,faceX+.009,(from+to)*.5,z0,.018,to-from,z1-z0);
  const v=to-(to-from)*.145,h=(z0+z1)*.5;
  // Three revolved surfaces form one washer, a short neck and a bevelled
  // metal head. The internal mechanism is not visible and is not modelled.
  const ring=(dx,r)=>Array.from({length:16},(_,i)=>{
   const a=-i*Math.PI/8;return [faceX-dx,v+r*Math.cos(a),h+r*Math.sin(a)];
  });
  const bands=[[0,.021,shadow],[.003,.022,'frame'],[.007,.021,'frame'],
               [.0075,.013,shadow],[.021,.013,shadow],[.022,.020,'frame'],
               [.029,.020,'frame'],[.033,.0165,'frame']];
  let prev=ring(bands[0][0],bands[0][1]);
  for(const [dx,r,k] of bands.slice(1)){
   const next=ring(dx,r);
   for(let a=0;a<16;a++){const q=(a+1)%16;b.face(k,[prev[a],prev[q],next[q],next[a]]);}
   prev=next;
  }
  b.face('frame',prev);
 }
 // Identical to localShape.block used by the generic locker, not the extents
 // of the ornamental door faces or a new obstruction in the campus plan.
 b.block(x-w/2,y-d/2,w,d,1.94,0,0);
 return true;
}

export function h4PhotoFurniture(b,drawing,item){
 if(drawing.id!==ID)return false;
 if(h4LilacNorthFront(b,item))return true;
 if(item.name.startsWith('하늘색 사물함 돌출벽 (남측 서벽')){eSouthLocker(b,item);return true;}
 // This is a fitted wall with doors/slots, not a free-standing low box. The wall cabinet below
 // supplies its own collision envelope. No study-booth or seat is removed.
 return !drawing.h4PhotoLoungeDisabled&&item.name==='매립형 목재 분리수거함 (캔·병/일반)';
}
export function eNorthLabels(b){
 // The baked native bank has 9x5 actual faces on this north wall. Follow its leaf faces;
 // the original door and locks stay intact. 48.010 only establishes visible label pattern.
 for(let i=0;i<9;i++)for(let j=0;j<5;j++){
   const cy=36.8+(5.47+.444*i-7.25)*5.2/3.9;
   b.box('#d9d7c4',9.853,cy-.208,.095+j*.454+.378,.005,.070,.039);
 }
}
export function eSouthReturn(b){
 // Dress only the walls/ceiling bordering the existing recess. Never move or duplicate the
 // seat (registered centre 13.30,3.20; continuous cap and recessed plinth unchanged).
 const x=13.565,ya=.86,yb=5.407,z=.118,top=2.70;
 const cuts=[ya,2.10,3.34,4.60,yb];
 for(let i=1;i<cuts.length;i++) b.box(i%2?paleOak:oak,x,(cuts[i-1]+cuts[i])/2,z,.030,cuts[i]-cuts[i-1]-.004,top-z);
 b.box(oak,12.965,5.572,.116,1.32,.026,2.60);
 const poly=[[12.28,ya],[13.58,ya],[13.58,yb],[12.63,yb],[12.47,yb-.032],[12.36,yb-.112],[12.28,yb-.24]];
 prism(b,oak,poly,2.677,2.809);
 for(const Y of [1.47,3.28,4.73]){
   b.cylinder('#8c806d',12.57,Y,2.662,.063,.063,.015,16);
   b.cylinder('#f8edcf',12.57,Y,2.659,.044,.044,.006,16);
 }
 // A rectangular ceiling cassette reads above the reversal in V25 12.001. No air duct path inferred.
 b.box('#cbc9bc',10.87,6.12,2.979,1.04,.71,.079);
 b.box('#d9d7c9',10.87,6.12,2.965,.94,.61,.02);
 b.box('#81817b',10.87,6.344,2.956,.76,.070,.012);
 for(let k=0;k<3;k++)b.box('#b9b7aa',10.87,6.324+k*.018,2.950,.745,.006,.012);
}
function rectWallNorth(b,mat,x1,x2,z1,z2,front,back){
 if(x2-x1>.0001&&z2-z1>.0001)b.box(mat,(x1+x2)/2,(front+back)/2,z1,x2-x1,back-front,z2-z1);
}
export function eLoungeWall(b){
 const left=4.245,right=9.306,front=23.095,back=23.467;
 const v0=northVendingX-.50,v1=northVendingX+.50,sz=2.43;
 const sx0=7.776,sx1=9.183,sz0=.934,sz1=1.822;
 const slab=(mat,l,r,base,top)=>rectWallNorth(b,mat,l,r,base,top,front,back);
 // This is north-wall built-in joinery (not an extra enclosure or doorway). Preserve the
 // registered vending front and put the dark rectangular bay between it and the corridor jamb.
 slab(oak,left,v0,.018,2.90);slab(grain,v1,sx0,.018,2.90);
 slab(paleOak,sx0,sx1,.018,sz0);slab(oak,sx0,sx1,sz1,2.90);slab(oak,sx1,right,.018,2.90);
 slab(paleOak,v0,v1,sz,2.90);
 // Slots in the visible inner millwork. Dark panel function and what is behind the cabinet
 // are unknown; no other room, TV content or real waste route is implied.
 const blackBack='#232422',darkReturn='#493c2d',edge='#755d43';
 rectWallNorth(b,blackBack,sx0+.036,sx1-.030,sz0+.022,sz1-.036,front+.072,front+.083);
 for(const xx of [sx0+.018,sx1-.015])rectWallNorth(b,darkReturn,xx-.014,xx+.014,sz0+.012,sz1-.010,front+.003,front+.083);
 rectWallNorth(b,edge,sx0+.016,sx1-.012,sz0+.003,sz0+.024,front+.002,front+.083);
 rectWallNorth(b,darkReturn,sx0+.012,sx1-.012,sz1-.041,sz1-.007,front+.003,front+.083);
 rectWallNorth(b,'#ba9d73',sx1-.065,sx1-.015,sz1-.158,sz1-.088,front+.035,front+.068);
 for(const xx of [(sx0+sx1)/2])rectWallNorth(b,'#292b29',xx-.005,xx+.005,sz0+.033,sz1-.05,front+.068,front+.072);
 rectWallNorth(b,'#4b4a40',v0+.001,v1-.001,2.027,sz-.008,front+.20,front+.23);
 for(const xx of [v0+.01,v1-.01])rectWallNorth(b,'#756852',xx-.007,xx+.007,.04,sz-.01,front+.008,front+.225);
 // Above/next to screen: small recessed plate, plain switch and low outlet only.
 for(const [cx,z,w,h,mat] of [[8.111,2.048,.240,.133,'#d0c7b4'],[9.244,1.192,.077,.102,'#d0c6b1'],[8.586,.300,.084,.135,'#ded8c8']]){
   b.box(mat,cx,front-.006,z,w,.011,h);
 }
 b.box('#534c43',8.111,front-.013,2.077,.165,.006,.071);
 for(const zz of [.335,.388])b.box('#7e7970',8.586,front-.014,zz,.029,.006,.017);
 // #84 has two flush flap labels and one taller rectangular chute next to the vending slot.
 // The shallow joints form the doors; do not turn all three into deep bins.
 for(const xx of [5.68,6.05]){
   b.box('#e0dacc',xx,front-.008,.980,.185,.010,.070);
   for(let i=0;i<2;i++)b.box('#797769',xx+.012*i,front-.015,1.002+i*.019,.074-.018*i,.006,.005);
   b.box('#8d765b',xx,front-.002,.871,.222,.004,.008);
   b.box('#8d765b',xx+.118,front-.002,.292,.004,.004,.588);
 }
 const ch=6.40;
 b.box('#786952',ch,front-.009,.807,.244,.012,.294);
 b.box('#38362e',ch,front-.017,.825,.207,.009,.255);
 b.box('#b3ac91',ch,front-.024,.824,.180,.009,.024);
 b.box('#dad7c4',ch,front-.009,1.164,.205,.014,.128);
 b.box('#767f7b',ch,front-.018,1.197,.078,.006,.046);
 for(const [x,z,height] of [[5.41,.015,1.35],[5.865,.018,.85],[6.234,.018,.79],[8.491,.018,.904]])
   b.box('#a68c6e',x,front-.002,z,.005,.004,height);
 // Front face seen end-on in V25: above-face horizontal seam and below-screen divider.
 b.box('#9f8460',(left+right)/2,front-.003,2.431,right-left-.03,.004,.006);
 C(b,(left+v0)/2,(front+back)/2,v0-left,back-front,2.90);
 C(b,(v1+right)/2,(front+back)/2,right-v1,back-front,2.90);
 C(b,(v0+v1)/2,(front+back)/2,v1-v0,back-front,2.90-sz,sz);
}
export function eSafetyPanels(b){
 // West pier before the lounge mouth; the separate extinguisher and the east wall across
 // the corridor are present in the old floor. Signs are generic decoration, not an evacuation guide.
 const xf=9.428,y=16.77,z=.772;
 b.box('#cecec6',xf,y,z-.029,.025,.585,.839);
 b.box('#702f35',xf+.019,y,z,.024,.525,.777);
 b.box('#8e3c40',xf+.034,y,z+.016,.013,.470,.735);
 b.beam('#a34d47',[xf+.039,y+.135,z+.638],[xf+.052,y+.135,z+.638],.059,12);
 b.beam('#b54442',[xf+.044,y-.135,z+.658],[xf+.059,y-.135,z+.658],.042,12);
 b.box('#d1c7ab',xf+.047,y-.045,z+.309,.009,.116,.142);
 for(let i=0;i<3;i++)b.box('#9e9290',xf+.052,y-.045,z+.34+.021*i,.006,.075,.005);
 const mx=12.172,my=16.43,mz=1.25,mw=.65,mh=.466;
 b.box('#a2aaa1',mx,my,mz,.022,mw+.014,mh+.015);
 b.box('#d5debf',mx-.014,my,mz+.006,.009,mw-.006,mh-.008);
 b.box('#a74d46',mx-.021,my,mz+mh-.086,.006,mw-.008,.080);
 // Deliberately abstract map lines; no actual evacuation layout or instructions are copied.
 const gray='#788076';for(const [u,v,ww,hh] of [[-.03,.19,.36,.014],[.08,.25,.14,.015],[-.12,.247,.014,.14],[.12,.174,.013,.125],[.03,.151,.015,.088],[-.17,.11,.24,.012]])
    b.box(gray,mx-.022,my+u,mz+v,.005,ww,hh);
 for(const a of [-1,1])for(const v of [.028,mh-.034])b.beam('#8b8c80',[mx-.020,my+a*(mw/2-.030),mz+v],[mx-.029,my+a*(mw/2-.030),mz+v],.012,8);
}
export function eRobotWall(b){
 const y=17.116;
 for(const [cx,w] of [[3.91,1.24],[5.22,1.31]]){
   b.box('#343739',cx,y,1.44,w,.062,.79);
   b.box('#272a2a',cx,y-.035,1.471,w-.044,.013,.731);
   b.box('#656966',cx,y-.043,1.462,w-.07,.005,.008);
 }
 b.box('#d1d4c5',6.48,y-.005,1.44,.393,.026,.552);
 b.box('#4b5f76',6.48,y-.023,1.894,.388,.008,.093);
 for(const n of [-1,0,1])b.beam('#728494',[6.48+.094*n,y-.021,1.518],[6.48+.094*n,y-.030,1.518],.023,12);
}
export function h4PhotoEFixed(drawing,b){
 if(drawing.id!==ID)return;
 eNorthLabels(b);eSouthReturn(b);if(!drawing.h4PhotoLoungeDisabled)eLoungeWall(b);eSafetyPanels(b);eRobotWall(b);
}
