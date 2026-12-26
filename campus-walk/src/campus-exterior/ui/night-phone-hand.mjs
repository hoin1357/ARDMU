// The handset and thumb share a transform so the grip stays on the glass.
export function createPhoneHand(mount,screen){
 const hand=mount.parentElement,overlay=document.createElement('div');
 mount.classList.add('ng-handset');
 overlay.className='ng-grip ng-gesture';overlay.setAttribute('aria-hidden','true');
 const thumb=overlay.appendChild(document.createElement('div'));
 thumb.className='ng-mobile';
 screen.after(overlay);
 const vertical=matchMedia('(orientation:portrait)');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 // A short tap at the edge of the glass leaves the conversation readable.
 const frames=[0,2,4,6,8,9,40,42,44,46,49].map(i=>({
  backgroundPosition:(i%10)*100/9+'% '+Math.floor(i/10)*25+'%',easing:'step-end'
 }));
 function tap(){
  if(!reduced.matches)thumb.animate(frames,340);
 }
 let tilt=0,focus=0,readAt=0,until=0,runMix=0,resting=null;
 const glide=x=>x*x*(3-2*x);
 function update(amount){
  const lifting=amount<tilt;
  tilt=amount;
  const dx=tilt*13+Math.sin(tilt*Math.PI)*(lifting?1.4:4.5);
  hand.style.translate=tilt?dx+'vw '+tilt*99+'vh':'none';
  hand.style.visibility=tilt===1?'hidden':'';
  screen.style.filter=tilt?'brightness('+(1-.7*tilt)+')':'';
 }
 function notify(time,readTime=1.34){
  if(time>=until)readAt=time+.075;
  until=time+readTime+1.02;
 }
 function walk(time,lower,stride,dt){
  if(time>=until)focus=Math.max(0,focus-dt/.62);
  else if(time>=readAt)focus=Math.min(1,focus+dt/.54);
  const near=glide(focus),portrait=vertical.matches;
  runMix+=(glide(lower)-runMix)*(1-Math.exp(-dt*13));
  const still=focus===0&&runMix<.0001;
  if(still&&resting===portrait)return;
  resting=still?portrait:null;
  const wave=stride*.5-.65,s=Math.sin(wave),c=Math.cos(wave),step=Math.sin(2*wave+.26);
  const run=runMix*(1-near);
  const x=(portrait?10-9*near:33.8-20.6*near)+run*(-4.4+1.03*s-.32*c);
  const y=portrait?28-22*near+run*(.65*s+.2*step):29.4-26.9*near+run*(5.25+2.66*s+.44*step);
  const yaw=-5.8+4*near+run*(-13.5+1.8*c);
  const pitch=-2+2*near+run*(-5.9-1.26*c);
  const roll=-6.4+4.45*near+run*((portrait?-3:-11.2)+2.05*s-.77*c);
  const size=(portrait?.47+.43*near:.584+.332*near)+run*(.015+.009*c);
  hand.style.setProperty('--ng-walk',`translate(-42.47%,-39.89%) translate(${x}vw,${y}vh) perspective(1350px) rotateY(${yaw}deg) rotateX(${pitch}deg) rotateZ(${roll}deg) scale(${size})`);
 }
 function reset(){
  focus=readAt=until=runMix=0;
  resting=null;
  hand.style.removeProperty('--ng-walk');
  update(0);
 }
 return {update,notify,tap,walk,reset,get reading(){return focus>0;},keepRaised(time){focus=1;notify(time);},dispose(){overlay.remove();}};
}
