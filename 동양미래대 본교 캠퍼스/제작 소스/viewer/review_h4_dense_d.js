// V05 36.500/37.267/40.267 and 41.000/41.267/44.267: fixed, estimated facings only.
// The floor directory, toilet pictogram, floor warnings and openings already exist.
const FLOOR='4h-1f', HALF_INT_WALL=.060;
const near=(a,b)=>Number.isFinite(a)&&Math.abs(a-b)<.015;

export const hall4DenseDReviewItems=[
 ['h4-dense-south-wall-cover',FLOOR,'4호관 남복도 쪽 로비 · 벽과 같은 색의 고정 덮개',
  [7.84,25.012,1.03],[9.62,27.38,235],'층별 안내판 옆에서 걸레받이 위에 끝나는 얕은 윤곽만. 문이나 새 동선은 아닙니다.'],
 ['h4-dense-east-jamb-fixtures',FLOOR,'4호관 남복도 · 동쪽 문틀 안쪽의 고정판',
  [12.17,23.48,1.16],[10.98,24.69,316],'길쭉한 벽판과 위쪽 별도 작은 겉면. 기능과 상세 치수는 확인되지 않았습니다.'],
];

export function buildHall4DenseD(T,drawing) {
 if(drawing?.id!==FLOOR)return null;
 const walls=drawing.walls??[];
 const south=walls.find(w=>w.photoRole==='lobby-corridor-portal'&&near(w.y1,23.83)&&near(w.y2,23.83));
 const directory=drawing.furniture?.find(x=>x.kind==='board'&&x.name?.startsWith('4호관 층별 안내판'));
 const west=directory&&walls.find(w=>w.kind==='int'&&near(w.y1,directory.y-.082)&&near(w.y2,w.y1)&&
   w.x1<directory.x-1.25&&w.x2>directory.x+.3);
 const east=south&&walls.find(w=>w.kind==='int'&&near(w.x1,south.x2)&&near(w.x2,w.x1)&&
   near(Math.max(w.y1,w.y2),south.y1)&&Math.min(w.y1,w.y2)<south.y1-.67);
 if(!south||(!west&&!east))return null;

 const root=new T.Group();root.name='4h-dense-d/south-fixed-details';
 root.userData={campus_plan_floor:FLOOR,estimate:true,kind:'fixed-decorative-facing'};
 const palette={
   edge:[0xb3b0a6,.85],face:[0xe2dfd5,.83],pale:[0xd8d6cd,.76],trim:[0xc1beb4,.69],
   shade:[0x8d8b80,.79],dark:[0x5e605a,.70],accent:[0x9c584d,.85],
 };
 const materials=new Map();
 function mat(key) {
   if(!materials.has(key)){
     const [color,roughness]=palette[key];const m=new T.MeshStandardMaterial({color,roughness});m.name='H4 dense D · '+key;
     materials.set(key,m);
   }
   return materials.get(key);
 }
 function item(id){
   const a=new T.Group();a.name=id;a.userData={estimate:true,reviewId:id,campus_plan_floor:FLOOR};root.add(a);return a;
 }
 function box(a,key,name,u,v,h,w,d,t){
   const o=new T.Mesh(new T.BoxGeometry(w,t,d),mat(key));o.name=name;o.position.set(u,h,-v);
   o.userData={...a.userData};o.receiveShadow=true;a.add(o);return o;
 }

 if(west){
   const a=item('h4-dense-south-wall-cover');
   const u=directory.x-.84,v=west.y1+HALF_INT_WALL,bottom=.184,w=.768,h=1.57,z=bottom+h/2;
   // Slight shadow reveal under the lid, not a cut into the existing wall.
   box(a,'edge','덮개 주위 얕은 이음',u,v+.004,z,w,.010,h);
   box(a,'face','벽과 비슷한 덮개 겉판',u,v+.010,z,w-.010,.007,h-.010);
   box(a,'pale','작은 무지 표시',u+.007,v+.0145,bottom+1.154,.060,.003,.041);
   box(a,'accent','작은 표시의 붉은 띠',u+.007,v+.0165,bottom+1.168,.041,.002,.008);
 }
 if(east){
   const a=item('h4-dense-east-jamb-fixtures');
   const u=east.x1-HALF_INT_WALL,v=south.y1-.40,z=1.105,hiV=south.y1-.195,hiZ=2.444;
   box(a,'trim','길쭉한 옅은 벽판 둘레',u-.005,v,z,.013,.192,.433);
   box(a,'pale','길쭉한 벽판 겉면',u-.013,v,z,.008,.176,.413);
   // The silhouette is visible; operation, text and wiring are not reproduced.
   for(const [dh,w] of [[.107,.110],[.083,.078],[.061,.096]])
     box(a,'trim','벽판 위 작은 음영선',u-.018,v-.012,z+dh,.003,w,.006);
   box(a,'dark','아래 작은 짙은 사각',u-.019,v-.018,z-.111,.005,.061,.074);
   const round=new T.Mesh(new T.CylinderGeometry(.016,.016,.004,16),mat('pale'));round.name='아래 사각의 작은 둥근 면';
   round.rotation.z=Math.PI/2;round.position.set(u-.0225,z-.111,-(v-.018));round.userData={...a.userData};a.add(round);

   box(a,'shade','위쪽 부속의 가는 그늘면',u-.010,hiV+.051,hiZ,.022,.064,.285);
   box(a,'face','위쪽의 별도 사각 덮개',u-.019,hiV-.008,hiZ,.027,.151,.275);
   box(a,'trim','위쪽 덮개 하단 단차',u-.033,hiV-.008,hiZ-.095,.007,.139,.044);
   box(a,'shade','위쪽 덮개의 작은 어두운 점',u-.0345,hiV-.024,hiZ+.070,.005,.013,.026);
 }
 return root;
}
