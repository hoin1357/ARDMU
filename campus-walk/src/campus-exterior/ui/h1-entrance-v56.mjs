import {Matrix4,MeshStandardMaterial,Vector3} from 'three';
import {grid} from './survey-fit-v49.mjs';
import {makePortal} from './walk-world.js';

// Align the original stair, information desk and lobby as one bay with
// the front doors. The library joins on the left, behind the solid pier.
const shift=5.04,centre=47.83-shift,front=-8.14;
function apronHeight(z){
 return .03+Math.max(0,z-front)*.029;
}
export function h1Approach(s,x,z){
 if(s.y<-.39||s.y>.84||z< -11||z> -3.21)return;
 if(x>=44.1&&x<=52.55)return null;
 if(x>=36.78&&x<=44.1&&z<front)return null;
 if(x>=36.99&&x<=44.08&&z<=-6.76)return apronHeight(z);
}

export function fitH1EntranceWalk(data){
 // The replacement benches and the two relocated trunks use the live
 // forecourt collision shapes. Keep the original three west stools.
 data.base.solids=data.base.solids.filter(([,,poly])=>!poly.every(([x,z])=>
  (x>22.55&&x<25.12&&z>14.15&&z<16.42)||
  (x>31.2&&x<31.6&&z>16&&z<16.4)||(x>34.9&&x<35.4&&z>15.3&&z<15.75)));
 const nav=data.worldNav,h=nav.floors['1h-1f'],l=nav.floors['lib-1f'];
 data.doors=data.doors.filter(d=>d.id!=='hq1-link-2');
 nav.portals=nav.portals.filter(p=>p.id!=='hq1-link-2');
 const d=data.doors.find(d=>d.id==='hq1-link-1');
 d.floor='1h-1f';d.label='1호관 1층 정문';
 d.outside=[centre,apronHeight(front+.84),front+.84];d.inside=[centre,.03,front-.83];
 d.typedEvidence='Recessed entrance directly opposite the main staircase. Library access on the left.';
 for(const [j,leaf] of d.leaves.entries()){
  leaf.hinge=[centre+(j ? .97:-.97),.03,front];leaf.end=[centre,.03,front];
  leaf.angle=(j?-1:1)*Math.PI/2;
 }
 const p=nav.portals.find(p=>p.id===d.id);
 Object.assign(p,makePortal(d),{standOutside:d.outside,standInside:d.inside});

 // Move the atrium portion of each row west by 21 cells, retaining
 // the exact staircase elevations. The eastern lift and lounge stay put.
 const [firstX,,w,rows,pitch]=h.gr,extra=Math.round(shift/pitch);
 const raw=atob(h.grid),margin='\xff\xff'.repeat(extra);
 const seam=2*Math.round((53.39-firstX)/pitch);
 h.grid=btoa(Array.from({length:rows},(_,j)=>{
  const row=raw.slice(2*w*j,2*w*(j+1));
  return row.slice(0,seam)+margin+row.slice(seam);
 }).join(''));
 h.gr[0]-=extra*pitch;h.gr[2]+=extra;
 l.walkBlocks=l.walkBlocks.filter(b=>!b.id.startsWith('h1-main-')&&!b.id.startsWith('h1-desk-'));
 l.walkBlocks.push({id:'library-wall',bounds:[36.7,-11.07,38.59,-10.86],radius:.23,low:-.1,high:.42});
 const link=nav.portals.find(p=>p.id==='hq-library-ground-link');
 Object.assign(link,{x:38.59,z:-13.26,half:.84,outside:[39.19,.03,-13.26],inside:[37.99,.03,-13.26]});
 for(const leaf of data.doors.find(d=>d.id==='lib1-hall').leaves){
  leaf.hinge[0]-=shift;leaf.end[0]-=shift;
 }
 const origin=[0,.03,0];
 grid(data,'1h-1f',origin,[
  [38.32,48.35,-8.39,-6.8],[42.09,43.49,-8.97,-8.15,true],
  [38.59,39.88,-14.08,-12.44,true],
  [38.26,38.90,-16.23,-14.10],[38.26,38.90,-12.42,-10.85],
  [47.8,53.95,-18.54,-15.82,true],
  // Gallery alcove, admissions passage and the opening between the brick and glass.
  [53.06,54.13,-16.518,-12.16],[54.14,54.714,-16.51,-12.39,true],
  [54.719,59.377,-16.542,-15.278],[54.718,55.48,-15.28,-14.398],
  [53.66,57.426,-22.518,-19.33,true],[53.66,56.266,-20.456,-19.526],
  [53.66,54.916,-22.549,-20.451],[55.102,56.78,-25.12,-22.46],
  [57.47,59.376,-20.46,-19.504]
 ]);
 grid(data,'lib-1f',origin,[
  [38.3,44,-25.85,-9.5],[34.03,34.44,-13.65,-10.97,true],[34.1,38.29,-15.85,-11.29,true],
  [38.28,38.66,-14.08,-12.44,true],[36.62,38.56,-11.25,-9.49]
 ]);
}

// Move only the west bay of each material batch. Work in world space
// because the merged lettering and the survey meshes use different origins.
function moveBay(o,inside){
 const g=o.geometry,a=g.attributes.position,p=new Vector3(),inv=o.matrixWorld.clone().invert();
 let changed=false;
 for(let i=0;i<a.count;i++){
  p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
  if(!inside(p))continue;
  p.x-=shift;p.applyMatrix4(inv);a.setXYZ(i,p.x,p.y,p.z);changed=true;
 }
 if(changed){a.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();}
}

export function fitH1Entrance(model,{box,cut,block,surface}){
 const hall=model.getObjectByName('DMU_FLOOR_1h-1f'),lib=model.getObjectByName('DMU_FLOOR_lib-1f');
 const outside=id=>model.getObjectByName('exterior_'+id+'@1');
 const metal=0x485454,glass=new MeshStandardMaterial({color:0x89a4ad,transparent:true,opacity:.27,depthWrite:false,roughness:.32});
 const wall=hall.getObjectByName('geometry_18').material;
 const atrium=model.getObjectByName('1호관 홀 임시 외피 · 외부 보기 유지');
 if(atrium)cut(atrium,[38.53,.01,-19.21,53.32,4.96,-19.15]);
 // The entrance occupies the recessed bay. Leave the bank of fixed
 // street windows on the right, including the former second door.
 // Clip the old street-facing walls before shifting the atrium. They
 // otherwise stick through the glazing and project past the canopy.
 for(const id of [14,16,18,19,20])cut(hall.getObjectByName('geometry_'+id),
  [43.36,.01,front-.035,53.38,7.24,-6.9],[53.38,.01,-7.16,73.78,3.575,-6.9]);
 cut(hall.getObjectByName('geometry_16'),[43.36,5.425,-11.05,44,7.24,front]);
 cut(hall.getObjectByName('overhead_11'),[53.18,3.48,-16.29,53.35,3.58,front]);
 for(const n of ['overhead_11','Survey 1h-1f 0'])
  cut(hall.getObjectByName(n),[43.36,.01,front,53.34,5.55,-6.9]);
 hall.traverse(o=>{
  if(!o.isMesh)return;
  // The notice case on the east face has to clear the wall finish.
  if(/^geometry_(18[7-9]|19\d|20[01])$/.test(o.name)){
   o.position.x+=.556;
   return;
  }
  moveBay(o,p=>p.x<=(o.name==='geometry_21'?53.6:53.391));
 });
 const opening=[38.6,.008,-11.12,44.69,5.4,-6.93];
 for(const mesh of model.getObjectByName('DMU_EXTERIOR').children)
  if(mesh.userData.dmuViewVisibility&&mesh.name.includes('192_192_192'))cut(mesh,opening,[38.54,.01,-19.17,48.39,5.41,-10.92]);
 for(const id of ['192_168_156','132_120_108','108_132_144','84_84_96','168_180_180','204_168_156','72_84_84','192_156_144','192_192_192','84_108_108','168_168_156'])
  cut(outside(id),opening,[44.685,.014,-11.35,45.81,5.41,front-.09],[36.79,.012,-11.35,43.52,3.06,-10.77]);
 // The previous doorway clipped this blind diagonally. A single
 // rectangular light lets the window shader follow the actual frame.
 const glazing=outside('108_132_144');
 cut(glazing,[46.51,.843,-7.06,47.401,2.627,-6.94]);
 box('H1 fixed return · '+glazing.name,glazing.material.clone(),46.52,47.4,.85,2.618,-7.052,-6.948);
 // The old planter cap and the foot of the outer shell crossed the new floor.
 cut(outside('168_168_156'),[38.55,.015,-19.15,48.4,3.55,-11.09]);
 cut(outside('192_192_192'),[44.65,-.01,-19.17,44.73,5.4,-8.14]);

 // Shorten the library end wall without moving the terrace or reading rooms.
 for(const id of ['85_6','86_1','90_7','92_7','94_7','95_7','96_6','98_7','103_7','138_6','139_6','140_6','177','195']){
  const o=lib.getObjectByName((['86_1','177','195'].includes(id)?'overhead_':'geometry_')+id);
  cut(o,[38.54,-.1,-26.2,44,5,-9.48]);
 }
 for(const id of ['99_6','163_5','164_5','165_5'])moveBay(lib.getObjectByName('geometry_'+id),()=>true);
 for(const i of [0,1])lib.getObjectByName('Door_ground_library_'+i).traverse(o=>{if(o.isMesh)moveBay(o,()=>true);});
 box('H1 library partition',wall,36.81,38.59,.014,3.1,-11.066,-10.83);
 box('H1 side wall',wall,38.45,38.59,.018,5.4,-11.05,front);
 box('H1 library return',wall,38.49,38.58,.02,4.23,-25.85,-16.25);
 box('H1 west lintel',wall,38.45,38.61,3.04,5.43,-19.19,front);
 box('H1 gallery lip',hall.getObjectByName('geometry_21').material,38.61,38.64,3.024,3.514,-19.06,-14.36);
 // R01 and V14 43 s. Behind the curtain wall the white reveal meets
 // the street wing. The solid west pier screens the library gates.
 // Continue the upper stone courses down behind the directory.
 const granite=outside('192_168_144').material;
 for(let i=0;i<8;i++){
  const z=.55-i*1.184;
  for(let y=3.03;y>.1;y-=.5)
   box('H1 stone return',granite,36.887,36.963,y-.486,y,Math.max(front,z-1.166),z);
 }
 box('H1 west pier',0x343c40,36.85,38.69,.02,5.42,front-.24,front-.085);
 box('H1 east reveal',wall,44.55,48.35,.024,5.42,front-.14,front-.08);
 box('H1 corner cladding',outside('192_168_156').material,44.55,44.7,.01,5.43,front-.09,-6.995);
 box('H1 hallway ceiling',wall,48.3,53.44,3.53,3.63,-19.7,-16.26);
 // Close the step between the registered doors and the recessed upper windows.
 box('H1 curtain head',metal,36.94,44.69,5.385,5.548,-11.04,front+.058);
 const pane=glass.clone();pane.opacity=.17;
 for(const id of ['0_10','3_10'])model.getObjectByName('geometry_'+id).material=pane;
 for(const side of ['W','E']){
  model.getObjectByName('Door_v35_H1_main_2_'+side).removeFromParent();
  const door=model.getObjectByName('Door_v35_H1_main_1_'+side);
  for(const mesh of door.children)if(mesh.geometry?.index?.count===36)mesh.material=pane;
  const move=new Matrix4().makeTranslation(centre-39.188,0,front+10.98);
  door.matrix.copy(door.parent.matrixWorld).invert().multiply(move).multiply(door.matrixWorld);
  door.matrixAutoUpdate=false;door.matrixWorldNeedsUpdate=true;
 }

 cut(outside('192_156_144'),[36.84,-.02,-11.04,43.6,.21,-6.78]);
 // Five glazed bays under the gridded canopy. Keep the registered
 // hinge axes opposite the staircase and fixed glass on either side.
 const ribs=[36.97,38.59,40.205,centre-.97,centre+.97,44.56];
 for(const [x,X] of [[ribs[0],centre-.97],[centre+.97,ribs.at(-1)]]){
  box('H1 fixed glass',glass,x,X,.06,2.27,front-.016,front+.016);
  box('H1 sill',metal,x,X,.03,.085,front-.054,front+.054);
 }
 for(const x of ribs){
  box('H1 mullion',metal,x-.029,x+.029,.04,5.43,front-.066,front+.066);
  box('H1 canopy rib',metal,x-.041,x+.041,3.267,3.384,front-.08,front+2.13);
 }
 box('H1 transom',glass,ribs[0],ribs.at(-1),2.28,5.4,front-.015,front+.015);
 for(const h of [2.24,3.08,3.774,5.344])box('H1 header',metal,ribs[0],ribs.at(-1),h,h+.068,front-.074,front+.074);
 box('H1 threshold',metal,centre-.97,centre+.97,.012,.037,front-.095,front+.095);
 box('H1 canopy glass',glass,36.93,44.59,3.385,3.411,front-.08,front+2.13);
 for(const z of [front,front+.7,front+1.4,front+2.13])
  box('H1 canopy edge',metal,36.93,44.59,3.26,3.38,z-.032,z+.032);

 // Continue the graded paving and the tactile strip to the centre pair.
 const landing=box('H1 paving',0xc4aba0,36.87,45.75,-.21,.03,front,-6.78);
 const pos=landing.geometry.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+apronHeight(landing.position.z+pos.getZ(i))-.03);
 landing.geometry.computeVertexNormals();
 surface(36.99,44.08,front,-6.76,-.39,.84,(x,z)=>apronHeight(z));
 block(36.83,45.8,-11.05,front,-.32,3.03);
 block(37.15,38.04,-7.62,-7.02,-.05,1.3);
 block(44.12,52.55,-7.08,-3.21,-.36,1.24);
 // Return the hedge to the stone pier, closing the exposed soil edge.
 box('H1 planting edge',0x9e8b7c,44.115,44.58,-.05,.803,-7.04,-3.2);
 box('H1 coping',0xc4bdb1,44.09,44.59,.802,.873,-7.04,-3.2);
 for(let i=0;i<6;i++)box('Library hedge',i%2?0x525f38:0x485934,44.52,45.27,.632,1.26+.034*Math.sin(i*2),-6.922+i*.62,-6.297+i*.62);
 cut(outside('192_168_108'),[39,-.01,-10.4,42.4,.35,-3.25]);
 // The ground rises from the sill to the street. Match the two pitches
 // and connect the existing wayfinding line without a branch to the lawn.
 function tactile(x,X,z,Z,y,Y,raised=false){
  const strip=box('H1 tactile',raised?0xeac252:0xdab147,x,X,y-.012,y+(raised?.014:.008),z,Z);
  const p=strip.geometry.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+(Y-y)*(.5+p.getZ(i)/(Z-z)));
  strip.geometry.computeVertexNormals();
 }
 tactile(41.94,43.64,-7.89,-7.58,.047,.057);
 tactile(42.66,42.92,-7.58,-6.79,.057,.085);
 tactile(42.66,42.92,-6.79,-3.51,.118,.225);
 tactile(42.024,42.92,-3.51,-3.25,.225,.235);
 for(let i=0;i<4;i++){
  const d=.032+.058*i;
  tactile(42.66+d,42.684+d,-7.58,-6.79,.057,.085,true);
  tactile(42.66+d,42.684+d,-6.79,-3.51,.118,.225,true);
  tactile(42.28,42.66,-3.51+d,-3.486+d,.225+d*.038,.226+d*.038,true);
 }
}
