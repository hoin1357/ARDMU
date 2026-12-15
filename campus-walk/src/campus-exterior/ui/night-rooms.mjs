import {AdditiveBlending,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,Vector3,DoubleSide} from 'three';
import {westStops} from './lift-west-v59.mjs';
import {group,parts,mesh,halo} from './night-props.mjs';

const lib=(x,z,yaw=0)=>({x,z,y:13.03754,r:'floor:lib-4f',yaw});
const hall=(x,z,yaw=0)=>({x,z,y:13,r:'floor:3h-1f',yaw});
const jamb=-25.32,threshold=-78.48;
// The lobby wall is rotated with the west building. Keep the peek and
// collision volumes relative to the surveyed lift sill.
const lift=westStops[0],s=Math.sin(lift.yaw),c=Math.cos(lift.yaw);
const lobby=(u,d)=>({x:lift.x+c*u+s*d,y:lift.y,z:lift.z-s*u+c*d,r:'floor:'+lift.floor});
export const recess={
 approach:lobby(.8,.87),under:{...lobby(2.06,.61),y:lift.y+.91,yaw:3.04},
 start:lobby(-4.8,1.7),stop:lobby(-.48,1.4),pass:lobby(-6.5,1.2)
};
function screen(root,nav){
 const frame=group(root,'승강기 옆 가림막',lift.x,lift.y,lift.z,lift.yaw);
 const {box,finish}=parts(frame);
 const edge=0x383e41;
 for(const x of [1.57,3.35]){
  box(edge,x,.051,1.39,.11,.064,.5,.008);
  box(edge,x,1.01,1.39,.056,1.92,.065);
 }
 for(const y of [.15,1.944])box(edge,2.46,y,1.39,1.8,.052,.065);
 // A narrow slatted partition leaves the return open along the wall.
 for(let i=0;i<21;i++)box(i%3===0?0x987654:0xab8965,1.645+i*.0814,1.04,1.39,.058,1.765,.088,.003,0,.19);
 finish();
 halo(frame,2.47,.012,1.09,2.72,1.82,0x060905,.74);
 const floor=nav.floors.get(lift.floor),sample=floor.sample;
 floor.sample=(x,z)=>{
  const u=c*(x-lift.x)-s*(z-lift.z),d=s*(x-lift.x)+c*(z-lift.z);
  if(u>1.34&&u<3.58&&d>1.11&&d<1.68)return null;
  return sample(x,z);
 };
 return ()=>{floor.sample=sample;};
}
const tableFront=lib(14.16,-6.34,-Math.PI/2);
export const hideouts={
 hide:{
  approach:tableFront,under:{x:12.44,y:13.638,z:-6.64,yaw:Math.PI/2},
  start:lib(17.4,-8.8),stop:tableFront,pass:lib(14.16,-11.8),
  patrol:[lib(14.16,-8.8),tableFront,lib(14.16,-3.46),tableFront,lib(14.16,-8.15)]
 },
 class:{
  exit:hall(jamb,threshold),approach:hall(jamb,-80.45,Math.PI/2),under:{x:-24.24,y:13.4,z:-80.45,yaw:-2.73},
  start:hall(-19.50,-77.28),pass:hall(-31.20,-77.28),door:'h3-114'
 }
};

// Only this door in the surveyed corridor becomes operable in the night game.
// Keep the rest of the floor grid, including both walls and the rear windows.
export function registerClassroom(nav){
 const floor=nav.floors.get('3h-1f'),sample=floor.sample;
 let open=1;
 floor.sample=(x,z)=>{
  if(Math.abs(x-jamb)<.29&&Math.abs(z-threshold)<.46)return open>.82?13:null;
  if(x>-27.61&&x< -23.03&&z<threshold-.45&&z> -88.69){
   if(x< -25.58&&x> -26.12&&z> -79.76)return null;
   if(x> -25.09&&x< -23.39&&z< -79.92&&z> -81.4)return null;
   if(Math.abs(x+25.4)<.99&&z< -82.23&&z> -87.12)return null;
  }
  return sample(x,z);
 };
 return {door(t){open=t;},dispose(){floor.sample=sample;}};
}

// Door skins, pulls and closers are spread across three shared mesh batches.
// Omit only triangles inside the leaf, keeping the jamb and the room number.
function uncoverDoor(model){
 const floor=model.getObjectByName('DMU_FLOOR_3h-1f'),undo=[],v=new Vector3();
 floor.updateWorldMatrix(true,true);
 floor.traverse(o=>{
  if(!['geometry_40_2','geometry_31_2','Fittings 3h-1f objects'].includes(o.name))return;
  const g=o.geometry,index=g.index,attr=g.attributes.position;
  const moving=new Set();
  for(let i=0;i<attr.count;i++){
   v.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);
   const dx=Math.abs(v.x-jamb),dz=Math.abs(v.z-threshold);
   if(dx>.523||dz>.17||v.y<13.011||v.y>15.177)continue;
   if(o.name==='geometry_31_2'&&(v.y<13.89||v.y>14||dx>.46))continue;
   if(o.name==='Fittings 3h-1f objects'&&dx>.488)continue;
   moving.add(i);
  }
  if(!moving.size) return;
  const kept=[];
  for(let i=0;i<index.count;i+=3){
   const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
   if(!moving.has(a)||!moving.has(b)||!moving.has(c))kept.push(a,b,c);
  }
  g.setIndex(kept);
  undo.push(()=>g.setIndex(index));
 });
 return ()=>undo.forEach(restore=>restore());
}

function seminarDoor(root){
 const hinge=group(root,'114호 세미나실 출입문',jamb-.488,13,threshold);
 const leaf=parts(hinge,{roughness:.52,metalness:.18});
 const panel=0x777c83,frame=0x353b42,steel=0xb1b6b7;
 // Tall safety glass keeps the passing footsteps visible from floor level.
 leaf.box(panel,.224,1.084,0,.448,2.13,.044);
 leaf.box(panel,.886,1.084,0,.18,2.13,.044);
 for(const [y,h] of [[.108,.178],[2.046,.206]])leaf.box(panel,.622,y,0,.348,h,.044);
 for(const x of [.454,.79])leaf.box(frame,x,1.07,0,.024,1.764,.054);
 for(const y of [.203,1.937])leaf.box(frame,.622,y,0,.316,.022,.054);
 for(const side of [-1,1]){
  leaf.box(steel,.888,.947,side*.027,.069,.113,.013,.003);
  leaf.box(frame,.888,.947,side*.062,.035,.035,.074,.004);
  leaf.box(steel,.822,.947,side*.09,.165,.026,.028,.006);
 }
 leaf.box(steel,.19,2.048,.061,.287,.067,.077,.004);
 leaf.box(frame,.32,2.102,.071,.314,.018,.017,0,0,.17);
 leaf.finish();
 const pane=new MeshStandardMaterial({color:0x64818a,roughness:.25,transparent:true,opacity:.19,side:DoubleSide,depthWrite:false});
 mesh(hinge,new PlaneGeometry(.324,1.733),pane,.622,1.07,0);
 return hinge;
}

function seminarRoom(root){
 const {box,add,finish}=parts(root),wood=0xc1b8a6,edge=0x6d655e,aluminium=0x818883,ink=0x23292c;
 // The two rear desks are original survey meshes. Leave a clear centre aisle
 // alongside the near table so the player can reach and leave the hideout.
 for(const [x,z] of [[-24.24,-80.45],[-25.4,-82.75]]){
  box(wood,x,13.732,z,1.24,.036,.60,.008);
  box(edge,x,13.707,z,1.233,.015,.593);
  for(const s of [-1,1]){
   box(aluminium,x+s*.558,13.681,z,.049,.041,.53);
   box(aluminium,x+s*.558,13.049,z,.047,.04,.53);
   for(const side of [-1,1]){
    box(aluminium,x+s*.558,13.362,z+side*.232,.034,.637,.034);
    box(ink,x+s*.558,13.019,z+side*.232,.049,.037,.049,.003);
   }
  }
  box(ink,x,13.659,z-.203,1.09,.055,.025);
  const cx=x+.107,cz=z-.499;
  box(ink,cx,13.447,cz,.432,.046,.418,.017);
  box(ink,cx,13.699,cz-.207,.425,.286,.045,.018,-.106);
  for(const s of [-1,1]){
   box(aluminium,cx+s*.178,13.548,cz-.188,.022,.276,.023);
   for(const side of [-1,1])box(ink,cx+s*.178,13.217,cz+side*.166,.027,.426,.027);
  }
  halo(root,x,13.007,z-.165,2.19,2.12,0x030810,.65);
 }
 // Chalkboard and chalk rail on the wall across from the hideout.
 box(aluminium,-27.583,14.45,-81.56,.049,1.218,3.312);
 box(0x324944,-27.555,14.45,-81.56,.01,1.16,3.25);
 box(aluminium,-27.52,13.84,-81.56,.152,.026,3.312);
 box(ink,-27.452,13.852,-81.56,.015,.033,3.312);
 box(0x887151,-27.505,13.887,-80.67,.069,.052,.146,.005);
 box(0xddd8c8,-27.513,13.862,-80.95,.015,.015,.084,.004,0,.18);
 // Continue the corridor's tile spacing and the conduit above the skirting.
 for(let i=1;i<=7;i++)add(new PlaneGeometry(.006,10.13),0xaba9a2,-27.72+i*.6,13.002,-83.61,-Math.PI/2);
 for(let i=1;i<=16;i++)add(new PlaneGeometry(4.56,.006),0xaba9a2,-25.32,13.002,-78.48-i*.6,-Math.PI/2);
 box(0xbfbeb6,-23.067,13.244,-83.58,.064,.104,10.05);
 for(const z of [-80.72,-82.52,-85.71]){
  box(0xe9e5d9,-23.107,13.244,z,.02,.093,.149);
  for(const k of [-.033,.033])box(0x454545,-23.12,13.244,z+k,.009,.043,.043,.004);
 }
 for(const x of [-24.523,-24.43]){
  box(0xd6d3c4,x,14.259,-78.553,.085,.143,.025,.004);
  for(const y of [14.232,14.286])box(0xc2c2b7,x,y,-78.575,.063,.05,.022,.002);
 }
 // Park the roller screen above the board and leave the chalk face unobstructed.
 box(0xe2dfd8,-27.49,15.373,-81.56,.169,.141,3.41,.012);
 box(0x333436,-27.47,15.272,-81.56,.026,.052,3.23);
 box(0x7c817d,-27.471,15.18,-81.56,.009,.18,.007);
 box(ink,-27.471,15.088,-81.56,.019,.038,.015,.006);
 // A few loose handouts remain on the middle desk, away from the pickup.
 for(let i=0;i<3;i++)box(0xd9d8cc,-25.76+.024*i,13.751+i*.002,-82.77+i*.013,.209,.002,.285,0,0,.14*i);
 for(let i=0;i<7;i++)box(0x808784,-25.71+i*.005,13.7567,-82.83+i*.019,.13,.001,.005,0,0,.28);
 for(const z of [-81.6,-85.68]){
  box(aluminium,-25.32,16.125,z,1.279,.065,.192);
  box(0xd9e4e3,-25.32,16.09,z,1.234,.012,.157);
 }
 finish();
}

export function createNightRooms({scene,model,nav,camera}){
 const walk=registerClassroom(nav),restore=uncoverDoor(model);
 const root=group(scene,'야간 은신처'),hinge=seminarDoor(root),restoreScreen=screen(root,nav);
 seminarRoom(root);
 root.updateMatrixWorld(true);
 root.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=o.receiveShadow=true;});
 // Only the long counter and its three supports are in this survey batch.
 // Share its exact surface so the warm hint never bleeds onto other furniture.
 const table=model.getObjectByName('DMU_FLOOR_lib-4f').getObjectByName('geometry_264_5');
 const bias=camera.reversedDepth?1:-1;
 const sheen=new Mesh(table.geometry,new MeshBasicMaterial({color:0xffbd72,transparent:true,depthWrite:false,
  blending:AdditiveBlending,polygonOffset:true,polygonOffsetFactor:bias,polygonOffsetUnits:bias}));
 sheen.visible=false;table.add(sheen);sheen.updateWorldMatrix(true,false);
 // The opening between the near end panel and divider is where E works.
 // Let light spill from under that bay onto the aisle, even at the pulse's low point.
 const bay=group(root,'열람실 책상 아래',13.245,tableFront.y,tableFront.z,Math.PI/2);
 const rim=halo(bay,0,.944,0,3.38,.64,0xffcf72,0,false);
 const opening=halo(bay,0,.43,0,2.58,1.58,0xffaf44,0,false);
 const floor=halo(bay,0,.012,.23,3.18,2.38,0xffb04e,0);
 for(const glow of [rim,opening,floor])glow.blending=AdditiveBlending;
 bay.visible=false;bay.updateWorldMatrix(true,true);
 function glow(active,time=0){
  bay.visible=sheen.visible=active;
  if(!active)return;
  const pulse=.5+.5*Math.sin(time*3.75);
  sheen.material.opacity=.27+.17*pulse;
  rim.opacity=.38+.26*pulse;
  opening.opacity=.14+.12*pulse;
  floor.opacity=.39+.26*pulse;
 }
 function door(t){
  walk.door(t);
  hinge.rotation.y=t*Math.PI*.5;
  hinge.updateMatrixWorld(true);
 }
 door(1);
 return {door,glow,dispose(){
  sheen.removeFromParent();sheen.material.dispose();
  walk.dispose();restore();restoreScreen();root.removeFromParent();
  root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});
 }};
}
