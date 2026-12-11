// Photo 33, 36, 38, 39 and the original return-walk recording show brick
// pairs turned through 90 degrees, and a dark rectangular strip. This is
// an estimated repeating layout, clipped to the actual visible top faces.
const O=[-67.82,-112.43], cos=.9743760753623417,sin=.22492501808709525;
const uv=(v)=>[-(v.x-O[0])*cos-(v.z-O[1])*sin,(v.x-O[0])*sin-(v.z-O[1])*cos,v.y];
const xyz=([s,n,h])=>[O[0]-cos*s+sin*n,h,O[1]-sin*s-cos*n];
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const interp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const clip=(p,fn)=>{
 if(!p.length)return p;const l=[];let a=p.at(-1),fa=fn(a);
 for(const b of p){
  const fb=fn(b);
  if((fa>=0)!==(fb>=0))l.push(interp(a,b,fa/(fa-fb)));
  if(fb>=0)l.push(b);a=b;fa=fb;
 }return l;
};
const tile=(p,x0,y0,x1,y1)=>[q=>q[0]-x0,q=>x1-q[0],q=>q[1]-y0,q=>y1-q[1]].reduce((r,f)=>clip(r,f),p);
const palette=['#786048','#6c5b50','#786054','#806050','#786050','#775b51','#545448','#545448','#605448'];
const fixedIds=new Set([4491,4688,4939]);
const step=.222, joint=.008, lip=.018;
const hash=(a,b,c)=>((Math.imul(a+211,73856093)^Math.imul(b+87,19349663)^Math.imul(c+1,83492791))>>>0);
export function apply(T,root){
 const tag='dmuV25BrickFinish';
 if(root.userData[tag])return root.userData[tag];
 const match=o=>o.isMesh&&(fixedIds.has(o.userData._sourceIndex)||o.userData.dmuV25RedPaving||
   /이어지는 보행면/.test(o.name)&&o.userData.dmuV18PathPart||o.userData.dmuV23RampTransition);
 const vis=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
 root.updateMatrixWorld(true);
 const matches=[];root.traverse(o=>{if(match(o)&&vis(o))matches.push(o);});
 const scratch=new T.Vector3(),colors=palette.map(()=>[]),grid=new Set(),localBounds={s:[41.95,98],n:[3.27,13.20],h:[16.22,17.56]};
 let count=0, area=0, accented=0, floors=0;
 for(const o of matches){
  const g=o.geometry,p=g.attributes.position,ii=g.index;
  if(!p||!o.material||Array.isArray(o.material))continue;
  let valid=0;
  for(let k=0;k<(ii?.count??p.count);k+=3){
   let a=[0,1,2].map(j=>uv(scratch.fromBufferAttribute(p,ii?ii.getX(k+j):k+j).applyMatrix4(o.matrixWorld)));
   if(Math.abs(cross(...a))<.00005)continue;
   const [lo,hi]=localBounds.h;
   a=clip(clip(a,v=>v[2]-lo),v=>hi-v[2]);
   a=tile(a,localBounds.s[0],localBounds.n[0],localBounds.s[1],localBounds.n[1]);
   if(a.length<3)continue;
   const mins=[0,1].map(c=>Math.min(...a.map(v=>v[c]))), maxs=[0,1].map(c=>Math.max(...a.map(v=>v[c])));
   if(maxs[0]-mins[0]+maxs[1]-mins[1]<.018)continue;
   for(let i=Math.floor(mins[0]/step);i<=Math.floor(maxs[0]/step);i++)
    for(let j=Math.floor(mins[1]/step);j<=Math.floor(maxs[1]/step);j++){
     // Skip the tiny duplicate closure under the v23 visible skin only.
     // Palette and pattern are shared across boundaries, including new surfaces.
     if(o.userData.dmuV23RampTransition&&k>=(ii?.count??p.count)-15)continue;
     const u=i*step,v=j*step,turn=(i+j)%2!==0;
     for(let t=0;t<2;t++){
      const rect=turn?[u+t*step/2+joint,v+joint,u+(t+1)*step/2-joint,v+step-joint]:
                      [u+joint,v+t*step/2+joint,u+step-joint,v+(t+1)*step/2-joint];
      const r=tile(a,...rect);if(r.length<3)continue;
      const sEnd=86.82,n0=4.475,n1=4.831;
      // Preserve the surveyed dark stripe position; cut tile fragments to
      // its exact width instead of darkening an extra row on either side.
      const branches=u<sEnd&&v+step>n0&&v<n1?[
       [clip(r,p=>p[0]-sEnd),false],
       [clip(clip(r,p=>sEnd-p[0]),p=>n0-p[1]),false],
       [clip(clip(r,p=>sEnd-p[0]),p=>p[1]-n1),false],
       [clip(clip(clip(r,p=>sEnd-p[0]),p=>p[1]-n0),p=>n1-p[1]),true],
      ]:[[r,false]];
      for(const [p,dark] of branches){
       const ix=dark?6+hash(i,j,t)%3:hash(i,j,t)%6;
       let sampled=0;
       for(let l=1;l<p.length-1;l++){
        const [q,b,c]=[p[0],p[l],p[l+1]],s=cross(q,b,c);
        if(Math.abs(s)<.00004)continue;
        for(const pt of s>0?[q,c,b]:[q,b,c])colors[ix].push(...xyz([pt[0],pt[1],pt[2]+lip+(hash(i,j,t)%3)*.001]));
        count++;sampled+=Math.abs(s)*.5;
       }
       if(sampled){grid.add([i,j,t].join(','));area+=sampled;valid++;if(dark)accented++;}
      }
     }
    }
  }
  if(valid)floors++;
 }
 if(floors<2||grid.size<2500||area<45||area>220||count>30000)return{applied:false,reason:'unexpected source paving topology',floorMeshes:floors,tiles:grid.size,pavedArea:area,triangles:count};
 const group=new T.Group();group.name='6·7호관 외부 포장 · 적갈색 블록과 짙은 띠';
 group.userData={dmuExteriorPatch:true,reviewId:tag};group.matrix.copy(root.matrixWorld).invert();group.matrixAutoUpdate=false;
 for(const [i,positions] of colors.entries())if(positions.length){
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();g.computeBoundingSphere();
  const o=new T.Mesh(g,new T.MeshStandardMaterial({color:palette[i],roughness:.97,side:T.DoubleSide}));
  o.name='사진 비례로 나눈 적벽돌 보도 '+i;
  o.userData={dmuExteriorPatch:true,dmuV25BrickBatch:true,reviewId:tag};group.add(o);
 }
 root.add(group);root.updateMatrixWorld(true);
 return root.userData[tag]={applied:true,scope:'Only a visible finish on selected exterior upper/red surfaces; collision and surface shape retained.',estimated:true,
     floorMeshes:floors,visibleTilePieces:grid.size,accented,triangles:count,pavedAreaM2:+area.toFixed(2)};
}
