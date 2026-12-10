// Passive, identifiable parts from the ground lobby. No images, pin-derived
// coordinates, new routes, shadow collision or changed door/rail/bench geometry.
import {createPlanShapes} from './plan_geometry_shapes.js';
import {createPlanMaterials} from './plan_geometry_materials.js';
export const hall4LobbyAItems=[
 ['h4-lobby-timber-lighting','4h-1f','중앙 로비 · 곡면 루버 안쪽 조명',[16.9,25.70,2.72],[12.55,27.94,-17],'정문 쪽 백색 직선 루버·기존 네 구형등은 보존. 별도 목재 구획의 선조명과 사진에서 추가로 보인 두 구형등. 위치·높이 추정.'],
 ['h4-lobby-louver-foot','4h-1f','전시 진열장 양끝 · 흰 루버 기단',[13.48,24.02,.28],[13.38,26.64,-90],'유리장에 가려지지 않은 두 끝의 마감. 진열장·의자·화분 범위는 편집하지 않음. 높이·마감 두께 추정.'],
 ['h4-lobby-posters-marble','4h-1f','정문 북측 · 안내물 뒤 광택 석판',[20.41,29.88,1.44],[19.18,27.77,56],'기존 게시물이 걸린 안쪽 벽면만. 기존 게시물의 인쇄 내용이나 문, 구조벽은 변경하지 않음. 판 이음 간격 추정.'],
 ['h4-lobby-upper-tread-insert','4h-1f','중앙 상행계단 · 오른쪽 좁은 엠보 덧판',[6.12,27.58,1.00],[10.35,26.40,166],'상행 방향 오른쪽의 좁은 검은 돌기판을 재현. 기존 11단·높이·동선 유지. 덧판 폭과 돌기 간격 추정.'],
];
export function createHall4LobbyPhotoA(T,level){
 const d=level?.drawing;if(d?.id!=='4h-1f')return null;
 const root=new T.Group();root.name='review/h4-central-lobby-a';root.userData={estimate:true,campus_plan_floor:d.id};
 const rgb={canal:0x888276,strip:0xfff0ca,cap:0xa49a84,wire:0xaba18b,globe:0xffe2a0,reveal:0x575650,foot:0xdcdcd2,basalt:0x37383a,grip:0x47494a,edgemetal:0x797a77};
 const stock=createPlanMaterials(T),cache=new Map();
 function mat(k){
  if(k==='stone')return stock('hall4LobbyMarble');
  if(!cache.has(k)){
   const metal=['canal','cap','wire','edgemetal','basalt','grip'].includes(k);
   const m=new T.MeshStandardMaterial({color:rgb[k],roughness:k==='strip'||k==='globe'?.52:metal?.62:.72,metalness:metal?.25:0});
   if(k==='strip'||k==='globe'){m.emissive.setHex(k==='globe'?0xffcb74:0xffdfab);m.emissiveIntensity=k==='globe'?.54:.68;}
   m.name='h4-central-photo/'+k;cache.set(k,m);
  }return cache.get(k);
 }
 function add(n,fn){const def=hall4LobbyAItems[n],g=new T.Group();g.name='estimate/'+def[0];g.userData={estimate:true,reviewId:def[0],campus_plan_floor:d.id,label:def[2]};const b=createPlanShapes(T,g,mat,d.id);fn(b);b.finish();for(const o of g.children){o.name=def[0]+'/'+o.material.name.split('/').at(-1);o.userData={...g.userData};}root.add(g);}
 const registeredSlatX=i=>16.53-(-10.85+.198*i+6.296)*.86;
 add(0,b=>{
  // Four white diffusers on the flat arm of the timber ribs; separate from
  // the two existing, perpendicular lines in the pale-fin field.
  for(const i of [3.5,15.5,26.5,40.5]){
   const x=registeredSlatX(i),v0=24.55,v1=27.79,y=(v0+v1)/2;
   b.box('canal',x,y,3.038,.061,v1-v0,.066);
   b.box('strip',x,y,3.024,.042,v1-v0-.010,.016);
  }
  // Six complete glowing globes resolve in #82; preserve its four baked
  // pendants. The two non-collinear extensions are relative estimates, not
  // a solved six-light survey: the front-door/case pose is not metric.
  for(const [u,v,h,r] of [[15.16,25.52,2.48,.194],[18.35,25.58,2.61,.203]]){
   b.cylinder('cap',u,v,3.122,.051,.052,.045,14);
   b.cylinder('wire',u,v,h+r+.018,.007,.007,3.122-(h+r+.018),10);
   b.cylinder('cap',u,v,h+r-.014,.025,.030,.034,12);
   const lat=10,lon=20;
   function p(row,col){const a=Math.PI*row/lat,t=Math.PI*2*col/lon;return[u+r*Math.sin(a)*Math.cos(t),v+r*Math.sin(a)*Math.sin(t),h+r*Math.cos(a)];}
   for(let j=0;j<lat;j++)for(let k=0;k<lon;k++){
    if(!j)b.face('globe',[p(0,0),p(1,k),p(1,k+1)]);
    else if(j===lat-1)b.face('globe',[p(j,k),p(lat,0),p(j,k+1)]);
    else b.face('globe',[p(j,k),p(j+1,k),p(j+1,k+1),p(j,k+1)]);
   }
  }
 });
 add(1,b=>{
  // Existing 47 battens run back to the continuous south wall; don't fill
  // the showcase or cover the glass. The white toes stop before its case.
  for(const [lo,hi] of [[12.59,14.44],[19.56,20.47]]){
   b.box('reveal',(lo+hi)/2,24.017,.012,hi-lo-.020,.082,.034);
   b.box('foot',(lo+hi)/2,24.019,.046,hi-lo,.107,.372);
  }
 });
 add(2,b=>{
  const wall=d.walls.find(w=>w.kind==='int'&&w.y1===29.95&&w.y2===29.95&&Math.abs(w.x1-17.55)<.012&&Math.abs(w.x2-23.57)<.012);
  if(!wall)return;
  // Three-millimetre cladding on the corridor face only. The original posted
  // graphics sit farther into the lobby (v≈29.84), so none are overwritten.
  const start=wall.x1+.003,end=wall.x2-.004,pitch=(end-start)/5;
  for(let i=0;i<5;i++)for(const[bot,top]of[[.114,1.554],[1.562,3.13]]){
    const a=start+i*pitch+.004,c=start+(i+1)*pitch-.004,z=29.886;
    b.face('stone',[[a,z,bot],[c,z,bot],[c,z,top],[a,z,top]]);
  }
 });
 add(3,b=>{
  const s=d.stairs[0];
  if(!s||s.dir!=='W'||Math.abs(s.w-6.20)>.015||Math.abs(s.h-3)>.015||Math.abs(s.y-25)>.015)return;
  const n=11,inset=.24,run=(s.w-1.0-inset)/n,rise=.165,x=s.x+s.w,side=s.y+s.h;
  const y0=side-.854,y1=side-.058,w=y1-y0,ym=(y0+y1)/2;
  function lozenge(y,z,a,c,rot){const b=Math.cos(rot),s=Math.sin(rot);return [[-a,0],[0,-c],[a,0],[0,c]].map(([xx,yy])=>[y+xx*b-yy*s,z+xx*s+yy*b]);}
  for(let i=0;i<n;i++){
   const hi=x-inset-i*run,lo=hi-run,h=(i+1)*rise;
   b.box('basalt',(lo+hi)/2,ym,h+.0035,run-.004,w,.003);
   b.box('basalt',hi+.0024,ym,h-rise+.005,.004,w,rise-.006);
   b.box('edgemetal',hi-.007,ym,h+.0065,.010,w,.002);
   // Shallow, offset diamond tread, not a second traversable stair. Relief is
   // cheek-local visual material, raised less than 1 cm above the old treads.
   for(let a=0;a<4;a++)for(let c=0;c<11;c++){const xp=lo+.054+a*.105,yp=y0+.035+c*.069+(a%2)*.014;
    const l=lozenge(xp,yp,.020,.005,(a+c)%2?.73:-.73);
    b.face('grip',l.map(([px,py])=>[px,py,h+.0075]));
   }
   for(let a=0;a<2;a++)for(let c=0;c<11;c++){const yp=y0+.039+c*.069+(a%2)*.015,z=h-.106+a*.060;
    const l=lozenge(yp,z,.016,.0045,(a+c)%2?.72:-.72);
    b.face('grip',l.map(([py,pz])=>[hi+.005,py,pz]));
   }
  }
 });
 return root;
}
