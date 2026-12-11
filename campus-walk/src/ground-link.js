// The two originally separate plans represent the same photographed threshold.
// World coordinates: same X and Z from both registered door centres, floor 1.
export const groundLink = Object.freeze({x:43.63,z:-13.260,halfWidth:.70,gap:.41,
 hq:'1h-1f',library:'lib-1f'});
export function pairedGroundFloor(id) {
 const {hq,library}=groundLink;
 return id===hq?library:id===library?hq:null;
}
export function groundFloorAt(x) {
 return x>=groundLink.x?groundLink.hq:groundLink.library;
}
export function linkedHeight(parts,sample,active,x,z) {
 const k=groundLink;
 if(Math.abs(x-k.x)>k.gap || Math.abs(z-k.z)>k.halfWidth)return sample(parts[active],x,z);
 const h=sample(parts[groundFloorAt(x)],x,z);
 if(h!==null)return h;
 // Each navigation grid accounts for a visitor radius inside its own polygon,
 // leaving a one-cell gap on either side of this shared opening. Bridge that
 // gap only between verified standable samples of equal height.
 const l=sample(parts[k.library],k.x-.43,z),r=sample(parts[k.hq],k.x+.43,z);
 return l!==null&&r!==null&&Math.abs(l-r)<.035?(l+r)*.5:null;
}
