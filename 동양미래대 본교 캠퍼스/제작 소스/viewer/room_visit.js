import drawings from './floorplan_data.json';

// The downloaded GLB includes indoor models for offline 3D editors. The browser
// builds the same floors from their plans, with doorways and walking collisions.
export function extractRoomStudies(T,model){
  const embedded=new Set(),bakedFloors=new Set(),photoDetails=[],studyRoots=[];
  model.traverse(node=>{
    if(node.userData.campus_plan_photo)photoDetails.push(node);
    else if(node.userData.campus_plan_floor){
      bakedFloors.add(node.userData.campus_plan_floor);
      embedded.add(node);
    }else if(node.userData.campus_room){
      const id=node.userData.campus_room;
      for(let parent=node.parent;parent;parent=parent.parent)if(parent.userData.campus_room===id)return;
      studyRoots.push([id,node]);
      embedded.add(node);
    }
  });
  for(const detail of photoDetails){
    for(let parent=detail.parent;parent;parent=parent.parent){
      if(parent.userData.campus_plan_photo)break;
      if(embedded.has(parent)){model.attach(detail);break;}
    }
  }
  const studies=new Map(),isolated=new T.Group();
  for(const [id,room] of studyRoots){
    if(bakedFloors.has(id))continue;
    isolated.attach(room);
    studies.set(id,room);
    embedded.delete(room);
  }
  for(const node of embedded)node.removeFromParent();
  return studies;
}

const floorGroups=[
  ['hq','1호관',['1h-1f','1h-4f']],
  ['lib','도서관',['lib-1f','lib-4f']],
  ['h3','3호관',['3h-1f']],
  ['h4','4호관',['4h-1f','4h-6f']],
  ['h6','6호관',['6h-1f']],
  ['h8','8호관',['inside8f1','inside8f2','inside8f3','inside8f4']]
];
const byId=id=>document.getElementById(id);

export function createRoomVisit(levels){
  const open=byId('rooms-open'),scoped=byId('place-room');
  const dialog=byId('room-controls'),picker=byId('room-floor');
  const footage=byId('room-footage'),sheet=byId('room-drawing');
  const floors=new Map();
  let scope='all',view='campus',player=null;
  for(const [building,title,ids] of floorGroups){
    const group=document.createElement('optgroup');
    group.label=title;
    for(const id of ids){
      const level=levels.get(id);
      if(!level)continue;
      group.append(new Option(level.plan.label,id));
      floors.set(id,building);
    }
    if(group.children.length)picker.append(group);
  }
  function preferred(){
    if((scope==='plaza'||view==='entrance'||view==='yard')&&floors.has('1h-4f'))return '1h-4f';
    return [...floors].find(([,building])=>building===scope)?.[0];
  }
  function setScope(next,nextView){
    scope=next;view=nextView;
    scoped.hidden=!player?.ready||!preferred();
  }
  function showSources(){
    const id=picker.value;
    const drawing=drawings[id];
    sheet.hidden=!drawing;
    if(byId('glb-data')?.dataset.publicPages==='yes'){
      if(drawing){
        sheet.href='../'+encodeURIComponent('동양미래대 실내 구조도.html');
        sheet.textContent='공개 층별 구조도';
      }
      footage.hidden=true;
      footage.removeAttribute('href');
      return;
    }
    if(drawing)sheet.href='../실내 도면 자료/03 정밀 평면도/도면/'+encodeURIComponent(drawing.filename);
    const sources=drawing?.sources||levels.get(id)?.plan.sources||[];
    const video=sources.find(source=>source.includes('.mp4'))?.split('.mp4')[0];
    footage.hidden=!video;
    if(video)footage.href='../'+encodeURIComponent(video+'.mp4');
  }
  function requestFloor(id){
    if(!floors.has(id))return;
    const hash='#floor-'+id;
    if(location.hash===hash){
      if(!player.active)player.start(id);
    }else location.hash=hash;
  }
  open.onclick=()=>{
    picker.value=preferred()||picker.value;
    showSources();dialog.showModal();picker.focus();
  };
  scoped.onclick=()=>requestFloor(preferred());
  picker.onchange=showSources;
  byId('room-close').onclick=()=>dialog.close();
  byId('room-enter').onclick=()=>{dialog.close();requestFloor(picker.value);};
  function bindWalk(walker){
    player=walker;
    player.whenReady.then(()=>{
      open.disabled=!player.ready||!floors.size;
      setScope(scope,view);
    });
  }
  function floorFromHash(hash){
    const match=/^#(?:floor-|room=)([a-z0-9-]+)$/i.exec(hash);
    const id=match?.[1].toLowerCase();
    return floors.has(id)?id:null;
  }
  return {bindWalk,setScope,floorFromHash,building:id=>floors.get(id)};
}
