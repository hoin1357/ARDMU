/* Hall 8, exterior inspection edition. Apply to the unmerged campus, following
 * the field-porch patch. Photographic topology, not survey dimensions:
 * V12 18–40 s: field level, straight two-run descent, broad landing, 3F door.
 * V12 42–64 s: lit blind return, outside second half, 2F door.
 * V12 66–82 s: long street flight, open court, 1F glazed entrance.
 * Cross views are private stills 61–68. No source photos/videos embedded.
 * No interior geometries or collision/nav data are changed. */
export function apply(T, root) {
 const rev='_dmuH8WestDoorReviewV16';
 if(root.userData[rev])return root.userData[rev];
 const src=new Map();root.traverse(o=>{const k=o.userData?._sourceIndex;if(Number.isInteger(k))src.set(k,o)});
 const hall=src.get(4411), part=i=>src.get(i)?.userData?.['부위']||'';
 if(hall?.userData?.campus_id!=='H8'||!part(4020).includes('3층 위 180도')||!part(3872).includes('출입문 옆 노출콘크리트')||!part(4254).includes('받이 몸체'))throw Error('H8 exterior revision: source anchor mismatch');
 const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
 const h=(i)=>{let o=src.get(i);if(!o||o.parent!==hall)throw Error('H8 exterior revision: unexpected source '+i);return o};
 root.updateMatrixWorld(true);
 const cs=Math.cos(13*Math.PI/180),ss=Math.sin(13*Math.PI/180);
 const world=(u,v,y=0)=>new T.Vector3(-99.85+cs*u+ss*v,y,-31.10+ss*u-cs*v);
 const U=new T.Vector3(cs,0,ss),Y=new T.Vector3(0,1,0),nV=new T.Vector3(-ss,0,cs);
 const turnC=world(.3,-3.69/2),turn=new T.Matrix4().makeRotationY(Math.PI);turn.setPosition(2*turnC.x,0,2*turnC.z);
 const advance=new T.Matrix4().makeTranslation(cs*12.4,0,ss*12.4);
 const touched=[],hidden=[],visible=[];
 function transform(i,d){const o=h(i),m=o.parent.matrixWorld.clone().invert().multiply(d).multiply(o.matrixWorld);o.matrix.copy(m);o.matrix.decompose(o.position,o.quaternion,o.scale);o.updateMatrixWorld(true);touched.push(i);}
 function off(i){h(i).visible=false;hidden.push(i)}
 // Retain only the actually visible outside faces, frames, glass and hardware.
 // Duplicate vestibule floors, rear room caps, inside rear walls and furnishings
 // are not exempted from the interior exclusion. Both fixed doors stay put.
 const doors=[...range(3815,3822),3830,3839,...range(3841,3846),3851,3852,3853,3854,3860,3862,3863,3864,3867,3868,...range(3870,3874)];
 for(const i of doors){const o=h(i);o.userData._keepExterior=true;visible.push(i)}
 // 2F→3F: both retained flights reverse together around the field-facing,
 // rather than street-facing, intermediate landing. The upper run descends
 // towards the concrete return, the lower one points back towards the street.
 for(const i of [...range(3976,3989),...range(3994,4002)]) transform(i,turn);
 // 3F→field: low flight up, straight resting landing, high flight up the
 // same axis. Retain the original rise, tread surfaces, warning strips and
 // half-flight heights; do not approximate the stair with a smooth ramp.
 for(const i of range(4035,4043))transform(i,turn);
 for(const i of range(4022,4034))transform(i,advance);
 // Remove only the superseded exterior local landing, its rail pieces, blind
 // wall previously drawn at 3F instead of the intermediate landing, and the
 // overly long upper sidewalk. Do not touch field steps, drain or tactile T.
 for(const i of [...range(3972,3975),...range(3990,3993),...range(4004,4007),...range(4009,4021),4044,4050,4051,4052,...range(4053,4061),...range(4107,4110),4117,4118,...range(4130,4146)])off(i);
 const p=new T.Group();p.name='H8-west-stair-joined-landings';p.userData={exterior_review:true};
 hall.add(p);const basis=new T.Matrix4().makeBasis(U,Y,nV);basis.setPosition(world(0,0));p.matrix.multiplyMatrices(hall.matrixWorld.clone().invert(),basis);p.matrix.decompose(p.position,p.quaternion,p.scale);
 const bags=new Map();
 function donor(i,alt){let m;h(i).traverse(o=>{if(!m&&o.isMesh)m=Array.isArray(o.material)?o.material[0]:o.material});return m||new T.MeshStandardMaterial({color:alt,roughness:.89,side:T.DoubleSide})}
 const wall=donor(4051,'#a19c94'),stone=donor(4020,'#a5977f'),rail=donor(4032,'#939797'),light=donor(4044,'#e4e3dc');
 const wire=new T.MeshStandardMaterial({color:0x71736c,roughness:.84,side:T.DoubleSide});
 const gabion=new T.MeshStandardMaterial({color:0x706d61,roughness:.96,side:T.DoubleSide});
 const P=(u,v,h)=>[u,h,-v];
 function solid(tag,mat,corners){let key=tag;if(!bags.has(key))bags.set(key,{mat,pos:[],idx:[]});let b=bags.get(key),k=b.pos.length/3;b.pos.push(...corners.flat());for(const t of [[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]])b.idx.push(...t.map(x=>x+k))}
 function wedge(tag,mat,a,b,v,w,loA,loB,hiA,hiB){solid(tag,mat,[P(a,v,loA),P(b,v,loB),P(b,w,loB),P(a,w,loA),P(a,v,hiA),P(b,v,hiB),P(b,w,hiB),P(a,w,hiA)])}
 function box(tag,mat,a,b,v,w,z,t){wedge(tag,mat,a,b,v,w,z,z,t,t)}
 function railAt(tag,a,b,c,d,ya,yb){ // Straight or pitched rail with open vertical pickets
  const L=Math.hypot(b-a,d-c),r=.024,du=(b-a)/L,dv=(d-c)/L;
  const post=(u,v,z,r2,top,start)=>box(tag,rail,u-r2,u+r2,v-r2,v+r2,z+start,z+top);
  const n=Math.ceil(L/1.45),slats=Math.ceil(L/.13);
  for(let i=0;i<=n;i++){let t=i/n;post(a+t*(b-a),c+t*(d-c),ya+t*(yb-ya),.035,1.02,0)}
  for(let i=1;i<slats;i++){let t=i/slats;post(a+t*(b-a),c+t*(d-c),ya+t*(yb-ya),.011,.96,.12)}
  for(const [z0,z1] of [[.11,.146],[.96,1.01]]){let x=-dv*r,v=du*r;solid(tag,rail,[P(a-x,c-v,ya+z0),P(b-x,d-v,yb+z0),P(b+x,d+v,yb+z0),P(a+x,c+v,ya+z0),P(a-x,c-v,ya+z1),P(b-x,d-v,yb+z1),P(b+x,d+v,yb+z1),P(a+x,c+v,ya+z1)])}
 }
 // 3F broad court and the straight upper stair landing, based on 61, 62
 // and V12 22, 26, 30 and 32s. Distances use the source's two fixed 1.80m
 // stair lanes, measured-in-model doorway anchors and original floor heights.
 box('3층 발코니와 맞닿는 바깥 층참',stone,-3.34,-1.075,-3.65,-.025,7.71,7.87);
 railAt('3층 참의 거리 쪽 끝난간',-3.295,-3.295,-3.625,.03,7.87,7.87);
 railAt('3층 참의 바깥 끝난간',-3.295,-1.05,-3.625,-3.625,7.87,7.87);
 box('운동장으로 곧게 오르는 중간참',stone,5.95,7.05,-3.65,-1.85,9.95,10.11);
 for(const v of [-3.625,-1.875])railAt('운동장 직선 계단의 참 난간',5.95,7.05,v,v,10.11,10.11);
 railAt('직선 아랫구간 바깥 난간',1.65,5.95,-3.625,-3.625,7.87,10.11);
 // Outer portion of the field landing: no second floor plate beneath the
 // old turn. A long side walk keeps the field entrance clear and meets the
 // stair landing by its open side, as in the turn between V12 18 and 22s.
 box('운동장 보도와 맨 윗참을 잇는 평면',stone,11.35,13.05,-3.65,-1.88,12.19,12.35);
 box('운동장 현관 옆 서문 보도',stone,11.35,18.65,-1.88,.18,12.19,12.35);
 railAt('맨 윗참의 바깥 난간',11.35,13.05,-3.625,-3.625,12.35,12.35);
 railAt('맨 윗참이 꺾이는 끝난간',13.025,13.025,-3.625,-1.88,12.35,12.35);
 railAt('운동장 보도 바깥 난간',13.025,18.50,-1.88,-1.88,12.35,12.35);
 railAt('운동장 보도에서 급강하를 막는 끝난간',11.35,11.35,-1.85,.16,12.35,12.35);
 // Inner flight ends against the plain two-sided square return and its lamp
 // (frame 42 / still 63), not at the exposed, previously misplaced 3F wall.
 wedge('반층 안쪽 계단 옆 콘크리트 벽',wall,1.65,5.95,-.040,.10,7.67,5.43,10.35,8.15);
 box('반층 안쪽 계단 옆 콘크리트 벽',wall,5.95,7.65,-.040,.10,5.47,8.15);
 box('반층 회전참 정면 벽',wall,7.65,7.81,-1.91,.10,5.47,8.15);
 box('반층 회전참 벽등',light,7.585,7.649,-1.26,-.84,6.82,6.99);
 railAt('반층 회전참 거리 쪽 난간',7.625,7.625,-3.625,-1.91,5.63,5.63);
 railAt('2층으로 향하는 바깥 계단난간',1.65,5.95,-3.625,-3.625,3.39,5.63);
 // V12 48, 54–58s & still 64: the landing terminates at the visible low
 // stone-filled wire basket; no open slit/railing separates wall and floor.
 // Keep the original structural retaining wall and its stepped coping.
 box('2층 돌망태까지 이어지는 층참',stone,-1.075,1.65,-4.38,-3.65,3.23,3.39);
 box('2층 옹벽 아래 돌망태',gabion,-1.075,1.65,-4.377,-4.09,3.39,3.91);
 for(let i=0;i<=22;i++){let u=-1.065+i*2.704/22;box('2층 돌망태 철망',wire,u-.006,u+.006,-4.098,-4.077,3.395,3.923);box('2층 돌망태 철망',wire,u-.006,u+.006,-4.374,-4.082,3.907,3.921);}
 for(let i=0;i<=5;i++){const z=3.405+i*.10;box('2층 돌망태 철망',wire,-1.07,1.645,-4.092,-4.077,z,z+.012)}
 // A thin visible facing in this bounded central bay (not another wall
 // through the route). Ends and upper edge outside the landing stay as is;
 // exact stone/concrete boundary heights are estimates.
 box('2층 참과 마주한 노출 콘크리트 면',wall,-1.075,1.596,-4.379,-4.365,3.89,7.048);
 box('2층 참과 마주한 노출 콘크리트 면',wall,1.596,1.65,-4.379,-4.365,3.89,7.048);
 for(const u of [-1.05,1.625])railAt('2층 참과 벽 사이의 짧은 가드',u,u,-4.07,-3.625,3.39,3.39);
 for(const [name,b] of bags){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));g.setIndex(b.idx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  const o=new T.Mesh(g,b.mat);o.name='H8 · '+name;o.userData={exterior_review:true,'부위':'8호관 서문 · '+name,component_role:'survey_exterior'};p.add(o);
 }
 root.updateMatrixWorld(true);
 return root.userData[rev]={applied:true,version:16,protectedInterior:true,doorParts:visible.length,movedExteriorParts:touched.length,retiredExteriorParts:hidden.length,addedGroups:bags.size,fieldPorchUnchanged:true};
}
