import {addHqAtriumFaces,addHqAtriumWhiteReturn} from './plan_hq_atrium.js';
import {createPlanShapes} from './plan_geometry_shapes.js';
import {addLibraryPhotoACollision} from './photo_lib_onbit_a.js';
import {addPhotoPassACollision} from './photo_h1_gallery_a.js';
import {addPhotoECollision} from './review_hall1_photo_e.js';
import {addHall1ReviewCollision} from './review_hall1.js';
import {buildHall1DenseB,replacesHall1DenseB} from './photo_h1_dense_b.js';
import {createH3V03DirectionsA} from './photo_h3_v03_directions_a.js';
import {addPlanReviewEstimates} from './review_plan_estimates.js';
import {hall4NorthStairDoorB} from './photo_h4_north_b.js';
import {addFilmFinishes, filmCeiling, filmFloor, filmOwnsLights, replacesFilmFurniture} from './plan_film_finishes.js';
import {addHall4BoothDoor, addHall4CorridorPortal} from './plan_hall4_details.js';
import {addHall4RoofLeafGraphic} from './plan_film_hall4.js';
import {addTerrace,isTerraceItem,isTerraceWall,terraceCrowns} from './plan_terrace.js';
import {hasFilmedReflection} from './plan_lighting.js';
import {applyFloorOcclusion} from './plan_floor_occlusion.js';
import {makePlanNav, boundsOf, withinPoly} from './plan_geometry_nav.js';
import {createPlanMaterials} from './plan_geometry_materials.js';
import * as vertical from './plan_geometry_vertical.js';
import {isWestStairBackWall} from './plan_hq_west.js';
import {addPlanFurniture} from './plan_geometry_furniture.js';
import {createPlanSigns,addDrawingSigns} from './plan_geometry_signs.js';
import {buildHall4DenseC} from './review_h4_dense_c.js';
import {buildHall4TrainingPlateC} from './review_h4_dense_c_training_note.js';
import {addHall6WallFinish} from './plan_hall6_details.js';
import {buildHall6PhotoC,hall6PhotoCWallForRender,hall6PhotoCReplacesWood} from './review_h6_photo_c.js';
import {hall6StairDoorB,hall6EastStairLeafB,addHall6StairPullB,addHall6SouthCloserB} from './photo_h6_stairs_b.js';
import {northLobbyWall, publicHallFloor, publicHallCeiling, publicHallLights, replacesPublicHallFurniture, addPublicHallDetails} from './plan_hq_link.js';
import {planDoorLayout} from './plan_door_layout.js';
import {createPlanDoorBank} from './plan_door_bank.js';
import {createH3CleanroomPrintA} from './photo_h3_cleanroom_face_a.js';

const rad=Math.PI/180;
const rectangle=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
const polygon=z=>z.poly||rectangle(z.x,z.y,z.w,z.h);

// Subtract each stairwell from the exact per-room polygons. This also works
// where an oblique wall or two adjacent floor finishes cross a stair cutout.
function cut(poly,axis,at,sign) {
  const result=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i], b=poly[(i+1)%poly.length];
    const da=(a[axis]-at)*sign, db=(b[axis]-at)*sign;
    if(da>=0) result.push(a);
    if(da*db<0){const frac=da/(da-db);result.push([a[0]+frac*(b[0]-a[0]),a[1]+frac*(b[1]-a[1])]);}
  }
  return result;
}
function outside(poly,r) {
  const [l,b,h,t]=boundsOf(poly);
  if(l>=r.x+r.w || h<=r.x || b>=r.y+r.h || t<=r.y) return [poly];
  let rest=poly;const pieces=[];
  for(const [axis,edge,dir] of [[0,r.x,1],[0,r.x+r.w,-1],[1,r.y,1],[1,r.y+r.h,-1]]){
    const piece=cut(rest,axis,edge,-dir);
    if(piece.length>=3) pieces.push(piece);
    rest=cut(rest,axis,edge,dir);if(rest.length<3)break;
  }
  return pieces;
}
const removeCuts=(p,holes)=>holes.reduce((parts,h)=>parts.flatMap(q=>outside(q,h)),[p]);
function slab(b,key,points,h,ceiling=false){
  const area=points.reduce((a,[x,y],i)=>{const q=points[(i+1)%points.length];return a+x*q[1]-y*q[0];},0);
  if(Math.abs(area)<1e-7) return;
  const face=(area>0)===ceiling?points.slice().reverse():points;
  b.face(ceiling?key:'floor:'+key,face.map(([x,y])=>[x,y,h]));
}
function outdoor(z,id){
  return z.type==='floor_outside' || id==='lib-1f'&&/D-Culture|화단|수목|데크 논슬립/.test(z.name) ||
    id==='4h-6f'&&/옥상/.test(z.name);
}

function addLibraryApron(b,points) {
  // Follow the one-cell rose granite stripe to the east sliding door in photo 27.
  // The east door on the drawing and in the campus shell have different origins.
  const strip={x:19.05,y:27.045,w:.30,h:.955};
  for(const piece of outside(points,strip))slab(b,'plazaGranite',piece,0);
  let inlay=points;
  for(const [axis,edge,sign] of [[0,strip.x,1],[0,strip.x+strip.w,-1],[1,strip.y,1],[1,strip.y+strip.h,-1]]){
    inlay=cut(inlay,axis,edge,sign);
    if(inlay.length<3)return;
  }
  slab(b,'plazaInlay',inlay,0);
}

function floorFinish(z,id) {
  const film=filmFloor(id,z);
  if(film)return film;
  const text=z.name;
  // Photos 26–29 show square granite below the fourth-floor plaza entrances.
  if(z.type==='floor_outside' && (id==='1h-4f'||id==='lib-4f') && text.includes('잔디광장'))return 'plazaGranite';
  const polished=publicHallFloor(z,id);
  if(polished)return polished;
  if(/인조잔디|수목·소나무|잔디광장|잔디 화단/.test(text))return '#79875f';
  if(/매트/.test(text)&&z.type==='floor_core')return 'rubber';
  if(z.type==='floor_wood'||/원목 바닥|목재 바닥/.test(text))return 'oak';
  if(/카펫|카페트/.test(text))return 'carpet';
  if(/짙은 회색|짙은 테라조|진회색|다크그레이|현무암/.test(text))return 'charcoalTile';
  if(outdoor(z,id))return 'outdoorTile';
  if(/테라조/.test(text))return 'terrazzo';
  if(z.type==='official_only')return 'neutralFloor';
  if(z.type==='floor_core'||/화강석|석재/.test(text))return 'stone';
  return 'tile';
}

function addSurfaces(drawing,b,plan,stairHoles,lamps) {
  plan.polishedFloor=[];
  const zonePolys=drawing.zones.map(polygon);
  function zoneAt(x,y) {
    for(let i=zonePolys.length-1;i>=0;i--)if(withinPoly(zonePolys[i],x,y))return i;
    return -1;
  }
  const patches=drawing.floorPatches||drawing.walkPolygons.map(poly=>{
    const x=poly.reduce((n,p)=>n+p[0],0)/poly.length,y=poly.reduce((n,p)=>n+p[1],0)/poly.length;
    return {zone:zoneAt(x,y),polygons:[poly]};
  });
  const ceilingHoles=[...vertical.planStairCeilingHoles(drawing,stairHoles)];
  if(drawing.id==='1h-1f'&&drawing.hqEntryVoid)ceilingHoles.push(drawing.hqEntryVoid);
  const surfaceCuts=[...ceilingHoles];
  if(drawing.id==='1h-1f'&&drawing.hqEntryVoid){
    const q=drawing.hqEntryVoid, lip=q.y+q.h;
    // The photographed dropped soffit replaces the generated flat ceiling
    // here. Keep the atrium and the stairwell classed as open separately.
    surfaceCuts.push({x:q.westSoffit,y:lip,w:q.x+q.w-q.westSoffit,h:q.canopyEnd-lip});
  }
  plan.openCeilings=ceilingHoles.map(q=>[q.x,q.y,q.x+q.w,q.y+q.h]);
  function ceilingFor(z){
    return publicHallCeiling(z,drawing.id)||filmCeiling(drawing.id,z)||(/노출천장/.test(z.name)||drawing.id==='6h-1f'&&z.type==='floor_corridor'?'darkCeiling':'ceiling');
  }
  function indoors(z){return !outdoor(z,drawing.id);}
  function retainedLight(x,y){
    if(publicHallLights(drawing.id,x,y))return true;
    const inside=(x0,y0,x1,y1)=>x>=x0&&y>=y0&&x<=x1&&y<=y1;
    if(drawing.id==='4h-1f')
      return inside(9.35,8.6,12.25,22.1)||inside(9.35,31.75,12.25,58.9)||
        inside(4.2,17.2,9.35,23.83)||inside(10,24,22.8,31.2)||inside(3,10.7,9.2,16.3);
    if(drawing.id==='4h-6f')return inside(9.5,9.8,12.1,46.95);
    return drawing.id==='6h-1f' && y>=9.7 && y<=12.5;
  }
  for(const patch of patches){
    const z=drawing.zones[patch.zone];if(!z)continue;
    for(const poly of patch.polygons){
      for(const piece of removeCuts(poly,stairHoles)){
        const finish=floorFinish(z,drawing.id);
        if(drawing.id==='lib-4f'&&finish==='plazaGranite')addLibraryApron(b,piece);
        else if(drawing.id==='lib-4f'&&z.name.startsWith('동측 홀')){
          // 00:29.875–30.500: the white marble continues under the last
          // antenna, about half a metre past its centre into the east hall.
          slab(b,finish,cut(piece,1,16.75,-1),0);
          slab(b,'libraryMarbleFloor',cut(piece,1,16.75,1),0);
        }else slab(b,finish,piece,0);
        if(hasFilmedReflection(drawing.id,z))plan.polishedFloor.push(piece);
      }
      if(indoors(z)){
        for(const piece of removeCuts(poly,surfaceCuts)){
          if(drawing.id==='lib-4f'&&z.name.startsWith('동측 홀')){
            slab(b,ceilingFor(z),cut(piece,1,16.75,-1),plan.height,true);
            slab(b,'#e4e1d8',cut(piece,1,16.75,1),plan.height,true);
          }else slab(b,ceilingFor(z),piece,plan.height,true);
        }
      }else plan.openCeilings.push(boundsOf(poly));
    }
  }
  const occupied=new Set();
  function light(x,y,z){
    if(filmOwnsLights(drawing.id,x,y))return;
    if(!indoors(z)||retainedLight(x,y)||surfaceCuts.some(r=>x>=r.x&&y>=r.y&&x<=r.x+r.w&&y<=r.y+r.h))return;
    const key=Math.round(x*2)+','+Math.round(y*2);
    if(occupied.has(key))return;occupied.add(key);
    const along=z.type==='floor_corridor';
    const across=drawing.id==='3h-1f'&&along&&y>11.3&&y<13.7;
    const aspect=z.w>z.h;
    const w=across?.11:along?(aspect?1.10:.11):.54,d=across?1.30:along?(aspect?.11:1.10):.54;
    const h=plan.height-.035;
    b.box('frame',x,y,h,w+.028,d+.028,.035);
    b.box('lamp',x,y,h-.014,w,d,.014);
    lamps.push([x,y,h-.035]);
  }
  for(const [i,z] of drawing.zones.entries()){
    if(z.skipAutoLights||!indoors(z)||['unseen','void','official_only'].includes(z.type))continue;
    const [x1,y1,x2,y2]=boundsOf(zonePolys[i]);
    const cols=Math.max(1,Math.round((x2-x1)/4.4)), rows=Math.max(1,Math.round((y2-y1)/4.4));
    for(let a=0;a<cols;a++)for(let c=0;c<rows;c++){
      const x=x1+(a+.5)*(x2-x1)/cols,y=y1+(c+.5)*(y2-y1)/rows;
      if(zoneAt(x,y)===i)light(x,y,z);
    }
  }
}

function addWall(w,drawing,b,height,registration){
  if(drawing.id==='1h-1f'&&w.photoRole==='hq-high-white-return'){addHqAtriumWhiteReturn(b,w);return;}
  if(isWestStairBackWall(drawing,w))return;
  const dx=w.x2-w.x1,dy=w.y2-w.y1,length=Math.hypot(dx,dy);
  if(length<.001)return;
  // The library-facing half-wall ends at the shared threshold. Its old
  // outward face covered the Hall 1 screen after the two sides were joined.
  const halfShared=drawing.id==='lib-1f'&&w.kind==='ext'&&w.x1===36&&w.x2===36&&Math.min(w.y1,w.y2)>=7.5;
  const cx=(w.x1+w.x2)/2-(halfShared?.045:0),cy=(w.y1+w.y2)/2,deg=Math.atan2(dy,dx)/rad;
  const thickness=halfShared?.09:w.finish==='displayPier'?.19:w.kind==='ext'?.18:w.kind==='int'?.12:.075;
  const stripe=(mat,bottom,h,d=thickness)=>b.box(mat,cx,cy,bottom,length,d,h,deg);
  if(w.overhead){
    if(w.photoRole==='lobby-corridor-portal'){addHall4CorridorPortal(b,w,height);return;}
    if(drawing.id!=='4h-6f')stripe('frame',height-.14,.13,.16);
    return;
  }
  const top=w.kind==='low'?1.02:Math.max(height,w.height??((w.windowTop||0)+.16));
  const base=w.thresholdZ??0;
  b.centerBlock(cx,cy,length,thickness,top-base,base,deg);
  if(w.photoRole==='club-deck-screen')return;
  if(w.photoWall){
    if(top>3.10)stripe('wall',3.10,top-3.10);
    return;
  }
  const matched=registration.wallInserts?.find(s=>{
    const h=s.orient==='H', a=h?w.x1:w.y1,c=h?w.x2:w.y2;
    return (h?Math.abs(dy):Math.abs(dx))<.001 && Math.abs((h?cy:cx)-s.at)<.02 &&
      Math.min(a,c)>=s.lo-.02&&Math.max(a,c)<=s.hi+.02;
  });
  if(matched){if(matched.height<top)stripe('wall',matched.height,top-matched.height);return;}
  const glass=['glass','window','mint'].includes(w.kind);
  if(!glass){
    if(w.photoRole==='field-stair-wall'){
      stripe('wall',base,top-base);
      // The white wall follows the flight down to the shared landing.
      // Keep the adjacent room's original skirting on its own face.
      b.box('baseboard',cx,cy+thickness/2+.005,.001,length,.010,.112);
      return;
    }
    if(w.publicFace){
      // The two lounges have different public finishes. The hidden side
      // of each retained partition stays neutral, with one face per side.
      const p=(along,offset,z)=>[w.x1+(dx*along+dy*offset)/length,
        w.y1+(dy*along-dx*offset)/length,z];
      const half=thickness/2;
      const panel=(key,z0,z1)=>b.face(key,[p(0,half,z0),p(length,half,z0),p(length,half,z1),p(0,half,z1)]);
      if(w.publicFace==='lounge-pink'){
        panel('baseboard',0,.09);
        panel('hqLoungePink',.09,2.46);
        panel('#c5b3ba',2.46,2.469);
        panel('hqLoungePink',2.469,top);
      }else panel('#879257',0,top);
      b.face('wall',[p(length,-half,0),p(0,-half,0),p(0,-half,top),p(length,-half,top)]);
      for(const [edge,a,c] of [[0,-half,half],[length,half,-half]])
        b.face('wall',[p(edge,a,0),p(edge,c,0),p(edge,c,top),p(edge,a,top)]);
      b.face('wall',[p(0,half,top),p(length,half,top),p(length,-half,top),p(0,-half,top)]);
      return;
    }
    if(northLobbyWall(b,drawing,w,top,thickness))return;
    if(w.finish==='displayPier'){
      stripe('#626367',0,top);
      for(const [lo,hi] of [[23.8,w.x1],[w.x2,30.9]]){
        b.box('#686970',(lo+hi)/2,cy,top-.16,hi-lo,thickness,.16);
        b.centerBlock((lo+hi)/2,cy,hi-lo,thickness,.16,top-.16);
      }
      return;
    }
    stripe(w.finish||'wall',0,top);stripe(w.finish||'baseboard',.001,.112,thickness+.022);
    if(drawing.id==='6h-1f'&&!hall6PhotoCReplacesWood(w))addHall6WallFinish(w,b,top);
    registration.finishWall?.(w,b,top);
    return;
  }
  const photoEtching=w.photoRole==='robot-observation';
  const sill=base+(w.sillHeight??(photoEtching?.108:w.kind==='window'?.87:.075));
  const head=w.windowTop??(photoEtching?2.49:w.kind==='window'?Math.min(height-.25,2.55):height-.09);
  const loungePane=w.photoRole==='hq-lounge-fixed-glass';
  const metal=loungePane?'#343635':w.frameFinish==='mint'?'#82a99a':w.frameFinish==='studyBronze'?'#7c7161':'frame';
  const surround=w.frameFinish==='studyBronze'?metal:w.kind==='window'||photoEtching||w.studyFront?'wall':metal;
  stripe(surround,base,sill-base);
  if(!photoEtching)stripe(loungePane?'hqClearPartition':w.kind==='mint'?'mintGlass':'glass',sill,head-sill,.021);
  stripe(surround,head,top-head);
  stripe(metal,sill,.038,thickness+.01);
  if(w.transomBase)stripe(metal,w.transomBase,.06,thickness+.01);
  // V25 09.001-09.767: one end pane, with its perimeter and horizontal rail intact.
  // The existing collision block was already built above, before this visual division.
  const h4SouthEndPane=drawing.id==='4h-1f'&&w.kind==='window'&&
    w.x1===9.35&&w.x2===12.25&&w.y1===.72&&w.y2===.72;
  const bays=h4SouthEndPane?1:(w.frameBays??(w.studyFront||photoEtching?1:Math.max(1,Math.ceil(length/1.55))));
  for(let i=0;i<=bays;i++)b.box(metal,w.x1+dx*i/bays,w.y1+dy*i/bays,sill,.036,thickness,head-sill,deg);
}

import {h6WestRole,h6WestFrame,h6WestTransom,h6WestPull,h6WestLowerEdge} from './review_h6_photo_e.js';

import {denseEKind,denseEHandle} from './review_h4_dense_e.js';

function addDoor(d,index,b,height,drawing,makeBank) {
  const denseE=denseEKind(drawing,d,index);
  const h6Face=h6WestRole(drawing,d);
  if(h6Face)d=h6WestFrame(h6Face,d);
  const layout=planDoorLayout(drawing,d,index);
  if(!layout)return;
  const hall6StairVisual=hall6StairDoorB(drawing,d);
  const base=d.thresholdZ??0;
  const horizontal=d.orient==='H',deg=horizontal?0:90,width=layout.width,top=Math.min(d.headHeight??2.18,height-base-.10);
  const entrance=layout.category==='entrance';
  const bank=layout.category?makeBank(index,d,layout,top):null;
  if(d.photoRole==='lounge-study-booth'){
    addHall4BoothDoor(b,d,bank);
    return;
  }
  const post=.045;
  const inner6=d.photoRole==='h6-inner-glass';
  const recess6=d.photoRole==='h6-vestibule-recess';
  if(recess6){
    // The stone returns lead to a closed pane; the public corridor bank
    // is on the adjacent wall. No stair lies behind this pane.
    const depth=d.revealDepth, cy=d.y+depth/2;
    for(const hand of [-1,1]){
      const x=d.x+hand*(width/2+.035);
      b.box(d.surroundFinish,x,cy,0,.07,depth,height);
      b.centerBlock(x,cy,.07,depth,height);
    }
    // Keep the stone above the opening flush with the 0.12 m wall.
    b.box(d.surroundFinish,d.x,cy-.03,top+.06,width,depth+.06,height-top-.06);
    d={...d,y:d.y+depth};
  }
  // Reveals and a lintel leave the measured width unobstructed, including when
  // the source drawing marks an overlapping outer door and inner opening.
  const hasFrame=d.frame==='photo-model'||d.source==='registered-library-link'&&drawing.id==='1h-4f';
  if(!hasFrame)for(const sign of [-1,1]){
    const off=sign*(width/2+post/2);
    b.box(d.frameFinish||'frame',d.x+(horizontal?off:0),d.y+(horizontal?0:off),base,post,.145,top,deg);
  }
  if(!hasFrame)b.box(d.frameFinish||'frame',d.x,d.y,base+top,width+.09,.145,.06,deg);
  // Photo V05 00:12 shows a fixed top lite above this pair. No leaf, latch
  // geometry, motion bank, nav head or jamb is modified by the visual trim.
  const northHall4Top=hall4NorthStairDoorB(drawing,d)?Math.min(2.635,height-.15):undefined;
  if(h6Face==='inner'||h6Face==='room')h6WestTransom(b,h6Face,d,top,height);
  else if(d.studyTransom||d.transomTop||northHall4Top){
    // The transom is fixed to its jambs and stays aligned with the sidelights
    // when either leaf opens. The photographed height differs between halls.
    const glassTop=d.transomTop??northHall4Top??2.945;
    b.box('glass',d.x,d.y,top+.06,width,.021,glassTop-top-.06,deg);
    if(inner6){
      // Hall 6 east vestibule: one fixed upper lite per existing double bank.
      // Keep its edge posts and the shared divider; the glass and leaves are unchanged.
      const eastPair=drawing.id==='6h-1f'&&!horizontal&&Math.abs(d.x-85.8)<.02&&
        [10.2,12].some(y=>Math.abs(d.y-y)<.02);
      for(const part of (eastPair?[-.5,.5]:[-.5,-.25,0,.25,.5])){
        b.box('frame',d.x,d.y+width*part,top+.06,.034,.055,glassTop-top-.06,deg);
      }
    }
    if(northHall4Top) {
      b.box('frame',d.x,d.y,glassTop,width,.102,.045,deg);
      b.box('wall',d.x,d.y,glassTop+.045,width,.110,height-glassTop-.045,deg);
    }else b.box(d.studyTransom?'#7c7161':'frame',d.x,d.y,glassTop,width,.075,height-glassTop,deg);
  }else if(height>base+top+.06&&!layout.serviceOffice&&!(hasFrame&&d.source==='registered-library-link'))
    b.box(d.surroundFinish||'wall',d.x,d.y,base+top+.06,width,.11,height-base-top-.06,deg);
  if(layout.kind==='open')return; // Only the frame/head; no glass leaf or collider.
  const pair=layout.kind==='double'||layout.kind==='sliding';
  const rooftop=drawing.id==='4h-6f'&&(d.photoRole==='club-roof-door'||index===2);
  const slide=layout.kind==='sliding', side=rooftop||((d.side??1)>0)?1:-1;
  const hall6=drawing.id==='6h-1f', fireDoor=hall6&&Math.abs(d.x-28)<.02&&Math.abs(d.y-9.7)<.02;
  const oak=hall6&&slide&&Math.abs(d.y-12.5)<.02&&[13.5,81.8].some(x=>Math.abs(d.x-x)<.02);
  const hinge=fireDoor?1:(horizontal?-1:1)*(d.hinge? -1:1);
  const blue=drawing.id==='3h-1f' && Math.abs(d.x-94.7)<.02&&Math.abs(d.y-13.7)<.02;
  // Photo 18 and the westbound film (13.1 s and 26.75 s) show full-width
  // painted steel fire leaves, hydraulic closers and silver L-shaped levers.
  const centralFire=drawing.id==='3h-1f'&&d.orient==='V'&&Math.abs(d.y-12.5)<.02&&!entrance&&pair;
  // The club floor reverses colour across the hall in the 00:00–00:13 pan:
  // sage doors to the east, warm white doors with a dark sidelight to the west.
  const club=drawing.id==='4h-6f'&&!entrance;
  const clubCore=drawing.id==='4h-6f'&&d.photoRole==='club-core-door';
  const clubStair=club&&Math.abs(d.y-26.8)<.02;
  const clubEast=club&&d.x>10.8;
  const hall4Room=drawing.id==='4h-1f'&&!entrance;
  const hall6Lab=hall6&&Math.abs(d.y-9.7)<.02&&[40.9,45.6].some(x=>Math.abs(d.x-x)<.02);
  const glazed=!rooftop&&!blue&&!oak&&!fireDoor&&!centralFire&&(layout.serviceOffice||pair||drawing.walls.some(w=>['window','glass','mint'].includes(w.kind)&&
    Math.min(Math.hypot(w.x1-d.x,w.y1-d.y),Math.hypot(w.x2-d.x,w.y2-d.y))<width/2+.08));
  for(const end of (pair?[-1,1]:[hinge])){
    const leaf=width/(pair?2:1)-.006;
    const along=pair?end*width/4:0;
    // Photo 18 and the two western thresholds in the walkthrough show these
    // pairs parked against the corridor returns. Their hinges stay in place.
    const x=d.x+(centralFire?side*leaf/2:horizontal?along:0);
    const y=d.y+(centralFire?along+end*leaf/2:horizontal?(d.trackOffset||0):along);
    const a=centralFire?deg+90*end*side:deg,cs=Math.cos(a*rad),sn=Math.sin(a*rad);
    const bottom=.012,upper=top-.004;
    // The east leaf of the club deck pair is latched in the film. The west
    // leaf supplies the full usable opening; the two share one frame.
    const mobile=bank&&!(rooftop&&end===1)
      ?bank.beginLeaf({cx:x,cy:y,end,side,slide,length:leaf,bottom,upper,
        slideTravel:d.exposedEdge?end*(leaf-d.exposedEdge):undefined}):null;
    const shape=mobile||b;
    const widthAt=(s,k,z,len,depth,h,mat)=>shape.box(mat,x+s*cs-k*sn,y+s*sn+k*cs,mobile?z:base+z,len,depth,h,a);
    const edge=blue?'#274f79':hall6Lab?'#424b4d':centralFire?'#737c87':clubEast||clubStair?'#96aa94':'frame';
    const skin=clubCore?'#a6a9a5':clubStair?'mintGlass':clubEast?'#aec2a9':club?'#e0ded5':glazed?'glass':
      hall4Room?'#dedfd9':blue?'#245789':centralFire?'#858c94':oak?'hall6Wood':
      (rooftop||fireDoor)?'#8b8d8e':'veneer:#ad9781';
    const stairSatin=hall6StairVisual==='east'?hall6EastStairLeafB:null;
    widthAt(0,0,bottom,leaf,.034,upper-bottom,stairSatin?.finish||d.leafFinish||skin);
    if(d.leafStyle==='library-link'||d.leafStyle==='field-exit'){
      // Both filmed frameless pairs have steel patch fittings at the pivots.
      for(const z of [bottom,upper-.047])widthAt(end*(leaf/2-.067),0,z,.134,.053,.047,edge);
    }else{
      const leafEdge=stairSatin?.edge||d.frameFinish||edge;
      for(const s of [-1,1])widthAt(s*(leaf/2-.018),0,bottom,.036,.051,upper-bottom,leafEdge);
      for(const z of [bottom,upper-.042])widthAt(0,0,z,leaf,.051,.042,stairSatin?.edge||edge);
    }
    if(club&&!clubEast&&!clubStair){
      // The silver glazing bead surrounds a vertical lite in the white leaf.
      const offset=end*leaf*.16,viewWidth=leaf*.33;
      for(const face of [-1,1]){
        widthAt(offset,face*.019,.19,viewWidth+.035,.012,upper-.34,'frame');
        widthAt(offset,face*.027,.208,viewWidth,.009,upper-.375,'glass');
      }
    }
    h6WestLowerEdge(widthAt,h6Face,leaf);
    const pull=-end*(leaf/2-.115);
    for(const face of [-1,1]){
      if(denseEHandle(denseE,face,widthAt,pull))continue;
      if(h6Face)h6WestPull(widthAt,h6Face,pull,end,face);
      else if(d.leafStyle==='library-link'||d.leafStyle==='field-exit'){
        const field=d.leafStyle==='field-exit';
        widthAt(pull,face*.079,.76,.036,.038,field?.58:.78,'#535654');
        for(const z of [.80,field?1.30:1.47])widthAt(pull,face*.047,z,.031,.061,.031,'frame');
      }else if(inner6||recess6){
        for(const s of recess6?[-.055,.055]:[pull]){
          for(const z of [.84,1.45])widthAt(s,face*.044,z,.028,.055,.029,'frame');
          widthAt(s,face*.070,.84,.030,.029,.64,'frame');
        }
      }else if(hall6StairVisual==='east'||hall6StairVisual==='west'){
        addHall6StairPullB(widthAt,-pull,face);
      }else if(d.leafFinish||centralFire||blue||club||rooftop||hall4Room&&!glazed){
        const hardware=blue||clubEast?'#242928':'frame';
        widthAt(pull,face*.030,.92,.037,.038,.060,hardware);
        widthAt(pull+end*.053,face*.063,.944,.137,.026,.024,hardware);
      }else if(d.studyTransom){
        for(const z of [.89,1.43])widthAt(pull,face*.039,z,.023,.054,.023,'frame');
        widthAt(pull,face*.070,.89,.023,.022,.563,'frame');
      }else widthAt(pull,face*.036,.90,.024,.03,glazed?.29:.09,'frame');
    }
    if(centralFire||clubStair||rooftop){
      const closerSide=rooftop&&end===1?-1:side;
      widthAt(end*(leaf/2-.23),closerSide*.059,upper-.114,.318,.081,.068,'frame');
      widthAt(end*(leaf/2-.13),closerSide*.071,upper-.047,.225,.030,.019,'#515962');
    }
    if(hall6StairVisual==='south')addHall6SouthCloserB(widthAt,leaf,end,upper);
    if(rooftop)addHall4RoofLeafGraphic(shape,d,end);
    if(mobile)mobile.finish();
    else b.centerBlock(x,y,leaf,.043,upper-bottom,base+bottom,a);
    if(hall6Lab)b.sign('D',x,y+.026,1.38,.22,.23,90,null,'#e1e2de');
  }
  if(!bank&&pair&&!centralFire)b.box('#454b4b',d.x,d.y,.012,.012,.028,top-.016,deg);
  if(blue){
    // Photo 21. The printed blue field covers the right leaf and the upper,
    // diagonal portion of the left one; the dark observation slots are opaque.
    const x=d.x,y=d.y-.028,left=x-width/2+.008;
    b.face('#e6e3d9',[[left,y,.015],[x-.004,y,.015],[left,y,Math.min(2.008,top-.005)]]);
    for(const off of [-.31,.31]){
      b.box('#181e22',x+off,y-.005,1.14,.102,.015,.64);
      b.box('#35434a',x+off,y-.016,1.17,.070,.010,.58);
    }
    for(const off of [-.98,-.69]){
      b.box('#e9e7dd',x+off,y-.010,1.22,.255,.010,.39);
      for(let i=0;i<8;i++)b.box('#8b9599',x+off,y-.017,1.26+i*.038,.208,.005,.005);
    }
  }
}

export function createPlanGeometry(T,drawing,registration={}) {
  const id=drawing.id, group=new T.Group(),origin=registration.origin||[0,0,0],angle=registration.angle||0;
  const plan={id,label:registration.label||drawing.short_name,origin,angle,
    height:registration.height||({'6h-1f':3.36,'3h-1f':3.18,'4h-1f':3.18,'1h-1f':3.52}[id]??3.05),
    rects:drawing.walkPolygons.map(boundsOf),blocks:[],treads:[],doors:[],interiorDoors:[],views:{},lifts:[],
    spawn:registration.spawn,building:registration.building};
  group.name=plan.label;group.userData.campus_plan_floor=id;
  group.position.set(origin[0],origin[2],-origin[1]);group.rotation.y=angle;
  const materialFor=createPlanMaterials(T);
  const b=createPlanShapes(T,group,materialFor,id);
  const obstacles=[],doorObstacles=[],doorBanks=new Map(),lamps=[];
  b.centerBlock=(x,y,w,d,h,bottom=0,rotation=0)=>{
    if(!(w>0&&d>0&&h>0))return;
    const cs=Math.cos(rotation*rad),sn=Math.sin(rotation*rad),hw=w/2,hd=d/2;
    const ex=Math.abs(cs)*hw+Math.abs(sn)*hd,ey=Math.abs(sn)*hw+Math.abs(cs)*hd;
    const bounds=[x-ex,y-ey,x+ex,y+ey];
    obstacles.push({x,y,cs,sn,hw,hd,bounds,bottom,top:bottom+h});
    plan.blocks.push([...bounds,bottom,bottom+h]);
  };
  b.block=(x,y,w,d,h,z=0,r=0)=>b.centerBlock(x+w/2,y+d/2,w,d,h,z,r);
  b.tread=(x,y,w,d,h)=>plan.treads.push([x-w/2,y-d/2,x+w/2,y+d/2,h]);
  b.heightAt=(x,y)=>{
    let top=-Infinity;
    for(const t of plan.treads)if(x>=t[0]&&y>=t[1]&&x<=t[2]&&y<=t[3])top=Math.max(top,t[4]);
    return Number.isFinite(top)?top:0;
  };
  b.lifts=plan.lifts;b.ceilingHeight=plan.height;b.sign=createPlanSigns(T,group);
  b.filmLight=(x,y,height)=>lamps.push([x,y,height]);
  const cuts=vertical.planStairVoids(drawing);
  addSurfaces(drawing,b,plan,cuts,lamps);
  if(drawing.id==='1h-1f'&&drawing.hqEntryVoid)addHqAtriumFaces(T,group,b,drawing.hqEntryVoid);
  for(const w of drawing.walls){
    if(drawing.id!=='lib-1f'||!isTerraceWall(w))addWall(hall6PhotoCWallForRender(drawing,w),drawing,b,plan.height,registration);
  }
  function makeBank(index,d,layout,top){
    const bank=createPlanDoorBank(T,group,materialFor,doorObstacles,id,index,d,layout,top);
    doorBanks.set(index,bank);return bank;
  }
  drawing.doors.forEach((d,index)=>addDoor(d,index,b,plan.height,drawing,makeBank));
  for(const c of drawing.columns||[]){
    const w=c.w??.55,h=c.h??.55;
    if(c.shape==='round'){
      b.cylinder('wall',c.x,c.y,0,w/2,w/2,plan.height,36);
      for(const angle of [0,45,90,135])
        b.centerBlock(c.x,c.y,w*.9239,w*.3827,plan.height,0,angle);
      continue;
    }
    b.box(c.color||(c.kind==='mint'?'#84ad9f':'wall'),c.x,c.y,0,w,h,plan.height);b.centerBlock(c.x,c.y,w,h,plan.height);
    b.box('baseboard',c.x,c.y,0,w+.018,h+.018,.115);
  }
  vertical.addPlanVertical(drawing,{...b,block:b.centerBlock});
  const terrace=addTerrace(T,group,drawing,registration,b.centerBlock,b.tread);
  const treeMasses=id==='lib-1f'?terraceCrowns(T,group,'Terrace tree mass'):null;
  if(treeMasses)b.crown=treeMasses.crown;
  const originals=drawing.furniture.filter(item=>!replacesPublicHallFurniture(drawing,item)&&
    !replacesFilmFurniture(drawing,item)&&!replacesHall1DenseB(drawing,item)&&!(terrace&&isTerraceItem(item)));
  const furnishings=registration.omitFurniture?originals.filter(item=>!registration.omitFurniture(item)):originals;
  addPlanFurniture({...drawing,furniture:furnishings},b);
  if(furnishings.length!==originals.length) {
    const kept=new Set(furnishings), omit=()=>{};
    addPlanFurniture({...drawing,furniture:originals.filter(item=>!kept.has(item))},
      {...b,box:omit,cylinder:omit,beam:omit,sign:omit,crown:b.crown?omit:undefined});
  }
  addPublicHallDetails(drawing,b,lamps);
  addFilmFinishes(drawing,b);
  const hall6C=buildHall6PhotoC(T,drawing);if(hall6C)group.add(hall6C);
  addDrawingSigns(drawing,b.sign);b.sign.finish?.();treeMasses?.finish();b.finish();
  const hall1DenseB=buildHall1DenseB(T,drawing);if(hall1DenseB)group.add(hall1DenseB);
  const h3CleanroomPrintA=createH3CleanroomPrintA(T,drawing);if(h3CleanroomPrintA)group.add(h3CleanroomPrintA);
  const localCeilings=(vertical.planStairHeadrooms?.(drawing,plan.height)||[]).map(q=>({
    bounds:[q.x,q.y,q.x+q.w,q.y+q.h],top:q.top}));
  for(const cab of drawing.elevators) localCeilings.push({bounds:[cab.x,cab.y,cab.x+cab.w,cab.y+cab.h],top:2.34});
  for(const d of drawing.doors){
    if(!planDoorLayout(drawing,d))continue;
    const ex=d.orient==='H'?d.w/2:.073,ey=d.orient==='H'?.073:d.w/2;
    localCeilings.push({bounds:[d.x-ex,d.y-ey,d.x+ex,d.y+ey],top:Math.min((d.thresholdZ??0)+(d.headHeight??2.18),plan.height-.10)});
  }
  addHall1ReviewCollision(drawing,b);
  addPhotoECollision(drawing,b);
  addPhotoPassACollision(drawing,b);
  addLibraryPhotoACollision(drawing,b);
  applyFloorOcclusion(T,group,obstacles);
  const nav=makePlanNav(plan,drawing,obstacles.concat(doorObstacles),cuts,localCeilings);
  const fixtures=lamps.map(([u,v,h,color=0xfff4e4,power=23,reach=11])=>{
    const p=nav.world(u,v,h);
    return {p:new T.Vector3(p.x,p.y,p.z),color,power,reach,down:true};
  });
  addPlanReviewEstimates(T,{plan,nav,group,drawing,registration});
  const h4DenseC=buildHall4DenseC(T,{plan,drawing});if(h4DenseC)group.add(h4DenseC);
  const h4TrainingPlateC=buildHall4TrainingPlateC(T,drawing);if(h4TrainingPlateC)group.add(h4TrainingPlateC);
  const h3DirectionsA=createH3V03DirectionsA(T,drawing);if(h3DirectionsA)group.add(h3DirectionsA);
  return {plan,nav,group,drawing,registration,fixtures,terrace,doorBanks};
}
