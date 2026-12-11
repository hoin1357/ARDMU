// Hall 7: a reversible change to the *exterior* forecourt after the approach.
// Survey 42/43/44: ramp --> paved apron --> sand; a low bed behind the benches.
// Front reference and the existing jamb axis fix the sand corner; dimensions are estimates.
// Input geometry is never written through. New surfaces follow the existing ground triangles.
export function apply(T,root){
  const key='h7ForecourtV16';
  if (root.userData[key]) return root.userData[key];
  root.updateWorldMatrix(true,true);
  const nodes=new Map();let hall;
  root.traverse(o=>{const e=o.userData||{}; if(Number.isInteger(e._sourceIndex))nodes.set(e._sourceIndex,o);if(e.campus_id==='H7')hall=o});
  const need=[4493,4508,4513,4518,4523,5072,5073,5080];
  if(!hall||!need.every(i=>nodes.has(i)))return {applied:false,reason:'unregistered Hall 7 scene'};
  if(!String(nodes.get(4513).userData._sourceName||nodes.get(4513).name).includes('보도블록'))return {applied:false,reason:'Hall 7 pavement guard'};
  const rev=new T.Group();rev.name='7호관 · 앞마당 바닥과 담장 안쪽 낮은 화단';rev.userData={reviewId:key,dmuExteriorPatch:true};
  const parts=new Map(), P=new T.Vector3();
  // Plan coordinate pair is (world X, minus world Three Z); elevation is T.Y.
  const cr=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  function clip(poly,f) {
    if(!poly.length)return [];const a=[]; let s=poly[poly.length-1],ss=f(s);
    for(const e of poly){const ee=f(e);
      if((ee>=0)!==(ss>=0)){const t=ss/(ss-ee);a.push(s.map((x,i)=>x+t*(e[i]-x)))}
      if(ee>=0)a.push(e);s=e;ss=ee;
    }return a;
  }
  function clips(poly,fs){for(const f of fs){poly=clip(poly,f);if(poly.length<3)return []}return poly}
  function buff(name,color){if(!parts.has(name))parts.set(name,{color,p:[]});return parts.get(name).p}
  function tri(dst,a,b,c){
    const l=Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))+
        Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))+
        Math.abs((b[1]-a[1])*(c[2]-a[2])-(c[1]-a[1])*(b[2]-a[2]));if(l<1e-7)return;
    for(const p of [a,b,c])dst.push(p[0],p[2],-p[1]);
  }
  function face(dst,poly,raise=0){if(poly.length<3)return;
    const a=poly.map(p=>[p[0],p[1],p[2]+(typeof raise==='function'?raise(p):raise)]);
    if(cr(a[0],a[1],a[2])<0)a.reverse();
    for(let i=1;i<a.length-1;i++)tri(dst,a[0],a[i],a[i+1]);
  }
  function feed(id,fn){
    nodes.get(id).traverse(m=>{if(!m.isMesh)return; const g=m.geometry,a=g.getAttribute('position'),ix=g.index,n=ix?.count??a.count;
      const vs=new Array(a.count);
      for(let i=0;i<a.count;i++){P.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);vs[i]=[P.x,-P.z,P.y]}
      for(let i=0;i<n;i+=3){const t=[0,1,2].map(k=>vs[ix?ix.getX(i+k):i+k]);
        if(t.every(v=>v[0]<-147.8||v[2]<19)||t.every(v=>v[0]>-125.8)||t.every(v=>v[1]<151.72)||t.every(v=>v[1]>177.2)||Math.abs(cr(...t))<1e-8)continue;
        fn(t,m.material);
      }
    });
  }
  const MAT=(id,pattern)=>{let mat;nodes.get(id).traverse(m=>{if(m.isMesh&&(!pattern||pattern.test(m.material.name)))mat??=m.material});return mat?.color?.clone()};
  const pave=buff('경사로 위의 넓은 포장과 현관 옆 보행띠',MAT(4513)||'#857567');
  const sand=buff('앞마당 밝은 흙 운동면',MAT(5072,/흙마당/)||'#b4a582');
  const edge=buff('흙마당 모서리의 평평한 돌띠',MAT(5072,/회녹색 석재/)||'#a29f91');
  const soil=buff('담장과 벤치 사이 높인 화단 흙','#766347'),lip=buff('벤치 등 뒤 낮은 돌턱의 앞면','#76695a'),cap=buff('낮은 돌턱 윗면','#938373');
  const ochre=buff('포장에 남은 노란 사선과 원','#c6a455'),white=buff('포장에 남은 밝은 원 안의 표식','#d4d0ba');
  const G=[];[5072,5073,5080].forEach(i=>feed(i,q=>G.push(q)));
  const phi=.99/Math.hypot(.99,35.63), co=35.63/Math.hypot(.99,35.63);
  const u=([x,n])=>-phi*(x+147.6)+co*(n-161.42);
  const d=([x,n])=>co*(x+147.6)+phi*(n-161.42);
  const xy=(u,d)=>[-147.60-phi*u+co*d,161.42+co*u+phi*d];
  const ww=n=>-132.50+.171*(n-148);                  // inner face of registered wall
  const bed=n=>-135.75+.116*(n-159.2);               // 0.45–0.59 m behind the two existing backrests
  const side=n=>-137.93+.127*(n-159.2);              // narrow paved seating strip next to the sand
  const B=p=>bed(p[1])-p[0], F=p=>side(p[1])-p[0];
  const near=p=>u(p)-(3.38+.38*(d(p)-3.45));        // diagonal near side on photos 42,44
  const long=p=>d(p)-3.45;
  const door=p=>d(p)-(u(p)<2.3?1.48:1.88);
  const region=[p=>p[1]-155.44,p=>175.0-p[1],door,B];
  const pale=.036, top=.04, stone=.042;
  const south=p=>155.44-p[1];
  const rampE=n=>-141.46+.092*(155.44-n);
  // Preserve only the old side paving *outside* the ramp; the old plane crossed through its final grooves.
  feed(4513,t=>face(pave,clips(t,[south,p=>p[0]-rampE(p[1])-.012])));
  const taper=(n)=>Math.max(0,Math.min(1,(n-156.45)/.67,(175.25-n)/.88));
  const lift=p=>.023+.230*taper(p[1]);
  const field=p=>[near(p),long(p),F(p)];
  const htri=[];
  for (const t of G) {
    let q=clips(t,region);
    if(q.length) {
      // Three disjoint apron pieces; the sand uses their complement.
      face(pave,clip(q,z=>-near(z)),top);
      face(pave,clips(q,[near,z=>-long(z)]),top);
      face(pave,clips(q,[near,long,z=>-F(z)]),top);
      face(sand,clips(q,[near,long,F]),pale);
      // The two flush edging bands meet instead of forming a raised step in the walking route.
      face(edge,clips(q,[near,p=>.102-near(p),long,F]),stone+.01);
      face(edge,clips(q,[p=>near(p)-.102,long,p=>.112-long(p),F]),stone+.01);
      htri.push(t);
    }
    const bedQ=clips(t,[p=>p[1]-156.45,p=>175.25-p[1],p=>p[0]-bed(p[1]),p=>ww(p[1])-.13-p[0]]);
    if(bedQ.length)face(soil,bedQ,lift);
  }
  const grade=(x,n)=>{
    const p=[x,n];let hi=-Infinity;
    for(const t of G){const [a,b,c]=t,D=cr(a,b,c),wa=cr(p,b,c)/D,wb=cr(a,p,c)/D,wc=1-wa-wb;
      if(Math.min(wa,wb,wc)>-2e-6)hi=Math.max(hi,wa*a[2]+wb*b[2]+wc*c[2])}
    if(!Number.isFinite(hi))throw Error('absent registered terrain under forecourt');return hi
  };
  // Low outer lip starts beyond the gate and feathers into existing planting at the photo limit.
  const L0=156.45,L1=175.25,N=32;
  for(let k=0;k<N;k++){
    const n0=L0+(L1-L0)*k/N,n1=L0+(L1-L0)*(k+1)/N;
    const row=n=>{const x=bed(n),p=[x,n],base=grade(x,n)+.023,t=lift(p);
      return [[x,n,base],[x,n,grade(x,n)+t+.012],[x+.145,n,grade(x+.145,n)+t+.012]]};
    const [a,b,c]=row(n0),[e,f,g]=row(n1);
    if(k<N-1&&k>0){tri(lip,a,b,e);tri(lip,b,f,e)}else{tri(lip,a,b,e);tri(lip,b,f,e)}
    tri(cap,b,c,f);tri(cap,c,g,f);
  }
  // Model-view fallback for the old transparent decal: a photo-derived alpha texture was
  // formerly flattened by the public exterior pack into a solid ochre rectangle.
  // Keep only geometric paving marks actually visible in both 42 and 44; no source image is embedded.
  function mark(dst,ring,h=.060){
    const v=ring.map(p=>xy(...p));if(cr(v[0],v[1],v[2])<0)v.reverse();
    const fs=v.map((p,i)=>q=>cr(p,v[(i+1)%v.length],q));
    for(const t of htri)face(dst,clips(t,[...fs,p=>p[1]-155.44,p=>-near(p),B]),h);
  }
  for(const sign of [-1,1])for(let i=0;i<7;i++){
    const delta=sign===-1?-.13:.12, start=2.55+i*1.37,L=.49,R=.40,uc=sign*(2.03+.032*i);
    mark(ochre,[[uc-R/2,start],[uc+R/2,start+delta],[uc+R/2+.15,start+delta+L],[uc-R/2+.15,start+L]]);
  }
  const cu=.03,cd=5.45,r=.94,b=.07;
  for(let k=0;k<32;k++){
    const p=(k,r)=>[cu+Math.cos(k*Math.PI/16)*r,cd+Math.sin(k*Math.PI/16)*r];
    mark(ochre,[p(k,r),p(k+1,r),p(k+1,r-b),p(k,r-b)]);
  }
  // Geometric strokes rather than new text/semantic claims.
  function stripe(a,b,w){const l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=-(b[1]-a[1])*w/l/2,dy=(b[0]-a[0])*w/l/2;
    mark(white,[[a[0]+dx,a[1]+dy],[b[0]+dx,b[1]+dy],[b[0]-dx,b[1]-dy],[a[0]-dx,a[1]-dy]],.063)}
  stripe([-.52,5.22],[.20,5.66],.080);stripe([.20,5.66],[.45,5.28],.080);stripe([-.04,5.54],[-.26,5.81],.075);
  if([pave,sand,soil,lip,edge].some(x=>!x.length)||!pave.every(Number.isFinite))return {applied:false,reason:'no Hall 7 surface coverage'};
  let triangles=0;
  for(const [name,{color,p}] of parts){
    if(!p.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();g.computeBoundingSphere();
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.94,side:T.DoubleSide}));
    m.name='7호관 앞마당 · '+name;m.userData={...rev.userData,부위:m.name,component_role:'survey_exterior'};rev.add(m);triangles+=p.length/9;
  }
  rev.matrix.copy(hall.matrixWorld).invert();rev.matrixAutoUpdate=false;hall.add(rev);
  nodes.get(4513).visible=false;nodes.get(4523).visible=false;
  root.updateWorldMatrix(true,true);
  const report={applied:true,meshParts:rev.children.length,triangles,changedSource:[4513,4523],raisedBedMax:.23,sandCornerLocal:[3.38,3.45],reference:['survey-42','survey-43','survey-44','front-view'],estimated:true};
  root.userData[key]=report;return report;
}
