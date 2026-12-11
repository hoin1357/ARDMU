// Hall 8 exterior only. p61–64, p68; V12 22–32, 42, 52, 60–74s.
// Keep the surveyed-in-model tread surfaces, not an additional decal/layer.
// Each face certificate below is for the immutable v35 merged GLB in v41.
// Native front lip shells collapse at export precision and several old yellow strips sink into the tread.
import {Vector3,BufferGeometry,BufferAttribute,Float32BufferAttribute,Mesh,MeshStandardMaterial,Color} from 'three';
const C=Math.cos(13*Math.PI/180), S=Math.sin(13*Math.PI/180);
const U=p=>(p.x+99.85)*C+(p.z+31.1)*S, V=p=>(p.x+99.85)*S-(p.z+31.1)*C;
const phases=[
 // native tread tops (two triangles), matching twelve-triangle collapsed nose blocks,
 // golden strips at the first and last tread (already present in source), local origin, lane, heights.
 [3832,3536,4621,4633,24,-10.09,-2.65,-2.75,-.588,3.076],
 [4120,4136,4645,4657,2,-1.67,-1.075,-2.75,3.236,3.396],
 [2176,2336,4525,4537,14,5.95,1.65,-.94,5.788,7.868],
 [2512,2672,4549,4561,14,1.65,5.95,-2.75,3.548,5.636],
 [3196,3356,4597,4609,14,1.65,5.95,-2.75,8.028,10.108],
 [2860,3020,4573,4585,14,7.05,11.35,-2.75,10.276,12.356]
];
const certificateFail=s=>{throw Error('H8 exterior stair finish source mismatch: '+s);};
const localWorld=(m,i)=>new Vector3().fromBufferAttribute(m.geometry.getAttribute('position'),m.geometry.index.getX(i)).applyMatrix4(m.matrixWorld);
const tri=(m,t)=>[0,1,2].map(k=>localWorld(m,t*3+k));
const flat=ps=>Math.max(...ps.map(p=>p.y))-Math.min(...ps.map(p=>p.y));
const bounds=(ps,f)=>[Math.min(...ps.map(f)),Math.max(...ps.map(f))];
const area=(a,b,c)=>new Vector3().subVectors(b,a).cross(new Vector3().subVectors(c,a)).length()*.5;
function kill(m,faces){const g=m.geometry,idx=g.index.array.slice();for(const t of faces)idx[3*t+1]=idx[3*t+2]=idx[3*t];const out=g.clone();out.setIndex(new BufferAttribute(idx,1));m.geometry=out;}
export function applyHall8StairFinish(model){
 if(model.userData.h8StairFinishV42)return model.userData.h8StairFinishV42;
 model.updateMatrixWorld(true);
 const ext=model.getObjectByName('DMU_EXTERIOR');const stone=ext?.getObjectByName('exterior_204_192_180@1'),gold=ext?.getObjectByName('exterior_240_192_72@1');
 if(!stone?.geometry.index||!gold?.geometry.index)certificateFail('meshes');
 const before=new Set,oldgold=new Set,pos=[],col=[];let nTreads=0,nGold=0,below=0,nGrooved=0,coplanar=0,areaIn=0,areaOut=0,maxCornerDelta=0;
 const gp=ext.matrixWorld.clone().invert();
 for(const [top0,lip0,yellow0,yellow1,n,a,b,vc,low,hi] of phases){
  const du=(b-a)/n;
  for(let i=0;i<n;i++){
   const t=top0+i*12,l=lip0+i*12,yg=i===0?yellow0:i===n-1?yellow1:null;
   const left=a+i*du,next=left+du,center=(left+next)*.5;
   let native=[...tri(stone,t),...tri(stone,t+1)],p=[];
   for(const x of native)if(!p.some(v=>v.distanceToSquared(x)<1e-10))p.push(x);
   if(p.length!==4||flat(p)>.0003)certificateFail('top corners '+t);
   const y=p[0].y,w=bounds(p,V),u=bounds(p,U);
   if(Math.abs(y-(low+(hi-low)*i/(n-1)))>.021||Math.abs((w[0]+w[1])/2-vc)>.01||Math.abs((u[0]+u[1])/2-center)>.010||Math.abs((w[1]-w[0])-1.80)>.02||Math.abs((u[1]-u[0])-Math.abs(du))>.015)certificateFail('top position '+t);
   p.sort((x,z)=>Math.sign(du)*(U(x)-U(z)));let F=p.slice(0,2).sort((x,z)=>V(x)-V(z)),B=p.slice(2).sort((x,z)=>V(x)-V(z));
   before.add(t);before.add(t+1);nTreads++;
   // Only the native duplicate lips on top of this specific tread are retired. Verify both
   // physical positions and their seat on the native top, for every one of the 12 faces.
   const srcLip=[];for(let j=l;j<l+12;j++)srcLip.push(...tri(stone,j));
   const verify=(ps,label)=>{
    if(ps.some(o=>Math.abs(o.y-y)>.018||Math.abs(V(o)-vc)>.917||Math.abs(U(o)-left)>.071)||bounds(ps,U)[1]-bounds(ps,U)[0]>.066)certificateFail(label);
   };verify(srcLip,'lip '+l);if(flat(srcLip)<.0003)coplanar++;
   for(let j=l;j<l+12;j++)before.add(j);
   if(yg!==null){const points=[];for(let j=yg;j<yg+12;j++)points.push(...tri(gold,j));verify(points,'strip '+yg);const maxH=Math.max(...points.map(x=>x.y));if(maxH<y-.0005)below++;for(let j=yg;j<yg+12;j++)oldgold.add(j);nGold++;}else nGrooved++;
   const nativeArea=area(...native.slice(0,3))+area(...native.slice(3,6));areaIn+=nativeArea;
   // Coplanar, edge-connected colour regions on the original plane. No overlap, no polygon offset.
   const paint=(a,b,v0,v1,color)=>{
    const at=(s,v)=>{const l=F[0].clone().lerp(B[0],s),r=F[1].clone().lerp(B[1],s);return l.lerp(r,v);};
    const corners=[at(a,v0),at(b,v0),at(b,v1),at(a,v1)];
    for(const ix of [[0,1,2],[0,2,3]]){let [x,y,z]=ix.map(k=>corners[k]);const cross=y.clone().sub(x).cross(z.clone().sub(x));if(cross.y<0)[y,z]=[z,y];areaOut+=area(x,y,z);for(const wp of [x,y,z]){const lp=wp.clone().applyMatrix4(gp);pos.push(lp.x,lp.y,lp.z);col.push(color.r,color.g,color.b);}}
   };
   const depth=Math.abs(du),normal=new Color(0xbdb5a6),groove=new Color(0x786e61),golden=new Color(0xd1a342);
   const ranges=yg!==null?[[0,.012,normal],[.012,.054,golden],[.054,depth,normal]]:[[0,.012,normal],[.012,.017,groove],[.017,.022,normal],[.022,.027,groove],[.027,.032,normal],[.032,.037,groove],[.037,depth,normal]];
   for(const [aa,bb,m] of ranges)if(m===golden){const margin=.035/(w[1]-w[0]);paint(aa/depth,bb/depth,0,margin,normal);paint(aa/depth,bb/depth,margin,1-margin,m);paint(aa/depth,bb/depth,1-margin,1,normal);}else paint(aa/depth,bb/depth,0,1,m);
   for(const x of [...F,...B])maxCornerDelta=Math.max(maxCornerDelta,Math.min(...native.map(v=>v.distanceTo(x))));
  }
 }
 if(nTreads!==82||nGold!==12||nGrooved!==70||before.size!==1148||oldgold.size!==144||Math.abs(areaIn-areaOut)>1e-6)certificateFail('aggregate / area');
 // Transactional: no source is touched before all certificates and coverage checks above pass.
 kill(stone,before);kill(gold,oldgold);
 const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(pos,3));geo.setAttribute('color',new Float32BufferAttribute(col,3));geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 const mesh=new Mesh(geo,new MeshStandardMaterial({vertexColors:true,roughness:.94}));mesh.name='H8_west_stone_nosings_v42';ext.add(mesh);
 return model.userData.h8StairFinishV42={applied:true,nTreads,nGold,nGrooved,retiredStoneTriangles:before.size,retiredGoldTriangles:oldgold.size,collapsedLips:coplanar,buriedNativeGold:below,addedTriangles:pos.length/9,areaBefore:areaIn,areaAfter:areaOut,maxCornerDelta};
}
