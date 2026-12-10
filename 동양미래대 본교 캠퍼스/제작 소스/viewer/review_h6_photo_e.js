// West H6 ground floor, three individual private film frames. The existing #51 view also
// shows the far end of this same D and the adjacent timber door. Metric plan coordinates;
// neither photo nor a source texture is embedded. Thin appliqués never change clear width.
const id='6h-1f',edge='#50575a',metal='#8a9493',print='#d4d2be';
export function h6WestRole(drawing,d){
 if(drawing.id!==id||d.orient!=='H')return '';
 const near=(x,y)=>Math.abs(d.x-x)<.012&&Math.abs(d.y-y)<.012;
 if(near(15.8,2.2)&&d.kind==='double')return 'outer';
 if(near(15.8,5.2)&&d.kind==='double')return 'inner';
 return near(5.5,12.5)&&d.kind==='swing'?'room':'';
}
export function h6WestFrame(role,d){
 return !role?d:{...d,frameFinish:role==='room'?'hall6Wood':edge,...(role==='room'?{leafFinish:'hall6Wood'}:{})};
}
export function isH6OldMural(drawing,f){return drawing.id===id&&f.kind==='display_wall'&&f.name==='The Way to the Future + 대형 D 그래픽 벽';}
export function h6WestTransom(b,role,d,top,height){
 const isRoom=role==='room',w=d.w,y=d.y,x=d.x,gTop=Math.min(height-.115,isRoom?2.565:2.965),lo=top+.059;
 b.box(isRoom?'#acb3a6':'#819093',x,y,lo,w-.026,.020,gTop-lo);
 const t=isRoom?'hall6Wood':edge;
 for(const along of [-1,1])b.box(t,x+along*(w/2-.017),y,lo,.034,.081,gTop-lo);
 b.box(t,x,y,gTop,w,.079,.043);
 b.box(isRoom?'hall6Wood':'wall',x,y,gTop+.043,w,.101,height-gTop-.043);
 // Only the inside double has the tall glazed overlight in V07 60; the far wood-room
 // transom is a shorter single daylight pane (#51). No second or blind high window added.
}
function strip(b,x,a,c,width,mat){
 const dy=c[0]-a[0],dz=c[1]-a[1],d=Math.hypot(dy,dz);if(!d)return;
 const vy=-dz/d*width/2,vz=dy/d*width/2;
 b.face(mat,[[x,a[0]-vy,a[1]-vz],[x,c[0]-vy,c[1]-vz],[x,c[0]+vy,c[1]+vz],[x,a[0]+vy,a[1]+vz]]);
}
export function h6Mural(b){
 // In the west-looking still its curved tip ends at the north corner of the WEST vestibule
 // side wall. The glass is perpendicular to that wall in the 60 s view. Do not stretch
 // the structural return or move the glass banks to the old parallel title-card position.
 const x=11.072,y0=5.235,y1=9.674,X=x+.009;
 b.box('#ddded6',x,(y0+y1)/2,.087,.012,y1-y0,3.21);
 b.box('#777b77',x+.006,(y0+y1)/2,.012,.018,y1-y0,.087);
 b.box('#aab0a7',x+.011,(y0+y1)/2,.103,.005,y1-y0,.004);
 const cy=8.665,cz=1.104,outer=.946;
 // 14 drawn contours are a fit to the clearly resolved top edges, not a measured spec.
 // Their muted left strokes and dark teal lower/upper segments read differently in the film.
 for(let i=0;i<14;i++){
   const r=outer-i*.0663,ry=.953*r,yl=cy-1.063+i*.0733;
   const pts=[[yl,cz+r],[cy,cz+r]];
   for(let s=1;s<=36;s++){const a=Math.PI*(.5-s/36);pts.push([cy+ry*Math.cos(a),cz+r*Math.sin(a)]);}
   pts.push([yl,cz-r]);
   for(let k=1;k<pts.length;k++)strip(b,X,pts[k-1],pts[k],.0110,'#477780');
   strip(b,X,[yl,cz-r],[yl,cz+r],.0086,'#bfc9c0');
 }
 b.sign?.('The Way',X,6.050,1.823,.42,.060,0,null,'#607771');
 b.sign?.('to the Future',X,6.161,1.739,.63,.060,0,null,'#607771');
 // Recessed spot housings above the seen face; no new lower ceiling or room shell.
 for(const yy of [6.01,7.87,9.00]){
   b.cylinder('#45494a',11.75,yy,3.306,.056,.056,.046,16);
   b.cylinder('#efe7cd',11.75,yy,3.303,.035,.035,.006,16);
 }
}
export function h6WestFixed(b,drawing){
 if(drawing.id!==id)return;
 h6Mural(b);
 const x=15.8,y=2.2,w=2.8;
 // Flush transition strip and two slim plated floor pivots. No extra step/collider.
 b.box('#535756',x,y,.003,w-.012,.221,.006);
 for(const hand of [-1,1]){
   const hx=x+hand*(w/2-.059);
   for(const side of [-1,1])b.box(side<0?'#adb0a9':'#b7bab3',hx,y+side*.061,.009,.232,.119,.005);
   for(const xx of [-.083,.083])for(const yy of [-.093,.093])
     b.cylinder('#787b78',hx+xx,y+yy,.013,.008,.008,.0018,8);
   b.cylinder('#8c908b',hx,y,.014,.026,.026,.002,12);
 }
 // Small wall labels frame the near (north), plain department door at the west corridor;
 // they are deliberately content-free, since the room number and fine print are illegible.
 const WX=4.769,WY=12.412;
 b.box('#8f9488',WX,WY,1.506,.161,.016,.152);
 b.box('#e0e1d5',WX,WY-.012,1.515,.151,.013,.136);
 for(const [off,z,ww] of [[-.011,1.60,.103],[.012,1.579,.072],[-.003,1.555,.090]])b.box('#92958a',WX+off,WY-.020,z,ww,.003,.005);
 b.box('#e2e0cd',WX-.008,WY-.008,1.354,.105,.013,.026);
 b.box('#d7d6c9',4.339,WY-.008,.277,.088,.015,.109);
 for(const yy of [.308,.352])b.box('#8a8c83',4.339,WY-.018,yy,.026,.005,.009);
}
// WidthAt is the current leaf's local builder, so every item follows the exact existing
// leaf pivot. In the original outside-facing vinyl, the lettering is mirrored from indoors.
const glyph={
 D:['110','101','101','101','110'],O:['010','101','101','101','010'],N:['1001','1101','1011','1001','1001'],
 G:['011','100','101','101','011'],Y:['101','101','010','010','010'],A:['010','101','111','101','101'],
 M:['10001','11011','10101','10001','10001'],I:['111','010','010','010','111'],R:['110','101','110','101','101'],
 E:['111','100','110','100','111'],U:['101','101','101','101','111'],V:['101','101','101','101','010'],
 S:['011','100','010','001','110'],T:['111','010','010','010','010'],' ':['00','00','00','00','00']
};
function vinyl(w,face,text,cx,z,pitch){
 const n=[...text].reduce((v,ch)=>v+glyph[ch][0].length+1,0)-1;
 let off=cx-n*pitch/2;
 for(const char of text){const g=glyph[char];
  for(let row=0;row<g.length;row++){const bits=g[row];let k=0;while(k<bits.length){if(bits[k]!=='1'){k++;continue;}const first=k++;while(bits[k]==='1')k++;
    w(off+(first+k)*pitch/2,face*.021,z+(4-row)*pitch,(k-first)*pitch,.002,pitch*1.01,print);}}
  off+=(g[0].length+1)*pitch;
 }
}
export function h6WestPull(w,role,pull,end,face){
 if(role==='room'){
   // Only the photographed corridor face gets the sign and narrow recessed vision panel.
   if(face===-1){
     const mark=-end*.207,faceY=-.025;
     w(mark,faceY,1.30,.082,.014,.490,'#8d785c');
     w(mark,faceY-.010,1.313,.059,.010,.463,'#b09c79');
     w(mark,faceY-.014,1.318,.043,.006,.440,'#ad9d82');
     const sx=-mark*.68;
     w(sx,-.026,1.174,.146,.011,.238,'#dbc7ad');
     w(sx,-.034,1.179,.135,.006,.225,'#9c4d4e');
     for(let k=0;k<28;k++){const q=2*Math.PI*k/28;w(sx+.045*Math.cos(q),-.039,1.284+.056*Math.sin(q),.009,.003,.009,'#d7d2b8');}
     w(sx,-.039,1.309,.021,.003,.023,'#d2cbb7');
     w(sx,-.039,1.253,.017,.003,.052,'#d2cbb7');
     for(let k=0;k<11;k++)w(sx+(k/10-.5)*.073,-.041,1.253+k*.0074,.011,.003,.007,'#c5a791');
     w(sx,-.039,1.209,.095,.003,.010,'#d3b9a6');
     w(end*(.5-.081),-.032,.061,.027,.021,.134,'#504a41');
   }
   w(pull,face*.035,.940,.053,.039,.062,metal);
   w(pull+end*.049,face*.069,.958,.121,.030,.024,'#a8aca5');
 }else{
   for(const z of [.812,1.399])w(pull,face*.050,z,.031,.065,.033,metal);
   w(pull,face*.082,.807,.036,.032,.628,'#737e7e');
   if(role==='outer'){
    // Both surfaces use identical *world* letter geometry: the north/inside view sees it
    // through the opposite mock-glass face in reverse, just as the film does.
    vinyl(w,face,'DONGYANG MIRAE',0,1.252,.0105);
    vinyl(w,face,'UNIVERSITY',0,1.184,.0088);
   }
 }
}
export function h6WestLowerEdge(w,role,leaf){
 if(role==='outer')w(0,0,.018,leaf-.022,.057,.077,edge);
}
