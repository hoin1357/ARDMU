import {createFloorReflection} from './indoor_reflection.js';
import {applyH8EntranceSoffit,h8SoffitCeiling} from './photo_h8_entrance_soffit.js';
import {addH8Crt} from './review_h8_crt.js';
import {addH8ReviewDetails} from './review_h8_details.js';
import {addH8LiftPhotoD} from './photo_h8_lift_d.js';
import {applyH8AuditoriumRailTopF} from './photo_h8_auditorium_rail_f.js';
import {applyH8BlueBenchE} from './photo_h8_blue_bench_e.js';
import {applyH8GallerySeats} from './photo_h8_gallery_seats.js';
import {applyH8GalleryStructure} from './photo_h8_gallery_structure.js';
import {applyH3LandingSeatSupports} from './photo_h3_landing_seat_supports.js';
import {addHall3Daylight} from './plan_hall3_daylight.js';
import {filmedLighting,localLightGain} from './plan_lighting.js';
import {createDoorMotion} from './door_motion.js';
import {createDoorPreview} from './door_preview.js';
import drawings from './floorplan_data.json';
import {createPlanGeometry} from './plan_geometry.js';
import photoStations from './photo_stations.json';
import {planRegistrations,priorSurveyForPlan,decoratePlanFromSurvey,isRetainedPlanFurniture} from './plan_registration.js';
import {decoratePlanFromVideoStudy} from './plan_video_projection.js';

// The model carries the local floor outlines, furniture and doorway positions
// alongside the exact meshes which were generated from them.
const radians = Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const within = (r, u, v, pad=0) => u >= r[0]-pad && v >= r[1]-pad && u <= r[2]+pad && v <= r[3]+pad;

function floorNav(plan) {
  const {origin, angle, rects, blocks, treads, height:ceiling} = plan;
  const cs=Math.cos(angle), sn=Math.sin(angle), base=origin[2];
  function local(x,z) {
    const dx=x-origin[0],dy=-z-origin[1];
    return [cs*dx+sn*dy,-sn*dx+cs*dy];
  }
  function world(u,v,h=0,heading=0) {
    return {x:origin[0]+cs*u-sn*v, y:base+h, z:-origin[1]-sn*u-cs*v,
      yaw:Math.PI/2-angle-heading*radians, area:plan.id};
  }
  function floor(u,v) {
    if (!rects.some(r=>within(r,u,v))) return null;
    let h=-Infinity;
    for (const r of treads) if(within(r,u,v))h=Math.max(h,r[4]);
    return base+(h===-Infinity?(plan.floorLevels?.find(r=>within(r,u,v))?.[4]??0):h);
  }
  function position(at) {
    return world(at[0],at[1],(floor(at[0],at[1])??base)-base,at[2]);
  }
  function hits(u,v,foot,head,r) {
    for (const [du,dv] of [[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,r*.7],[r*.7,-r*.7],[-r*.7,-r*.7]]) {
      if(!rects.some(a=>within(a,u+du,v+dv)))return true;
    }
    return blocks.some(a=>foot<base+a[5]-.01 && head>base+a[4]+.01 &&
      Math.hypot(u-clamp(u,a[0],a[2]),v-clamp(v,a[1],a[3]))<r);
  }
  function height(x,z) {return floor(...local(x,z));}
  function headroom(u,v) {
    return base+h8SoffitCeiling(plan,u,v,plan.ceilings?.find(r=>within(r,u,v))?.[4]??ceiling);
  }
  return {position, height, local, spawn:()=>position(plan.spawn),
    landingHeight(x,z,foot,r,step=0) {
      const [u,v]=local(x,z);
      let h=floor(u,v);
      // At a landing's edge the visitor can still stand on the tread under
      // part of their foot. Keep ordinary descents on their measured steps.
      if(h!==null && foot-h>.30){
        const support=Math.min(.18,r*.65);
        for(const tread of treads){
          const y=base+tread[4];
          if(y<h || y<foot-.30 || y>foot+step+.025)continue;
          if(Math.hypot(u-clamp(u,tread[0],tread[2]),v-clamp(v,tread[1],tread[3]))<=support)h=y;
        }
      }
      return h!==null && h<=foot+step+.025?h:null;
    },
    blocked(x,z,foot,r) {const [u,v]=local(x,z);return hits(u,v,foot+.06,foot+1.5,r);},
    limitAscent(x,z,foot,next) {return Math.max(foot,Math.min(next,headroom(...local(x,z))-1.52));},
    cameraDistance(origin,dir,desired) {
      const count=Math.ceil(desired/.10);
      for(let i=1;i<=count;i++){
        const d=desired*i/count, y=origin.y+dir.y*d;
        const [u,v]=local(origin.x+dir.x*d,origin.z+dir.z*d);
        if(y>=headroom(u,v)-.06 || y<(floor(u,v)??base)+.1 || hits(u,v,y-.06,y+.06,.1))
          return Math.max(.04,desired*(i-1)/count-.02);
      }
      return desired;
    }};
}

// Secondary light from the photographed windows, screens and entrances.
// Positions are local metres, followed by effective candela and sRGB colour.
const roomLight={
  // The field elevator opens onto a short, daylit granite vestibule (video 11).
  inside8f4:{sky:0xe6ebee,ground:0xd1cbc2,bounce:1.10,groundGain:1.72,
    reflection:.59,exposure:.83,strip:16,spill:[]},
  inside3:{probe:[0,-1.4],sky:0xe9edf2,ground:0xdcd9d3,bounce:1.16,groundGain:2.7,reflection:.77,exposure:.27,strip:19,
    spill:[[0,-12.8,1.7,44,0xd9eafa],[0,11.8,1.6,34,0xd9e5f3],[13,6.2,2.55,18,0xe5eff5]]},
  inside4:{probe:[.74,-1.55],sky:0xf1e8da,ground:0xd6cbbd,bounce:1.28,groundGain:2.6,reflection:.64,exposure:.86,strip:16,
    spill:[[-2,-11.75,1.6,45,0xdeebf8],[2,-11.75,1.6,45,0xdeebf8],[-1.7,10.8,2.8,22,0xd5e2f0],[32.5,0,1.9,27,0xd6e5f3]]},
  inside6:{probe:[0,0],sky:0xe0e3e9,ground:0xd5cfc1,bounce:1.05,groundGain:3.8,reflection:.70,exposure:.78,strip:20,
    spill:[[0,7.35,1.65,32,0xd5e8ff],[-16.2,0,1.8,23,0xe2ebfa],[68.4,0,1.9,24,0xd6e5fa]]},
  inside8f1:{probe:[9.2,-.5],sky:0xe5e8ed,ground:0xf6f4f0,bounce:.70,groundGain:5.3,reflection:.66,exposure:.26,strip:19,
    // At 02:47–02:49 the opposite faces of the suspended LED sign cast a
    // lavender reflection across the polished apron and onto the lobby pier.
    spill:[[.1,.2,1.7,38,0xd4e4f7],
           [7.78,.18,3.14,86,0xa895ff,4.62,-.38,.06],[8.95,.08,3.16,57,0xb09afc,11.32,1.10,.12],
           [2,3.77,1.95,13,0xf5eac7],[7,3.73,1.9,9,0xe2eed7],
           [32.0,1.8,3.80,47,0xe3eaf4]],
    stairSpill:([u,v])=>[[u+3.4,v-9.30,3.20,28,0xe4ecf5],
                           [u+.95,v-3.48,2.28,169,0xf5f2eb,u+3.4,v-7.3,2.2]]}
};

// Light reflected off the service counter and the backlit lettering illuminates
// the adjacent surfaces in the opening pan of the fourth-floor film.
const serviceCenterSpill = [
  [18.64,10.35,1.76,7,0xe8f0ff,18.67,9.74,1.63],
  [20.10,10.01,2.65,9,0xf4f2e9,19.99,9.73,1.10],
  [27.94,7.53,2.38,13,0xffedc4,27.94,7.53,2.80],
  [26.52,9.74,2.44,8,0xfff1cd,26.60,9.65,2.78],
];

function emittingParts(T,mesh){
  // UV seams split vertices in glTF. Weld positions only for connectivity to
  // find the individual emitters inside each Blender material batch.
  const geom=mesh.geometry,p=geom.attributes.position,index=geom.index;
  const parents=[],welded=new Map(),ids=[];
  function root(i){while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i];}return i;}
  for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1000)).join(',');
    if(!welded.has(key)){const n=parents.length;parents.push(n);welded.set(key,n);}
    ids.push(welded.get(key));
  }
  const count=index?index.count:p.count;
  for(let i=0;i<count;i+=3){
    const a=root(ids[index?index.getX(i):i]);
    parents[root(ids[index?index.getX(i+1):i+1])]=a;
    parents[root(ids[index?index.getX(i+2):i+2])]=a;
  }
  const bounds=new Map(),v=new T.Vector3();
  for(let i=0;i<p.count;i++){
    const n=root(ids[i]);if(!bounds.has(n))bounds.set(n,new T.Box3());
    bounds.get(n).expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld));
  }
  return bounds.values();
}

function prepareFixtures(T,level,renderer){
  const profile=roomLight[level.plan.id],sources=[],filtered=new Map();
  level.group.updateMatrixWorld(true);
  level.group.traverse(mesh=>{
    if(!mesh.isMesh||Array.isArray(mesh.material))return;
    const mat=mesh.material,key=mat.name.split(' · ').pop().replace(/\.\d{3}$/,'');
    if(level.plan.id==='1h-4f' && key==='Plan illuminated lettering'){
      const lit=mat.clone();
      lit.emissiveIntensity=3.8;
      mesh.material=lit;
    }
    const bulb=key==='lamp',tube=key==='light';
    if(renderer)for(const slot of ['map','roughnessMap','normalMap','aoMap']){
      const tex=mat[slot];if(tex)tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    }
    if(!tube&&!bulb)return;
    if(!filtered.has(mat)){
      const m=mat.clone();
      m.emissive.setHex(bulb?0xffdb9a:0xf0f4ff);m.emissiveIntensity=(bulb?2.1:2.5)/profile.exposure;
      filtered.set(mat,m);
    }
    mesh.material=filtered.get(mat);
    const skylight=(mesh.userData['부위']||'').includes('천창');
    for(const box of emittingParts(T,mesh)){
      const p=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
      p.y=box.min.y-(bulb ? .12 : .16);
      const power=bulb?8:skylight?37:Math.max(size.x,size.z)<.5?5:profile.strip;
      const color=bulb?0xffdc9f:skylight?0xe1edff:0xf3f2eb;
      sources.push({p,power,color,reach:skylight?19:13,down:true});
    }
  });
  const spill=profile.spill.concat(profile.stairSpill?.(level.plan.stairShift??[0,0])??[]);
  for(const [u,v,h,power,color,aimU,aimV,aimH] of spill){
    const at=level.nav.position([u,v,0]);
    const to=aimU===undefined?null:level.nav.position([aimU,aimV,0]);
    const aim=to&&new T.Vector3(to.x,level.plan.origin[2]+aimH,to.z);
    sources.push({p:new T.Vector3(at.x,level.plan.origin[2]+h,at.z),power,color,reach:15,aim});
  }
  return sources;
}

import {placeH4TaggedVending,h4BakedLoungeMode,hideH4SouthWindowMullion} from './review_h4_photo_e.js';
import {addHall2CanopyFasteners} from './review_h2_glass_shelter.js';
import {addH2PorticoJoinery} from './review_h2_portico.js';

export function createSurvey(T, model, scene, renderer, daylight, studies) {
  model.updateMatrixWorld(true);
  addHall2CanopyFasteners(T,model);
  addH2PorticoJoinery(T,model);
  const parts=[], placedDetails=[], levels=new Map();
  model.traverse(o=>{
    if(o.userData.campus_plan_photo)placedDetails.push(o);
    else if(o.userData.survey_level)parts.push(o);
    if(o.userData.survey_plan){
      const plan=JSON.parse(o.userData.survey_plan);
      plan.views=photoStations.legacy[plan.id]||{};
      levels.set(plan.id,{plan,nav:floorNav(plan),group:new T.Group()});
    }
  });
  for(const level of levels.values()){
    level.group.name=level.plan.label;level.group.visible=false;scene.add(level.group);
  }
  for(const o of parts){
    const level=levels.get(o.userData.survey_level);
    if(!level)continue;
    if(!level.plan.openAir)level.group.attach(o);
  }
  const h4Mode=h4BakedLoungeMode(T,placedDetails);
  for(const sourceDrawing of Object.values(drawings)){
    const drawing=sourceDrawing.id==='4h-1f'&&!h4Mode?{...sourceDrawing,h4PhotoLoungeDisabled:true}:sourceDrawing;
    const id=drawing.id;
    const registration={...planRegistrations[id],omitFurniture:item=>isRetainedPlanFurniture(id,item)};
    const level=createPlanGeometry(T,drawing,registration);
    const legacy=levels.get(priorSurveyForPlan[id]);
    level.group.visible=false;
    scene.add(level.group);
    level.group.updateWorldMatrix(true,true);
    if(legacy){
      legacy.supersededBy=id;
      decoratePlanFromSurvey(T,level,legacy);
    }
    decoratePlanFromVideoStudy(T,level,studies?.get(id));
    level.plan.views=photoStations.floors[id]||{};
    levels.set(id,level);
    const source=roomLight[priorSurveyForPlan[id]]||roomLight.inside4;
    const start=level.nav.spawn();
    roomLight[id]={...source,...filmedLighting(id),probe:level.nav.local(start.x,start.z),
      spill:id==='1h-4f'?serviceCenterSpill:[]};
  }
  for(const object of placedDetails){
    const level=levels.get(object.userData.campus_plan_photo);
    if(level)level.group.attach(object);
  }
  applyH3LandingSeatSupports(T,levels.get('3h-1f'));
  hideH4SouthWindowMullion(T,placedDetails);
  placeH4TaggedVending(T,levels.get('4h-1f'));
  const hall8Review=levels.get('inside8f1');
  if(hall8Review){addH8Crt(T,hall8Review);addH8ReviewDetails(T,hall8Review);}
  applyH8EntranceSoffit(T,hall8Review);
  addH8LiftPhotoD(T,hall8Review);
  applyH8AuditoriumRailTopF(T,hall8Review);
  applyH8BlueBenchE(T,hall8Review);
  applyH8GallerySeats(T,hall8Review);
  applyH8GalleryStructure(T,hall8Review);
  const lighting=new T.HemisphereLight();
  lighting.visible=false;scene.add(lighting);
  const coarse=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches;
  const lamps=Array.from({length:coarse?5:7},()=>new T.SpotLight());
  for(const lamp of lamps){
    lamp.visible=false;lamp.angle=Math.PI*.49;lamp.penumbra=.62;
    scene.add(lamp,lamp.target);
  }
  const previous=new T.Vector3(Infinity,Infinity,Infinity);
  let active=null;
  let motion=null,planRoutes=null;
  const previews=[];
  const viewFrustum=new T.Frustum(),clipMatrix=new T.Matrix4(),aperture=new T.Sphere();
  function previewAt(index){
    if(!previews[index])previews[index]=createDoorPreview(T,{scene,model,levels,renderer,profiles:roomLight,
      outdoors:daylight?.walkLighting,lampCount:lamps.length,
      roomLighting(level,position,fill,points){
        prepareRoom(level);return setRoomLighting(level,position,fill,points);
      }});
    return previews[index];
  }
  const doors=[];
  function connect(ground) {
    if(!motion)motion=createDoorMotion(T,{model,levels,ground});
    doors.length=0;
    for(const level of levels.values())for(const spec of level.supersededBy?[]:level.plan.doors){
      const [x,y,z,yaw]=spec.out;
      const at=ground.nearestGround(x,z,y,5.6);
      if(!at)continue;
      doors.push({id:level.plan.id,key:spec.key,label:spec.label,rad:spec.radius,
        inside:level.nav.position(spec.at),outside:{...at,yaw,area:spec.area}});
    }
  }
  function select(id) {
    const next=levels.get(id)||null;
    if(active===next)return;
    for(const preview of previews)preview.hide();
    if(active)active.group.visible=false;
    active=next;
    // This one photographed shelter has open sides looking onto the original plaza.
    const enclosed=Boolean(active && !active.plan.openAir);
    if(active)active.group.visible=enclosed;
    model.visible=!enclosed;lighting.visible=enclosed;
    for(const lamp of lamps)lamp.visible=enclosed;
    previous.set(Infinity,Infinity,Infinity);
    if(!enclosed){daylight?.interior(null);return;}
    prepareRoom(next);
    const exposure=setRoomLighting(next,next.spillCenter,lighting,lamps);
    daylight?.interior(roomLight[next.plan.id],next.probeTarget?.texture);
    if(renderer)renderer.toneMappingExposure=exposure;
  }
  function prepareRoom(level){
    if(level.spillCenter)return;
    const profile=roomLight[level.plan.id];
    addHall3Daylight(T,level);
    level.fixtures=[...(level.fixtures||[]),...prepareFixtures(T,level,renderer)];
    const station=level.nav.position(profile.probe ? [...profile.probe,0] : level.plan.spawn);
    level.spillCenter=new T.Vector3(station.x,station.y+1.45,station.z);
    if(!renderer)return;
    // The polished fourth-floor halls need the actual room around metal
    // fittings and stone, especially where the exterior glazing is opaque.
    const fourthFloor=level.plan.id==='1h-4f'||level.plan.id==='lib-4f';
    if(level.drawing&&!fourthFloor){
      level.floorReflection=createFloorReflection(T,renderer,level);
      return;
    }
    // Bake the photographed room once, including when first seen from outside.
    const capture=new T.Scene(),surfaces=level.group.clone(false),fill=lighting.clone();
    for(const node of level.group.children){
      if(!node.name.endsWith(' · 창밖'))surfaces.add(node.clone(true));
    }
    surfaces.visible=fill.visible=true;capture.add(surfaces,fill);
    const points=lamps.map(lamp=>{
      const copy=lamp.clone();copy.visible=true;capture.add(copy,copy.target);
      return copy;
    });
    setRoomLighting(level,level.spillCenter,fill,points);
    const baker=new T.PMREMGenerator(renderer);
    try{level.probeTarget=baker.fromScene(capture,0,.065,85,{size:fourthFloor?32:128,position:level.spillCenter});}
    finally{baker.dispose();capture.clear();}
    level.floorReflection=createFloorReflection(T,renderer,level);
  }
  function illuminate(position){
    if(!active?.fixtures||position.distanceToSquared(previous)<.0324)return;
    previous.copy(position);
    const exposure=setRoomLighting(active,position,lighting,lamps);
    if(renderer)renderer.toneMappingExposure=exposure;
  }
  function setRoomLighting(level,position,fill,points){
    const profile=roomLight[level.plan.id];
    fill.color.setHex(profile.sky);
    fill.groundColor.setHex(profile.ground).multiplyScalar(profile.groundGain||1);
    fill.intensity=profile.bounce;
    let exposure=profile.exposure;
    if(level.drawing){
      const [u,v]=level.nav.local(position.x,position.z);
      fill.intensity*=localLightGain(level.plan.id,u,v);
    }
    if(level.plan.id==='inside8f1'){
      const [u,v]=level.nav.local(position.x,position.z);
      const hall=T.MathUtils.smoothstep(u,.55,9.0);
      const gallery=T.MathUtils.smoothstep(u,27,35)*T.MathUtils.smoothstep(-v,5,10);
      fill.intensity*=1+.50*hall+.24*gallery;
      exposure*=1+.58*hall+.17*gallery;
    }
    for(const f of level.fixtures){
      const d=f.p.distanceToSquared(position);
      f.rank=f.power/(2+d)*Math.max(0,1-d/(f.reach*f.reach));
      for(let t=.2;f.rank>.003&&t<1;t+=.2){
        if(level.nav.height(position.x+(f.p.x-position.x)*t,position.z+(f.p.z-position.z)*t)===null){
          f.rank=0;break;
        }
      }
    }
    level.fixtures.sort((a,b)=>b.rank-a.rank);
    const cutoff=level.fixtures[points.length]?.rank||0;
    points.forEach((lamp,i)=>{
      const f=level.fixtures[i];
      // Fade at the boundary where the next light takes over, instead of popping.
      lamp.intensity=f?.rank?f.power*clamp(2.8*(1-cutoff/f.rank),0,1):0;
      if(f){
        lamp.position.copy(f.p);lamp.color.setHex(f.color);lamp.distance=f.reach;
        if(f.aim){lamp.target.position.copy(f.aim);return;}
        lamp.target.position.copy(f.p);
        // Flush panels and strips have a downward hemisphere. Light from a
        // window or sign faces into the hall, independent of the camera.
        if(!f.down){
          lamp.target.position.x+=(level.spillCenter.x-f.p.x)*.7;
          lamp.target.position.z+=(level.spillCenter.z-f.p.z)*.7;
        }
        lamp.target.position.y-=f.down?1:.55;
      }
    });
    return exposure;
  }
  function nearby(pos,legacyOnly=false) {
    let best=null,minimum=Infinity;
    for(const door of doors){
      if(legacyOnly&&door.key&&motion.registry.has(door.key))continue;
      if(active && active.plan.id!==door.id)continue;
      const at=active?door.inside:door.outside;
      const gap=Math.hypot(pos.x-at.x,pos.z-at.z);
      if(gap<=Math.max(1.8,door.rad) && Math.abs(pos.y-at.y)<.65 && gap<minimum){
        minimum=gap;best=door;
      }
    }
    if(!best)return null;
    return active?{at:best.outside,label:best.label+' · 밖으로'}:
      {at:best.inside,label:levels.get(best.id).plan.label+' · 들어가기'};
  }
  function updatePreview(camera,pos){
    if(!renderer||!motion)return;
    if(!camera||!pos){for(const preview of previews)preview.hide();return;}
    const candidates=[];
    viewFrustum.setFromProjectionMatrix(clipMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const area=active?.plan.id||null;
    const pairs=(planRoutes?.current(area)||[]).concat(motion.current(area));
    for(const pair of pairs){
      const {door,side,destination}=pair;
      if(!destination)continue;
      if(door?!door.passage&&(!door.opened||door.fraction<.98):!planRoutes.isOpen(pair))continue;
      if(door?.passage&&levels.get(door.inner.area)?.plan.openAir)continue;
      const dx=side.x-camera.position.x,dz=side.z-camera.position.z;
      const gap=Math.hypot(dx,dz);
      if(dx*side.nx+dz*side.nz>0||
         gap>56||Math.abs(pos.y-side.y)>3.5)continue;
      aperture.center.set(side.x,side.y+side.height*.5,side.z);
      aperture.radius=Math.hypot(side.preview?.width||side.width,side.height)*.5;
      if(viewFrustum.intersectsSphere(aperture))candidates.push({pair,gap});
    }
    candidates.sort((a,b)=>a.gap-b.gap);
    const count=candidates.length;
    for(let i=0;i<count;i++){
      const {side,destination}=candidates[i].pair;
      previewAt(i).update(camera,side.preview||side,destination.preview||destination,pos);
    }
    for(let i=count;i<previews.length;i++)previews[i].hide();
  }
  return {levels,connect,select,nearby,illuminate,updatePreview,setPlanRoutes(routes){planRoutes=routes;},
    get motion(){return motion;},get active(){return active;}};
}
