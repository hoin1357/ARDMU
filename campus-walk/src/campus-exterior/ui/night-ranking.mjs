const endpoint='https://ardmu-night-ranks.hyunien.chatgpt.site/api/scores';
const bonus=[0,2000,4000];
const points=({seconds,attempts,difficulty})=>Math.max(0,10000+bonus[difficulty]-seconds-300*(attempts-1));
function duration(seconds){
 const parts=[Math.floor(seconds/60)%60,seconds%60];
 if(seconds>=3600)parts.unshift(Math.floor(seconds/3600));
 return parts.map(n=>String(n).padStart(2,'0')).join(':');
}

export function createNightRanking(cover,levels,finish){
 cover.innerHTML=`<div class="ng-report" tabindex="-1">
  <div class="ng-salute"><strong>종강</strong><p>한 학기 동안 수고하셨습니다.</p></div>
  <div class="ng-report-body" hidden>
   <div class="ng-my-record">
    <dl class="ng-record">
     <div><dt>난이도</dt><dd class="ng-result-level"></dd></div>
     <div><dt>도전 횟수</dt><dd class="ng-result-attempts"></dd></div>
     <div><dt>걸린 시간</dt><dd class="ng-result-time"></dd></div>
     <div><dt>총점</dt><dd class="ng-result-score"></dd></div>
    </dl>
    <form class="ng-record-form" novalidate>
     <label for="ng-name">이름을 남겨주세요</label>
     <input id="ng-name" placeholder="별명 (최대 12자)" aria-describedby="ng-disclosure" maxlength="12" autocomplete="off" enterkeyhint="done" required>
     <button type="submit">기록 등록</button>
     <small id="ng-disclosure">등록한 이름과 기록은 누구나 볼 수 있습니다.</small>
    </form>
   </div>
   <p class="ng-record-status" role="status"></p>
   <div class="ng-board-title"><h2>전체 순위표</h2><span>상위 50위</span></div>
   <div class="ng-rank-list">
    <table class="ng-ranking" aria-label="총점 순위표">
     <thead><tr><th>순위</th><th>이름</th><th>난이도</th><th>도전 횟수</th><th>걸린 시간</th><th>총점</th></tr></thead>
     <tbody></tbody>
    </table>
   </div>
   <button hidden class="ng-reload" type="button">다시 불러오기</button>
   <details class="ng-formula">
    <summary>점수 계산 방법</summary>
    <p>기본 10,000점에 난이도 보너스를 더하고, 1초당 1점과 재도전 1회당 300점을 뺍니다. 최저 점수는 0점입니다.</p>
    <p>보너스는 플레이 중 가장 낮은 난이도가 기준입니다. 이야기 0점 · 표준 2,000점 · 악몽 4,000점</p>
    <p>동점이면 걸린 시간이 짧은 순, 도전 횟수가 적은 순, 먼저 등록한 순으로 정합니다.</p>
   </details>
   <button type="button" class="ng-return">타이틀로 돌아가기</button>
  </div>
 </div>`;
 const get=k=>cover.querySelector('.ng-'+k),body=get('report-body'),heading=get('salute');
 const form=get('record-form'),input=form.querySelector('input'),status=get('record-status');
 const table=get('ranking tbody'),list=get('rank-list'),back=get('return');
 const submit=form.querySelector('button'),retry=get('reload');
 let current=null,composing=false,request;
 function render({rows,total,entry}){
  table.replaceChildren();
  list.scrollTop=0;
  get('board-title span').textContent='상위 50위 · 전체 '+total.toLocaleString('ko-KR')+'건';
  if(entry){
   current=null;form.hidden=true;
   status.textContent=entry.name+'님의 기록을 등록했습니다. 전체 '+entry.rank.toLocaleString('ko-KR')+'위입니다.';
  }
  if(!rows.length){
   const cell=table.insertRow().insertCell();
   cell.colSpan=6;cell.textContent='아직 등록된 기록이 없습니다.';
   return;
  }
  let selected;
  rows.slice(0,50).forEach(r=>{
   const row=table.insertRow();
   const values=[r.rank,r.name,levels[r.difficulty],r.attempts+'회',duration(r.seconds),r.score.toLocaleString('ko-KR')];
   for(const value of values)row.insertCell().textContent=value;
   row.cells[1].appendChild(document.createElement('small')).textContent=values[2]+' · '+values[3];
   if(r.rank===entry?.rank){
    row.setAttribute('aria-current','true');selected=row;
   }
  });
  if(selected)list.scrollTop=selected.offsetTop-(list.clientHeight-selected.offsetHeight)/2;
  if(entry)back.focus({preventScroll:true});
 }
 async function scores(run){
  request?.abort();
  const controller=request=new AbortController();
  const timer=setTimeout(()=>controller.abort(),10000);
  retry.hidden=true;
  if(run){
   input.readOnly=true;submit.disabled=true;submit.textContent='등록 중…';
   status.textContent='';
  }else{
   table.replaceChildren();
   const cell=table.insertRow().insertCell();
   cell.colSpan=6;cell.textContent='기록을 불러오고 있습니다.';
  }
  try{
   const options={signal:controller.signal,cache:'no-store',credentials:'omit'};
   if(run)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(run)});
   const response=await fetch(endpoint,options);
   if(!response.ok)throw Error();
   const result=await response.json();
   if(controller!==request)return;
   if(!Array.isArray(result.rows)||!Number.isSafeInteger(result.total)||run&&!result.entry)throw Error();
   render(result);
  }catch{
   if(controller!==request)return;
   if(run){
    status.textContent='등록하지 못했습니다. 잠시 후 다시 시도해 주세요.';
    submit.textContent='다시 등록';
   }else{
    table.rows[0].cells[0].textContent='순위표를 불러오지 못했습니다.';
    retry.hidden=false;
   }
  }finally{
   clearTimeout(timer);
   if(controller===request){
    request=null;input.readOnly=false;submit.disabled=false;
   }
  }
 }
 retry.onclick=()=>{get('report').focus({preventScroll:true});scores();};
 function show(){
  body.hidden=false;get('formula').open=false;
  status.textContent='';cover.scrollTop=0;
  get('board-title span').textContent='상위 50위';
  scores();
  get('report').focus({preventScroll:true});
 }
 function record(seconds,attempts,difficulty){
  current={id:crypto.randomUUID(),seconds:Math.floor(seconds),attempts,difficulty};
  get('result-level').textContent=levels[difficulty];
  get('result-attempts').textContent=attempts+'회';
  get('result-time').textContent=duration(current.seconds);
  get('result-score').textContent=points(current).toLocaleString('ko-KR')+'점';
 }
 function showResults(){
  const top=heading.getBoundingClientRect().top;
  show();
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
   const dy=top-heading.getBoundingClientRect().top;
   heading.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:490,easing:'ease-in-out'});
   body.animate([{opacity:0},{opacity:0,offset:.6},{opacity:1}],{duration:780});
  }
 }
 function showTable(){
  cover.hidden=false;cover.style.opacity=get('report').style.opacity=1;
  cover.classList.add('ng-board-only');show();
 }
 function clear(){
  cover.hidden=true;body.hidden=true;cover.classList.remove('ng-board-only');
  request?.abort();request=null;input.readOnly=false;submit.disabled=false;submit.textContent='기록 등록';
  current=null;input.value='';form.hidden=false;composing=false;
 }
 function leave(){
  if(!cover.classList.contains('ng-board-only'))return finish();
  clear();cover.parentElement.querySelector('[data-do=ranking]')?.focus({preventScroll:true});
 }
 back.onclick=leave;
 input.addEventListener('compositionstart',()=>{composing=true;});
 input.addEventListener('compositionend',()=>{composing=false;});
 cover.onkeydown=e=>{
  e.stopPropagation();
  if(e.key==='Escape'&&!e.isComposing&&!composing&&cover.classList.contains('ng-board-only')){
   e.preventDefault();leave();
  }
 };
 form.onsubmit=e=>{
  e.preventDefault();
  if(!current||composing||form.hidden||submit.disabled)return;
  const name=input.value.normalize('NFC').trim();
  if(!/^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9 _-]{1,12}$/u.test(name)||!/[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9]/u.test(name)){
   status.textContent='한글, 영문, 숫자, 공백, 밑줄, 하이픈으로 1~12자를 입력해 주세요.';
   input.focus();return;
  }
  scores({...current,name});
 };
 return {record,showResults,showTable,clear};
}
