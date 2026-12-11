// Owner review: retain the transverse seat facing the open courtyard;
// remove only its perpendicular partner next to the large tree.
const key='h7SingleBenchV29';
export function apply(T,scene){
 if(scene.userData[key])return scene.userData[key];
 if(!scene.userData.h7PhotoLayoutV28?.applied)return {applied:false,reason:'expected current Hall 7 courtyard'};
 const a=[],b=[];
 scene.traverse(o=>{
  if(!o.isMesh||!o.userData.dmuV28Seat||!o.visible)return;
  if(/^7호관 · 큰나무 뒤 ㄱ자 벤치 세로(?: |$)/.test(o.name))b.push(o);
  if(/^7호관 · 큰나무 뒤 ㄱ자 벤치 가로(?: |$)/.test(o.name))a.push(o);
 });
 if(a.length!==4||b.length!==4)return {applied:false,reason:'cannot uniquely identify both benches',a:a.length,b:b.length};
 const bounds=new T.Box3();const removedTriangles=b.reduce((n,o)=>{
  bounds.union(new T.Box3().setFromObject(o,true));
  return n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
 },0);
 for(const o of b)o.visible=false;
 return scene.userData[key]={applied:true,removedBenches:1,remainingBenches:1,removedTriangles,
    bounds:[bounds.min.toArray(),bounds.max.toArray()],scope:'only perpendicular bench at forecourt tree'};
}
