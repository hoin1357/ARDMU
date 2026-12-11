// Exterior review v35: modify leaf tissue, not the placement or size of the tree.
// Fit ratios are reversible visual estimates, not field measurements.
const shrubIds = new Set([1576,1577,1578,1579,2797,2798,4354]);
export function fitLeafEnvelope(id, bounds, style, fixedStem=null) {
  // These seven v34 leaf-like masses are compact planting/hedges, not trees.
  if (shrubIds.has(id)) return {bounds:bounds.slice(),scope:'underplanting'};
  const size=bounds.slice(3).map((n,k)=>n-bounds[k]);
  if (!size.every(n=>Number.isFinite(n)&&n>0)) throw Error('Invalid canopy extent: '+id);
  const spread=Math.max(size[0],size[2]), pine=style==='pine';
  // Narrow staked trees and slender conifers keep more of their envelope;
  // great deciduous crowns previously hid almost all of their existing branches.
  const across=(id===4495?.71:pine?.82:spread<1.4?.86:spread<3.3?.81:.76);
  const tall= (id===4495?.80:pine?.87:spread<1.4?.91:.86);
  const anchor=[bounds[0]+size[0]*.5,bounds[1]+size[1]*.24,bounds[2]+size[2]*.5];
  if(fixedStem){anchor[0]=fixedStem[0];anchor[2]=fixedStem[2]}
  const scale=[across,tall,across];
  return {bounds:bounds.map((n,k)=>anchor[k%3]+(n-anchor[k%3])*scale[k%3]),scope:'tree',scale,anchor};
}

export const clippedPineFit=Object.freeze({across:.82,height:.85,needleLength:.72});

// Preserve the 14 disconnected photographed foliage tiers at the 7H entrance.
// Apply around each part's own crown position, so the branch contacts remain
// in place; never transform the neighbouring planter/shrub, which uses the
// same source material. Weld coincident UV seam positions to identify each pad.
export function fitSeparatePads(T,geometry,expected) {
  const g=geometry.clone(),p=g.getAttribute('position'),idx=g.index;
  const parent=[],positions=new Map(),map=new Int32Array(p.count),boxes=new Map();
  function root(n){while(n!==parent[n]){parent[n]=parent[parent[n]];n=parent[n]}return n}
  for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(n=>Math.round(n*1e4)).join(':');
    let w=positions.get(key);
    if(w===undefined){w=parent.length;parent.push(w);positions.set(key,w)}
    map[i]=w;
  }
  for(let i=0;i<idx.count;i+=3){
    const a=root(map[idx.getX(i)]);
    for(let k=1;k<3;k++)parent[root(map[idx.getX(i+k)])]=a;
  }
  const v=new T.Vector3();
  for(let i=0;i<p.count;i++){
    const r=root(map[i]);map[i]=r;
    const b=boxes.get(r)||new T.Box3();b.expandByPoint(v.fromBufferAttribute(p,i));boxes.set(r,b);
  }
  if(boxes.size!==expected)throw Error('Unexpected original 7H clipped tree pad count '+boxes.size);
  const centers=new Map(Array.from(boxes,([root,b])=>[root,b.getCenter(new T.Vector3())]));
  const scale=new T.Vector3(clippedPineFit.across,clippedPineFit.height,clippedPineFit.across), inv=new T.Vector3(1,1,1).divide(scale);
  const normal=g.getAttribute('normal');
  for(let i=0;i<p.count;i++){
    const c=centers.get(map[i]);v.fromBufferAttribute(p,i).sub(c).multiply(scale).add(c);
    p.setXYZ(i,v.x,v.y,v.z);
    if(normal){v.fromBufferAttribute(normal,i).multiply(inv).normalize();normal.setXYZ(i,v.x,v.y,v.z)}
  }
  g.computeBoundingBox();g.computeBoundingSphere();return g;
}
