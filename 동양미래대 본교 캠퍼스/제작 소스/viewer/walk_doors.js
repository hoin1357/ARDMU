import {createDoorPicker} from './door_pick.js';
import {createPlanFacadeDoors} from './plan_facade_doors.js';
import {doorTravelRate} from './door_motion.js';

// A threshold can have two independently modelled faces, sometimes at different
// world coordinates. A single latch drives both faces and their route.
export function createWalkDoors(T,{model,levels,planRoutes,legacy,scene}) {
  const banks=new Map(),aliases=new Map(),groups=new Set(),moving=new Set();
  let revision=0;
  const targetsByFloor=new Map();
  for(const [id,level] of levels){
    const targets=[];
    for(const bank of level.doorBanks?.values()||[]){
      banks.set(bank.key,bank);
      for(const pivot of bank.leaves)pivot.traverse(mesh=>{
        if(mesh.isMesh)targets.push({key:bank.key,mesh});
      });
    }
    targetsByFloor.set(id,targets);
  }

  function register(key) {
    if(!aliases.has(key)){
      const g={keys:[key],banks:[],native:[],opened:false,fraction:0,label:''};
      groups.add(g);aliases.set(key,g);
    }
    return aliases.get(key);
  }
  for(const key of banks.keys())register(key);
  for(const [key,door] of legacy.registry)if(door.interactive)register(key);
  for(const area of [null,...levels.keys()])for(const route of planRoutes.current(area)){
    const keys=route.planDoorKeys.filter(key=>banks.has(key));
    if(!keys.length)continue;
    const group=register(keys[0]);
    for(const key of [...keys,route.routeKey]){
      const previous=register(key);
      if(group===previous)continue;
      for(const alias of previous.keys){aliases.set(alias,group);group.keys.push(alias);}
      group.opened||=previous.opened;
      groups.delete(previous);
    }
    group.opened||=route.initialOpen===true;
    group.label||=route.side.label;
  }
  for(const g of groups){
    for(const key of g.keys){
      if(banks.has(key))g.banks.push(banks.get(key));
      if(legacy.registry.get(key)?.interactive)g.native.push(key);
    }
    const kind=g.banks[0]?.category;
    g.label||=kind==='study'?'스터디룸 문':kind==='stair'?'계단실 문':
      legacy.registry.get(g.native[0])?.label||'출입문';
  }
  const facade=createPlanFacadeDoors(T,{model,levels,planRoutes,legacy});
  const canonical=new Map();
  function applyState(g,opened,fraction){
    g.opened=opened;g.fraction=fraction;
    for(const bank of g.banks){
      bank.setFraction(fraction);facade.setFraction(bank.key,fraction);
    }
    for(const key of g.native)legacy.setState(key,opened,fraction);
    if(fraction===Number(opened))moving.delete(g);
    else moving.add(g);
  }
  for(const g of groups){
    const nativeOnly=!g.banks.length && legacy.registry.get(g.native[0]);
    g.initialOpen=nativeOnly ? nativeOnly.opened : g.opened;
    g.initialFraction=nativeOnly ? nativeOnly.fraction : Number(g.initialOpen);
    canonical.set(g.keys[0],g);
    applyState(g,g.initialOpen,g.initialFraction);
  }
  function captureState(){
    const result=[];
    for(const [key,g] of canonical){
      if(g.opened!==g.initialOpen || g.fraction!==g.initialFraction)result.push([key,g.opened,g.fraction]);
    }
    return result;
  }
  function restoreState(snapshot){
    if(!Array.isArray(snapshot) || snapshot.length>canonical.size)return false;
    const saved=new Map();
    for(const entry of snapshot){
      if(!Array.isArray(entry) || entry.length!==3)return false;
      const [key,opened,fraction]=entry,g=canonical.get(key);
      if(!g || saved.has(g) || typeof opened!=='boolean' || !Number.isFinite(fraction) ||
         fraction<0 || fraction>1)return false;
      saved.set(g,entry);
    }
    for(const g of groups){
      const entry=saved.get(g);
      const opened=entry ? entry[1] : g.initialOpen, fraction=entry ? entry[2] : g.initialFraction;
      if(g.opened!==opened || g.fraction!==fraction){applyState(g,opened,fraction);revision++;}
    }
    return true;
  }
  const pickLeaf=createDoorPicker(T),center=new T.Vector3(),chest=new T.Vector3();

  function pick(camera,ndc,area,pos) {
    const targets=[...(targetsByFloor.get(area)||[]),...legacy.targets(area),...facade.targets(area)];
    chest.copy(pos);chest.y+=1.25;
    const near=targets.filter(({mesh})=>{
      const geom=mesh.geometry;
      if(!geom.boundingSphere)geom.computeBoundingSphere();
      mesh.updateWorldMatrix(true,false);
      const sphere=geom.boundingSphere;
      center.copy(sphere.center).applyMatrix4(mesh.matrixWorld);
      return center.distanceTo(chest)<=4.8+sphere.radius*mesh.matrixWorld.getMaxScaleOnAxis();
    });
    if(!near.length)return null;
    return pickLeaf(camera,ndc,near,scene,pos);
  }

  function intersects(g,area,pos,r,fraction) {
    for(const bank of g.banks){
      if(area===bank.floor){
        const level=levels.get(area),[x,y]=level.nav.local(pos.x,pos.z);
        if(bank.intersectsLocal(x,y,pos.y-level.plan.origin[2],r,fraction))return true;
      }
      if(area===null&&facade.intersects(bank.key,pos,r,fraction))return true;
    }
    return false;
  }
  function setTarget(g,open){
    applyState(g,open,g.fraction);
  }
  function toggle(key,area,pos,r) {
    const g=aliases.get(key);
    if(!g)return false;
    const open=!g.opened,end=open?1:0;
    // Check the swing arc, so a door cannot move through a visitor on either
    // side. Sliding panels use their real track positions in the same test.
    for(let i=1;i<=12;i++){
      if(intersects(g,area,pos,r,g.fraction+(end-g.fraction)*i/12))return false;
    }
    if(g.native.some(key=>!legacy.canSetOpen(key,open,area,pos,r)))return false;
    setTarget(g,open);
    return true;
  }
  function update(dt,area,pos,r){
    if(moving.size)revision++;
    for(const g of moving){
      const step=dt*doorTravelRate;
      const next=g.opened?Math.min(1,g.fraction+step):Math.max(0,g.fraction-step);
      if(intersects(g,area,pos,r,next)){
        // Walking into the moving edge leaves the visitor on the safe side.
        setTarget(g,!g.opened);
        continue;
      }
      applyState(g,g.opened,next);
    }
  }
  function isOpen(key) {
    const g=aliases.get(key);
    return !g || g.opened&&g.fraction>.985&&g.native.every(k=>legacy.registry.get(k).fraction>.985);
  }
  const nextPosition=new T.Vector3();
  function blocked(area,from,x,z,r) {
    nextPosition.set(x,from.y,z);
    return legacy.blocks(area,nextPosition,r)||facade.blocks(area,nextPosition,r);
  }
  return {pick,toggle,update,isOpen,blocked,captureState,restoreState,lookup:key=>aliases.get(key),get revision(){return revision;}};
}
