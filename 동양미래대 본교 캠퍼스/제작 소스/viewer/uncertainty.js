const placeNames={hq:'1호관',lib:'도서관',link:'연결동',site:'잔디광장',land:'운동장',gate:'정문 앞'};
const placeName=group=>placeNames[group]||group.slice(1)+'호관';
const byId=id=>document.getElementById(id);
const scopeFor=group=>({site:'plaza',land:'field',link:'all',gate:'all'}[group]||group);
const reviewLabel=note=>note.status==='partial'?'부분 확인':'미확인';

function readSources(value){
  if(typeof value==='string'){
    try{value=JSON.parse(value);}catch{return [];}
  }
  if(!Array.isArray(value))return [];
  const sources=new Map();
  for(const source of value){
    if(typeof source?.url!=='string')continue;
    let url;
    try{url=new URL(source.url);}catch{continue;}
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password)continue;
    const href=url.href;
    const title=typeof source.title==='string'&&source.title.trim()||url.hostname;
    if(!sources.has(href))sources.set(href,{href,title,locators:new Set()});
    if(typeof source.locator==='string'&&source.locator.trim())sources.get(href).locators.add(source.locator.trim());
  }
  return [...sources.values()];
}

export function createUncertainty({T,stage,model,bounds,onFocus,requestRender}){
  const layer=byId('uncertainty-markers'),check=byId('uncertainty-enabled');
  const toolbar=byId('uncertainty-toolbar'),open=byId('uncertainty-list');
  const dialog=byId('uncertainty-dialog'),items=byId('uncertainty-items');
  const notes=[];
  let scope='all',walking=false,activeId='',lastContext='';
  const allowed=n=>walking||scope==='all'||scopeFor(n.group)===scope;
  function show(focusNote){
    const listed=focusNote?[focusNote]:notes.filter(allowed);
    items.replaceChildren();
    for(const group of [...new Set(listed.map(n=>n.group))]){
      const heading=document.createElement('h3');heading.textContent=placeName(group);items.append(heading);
      const list=document.createElement('ul');items.append(list);
      for(const n of listed.filter(n=>n.group===group)){
        const li=document.createElement('li'),title=document.createElement('strong'),detail=document.createElement('p');
        title.textContent=reviewLabel(n)+' · '+n.title;detail.textContent=n.detail;li.append(title,detail);
        for(const source of n.sources){
          const row=document.createElement('p'),link=document.createElement('a');
          const locator=[...source.locators].join(', ');
          link.href=source.href;link.target='_blank';link.rel='noopener noreferrer';
          link.textContent=locator?`${source.title} (${locator})`:source.title;
          link.setAttribute('aria-label',`${link.textContent}, 새 탭에서 열기`);
          row.append(link);li.append(row);
        }
        if(!walking){
          const jump=document.createElement('button');jump.type='button';jump.textContent='위치 보기';
          jump.setAttribute('aria-label',placeName(group)+' '+n.title+' 위치 보기');
          jump.onclick=()=>{dialog.close();activeId=n.id;check.checked=true;onFocus(n,scopeFor(group));};li.append(jump);
        }
        list.append(li);
      }
    }
    if(!listed.length){const p=document.createElement('p');p.textContent='이 범위에 등록된 미확인 위치가 없습니다.';items.append(p);}
    dialog.showModal();
    stage.dispatchEvent(new Event('campus-dialog-open'));
    if(document.pointerLockElement)document.exitPointerLock();
  }
  model.traverse(node=>{
    const u=node.userData;if(u.component_role!=='uncertainty_annotation')return;
    const [nx,ny,nz]=u.annotation_normal;
    const normal=new T.Vector3(nx,nz,-ny).normalize(),position=node.getWorldPosition(new T.Vector3());
    const group=(u.annotation_area||u.annotation_group).toLowerCase(),el=document.createElement('button');
    const n={id:u.annotation_id,title:u.annotation_title,detail:u.annotation_detail,status:u.annotation_status,sources:readSources(u.annotation_sources),group,position,normal,el};
    const symbol=document.createElement('b'),label=document.createElement('span');
    symbol.textContent='?';symbol.setAttribute('aria-hidden','true');label.textContent=reviewLabel(n)+' · '+n.title;
    el.append(symbol,label);el.hidden=true;el.type='button';el.className='uncertainty-pin';el.dataset.note=n.id;
    el.setAttribute('aria-label',placeName(group)+' '+n.title+' '+reviewLabel(n)+' 내용 보기');
    el.onclick=()=>show(n);layer.append(el);notes.push(n);
  });
  toolbar.hidden=!notes.length;
  open.onclick=()=>show();byId('uncertainty-close').onclick=()=>dialog.close();
  check.onchange=()=>{layer.hidden=!check.checked;requestRender();};
  const blockers=[...bounds].filter(([m])=>['hq','lib','link','h2','h3','h4','h5','h6','h7','h8'].includes(m.userData.groupKey));
  const ray=new T.Raycaster(),point=new T.Vector3(),toCamera=new T.Vector3(),hitBox=new T.Vector3();
  function blocked(camera,n){
    point.copy(n.position).addScaledVector(n.normal,.42);
    toCamera.copy(point).sub(camera.position);const distance=toCamera.length();
    ray.set(camera.position,toCamera.normalize());ray.near=.12;ray.far=distance-.38;
    for(const [mesh,box] of blockers){
      if(!mesh.visible||!ray.ray.intersectBox(box,hitBox))continue;
      if(!box.containsPoint(camera.position)&&hitBox.distanceToSquared(camera.position)>ray.far*ray.far)continue;
      if(ray.intersectObject(mesh,false).length)return true;
    }
    return false;
  }
  function overlaps(a,b){return a.x<b.r&&a.r>b.x&&a.y<b.b&&a.b>b.y;}
  function update(camera,selected,view,isWalking,indoors=false){
    layer.hidden=indoors||!check.checked;
    if(indoors)return;
    scope=selected;walking=isWalking;
    const context=scope+'/'+view+'/'+walking;
    if(lastContext!==context){
      lastContext=context;
      const count=notes.filter(allowed).length;open.textContent='미확인 목록 ('+count+')';
      for(const n of notes)n.checkedAt=0;
    }
    if(!notes.length||!check.checked)return;
    const w=stage.clientWidth,h=stage.clientHeight,plan=!walking&&view==='plan';
    const overview=!walking&&scope==='all'&&['plan','campus'].includes(view);
    layer.classList.toggle('overview-pins',overview);
    const candidates=[];
    for(const n of notes){
      if(!allowed(n))continue;
      if(scope==='all'&&!walking&&!overview&&!['hq','lib','site','link'].includes(n.group))continue;
      const distance=camera.position.distanceTo(n.position);
      if(walking&&distance>22)continue;
      if(!plan&&toCamera.copy(camera.position).sub(n.position).dot(n.normal)<.04)continue;
      point.copy(n.position).addScaledVector(n.normal,.18).project(camera);
      if(point.z<=-1||point.z>=1)continue;
      const x=(point.x+1)*w/2,y=(1-point.y)*h/2;
      if(x<15||x>w-15||y<30||y>h-16)continue;
      candidates.push({n,distance,x,y});
    }
    candidates.sort((a,b)=>(b.n.id===activeId)-(a.n.id===activeId)||a.distance-b.distance);
    const used=[],visible=new Set(),rect=stage.getBoundingClientRect();
    for(const el of stage.querySelectorAll('.controls-a,.controls-b,.place-card,.walk-top,#map-labels:not([hidden]) button:not([hidden])')){
      const r=el.getBoundingClientRect();if(r.width&&r.height)used.push({x:r.left-rect.left-3,r:r.right-rect.left+3,y:r.top-rect.top-3,b:r.bottom-rect.top+3});
    }
    const now=performance.now();
    for(const {n,x,y} of candidates){
      const wide=overview?25:Math.min(w-16,n.title.length*13+84);
      const left=Math.max(5,Math.min(w-wide-5,x-wide/2));
      const area={x:left-2,r:left+wide+2,y:y-32,b:y+2};
      if(used.some(r=>overlaps(area,r)))continue;
      if(!plan){
        if(!walking||!n.checkedAt||now-n.checkedAt>220){n.blocked=blocked(camera,n);n.checkedAt=now;}
        if(n.blocked&&(walking||n.id!==activeId))continue;
      }
      const occluded=!plan&&n.blocked;
      n.el.classList.toggle('occluded',Boolean(occluded));
      n.el.lastElementChild.textContent=(occluded?'가려진 위치':reviewLabel(n))+' · '+n.title;
      n.el.style.width=wide+'px';n.el.style.left=Math.round(left)+'px';n.el.style.top=Math.round(y-31)+'px';
      n.el.style.setProperty('--anchor-x',Math.round(x-left)+'px');used.push(area);visible.add(n);
      if(visible.size>=(walking?1:overview?4:2))break;
    }
    for(const n of notes)n.el.hidden=!visible.has(n);
  }
  return {update};
}
