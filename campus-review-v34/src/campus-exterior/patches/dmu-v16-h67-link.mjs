/** 6 뒤 → 7 경사로. Survey photographs 37–39, 41 plus original 7호관에서후문가는길.mp4
 * 0–6 s at the turn; 9–21 s on the lane; 24–28.5 s on the long flight. Preserve the registered tread, grade,
 * stair azimuth and upper court. Asymmetric wall profiles/return depth are
 * photo estimates, not measured dimensions. No media or textures embedded.
 * Run on the original meshopt scene, World y up, before exterior packing. */
const tag='dmuV16Hall67Path', need={
  4682:'계단 옆 자연석 석축',4683:'난간 손스침',4688:'붉은 벽돌 보행면',
  4689:'직선 계단 디딤',4693:'자연석 석축 끝단',4695:'직선 계단 양옆 콘크리트 턱',
  4931:'경사로 가장자리까지 드러난 흙',4937:'경사로와 만나는 참',4938:'두 번째 계단 디딤',
  4939:'벽돌길에서 첫 디딤까지',4940:'화단 옆 낮은 계단 옆돌',4493:'콘크리트 오르막의 가로 홈'
};
const A=[-67.82,-112.43],D=[-.9743760753623417,-.22492501808709525],N=[.22492501808709525,-.9743760753623417];
function toWorld(T,s,n,h){return new T.Vector3(A[0]+D[0]*s+N[0]*n,h,A[1]+D[1]*s+N[1]*n);}
function bounds(T,mesh){mesh.geometry.computeBoundingBox();return mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);}
function geom(T,host){
 const inv=host.matrixWorld.clone().invert(),xyz=[],uv=[];
 const add=(p)=>{const pt=toWorld(T,...p).applyMatrix4(inv);xyz.push(pt.x,pt.y,pt.z);uv.push((p[0]+p[1])*.65,p[2]*.7);};
 const tri=(a,b,c)=>{add(a);add(b);add(c)};
 const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 // Extrusions in s/n. Supply cross-section in perimeter order.
 function sweep(rings){
  const mid=(r)=>r[0].map((_,k)=>r.reduce((v,q)=>v+q[k],0)/r.length);
  const c0=mid(rings[0]),c1=mid(rings.at(-1));const dir=c1.map((n,k)=>n-c0[k]);
  const q0=rings[0].map(p=>toWorld(T,...p)),wdir=toWorld(T,...c1).sub(toWorld(T,...c0));
  // A section's outward direction is the same as the sweep direction at the end.
  if(q0[1].clone().sub(q0[0]).cross(q0[2].clone().sub(q0[0])).dot(wdir)<0)rings=rings.map(r=>[...r].reverse());
  const first=rings[0],last=rings.at(-1),k=first.length;
  for(let j=1;j<k-1;j++){tri(first[0],first[j+1],first[j]);tri(last[0],last[j],last[j+1]);}
  for(let i=1;i<rings.length;i++)for(let j=0;j<k;j++){const z=(j+1)%k;quad(rings[i-1][j],rings[i-1][z],rings[i][z],rings[i][j]);}
 }
 // records: axis station, lower height, upper height, low section offset, high section offset
 const strip=(alongS,records)=>sweep(records.map(([u,b,t,v,w])=>{
  const p=(cross,h)=>alongS?[u,cross,h]:[cross,u,h];return [p(v,b),p(w,b),p(w,t),p(v,t)];
 }));
 const out=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;};
 return {strip,sweep,quad,tri,out};
}
export function apply(T,root){
 if(root.userData[tag])return root.userData[tag];
 const skip=reason=>({applied:false,reason});
 root.updateWorldMatrix(true,true);
 const nodes=new Map;root.traverse(o=>{if(Number.isInteger(o?.userData?._sourceIndex)&&need[o.userData._sourceIndex])nodes.set(o.userData._sourceIndex,o);});
 const get=(i)=>{const o=nodes.get(i);if(!o||!(o.userData['부위']||o.userData._sourceName||'').includes(need[i]))throw Error('missing/changed source '+i);let list=[];o.traverse(q=>{if(q.isMesh&&q.geometry?.getAttribute('position'))list.push(q);});if(list.length!==1||Array.isArray(list[0].material))throw Error('unsupported mesh '+i);return list[0];};
 try{
  const mesh={};for(const key of Object.keys(need))mesh[key]=get(+key);
  // Fail closed on a different map; node names and footprint must agree.
  for(const [id,x,z,y] of [[4689,-108.416,-127.683,13.138],[4938,-139.654,-138.707,16.758]]){
   const q=bounds(T,mesh[id]).min;if(Math.abs(q.x-x)+Math.abs(q.z-z)+Math.abs(q.y-y)>.08)throw Error('world anchor changed '+id);
  }
  const first=geom(T,mesh[4695]), steel=geom(T,mesh[4695]),soil=geom(T,mesh[4695]),second=geom(T,mesh[4940]),terminal=geom(T,mesh[4940]);
  // #37: 2.55 m existing stair. Left side is a high concrete end, interrupted
  // by a small open rail above the landing; not sawtooth edging on both sides.
  // The guard stays outside the original first and last tread edges.
  first.strip(true,[
   [30.462,12.91,14.790,2.995,3.300],[32.70,13.58,14.812,2.995,3.300],
   [35.401,14.38,14.933,2.995,3.299],[37.489,14.40,15.010,2.995,3.299]
  ]);
  first.strip(true,[
   [37.489,14.40,16.485,2.995,3.299],[39.45,15.045,16.642,2.995,3.298],
   [42.428,16.00,17.075,2.995,3.298]
  ]);
  // The rail visible just beyond the front concrete blade; does not project into the route.
  for(const h of [0,.32,.62]){
   steel.strip(true,[[34.58,15.205+h,15.278+h,3.080,3.137],[37.489,15.512+h,15.585+h,3.080,3.137]]);
  }
  for(const s of [34.59,36.02]){const t=(s-34.58)/(37.489-34.58);
   steel.strip(true,[[s,14.84,15.895+.306*t,3.066,3.147],[s+.058,14.84,15.901+.306*t,3.066,3.147]]);
  }
  // #37: lower continuous concrete front, then shallow fill, then the separate stone bank.
  const rise=[[30.462,12.91,14.005],[35.401,14.38,15.552],[37.489,14.40,15.658],[42.428,16.00,17.120]];
  first.strip(true,rise.map(([s,b,t])=>[s,b,t,5.870,5.990]));
  const fill=rise.map(([s,b,t])=>[[s,5.991,b+.11],[s,6.296,b+.11],[s,6.296,t+.01],[s,5.991,t-.052]]);
  soil.sweep(fill);
  // #38/#39: after the brick landing the SHORT flight turns right. Low, smooth
  // planter cheek to the left, bank terminus to the right. Leave all 11 treads,
  // original triangular top landing and cross-grooved court ramp exactly in place.
  second.strip(false,[[6.181,16.62,17.245,75.161,75.303],[7.905,17.35,17.946,75.158,75.300],[9.621,18.28,18.635,75.155,75.297]]);
  // Reverse video 00:03–00:04.5 reveals the planted side return hidden in #39.
  // At the base it is a high, battered bank, narrowing to a low cheek next to the lamp.
  // Start exactly at the rear face of the existing stone terminus, not across the walkway.
  second.strip(false,[[6.642,16.62,18.302,72.371,72.591],
                      [8.40,17.43,18.645,72.389,72.589],
                      [9.619,18.28,18.918,72.405,72.587]]);
  // Join the existing cut end (s=72.543; top n=6.36–6.64 at h=18.307)
  // to the right-hand mouth, where the poured-concrete return begins.
  // The front face retreats as it rises, like the photographed existing retaining bank.
  const cap=(s)=>[[s,6.126,16.739],[s,6.642,16.739],[s,6.642,18.302],[s,6.361,18.302]];
  terminal.sweep([cap(72.544),cap(72.593)]);
  const replacements=[[mesh[4695],first.out()],[mesh[4940],second.out()]];
  const addons=[[mesh[4695],steel.out(),mesh[4683].material,'중간참 너머 노출 난간'],[mesh[4695],soil.out(),mesh[4931].material,'돌담과 난간턱 사이 흙 경사'],[mesh[4940],terminal.out(),mesh[4682].material,'짧은 계단 입구 돌옹벽 끝마감']];
  for(const [o,g] of [...replacements,...addons])if(!g||g.getAttribute('position').count<3||[...g.getAttribute('position').array].some(x=>!Number.isFinite(x)))throw Error('non-finite generated geometry');
  // Apply transactionally; keep the original objects and materials in place.
  for(const [o,g] of replacements){o.geometry=g;o.userData._keepExterior=true;}
  for(const [host,g,m,name] of addons){const o=new T.Mesh(g,m);o.name='6~7호관 보행 연결 · '+name;o.userData={_keepExterior:true,dmuV16PathPart:true};host.add(o);}
  root.updateWorldMatrix(true,true);
  const report={applied:true,source:'survey-37,38,39,41; 7호관에서후문가는길.mp4 00:00–00:06 / 00:09–00:21 / 00:24–00:28.5',changed:[4695,4940],appended:addons.length,
   kept:[4682,4683,4688,4689,4937,4938,4939,4493],review:'continuous first-flight edges and asymmetric second turn; angles, heights and thickness are visual estimates; planted sidewall verified by reverse video',triangles:[...replacements,...addons].reduce((n,[_,g])=>n+g.getAttribute('position').count/3,0)};
  root.userData[tag]=report;return report;
 }catch(err){return skip(String(err?.message||err));}
}
