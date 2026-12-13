import {Vector3} from 'three';
import {registerClubRoom} from './detail-clubs-v58.mjs';
import {room} from './survey-fit-v49.mjs';
import {details} from './detail-kit-v58.mjs';
import {glaze} from './glass-v59.mjs';

// V05 35.5–43.7 s, V32 51–54 s. The low seat faces the cross-corridor.
// Its raised return runs towards the plaza, parallel to the display cases.
const cross=[-54.84,-53.70,-53.82,-51.27];
const arm=[-54.69,-51.82,-52.66,-51.27];
const lounge=[-61.27,-46.08,-59.68,-44.42];

export function fitH4Furniture(model,{box}){
 northStair(model);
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

// V05 00:06–13. The return runs above the store door and the orange
// posts carry the landing. The two stops of the glass lift fix the rise.
const start=-54.82,run=.24,rise=3.54/20,turn=start+10*run;
function northStair(model){
 const {remove,cut,box:pane}=room(model,'4h-1f',[0,0,0]);
 // The old 12 treads stopped at 1.98 m. Their separate tread pattern alone
 // had 17,958 faces. Batch the two full flights, nosings and steelwork.
 remove('geometry_76_3','geometry_77_3','geometry_78_3','geometry_79_3',
  'geometry_275_1','geometry_276_1','geometry_322','geometry_323');
 // The high light in V05 00:13 aligns with the green sash on the outside.
 const light=[-51.58,-50.53,15.47,16.08,-88.28,-87.81];
 cut('overhead_50',[-54.91,-51.43,15.91,17.36,-89.01,-85.09],light);
 cut('geometry_56_3',[-54.95,-51.41,15.932,17.27,-89.04,-85.03],light);
 // The exterior shell crossed both flights and projected into the lobby.
 for(const mesh of model.getObjectByName('DMU_EXTERIOR').children){
  if(!mesh.isMesh)continue;
  if(/exterior_(168_180_168|120_132_132|180_168_144)@1/.test(mesh.name))cut(mesh,light);
  if(/exterior_(168_180_168|192_192_180)@1/.test(mesh.name))
   cut(mesh,[-56.47,-51.42,12.74,19.53,-86.44,-86.38]);
 }

 const {box,sign,finish}=details(model,'4h-1f');
 const steel=0xa7aaa8,edge=0x767b7c,orange=0xdc7437,wall=0xeae8df;
 const beam=(color,x,X,y,Y,z,w,h)=>{
  const r=Math.hypot(X-x,Y-y)/2,u=(x+X)/2,v=(y+Y)/2;
  box(color,u-r,u+r,z-w/2,z+w/2,v-h/2,v+h/2).rotateZ(Math.atan2(Y-y,X-x));
 };
 // Enclose the upper landing above the lobby soffit, leaving an open
 // stairwell over both runs. This floor export ends at the landing.
 box(wall,-55.62,-51.42,-89.04,-85.05,19.48,19.59);
 box(wall,-51.501,-51.42,-89.04,-85.05,16.08,19.48);
 box(wall,-51.501,-51.42,-89.04,-88.28,15.928,16.08);
 box(wall,-51.501,-51.42,-87.81,-85.05,15.928,16.08);
 for(const z of [-88.29,-87.825])box(edge,-51.525,-50.55,z,z+.023,15.45,16.10);
 for(const y of [15.454,16.066])box(steel,-51.55,-50.55,-88.29,-87.802,y,y+.023);
 glaze(pane('geometry_58_3',-51.483,-51.476,-88.27,-87.815,15.47,16.08),.24);
 box(wall,-55.62,-51.5,-85.12,-85.05,15.928,19.48);
 box(wall,-55.62,-51.5,-89.04,-88.97,15.928,19.48);
 box(wall,-55.62,-55.54,-88.97,-85.12,15.93,19.48);
 box(steel,-55.54,start,-88.97,-85.12,15.943,16.29);
 // Underside of the next stair, directly over the first flight.
 for(let i=0;i<10;i++){
  const x=start+i*run,y=16.29+(i+1)*rise;
  box(steel,x,x+run,-88.97,-87.12,y-.193,y);
 }
 for(const z of [-88.94,-87.15])beam(edge,start,turn,16.12,17.89,z,.054,.197);
 box(steel,turn,-51.5,-88.97,-87.12,17.87,18.06);
 box(wall,start,-51.5,-87.15,-87.12,18.06,19.48);
 box(steel,turn,-51.5,-88.97,-85.12,14.36,14.52);
 box(steel,-54.588,-54.556,-86.9,-85.19,14.519,16.09);
 box(edge,-54.584,-54.553,-86.893,-85.19,14.516,14.537);
 // Services door at the second landing, separated from the stair rail.
 box(edge,-55.54,-55.5,-86.62,-85.49,16.29,18.47);
 box(0xc5c6c0,-55.5,-55.48,-86.575,-85.535,16.298,18.421);
 box(edge,-55.48,-55.41,-86.45,-86.28,17.2,17.24);
 sign(-55.47,17.94,-86.06,Math.PI/2,.195,.24,'2',0x234b74);
 for(const [x,z] of [[-51.58,-85.206],[-51.58,-88.878],[-54.898,-85.206]]){
  box(orange,x-.073,x+.073,z-.064,z+.064,12.75,19.48);
  for(const u of [-.077,.077])box(orange,x+u-.009,x+u+.009,z-.088,z+.088,12.75,19.48);
 }
 for(const upper of [false,true]){
  const base=upper?14.52:12.75,z=upper?-86.97:-88.97,Z=z+1.85;
  const rail=upper?z+.037:Z-.037,wallRail=upper?Z-.068:z+.068;
  for(let i=0;i<10;i++){
   const x=start+run*i,y=base+(upper?10-i:i+1)*rise;
   box(i%2?0x9fa4a7:0xa3a8aa,x,x+run,z,Z,y-rise-.014,y-.022);
   box(steel,x,x+run,z,Z,y-.022,y);
   const n=x+(upper?run-.042:.042);
   box(i===0&&!upper?0xe7bb40:edge,n-.018,n+.018,z+.043,Z-.043,y,y+.003);
   if(upper)box(steel,x,x+run,z-.002,z+.048,12.75,y-rise);
  }
  const a=upper?16.29:12.75+rise,b=upper?14.52+rise:14.52;
  for(const h of [.49,.965])beam(orange,start,turn,a+h,b+h,rail,.041,.045);
  for(const z0 of [z+.021,Z-.021])beam(edge,start,turn,a-.112,b-.112,z0,.044,.184);
  beam(orange,start,turn,a+.908,b+.908,wallRail,.046,.045);
  for(let i=0;i<=6;i++){
   const x=start+i*(turn-start)/6,y=a+(b-a)*i/6;
   box(orange,x-.018,x+.018,rail-.018,rail+.018,y-.178,y+.965);
   if(i%2===1)box(orange,x-.012,x+.012,wallRail-.073,wallRail+.073,y+.89,y+.916);
  }
 }
 // Close the ends of the centre rail and support the landing from below.
 for(const y of [15.01,15.485])box(orange,turn-.02,turn+.02,-87.17,-86.92,y-.021,y+.021);
 box(orange,start-.025,start+.025,-87.17,-86.92,12.75,17.255);
 for(const z of [-88.93,-87.105,-85.16]){
  box(edge,turn,-51.5,z-.035,z+.035,14.273,14.36);
 }
 box(0x6b7275,-53.86,-52.6,-87.144,-86.949,19.424,19.48);
 box(0xfffae8,-53.818,-52.642,-87.104,-86.989,19.412,19.424);
 finish();
}

export function fitH4Walk(data){
 registerClubRoom(data);
 const f=data.worldNav.floors['4h-1f'],[u,v,w,h,s]=f.gr;
 const bytes=Uint8Array.from(atob(f.grid),c=>c.charCodeAt(0));
 // Keep the stair treads and the corrected seating in the 24 cm grid.
 // The registered room floor is at base height (2500 cm in the offset grid).
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=u+s*i+f.matrix[12],z=v+s*j+f.matrix[14];
  if(x>=start-.13&&x<=-51.756&&z>=-88.69&&z<=-85.35){
   const k=2*(j*w+i),step=Math.floor((x-start)/run);
   let n=null;
   if(x>=turn+.11)n=10;
   else if(z< -87.37)n=step+1;
   else if(z> -86.73)n=20-Math.max(0,step);
   const cm=n==null?65535:2500+Math.round(n*rise*100);
   bytes[k]=cm&255;bytes[k+1]=cm>>8;
   continue;
  }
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
