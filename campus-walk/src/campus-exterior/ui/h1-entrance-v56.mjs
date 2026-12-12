import {Matrix4,MeshStandardMaterial} from 'three';
import {grid} from './survey-fit-v49.mjs';
import {makePortal} from './walk-world.js';

// V14 00:41–46 and P01. Use the lobby's own two door frames opposite
// the stairs. The library entrance stays on the wall of the blue display.
const banks=[[39.188,48.41],[42.33,50.41]],front=-7.05;
function apronHeight(x,z){
 const t=Math.max(0,Math.min(1,(47.3-x)/2.85));
 return (1-t)*(.03+Math.max(0,z+5.65)*.073)+t*(.108+(z+7)*.033);
}
export function h1Approach(s,x,z){
 if(s.y>=-.39&&s.y<=.84&&x>=44.18&&x<=52.2&&z>=-6.84&&z<=-3.49)return apronHeight(x,z);
}

export function fitH1EntranceWalk(data){
 const nav=data.worldNav,h=nav.floors['1h-1f'],l=nav.floors['lib-1f'];
 for(const [i,[,x]] of banks.entries()){
  const d=data.doors.find(d=>d.id==='hq1-link-'+(i+1));
  d.floor='1h-1f';d.outside=[x,.03,front+.84];d.inside=[x,.03,front-.83];
  d.typedEvidence='P01 double pairs opposite the atrium stair, separate library doors on the left going in (V14).';
  for(const [j,leaf] of d.leaves.entries()){
   leaf.hinge=[x+(j ? .97 : -.97),.03,front];leaf.end=[x,.03,front];
   // Keep the opened handles out of the adjacent pair's approach.
   leaf.angle=(j?-1:1)*Math.PI/2;
  }
  const p=nav.portals.find(p=>p.id===d.id);
  Object.assign(p,makePortal(d),{standOutside:d.outside,standInside:d.inside});
 }
 h.walkBlocks=h.walkBlocks.filter(b=>b.id!=='h1-main-fixed-bank');
 l.walkBlocks=l.walkBlocks.filter(b=>!b.id.startsWith('h1-main-'));
 l.walkBlocks.push({id:'library-window',bounds:[36.7,-11.05,43.64,-10.91],radius:.23,low:-.1,high:.42});
 const link=nav.portals.find(p=>p.id==='hq-library-ground-link');
 Object.assign(link,{z:-13.26,half:.84,outside:[44.23,.03,-13.26],inside:[43.03,.03,-13.26]});
 const origin=[0,.03,0];
 grid(data,'1h-1f',origin,[
  [47.68,51.15,-8.1,-7.11,true],[43.63,44.92,-14.08,-12.44,true],
  [43.3,43.94,-16.23,-14.10],[43.3,43.94,-12.42,-10.85]
 ]);
 // Preserve three lanes through the native gate bank and the gap between
 // the two security pedestals. The counter has its own authored collision.
 grid(data,'lib-1f',origin,[
  [36.86,43.62,-15.84,-11.29,true],[43.31,43.8,-16.2,-14.10],[43.31,43.8,-12.42,-10.7],
  [36.62,43.56,-11.23,-9.49],[40.21,41.15,-14.13,-13.61],[40.21,41.15,-12.91,-12.39],
  ...[-14.52,-13.68,-12.84,-12].map(z=>[41.1,42.76,z-.29,z+.29])
 ]);
}

export function fitH1Entrance(model,{box,cut,block,surface}){
 const hall=model.getObjectByName('DMU_FLOOR_1h-1f');
 const outside=id=>model.getObjectByName('exterior_'+id+'@1');
 const opening=[47.39,-.01,front-.16,51.43,2.6,front+.24];
 model.getObjectByName('H1_1F_FIXED_FRONTAGE').removeFromParent();
 for(const id of [14,18,19,20])cut(hall.getObjectByName('geometry_'+id),opening);
 for(const id of ['132_120_120','192_168_156','132_120_108','72_84_84','108_132_144','192_192_192'])cut(outside(id),opening);
 // Keep the staircase visible through the glass while still on the path.
 const atrium=model.getObjectByName('1호관 홀 임시 외피 · 외부 보기 유지');
 if(atrium)cut(atrium,[44.7,.01,-19.21,53.32,3.56,-19.15]);
 const metal=0x485454,glass=new MeshStandardMaterial({color:0x89a4ad,transparent:true,opacity:.36,depthWrite:false,roughness:.42});
 // The original entrance canopy and its raised pavers cross the inside
 // corner. End them on the outside of the lobby wall, including overhead.
 for(const id of ['192_168_156','132_120_108','108_132_144','84_84_96','168_180_180','204_168_156','72_84_84','192_156_144']){
  cut(outside(id),[43.54,.012,-11.09,44.78,5.5,-7.06]);
 }
 const wall=hall.getObjectByName('geometry_18').material;
 box('H1 upper reveal',wall,43.6,53.32,3.54,5.43,-7.23,-7.14);
 box('H1 library return',wall,43.49,43.55,.02,5.43,-11.02,-7.01);
 box('H1 library soffit',wall,43.49,45.84,3.54,3.63,-11.05,-7.14);
 box('H1 ground lintel',wall,43.62,43.76,3.52,5.43,-15.65,-10.94);
 const pane=glass.clone();pane.opacity=.19;
 for(const id of ['0_10','3_10'])model.getObjectByName('geometry_'+id).material=pane;
 for(const [i,[old,x]] of banks.entries()){
  for(const side of ['W','E']){
   const door=model.getObjectByName('Door_v35_H1_main_'+(i+1)+'_'+side);
   for(const mesh of door.children)if(mesh.geometry?.index?.count===36)mesh.material=pane;
   const move=new Matrix4().makeTranslation(x-old,0,front+10.98);
   door.matrix.copy(door.parent.matrixWorld).invert().multiply(move).multiply(door.matrixWorld);
   door.matrixAutoUpdate=false;door.matrixWorldNeedsUpdate=true;
  }
  box('H1 library fixed pane',0x6c8490,old-.976,old+.976,.04,2.26,-10.999,-10.961);
  box('H1 library mullion',metal,old-.028,old+.028,.03,2.26,-11.04,-10.92);
  box('H1 transom',glass,x-.97,x+.97,2.28,2.61,front-.015,front+.015);
  box('H1 threshold',metal,x-.97,x+.97,.012,.037,front-.095,front+.095);
  box('H1 warning tiles',0xc0a86c,x-.88,x+.88,.03,.038,front-.8,front-.53);
 }
 for(const x of [47.41,49.41,51.41])box('H1 jamb',metal,x-.034,x+.034,.03,2.63,front-.075,front+.075);
 box('H1 header',metal,47.38,51.44,2.24,2.3,front-.073,front+.073);
 // The path turns from the existing library paving to the level landing.
 // Keep the planted bank and both trees on the street side of its curb.
 for(const id of ['96_96_72','168_168_156'])cut(outside(id),[44.45,-.16,-7.32,53.32,1.21,-6.96],[44.45,-.16,-6.96,52.52,1.21,-3.24]);
 cut(outside('192_168_108'),[41.9,-.01,-10.4,42.4,.29,-4.43]);
 function paving(x,X,z,Z,tactile=false){
  const tile=box('H1 paving',tactile?0xc0a86c:0xc4aba0,x,X,tactile?-.002:-.18,tactile ? .009 : 0,z,Z);
  const pos=tile.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
   const h=apronHeight(tile.position.x+pos.getX(i),tile.position.z+pos.getZ(i));
   pos.setY(i,pos.getY(i)+h);
  }
  tile.geometry.computeVertexNormals();
 }
 for(const [x,X] of [[44.45,47.3],[47.3,52.52]]){
  paving(x,X,front,-5.65);paving(x,X,-5.65,-3.24);
  paving(x,Math.min(X,48.54),-4.44,-4.18,true);
 }
 paving(42.02,44.45,-4.44,-4.18,true);
 paving(48.28,48.54,-5.65,-4.44,true);
 paving(48.28,48.54,-6.3,-5.65,true);
 paving(47.55,49.27,-6.58,-6.3,true);
 // P01 and R01 show a shallow canopy over both pairs of doors.
 for(const x of [46,47.7,49.4,51.1,52.8])box('H1 canopy rib',metal,x-.045,x+.045,2.72,2.84,-7,-4.92);
 box('H1 canopy glass',glass,45.92,52.88,2.84,2.88,-7,-4.9);
 box('H1 canopy edge',metal,45.92,52.88,2.72,2.85,-4.96,-4.88);
 surface(44.18,52.2,-6.84,-3.49,-.39,.84,apronHeight);
 for(const [x,X,z,Z] of [[44.45,52.52,-3.47,-3.21],[52.19,52.55,-7.02,-3.47]]){
  box('H1 planting edge',0xaba79d,x,X,-.13,1.04,z,Z);
  box('H1 coping',0xc4bdb1,x-.014,X+.014,1.04,1.103,z-.014,Z+.014);
  block(x,X,z,Z,-.36,1.04);
 }
 block(36.76,43.66,-11.03,-10.92,-.26,2.5);
 block(43.52,43.62,-10.98,-7.03,-.2,3.4);
}
