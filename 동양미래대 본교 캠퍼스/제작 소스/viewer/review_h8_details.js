import {fixH8AtmMouth} from './photo_h8_atm_mouth.js';
import atmMouth from './photo_h8_atm_mouth.json';
import {addH8FoyerShellB} from './review_h8_foyer_shell_b.js';
// 8호관 촬영 범위의 검토용 추정 형상. 기존 모델은 보존한다.
// Units: inside8f1 local (u,v,height); dimensions and corridor attachment are not surveyed.
// All lettering is procedurally drawn. No on-site images or recorded textures.
export function addH8ReviewDetails(T, level) {
  if (level?.plan?.id !== 'inside8f1' || !level.nav || !level.group) return null;
  const exists=level.group.getObjectByName('review-estimate/h8/photo-details');
  if(exists) return exists;
  const root=new T.Group(), at=level.nav.position([0,0,0]);
  root.name='review-estimate/h8/photo-details';
  Object.assign(root.userData,{estimate:true, reviewId:'h8-photo-details', placement:'model-relative, not surveyed'});
  root.position.set(at.x,level.plan.origin[2],at.z);
  root.rotation.y=level.plan.angle;
  level.group.add(root);
  const P=Math.PI;
  const colors={
    wall:0xd8d6d1, floor:0xb1aba2, skirting:0x817c73, grout:0x9b968e,
    steel:0x72787a, bright:0xb6bbbc, black:0x26282a, dark:0x464a4c,
    midgray:0x777a7b, frosted:0xabcbce, light:0xeaf2ec, lens:0xdaeee7,
    red:0xa02b39, vivid:0xc33340, mint:0x97b6a9, navy:0x2c4d78,
    green:0x82a744, blue:0x2d5d87, yellow:0xecaf1f, cream:0xeeece6,
    monitor:0x29323d, lcd:0xc1cbd7, deep:0x414c52, pewter:0x99958f
  };
  const material={};
  for(const [k,color] of Object.entries(colors)){
    material[k]=new T.MeshStandardMaterial({color,roughness:['bright','steel','dark','monitor'].includes(k)?.38:.70,
      metalness:['steel','bright'].includes(k)?.46:.04});
    material[k].name='8H review · '+k;
  }
  material.glass=new T.MeshStandardMaterial({color:0x7d979a,roughness:.26,transparent:true,opacity:.57,depthWrite:false,side:T.DoubleSide});
  material.glass.name='8H review · clear upper pane';
  const buckets=new Map(),geomCache=new Map(); const solids=[];
  function item(id,u,v,h=0,rot=0,source=''){
    const g=new T.Group();g.name='review-estimate/h8/'+id;g.position.set(u,h,-v);g.rotation.y=rot;
    Object.assign(g.userData,{reviewId:'h8-'+id,estimate:true,source});root.add(g);buckets.set(g,new Map());return g;
  }
  // Batch each logical object by its finish without merging separate items or existing meshes.
  function part(g,mat,geom,matrix){
    const a=geom.attributes.position, norm=geom.attributes.normal, index=geom.index;
    const b=buckets.get(g); let buf=b.get(mat);if(!buf){buf={p:[],n:[],i:[]};b.set(mat,buf);}
    const first=buf.p.length/3; const v=new T.Vector3(), n=new T.Vector3();const nm=new T.Matrix3().getNormalMatrix(matrix);
    for(let k=0;k<a.count;k++){v.fromBufferAttribute(a,k).applyMatrix4(matrix);buf.p.push(v.x,v.y,v.z);
      n.fromBufferAttribute(norm,k).applyNormalMatrix(nm);buf.n.push(n.x,n.y,n.z);}
    for(let k=0;k<(index?index.count:a.count);k++)buf.i.push(first+(index?index.getX(k):k));
  }
  const unit=new T.BoxGeometry(1,1,1), circ=new T.CylinderGeometry(1,1,1,14);
  function prim(g,mat,geo,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz));
    part(g,mat,geo,new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d)));
  }
  function box(g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){prim(g,m,unit,x,y,z,w,h,d,rx,ry,rz);}
  function cyl(g,m,x,y,z,r,length,rx=0,rz=0){prim(g,m,circ,x,y,z,r,length,r,rx,0,rz);}
  function bbox(u,v,w,d,h){solids.push([u-w/2,v-d/2,u+w/2,v+d/2,0,h]);}
  const font={
     ' ':['000','000','000','000','000','000','000'],
     R:['11110','10001','10001','11110','10100','10010','10001'], O:['01110','10001','10001','10001','10001','10001','01110'],
     M:['10001','11011','10101','10101','10001','10001','10001'],K:['10001','10010','10100','11000','10100','10010','10001'],
     B:['11110','10001','10001','11110','10001','10001','11110'], A:['01110','10001','10001','11111','10001','10001','10001'],
     T:['11111','00100','00100','00100','00100','00100','00100'], P:['11110','10001','10001','11110','10000','10000','10000'],
     S:['01111','10000','10000','01110','00001','00001','11110'],
     '0':['01110','10001','10011','10101','11001','10001','01110'],
     '1':['00100','01100','00100','00100','00100','00100','01110'],
     '2':['01110','10001','00001','00010','00100','01000','11111'],
     '3':['11110','00001','00001','01110','00001','00001','11110'],
     '6':['00110','01000','10000','11110','10001','10001','01110'],
     '호':['0001000','0111110','0011100','0010100','0011100','0001000','1111111'],
     '관':['1110101','0010101','1010111','1010101','1110101','0100000','0111111'],
     '국':['0111110','0000010','0000010','1111111','0001000','0111110','0000010'],
     '민':['1110100','1010100','1010100','1110100','0000000','0100000','0111110'],
     '은':['0011100','0100010','0011100','0000000','1111111','0100000','0111110'],
     '행':['0100101','1110101','0100111','1010101','0100101','0011100','0011100']
  };
  function words(g,str,x,y,z,w,h,m){
    const chars=Array.from(str).map(c=>font[c]||font[' ']),units=chars.reduce((s,g)=>s+g[0].length,0)+chars.length-1;
    const dx=w/units,dy=h/7;let pen=x-w/2;
    for(const glyph of chars){glyph.forEach((row,rr)=>{for(const mm of row.matchAll(/1+/g)){
      const len=mm[0].length;box(g,m,pen+(mm.index+len/2)*dx,y+(3-rr)*dy,z,len*dx,dy,.0015);
    }});pen+=(glyph[0].length+1)*dx;}
  }
  function fireMarker(id,u,v,rot,y,source,w=.115,h=.103){
    const g=item(id,u,v,0,rot,source);
    box(g,'red',0,y,.008,w,h,.019);box(g,'cream',0,y,.020,w*.25,h*.64,.007);
  }
  // Existing recessed cabinets are intact. Different source walls/heights; no assumed devices.
  fireMarker('waiting-wall-marker',31.91,-9.317,P,2.21,'P75');
  fireMarker('gallery-wall-marker',35.832,-8.05,-P/2,2.05,'P76',.115,.106);
  const wpanel=item('waiting-wall-small-plates',31.93,-9.319,0,P,'P75');
  box(wpanel,'cream',1.00,1.27,.008,.072,.112,.014);box(wpanel,'bright',1.00,1.27,.017,.047,.081,.006);
  box(wpanel,'cream',.66,.43,.007,.073,.09,.013);cyl(wpanel,'steel',.66,.43,.016,.012,.006,P/2);
  const glights=item('gallery-door-upper-markers',35.788,-5.23,0,-P/2,'P76');
  for(const x of [-.59,.61]){
    box(glights,'bright',x,2.81,.004,.164,.195,.034);
    box(glights,'mint',x,2.81,.025,.143,.168,.010);box(glights,'light',x,2.812,.032,.093,.121,.003);
  }
  const bulletin=item('gallery-door-side-notice',35.812,-6.94,0,-P/2,'P76');
  box(bulletin,'steel',0,1.44,.015,.175,.245,.025);box(bulletin,'cream',0,1.44,.031,.164,.230,.006);
  box(bulletin,'red',0,1.546,.035,.161,.022,.002);

  // Parallel review bay; its guessed join is never allowed to cut the registered lobby wall.
  // Positive local u leads into this bay; numbered glazing is on the same side as in the ATM photo.
  const start=8.55, stop=26.80, vNear=-6.48, vFar=-3.88, W=vFar-vNear, vc=(vNear+vFar)/2, H=2.69;
  const shell=item('room-corridor',0,0,0,0,'2827,2828,2832–2837');
  box(shell,'floor',(start+stop)/2,-.046,-vc,stop-start,.09,W);
  box(shell,'wall',(start+stop)/2,H+.04,-vc,stop-start,.08,W);
  // The door side and opposite wall are explicitly segmented so nothing is hidden behind an added opaque plane.
  function wall(g,a,b,v,m='wall'){if(b<=a)return; box(g,m,(a+b)/2,H/2,-v,b-a,H,.085);box(g,'skirting',(a+b)/2,.042,-v,b-a,.084,.104);}
  const farV=vFar+.035, nearV=vNear-.035;
  for(const [a,b] of [[start,20.85],[21.80,stop]])wall(shell,a,b,farV);
  for(const [a,b] of [[start,9.18],[12.08,12.40],[15.52,15.85],[18.9,19.12],[21.42,21.80],[23.56,stop]])wall(shell,a,b,nearV);
  for(let u=start+.38;u<stop-.1;u+=.66)box(shell,'grout',u,.0008,-vc,.006,.002,W-.012);
  for(const v of [vc-.67,vc,vc+.67])box(shell,'grout',(start+stop)/2,.001,-v,stop-start,.002,.006);
  for(let u=start+1.10;u<stop-.4;u+=2.31){
    cyl(shell,'bright',u,H-.008,-vc,.101,.017);cyl(shell,'lens',u,H-.019,-vc,.078,.007);
  }
  // 2827/2828: keep the current ceiling plane and place only visible joint
  // marks, a gray disc, and a terminal grille on the underside.
  const skin=item('photo-ceiling-facing',0,0,0,0,'2827,2828');
  for(const v of [vNear+.42,vc,vFar-.42])
    box(skin,'grout',(start+stop)/2,H-.001,-v,stop-start-.015,.003,.004);
  for(let i=0;i<4;i++){
    const edges=[vNear,vNear+.42,vc,vFar-.42,vFar],a=edges[i],b=edges[i+1],len=b-a;
    for(let u=start+.24+(i%2)*.37;u<stop-.07;u+=.74)
      box(skin,'grout',u,H-.001,-(a+b)/2,.004,.003,len-.004);
  }
  cyl(skin,'midgray',12.10,H-.012,-(vc-.39),.073,.014);
  cyl(skin,'pewter',12.10,H-.020,-(vc-.39),.063,.003);
  const ventU=24.17;
  box(skin,'bright',ventU,H-.011,-vc,.48,.017,.57);
  box(skin,'dark',ventU,H-.022,-vc,.436,.013,.524);
  for(let i=-7;i<=7;i++)box(skin,'steel',ventU,H-.029,-vc+i*.032,.415,.006,.006);
  // Facades use local +Z toward the corridor; x is right to an observer in front.
  const doors=[];
  function pane(g,a,b,lower,wash){
    const x=(a+b)/2,w=b-a-.031;
    box(g,wash?'frosted':'glass',x,.73,.0,w,1.39,.018);
    box(g,'glass',x,1.77,.0,w,.66,.018);
    box(g,'glass',x,2.415,.0,w,.426,.016);
  }
  function room(id,a,b,doorX,side,band,source){
    const mid=(a+b)/2,span=b-a,min=-span/2,max=span/2;
    const g=item('room-'+id,mid,nearV,0,P,source), dw=.89, redW=id==='03'?.53:.35;
    const redX=doorX+side*(dw/2+redW/2+.035), l=doorX-dw/2,r=doorX+dw/2;
    const direct=[min,l,r,redX-redW/2,redX+redW/2,max].sort((x,y)=>x-y);
    for(let i=0;i<direct.length-1;i++){
      const p=direct[i],q=direct[i+1],x=(p+q)/2;if(q-p<.08)continue;
      if(Math.abs(x-doorX)<dw/2)continue;
      if(Math.abs(x-redX)<redW/2){
        box(g,'red',x,1.035,.0,q-p-.016,2.032,.03);
        if(id!=='03'){box(g,'cream',x,1.105,.024,q-p-.043,.093,.013);box(g,'navy',x,1.138,.034,q-p-.047,.025,.007);}
        box(g,'glass',x,2.412,.0,q-p-.016,.435,.016);
      } else pane(g,p,q,0,true);
    }
    box(g,'glass',doorX,2.416,.0,dw-.046,.435,.016);
    box(g,'frosted',doorX,.739,.006,dw-.068,1.405,.026);
    box(g,'glass',doorX,1.76,.006,dw-.068,.60,.022);
    box(g,band,doorX,1.474,.024,dw-.07,.088,.005);
    // 2833: little pale unreadable strip on ROOM 02 only.
    if(id==='02')box(g,'cream',doorX+.011,1.474,.030,.142,.046,.004);
    words(g,'ROOM '+id,doorX-.045,1.368,.027,.298,.047,'black');
    for(const x of [l,r])box(g,'bright',x,1.043,.009,.042,2.085,.065);
    for(const y of [.050,2.078])box(g,'bright',doorX,y,.009,dw,.062,.061);
    const handleX=doorX+(id==='03'?-1:1)*(.348);
    cyl(g,'steel',handleX,1.055,.077,.013,.43);for(const y of [.90,1.21])box(g,'bright',handleX,y,.047,.026,.034,.081);
    for(const x of [...new Set(direct.map(v=>+v.toFixed(3)))])box(g,'steel',x,H/2,.006,.036,H,.061);
    for(const y of [.032,2.165,H-.029])box(g,'steel',0,y,.006,span,.044,.06);
    box(g,'steel',doorX,2.378,.037,.12,.164,.021);box(g,'cream',doorX,2.378,.051,.094,.135,.008);
    doors.push({id,u:mid-doorX,v:nearV});
  }
  // P2832/33 red is to doorway's right, P2834 red is to its left, with a green strip.
  room('01',9.18,12.08,-.02, 1,'dark','2832');
  room('02',12.40,15.52,-.45, 1,'dark','2833');
  room('03',15.85,18.90, .66,-1,'green','2834');
  // Fixed fluted glazing at the six-building arrow. No room interior is invented.
  const fixed=item('fluted-glazing',20.27,nearV,0,P,'2830,2831');
  for(const x of [-.575,.575]){
    box(fixed,'glass',x,H/2,0,1.115,H-.07,.032);
    box(fixed,'frosted',x,1.03,.021,1.10,1.20,.010);
    for(let i=-12;i<13;i++)box(fixed,'mint',x+i*.044,1.03,.030,.008,1.19,.005);
  }
  for(const x of [-1.15,0,1.15])box(fixed,'steel',x,H/2,.018,.042,H,.08);
  for(const y of [.030,2.15,H-.025])box(fixed,'steel',0,y,.017,2.30,.055,.08);
  function steelDoor(g,dx,width,side,ps=false){
    box(g,'dark',dx,1.06,0,width,2.12,.078);
    box(g,'midgray',dx,1.039,.045,width-.062,2.032,.022);
    const hx=dx+side*(width/2-.111);
    cyl(g,'steel',hx,.944,.063,.032,.020,P/2);box(g,'bright',hx-side*.029,.948,.082,.098,.016,.031);
    box(g,'steel',dx,1.62,.064,ps?.138:.083,.052,.010);
    if(ps)words(g,'PS',dx,1.62,.073,.077,.028,'cream');
  }
  const single=item('single-service-door',21.325,farV,0,0,'2829');
  steelDoor(single,0,.95,1);box(single,'wall',0,2.41,0,.952,.574,.085);
  const ps=item('double-service-door',22.68,nearV,0,P,'2828,2836');
  steelDoor(ps,-.44,.88,1);steelDoor(ps,.44,.88,-1,true);box(ps,'wall',0,2.41,0,1.76,.574,.085);
  // Six-building arrow is a marker, NOT a new navigable inter-building link.
  const arrow=item('direction-sign',19.005,nearV,0,P,'2830,2831');
  // Marker belongs on the opaque return, not across the glass. Add a modest backing at facing edge.
  box(arrow,'wall',0,1.42,.044,.41,.46,.041);
  box(arrow,'navy',0,1.52,.068,.228,.016,.008);
  box(arrow,'navy',-.088,1.543,.068,.085,.016,.008,0,0,.65);
  box(arrow,'navy',-.088,1.496,.068,.085,.016,.008,0,0,-.65);
  words(arrow,'6호관',0,1.375,.069,.199,.066,'navy');
  const ext=item('red-cylinder-by-fixed-glass',19.02,vNear+.19,0,P,'2830,2831');
  box(ext,'red',0,.033,0,.233,.065,.238);cyl(ext,'vivid',0,.208,0,.071,.290);
  cyl(ext,'red',0,.367,0,.045,.048);cyl(ext,'steel',0,.409,0,.022,.057);box(ext,'black',.027,.433,0,.095,.016,.023);
  const board=item('notice-board',14.48,farV,0,0,'2827,2835');
  box(board,'bright',0,1.47,.025,2.15,.91,.046);box(board,'cream',0,1.47,.052,2.099,.859,.014);
  box(board,'navy',0,1.84,.063,2.098,.114,.006);
  const hf=item('end-wall-cabinet',23.30,farV,0,0,'2828,2829');
  box(hf,'bright',0,.854,.033,.65,1.105,.048);box(hf,'midgray',0,.728,.066,.599,.818,.019);
  box(hf,'steel',0,1.271,.067,.592,.221,.021);cyl(hf,'red',-.111,1.272,.09,.072,.033,P/2);
  cyl(hf,'vivid',.070,1.272,.09,.034,.032,P/2);box(hf,'cream',.16,.985,.078,.128,.085,.008);
  box(hf,'red',0,2.14,.025,.101,.100,.021);box(hf,'cream',0,2.14,.038,.032,.066,.006);
  function endPortal(id,u,smaller){
    const g=item(id,u,vc,0,-P/2,'2828');
    const d=smaller?1.54:1.75;
    for(const j of [-1,1]){
      const x=j*d/4;
      box(g,'glass',x,1.05,-.015,d/2-.045,2.01,.026);
      for(const y of [.055,2.065])box(g,'bright',x,y,0,d/2,.085,.081);
      box(g,'bright',j*d/2,1.055,0,.06,2.11,.08);box(g,'bright',j*.027,1.055,0,.050,2.11,.079);
      cyl(g,'steel',j*.076,1.02,.069,.014,.351);for(const y of [.90,1.14])box(g,'bright',j*.076,y,.037,.023,.021,.076);
    }
    for(const j of [-1,1])box(g,'wall',j*(W/4+d/4),H/2,-.012,(W-d)/2,H,.084);
    box(g,'glass',0,2.278,-.005,d-.04,.324,.027);box(g,'steel',0,2.473,.008,d,.058,.083);
    box(g,'dark',0,2.590,-.008,d,.206,.080);
    if(!smaller){box(g,'steel',0,2.498,.056,.237,.171,.039);box(g,'green',0,2.498,.082,.214,.150,.02);}
    // Static glass crossing is intentionally not advertised as a real building link.
    bbox(u,vc,.12,W,2.7);
  }
  endPortal('end-glass-door-primary',24.86,false);endPortal('end-glass-door-distal',26.72,true);
  // Original photo 2837: gray ATM with golden canopy; the white/red terminal is a *separate* object.
  // The registered kiosk is kept in place. Its black screen overlays the existing cyan model screen.
  const kg=item('kiosk-front-detail',7.415,-4.02,0,-P/2,'2837');
  box(kg,'monitor',0,1.17,.008,.282,.445,.012);box(kg,'red',0,1.514,-.097,.379,.049,.22);
  box(kg,'steel',-.055,.853,.008,.11,.010,.009);box(kg,'black',.071,.816,.008,.063,.023,.009);
  const [atmU,atmV]=atmMouth.atm;
  const am=item('kb-atm',atmU,atmV,0,-P/2,'2837');
  box(am,'black',0,.046,0,.771,.092,.579);box(am,'steel',0,.448,0,.758,.727,.560);
  box(am,'pewter',0,.473,.287,.666,.658,.022);box(am,'yellow',0,.822,.288,.684,.041,.023);
  box(am,'dark',0,1.256,-.184,.743,.832,.197);
  for(const x of [-.367,.367]){
    box(am,'dark',x,1.190,-.002,.061,.795,.514);box(am,'yellow',x,1.673,-.019,.061,.372,.555);
  }
  box(am,'yellow',0,1.894,-.018,.806,.112,.60);box(am,'dark',0,1.806,.273,.721,.148,.029);
  words(am,'KB 국민은행',0,1.808,.290,.585,.074,'cream');
  box(am,'black',0,1.519,.008,.602,.177,.080);box(am,'lcd',-.10,1.520,.054,.202,.095,.008);
  box(am,'dark',0,1.239,.170,.600,.363,.061,-.105);
  box(am,'lcd',-.069,1.275,.208,.267,.181,.016,-.105);box(am,'blue',-.069,1.23,.219,.228,.029,.006,-.105);
  box(am,'black',.177,1.265,.210,.119,.06,.011);
  box(am,'pewter',0,.944,.167,.620,.110,.247,-.14);
  box(am,'dark',0,.991,.268,.517,.047,.140,-.14);
  box(am,'black',-.065,.978,.296,.179,.038,.045,-.14);
  for(let j=0;j<3;j++)for(let i=0;i<3;i++)box(am,'steel',.108+i*.032,1.019-j*.008,.225+j*.032,.022,.008,.018);
  bbox(atmU,atmV,.611,.797,1.96);

  // Keep the review bay walkable *within itself*. No validated collision or portal is opened.
  level.plan.rects.push([start,vNear,stop,vFar]);
  for(const b of solids)level.plan.blocks.push(b);
  for(const [g,b] of buckets)for(const [mat,buf] of b){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(buf.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(buf.n,3));
    geo.setIndex(buf.i);geo.computeBoundingSphere();const mesh=new T.Mesh(geo,material[mat]);
    mesh.name=g.name+'/'+mat;mesh.userData.estimate=true;g.add(mesh);
  }
  fixH8AtmMouth(T,level);
  addH8FoyerShellB(T,level);
  unit.dispose();circ.dispose();
  return root;
}
