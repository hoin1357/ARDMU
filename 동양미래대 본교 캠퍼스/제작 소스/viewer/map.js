import {replaceHqExteriorReview} from './review_hq_exterior.js';
import {addHqPlazaRamp,alignHqPlazaRampCollision} from './review_hq_ramp.js';
import {addHall4EntryExteriorReview,addHall4FieldsidePanelReview} from './review_h4_entry_exterior.js';
import {addHall6RearPhotoReview} from './review_h6_rear_exterior.js';
import {applyH8UpperPorch} from './photo_h8_upper_porch.js';
import { makeDaylight } from './render_environment.js';
import {finishCampusGlazing} from './campus_glazing.js';
import {removeLegacyLibraryShelf} from './review_lib_legacy_shelf.js';
import {showTerraceOutside} from './plan_terrace.js';
import { createUncertainty } from './uncertainty.js';
import { createSurvey } from './survey_walk.js';
import {createRoomVisit,extractRoomStudies} from './room_visit.js';
import {installSavedViews} from './walk_view_ui.js';

const byId=id=>document.getElementById(id);
const buttons=[...document.querySelectorAll('[data-view]')];
const dirs={campus:[-.50,.78,1],road:[.45,.235,1],yard:[-.28,.7,-1],statue:[-.48,1.36,-.73],entrance:[-.24,.16,-1],gate:[.461,.887,.033],rear:[-.17,.63,-1]};
const basePlaces=[
  ['hq','1호관 · 대학본부','1','1호관'],['lib','도서관','L','도서관'],
  ...Array.from({length:7},(_,i)=>['h'+(i+2),(i+2)+'호관',String(i+2),(i+2)+'호관'])
];
const views={campus:'본교 캠퍼스',road:'경인로 쪽',yard:'잔디광장 전체',statue:'동상 앞 잔디',entrance:'1호관 광장 입구',gate:'차량 정문 오르막',rear:'5·6호관 사이 후문',plan:'위에서 보기'};
const outdoorRoutes={gate:'driveway',rear:'rear'};
const original=new Set(['hq','lib','link','site']);
const territories=new Set(['all']);
const buildingNotes={
  h2:'안마당의 화단·포장 띠는 학교 사진 기준입니다. 화단 턱의 실측 높이는 미확인입니다.',
  h3:'중앙에서 왼쪽으로 가면 5호관 방향 통로가 있습니다. 2호관 쪽 복도 끝 왼쪽 벽에 클린룸 창이 있습니다.',
  h4:'정문에서 곧장 들어가면 계단이 보입니다. 엘리베이터에서 6층을 선택하면 취미동아리 층으로 이동합니다.',
  h5:'남동쪽 스튜디오 창과 차양은 학교 영상에 보이는 범위까지 표현했습니다.',
  h6:'중앙에서 5호관 쪽과 농구장 쪽 복도가 이어집니다. 운동장 반대편에는 엘리베이터가 있습니다.'
};
// Directions look toward the elevations visible in the school's photographs.
// Values below are in Three coordinates: Blender +Y becomes -Z.
const buildingDirections={h2:[-.4,.48,1],h3:[.2,.34,1],h4:[1,.33,.15],h5:[.38,.28,1],h6:[-.22,.35,.98],h7:[.95,.48,.30],h8:[.75,.46,.60],field:[.46,.9,1],plaza:[-.28,.7,-1]};

export async function buildMap({THREE:T,OrbitControls,stage,canvas,scope,status,loadModel,batchIfNeeded,createPlayer,onContextLost}){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  let contextLost=false, stopFrames=()=>{};
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    contextLost=true;
    try{stopFrames();}finally{onContextLost(e);}
  },{once:true});
  renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
  const scene=new T.Scene(),perspective=new T.PerspectiveCamera(36,1,.04,1500),overhead=new T.OrthographicCamera(-1,1,1,-1,.1,1500);
  overhead.up.set(0,0,-1);
  const orbit=new OrbitControls(perspective,canvas);orbit.enableDamping=false;orbit.maxPolarAngle=Math.PI*.491;orbit.minPolarAngle=.035;orbit.rotateSpeed=.70;
  const pan=new OrbitControls(overhead,canvas);pan.enableRotate=false;pan.mouseButtons.LEFT=T.MOUSE.PAN;pan.touches.ONE=T.TOUCH.PAN;pan.screenSpacePanning=true;pan.minZoom=.23;pan.maxZoom=22;pan.enabled=false;
  let camera=perspective,control=orbit;
  const [{scene:model},daylight]=await Promise.all([loadModel(),makeDaylight(renderer,scene)]);
  if(contextLost)return;
  replaceHqExteriorReview(T,model);
  const hqRamp=addHqPlazaRamp(T,model);
  addHall4EntryExteriorReview(T,model);
  addHall4FieldsidePanelReview(T,model);
  addHall6RearPhotoReview(T,model);
  removeLegacyLibraryShelf(model);
  finishCampusGlazing(T,model);
  applyH8UpperPorch(T,model);
  const studies=extractRoomStudies(T,model);
  scene.add(model);
  const survey=createSurvey(T,model,scene,renderer,daylight,studies);
  showTerraceOutside(T,survey.levels.get('lib-1f'),model);
  const meshes=batchIfNeeded(model);
  const skyline=meshes.filter(m=>m.userData.component_role==='distant_scenery');
  const courtApartments=new Set(skyline.filter(mesh=>{
    for(let part=mesh;part;part=part.parent){
      if(part.userData['부위']?.startsWith('농구장 펜스 너머 아파트 원경 ·'))return true;
    }
    return false;
  }));
  model.updateMatrixWorld(true);
  const bounds=new Map(),buildingBounds=new Map(),kinds=new Set();
  for(const m of meshes){
    // The stadium roof across the road is a background landmark from campus.
    if(m.userData.component_role==='distant_scenery')continue;
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
    const box=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld),k=m.userData.groupKey;
    if(box.isEmpty())continue;
    bounds.set(m,box);kinds.add(k);
    // The walkable sports roof spans most of this campus end; use the pavilion
    // for the Hall 8 name pin and orbit obstruction, not its underground cut.
    if(k==='h8'&&(m.userData.component_role==='roof_section'||m.userData.component_role==='terrace_section'))continue;
    if(!buildingBounds.has(k))buildingBounds.set(k,new T.Box3());
    buildingBounds.get(k).union(box);
  }
  daylight.prepare(meshes,bounds);
  addPlanOutlooks(T,survey.levels,meshes,daylight.walkLighting.sky,courtApartments);
  if(!bounds.size)throw Error('모형에 표시할 면이 없습니다.');
  const places=basePlaces.filter(([k])=>kinds.has(k)),placeNames=new Map(places.map(([k,title])=>[k,title]));
  const mapKeys=new Set([...placeNames.keys(),'land','site','link']);
  const directory=byId('directory-places'),mapLabels=byId('map-labels'),selectButtons=new Map(),pins=[];
  const allScopes=new Set(['all','field','plaza',...places.map(a=>a[0])]);
  scope.innerHTML='';
  function list(title,items){
    if(!items.length)return;
    const heading=document.createElement('p');heading.className='dir-group';heading.textContent=title;directory.append(heading);
    const group=document.createElement('div');group.className='dir-items';directory.append(group);
    const options=document.createElement('optgroup');options.label=title;scope.append(options);
    for(const [k,name,mark] of items){
      const el=document.createElement('button');el.type='button';el.dataset.scope=k;el.setAttribute('aria-pressed','false');
      const num=document.createElement('small');num.textContent=mark;num.setAttribute('aria-hidden','true');el.append(num,document.createTextNode(name));
      el.onclick=()=>select(k);group.append(el);selectButtons.set(k,el);
      options.append(new Option(name,k));
    }
  }
  const groups=[['all','본교 캠퍼스','◆']];
  const outdoor=[['plaza','잔디광장','◇'],['field','운동장','▱']];
  list('지도 범위',groups);list('건물',places);list('야외 공간',outdoor);scope.hidden=false;
  byId('dir-count').textContent=places.length+'개 건물';
  for(const [k,title,,short] of places){
    const box=buildingBounds.get(k),anchor=box.getCenter(new T.Vector3());
    anchor.y=box.max.y+1.4;
    const el=document.createElement('button');el.type='button';el.textContent=short;el.setAttribute('aria-label',title+' 외관 보기');
    el.onclick=()=>select(k);mapLabels.append(el);pins.push({el,anchor,k});
  }
  const allBox=new T.Box3();for(const b of bounds.values())allBox.union(b);
  const fullSpan=allBox.getSize(new T.Vector3()).length();
  const shadow=new T.Mesh(new T.PlaneGeometry(fullSpan*14,fullSpan*14),new T.ShadowMaterial({opacity:.15,color:0x27392f,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.copy(allBox.getCenter(new T.Vector3()));shadow.position.y=allBox.min.y-.12;shadow.receiveShadow=true;scene.add(shadow);
  let group='all',view='campus',frame=new T.Box3(),span=fullSpan,initial=true,showLabels=true,restoring=false,player;
  let renderFrame=0,stageWidth=0,stageHeight=0;
  let playing=false,playFrame=0,prevTime=0,walkQuality=1,slowFrames=0,floorEntryHash='';
  stopFrames=()=>{cancelAnimationFrame(renderFrame);cancelAnimationFrame(playFrame);player?.stop?.();};
  let lastCameraMove=0;
  const walkingPosition=new T.Vector3(),walkingRotation=new T.Quaternion();
  let lastPos=null,lastTarget=null;
  const workVec=new T.Vector3(),face=new T.Vector3(),up=new T.Vector3(0,1,0);
  const roomVisit=createRoomVisit(survey.levels);
  const uncertainty=createUncertainty({T,stage,model,bounds,requestRender,onFocus(note,targetScope){
    select(targetScope);
    initial=false;orbit.minDistance=.8;lastPos=null;lastTarget=null;
    orbit.target.copy(note.position);
    const facade=note.normal.y<.2&&/^h\d|^hq$|^lib$/.test(note.group)&&!note.id.includes('plaque');
    perspective.position.copy(note.position).addScaledVector(note.normal,facade?26:13);
    if(facade){
      perspective.position.x+=note.normal.z*5;perspective.position.z-=note.normal.x*5;
      perspective.position.y+=5;orbit.target.y+=1.7;
    }else if(note.normal.y>.8)perspective.position.z+=2.5;
    else perspective.position.y+=2.2;
    orbit.update();requestRender();canvas.focus({preventScroll:true});
  }});
  const labelButton=byId('labels-toggle'),help=document.querySelector('.hint');
  function placeTitle(k){return [...groups,...outdoor].find(g=>g[0]===k)?.[1]||placeNames.get(k)||'캠퍼스';}
  function placeNote(){
    if(group==='field')return '축구장과 농구장, 관람석을 함께 볼 수 있습니다.';
    if(group==='h8')return '1층 로비에서 강당 홀까지 걸을 수 있습니다. 2층 유리문과 3층 동양미래푸드 문 앞은 바깥 계단에서 이어집니다.';
    if(group==='hq')return '경인로 쪽 1층과 잔디광장 쪽 4층을 걸을 수 있습니다. 27·28번 사진은 도서관 사이 출입구에서 찍었습니다.';
    if(group==='lib')return '1층에서 1호관으로 이어집니다. 잔디광장 쪽 4층에서는 온빛마루를 둘러볼 수 있습니다.';
    if(group==='plaza')return '세 구역의 잔디밭과 동상 주변 화단을 볼 수 있습니다.';
    if(!territories.has(group))return buildingNotes[group]||'외관 관람 · 드래그로 건물을 돌려보세요.';
    if(view==='entrance')return '차양 아래의 유리문과 계단. 나무는 이 시점에서만 숨겼습니다.';
    if(view==='gate')return '경인로에서 올라와 주차장 입구와 2호관 쪽으로 갈라집니다. 정확한 경사도는 미확인입니다.';
    if(view==='rear')return '5호관과 6호관 사이의 장터골 후문입니다. 실제 상시 개방 여부와 운영 시간은 미확인입니다.';
    if(view==='statue')return '포장 안쪽에 둥근 잔디와 네 화단이 있습니다.';
    if(view==='yard')return '1호관·도서관과 중앙 잔디광장.';
    return '건물 이름을 누르면 해당 외관을 가까이 볼 수 있습니다.';
  }
  function photoCard(){
    return document.querySelector('#refs figure[data-place="'+group+'"]');
  }
  byId('place-photo').onclick=()=>{
    const card=photoCard();if(!card)return;
    if(card.closest('details'))card.closest('details').open=true;
    byId('refs').showModal();
    card.querySelector('a').focus({preventScroll:true});card.scrollIntoView({block:'center'});
  };
  function caption(){
    byId('place-title').textContent=territories.has(group)&&!['campus','plan'].includes(view)?views[view]:placeTitle(group);
    byId('place-note').textContent=placeNote();
    byId('place-photo').hidden=playing||!photoCard();
    for(const [id,b] of selectButtons)b.setAttribute('aria-pressed',String(id===group));
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view&&!playing)));
    scope.value=group;
    roomVisit.setScope(group,view);
  }
  function inArea(k){
    if(group==='all')return mapKeys.has(k);
    if(group==='field')return k==='land';
    if(group==='plaza')return k==='site';
    return k===group;
  }
  function visibleMeshes(){
    const localPreset=!playing&&['road','yard','entrance','statue'].includes(view);
    for(const m of meshes){
      const u=m.userData,k=u.groupKey;
      if(u.component_role==='distant_scenery'){m.visible=playing;continue;}
      if(playing){m.visible=mapKeys.has(k);}else if(group==='field'){
        m.visible=k==='land'&&Boolean(u.field);
      }else if(group==='h8'){
        m.visible=k==='h8'||u.gateApproach==='h8'||(k==='land'&&Boolean(u.field));
      }else if(group==='hq'){
        m.visible=k==='hq'||k==='link'||u.gateApproach==='hq';
      }else{
        const southApproach=view==='road'&&u.gateApproach==='hq';
        m.visible=(localPreset?original.has(k)||southApproach:inArea(k))&&!(view==='entrance'&&u.planting);
      }
    }
    renderer.shadowMap.needsUpdate=true;
  }
  function updatePins(){
    const active=showLabels&&territories.has(group)&&['plan','campus'].includes(view)&&!playing;
    const width=stage.clientWidth,height=stage.clientHeight,used=[];
    mapLabels.hidden=!active;
    if(!active)return;
    for(const pin of pins){
      const p=workVec.copy(pin.anchor).project(camera),x=(.5+.5*p.x)*width,y=(.5-.5*p.y)*height;
      const wide=pin.el.textContent.length*8+16;
      const b={x1:x-wide/2,y1:y-21,x2:x+wide/2,y2:y-3};
      const inside=p.z<1&&p.z>-1&&b.x1>3&&b.x2<width-3&&b.y1>49&&b.y2<height-15;
      const collide=used.some(a=>a.x1<b.x2+2&&a.x2>b.x1-2&&a.y1<b.y2+2&&a.y2>b.y1-2);
      pin.el.hidden=!inArea(pin.k)||!inside||collide;
      if(!pin.el.hidden){used.push(b);pin.el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y-5)+'px) translate(-50%,-100%)';}
    }
  }
  function render(){
    if(contextLost)return;
    // Only the roofline seen from the raised campus terrace was modelled.
    // Street-level views do not expose its unsupported underside.
    const onTerrace=playing&&camera.position.y>=12.37;
    // On the west entrance stair (61–64), the court backdrop has no ground in front of it.
    const onWestStair=camera.position.x < -95 && camera.position.z > -44;
    for(const m of skyline)m.visible=onTerrace&&!(onWestStair&&courtApartments.has(m));
    if(playing){camera.near=.045;camera.far=fullSpan*3+100;}
    else{
      const center=frame.getCenter(workVec),dist=camera.position.distanceTo(center);
      const depth=face.copy(center).sub(camera.position).dot(camera.getWorldDirection(new T.Vector3()));
      camera.near=Math.max(.08,(depth-span*.54)*.65);camera.far=dist+span*3.1;
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld();renderer.render(scene,camera);updatePins();
    uncertainty.update(camera,group,view,playing,Boolean(survey.active));
  }
  function requestRender(){
    if(!contextLost&&!renderFrame)renderFrame=requestAnimationFrame(()=>{renderFrame=0;render();});
  }
  const avatar=byId('avatar-glb'),walk=byId('walk-data');
  async function fetchAsset(tag){
    const response=await fetch(tag.dataset.src);
    if(!response.ok)throw new Error(tag.id+' HTTP '+response.status);
    return response;
  }
  async function readAvatar(){
    if(avatar.dataset.src)return (await fetchAsset(avatar)).arrayBuffer();
    const binary=atob(avatar.textContent.trim()),bytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
    return bytes;
  }
  function walkFrame(time){
    if(!playing||contextLost)return;
    const frameTime=prevTime?time-prevTime:0;
    const dt=Math.min(.09,frameTime/1000);
    prevTime=time;
    player.tick(dt);
    const moved=camera.position.distanceToSquared(walkingPosition)>.000001||
      1-Math.abs(camera.quaternion.dot(walkingRotation))>.00000001;
    walkingPosition.copy(camera.position);walkingRotation.copy(camera.quaternion);
    if(moved){
      lastCameraMove=time;
      slowFrames=frameTime>55?slowFrames+1:Math.max(0,slowFrames-1);
      if(slowFrames>=4&&walkQuality>.65){
        walkQuality=Math.max(.65,walkQuality-.15);slowFrames=0;
      }
    }
    // A stationary visitor inspecting a wall or tree can use the full detail budget.
    const pixels=stage.clientWidth*stage.clientHeight;
    const stillRatio=Math.min(window.devicePixelRatio||1,1.75,Math.sqrt(3300000/Math.max(1,pixels)));
    const ratio=time-lastCameraMove>420?Math.max(walkQuality,stillRatio):walkQuality;
    if(Math.abs(ratio-renderer.getPixelRatio())>.001)renderer.setPixelRatio(ratio);
    daylight.walk(camera,time,player.chasing,Boolean(survey.active&&!survey.active.plan.openAir));render();
    if(playing)playFrame=requestAnimationFrame(walkFrame);
  }
  document.addEventListener('visibilitychange',()=>{prevTime=0;});
  if(renderer.extensions.has('KHR_parallel_shader_compile')){
    try{
      await renderer.compileAsync(scene,perspective);
    }catch(error){
      console.warn('첫 화면을 그릴 때 셰이더를 준비합니다.',error);
    }
  }
  if(contextLost)return;
  if(createPlayer&&(avatar.dataset.src||avatar.textContent.trim())){
    player=await createPlayer({THREE:T,canvas,scene,renderer,camera:perspective,orbitControls:orbit,
      avatarBytes:readAvatar,stage,campusRoot:model,meshes,survey,getScope:()=>outdoorRoutes[view]||({road:'hqstreet',entrance:'1h-4f'}[view])||group,
      readCollision:async()=>alignHqPlazaRampCollision(walk.dataset.src?await (await fetchAsset(walk)).json():JSON.parse(walk.textContent),hqRamp),
      onStart(){
        playing=true;stage.dataset.walking='true';document.body.classList.add('walking-mode');orbit.enabled=false;pan.enabled=false;camera=perspective;
        stage.dataset.projection='perspective';shadow.visible=false;visibleMeshes();caption();updatePins();
        help.textContent='WASD 이동 · 스페이스 짧게 점프 / 꾹 눌러 비행 · 드래그로 시선 이동';
        walkQuality=Math.min(1,Math.sqrt(850000/Math.max(1,stage.clientWidth*stage.clientHeight)));slowFrames=0;
        renderer.setPixelRatio(walkQuality);
        prevTime=0;lastCameraMove=performance.now();
        walkingPosition.copy(camera.position);walkingRotation.copy(camera.quaternion);
        cancelAnimationFrame(playFrame);playFrame=requestAnimationFrame(walkFrame);
      },
      onExit(){
        playing=false;stage.dataset.walking='false';document.body.classList.remove('walking-mode');
        if(floorEntryHash&&floorEntryHash===location.hash){
          try{history.replaceState(history.state,'','#'+group);}catch{/* Local file viewers may restrict history. */}
        }
        floorEntryHash='';
        cancelAnimationFrame(playFrame);resize({fitView:false,force:true});fit();
      }
    });
    roomVisit.bindWalk(player);
    installSavedViews({stage,canvas,player,render});
  }
  function fit(){
    initial=true;lastPos=null;lastTarget=null;
    const isPlan=view==='plan';camera=isPlan?overhead:perspective;control=isPlan?pan:orbit;
    orbit.enabled=!isPlan;pan.enabled=isPlan;stage.dataset.projection=isPlan?'orthographic':'perspective';
    help.textContent=(isPlan?'드래그로 이동':'드래그로 회전')+' · 휠이나 두 손가락으로 확대';
    canvas.setAttribute('aria-label',isPlan?'캠퍼스 정사영. 드래그와 방향키로 이동합니다.':'캠퍼스 3D 모형. 드래그와 방향키로 회전합니다.');
    visibleMeshes();shadow.visible=['campus','road','gate'].includes(view);
    let featured=meshes.filter(m=>m.visible&&bounds.has(m));
    if(view==='entrance')featured=featured.filter(m=>m.userData.entrance);
    if(view==='statue')featured=featured.filter(m=>m.userData.statueLawn||m.userData.entrance);
    if(view==='road')featured=featured.filter(m=>m.userData.groupKey!=='site');
    if(outdoorRoutes[view]){
      const approach=featured.filter(m=>m.userData.gateApproach===outdoorRoutes[view]);
      if(approach.length)featured=approach;
    }
    if(!featured.length)return;
    frame=new T.Box3();for(const m of featured)frame.union(bounds.get(m));
    const center=frame.getCenter(new T.Vector3()),size=frame.getSize(new T.Vector3());span=Math.max(3,size.length());
    daylight.overview(center,span*.61);
    const ratio=perspective.aspect;
    if(isPlan){
      const half=Math.max(size.z/2,size.x/(2*ratio))*(ratio<.85?1.18:1.12);
      Object.assign(overhead,{top:half,bottom:-half,left:-half*ratio,right:half*ratio,zoom:1});overhead.position.set(center.x,center.y+span*2,center.z);pan.target.copy(center);
    }else{
      perspective.fov=view==='entrance'?38:view==='statue'?29:32;
      const portraitMap=view==='campus'&&territories.has(group)&&ratio<.9;
      const direction=portraitMap?[.98,1.24,.75]:view==='campus'&&buildingDirections[group]||dirs[view];
      const dir=new T.Vector3(...direction).normalize(),right=up.clone().cross(dir).normalize(),vert=dir.clone().cross(right);
      const tv=Math.tan(T.MathUtils.degToRad(perspective.fov/2)),th=tv*ratio;
      let dist=0;
      if(view==='campus'&&(territories.has(group)||group==='h8')){
        // The campus is long and diagonal. Its bounding-box corners are far beyond its geometry.
        // Fit the four plane inequalities on real vertices, with the tightest center in each dimension.
        let left=-Infinity,rightSide=-Infinity,top=-Infinity,bottom=-Infinity;
        for(const mesh of featured){
          const positions=mesh.geometry.getAttribute('position');
          for(let i=0;i<positions.count;i++){
            workVec.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld).sub(center);
            const toward=workVec.dot(dir),rx=workVec.dot(right)/th,vy=workVec.dot(vert)/tv;
            left=Math.max(left,toward-rx);rightSide=Math.max(rightSide,toward+rx);
            top=Math.max(top,toward+vy);bottom=Math.max(bottom,toward-vy);
          }
        }
        dist=Math.max((rightSide+left)/2,(top+bottom)/2);
        center.addScaledVector(right,(rightSide-left)*th/2).addScaledVector(vert,(top-bottom)*tv/2);
      }else{
        for(const m of featured){const bb=bounds.get(m);
          for(const x of [bb.min.x,bb.max.x])for(const y of [bb.min.y,bb.max.y])for(const z of [bb.min.z,bb.max.z]){
            workVec.set(x,y,z).sub(center);const toward=workVec.dot(dir);
            dist=Math.max(dist,toward+Math.abs(workVec.dot(right))/th,toward+Math.abs(workVec.dot(vert))/tv);
          }
        }
      }
      const margin=view==='entrance'?1.43:view==='statue'?1.31:portraitMap?1.22:ratio<.85?1.13:1.12;
      orbit.minDistance=territories.has(group)?Math.max(.8,span*.012):span*.45;orbit.maxDistance=Math.max(fullSpan*4,dist*margin*2);
      orbit.target.copy(center);perspective.position.copy(center).addScaledVector(dir,dist*margin);
    }
    camera.updateProjectionMatrix();control.update();caption();
    cancelAnimationFrame(renderFrame);renderFrame=0;render();
  }
  function select(k,name='campus'){
    if(!allScopes.has(k))return;
    if(playing)player.stop();group=k;view=name;fit();
  }
  const reviewStops=Object.freeze({
    'review-h8-crt':['h8','inside8f1',7.82,1.08,104,.014,'8호관 TV 조형물'],
    'review-h8-rooms':['h8','inside8f1',9.10,-5.18,0,-.02,'8호관 ROOM 복도'],
    'review-hq-gallery':['hq','1h-1f',21.90,6.75,-.58,-.014,'1호관 웰컴갤러리'],
    'review-hq-rail':['hq','1h-4f',4.8,12.05,123,-.13,'1호관 가로 난간'],
    'review-lib-lounge':['lib','lib-1f',26.30,25.40,82,-.055,'도서관 디라운지'],
    'review-lib-stair':['lib','lib-4f',28.10,11.40,182,-.065,'도서관 목재 단'],
    'review-lib-shelf':['lib','lib-4f',10.50,15.00,213,-.025,'도서관 서가'],
    'review-h4-rail':['h4','4h-1f',11.56,62.45,-24,-.157,'4호관 좁은 계단'],
    'review-h4-lobby':['h4','4h-1f',20,25.5,170,.04,'4호관 1층 중앙 로비'],
    'review-h4-north':['h4','4h-1f',10.78,29.10,90,.028,'4호관 1층 승강기 쪽 복도'],
    'review-h4-south':['h4','4h-1f',10.40,26.72,270,-.18,'4호관 1층 라운지 쪽 복도'],
    'review-h4-club':['h4','4h-6f',12.28,62.52,-6,-.24,'4호관 6층 계단'],
    'review-h6-front':['h6','6h-1f',83.30,9.60,-43,-.02,'6호관 스터디룸'],
    'review-h6-stair':['h6','6h-1f',28.21,10.99,266,-.019,'6호관 중앙 복도 옆 계단'],
    'review-h3-tactile':['h3','3h-1f',48.15,12.55,90,-.43,'3호관 점형블록'],
    'review-h3-entry':['h3','3h-1f',48.55,7.27,248,-.37,'3호관 광장 현관'],
    'review-h3-104':['h3','3h-1f',34.31,12.49,-7,.10,'3호관 104호 복도'],
    'review-h3-rear':['h3','3h-1f',34.83,14.55,90,.13,'3호관 뒤쪽 통로'],
    'review-h3-cleanroom':['h3','3h-1f',83.95,11.72,46,.055,'3호관 클린룸 관찰창'],
  });
  const reviewBar=document.createElement('nav');
  reviewBar.setAttribute('aria-label','추정 위치 바로 보기');
  reviewBar.style.cssText='display:flex;gap:.55rem;align-items:center;flex-wrap:wrap;padding:.45rem .7rem;margin-bottom:.5rem;background:#fff4da;color:#4e3617;border:1px solid #ded1ae;border-radius:.45rem;font:500 13px system-ui,sans-serif';
  const reviewLabel=document.createElement('strong');reviewLabel.textContent='추정 형상 검토본';
  reviewBar.append(reviewLabel);
  for(const [id,stop] of Object.entries(reviewStops)){
    const link=document.createElement('a');link.href='#'+id;link.textContent=stop[6];
    link.style.cssText='color:#165145;text-decoration:underline';reviewBar.append(link);
  }
  const reviewHint=document.createElement('span');reviewHint.textContent='치수와 위치는 실측값이 아닙니다.';
  reviewBar.append(reviewHint);stage.before(reviewBar);
  function openReviewStop(id) {
    const [,floor,u,v,heading,pitch]=reviewStops[id],level=survey.levels.get(floor);
    if(!level)return false;
    const {x,y,z,yaw}=level.nav.position([u,v,heading]);
    if(!Number.isFinite(level.nav.height(x,z))||level.nav.blocked(x,z,y,.29))return false;
    if(!player.start(floor))return false;
    const pose=player.captureWalkView();
    return !!pose&&player.restoreWalkView({...pose,feet:{x,y,z},yaw,pitch,avatarYaw:yaw});
  }
  function route(hash){
    const id=(hash||'').replace(/^#/,'').toLowerCase();
    const floor=roomVisit.floorFromHash(hash);
    const dialog=byId('room-controls');
    if(dialog.open&&id!=='floors')dialog.close();
    floorEntryHash='';
    if(Object.hasOwn(reviewStops,id)&&player){
      const [building,reviewFloor]=reviewStops[id];
      select(building);
      player.whenReady.then(()=>{
        if(location.hash!==hash)return;
        if(openReviewStop(id))floorEntryHash=hash;
        else {
          status.textContent='해당 검토 위치를 열 수 없습니다. 이 층의 기본 위치로 돌아갑니다.';
          status.hidden=false;
          player.start(reviewFloor);
        }
      });
    }else if(floor&&player){
      const building=roomVisit.building(floor);
      select(allScopes.has(building)?building:'all');
      player.whenReady.then(()=>{
        if(location.hash===hash&&player.start(floor))floorEntryHash=hash;
      });
    }else if(id==='walk-h8'&&player){
      select('h8');
      player.whenReady.then(()=>{
        if(location.hash===hash&&player.start('h8'))floorEntryHash=hash;
      });
    }else if(id==='floors'&&player){
      select('all');
      player.whenReady.then(()=>{if(location.hash==='#floors')byId('rooms-open').click();});
    }else if(id==='chase'&&player){
      select('all','yard');
      player.whenReady.then(()=>{if(location.hash.toLowerCase()==='#chase')player.openChase();});
    }else if(/^photo-\d+$/.test(id)&&player){
      select('all');
      player.whenReady.then(()=>{if(location.hash.toLowerCase()==='#'+id)player.photoView(id.slice('photo-'.length));});
    }else if(allScopes.has(id))select(id);
    else if(views[id])select('all',id);
    else select('all');
  }
  buttons.forEach(b=>b.onclick=()=>{
    const v=b.dataset.view;
    if(v==='campus'||v==='plan')select(group,v);else select('all',v);
  });
  const hit=new T.Raycaster(),ndc=new T.Vector2();
  canvas.addEventListener('dblclick',e=>{
    if(playing||!territories.has(group))return;
    const rect=canvas.getBoundingClientRect();ndc.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);hit.setFromCamera(ndc,camera);
    const closest=hit.intersectObjects(meshes.filter(m=>m.visible),false)[0],k=closest?.object.userData.groupKey;if(placeNames.has(k))select(k);
  });
  labelButton.onclick=()=>{showLabels=!showLabels;labelButton.setAttribute('aria-pressed',String(showLabels));updatePins()};
  scope.onchange=()=>select(scope.value);byId('reset').onclick=()=>select('all');
  function zoom(factor){
    if(playing)return;initial=false;
    if(camera===overhead){overhead.zoom=T.MathUtils.clamp(overhead.zoom/factor,pan.minZoom,pan.maxZoom);overhead.updateProjectionMatrix();requestRender();return;}
    const diff=camera.position.clone().sub(control.target), distance=T.MathUtils.clamp(diff.length()*factor,orbit.minDistance,orbit.maxDistance);
    camera.position.copy(control.target).addScaledVector(diff.normalize(),distance);control.update();requestRender();
  }
  byId('plus').onclick=()=>zoom(.8);byId('minus').onclick=()=>zoom(1.25);
  function protectCamera(){
    if(restoring||camera!==perspective||playing)return;
    const blocked=places.some(([k])=>buildingBounds.get(k).containsPoint(perspective.position));
    if(blocked&&lastPos){restoring=true;perspective.position.copy(lastPos);orbit.target.copy(lastTarget);orbit.update();restoring=false;}
    else if(!blocked){lastPos=perspective.position.clone();lastTarget=orbit.target.clone();}
  }
  for(const c of [orbit,pan]){c.addEventListener('change',()=>{if(c===control&&!playing){protectCamera();requestRender()}});c.addEventListener('start',()=>{initial=false});}
  canvas.addEventListener('keydown',e=>{
    if(playing)return;
    if(['+','=','-'].includes(e.key)){e.preventDefault();zoom(e.key==='-'?1.25:.8);return;}
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();initial=false;
    const ix=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),iy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
    if(camera===overhead){const step=overhead.top*.10/overhead.zoom;const offset=new T.Vector3(ix*step,0,iy*step);overhead.position.add(offset);pan.target.add(offset);}
    else {const delta=new T.Spherical().setFromVector3(perspective.position.clone().sub(orbit.target));delta.theta-=ix*.12;delta.phi=T.MathUtils.clamp(delta.phi+iy*.09,orbit.minPolarAngle,orbit.maxPolarAngle);perspective.position.copy(orbit.target).add(new T.Vector3().setFromSpherical(delta));}
    control.update();requestRender();
  });
  function resize({fitView=true,force=false}={}){
    if(contextLost)return;
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!force&&w===stageWidth&&h===stageHeight)return;
    stageWidth=w;stageHeight=h;
    renderer.setPixelRatio(playing?walkQuality:Math.min(1.75,Math.sqrt(3300000/Math.max(1,w*h))));
    renderer.setSize(w,h,false);
    canvas.style.width=w+'px';canvas.style.height=h+'px';perspective.aspect=w/h;perspective.updateProjectionMatrix();overhead.left=-overhead.top*w/h;overhead.right=-overhead.left;overhead.updateProjectionMatrix();
    if(!fitView)return;
    if(playing){player?.resize?.();requestRender();}
    else if(initial)fit();else requestRender();
  }
  if(contextLost)return;
  window.addEventListener('hashchange',()=>{if(!contextLost)route(location.hash);});
  for(const [which,attr] of [['entrance','entrance'],['statue','statueLawn']])document.querySelector('[data-view="'+which+'"]').hidden=!meshes.some(m=>m.userData[attr]);
  resize({fitView:false});route(location.hash);new ResizeObserver(()=>resize()).observe(stage);
  status.hidden=true;stage.classList.add('loaded');stage.dataset.ready='yes';
}
import {addPlanOutlooks} from './plan_outlook.js';
