// Original pen paths for the hidden question and the replies. M lifts the pen.
// Each syllable has its own proportions and stroke order, in a 76 × 124 cell.
const ss='M19 57Q14 80 0 99M13 75L30 93M46 54Q40 76 26 103M41 72L66 97';
const bottomL='M9 64L52 56 48 74 15 78 13 96 68 86';
const lowerO='M33 59C8 60 4 104 33 94S63 47 26 62';
const topO='M23 18C6 16 -1 65 16 55S45 10 17 20';
const highO='M22 11C2 16 1 50 17 43S44 1 15 14';
const ae='M40 11L37 84M38 46L56 39M58 1L57 50 54 105';
const ja='M1 28L36 14Q28 45 0 83M20 47L39 72';
const glyphs={
 이:topO+'M54 0L53 38 49 88 48 105',
 게:'M2 24L28 16 18 59 9 85M25 48L41 42M42 9L38 81M59 0L56 97',
 임:highO+'M55 1L51 53M13 65L17 97M13 65L55 55 49 90 17 95',
 은:'M37 7C14 5 4 46 33 39S61 -3 30 10M-1 56L67 47M13 68L15 95 68 83',
 재:ja+ae,
 미:'M3 26L8 77M3 26L35 17 30 68 8 74M55 1L51 72 52 104',
 있:highO+'M52 0L49 51'+ss,
 었:highO+'M31 28L53 20M54 1L51 48'+ss,
 나:'M3 22L6 72 41 59M49 2L45 59 43 102M46 43L68 36',
 요:'M34 16C8 15 0 69 29 58S66 5 27 19M18 61L16 83M43 56L40 80M-3 88L70 74',
 '?':'M3 25C-1 4 49 -7 36 21C30 34 11 38 12 52L14 71M11 91L15 85 12 95',
 번:'M3 13L5 46 30 39M4 29L29 22M30 7L28 44M32 28L53 21M55 0L50 70M15 61L17 97 68 84',
 에:'M16 21C-2 21 -1 69 12 60S35 10 11 22M22 45L40 37M41 10L37 80M58 0L55 101',
 는:'M11 10L12 37 57 29M-2 55L67 44M12 66L16 96 68 86',
 밌:'M2 13L6 48M5 14L34 8 29 42 6 45M54 0L50 48'+ss,
 지:ja+'M55 0L48 67 48 104',
 아:topO+'M48 2L46 45 42 103M47 45L67 36',
 직:'M2 15L33 8Q27 28 0 53M17 29L35 45M53 0L51 50M10 66L55 56 46 103',
 도:'M54 12L9 23 11 58 59 50M33 55L32 79M-2 88L68 74',
 정:'M3 15L33 8Q27 29 0 52M18 29L34 45M33 28L53 20M54 0L51 53'+lowerO,
 답:'M32 9L3 15 7 47 37 37M48 0L44 50M47 25L69 19M11 57L15 95 54 86M14 75L53 68M56 50L53 90',
 알:highO+'M48 1L45 50M45 28L66 19'+bottomL,
 려:'M0 23L32 16 28 40 6 46 5 70 39 60M35 32L56 25M33 53L55 46M57 1L54 70 52 105',
 줄:'M8 11L50 3Q38 24 9 36M30 21L59 32M0 48L67 38M33 43L32 56'+bottomL,
 '.':'M5 92L12 85 10 95',
 어:topO+'M30 46L54 37M56 2Q51 43 49 104',
 특:'M55 5L12 13 13 42 58 33M13 27L49 20M-3 59L69 47M12 74L55 66 46 102',
 히:'M12 10L29 4M-3 31L40 20M23 34C2 33 1 86 18 76S46 27 16 36M57 0L54 53 52 103',
 너:'M5 20L5 75 38 62M25 43L53 35M55 0L52 66 50 104',
 망:'M3 13L5 47M4 14L33 7 29 40 6 45M47 0L44 50M46 23L68 16'+lowerO,
 갈:'M1 17L34 8Q28 31 12 51M48 0L44 50M45 25L68 18'+bottomL,
 때:'M17 24L0 29 2 69 15 64M33 16L18 22 18 64 34 57'+ae,
 시:'M26 9Q19 55 -1 83M18 39L40 73M56 0L52 51 52 102',
 험:'M12 4L25 1M-3 19L37 11M18 22C1 26 2 56 18 49S39 15 13 24M34 29L55 23M55 0L53 55M13 66L16 97M14 67L56 58 50 90 16 95',
 다:'M35 16L4 24 6 74 39 61M47 0L46 48 42 102M46 45L68 37',
 해:'M6 11L20 6M-2 30L30 21M17 37C0 37 1 83 15 74S35 26 12 39M38 10L35 82M36 45L55 39M56 0L54 104',
 보:'M9 14L10 61 54 51M11 37L54 28M56 4L54 54M33 57L31 81M-2 89L68 76',
 면:'M2 17L5 50M4 18L32 10 28 43 5 48M35 19L56 11M33 39L54 31M57 0L52 72M15 62L16 97 66 86',
 을:'M34 5C13 6 11 39 31 34S60 -3 27 7M-2 50L68 40'+bottomL,
 수:'M38 3Q30 26 3 48M29 21L61 39M-2 64L68 49M33 58L28 105',
 잖:'M1 13L32 7Q24 27 0 47M17 25L33 41M45 1L43 46M45 23L65 15M9 61L11 96 32 89M34 55L50 51M27 69L65 61M48 72C30 74 30 105 48 98S68 64 42 74',
 그:'M9 26L56 12 48 53 45 73M-1 85L70 71',
 래:'M1 25L27 15 24 41 5 46 4 72 32 62'+ae,
 까:'M-2 26L17 19 5 76M20 22L38 13Q34 44 22 79M48 0L44 100M46 42L67 36',
 하:'M9 10L26 4M-2 31L37 21M20 36C1 37 2 85 19 75S43 29 13 39M48 0L45 48 43 103M46 43L68 36',
 자:ja+'M49 1L45 68 45 104M47 42L67 34'
};

// Each stroke is sampled once. Progress is pen travel, including the pauses
// between syllables and lines. Finished strokes stay fixed as new ones appear.
export function inscribe(holder,text){
 holder.replaceChildren();
 if(holder.tagName==='SPAN')holder.setAttribute('role','img');
 holder.setAttribute('aria-label',text);
 const color=getComputedStyle(holder).color;
 const path=document.createElementNS('http://www.w3.org/2000/svg','path');
 const steps=[];
 let distance=0,seed=173;
 const noise=()=>((seed=seed*16807%2147483647)/2147483647)-.5;
 const advance=ch=>ch===' '?35:ch==='.'?26:ch==='?'?53:76;
 for(const line of text.split('\n')){
  const canvas=document.createElement('canvas');
  canvas.width=[...line].reduce((w,ch)=>w+advance(ch),20);
  canvas.height=124;
  canvas.style.width=canvas.width/124+'em';
  canvas.textContent=line;canvas.setAttribute('aria-hidden','true');holder.append(canvas);
  const c=canvas.getContext('2d');
  c.strokeStyle=color;c.lineCap='round';
  let x=12;
  for(const ch of line){
   if(ch===' '){x+=advance(ch);distance+=92;continue;}
   const y=10+noise()*8,slant=.055+noise()*.12,scale=1+noise()*.09;
   for(const stroke of glyphs[ch].split('M').slice(1)){
    path.setAttribute('d','M'+stroke);
    const len=path.getTotalLength(),n=Math.ceil(len/3);
    const pressure=1+noise()*.38;
    let a,b;
    for(let i=0;i<=n;i++){
     const t=i/n,p=path.getPointAtLength(t*len);
     const u=x+p.x+(48-p.y)*slant+noise()*1.7,v=y+p.y*scale+noise()*1.65;
     if(i){
      distance+=len/n;
      const taper=Math.min(1,.35+5*t,.1+3.9*(1-t));
      const width=(6.8+Math.abs(v-b)*.74+noise()*2.8)*pressure*taper;
      steps.push({c,a,b,u,v,width,distance});
     }
     a=u;b=v;
    }
    distance+=14;
   }
   x+=advance(ch);distance+=23;
  }
  distance+=410;
 }
 const total=distance-410;
 let i=0;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 return progress=>{
  const end=reduced&&progress>0?total:total*progress;
  while(i<steps.length&&steps[i].distance<=end){
   const {c,a,b,u,v,width}=steps[i++];
   // A thin split in the nib drags a second, broken hairline past the edge.
   c.globalAlpha=.94;c.lineWidth=width;
   c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.stroke();
   c.globalAlpha=.35+noise()*.56;c.lineWidth=1.45;
   c.beginPath();c.moveTo(a+5,b-3);c.lineTo(u+5,v-3);c.stroke();
  }
 };
}
