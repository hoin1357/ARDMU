import {Matrix4,MeshStandardMaterial} from 'three';
import {grid} from './survey-fit-v49.mjs';
import {makePortal} from './walk-world.js';

// R01. The entry is centred in the recessed glass bay. The rear wall
// separates the vestibule from the readers. Turn right for the atrium.
const centre=40.17,front=-8.14,back=-10.83;
function apronHeight(z){
 return .03+Math.max(0,z-front)*.029;
}
export function h1Approach(s,x,z){
 if(s.y<-.39||s.y>.84||z< -11||z> -3.21)return;
 if(x>=44.1&&x<=52.55)return null;
 if(x>=36.78&&x<=44.1&&z<front)return null;
 if(x>=36.99&&x<=43.23&&z<=-6.76)return apronHeight(z);
}

export function fitH1EntranceWalk(data){
 const nav=data.worldNav,h=nav.floors['1h-1f'],l=nav.floors['lib-1f'];
 data.doors=data.doors.filter(d=>d.id!=='hq1-link-2');
 nav.portals=nav.portals.filter(p=>p.id!=='hq1-link-2');
 const d=data.doors.find(d=>d.id==='hq1-link-1');
 d.floor='1h-1f';d.label='1호관 1층 정문';
 d.outside=[centre,apronHeight(front+.84),front+.84];d.inside=[centre,.03,front-.83];
 d.typedEvidence='R01 recessed entrance into Hall 1. Library access is inside the atrium.';
 for(const [j,leaf] of d.leaves.entries()){
  leaf.hinge=[centre+(j ? .97:-.97),.03,front];leaf.end=[centre,.03,front];
  leaf.angle=(j?-1:1)*Math.PI/2;
 }
 const p=nav.portals.find(p=>p.id===d.id);
 Object.assign(p,makePortal(d),{standOutside:d.outside,standInside:d.inside});

 // The surveyed Hall 1 grid stops at the side wall. Extend only its
 // west margin with blocked cells, then open the L-shaped lobby below.
 const [firstX,,w,rows,pitch]=h.gr,extra=Math.ceil((firstX-36.85)/pitch);
 const raw=atob(h.grid),margin='\xff\xff'.repeat(extra);
 h.grid=btoa(Array.from({length:rows},(_,j)=>margin+raw.slice(2*w*j,2*w*(j+1))).join(''));
 h.gr[0]-=extra*pitch;h.gr[2]+=extra;
 l.walkBlocks=l.walkBlocks.filter(b=>!b.id.startsWith('h1-main-'));
 l.walkBlocks.push({id:'library-wall',bounds:[36.7,-11.07,43.64,-10.86],radius:.23,low:-.1,high:.42});
 const link=nav.portals.find(p=>p.id==='hq-library-ground-link');
 Object.assign(link,{z:-13.26,half:.84,outside:[44.23,.03,-13.26],inside:[43.03,.03,-13.26]});
 const origin=[0,.03,0];
 grid(data,'1h-1f',origin,[
  [37.18,43.24,back+.28,front-.26,true],[43.15,44.94,-10.48,-8.54,true],
  [43.63,44.92,-14.08,-12.44,true],
  [43.3,43.94,-16.23,-14.10],[43.3,43.94,-12.42,-10.85]
 ]);
 // Preserve the existing internal library doors and the three reader lanes.
 grid(data,'lib-1f',origin,[
  [36.86,43.62,-15.84,-11.29,true],[43.31,43.8,-16.2,-14.10],[43.31,43.8,-12.42,-10.7],
  [36.62,43.56,-11.23,-7],[40.21,41.15,-14.13,-13.61],[40.21,41.15,-12.91,-12.39],
  ...[-14.52,-13.68,-12.84,-12].map(z=>[41.1,42.76,z-.29,z+.29])
 ]);
}

export function fitH1Entrance(model,{box,cut,block,surface}){
 const hall=model.getObjectByName('DMU_FLOOR_1h-1f'),lib=model.getObjectByName('DMU_FLOOR_lib-1f');
 const outside=id=>model.getObjectByName('exterior_'+id+'@1');
 const metal=0x485454,glass=new MeshStandardMaterial({color:0x89a4ad,transparent:true,opacity:.27,depthWrite:false,roughness:.32});
 const wall=hall.getObjectByName('geometry_18').material;
 const atrium=model.getObjectByName('1호관 홀 임시 외피 · 외부 보기 유지');
 if(atrium)cut(atrium,[44.7,.01,-19.21,53.32,3.56,-19.15]);
 // Keep the fixed window bank on the street wing. Only the return,
 // hidden behind the right sidelight, opens to the existing lobby.
 const sideOpening=[43.42,.012,-10.79,44.79,3.02,-8.26];
 for(const id of [14,18,19,21])cut(hall.getObjectByName('geometry_'+id),sideOpening);
 for(const id of ['96_6','98_7','99_6'])cut(lib.getObjectByName('geometry_'+id),sideOpening,[36.91,.01,-9.65,37.75,3.02,-9.54]);
 for(const mesh of model.getObjectByName('DMU_EXTERIOR').children)
  if(mesh.userData.dmuViewVisibility&&mesh.name.includes('192_192_192'))cut(mesh,sideOpening);
 for(const id of ['192_168_156','132_120_108','108_132_144','84_84_96','168_180_180','204_168_156','72_84_84','192_156_144','192_192_192'])
  cut(outside(id),[43.54,.012,-11.09,44.78,5.5,-7.06]);
 box('H1 upper reveal',wall,43.6,53.32,3.54,5.43,-7.23,-7.14);
 box('H1 return',wall,43.49,43.55,.02,5.43,-8.26,-7.01);
 box('H1 return',wall,43.49,43.55,3.02,5.43,-11.02,-8.26);
 box('H1 soffit',wall,43.49,45.84,3.54,3.63,-11.05,-7.14);
 box('H1 ground lintel',wall,43.62,43.76,3.52,5.43,-15.65,-10.94);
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
 // Cap both faces of the old glass wall, including the fixed door hardware.
 for(const id of ['84_84_96','168_180_180','84_108_108','168_168_156','72_84_84'])
  cut(outside(id),[36.79,.012,-11.35,43.52,3.06,-10.77]);
 const stone=hall.getObjectByName('geometry_21').material;
 box('H1 library partition',stone,36.81,43.66,.014,3.1,-11.066,back);
 box('H1 west return',stone,36.79,36.969,.015,3.55,back,front);
 box('H1 inner ceiling',wall,36.83,43.6,3.02,3.51,back,front);
 cut(outside('192_156_144'),[36.84,-.02,-11.04,43.6,.21,-6.78]);
 box('H1 vestibule floor',0xb3ada3,36.89,43.63,-.07,.039,back,front);
 for(const [x,X] of [[36.89,centre-.97],[centre+.97,43.53]]){
  box('H1 fixed sidelight',glass,x,X,.06,2.27,front-.017,front+.017);
  box('H1 sill',metal,x,X,.03,.085,front-.054,front+.054);
  for(const u of [x,(x+X)/2,X])box('H1 mullion',metal,u-.031,u+.031,.04,3.03,front-.068,front+.068);
 }
 box('H1 transom',glass,36.89,43.53,2.28,3.02,front-.015,front+.015);
 for(const h of [2.24,2.93])box('H1 header',metal,36.89,43.53,h,h+.084,front-.074,front+.074);
 box('H1 threshold',metal,centre-.97,centre+.97,.012,.037,front-.095,front+.095);
 for(const x of [36.95,38.03,39.1,40.17,41.24,42.31,43.46])
  box('H1 canopy rib',metal,x-.038,x+.038,3.267,3.365,front-.08,front+2.13);
 box('H1 canopy glass',glass,36.87,43.54,3.365,3.399,front-.08,front+2.13);
 for(const z of [front,front+.70,front+1.4,front+2.13])
  box('H1 canopy edge',metal,36.85,43.56,3.26,3.38,z-.032,z+.032);
 // Continue the graded paving and the tactile strip to the centre pair.
 const landing=box('H1 paving',0xc4aba0,36.87,43.53,-.21,.03,front,-6.78);
 const pos=landing.geometry.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+apronHeight(landing.position.z+pos.getZ(i))-.03);
 landing.geometry.computeVertexNormals();
 surface(36.99,43.23,front,-6.76,-.39,.84,(x,z)=>apronHeight(z));
 block(36.83,43.53,back,front,-.32,3.03);
 block(37.15,38.04,-7.62,-7.02,-.05,1.3);
 block(43.5,43.65,front,-7.01,-.32,3.3);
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
 tactile(39.32,41.02,-7.89,-7.58,.047,.057);
 tactile(40.04,40.30,-7.58,-6.79,.057,.085);
 tactile(40.04,40.30,-6.79,-3.51,.118,.225);
 tactile(40.04,42.37,-3.51,-3.25,.225,.235);
 for(let i=0;i<4;i++){
  const d=.032+.058*i;
  tactile(40.04+d,40.064+d,-7.58,-6.79,.057,.085,true);
  tactile(40.04+d,40.064+d,-6.79,-3.51,.118,.225,true);
  tactile(40.3,42.11,-3.51+d,-3.486+d,.225+d*.038,.226+d*.038,true);
 }
}
