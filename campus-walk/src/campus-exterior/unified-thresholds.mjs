// Only reprocess primitives intersecting a registered walkable door. Bounded polygon
// clipping, not entire-mesh or centroid deletion; wall panels and windows outside
// the leaf rectangle retain their original material, topology and positions.
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],A=n=>Math.ceil(n/4)*4, EXT='EXT_meshopt_compression', K='KHR_mesh_quantization';
const types={5120:[1,'readInt8','writeInt8'] ,5121:[1,'readUInt8','writeUInt8'],5122:[2,'readInt16LE','writeInt16LE'],5123:[2,'readUInt16LE','writeUInt16LE'],5125:[4,'readUInt32LE','writeUInt32LE'],5126:[4,'readFloatLE','writeFloatLE']},dims={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const mul=(a,b)=>Array.from({length:16},(_,i)=>{const col=i>>2,r=i%4;return a[r]*b[4*col]+a[4+r]*b[4*col+1]+a[8+r]*b[4*col+2]+a[12+r]*b[4*col+3];});
const tra=v=>I.map((q,i)=>i>=12&&i<=14?v[i-12]:q);
function local(n){
 if(n.matrix)return n.matrix;const [x,y,z,w]=n.rotation||[0,0,0,1], [a,b,c]=n.scale||[1,1,1],[tx,ty,tz]=n.translation||[0,0,0];
 return [(1-2*(y*y+z*z))*a,(2*x*y+2*z*w)*a,(2*x*z-2*y*w)*a,0,(2*x*y-2*z*w)*b,(1-2*(x*x+z*z))*b,(2*y*z+2*x*w)*b,0,(2*x*z+2*y*w)*c,(2*y*z-2*x*w)*c,(1-2*(x*x+y*y))*c,0,tx,ty,tz,1];
}
const xyz=(m,x,y,z)=>[x*m[0]+y*m[4]+z*m[8]+m[12],x*m[1]+y*m[5]+z*m[9]+m[13],x*m[2]+y*m[6]+z*m[10]+m[14]];
function worlds(j,base=I){const res=[];function visit(i,p){const m=mul(p,local(j.nodes[i]));res[i]=m;for(const c of j.nodes[i].children||[])visit(c,m);}for(const n of j.scenes[j.scene??0].nodes)visit(n,base);return res;}
const point=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
function leavesOf(d){if(!Array.isArray(d.leaves)||d.leaves.length===0)throw Error('Door missing accepted leaves: '+d.id);return d.leaves;}
export function doorCuts(doors,statics=[]){
 const res=[],names=new Set(),ids=new Set();
 const compile=(d,l,name,asset,options)=>{
   const opt={...d,...l,...options},h=l.hinge,e=l.end,dx=e[0]-h[0],dz=e[2]-h[2],w=Math.hypot(dx,dz);
   if(w<.35||w>5||Math.abs(h[1]-e[1])>.06||opt.top-h[1]<1.6||opt.top-h[1]>4.8)throw Error('Unreasonable threshold dimensions '+name);
   const ax=dx/w,az=dz/w,nx=-az,nz=ax,pad=opt.cutPadding??.014,depth=opt.cutDepth??.68,minus=opt.cutMinus??depth/2,plus=opt.cutPlus??depth/2;
   if(![minus,plus,pad].every(x=>Number.isFinite(x)&&x>=0)||minus>3||plus>3||pad>.22)throw Error('Unbounded cut '+name);
   const lo=h[1]+(opt.cutSill??.016),hi=opt.top+(opt.cutHead??.008);
   const bounds=[Infinity,lo,Infinity,-Infinity,hi,-Infinity];for(const s of [-pad,w+pad])for(const t of [-minus,plus]){const x=h[0]+s*ax+t*nx,z=h[2]+s*az+t*nz; bounds[0]=Math.min(bounds[0],x);bounds[2]=Math.min(bounds[2],z);bounds[3]=Math.max(bounds[3],x);bounds[5]=Math.max(bounds[5],z);}
   const dh=h[0]*ax+h[2]*az,dn=h[0]*nx+h[2]*nz;
   res.push({name,assets:[asset],onlyNodes:opt.onlyNodes,bounds,planes:[[ax,0,az,-dh+pad],[-ax,0,-az,dh+w+pad],[nx,0,nz,-dn+minus],[-nx,0,-nz,dn+plus],[0,1,0,-lo],[0,-1,0,hi]]});
 };
 for(const d of doors){
  if(!d.id||ids.has(d.id))throw Error('Missing/repeated door id '+d.id);ids.add(d.id);
  for(const l of leavesOf(d)){
   if(!/^Door_v35_\w+$/.test(l.node)||names.has(l.node)||!point(l.hinge)||!point(l.end)||!Number.isFinite(l.top)||(!Number.isFinite(l.angle)&&!point(l.slide)))throw Error('Invalid pivot/geometry '+l.node);names.add(l.node);
   const assets=l.cutAssets||d.cutAssets||[d.fromFloor||'exterior',d.floor];if(!assets.length||assets.some(v=>typeof v!=='string'))throw Error('Missing cut assets '+l.node);
   for(const asset of new Set(assets))compile(d,l,l.node,asset,{...d.cutByAsset?.[asset],...l.cutByAsset?.[asset]});
  }
 }
 for(const s of statics){if(!s.id||ids.has(s.id)||!point(s.hinge)||!point(s.end)||!Number.isFinite(s.top)||!s.assets?.length)throw Error('Invalid fixed aperture '+s.id);ids.add(s.id);
  for(const asset of s.assets)compile(s,s,s.id,asset,{cutPadding:0,cutSill:0,cutHead:0,...s.cutByAsset?.[asset]});
 }
 return res;
}
const overlap=(a,b)=>a[0]<=b[3]&&a[3]>=b[0]&&a[1]<=b[4]&&a[4]>=b[1]&&a[2]<=b[5]&&a[5]>=b[2];
function aabb(m,lo,hi){const bb=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]]){const p=xyz(m,x,y,z);for(let k=0;k<3;k++){bb[k]=Math.min(bb[k],p[k]);bb[3+k]=Math.max(bb[3+k],p[k]);}}return bb;}
const value=(p,plane)=>p[0]*plane[0]+p[1]*plane[1]+p[2]*plane[2]+plane[3];
function split(poly,plane){
 const inside=[],outside=[];let first=poly.at(-1),fp=value(first,plane);
 for(const last of poly){const lp=value(last,plane);
  if((fp<0)!==(lp<0)){const t=fp/(fp-lp),v=first.map((a,i)=>a+(last[i]-a)*t);inside.push(v);outside.push(v);}
  (lp<0?outside:inside).push(last);first=last;fp=lp;
 }return [inside,outside];
}
const area=(p,q,r)=>{const a=q[0]-p[0],b=q[1]-p[1],c=q[2]-p[2],d=r[0]-p[0],e=r[1]-p[1],f=r[2]-p[2];return (b*f-c*e)**2+(c*d-a*f)**2+(a*e-b*d)**2;};
const nonzero=p=>p.length>=3&&p.slice(2).some((r,i)=>area(p[0],p[i+1],r)>1e-18);
function subtract(poly,planes){let inner=poly;const rest=[];for(const plane of planes){const [i,o]=split(inner,plane);if(!nonzero(i))return null;if(nonzero(o))rest.push(o);inner=i;}return rest;}
let meshopt;
async function codec(){if(!meshopt){meshopt=await import(process.env.DMU_MESHOPT_MODULE||'meshoptimizer');await Promise.all([meshopt.MeshoptDecoder.ready,meshopt.MeshoptEncoder.ready]);}return meshopt;}
function accessor(src,id,ops){
 const a=src.j.accessors[id],v=src.j.bufferViews[a.bufferView],e=v.extensions?.[EXT];let bytes;
 if(e){bytes=Buffer.alloc(v.byteLength);ops.MeshoptDecoder.decodeGltfBuffer(bytes,e.count,e.byteStride,src.b.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength),e.mode,e.filter||'NONE');}
 else bytes=src.b.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);
 const [size,read,write]=types[a.componentType],dim=dims[a.type],stride=v.byteStride||dim*size,off=a.byteOffset||0;
 return {a,dim,size,read,write,stride,off,bytes,compact:!!e,get:(i,k)=>bytes[read](off+i*stride+k*size)};
}
function appendAcc(src,bytes,meta,target,stride,compressed,ops){
 const j=src.j;const v={buffer:0,byteOffset:0,byteLength:bytes.length,target};if(target===34962)v.byteStride=stride;
 if(compressed){if(j.buffers.length<2)throw Error('No virtual compressed buffer');const mode=target===34963?'TRIANGLES':'ATTRIBUTES';
  const enc=mode==='TRIANGLES'?ops.MeshoptEncoder.encodeIndexBuffer(bytes,meta.count,stride):ops.MeshoptEncoder.encodeVertexBuffer(bytes,meta.count,stride);
  v.buffer=1;v.extensions={[EXT]:{buffer:0,byteOffset:0,byteLength:enc.length,byteStride:stride,count:meta.count,mode,filter:'NONE'}};v._raw=Buffer.from(enc);}
 else v._raw=bytes;
 return j.accessors.push({...meta,bufferView:j.bufferViews.push(v)-1})-1;
}
function clipPrimitive(src,p,m,cuts,ops,stats){
 const j=src.j,posmeta=j.accessors[p.attributes.POSITION];if(!posmeta.min||!posmeta.max)return p;
 const bounds=aabb(m,posmeta.min,posmeta.max);cuts=cuts.filter(c=>overlap(bounds,c.bounds));if(!cuts.length)return p;
 if((p.mode??4)!==4)throw Error('Door intersects non-triangle primitive');
 const pos=accessor(src,p.attributes.POSITION,ops), idx=p.indices===undefined?null:accessor(src,p.indices,ops);
 const count=idx?idx.a.count:pos.a.count,ind=i=>idx?idx.get(i,0):i;
 const world=new Float64Array(pos.a.count*3);for(let i=0;i<pos.a.count;i++){const q=xyz(m,pos.get(i,0),pos.get(i,1),pos.get(i,2));world.set(q,i*3);}
 // Avoid allocating indices or vertex streams for common broad-phase false positives.
 let result=null,extra=[],changed=0;
 for(let i=0;i<count;i+=3){
  const a=ind(i),b=ind(i+1),c=ind(i+2),aa=3*a,bb=3*b,cc=3*c;
  const x0=Math.min(world[aa],world[bb],world[cc]),x1=Math.max(world[aa],world[bb],world[cc]),y0=Math.min(world[aa+1],world[bb+1],world[cc+1]),y1=Math.max(world[aa+1],world[bb+1],world[cc+1]),z0=Math.min(world[aa+2],world[bb+2],world[cc+2]),z1=Math.max(world[aa+2],world[bb+2],world[cc+2]);
  let polys=null,hit=false;
  for(const cut of cuts){const box=cut.bounds;if(x0>box[3]||x1<box[0]||y0>box[4]||y1<box[1]||z0>box[5]||z1<box[2])continue;
   if(!polys)polys=[[[world[aa],world[aa+1],world[aa+2],1,0,0],[world[bb],world[bb+1],world[bb+2],0,1,0],[world[cc],world[cc+1],world[cc+2],0,0,1]]];
   const next=[];let h=false;for(const poly of polys){const rem=subtract(poly,cut.planes);if(rem===null)next.push(poly);else{next.push(...rem);hit=true;h=true;}}polys=next;if(h)stats.cutHit[cut.name]=(stats.cutHit[cut.name]||0)+1;
  }
  if(!hit){if(result)result.push(a,b,c);continue;}
  if(!result){result=[];for(let j=0;j<i;j++)result.push(ind(j));}changed++;
  for(const poly of polys){const face=poly.map(v=>{const w=v.slice(3);if(w[0]>1-1e-9)return a;if(w[1]>1-1e-9)return b;if(w[2]>1-1e-9)return c;extra.push([a,b,c,...w]);return pos.a.count+extra.length-1;});
   for(let k=1;k+1<face.length;k++)if(area(poly[0],poly[k],poly[k+1])>1e-18)result.push(face[0],face[k],face[k+1]);
  }
 }
 if(!changed)return p;stats.affectedPrimitives++;stats.affectedTriangles+=changed;
 if(result.length===0)return null;
 const prim={...p,attributes:{...p.attributes}},n=pos.a.count+extra.length;
 if(extra.length)for(const [key,id] of Object.entries(p.attributes)){
  const q=id===p.attributes.POSITION?pos:accessor(src,id,ops), width=A(q.size*q.dim),data=Buffer.alloc(n*width);
  for(let k=0;k<q.a.count;k++)q.bytes.copy(data,k*width,q.off+k*q.stride,q.off+k*q.stride+q.dim*q.size);
  extra.forEach((vals,t)=>{let out=[];for(let k=0;k<q.dim;k++)out.push(vals[3]*q.get(vals[0],k)+vals[4]*q.get(vals[1],k)+vals[5]*q.get(vals[2],k));
   if(key==='NORMAL'){const norm=Math.hypot(...out);const scale=q.a.componentType===5120?127:q.a.componentType===5122?32767:1;if(norm>1e-8)out=out.map(x=>x/norm*scale);}
   out.forEach((v,k)=>data[q.write](q.a.componentType===5126?v:Math.round(v),(q.a.count+t)*width+k*q.size));
  });
  const {byteOffset,bufferView,...meta}=q.a;prim.attributes[key]=appendAcc(src,data,{...meta,count:n},34962,width,q.compact,ops);
 }
 const width=n<=65535?2:4,data=Buffer.alloc(result.length*width);result.forEach((v,k)=>width===2?data.writeUInt16LE(v,k*2):data.writeUInt32LE(v,k*4));
 prim.indices=appendAcc(src,data,{componentType:width===2?5123:5125,count:result.length,type:'SCALAR'},34963,width,!!idx?.compact,ops);return prim;
}
// Collect reachable geometry and referenced byte-ranges. This also avoids embedding
// stale, deleted wall triangles or duplicating the native source's private resources.
function compact(src){
 const j=src.j,meshIds=[...new Set(j.nodes.filter(n=>n.mesh!==undefined).map(n=>n.mesh))];
 const meshMap=new Map(meshIds.map((v,i)=>[v,i]));j.nodes.forEach(n=>{if(n.mesh!==undefined)n.mesh=meshMap.get(n.mesh);});j.meshes=meshIds.map(v=>j.meshes[v]);
 const ids=[...new Set(j.meshes.flatMap(m=>m.primitives.flatMap(p=>[...Object.values(p.attributes),...(p.indices===undefined?[]:[p.indices])])) )],accMap=new Map(ids.map((v,i)=>[v,i]));
 j.meshes.forEach(m=>m.primitives.forEach(p=>{for(const key of Object.keys(p.attributes))p.attributes[key]=accMap.get(p.attributes[key]);if(p.indices!==undefined)p.indices=accMap.get(p.indices);}));
 j.accessors=ids.map(v=>({...j.accessors[v]}));const vs=[...new Set(j.accessors.map(a=>a.bufferView))],vm=new Map(vs.map((v,i)=>[v,i]));j.accessors.forEach(a=>a.bufferView=vm.get(a.bufferView));
 const parts=[];let actual=0,virtual=0; j.bufferViews=vs.map(idx=>{const v={...j.bufferViews[idx]},e=v.extensions?.[EXT];
  const off=e?.byteOffset??v.byteOffset??0,len=e?.byteLength??v.byteLength,raw=v._raw||src.b.subarray(off,off+len);delete v._raw;if(raw.length!==len)throw Error('Truncated used-view bytes');
  parts.push([actual,raw]);if(e){v.extensions={[EXT]:{...e,buffer:0,byteOffset:actual}};v.buffer=1;v.byteOffset=virtual;virtual+=A(v.byteLength);}else{v.buffer=0;v.byteOffset=actual;}actual+=A(len);return v;});
 j.buffers=[{byteLength:actual}];if(virtual)j.buffers.push({byteLength:virtual,extensions:{[EXT]:{fallback:true}}});
 const b=Buffer.alloc(actual);for(const [i,s] of parts)s.copy(b,i);src.b=b;
}
export async function cutApertures(src,m,cuts){
 const stats={affectedPrimitives:0,affectedTriangles:0,cutHit:{}},j=src.j,w=worlds(j,m);
 const ops=(j.extensionsUsed||[]).includes(EXT)?await codec():null;
 for(let i=0;i<j.nodes.length;i++){const n=j.nodes[i];if(n.mesh===undefined)continue;const mesh=j.meshes[n.mesh];
  const allowed=cuts.filter(c=>!c.onlyNodes||c.onlyNodes.includes(n.name)||c.onlyNodes.includes((n.name||'').replace(/ /g,'_')));
  if(!allowed.length)continue;const ps=mesh.primitives.map(p=>clipPrimitive(src,p,w[i],allowed,ops,stats));
  if(ps.every((p,k)=>p===mesh.primitives[k]))continue;
  const primitives=ps.filter(Boolean);if(!primitives.length)delete n.mesh;else n.mesh=j.meshes.push({...mesh,primitives})-1;
 }if(stats.affectedPrimitives)compact(src);return stats;
}
export function appendDoorPivots(doors,native,palette={}){
 if(!native)throw Error('Native source GLB is required for authentic doors; no generic replacement');
 const {j,b}=native,w=worlds(j),refs=[],mats=[],matMap=new Map(),meshes=[],nodes=[],roots=[];
 const safeMat=i=>{if(matMap.has(i))return matMap.get(i);const m=j.materials[i],p=m?.pbrMetallicRoughness||{};
  if(!m)throw Error('Missing authentic source material '+i);
  // Exact v34 exterior material flattening + twelve-step sRGB palette, including
  // texture-color samples (never embed original private/photographic images).
  const tint=palette[p.baseColorTexture?.index],f=p.baseColorFactor||[1,1,1,1];
  if(p.baseColorTexture&&!tint)throw Error('No signed flat colour for native door texture '+p.baseColorTexture.index);
  const sRGB=x=>x<=.0031308?12.92*x:1.055*(x**(1/2.4))-.055;
  const lin=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
  const col=f.slice(0,3).map((c,k)=>{const lc=Math.max(.012,Math.min(.95,tint?tint[k]*c:c));return lin(Math.max(12,Math.min(247,12*Math.round(Math.round(sRGB(lc)*255)/12)))/255);});
  const glass=/유리|glass|투명|acrylic/i.test(m.name||'')&&m.alphaMode==='BLEND',alpha=glass?Math.round(10*Math.min(.82,Math.max(.32,f[3])))/10:1;
  const q={name:m.name||'Door surface',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...col,alpha],metallicFactor:0,roughnessFactor:.92}};if(alpha<1)q.alphaMode='BLEND';
  const n=mats.push(q)-1;matMap.set(i,n);return n;
 };
 for(const d of doors)for(const l of leavesOf(d)){
  const correction=l.nativeOffset||[0,0,0];if(!point(correction))throw Error('Invalid native offset');
  const pivot=l.hinge.map((v,k)=>v-correction[k]);// Original GLB can put pivot halfway up the SAME vertical hinge axis.
  // The walk schema describes the foot; a Y-axis swing around either point is identical.
  const dst=p=>Math.max(Math.hypot(pivot[0]-p[0],pivot[2]-p[2]),pivot[1]-p[1],p[1]-(l.top-correction[1]));
  let e=Number.isInteger(l.originNode)?j.nodes[l.originNode]?.extras:null;
  if(!e?.survey_door_key){e=j.nodes.find(n=>{const q=n.extras;return q?.survey_door_key===(l.nativeKey||d.nativeKey||d.id)&&q.survey_door_side===(l.nativeSide||d.nativeSide||'outer')&&point(q.survey_door_pivot)&&dst(q.survey_door_pivot)<.075;})?.extras;}
  if(!e?.survey_door_key||!point(e.survey_door_pivot)||dst(e.survey_door_pivot)>.075)throw Error('Cannot match original door hinge: '+l.node);
  if(e.survey_door_baked_open===true)throw Error('Expected closed reference: '+l.node);
  const id=nodes.length;roots.push(id);nodes.push({name:l.node,translation:l.hinge,children:[],extras:{dmuRole:'doorPivot',dmuDoor:d.id}});
  const seen=new Set;for(let i=0;i<j.nodes.length;i++){const n=j.nodes[i],q=n.extras;if(n.mesh===undefined||q?.survey_door_key!==e.survey_door_key||q.survey_door_side!==e.survey_door_side||q.survey_door_leaf!==e.survey_door_leaf||!point(q.survey_door_pivot)||dst(q.survey_door_pivot)>.075)continue;
   const mesh=j.meshes[n.mesh];const primitives=mesh.primitives.map(p=>{if((p.mode??4)!==4||p.targets||p.extensions)throw Error('Unsupported native door primitive');
    const attrs={POSITION:p.attributes.POSITION};if(p.attributes.NORMAL!==undefined)attrs.NORMAL=p.attributes.NORMAL;return {attributes:attrs,...(p.indices!==undefined?{indices:p.indices}:{}),material:safeMat(p.material)};
   });
   const mid=meshes.push({primitives})-1,matrix=mul(tra(pivot.map(v=>-v)),w[i]);nodes[id].children.push(nodes.push({name:l.node+'_part_'+i,matrix,mesh:mid})-1);
  }
  if(!nodes[id].children.length)throw Error('No native door parts '+l.node);
 }
 const d={label:'doors',b,j:{asset:{version:'2.0'},scene:0,scenes:[{nodes:roots}],nodes,meshes,materials:mats,bufferViews:j.bufferViews,accessors:j.accessors,buffers:j.buffers,extensionsUsed:[],extensionsRequired:[]}};
 compact(d);if(d.j.bufferViews.some(v=>v.extensions?.[EXT])){d.j.extensionsUsed.push(EXT);d.j.extensionsRequired.push(EXT);}
 if(d.j.meshes.some(m=>m.primitives.some(p=>d.j.accessors[p.attributes.POSITION].componentType!==5126))){d.j.extensionsUsed.push(K);d.j.extensionsRequired.push(K);}
 return d;
}
export function omitSourceGeometry(src,names){
 const actual=new Set();
 for(const n of src.j.nodes)if(names.has(n.name)&&n.mesh!==undefined){if(actual.has(n.name))throw Error('Multiple matching source nodes '+n.name);actual.add(n.name);delete n.mesh;}
 for(const id of names)if(!actual.has(id))throw Error('Registered existing part absent '+src.label+': '+id);
 if(actual.size)compact(src);return actual.size;
}

// The source for photographed inner vestibules is the actual shipped interior node
// group (panel, frame, pulls), not a guessed generic pane. Reparent at closed pose.
export function extractFloorDoors(src,registration,id,doors){
 const leafs=doors.flatMap(d=>leavesOf(d).filter(l=>(l.sourceFloor||d.floor)===id&&(l.interiorOnly||d.interiorOnly||d.kind==='internal'||(d.fromFloor===id&&d.floor===id))).map(l=>[d,l]));
 if(!leafs.length)return null;
 const j=src.j,w=worlds(j,registration),nodes=[],meshes=[],materials=[],matMap=new Map,roots=[],taken=new Set;
 for(const [d,l] of leafs){const parts=l.floorLeafNodes;if(!Array.isArray(parts)||!parts.length)throw Error('Exact movable floor mesh IDs missing: '+l.node);
  const pivot=nodes.push({name:l.node,translation:l.hinge,children:[],extras:{dmuRole:'doorPivot',dmuDoor:d.id}})-1;roots.push(pivot);
  for(const idx of parts){
   const n=j.nodes[idx];if(!n||n.mesh===undefined||n.children?.length||taken.has(idx))throw Error('Unusable/repeated source leaf node '+idx+' of '+id);taken.add(idx);
   const primitives=j.meshes[n.mesh].primitives.map(p=>{const r={...p,attributes:{...p.attributes}};if(r.material!==undefined){if(!matMap.has(r.material))matMap.set(r.material,materials.push(j.materials[r.material])-1);r.material=matMap.get(r.material);}return r;});
   const matrix=mul(tra(l.hinge.map(v=>-v)),w[idx]);nodes[pivot].children.push(nodes.push({name:l.node+'_part_'+idx,matrix,mesh:meshes.push({primitives})-1})-1);
  }
 }
 const d={label:'door-parts-'+id,b:src.b,j:{asset:{version:'2.0'},scene:0,scenes:[{nodes:roots}],nodes,meshes,materials,bufferViews:j.bufferViews,accessors:j.accessors,buffers:j.buffers,extensionsUsed:[...(j.extensionsUsed||[])],extensionsRequired:[...(j.extensionsRequired||[])]}};
 compact(d);return d;
}
/** A single surveyed spare frontage can be removed without deforming another floor,
 * or opening the original native outer door. Restrict to registered primitives. */
export function boundedTrimCuts(spec){
 return (spec||[]).map(s=>{
  const b=s.bounds;if(!s.id||!s.asset||!Array.isArray(b)||b.length!==6||!b.every(Number.isFinite)||!Array.isArray(s.onlyNodes)||!s.onlyNodes.length)throw Error('Invalid bounded trim');
  for(let k=0;k<3;k++)if(b[k+3]<=b[k]||b[k+3]-b[k]>12)throw Error('Bounded trim too large');
  return {name:s.id,assets:[s.asset],onlyNodes:s.onlyNodes,bounds:b,planes:[[1,0,0,-b[0]],[-1,0,0,b[3]],[0,1,0,-b[1]],[0,-1,0,b[4]],[0,0,1,-b[2]],[0,0,-1,b[5]]]};
 });
}
/** Rigid translation of complete disconnected source fragments. Reject any selection
 * that would stretch/cut an attached triangle or move a different stationary object. */
export function relocateSurveyFurniture(src,registration,moves){
 if(!moves?.length)return [];const j=src.j,wm=worlds(j,registration),report=[];
 for(const s of moves){if(!s.id||!point(s.delta)||Math.hypot(...s.delta)>3||s.bounds?.length!==6||!s.bounds.every(Number.isFinite)||!Array.isArray(s.nodes)||!s.nodes.length)throw Error('Invalid local fixture adjustment');
  const counts={id:s.id,vertices:0,nodes:0};
  for(const idx of s.nodes){const n=j.nodes[idx];if(n?.mesh===undefined)throw Error('Missing fixture source node '+idx);const m=wm[idx],mesh=j.meshes[n.mesh];let movedThis=false;
   const a=m[0],b=m[4],c=m[8],d=m[1],e=m[5],f=m[9],g=m[2],h=m[6],k=m[10],det=a*(e*k-f*h)-b*(d*k-f*g)+c*(d*h-e*g);
   if(Math.abs(det)<1e-12)throw Error('Unusable source fixture transform');
   const [dx,dy,dz]=s.delta,v=[((e*k-f*h)*dx+(c*h-b*k)*dy+(b*f-c*e)*dz)/det,((f*g-d*k)*dx+(a*k-c*g)*dy+(c*d-a*f)*dz)/det,((d*h-e*g)*dx+(b*g-a*h)*dy+(a*e-b*d)*dz)/det];
   const ps=mesh.primitives.map(p=>{const q=accessor(src,p.attributes.POSITION,null);if(q.a.componentType!==5126||q.dim!==3)throw Error('Unsupported materialized fixture');
    const moved=new Uint8Array(q.a.count),out=Buffer.alloc(q.a.count*12),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let num=0;
    for(let i=0;i<q.a.count;i++){const pt=[q.get(i,0),q.get(i,1),q.get(i,2)],w=xyz(m,...pt),yes=w.every((x,k)=>x>=s.bounds[k]&&x<=s.bounds[k+3]);if(yes){moved[i]=1;num++;}
     pt.forEach((a,k)=>{const value=Math.fround(a+(yes?v[k]:0));out.writeFloatLE(value,i*12+k*4);lo[k]=Math.min(lo[k],value);hi[k]=Math.max(hi[k],value);});
    }
    if(num===0)return p;
    const inds=p.indices===undefined?null:accessor(src,p.indices,null),count=inds?inds.a.count:q.a.count;
    for(let i=0;i<count;i+=3){const hit=[0,1,2].map(k=>moved[inds?inds.get(i+k,0):i+k]);if(hit.some(Boolean)&&!hit.every(Boolean))throw Error('Fixture selection would tear triangle: '+s.id+'/'+idx);}
    const pa=appendAcc(src,out,{componentType:5126,type:'VEC3',count:q.a.count,min:lo,max:hi},34962,12,false,null);counts.vertices+=num;movedThis=true;return {...p,attributes:{...p.attributes,POSITION:pa}};
   });
   if(!movedThis)throw Error('Fixture did not match its bounded world location: '+s.id+'/'+idx);counts.nodes++;n.mesh=j.meshes.push({...mesh,primitives:ps})-1;
  }
  compact(src);report.push(counts);
 }
 return report;
}
