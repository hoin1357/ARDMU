// Public-only geometry derived from Hall 3's two registered source photos; no reference media.
// Font contours: Noto Sans KR/CJK, © Adobe, SIL OFL 1.1 (same source as plan signs).
import knownGlyph from './plan_geometry_sign_glyphs.js';
const extra={"통":[236,[[[135,54,151,52,164,49,176,45,185,40,191,34,195,26,196,18,195,9,191,2,185,-5,176,-10,164,-14,151,-17,135,-19,117,-19,99,-19,83,-17,70,-14,59,-10,50,-5,43,2,39,9,38,18,39,26,43,34,50,40,59,45,70,49,83,52,99,54,117,55],[104,38,92,37,82,36,74,33,68,30,63,27,60,22,59,18,60,13,63,9,68,5,74,2,82,0,92,-2,104,-3,117,-3,130,-3,142,-2,152,0,160,2,167,5,171,9,174,13,175,18,174,22,171,27,167,30,160,33,152,36,142,37,130,38,117,39]],[[196,205,196,188,61,188,61,167,190,167,190,151,61,151,61,128,197,128,197,112,128,112,128,89,222,89,222,72,13,72,13,89,106,89,106,112,40,112,40,205]]]],"행":[236,[[[81,154,90,152,99,149,106,144,112,139,116,132,119,124,120,115,119,107,116,99,112,92,106,87,99,82,90,79,81,77,70,76,60,77,51,79,42,82,35,87,29,92,25,99,22,107,21,115,22,124,25,132,29,139,35,144,42,149,51,152,60,154,70,155],[64,139,58,138,53,136,49,133,45,129,42,125,41,121,40,115,41,110,42,106,45,102,49,98,53,95,58,93,64,92,70,92,77,92,83,93,88,95,92,98,96,102,98,106,100,110,101,115,100,121,98,125,96,129,92,133,88,136,83,138,77,139,70,139]],[[149,61,164,58,178,55,189,51,197,45,204,38,208,30,209,21,208,12,204,4,197,-3,189,-9,178,-13,164,-17,149,-19,132,-19,115,-19,99,-17,86,-13,75,-9,66,-3,60,4,56,12,55,21,56,30,60,38,66,45,75,51,86,55,99,58,115,61,132,61],[119,44,108,43,98,41,90,39,84,35,79,31,76,26,76,21,76,15,79,11,84,7,90,3,98,0,108,-1,119,-3,132,-3,144,-3,156,-1,165,0,173,3,179,7,184,11,187,15,188,21,187,26,184,31,179,35,173,39,165,41,156,43,144,44,132,45]],[[158,207,158,149,188,149,188,212,208,212,208,65,188,65,188,131,158,131,158,73,138,73,138,207]],[[81,210,81,184,129,184,129,167,12,167,12,184,60,184,60,210]]]]};
const level='3h-1f',matId='h3-west-folded-entry-mat',raId='h3-central-direction-marks';
const M={x:47.576,y:4.820,w:.509,d:1.264,deg:-4.249};
const originalMat=i=>i?.kind==='table'&&i.name==='서측 정문 대형 현관 매트'&&Math.abs(i.x-48.76)<.012&&Math.abs(i.y-4)<.012;
const stairOf=d=>d?.stairs?.find(s=>s.label==='중앙 계단 UP'&&s.dir==='N'&&s.risers===10&&Math.abs(s.x-46.6)<.025&&Math.abs(s.y-14.3)<.025);
export const hall3PhotoCReviewItems=[
 [matId,level,'광장 현관 · 서쪽에 말려 있는 검은 매트',[M.x,M.y,.035],[48.55,7.27,248],'동쪽의 넓은 매트는 그대로. 서쪽에는 같은 모양의 큰 매트 대신 접힌 듯 긴 검은 매트 하나가 보임. 위치와 말림은 원본 문틀에 맞춘 추정.'],
 [raId,level,'중앙계단 · 첫 단 화살표와 우측통행 표시',[48.18,15.79,.917],[48.35,13.06,90],'첫 디딤판 오른쪽 진행 방향, 여섯째 단의 ↓우측통행↑ 표지만 복원. 계단·난간·점형블록과 보행 판정은 불변.']
];
export function isHall3WestPhotoMat(d,i){return d?.id===level&&originalMat(i);}
export function buildHall3PhotoC(T,d){
 if(d?.id!==level)return null;
 const mat=d.furniture?.some(originalMat),st=stairOf(d);if(!mat&&!st)return null;
 const root=new T.Group();root.name='photo-reviewed/hall3-vestibule-and-stair-labels';Object.assign(root.userData,{estimate:true,campus_plan_floor:level});
 const base=(id,record)=>{const g=new T.Group();g.name='estimate/'+id;g.userData={estimate:true,reviewId:id,campus_plan_floor:level,label:record[2]};root.add(g);return g;};
 function geo(g,name,p,ix,col,rough=1,two=false){
   const a=new T.BufferGeometry();a.setAttribute('position',new T.Float32BufferAttribute(p,3));a.setIndex(ix);a.computeVertexNormals();a.computeBoundingBox();
   const m=new T.MeshStandardMaterial({color:col,roughness:rough,metalness:0,side:two?T.DoubleSide:T.FrontSide});
   m.name='Hall3-photo-C/'+name;const o=new T.Mesh(a,m);o.name=g.userData.reviewId+'/'+name;Object.assign(o.userData,g.userData);o.receiveShadow=true;g.add(o);return o;
 }
 if(mat){
  const g=base(matId,hall3PhotoCReviewItems[0]),rot=M.deg*Math.PI/180,c=Math.cos(rot),s=Math.sin(rot);
  const world=(t,v,h)=>[M.x+(t-.5)*M.w*c-(v-.5)*M.d*s,h,-(M.y+(t-.5)*M.w*s+(v-.5)*M.d*c)];
  // Both longitudinal edges curl; the west edge (left t~0 in the plan) is higher.
  // Keep the opening visibly hollow at either end; it is a bent sheet, not a solid pad.
  const prof=[[.005,.013],[0,.028],[.029,.055],[.074,.073],[.135,.070],[.22,.051],[.37,.031],[.55,.023],[.75,.024],[.89,.032],[.959,.040],[.995,.036],[1,.024],[.981,.014]];
  const along=[0,.04,.16,.39,.63,.85,.97,1];
  const upper=[],lower=[],edg=[],ix=[],bx=[],ei=[];
  for(const v of along)for(let j=0;j<prof.length;j++){
   const [t,z]=prof[j],gain=.77+.23*(.6+.4*Math.cos(v*Math.PI*2))+.04*v;
   const round=(.5-Math.abs(t-.5))<.04?Math.min(.012,v,1-v):0;
   const vv=v<.5?v-round*.28:v+round*.28;
   upper.push(...world(t,vv,.0095+(z-.0095)*gain));lower.push(...world(t,vv,.004+(z-.0095)*gain));
  }
  const n=prof.length;for(let j=0;j<along.length-1;j++)for(let i=0;i<n-1;i++){
   const a=j*n+i,b=a+1,e=a+n,c=e+1;ix.push(a,b,e,b,c,e);bx.push(a,e,b,b,e,c);}
  geo(g,'charcoal-folded-fibre-face',upper,ix,0x333431,.98,true);geo(g,'dark-rubber-underside',lower,bx,0x222320,.94,true);
  function edge(a,b){const o=edg.length/3;edg.push(...upper.slice(a*3,a*3+3),...upper.slice(b*3,b*3+3),...lower.slice(a*3,a*3+3),...lower.slice(b*3,b*3+3));ei.push(o,o+1,o+2,o+1,o+3,o+2);}
  for(let i=0;i<n-1;i++){edge(i,i+1);edge(n*(along.length-1)+i,n*(along.length-1)+i+1);}
  for(let j=0;j<along.length-1;j++){edge(j*n,(j+1)*n);edge((j+1)*n-1,(j+2)*n-1);}
  // The lip under the front curled edge is itself visible, a distinct flat backing.
  let k=edg.length/3;for(const [t,v,z] of [[.006,.994,.008],[.98,.994,.008],[.006,.004,.008],[.98,.004,.008]])edg.push(...world(t,v,z));ei.push(k,k+1,k+2,k+1,k+3,k+2);
  geo(g,'thin-selvedge-and-resting-flap',edg,ei,0x252623,.96,true);
 }
 if(st){
  const g=base(raId,hall3PhotoCReviewItems[1]);
  const r=.165,first=st.y+.24,going=st.going,cx=st.x+st.w/2,zbase=r+.0045;
  // South-facing riser of step 6 and horizontal top of step 1. The charcoal facing
  // already begins 3 mm in front of the tread frame in plan_geometry_vertical.
  const faceV=first+going*5-.0045,plZ=r*5+.085,ss=cx+.012;
  const p=[],ix=[],ip=[],ii=[];function fill(arr,ind,path,mapper){const a=path.map(q=>new T.Vector2(...q)),off=arr.length/3;for(const [x,y]of path)arr.push(...mapper(x,y));for(const q of T.ShapeUtils.triangulateShape(a,[]))ind.push(...q.map(i=>i+off));}
  const rr=(w,h,rd)=>{let pts=[];for(const [x,y,off] of [[w/2-rd,h/2-rd,0],[-w/2+rd,h/2-rd,90],[-w/2+rd,-h/2+rd,180],[w/2-rd,-h/2+rd,270]])for(let i=0;i<=4;i++){const a=(off+i*90/4)*Math.PI/180;pts.push([x+rd*Math.cos(a),y+rd*Math.sin(a)]);}return pts;};
  const front=(x,h,depth=0)=>[ss+x,plZ+h,-(faceV-depth)],u=cx+.855,v=first+.143;
  const top=(x,y,up=0)=>[u+x,zbase+up,-(v+y)];
  fill(p,ix,rr(.285,.071,.008),(x,h)=>front(x,h));
  fill(p,ix,Array.from({length:44},(_,i)=>[.076*Math.cos(i*2*Math.PI/44),.076*Math.sin(i*2*Math.PI/44)]),(x,y)=>top(x,y));
  const arrow=[[-.108,-.42],[.108,-.42],[.108,.10],[.340,-.125],[.495,.025],[0,.53],[-.495,.025],[-.34,-.125],[-.108,.10]];
  fill(ip,ii,arrow.map(([x,y])=>[x*.098,y*.098]),(x,y)=>top(x,y,.0008));
  for(const hand of [-1,1])fill(ip,ii,arrow.map(([x,y])=>[x*.038+hand*.116,y*.042*hand]),(x,h)=>front(x,h,.0008));
  const chars=Array.from('우측통행',c=>knownGlyph[c]||extra[c]);let cursor=-chars.reduce((sum,[w])=>sum+w,0)/2;
  let lo=1e3,hi=-1e3;for(const [,part] of chars)for(const rings of part)for(const a of rings)for(let i=1;i<a.length;i+=2){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i]);}
  const sc=Math.min(.190/(cursor*-2),.042/(hi-lo));
  for(const [advance,parts] of chars){for(const grid of parts){const rings=grid.map(r=>{const pts=[];for(let j=0;j<r.length;j+=2)pts.push(new T.Vector2(r[j],r[j+1]));return pts;});
    const off=ip.length/3;for(const q of rings)for(const pt of q)ip.push(...front((cursor+pt.x)*sc,(pt.y-(lo+hi)/2)*sc,.0008));
    for(const q of T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)))ii.push(...q.map(i=>i+off));}cursor+=advance;}
  geo(g,'navy-step-sign-and-first-tread-roundel',p,ix,0x344c83,.88,true);
  geo(g,'white-arrows-and-keep-right-lettering',ip,ii,0xeceee7,.88,true);
 }
 return root;
}
