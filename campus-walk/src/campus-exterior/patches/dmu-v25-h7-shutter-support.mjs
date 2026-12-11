// Hall 7, visible underneath the upper side passage only. 161227 00–02 s
// shows one joined concrete facade; the older boxes and the v18 curtain
// appeared as separate unconnected faces when viewed sideways.
import {b} from './dmu-v23-h7-rear.mjs';
const id='h7ShutterSupportV31', floor=16.39, rearTop=22.01;
export function apply(T,scene){
 if(scene.userData[id])return scene.userData[id];
 if(!scene.userData.h7SideLaneV30?.applied)
  return {applied:false,reason:'missing v30 upper passage'};
 const hall=scene.getObjectByName('H7_·_7호관');
 const terrace=hall?.getObjectByName('7호관 · 위쪽 옆현관과 연결 마당');
 const rear=hall?.getObjectByName('7호관 · 6호관 쪽 뒷면과 낮은 셔터');
 const hanging=terrace?.getObjectByName('7호관 · 높은 옆길의 연결 테라스 아랫벽');
 const fascia=rear?.getObjectByName('낮은 세 칸 · 흰 콘크리트 윗턱');
 if(!hanging?.visible||!fascia?.visible||!rear?.getObjectByName('회색 롤링 셔터 · 바탕')?.visible||
    !rear?.getObjectByName('초록 차양 · 이어진 곡면')?.visible)return {applied:false,reason:'unexpected shutter assembly'};
 const redundant=new Map();
 hall.traverse(o=>{
  const k=o.userData._sourceIndex??o.parent?.userData?._sourceIndex;
  if(o.isMesh&&o.visible&&[4541,4549,4556].includes(k))redundant.set(k,o);
 });
 if(redundant.size!==3)return {applied:false,reason:'legacy pieces missing; cannot distinguish from closed doors'};
 scene.updateMatrixWorld(true);
 const group=new T.Group();group.name='7호관 · 셔터 윗벽부터 샛길까지 이어진 콘크리트 받침';
 group.userData={reviewId:id,dmuExteriorPatch:true,component_role:'survey_exterior'};
 group.matrix.copy(hall.matrixWorld).invert();group.matrixAutoUpdate=false;
 const W=b.shutter.world,L=b.shutter.L, top=u=>20.895+(u/L)*.035;
 const base='#9c9b92',topShade='#96958c',side='#919189',edge='#afaca1',stone='#8b8b80';
 const data=new Map();
 function quad(name,col,a,b,c,d){
  const key=name+'#'+col;let k=data.get(key);
  if(!k)data.set(key,k={name,col,xyz:[]});
  for(const p of [a,b,c,a,c,d])k.xyz.push(...p);
 }
 const nose=.023, A=W(0,nose,top(0)),B=W(L,nose,top(L));
 const C=[-155.981,rearTop,-145.701],D=[-146.071,rearTop,-145.701];
 // In the 02 s angle the shutter's right jamb meets the foot of the stone
 // cheek. Join the end just behind its coping, outside the grooved ramp.
 const E=[-145.01,20.138,-141.015];
 const span=(u,h,d=nose)=>W(u,d,h);
 const under=19.693;
 // One uninterrupted face behind the green awnings to the top coping.
 quad('셔터 위에서 연속으로 올라가는 콘크리트 면',base,span(0,under),span(L,under),B,A);
 quad('셔터 윗턱 내부 접합',side,span(L,under),span(0,under),span(0,under,-.235),span(L,under,-.235));
 // Side returns extend down behind the existing red access wall and ramp
 // seat instead of leaving the front and the old upper wall floating.
 const toe=p=>[p[0],floor,p[2]];
 quad('셔터 왼쪽 외벽의 닫힌 콘크리트 반환',side,toe(B),toe(C),C,B);
 quad('경사로 돌옹벽 뒤의 안쪽 콘크리트 반환',stone,toe(D),toe(A),A,D);
 quad('경사로 옹벽과 셔터 오른쪽 벽의 짧은 물림',stone,toe(A),toe(E),E,A);
 const AP=[A[0]-.14,A[1]-.008,A[2]-.035],EP=[E[0]-.14,E[1],E[2]-.035];
 quad('경사로 옹벽 짧은 물림의 위쪽 면',edge,A,E,EP,AP);
 // The deck is backed by the same structure; cap below the pedestrian face,
 // not another free roof or an extension of the walking mesh.
 quad('윗 포장 아래의 닫힌 받침',topShade,A,B,C,D);
 quad('후면 돌턱 아래의 닫힌 받침',side,toe(C),toe(D),D,C);
 const skirt=terrace.getObjectByName('7호관 · 높은 옆길의 연결 테라스 아랫벽');
 // Remove exactly the two rectangular triangles across the shutter span;
 // extend the other three runs as an anchored skirt, keeping top vertices.
 const v=new T.Vector3(), inv=skirt.matrixWorld.clone().invert(), points=skirt.geometry.attributes.position;
 const tris=[], cutoff=(p)=>Math.abs(p.z+145.69)<.006;
 let cut=0,extended=0;
 for(let i=0;i<points.count;i+=3){
  const a=[i,i+1,i+2].map(j=>v.fromBufferAttribute(points,j).applyMatrix4(skirt.matrixWorld).clone());
  if(a.every(cutoff)){cut++;continue;}
  for(const p of a){if(p.y<21.9985){
    const foot=-p.z<148?20.17+.25*(-p.z-145.68):20.75+.058*(-p.z-148);
    const now=19.12+.13*Math.max(0,-p.z-147.25);
    p.y=21.999-(21.999-p.y)*(21.999-now)/(21.999-foot);extended++;
   }tris.push(...p.applyMatrix4(inv).toArray());}
 }
 if(cut<4||cut>180||extended<6||extended>330)return {applied:false,reason:'upper skirt anchors differ',cut,extended};
 const skirtGeo=new T.BufferGeometry();
 skirtGeo.setAttribute('position',new T.Float32BufferAttribute(tris,3));skirtGeo.computeVertexNormals();skirtGeo.computeBoundingSphere();
 // Thin cap at the bottom section, joined to front edge, not a duplicate roof.
 const CP=(u,d,h)=>W(u,d,top(u)+h);
 quad('콘크리트 윗선의 얇은 두겁 전면',edge,CP(0,.056,-.034),CP(L,.056,-.034),CP(L,.056,.029),CP(0,.056,.029));
 quad('콘크리트 윗선의 얇은 두겁 윗면',edge,CP(0,.056,.029),CP(L,.056,.029),CP(L,-.15,.029),CP(0,-.15,.029));
 for(const u of [1.43,3.1,4.8,6.25]){
  const h=top(u);
  quad('콘크리트 거푸집 가는 세로 이음','#8e8d85',W(u-.009,.024,20.05),W(u+.009,.024,20.05),W(u+.009,.024,h-.055),W(u-.009,.024,h-.055));
 }
 let tri=0;
 for(const {name,col,xyz} of data.values()){
  if(!xyz.every(Number.isFinite))throw Error('unexpected shutter support coordinates');
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:col,side:T.DoubleSide,roughness:.96}));
  m.name='7호관 · '+name;m.userData={...group.userData,부위:m.name};group.add(m);tri+=xyz.length/9;
 }
 redundant.forEach(o=>{o.visible=false;});fascia.visible=false;skirt.geometry=skirtGeo;
 hall.add(group);scene.updateMatrixWorld(true);
 return scene.userData[id]={applied:true,closedLowerShutter:true,greenAwningsPreserved:true,upperPathAndDoorPreserved:true,
   oldSourcePartsReplaced:[4541,4549,4556],hangingFacesReplaced:cut,oldSkirtVerticesAnchored:extended,reconnectedFaces:tri,
   scope:'lower facade only; 161227 00–02 s and upper side photo cross-check; dimensions estimated'};
}
