import {Vector3} from 'three';

// V05 35.5–43.7 s, V32 51–54 s. The low seat faces the cross-corridor.
// Its raised return runs towards the plaza, parallel to the display cases.
const cross=[-54.84,-53.70,-53.82,-51.27];
const arm=[-54.69,-51.82,-52.66,-51.27];
const lounge=[-61.27,-46.08,-59.68,-44.42];

export function fitH4Furniture(model,{box}){
 const floor=model.getObjectByName('DMU_FLOOR_4h-1f');
 const part=id=>floor.getObjectByName('geometry_'+id);
 for(const id of ['191_3','192_3','433'])part(id).removeFromParent();
 const [x,z,X,Z]=cross,[u,v,U,V]=arm;
 box('H4 seat base',0x535658,x+.13,X-.09,12.75,13.05,z+.16,Z-.14);
 box('H4 low oak seat',0xb7824c,x,X,13.05,13.13,z,Z);
 box('H4 seat return base',0x535658,X,U-.10,12.75,13.13,v+.06,V-.09);
 box('H4 raised oak seat',0xb7824c,u,U,13.13,13.215,v,V);
 // P82. The front face of the planter is nearly square.
 const rim=13.64;
 box('H4 planter',0x444c59,u,u+.55,13.13,rim,v-.55,v);
 box('H4 potting soil',0x39342d,u+.02,u+.53,rim,rim+.006,v-.53,v-.02);

 // Preserve the surveyed foliage and the multi-colour booth seating meshes.
 const p=new Vector3();
 function reshape(o,edit){
  const g=o.geometry,a=g.attributes.position,inv=o.matrixWorld.clone().invert();
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
   edit(p);
   p.applyMatrix4(inv);a.setXYZ(i,p.x,p.y,p.z);
  }
  a.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
 }
 for(const id of ['404','405','406']){
  const palm=part(id);
  // The lower fronds spread to the rim around the taller central plant.
  for(const dx of [-.13,.13])for(const dz of [-.13,.13]){
   const fronds=palm.clone();
   fronds.geometry=palm.geometry.clone();palm.parent.add(fronds);
   reshape(fronds,p=>{
    p.set(u+.275+dx+.51*(p.z+52.15),rim+.39*(p.y-13.646),v-.275+dz-.51*(p.x+49.41));
   });
  }
  reshape(palm,p=>{
   p.x+=u+.275+49.41;p.z+=v-.275+52.15;p.y=rim+(p.y-13.646)*1.22;
  });
 }
 // P84 and V05 46.5 s. The island sits closer to the study booths.
 // The rear grey bench is slightly lower than the two coloured seats.
 // Keep the same footprint for walking and leave the wall bench fixed.
 const [a,b,A,B]=lounge;
 for(const id of ['343','382','383','384'])reshape(part(id),p=>{
  if(p.x< -62)return;
  const rear=p.x< -60.5;
  p.x=rear?a+(p.x+61.34)*1.03:A+(p.x+59.435)*.84;
  p.z=b+(p.z+46.4)*(B-b)/2.36;
  if(p.y>13)p.y=(rear?13.10:13.153)+(id==='343'?0:(p.y-13.09)*.54);
 });
}

export function fitH4Walk(data){
 const f=data.worldNav.floors['4h-1f'],[u,v,w,h,s]=f.gr;
 const bytes=Uint8Array.from(atob(f.grid),c=>c.charCodeAt(0));
 // Release only the old seat footprints in the baked 24 cm indoor grid.
 // The registered room floor is at base height (2500 cm in the offset grid).
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=u+s*i+f.matrix[12],z=v+s*j+f.matrix[14];
  if(x>=-50.3&&x<=-47.2&&z>=-53.36&&z<=-51.1||
     x>=-61.65&&x<=-59.20&&z>=-46.52&&z<=-43.90){
   const k=2*(j*w+i);
   bytes[k]=2500&255;bytes[k+1]=2500>>8;
  }
 }
 f.grid=btoa(String.fromCharCode(...bytes));
 for(const [id,bounds] of [['cross',cross],['return',arm],['lounge',lounge]])
  f.walkBlocks.push({id:'h4-seat-'+id,bounds,low:12.45,high:13.15,radius:.22});
}
