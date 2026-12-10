// Passive surface details only. The existing 104/105 structures, 103 room
// label, room geometry, entrances, door function, egress and walks are unchanged.
import {createPlanShapes} from './plan_geometry_shapes.js';
import common from './plan_geometry_sign_glyphs.js';
import extra from './photo_h3_tail_font_a.js';
export const hall3TailAItems=[
 ['h3-west-113-crosshead','3h-1f','서측 복도 · 104/113 횡단 표지',[31.2,12.5,2.44],[33.8,12.43,177],'두 번호와 문구는 서로 다른 영상에서도 판독. 기존 가까운 104/105 표지가 아닌 더 서쪽 표지로 구분. 좌표·두께 추정, 113호 공간 새로 만들지 않음.'],
 ['h3-west-men-plaques','3h-1f','서측 화장실 · 돌출·부착 표식과 점형 타일',[8.15,13.64,1.59],[9.32,12.14,127],'두 표지·남성·휠체어 도형, 안쪽 점형 타일이 보임. 기존 화장실 입구만 기준. 실내 기구/새 문/접근 동선 추정 없음.'],
 ['h3-west-lounge-crosshead','3h-1f','서측 끝 · 여학생휴게실 안내판',[3.4,12.50,2.44],[6.05,12.48,179],'촬영면 문구와 여성 표식만. 휴게실 근처 기존 서쪽 복도에 둔 위치는 추정. 직진하면 휴게실이라는 안내가 아니며 문/방 배치 불변.'],
];
export function createH3TailPhotoA(T,level){
 const d=level?.drawing;if(d?.id!=='3h-1f')return null;
 const root=new T.Group();root.name='review/h3-west-tail';root.userData={estimate:true,campus_plan_floor:d.id};
 const color={soffit:0xdad9d2,face:0xe0e1e0,darkedge:0x343437,ink:0x3b3132,screw:0x94959a,black:0x323238,white:0xdededd,red:0x6a393b,metal:0x848683,tile:0xb18b39,stud:0xba963e};
 const cache=new Map();function mat(key){if(!cache.has(key)){const m=new T.MeshStandardMaterial({color:color[key],roughness:key==='screw'||key==='metal'?.52:.81,metalness:key==='screw'||key==='metal'?.24:.012});m.name='h3-west-photo/'+key;cache.set(key,m);}return cache.get(key);}
 // Local right/up on each sign. Normal is in the plan's (east, north) axes.
 function face(centre,deg){const a=deg*Math.PI/180,nx=Math.cos(a),ny=Math.sin(a);
  return (right,up,forward=0)=>[centre[0]-ny*right+nx*forward,centre[1]+nx*right+ny*forward,centre[2]+up];}
 function lineLabel(b,place,txt,xmid,bottom,maxw,maxh,key,roll=0){
  const letters=Array.from(txt,c=>extra[c]||common[c]||common['□']);let ymin=Infinity,ymax=-Infinity,sum=0;
  for(const [adv,islands] of letters){sum+=adv;for(const ish of islands)for(const f of ish)for(let i=1;i<f.length;i+=2){ymin=Math.min(ymin,f[i]);ymax=Math.max(ymax,f[i]);}}
  const sc=Math.min(maxw/sum,maxh/(ymax-ymin));let cursor=-sum/2;const cr=Math.cos(roll),sr=Math.sin(roll);
  for(const [advance,islands] of letters){for(const island of islands){const rings=island.map(raw=>{const rr=[];for(let k=0;k<raw.length;k+=2)rr.push(new T.Vector2(raw[k],raw[k+1]));return rr;});
    const inds=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)),pts=rings.flat();
    for(const tri of inds){const xyz=tri.map(i=>{const p=pts[i],x=(cursor+p.x)*sc,y=(p.y-ymin)*sc;return place(xmid+x*cr-y*sr,bottom+x*sr+y*cr,.0025);});b.face(key,xyz);}
   }cursor+=advance;}
 }
 function disk(b,k,place,x,y,r,off=.003,ns=16){const pts=Array.from({length:ns},(_,i)=>place(x+r*Math.cos(2*Math.PI*i/ns),y+r*Math.sin(2*Math.PI*i/ns),off));b.face(k,pts);}
 function stroke(b,k,pl,p,q,width,off=.0035){const dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy),nx=-dy*width/(2*l),ny=dx*width/(2*l);b.face(k,[[p[0]+nx,p[1]+ny],[p[0]-nx,p[1]-ny],[q[0]-nx,q[1]-ny],[q[0]+nx,q[1]+ny]].map(t=>pl(...t,off)));}
 function person(b,pl,u,z,h,kind,ink){
  const pp=(x,y,off)=>pl(u+x*h,z+y*h,off);disk(b,ink,pp,0,.90,.09);
  if(kind==='woman'){
   stroke(b,ink,pp,[-.04,.72],[-.24,.38],.066);stroke(b,ink,pp,[.04,.72],[.23,.38],.066);
   b.face(ink,[[-.22,.34],[.22,.34],[.10,.72],[-.10,.72]].map(p=>pp(...p,.003)));
   stroke(b,ink,pp,[-.07,.36],[-.07,.05],.075);stroke(b,ink,pp,[.07,.36],[.07,.05],.075);
  }else{
   stroke(b,ink,pp,[-.13,.70],[.13,.70],.090);stroke(b,ink,pp,[-.14,.70],[-.14,.43],.066);stroke(b,ink,pp,[.14,.70],[.14,.43],.066);
   stroke(b,ink,pp,[0,.70],[0,.43],.119);stroke(b,ink,pp,[-.041,.46],[-.048,.04],.071);stroke(b,ink,pp,[.041,.46],[.048,.04],.071);
  }
 }
 function accessibility(b,pl,u,z,h){
  const pp=(x,y,off)=>pl(u+x*h,z+y*h,off),ink='white';disk(b,ink,pp,-.055,.88,.083);
  stroke(b,ink,pp,[-.06,.74],[-.02,.43],.10);stroke(b,ink,pp,[-.028,.56],[.18,.56],.072);
  stroke(b,ink,pp,[-.03,.40],[.19,.40],.079);stroke(b,ink,pp,[.17,.41],[.30,.16],.076);
  for(let i=0;i<18;i++){const arc=a=>[-.054+.225*Math.cos(a),.28+.225*Math.sin(a)];const a=.60+i*(Math.PI*1.72/18);stroke(b,ink,pp,arc(a),arc(a+Math.PI*1.72/18),.064);}
 }
 function add(n,fn){const def=hall3TailAItems[n],g=new T.Group();g.name='estimate/'+def[0];g.userData={estimate:true,reviewId:def[0],campus_plan_floor:d.id,label:def[2]};const b=createPlanShapes(T,g,mat,d.id);fn(b);b.finish();for(const o of g.children){o.name=def[0]+'/'+o.material.name.split('/').at(-1);o.userData={...g.userData};}root.add(g);}
 function header(b,x){
  const cy=12.50,w=2.36,z=2.26,h=.285;
  b.box('darkedge',x,cy,z-.035,.145,w+.01,.038);
  b.box('face',x,cy,z,.142,w,h);
  // The reference shows no sky-gap above the fixed header. A shallow return
  // runs up to the existing ceiling; the passage's clear height is untouched.
  const upper=(level.plan?.height||3.18)-(z+h);if(upper>.001)b.box('soffit',x-.036,cy,z+h,.074,w,upper);
  const p=face([x+.0725,cy,z],0);
  for(const s of [-1,0,1])for(const hh of [.018,h-.018])disk(b,'screw',p,s*(w/2-.032),hh,.008,.002,10);
  b.box('darkedge',x+.03,cy,.008,.114,w,.005);return p;
 }
 add(0,b=>{
  const x=d.doors.find(a=>a.orient==='H'&&Math.abs(a.x-31.2)<.02&&Math.abs(a.y-11.3)<.02)?.x;
  if(!x)return;
  const p=header(b,x);
  lineLabel(b,p,'104',-.998,.048,.298,.142,'red');
  lineLabel(b,p,'LECTURE HALL',-.687,.156,.260,.038,'ink');lineLabel(b,p,'강의실',-.739,.061,.168,.067,'ink');
  lineLabel(b,p,'113',.998,.048,.298,.142,'red');
  lineLabel(b,p,'LECTURE HALL',.687,.156,.260,.038,'ink');lineLabel(b,p,'강의실',.739,.061,.168,.067,'ink');
 });
 add(1,b=>{
  const dr=d.doors.find(a=>a.orient==='H'&&Math.abs(a.x-9.3)<.02&&Math.abs(a.y-13.7)<.02),zone=d.zones.find(a=>a.name.includes('장애인 화장실'));if(!dr||!zone)return;
  const x=dr.x-dr.w/2-.179,y=dr.y-.065;
  b.box('black',x,y-.009,1.30,.236,.018,.252);const wall=face([x,y-.019,1.30],270);
  person(b,wall,-.052,.066,.145,'man','white');accessibility(b,wall,.048,.069,.150);
  lineLabel(b,wall,'MEN',.001,.034,.086,.027,'white');b.box('white',x,y-.022,1.312,.086,.004,.006);
  // The high blade stands at right angles to the lower wall plaque.
  const u=x+.057,v=y-.154;
  for(const z of [1.975,2.134])b.box('metal',u,y-.025,z,.044,.056,.023);
  b.box('black',u,v,1.927,.023,.284,.279);
  for(const [a,off] of [[0,.013],[180,-.013]]){const pl=face([u+off,v,1.927],a);
   person(b,pl,.055,.027,.222,'man','white');lineLabel(b,pl,'MEN',-.063,.135,.114,.040,'white',Math.PI/2);}
  b.box('metal',dr.x,dr.y+.016,.009,dr.w-.08,.068,.004);
  for(const [cx,cy,len,alongY] of [[dr.x,dr.y+.636,.60,true],[dr.x-.52,dr.y-.379,.60,false]]){
   const n=Math.round(len/.30);for(let t=0;t<n;t++){
    const a=(t+.5-n/2)*.30,ix=cx+(alongY?0:a),iy=cy+(alongY?a:0);
    b.box('tile',ix,iy,.012,.292,.292,.006);
    for(let j=0;j<5;j++)for(let k=0;k<5;k++)b.cylinder('stud',ix+(j-2)*.052,iy+(k-2)*.052,.018,.011,.009,.005,9);
   }
  }
 });
 add(2,b=>{
  const zone=d.zones.find(a=>a.name.includes('101호 여학생휴게실')),dr=d.doors.find(a=>a.orient==='V'&&a.x===0&&a.kind==='double');if(!zone||!dr)return;
  const x=zone.x+zone.w/2,p=header(b,x);
  lineLabel(b,p,'LOUNGE FOR CO EDS',-.745,.155,.621,.049,'ink');lineLabel(b,p,'여학생휴게실',-.783,.054,.518,.074,'ink');
  person(b,p,1.025,.043,.190,'woman','red');
  // The deeper leaves and glazing are separately visible in the reference;
  // no extra door, emergency arrow or pass-through is inferred here.
 });
 return root;
}
