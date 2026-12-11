/**
 * 6H rear between the bike rack (photo #36) and the first long stair (#37).
 * No vegetation, stairs, walk surface, racks, rails, house or main structure change.
 * Thin physical face relief anchored onto the existing stone/brick wall planes.
 * Owner 7호관에서후문가는길.mp4 19–21 s is a second view of the same material stack.
 */
const KEY='dmuV25Hall6RearWallFace';
const REF=[-67.82,112.43],S=[-.9743760753623417,.22492501808709525],N=[S[1],-S[0]];
const coords=(p)=>{let x=p.x-REF[0],n=-p.z-REF[1];return [x*S[0]+n*S[1],x*N[0]+n*N[1],p.y];};
const XYZ=(T,s,n,h)=>new T.Vector3(REF[0]+s*S[0]+n*N[0],h,-REF[1]-s*S[1]-n*N[1]);
const req={
 4680:'거치대 뒤 자연석 석축',4681:'거치대와 계단 사이 자연석 석축',
 4682:'계단 옆 자연석 석축',4686:'담장 상부 황회색 블록',
};
const palette=['#57554c','#646057','#6b6558','#777365','#514e46',
 '#a5a093','#a8a496','#9d998b','#9d9888'];
const rnd=(x)=>()=>{x=(Math.imul(1103515245,x)+12345)|0;return (x>>>0)/4294967296;};
const mix=(a,b,t)=>a+(b-a)*t;
export function apply(T,root){
 if(root.userData[KEY])return root.userData[KEY];
 try{
  root.updateMatrixWorld(true);
  const objects=new Map();root.traverse(o=>{const i=o.userData?._sourceIndex;
   if(req[i]&&!objects.has(i))objects.set(i,o);});
  for(const [i,name] of Object.entries(req)){
   const o=objects.get(+i);
   if(!o?.isMesh||o.visible===false||!o.userData['부위']?.includes(name)||!o.geometry?.attributes.position||
      o.material?.side!==T.DoubleSide)throw Error('missing double-sided wall anchor '+i);
  }
  const p=new T.Vector3(),dir=XYZ(T,0,1,0).sub(XYZ(T,0,0,0)).normalize(), ray=new T.Raycaster();
  const mat=palette.map((color,i)=>new T.MeshStandardMaterial({name:i<5?'6호관 뒤 자연석':'6호관 뒤 담 상부 벽돌',color,roughness:.98,side:T.DoubleSide}));
  const count={},append=[];
  for(const id of [4680,4681,4682,4686]){
   const o=objects.get(id),a=o.geometry.attributes.position,I=o.matrixWorld.clone().invert();
   const q=Array.from({length:a.count},(_,j)=>coords(p.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld)));
   const ext=q.reduce((l,p)=>[Math.min(l[0],p[0]),Math.max(l[1],p[0]),Math.min(l[2],p[2]),Math.max(l[3],p[2])],[Infinity,-Infinity,Infinity,-Infinity]);
   const sMin=Math.max(4.20,ext[0]+.026),sMax=Math.min(42.40,ext[1]-.026);
   if(!(sMin<sMax))throw Error('wall anchor no longer on lower route '+id);
   function face(s,h){
    ray.set(XYZ(T,s,5.92,h),dir);ray.far=3.55;
    const result=ray.intersectObject(o,false)[0];if(!result)return null;
    const n=coords(result.point)[1];
    return n>=6.08&&n<=9.40?n:null;
   }
   const b=palette.map(()=>[]),random=rnd(id*13711+4),isBrick=id===4686;
   function tri(k,a,b1,c){
    for(const [s,n,h] of [a,c,b1])b[k].push(...XYZ(T,s,n,h).applyMatrix4(I).toArray());
   }
   count[id]=0;
   if(!isBrick){
    // Staggered small rubble masonry. Depress seams between stones and
    // limit the nearest facet to <4 cm in front of the host. Existing face remains.
    let row=0;
    for(let h=ext[2]+.036;h<ext[3]-.057;h+=.246){
     row++;
     for(let s=sMin+.035+(row%2)*.122;s<sMax-.13;){
      const w=.20+random()*.185,t=.172+random()*.044,base=h+(random()-.5)*.039,mid=s+w*.49;
      const ring=[
       [s+.023,base+.034],[s+w*.20,base+.008],[s+w*.79,base+.016],
       [s+w-.017,base+t*.27],[s+w-.031,base+t*.72],
       [s+w*.75,base+t-.003],[s+w*.18,base+t*.92],[s+.013,base+t*.52]
      ];
      if(ring.every(([s1])=>s1<sMax)){
       const centerDepth=face(mid,base+t*.49);
       if(centerDepth!==null){
        const depths=ring.map(([s1,h1])=>face(s1,h1));
        // Do not invent stone beyond the edge where a stair or cap interrupts the wall.
        if(depths.every(n=>n!==null)){
         const col=(random()*5)|0,faceCtr=[mid,centerDepth-(.021+random()*.019),base+t*.51];
         const outer=ring.map(([s1,h1],k)=>[s1,depths[k]-.004,h1]);
         for(let k=0;k<outer.length;k++)tri((k===4&&col===1)?2:col,outer[k],outer[(k+1)%outer.length],faceCtr);
         count[id]++;
        }
       }
      }
      s+=w;
     }
    }
   }else{
    // Thin running bond of the photographed yellow-grey bricks. Geometry
    // follows existing planes including any steps; joints retain the host behind.
    const course=.077,bond=.27;
    for(let row=Math.floor(ext[2]/course);row<Math.ceil(ext[3]/course);row++){
     const lower=row*course+.007,upper=(row+1)*course-.007;
     for(let s=sMin-.134+(row%2)*.135;s<sMax;s+=bond){
      const x0=Math.max(s+.006,sMin),x1=Math.min(s+bond-.006,sMax);if(x1-x0<.10)continue;
      const ring=[[x0,lower],[x1,lower],[x1,upper],[x0,upper]];
      const q=ring.map(([x,z])=>face(x,z)); if(!q.every(n=>n!==null)||Math.max(...q)-Math.min(...q)>.09)continue;
      const idx=5+((random()*4)|0),p=ring.map(([s,h],i)=>[s,q[i]-.009,h]);
      tri(idx,p[0],p[1],p[2]);tri(idx,p[0],p[2],p[3]);count[id]++;
     }
    }
   }
   if(count[id]<3)throw Error('no trustworthy wall face intersections '+id);
   for(let k=0;k<b.length;k++){
    if(!b[k].length)continue;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b[k],3));
    if(b[k].some(x=>!Number.isFinite(x)))throw Error('non-finite relief '+id);
    g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    const m=new T.Mesh(g,mat[k]);m.name='6호관 뒤 자전거 거치대~긴 계단 · '+(isBrick?'벽돌담 얇은 줄눈':'자연석 낮은 돋을면');
    m.userData={_keepExterior:true,dmuV25Hall6RearWallFace:true,dmuV25VisualOnly:true,component_role:'survey_exterior'};
    append.push([o,m]);
   }
  }
  for(const [o,m] of append)o.add(m);
  root.updateMatrixWorld(true);
  return root.userData[KEY]={applied:true,sourceIds:Object.keys(req).map(Number),count,batches:append.length,
   version:'rough natural-stone / thin staggered masonry only',sRange:[4.20,42.40],
   geometryPreserved:'original wall back and shape, rail, stairs, bike rack and roof, curb, pavement and route untouched',
   evidence:'photos 33,36,37; owner Hall 7 toward back gate 19–21 s reverse section'};
 }catch(e){return {applied:false,reason:String(e?.message||e)};}
}
