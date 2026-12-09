import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {registerWalkViewBatch} from './walk_view_target.js';

const pick = selector => document.querySelector(selector);
const stage = pick('.stage'), canvas = pick('#canvas'), dialog = pick('#refs');
const scope = pick('#scope'), status = pick('#status');


const model = pick('#glb-data');
let bytes;
function embeddedModelBytes() {
  if (!bytes) {
    const s=atob(model.textContent.trim());
    bytes=new Uint8Array(s.length);
    for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
  }
  return bytes;
}
async function loadModel() {
  const loader = new GLTFLoader();
  if (!model.dataset.src) return loader.parseAsync(embeddedModelBytes().buffer, '');
  if (MeshoptDecoder.supported) {
    try {
      return await loader.setMeshoptDecoder(MeshoptDecoder).loadAsync(model.dataset.src);
    } catch (error) {
      console.warn('압축 모형을 읽을 수 없어 원본 GLB를 불러옵니다.', error);
    }
  }
  return new GLTFLoader().loadAsync(model.dataset.original);
}

pick('#download').onclick=()=>{
  const href=model.dataset.original || URL.createObjectURL(new Blob([embeddedModelBytes()],{type:'model/gltf-binary'}));
  const link=document.createElement('a');link.href=href;link.download='동양미래대학교 전체 캠퍼스.glb';link.click();
  if(!model.dataset.original)setTimeout(()=>URL.revokeObjectURL(href),15000);
};
pick('#reference').onclick=()=>dialog.showModal();
pick('#close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
  const r=dialog.getBoundingClientRect();
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
});
function wireComparison(){
  const sheet=pick('#compare'),open=pick('#compare-open'),art=pick('#compare-img');
  if(!open||!art)return;
  const viewport=pick('.compare-viewport');
  let zoom=1,fit=1,drag=null;
  function size(nextZoom,keepCentre=true){
    if(!art.naturalWidth||!sheet.open)return;
    const x=(viewport.scrollLeft+viewport.clientWidth/2)/Math.max(1,viewport.scrollWidth);
    const y=(viewport.scrollTop+viewport.clientHeight/2)/Math.max(1,viewport.scrollHeight);
    fit=Math.min(1,viewport.clientWidth/art.naturalWidth,viewport.clientHeight/art.naturalHeight);
    zoom=Math.max(1,Math.min(Math.max(6,1/fit),nextZoom));
    art.style.width=Math.floor(art.naturalWidth*fit*zoom)+'px';
    viewport.dataset.pan=String(zoom>1.001);
    pick('#compare-scale').textContent=Math.round(fit*zoom*100)+'%';
    pick('#compare-minus').disabled=zoom<=1.001;
    pick('#compare-plus').disabled=zoom>=Math.max(6,1/fit)-.001;
    viewport.scrollLeft=keepCentre?x*viewport.scrollWidth-viewport.clientWidth/2:0;
    viewport.scrollTop=keepCentre?y*viewport.scrollHeight-viewport.clientHeight/2:0;
  }
  open.onclick=async()=>{
    sheet.showModal();
    if(art.dataset.src&&!art.hasAttribute('src'))art.src=art.dataset.src;
    try {
      await art.decode();
    } catch {
      if(art.dataset.src)art.removeAttribute('src');
      pick('#compare-scale').textContent='그림을 불러오지 못했습니다.';
      return;
    }
    size(1,false);
    size(Math.min(1,viewport.clientWidth/art.naturalWidth)/fit,false);
  };
  pick('#compare-close').onclick=()=>sheet.close();
  pick('#compare-plus').onclick=()=>size(zoom*1.5);
  pick('#compare-minus').onclick=()=>size(zoom/1.5);
  pick('#compare-original').onclick=()=>size(1/fit);
  pick('#compare-fit').onclick=()=>size(1,false);
  viewport.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button!==0||zoom<=1.001)return;
    drag={x:e.clientX,y:e.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};
    viewport.setPointerCapture(e.pointerId);e.preventDefault();
  });
  viewport.addEventListener('pointermove',e=>{
    if(!drag)return;
    viewport.scrollLeft=drag.left+drag.x-e.clientX;viewport.scrollTop=drag.top+drag.y-e.clientY;
  });
  viewport.addEventListener('lostpointercapture',()=>{drag=null});
  viewport.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey){e.preventDefault();size(zoom*(e.deltaY<0?1.2:1/1.2))}
  },{passive:false});
  new ResizeObserver(()=>{if(sheet.open&&zoom<=1.001)size(1,false)}).observe(viewport);
}
wireComparison();

function category(obj) {
  const names=[];
  for (let p=obj;p;p=p.parent){if(p.userData.campus_field_deck)return 'land';if(p.userData.campus_id)return String(p.userData.campus_id).toLowerCase();names.push(p.name||'');}
  // The explicit GLB root wins even if a plaza mesh mentions a building in its name.
  for (const n of names) {
    const match=n.match(/^(HQ|LIB|LINK|SITE|LAND|H[2-8])(?=$|[^a-z0-9])/i);
    if(match)return match[1].toLowerCase();
  }
  for (const n of names) {
    if (/잔디광장 지면|잔디광장 조경/.test(n))return 'site';
    if (/\bLINK\b/i.test(n.replace(/_/g,' '))||/연결부|연결동|유리 연결|공통 연결/.test(n))return 'link';
    if (/\bLIB(?:RARY)?\b/i.test(n.replace(/_/g,' '))||/도서관/.test(n))return 'lib';
    if (/\bHQ\b/i.test(n.replace(/_/g,' '))||/1호관|대학본부/.test(n))return 'hq';
  }
  return 'other';
}
function isEntrance(obj) {
  for(let p=obj;p;p=p.parent) {
    if(p.userData.courtyard_entrance || /^1호관 광장 입구/.test(p.userData['부위'] || ''))return true;
  }
  return false;
}
function isPlazaPlanting(obj) {
  for(let p=obj;p;p=p.parent) {
    if(/광장 수목함과 나무/.test(p.userData['부위'] || ''))return true;
  }
  return false;
}
function isStatueLawn(obj){
  for(let p=obj;p;p=p.parent){
    if(/만우 조홍제 동상/.test(p.userData['부위']||''))return true;
    if(/동쪽.*(?:둥근|동상)|둥근 잔디/.test((p.name||'').replace(/_/g,' ')))return true;
  }
  return false;
}
function fail(error,{retry=false}={}) {
  if(stage.dataset.ready==='fallback')return;
  console.warn('3D preview:',error);
  stage.classList.remove('loaded');stage.classList.add('failed');canvas.hidden=true;scope.hidden=true;
  document.querySelectorAll('[data-view],.controls-b button').forEach(el=>el.disabled=true);
  status.textContent=retry?'그래픽 연결이 끊겨 미리보기로 돌아왔습니다.':'이 브라우저에서 3D 화면을 열 수 없습니다. 상단의 GLB 저장으로 모형을 열 수 있습니다.';
  if(retry){
    const button=document.createElement('button');
    button.type='button';button.id='retry-3d';button.textContent='3D 다시 열기';
    button.onclick=()=>location.reload();
    status.append(document.createElement('br'),button);
  }
  status.hidden=false;
  document.body.classList.remove('walking-mode','chasing-mode');stage.dataset.walking='false';
  document.querySelectorAll('.place-card,#labels-toggle,.directory,#map-labels,#uncertainty-markers,#uncertainty-toolbar,.controls-a').forEach(el=>el.hidden=true);stage.dataset.ready='fallback';
}
function batchIfNeeded(root) {
  const objects=[];root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(!o.isMesh)return;
    o.userData.groupKey=category(o);o.userData.entrance=isEntrance(o);
    o.userData.planting=isPlazaPlanting(o);o.userData.statueLawn=isStatueLawn(o);
    for(let part=o;part;part=part.parent){
      const name=part.userData['부위']||'';
      if(name.startsWith('1호관 남문 ·'))o.userData.gateApproach='hq';
      if(name.startsWith('8호관 서문 ·'))o.userData.gateApproach='h8';
      if(part.userData.access_route)o.userData.gateApproach=part.userData.access_route;
      if(part.userData.rear_pedestrian_leaf||part.userData.survey_door_key)o.userData.movingGatePart=true;
      if(part.userData.component_role==='distant_scenery')o.userData.component_role='distant_scenery';
      if(part.userData.campus_field_deck||/^(운동장|농구장|축구장|8호관 옥상)/.test(part.userData['부위']||''))o.userData.field=true;
    }
    objects.push(o);
  });
  if(objects.length<450)return objects;
  const groups = new Map(), keep=[], center=new THREE.Vector3();
  for(const m of objects){
    if(m.userData.movingGatePart||m.isSkinnedMesh||m.isInstancedMesh||Array.isArray(m.material)||m.geometry.morphAttributes.position||m.matrixWorld.determinant()<0){keep.push(m);continue}
    const attrs=Object.keys(m.geometry.attributes).sort().map(k=>k+':'+m.geometry.attributes[k].itemSize+':'+m.geometry.attributes[k].array.constructor.name).join(',');
    // Keep distant outdoor geometry out of a pedestrian camera's frustum.
    // Equal attributes/materials keep UVs, normals and alpha cutouts intact.
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
    m.geometry.boundingBox.getCenter(center).applyMatrix4(m.matrixWorld);
    const tile=['site','land'].includes(m.userData.groupKey)?Math.floor(center.x/32)+','+Math.floor(center.z/32):'';
    const role=m.userData.component_role||m.userData.entryRole||'';
    const key=[m.userData.groupKey,m.userData.entrance,m.userData.planting,m.userData.statueLawn,m.userData.field,m.userData.gateApproach,role,tile,m.material.uuid,Boolean(m.geometry.index),attrs].join(';');
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(m);
  }
  const inv=new THREE.Matrix4().copy(root.matrixWorld).invert();
  for(const meshes of groups.values()) {
    if(meshes.length<4){keep.push(...meshes);continue}
    const geoms=meshes.map(m=>m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld)));
    const merged=mergeGeometries(geoms);geoms.forEach(g=>g.dispose());
    if(!merged){keep.push(...meshes);continue}
    const m=new THREE.Mesh(merged,meshes[0].material);
    m.name=meshes[0].name;m.userData={...meshes[0].userData};
    registerWalkViewBatch(m,meshes);
    for(const original of meshes)original.removeFromParent();
    root.add(m);keep.push(m);
  }
  return keep;
}

import { buildMap } from './map.js';
export function startMap(createPlayer){
  buildMap({THREE,OrbitControls,stage,canvas,scope,status,loadModel,batchIfNeeded,createPlayer,
    onContextLost:event=>fail(event,{retry:true})}).catch(fail);
}
