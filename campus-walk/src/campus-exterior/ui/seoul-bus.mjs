import {BoxGeometry,CanvasTexture,Color,CylinderGeometry,DoubleSide,Float32BufferAttribute,Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,SRGBColorSpace,TorusGeometry,Vector3} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Route 160 at 고척스카이돔·동양미래대·성심병원. One small shared sheet for
// the matrix displays, fleet markings and route boards on both flanks.
function lettering(body){
 const sheet=document.createElement('canvas'),pieces=[];
 sheet.width=1024;sheet.height=512;
 const ctx=sheet.getContext('2d'),dark='#111922',white='#f2f4ef',blue='#1a62b6';
 ctx.textBaseline='middle';ctx.textAlign='center';
 function rect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
 function text(color,x,y,size,w,label){
  ctx.fillStyle=color;ctx.font='900 '+size+'px "Malgun Gothic",Arial,sans-serif';
  ctx.fillText(label,x,y,w);
 }
 function label(u,v,w,h,x,y,z,width,height,yaw=0){
  const g=new PlaneGeometry(width,height),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(u+1+uv.getX(i)*(w-2))/1024,1-(v+1+(1-uv.getY(i))*(h-2))/512);
  pieces.push(g.rotateY(yaw).translate(x,y,z));
 }
 rect(dark,0,0,1024,133);
 text('#e0ff78',124,71,137,226,'160');
 text('#ffb85d',422,69,84,330,'도봉산역');
 text('#d9ff89',658,68,82,110,'↔');
 text('#d9ff89',860,69,94,290,'온수동');
 for(let x=0;x<1024;x+=5)rect('#10181966',x,0,1,133);
 for(let y=0;y<133;y+=5)rect('#10181966',0,y,1024,1);
 const east=Math.PI/2;
 label(0,0,1024,133,5.467,2.674,0,2.164,.32,east);
 label(0,0,1024,133,-5.478,2.529,0,1.782,.281,-east);
 rect(white,0,141,722,110);
 text(blue,94,201,102,175,'160');
 text('#213651',447,187,49,504,'도봉산역   ·   영등포역   ·   온수동');
 text('#465775',447,228,22,502,'Dobongsan Stn.       Yeongdeungpo Stn.          Onsu-dong');
 rect(white,732,141,164,191);
 text(blue,815,249,191,145,'B');
 rect('#ecad37',0,265,275,98);
 text(dark,138,286,33,249,'서울  70  사');
 text(dark,138,335,59,247,'0 1 6 0');
 label(0,265,275,98,5.51,.401,0,.438,.183,east);
 label(0,265,275,98,-5.508,.519,0,.438,.183,-east);
 text(white,476,295,55,342,'서울교통네트웍');
 text(white,114,417,97,215,'160');
 text('#ffd45d',466,412,62,351,'천연가스버스');
 text(white,503,481,50,937,'함께·안심·편리한  서울시내버스');
 label(1,367,230,91,5.499,1.03,.843,.402,.173,east);
 label(282,369,375,77,5.499,1.035,-.68,.517,.114,east);
 label(292,264,374,67,-5.499,1.045,0,.961,.169,-east);
 for(const s of [1,-1]){
  const yaw=s>0?0:Math.PI;
  label(0,0,1024,133,2.894,2.319,s*1.25,1.23,.211,yaw);
  label(0,141,722,110,2.696,1.151,s*1.255,1.802,.251,yaw);
  label(731,141,165,191,1.279,.818,s*1.25,.824,.929,yaw);
  label(292,264,374,67,-4.674,1.426,s*1.25,1.032,.155,yaw);
  label(0,448,1024,64,2.124,2.827,s*1.247,3.197,.135,yaw);
 }
 const map=new CanvasTexture(sheet);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const signs=new Mesh(mergeGeometries(pieces),new MeshBasicMaterial({map,alphaTest:.4}));
 signs.name='160 · 행선지';body.add(signs);
}

// Metres, +X forward, +Z kerb side. The axle spacing and front overhang
// follow the 10,995 mm low-floor city bus, with the tyres resting at y=0.
export function createSeoulBus(detailedInterior=false){
 const body=new Group(),wheels=[],doors=[];
 body.name='서울 간선 160';
 const radius=.465,front=3.1375,rear=-2.2625;
 const paint=0x1d65ba,rubber=0x161c24,edge=0x313d46,alloy=0xabb3b3,
  trim=0xcad3d5,ochre=0xe4ab48,seat=0x276382,pi=Math.PI;
 const metal=new MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.14});
 const glass=new MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.56,roughness:.18,metalness:.16,depthWrite:false,side:DoubleSide});
 glass.forceSinglePass=true;
 const lamps=new MeshBasicMaterial({vertexColors:true});
 const brake=new MeshBasicMaterial({color:0x931f24});
 const parts=[],windows=[],lights=[];
 function add(g,color,x,y,z,batch=parts){
  const geo=g.index?g.toNonIndexed():g,c=new Color(color),n=geo.attributes.position.count;
  const colors=new Float32Array(n*3);
  for(let i=0;i<n;i++)c.toArray(colors,i*3);
  geo.setAttribute('color',new Float32BufferAttribute(colors,3));
  batch.push(geo.translate(x,y,z));
 }
 function box(color,x,y,z,w,h,d,r=0,batch=parts){
  add(r?new RoundedBoxGeometry(w,h,d,r<.1?1:2,r):new BoxGeometry(w,h,d),color,x,y,z,batch);
 }
 function rod(color,x,y,z,X,Y,Z,r,batch=parts){
  const v=new Vector3(X-x,Y-y,Z-z),g=new CylinderGeometry(r,r,v.length(),7);
  g.rotateZ(-Math.atan2(v.x,Math.hypot(v.y,v.z)));
  g.rotateX(Math.atan2(v.z,v.y));
  add(g,color,(x+X)/2,(y+Y)/2,(z+Z)/2,batch);
 }
 function mesh(name,batch,mat=metal,parent=body){
  const item=new Mesh(mergeGeometries(batch),mat);
  item.name=name;parent.add(item);return item;
 }
 // Belly, gangway, saloon ceiling and the two roof fairings.
 box(0x222832,0,.414,0,10.58,.285,1.453);
 box(0x575f61,0,.533,0,10.69,.085,1.475);
 for(const [a,b] of [[-5.345,rear-.574],[rear+.574,front-.574],[front+.574,5.345]])
  box(0x575f61,(a+b)/2,.533,0,b-a,.085,2.392);
 box(0xa19d91,0,2.644,0,10.65,.058,2.399);
 box(paint,0,2.84,0,10.91,.344,2.49,.154);
 box(paint,3.169,3.089,0,4.1,.613,2.291,.279);
 box(0xbec6c5,-2.193,3.03,0,4.686,.345,1.862,.144);
 box(0x596677,-.356,3.018,0,.463,.178,2.012,.067);
 for(const x of [-3.74,-2.67,-1.6]){
  add(new CylinderGeometry(.432,.432,.023,24),0x4d575b,x,3.203,0);
  for(let k=-4;k<=4;k++)box(alloy,x+.09*k,3.219,0,.029,.012,2*Math.sqrt(.18-.0081*k*k));
 }
 for(const s of [1,-1]){
  box(paint,0,2.791,1.174*s,10.622,.228,.142);
  box(rubber,0,2.641,1.211*s,10.617,.064,.066);
  box(0x25528b,3.123,3.055,1.144*s,3.651,.018,.014);
  for(let j=0;j<17;j++)box(0x506173,-4.138+.073*j,3.064,.931*s,.033,.114,.012);
  // Fixed sash, lower sliding lights and rubber joins.
  function window(x,X,H=1.3,split=true){
   const w=X-x,m=(x+X)/2;
   box(rubber,m,H-.019,s*1.208,w,.057,.073);
   for(const u of [x,X])box(rubber,u,(2.637+H)/2,s*1.207,.066,2.678-H,.072);
   box(0x284756,m,(2.614+H)/2,s*1.213,w-.051,2.614-H,.014,0,windows);
   if(split){
    box(edge,m,1.932,s*1.229,w-.042,.038,.04);
    box(edge,m,1.611,s*1.229,.048,.632,.04);
    box(alloy,m+.049,1.802,s*1.249,.073,.039,.022);
   }
  }
  for(const [x,X] of [[-5.243,-3.49],[-3.49,-1.911],[-1.911,-.886],[.482,2.103],[2.103,3.704]])window(x,X);
  if(s<0){window(-.886,.482);window(3.704,5.246,1.186);}
  else box(edge,-.202,2.46,1.208,1.356,.356,.069);
  box(rubber,2.894,2.319,s*1.217,1.268,.256,.061);
  // Taper the steel skirt to the curve of the wheel opening.
  function skirt(a,b,low){
   box(paint,(a+b)/2,(low+1.29)/2,s*1.164,b-a,1.29-low,.162);
   if(low<.4)box(edge,(a+b)/2,low+.044,s*1.232,b-a,.06,.036);
  }
  skirt(-5.301,rear-.574,.288);skirt(rear+.574,-.873,.271);skirt(.469,front-.574,.271);
  if(s<0){skirt(-.873,.469,.271);skirt(front+.574,5.31,.289);}
  for(const x of [rear,front]){
   const arc=new BoxGeometry(1.148,1,.162,16,1,1),a=arc.attributes.position;
   for(let k=0;k<a.count;k++){
    const t=a.getX(k)/.574*pi/2;
    a.setXYZ(k,Math.sin(t)*.574,a.getY(k)>0?1.29:.454+.576*Math.cos(t),a.getZ(k));
   }
   arc.computeVertexNormals();add(arc,paint,x,0,1.164*s);
   add(new TorusGeometry(.562,.033,5,20,pi),rubber,x,.449,1.227*s);
   box(rubber,x,.68,.81*s,1.137,.799,.132);
   box(edge,x-.476,.285,1.037*s,.041,.22,.345);
  }
  for(const x of [-4.78,-3.623]){
   box(0x17477b,x,.794,1.246*s,.87,.65,.01);
   for(let i=0;i<14;i++)box(0x4278ab,x,.5+i*.045,1.25*s,.873,.017,.016);
   box(0x172837,x,.394,1.249*s,.147,.046,.015);
  }
  for(const x of [-5.13,-1.335,2.21]){
   box(0xff9436,x,.558,1.252*s,.104,.061,.019,0,lights);
   box(0x173c61,x-.065,.805,1.246*s,.012,.929,.009);
  }
  // Interior railings and hanging straps visible through the glazing.
  for(let i=0;i<6;i++){
   const x=-4.19+1.627*i;
   if(detailedInterior)box(0xf8fcff,x,2.587,s*.357,.499,.036,.154,.017,lights);
   else box(0xf9f6dc,x,2.604,s*.676,1.32,.025,.063,0,lights);
  }
  if(detailedInterior)continue;
  rod(ochre,-4.72,2.352,.533*s,3.622,2.352,.533*s,.024);
  for(const x of [-4.5,-2.71,-1.022,.615,2.15,3.592])rod(ochre,x,.562,.529*s,x,2.623,.529*s,.022);
  for(let i=0;i<10;i++){
   const x=-4.14+.768*i;
   box(rubber,x,2.253,.534*s,.03,.171,.023);
   add(new TorusGeometry(.073,.011,3,8),0xe0d8be,x,2.1,.534*s);
  }
  for(const x of [-4.618,-3.836,-2.944,-2.151,-1.38,.99,1.773,2.57,3.321]){
   const y=(x< -1.72||x>2.27)?1.201:.95;
   box(seat,x,y,.875*s,.467,.107,.487);
   box(seat,x-.188,y+.289,.875*s,.101,.572,.48);
   box(x< -1.72?ochre:0x74b2c6,x-.188,y+.577,.875*s,.126,.06,.48);
   box(edge,x,(y+.52)/2,.875*s,.128,y-.52,.159);
  }
 }
 // The clear front screen fits into the curved blue corner posts.
 for(const s of [-1,1]){
  box(paint,5.309*s,.771,0,.371,1.054,2.481,.142);
  box(0x323c4a,5.35*s,.354,0,.295,.211,2.464,.097);
  for(const z of [-1.138,1.138])box(paint,5.303*s,1.96,z,.32,1.926,.203,.087);
  box(rubber,5.411*s,2.632,0,.107,.486,2.245,.047);
  for(const z of [-1.088,1.088]){
   box(0xec8a23,5.363*s,2.95,z,.104,.077,.085,.023,lights);
   box(rubber,5.436*s,1.846,z,.07,1.29,.065);
  }
  box(0x315569,5.432*s,1.84,0,.023,1.24,2.152,0,windows);
  box(rubber,5.454*s,1.246,0,.061,.055,2.146);
  box(edge,5.447*s,2.446,0,.036,.057,2.142);
  // Near and far mirrors with dual convex lenses.
  rod(edge,5.041,2.632,s*1.204,5.369,2.632,s*1.417,.027);
  rod(edge,5.369,2.632,s*1.417,5.414,2.18,s*1.452,.019);
  box(rubber,5.421,2.149,1.45*s,.135,.414,.234,.053);
  box(0xa2babf,5.351,2.172,1.45*s,.012,.319,.187);
  box(edge,5.345,2.077,1.45*s,.014,.025,.212);
  for(const off of [0,.031])rod(rubber,5.49,1.193,s*(.62+off),5.488,1.714,s*(.213+off),.012);
  rod(edge,5.486,1.391,s*.223,5.48,2.121,s*.167,.017);
  for(const [h,z,w] of [[.61,.994,.417],[.86,1.041,.321]]){
   const lens=(x,width,height,depth,color,batch)=>{
    const g=new BoxGeometry(depth,height,width),v=g.attributes.position;
    for(let i=0;i<v.count;i++)if(v.getZ(i)*s<0)v.setZ(i,v.getZ(i)+s*v.getY(i)*.53);
    g.computeVertexNormals();add(g,color,x,h,z*s,batch);
   };
   lens(5.457,w,.252,.109,edge,parts);
   lens(5.514,w-.028,.211,.01,alloy,parts);
   add(new CylinderGeometry(.078,.078,.014,12).rotateZ(pi/2),0xf6f4da,5.52,h,(z-.013)*s,lights);
   box(0xee9a2c,5.523,h,1.159*s,.017,.205,.039,0,lights);
   box(0x80302e,-5.473,h,1.022*s,.078,.226,.245,.038);
   box(h>.7?0xffb433:0xcc271f,-5.515,h,1.022*s,.015,.155,.197,0,lights);
  }
 }
 box(rubber,5.494,.406,0,.025,.226,.51);
 box(trim,5.501,.761,0,.025,.043,1.262);
 box(edge,5.513,.761,0,.02,.139,.235,.008);
 box(trim,5.526,.761,0,.019,.064,.152);
 box(paint,-5.348,1.255,0,.245,.461,2.226);
 for(let i=0;i<7;i++)box(edge,-5.496,.607+i*.042,0,.021,.017,1.644);
 const stop=[-1,1].map(s=>new BoxGeometry(.022,.172,.201).translate(-5.519,1.036,1.026*s));
 stop.push(new BoxGeometry(.022,.063,.641).translate(-5.441,2.893,0));
 mesh('제동등',stop,brake);
 box(0x282e33,5.071,1.207,-.317,.574,.231,1.487,.101);
 box(0x151c22,4.009,1.305,-.632,.142,.865,.578,.064);
 box(0x262b31,4.249,.931,-.632,.571,.133,.578);
 rod(edge,4.881,.823,-.638,4.727,1.373,-.638,.064);
 add(new TorusGeometry(.209,.022,6,24).rotateX(pi/2).rotateZ(.42),0x151b20,4.72,1.388,-.638);
 box(0x363c41,3.806,1.469,-.519,.057,1.758,1.319);
 box(0x253533,4.324,1.132,.171,.15,1.187,.179);
 box(edge,4.324,1.757,.171,.285,.27,.293);
 box(0x6dc5bc,4.324,1.757,.323,.236,.166,.013,0,lights);
 // Front leaves swing inwards. The centre exit slides out along the flank.
 for(const [centre,width] of [[4.464,1.482],[-.202,1.333]]){
  const h=centre>0?2.297:2.006,half=width/2;
  box(alloy,centre,.334,1.098,width,.08,.338);
  box(ochre,centre,.377,1.134,width-.07,.017,.243);
  box(rubber,centre,h+.398,1.194,width,.069,.091);
  for(const side of [-1,1]){
   const leaf=new Group(),solid=[],panes=[],x=centre+side*half/2;
   for(const a of [-1,1]){
    box(edge,a*(half-.061)/2,h/2,0,.06,h,.076,0,solid);
    box(centre>0?paint:edge,0,h/2+a*(h/2-.055),0,half-.08,.11,.072,0,solid);
   }
   box(0x224351,0,h/2,0,half-.104,h-.207,.017,0,panes);
   rod(0xc65038,side*.13,.446,-.047,side*.13,1.654,-.047,.023,solid);
   box(0x96c4ae,0,h-.292,.014,half-.19,.151,.011,0,solid);
   mesh('출입문',solid,metal,leaf);mesh('출입문 유리',panes,glass,leaf);
   leaf.position.set(x,.378,1.21);body.add(leaf);doors.push({leaf,x,travel:half*side,front:centre>0});
  }
 }
 function setDoors(t){
  for(const {leaf,x,travel,front} of doors){
   if(front){
    leaf.rotation.y=-Math.sign(travel)*t*pi/2;
    leaf.position.x=x+travel*(1-Math.cos(leaf.rotation.y))/2;
    leaf.position.z=1.21+travel*Math.sin(leaf.rotation.y)/2;
   }else{
    leaf.position.z=1.21+.142*Math.min(1,t*5);
    leaf.position.x=x+travel*Math.max(0,(t-.2)/.8);
   }
  }
 }
 mesh('160 · 차체',parts).receiveShadow=true;
 mesh('160 · 창유리',windows,glass);mesh('160 · 차폭등',lights,lamps);
 lettering(body);
 for(const axle of [front,rear]){
  const rim=[];
  const disc=(color,r,z,d,n=32)=>add(new CylinderGeometry(r,r,d,n).rotateX(pi/2),color,0,0,z,rim);
  disc(0x1c2023,radius,0,.257);
  add(new TorusGeometry(.376,.078,8,32),0x282828,0,0,.091,rim);
  disc(0x111416,.308,.144,.046);
  disc(axle===front?0x879092:0x424750,.287,.164,.026);
  add(new TorusGeometry(.289,.016,5,32),alloy,0,0,.181,rim);
  disc(0x60686b,.151,.185,.034);disc(edge,.099,.211,.047);
  for(let i=0;i<10;i++){
   const x=Math.sin(i*pi/5),y=Math.cos(i*pi/5);
   add(new CylinderGeometry(.038,.038,.011,9).rotateX(pi/2),0x1e2425,x*.219,y*.219,.181,rim);
   add(new CylinderGeometry(.017,.017,.033,6).rotateX(pi/2),trim,x*.125,y*.125,.214,rim);
  }
  const wheel=new Mesh(mergeGeometries(rim),metal);wheel.receiveShadow=true;
  for(const side of [-1,1]){
   const hub=new Group(),tire=wheel.clone();if(side<0)tire.rotation.y=pi;
   hub.position.set(axle,radius,side*1.019);hub.add(tire);body.add(hub);wheels.push(hub);
  }
 }
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=96;
 const c=canvas.getContext('2d');
 c.filter='blur(7px)';c.fillStyle='#161822c4';c.fillRect(19,20,218,56);
 const shade=new Mesh(new PlaneGeometry(12.56,3.9),new MeshBasicMaterial({map:new CanvasTexture(canvas),transparent:true,depthWrite:false}));
 shade.rotation.x=-pi/2;shade.position.y=.039;body.add(shade);
 return {body,wheels,radius,brake,setDoors};
}
