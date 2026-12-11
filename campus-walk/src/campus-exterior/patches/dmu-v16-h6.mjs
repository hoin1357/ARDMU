/** Photo 33 (guardrail return and grate) + independent photo 37 (stair-side lip).
 * Reverse-view campus clip 7호관에서후문가는길.mp4 at 27.75/28.20 seconds confirms the grey service deck
 * against the stair cheek. Stop at its surveyed lower nose; the hidden continuation is not inferred.
 * The recorded V07 and V26 doorway views face different sides of H6. This patch
 * does not use them to claim a measured rear width. All dimensions in metres.
 * Existing H6 fins, LAND stair, brick walk and 7-hall yard are untouched.
 */
const ids=new Map([[5138,'가드레일 꺾이는 기둥'],[5139,'가드레일 발기둥'],[5155,'금속망 가로 밑살'],[5166,'보행로 옆 흰색 가드레일'],[5188,'창가 걷는 망판의 콘크리트 받침'],[5189,'창가 금속 바닥'],[5190,'추락위험 난간 안내'],[5191,'추락주의 쪽 세 단 가드레일'],[5193,'회색 그레이팅 길이살']]);
const lastToFoot=1.285;
const tag='dmuV16H6RearLightwell';
const ax=-67.82,ay=112.43,dx=-.9743760753623417,dy=.22492501808709525,nx=dy,ny=-dx;
const ox=-65.14,oy=119.64,c=8.14/Math.hypot(8.14,1.93),ss=-1.93/Math.hypot(8.14,1.93);
const near=-7.46,far=-5.93,u0=-.98,u1=-30.1,railD=3.2291,capOuter=3.286,capInner=3.153,deckD=3.158;
const native=(u,v)=>{let x=ox+c*u-ss*v-ax,y=oy+ss*u+c*v-ay;return [x*dx+y*dy,x*nx+y*ny]};
const toUV=(p)=>{const x=p.x-ox,y=-p.z-oy;return [c*x+ss*y,-ss*x+c*y]};
const world=(T,s,d,h)=>new T.Vector3(ax+s*dx+d*nx,h,-(ay+s*dy+d*ny));
function solid(T,bins,corners){
 const mid=new T.Vector3();for(const v of corners)mid.add(v);mid.multiplyScalar(1/8);
 const orders=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
 for(let f of orders){let p=corners[f[0]],q=corners[f[1]],r=corners[f[2]];
  if(new T.Vector3().subVectors(q,p).cross(new T.Vector3().subVectors(r,p)).dot(new T.Vector3().subVectors(p,mid))<0)f=[f[0],f[3],f[2],f[1]];
  for(const i of [f[0],f[1],f[2],f[0],f[2],f[3]]){let k=corners[i];bins.push(k.x,k.y,k.z);}
 }
}
function ribbon(T,bin,s0,d00,d01,s1,d10,d11,bot,top,bot2=bot,top2=top){
 const q=[[s0,d00,bot],[s0,d01,bot],[s1,d11,bot2],[s1,d10,bot2],[s0,d00,top],[s0,d01,top],[s1,d11,top2],[s1,d10,top2]];
 solid(T,bin,q.map(x=>world(T,...x)));
}
function shapes(T,store,baseMat,anchor,name,arr){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.computeVertexNormals();
 g.applyMatrix4(anchor.matrixWorld.clone().invert());g.computeBoundingBox();g.computeBoundingSphere();
 const mesh=new T.Mesh(g,baseMat);mesh.name=name;mesh.userData={_keepExterior:true,reviewId:'h6-rear-grating-v16',estimate:true};store.push([anchor,mesh]);
}
export function apply(T,root){
 if(root.userData[tag])return {...root.userData[tag],repeat:true};
 root.updateWorldMatrix(true,true);const nodes=new Map();root.traverse(n=>{const i=n.userData?._sourceIndex;if(ids.has(i)||i===4683||i===4684||i===4691)nodes.set(i,n)});
 const staged=[],adds=[],meshes=new Map();
 const fail=(reason)=>({applied:false,reason});
 for(const [i,label] of ids){
  const a=nodes.get(i),truth=a?.userData?.['부위']||a?.userData?._sourceName||'';
  if(!a||!truth.endsWith(label))return fail('rear source not matched: '+i);
  const ms=[];a.traverse(m=>{if(m.isMesh)ms.push(m)});
  if(ms.length!==1||!ms[0].geometry?.getAttribute('position'))return fail('rear source primitive count: '+i);
  meshes.set(i,ms[0]);
 }
 if(!nodes.has(4683)||!nodes.has(4684)||!nodes.has(4691))return fail('adjoining survey anchor missing');
 try {
  for(const [i,a] of nodes){
   if(!ids.has(i))continue;
   const m=meshes.get(i),mod=m.geometry.clone(),old=m.geometry.getAttribute('position'),next=new T.Float32BufferAttribute(new Float32Array(old.count*3),3),inv=m.matrixWorld.clone().invert(),v=new T.Vector3();
   // Work in original capture coordinates even for quantized, interleaved attrs.
   for(let j=0;j<old.count;j++){
    v.fromBufferAttribute(old,j).applyMatrix4(m.matrixWorld);
    const [u,w]=toUV(v),frac=(w-near)/(far-near),origEdge=native(u,far)[1];let delta=0,target=deckD,f=frac;
    if(u<-30.24||u>-.80||w<near-.14||w>far+.14||v.y<12.52||v.y>13.94)throw Error('unexpected vertex footprint for '+i);
    if(i===5190){v.y+=.14;v.x+=.12*nx;v.z-=.12*ny;} // placard stays by first visible front post, not centered on width
    else {
     if(i===5188)target=capOuter;
     if(i===5138||i===5139||i===5166||i===5191)target=railD;
     if(i===5138)f=frac>.5?1:0; // never fatten the tube even when stretching the end guard
     if(i===5139||i===5166)f=1;
     if(i===5193)f=Math.max(0,Math.min(1,Math.round(frac*35)/35)); // keep old 10mm bars, don't fatten them
     delta=f*(target-origEdge);v.x+=delta*nx;v.z-=delta*ny;
    }
    if(i===5155||i===5188||i===5189||i===5193){const ext=lastToFoot*(u0-u)/(u0-u1);v.x+=ext*dx;v.z-=ext*dy;}
    v.applyMatrix4(inv);if(!Number.isFinite(v.x+v.y+v.z))throw Error('invalid mapped point');next.setXYZ(j,v.x,v.y,v.z);
   }
   mod.setAttribute('position',next);
   // The mapping only adjusts an already-flat strip by <.006 in shear.
   // Flat boxes and rails stay hard-faced since glTF duplicates the face normals.
   mod.computeVertexNormals();mod.computeBoundingBox();mod.computeBoundingSphere();staged.push([m,mod]);
  }
  const anchor=i=>meshes.get(i);
  // Retain approximately the original grid pitch: 36 unchanged-thickness longitudinal
  // ribs plus one per gap, and all 143 original crossbars now span the wider grate.
  { const b=[],a=anchor(5193),begin=native(u0,near),end=native(u1,near);
   for(let k=0;k<35;k++){
    const f=(k+.5)/35,w0=begin[1]+f*(deckD-begin[1]),w1=end[1]+f*(deckD-end[1]);
    const s0=native(u0,near+f*(far-near))[0],s1=native(u1,near+f*(far-near))[0]+lastToFoot;
    ribbon(T,b,s0,w0-.005,w0+.005,s1,w1-.005,w1+.005,12.93821,12.94921);
   }
   shapes(T,adds,a.material,a,'6호관 뒤 창가 · 연장 폭 안의 망판 살',b);
  }
  { const b=[],a=anchor(5188),s0=native(u0,far)[0],s1=native(u1,far)[0]+lastToFoot;
   // The photographed pale concrete lip is separate from the steel and stops
   // short of the existing brick walk at d=3.311m. No road/step was moved.
   ribbon(T,b,s0,capInner,capOuter,s1,capInner,capOuter,12.915,12.956);
   ribbon(T,b,s0-.028,native(u0,near)[1],capInner,s0+.078,native(u0,near)[1],capInner,12.915,12.956);
   shapes(T,adds,a.material,a,'6호관 뒤 창가 · 망판의 콘크리트 테두리',b);
  }
  { const b=[],a=anchor(5138),s0=native(u0,far)[0];
   for(const dd of [.735,1.97])ribbon(T,b,s0-.014,dd-.016,dd+.016,s0+.014,dd-.016,dd+.016,12.951,13.882);
   shapes(T,adds,a.material,a,'6호관 뒤 창가 · 경고표지 쪽 앞난간 중간 기둥 둘',b);
  }
  { const b=[],a=anchor(5166),s0=native(-8.62,far)[0],s1=8.1178;
   // .45m junction only; in photo 37 the upper two visible lines meet the
   // independent pre-existing stair-side post. Never replace that route rail.
   for(const [h,h2] of [[13.21621,13.2682],[13.57621,13.57621],[13.87621,13.8282]]){
    ribbon(T,b,s0,railD-.015,railD+.015,s1,railD-.015,railD+.015,h-.016,h+.016,h2-.016,h2+.016);}
   shapes(T,adds,a.material,a,'6호관 뒤 창가 · 첫 기존 난간 지주까지 이음',b);
  }
  for(const [m,g] of staged)m.geometry=g;
  for(const [a,m] of adds)a.add(m);
  root.updateWorldMatrix(true,true);
  return root.userData[tag]={applied:true,revisedNodes:staged.length,addedMeshes:adds.length,frontGrateWidthM:+(deckD-native(u0,near)[1]).toFixed(3),rearGrateWidthM:+(deckD-native(u1,near)[1]).toFixed(3),runLengthM:30.405,extensionToStairCheekM:lastToFoot,railJoinD:railD,streetAndStairsUnchanged:true};
 }catch(e){return fail(e.message||String(e));}

}
