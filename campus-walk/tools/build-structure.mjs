// node tools/build-structure.mjs [original viewer-assets/campus.glb] [uncompressed output.glb]
// Keep the walking model intact. Work in its Y-up metre frame until export.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {optimizedGLB} from '../src/campus-exterior/meshopt-review.mjs';
import {applyExteriorPatches} from '../src/dmu-exterior-patches.mjs';
import {trimVolumes} from '../src/campus-exterior/ui/h1-plaza-facing-v42.mjs';
import {buildInteriors,lobbies} from './build-interiors.mjs';

const raw=process.argv[2]?fs.readFileSync(process.argv[2]):execFileSync('git',
 ['show','HEAD:동양미래대 본교 캠퍼스/viewer-assets/campus.glb'],{maxBuffer:128*1024*1024});
const size=raw.readUInt32LE(12),src=JSON.parse(raw.subarray(20,20+size));
if(src.nodes[1645]?.name!=='한볕뜰 · 쉼터 열린 기둥열'||src.nodes[4411]?.extras.campus_id!=='H8')
 throw Error('Unexpected campus source');
// Node names and original material names identify the individual structural parts.
src.materials=src.materials.map(({name})=>({name}));
for(const k of ['images','textures','samplers'])delete src[k];
const json=Buffer.from(JSON.stringify(src));
if(json.length>size)throw Error('Invalid metadata length');
raw.fill(32,20,20+size);
json.copy(raw,20);
const {scene,parser}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 .parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
scene.traverse(o=>{
 const i=parser.associations.get(o)?.nodes;
 if(i!==undefined)Object.assign(o.userData,{_sourceIndex:i,_sourceName:src.nodes[i].name});
});
scene.updateMatrixWorld(true);
await applyExteriorPatches(T,scene);
// Restore the stairs and exterior access routes from the existing model.
const patches=new URL('../src/campus-exterior/patches/',import.meta.url);
const v25=JSON.parse(fs.readFileSync(new URL('../v25-patches.json',patches)));
for(const [version,ids] of [[16,['h5','h6','h7','h67-link','h8']],[18,['h6','h7','h67-link']],
 [21,['h67-link']],[23,['h7-rear','h7-side','h7-court','h7-shelter','ramp-surface']],[25,v25]]){
 for(const id of ids){
  const patch=await import(new URL('dmu-v'+version+'-'+id+'.mjs',patches));
  patch.apply(T,scene);
 }
}
scene.updateMatrixWorld(true);

// One group per building, plus shared structures and terrain.
const result=new T.Scene(),parts=new Map();
const colors={wall:0xe3e3df,roof:0xc7ced1,opening:0x789099,frame:0xa6afb1,
 white:0xf2f3f0,dark:0x404e50,stone:0x96918b,pane:0x97b4bc,
 pavement:0xc5c4bc,grade:0xaaaead,grass:0x93ac99,court:0x91a6b2,line:0xf8faf7};
const fieldY=12.41;
result.userData={reference:'운동장 중앙',units:'m',sourceY:fieldY,estimated:true,lobbies};
function add(key,kind,g){
 if(!parts.has(key))parts.set(key,new Map());
 const batches=parts.get(key);
 if(!batches.has(kind))batches.set(kind,[]);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',g.attributes.position);
 geometry.setIndex(g.index||Array.from({length:g.attributes.position.count},(_,i)=>i));
 if(!geometry.index.count)return;
 geometry.computeVertexNormals();
 // Clipping may leave unreferenced vertices with zero-length normals.
 const n=geometry.attributes.normal;
 for(let i=0;i<n.count;i++)if(!n.getX(i)&&!n.getY(i)&&!n.getZ(i))n.setXYZ(i,0,1,0);
 batches.get(kind).push(geometry);
}
function block(key,kind,x,X,z,Z,y,Y){
 add(key,kind,new T.BoxGeometry(X-x,Y-y,Z-z).translate((x+X)/2,(y+Y)/2,(z+Z)/2));
}

// P27/28. The parking stairwell's exterior shares an interior survey layer.
const parking1=new Map([
 [774,'wall'],[776,'frame'],[778,'opening'],[779,'pavement'],
 [780,'wall'],[781,'wall'],[782,'frame'],[783,'frame'],[785,'pavement'],
 [786,'frame'],[787,'frame'],[788,'opening'],[790,'opening'],
 [795,'frame'],[796,'pavement'],[797,'pavement']
]);
function classify(key,i,title,role){
 if(parking1.has(i))return parking1.get(i);
 if(i===1819||i===1821)return;
 if(i>=4981&&i<=4994)return i===4983?'opening':i===4985?'roof':i>=4987?'frame':'wall';
 // Keep just one pair of double doors in the H4 field porch.
 if(i===2830||i>=2852&&i<=2855||i===2860)return;
 if(i>=2862&&i<=2875)return [2863,2866,2870,2873].includes(i)?'opening':'frame';
 if(i>=2227&&i<=2240)return [2230,2231,2237,2238].includes(i)?'opening':'frame';
 if(/덩굴|맞물림 포장|주차 차량|매입등|손수레|유도띠|유도 타일/.test(title))return;
 // Omit the opposite side of each street and the detached shop facades.
 if(i>=4702&&i<=4715||i>=4726&&i<=4774||i>=4880&&i<=4919||i>=4957&&i<=4969||i>=5086&&i<=5094||
  [4816,5150,5151,5152,5156,5158,5159,5160,5161,5162,5178,5180,5192].includes(i))return;
 if([1448,1644,2151,2280,4404,4366,4370,5050,5052,5053,5055].includes(i)||i>=2282&&i<=2287)return;
 if(i===639)return 'wall';
 if(i===4576)return 'pavement';
 if(key==='H6'&&(i>=3270&&i<=3284||i>=3347&&i<=3353||i>=3384&&i<=3390||[3306,3308,3342,3343,3344].includes(i)))return;
 if(/낱장 포장|맞물림 보도블록|표식|점형|그물|감김끈|중앙정류장|현장 로드뷰 공공도로|격자 [1-4]|나무 지주|가로수|인물상/.test(title))return;
 if(/vegetation|distant_scenery|uncertainty|tree_|plaza_fixture/.test(role))return;
 if(/나뭇|소나무|솔잎|낙엽|교목|관목|나무줄기|나무 가지|가로수|생울타리|수관|줄기|수피|식물|새순|수목함|전정목|가지 끝|tree|leaves|trunk|pine|foliage|흩어진|골망|방구망 사각 망/i.test(title))return;
 if(/태양광|태양 전지|설비|실외기|통제줄|송수구|볼라드|가로등|가로변|전주|현수막|교명|로고|글자|글씨|게시|광장 시계|안내|조명|화살표|숫자|의자|탁자|벤치|손잡이|줄눈|반사판|정차|주차선|페인트|주차면|미끄럼|인쇄|점자|유도블록|촉지도|자전거 거치대|표지|표찰|작은 나사|분리수거|그늘|그림자|장식|자리선|카메라/.test(title))return;
 if(i===4365)return 'court';
 if([4363,4368,4369,4371,4372,4373,4399,4405,4407,4408,4409,4410].includes(i))return 'line';
 if(/잔디$|인조잔디|녹지|식재 구역|수림 사면|풀밭|흙마당|식재지/.test(title))return 'grass';
 if(/창틀|문틀|난간|창살|기둥|가로틀|세로틀|손스침|프레임|금속살|방구망|울타리|펜스/.test(title))return 'frame';
 if(/유리|창문|창짝|통창|창 띠|문짝|창$|띠창|출입문|셔터|개구부|glass/i.test(title))return 'opening';
 if(/지붕|옥상|상단 마감|상부 마감|두겁|차양|처마|천장/.test(title)||role==='roof_outline')return 'roof';
 if(/지면|사면|절단면|경계석|아스팔트|옹벽|석축/.test(title))return 'grade';
 if(/walk_step|walk_surface|grounds/.test(role)||/포장|광장 둘레|디딤|계단|경사로|바닥|마당|인도|보행|보도|데크/.test(title))return 'pavement';
 return 'wall';
}
// From the H6 front corner, a runs along the field and b towards the gate.
const corner=new T.Matrix4().makeRotationY(Math.PI-Math.atan2(19.96,87.95));
corner.setPosition(-71.51,0,-95.07);
const toLocal=corner.clone().invert();
function fit(i,title,p,d){
 // V20: the shelter is behind the camera in 1512. Its rear posts
 // meet the ground around Z=-190, against the base of the slope.
 if(d.reviewId==='h7CourtyardPergolaV23'){
  if(!/받침벽|블록담|자연석|경사진 담/.test(title))p.x=-136.2+(p.x+144.5)*.73;
  p.z-=6.24;
 }
 if(i===4507||i===4518)p.z+=Math.min(0,p.z+175)*.84;
 if(i>=5072&&i<=5080&&p.z< -180&&p.z> -198&&p.x> -155&&p.x< -120){
  const t=T.MathUtils.clamp(Math.min((p.x+155)/6,(-120-p.x)/7,(p.z+198)/7,(-180-p.z)/4),0,1);
  p.y=Math.min(p.y,p.y+(21.41-p.y)*t);
 }
 // R24 and P22. Stop the planter before the guard booth, and place
 // the H3 east doors on the upper tread.
 if((i===1456||i===1460)&&p.x>84)p.x=84+(p.x-84)*.62;
 if(i>=2206&&i<=2212)p.y+=.24;
 // P03/05 place the west door under the bridge, one step above the lane.
 if(i>=2234&&i<=2240){p.x-=.16;p.y+=.39;p.z-=4.13;}
 if(i>=2227&&i<=2233){p.z-=.65;p.y+=.16;}
 // P57. Centre the two H4 door pairs on their canopy and stone landing.
 if(i>=2862&&i<=2875){p.x-=.22;p.z+=3.215;}

 // V24 + P89, ten posts under the 4.69 × 9.69 m canopy. Translate
 // individual members without changing their section or the roof perimeter.
 if(title.includes('쉼터 열린 기둥열')||i===1647){
  const j=Math.round((p.z+29.8)/2.3625);
  if(i!==1647)p.x+=p.x < -10.54 ? .342 : -.323;
  if(Math.abs(p.z-(-29.8+j*2.3625))<.06)p.z+=.328-j*.1945;
 }
 // V18 + P06/07/11/12. The studio entrance stops short of the canopy ends.
 if(/피디랩 스튜디오 저층 입면 · (검은|반사와)/.test(title)){
  const dx=.980933,dz=.194349,u=(p.x+34.23)*dx+(p.z+98.76)*dz;
  const delta=8.15+(u-7.64)*5.5/7.12-u;
  p.x+=dx*delta;p.z+=dz*delta;
 }
 // Retain the v42 courtyard corner against the column line.
 if(i===1691&&Math.hypot(p.x-99.16,p.z+82.25)<.02){p.x=98.28;p.z=-84.8;}
}
function collect(o,key,i,role,skip=false){
 // The walking scene hides its static H8 portal in favour of animated doors.
 const portal=o.userData._sourceIndex;
 if(o.isMesh&&portal>=4284&&portal<=4290){
  if(portal!==4285&&portal!==4289)add('H8',portal===4287||portal===4290?'opening':'frame',
   o.geometry.clone().applyMatrix4(o.matrixWorld));
  return;
 }
 if(!o.visible)return;
 const d=o.userData;
 key=d.campus_id||key;i=d._sourceIndex??i;role=d.component_role||role;
 const canopy=d.survey_level==='insideLibParking'&&/차양|연결부|붙임|선큰/.test(d.부위||'');
 skip=!(d.dmuExteriorPatch||d._keepExterior||d.exterior_review)&&(skip||d.campus_plan_floor||d.campus_plan_root||
  d.campus_plan_photo||d.room_study||/drawing_floor/.test(role)||role==='survey_interior'&&!canopy);
 if(o.isMesh&&(!skip||parking1.has(i))){
  const title=(d.부위||d._sourceName||o.name).replaceAll('_',' ');
  const kind=classify(key,i,title,role||'');
  if(kind){
   let g=o.geometry;
   // Below the field, the solid site sections cross H8's street lobby.
   if([3925,3935,5061,5080].includes(i))g=trimVolumes(o,[[-110,-93,-.745,2.45,-48.5,-35.6]]).geometry||g;
   if([1892,1898,1899].includes(i))g=trimVolumes(o,[[-38,-23.2,12.6,12.8,-92,-89]]).geometry||g;
   // Clear the recessed rear doorway in the applied H3 cladding.
   if(i===2241)g=trimVolumes(o,[[-7.53,-5.52,12.68,15.08,-90.15,-89.58]]).geometry||g;
   if(key==='H6'){
    const local={geometry:g,matrixWorld:toLocal.clone().multiply(o.matrixWorld)};
    g=trimVolumes(local,[[-1,9.27,12.5,18.285,-1.4,8.04]]).geometry||g;
   }
   g=g.clone().applyMatrix4(o.matrixWorld);
   const pos=g.attributes.position,p=new T.Vector3();
   for(let j=0;j<pos.count;j++){
    p.fromBufferAttribute(pos,j);fit(i,title,p,d);
    pos.setXYZ(j,p.x,p.y,p.z);
   }
   add(d.exteriorBuilding||key||'LAND',kind,g);
  }
 }
 for(const child of o.children)collect(child,key,i,role,skip);
}
collect(scene);
block('H7','grade',-147.3,-126.72,-191.18,-180.1,20.54,21.41);
block('H7','pavement',-146.96,-127,-187.06,-182,21.39,21.49);
// The four ground-floor bays beyond the entrance repeat the spacing of
// the surviving south windows (V20 1488–1596). Follow the angled facade.
for(const z of [-170.43,-174.93,-179.43,-183.93]){
 const x=-147.97+(z+184.1)/36;
 const pane=(kind,d,w,h,u,v)=>add('H7',kind,new T.BoxGeometry(d,h,w)
  .translate(0,v,u).rotateY(Math.atan(1/36)).translate(x,0,z));
 pane('opening',.04,3.18,1.4,0,23.02);
 for(const h of [22.32,23,23.72])pane('frame',.09,3.23,.052,0,h);
 for(const u of [-1.59,-.80,.80,1.59])pane('frame',.08,.054,1.43,u,23.02);
 for(let j=-10;j<=10;j++)pane('frame',.068,.022,1.4,.15*j,23.02);
}
// P03, P05 and P13. Match the landings to the exterior wall planes.
block('H3','pavement',-42.39,-41.33,-82.98,-80.62,12.55,12.92);
block('H3','wall',-41.5,-41.33,-83.19,-82.8,12.9,16.08);
block('H3','wall',-41.5,-41.33,-80.8,-80.41,12.9,16.08);
block('H3','opening',-7.5,-5.55,-89.86,-89.79,15.04,15.54);
block('H3','pavement',-7.54,-5.51,-90.07,-89.12,12.45,12.69);
// P08. Return the brick piers from both ends of the glazing to the porch.
for(const [x,z] of [[-43.56,-95.1],[-39.07,-94.05]]){
 add('H5','wall',new T.BoxGeometry(.36,3.15,.67).rotateY(-.222).translate(x-.07,14.295,z+.25));
}
// P64, P68: solid concrete support below the turning landing and along
// the inner face of the first flight. Follow the original plan angle.
const flight=Math.atan2(1.69,7.26);
function support(length,width,height,x,z){
 add('H8','wall',new T.BoxGeometry(length,height,width).rotateY(-flight)
  .translate(x,height/2-.76,z));
}
support(1.3,1.72,3.67,-102.56,-28.9);
support(6.22,.2,3.82,-100.05,-31.19);

// P29. Continue the stone parapet over the parking retaining wall (5032)
// between the fire standpipes and the long planter. Cap height estimated.
block('SITE','wall',67.52,67.78,-46.68,-37.37,12.76,13.93);
block('SITE','grade',67.49,67.81,-46.68,-37.37,13.93,14.03);

// V24 17.35–18.65 s. The library window sill and the deck bound a
// service grate with a raised end curb. Its underside is not visible.
block('SITE','frame',-5.97,-.49,-30,-19.96,12.74,12.94);
block('SITE','wall',-5.96,-5.26,-28.54,-19.96,12.94,14.72);
block('SITE','frame',-5.99,-5.23,-28.57,-19.93,14.72,14.79);
block('SITE','grade',-5.26,-.49,-20.21,-19.96,12.94,13.75);
for(const x of [-5.14,-2.93,-.72])
 block('SITE','frame',x-.035,x+.035,-20.13,-20.06,13.75,13.94);
block('SITE','frame',-5.26,-.49,-20.14,-20.05,13.94,14.01);

{
 // P22-25, P90-91. Follow both existing landings of the courtyard stair.
 const slope=(key,kind,x,X,z,Z,top,bottom)=>{
  const g=new T.BoxGeometry(X-x,1,Z-z).translate((x+X)/2,0,(z+Z)/2);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,(p.getY(i)>0?top:bottom)(p.getX(i),p.getZ(i)));
  add(key,kind,g);
 };
 const rim=x=>13-2.23*(x-64.38)/6.15;
 for(const z of [-78.705,-70.035]){
  slope('H2','wall',64.38,70.53,z-.145,z+.145,x=>rim(x)-.06,()=>10.02);
  slope('H2','roof',64.38,70.53,z-.165,z+.165,rim,x=>rim(x)-.06);
 }
 block('H2','wall',64.38,64.61,-69.89,-67.60,11.35,12.94);
 block('H2','roof',64.36,64.63,-69.89,-67.60,12.94,13);
 // Support the narrow side path and return its parapet towards the bridge.
 block('H3','grade',62.575,64.38,-79,-70.18,11.35,12.53);
 const path=(x,z)=>12.54+.13*(z+79);
 slope('H3','grade',62.575,64.38,-85.35,-79,(x,z)=>path(x,z)-.01,()=>10.95);
 for(const [a,b] of [[-79,-78.85],[-84.58,-79]]){
  const top=(x,z)=>path(x,Math.min(-79,z))+.46;
  slope('H2','wall',64.38,64.61,a,b,(x,z)=>top(x,z)-.06,()=>10.95);
  slope('H2','roof',64.36,64.63,a,b,top,(x,z)=>top(x,z)-.06);
 }
 // Two rises to the east doorway of H3.
 block('H3','pavement',62.55,63.30,-79.32,-76.88,12.45,12.82);
 block('H3','pavement',63.30,63.61,-79.32,-76.88,12.45,12.68);
 block('H3','frame',62.55,62.64,-79.10,-77.10,15.19,15.29);
 // End gate between H3 wall and H2 corner under the bridge.
 block('H3','grade',64.375,65.06,-86.70,-86.10,11,11.75);
 for(const y of [11.78,12.85,15.17])block('H3','frame',62.57,65.05,-86.44,-86.36,y,y+.075);
 for(let j=0;j<=16;j++){
  const x=62.57+2.48*j/16,h=j%8===0?.04:.014;
  block('H3','frame',x-h,x+h,-86.43,-86.37,11.75,15.25);
 }
 // R24. Back the shortened planter lip up to its rounded end beside the booth.
 slope('SITE','grade',84,87.968,-49.36,-46.70,x=>9.23+.21*(87.968-x),()=>7.74);
 add('SITE','grade',new T.CylinderGeometry(1,1,1.39,24).scale(.84,1,1.33).translate(87.968,8.435,-48.03));
}

// P45 looking out, E161113 and E161130 looking up from the court.
// Align the link to the top tread of 4610. The stair soffit and roof
// are existing levels. The radius and upper bridge depth are estimates.
{
 const stair=new T.Matrix4().makeRotationY(-Math.atan2(.896,3.673));
 stair.setPosition(-162.118,0,-132.205);
 const put=(kind,g)=>add('H7',kind,g.applyMatrix4(stair));
 const box=(kind,x,X,z,Z,y,Y)=>put(kind,new T.BoxGeometry(X-x,Y-y,Z-z)
  .translate((x+X)/2,(y+Y)/2,(z+Z)/2));
 const cx=-.08,cz=-.26,r=1.69,n=20;
 const drum=(kind,a,y,Y)=>put(kind,new T.CylinderGeometry(a,a,Y-y,n)
  .translate(cx,(y+Y)/2,cz));
 // Recessed, flat support to the west of the landing. Leave the
 // full passage below 18.82 clear and keep the original rear shell.
 box('wall',-2.57,-.06,-1.28,.08,12.79,18.91);
 drum('wall',r+.105,18.81,19.49);
 drum('opening',r,19.49,36.47);
 for(let j=0;j<n;j++){
  const a=j*2*Math.PI/n;
  put('frame',new T.BoxGeometry(.052,16.99,.076).rotateY(a)
   .translate(cx+r*Math.sin(a),27.98,cz+r*Math.cos(a)));
 }
 for(let i=0;i<5;i++){
  const y=19.49+i*3.396;
  for(const dy of [0,1.16,1.75])drum('frame',r+.025,y+dy,y+dy+.061);
 }
 drum('frame',r+.025,36.44,36.55);
 drum('wall',r+.035,36.55,37.84);
 drum('roof',r+.105,37.84,37.96);
 // Narrow return beside the round shaft, then the projecting glazed
 // bridge to H6. The top tread below retains the P45 recessed ceiling.
 box('wall',1.24,2.04,-1.65,.69,18.85,37.85);
 box('frame',1.43,1.52,.69,.76,18.86,37.84);
 box('roof',1.49,4.42,-1.28,1.84,24.46,24.86);
 box('wall',1.59,1.95,.65,1.79,24.86,32.46);
 box('opening',1.95,4.4,-1.24,1.735,24.86,32.46);
 for(const y of [25.44,27.23,28.61,29.23,31.03])
  box('frame',1.94,4.4,1.72,1.785,y,y+.077);
 for(const x of [1.95,4.19])box('frame',x,x+.068,1.73,1.81,24.86,32.46);
 box('roof',1.49,4.42,-1.28,1.84,32.46,32.64);
}

// V34, frames 0–288. Scale comes from the original 2.18 m doors.
// The glass runs diagonally behind a freestanding pier, with three pairs
// of leaves between two fixed bays on either side.
function porch(kind,a,A,b,B,y,Y){
 add('H6',kind,new T.BoxGeometry(A-a,Y-y,B-b).translate((a+A)/2,(y+Y)/2,(b+B)/2).applyMatrix4(corner));
}
porch('grade',-1,15,-5,.3,12.12,12.36);
porch('pavement',0,9.27,0,8.04,12.35,12.74);
porch('wall',0,1.70,0,1.54,12.74,18.285);
porch('wall',9.267,9.68,0,.20,12.74,18.285);
porch('wall',0,1.33,7.989,8.45,12.74,18.285);
porch('wall',-.01,.16,8.03,11.78,12.69,20.21);
porch('wall',-.01,.16,0,8.04,18.285,20.21);
porch('roof',0,9.28,0,8.04,18.285,18.41);
const face=corner.clone().multiply(new T.Matrix4().makeTranslation(9.267,12.74,.128))
 .multiply(new T.Matrix4().makeRotationY(Math.atan2(-7.861,-7.964)));
const bay=Math.hypot(7.861,7.964)/7;
function panel(kind,x,X,y,Y,t){
 add('H6',kind,new T.BoxGeometry(X-x,Y-y,t).translate((x+X)/2,(y+Y)/2,0).applyMatrix4(face));
}
panel('opening',0,7*bay,0,5.545,.04);
for(let j=0;j<=7;j++)panel('frame',j*bay-.034,j*bay+.034,0,5.545,.14);
for(let j=2.5;j<5;j++)panel('wall',j*bay-.028,j*bay+.028,0,2.18,.11);
for(const y of [.03,2.18,2.76,3.98,4.44,5.51])panel('frame',0,7*bay,y-.03,y+.03,.12);
panel('wall',2*bay,5*bay,2.15,2.23,.14);

// V24 9.6–13.2 s: approach from the plaza, then step onto the 13.17 m deck.
block('SITE','pavement',-14.94,-5.96,-30.46,-19.96,12.84,13.17);
block('SITE','pavement',-18.44,-14.94,-20.96,-19.96,12.84,13.17);
block('SITE','pavement',-18.44,-14.94,-21.28,-20.96,12.92,13.05);
block('SITE','pavement',-8.66,-6.13,-30.87,-30.46,12.92,13.05);
// P02/03/05. Align each gallery with the next floor at the 4.05 m pitch.
for(const y of [16.08,20.13,24.18]){
 block('H4','wall',-46.62,-41.33,-83.2,-80.4,y,y+1.17);
 for(const z of [-83.14,-80.46]){
  block('H4','opening',-46.62,-41.33,z-.025,z+.025,y+1.17,y+4.05);
  for(const x of [-46.55,-45.74,-44.92,-44.46,-44,-43.54,-43.08,-42.26,-41.44])
   block('H4','frame',x-.035,x+.035,z-.068,z+.068,y+1.17,y+4.05);
  block('H4','frame',-46.62,-41.33,z-.06,z+.06,y+3.93,y+4.05);
 }
}
block('H4','roof',-46.63,-41.32,-83.23,-80.37,28.23,28.42);
// V20 1452–1512. Only the front of the shutter bay is visible.
// Carry the sloping lintel back as far as the adjacent north wall.
block('H7','pavement',-149.5,-146.41,-190,-186.32,21.35,21.81);
block('H7','opening',-147.27,-147.15,-189.56,-186.71,21.81,25.31);
for(const z of [-189.91,-186.71])
 block('H7','frame',-149.5,-146.95,z,z+.35,21.81,z<-189?26.44:27.36);
block('H7','frame',-147.32,-147.03,-189.56,-186.71,25.31,25.72);
const transom=new T.BoxGeometry(.08,1,2.85).translate(-147.32,0,-188.135);
const tp=transom.attributes.position;
for(let i=0;i<tp.count;i++)
 tp.setY(i,tp.getY(i)<0?25.72:26.9+.288*(tp.getZ(i)+188.14));
add('H7','opening',transom);
add('H7','roof',new T.BoxGeometry(2.64,.24,3.71).rotateX(-.28).translate(-148.2,26.9,-188.14));
// Close the narrow gaps between the sloping front lawns and the pavement,
// below the existing ground mesh and inside the Gyeongin-ro site boundary.
const verge=new T.Shape([[14.5,-17.9],[29,-21.35],[41,-21],[62,-8.5],[99,11],[92,21],[14.5,1]]
 .map(([x,z])=>new T.Vector2(x,z)));
add('LAND','grade',new T.ShapeGeometry(verge).rotateX(-Math.PI/2).translate(0,-.12,0));
// R37 roof edges, distinct from the footprint and the two raised roofs.
block('H3','roof',-41.49,60.46,-89.98,-67.45,30.20,30.29);

await buildInteriors(parts,add);
for(const [key,batches] of parts){
 const group=new T.Group();group.name=key;result.add(group);
 if(key.startsWith('DMU_FLOOR_'))group.userData.dmuFloor=key.slice(10);
 for(const [kind,geos] of batches){
  const g=mergeGeometries(geos);
  g.translate(0,-fieldY,0);g.computeBoundingBox();
  if(!g.boundingBox.min.toArray().every(Number.isFinite))throw Error('Invalid geometry '+key);
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:colors[kind],side:T.DoubleSide,roughness:1,
   transparent:kind==='pane',opacity:kind==='pane'?.33:1,depthWrite:kind!=='pane'}));
  m.name=key+'_'+kind;
  group.add(m);
 }
 const b=new T.Box3().setFromObject(group);
 if(!key.startsWith('Door_'))console.log(key,group.children.reduce((n,m)=>n+m.geometry.index.count/3,0),[...b.min,...b.max].map(x=>x.toFixed(2)).join(' '));
}
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.();}};
const bytes=await new GLTFExporter().parseAsync(result,{binary:true});
if(process.argv[3])fs.writeFileSync(process.argv[3],Buffer.from(bytes));
// Preserve the small separation between lobby panels, their lettering and the walls.
fs.writeFileSync(new URL('../dist/structure.glb',import.meta.url),optimizedGLB(bytes,.0006));
