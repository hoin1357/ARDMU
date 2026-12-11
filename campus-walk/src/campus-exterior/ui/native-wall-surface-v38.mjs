// Reassign the existing retained native, exterior-only building shells to the
// corresponding cladding. Do not place a decal over either campus geometry or
// native signs/framing/windows. Source/plan/data credit: context-sources.json.
import {BufferAttribute,Matrix4,Vector3} from 'three';
import {batches,nativeWallPlan} from './native-wall-layout-v38.mjs';
const dot=(p,n)=>p[0]*n[0]+p[1]*n[1]+p[2]*n[2];
export function appendNativeWallSurfaces(ex,bins,geometryOwners,detail){
 const byName=new Map();ex.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&batches.includes(o.name))byName.set(o.name,o);});
 const panels=[];ex.traverse(o=>{if(o.isMesh&&o.userData.publicFootprint&&o.geometry?.attributes.position)panels.push(o);});
 const changed=new Map(),inv=new Matrix4().copy(ex.matrixWorld).invert(),mx=new Matrix4(),v=new Vector3(),report={expected:0,reassigned:0,priorPhotoPreserved:0,unmatched:0,groups:{},moved:[]};
 for(const [building,refs] of Object.entries(nativeWallPlan)){
  const count=report.groups[building]={expected:0,reassigned:0,priorPhotoPreserved:0};
  for(const [b,offset,kind,cert] of refs){report.expected++;count.expected++;
   const mesh=byName.get(batches[b]),g=mesh?.geometry,pos=g?.attributes.position,I=g?.index?.array;if(!I||!pos){report.unmatched++;continue;}
   const ids=[I[offset],I[offset+1],I[offset+2]];
   if(ids[0]===ids[1]&&ids[1]===ids[2]){
    // A location-specific registered photograph takes precedence over our derived material on the same exact face.
    const pts=cert.map(p=>new Vector3(...p).multiplyScalar(.0001)),a=pts[0],n=pts[1].clone().sub(a).cross(pts[2].clone().sub(a)).normalize();
    const registered=panels.some(p=>{
      const id=p.userData.publicFootprint;if((id==='507976:0.0'?'medical wing 1':id)!==building)return false;
      const g=p.geometry,A=g.attributes.position;mx.multiplyMatrices(inv,p.matrixWorld);let nOn=0;
      for(let j=0;j<A.count;j++){v.fromBufferAttribute(A,j).applyMatrix4(mx);if(Math.abs(v.sub(a).dot(n))>.034)return false;nOn++;}
      return nOn>=3;
    });
    if(registered){count.priorPhotoPreserved++;report.priorPhotoPreserved++;}else report.unmatched++;continue;
   }
   mx.multiplyMatrices(inv,mesh.matrixWorld);const tri=ids.map(i=>v.fromBufferAttribute(pos,i).applyMatrix4(mx).toArray());
   if(!tri.every((p,j)=>p.every((d,c)=>Math.abs(d-cert[j][c]/10000)<.00014))){report.unmatched++;continue;}
   const x=new Vector3(...tri[0]),a=new Vector3(...tri[1]).sub(x),b2=new Vector3(...tri[2]).sub(x),n=a.cross(b2).normalize().toArray();
   if(Math.abs(n[1])>.1){report.unmatched++;continue;}
   const hAxis=[n[2],0,-n[0]],ux=tri.map(p=>dot(p,hAxis)),lo=Math.min(...ux),w=Math.max(...ux)-lo,
    yy=tri.map(p=>p[1]),bot=Math.min(...yy),h=Math.max(...yy)-bot;
   const repeatX=kind===22?Math.max(1,Math.round(w/3.55)):kind===23?Math.max(1,Math.round(w/4.30)):w/3.1,
    repeatY=kind===22||kind===23?Math.max(1,Math.round(h/3.04)):h/2.9;
   const tile=bins[kind];for(let k=0;k<3;k++){tile.positions.push(...tri[k]);tile.normals.push(...n);tile.uv.push((ux[k]-lo)/w*repeatX*.5,(yy[k]-bot)/h*repeatY*.5);}
   tile.triangles++;let set=changed.get(mesh);if(!set){set=new Set();changed.set(mesh,set);}set.add(offset);
   count.reassigned++;report.reassigned++;if(detail)report.moved.push({building,kind,mesh:mesh.name,offset});
  }
 }
 for(const [mesh,refs] of changed){const g=mesh.geometry,I=g.index.array.slice();for(const i of refs)I[i+1]=I[i+2]=I[i];const replacement=geometryOwners.get(g)>1?g.clone():g;replacement.setIndex(new BufferAttribute(I,1));if(replacement!==g)mesh.geometry=replacement;}
 return report;
}
