// H7 rear corner of the forecourt, v23. World is Three.js Y up.
// Campus Y north is written as -Three Z. The reversible estimate is
// anchored to the registered back edge of the yard / end of the house wall.
// No source photographs, interiors, door operations or global trees.
export function apply(T,root){
 const id='h7CourtyardPergolaV23';
 if(root.userData[id])return root.userData[id];
 let hall,house,cap,land=[];
 root.traverse(o=>{
  const d=o.userData||{};
  if(d.campus_id==='H7')hall=o;
  if(d._sourceIndex===4518)house=o;
  if(d._sourceIndex===4507)cap=o;
  if([5072,5074,5075,5076,5077,5078,5079,5080].includes(d._sourceIndex))land.push(o);
 });
 if(!hall||!house||!cap||!land.length||!String(house.userData._sourceName||house.name).includes('경계 블록담'))
  return {applied:false,reason:'H7 far courtyard anchors missing'};
 root.updateMatrixWorld(true);
 const H=new T.Box3().setFromObject(house);
 if(Math.abs(H.min.z+182.4)>.19||Math.abs(H.max.x+126.618)>.19)return {applied:false,reason:'rear end of registered house wall moved'};
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 const A=.035,c=Math.cos(A),s=Math.sin(A),ox=-144.48,on=178.00;
 const P=(u,v,y)=>V(ox+c*u-s*v,y,-on-s*u-c*v);
 const un=(x,n)=>[c*(x-ox)+s*(n-on),-s*(x-ox)+c*(n-on)];
 const L=11.78,J=7.38,B=5.76,K=2.18;
 const floor=(u,v)=>21.536-.010*u+.0155*v;
 const ray=new T.Raycaster();
 function grade(u,v){
  ray.set(P(u,v,27),V(0,-1,0));
  ray.near=.001;ray.far=9;
  const p=ray.intersectObjects(land,true).find(q=>q.point.y<22.65);
  return p?.point.y??Infinity;
 }
 const zones=[[0,J,K,B],[J,L,0,B]];
 let minGap=Infinity,maxGap=-Infinity,checks=0;
 for(const [x0,x1,z0,z1] of zones)for(let i=0;i<=10;i++)for(let j=0;j<=9;j++){
  const u=x0+(x1-x0)*i/10,v=z0+(z1-z0)*j/9,gh=floor(u,v)-grade(u,v);
  if(!Number.isFinite(gh))return {applied:false,reason:'unregistered floor behind H7 corner'};
  minGap=Math.min(minGap,gh);maxGap=Math.max(maxGap,gh);checks++;
 }
 if(minGap<.025||maxGap>.25)return {applied:false,reason:'yard terrain would cover the pergola floor',minGap,maxGap};
 const group=new T.Group();group.name='7호관 마당 끝 · ㄱ자 나무 쉼터와 숲 담';
 group.userData={dmuExteriorPatch:true,_keepExterior:true,reviewId:id,component_role:'survey_exterior',scope:'H7 rear garden only'};
 group.matrix.copy(hall.matrixWorld).invert();group.matrixAutoUpdate=false;
 const bank=new Map(), pal={
  footing:'#716d63', curb:'#adaca2', grout:'#6c655b',
  p0:'#90877a',p1:'#969083',p2:'#9c9488',p3:'#827b72',p4:'#9d968b',
  timber:'#523b30',edge:'#63493a',joist:'#735445',end:'#4e3932',
  zinc:'#b3b7b4',bolt:'#7d8583',cast:'#363531',bench:'#694939',slat:'#6f4d3b',
  bed:'#74644f',earth:'#625140',trunk:'#504639',vine:'#665645',vineLight:'#786856',
  leaf:'#897a4e',leafD:'#6d6d47',mortar:'#77746d',rock0:'#928d83',rock1:'#a3a297',rock2:'#787a75',rock3:'#838783',
  block:'#aba99b', blockDark:'#96968a', seam:'#88877c',wallCap:'#9a988b'
 };
 const rng=(i)=>{let t=Math.imul(i+99,0x045d9f3b);t^=t>>>16;t=Math.imul(t,0x045d9f3b);return ((t^(t>>>16))>>>0)/4294967296};
 const at=(p)=>P(...p);
 function tri(dst,k,a,b,c){
  if(!a||!b||!c)return;
  const n=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a));
  if(n.lengthSq()<1e-13)return;
  let x=bank.get(k);if(!x){x={label:dst,p:[]};bank.set(k,x);}
  x.p.push(...a.toArray(),...b.toArray(),...c.toArray());
 }
 function face(dst,k,ps){
  if(ps.length<3)return;
  for(let i=1;i<ps.length-1;i++)tri(dst,k,ps[0],ps[i],ps[i+1]);
 }
 const poly=(dst,k,ps)=>face(dst,k,ps.map(at));
 function solid(dst,k,r,z0,z1){
  const tall=(f,a,b)=>typeof f==='function'?f(a,b):f;
  const top=r.map(([u,v])=>[u,v,tall(z1,u,v)]), bot=r.map(([u,v])=>[u,v,tall(z0,u,v)]);
  poly(dst,k,top);poly(dst,k,[...bot].reverse());
  for(let i=0;i<r.length;i++){
   const j=(i+1)%r.length;poly(dst,k,[bot[i],bot[j],top[j],top[i]]);
  }
 }
 function box(dst,k,u0,u1,v0,v1,z0,z1){
  if(u1-u0>1e-6&&v1-v0>1e-6)solid(dst,k,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],z0,z1);
 }
 function rod(dst,k,a,b,wa,ha,wb=wa,hb=ha,sides=4,roll=0){
  const p=at(a),q=at(b),n=q.clone().sub(p);
  if(n.lengthSq()<1e-10||Math.min(wa,ha,wb,hb)<=0)return;
  n.normalize();
  const r=new T.Vector3().crossVectors(Math.abs(n.y)>.9?V(0,0,-1):V(0,1,0),n).normalize();
  const t=new T.Vector3().crossVectors(n,r).normalize();
  const rr=r.clone().multiplyScalar(Math.cos(roll)).addScaledVector(t,Math.sin(roll));
  const tt=t.clone().multiplyScalar(Math.cos(roll)).addScaledVector(r,-Math.sin(roll));
  const pts=(p,w,h)=>Array.from({length:sides},(_,j)=>{
   const u=2*Math.PI*(j+(sides===4?.5:0))/sides,m=sides===4?Math.SQRT1_2*1.41421356237:1;
   return p.clone().addScaledVector(rr,Math.cos(u)*w*.5*m).addScaledVector(tt,Math.sin(u)*h*.5*m);
  });
  // A square rod is specified by across-face dimensions, an n-gon by diameter.
  if(sides===4){wa*=Math.SQRT2;ha*=Math.SQRT2;wb*=Math.SQRT2;hb*=Math.SQRT2;}
  const aa=pts(p,wa,ha),bb=pts(q,wb,hb);
  face(dst,k,[...aa].reverse());face(dst,k,bb);
  for(let j=0;j<sides;j++){let i=(j+1)%sides;face(dst,k,[aa[j],aa[i],bb[i],bb[j]]);}
 }
 function bar(dst,k,a,b,width,z0,z1){
  const du=b[0]-a[0],dv=b[1]-a[1],l=Math.hypot(du,dv);
  const dx=-dv/l*width*.5,dy=du/l*width*.5;
  solid(dst,k,[[a[0]-dx,a[1]-dy],[b[0]-dx,b[1]-dy],[b[0]+dx,b[1]+dy],[a[0]+dx,a[1]+dy]],z0,z1);
 }

 // Separate rectangular patches share the rescued L corner instead of
 // triangulating the concavity across the sand. The original terrain
 // remains beneath this small, raised, directly observed plinth.
 const tree=[9.91,4.48],th=.38;
 const groundZones=[[0,J,K,B],[J,tree[0]-th,0,B],[tree[0]+th,L,0,B],
  [tree[0]-th,tree[0]+th,0,tree[1]-th],[tree[0]-th,tree[0]+th,tree[1]+th,B]];
 const ring=[[0,K],[J,K],[J,0],[L,0],[L,B],[0,B]];
 for(const a of groundZones)box('ㄱ자 블록 포장 받침','grout',...a,(x,z)=>floor(x,z)-.24,(x,z)=>floor(x,z)-.015);
 // Interlocking pavers have shallow alternating shoulders, individual tops,
 // and a subtle joint, entirely geometric. Clip all paver polygons to the deck.
 let pavers=0;
 const clip=(r,axis,s,dir)=>{
  if(!r.length)return r;const a=[];let p=r.at(-1),pv=(p[axis]-s)*dir;
  for(const q of r){const qv=(q[axis]-s)*dir;if((pv>0)!==(qv>0)){const t=pv/(pv-qv);a.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}if(qv>=0)a.push(q);p=q;pv=qv;}return a;
 };
 let k=0;const tileX=.219,tileY=.157;
 for(let j=0;j<Math.ceil(B/tileY);j++)for(let i=-1;i<Math.ceil(L/tileX);i++){
  const a=(i+(j%2)*.5)*tileX,b=j*tileY+.0025,X=tileX-.006,Z=tileY-.0055, dd=.019;
  const tile=[[a,b],[a+X-dd,b],[a+X-dd,b+Z*.22],[a+X,b+Z*.37],[a+X,b+Z*.63],[a+X-dd,b+Z*.78],[a+X-dd,b+Z],[a,b+Z]];
  const gray='p'+Math.min(4,Math.floor(rng(k++)*5));
  for(const [u0,u1,v0,v1] of groundZones){
   const rr=clip(clip(clip(clip(tile,0,u0,1),0,u1,-1),1,v0,1),1,v1,-1);
   if(rr.length<3)continue;
   // All boundary lines are straight; use earcut for the concave tile shoulders.
   const z=rr.map(p=>new T.Vector2(...p));
   for(const t of T.ShapeUtils.triangulateShape(z,[]))tri('한장씩 놓인 회갈색 맞물림 포장',gray,
    ...t.map(i=>P(...rr[i],floor(...rr[i])+(rng(k+7)-.5)*.008)));
   pavers++;
  }
 }
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length],du=b[0]-a[0],dv=b[1]-a[1],l=Math.hypot(du,dv);
  const n=Math.ceil(l/.66);
  for(let j=0;j<n;j++){
   const t=(j+.014)/n,w=(j+.986)/n,p=[a[0]+t*du,a[1]+t*dv],q=[a[0]+w*du,a[1]+w*dv];
   bar('마당의 얕은 연회색 화강석 턱','curb',p,q,.126,(u,v)=>floor(u,v)-.216,(u,v)=>floor(u,v)+.012);
  }
 }
 // Raised tree collar surrounded by block; the old trees outside the shelter stay intact.
 const [tx,tv]=tree;
 box('포장 속 나무 뿌리 자리의 흙','earth',tx-th,tx+th,tv-th,tv+th,(u,v)=>floor(u,v)-.14,(u,v)=>floor(u,v)-.045);
 for(const a of [[tx-th,tx+th,tv-th,tv-th+.065],[tx-th,tx+th,tv+th-.065,tv+th],[tx-th,tx-th+.065,tv-th,tv+th],[tx+th-.065,tx+th,tv-th,tv+th]])
  box('정방형 나무 둘레 금속 테두리','zinc',...a,(u,v)=>floor(u,v)-.048,(u,v)=>floor(u,v)+.009);
 const y0=floor(tx,tv)-.065;
 rod('포장 사이 기존 사진에 보이는 곧은 줄기','trunk',[tx,tv,y0],[tx+.11,tv-.07,y0+2.73],.335,.335,.28,.28,11,.2);
 rod('포장 사이 기존 사진에 보이는 곧은 줄기','trunk',[tx+.11,tv-.07,y0+2.73],[tx+.14,tv-.02,y0+3.03],.28,.28,.184,.184,11,.2);

 // The two timber bays visible behind the L and the short arm along the
 // house side. A lattice with clear daylight between slats, not a solid roof.
 const F=21.55,beamLo=F+2.22,beamHi=F+2.43,joistHi=F+2.57;
 const LL=.215,M=3.77,Q=7.25,S=7.64,E=L-.24,bN=B-.25,ma=K+.21;
 const postuv=[[LL,ma],[M,ma],[Q,ma],[LL,bN],[M,bN],[Q,bN],
  [S,.25],[E,.25],[E,2.9],[E,bN]];
 for(const [u,v] of postuv){
  const w=u>7.4?.188:.162,fl=floor(u,v)+.009;
  box('갈색 목재 각기둥','timber',u-w*.5,u+w*.5,v-w*.5,v+w*.5,fl,beamLo+.125);
  box('각기둥 아래의 짧은 아연 연결 슈','zinc',u-w*.5-.011,u+w*.5+.011,v-w*.5-.010,v+w*.5+.010,fl+.022,fl+.166);
  for(const pu of [-.047,.045])for(const hh of [.058,.123])
   rod('금속 발의 고정 볼트','bolt',[u+pu,v-w*.64,fl+hh],[u+pu,v-w*.49,fl+hh],.018,.018,.018,.018,6);
 }
 function beam(a,b,w=.184){bar('연결된 굵은 목재 들보','edge',a,b,w,beamLo,beamHi);}
 beam([-.13,ma],[Q+.20,ma]);beam([-.16,bN],[L+.14,bN]);beam([S-.18,.25],[L+.14,.25]);
 beam([LL,K-.12],[LL,B+.17]);beam([M,K-.13],[M,B+.17],.152);
 beam([Q-.06,K-.14],[Q-.06,B+.15],.170);beam([S,.03],[S,B+.14],.186);beam([E,-.16],[E,B+.18],.193);
 beam([S,2.91],[E+.03,2.91],.142);
 let joists=0;
 // Perpendicular small slats through the long wing and along the shorter run.
 for(let u=-.045;u<=J+.06;u+=.265){box('격자 지붕의 좁은 합판 살','joist',u-.051,u+.051,K-.22,B+.21,beamHi-.011,joistHi);joists++;}
 for(let v=-.18;v<=B+.12;v+=.260){
  if(Math.abs(v-(tv-.07))<.25){
   box('나무 줄기 옆에서 끊기는 지붕살','joist',J-.055,tx-.202,v-.048,v+.048,beamHi-.011,joistHi);
   box('나무 줄기 옆에서 끊기는 지붕살','joist',tx+.302,L+.22,v-.048,v+.048,beamHi-.011,joistHi);
  }else box('짧은 날개의 격자 살','joist',J-.055,L+.22,v-.048,v+.048,beamHi-.011,joistHi);
  joists++;
 }
 for(const [a,b] of [
  [[-.10,K+.75],[J+.08,K+.75]],[[.0,B-.72],[J+.1,B-.72]],
  [[J+.55,-.12],[J+.55,B+.11]],[[L-.55,-.14],[L-.55,B+.15]]
 ])bar('지붕 윗면이 비치는 가는 보조 격자','end',a,b,.058,joistHi-.018,joistHi+.038);

 // Real seating typologies, separately modelled as open slats and their bases.
 function backless(u,v,L=1.78){
  const h=floor(u,v)+.425,half=L*.5;
  for(let i=0;i<5;i++){const vv=v-.149+i*.072;box('등받이 없는 긴 나무 벤치 좌판','slat',u-half,u+half,vv,vv+.062,h-.039,h);}
  for(const du of [-L*.32,L*.32])rod('낮은 벤치를 받치는 회색 두 다리','cement',[u+du,v,floor(u+du,v)],[u+du,v,h-.028],.125,.125,.107,.107,8);
 }
 pal.cement='#999b94';
 for(const u of [1.93,5.35,7.94])for(const v of [3.26,4.68])backless(u,v,u>7.5?1.62:1.93);
 function backed(u,v,sg){
  const h=floor(u,v)+.458,long=1.91,du=.192, yb=h+.315;
  for(let j=0;j<5;j++){const a=u-du+j*.079;box('마주보는 등받이형 좌판','bench',a,a+.070,v-long*.5,v+long*.5,h-.039,h);}
  const back=u-sg*.181;
  for(let j=0;j<5;j++){
   const z=h+.035+j*.063,bt=back-sg*j*.018;
   box('단단한 갈색 등받이 가로 목재','bench',bt-.018,bt+.018,v-long*.5,v+long*.5,z,z+.053);
  }
  for(const dv of [-.835,.835]){
   const vv=v+dv,y=floor(u,vv)+.008;
   rod('검은 다리와 팔걸이','cast',[u+sg*.23,vv,y],[u+sg*.145,vv,h+.092],.039,.045,.041,.045,6);
   rod('검은 다리와 팔걸이','cast',[u-sg*.245,vv,y],[u-sg*.258,vv,yb+.031],.041,.045,.038,.045,6);
   rod('검은 다리와 팔걸이','cast',[u-sg*.234,vv,h+.143],[u+sg*.157,vv,h+.163],.042,.038,.034,.034,7);
   rod('검은 다리와 팔걸이','cast',[u-sg*.19,vv,y+.252],[u+sg*.16,vv,y+.269],.037,.037,.033,.033,7);
  }
 }
 backed(9.08,1.57,1);backed(10.92,1.57,-1);
 const hm=floor(10,1.59)+.466;
 for(let i=0;i<4;i++)box('두 벤치 사이 낮은 목재 판','slat',9.83+i*.083,9.904+i*.083,.91,2.29,hm-.045,hm);
 for(const v of [1.11,2.08])rod('목재 판의 짧은 받침','cement',[9.995,v,floor(9.995,v)],[9.995,v,hm-.033],.121,.121,.105,.105,8);

 // A narrow bed and low natural stone plus pale block wall seen immediately
 // behind the shelter, not a replacement of the school boundary / forest.
 const foil=[[-1.53,6.56],[11.58,6.56],un(H.max.x-.018,182.396)];
 const wSegs=foil.length-1;
 for(let i=0;i<wSegs;i++){
  const a=foil[i],b=foil[i+1],dx=b[0]-a[0],dy=b[1]-a[1],ll=Math.hypot(dx,dy);
  const along=q=>[a[0]+q*dx,a[1]+q*dy];
  const base=t=>21.435+.015*t-.016*i;
  const rock=t=>base(t)+.746*(1-i*.64);
  const top=t=>i===0?23.465-.018*t:23.447-.285*t;
  function vd(t,z,offs=0){const [u,v]=along(t);return [u+offs*dy/ll,v-offs*dx/ll,z];}
  function strip(k,name,d0,d1,lo,hi,out=.0){
   const [A,B]=[vd(d0,lo(d0),out),vd(d1,lo(d1),out)], [C,D]=[vd(d1,hi(d1),out),vd(d0,hi(d0),out)];
   poly(name,k,[A,B,C,D]);
  }
  // Solid wall backed only 28cm; faces follow the visible running profile.
  const A=vd(0,0,.024).slice(0,2),B0=vd(1,0,.024).slice(0,2);
  const C=vd(1,0,-.255).slice(0,2),D=vd(0,0,-.255).slice(0,2);
  const nt=(u,v)=>Math.max(0,Math.min(1,((u-a[0])*dx+(v-a[1])*dy)/(ll*ll)));
  solid('숲 가까운 부분만 이어지는 낮은 받침벽','mortar',[A,B0,C,D],(u,v)=>base(nt(u,v))-.15,(u,v)=>top(nt(u,v)));
  strip('block','위쪽 연회색 블록담',0,1,rock,top,.030);
  for(let q=1;q<7;q++){
   const t=q/7;strip(q%2?'seam':'blockDark','블록 가로 줄눈',.003,.999,
    a=>rock(a)+(top(a)-rock(a))*t-.005,a=>rock(a)+(top(a)-rock(a))*t+.005,.031);
  }
  const tiles=Math.ceil(ll/.48),rows=i?2:3;
  for(let row=0;row<rows;row++)for(let j=0;j<tiles;j++){
   const w=1/tiles,l=j*w+.035*w,r=(j+1)*w-.033*w;
   const a=l+(row%2)*w*.21,b=Math.min(.999,r+(row%2)*w*.18);
   if(b-a<.001)continue;
   const mid=(a+b)*.5,bh=t=>base(t)+(rock(t)-base(t))*row/rows+.013,
     th=t=>base(t)+(rock(t)-base(t))*(row+1)/rows-.008;
   const n=row*tiles+j+i*200,variation=rng(n)*.064,ofs=.048+variation*.3,stone='rock'+Math.floor(rng(n+101)*4);
   const points=[vd(a+.013*(b-a),bh(a)+.051,ofs),vd(mid,bh(mid)+.004,ofs+.005),
    vd(b,bh(b)+.035,ofs),vd(b-.17*(b-a),th(b)-.005,ofs),
    vd(mid,th(mid)-.025+variation*.28,ofs+.008),vd(a,th(a)-.057,ofs)];
   const ct=vd(mid,.5*(th(mid)+bh(mid)),ofs+.021+variation*.37);
   for(let m=0;m<points.length;m++)poly('낮은 자연석 기단 면 돌 맺음',stone,[points[m],points[(m+1)%points.length],ct]);
  }
  bar('경사진 담 상부의 연석','wallCap',a,b,.277,(u,v)=>top(nt(u,v))-.024,(u,v)=>top(nt(u,v))+.030);
 }
 box('쉼터 뒤편의 좁고 낮은 화단 흙','bed',-.78,11.96,5.91,6.38,21.40,21.565);
 const st=22;
 for(let i=0;i<st;i++)box('화단 턱의 짧은 갈색 벽돌','footing',-.78+i*(12.74/st),-.789+(i+1)*(12.74/st),5.90,6.015,21.40,21.544);

 // Bare climbing wood seen in December, kept irregular and sparse so the roof
 // reads as a lattice. Never touch or reskin any existing campus tree.
 const vineBases=[[.70,6.02],[4.27,6.09],[8.82,5.92],[11.89,.71]];
 for(let j=0;j<vineBases.length;j++){
  const [u0,v0]=vineBases[j],n=7,pp=[];
  for(let i=0;i<=n;i++){
   const t=i/n,d=(j===3?-1:1);
   pp.push([u0+d*(j===3?.95:.235)*t+Math.sin(i*1.19+j)*.067,v0-(j===3?-.46:.46)*t+.11*Math.sin(i*1.3+j),21.48+t*(joistHi+.14-21.48)]);
  }
  for(let i=1;i<=n;i++)rod('격자 위에 올라간 실제 덩굴 골격','vine',pp[i-1],pp[i],(j===3?.205:.087)*(1-(i-1)/n*.8),(j===3?.178:.082)*(1-(i-1)/n*.80),.009+(j===3?.165:.072)*(1-i/n),.009+(j===3?.158:.067)*(1-i/n),7);
  // Local, non-spherical twig pattern; no artificial foliage balls.
  for(let b=0;b<8;b++){
   const k=j*113+b*7,rr=Math.sign(rng(k)-.48),q=pp.at(-1),a=[q[0],q[1],q[2]-.12];
   const len=.58+rng(k+1)*1.37,last=[Math.min(L+.14,Math.max(-.25,q[0]+rr*len)),Math.min(B+.23,Math.max(K-.10,q[1]-(.29+rng(k+2))*len)),joistHi+.02+rng(k+3)*.125];
   if(j===3){last[0]=Math.max(J+.20,L-rng(k+4)*1.52);last[1]=.33+rng(k+5)*2.14;}
   const middle=[(q[0]+last[0])*.5+rr*.15,(q[1]+last[1])*.5+.12,joistHi+.20+rng(k+6)*.14];
   rod('자연스럽게 몇 갈래로 꺾인 가는 덩굴','vineLight',a,middle,.029,.026,.018,.019,5);
   rod('자연스럽게 몇 갈래로 꺾인 가는 덩굴','vineLight',middle,last,.018,.018,.007,.008,5);
   for(let r=0;r<3;r++){
    const k2=k*17+r*23,d=.14+r*.2;
    const c=[a[0]*(1-d)+last[0]*d,a[1]*(1-d)+last[1]*d,joistHi+.137];
    const e=[c[0]+(rng(k2)-.5)*.69,c[1]-(.12+rng(k2+1)*.37),joistHi+.01+rng(k2+2)*.29];
    rod('자연스럽게 몇 갈래로 꺾인 가는 덩굴','vineLight',c,e,.014,.012,.005,.006,5);
   }
  }
 }
 let triCount=0;
 for(const [k,{p,label}] of bank){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setIndex(Array.from({length:p.length/3},(_,i)=>i));g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:pal[k],roughness:.91,metalness:k==='zinc'?.24:0,side:T.DoubleSide}));
  m.name='7호관 쉼터 · '+label+' · '+k;
  m.userData={dmuExteriorPatch:true,_keepExterior:true,reviewId:id,campus_id:'H7',component_role:'survey_exterior',부위:label};
  group.add(m);triCount+=p.length/9;
 }
 // Only the existing continuous canopy's lower sliver that crossed to
 // the courtyard side of this new wall. Preserve the top and all other trees.
 let canopy=null, trimFaces=0, trimMeshes=0;
 root.traverse(o=>{if(o.userData?._sourceIndex===4698&&String(o.userData._sourceName||o.name).includes('산쪽.001'))canopy=o});
 const crop=[];
 if(canopy)canopy.traverse(o=>{
  if(!o.isMesh)return;
  const A=o.geometry.getAttribute('position'), row=o.geometry.index;
  const attrs=Object.entries(o.geometry.attributes);
  const transform=o.matrixWorld, points=Array.from({length:A.count},(_,i)=>{
   const w=new T.Vector3().fromBufferAttribute(A,i).applyMatrix4(transform),uv=un(w.x,-w.z);
   const aa=attrs.flatMap(([_,h])=>Array.from({length:h.itemSize},(_,k)=>h.getComponent(i,k)));
   return [uv[0],uv[1],w.y,...aa];
  });
  const sets=[
   [p=>p[0]+1.4,p=>11.58-p[0],p=>p[1]-4.69,p=>6.585-p[1],p=>p[2]-21.255,p=>23.475-p[2]],
   [p=>p[0]-11.58,p=>foil[2][0]+.024-p[0],p=>p[1]-3.08,p=>6.586+(foil[2][1]-6.56)*(p[0]-11.58)/(foil[2][0]-11.58)-p[1],p=>p[2]-21.255,p=>23.475-p[2]]
  ];
  function clip(poly,fn){
   const out=[];if(!poly.length)return out;let a=poly.at(-1),d=fn(a);
   for(const b of poly){const e=fn(b);if((d>=0)!==(e>=0)){const t=d/(d-e);out.push(a.map((x,i)=>x+t*(b[i]-x)));}if(e>=0)out.push(b);a=b;d=e;}
   return out;
  }
  let cut=0;const keep=[];
  for(let i=0;i<(row?.count??A.count);i+=3){
   let parts=[[0,1,2].map(k=>points[row?row.getX(i+k):i+k])];
   for(const F of sets){
    const remain=[];
    for(const r of parts){
     const inside=F.reduce((poly,f)=>clip(poly,f),r);
     if(inside.length<3){remain.push(r);continue;}
     cut++;let pool=r;
     for(const f of F){const c=clip(pool,p=>-f(p));if(c.length>=3)remain.push(c);pool=clip(pool,f);}
    }
    parts=remain;
   }
   for(const r of parts)for(let k=1;k<r.length-1;k++){
    const [a,b,c]=[r[0],r[k],r[k+1]],V=([u,v,y])=>new T.Vector3(u,y,v);
    if(V(b).sub(V(a)).cross(V(c).sub(V(a))).lengthSq()>1e-14)keep.push(a,b,c);
   }
  }
  if(!cut||!keep.length)return;
  // Preserve the untouched vertices' positions, UVs, and original canopy shading.
  const g=new T.BufferGeometry();let off=3;
  for(const [name,h] of attrs){
   const aa=keep.flatMap(p=>p.slice(off,off+h.itemSize));
   g.setAttribute(name,new T.Float32BufferAttribute(aa,h.itemSize));off+=h.itemSize;
  }
  g.setIndex(Array.from({length:keep.length},(_,i)=>i));g.computeBoundingSphere();
  crop.push([o,g,cut]);
 });
 for(const [o,g,n] of crop){o.geometry=g;trimMeshes++;trimFaces+=n;}
 hall.add(group);root.updateMatrixWorld(true);
 const round=x=>Math.round(x*1000)/1000, polygon=ring.map(([u,v])=>{const q=P(u,v,floor(u,v));return q.toArray().map(round);});
 const result={applied:true,building:'H7',sourceAnchorIndices:[4507,4518,5072],touchesExistingMeshes:trimMeshes,localCanopyClip:{source:4698,splitSourceTriangles:trimFaces},
  planWorldYUp:polygon,registeredClearanceM:[round(minGap),round(maxGap)],terrainProbes:checks,posts:postuv.length,pavers,joists,
  seating:{backless:6,withBackrest:2,lowBoard:1},localRearWallSegments:wSegs,newMeshes:bank.size,triangles:triCount,
  planScale:'estimated from registered terrain and frame proportions; not a field survey',retains:'campus ground, trees, doors, paths and native boundary meshes'};
 root.userData[id]=result;return result;
}
