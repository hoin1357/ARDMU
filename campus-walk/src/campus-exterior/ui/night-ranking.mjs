export const rankingUrl='../ranking/';
const endpoint='https://ardmu-night-ranks.hyunien.chatgpt.site/api/scores';
// Reuse the run ID on a transient failure so the server can discard duplicates.
async function submit(run){
 const body=JSON.stringify(run);
 for(let attempt=0;attempt<2;attempt++){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),10000);
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body,
    credentials:'omit',keepalive:true,signal:controller.signal});
   if(response.ok||response.status<500)return;
  }catch{
   // An unavailable leaderboard must not interrupt the farewell.
  }finally{clearTimeout(timer);}
  if(!attempt)await new Promise(resolve=>setTimeout(resolve,1200));
 }
}

export function createNightRanking(cover,options,action){
 const laurel=`<svg viewBox="0 0 50 72" aria-hidden="true">
  <path fill="none" stroke="currentColor" d="M48 69Q9 56 12 19"/>
  <path d="M12 22Q6 11 16 1Q17 13 12 22M12 33Q2 28 2 15Q12 21 12 33M14 32Q15 21 26 17Q24 28 14 32M18 46Q5 43 1 31Q14 34 18 46M18 44Q16 33 27 27Q27 38 18 44M28 57Q14 58 6 46Q22 47 28 57M27 55Q22 43 32 35Q34 48 27 55M41 66Q26 71 15 61Q28 59 41 66M40 64Q31 55 38 43Q45 52 40 64"/>
 </svg>`;
 cover.innerHTML=`<div class="ng-salute">
  <strong>${laurel}종강${laurel}</strong><p>한 학기 동안 수고하셨습니다.</p>
  <button type="button" class="ng-return">타이틀로 돌아가기</button>
 </div>`;
 const back=cover.querySelector('button');
 back.onclick=()=>action('finish');

 const form=document.createElement('form');
 form.className='ng-entry';
 form.hidden=true;
 form.noValidate=true;
 form.innerHTML=`<label for="ng-name">이름을 입력해 주세요</label>
  <div><input id="ng-name" placeholder="별명 (최대 12자)" aria-describedby="ng-disclosure ng-name-error" maxlength="12" autocomplete="off" enterkeyhint="go" required>
   <button type="submit">시작하기</button></div>
  <p id="ng-disclosure">클리어하면 이름과 기록이 공용 랭킹에 자동 등록됩니다.</p>
  <p id="ng-name-error" role="alert"></p>
  <button type="button">돌아가기</button>`;
 options.after(form);
 const input=form.querySelector('input'),error=form.querySelector('[role=alert]');
 let name='',composing=false;
 function askName(){
  options.hidden=true;form.hidden=false;
  input.focus();
 }
 function cancel(){
  form.hidden=true;options.hidden=false;
  options.querySelector('[data-do=start]').focus({preventScroll:true});
 }
 form.querySelector('[type=button]').onclick=cancel;
 form.onkeydown=e=>{
  e.stopPropagation();
  if(e.key==='Escape'&&!e.isComposing&&!composing){e.preventDefault();cancel();}
 };
 form.onkeyup=e=>e.stopPropagation();
 input.addEventListener('compositionstart',()=>{composing=true;});
 input.addEventListener('compositionend',()=>{composing=false;});
 input.oninput=()=>{error.textContent='';input.removeAttribute('aria-invalid');};
 form.onsubmit=e=>{
  e.preventDefault();
  if(composing||form.hidden)return;
  const value=input.value.normalize('NFC').trim();
  if(!/^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9 _-]{1,12}$/u.test(value)||!/[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9]/u.test(value)){
   error.textContent=value?'한글, 영문, 숫자, 공백, 밑줄, 하이픈으로 1~12자를 입력해 주세요.':'이름을 입력해 주세요.';
   input.setAttribute('aria-invalid','true');input.focus();return;
  }
  name=value;
  action('begin');
 };
 function runId(){
  if(typeof crypto?.randomUUID==='function')return crypto.randomUUID();
  const bytes=new Uint8Array(16);
  if(typeof crypto?.getRandomValues==='function')crypto.getRandomValues(bytes);
  else for(let i=0;i<16;i++)bytes[i]=Math.floor(Math.random()*256);
  bytes[6]=(bytes[6]&0x0f)|0x40;bytes[8]=(bytes[8]&0x3f)|0x80;
  const h=[...bytes].map(b=>b.toString(16).padStart(2,'0')).join('');
  return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
 }
 function record(seconds,attempts,difficulty){
  if(!name)return;
  void submit({id:runId(),name,seconds:Math.floor(seconds),attempts,difficulty});
  name='';
 }
 function clear(){
  cover.hidden=true;form.hidden=true;options.hidden=false;
  composing=false;input.value='';error.textContent='';input.removeAttribute('aria-invalid');
 }
 return {askName,record,showResults:()=>back.focus({preventScroll:true}),clear};
}
