import {Float32BufferAttribute, IcosahedronGeometry, Mesh, MeshStandardMaterial, Vector3} from 'three';

// P23–25, P90–91 and R24. The exterior is batched by material. Work on
// the original vertices so neither the landing nor the booth is duplicated.
export function fitHall2(model,{box,block,group,cut}){
 const exterior=model.getObjectByName('DMU_EXTERIOR');
 const part=id=>exterior.getObjectByName('exterior_'+id+'@1');
 const p=new Vector3();
 function reshape(id,edit){
  const o=part(id),g=o.geometry,src=g.attributes.position,inv=o.matrixWorld.clone().invert();
  const dst=new Float32BufferAttribute(new Float32Array(src.count*3),3);
  for(let i=0;i<src.count;i++){
   p.fromBufferAttribute(src,i).applyMatrix4(o.matrixWorld);
   edit(p,i);
   p.applyMatrix4(inv);
   dst.setXYZ(i,p.x,p.y,p.z);
  }
  g.setAttribute('position',dst);
  g.computeBoundingBox();g.computeBoundingSphere();
 }

 // Pull the entire rounded planter end back behind the curved booth glass.
 // Preserve the arc, shortening only the straight run after the last shrub.
 for(const id of ['228_192_156','168_168_156','192_180_132']){
  reshape(id,(v,i)=>{
   if(v.x<60.9||v.x>91.81||v.z< -49.44||v.z> -46.62||v.y<8.63||v.y>13.95)return;
   const shift=Math.min(3.04,Math.max(0,(v.x-84.31)*.5));
   v.x-=shift;v.y+=.1*shift;
   // The sidewall's bottom edge must meet the lower carriageway.
   if(id==='228_192_156'&&i<284&&i%4<2)v.y-=1.55;
  });
 }

 // Stand both complete trees at the original planting points. Retire only
 // the two old placeholder forks, preserving bicycle racks and undergrowth.
 cut(part('72_60_48'),[78.32,10,-66.76,79.4,14.3,-65.88],[78.44,10,-81.2,79.73,14.26,-80.51]);
 const trees=[
  [82.937,12.606,-79.314,77.84,10.25,-81.68,.54,.44],
  [79.562,12.494,-61.246,78.612,10.12,-66.224,.83,.83]
 ];
 function plant(v,[x,y,z,X,Y,Z,width,depth]){
  const t=Math.min(1,Math.max(0,v.y-y));
  v.set(X+(v.x-x)*(1+(width-1)*t),Y+(v.y-y)*1.27,Z+(v.z-z)*(1+(depth-1)*t));
 }
 reshape('84_72_72',(v,i)=>{
  if(i>=106930&&i<119510)plant(v,trees[+(i>=113220)]);
 });
 for(const [t,id,start] of [[0,'120_60_48',10108],[1,'108_84_60',2214]]){
  reshape(id,(v,i)=>{if(i>=start&&i<start+722)plant(v,trees[t]);});
 }
 for(const [,,,x,y,z] of trees)block(x-.2,x+.2,z-.2,z+.2,y-.4,y+1);

 // Raise the existing stair cheeks without touching the sixteen treads.
 const slope=(12.878-10.654)/(70.53-64.378);
 reshape('156_132_120',(v,i)=>{
  if(i>=96&&i<736&&v.y>12.82-(v.x-64.378)*slope)v.y+=.36;
 });
 const stone=0xb18e7f,cap=0xc8a898;
 for(const [z,d] of [[-78.704,-1],[-70.036,1]]){
  // P22: the north planter returns on the stair cheek, clear of the lane.
  const shift=d<0 ? .28 : 0;
  const coping=box('H2 stair coping',cap,64.17+shift,70.74,12.126-shift*slope/2,12.212-shift*slope/2,z-.17,z+.17);
  coping.rotation.z=-Math.atan(slope);
  const end=z+d*1.35;
  box('H2 landing cheek',stone,64.1+shift,64.38+shift,12.01,13.24,Math.min(z,end)-.14,Math.max(z,end)+.14);
  box('H2 landing coping',cap,64.07+shift,64.4+shift,13.24,13.326,Math.min(z,end)-.17,Math.max(z,end)+.17);
  const edge=z+d*.138;
  box('H2 raised bed',stone,64.38,66.54,10.28,12.66,Math.min(edge,end),Math.max(edge,end));
  box('H2 topsoil',0x6e5e45,64.39,66.48,12.66,12.69,Math.min(edge,end)+.03,Math.max(edge,end)-.03);
  block(64.1+shift,66.54,Math.min(z,end)-.14,Math.max(z,end)+.14,10.28,13.2);
 }
 const crown=new IcosahedronGeometry(1,1),leaves=new MeshStandardMaterial({color:0x52673a,roughness:1});
 for(const [x,y,z,r] of [[65,13.1,-79.58,.85],[65.8,12.98,-79.44,.73],[65.1,13.05,-69.22,.86],[66.2,12.82,-69.21,.84],
  [84.9,10.48,-48.02,.95],[85.94,10.3,-48.16,.89],[87.05,10.25,-47.93,.98],[87.94,10.12,-48.13,.7]]){
  const shrub=new Mesh(crown,leaves);shrub.name='H2 planter shrub';
  shrub.position.set(x,y,z);shrub.scale.set(r,.78*r,.93*r);group.add(shrub);
 }
}
