// Y-up coordinates, deterministic geometry, no imports or rendering dependency.
// One watertight indexed body per crown. Use vertex normals, not flat shading.
const S=40, B=19, TAU=Math.PI*2;

function seedPhase(value) {
  let h=2166136261;
  for(const ch of String(value)) h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
  return (h/4294967296)*TAU;
}

export function roundCrown(bounds,seed=0,style="broadleaf") {
  if(!bounds||bounds.length!==6||!Array.from(bounds).every(Number.isFinite))
    throw new TypeError('roundCrown: six finite bound coordinates required');
  for(let a=0;a<3;a++) if(!(bounds[a+3]>bounds[a]))
    throw new RangeError('roundCrown: positive extents required');
  const p=seedPhase(seed), pine=style==='pine';
  let id=0;
  const r=()=>seedPhase(seed+'#'+id++)/TAU;
  const figure=seedPhase('shape/'+seed)/TAU;
  const leanX=(.095+.025*r())*Math.cos(p), leanZ=(.095+.025*r())*Math.sin(p);
  // Branch-sized lobes on one smooth skin, not independent overlapping balls.
  // Their axes and spread vary. Lower pine pads favor lateral growth; broad
  // deciduous crowns have larger, uneven shoulders and an off-center upper bud.
  const lobes=[];
  function bud(t,y,amplitude,spread){
    const c=Math.sqrt(1-y*y);
    lobes.push([c*Math.cos(t),y,c*Math.sin(t),amplitude,spread]);
  }
  const large=5+Math.floor(r()*3);
  for(let k=0;k<large;k++){
    const level=pine?[-.46,.14,-.18,.47,-.30,.22,.62][k]:[-.35,.27,.47,-.19,.08,.56,-.27][k];
    const y=Math.max(-.78,Math.min(.79,level+(r()-.5)*.29));
    bud(p+TAU*(k+(r()-.5)*.56)/large,y,(pine?.25:.27)+r()*.17,6.2+r()*6.7);
  }
  bud(p+.91+p*.40,pine?.77:.88,pine?.22:.30,9.5);
  const little=11+Math.floor(r()*4);
  for(let k=0;k<little;k++){
    // Small scallops around the large branches don't turn into pointed leaves.
    bud(p+k*2.399963+r()*.48,-.58+1.39*r(),.056+r()*.061,16+r()*12);
  }
  function point(t,sl,cl) {
    const x0=cl*Math.cos(t),z0=cl*Math.sin(t);
    let skin=.80+.041*cl*Math.cos(t-p)+.023*cl*Math.sin(3*t+1.7*p)*sl;
    if(pine)skin+=.09*Math.exp(-((sl+.22)**2)/.15)-.09*Math.max(0,sl)*figure;
    else skin+=.042*cl*Math.cos(2*t+.64*p)-.043*Math.max(0,-sl);
    // Stable soft-max lets neighboring branch volumes blend while leaving
    // visible shallow valleys between branch groups. No piece boundaries.
    let relief=0;
    for(const [x,y,z,a,k] of lobes)relief+=a**2*Math.exp(k*(x*x0+y*sl+z*z0-1));
    skin+=Math.sqrt(relief);
    // The biggest silhouette changes are at the ends of branches. Make
    // these valleys deep enough to read from an oblique campus camera, not
    // just from close up. Warp their spacing so this never becomes a star.
    const branch=t+.24*Math.sin(2*t+p)+.14*Math.cos(3*t-1.37*p)+.27*sl;
    const rim=(pine?.118:.150)*cl**1.45*
      (Math.cos((pine?4:5)*branch+p+.72*sl)+.42*Math.sin((pine?3:4)*branch-1.40*p));
    skin+=rim;
    const shoulder=.055*cl*cl*Math.cos(3*branch-p)*(sl>.05?1:.54);
    skin+=shoulder;
    const drift=sl*.63+.34*Math.max(sl,0)**2;
    return [x0*skin+leanX*drift,sl*skin+cl*cl*.037*Math.sin(3*t-p),z0*skin+leanZ*drift];
  }
  const xyz=point(0,-1,0),ix=[];
  const ring=(j,k)=>1+(j-1)*S+(k+S)%S;
  for(let j=1;j<B;j++){
    const lat=-Math.PI/2+Math.PI*j/B,sl=Math.sin(lat),cl=Math.cos(lat);
    for(let k=0;k<S;k++)xyz.push(...point(TAU*k/S,sl,cl));
  }
  const top=xyz.length/3; xyz.push(...point(0,1,0));
  for(let k=0;k<S;k++) {
    ix.push(0,ring(1,k),ring(1,k+1));
    for(let j=1;j<B-1;j++){
      const a=ring(j,k),b=ring(j+1,k),c=ring(j,k+1),d=ring(j+1,k+1);
      ix.push(a,b,c,c,b,d);
    }
    ix.push(top,ring(B-1,k+1),ring(B-1,k));
  }
  // Normalize only after shaping so the original physical AABB is retained.
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<xyz.length;i++){const a=i%3;lo[a]=Math.min(lo[a],xyz[i]);hi[a]=Math.max(hi[a],xyz[i]);}
  const positions=new Float32Array(xyz.length);
  for(let i=0;i<xyz.length;i++){
    const a=i%3;
    positions[i]=bounds[a]+(xyz[i]-lo[a])/(hi[a]-lo[a])*(bounds[a+3]-bounds[a]);
  }
  return {positions,indices:Uint16Array.from(ix)};
}

// Explicit smooth area-weighted normals when the asset writer does not call
// BufferGeometry.computeVertexNormals itself. Positions are fully welded.
export function crownNormals({positions:p,indices:q}) {
  const n=new Float32Array(p.length);
  for(let i=0;i<q.length;i+=3){
    const a=q[i]*3,b=q[i+1]*3,c=q[i+2]*3;
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2];
    const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    for(const v of [a,b,c]){n[v]+=x;n[v+1]+=y;n[v+2]+=z;}
  }
  for(let a=0;a<n.length;a+=3){const d=Math.hypot(n[a],n[a+1],n[a+2]);n[a]/=d;n[a+1]/=d;n[a+2]/=d;}
  return n;
}

// 'node /tmp/dmu-tree-round.mjs' exercises real output: positive signed
// winding, two opposite incident faces per edge, Euler 2, retained bounds.
export function checkRoundCrown() {
  const boxes=[[-1,-1,-1,1,1,1],[12.17,.38,-43.07,14.79,3.13,-41.14],[-3,2,-6,1,3,8]];
  const ok=(x,m)=>{if(!x)throw Error(m)};
  for(const b of boxes) for(let seed=0;seed<12;seed++)for(const style of ["broadleaf","pine"]){
    const g=roundCrown(b,seed,style),p=g.positions,q=g.indices,n=crownNormals(g);
    const N=p.length/3,F=q.length/3,edges=new Map();
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    const center=[0,1,2].map(i=>(b[i]+b[i+3])/2);
    const norm=k=>[0,1,2].map(i=>(p[3*k+i]-center[i])/(b[i+3]-b[i]));
    const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    ok(p.every(Number.isFinite)&&n.every(Number.isFinite),'nonfinite');
    for(let k=0;k<N;k++){
      for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[3*k+i]);hi[i]=Math.max(hi[i],p[3*k+i]);}
      ok(Math.abs(Math.hypot(...n.slice(3*k,3*k+3))-1)<1e-5,'normal length');
    }
    for(let i=0;i<3;i++)ok(Math.abs(lo[i]-b[i])<1e-5&&Math.abs(hi[i]-b[i+3])<1e-5,'bounds');
    for(let i=0;i<q.length;i+=3){
      const tri=[q[i],q[i+1],q[i+2]];
      ok(tri.every(v=>v<N)&&new Set(tri).size===3,'invalid indices');
      for(let j=0;j<3;j++){
        const a=tri[j],c=tri[(j+1)%3],key=Math.min(a,c)*N+Math.max(a,c);
        const old=edges.get(key)||[0,0]; old[0]++;old[1]+=a<c?1:-1;edges.set(key,old);
      }
      const [a,c,d]=tri.map(norm), fn=cross(c.map((x,j)=>x-a[j]),d.map((x,j)=>x-a[j]));
      ok(fn.reduce((t,x,j)=>t+x*(a[j]+c[j]+d[j])/3,0)>1e-8,'reversed or degenerate winding');
    }
    ok([...edges.values()].every(([a,c])=>a===2&&c===0)&&N-edges.size+F===2,'mesh topology');
  }
  return {sampleCases:72,vertices:2+S*(B-1),triangles:2*S*(B-1),validated:true};
}

if(typeof process!=='undefined'&&process.argv?.[1]&&import.meta.url&&
   decodeURIComponent(new URL(import.meta.url).pathname)===process.argv[1]){
  console.log(JSON.stringify(checkRoundCrown()));
}
