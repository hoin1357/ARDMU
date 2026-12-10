// Local, reversible details of the eastern entrance and the adjoining open lounge.
// No owner images, event posters as textures, new openings, or access claims.
import {createPlanShapes} from './plan_geometry_shapes.js';
export const hall6LobbyAItems=[
 ['h6-east-tactile-tee','6h-1f','정문 방풍실 · 외문 안쪽 점·선형 블록',[89.52,11.10,.01],[87.80,10.67,8],'외문 안 검은 바닥에서 점형 가로줄과 선형 세로줄이 만난다. 가시 구간만 추정. 문 바깥·공식 접근 동선은 재현하지 않음.'],
 ['h6-east-island-triangle','6h-1f','열린 라운지 · 세 조각 삼각 아일랜드 좌석',[83.59,8.43,.42],[84.14,9.67,-110],'앞은 길고 뒤는 뾰족한 받침과 세 장 방석, 짧은 회색 융기. 기존 가구 5 한 개만 대체. 접합 형태·위치는 추정.'],
 ['h6-east-notice-fluted-seat','6h-1f','열린 라운지 · 게시판과 세로살 좌대',[79.87,8.65,1.42],[81.42,8.67,180],'고정 게시면에 인쇄물 크기·위치를 도형으로 재현. 벤치 앞판의 가는 세로살을 보강. 실물 포스터·QR·개인 정보는 옮기지 않음.'],
 ['h6-east-recessed-cassette','6h-1f','열린 라운지 · 선조명 사이 천장 카세트',[81.8,6.25,3.28],[83.20,8.55,-121],'라운지 천장 선조명 사이 한 개의 흰 사각 배출구가 보인다. 크기·설치 지점 추정. 기존 천장 높이·선 조명을 유지.'],
];
export function isH6PhotoAIsland(d,item){return d?.id==='6h-1f'&&item?.kind==='sofa'&&item.name==='중앙 보라/회색 2톤 아일랜드 벤치'&&Math.abs(item.x-83.60)<.015&&Math.abs(item.y-8.35)<.015&&Math.abs(item.w-3)<.01&&Math.abs(item.d-.85)<.01;}
// Retain the *same* conservative footprint, in the *same* order: this does not
// silently open former blocked corners or replace the nearby study table.
export function retainH6PhotoAIslandCollider(item,shape){shape.block(0,0,item.w,item.d,.50);}
export function createHall6LobbyPhotoA(T,level){
 const d=level?.drawing;if(d?.id!=='6h-1f')return null;
 const root=new T.Group();root.name='review/h6-east-entrance-a';root.userData={estimate:true,campus_plan_floor:d.id};
 const palette={ochre:0xc29048,rib:0xd8a14f,toe:0x574f47,slat:0xbd9c79,groove:0x967b63,plum:0x624575,violet:0x71607c,graphite:0x575551,piping:0x47454b,foam:0x777478,base:0xd3ae80,deep:0x222435,night:0x242b3c,cyan:0x315d81,mauve:0x684884,leaf:0x86a896,pale:0xe3e2db,soft:0xbec5cb,ivory:0xefecdf,grey:0x9ca0a1,dark:0x555b5b,grille:0x777c7a};
 const cache=new Map();function mat(k){if(!cache.has(k)){const m=new T.MeshStandardMaterial({color:palette[k],roughness:['plum','violet','graphite','foam'].includes(k)?.92:k==='pale'||k==='ivory'?.65:.74,metalness:k==='grille'?.16:.01});m.name='h6-east-photo/'+k;cache.set(k,m);}return cache.get(k);}
 function add(n,fn){const def=hall6LobbyAItems[n],g=new T.Group();g.name='estimate/'+def[0];g.userData={estimate:true,reviewId:def[0],campus_plan_floor:d.id,label:def[2]};const b=createPlanShapes(T,g,mat,d.id);fn(b);b.finish();for(const o of g.children){o.name=def[0]+'/'+o.material.name.split('/').at(-1);o.userData={...g.userData};}root.add(g);}
 add(0,b=>{
  const door=d.doors.find(q=>q.orient==='V'&&Math.abs(q.x-90.20)<.015&&Math.abs(q.y-11.10)<.015);
  if(!door)return;
  const cell=.300,gap=.003,cx=door.x-.290,cy=door.y;
  // Four side-by-side warning modules, six visible/approximated approach
  // modules; do not extend through the second bank or out onto the plaza.
  for(let j=0;j<4;j++){const y=cy+(j-1.5)*cell;b.box('ochre',cx,y,.002,cell-gap,cell-gap,.0045);
   for(let i=0;i<5;i++)for(let h=0;h<5;h++)b.cylinder('rib',cx+(i-2)*.054,y+(h-2)*.054,.0065,.016,.0125,.0045,8);
  }
  for(let j=0;j<6;j++){const x=cx-(j+1)*cell;b.box('ochre',x,cy,.002,cell-gap,cell-gap,.0045);
   for(let k=0;k<4;k++)b.box('rib',x,cy+(k-1.5)*.070,.0065,.264,.019,.0045);
  }
 });
 function centroid(poly){return poly.reduce((s,p)=>[s[0]+p[0]/poly.length,s[1]+p[1]/poly.length],[0,0]);}
 const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
 function polyPrism(b,key,poly,z0,z1,inset=0){
  const center=centroid(poly),ring=(k,h)=>poly.map(p=>[...mix(p,center,k),h]);
  const lo=ring(inset,z0),hi=ring(inset,z1);b.face(key,[...lo].reverse());b.face(key,hi);
  for(let i=0;i<lo.length;i++){const j=(i+1)%lo.length;b.face(key,[lo[i],lo[j],hi[j],hi[i]]);}
 }
 function pillow(b,key,poly){
   const c=centroid(poly),inset=.013,rg=(f,z)=>poly.map(p=>[...mix(p,c,f),z]),a=rg(inset+.013,.357),l=rg(inset,.375),h=rg(inset,.427),t=rg(inset+.023,.449);
   b.face(key,[...a].reverse());b.face(key,t);
   for(let i=0;i<a.length;i++){const j=(i+1)%a.length;for(const [r,s]of[[a,l],[l,h],[h,t]])b.face(key,[r[i],r[j],s[j],s[i]]);}
 }
 add(1,b=>{
   const item=d.furniture.find(x=>isH6PhotoAIsland(d,x));if(!item)return;
   // Viewed from the corridor, the fore edge is broad; the table-facing end
   // tapers to one point. All new vertices lie within the old seat's XY bound.
   const A=[item.x+1.440,item.y+.390], B=[item.x-1.438,item.y+.390], C=[item.x-.28,item.y-.395];
   const tri=[A,B,C]; // CCW in plan.
   polyPrism(b,'toe',tri,.018,.080,.032);polyPrism(b,'slat',tri,.075,.357,.010);
   const inner=tri.map(p=>mix(p,centroid(tri),.010));
   for(let i=0;i<3;i++){const p=inner[i],q=inner[(i+1)%3],dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy),num=Math.max(2,Math.round(len/.034)),nx=dy/len,ny=-dx/len;
    for(let j=1;j<num;j++){const t=j/num,px=p[0]+dx*t+nx*.0008,py=p[1]+dy*t+ny*.0008,ex=dx/len*.0021,ey=dy/len*.0021;
     b.face('groove',[[px-ex,py-ey,.081],[px+ex,py+ey,.081],[px+ex,py+ey,.353],[px-ex,py-ey,.353]]);}
   }
   const F=mix(A,B,.515),R=mix(B,C,.54),L=mix(C,A,.45),G=[item.x-.083,item.y+.018];
   pillow(b,'plum',[A,F,G,L]);pillow(b,'graphite',[F,B,R,G]);pillow(b,'violet',[L,G,R,C]);
   // Narrow transverse padded rail at the three-way join, not a central
   // barrier spanning the island or a divider between imagined seats.
   b.box('foam',item.x+.035,item.y+.002,.451,.17,.37,.142,-18);
 });
 function rect(b,k,x,y,z,w,h){b.face(k,[[x,y-w/2,z],[x,y+w/2,z],[x,y+w/2,z+h],[x,y-w/2,z+h]]);}
 add(2,b=>{
   const seat=d.furniture.find(o=>o.kind==='bench'&&o.name.startsWith('서북 모서리 붙박이 회색 벤치'));if(!seat)return;
   const front=seat.x+seat.w/2+.002,lo=seat.y-seat.d/2+.01,hi=seat.y+seat.d/2-.01;
   b.box('groove',front,seat.y,.047,.009,hi-lo,.303);
   for(let i=0;i<82;i++){const pitch=(hi-lo)/82;b.box('base',front+.006,lo+(i+.5)*pitch,.055,.007,pitch-.003,.293);}
   const x=79.547,v0=7.722;
   // The boards on the two visits carry different notices. This one records
   // only formats, hierarchy and approximate tones of the closer recording.
   function poster(off,z,w,h,base,head,accent,kind){
    const y=v0+off;rect(b,base,x+.006,y,z,w,h);
    if(kind===2){
     rect(b,'soft',x+.009,y,z+h*.52,w*.96,h*.44);rect(b,'leaf',x+.011,y-.006,z+h*.49,w*.80,h*.11);rect(b,'cyan',x+.010,y-w*.25,z+h*.39,w*.24,h*.039);
    }else{
     b.face(head,[[x+.010,y-w*.49,z+h*.79],[x+.010,y-w*.15,z+h*.98],[x+.010,y+w*.46,z+h*.98],[x+.010,y+w*.49,z+h*.72]]);
     for(let j=0;j<2;j++)rect(b,accent,x+.013,y-w*.11,z+h*(.65+j*.07),w*(.51-j*.10),h*.033);
    }
    const ink=kind===2?'dark':'soft';
    for(let j=0;j<7;j++)rect(b,ink,x+.013,y-w*(j%3)*.04,z+h*(.105+.062*j),w*(j%3===1?.42:.65),h*.012);
    if(kind===0){
     const f=x+.018,edge=y+w*.5,height=h*.095;
     b.face('mauve',[[f+.014,edge-w,z+.005],[f+.023,edge,z-.025],[f,edge,z+height],[f,edge-w,z+height]]);
    }
   }
   poster(.225,1.005,.350,.575,'deep','mauve','pale',0);
   poster(.610,1.078,.330,.476,'night','cyan','ivory',1);
   poster(.999,.985,.372,.480,'pale','soft','cyan',2);
   poster(1.406,1.105,.344,.349,'deep','night','cyan',3);
   for(const [v,z,w,h,band] of [[.650,1.70,.155,.220,'cyan'],[1.020,1.61,.188,.225,'night']]){
    rect(b,'pale',x+.008,v0+v,z,w,h);rect(b,band,x+.012,v0+v,z+h*.72,w*.88,h*.15);
    for(let k=0;k<4;k++)rect(b,'grey',x+.013,v0+v-w*.07,z+h*(.13+.11*k),w*.63,h*.026);
   }
 });
 add(3,b=>{
  const h=level.plan?.height??3.36,x=81.82,y=6.25;
  // One pale square cassette between, not on, the established luminaire
  // lines u80.80 & 82.85. A central lattice and four perimeter outlets.
  b.box('ivory',x,y,h-.064,.905,.905,.052);
  b.box('grey',x,y,h-.069,.535,.535,.012);
  for(let i=0;i<15;i++){const k=(i-7)*.0333;b.box('grille',x+k,y,h-.072,.009,.491,.004);b.box('grille',x,y+k,h-.073,.491,.009,.004);}
  for(const s of [-1,1]){
   b.box('dark',x+s*.351,y,h-.069,.041,.65,.010);b.box('grey',x+s*.352,y,h-.071,.012,.62,.005);
   b.box('dark',x,y+s*.351,h-.069,.65,.041,.010);b.box('grey',x,y+s*.352,h-.071,.62,.012,.005);
  }
 });
 return root;
}
