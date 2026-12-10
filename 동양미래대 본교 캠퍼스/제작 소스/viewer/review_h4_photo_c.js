// Fixed faces in Hall 4 ground-floor circulation: IDs 83/84/85.
// Noto Sans KR/CJK outline subset, © Adobe, SIL OFL 1.1; no photographs or copied lab contents.
import glyph from './plan_geometry_sign_glyphs.js';
const extra={"(":[87,[[[53,-36,45,-21,39,-6,34,10,29,26,26,43,24,61,24,80,24,98,26,116,29,133,34,149,39,165,45,180,53,195,61,209,76,203,68,189,61,174,56,159,51,144,47,128,45,112,44,96,43,80,44,63,45,47,47,31,51,15,56,0,61,-15,68,-30,76,-44,61,-50]]]],")":[87,[[[11,-44,18,-30,25,-15,31,0,36,15,39,31,42,47,43,63,44,80,43,96,42,112,39,128,36,144,31,159,25,174,18,189,11,203,25,209,34,195,41,180,48,165,53,149,57,133,60,116,62,98,63,80,62,61,60,43,57,26,53,10,48,-6,41,-21,34,-36,25,-50]]]],"건":[236,[[[182,140,182,211,203,211,203,40,182,40,182,123,132,123,132,140]],[[133,194,131,172,125,152,116,133,104,116,88,101,70,88,49,76,25,67,16,84,35,91,52,100,68,110,81,121,92,133,101,147,107,161,110,176,28,176,28,194]],[[78,58,78,3,209,3,209,-15,57,-15,57,58]]]],"곳":[236,[[[195,200,195,184,195,177,195,170,195,163,195,155,194,147,193,138,191,129,189,119,168,121,170,131,172,140,173,148,174,156,174,164,174,171,174,177,174,184,38,184,38,200]],[[120,150,120,103,222,103,222,86,13,86,13,103,99,103,99,150]],[[127,68,127,57,129,46,133,36,141,27,150,18,162,11,175,5,190,1,205,-2,197,-19,184,-16,172,-13,160,-8,149,-3,139,4,130,11,123,19,116,28,110,19,103,11,94,4,84,-3,73,-8,61,-13,49,-16,36,-19,28,-2,43,1,58,5,71,11,83,18,92,27,100,36,104,46,106,57,106,68]]]],"금":[236,[[[196,65,196,-17,39,-17,39,65],[59,48,59,1,175,1,175,48]],[[168,114,170,125,172,134,173,144,174,152,174,160,174,168,175,175,175,182,39,182,39,199,196,199,196,182,196,175,195,168,195,160,195,152,194,144,193,134,191,125,189,114,223,114,223,97,13,97,13,114]]]],"는":[236,[[[222,94,222,77,13,77,13,94]],[[62,203,62,142,198,142,198,125,41,125,41,203]],[[61,53,61,3,200,3,200,-14,39,-14,39,53]]]],"려":[236,[[[182,96,182,141,136,141,136,159,182,159,182,212,203,212,203,-20,182,-20,182,78,135,78,135,96]],[[122,191,122,108,42,108,42,51,55,52,67,52,79,52,91,53,103,54,114,55,127,57,139,58,141,41,128,39,115,37,102,36,90,35,78,34,65,34,52,34,39,34,22,34,22,125,101,125,101,173,21,173,21,191]]]],"물":[236,[[[195,204,195,133,40,133,40,204],[61,187,61,150,174,150,174,187]],[[39,38,174,38,174,58,38,58,38,74,106,74,106,97,13,97,13,114,222,114,222,97,128,97,128,74,195,74,195,22,59,22,59,-1,202,-1,202,-17,39,-17,39,-1]]]],"방":[236,[[[136,66,150,63,163,60,174,55,183,49,189,42,193,33,195,24,193,14,189,5,183,-2,174,-8,163,-13,150,-17,136,-19,119,-20,102,-19,87,-17,74,-13,63,-8,54,-2,48,5,44,14,42,24,44,33,48,42,54,49,63,55,74,60,87,63,102,66,119,66],[107,49,96,48,86,46,78,43,72,39,67,35,64,29,63,24,64,18,67,12,72,8,78,4,86,1,96,-1,107,-2,119,-3,131,-2,142,-1,151,1,159,4,165,8,170,12,173,18,174,24,173,29,170,35,165,39,159,43,151,46,142,48,131,49,119,49]],[[43,197,43,162,109,162,109,197,130,197,130,90,22,90,22,197],[43,108,109,108,109,145,43,145]],[[193,212,193,154,227,154,227,136,193,136,193,73,171,73,171,212]]]],"셔":[236,[[[182,104,182,144,132,144,132,161,182,161,182,212,203,212,203,-20,182,-20,182,86,132,86,132,104]],[[94,192,94,150,95,134,99,119,104,104,111,90,120,77,130,66,141,57,154,49,141,32,131,38,122,45,114,53,106,62,99,72,93,83,88,94,83,106,79,94,74,82,68,71,61,60,53,51,44,42,35,35,26,29,13,46,25,54,36,63,46,75,55,88,62,103,68,118,71,134,72,150,72,192]]]],"오":[236,[[[107,27,107,76,91,78,77,82,64,87,54,94,45,103,39,112,35,124,33,136,35,149,40,161,47,171,57,180,69,187,84,192,100,196,117,197,135,196,151,192,165,187,178,180,188,171,195,161,200,149,201,136,200,124,196,112,190,103,181,94,170,87,158,82,143,78,128,76,128,27,223,27,223,10,13,10,13,27],[104,179,92,176,81,173,72,167,64,161,59,154,55,145,54,136,55,126,59,118,64,110,72,104,81,99,92,95,104,93,117,92,131,93,143,95,154,99,163,104,171,110,176,118,180,126,181,136,180,145,176,154,171,161,163,167,154,173,143,176,131,179,117,179]]]],"재":[236,[[[159,207,159,118,190,118,190,212,210,212,210,-20,190,-20,190,100,159,100,159,-8,139,-8,139,207]],[[123,184,123,167,81,167,81,149,82,133,84,118,88,104,94,91,101,79,109,69,119,60,131,52,118,36,110,41,102,47,95,54,89,61,84,70,79,79,75,89,71,99,68,87,64,76,59,66,54,57,47,48,40,40,32,34,24,28,10,44,22,52,32,62,41,73,48,86,53,100,57,115,60,132,61,149,61,167,16,167,16,184]]]],"적":[236,[[[203,61,203,-20,182,-20,182,43,49,43,49,61]],[[144,196,144,178,93,178,93,169,94,158,97,147,102,137,109,127,117,118,126,111,137,104,149,99,138,82,129,86,120,91,112,96,105,103,98,110,92,117,87,126,83,134,79,125,73,116,67,107,60,99,52,92,44,86,35,81,25,77,14,94,26,99,37,106,47,114,55,124,62,134,67,145,71,157,72,169,72,178,20,178,20,196]],[[203,212,203,73,182,73,182,134,137,134,137,151,182,151,182,212]]]]};
const floor='4h-1f',sig='h4-south-shutter-and-toilet-sign',bay='h4-study-jamb-nameplates',obs='h4-robot-observation-rebate';
export const hall4PhotoCReviewItems=[
 [sig,floor,'남측 복도 입구 · 돌출 화장실 표지와 셔터 바닥 경고',[10.75,23.80,1.03],[10.40,26.72,270],'원본 #83의 남녀 표지와 기존 문틀 양쪽 스티커만. 셔터나 새 출입구·작동부를 추가하지 않음.'],
 [bay,floor,'학생 라운지 · 유리 부스 사이 고정 이름판 4개',[6.79,18.43,1.56],[9.05,20.20,218],'원본 #84의 상인방 글자 아래 별도로 보이는 작은 판 네 개. 작은 글자는 판독 불가라 만들지 않았고 기존 유리문·동작, 가구는 유지.'],
 [obs,floor,'로봇방 · 관찰창의 흰 단턱과 안쪽 고무선',[9.42,13.50,1.45],[11.18,14.01,197],'원본 #85의 보이는 왼쪽 문설주·위·아래턱만. 기존 무늬 없는 에칭 유리와 실습실은 변경하지 않으며, 가려진 끝을 추정 확장하지 않음.']
];
export function buildHall4PhotoC(T,d){
 if(d?.id!==floor)return null;
 const port=d.walls?.find(x=>x.photoRole==='lobby-corridor-portal'&&Math.abs(x.y1-23.83)<.02);
 const win=d.walls?.find(x=>x.photoRole==='robot-observation'&&Math.abs(x.x1-9.35)<.02);
 const bays=d.doors?.filter(x=>x.photoRole==='lounge-study-booth'&&Math.abs(x.y-18.37)<.02);
 if(!port&&!win&&!bays?.length)return null;
 const root=new T.Group();root.name='photo-reviewed/hall4-fixed-signs-and-window';root.userData={estimate:true,campus_plan_floor:floor};
 let g,archive;const p=(u,v,h)=>[u,h,-v],stamp=id=>({estimate:true,reviewId:id,campus_plan_floor:floor});
 function start(id){g=new T.Group();g.name='estimate/'+id;g.userData=stamp(id);root.add(g);archive=new Map();}
 function add(mat,points,idx){let b=archive.get(mat);if(!b){b={P:[],I:[]};archive.set(mat,b);}const off=b.P.length/3;for(const pt of points)b.P.push(...pt);for(const i of idx)b.I.push(i+off);}
 function face(mat,path,mapper){const verts=path.map(q=>new T.Vector2(...q));add(mat,path.map(c=>mapper(...c)),T.ShapeUtils.triangulateShape(verts,[]).flat());}
 function rect(m,x0,y0,x1,y1,map){const pts=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];add(m,pts.map(c=>map(...c)),[0,1,2,0,2,3]);}
 function box(m,x,y,z,w,d,h){const a=x-w/2,b=x+w/2,c=y-d/2,e=y+d/2,f=z+h;const v=[p(a,c,z),p(b,c,z),p(b,e,z),p(a,e,z),p(a,c,f),p(b,c,f),p(b,e,f),p(a,e,f)];add(m,v,[0,3,2,0,2,1,4,5,6,4,6,7,0,1,5,0,5,4,2,3,7,2,7,6,3,0,4,3,4,7,1,2,6,1,6,5]);}
 function type(mat,txt,x0,y0,width,height,mapper){const chars=Array.from(txt,c=>glyph[c]||extra[c]);if(chars.some(i=>!i))return;const advance=chars.reduce((sum,[w])=>sum+w,0);let ymin=1e4,ymax=-1e4;
  for(const [,islands]of chars)for(const rings of islands)for(const r of rings)for(let j=1;j<r.length;j+=2){ymin=Math.min(ymin,r[j]);ymax=Math.max(ymax,r[j]);}
  const scale=Math.min(width/advance,height/(ymax-ymin));let x=-advance/2;
  for(const [ww,parts]of chars){for(const paths of parts){const rings=paths.map(poly=>{let q=[];for(let j=0;j<poly.length;j+=2)q.push(new T.Vector2(poly[j],poly[j+1]));return q;});add(mat,rings.flatMap(r=>r.map(v=>mapper(x0+(x+v.x)*scale,y0+(v.y-(ymin+ymax)/2)*scale))),T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)).flat());}x+=ww;}
 }
 function done(){for(const [k,ob] of archive){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(ob.P,3));geo.setIndex(ob.I);geo.computeVertexNormals();geo.computeBoundingBox();const m=new T.MeshStandardMaterial({color:k,roughness:.78,side:T.DoubleSide});m.name='Hall4-fixed-'+k.toString(16);const o=new T.Mesh(geo,m);o.name=g.userData.reviewId+'/'+k.toString(16);o.userData=stamp(g.userData.reviewId);o.receiveShadow=true;g.add(o);}}
 if(port){
  start(sig);const cy=port.y1;
  // Reprojecting four existing portal corners gives w≈.19 m, z≈2.28..2.48, on this estimated near-jamb plane.
  const xs=9.817,ys=cy-.205,low=2.278,ww=.197,hh=.198,white=0xe7e5d9,navy=0x203651,metal=0x8b8b82;
  box(metal,xs,ys,low,ww,.020,hh);
  // Modest return to the existing frame rather than a new ceiling beam/process door.
  box(0x6b6d67,9.723,ys+.045,low+hh-.016,.159,.094,.016);
  const front=(x,h,q=0)=>p(xs-x,ys+.0105+q,low+h); // looking south, east is image-left
  rect(navy,-ww/2+.002,.003,ww/2-.002,hh-.003,(x,y)=>front(x,y));rect(white,-ww/2+.002,.003,-.048,hh-.003,(x,y)=>front(x,y,.0005));
  type(0x414238,'Toilet',0,0,.093,.015,(x,y)=>front(-.073-y,.070+x,.0012));
  for(const [cx,woman] of [[-.013,true],[.053,false]]){
   const f=(x,y)=>front(cx+x,y,.001);
   face(white,Array.from({length:18},(_,i)=>[.0102*Math.cos(i*2*Math.PI/18),.152+.0102*Math.sin(i*2*Math.PI/18)]),f);
   if(woman){
    face(white,[[-.008,.137],[.008,.137],[.014,.132],[.028,.090],[.023,.085],[.017,.088],[.011,.107],[.021,.065],[.012,.065],[.012,.038],[.004,.038],[.003,.064],[-.003,.064],[-.004,.038],[-.012,.038],[-.012,.065],[-.021,.065],[-.011,.107],[-.017,.088],[-.023,.085],[-.028,.090],[-.014,.132]],f);
   }else{
    face(white,[[-.012,.137],[.012,.137],[.019,.133],[.022,.126],[.022,.089],[.016,.088],[.015,.118],[.012,.118],[.012,.038],[.004,.038],[.003,.084],[-.003,.084],[-.004,.038],[-.012,.038],[-.012,.118],[-.015,.118],[-.016,.088],[-.022,.089],[-.022,.126],[-.019,.133]],f);}
  }
  // The two lines are adhesive warning labels, not metal hardware or a solid obstacle.
  for(const [u,v,span] of [[11.560,cy-.011,.607],[10.038,cy-.075,.578]]){
   const z=.0068;rect(0xe5e0d4,-span/2,-.031,span/2,.031,(x,y)=>p(u-x,v-y,z));
   type(0x835b4e,'방화셔터 내려오는 곳(물건적재금지)',0,0,span-.026,.039,(x,y)=>p(u-x,v-y,z+.0007));
  }done();
 }
 if(bays?.length){start(bay);
  // Below, and independent of the existing upper 01–04 titles. These attach only to the narrow fixed piers.
  for(const door of bays){const x=door.x-.60,y=door.y+.056;box(0xa9a8a0,x,y,1.544,.068,.006,.024);box(0x50514f,x,y+.0037,1.547,.060,.002,.018);}
  done();
 }
 if(win){start(obs);const x=win.x1,lo=Math.min(win.y1,win.y2),hi=Math.max(win.y1,win.y2),sill=.108,head=2.49;
  // Preserve the existing 1.72-m pane with its gradual etched density ramp. Only the corridor-facing rebate is visible.
  const parts=[[0xe1dfd2,.072,.073,.030], [0xb8b9ad,.079,.016,.013],[0xeae8dc,.084,.022,.014],[0x686d64,.080,.006,.008]];
  for(let i=0;i<parts.length;i++){const [tone,du,size,deep]=parts[i],a=[-.049,-.011,.003,.017][i];
   const outside=lo+a,wide=hi-lo+.04;
   box(tone,x+du,outside,(sill+head)/2-(head-sill+size)/2,deep,size,head-sill+size);
   // Top and sill rabbet on three directly visible edges; do not extrapolate the near hidden vertical return.
   box(tone,x+du,(lo+hi)/2,head-a-size/2,deep,wide,size);
   box(tone,x+du,(lo+hi)/2,sill+a-size/2,deep,wide,size);
  }done();
 }
 return root;
}
