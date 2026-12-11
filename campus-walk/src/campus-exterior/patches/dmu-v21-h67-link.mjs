/** Tight non-walkable returns only, for the 6–7 passage shown in v20.
 * Use in place of dmu-v18-h67-link.mjs in the normal exterior pack.
 * Source geometry/photos stay private. Does not change deck heights, stairs, gate or canopy.
 */
import {apply as route,cameras} from './dmu-v18-h67-link.mjs';
export {cameras};
const mark='dmuV21H67Returns',mix=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t);
const point=(T,p)=>new T.Vector3(p[0],p[2],-p[1]);
export function apply(T,root){
 const v20=route(T,root);
 if(!v20.applied)return v20;
 if(root.userData[mark])return root.userData[mark];
 root.updateWorldMatrix(true,true);
 const S=new Map();
 root.traverse(o=>{const ix=o.userData?._sourceIndex;if([4492,4493,4931,5071].includes(ix)&&!S.has(ix))S.set(ix,o);});
 const meshes=i=>{const a=[];S.get(i)?.traverse(o=>{if(o.isMesh&&!o.userData.dmuV18PathPart)a.push(o)});return a;};
 const ground=meshes(5071),mat=ground[0]?.material,fill=meshes(4931)[0]?.material,host=meshes(4492)[0];
 if(!mat||!fill||!host)return {...v20,seamApplied:false,reason:'registered cut hosts not found'};
 const added=[];
 function filler(name,color,rows){
  const v=[],im=host.matrixWorld.clone().invert();
  const xyz=q=>{const p=point(T,q).applyMatrix4(im);v.push(p.x,p.y,p.z);};
  for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++){
   const a=rows[i-1][j-1],b=rows[i][j-1],c=rows[i][j],d=rows[i-1][j];
   for(const p of [a,b,c,a,c,d])xyz(p);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();g.computeBoundingBox();
  const m=color.clone();m.side=T.DoubleSide;
  const n=new T.Mesh(g,m);n.name=name;n.userData={_keepExterior:true,dmuV21Seam:true};added.push(n);
 }
 const q=JSON.parse(S.get(4493).userData.zone5_walk_quads);
 const E=mix(q[1][1],q[2][1],.655);E[2]=18.77;
 const G=[-134.256,142.58,18.55];
 const rim=[];
 const p=new T.Vector3(),dir=new T.Vector3(0,-1,0);
 for(let i=0;i<=20;i++){
  const t=i/20,a=mix(E,G,t),x=a[0],y=a[1]+.003;
  const h=new T.Raycaster(p.set(x,20.6,-(y+.133)),dir,0,4).intersectObjects(ground,false)[0]?.point.y;
  if(h===undefined||h<a[2]-.028||h>a[2]+.83)
   return {...v20,seamApplied:false,reason:'outside soil height outside evidence at '+x};
  // Exact apron edge to untouched surveyed shoulder. The top lip is 1.3 cm
  // below the surveyed ground and does not enter the grove/ramp deck.
  rim.push([[x,y,a[2]-.025],[x,y,h-.013],[x,y+.14,h-.013]]);
 }
 filler('6~7호관 외부 v21 · 철문 왼쪽 비보행 흙비탈 절단면',mat,rim);
 // #39 visibly closes the earth seam against the little stair wall.
 // Derive all four low points from the existing triangle bed itself.
 const edge=[[-140.239,138.285,18.1747],[-139.8698,138.2918,18.2291],
     [-139.5006,138.2986,18.2836],[-139.1314,138.3054,18.338]];
 const d0=q[0][0], d1=q[0][1], rows=[];
 for(const a of edge){
  const t=(a[0]-d0[0])/(d1[0]-d0[0]),r=mix(d0,d1,t);
  const h=t<.89?d0[2]+(18.518-d0[2])*t/.89:18.518;
  rows.push([[a[0],a[1]-.009,a[2]-.014],[a[0],r[1]+.04,h-.012]]);
 }
 filler('6~7호관 외부 v21 · 짧은 계단 삼각 화단의 접합 단면',fill,rows);
 for(const n of added)host.add(n);
 root.updateMatrixWorld(true);
 const z={...v20,seamApplied:true,seamMeshes:added.length,
     seamTriangles:added.reduce((n,a)=>n+a.geometry.attributes.position.count/3,0),
     scope:'two tiny non-walkable edges; no change to the v20 ramp, stairs, gate, trees, or interiors'};
 root.userData[mark]=z;return z;
}

