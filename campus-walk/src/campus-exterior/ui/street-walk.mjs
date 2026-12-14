import {ShapeUtils,Vector2,Vector3} from 'three';
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import {buildings,infill,drum} from './context-wall-layout.mjs';
import {createWalkSurface} from './walk-surface.js';

// The campus survey ends at the kerb. Use the registered neighbourhood
// polygons beyond it, excluding the river and the outside of the model.
export async function streetWalk(model){
 const response=await fetch('./context-map-data.json.gz');
 if(!response.ok)throw Error('Street grid HTTP '+response.status);
 const bytes=new Uint8Array(await response.arrayBuffer());
 const {projectFrameGrid:grid,osmOverture:map}=JSON.parse(new TextDecoder().decode(
  bytes[0]===31&&bytes[1]===139?gunzipSync(bytes):bytes)).layers;
 const v=grid.modelCoordinatesXYZ,f=[],solids=[],sections=[];
 const points=v.map(([x,,z])=>new Vector2(x,z));
 const {park,wood}=map.publicLandCoverRings;
 for(const rings of [grid.nonCampusGroundRings,map.publicRoadSurfaceRings,park,wood]){
  for(const polygon of rings){
   if(polygon.length===1&&polygon[0].length===3){f.push(polygon[0]);continue;}
   const [outer,...holes]=polygon.map(r=>r.map(i=>points[i])),ids=polygon.flat();
   for(const tri of ShapeUtils.triangulateShape(outer,holes))f.push(tri.map(i=>ids[i]));
  }
 }
 // The rebuilt shopping street and bridge sit above the map grade. Take
 // their actual top faces, never the bridge underside or the guardrails.
 sections.push([0,f.length,'street','ground']);
 const p=new Vector3();
 for(const [name,kind] of [
  ['경인로47길 · 회색 아스팔트와 삼각지','lane'],
  ['Gyeongin-ro','road'],
  ['고척교 · 차도·보도와 난간, 교각 / 하천 징검다리','deck']
 ]){
  const mesh=model.getObjectByName(name);
  if(!mesh)continue;
  mesh.updateWorldMatrix(true,false);
  const {index,attributes:{position},userData}=mesh.geometry,first=v.length,start=f.length;
  const vertex=i=>v.push(p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).toArray());
  if(index){
   for(let i=0;i<position.count;i++)vertex(i);
   for(let i=0;i<index.count;i+=3)f.push([first+index.getX(i),first+index.getX(i+1),first+index.getX(i+2)]);
  }else for(const i of userData.walkFaces){
   f.push([v.length,v.length+1,v.length+2]);
   vertex(i);vertex(i+1);vertex(i+2);
  }
  sections.push([start,f.length,kind,'ground']);
 }
 const footprint=ring=>solids.push([-100,100,ring.map(([x,z])=>[x/100,z/100])]);
 for(const [,,,,rings] of buildings)footprint(rings[0]);
 for(const [,,,ring] of infill)footprint(ring);
 footprint(drum.map(([x,,z])=>[x,z]));
 return createWalkSurface({collisionData:{version:1,unit:1,v,f,solids,sections}});
}
