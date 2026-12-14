import {inscribe} from './night-exam-ink.mjs';

export const questions=[
 ['도서관과 1호관을 연결하는 통로를 이용한 층은?',['2층','3층','4층'],2],
 ['친구의 학생증을 발견한 장소는?',['잔디광장','운동장','도서관'],0],
 ['유리 엘리베이터를 타고 도망쳤던 건물은?',['3호관','4호관','6호관'],1],
 ['친구의 손목시계가 멈춰 있던 시각은?',['9시','10시','11시'],1]
];
const fifth=['이 게임은 재미있었나요?','이번에는 재밌었지?','아직도?','정답 알려줄게.'];
const options=['재밌었다.','그냥 그랬다.','재미없었다.'];
const last=['재밌었다.','정말 재밌었다.','살면서 해본 게임 중에 제일 재밌었다.'];
const ink=(name,line)=>`<svg aria-hidden="true" class="ne-${name}" viewBox="0 0 24 24"><path pathLength="1" d="${line}"/></svg>`;
const check=ink('check','M2 11Q6 13 9 20Q14 7 23 1');
// A coloured pencil leaves parallel tracks that do not quite meet.
function pencil(correct,i){
 const stroke=correct?[
  'M15 2C5 -1 -.5 6 1.9 15C5 25 21 25 22 13C23 4 10 -2 4 5',
  'M10 2C-2 3 -1 23 12 22C22 21 26 10 19 4C14 .5 6 2 3 8',
  'M17 3C4 -3 -4 14 6 20C18 28 27 13 20 5C16 1 9 .6 5 4'
 ][i%3]:i%2?'M22 1Q11 10 2 23':'M20 -1Q13 8 4 23';
 return `<svg aria-hidden="true" class="ne-grade" viewBox="0 0 24 24">${[0,.38,-.48,.79,-.84].map((x,n)=>
  `<path pathLength="1" transform="translate(${x} ${x*(i%2?-.73:.48)})" stroke-width="${[1.35,.77,.53,.25,.28][n]}" opacity="${[.86,.52,.58,.36,.47][n]}" d="${stroke}"/>`).join('')}</svg>`;
}

function question([title,choices],i){
 return `<div data-q="${i}" role="group" aria-labelledby="ne-title-${i}">
  <div class="ne-question" id="ne-title-${i}"><strong>${i+1}.</strong><span>${title}</span></div>
  <div class="ne-options">${choices.map((s,j)=>`<button data-answer="${j}" aria-pressed="false"><span>${'①②③'[j]}${check}</span>${s}</button>`).join('')}</div>
 </div>`;
}

// The paper and the grip share one coordinate system, including while scrolled.
// Drive both the nib and the ink from distance along the actual check path.
function writingHand(paper,sound){
 const hand=paper.querySelector('.ne-writer'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 const rest={x:1.11,y:.83,angle:7,z:1},away={x:1.32,y:1.95,angle:18,z:1};
 let pose=away,motion=null;
 function place(p,width){
  pose=p;
  const scale=Math.min(.795*width,.53*innerHeight)/320*(1+.032*p.z);
  hand.style.transform=`translate(${p.x*width}px,${p.y*width}px) rotate(${p.angle}deg) scale(${scale}) translate(-35px,-160px)`;
  hand.style.setProperty('--shadow',`${3+5*p.z}px ${6+10*p.z}px ${5+7*p.z}px #27190955`);
 }
 function swing(a,b,t,arc){
  const u=ease(t),h=4*u*(1-u);
  return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u-arc*h,
   angle:a.angle+(b.angle-a.angle)*u-4*h,z:a.z+(b.z-a.z)*u+.42*h};
 }
 function move(path=null,leaving=false){
  // A rapid second answer can redirect the hand in mid-flight.
  if(motion?.path)motion.path.style.removeProperty('stroke-dashoffset');
  if(reduce.matches){motion=null;if(path)sound('pen');return;}
  if(path)path.style.strokeDashoffset=1;
  motion={from:pose,t:0,path,length:path?.getTotalLength(),leaving};
 }
 function update(dt){
  if(!motion)return;
  motion.t+=dt;
  const {from,path,leaving,t}=motion;
  const box=paper.getBoundingClientRect(),w=box.width;
  if(!path){
   const u=t/(leaving?.46:.52);
   place(swing(from,leaving?away:rest,u,.032),w);
   if(u>=1){motion=null;hand.hidden=leaving;}
   return;
  }
  const r=path.ownerSVGElement.getBoundingClientRect();
  motion.travel??=.17+.12*Math.hypot(from.x-(r.left-box.left)/w,from.y-(r.top-box.top)/w);
  const contact=t-motion.travel,draw=ease(contact/.20);
  const point=path.getPointAtLength(draw*motion.length);
  const x=(r.left-box.left+point.x*r.width/24)/w,y=(r.top-box.top+point.y*r.height/24)/w;
  const tip={x,y,angle:16*(x-.54)-7*(y-.8)+2.2*draw,z:0};
  if(contact<0){place(swing(from,tip,t/motion.travel,.058),w);return;}
  if(!motion.touched){motion.touched=true;sound('pen');}
  path.style.strokeDashoffset=1-draw;
  if(contact<.24){place(tip,w);return;}
  const u=(contact-.24)/.41;
  place(swing(tip,rest,u,.089),w);
  if(u>=1){path.style.removeProperty('stroke-dashoffset');motion=null;}
 }
 // A resting hand must follow the paper when the phone changes orientation.
 const observer=new ResizeObserver(()=>{
  if(!motion&&!hand.hidden&&paper.clientWidth)place(rest,paper.getBoundingClientRect().width);
 });
 observer.observe(paper);
 return {start(){hand.hidden=false;pose=away;move();update(0);},
  mark:path=>move(path),putAway:()=>move(null,true),update,dispose(){observer.disconnect();}};
}

export function createExam(mount,{sound,finish}){
 const root=document.createElement('div');
 root.className='ng-exam';root.hidden=true;
 root.setAttribute('role','dialog');root.setAttribute('aria-label','동양미래대학교 기말고사');
 root.innerHTML=`<div class="ne-stage"><div class="ne-booklet">
  <div class="ne-paper">
   <div class="ng-grain"></div>
   <div class="ne-title">동양미래대학교 <b>기말고사</b></div>
   <div class="ne-meta">
    <b>교과목명</b><span>심야출결</span><b>시험 장소</b><span>8호관 대강당</span>
    <b>응시 인원</b><span>1명</span><b>시험 문항</b><span>총 4문항</span>
   </div>
   <div class="ne-rule">※ 문항별로 하나씩 고르세요. 모두 맞혀야 통과합니다.</div>
   <div class="ne-questions"></div>
   <div class="ne-note">※ 솔직하게 답변해 주시기 바랍니다.</div>
   <div class="ne-message" role="status"></div>
  </div>
  <div class="ne-writer" aria-hidden="true"></div>
 </div>
 <button data-submit>답안 제출</button></div>`;
 mount.insertBefore(root,mount.querySelector('.ng-pause'));
 const get=s=>root.querySelector(s),submit=get('[data-submit]');
 const message=get('.ne-message'),rows=get('.ne-questions');
 const pen=writingHand(get('.ne-booklet'),sound);
 let phase,age,attempt,answers,marks,graded,result,reply,drawInk;
 function enter(next){
  phase=root.dataset.phase=next;age=0;
 }
 function start(count=0){
  attempt=Math.min(count,3);
  answers=Array(5).fill(-1);
  message.replaceChildren();message.removeAttribute('aria-label');
  rows.innerHTML=questions.map(question).join('')+question(['',attempt===3?last:options],4);
  rows.lastElementChild.style.visibility='hidden';
  root.classList.toggle('ne-last',attempt===3);
  submit.disabled=true;submit.textContent='답안 제출';
  root.hidden=false;root.scrollTop=0;
  enter('answer');sound('paper');pen.start();
 }
 function write(button){
  const row=button.closest('[data-q]'),i=+row.dataset.q,j=+button.dataset.answer;
  if(answers[i]===j)return;
  row.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
  answers[i]=j;button.setAttribute('aria-pressed','true');
  submit.disabled=answers.slice(0,phase==='answer'?4:5).includes(-1);
  pen.mark(button.querySelector('.ne-check path'));
 }
 function grade(){
  pen.putAway();
  marks=questions.map((q,i)=>answers[i]===q[2]);
  marks.push(attempt===3||answers[4]===0);
  result={pass:marks.every(Boolean),answers,marks,extra:[fifth[attempt],attempt===3?last:options]};
  reply=result.pass?'나도 재밌었어.\n특히 너 도망갈 때.':marks[4]?'재시험':
   answers[4]===1?'다시 해보면 재밌을 수도 있잖아.':'그래?\n재밌을 때까지 하자.';
  graded=0;enter('grade');
  for(const b of rows.querySelectorAll('button'))b.disabled=true;
  root.scrollTop=0;sound('paper');
 }
 root.onclick=e=>{
  if(phase!=='answer'&&phase!=='fifth')return;
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  if(b!==submit){write(b);return;}
  if(phase==='fifth'){grade();return;}
  enter('reveal');submit.disabled=true;submit.textContent='최종 제출';
  rows.lastElementChild.style.visibility='';
  drawInk=inscribe(get('#ne-title-4 span'),fifth[attempt]);
  root.scrollTop=root.scrollHeight;sound('pen');
 };
 function hide(){root.hidden=true;phase='';drawInk=null;}
 function update(dt){
  age+=dt;
  pen.update(dt);
  if(phase==='reveal'){
   const duration=fifth[attempt].length*.16;
   drawInk(age/duration);
   if(age>duration+.26){drawInk=null;enter('fifth');}
  }else if(phase==='grade'){
   if(graded<5&&age>=[.55,1.15,1.75,2.35,3.65][graded]){
    const row=rows.children[graded],correct=marks[graded++];
    row.querySelector('strong').insertAdjacentHTML('beforeend',pencil(correct,graded-1));
    if(root.scrollHeight>root.clientHeight)row.scrollIntoView({block:'nearest'});
    sound(correct?'circle':'slash');
   }
   if(age>=4.55){
    enter('result');
   }
  }else if(phase==='result'){
   if(age<.46)return;
   if(!drawInk){
    drawInk=inscribe(message,reply);sound('pen');
    if(root.scrollHeight>root.clientHeight)root.scrollTop=root.scrollHeight;
   }
   const duration=Math.min(2.68,reply.length*.17);
   drawInk((age-.46)/duration);
   if(age>=Math.max(4,duration+2.12)){
    hide();finish({...result,heading:get('#ne-title-4 canvas'),lines:[...message.children]});
   }
  }
 }
 return {start,update,hide,dispose(){pen.dispose();root.remove();}};
}
