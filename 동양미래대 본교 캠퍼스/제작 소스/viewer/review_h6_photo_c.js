// Hall 6 central corridor only. Floor-local u east, v north, z up; metre estimates.
// Original 51/53 + derived V07 18/30, V26 51.908. No source imagery or new opening.
const floor='6h-1f',near=(a,b)=>Math.abs(a-b)<.012;
const W='h6c-west-end-window',P='h6c-west-south-paint',TW='h6c-grey-wall-tactile',TE='h6c-oak-wall-tactile';
const win={sill:1.44,rail:2.025,head:3.245}; // relative heights from photographed end-wall outline
export const hall6PhotoCReviewItems=[
 [W,floor,'서쪽 복도 끝창 · 통유리 위판과 하단 두 창틀',[.06,11.1,1.99],[4.6,11.14,181],'#51. 위판은 가운데 선이 없고 하단 양쪽에 별도 안쪽 틀·손잡이가 있다. 창 아래는 이음 두 곳이 보이는 금속 걸레받이. 통풍 기능은 판독하지 않았다.'],
 [P,floor,'서쪽 창을 보며 왼쪽 · 흰 도장면',[3.1,9.767,1.48],[7.9,11.55,201],'#51. 남측의 밝고 매끈한 면만; 맞은편 목재와 실제 문·천장·방 안은 유지했다.'],
 [TW,floor,'회색 벽 화장실 앞 · 길이방향 점형 블록 두 장',[34,11.99,.012],[31.8,10.94,26],'#53. 회색 벽의 기존 개구 앞 노란 영역은 가운데 이음이 있는 2모듈이고, 방향은 복도 길이와 같다.'],
 [TE,floor,'목재 벽 화장실 앞 · 점형 블록 한 쌍',[71,11.94,.012],[73.48,10.97,158],'V26 51.908초, V07 18초. 원장 속 회색 벽과 구분되는 기존 목재 벽 앞에 따로 있는 점형 표식.']
];
const west=w=>w.kind==='window'&&near(w.x1,0)&&near(w.x2,0)&&near(Math.min(w.y1,w.y2),9.7)&&near(Math.max(w.y1,w.y2),12.5);
const paint=w=>w.kind==='int'&&near(w.y1,9.7)&&near(w.y2,9.7)&&Math.min(w.x1,w.x2)>=-.001&&Math.max(w.x1,w.x2)<=11.001;
// The standard renderer still supplies the pane, metal side jambs and collision,
// and still controls the campus glazing. Only this one framed window has no tall centre post.
export function hall6PhotoCWallForRender(d,w){return d.id===floor&&west(w)?{...w,sillHeight:win.sill,windowTop:win.head,height:w.height??win.head,frameBays:1}:w;}
export function hall6PhotoCReplacesWood(w){return paint(w);}
export function buildHall6PhotoC(T,d){
 if(d?.id!==floor)return null;
 const root=new T.Group();root.name='photo-reviewed/hall6-fixed-corridor';root.userData={estimate:true,campus_plan_floor:floor};
 const matCache=new Map(), tag=id=>({campus_plan_floor:floor,reviewId:id,estimate:true});
 const start=id=>{const g=new T.Group();g.name=id;g.userData=tag(id);root.add(g);return g;};
 const stacks=new Map();
 function mesh(g,c,geo,x,y,z){
   geo.translate(x,z,-y);const k=g.name+'/'+c;const e=stacks.get(k)||{g,c,vs:[],ns:[],ix:[]};stacks.set(k,e);
   const I=e.vs.length/3;e.vs.push(...geo.attributes.position.array);e.ns.push(...geo.attributes.normal.array);e.ix.push(...Array.from(geo.index.array,i=>I+i));geo.dispose();
 }
 const box=(g,c,x,y,z,w,h,th)=>mesh(g,c,new T.BoxGeometry(w,th,h),x,y,z+th*.5);
 const m=[0x666560,0x827f74,0xb2ada0,0xaca99d,0x33393a,0x84857f,0xc4c0ad];
 const w=d.walls.find(west);
 if(w){
   const g=start(W),a=Math.min(w.y1,w.y2),b=Math.max(w.y1,w.y2),v=(a+b)/2,span=b-a;
   // Opaque breast and glazing remain native. The original's upper fixed light is continuous.
   box(g,m[2],.033,v,win.sill-.032,.153,span-.038,.039);
   box(g,m[0],.012,v,win.rail-.027,.102,span-.028,.052);
   box(g,m[4],.042,v,win.rail-.038,.067,span-.090,.012);
   const inner0=a+.052,inner1=b-.052,mid=v,rail=win.rail-.034,lower=win.sill+.025,h=rail-lower;
   box(g,m[0],.023,mid,lower,.087,.052,h);
   for(const [lo,hi] of [[inner0,mid-.037],[mid+.037,inner1]]){
     const cy=(lo+hi)/2,ww=hi-lo;
     // Two dark-edged lower sash assemblies, with one fine lock/lever per pane.
     for(const side of [lo+.013,hi-.013])box(g,m[4],.064,side,lower,.029,.026,h);
     for(const z of [lower,rail-.027])box(g,m[4],.064,cy,z,.029,ww,.027);
     for(const side of [lo+.032,hi-.032])box(g,m[5],.071,side,lower+.027,.028,.013,h-.052);
     box(g,m[5],.073,cy,lower+.025,.028,ww-.052,.018);
     const lh=lower+.037;
     for(const off of [-.040,.034])box(g,m[4],.095,cy+off,lh,.034,.012,.025);
     box(g,m[0],.111,cy-.005,lh+.020,.013,.093,.012);
   }
   const s0=a+.021,s1=b-.021,p0=s0+(s1-s0)*.23,p1=s0+(s1-s0)*.78;
   for(const [lo,hi,k] of [[s0,p0,0],[p0,p1,1],[p1,s1,2]])box(g,[0x99958a,0x939086,0x9b978d][k],.049,(lo+hi)/2,.002,.021,hi-lo-.005,.103);
   // No inference about glazing transmitance, grilles, or what lies beyond the existing model.
 }
 const runs=d.walls.filter(paint);
 if(runs.length){
   const g=start(P);
   for(const w of runs){const lo=Math.min(w.x1,w.x2),hi=Math.max(w.x1,w.x2);
     // Replaces the segmented oak veneer on the corridor face only. Other side/door opening unchanged.
     box(g,0xe0dfd5,(lo+hi)/2,9.764,.111,hi-lo,.009,2.91);
     box(g,0xa19e91,(lo+hi)/2,9.771,.003,hi-lo,.010,.109);
   }
 }
 for(const [id,cx,back,setback] of [[TW,34,12.5,.51],[TE,71,12.5,.56]]){
   const opening=d.doors.find(q=>q.kind==='open'&&q.orient==='H'&&near(q.x,cx)&&near(q.y,back));
   if(!opening)continue;
   const g=start(id),v=opening.y-setback;
   for(const offset of [-.15,.15]){
     const u=opening.x+offset;
     box(g,0xce9e34,u,v,.0008,.298,.298,.0062);
     for(let ix=0;ix<6;ix++)for(let iy=0;iy<6;iy++)
       mesh(g,0xdbaa41,new T.CylinderGeometry(.0108,.0155,.0062,12),u+(ix-2.5)*.049,v+(iy-2.5)*.049,.0101);
   }
 }
 for(const {g,c,vs,ns,ix} of stacks.values()){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setAttribute('normal',new T.Float32BufferAttribute(ns,3));geo.setIndex(ix);geo.computeBoundingBox();geo.computeBoundingSphere();
   if(!matCache.has(c)){const m=new T.MeshStandardMaterial({color:c,roughness:.75});m.name='hall6CorridorC-'+c.toString(16);matCache.set(c,m);}
   const o=new T.Mesh(geo,matCache.get(c));o.name=g.name+'/'+c.toString(16);o.userData=tag(g.name);o.receiveShadow=true;g.add(o);
 }
 return root;
}
