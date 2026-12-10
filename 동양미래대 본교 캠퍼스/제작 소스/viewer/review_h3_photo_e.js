// Local corrections after originals 20/21 and owner frames V23-24/30/36/42.
// Plan metres (east, north, up). No source photos, maps or printed posters embedded.
const graphic=(b,mat,x,y,z,w,h)=>b.box(mat,x,y,z,w,.004,h);
const front=(b,m,y,xz)=>b.face(m,xz.map(([x,z])=>[x,y,z]));
export function hall3PhotoDirectory(b){
 const cx=52.75,y=13.618;
 // Extend the striped wall print down to the lower wall. V23 shows just left
 // of the photographed 5F–1F board; do not delete the prior, cropped right notice.
 b.box('#e4e1da',cx,y,.115,2.13,.010,2.76);
 const bands=[[.155,.045],[.224,.026],[.272,.072],[.377,.022],[.427,.044],[.532,.130],
 [.708,.027],[.755,.054],[.849,.024],[.907,.075],[1.074,.236],[1.36,.040],
 [1.431,.073],[1.543,.030],[1.666,.035],[1.734,.024],[1.87,.204],
 [2.135,.026],[2.294,.051],[2.394,.027],[2.452,.065],[2.559,.040],[2.650,.112],[2.802,.035]];
 for(const [i,[h,t]] of bands.entries())graphic(b,i%4===0?'#66666c':i%3===0?'#73767b':'#47494f',cx,y-.008,h,2.12,t);
 b.sign('INFORMATION',cx-.20,y-.014,2.046,1.37,.151,270,null,'#34353a');
 const px=cx-.310, py=y-.028, pw=.712, base=1.115;
 b.box('#a3a8a8',px,py,base,pw,.030,.740);
 graphic(b,'#efeeea',px,py-.018,base+.012,pw-.019,.712);
 graphic(b,'#314974',px,py-.023,base+.635,pw-.015,.094);
 b.sign('3호관',px-.247,py-.026,base+.653,.152,.059,270,null,'#eff0ed');
 graphic(b,'#85888a',px-pw/2+.071,py-.023,base+.028,.113,.602);
 for(let i=0;i<5;i++){
  const z=base+.534-i*.104;
  b.sign((5-i)+'F',px-pw/2+.072,py-.027,z,.083,.070,270,null,'#f3f3ee');
  graphic(b,'#c5c5c1',px,py-.025,z-.010,pw-.022,.004);
  for(let j=0;j<3;j++)graphic(b,'#919397',px-pw/2+.173+j*.128,py-.025,z+.023,.055+((i+j)%3)*.024,.006);
 }
 // Right-hand notice was in an earlier clip; not within the close-up, so retained.
 const rx=cx+.40;
 b.box('frame',rx,13.605,1.27,.62,.052,.54);graphic(b,'#e5e4d9',rx,13.575,1.30,.57,.48);
 graphic(b,'#788778',rx-.13,13.570,1.66,.23,.039);
 for(let i=0;i<4;i++)graphic(b,'#b7b9af',rx-.03,13.569,1.58-i*.051,.44-i*.028,.008);
 // These are signs (not an invented device). Both short rightward arrows
 // point along the existing frontage; no evacuation routing is substituted.
 for(const [i,z] of [[0,1.737],[1,1.48]]){
  const x=cx-1.235;graphic(b,'#ededdf',x,y-.01,z,.239,.195);graphic(b,i?'#2e6353':'#3c755b',x,y-.016,z+.007,.226,.180);
  b.sign('AED',x-.013,y-.022,z+.063,.142,.068,270,null,'#f1f0db');
  graphic(b,'#e9ead9',x+.056,y-.023,z+.032,.066,.011);
  front(b,'#e9ead9',y-.025,[[x+.078,z+.025],[x+.100,z+.039],[x+.078,z+.054]]);
 }
}
export function addH3BannerWeight(b,x,y,w,h){
 // Rounded refillable ballast and the thin diagonal tensioning arms are
 // visible from behind the entrance poster. Printed front and footprint stay.
 const base='#313436',rim='#444748',W=w+.071,D=.244,R=.104;
 b.box(base,x,y+.036,0,W-2*R,D,.064);
 for(const f of [-1,1])b.cylinder(base,x+f*(W/2-R),y+.036,0,R,R*.96,.066,20);
 b.box(rim,x,y+.039,.061,W-.210,.105,.016);
 const joint=[x,y+.066,h*.485];
 for(const sign of [-1,1])for(const [k,z] of [[1,h-.020],[.92,.111]]){
  b.beam('#383b3b',joint,[x+sign*w*.475*k,y+.022,z],.0068,7);
 }
 for(let i=0;i<3;i++)graphic(b,['#535b63','#687071','#796f79'][i],x+w*.10,y+.015,.265+i*.194,w*.52,.125);
}
function eastGlass(b){
 // Native glass, logo, metal instruments, frames and rubber jambs are kept.
 // Only the far third bay has a separate beveled profile here; D handles 1–2.
 const lo=89.30-.029,hi=92.01+.029,z=.826,Z=1.974,V=13.547,v=13.568,t=.044;
 const out=[[lo,V,z],[hi,V,z],[hi,V,Z],[lo,V,Z]],
 ins=[[lo+t,v,z+t],[hi-t,v,z+t],[hi-t,v,Z-t],[lo+t,v,Z-t]];
 const tones=['#b5b1a8','#95938b','#d1d0c5','#b0aea4'];
 for(let i=0;i<4;i++){const j=(i+1)%4;b.face(tones[i],[out[i],out[j],ins[j],ins[i]]);}
 for(const h of [z+t,Z-t-.009])b.box('#383e3d',(lo+hi)/2,13.566,h,hi-lo-t*2,.013,.009);
}
function cleanroom(b){
 const x=94.7;
 // The oblique white/blue boundary reaches the door meet at floor level
 // and intersects the left jamb around 2 m, not the lintel. Corner relief
 // on the fixed casing continues up the same line to the ceiling.
 front(b,'#e4e1d6',13.545,[[x-1.339,.018],[x-1.190,.018],[x-1.190,2.005],[x-1.339,2.252]]);
 front(b,'#2b5482',13.632,[[x-1.828,3.082],[x-1.325,2.23],[x-1.325,3.082]]);
 // The two stacked sheets, pale margin and narrow coloured center are on
 // the *fixed* right return, not another set of notices on the door leaf.
 b.box('#285181',x+1.47,13.63,.01,.296,.012,3.07);
 for(const [h,c] of [[.87,'#e1d9c6'],[1.21,'#e6c779']]){
  graphic(b,'#d4d6d3',x+1.46,13.619,h,.176,.263);
  graphic(b,'#dcded9',x+1.46,13.613,h+.012,.155,.241);
  graphic(b,c,x+1.46,13.608,h+.044,.111,.120);
  graphic(b,'#526482',x+1.46,13.604,h+.192,.117,.021);
 }
 for(let i=0;i<5;i++)graphic(b,'#b8c9df',x+1.463,13.619,1.535+i*.036,.147-i*.011,.008);
 // Small face-only details: no new opening, electronic function or access.
 graphic(b,'#c4c3b9',x-1.61,13.625,1.14,.097,.143);graphic(b,'#ebe9de',x-1.61,13.620,1.151,.080,.120);
 graphic(b,'#bcbcba',x-1.61,13.617,1.210,.053,.004);
 b.box('#66717a',x-.184,13.655,1.182,.081,.018,.172);
 b.box('#41474e',x-.180,13.642,1.191,.063,.012,.148);
}
function paperNotices(b){
 // The third, previously blank glass board is already hung at the original
 // return. Add the five asymmetrical pieces only to its face, no duplicate board.
 const X=46.721,Y=9.65, p=(mat,y,z,w,h,d=.004,x=X)=>b.box(mat,x,Y+y,z,d,w,h);
 const notices=[[-.32,1.48,.235,.233,'#d7e4eb'],[-.33,1.155,.198,.244,'#4b5478'],[-.06,1.493,.161,.209,'#e9ede0'],[.272,1.365,.405,.679,'#dddcd2'],[.275,1.097,.354,.166,'#e0ddd0']];
 for(const [i,[u,z,w,h,background]] of notices.entries()){
  p('#afafb0',u+.003,z-.004,w+.008,h+.008);
  p(background,u,z,w,h,.003,X+.005);
  p(i===3?'#324352':'#737d91',u,z+h*.77,w*.89,h*(i===3?.17:.09),.002,X+.008);
  if(i===3){p('#9b9486',u+.050,z+h*.32,w*.37,h*.34,.002,X+.008);}
  for(let k=0;k<3;k++)p(i===1?'#dbe2de':'#999c9c',u-.026,z+h*(.21-.055*k),w*(.67-.10*k),.006,.002,X+.009);
 }
}
export function hall3PhotoEFixed(b){eastGlass(b);cleanroom(b);paperNotices(b);}
