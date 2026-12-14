// Walkable triangles and shell silhouettes are exported in the same metre frame as the GLB.
const cellWidth = 5;
const upTolerance = 0.015;
const bodyHeight = 1.48;
const footOffsets=[[1,0],[-1,0],[0,1],[0,-1],
  [Math.SQRT1_2,Math.SQRT1_2],[-Math.SQRT1_2,Math.SQRT1_2],
  [Math.SQRT1_2,-Math.SQRT1_2],[-Math.SQRT1_2,-Math.SQRT1_2]];

export class SpatialGrid {
  constructor() {
    this.rows = new Map();
  }
  insert(x0, z0, x1, z1, value) {
    for (let iz = Math.floor(z0/cellWidth); iz <= Math.floor(z1/cellWidth); iz++) {
      if (!this.rows.has(iz)) this.rows.set(iz, new Map());
      const row = this.rows.get(iz);
      for (let ix = Math.floor(x0/cellWidth); ix <= Math.floor(x1/cellWidth); ix++) {
        if (!row.has(ix)) row.set(ix, []);
        row.get(ix).push(value);
      }
    }
  }
  lookup(x, z) {
    return this.rows.get(Math.floor(z/cellWidth))?.get(Math.floor(x/cellWidth)) || [];
  }
}

function squaredEdgeDistance(x, z, a, b) {
  const dx = b[0]-a[0], dz = b[1]-a[1];
  const length2 = dx*dx + dz*dz;
  const t = length2 ? Math.max(0, Math.min(1, ((x-a[0])*dx+(z-a[1])*dz)/length2)) : 0;
  return (x-a[0]-t*dx)**2 + (z-a[1]-t*dz)**2;
}

export function footprintIntersects(x, z, radius, poly) {
  let inside = false;
  for (let i=0, j=poly.length-1; i<poly.length; j=i++) {
    const a=poly[i], b=poly[j];
    if (squaredEdgeDistance(x,z,a,b) <= radius*radius) return true;
    if ((a[1]>z) !== (b[1]>z) && x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) inside=!inside;
  }
  return inside;
}

function average(poly) {
  let x=0,z=0;
  for (const v of poly) { x+=v[0]; z+=v[1]; }
  return [x/poly.length,z/poly.length];
}

function walkDataFromMeshes(THREE, campusRoot, meshes, footprintData) {
  const raw={v:[], f:[], solids:[], unit:1, sections:[], halls:{}, starts:{}};
  for (const [id,record] of Object.entries(footprintData?.buildings || {})) {
    const poly=record.polygon?.map(([x,y])=>[x,-y]);
    if (!poly?.length) continue;
    const key=id.toLowerCase();
    if (!/^h[2-8]$/.test(key)) continue;
    raw.halls[key]=poly;
    raw.solids.push([-150,300,poly]);
  }
  campusRoot?.updateMatrixWorld(true);
  const v=new THREE.Vector3();
  for (const m of meshes || []) {
    if(m.userData.survey_door_leaf!=null||m.parent?.userData.survey_door_leaf!=null)continue;
    const n=m.name+' '+(m.userData['부위'] || '');
    const group=m.userData.groupKey;
    const floor=group==='land' && /지면|축구장.인조잔디|농구장.청색.바닥/.test(n)
      || group==='site' && /바닥과.녹지|잔디.경계석|잔디.사이.보행로/.test(n)
      || ['hq','lib'].includes(group) && /세.단.돌계단|현관.참|문턱/.test(n);
    const shell=['shell_proxy','footprint_shell','removable_door_backing','door_leaf'].includes(m.userData.entryRole || m.userData.component_role);
    if (!floor && !shell) continue;
    const p=m.geometry.getAttribute('position'), idx=m.geometry.index;
    const vertices=[];
    for (let i=0;i<p.count;i++) {
      v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
      vertices.push([v.x,v.y,v.z]);
    }
    const yvalues=vertices.map(pt=>pt[1]);
    let low=Infinity,high=-Infinity;
    for (const y of yvalues) {low=Math.min(low,y); high=Math.max(high,y);}
    const base=raw.v.length, start=raw.f.length;
    if (floor) for (const pt of vertices) raw.v.push(pt);
    for (let i=0;i<(idx?idx.count:p.count);i+=3) {
      const t=[0,1,2].map(k=>idx?idx.getX(i+k):i+k);
      if (floor) raw.f.push(t.map(j=>j+base));
      if (shell && t.every(j=>vertices[j][1]<low+.025)) {
        raw.solids.push([low,high,t.map(j=>[vertices[j][0],vertices[j][2]])]);
      }
    }
    if (floor) raw.sections.push([start,raw.f.length,group,/축구장.인조잔디/.test(n)?'pitch':'ground']);
  }
  return raw;
}

export function createWalkSurface({THREE, campusRoot, meshes, collisionData, terraceSolids=[]}) {
  const data=collisionData?.version===1 ? collisionData : walkDataFromMeshes(THREE,campusRoot,meshes,collisionData);
  const groundGrid=new SpatialGrid(), roofGrid=new SpatialGrid(), canopyGrid=new SpatialGrid(), obstacles=new SpatialGrid(), triangles=[];
  const vertices=data.v.map(p=>p.map(v=>v*data.unit));
  let sectionIndex=0;
  for (let i=0;i<data.f.length;i++) {
    const [a,b,c]=data.f[i].map(j=>vertices[j]);
    const bx=b[0]-a[0], bz=b[2]-a[2], cx=c[0]-a[0], cz=c[2]-a[2];
    const determinant=bx*cz-bz*cx;
    if (Math.abs(determinant)<.00002) continue;
    const slopeX=((b[1]-a[1])*cz-(c[1]-a[1])*bz)/determinant;
    const slopeZ=(bx*(c[1]-a[1])-cx*(b[1]-a[1]))/determinant;
    while (sectionIndex<data.sections.length && i>=data.sections[sectionIndex][1]) sectionIndex++;
    const [, ,group,kind]=data.sections[sectionIndex] || [0,0,'land','ground'];
    if (kind!=='canopy' && slopeX*slopeX+slopeZ*slopeZ>3.01) continue;
    const tri={x:a[0],y:a[1],z:a[2],bx,bz,cx,cz,det:determinant,slopeX,slopeZ,group,kind,
               midX:(a[0]+b[0]+c[0])/3,midZ:(a[2]+b[2]+c[2])/3};
    const grid=kind==='canopy'?canopyGrid:kind==='roof'?roofGrid:groundGrid;
    if(grid===groundGrid)triangles.push(tri);
    const pad=kind==='canopy'?.30:.001;
    grid.insert(Math.min(a[0],b[0],c[0])-pad,Math.min(a[2],b[2],c[2])-pad,
                Math.max(a[0],b[0],c[0])+pad,Math.max(a[2],b[2],c[2])+pad,tri);
  }
  for (const [bottom,top,polygon,surface] of [...data.solids,...terraceSolids]) {
    if (!polygon?.length) continue;
    const xp=polygon.map(v=>v[0]), zp=polygon.map(v=>v[1]);
    // Padding covers a capsule at a neighbouring spatial cell without a second lookup.
    obstacles.insert(Math.min(...xp)-1.5,Math.min(...zp)-1.5,Math.max(...xp)+1.5,Math.max(...zp)+1.5,
                     {bottom,top,polygon,surface});
  }

  function triangleHeight(t,x,z) {
    const dx=x-t.x,dz=z-t.z;
    const u=(dx*t.cz-dz*t.cx)/t.det, v=(t.bx*dz-t.bz*dx)/t.det;
    if (u<-.000015 || v<-.000015 || u+v>1.000015) return null;
    return t.y+dx*t.slopeX+dz*t.slopeZ;
  }

  function surfaceHeight(grid,x,z,ceilingY,group,best=null) {
    for (const t of grid.lookup(x,z)) {
      if (group && t.group!==group) continue;
      const y=triangleHeight(t,x,z);
      if (y!==null && y<=ceilingY+upTolerance && (best===null || y>best)) best=y;
    }
    return best;
  }

  function height(x,z,ceilingY=Infinity,group=null) {
    const ground=surfaceHeight(groundGrid,x,z,ceilingY,group);
    const roof=surfaceHeight(roofGrid,x,z,ceilingY,group,ground);
    return surfaceHeight(canopyGrid,x,z,ceilingY,group,roof);
  }

  function bodyHit(x,z,low,high,radius,footY=null) {
    for (const o of obstacles.lookup(x,z)) {
      if (high<=o.bottom+.003 || low>=o.top-.003) continue;
      // A capsule may overlap the nose of the neighbouring tread before its
      // centre reaches that tread. Use the same step height as player physics.
      if (footY!==null && o.surface==='step' && o.top<=footY+.4+upTolerance) continue;
      if (footprintIntersects(x,z,radius,o.polygon)) return true;
    }
    return false;
  }

  function blocked(x,z,footY,radius=.3,grounded=true) {
    // Only a grounded walker can step up a lip. In flight the whole body
    // must clear the roof edge before moving above it.
    const bottom=grounded?footY+.09:footY;
    return bodyHit(x,z,bottom,footY+bodyHeight,radius,grounded?footY:null);
  }

  // From above, the tops of closed building volumes also support the player.
  function landingHeight(x,z,footY,radius,step=0) {
    const limit=footY+step;
    let floor=surfaceHeight(groundGrid,x,z,limit,null);
    floor=surfaceHeight(roofGrid,x,z,limit,null,floor);
    if(canopyGrid.lookup(x,z).length){
      const crown=surfaceHeight(canopyGrid,x,z,limit,null);
      if(crown!==null && (floor===null||crown>floor))floor=crown;
      else{
        // Leaves can have gaps narrower than Donggrae's feet. Use actual
        // nearby foliage only within the contact disk, never span entire trees.
        const reach=Math.min(.20,radius);
        for(const [dx,dz] of footOffsets){
          floor=surfaceHeight(canopyGrid,x+dx*reach,z+dz*reach,limit,null,floor);
        }
      }
    }
    for(const solid of obstacles.lookup(x,z)){
      if(solid.top>footY+upTolerance || (floor!==null&&solid.top<=floor))continue;
      if(footprintIntersects(x,z,radius,solid.polygon))floor=solid.top;
    }
    return floor;
  }

  function limitAscent(x,z,footY,nextY,radius) {
    let limit=nextY;
    for(const solid of obstacles.lookup(x,z)){
      const below=solid.bottom-bodyHeight;
      if(below<footY-upTolerance || below>=limit)continue;
      if(footprintIntersects(x,z,radius,solid.polygon))limit=Math.max(footY,below);
    }
    // Some rendered glass awnings consist of a single sheet without a volume.
    for(const t of roofGrid.lookup(x,z)){
      const roof=triangleHeight(t,x,z);
      if(roof===null)continue;
      const below=roof-bodyHeight;
      if(below>=footY-.001 && below<limit)limit=Math.max(footY,below);
    }
    return limit;
  }

  function cameraDistance(origin,dir,desired) {
    const step=.14;
    const count=Math.max(1,Math.ceil(desired/step));
    for (let i=1;i<=count;i++) {
      const d=desired*i/count,x=origin.x+dir.x*d,y=origin.y+dir.y*d,z=origin.z+dir.z*d;
      // A roof or crown over the camera does not intersect the camera ray.
      const floor=surfaceHeight(groundGrid,x,z,Math.max(origin.y,y)+.18,null);
      if (bodyHit(x,z,y-.08,y+.08,.11) || (floor!==null && y<floor+.16)) {
        return Math.max(.06,desired*(i-1)/count-.03);
      }
    }
    return desired;
  }

  const starts=new Map();
  const fixed={main:[56.537,12.92,-35.50,-1.52],field:[-117.86,12.4,-70.32,Math.PI/2],...data.starts};
  function stable(x,z,limit=Infinity) {
    const y=surfaceHeight(groundGrid,x,z,limit,null);
    if (y===null || blocked(x,z,y,.47)) return null;
    for (const [dx,dz] of [[.38,0],[-.38,0],[0,.38],[0,-.38]]) {
      const nearY=surfaceHeight(groundGrid,x+dx,z+dz,y+.45,null);
      if (nearY===null || Math.abs(nearY-y)>.44) return null;
    }
    return y;
  }
  function spawn(requested='main') {
    let key=String(requested||'main').toLowerCase();
    if (['all','allcampus','hq','site','yard','road','entrance','link','statue','gate'].includes(key)) key='main';
    if (!(key in fixed) && !(key in data.halls)) return null;
    if (starts.has(key)) return starts.get(key) ? {...starts.get(key)} : null;
    const area=key in fixed?key:'main';
    const footprint=data.halls[key];
    const target=average(footprint || [[0,0]]);
    const marker=fixed[key];
    let result=null;
    if (marker) {
      const [x,expectedY,z,yaw]=marker,y=stable(x,z,expectedY+.40);
      if (y!==null && Math.abs(y-expectedY)<.45) result={x,y,z,yaw,area};
    }
    // Additional named starts are surveyed outdoor arrivals. If a gate is
    // blocked, a remote triangle across the building is not a valid substitute.
    if (!result && (!marker || key==='main' || key==='field')) {
      let best=Infinity;
      const hasTarget=Boolean(footprint);
      for (const t of triangles) {
        if (key==='field' && t.kind!=='pitch') continue;
        const {midX:x,midZ:z}=t;
        const dx=target[0]-x,dz=target[1]-z;
        // Large open triangles can cover the entire square. Seed each declared
        // spawn independently of tessellation, then use centres only as fallback.
        let score=(x-(marker?.[0] || 0))**2+(z-(marker?.[2] || 0))**2;
        if (hasTarget) {
          const edgeDist=Math.sqrt(Math.min(...footprint.map((a,j)=>
            squaredEdgeDistance(x,z,a,footprint[(j+1)%footprint.length]))));
          score=(edgeDist-6)**2+.047*(dx*dx+dz*dz);
        }
        if (score>=best) continue;
        const y=stable(x,z);
        if (y===null) continue;
        result={x,y,z,yaw:hasTarget?Math.atan2(dx,-dz):marker?.[3] || 0,area};
        best=score;
      }
    }
    starts.set(key,result);
    return result ? {...result} : null;
  }
  function addSwingingGate(solid,hinge,maxReach){
    // Keep the same collider in all cells touched by its sweep as the leaf turns.
    const pad=maxReach+1.5;
    obstacles.insert(hinge.x-pad,hinge.z-pad,hinge.x+pad,hinge.z+pad,solid);
  }
  function nearestGround(x,z,expected,reach){
    let best=null,cost=Infinity;
    for(let r=0;r<=reach;r+=.42){
      const n=r===0?1:Math.ceil(2*Math.PI*r/.52);
      for(let i=0;i<n;i++){
        const a=2*Math.PI*i/n,px=x+r*Math.cos(a),pz=z+r*Math.sin(a);
        const y=stable(px,pz,expected+1.45);
        if(y===null||Math.abs(y-expected)>1.45)continue;
        const score=r+1.2*Math.abs(y-expected);
        if(score<cost){best={x:px,y,z:pz};cost=score;}
      }
      if(r+.42>=cost)break;
    }
    return best;
  }
  return {height,blocked,landingHeight,limitAscent,spawn,nearestGround,hasArea:area=>spawn(area)!==null,cameraDistance,addSwingingGate};
}
