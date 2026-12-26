import {diaryLines,diaryPage} from './night-props.mjs';
import {createPhoneHand} from './night-phone-hand.mjs';
import {createNightRanking,rankingUrl} from './night-ranking.mjs';

const glyph={
 bag:'M8 6V4Q8 2 10 2H14Q16 2 16 4V6M5 9Q5 5 9 5H15Q19 5 19 9V20Q19 22 17 22H7Q5 22 5 20ZM8 19V13H16V19ZM9 9H15',
 note:'M5 3H19V16L14 21H5ZM14 21V16H19M8 8H16M8 12H15',
 card:'M2 5H22V19H2ZM6 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0M5 16Q8 10 11 16M14 10H19M14 14H17',
 buds:'M9 10H7a4 4 0 1 1 0-8Q11 2 11 6V16a1.5 1.5 0 0 1-3 0V10M7 6H5M16 15H18a4 4 0 1 0 0-8Q14 7 14 11V21a1.5 1.5 0 0 0 3 0V15M18 11H20',
 watch:'M8 7L9 2H15L16 7M8 17L9 22H15L16 17M5.5 12a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M12 9V12L14 13',
 drink:'M6 2H18L17 4L19 7V19L17 22H7L5 19V7L7 4ZM7 4H17M5 10L19 7M5 18L19 15',
 book:'M5 4Q5 3 7 3H19V21H7Q5 21 5 19ZM5 19Q5 17 7 17H19M11 3V12L13 10L15 12V3',
 photo:'M3 3H21V21H3ZM3 17L10 10L16 16L19 13L21 15M16 8a1 1 0 1 0 .01 0',
 phone:'M7 2H17Q19 2 19 4V20Q19 22 17 22H7Q5 22 5 20V4Q5 2 7 2M10 5H14M11 19H13',
 call:'M3 4Q3 3 4 3H8L10 8L7.5 10.5Q9.5 14.5 13.5 16.5L16 14L21 16V20Q21 21 20 21C11 21 3 13 3 4Z',
 like:'M7 10L11 6L12 2Q16 2 14 9H20Q22 9 21 13L19 20H7ZM3 10H7V20H3Z',
 reply:'M3 4H21V17H12L7 21V17H3ZM7 9H17M7 12H14',
 save:'M12 2L15 8.5L22 9.5L17 14.5L18.2 21.5L12 18L5.8 21.5L7 14.5L2 9.5L9 8.5Z',
 volume:'M3 9H8L13 5V19L8 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
 vibrate:'M7 4H17V20H7ZM4 7V17M20 7V17M1 10V14M23 10V14',
 bell:'M13 18H3L5 15V10A7 7 0 0 1 19 10V12M9 21Q12 23 14 21M16 15L22 21M16 21L22 15',
 lift:'M2 5H22V21H2ZM8 2H16M8 17V9M5 12L8 9L11 12M16 9V17M13 14L16 17L19 14',
 door:'M4 21H20M6 21V3H18V21M14 12H15',
 pin:'M12 22C9 18 4 13 4 9A8 8 0 0 1 20 9C20 13 15 18 12 22ZM12 6a3 3 0 1 0 .01 0',
 pause:'M8 5V19M16 5V19',
 run:'M15 3a1.5 1.5 0 1 0 .01 0M4 12L7 7H13L16 12H21M13 7L10 14L16 17L17 22M10 14L6 20H2',
 crouch:'M16 5a1.7 1.7 0 1 0 .01 0M5 15L9 9L13 8L16 13H21M13 8L8 15L16 16L13 22M8 15L6 19H2',
 wave:'M10 8Q6 12 10 16M7 5Q0 12 7 19M14 8Q18 12 14 16M17 5Q24 12 17 19',
 turn:'M2 13L12 3L22 13M12 3V22',
 stairs:'M2 20H8V15H13V10H18V5H22M3 5L10 12M4 12H10V6'
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${glyph[k]}"/></svg>`;
const rules=['웃고 있으면 몸 낮추고 천천히 지나가라. 뛰면 따라온다.','눈이 작아지고 입이 벌어지면 그냥 뛰어라.','엘리베이터 안에 동그래가 있으면 절대 타지 마라.','아는 사람 목소리가 들려도 함부로 따라가지 마라.','동그래는 글을 읽거나 쓸 수 없다.'];
const headline='새벽에 학교 남아있는 사람들 꼭 읽어라';
function reply(name,body,date,kind=''){
 return `<div class="ng-reply ${kind}">
  <div class="ng-author"><i></i>${name}<span aria-hidden="true">${icon('reply')}${icon('like')}⋮</span></div>
  ${body}<small>${date}</small></div>`;
}
function post(comment){
 return `<article>
  <div class="ng-author"><i></i><div>익명<small>01/12 19:47</small></div>
   <span aria-hidden="true">${icon('like')} 공감</span><span aria-hidden="true">${icon('save')} 스크랩</span></div>
  <h3>${headline}</h3>
  나도 처음엔 장난인 줄 알았는데 진짜다<br>혹시 학교에서 동그래 보면 꼭 기억해
  <ol>${rules.map((r,i)=>'<li>'+(i===4&&comment?'<del>'+r+'</del> <small>수정됨</small>':r)+'</li>').join('')}</ol>
  <div class="ng-stats"><span>${icon('like')} 126</span><button type="button" data-replies aria-label="댓글 보기">${icon('reply')} ${comment?6:5}</button><span>${icon('save')} 84</span></div>
  ${reply('익명1','이거 또 올라왔네','01/12 19:50','ng-tip')}
  ${reply('익명2','근데 쟤 도서관 개찰구 못 넘어오던데?','01/12 19:52')}
  ${reply('익명(글쓴이)','ㅇㅇ 문 닫아도 못 들어옴','01/12 19:54','ng-nested')}
  ${reply('익명3','나 저번에 복도 코너 돌아서 숨었는데 그냥 지나가더라 잠깐이라도 시야에서 사라지면 못 찾는 듯','01/12 19:58')}
  ${reply('익명4','우리 학교에 저런 게 어딨냐ㅋㅋㅋ','01/12 20:15')}
  ${comment?reply('익명17',comment.text,'방금','ng-new'):''}
 </article>`;
}
const opening=[
 '야 자냐','ㄴㄴ 왜 이 시간에','나 과제하다 아직 학교인데 큰일났네','아까부터 이상한 게 계속 쫓아와',
 '진짜 미안한데 좀 데리러 와주라','뭔소리야ㅋㅋ 술 마셨냐','장난 아님 진짜 무서워 제발','아 귀찮게 진짜... 알았어 지금 버스 탈게',
 '나 정문 앞이야 어디냐','미안 도서관 1층으로 좀 와줘','들어오기 전에 내가 보낸 에타 글 꼭 읽고 와'
];
const outgoing=[1,5,7,8];
// The bus ride replays the conversation that prompted the trip.
const historyMinutes=[30,31,33,33,34,35,35,36];
const clockAt=seconds=>{
 const minutes=49+Math.floor(seconds/60);
 return String(Math.floor(minutes/60)%24).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
};
const items=['가방','친구의 일기','학생증','이어폰','손목시계','동그래 소다'];
const shots={book:'도서관 4층 · 낮은 서가',clock:'잔디광장 · 시계탑 앞 화단',hall:'8호관 1층 · 강당'};
const photo=k=>`<button data-photo="${k}" class="ng-shot"><img src="./night-${k}.webp?v=8" alt="${shots[k]}">${shots[k]}</button>`;
const title='<h2><img src="./night-title.png?v=12" width="1536" height="864" alt="야, 나 좀 데리러 와"></h2>';
const levels=['이야기','표준','악몽'];
const descriptions=[
 '반응할 시간이 길고 더 오래 달릴 수 있습니다. 단서 힌트가 빨리 나타납니다.',
 '같은 구간에서 두 번 잡히면 그 구간의 추격이 조금 느슨해집니다.',
 '예고가 짧고 추격이 끈질깁니다. 다시 시도해도 난이도가 유지됩니다.'
];
const btn=(action,label)=>`<button data-do="${action}">${label}</button>`;
const change=(el,str)=>{if(el.textContent!==str)el.textContent=str;};

export function createNightHud(viewport,action,settings,profiles){
 const root=document.createElement('div');
 root.id='night';
 root.innerHTML=`
 <div class="ng-shade"></div>
 <div class="ng-grain"></div>
 <div class="ng-play">
  <div class="ng-goal"><i></i><strong></strong><b></b><button data-do="guide" aria-label="길 안내선 잠시 보기"><span>R</span> 길 보기</button></div>
  <div class="ng-reticle"></div>
  <div class="ng-turn">${icon('turn')}</div>
  <div class="ng-wave">${icon('wave')}</div>
  <div class="ng-stamina"><div></div></div>
  <div class="ng-cue" role="status" hidden><small></small><strong></strong><i></i></div>
  <button data-do="use" class="ng-use" hidden></button>
  <button data-do="run" class="ng-run" aria-label="달리기" aria-pressed="false">${icon('run')}</button>
  <button data-do="crouch" class="ng-crouch" aria-label="몸 낮추기" aria-pressed="false">${icon('crouch')}</button>
  <div class="ng-challenge" hidden>
   <div class="ng-task"><strong></strong><b></b></div>
   <div class="ng-track" role="meter" aria-valuemin="0" aria-valuemax="100"><i></i></div>
   <div class="ng-command"><kbd></kbd><span></span><em></em></div>
   <button class="ng-press"></button>
  </div>
  <div class="ng-notice"></div>
 </div>
 <div class="ng-focus"></div>
 <div class="ng-inventory"></div>
 <div class="ng-hand">
  <div class="ng-grip" aria-hidden="true"></div>
  <div class="ng-screen">
   <div class="ng-clock"><strong>00:49</strong><i></i><svg viewBox="0 0 44 16"><path d="M2 12V10M6 12V8M10 12V6M14 12V4M21 4H40V13H21ZM43 7V10M24 7H36M24 10H36"/></svg></div>
   <div class="ng-app"></div>
   <div class="ng-content"></div>
   <div class="ng-bag" data-panel="bag" hidden></div>
   <div class="ng-target"></div>
   <div class="ng-tabs"></div>
   <div class="ng-call" hidden>
    <small></small><strong></strong><i aria-hidden="true"></i>
    <div class="ng-volume" hidden>${icon('volume')}${icon('vibrate')}</div>
    <div class="ng-line"><time></time><span class="ng-decline">${icon('call')}</span><span>${icon('call')}</span></div>
   </div>
   <div class="ng-next" hidden><svg viewBox="0 0 18 23" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="1" width="14" height="21" rx="7"/><path d="M9 1V10M2 10H16"/><path fill="#cde6fa" d="M4 8Q4 4 7 3V8Z"/></svg>${matchMedia('(pointer:coarse)').matches?'탭':'클릭'}해서 다음 메시지 보기</div>
  </div>
  <button data-do="phone" class="ng-unlock" aria-label="휴대폰 확대"></button>
 </div>
 <div class="ng-click"></div>
 <div class="ng-sheet" hidden><strong>친구의 일기</strong>${btn('close','책 덮기')}</div>
 <button class="ng-pause" aria-label="일시 정지" data-do="pause">${icon('pause')}</button>
 <button class="ng-skip" data-do="skip">건너뛰기 <span>›</span></button>
 <div class="ng-off"></div>
 <div class="ng-graduation" hidden></div>
 <div class="ng-sub" aria-live="polite"></div>
 <div class="ng-cover">
  <a class="ng-home" href="../">← PLAY DMU 홈</a>
  <div class="ng-title">
   <small>동양미래대학교 <time>00:49</time></small>
   <div class="ng-heading"></div>
   <p class="ng-lesson"></p>
   <div class="ng-options"></div>
  </div>
  <div class="ng-headphones"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 15v-3a9 9 0 0 1 18 0v3M3 14h4v7H5q-2 0-2-2ZM21 14h-4v7h2q2 0 2-2Z"/></svg>이어폰이나 헤드폰을 권장합니다</div>
 </div>
 <div class="ng-settings" hidden>
  <section>
   <small>야, 나 좀 데리러 와</small><h2>일시 정지</h2>
   <div class="ng-options">${btn('pause','계속하기')}${btn('restart','처음부터')}${btn('exit','캠퍼스로 돌아가기')}</div>
  </section>
  <section class="ng-controls">
   <h3>난이도</h3>
   <div class="ng-levels" role="group" aria-label="난이도">${levels.map((s,i)=>'<button data-level="'+i+'">'+s+'</button>').join('')}</div>
   <p class="ng-description"></p>
   <h3>그래픽</h3>
   <div class="ng-levels" role="group" aria-label="그래픽 설정">
    <button data-quality="pc" aria-pressed="${viewport.dataset.quality==='pc'}">PC 모드</button>
    <button data-quality="low" aria-pressed="${viewport.dataset.quality==='low'}">저사양 모드</button>
   </div>
   <h3>소리</h3>
   <label>배경음악<input type="range" data-set="music" min="0" max="1" step=".01"><output></output></label>
   <label>효과음과 목소리<input type="range" data-set="sfx" min="0" max="1" step=".01"><output></output></label>
   <h3>조작</h3>
   <label>길 안내선 항상 표시<input type="checkbox" data-set="guidance"></label>
   <div class="ng-keys">${[['이동','WASD'],['둘러보기','드래그'],['자유 시점','우클릭 / F'],['달리기','Shift'],['몸 낮추기','Ctrl / C'],['상호작용','E'],['숨 참기','E 유지'],['진동 전환','Space 연타'],['휴대폰','Tab'],['길 보기','R'],['일시 정지','Esc']].map(([s,key])=>'<span>'+s+'<kbd>'+key+'</kbd></span>').join('')}</div>
   <p class="ng-touch">왼쪽 조이스틱으로 걷고 오른쪽 화면을 밀어 둘러보세요. 달리기와 몸 낮추기는 한 번 더 누르면 해제됩니다. 휴대폰에서 대화, 수칙, 갤러리와 가방을 볼 수 있습니다.</p>
  </section>
 </div>`;
 viewport.append(root);
 root.querySelector('.ng-home').href=document.querySelector('a.seal').href;
 const el=k=>root.querySelector('.ng-'+k),hand=el('hand'),screen=el('screen'),content=el('content'),tabs=el('tabs');
 const rig=createPhoneHand(el('grip'),screen);
 const ranking=createNightRanking(el('graduation'),el('title .ng-options'),action);
 let angle=0;
 const activePhone=['phone','read','walk','intro'];
 const bagMount=el('bag');
 let messages=[],page='chat',detail='',destination='',mode='',lastIcon='',recentTime=clockAt(0),lastTime=0;
 let thumbnail,heldPointer=null;
 const nextMessage=el('next'),click=el('click');
 const cue=el('cue'),meter=el('cue i');
 const task=el('challenge'),press=el('press'),track=el('track'),gauge=el('track i'),timer=el('task b'),counter=el('command em');
 const sheet=el('sheet');
 const phoneCall=el('call'),duration=el('call time'),volume=el('volume');
 let connectedAt=null,chatCount=-1,drag=null;
 const style=(k,v)=>root.style.setProperty('--ng-'+k,v);
 function reflectSettings(){
  root.classList.toggle('ng-manual',!settings.guidance);
  root.classList.toggle('ng-standard',settings.difficulty===1);
  const level=settings.difficulty,{hits,taps,ring,hold,breath}=profiles[level];
  el('description').textContent=descriptions[level]+' 나무판자 '+hits+'번 · 벨소리 '+ring+'초 안에 '+taps+'회 · 숨 참기 '+breath+'초 안에 '+hold+'초 유지 · 수풀 15초';
  for(const b of root.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',String(+b.dataset.level===settings.difficulty));
  const label=el('title .ng-level');
  if(label)label.textContent=levels[settings.difficulty];
 }
 reflectSettings();
 root.querySelectorAll('input[data-set]').forEach(input=>{
  const k=input.dataset.set,prop=input.type==='range'?'value':'checked';
  input[prop]=settings[k];
  function showValue(){
   if(input.type!=='range')return;
   input.nextElementSibling.value=Math.round(input.value*100);
   input.style.setProperty('--level',(input.value-input.min)/(input.max-input.min)*100+'%');
  }
  showValue();
  input.oninput=()=>{showValue();settings[k]=input.type==='range'?+input.value:input.checked;reflectSettings();action('settings');};
  if(input.type==='range'){
   // A vertical swipe can briefly move the slider before the browser
   // takes over scrolling the settings panel.
   let initial;
   input.onpointerdown=()=>{initial=input.value;};
   input.onpointercancel=()=>{if(initial!=null&&initial!==input.value){input.value=initial;input.oninput();}};
  }
 });
 root.onclick=e=>{
  const hit=e.target.closest('button');
  if(hit?.hasAttribute('data-level')){settings.difficulty=+hit.dataset.level;reflectSettings();action('settings');return;}
  if(hit?.hasAttribute('data-replies')){content.scrollTop=el('tip').offsetTop;return;}
  if(hit?.dataset.photo){detail=hit.dataset.photo;paint();return;}
  if(hit?.dataset.do){action(hit.dataset.do);return;}
  if(!hit&&mode==='intro'&&action('nextMessage')){
   click.style.translate=e.clientX+'px '+e.clientY+'px';
   click.animate([{opacity:1,scale:.26},{opacity:.7,scale:.77,offset:.53},{opacity:0,scale:1.39}],{duration:410,easing:'ease-out'});
  }
 };
 // A wheel over the backdrop should scroll the post too. On the glass, touch
 // scrolling stays native so it keeps momentum and scrollbar interaction.
 const browsing=()=>page==='rules'&&!detail&&!root.classList.contains('ng-paused')&&hand.classList.contains('ng-raised');
 root.addEventListener('wheel',e=>{
  if(!browsing()||e.ctrlKey||!e.deltaY)return;
  e.preventDefault();
  content.scrollTop+=e.deltaY*(e.deltaMode===1?20:e.deltaMode===2?content.clientHeight:1);
 },{passive:false});
 root.addEventListener('pointerdown',e=>{
  if(!browsing()||e.button!==0||e.target.closest('button')||!e.isPrimary)return;
  if(content.contains(e.target)&&(e.pointerType!=='mouse'||e.target===content))return;
  try{root.setPointerCapture(e.pointerId);}catch{}
  drag={id:e.pointerId,y:e.clientY,scroll:content.scrollTop};
 });
 root.addEventListener('pointermove',e=>{
  if(drag?.id===e.pointerId&&browsing())content.scrollTop=drag.scroll+drag.y-e.clientY;
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(event,e=>{
  if(drag?.id===e.pointerId)drag=null;
 });
 // Only the manual phone view can scroll back. A rotation during a scripted
 // exchange can fire a scroll event before the new screen size is applied.
 let followChat=true;
 content.addEventListener('scroll',()=>{
  if(mode==='phone'&&page==='chat'&&!detail)followChat=content.scrollHeight-content.clientHeight-content.scrollTop<24;
 });
 const chatLayout=new ResizeObserver(()=>{
  if(followChat&&page==='chat'&&!detail&&mode!=='lastCall')content.scrollTop=content.scrollHeight;
 });
 chatLayout.observe(content);
 function paintChat(){
  if(chatCount<0){
   content.replaceChildren();
   chatCount=0;
  }
  if(messages.length===chatCount)return;
  content.querySelector('.ng-typing')?.remove();
  const sent=messages.slice(chatCount).map(m=>m.html).join('');
  const typing=mode==='intro'&&messages.length===9;
  content.insertAdjacentHTML('beforeend',sent+(typing?'<p class="ng-typing"><i></i><i></i><i></i></p>':''));
  chatCount=messages.length;
 }
 function paint(){
  const small=mode==='walk',reading=mode==='read';
  let text='',bar='',app='친구',chat=false;
  if(detail&&!small){
   app='사진';text=`<figure><img src="./night-${detail}.webp?v=8" alt="${shots[detail]}"><figcaption>${shots[detail]}</figcaption></figure>`;
   bar=btn('back','돌아가기');
  }else if(page==='rules'&&!small){
   app='검색';
   text=post(messages.find(m=>m.kind==='comment'));
  }else if(page==='photos'&&!small){
   app='갤러리';
   text=Object.keys(shots).filter(k=>messages.some(m=>m.shot===k)).map(photo).join('');
   if(!text)text='<p>아직 사진이 없습니다.</p>';
  }else if(page==='bag'&&!small){
   app='가방';
  }else if(page==='hall'&&!small){
   app='마지막 사진';text=photo('hall');
  }else if(small)text=messages.filter(m=>!m.card).slice(-5).map(m=>m.html).join('');
  else chat=true;
  if(!bar&&mode==='phone')bar=btn('chat','대화')+btn('rules','수칙')+btn('photos','갤러리')+btn('bag','가방')+btn('close','닫기');
  else if(!bar&&reading&&page!=='chat')bar=btn('close','계속하기');
  const back=detail?'back':mode==='phone'&&page!=='chat'?'chat':mode==='phone'?'close':'';
  if(app==='검색')el('app').innerHTML=`<button data-do="${back||'close'}" aria-label="뒤로">‹</button>검색<span aria-hidden="true">${icon('bell')} ⋮</span>`;
  else el('app').innerHTML=(back?'<button data-do="'+back+'" aria-label="뒤로">‹</button>':'')+
    (app==='친구'?'<i aria-hidden="true"></i>':'')+'<strong>'+app+'</strong>';
  if(chat)paintChat();
  else{
   chatCount=-1;
   if(content.innerHTML!==text)content.innerHTML=text;
  }
  bagMount.hidden=small||page!=='bag';
  content.hidden=!bagMount.hidden;
  screen.dataset.page=detail?'detail':page;
  followChat=page==='chat'&&!detail;
  tabs.innerHTML=bar;tabs.hidden=!bar;
  tabs.querySelector('[data-do="'+page+'"]')?.setAttribute('aria-pressed','true');
  el('target').innerHTML=`${icon('pin')}<strong>${destination}</strong><span>Tab</span>`;
  if(!detail&&mode!=='lastCall'&&(page==='chat'||page==='rules'&&reading&&messages.some(m=>m.kind==='comment')))content.scrollTop=content.scrollHeight;
  else content.scrollTop=0;
 }
 function setMode(next,tab='chat'){
  if(next!=='walk')challenge(null);
  mode=next;page=tab;detail='';root.dataset.view=mode;
  if(mode!=='walk')hand.style.translate='none';
  if(mode!=='walk'&&!phoneCall.hidden)call('');
  if(mode==='lastCall'){
   // Keep the last message in frame independently of earlier image loads.
   content.innerHTML='<div class="ng-divider">새 메시지</div>';
   chatCount=messages.length;
  }
  viewport.dataset.night=mode;
  hand.inert=!activePhone.includes(mode);
  if(['title','caught','loading'].includes(mode)){
   el('heading').innerHTML=mode==='caught'?'<h2>잡혔다<span>.</span></h2>':title;
   el('title time').textContent=mode==='caught'?recentTime:clockAt(0);
   el('options').innerHTML=mode==='loading'?'<p>정문으로 가는 중…</p>':
    (mode==='caught'?btn('retry','직전 구간부터'):btn('start','게임 시작')+`<a data-do="ranking" href="${rankingUrl}">랭킹 보기</a>`)+
    btn('pause','환경 설정<span class="ng-level"></span>')+btn('exit','캠퍼스로 돌아가기');
   reflectSettings();
  }
  sheet.hidden=page!=='note';
  if(!sheet.hidden){
   if(!sheet.querySelector('canvas')){
    const paper=diaryPage().image;
    paper.setAttribute('role','img');paper.setAttribute('aria-label',diaryLines.join(' '));
    sheet.querySelector('button').before(paper);
   }
  }else if(activePhone.includes(mode)||mode==='lastCall'||mode==='texting')paint();
  if(mode==='read'&&page==='chat')content.querySelector('.ng-message:last-child>.ng-card')?.focus({preventScroll:true});
 }
 function collect(n,animate=true){
  const inv=el('inventory');
  if(!n){inv.replaceChildren();return;}
  if(!inv.firstChild)inv.append(document.createElement('span'));
  inv.firstChild.textContent='단서 '+n+' / '+items.length;
  while(inv.childElementCount>n+1)inv.lastChild.remove();
  while(inv.childElementCount<=n){
   const i=inv.childElementCount-1,src=thumbnail(i);
   if(!src){const label=document.createElement('span');label.textContent=items[i];inv.append(label);continue;}
   const img=new Image();
   img.title=img.alt=items[i];img.src=src;inv.append(img);
  }
  if(animate&&n){
   const last=inv.lastElementChild,r=last.getBoundingClientRect();
   last.animate([{transform:`translate(${innerWidth*.5-r.x}px,${innerHeight*.5-r.y}px) scale(1.4)`,opacity:.1},{transform:'none',opacity:1}],{duration:350,easing:'ease-out'});
  }
 }
 function goal(str,distance,k='pin'){
  if(k!==lastIcon){el('goal i').innerHTML=icon(k);lastIcon=k;}
  if(el('goal strong').textContent!==str){
   change(el('goal strong'),str);
   el('goal').animate([{opacity:.45,translate:'0 -3px'},{opacity:1,translate:'0 0'}],{duration:310});
  }
  change(el('goal b'),distance||'');
 }
 function send(str,kind='in',shot,time=recentTime,paintNow=true){
  const readTime=Math.max(1.34,.65+.087*str.length);
  if(mode==='walk')rig.notify(lastTime,readTime);
  if(paintNow&&kind==='out')rig.tap();
  let html=`<p class="ng-${kind}">${str}</p>`;
  if(shot)html=photo(shot);
  if(kind==='comment')html=`<button class="ng-card" data-do="rules"><small>에타 새 댓글 · 익명 17</small>${str}<span>everytime.kr <b>댓글 보기 ›</b></span></button>`;
  if(kind==='rules')html=`<button class="ng-card" data-do="rules"><small>에브리타임 · 자유게시판</small><strong>${headline}</strong><span>everytime.kr <b>게시글 열기 ›</b></span></button>`;
  html=`<div class="ng-message${kind==='out'?' ng-mine':''}"><time>${time}</time>${html}</div>`;
  messages.push({html,kind,shot,card:kind==='rules',text:str,time});
  if(paintNow)paint();
  return readTime;
 }
 function openingAt(n){
  if(n===0){messages=[];chatCount=-1;}
  const changed=messages.length<n;
  for(let i=messages.length;i<n;i++){
   if(i===opening.length)send('','rules',null,recentTime,false);
   else send(opening[i],outgoing.includes(i)?'out':'in',null,
    i<historyMinutes.length?'00:'+historyMinutes[i]:recentTime,false);
  }
  if(!n||changed)paint();
  if(changed&&outgoing.includes(n-1))rig.tap();
  return !outgoing.includes(n-1);
 }
 function crouch(active){
  el('crouch').setAttribute('aria-pressed',String(active));
 }
 function tilt(amount){
  const next=Math.max(0,Math.min(1,amount));
  if(next===angle)return;
  angle=next;
  rig.update(angle);
 }
 function releasePress(e){
  if(heldPointer===null||e&&heldPointer!==e.pointerId)return;
  heldPointer=null;press.classList.remove('ng-held');action('holdEnd');
 }
 press.onpointerdown=e=>{
  if(e.button!==0||heldPointer!==null)return;
  e.preventDefault();
  if(task.dataset.kind==='mute'){action('tap');return;}
  if(task.dataset.kind==='plank'){action('strike');return;}
  try{press.setPointerCapture(e.pointerId);}catch{}
  heldPointer=e.pointerId;
  press.classList.add('ng-held');action('holdStart');
 };
 press.onpointerup=press.onpointercancel=press.onlostpointercapture=releasePress;
 function challenge(kind,progress,remaining,count=0,required=7){
  if(!kind){
   if(!task.hidden){
    releasePress();task.hidden=true;volume.hidden=true;
    if(track.parentElement===volume)task.insertBefore(track,el('command'));
   }
   return;
  }
  const mute=kind==='mute',plank=kind==='plank';
  press.disabled=plank&&remaining>0;
  if(task.hidden||task.dataset.kind!==kind){
   task.dataset.kind=kind;task.hidden=false;
   volume.hidden=!mute;
   if(mute)volume.prepend(track);
   else task.insertBefore(track,el('command'));
   change(el('task strong'),plank?'':mute?'벨소리 줄이기':'숨 참기');
   track.setAttribute('aria-label',plank?'판자 파손 정도':mute?'남은 음량':'숨 참기 진행도');
   change(el('command kbd'),mute||plank?'Space':'E');
  }
  const instruction=plank?'부수기':mute?required+'회 연타':'길게 누르기';
  change(el('command span'),instruction);
  change(press,instruction);
  const v=Math.min(1,Math.max(0,progress)),percent=Math.round(v*100);
  gauge.style.transform=(mute?'scaleY(':'scaleX(')+v+')';
  if(mute)volume.classList.toggle('ng-silent',count>=required);
  track.setAttribute('aria-valuenow',percent);
  change(timer,plank||remaining==null?'':Math.max(0,remaining).toFixed(1)+'초');
  change(counter,plank?'':mute?count+' / '+required:percent+'%');
 }
 function move(time,lower,stride,dt){
  lastTime=time;
  if(connectedAt!==null){
   const seconds=Math.max(0,Math.floor(time-connectedAt));
   change(duration,String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'));
  }
  if(mode==='walk'&&phoneCall.hidden&&!root.classList.contains('ng-dropped')){
   rig.walk(time,lower,stride,dt);
   root.classList.toggle('ng-reading',rig.reading);
  }
 }
 function pause(yes){
  if(yes)releasePress();
  el('settings').hidden=!yes;root.classList.toggle('ng-paused',yes);
  const menu=mode==='title'||mode==='caught';
  el('settings h2').textContent=menu?'환경 설정':'일시 정지';
  el('settings [data-do=pause]').textContent=menu?'돌아가기':'계속하기';
  for(const child of root.children)if(child!==el('settings'))child.inert=yes||child===hand&&!activePhone.includes(mode);
  if(yes){
   el('settings').scrollTop=el('controls').scrollTop=0;
   el('settings [data-do=pause]').focus({preventScroll:true});
  }
  viewport.classList.toggle('ng-paused',yes);
 }
 function turn(a){
  const hidden=Math.abs(a)<1.15;
  el('turn').toggleAttribute('hidden',hidden);
  if(!hidden)style('angle',a.toFixed(2)+'rad');
 }
 function wave(a){
  el('wave').toggleAttribute('hidden',a==null);
  if(a!=null)style('pan',Math.round(26*Math.sin(a))+'vw');
 }
 function call(text,live=false){
  phoneCall.hidden=!text;
  root.classList.toggle('ng-calling',!!text);
  root.classList.toggle('ng-private',text==='발신번호 표시 제한');
  hand.classList.toggle('ng-ringing',!!text&&!live);
  connectedAt=text&&live?(connectedAt??lastTime):null;
  if(!text)return;
  phoneCall.classList.toggle('ng-live',live);
  change(duration,live?'00:00':'');
  change(el('call small'),live?'통화 중':'전화 수신');
  change(el('call strong'),text);
 }
 return {setMode,collect,goal,move,pause,openingAt,send,turn,wave,call,bagMount,challenge,crouch,tilt,
  thumbs(source){thumbnail=typeof source==='function'?source:i=>source[i];},
  cue(tag,text,tone){
   cue.hidden=!text;meter.hidden=true;
   if(!text)return;
   change(el('cue small'),tag);change(el('cue strong'),text);
   cue.dataset.tone=tone;
   cue.animate([{opacity:.2,translate:'0 4px'},{opacity:1,translate:'0 0'}],{duration:160});
  },
  progress(v){meter.hidden=false;meter.style.transform='scaleX('+v+')';},
  interrupt(){rig.keepRaised(lastTime);},
  get reading(){return rig.reading;},
  busCount:historyMinutes.length,
  isReply:i=>outgoing.includes(i),
  busPrompt(show,pending){
   nextMessage.toggleAttribute('hidden',!show);
   nextMessage.style.opacity=pending?'.48':'1';
  },
  target(s){if(destination!==s){destination=s;paint();}},
  back(){detail='';paint();},get zoom(){return !!detail;},
  buttons(str,run){
   const b=el('use'),toggle=el('run');b.toggleAttribute('hidden',!str);change(b,str);
   if(toggle.getAttribute('aria-pressed')!==String(run))toggle.setAttribute('aria-pressed',String(run));
   root.classList.toggle('ng-reach',!!str);
   root.classList.toggle('ng-running',run);
  },
  lesson(text,assisted){
   el('lesson').textContent=text;
   if(assisted)el('lesson').insertAdjacentHTML('beforeend','<small>이번 구간은 반응할 시간이 더 주어집니다.</small>');
  },
  sub(str){change(el('sub'),str);},notice(str){change(el('notice'),str);},
  stamina(v,tired=false){
   el('stamina').toggleAttribute('hidden',v>=.999);
   if(v<.999)el('stamina div').style.transform='scaleX('+v+')';
   root.classList.toggle('ng-spent',tired);
  },
  black(v){style('black',v);},
  askName:ranking.askName,
  record:ranking.record,
  showResults:ranking.showResults,
  graduation(white=0,ink=0){
   const cover=el('graduation');
   cover.hidden=!white;
   cover.style.opacity=white;cover.firstElementChild.style.opacity=ink;
  },
  showPhone(yes){
   if(yes&&mode==='intro'&&!hand.classList.contains('ng-raised')&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
    hand.animate([{translate:'0 78%',rotate:'6deg'},{translate:'0 0',rotate:'0deg'}],{duration:470,easing:'ease-out'});
   }
   hand.classList.toggle('ng-raised',yes);
   // Messages can arrive before the player puts the can down and the phone has layout.
   if(yes&&mode!=='lastCall'&&page==='chat')content.scrollTop=content.scrollHeight;
  },
  dropped(yes){root.classList.toggle('ng-dropped',yes);if(yes)call(null);},
  clear(){
   ranking.clear();
   angle=0;rig.reset();nextMessage.hidden=true;
   challenge(null);crouch(false);
   call(null);root.classList.remove('ng-dropped');
   hand.classList.remove('ng-raised');
   recentTime=clockAt(0);change(el('clock strong'),recentTime);
   style('black',0);lastTime=0;
  },
  clock(seconds){
   const next=clockAt(seconds);
   if(next!==recentTime){recentTime=next;change(el('clock strong'),next);}
  },
  hold(){
   navigator.vibrate?.(phoneCall.hidden?45:[215,100,305]);
  },
  danger(flag,alert=false,pressure=0){
   root.classList.toggle('ng-danger',flag);root.classList.toggle('ng-alert',alert);
   if(flag)el('shade').style.setProperty('--pulse',(.38+.62*pressure).toFixed(2));
  },
  save:()=>messages.slice(),restore(list){messages=list.slice();chatCount=-1;paint();},
  dispose(){chatLayout.disconnect();ranking.clear();rig.dispose();root.remove();delete viewport.dataset.night;viewport.classList.remove('ng-paused');}
 };
}
