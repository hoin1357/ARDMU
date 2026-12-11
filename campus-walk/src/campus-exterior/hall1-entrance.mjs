// Photo P01: the two paired sets of handles are in the RECESSED glazed link,
// not in the office-window strip on the flush Hall 1 block to its right.
// The shared ground-floor collision grid is named lib-1f on the current two drawings.
// Metadata/geometry only: no network, external textures or private reference pixels.
const id='hq1-south_registered_half';
const v=(x,y,z)=>[x,y,z];
const X0=47.403,X1=51.424;
const block=(id,x0,z0,x1,z1,radius=.22)=>({id,bounds:[x0,z0,x1,z1],low:-.1,high:.42,radius});
export function hall1Registration(base) {
 const c=structuredClone(base),at=c.doors.findIndex(d=>d.id===id);if(at<0)throw Error('Hall1 original portal missing');
 const orig=c.doors[at];if(Math.abs(orig.leaves[0].hinge[0]-48.669)>.002)throw Error('Re-register Hall1 changes against new geometry');
 const groups=[39.188,42.33].map((cx,i)=>{
  const door='hq1-link-'+(i+1),xStand=cx+(i?.52:0);
  return {id:door,label:'1호관 1층 정문 · '+(i?'오른쪽':'왼쪽')+' 문',floor:'lib-1f',outside:v(xStand,.03,-10.14),inside:v(xStand,.03,-11.81),width:1.94,cutAssets:['exterior'],cutDepth:.43,typedEvidence:'Recessed glazed link under the canopy, two pull-handle pairs in P01; shared ground lobby just inside. Positions are registered model metres, not survey dimensions.',
   leaves:[[-.97,-1, i?822:815],[.97,1,i?819:812]].map(([dx,sign,origin])=>({id:door+'-'+(sign<0?'west':'east'),node:'Door_v35_H1_main_'+(i+1)+(sign<0?'_W':'_E'),hinge:v(cx+dx,.03,-10.98),end:v(cx,.03,-10.98),top:2.26,angle:sign*1.6231562,originNode:origin,nativeKey:door,thickness:.11}))};
 });
 c.doors.splice(at,1,...groups);
 const T=(id,asset,onlyNodes,bounds)=>({id,asset,onlyNodes,bounds});
 c.boundedTrims||=[];
 const mats=['108_132_144','72_84_84','192_192_192','192_168_156','132_120_108','132_120_120','168_180_180','84_108_108','84_96_96','84_84_96','168_168_156'].map(s=>'exterior_'+s+'@1');
 // Separate registrations for interior and exterior prevent strips of phantom door/handles
 // or a blank interior wall behind the new window. The upper canopy/sunshade is NOT in this box.
 c.boundedTrims.push(T('h1-side-window-exterior','exterior',mats,[X0,.024,-7.256,X1,2.635,-6.69]),
 T('h1-side-window-interior','1h-1f',['geometry_3','geometry_4','geometry_5','geometry_6','geometry_14','geometry_18','geometry_19','geometry_20'],[X0,.027,-7.250,X1,2.635,-6.69]),
 // Interior legacy drawing includes a short wall/office-door skin OUTSIDE the real facade
 // at Z=-9.56. Only the part in the street-side vestibule overlaps the photographed entrance.
 T('h1-link-overlap-apron','lib-1f',['geometry_94','geometry_95','geometry_96','geometry_98','geometry_103'],[37.68,.031,-9.74,43.602,3.16,-9.37]));
 const lib=c.floors['lib-1f'];
 // U-shaped gate desk was bisected by the new right-hand entrance. Move the WHOLE desk and
 // plinth south of the existing security gates, behind the FIXED middle bay (never in either swing).
 // This local registration is reversible and is not a measurement. The gate, shared internal
 // door and circulation are untouched. Its three actual arms, not a solid rectangular block,
 // are represented in the collision pass below.
 lib.fixtureMoves=[...(lib.fixtureMoves||[]),{id:'h1-street-clear-actual-gate-desk',bounds:[41.345,.026,-11.255,42.335,1.024,-9.925],nodes:[207,226,227],delta:[-1.07,0,-1.32]}];
 lib.walkBlocks=[...(lib.walkBlocks||[]),
 block('h1-main-left-sidelight',36.70,-10.999,38.218,-10.961),
 block('h1-main-middle-sidelight',40.158,-10.999,41.36,-10.961),
 block('h1-main-right-sidelight',43.30,-10.999,44.50,-10.961),
 block('h1-desk-west',40.28,-12.57,40.52,-11.25,.235),
 block('h1-desk-inward',40.52,-12.57,41.26,-12.33,.235),
 block('h1-desk-front',40.52,-11.49,41.26,-11.25,.235)];
 c.floors['1h-1f'].walkBlocks=[...(c.floors['1h-1f'].walkBlocks||[]),block('h1-main-fixed-bank',X0,-7.10,X1,-6.96,.235)];
 return c;
}
// Trim no unrelated obstacle: v34 wrongly counted the original gate desk at its old doorstep.
// Only the inside sliver of the east opening is restored, all new desk/jamb blockers remain.
export function hall1FloorData(f){
 const out=structuredClone(f),floor=out.floors['lib-1f'],[ox,oz,nx,nz,step]=floor.gr,buf=Buffer.from(floor.grid,'base64');
 const repX=42.85,repZ=-11.86,rep=(Math.round((repZ-oz)/step)*nx+Math.round((repX-ox)/step))*2,level=buf.readUInt16LE(rep);
 if(level===65535)throw Error('Missing adjacent lobby reference level');
 let n=0;for(let j=0;j<nz;j++){const z=oz+j*step;if(z> -10.96||z< -11.57)continue;for(let i=0;i<nx;i++){const x=ox+i*step;if(x<41.36||x>42.61)continue;const k=(j*nx+i)*2;if(buf.readUInt16LE(k)===65535){buf.writeUInt16LE(level,k);n++;}}}
 if(n<2||n>35)throw Error('Floor drift: count of cells under removed desk changed '+n);
 floor.grid=buf.toString('base64');return out;
}
const align=n=>(n+3)&~3;
export function fixedHall1Windows(src){
 const j=src.j, root=j.nodes.find(n=>n.name==='DMU_EXTERIOR');if(!root||j.nodes.some(n=>n.name==='H1_1F_FIXED_FRONTAGE'))throw Error('Missing exterior or window already exists');
 const pieces=[],out=[];let off=align(j.buffers[0].byteLength);const oldLength=off;
 const acc=(arr,size,type='VEC3')=>{const b=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),v=j.bufferViews.push({buffer:0,byteOffset:off,byteLength:b.length,target:34962})-1;
 let lo=Array(size).fill(Infinity),hi=Array(size).fill(-Infinity);for(let k=0;k<arr.length;k++){const a=k%size;lo[a]=Math.min(lo[a],arr[k]);hi[a]=Math.max(hi[a],arr[k]);}
 pieces.push([off,b]);off+=align(b.length);return j.accessors.push({bufferView:v,componentType:5126,count:arr.length/size,type,min:lo,max:hi})-1;};
 const sRGB=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;};
 const mat=(name,hex,a=1,r=.65)=>j.materials.push({name,doubleSided:true,...(a<1?{alphaMode:'BLEND'}:{}),pbrMetallicRoughness:{baseColorFactor:[...hex.map(sRGB),a],metallicFactor:0,roughnessFactor:r}})-1;
 const A=mat('H1 Fixed frontage | dark aluminium',[72,84,84]),S=mat('H1 Fixed frontage | granite body',[192,168,156]),C=mat('H1 Fixed frontage | granite sill',[132,120,120]),G=mat('H1 Fixed frontage | fixed curtain glass',[108,132,144],.88,.32);
 const geometries=new Map;
 function quad(m,a,b,c,d){const o=geometries.get(m)||{p:[],n:[]};geometries.set(m,o);let U=b.map((x,i)=>x-a[i]),V=c.map((x,i)=>x-a[i]),N=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]];let norm=Math.hypot(...N);N=N.map(x=>x/norm);for(let v of[a,b,c,a,c,d]){o.p.push(...v);o.n.push(...N)}}
 function box(m,x,l,z,X,h,Z){const p=[[x,l,z],[X,l,z],[X,h,z],[x,h,z],[x,l,Z],[X,l,Z],[X,h,Z],[x,h,Z]];for(const f of [[4,5,6,7],[1,0,3,2],[0,4,7,3],[5,1,2,6],[3,7,6,2],[0,1,5,4]])quad(m,...f.map(k=>p[k]));}
 // Match the sill, low transom and head heights in the immediate surviving left AND right bays.
 const x0=X0,x1=X1,c=(x0+x1)/2,mid=.825,top=2.635;
 box(S,x0,.024,-7.139,x1,.273,-6.987);box(C,x0,.273,-7.150,x1,.348,-6.911);
 for(const [l,r] of [[x0,x0+.043],[c-.022,c+.022],[x1-.043,x1]])box(A,l,.348,-7.09,r,top,-6.973);
 for(const [l,r] of [[x0+.043,c-.022],[c+.022,x1-.043]]) {
  for(const [h,H] of [[.348,.385],[mid-.018,mid+.018],[top-.03,top]])box(A,l,h,-7.09,r,H,-6.973);
  for(const [h,H] of [[.385,mid-.018],[mid+.018,top-.03]])quad(G,[l,h,-7.046],[r,h,-7.046],[r,H,-7.046],[l,H,-7.046]);
 }
 const mesh={name:'H1 fixed continuous window bays',primitives:[]};for(const [material,geo]of geometries)mesh.primitives.push({attributes:{POSITION:acc(new Float32Array(geo.p),3),NORMAL:acc(new Float32Array(geo.n),3)},material});
 const mi=j.meshes.push(mesh)-1;root.children.push(j.nodes.push({name:'H1_1F_FIXED_FRONTAGE',mesh:mi,extras:{dmuRole:'fixedWindow',operable:false}})-1);
 j.buffers[0].byteLength=off;return {parts:pieces,oldLength,newLength:off};
}
