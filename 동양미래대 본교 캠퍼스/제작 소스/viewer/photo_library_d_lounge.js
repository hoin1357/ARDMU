// Library 1F D-Lounge photo pass. Only independent exhibit finishes and props.
// Coordinates are plan-local metres [east, north, height], not a metric survey.
import {createPlanShapes} from './plan_geometry_shapes.js';
import {createPlanSigns} from './plan_geometry_signs.js';
import letterShapes from './plan_geometry_sign_glyphs.js';

export const dlCase={x:26.67,y:27.96,w:2.86,d:.66,deck:.645};
export const dlShelf={x:30.30,y:26.56,len:2.36,bottom:.744,mid:1.238,top:1.653};
const flag={u:24.40,v:25.96,w:.95,d:.65,h:2.18};
const standee={u:25.05,v:26.91,w:1.24,d:.18,h:1.52};
const tau=Math.PI*2;
const neutral='#e4e0d5',stainless='#a3a3a0',charcoal='#262827',gold='#c3a456',ink='#151e30';
const rayBlue='#234785';

export function addLibraryDLoungePhotoCollision(drawing,b){
 if(drawing.id!=='lib-1f')return;
 // Two photographed freestanding props only, tucked along the west side of
 // the bay. No plaza, corridor, floor, door or exhibit collision is replaced.
 b.centerBlock(flag.u,flag.v,flag.w,flag.d,flag.h);
 b.centerBlock(standee.u,standee.v,standee.w,standee.d,standee.h);
}

const ellipse=(x,y,rx,ry,segments=28)=>Array.from({length:segments},(_,i)=>{
 const a=tau*i/segments;return [x+rx*Math.cos(a),y+ry*Math.sin(a)];
});
function triangulated(T,b,color,poly,map,holes=[]){
 const parts=[poly,...holes];const v=parts.flat();const p=parts.map(part=>part.map(([a,c])=>new T.Vector2(a,c)));
 for(const tri of T.ShapeUtils.triangulateShape(p[0],p.slice(1))){
  let [a,c,d]=tri.map(i=>v[i]);if((c[0]-a[0])*(d[1]-a[1])<(c[1]-a[1])*(d[0]-a[0]))[c,d]=[d,c];
  b.face(color,[a,c,d].map(e=>map(e[0],e[1])));
 }
}
function frameOnX(b,color,x,ym,w,lo,hi,t=.012) {
 for(const z of [lo,hi-t])b.box(color,x,ym,z,.025,w,t);
 for(const s of [-1,1])b.box(color,x,ym+s*(w-t)*.5,lo,.025,t,hi-lo);
}
function gradePanel(T,g,shelf,paint){
 // Satin panels seen on all three sides, but limit treatment to the east
 // cabinet front. The blue-to-light transition is model colors, not a photo.
 const pos=[],col=[];
 const c1=new T.Color('#263b82'),c2=new T.Color('#6075a4'),c3=new T.Color('#c5ccd2');
 const zColor=z=>z<.7?c1.clone().lerp(c2,z/.7):c2.clone().lerp(c3,Math.min(1,(z-.7)/1.43));
 const panel=(v0,v1,z0,z1,x)=>{
  const zs=[z0,...[.7,1.36,2.13].filter(z=>z>z0&&z<z1),z1];
  for(let i=1;i<zs.length;i++)for(const [v,z] of [[v1,zs[i-1]],[v0,zs[i-1]],[v0,zs[i]],[v1,zs[i-1]],[v0,zs[i]],[v1,zs[i]]]){
   pos.push(x,z,-v); const c=zColor(z);col.push(c.r,c.g,c.b);
  }
 };
 const {x,y,len,bottom,top}=shelf, left=y-len/2,right=y+len/2;
 panel(left,right,.005,bottom,x-.006);
 panel(left,right,top,2.97,x-.004);
 panel(left-.085,left,.006,2.97,x-.006);
 panel(right,right+.085,.006,2.97,x-.006);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
 geo.computeVertexNormals();geo.computeBoundingSphere();
 const m=new T.Mesh(geo,paint);m.name='D-Lounge satin fascia';g.add(m);
}
function cabinet(T,b,g,mat) {
 const {x,y,len,bottom,mid,top}=dlShelf;
 gradePanel(T,g,dlShelf,mat('panel'));
 const dep=.397;
 b.box('#d8d2c2',x+dep,y,bottom,.021,len,top-bottom);
 b.box('#bcb8ae',x+dep/2,y-len/2+.010,bottom,dep,.021,top-bottom);
 b.box('#bcb8ae',x+dep/2,y+len/2-.010,bottom,dep,.021,top-bottom);
 for(const z of [bottom,mid,top]){
   b.box('#d9d5c8',x+dep*.5,y,z-.023,dep,len,.023);
   b.box(stainless,x+.006,y,z-.029,.023,len,.03);
 }
 for(const z of [mid-.039,top-.039])b.box('warmStrip',x+.038,y,z,.029,len-.072,.013);
 frameOnX(b,'#8f9699',x-.005,y,len+.022,bottom-.024,top+.006,.011);
 for(let i=1;i<4;i++){
    const v=y-len/2+i*len/4;
    b.box('#8895a2',x-.009,v,.009,.007,.004,bottom-.042);
    b.box('#a4aeb7',x-.006,v,top+.015,.005,.004,2.96-top-.015);
 }
 // Viewer stands to the west, so array order (facing east) is north->south.
 const plaque=(cy,z,w,h,baseColor,mode='solid')=>{
  const lean=.048,x0=x+.103;
  const location=(s,t,n=0)=>[x0+lean*t/h+n,cy+s,z+.022+t];
  const rect=(color,s,t,ww,hh,n=0)=>b.face(color,[
    location(s+ww,t,n),location(s,t,n),location(s,t+hh,n),location(s+ww,t+hh,n)
  ]);
  b.box(charcoal,x0+.052,cy,z+.001,.141,w*.79,.019);
  if(mode!=='clear'){
   for(const side of [-1,1]){
    const by=cy+side*w*.34;
    b.face('#3f3c34',[[x0+.008,by,z+.02],[x0+.136,by,z+.02],[x0+lean+.014,by,z+h*.83]]);
    b.face('#3f3c34',[[x0+lean+.014,by+.015,z+h*.83],[x0+.136,by+.015,z+.02],[x0+.008,by+.015,z+.02]]);
    b.box('#3f3c34',x0+.092,by,z+.014,.090,.019,.014);
   }
  }
  if(mode==='round'){
   const e=(s,t)=>location(-s,t,0);
   triangulated(T,b,'#1a253c',ellipse(0,h*.50,h*.51,h*.51,40),e);
   triangulated(T,b,gold,ellipse(0,h*.50,h*.478,h*.478,40),(s,t)=>location(-s,t,-.005));
   triangulated(T,b,baseColor,ellipse(0,h*.50,h*.355,h*.355,40),(s,t)=>location(-s,t,-.008));
   rect('#dfca80',-.074,h*.56,.148,.011,-.010);
   rect('#cdb774',-.052,h*.43,.104,.013,-.010);
  }else if(mode==='clear'){
   rect('awardClear',-w/2,0,w,h);
   rect('#bdc5c8',-w*.45,h*.91,w*.9,.009,-.002);
   rect('#a4aeb3',-w*.30,h*.29,w*.60,.012,-.002);
   rect('#f4f2e7',-w*.29,h*.65,w*.58,.010,-.003);
  }else{
   rect(gold,-w/2,0,w,h);
   rect(baseColor,-w/2+.008,.008,w-.016,h-.016,-.003);
   const light=mode==='warm'? '#4f4226' : '#dcc87b';
   rect(light,-w*.32,h*.72,w*.64,.011,-.005);
   rect(light,-w*.29,h*.58,w*.58,.012,-.005);
   rect(light,-w*.33,h*.24,w*.66,.009,-.005);
   if(mode==='warm'){
    rect('#294a7a',-w*.31,h*.12,w*.12,.010,-.006);
    rect('#806b40',w*.25,h*.12,w*.10,.010,-.006);
   }
  }
 };
 const upper=[
  [.91,.275,.253,'#b6a06d','warm'],[.48,.326,.246,'#16243e'],[.01,.312,.247,'#30312b'],
  [-.38,.207,.289,'#d6bf84','warm'],[-.79,.321,.239,'#182445']
 ];
 const lower=[
  [.89,.276,.335,'#d9bf80','warm'], [.43,.326,.335,'#1b2954','round'],
  [.10,.226,.260,'#d6d7cc','clear'], [-.16,.218,.257,'#d6d7cc','clear'],
  [-.49,.315,.282,'#233c80'],[-.94,.286,.340,'#242325']
 ];
 for(const [q,z] of [[upper,mid],[lower,bottom]])for(const [v,w,h,c,m] of q)plaque(y+v,z,w,h,c,m);
}
function glassCase(b){
 const {x,y,w,d,deck}=dlCase,hi=deck+.246,edge='#d6d7d0',rim='#555d64';
 for(const s of [-1,1]){
  b.box(edge,x+s*(w/2-.033),y,deck,.065,d,.246);
  b.box('caseGlass',x,y+s*(d/2-.027),deck+.005,w-.134,.005,.238);
  b.box(rim,x,y+s*(d/2-.023),hi-.008,w-.131,.014,.008);
  b.box('#bed6db',x,y+s*(d/2-.020),deck+.006,w-.138,.007,.007);
 }
 b.box('caseGlass',x,y,hi-.010,w-.129,d-.059,.005);
 for(const u of [x-.73,x+.24,x+.85]) b.box('caseGlass',u,y,deck+.008,.004,d-.083,.229);
 // Shelf contents drawn as small sample forms: no source imagery or copy.
 for(const [u,v,h,r,c] of [[x-1.13,y+.028,.122,.045,'#394043'],[x-.97,y+.023,.119,.041,'#eee9d9'],[x-.79,y+.07,.132,.045,'#ba9434'],
   [x-.39,y+.07,.117,.047,'#27a6bc'],[x-.16,y-.027,.082,.047,'#9ac25d'],[x+.14,y+.08,.118,.047,'#ce8254'],
   [x+.50,y+.09,.111,.033,'#d3b842'],[x+1.02,y+.065,.151,.049,'#395e52']]){
   b.cylinder(c,u,v,deck+.008,r*.92,r,h,16);b.cylinder('#f0eada',u,v,deck+.008+h,r*.89,r*.89,.005,16);
   if([x-1.13,x-.97,x-.79].includes(u)){
    for(let i=0;i<9;i++){
     const a=i*Math.PI/9,cc=(i+1)*Math.PI/9;
     b.beam(c,[u+r+.021*Math.sin(a),v,deck+.064+.030*Math.cos(a)],
              [u+r+.021*Math.sin(cc),v,deck+.064+.030*Math.cos(cc)],.005,6);
    }
   }
 }
 for(const [i,u] of [x-.55,x-.23,x+.77,x+1.05,x+1.23].entries()){
   const v=y-.15;b.box(['#749eb4','#c9c968','#d0af68','#524e51','#888677'][i],u,v,deck+.007,.139,.106,.020);
   b.box('#dddcd4',u,v,deck+.027,.103,.076,.008);
 }
 for(let i=0;i<3;i++){
   const u=x+.52+i*.074, v=y-.13+(i%2)*.051;
   b.cylinder('#cad1c6',u,v,deck+.031,.021,.021,.046,12);
   b.cylinder('#47abd1',u,v,deck+.07,.033,.030,.037,18);
 }
}
function fan(T,b,c,w,h,map){
 const pivot=[-.12*w,.46*h];
 for(let i=0;i<12;i++){
  const s=-.51*w+i*w/12, e=s+w*.076;
  const south=t=>-.41*h-.16*h*Math.sin((t/w+.55)*Math.PI);
  const a=[s,south(s)],z=[e,south(e)];
  triangulated(T,b,c,[pivot,a,z,[pivot[0]+w*.012*(i-4),pivot[1]-.01]],map);
 }
}
function mascot(T,b){
 const {u,v}=standee,front=(s,z,n)=>[u+s,v+.075*s-n,z];
 const fill=(c,pp,n)=>triangulated(T,b,c,pp,(s,z)=>front(s,z,n));
 const disc=(c,x,y,rx,ry,n)=>fill(c,ellipse(x,y,rx,ry),n);
 const limbs=[[-.17,'#263042'],[.042,'#253247']];
 b.box('#5a625f',u,v+.046,.004,.61,.22,.025,4.3);
 b.beam('#46494a',[u-.23,v+.115,.028],[u-.139,v+.052,.345],.019,7);
 b.beam('#46494a',[u+.26,v+.115,.028],[u+.19,v+.052,.326],.019,7);
 // Flat painted mascot board with a white cut edge, not a replacement avatar.
 disc('#edeae1',-.01,.345,.293,.32,.016);
 disc('#cbd4da',-.008,.35,.266,.291,.023);
 for(const [x,c] of limbs){
   disc('#edeae1',x,.151,.136,.142,.028);
   disc(c,x,.153,.111,.122,.038);
 }
 disc('#4ba9ce',.244,.385,.076,.151,.030);
 fill('#efece2',[[-.29,.357],[.232,.381],[.206,.230],[-.242,.198]],.043);
 disc('#e9e7e1',-.020,1.006,.594,.440,.024);
 disc('#72bcd8',-.020,1.008,.566,.413,.034);
 disc('#4299c1',.022,.931,.516,.322,.040);
 for(const [x,z,r] of [[-.311,1.097,.172],[.278,1.070,.188]]){
  disc('#f2efeb',x,z,r,r,.052);
  disc('#252632',x-.039,z+.028,.064,.070,.054);
 }
 for(let i=0;i<14;i++){
   const s=-.22+i*.028,t=s+.028;const z=q=>.877+(q+.024)**2*1.55;
   fill('#c67074',[[s,z(s)-.026],[t,z(t)-.026],[t,z(t)+.029],[s,z(s)+.029]],.060);
 }
 // Open book held across the figure, angled upward toward the left edge.
 const book=[[-.528,.491],[-.334,.512],[-.206,.472],[-.069,.493],[.015,.424],[-.194,.409],[-.345,.453],[-.531,.437]];
 fill('#879eaa',book,.063);
 fill('#f4f2e5',book.map(([x,z])=>[x,z+.01]),.069);
 fill('#60798e',[[-.374,.485],[-.214,.449],[-.208,.442],[-.377,.474]],.070);
}
function pennant(T,b,g){
 const {u,v}=flag;
 for(let i=0;i<3;i++){
  const a=-Math.PI/2+i*tau/3,x=u+.36*Math.cos(a),y=v+.32*Math.sin(a);
  b.beam('#76766f',[u,v,.49],[x,y,.019],.012,9);
  b.cylinder(charcoal,x,y,.005,.023,.018,.015,12);
 }
 b.cylinder('#8c8a7c',u,v,.023,.014,.012,2.08,14);
 b.cylinder('#8c8a7c',u,v,2.068,.033,.002,.111,14);
 const x0=u-.47,x1=u+.47,pY=v-.033,high=1.87;
 b.beam('#716758',[x0-.024,pY,high+.007],[x1+.024,pY,high+.007],.015,12);
 for(const end of [x0,x1])b.beam('#57483b',[end,pY,high],[u,v,2.076],.0055,7);
 const low=s=>.914+Math.abs(s)*.325,drape=s=>pY+.015*Math.cos(s*28);
 for(let i=0;i<30;i++){
  const s=-.458+i*.916/30,c=s+.916/30;
  const points=[[u+s,drape(s),low(s)],[u+c,drape(c),low(c)],[u+c,drape(c),high-.010],[u+s,drape(s),high-.010]];
  b.face('banner',points);
  b.face(gold,[[u+s,drape(s)-.002,low(s)-.015],[u+c,drape(c)-.002,low(c)-.015],
              [u+c,drape(c)-.002,low(c)+.027],[u+s,drape(s)-.002,low(s)+.027]]);
  const hang=.096+.013*Math.sin(i*2.399);
  b.beam(gold,[u+s+.009,drape(s),low(s)],[u+s+.013,drape(s)+.006,low(s)-hang],.006,6);
 }
 for(const s of [-.462,.462]){
   b.beam(gold,[u+s,pY,high],[u+s,pY,1.681],.004,6);
   b.cylinder(gold,u+s,pY,1.659,.018,.008,.069,12);
 }
 fan(T,b,rayBlue,.45,.235,(s,z)=>[u+s,pY-.019,1.535+z]);
 const sign=createPlanSigns(T,g);
 sign('동양미래대학교',u,pY-.019,1.233,.74,.118,-90,null,ink);
 sign('DONGYANG MIRAE UNIVERSITY',u,pY-.019,1.165,.71,.056,-90,null,ink);
 sign.finish();
}
function carpet(T,b){
 const at=[25.61,25.83],radius=.57,c='#e6e1d4',plane=(u,v)=>[at[0]+u,at[1]+v,.005];
 fan(T,b,c,.75,.425, (u,v)=>plane(u,v));
 const arc=(text,from,to,flip)=>{
  const chars=[...text],vals=chars.map(c=>letterShapes[c]?.[0]??.38),tot=vals.reduce((a,c)=>a+c,0);
  let s=0;
  for(let i=0;i<chars.length;i++){
   const data=letterShapes[chars[i]];const r=(from+(to-from)*(s+vals[i]/2)/tot)*Math.PI/180;s+=vals[i];
   if(!data||chars[i]===' ')continue;
   const x=Math.cos(r),y=Math.sin(r),h=flip?.118:.105;
   for(const island of data[1]){
      const parts=island.map(flat=>Array.from({length:flat.length/2},(_,j)=>[flat[j*2],flat[j*2+1]]));
      const points=parts.flat(),lo=Math.min(...points.map(q=>q[1])),hi=Math.max(...points.map(q=>q[1]));
      const f=(a,b)=>{
        const w=(a-data[0]/2)*Math.min(.00051,Math.abs(to-from)*Math.PI/180*radius/tot*.77),z=(b-(hi+lo)/2)*h/(hi-lo);
        return flip?plane((radius-z)*x-w*y,(radius-z)*y+w*x):plane((radius+z)*x+w*y,(radius+z)*y-w*x);
      };
      triangulated(T,b,c,parts[0],f,parts.slice(1));
   }
  }
 };
 arc('DONGYANG MIRAE UNIVERSITY',156,24,false);arc('동양미래대학교',204,336,true);
}
function wallDisplay(T,b,g,ceilingHeight,mat){
 const back=28.41, left=23.89, right=28.12, width=right-left,n=4;
 const bottom=1.19,height=.73, pitch=width/n;
 for(let i=0;i<n;i++){
  const x=left+pitch*(i+.5),paint=i%2?'screenB':'screenA';
  b.box('#323e53',x,back-.111,bottom-.021,pitch-.010,.024,height+.036);
  b.box(paint,x,back-.127,bottom,pitch-.030,.014,height);
  for(let j=0;j<4;j++) b.box(i===0&&j===2?'#b17b88':'#9eadd8',x-.09+j*.013,back-.137,bottom+.16+j*.11,pitch*(.46+(i+j)%3*.12),.006,.010+(j===3?.005:0));
  if(i>0)b.box('#8fa8e0',x-pitch*.29,back-.138,bottom+.095,.010,.005,.54);
 }
 // Apply the satin gradient only against the existing west-facing division.
 const pos=[],col=[],u=23.864, vs=[25.015,28.45], zs=[.065,.69,1.25,2.18,3.036];
 const tones=['#263b82','#455b9b','#6c80aa','#bdc8cf','#c8ced0'].map(c=>new T.Color(c));
 for(let i=1;i<zs.length;i++)for(const [v,h] of [[0,i-1],[1,i-1],[1,i],[0,i-1],[1,i],[0,i]]){
  pos.push(u,zs[h],-vs[v]);col.push(tones[h].r,tones[h].g,tones[h].b);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();geo.computeBoundingSphere();
 const wall=new T.Mesh(geo,mat('panel'));wall.name='D-Lounge west satin lining';g.add(wall);
 for(const v of [25.93,26.78,27.63])b.box('#a3abaf',u+.003,v,.073,.006,.005,2.958);
 const sign=createPlanSigns(T,g);
 sign('동양미래대학교',25.07,back-.12,2.015,1.30,.183,-90,null,'#68727b');sign.finish();
 // Large opal light sheet seen above the western exhibit; existing outer
 // soffit/ceiling and right bay headroom remain unchanged.
 b.box('opal',25.68,26.79,ceilingHeight-.042,3.51,3.47,.027);
 for(const x of [24.67,26.12])b.cylinder('#92969a',x,27.4,ceilingHeight-.054,.033,.039,.015,20);
}
export function addLibraryDLoungePhotoD(T,level){
 if(level.plan.id!=='lib-1f')return null;
 const all=new T.Group();all.name='photoReview/Library1F/D-Lounge';
 const built={
   warmStrip:{color:'#f8e6be',emissive:'#f8ddae',emissiveIntensity:.55,roughness:.35},
   screenA:{color:'#254fdf',emissive:'#244edb',emissiveIntensity:.34,roughness:.39},
   screenB:{color:'#2647bf',emissive:'#2338bd',emissiveIntensity:.37,roughness:.39},
   opal:{color:'#eae8df',emissive:'#f2eee0',emissiveIntensity:.37,roughness:.42},
   caseGlass:{color:'#a8ced3',transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide,roughness:.13,forceSinglePass:true},
   awardClear:{color:'#dae2df',transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide,roughness:.22,forceSinglePass:true},
   banner:{color:'#e6e1d5',side:T.DoubleSide,roughness:.93},
   panel:{vertexColors:true,roughness:.46}
 };
 const cm=new Map(), mat=key=>{if(!cm.has(key))cm.set(key,new T.MeshStandardMaterial({name:'d-lounge/'+key,...(built[key]||{color:key,roughness:.77,metalness:key===gold?.28:0})}));return cm.get(key)};
 const parts=[
  ['lib1-dl-award-cabinet',(b,g)=>cabinet(T,b,g,mat)],
  ['lib1-dl-case-glass',b=>glassCase(b)],
  ['lib1-dl-flag-cutout',(b,g)=>{mascot(T,b);pennant(T,b,g);}],
  ['lib1-dl-carpet-mark',b=>carpet(T,b)],
  ['lib1-dl-cobalt-screen',(b,g)=>wallDisplay(T,b,g,level.plan.height,mat)]
 ];
 for(const [id,fn] of parts){
   const g=new T.Group();g.name='photo/'+id;
   g.userData={reviewId:id,campus_plan_floor:'lib-1f',registration:'photo estimate',metricSurvey:false};
   const b=createPlanShapes(T,g,mat,'lib-1f');fn(b,g);b.finish();all.add(g);
 }
 level.group.add(all);return all;
}

