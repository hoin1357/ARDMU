import {makeSurveyLeaf} from './survey_door_leaf.js';

export const doorTravelRate=2.5;

// Older campus exports have the two filmed banks but no foyer category or label.
const legacyHall8FoyerLabels=new Map([
  ['h8-lobby-a','8호관 강당홀 유리문 · 계단 쪽'],
  ['h8-lobby-b','8호관 강당홀 유리문 · CU 쪽']
]);

// Door planes are stored with a unit normal pointing onto the approach floor
// on each side. A positive depth is always in front of the doorway.
function depth(side,x,z){
  return (x-side.x)*side.nx+(z-side.z)*side.nz;
}
function lateral(side,x,z){
  return (x-side.x)*side.nz-(z-side.z)*side.nx;
}
function frame(at,width,height,area,approach){
  const nx=Math.sin(at.yaw),nz=-Math.cos(at.yaw);
  const side={...at,nx,nz,width,height,area,leafMeshes:[]};
  // Only the door throat bypasses the legacy solid building footprint.
  side.approach=Math.max(.55,Math.min(6,depth(side,approach.x,approach.z)+.38));
  side.floorAtApproach=approach.y;
  return side;
}
export function createDoorMotion(T,{model,levels,ground}){
  const registry=new Map(),parts=new Map(),facades=new Map(),seen=new Set(),moving=new Set();
  function gather(object){
    const data=object.userData,key=data.survey_door_key;
    if(!key||data.survey_door_leaf==null||seen.has(object))return;
    seen.add(object);
    if(data.survey_facade_frame)facades.set(key,data.survey_facade_frame);
    const bucket=[key,data.survey_door_side,data.survey_door_leaf].join(':');
    if(!parts.has(bucket))parts.set(bucket,[]);
    parts.get(bucket).push(object);
  }
  model.traverse(gather);
  for(const {group} of levels.values())group.traverse(gather);
  function attach(door) {
    registry.set(door.key,door);
    for(const side of [door.inner,door.outer].filter(Boolean)){
      for(const id of [-1,1]){
        const objects=parts.get([door.key,side.name,id].join(':'));
        if(!objects)continue;
        const leaf=makeSurveyLeaf(T,objects,side);
        if(!leaf)continue;
        door.leaves.push(leaf);
        side.leafMeshes.push(...leaf.meshes);
      }
    }
    door.interactive=door.interactive&&door.leaves.length>0;
  }
  for(const [id,{plan,nav}] of levels){
    const sameRoom=new Set(plan.interiorDoors||[]);
    for(const spec of [...plan.doors,...sameRoom]){
      if(!spec.key||!spec.inner)continue;
      const at=nav.position(spec.inner),width=spec.width,height=spec.height||2.2;
      if(Number.isFinite(spec.sill))at.y=plan.origin[2]+spec.sill;
      const inner=frame(at,width,height,id,nav.position(spec.at||spec.inner));
      if(spec.innerApproach>0)inner.approach=spec.innerApproach;
      inner.key=spec.key;inner.name='inner';inner.walkArea=id;
      if(spec.previewWidth>width)inner.preview={...inner,width:spec.previewWidth};
      let outer=null;
      if(!sameRoom.has(spec)){
        if(!spec.outer||!spec.out)continue;
        const [x,y,z,yaw]=spec.outer;
        const landing=ground.nearestGround(spec.out[0],spec.out[2],spec.out[1],5.6);
        outer=frame({x,y,z,yaw},spec.outerWidth||width,spec.outerHeight||height,null,
          landing||{x:spec.out[0],y:spec.out[1],z:spec.out[2]});
        if(spec.outerApproach>0)outer.approach=spec.outerApproach;
        outer.key=spec.key;outer.name='outer';outer.walkArea=spec.area||'main';
        if(spec.outerPreviewWidth>outer.width)outer.preview={...outer,width:spec.outerPreviewWidth};
      }
      const passage=spec.mode==='passage';
      // Outdoor stair landings and their vestibules predate door categories.
      const stairOrVestibule=['h6-court-stair','h6-stair-vestibule','h6-court-windbreak','h8-field-vestibule'].includes(spec.key);
      const legacyFoyer=id==='inside8f1'&&!spec.category&&legacyHall8FoyerLabels.get(spec.key);
      const publicDoor=legacyFoyer||['building','stair','study','auditorium-foyer'].includes(spec.category);
      // The legacy survey placed a return door between the two measured Hall 4
      // field entries. Only the corrected h4-field-1 and h4-field-2 are routes.
      const unusedFacade=spec.key==='h4-field'&&levels.get(id).supersededBy;
      attach({key:spec.key,label:spec.label||legacyFoyer||plan.label,inner,outer,leaves:[],passage,
        interactive:!passage&&!unusedFacade&&Boolean(outer||plan.openAir||stairOrVestibule||publicDoor),
        opened:passage,fraction:passage?1:0});
    }
  }
  // Headquarters and library plaza doors belong to the floor-plan routes.
  // Their exterior leaves still live in the native campus coordinate system.
  for(const [key,values] of facades){
    if(registry.has(key))continue;
    const [x,y,z,yaw,width,height]=values;
    const outer=frame({x,y,z,yaw},width,height,null,{x,y,z});
    outer.name='outer';outer.key=key;
    attach({key,label:'건물 출입문',inner:null,outer,leaves:[],passage:false,
      interactive:true,opened:false,fraction:0,facadeOnly:true});
  }
  function sides(area){
    const result=[];
    for(const door of registry.values()){
      if(door.facadeOnly||area===null&&levels.get(door.inner.area)?.supersededBy)continue;
      // The upper Hall 8 landing remains in the exterior scene. Its glazed
      // doors are reachable when someone arrives from the side of the stairs.
      const onOpenLanding=area===null&&!door.outer&&levels.get(door.inner.area)?.plan.openAir;
      const side=door.inner.area===area||onOpenLanding?door.inner:!area?door.outer:null;
      if(side)result.push({door,side,destination:side===door.inner?door.outer:door.inner});
    }
    return result;
  }
  const activeSides=new Map([[null,sides(null)],...[...levels.keys()].map(id=>[id,sides(id)])]);
  const current=area=>activeSides.get(area)||[];
  function nearby(area,pos,maxDistance=4.2){
    let closest=null,best=Infinity,passage=null,passageGap=Infinity;
    for(const entry of current(area)){
      const {door,side,destination}=entry;
      if((!door.interactive&&!door.passage)||Math.abs(pos.y-side.y)>.8)continue;
      const d=depth(side,pos.x,pos.z);
      if(destination&&d<-.50)continue;
      const distance=Math.hypot(d,Math.max(0,Math.abs(lateral(side,pos.x,pos.z))-side.width/2));
      if(distance>=maxDistance)continue;
      if(door.passage){
        if(distance<passageGap){passage=entry;passageGap=distance;}
      }else if(distance<best){closest=entry;best=distance;}
    }
    return closest||passage;
  }
  // The outdoor faces of superseded rooms still exist on the map; navigation
  // across them is owned by plan routes, but picking and collision are shared.
  const leavesByArea=new Map(),targetsByArea=new Map();
  function addLeaf(area,door,leaf){
    if(!leavesByArea.has(area))leavesByArea.set(area,[]);
    leavesByArea.get(area).push({door,leaf});
    if(!door.interactive)return;
    if(!targetsByArea.has(area))targetsByArea.set(area,[]);
    for(const mesh of leaf.meshes)targetsByArea.get(area).push({key:door.key,mesh});
  }
  for(const door of registry.values())for(const leaf of door.leaves){
    addLeaf(leaf.side.area,door,leaf);
    if(!door.outer&&leaf.side.area&&levels.get(leaf.side.area)?.plan.openAir)addLeaf(null,door,leaf);
  }
  const empty=[];
  const targets=area=>targetsByArea.get(area)||empty;
  const localLeaves=area=>leavesByArea.get(area)||empty;
  function canSetOpen(key,open,area,pos,r=.29){
    const door=registry.get(key);
    if(!door?.interactive)return false;
    if(door.opened===open)return true;
    return !localLeaves(area).some(({door:owner,leaf})=>owner===door&&leaf.swept(pos,r,door.fraction,Number(open)));
  }
  function setOpen(key,open){
    const door=registry.get(key);
    if(!door?.interactive)return false;
    if(door.opened===open)return true;
    door.opened=open;
    moving.add(door);
    return true;
  }
  function setState(key,opened,fraction){
    const door=registry.get(key);
    if(!door?.interactive || typeof opened!=='boolean' || !Number.isFinite(fraction) ||
       fraction<0 || fraction>1)return false;
    door.opened=opened;
    if(door.fraction!==fraction){
      door.fraction=fraction;
      for(const leaf of door.leaves)leaf.render(fraction);
    }
    if(fraction===Number(opened))moving.delete(door);
    else moving.add(door);
    return true;
  }
  function toggle(key,area,pos,r=.29){
    const open=!registry.get(key)?.opened;
    return canSetOpen(key,open,area,pos,r)&&setOpen(key,open);
  }
  function update(dt){
    for(const door of moving){
      const target=Number(door.opened);
      const step=Math.min(Math.abs(door.fraction-target),Math.max(0,dt)*doorTravelRate);
      door.fraction+=Math.sign(target-door.fraction)*step;
      if(Math.abs(door.fraction-target)<1e-6){door.fraction=target;moving.delete(door);}
      for(const leaf of door.leaves)leaf.render(door.fraction);
    }
  }
  function blocks(area,pos,r){
    for(const {door,leaf} of localLeaves(area)){
      if(moving.has(door)?leaf.swept(pos,r,door.fraction,Number(door.opened)):leaf.intersects(pos,r,door.fraction))return true;
    }
    return false;
  }
  function move(area,from,x,z,r){
    const target={x,y:from.y,z};
    if(blocks(area,target,r))return {blocked:true};
    for(const {door,side,destination} of current(area)){
      if(Math.abs(from.y-side.y)>.72)continue;
      const offset=lateral(side,x,z),d=depth(side,x,z);
      if(Math.abs(offset)>side.width/2+r||Math.abs(d)>Math.max(1.2,side.approach))continue;
      const prior=depth(side,from.x,from.z);
      if(!door.passage && (!door.opened || door.fraction<.98) &&
        Math.abs(offset)<side.width/2+r && (Math.abs(d)<r || prior*d<0))return {blocked:true};
      if(!destination&&area===null&&side.area&&d<0&&
        depth(side,from.x,from.z)>=0&&Math.abs(offset)<=side.width/2-r){
        return {at:{x,y:side.y,z,area:side.area},yawOffset:0};
      }
      if(!destination||Math.abs(offset)>side.width/2-r)continue;
      if(d<0&&depth(side,from.x,from.z)>=0){
        if(Math.abs(offset)>destination.width/2-r)return {blocked:true};
        // The view through the opening uses this same rigid change of coordinates.
        const u=-offset,v=-d;
        return {at:{x:destination.x+destination.nx*v+destination.nz*u,
          y:destination.y,z:destination.z+destination.nz*v-destination.nx*u,area:destination.walkArea},
          yawOffset:destination.yaw-side.yaw+Math.PI};
      }
      if(d>=0&&d<side.approach){
        const t=Math.min(1,d/side.approach);
        return {floor:side.y+(side.floorAtApproach-side.y)*t};
      }
    }
    return null;
  }
  return {nearby,current,move,registry,targets,toggle,canSetOpen,setOpen,setState,update,blocks};
}
