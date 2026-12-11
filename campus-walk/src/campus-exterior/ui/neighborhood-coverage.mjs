// Count each distinct building once, by strongest evidence on any surface.
// The release manifest separately permits multiple kinds on one building.
const has = (set,key) => Boolean(set?.has(key));
export function classifyNeighborhood(ids,{actualIds=[],imageryColorIds=[],recreatedIds=[]}={}) {
  const outside = new Set(ids);
  if (!outside.size || outside.size !== ids.length) throw Error('Invalid neighborhood inventory');
  const actual = new Set(actualIds), derived = new Set(imageryColorIds), estimated = new Set(recreatedIds);
  for(const group of [actual,derived,estimated])for(const id of group)if(!outside.has(id))throw Error('Unregistered outside building: '+id);
  const stats={total:outside.size,actual:0,derived:0,estimated:0,missing:0};
  const buildings=Array.from(outside,id=>{
    const photo=has(actual,id), imageryColor=has(derived,id), recreated=has(estimated,id);
    const category=photo?'actual':imageryColor?'derived':recreated?'estimated':'missing';
    stats[category]++;
    return {id,category,photo,imageryColor,recreated};
  });
  return {stats,buildings};
}

// The five apartment masses and the eatery were already present, outside
// the separately registered map layer. Their existing facade geometry is retained.
export const retainedOutsideIds=Object.freeze([
  'native-apt-1','native-apt-2','native-apt-3','native-apt-4','native-apt-5','native-eatery'
]);
const canonical=id=>id==='507976:0.0'?'medical wing 1':(id==='native-dome'?'gocheok-dome-lower-shell':id);
export function coverageFromSurfaces(surfaces,{mapCount=507}={}) {
  const wall=surfaces?.wall?.perBuilding;
  if(!wall || wall.filter(v=>v.source==='map').length!==mapCount)return null;
  const ids=wall.map(x=>x.id).concat(retainedOutsideIds);
  const baseStreet=new Set(surfaces.street?.buildings||[]);
  const existingPhoto=['507976:0.0','407459:0.0'].filter(x=>baseStreet.has(x));
  const photo=existingPhoto
    .concat(surfaces.streetV37?.photoBuildingIds||[])
    .concat(surfaces.roof?.actualRoofIds||surfaces.roof?.photoBuildingIds||[])
    .concat(surfaces.roof?.domePhotoFaces?['gocheok-dome-lower-shell']:[]);
  const color=surfaces.roof?.sampledRoofIds||surfaces.roof?.colorBuildingIds||[];
  const recreated=retainedOutsideIds.concat(wall.filter(r=>r.fallbackEdges||r.existingSurfaceEdges).map(r=>r.id));
  return classifyNeighborhood(ids,{actualIds:photo.map(canonical),imageryColorIds:color.map(canonical),recreatedIds:recreated.map(canonical)});
}
