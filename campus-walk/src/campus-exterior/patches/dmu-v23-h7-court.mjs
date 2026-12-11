import {clippedPineFit,fitSeparatePads} from '../tree-foliage-fit.mjs';
// Hall 7 main courtyard. Runs AFTER dmu-v18-h7; does not modify older files.
// The registered Hall 7 front datum is (X,north,h); Three world is (X,h,-north).
// Fit notes: #42–44 and local 161252 21–28/52–64; November stills are private.
// All surfaces below are geometry; no photos, texture files or interior detail.
const canopyMask=["..############......................................","..#############.....................................","...........###......................................","...........###......................................","..........###..........######.......########..##....","..........##...........######.......########..##....",".........###..............................##..##....",".........###........############..........##..##....","........###..............##...........##..##..##....","........###............#####..........##..##..####..",".......###...........#########........##......##....",".......###...........##......##....#.########.##....","......####...........##.....###....##########.##....","......###.............########................##....","......###...............###...........#.......##....","......###................##..........##.............",".....###...........##############....##.............",".....###...........##############....###########....",".....###.............................###########...."];
const floorGlyph={"소":[".......###.......",".......###.......",".......###.......",".......###.......","......#####......","......######.....","....####.####....","..#####...#####..",".#####.....#####.","..###.......####.",".......###.......",".......###.......",".......###.......",".......###.......",".################",".################"],"방":["...........###..",".#.....#...###..","###...###..###..","###...###..###..","#########..###..","#########..#####","###...###..#####","###...###..###..","#########..###..","#########..###..","...........###..","...........##...","....#######.....","...##########...","..###.....####..","..###......###..","..###.....####..","...##########...","....#######....."],"차":["............###...","....###.....###...","....###.....###...",".##########.###...",".##########.###...","....###.....###...","....###.....###...","....###.....###...","....####....#####.","....####....#####.","...#####....###...","...######...###...","..###..###..###...",".###...####.###...",".###....##..###...","............###...","............###...","............###...","............###..."],"전":[".............##.",".............###",".##########..###",".##########..###",".....###.....###","....####..######","....####..######","...######....###","..####.###...###",".####..####..###",".###.....##..###",".............###","....##.......###","....###......##.","....###.........","....###.........","....############","....############","................"],"용":[".....########....","...###########...","..####.....####..","..###.......###..","..####.....####..","...###########...","....#########....","....###...###....",".################",".################",".................",".....#######.....","...###########...","...###.....####..","..###.......###..","...###.....####..","...###########...",".....#######....."],"P":[".########..",".#########.",".###..#####",".###....###",".###....###",".###....###",".###..####.",".#########.",".#######...",".###.......",".###.......",".###.......",".###.......",".###......."]};

export function apply(T,root){
 const tag='h7CourtV23';
 if(root.userData[tag])return root.userData[tag];
 const idx=new Map();let hall;
 root.traverse(o=>{if(o.userData.campus_id==='H7')hall=o;const i=o.userData._sourceIndex;if(Number.isInteger(i))idx.set(i,o)});
 const old=hall?.getObjectByName('7호관 · 위쪽 옆현관과 연결 마당');
 const must=[4427,4436,4455,4461,4462,4473,4479,4481,4500,4501,4515,4530,4531];
 if(!old||must.some(i=>!idx.has(i))||!/청회색/.test(idx.get(4427).userData._sourceName??''))
  return {applied:false,reason:'previous courtyard and door frame required'};
 root.updateMatrixWorld(true);
 const group=new T.Group();group.name='7호관 · 주현관과 마당의 돌포장/흙마당 테두리';group.userData={dmuExteriorPatch:true,reviewId:tag,component_role:'survey_exterior'};
 group.matrix.copy(hall.matrixWorld).invert();group.matrixAutoUpdate=false;
 const tmp=new T.Vector3(), phi=.99/Math.hypot(.99,35.63), co=35.63/Math.hypot(.99,35.63);
 const B=21.4922, n0=161.42,x0=-147.60, to=(u,d,z)=>[x0-phi*u+co*d,z,-n0-co*u-phi*d];
 const inv=(x,y,Z)=>[-phi*(x-x0)+co*(-Z-n0),co*(x-x0)+phi*(-Z-n0),y];
 const turn=(v,a,b)=>((a[0]-v[0])*(b[1]-v[1])-(b[0]-v[0])*(a[1]-v[1]));
 const area=r=>r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-p[1]*q[0]},0)*.5;
 const positive=r=>area(r)<0?[...r].reverse():r;
 const bounds=r=>r.reduce(([x0,y0,x1,y1],[x,y])=>[Math.min(x0,x),Math.min(y0,y),Math.max(x1,x),Math.max(y1,y)],[Infinity,Infinity,-Infinity,-Infinity]);
 const overlap=(p,q)=>p[0]<q[2]+1e-7&&p[2]>q[0]-1e-7&&p[1]<q[3]+1e-7&&p[3]>q[1]-1e-7;
 const cut=(r,f)=>{
  if(!r.length)return [];const ans=[];let a=r.at(-1),u=f(a);
  for(const b of r){const v=f(b);if((v>=0)!==(u>=0)){const t=u/(u-v);ans.push(a.map((x,i)=>x+(b[i]-x)*t));}
   if(v>=0)ans.push(b);a=b;u=v;
  }return ans;
 };
 const clip=(r,fs)=>fs.reduce((a,f)=>a.length>=3?cut(a,f):[],r);
 const edges=r=>{const a=positive(r);return a.map((p,i)=>q=>turn(p,a[(i+1)%a.length],q));};
 function subtract(r,fs){
  let a=r;const keep=[];
  for(const f of fs){if(a.length<3)break;const b=cut(a,p=>-f(p));if(b.length>=3&&Math.abs(area(b))>1e-9)keep.push(b);a=cut(a,f);}
  return keep;
 }
 const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
 const lvls={
  mortar:'#55544d',sand:'#b3a285',sandDry:'#b8a58b',stone:'#a9a9a3',stoneDark:'#999b96',stonePale:'#b0b0a8',
  pavingA:'#67655e',pavingB:'#6a675d',pavingC:'#716f66',pavingD:'#615e57',pavingE:'#756e62',
  fire:'#bc994f',fireWear:'#a28451',paint:'#d6d1c3',paintWear:'#adab9f',soil:'#746951',rootrim:'#858984',
  capblue:'#7a8e9b',captrim:'#657c88',cream:'#ecebe1',light:'#e4dfca',
  casing:'#aaa58c',casingBright:'#b9b18e',doorDark:'#39433e',glass:'#627067',glassShadow:'#505a50',glassSoft:'#778781',
  concrete:'#aaa79d',greyJoint:'#8a8980',brick:'#98746a',brickJoint:'#b3a096',brickWarm:'#a47c6c',brickDark:'#956c5e',
  tree:'#415534',treeMid:'#506340',treeDark:'#364f30',treeLight:'#5c6a43',trunk:'#4c3f30',
  rock1:'#a49e8d',rock2:'#918a73',grasses:'#53674a',
 };
 let buckets=new Map();
 function part(name,k,walk=false){const id=name+'|'+k;if(!buckets.has(id))buckets.set(id,{name,k,walk,data:[]});return buckets.get(id).data;}
 function triangle(a,b,c,out){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  if((uy*vz-uz*vy)**2+(uz*vx-ux*vz)**2+(ux*vy-uy*vx)**2<2e-13)return;
  out.push(...a,...b,...c);
 }
 function flat(out,r,z){
  if(r.length<3)return;
  r=positive(r);const v=r.map(p=>to(p[0],p[1],typeof z==='function'?z(p):p[2]+z));
  for(let j=1;j<v.length-1;j++)triangle(v[0],v[j],v[j+1],out);
 }
 function face(out,r) {for(let i=1;i<r.length-1;i++)triangle(r[0],r[i],r[i+1],out);}
 function skin(name,k,u0,u1,z0,z1,d){
  const dst=part(name,k);
  face(dst,[to(u0,d,z0),to(u1,d,z0),to(u1,d,z1),to(u0,d,z1)]);
 }
 function cube(name,k,u0,u1,d0,d1,z0,z1){
  const p=(u,d,z)=>to(u,d,z), rb=rect(u0,d0,u1,d1), q=rb.map(([u,d])=>p(u,d,z0)),r=rb.map(([u,d])=>p(u,d,z1)),a=part(name,k);
  face(a,[...q].reverse());face(a,r);for(let i=0;i<4;i++){const j=(i+1)%4;face(a,[q[i],q[j],r[j],r[i]]);}
 }
 function tube(name,k,a,b,r,N=9){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p).normalize(),u=d.clone().cross(new T.Vector3(Math.abs(d.y)>.9?1:0,Math.abs(d.y)>.9?0:1,0)).normalize(),v=d.clone().cross(u);
  const out=part(name,k),P=(p,i)=>{const t=i/N*2*Math.PI;return p.clone().addScaledVector(u,r*Math.cos(t)).addScaledVector(v,r*Math.sin(t)).toArray();};
  for(let i=0;i<N;i++)face(out,[P(p,i),P(p,i+1),P(q,i+1),P(q,i)]);
 }
 const bare=[],oldFloor=[];
 for(const a of old.children){
  if(!a.isMesh||!a.visible||!(/상단 홈과|현관과 흙마당 사이|담장쪽 벤치 앞 옆 포장|하나로 이어지는 평평한 흙마당/.test(a.name)))continue;
  oldFloor.push(a);
  const p=a.geometry.attributes.position, ii=a.geometry.index, delta=/하나로 이어지는/.test(a.name)?.010:0;
  for(let j=0;j<(ii?.count??p.count);j+=3){
   const t=positive([0,1,2].map(k=>{tmp.fromBufferAttribute(p,ii?ii.getX(j+k):j+k).applyMatrix4(a.matrixWorld);return inv(tmp.x,tmp.y+delta,tmp.z)}));
   if(Math.abs(area(t))>1e-7)bare.push(t);
  }
 }
 if(oldFloor.length!==4||bare.length<16)return {applied:false,reason:'previous four courtyard surfaces missing'};
 function plane(tri){
   const [a,b,c]=tri,q=turn(a,b,c);
   return ([u,d])=>{const wa=turn([u,d],b,c)/q,wb=turn(a,[u,d],c)/q;return wa*a[2]+wb*b[2]+(1-wa-wb)*c[2];};
 }
 // The saddle finish has two straight, non-orthogonal observed stone edges.
 // The old boundary met the deepest pavers too late (u varies with d).
 const cornerU=2.93,cornerD=4.36,near=p=>(p[0]-(cornerU+.421*(p[1]-cornerD)))/1.085;
 const front=p=>(p[1]-(cornerD-.055*(p[0]-cornerU)))/1.002;
 const side=p=>{
  const [x,,z]=to(p[0],p[1],0),n=-z;return (-135.75+.116*(n-159.2))-1.03-x;
 };
 // A seated, square rim around the trunk seen at 52.0 s and in #43.
 const [treeU,treeD]=inv(-137.35,0,-164.25);
 const rootPad=rect(treeU-.71,treeD-.73,treeU+.71,treeD+.73);
 const rootInside=rect(treeU-.578,treeD-.598,treeU+.578,treeD+.598);
 const outerRoot=edges(rootPad),innerRoot=edges(rootInside),safeRootBounds=bounds(rootPad);
 // At the east end of the ramp-to-brick transition the source shows
 // a small leaf-covered rock bed, not a thin paved triangle extending
 // over bare sloped ground. Keep the walking mouth entirely unobstructed.
 const turnBankPlan=[[-140.76,155.444],[-136.22,155.444],[-136.01,156.647],[-136.16,157.33],[-137.57,157.295],[-139.80,156.76],[-140.58,156.212]];
 const turnBank=positive(turnBankPlan.map(([x,n])=>inv(x,0,-n).slice(0,2))), turnMasks=edges(turnBank), turnBounds=bounds(turnBank);
 const pads=[],sand=[];
 for(const t of bare){
  const p0=cut(t,p=>-near(p)),p1=clip(t,[near,p=>-front(p)]),p2=clip(t,[near,front,p=>-side(p)]);
  for(const a of [p0,p1,p2])if(Math.abs(area(a))>1e-7)pads.push({r:a,z:plane(t)});
  const pal=clip(t,[near,front,side]);if(Math.abs(area(pal))>1e-7)sand.push({r:pal,z:plane(t)});
 }
 // First, one continuous tagged walking mesh on the exact existing height,
 // with stable torch-compatible grow cuts only at the confirmed root opening.
 const hard=[];
 for(const p of pads){
  const pb=bounds(p.r);
  let rr=overlap(pb,safeRootBounds)?subtract(p.r,outerRoot):[p.r];
  if(overlap(pb,turnBounds)){
   rr=rr.flatMap(a=>subtract(a,turnMasks));
   const bedding=clip(p.r,turnMasks);
   flat(part('홈 경사로 오른편 낮은 흙 모서리의 받침','soil'),bedding,p.z);
   flat(part('홈 경사로 오른편 사진에 보이는 낮은 흙 모서리','soil'),bedding,a=>p.z(a)+.043);
   const edgeW=.115;
   for(let i=2;i<turnBank.length;i++){
    const a=turnBank[i-1],b=turnBank[i],fn=q=>turn(a,b,q);
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const curb=clip(bedding,[q=>edgeW*L-fn(q)]);
    flat(part('앞마당 모서리의 낮은 자연석 턱','rock2'),curb,q=>p.z(q)+.083);
   }
  }
  for(const a of rr)if(Math.abs(area(a))>1e-7){
   flat(part('정면 마당과 현관 앞의 연속 보행면','mortar',true),a,p.z);
   hard.push({r:a,bb:bounds(a),f:edges(a),z:p.z});
  }
  const trim=clip(p.r,outerRoot);
  if(Math.abs(area(trim))>1e-7){
   const inside=clip(trim,innerRoot);
   flat(part('느티나무 뿌리칸의 흙 받침','soil'),trim,p.z);
   flat(part('기존 느티나무 뿌리칸의 흙','soil'),inside,q=>p.z(q)+.023);
   for(const rim of subtract(trim,innerRoot))flat(part('느티나무 뿌리칸의 네모 돌띠','rootrim'),rim,q=>p.z(q)+.055);
  }
 }
 const mouthContour=[[-144.61,155.444],[-141.475,155.444],[-141.475,155.513],[-144.61,155.513]].map(([x,n])=>inv(x,0,-n).slice(0,2));
 const mouth=edges(mouthContour), mouthBB=bounds(mouthContour);
 for(const p of pads)flat(part('홈 바닥 끝의 짧고 평평한 돌이음','stone'),clip(p.r,mouth),q=>p.z(q)+.030);
 const stoneSep=.105;
 for(const p of sand){
  flat(part('주 현관과 이어진 넓은 흙마당','sand',true),p.r,q=>p.z(q)-.010);
  const edgeA=clip(p.r,[q=>stoneSep-near(q)]);
  const edgeB=clip(p.r,[q=>near(q)-stoneSep,q=>stoneSep-front(q)]);
  // Each band is continuous (an actual low curb); joints are recessed rather
  // than drawn over another plane where the compact web export flickered.
  for(const [r,k,s] of [[edgeA,'near','가로'],[edgeB,'front','건물옆']]){
   if(Math.abs(area(r))<1e-7)continue;
   const h=q=>p.z(q)+.020;
   flat(part('모래밭 가장자리의 낮은 경계석 '+s,'stoneDark'),r,h);
   const coord=k==='near'?q=>q[1]:q=>q[0], nn=r.map(coord),A=Math.floor(Math.min(...nn)/.62),E=Math.ceil(Math.max(...nn)/.62);
   for(let t=A;t<E;t++){
    const a=t*.62+.018, b=(t+1)*.62-.018,Q=clip(r,[q=>coord(q)-a,q=>b-coord(q)]);
    flat(part('모래밭 가장자리의 낮은 경계석 '+s,t%4===2?'stonePale':'stone'),Q,q=>h(q)+.024);
   }
  }
 }
 // Photographed paint, not projected imagery. Photo 44 reveals the lane
 // footprint; the reverse 161252 confirms the sign/ring and safe boundary.
 const paints=[];
 function mask(r,col){
  if(Math.abs(area(r))>1e-7)paints.push({b:bounds(r),p:edges(r),col});
 }
 function stripe(u,d,w=.47,l=.94,tilt=.38){
  const s=Math.sin(tilt),c=Math.cos(tilt);
  return [[-w/2,-l/2],[w/2,-l/2],[w/2,l/2],[-w/2,l/2]].map(([x,y])=>[u+x*c-y*s,d+x*s+y*c]);
 }
 const left=[[-3.55,4.36],[-3.38,5.36],[-3.20,6.42],[-3.05,7.44],[-2.90,8.52],[-2.73,9.49],[-2.4,10.53],[-1.95,11.35]];
 const right=[[1.65,4.20],[1.96,4.91],[2.06,5.85],[2.39,6.85],[2.74,7.87],[3.16,8.92],[3.56,9.94],[4.12,10.92]];
 for(let i=0;i<left.length;i++){mask(stripe(...left[i],.46,.87,.41),'fire');mask(stripe(...right[i],.5,.91,.39),'fire');}
 for(const [u,d] of [[-2.67,4.48],[-1.64,4.39],[-.62,4.27],[.41,4.16]])mask(stripe(u,d,.42,.81,.40),'fire');
 function circle(u,d,a,b,col){
  const pt=(i,r)=>[u+r*Math.cos(i*Math.PI/18),d+r*Math.sin(i*Math.PI/18)];
  for(let i=0;i<36;i++)mask([pt(i,a),pt(i+1,a),pt(i+1,b),pt(i,b)],col);
 }
 circle(-.56,6.09,.89,.807,'fire');
 mask([[-1.18,6.47],[-1.14,6.53],[.05,5.77],[.01,5.70]],'paint');
 function bitmap(txt,u,d,w,l){
  const m=floorGlyph[txt], h=m.length,s=m[0].length;
  for(let j=0;j<h;j++){const R=m[j];
   for(let i=0;i<s;i++){
    if(R[i]!=='#')continue;let k=i+1;while(k<s&&R[k]==='#')k++;
    mask(rect(u+i*w/s,d+j*l/h,u+k*w/s,d+(j+1)*l/h),'paint');
    i=k-1;
   }
  }
 }
 bitmap('P',-.835,5.735,.51,.64);
 for(const [ch,u,d,w,h] of [['소',-1.15,7.85,.83,.88],['방',-.11,7.78,.86,1.07],['차',.94,7.72,.87,1.07],['전',-.85,9.18,.92,1.00],['용',.61,9.13,1.02,1.02]])bitmap(ch,u,d,w,h);
 // Physically model the shallow dogbone joints. No third texture file and
 // no texture alpha to flatten: individual tile top is clipped to real floor.
 const keys=['pavingA','pavingB','pavingC','pavingD','pavingE'];
 const byD=new Map(),pmD=new Map(),NR=.28;
 function register(map,E,bb){for(let j=Math.floor(bb[1]/NR);j<=Math.floor(bb[3]/NR);j++){
   if(!map.has(j))map.set(j,[]);map.get(j).push(E);}}
 for(const p of hard)register(byD,p,p.bb);
 for(const p of paints)register(pmD,p,p.b);
 const salt=(x,y)=>Math.abs(((x*48271)^(y*196613)^(x*y*3011))%53);
 const DU=.237,DD=.135,steps=[0,.21,.34,.66,.79,1.0],jog=[0,0,.024,.024,0,0];
 const frame=bounds(hard.flatMap(p=>p.r));
 let pavers=0,markParts=0;
 for(let row=Math.floor(frame[1]/DD);row<=Math.ceil(frame[3]/DD);row++){
  const D=DD*row, pad=(row%2)*DU*.5;
  const k0=Math.floor((D-.012)/NR),k1=Math.floor((D+DD+.012)/NR);
  const targets=[...new Set([...(byD.get(k0)??[]),...(byD.get(k1)??[])])];
  const stencils=[...new Set([...(pmD.get(k0)??[]),...(pmD.get(k1)??[])])];
  if(!targets.length)continue;
  for(let col=Math.floor((frame[0]-pad)/DU);col<=Math.ceil((frame[2]-pad)/DU);col++){
   const U=DU*col+pad, tint=salt(col,row),k=keys[tint<19?0:tint<35?1:tint<43?2:tint<49?3:4];
   const xMin=U+.010,xMax=U+DU-.010,yMin=D+.010,yMax=D+DD-.010;
   const all=[xMin,yMin,xMax+.024,yMax],Ts=targets.filter(p=>overlap(all,p.bb));
   if(!Ts.length)continue;const Ss=stencils.filter(p=>overlap(all,p.b));let drawn=false;
   for(let q=1;q<steps.length;q++){
    const y0=yMin+(yMax-yMin)*steps[q-1],y1=yMin+(yMax-yMin)*steps[q],j0=jog[q-1],j1=jog[q];
    const cell=[[xMin+j0,y0],[xMax+j0,y0],[xMax+j1,y1],[xMin+j1,y1]];
    for(const f of Ts){
     const sect=clip(cell,f.f);if(Math.abs(area(sect))<1e-7)continue;drawn=true;
     const top=p=>f.z(p)+.022,bb=bounds(sect);
     let segments=overlap(bb,mouthBB)?subtract(sect,mouth):[sect];
     for(const mark of Ss){
      if(!overlap(bb,mark.b))continue;const next=[];
      for(const r of segments){
       const painted=clip(r,mark.p);
       if(Math.abs(area(painted))<1e-7){next.push(r);continue;}
       flat(part('실제로 남은 소방차 전용 표식',tint%9===0?(mark.col==='fire'?'fireWear':'paintWear'):mark.col),painted,top);
       markParts++;
       next.push(...subtract(r,mark.p));
      }
      segments=next;if(!segments.length)break;
     }
     for(const a of segments)flat(part('회갈색 맞물림 보도블록',k),a,top);
    }
   }
   if(drawn)pavers++;
  }
 }
 // Restore the opaque, white architectural name lost when the last model's
 // public pack averaged the photo texture to a single RGB color.
 const edgeZ=B+2.38,capZ=B+3.16;
 // Seams divide the actual continuous blue fascia, not the doorway.
 skin('현관 차양의 얇은 판금 하단','captrim',-2.473,2.473,edgeZ+.022,edgeZ+.083,1.898);
 skin('현관 차양의 편평한 청회색 판','capblue',-2.470,2.470,edgeZ+.089,capZ-.029,1.903);
 for(const x of [-1.92,1.95])skin('현관 차양의 판금 이음','captrim',x-.012,x+.012,edgeZ+.095,capZ-.040,1.930);
 for(let j=0;j<canopyMask.length;j++){
  const a=canopyMask[j];
  for(let i=0;i<a.length;i++){
   if(a[i]!=='#')continue;let k=i+1;while(a[k]==='#')k++;
   const y=B+3.03-j*.026;
   cube('차양에 붙은 흰색 7호관 표기','cream',(i-26)*.026,(k-26)*.026,1.916,1.952,y-.026,y);i=k-1;
  }
 }
 // Keep the same closed aperture and its four distinct panes; build only
 // the exterior face, two handles, glass reflections and seating rails.
 const aperture=[[-1.577,-.925],[-.800,-.080],[.079,.788],[.925,1.576]];
 for(let i=0;i<aperture.length;i++){
  const [a,b]=aperture[i],m=i===1||i===2;
  skin('실제 네 칸 주현관의 잿빛 유리','glass',a,b,B+.233,B+2.286,.373);
  skin('실제 네 칸 주현관의 위 유리 반사','glassSoft',a+.014,b-.014,B+1.96,B+2.245,.396);
  skin('실제 네 칸 주현관의 낮은 유리 반사','glassShadow',a+.013,b-.013,B+.252,B+.78,.398);
  cube('금속 문짝 테두리와 아래 판','casing',a-.019,b+.019,.373,.438,B+.132,B+.228);
  cube('금속 문짝 테두리와 위 판','casing',a-.024,b+.021,.372,.428,B+2.278,B+2.344);
  if(m)cube('두 문 중앙의 금속 가로 프레임','casingBright',a+.009,b-.009,.390,.452,B+1.038,B+1.087);
 }
 for(const u of [-1.627,-.865,0,.855,1.628])cube('주현관 네 면의 세로 문틀','casing',u-.033,u+.033,.362,.442,B+.130,B+2.357);
 for(const u of [-.049,.050])tube('현관 문짝의 세로 손잡이','casingBright',to(u,.451,B+.58),to(u,.451,B+1.71),.013);
 // The granite landing itself and tactile belts remain in the original
 // authored location. A narrow front seam defines the actual stone edge.
 cube('돌참 앞 배수 이음과 닫힌 가장자리','stoneDark',-2.105,2.105,1.292,1.328,B+.077,B+.115);
 for(const u of [-1.40,-.69,.01,.71,1.43]){
  const x=u+.014;
  cube('회녹색 현관 돌참 실제 줄눈','stoneDark',u,x,.708,1.256,B+.127,B+.151);
 }
 // Grounded left planter. Its observed crown is independent of the right
 // original silhouette and is not moved into the door opening.
 const leftU=-3.83,leftD=.59, leftBase=B+.094;
 function lump(name,k,cx,cd,cy,rx,rd,rh,seed){ 
  const L=24,M=8, out=part(name,k), p=(j,i)=>{
   const v=j/M, a=i*2*Math.PI/L;
   const h=Math.cos(Math.PI*v),r=Math.pow(Math.max(.008,Math.sin(Math.PI*v)),.77)*
     (1+.075*Math.sin(5*a+seed+6*v)+.035*Math.cos(9*a-seed+17*v));
   return to(cx+rx*r*Math.cos(a)+.038*seed*(1-h),cd+rd*r*Math.sin(a),cy+rh*h+.022*Math.sin(4*a)*r);
  };
  for(let j=0;j<M;j++)for(let i=0;i<L;i++)face(out,[p(j,i),p(j+1,i),p(j+1,i+1),p(j,i+1)]);
 }
 for(const [x,n,r,w,h,i] of [
  [-140.49,155.88,.315,.23,.19,2],[-139.97,156.11,.22,.22,.22,3],[-139.4,156.39,.34,.24,.25,4],
  [-138.72,156.62,.28,.27,.23,1],[-137.85,156.83,.34,.30,.24,5],[-136.72,156.62,.31,.30,.26,6],
 ]){
  const uv=inv(x,0,-n);let height;
  for(const a of pads)if(edges(a.r).every(fn=>fn(uv)>=-1e-4)){height=a.z(uv);break;}
  if(Number.isFinite(height))lump('경사로 끝 흙화단 모서리의 자연석',i%3?'rock2':'rock1',uv[0],uv[1],height+.105,r,w,h,i);
 }
 const z=leftBase;
 tube('왼쪽 전정목의 드러난 줄기','trunk',to(leftU,leftD,z),to(leftU+.09,leftD-.045,z+3.91),.093,11);
 const lobes=[
  [-.12,.07,.92,1.16,.69,.33,1], [.40,-.07,1.04,.65,.53,.35,2],
  [-.29,.03,1.58,1.13,.62,.42,2], [.38,.02,1.72,.79,.66,.40,3],
  [-.24,-.016,2.42,1.21,.64,.45,4], [.39,-.10,2.50,.72,.60,.41,2],
  [-.16,.00,3.26,1.13,.63,.52,3], [-.26,-.05,4.05,.87,.56,.54,4],
 ];
 for(const [u,d,h,a,b,c,seed] of lobes){
  if(h<3.5)tube('왼쪽 전정목의 굵은 가지','trunk',to(leftU,leftD,z+h-.49),to(leftU+u,leftD+d,z+h-.12),.038,7);
  lump('사진에서 판독한 왼쪽 전정목 층',seed%4===1?'treeDark':seed%4===2?'tree':seed%4===3?'treeMid':'treeLight',leftU+u,leftD+d,z+h,a*clippedPineFit.across,b*.86*clippedPineFit.across,c*clippedPineFit.height,seed);
 }
 cube('문 왼쪽 화단의 바닥','soil',-7.9,-2.22,.33,1.22,B-.06,B+.066);
 cube('문 왼쪽 화단의 앞 경계석','stone',-7.90,-2.20,1.20,1.31,B-.051,B+.126);
 cube('문 옆 화단의 닫힌 모서리','stone',-2.29,-2.18,.31,1.31,B-.051,B+.126);
 for(let i=0;i<9;i++){
  const u=-7.65+i*.567;
  lump('실제 왼쪽 식재대의 낮은 관목',i%4?'grasses':'tree',u,.81,B+.244,.34,.34,.26+(i%3)*.038,2+i%4);
 }
 for(const [u,d,w,h,col] of [[-3.2,1.11,.30,.22,'rock1'],[-2.92,1.07,.33,.23,'rock2'],[-4.76,1.08,.30,.205,'rock2'],[-5.12,1.12,.27,.26,'rock1']])
  lump('왼쪽 화단 사진에 보이는 돌 묶음',col,u,d,B+.105,w,.17,h,4);
 // Grey stone panels and red-brick mortar of the two observed lower rows.
 // Existing shell, windows, sign 7 and doorway trim retain their anchors.
 const lo=21.4922, span=3.77;
 for(const u of [-6.48,-5.96,-4.48,-3.74,-2.27,2.20,2.96,4.46,5.95,6.77,8.23,8.95,10.46,11.94,12.72])
  for(const [za,zb] of [[.11,.72],[2.34,3.57],[3.98,4.50]])skin('현관 아래와 층 사이 회색 석재 이음','greyJoint',u-.009,u+.009,lo+za,lo+zb,.207);
 for(const ctr of [-6.75,-2.25,2.25,6.75,11.25,15.75]){
  const l=ctr-.492,r=ctr+.492;
  for(let i=0;i<71;i++){
   const j=.956+.089*i;
   if([1.17,2.10,4.94,5.87].some(x=>j>x-.025&&j<x+.151)||j>7.00)continue;
   skin('두 층 입면의 붉은 벽돌 줄눈','brickJoint',l,r,lo+j,lo+j+.014,.223);
   for(let n=0;n<5;n++){
    const u=l + (n+.32+.48*(i%2))*.222;
    if(u+.155>r||n===0&&i%6===0)continue;
    if((n+2*i)%5===0)skin('실제 벽돌 단차의 다른 붉은 면',(n+i)%2?'brickWarm':'brickDark',u,u+.174,lo+j+.016,lo+j+.077,.226);
    skin('두 층 입면의 붉은 벽돌 줄눈','brickJoint',u-.007,u+.007,lo+j+.014,lo+j+.087,.223);
   }
  }
 }
 // Clone the two high-quality original photo-shaped crown meshes as regular
 // geometry rather than feeding them through the web-wide rounded/leaf-card
 // selection. Only these two known front silhouettes; source nodes left
 // intact and hidden for this review copy. The trunk is never duplicated.
 const preserved=[];
 for(const i of [4479,4481]){
  const a=idx.get(i);
  a.traverse(o=>{
   if(!o.isMesh)return;
   const on=new T.Mesh(i===4479?fitSeparatePads(T,o.geometry,14):o.geometry.clone(),new T.MeshStandardMaterial({color:i===4479?'#526843':'#485839',roughness:.91,side:T.DoubleSide}));
   on.matrix.copy(o.matrixWorld);on.matrixAutoUpdate=false;
   on.name='7호관 · 원래 전정목의 분리된 잎층 '+i;
   on.userData={...group.userData,sourceSilhouette:i,부위:on.name};
   group.add(on);preserved.push(on);
  });
 }
 if(!preserved.length||pavers<1600||markParts<330)return {applied:false,reason:'facade or courtyard triangulation incomplete'};
 let tiledTriangles=0, allTriangles=0;
 for(const b of buckets.values()){
  const a=b.data;
  if(!a.length)continue;if(!a.every(Number.isFinite))return {applied:false,reason:'invalid vertices'};
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:lvls[b.k]??'#777',roughness:.92,side:T.DoubleSide}));
  m.name='7호관 · '+b.name;m.userData={...group.userData,부위:m.name};
  if(b.walk)m.userData.component_role='walk_surface';
  group.add(m);allTriangles+=a.length/9;if(b.name==='회갈색 맞물림 보도블록')tiledTriangles+=a.length/9;
 }
 const hidden=[];
 for(const o of old.children)if(oldFloor.includes(o)||/경계에 맞닿아 놓인|마당 포장에 남은 기하 무늬|홈 경사로와 앞마당 사이의 눈에 보이는 머리띠/.test(o.name)){o.visible=false;hidden.push(o.name);}
 for(const i of [4479,4481,4500,4501])idx.get(i).visible=false;
 idx.get(4461).traverse(o=>{
  if(!o.isMesh)return;
  o.material=o.material.clone();o.material.color.set('#5b7044');
 });
 hall.add(group); root.updateMatrixWorld(true);
 return root.userData[tag]={applied:true,corner:{u:cornerU,d:cornerD,bearing:.421},originalApproachUnchanged:true,
  pavers,markParts,tiledTriangles,allTriangles,copiedNativeCrown:preserved.length,
  hiddenSource:{temporaryBags:[4500,4501],renderOnlyOriginalCrown:[4479,4481]},hiddenOldCourtyardParts:hidden.length,
  proof:['survey-42','survey-43','survey-44','20261204_161252 21-29,52-64s','농구장에서7호관가는길 52-62.5s'],
  dimensions:'relative to Hall 7 surveyed-image anchors, not field measurement'};
}

