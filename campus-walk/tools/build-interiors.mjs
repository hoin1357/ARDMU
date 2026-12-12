// Rebuild the registered floors and moving panels without the old exterior.
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {registeredWalkData} from '../src/campus-exterior/ui/walk-controls.js';
import {bindCampusEntries} from '../src/campus-exterior/ui/campus-entries-v48.mjs';
import {fitCampusJoins} from '../src/campus-exterior/ui/campus-joins-v48.mjs';
import {fitSurvey} from '../src/campus-exterior/ui/survey-fit-v49.mjs';
import {restoreHall6Rear} from '../src/campus-exterior/ui/hall6-rear-v40.mjs';
import {restorePlazaModel} from '../src/campus-exterior/ui/hq4-plaza-v40.mjs';
import {applyHall8GroundRestore} from '../src/campus-exterior/ui/hall8-ground-v40.mjs';
import {applyHall1AtriumRestore} from '../src/campus-exterior/ui/hall1-atrium-v40.mjs';
import {restoreHall1PlazaFacing,trimVolumes} from '../src/campus-exterior/ui/h1-plaza-facing-v42.mjs';
import {restoreEntranceGlass,roomMasks} from '../src/campus-exterior/ui/interior-photo-v47.mjs';
import {installInteriorViewMasks} from '../src/campus-exterior/ui/interior-view-v41.mjs';
import {masks} from '../src/campus-exterior/ui/interior-mask-data-v41.mjs';

const read=path=>fs.readFileSync(new URL('../'+path,import.meta.url));
export async function buildInteriors(parts,add){
 const data=registeredWalkData(read('dist/walk.bin'));
 const bytes=gunzipSync(Buffer.concat(['01','02'].map(n=>read('model-parts/campus.bin.'+n))));
 const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
 scene.updateMatrixWorld(true);
 restoreHall6Rear(scene);
 restorePlazaModel(scene);
 applyHall1AtriumRestore(scene);
 restoreEntranceGlass(scene);
 bindCampusEntries(scene);
 const insideMasks=installInteriorViewMasks(scene,[...masks,...roomMasks].filter(row=>row.group?.startsWith('DMU_FLOOR_')));
 if(insideMasks.errors.length)throw Error(insideMasks.errors.join(', '));
 const plaza=restoreHall1PlazaFacing(scene);
 if(plaza.errors.length)throw Error(plaza.errors.join(', '));
 applyHall8GroundRestore(scene);
 fitCampusJoins(scene);
 fitSurvey(scene);
 plaza.update(true,'floor:1h-4f');
 scene.updateMatrixWorld(true);

 // Remove the static copies of the operable leaves in the new shell.
 const cuts=[];
 function opening(x,y,z,nx,nz,w,h,outside,inside){
  const m=new T.Matrix4().makeRotationY(Math.atan2(-nx,-nz)).setPosition(x,y,z);
  const b=new T.Box3(new T.Vector3(-w,.012,-inside),new T.Vector3(w,h,outside));
  cuts.push({box:b.applyMatrix4(m),matrixWorld:m.invert(),bounds:[-w,w,.012,h,-inside,outside]});
 }
 for(const p of data.worldNav.portals){
  if(p.from!=='outside'&&p.from===p.to)continue;
  const door=data.doors.find(d=>d.id===p.id);
  const height=door?Math.max(...door.leaves.map(l=>l.top))-p.heights[1]:2.35;
  opening(p.x,p.heights[1],p.z,p.nx,p.nz,p.half+.25,height,1.2,1.15);
 }
 for(const p of lobbies)opening(p.x,p.y,p.z,p.nx,p.nz,p.width/2,p.height,.25,p.depth-.05);
 // The two joined volumes of H1 have end walls running through the
 // atrium and fourth-floor service counter. Keep the exterior faces.
 function clearance(key,bounds){
  const [x,X,y,Y,z,Z]=bounds;
  cuts.push({key,bounds,matrixWorld:new T.Matrix4(),box:new T.Box3(new T.Vector3(x,y,z),new T.Vector3(X,Y,Z))});
 }
 for(const [y,Y] of [[.01,7.16],[13.53,16.94]]){
  clearance('HQ',[44.65,62.83,y,Y,-19.45,-19.02]);
  clearance('HQ',[62.32,62.85,y,Y,-26.95,-19.13]);
 }
 clearance('HQ',[49.13,62.32,13.53,16.94,-27.45,-26.87]);
 for(const [key,batches] of parts)for(const [kind,gs]of batches){
  const clipped=[];
  for(let geometry of gs){
   geometry.computeBoundingBox();
   for(const c of cuts){
    if((c.key&&c.key!==key)||!geometry.boundingBox.intersectsBox(c.box))continue;
    const g=trimVolumes({geometry,matrixWorld:c.matrixWorld},[c.bounds]).geometry;
    if(g)geometry=g;
    if(!geometry.index.count)break;
   }
   if(geometry.index.count)clipped.push(geometry);
  }
  if(clipped.length)batches.set(kind,clipped);else batches.delete(kind);
 }

 // Positions from the compact campus are signed shorts in mesh coordinates.
 // Decode before baking the floor registration. Each moving leaf keeps its
 // original rig name and gets its own group, including both H6 side leaves.
 const leaves=new Set(data.doors.flatMap(d=>d.leaves.map(l=>l.node)));
 const vec=new T.Vector3();
 function collect(o,key){
  if(!o.visible||o.name.startsWith('v41 indoor visibility'))return;
  if(o.userData.dmuFloor||leaves.has(o.name))key=o.name;
  if(o.isMesh&&key){
   const g=new T.BufferGeometry(),p=o.geometry.attributes.position;
   const pos=new T.BufferAttribute(new Float32Array(p.count*3),3);
   for(let i=0;i<p.count;i++){
    vec.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
    pos.setXYZ(i,vec.x,vec.y,vec.z);
   }
   g.setAttribute('position',pos);g.setIndex(o.geometry.index);
   const {name,color,transparent,opacity}=o.material;
   const {r,g:green,b}=color.clone().convertLinearToSRGB(),v=(r+green+b)/3;
   const kind=(transparent&&opacity<.85||/glass|유리/i.test(name))?'pane':
    b>r+.09?'opening':v<.30?'dark':v<.53?'frame':v<.71?'stone':v<.83?'pavement':v<.91?'wall':'white';
   add(key,kind,g);
  }
  for(const c of o.children)collect(c,key);
 }
 collect(scene);
 for(const id of leaves)if(!parts.has(id))throw Error('Missing leaf '+id);
 for(const id of Object.keys(data.worldNav.floors))
  if(!parts.has('DMU_FLOOR_'+id))throw Error('Missing floor '+id);

 lobbyGeometry(T,add);
 for(const p of lobbies){
  const pose=new T.Matrix4().makeRotationY(Math.atan2(-p.nx,-p.nz)).setPosition(p.x,p.y,p.z);
  for(const j of [0,1]){
   const half=p.span/2,x=(j-.5)*half;
   function box(kind,u,y,w,h,t){
    add('Door_'+p.id+'_'+j,kind,new T.BoxGeometry(w,h,t).translate(u,y,0).applyMatrix4(pose));
   }
   box('pane',x,p.height/2,half-.06,p.height-.12,.028);
   for(const s of [-1,1]){
    box('frame',x+s*(half/2-.022),p.height/2,.04,p.height-.04,.07);
    box('frame',x,p.height/2+s*(p.height/2-.05),half-.04,.078,.07);
   }
   box('dark',j?.115:-.115,1.08,.035,.48,.16);
  }
 }
}

// P23/24/91, P08/R07 and P44/V20. The sill and frame locations come from
// the existing exterior. Only the short space behind each entrance is inferred.
export const lobbies=[
 {key:'H2',id:'2h-lobby',label:'2호관 현관',x:93.21,y:11,z:-84.22,nx:0,nz:-1,width:5.47,depth:4.5,span:1.86,height:2.44},
 {key:'H5',id:'5h-lobby',label:'5호관 현관',x:-41.315,y:12.72,z:-94.585,nx:.2203,nz:-.97545,width:4.5,depth:4.5,span:1.82,height:2.2},
 {key:'H7',id:'7h-lobby',label:'7호관 현관',x:-147.5,y:21.69,z:-161.43,nx:-.999615,nz:.02775,width:3.2,depth:3.8,span:1.64,height:2.14}
];

export function lobbyGeometry(T,add){
 for(const {id,key,x,y,z,nx,nz,width,depth,span,height} of lobbies){
  const pose=new T.Matrix4().makeRotationY(Math.atan2(-nx,-nz)).setPosition(x,y,z);
  const w=width/2,d=span/2,h=key==='H2'?2.78:key==='H5'?3.08:2.64;
  // Facing in, u runs right and v increases into the building.
  function box(kind,u,U,v,V,b,t){
   const g=new T.BoxGeometry(U-u,t-b,V-v).translate((u+U)/2,(b+t)/2,-(v+V)/2);
   add('DMU_FLOOR_'+id,kind,g.applyMatrix4(pose));
  }
  box('pavement',-w,w,-.035,depth,-.12,0);
  box('roof',-w,w,.04,depth,h,h+.09);
  box('wall',-w,w,depth,depth+.12,0,h);
  box('frame',-w,w,depth-.025,depth,0,.115);
  box('wall',-w,w,.185,.27,height+.07,h);
  box('frame',-w,w,-.06,.27,height,height+.07);
  box('frame',-d,d,-.065,.1,.006,.018);
  for(const side of [-1,1]){
   function part(kind,a,b,...args){box(kind,...(side===1?[a,b]:[-b,-a]),...args);}
   part('wall',w,w+.115,.02,depth,0,h);
   part('frame',w-.025,w,.05,depth,0,.115);
   part('wall',w-.09,w,.06,.32,.115,h);
   part('pane',d+.05,w-.05,-.012,.012,.07,height);
   part('frame',d,d+.06,-.055,.065,0,height);
   part('frame',w-.06,w,-.055,.065,0,height);
   part('frame',d+.06,w-.06,-.04,.04,0,.075);
   if(key==='H2'){
    const middle=(w+d)/2;
    part('frame',middle-.025,middle+.025,-.04,.04,.075,height);
   }
   if(key==='H7')part('frame',d+.06,w-.06,-.035,.035,1.08,1.136);
  }
 }
}
