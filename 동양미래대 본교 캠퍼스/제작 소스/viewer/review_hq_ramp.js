import spec from './hq_plaza_ramp_photo.json' with {type:'json'};

const base=spec.base, [x0,x1,y0,y1,high,low]=spec.deck;
const [b0,b1,j0,j1,bTop,cTop]=spec.separator;
const snap=(x)=>Math.round(x*1e7)/1e7;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const zAt=y=>high+(low-high)*clamp((y-y0)/(y1-y0),0,1);
const onRail=(rail,y)=>rail[0][2]+(rail[1][2]-rail[0][2])*(y-rail[0][1])/(rail[1][1]-rail[0][1]);
const clean=name=>String(name||'').replace(/[\s_]+/g,'');
const hasName=(o,label)=>clean(o.name)===clean(label);
const sourceMeshes=o=>{const out=[];o.traverse(c=>{if(c.isMesh) out.push(c);});return out;};

function clipWithValues(poly,x,between) {
  const out=[];
  for (let i=0;i<poly.length;i++) {
    const a=poly[i],b=poly[(i+1)%poly.length],ina=x(a)<=x0+1e-7,inb=x(b)<=x0+1e-7;
    if (ina) out.push(a);
    if (ina!==inb) out.push(between(a,b,(x0-x(a))/(x(b)-x(a))));
  }
  return out;
}

// Restrict the legacy stairs at the photographed seam, keeping existing
// material assignments, UVs and normals on the remaining stair width.
function trimStairMesh(T,mesh) {
  const old=mesh.geometry,names=Object.keys(old.attributes), p=old.attributes.position;
  const point=new T.Vector3();
  const xs=Array.from({length:p.count},(_,i)=>point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).x);
  if (Math.max(...xs)<=x0+1e-7) return false;
  const records=xs.map((x,i)=>({x,values:names.map(n=>Array.from({length:old.attributes[n].itemSize},
    (_,k)=>old.attributes[n].getComponent(i,k)))}));
  const buffers=names.map(()=>[]),indices=old.index, total=indices?.count??p.count;
  const geom=new T.BufferGeometry();
  for (let j=0;j<total;j+=3) {
    const list=[0,1,2].map(k=>records[indices?indices.getX(j+k):j+k]);
    const clipped=clipWithValues(list,a=>a.x,(a,b,t)=>({x:x0,values:a.values.map((v,k)=>
      v.map((s,m)=>s+(b.values[k][m]-s)*t))}));
    for (let k=1;k+1<clipped.length;k++) for (const row of [clipped[0],clipped[k],clipped[k+1]]) {
      row.values.forEach((v,n)=>buffers[n].push(...v));
    }
  }
  names.forEach((n,i)=>geom.setAttribute(n,new T.Float32BufferAttribute(buffers[i],old.attributes[n].itemSize)));
  geom.computeBoundingBox();geom.computeBoundingSphere();
  mesh.geometry=geom;
  mesh.userData.hq_ramp_stair_cut=true;
  return true;
}

function rampDeck(T,xa,xb,ya,yb,raise=0) {
  // Clear top surface, two side cheeks and a toe face. Normals point outward.
  const a=[xa,zAt(ya)+raise,-ya],b=[xb,zAt(ya)+raise,-ya],
        c=[xb,zAt(yb)+raise,-yb],d=[xa,zAt(yb)+raise,-yb];
  const below=p=>[p[0],base,p[2]];
  const aa=below(a),bb=below(b),cc=below(c),dd=below(d);
  const faces=[[a,b,c,d],[aa,bb,b,a],[dd,cc,bb,aa],[bb,cc,c,b],[cc,dd,d,c],[dd,aa,a,d]];
  const p=[],uv=[];
  for (let fi=0;fi<faces.length;fi++) {
    const f=faces[fi];
    for(const i of [0,1,2,0,2,3]) {
      const [x,y,z]=f[i];p.push(x,y,z);
      uv.push(fi===0||fi===2?x/.6:(fi===1||fi===4?x:-z)/.6,fi===0||fi===2?-z/.6:y/.6);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

export function addHqPlazaRamp(T,model) {
  let baked=false,rampVisible=false;
  const roots=[],stairs=[],landings=[],metals=[];
  model.traverse(o=>{
    if (o.userData.photo_hq_ramp===spec.id||o.name===spec.id) {
      baked=true;
      if(o.userData.component_role==='walk_surface') rampVisible=true;
    }
    if(!o.isMesh&&o.userData.campus_id==='HQ')roots.push(o);
    if(hasName(o,spec.stairs))stairs.push(o);
    if(hasName(o,spec.landing))landings.push(o);
    if(o.isMesh&&hasName(o,'차양 보 위쪽 덧판'))metals.push(o.material);
  });
  if(baked)return rampVisible;
  if(roots.length!==1||stairs.length!==1||landings.length!==1||metals.length!==1)return false;
  model.updateMatrixWorld(true);
  const stair=stairs[0],root=roots[0],landing=landings[0];
  const q=new T.Box3().setFromObject(stair),l=new T.Box3().setFromObject(landing);
  const meshes=sourceMeshes(stair);
  if(!meshes.length||meshes.some(m=>Array.isArray(m.material)||m.geometry.groups.length>1)
    ||Math.abs(q.min.x-51.76)>.025||Math.abs(q.max.x-62.403)>.025
    ||Math.abs(q.min.z+31.118)>.025||Math.abs(q.max.z+30.128)>.025
    ||Math.abs(l.max.y-high)>.025||Math.abs(l.min.z+y0)>.025)return false;
  const stone=sourceMeshes(landing)[0]?.material;
  if(!stone||Array.isArray(stone))return false;
  const group=new T.Group();group.name=spec.id;
  group.userData={photo_hq_ramp:spec.id,estimate:true};
  const add=(name,geometry,mat,role='facade_detail')=>{
    const m=new T.Mesh(geometry,mat);
    m.name=name;
    m.userData={photo_hq_ramp:spec.id,component_role:role,estimate:true};
    group.add(m);
    return m;
  };
  add('대학본부 현관 옆 경사면',rampDeck(T,x0,x1,y0,y1),stone,'walk_surface');
  add('경사로 벽 쪽 돌 턱',rampDeck(T,62.397,62.484,y0,y1,.048),stone);
  add('경사로 낮은 돌 턱',rampDeck(T,x0,x0+.092,32.03,y1,.045),stone);
  const box=(name,xa,xb,ya,yb,za,zb)=>{
    const m=add(name,new T.BoxGeometry(xb-xa,zb-za,yb-ya),stone,'walk_fixture');
    m.position.set((xa+xb)/2,(za+zb)/2,-(ya+yb)/2);
    return m;
  };
  box('계단과 경사로 사이 돌 칸막이',b0,b1,j0,j1,base,bTop);
  box('돌 칸막이 윗면 돌',b0-.022,b1+.022,j0-.018,j1+.025,bTop,cTop);
  const vector=([x,y,z])=>new T.Vector3(x,z,-y);
  function tube(name,p,q,r=spec.railRadius) {
    const a=vector(p),b=vector(q),line=b.clone().sub(a);
    const m=add(name,new T.CylinderGeometry(r,r,line.length(),10),metals[0]);
    m.position.copy(a).addScaledVector(line,.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),line.normalize());
  }
  tube('벽 고정 경사 난간',...spec.wallRail);
  tube('계단 쪽 독립 경사 난간',...spec.freeRail);
  for(const y of spec.brackets){
    const h=onRail(spec.wallRail,y);
    tube('벽 난간 짧은 지지', [62.483,y,h-.08],[62.340,y,h-.025],.016);
  }
  for(const y of spec.posts)
    tube('경사로 독립 난간 세로지지',[60.98,y,zAt(y)],[60.98,y,onRail(spec.freeRail,y)],.018);
  for(const m of meshes)trimStairMesh(T,m);
  group.applyMatrix4(root.matrixWorld.clone().invert());
  root.add(group);
  return true;
}

// Viewer using the legacy compact JSON needs the same stair seam and slope as
// the native export. Preserve every triangle and obstacle outside this patch.
export function alignHqPlazaRampCollision(data,rampApplied) {
  if(!rampApplied||data?.version!==1||data.hqPlazaRamp===spec.id)return data;
  const u=data.unit;
  if(!Number.isFinite(u)||u<=0)return data;
  const existing = data.sections.some(([start,end,group])=>group==='hq'&&
    data.f.slice(start,end).some(ids=>ids.every(i=>{
      const [x,h,z]=data.v[i].map(n=>n*u);
      return x>=x0-.015&&x<=x1+.015&&-z>=y0-.015&&-z<=y1+.015&&Math.abs(h-zAt(-z))<.012;
    })&&Math.max(...ids.map(i=>data.v[i][2]*u))-Math.min(...ids.map(i=>data.v[i][2]*u))>2.5));
  if(existing)return data;
  const verts=data.v.slice(),faces=[],sections=[],newIds=new Map();
  const id=point=>{
    // Compact clients accept fractional source units: preserve the exact
    // slope-to-landing junction instead of rounding neighbouring endpoints.
    const key=point.map(snap).join(',');
    if(!newIds.has(key)){newIds.set(key,verts.length);verts.push(point.map(n=>n/u));}
    return newIds.get(key);
  };
  for (const [start,end,group,kind] of data.sections) {
    const first=faces.length;
    for(let i=start;i<end;i++){
      const rel=data.f[i],p=rel.map(j=>data.v[j].map(n=>n*u));
      const nearStairs=group==='hq'&&kind==='ground'&&p.every(([x,h,z])=>
        x>=51.74&&x<=62.425&&h>=12.90&&h<=13.53&&z>=-31.139&&z<=-30.115);
      if(!nearStairs||!p.some(q=>q[0]>x0)){faces.push(rel);continue;}
      const poly=clipWithValues(p.map((q,k)=>({p:q,k:rel[k]})),a=>a.p[0],(a,b,t)=>
        ({p:a.p.map((x,k)=>x+(b.p[k]-x)*t),k:null}));
      const ix=poly.map(q=>q.k??id(q.p));
      for(let k=1;k+1<ix.length;k++)faces.push([ix[0],ix[k],ix[k+1]]);
    }
    if(faces.length>first)sections.push([first,faces.length,group,kind]);
  }
  const rs=faces.length, d=[[x0,high,-y0],[x1,high,-y0],[x1,low,-y1],[x0,low,-y1]].map(id);
  faces.push([d[0],d[1],d[2]],[d[0],d[2],d[3]]);
  sections.push([rs,faces.length,'hq','ground']);
  const solid=(a,b,c,d,j,k)=>[j,k,[[a,-c],[b,-c],[b,-d],[a,-d]]];
  const rails=[
    solid(b0-.022,b1+.022,j0-.018,j1+.025,base,cTop),
    solid(60.947,61.013,29.49,34.36,base,14.435),
    solid(62.312,62.482,29.78,34.48,base,14.435)
  ];
  return {...data,v:verts,f:faces,sections,solids:[...data.solids,...rails],hqPlazaRamp:spec.id};
}
