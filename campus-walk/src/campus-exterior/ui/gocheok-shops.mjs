import {BufferGeometry,CanvasTexture,Color,Float32BufferAttribute,Mesh,MeshLambertMaterial,SRGBColorSpace} from 'three';
import {buildings} from './context-wall-layout.mjs';
import nativeRoofs from './roof-native-v38.mjs';
import {shopTop} from './gocheok-roofs.mjs';

// 경인로47길. Kakao Roadview, Aug 2026 (survey numbers below), Skyview
// and Seoul R37. The source images are visual references only. The atlas
// contains opaque paint, shop displays and lettering, including the glass.
function streetAtlas(){
 const canvas=document.createElement('canvas'),scale=matchMedia('(pointer:coarse)').matches?1:1.25;
 canvas.width=2048*scale;canvas.height=1024*scale;
 const c=canvas.getContext('2d');
 c.scale(scale,scale);
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const tile=(x,y,w,h)=>[(x+3)/2048,1-(y+h-3)/1024,(x+w-3)/2048,1-(y+3)/1024];
 let seed=47;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const paper='#f4f0e5',iron='#29292a';
 const solid=tile(0,0,40,40);
 rect(0,0,48,48,'white');
 const brick=tile(48,0,384,192),stone=tile(432,0,384,192);
 rect(48,0,768,192,'#bbb9b3');
 for(let row=0;row<62;row++)for(let x=48-(row%2)*4;x<432;x+=8){
  const grey=Math.floor(198+random()*56);
  rect(x,row*3.1,7.65,2.7,'rgb('+grey+','+grey+','+grey+')');
 }
 for(let y=0;y<192;y+=16)for(let x=432;x<816;x+=16){
  rect(x,y,15.5,15.5,random()>.65?'#ededeb':'#faf9f7');
  rect(x,y,15.5,.6,'#fff');
 }
 // Upper bays. Narrow steel sections, coloured aluminium, partially
 // drawn blinds and dark timber frames.
 const panes=[];
 for(let i=0;i<6;i++){
  const w=204,x=818+w*i,trim=[iron,'#d2cdc3','#962d32','#77503d','#697c8c','#181e22'][i];
  panes.push(tile(x,0,w,192));rect(x,0,w,192,trim);
  for(let j=0;j<3;j++){
   const u=x+j*66+5;
   rect(u,5,62,182,'#151c20');
   const col=i===4?['#467387','#365a73','#436980']:['#304045','#25343b','#384549'];
   rect(u+2,10,58,173,col[(j+i)%3]);
   rect(u+2,10,58,12,'#080c1638');
   if(i===1||i===4||j===(i%3)){
    const stop=i===4?48:24+random()*88;
    for(let v=10;v<stop;v+=4)rect(u+2,v,58,3,i===4?'#253541':'#8a8880');
   }
   rect(u+2,139,58,44,'#11171b55');
   rect(u-2,5,1.5,181,'#fcfcfc55');
   if(i===2||i===4)rect(u,119,62,4,trim);
  }
 }
 // The eight reusable shop bays occupy one line of the same atlas.
 const shop=[];
 for(let i=0;i<8;i++){
  const x=256*i;
  shop.push(tile(x,196,256,160));c.save();c.translate(x,196);
  const trim=[iron,'#743829','#926e4d','#ded9ca','#ce6b89','#645346','#35302e','#2e3d42'][i];
  rect(0,0,256,160,i===4?'#deb7a9':trim);
  c.save();
  if(i===4){
   for(let j=0;j<1900;j++)rect(random()*254,random()*159,1,1,'#90504455');
   c.beginPath();
   for(let j=0;j<2;j++)c.roundRect(12+j*120,8,110,154,[31,31,0,0]);
   c.fillStyle='#cf7592';c.fill();c.beginPath();
   for(let j=0;j<2;j++)c.roundRect(19+j*120,15,96,148,[24,24,0,0]);
   c.clip();
  }
  const inside=c.createLinearGradient(0,3,0,160);
  inside.addColorStop(0,'#121719');inside.addColorStop(.56,['#5f4433','#352824','#594535','#525452','#423d39','#3a3e40','#171515','#554237'][i]);inside.addColorStop(1,'#191b1e');
  rect(2,1,252,158,inside);
  if(i===6){
   // Recessed hallway or stairs, only the visible mouth is modelled.
   rect(12,10,62,143,'#393433');rect(177,10,66,143,'#2d2b2a');
   for(let j=0;j<12;j++)rect(63-j*3,72+j*7,126+j*6,2,'#686564');
  }else{
   for(let j=0;j<3;j++){
    const u=15+j*83;
    rect(u,12,52,2,'#a39c86');
    rect(u+6,41,45,39,'#181c20');
    rect(u+9,44,39,31,i%2?'#605747':'#394448');
    if(i!==3&&i!==5){
     rect(u+25,3,1,27,iron);rect(u+19,29,14,6,'#b88652');
     rect(u-5,103,70,5,'#ab875d');rect(u+28,108,5,40,iron);
     for(const a of [-3,38]){
      rect(u+a,93,23,24,trim);rect(u+a,117,3,28,iron);rect(u+a+20,117,3,28,iron);
     }
    }
   }
   if(i===3){
    rect(8,91,174,62,'#d7d1c2');rect(8,91,174,5,'#646462');
    for(let j=0;j<3;j++){
     const u=12+55*j;
     rect(u,29,51,38,paper);rect(u+3,32,45,8,['#a14b34','#ce913c','#527486'][j]);
     for(let v=44;v<64;v+=4)rect(u+5,v,26+random()*16,1,'#53423b');
     rect(u,103,51,31,['#c68052','#c8ab68','#c8bc93'][j]);
    }
   }
   if(i===5){
    for(let y=54;y<=138;y+=21){
     for(let u=4;u<250;u+=9){
      const h=8+random()*9;
      rect(u,y-h,7,h,'hsl('+(random()*300|0)+',42%,'+(28+random()*42)+'%)');
      rect(u,y-h*.7,7,3,'#ebddbb7f');
     }
     rect(3,y,250,3,'#ded8cb');
    }
   }
   if(i===4)rect(2,99,252,37,'#ae7e71');
   else rect(2,14,252,3,trim);
   rect(4,18,249,134,'#25384039');
   const n=i===4?2:i%3===0?5:4;
   for(let j=0;j<=n;j++){
    const u=4+j*248/n;
    rect(u-2,0,4,158,trim);rect(u-2,0,1,158,'#e7e0cf78');
   }
   const door=i===4?68:4+248/n*(i%2?2:1);
   rect(door,1,3,156,trim);
   for(const u of [door-5,door+6])rect(u,68,2.4,35,'#c5beae');
   rect(door+11,35,21,14,'#d8d6cc');rect(door+13,37,17,3,'#9d3e35');
  }
  const posters=[[14],[16,193],[202],[206],[],[210],[19,190],[185]][i];
  for(const u of posters){
   const y=i===6?18:48+random()*23;
   rect(u,y,34,69,i===0||i===6?'#463330':paper);rect(u+1,y+1,32,11,i%2?'#a73021':'#b56d28');
   for(let j=0;j<3;j++){
    const v=y+15+17*j;
    c.beginPath();c.arc(u+9,v+6,6.2,0,Math.PI*2);c.fillStyle=['#a75b2f','#d9a14c','#9b4330'][j];c.fill();
    for(let k=0;k<11;k++)rect(u+5+random()*7,v+2+random()*7,1.6,1.8,k%2?'#e8c374':'#79623c');
    for(let k=1;k<12;k+=4)rect(u+18,v+k,9+random()*4,1.5,i===0||i===6?'#e5d5b9':'#684b3b');
   }
  }
  rect(0,0,256,7,'#1414177d');rect(0,150,256,7,trim);
  c.restore();c.restore();
 }
 let x=0,y=360;
 function lettering(text,bg,ink,aspect){
  const [a,b='']=text.split('|');
  c.font='bold 26px Arial,"Malgun Gothic",sans-serif';
  const w1=c.measureText(a).width,w2=c.measureText(b).width;
  const width=Math.ceil(Math.max(96,Math.min(320,Math.max(aspect*21,(w1+w2)*1.13)))/4)*4;
  if(x+width>(y+44>896?1920:2048)){x=0;y+=44;}
  // Keep the board colour on the face and use the atlas alpha as ink
  // coverage. A faint ink backing preserves RGB during interpolation.
  const region=[...tile(x,y,width,44),bg];
  c.globalAlpha=1/16;rect(x,y,width,44,ink);c.globalAlpha=1;
  c.save();c.translate(x+width/2,y+22);
  c.scale(Math.min(1.25*width/(38*aspect),(width-16)/(w1+w2)),aspect<2.3?.88:1.02);
  c.textBaseline='middle';
  const left=-(w1+w2)/2;
  c.fillStyle=ink;c.fillText(a,left,1);
  if(b){
   c.fillStyle=({'GS':'#5cc3e9',"MOM’S ":'#f6b52d','baskin ':'#ac295d','별난':'#db7b24','본죽':'#e8dfbe','MEGA ':'#ecb72b'})[a]||paper;
   c.fillText(b,left+w1,1);
  }
  c.restore();x+=width+4;
  return region;
 }
 // Reserve the bottom-right corner for the shrubs opposite the shops.
 const foliage=tile(1920,896,128,128);
 rect(1920,896,128,128,'#757575');
 for(let j=0;j<1900;j++){
  const v=Math.floor(80+random()*174);
  rect(1921+random()*122,897+random()*123,2+random()*4,1+random()*3,'rgb('+v+','+v+','+v+')');
 }
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=8;
 return {map,brick,stone,solid,panes,shop,lettering,foliage};
}

// Each run is measured left to right as seen from the street. Positive d
// projects towards the viewer. Keep the narrow passages between runs clear.
export function fitGocheokShops(ex){
 const A=streetAtlas(),positions=[],uv=[],colors=[],indices=[],tint=new Color();
 const white='#f5f2e9',ink='#232427',red='#ae2635',yellow='#ffbe30',silver='#aaa59d',wood='#553b2d';
 function face(p,q,r,s,tile=A.solid,col='#ffffff'){
  const i=positions.length/3,[l,b,u,t,board]=tile;
  positions.push(...p,...q,...r,...s);uv.push(l,b,u,b,u,t,l,t);
  tint.set(board??col);
  for(let k=0;k<4;k++)colors.push(tint.r,tint.g,tint.b,board?0:1);
  indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 function wall([x,z],[X,Z],base,top,body,skin=A.stone,offset=.035,depth=.06){
  const w=Math.hypot(X-x,Z-z),c=(X-x)/w,s=(Z-z)/w,H=top-base;
  const pt=(u,y,d)=>[x+c*u-s*(d+offset),base+y,z+s*u+c*(d+offset)];
  function plane(a,b,y,h,d,col,tile){
   face(pt(a,y,d),pt(b,y,d),pt(b,y+h,d),pt(a,y+h,d),tile,col);
  }
  // End returns and top/bottom edges close the projecting sign cabinets.
  function panel(a,b,y,h,d,col,tile,back=0,rim=col){
   const l=pt(a,y,d),r=pt(b,y,d),R=pt(b,y+h,d),L=pt(a,y+h,d);
   const p=pt(a,y,back),q=pt(b,y,back),Q=pt(b,y+h,back),P=pt(a,y+h,back);
   face(l,r,R,L,tile,col);face(p,l,L,P,A.solid,rim);face(r,q,Q,R,A.solid,rim);
   face(L,R,Q,P,A.solid,rim);face(p,q,r,l,A.solid,rim);
  }
  panel(0,w,-.74,H+.74,0,body,skin,-offset-depth);
  if(depth>.1){
   const d=-offset-depth;
   face(pt(w,-.74,d),pt(0,-.74,d),pt(0,H,d),pt(w,H,d),skin,body);
  }
  panel(0,w,H-.12,.14,.09,silver);
  function sign(a,b,y,h,text,bg=ink,fg=white,d=.24){
   panel(a*w+.025,b*w-.025,y,h,d,'#fff',A.lettering(text,bg,fg,(b-a)*w/h),.008,bg);
  }
  function windows(a,b,y,h,n,frame=0,margin=.07){
   const start=a*w,step=(b-a)*w/n;
   for(let j=0;j<n;j++){
    const l=start+j*step+margin,r=start+(j+1)*step-margin;
    plane(l,r,y,h,.022,white,A.panes[frame]);
   }
   panel(start,b*w,y-.075,.075,.098,frame===3?wood:frame===2?red:silver);
  }
  function awning(a,b,y,col,depth=.74){
   const l=a*w+.044,r=b*w-.044;
   face(pt(l,y,depth),pt(r,y,depth),pt(r,y+.24,.04),pt(l,y+.24,.04),A.solid,col);
   face(pt(r,y,depth),pt(l,y,depth),pt(l,y+.24,.04),pt(r,y+.24,.04),A.solid,ink);
   plane(l,r,y-.143,.15,depth,col);
   plane(l,r,y-.132,.014,depth+.006,white);
  }
  // Each value marks the right jamb as a fraction of this frontage.
  function stores(rows){
   let a=0;
   for(const [b,title,bg,fg=white,kind=0,canopy,h=2.36,band=.96] of rows){
    const l=w*a,r=w*b;
    plane(l+.013,r-.013,.025,h,.034,'#fff',A.shop[kind]);
    panel(l,l+.077,0,h,.11,bg);panel(r-.077,r,0,h,.11,bg);
    panel(l,r,-.27,.36,.135,'#706a62');
    // The door is inset behind the mullions of the wider bays.
    if(r-l>3.2&&kind!==4&&kind!==6){
     const panes=kind%3===0?5:4;
     for(let j=1;j<panes;j++){
      const u=l+(r-l)*j/panes;
      panel(u-.019,u+.019,.09,h-.09,.071,kind===3?'#c9c6b8':kind===2?'#8e704f':'#393432');
     }
    }
    if(title)sign(a,b,h,band,title,bg,fg,.28);
    if(canopy)awning(a,b,h-.21,canopy);
    a=b;
   }
  }
  function blade(u,y,label,bg,fg){
   const a=w*u,height=Math.min(3,label.length*.49+.18),d=.82;
   const tile=A.lettering(label,bg,fg,height/d);
   panel(a-.067,a+.067,y,height,d,bg);
   for(const k of [-1,1]){
    const v=a+k*.071,L=k>0?d:.055,R=k>0?.055:d;
    // Turn the long strip on end for a perpendicular projecting sign.
    face(pt(v,y+height,L),pt(v,y,L),pt(v,y,R),pt(v,y+height,R),tile);
   }
  }
  return {w,H,sign,plane,panel,windows,stores,awning,blade};
 }
 function front(id,i,y,body,skin){
  const p=buildings[id][4][0];
  return wall(p[(i+1)%p.length].map(x=>x/100),p[i].map(x=>x/100),y,shopTop(id),body,skin);
 }
 function native(i,y,top,body){
  const [l,r]=nativeRoofs[i].points;
  return wall([l[0],l[2]],[r[0],r[2]],y,top,body,A.stone,.31);
 }

 // West to east, 1212986301 / 6299 / 6297 / 6295 / 6293 / 6291.
 const west=front(25,2,-.54,'#9a7765',A.brick);
 west.stores([[.33,'장성한우국밥',white,wood,1],[.7,'호시타코야끼','#cf813c',ink,2,'#963d32'],[1,'간편밥 & 샐러드',ink,white,3]]);
 front(377,2,-.53,ink).stores([[1,'살얼음맥주',ink,white,0,ink]]);
 front(396,3,-.51,ink).stores([[1,'RECORD PIZZA',ink,'#f39276',1,ink]]);
 const bird=front(346,2,-.49,'#654d42',A.brick);
 bird.stores([[1,'맥시칸치킨',white,red,3]]);
 bird.windows(0,1,3.4,1.92,2,0);
 for(const i of [142,154])for(const k of [0,1,3])front(i,k,buildings[i][2]/1000,i===142?'#69372f':'#65615c',A.brick);
 const song=front(154,2,-.47,'#565557');
 song.stores([[.42,'SALARIA','#20564a',white,7,'#20564a'],[1,'프렌치쪽갈비',ink,'#ee7065',0,ink]]);
 song.windows(.03,.97,3.48,1.72,3,5);
 song.sign(0,1,5.32,.86,'테마 노래연습장','#2d5374','#ff8978');
 const pork=front(142,2,-.45,'#69372f',A.brick);
 pork.stores([[.41,'고척동 삼겹살',white,ink,0,red],[.7,'보드람치킨','#253e38',white,2],[1,'一品 마라탕',ink,white,1]]);
 pork.windows(.02,.414,3.57,1.64,2,1);pork.windows(.44,.98,3.57,1.64,2,5);
 pork.blade(.376,2.92,'노래방',ink,'#efac49');
 const cafe=native(0,-.28,6.18,'#343334');
 cafe.stores([[1,'A TWOSOME PLACE','#343334',white,0,null,2.53,1.03]]);
 cafe.windows(.015,.985,3.63,1.89,2,5);
 cafe.panel(0,cafe.w,cafe.H-.13,.15,.16,'#963047');
 const [,r,p]=nativeRoofs[0].points;
 const side=wall([r[0],r[2]],[p[0],p[2]],4.72,6.18,'#3c3b3a',A.stone,.11);
 side.sign(.02,.98,.18,.84,'A TWOSOME PLACE',ink);

 // 1212986287 / 6283. The field-side export has a lower canopy and
 // separate upper storey set back behind the pink tiled stair bay.
 const mom=native(1,-.16,9.36,'#d1b9ad');
 mom.stores([[.394,'MOM’S |TOUCH','#302b2e',white,1,'#4e252a'],[.562,'캥거루 노래연습장',ink,'#e77265',6],[1,'KYOCHON 1991','#695d58',white,2,'#474344']]);
 mom.windows(.015,.389,3.44,1.87,2,0);mom.windows(.566,.987,3.44,1.87,2,0);
 mom.sign(.005,.39,5.34,.79,'다트 & 펍','#665453','#eec67d');
 mom.sign(.56,1,5.34,.79,'소매정 양꼬치','#323033','#ecc96c');
 mom.windows(.06,.39,6.96,1.52,2,1,.7);mom.windows(.56,.96,6.96,1.52,2,1,.8);
 mom.windows(.44,.516,3.38,5.87,1,5);mom.blade(.985,3.82,'양꼬치',red,white);
 const lot=native(2,-.06,9.62,'#d5cec3');
 lot.stores([[.435,'LOTTERIA   롯데리아','#302f36',white,1],[.554,'PC','#1d1c25','#ee5262',6],[.765,'ISAAC TOAST',white,'#8c443e',7],[1,'MEGA |MGC COFFEE','#e1ddd4','#594b40',2,'#f2bf4f']]);
 lot.windows(.018,.43,3.57,1.84,4,5,.018);lot.windows(.56,.99,3.57,1.84,4,1,.018);
 lot.sign(.01,.432,5.48,.84,'달인 대보칼국수',white,ink);
 lot.sign(.558,.998,5.48,.84,'돈카츠   백소정   마제소바',white,ink);
 lot.windows(.015,.435,6.8,1.74,2,0);lot.windows(.56,.987,6.8,1.74,2,5);
 lot.panel(.434*lot.w,.554*lot.w,3.35,6.21,.24,'#ebebdd');
 lot.sign(.435,.552,3.4,1.1,'ZERO 100',ink,yellow,.34);
 lot.sign(.435,.552,4.53,.83,'백소정',white,ink,.34);
 lot.sign(.435,.552,5.45,1.22,'홀덤','#213638',yellow,.34);
 lot.blade(.985,4.5,'백소정',white,ink);

 // 1212986279 / 6277. Rounded glazed stair return by the tiled eaves.
 const chicken=front(184,9,.005,'#ad8774',A.brick);
 chicken.stores([[.58,'유가네 닭갈비',white,red,3,'#535152'],[1,'노랑통닭',ink,yellow,0,ink]]);
 chicken.sign(0,1,3.36,.72,'수제요리주점     단체석완비','#cf7298');
 chicken.windows(.01,.99,4.12,1.68,4,5,.035);
 chicken.awning(.005,.995,5.86,'#613c36',.91);
 chicken.sign(.01,.99,6.11,.88,'소주  맥주       수작요리주점','#342c28',white);
 for(let y=7.04;y<13.5;y+=2.64)chicken.windows(.02,.98,y,1.82,3,1);
 chicken.sign(.03,.49,8.92,.76,'동전 노래연습장',white,ink);
 chicken.sign(.49,.98,8.92,.76,'고시원','#de9633',ink);
 for(let i=4;i<9;i++){
  const glass=front(184,i,.005,'#426168');
  for(let j=0;j<5;j++)glass.plane(0,glass.w,3.38+2.25*j,2.19,.019,'#516f74');
 }
 const waffle=wall([-64.15,-.08],[-61.75,.56],-.03,3.66,'#9e5444',A.stone,.055,2.98);
 waffle.stores([[1,'초롱 와플',white,red,1,'#c38376']]);

 // 1212986277 / 6275 / 6273. The passage at the west end is recessed.
 const ice=front(155,3,-.04,'#ece8db');
 ice.stores([[.16,'',ink,white,6],[.38,'옛날 닭강정','#ffe046',ink,3,red],[.49,'참이맛 감자탕','#edb337',ink,6],[.795,'baskin |BR robbins','#d8aa9e',white,4,null,2.68,1.02],[1,'GGgo','#d2bfa9','#852f3d',1,red]]);
 ice.windows(.014,.38,3.48,2.04,3,5,.03);ice.windows(.49,.99,3.84,1.67,4,0,.02);
 ice.sign(.38,.49,3.36,.72,'Keep 24','#ffdf38',ink);
 ice.sign(.38,.49,4.14,.98,'세븐 노래연습장','#f2ac40',red);
 ice.sign(.01,.38,5.59,.82,'곱분이 곱창','#d9b069',wood);
 ice.sign(.49,.99,5.59,.82,'참이맛 감자탕 & 순대국','#f1c052','#3c2928');
 ice.windows(.025,.975,7.11,1.61,6,1,.64);
 ice.sign(.01,.99,9.08,1.04,'PPAK SSAM  SPINNING CLUB','#d4d4ca','#37455a');
 ice.blade(.95,7.03,'노래연습장','#e8b344',red);
 const dog=wall([-39.39,7.74],[-35.21,8.69],-.075,3.84,'#ede2cf',A.stone,.035,4.72);
 dog.stores([[.72,'DOG OUT',white,red,3,'#df6a30'],[1,'막쿤',yellow,ink,6]]);

 // 1212986271 / 6266 / 6262 towards the library. Preserve both alley
 // openings and the change in grade at the print shop.
 const pizza=front(252,3,-.04,'#373537');
 pizza.stores([[.215,'코인노래연습장','#d0c9bb',red,6],[.565,'iOTTOi',white,ink,2,'#624335'],[1,'no more pizza',ink,'#f18b53',0,'#ce6b3d']]);
 pizza.plane(0,pizza.w,3.34,3.54,.012,'#16849b');
 pizza.windows(.14,.57,3.5,1.79,1,0);pizza.windows(.59,.99,3.5,1.79,2,0);
 pizza.sign(.14,.57,5.31,.86,'청년다방','#148199');
 pizza.sign(.58,.99,5.31,.86,'명품 떡볶이',white,ink);
 pizza.windows(.14,.99,6.32,1.93,4,5);pizza.sign(.015,.995,8.38,.92,'3층  인데 괜찮아?','#2e2e31');
 pizza.panel(0,pizza.w,9.4,.2,.3,'#b74555');
 for(const y of [10.39,13.1])pizza.windows(.035,.97,y,1.52,4,0,.46);
 pizza.blade(.035,4.1,'청년다방',white,ink);

 const gs=wall([-18.76,12.35],[-11.86,13.59],.061,6.54,'#353133',A.stone,.035,.68);
 gs.stores([[.81,'GS|25','#2a2730',white,5,'#353234'],[1,'요거트립','#eee0de',red,6]]);
 gs.windows(.035,.82,3.84,1.67,2,1);
 gs.sign(.01,.995,5.62,.81,'플랜에이 헤어','#c1ad97',ink);
 gs.blade(.046,3.38,'GS|25','#203951',white);
 const blue=wall([-18.75,12.1],[-12.4,13.22],6.56,9.68,'#274b80');
 blue.windows(.19,.8,.8,1.31,1,1);
 const katsu=wall([-11.86,13.59],[-3.25,15.13],.13,6.54,'#986845',A.stone,.035,.68);
 katsu.stores([[.79,'돈카츠     솜솜카츠',wood,white,2,null,2.5,.65],[1,'금별맥주','#d6c9b0',wood,6,null,2.5,.65]]);
 katsu.windows(.01,.99,3.3,2.07,3,3);
 katsu.sign(.01,.997,5.46,.88,'금별맥주','#ebdfcc',wood);
 const entry=front(111,0,.25,'#e1e0db');
 entry.stores([[1,'',ink,white,6]]);
 entry.sign(.04,.96,2.42,1.96,'춘리마라탕',red);
 entry.windows(.39,.61,4.85,1.09,1,5);
 front(111,5,.25,'#e0dfdc');
 const print=front(111,4,.31,'#f4eee4');
 print.stores([[.228,'본죽|&비빔밥','#204737',white,0],[.526,'PRINT CAFE   24','#164779',white,3],[.764,'별난|만두','#eee4d9','#4a3625',3,'#e9c754'],[1,'또봉이통닭','#ffda56',ink,1,'#e9c754']]);
 print.windows(.015,.985,3.52,1.64,3,2,.2);
 print.sign(.04,.96,5.36,.96,'춘 리 마 라 탕','#a72239');
 print.windows(.015,.985,6.51,1.46,3,5,.12);
 print.awning(.018,.982,8.02,'#237c83');
 print.sign(.03,.97,8.37,.72,'스킨앤바디',white,ink,.13);

 // South frontage, from the junction back towards the west gate.
 // 1212986262 / 6266, then 1213082933 / 2928 along the branch.
 const corner=front(338,0,-.26,'#704e40',A.brick);
 corner.stores([[.405,'','#714a6d',white,3,'#885679'],[1,'스타노래연습장','#4a3232',white,6]]);
 corner.plane(.41*corner.w,.71*corner.w,.13,2.22,.055,'#aaa7a2');
 for(let j=0;j<14;j++)corner.plane(.41*corner.w,.71*corner.w,.16+j*.154,.018,.062,'#595859');
 for(const y of [4.2,7.13,10.01]){
  corner.windows(.066,.62,y,1.42,1,1);corner.windows(.744,.967,y,1.38,1,0);
 }
 corner.sign(.06,.62,5.8,.85,'아꾸미','#4d362f');
 corner.awning(.06,.62,5.7,'#af7a76');
 corner.panel(.028*corner.w,.653*corner.w,9.81,.14,.13,'#d7ad55');
 const hair=front(219,0,-.69,'#acb1b2');
 hair.stores([[.77,'육회바른연어','#e6dbc8',wood,3,'#d6c3a6'],[1,'에뚜왈','#24232a',white,6]]);
 hair.windows(.02,.747,3.52,1.77,3,1);
 hair.sign(.01,.77,5.52,.97,'박 공 헤 어','#e0dcd6',ink);
 for(const y of [7.24,10.01,12.82])hair.windows(.017,.79,y,1.38,5,4,.03);
 hair.windows(.83,.973,3.52,11.34,1,4);
 const music=front(221,0,-1.51,'#9a8072',A.brick);
 music.stores([[1,'동대문 엽기떡볶이','#b81c2a',white,3]]);
 music.sign(.015,.985,3.42,1.46,'실용음악학원',white,red);
 music.sign(.015,.985,4.92,1.26,'SMMA ACADEMY',ink,white);
 for(const y of [7.23,10.84])music.windows(.012,.988,y,1.72,2,0,.65);
 const pc=front(148,0,-1.35,'#525659');
 pc.stores([[.3,'7-ELEVEN','#205746',white,5],[.49,'',white,ink,6],[.75,'김밥왕국',yellow,ink,3],[1,'',white,ink,0]]);
 pc.sign(.01,.22,3.44,1.42,'PC',yellow,red);
 pc.windows(.24,.99,3.52,1.72,5,5,.02);
 pc.sign(.232,.99,5.38,.71,'포차천국',ink,yellow);
 pc.sign(.01,.99,6.26,1.04,'노 래 연 습 장','#393536','#eccf99');
 for(const y of [7.55,9.62,11.69,13.76])pc.windows(.01,.99,y,2,6,4,.02);
 pc.blade(.025,4.16,'PC',yellow,red);
 const rice=front(193,0,-1.81,'#7e4739',A.brick);
 rice.stores([[.245,'황실 마사지','#98402c',white,6],[.487,'COMPOSE COFFEE',ink,yellow,0],[.732,'전주식당','#25223f','#ffe3a9',2,'#486358'],[1,'지니네 밀크빙수',white,'#396088',3]]);
 rice.windows(.02,.98,3.45,1.38,4,5,.14);
 rice.sign(.016,.985,4.97,.68,'마 라 공 방',ink);
 for(let i=0;i<4;i++)rice.sign(.02+i*.24,.26+i*.24,5.89,1.04,['아로마','마사지','아로마','마사지'][i],'#d8b7a2','#764747');
 rice.windows(.012,.988,8.2,1.44,4,0,.59);
 const grill=front(357,0,-2.14,'#5c4438',A.brick);
 grill.stores([[.29,'',wood,'#f7bf6c',6],[1,'칼국수','#2c2b2a',white,1,ink]]);
 for(let i=0;i<2;i++)grill.windows(.2,.99,3.58+3.08*i,1.91,3,3,.03);
 grill.sign(.19,.99,5.56,.87,'전 가 복','#922f2d');
 const narrow=front(472,1,-1.81,'#ceaf8b');
 narrow.stores([[1,'',white,ink,2]]);
 narrow.windows(.032,.97,3.56,1.41,1,0);

 // Mirim's long east face carries broad printed bands. Its short north
 // face has a solid tiled return and just the narrow stairwell slots.
 const mirim=front(153,3,-1.37,'#ded9cc');
 mirim.stores([[.179,'곱창',ink,white,0],[.55,'돼지껍데기 · 석쇠구이','#da7182',white,3,'#df8291'],[.776,'빽다방','#ffdb3d','#202d52',2,yellow],[1,'진영부동산',ink,yellow,3]]);
 mirim.panel(0,mirim.w*.435,-.56,.53,.44,'#a7a29a');
 mirim.windows(.13,.974,3.44,1.75,4,5,.12);
 mirim.sign(.13,.98,5.26,.84,'홍 콩 반 점  0410',ink,'#f15b60');
 for(let j=0;j<4;j++){
  const l=.138+j*.208;
  mirim.sign(l,l+.198,6.22,1.18,['오픈','50 안경','고척점','4F'][j],'#e2659b');
  mirim.sign(l,l+.198,7.47,1.45,['24시','HOLIC','보드게임','카페'][j],'#ede8db','#bf3867');
  for(let k=0;k<3;k++)mirim.windows(l,l+.2,9+k*2.51,2.28,1,4,.02);
  mirim.sign(l,l+.198,11.08,.91,j%2?'당구장':'24시','#db6080');
 }
 mirim.windows(.027,.107,5.58,10.23,1,4);
 mirim.sign(.25,.78,16.81,1.07,'미림빌딩','#384049');
 mirim.blade(.98,4.26,'홍콩반점',red,white);
 const end=front(153,1,-.91,'#ded9cc');
 end.stores([[1,'',ink,yellow,3]]);
 end.panel(0,end.w,2.36,.96,.22,ink);
 end.sign(.02,.98,5.12,1.67,'당구장','#294c77',white);
 end.windows(.2,.84,4.4,11.7,1,4);
 front(153,2,-.91,'#ded9cc');
 const stair=front(153,0,-.73,'#d1caca');
 stair.stores([[.44,'반코인노래','#b98949',white,6],[1,'진영부동산',ink,yellow,3]]);
 stair.plane(stair.w*.29,stair.w*.36,3.4,14.4,.016,'#315594');
 for(let k=0;k<4;k++)stair.windows(.81,.893,4.6+k*3.36,1.35,1,0);

 // 1212986283 / 6285 / 6287 / 6289 / 6291.
 const flour=front(381,0,-.62,'#716459',A.brick);
 flour.stores([[.21,'빨봉분식',white,ink,6],[.57,'OG9','#403636',white,0,ink],[1,'와플대학','#efaf28',white,2,'#254c91']]);
 flour.windows(.025,.975,3.44,1.81,3,0,.04);
 flour.sign(0,1,5.38,.76,'빨 봉 분 식','#413d39',white);
 const noodle=front(410,0,-.61,'#876e58',A.brick);
 noodle.stores([[.49,'역전할머니맥주','#523e38',white,7,'#80362a'],[.883,'역전우동','#db531f',white,2,'#ee9729'],[1,'',ink,white,6]]);
 noodle.windows(.018,.98,3.53,1.96,3,5);
 noodle.sign(.5,.99,5.56,.81,'진진포차','#21513f',white);
 noodle.windows(.06,.94,6.71,1.58,2,1,.65);
 const tera=front(118,10,-.65,'#d4cdc1');
 tera.stores([[.134,'미래하우스','#efe04a',ink,6],[.374,'TERA COFFEE',ink,yellow,0,'#f79821'],[.504,'한솥',white,'#da6c29',3],[.657,'동화치킨',red,white,1,red],[.808,'BURGERRY',white,red,7,red],[1,'만조 돼지국밥',wood,'#efd16f',2,'#95694b']]);
 tera.windows(.02,.979,3.5,1.75,5,1,.06);
 for(let i=0;i<6;i++)tera.sign(.145+i*.14,.285+i*.14,3.53,1.46,['CARTOON','GAME','CARTOON','GAME','CARTOON','GAME'][i],['#92cad9','#e2a5b7','#e1bd60'][i%3],ink);
 tera.sign(.015,.138,3.51,1.49,'대 학',white,'#1f3656');
 tera.sign(.014,.361,5.31,.79,'엔칙스치킨',white,red);
 tera.sign(.361,.98,5.31,.79,'벌툰     만화카페','#f5bf42',ink);
 tera.windows(.013,.987,6.34,1.72,6,1,.03);
 tera.windows(.012,.99,9.03,1.39,6,1,.99);
 tera.sign(.023,.51,10.77,.76,'PC   CAFE','#514d4e',white);
 tera.blade(.95,4.48,'PC  CAFE',ink,'#ed5141');

 // 1212986299 / 6295. The apartment garden follows the western slope.
 // Use the same batch for the pickets, trunks and low-poly tree crowns.
 const at=(x,h,d)=>[x,h,.2*x+21.7+d];
 const grades=[[-180,-.78],[-174,-1.17],[-168,-1.47],[-156,-1.63],[-150,-1.6],[-144,-1.34],[-138,-.99]];
 for(let j=1;j<grades.length;j++){
  const [x,y]=grades[j-1],[X,Y]=grades[j],n=Math.round((X-x)*4.4);
  const pt=(t,h,d=2.2)=>at(x+(X-x)*t,y+(Y-y)*t+h,d);
  face(pt(1,-.35),pt(0,-.35),pt(0,.26),pt(1,.26),A.stone,'#81796e');
  face(pt(1,.26),pt(0,.26),pt(0,-.25,10),pt(1,-.25,10),A.foliage,'#727c43');
  for(const h of [.4,1.26])face(pt(1,h),pt(0,h),pt(0,h+.048),pt(1,h+.048),A.solid,'#91aea8');
  for(let k=0;k<n;k++){
   const a=k/n,b=(k+.23)/n;
   face(pt(b,.22,2.18),pt(a,.22,2.18),pt(a,1.44,2.18),pt(b,1.44,2.18),A.solid,'#b3cec9');
  }
 }
 function plant(x,d,y,h,r,col){
  const ring=(i,t,w)=>{
   const a=i*Math.PI/3+x+.3*t,span=r*w*(1+.13*Math.sin(a*5+x));
   return at(x+Math.sin(a)*span,y+h*(t+.084*w*Math.cos(a*3)),d+Math.cos(a)*span);
  };
  for(let i=0;i<6;i++){
   for(const [t,w,T,W] of [[0,.44,.41,1],[.41,1,.81,.68],[.81,.68,1,.01]]){
    face(ring(i,t,w),ring(i+1,t,w),ring(i+1,T,W),ring(i,T,W),A.foliage,col);
   }
  }
 }
 for(const [x,d,h,r] of [[-177,6,7,2.9],[-171,4,9,2.7],[-168,8,7,3.3],[-163,5,8,2.6],[-158,7,10,3.7],[-152,5,6,2.9],[-147,7,8,3.3],[-142,4,7,2.5]]){
  for(const s of [-1,1])face(at(x+s*.18,-2.5,d),at(x-s*.18,-2.5,d),at(x-s*.12,2.6,d),at(x+s*.12,2.6,d),A.solid,wood);
  plant(x,d,.1,h,r,'#72935b');
  plant(x+r*.48,d-1.1,-.02,h*.71,r*.66,'#9eba64');
  plant(x-r*.54,d-1.2,.54,h*.66,r*.72,'#70944c');
 }
 for(const [x,y] of grades.slice(1))plant(x-1.8,1.32,y-.12,.85,.94,'#9ab455');

 const geometry=new BufferGeometry();
 geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
 geometry.setAttribute('color',new Float32BufferAttribute(colors,4));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 // Tighten the ink edges at walking distance while retaining filtered
 // lettering in the aerial view. Cabinet fronts and blade signs share it.
 const material=new MeshLambertMaterial({map:A.map,vertexColors:true});
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   float ink=clamp((diffuseColor.a*16.-1.)/15.,0.,1.);
   vec2 footprint=fwidth(vMapUv)*vec2(textureSize(map,0));
   float edge=clamp(.72*fwidth(ink),.12,.5);
   float coverage=mix(smoothstep(.46-edge,.46+edge,ink),ink,smoothstep(1.5,5.,max(footprint.x,footprint.y)));
   if(vColor.a<.5) diffuseColor=vec4(mix(vColor.rgb,diffuseColor.rgb,coverage),1.);
   else diffuseColor.rgb*=vColor.rgb;
  `);
 };
 const mesh=new Mesh(geometry,material);
 mesh.name='경인로47길 · 상가 입면';mesh.userData.dmuLettering=true;
 mesh.receiveShadow=true;ex.add(mesh);
}
