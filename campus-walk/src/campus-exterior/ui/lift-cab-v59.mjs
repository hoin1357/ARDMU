import {BoxGeometry,CanvasTexture,Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,RingGeometry,SRGBColorSpace} from 'three';
import {details} from './detail-kit-v58.mjs';
import {glaze} from './glass-v59.mjs';

const steel=0x9b9a94,edge=0x575b5b,light=0xd1d0c9,ink=0x242b30,paper=0xf6f4e8,blue=0x1d4278,red=0xc23d3d;
const front=Math.PI;
const pane=new MeshStandardMaterial();

// The daytime floor keys share their geometry and print atlas with the
// whole panel. Slip a night-only faceplate over them, including both keys.
let closeMap;
function closeKey(group,x){
 if(!closeMap){
  const print=document.createElement('canvas');print.width=print.height=256;
  const c=print.getContext('2d');
  const rim=c.createLinearGradient(0,0,70,256);
  for(const [p,col] of [[0,'#e0e4e4'],[.48,'#747e85'],[.7,'#333b41'],[1,'#a4abad']])rim.addColorStop(p,col);
  c.fillStyle=rim;c.fillRect(0,0,256,256);
  c.fillStyle='#12171c';c.fillRect(9,9,238,238);
  c.strokeStyle=c.fillStyle='#ffe0a3';c.lineWidth=5;
  c.shadowBlur=11;c.shadowColor='#ff9d32';c.strokeRect(19,19,218,218);
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(128+side*65,56);c.lineTo(128+side*14,94);
   c.lineTo(128+side*65,132);c.fill();
  }
  c.fillRect(124,54,8,80);
  c.font='bold 54px "Malgun Gothic",sans-serif';c.textAlign='center';c.fillText('닫힘',128,203);
  closeMap=new CanvasTexture(print);closeMap.colorSpace=SRGBColorSpace;closeMap.anisotropy=4;
 }
 const steel=new MeshStandardMaterial({color:0x677078,roughness:.42});
 const plate=new Mesh(new BoxGeometry(.254,.626,.03),steel);
 plate.position.set(x,1.088,-.196);group.add(plate);
 // Angle the face inward so the button is legible near the sill as well.
 const socket=new Mesh(new BoxGeometry(.228,.23,.092),steel);
 socket.position.set(x,1.245,-.204);socket.rotation.y=front-.29;group.add(socket);
 const key=new Mesh(new PlaneGeometry(.226,.228),new MeshBasicMaterial({map:closeMap}));
 key.position.z=.047;socket.add(key);
 return key;
}

// Night-only details sit over the surveyed call button and the existing
// panel glass. Keep them independent of the campus lettering atlas.
export function nightIndicators(s){
 const group=new Group(),six=s.id==='h6-main',w=s.width/2,r=Math.max(1.65,s.width+.56)/2;
 s.group.add(group);
 group.button=closeKey(group,-(w+r)/2);
 const call=new Mesh(new RingGeometry(.029,.033,24),new MeshBasicMaterial({color:0xffb258}));
 if(six){call.position.set(.89,1.048,.106);call.scale.setScalar(.5);}
 else call.position.set(w+.185,1.116,.059);
 call.visible=false;group.call=call;group.add(call);
 const slit=document.createElement('canvas');slit.width=128;slit.height=8;
 const pen=slit.getContext('2d'),fade=pen.createLinearGradient(0,0,128,0);
 for(const [x,a] of [[0,0],[.42,.13],[.486,.26],[.5,.94],[.514,.26],[.58,.13],[1,0]])
  fade.addColorStop(x,'rgba(255,255,255,'+a+')');
 pen.fillStyle=fade;pen.fillRect(0,0,128,8);
 const seam=new Mesh(new PlaneGeometry(.16,s.height-.035),new MeshBasicMaterial({
  color:six?0xb9ddff:0x98c0ce,map:new CanvasTexture(slit),transparent:true,depthWrite:false
 }));
 seam.position.set(0,s.height/2,-.038);group.seam=seam;group.add(seam);
 const display=document.createElement('canvas');display.width=128;display.height=256;
 const ctx=display.getContext('2d'),map=new CanvasTexture(display);map.colorSpace=SRGBColorSpace;
 const led=new Mesh(new PlaneGeometry(.111,.229),new MeshBasicMaterial({map}));
 led.position.set(-(w+r)/2,1.864,-.185);led.rotation.y=front;led.visible=false;group.add(led);
 group.level=n=>{
  led.visible=n!==null;
  if(!led.visible)return;
  ctx.fillStyle='#11161b';ctx.fillRect(0,0,128,256);
  ctx.fillStyle='#ff9a46';ctx.shadowColor='#fe6323';ctx.shadowBlur=9;
  ctx.textAlign='center';ctx.font='bold 70px sans-serif';ctx.fillText(six||s.id==='h4-6'?'▼':'▲',64,88);
  ctx.font='bold 106px monospace';ctx.fillText(n,64,209,103);map.needsUpdate=true;
 };
 group.updateMatrixWorld(true);
 return group;
}
function glass(group,x,X,z,y,Y){
 const mesh=new Mesh(new BoxGeometry(X-x,Y-y,.016),pane);
 mesh.position.set((x+X)/2,(y+Y)/2,z);
 group.add(glaze(mesh,.14));
}

// V11 00:00–12. A field of interlocking rosettes is printed on the
// stainless panels. One local drawing serves both the WebGL and 2D views.
let rosettes;
function print(group,x,y,z,a,w,h){
 if(!rosettes){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d'),s=512/10;
  c.strokeStyle='#777571';c.lineWidth=s*.09;c.fillStyle='#504f50';
  for(let j=0;j<=30;j++)for(let i=0;i<=10;i++){
   c.save();c.translate(s*(i+(j%2)*.5),j*512/30);c.scale(1,.4);
   c.beginPath();c.arc(0,0,s*.426,0,2*Math.PI);c.stroke();
   c.beginPath();
   for(let p=0;p<12;p++){
    const r=s*(p%2?.119:.272),u=p*Math.PI/6;
    c.lineTo(r*Math.cos(u),r*Math.sin(u));
   }
   c.fill();c.restore();
  }
  const map=new CanvasTexture(canvas);map.flipY=false;map.colorSpace=SRGBColorSpace;
  rosettes=new MeshBasicMaterial({map,alphaTest:.41});
 }
 const m=new Mesh(new PlaneGeometry(w,h),rosettes);
 m.rotation.y=a;m.position.set(x,y,z);m.userData.dmuLettering=true;
 group.add(m);
}

// All cabin coordinates are relative to the sill, looking in from the lobby.
export function buildCab(group,stop){
 const {width,height:h,depth:d,callSide=1}=stop;
 const w=width/2,r=Math.max(1.65,width+.56)/2,top=h+.13;
 const eight=stop.id.startsWith('h8-'),panorama=stop.glass;
 const number=String(stop.from??'').match(/(\d+)층/)?.[1]||'1';
 const target=String(stop.to??'').match(/(\d+)층/)?.[1];
 const arrow=Number(number)>1?'▼':'▲';
 // Share the campus lettering atlas, but keep the mesh in cabin space.
 let model=group;while(model.parent)model=model.parent;
 function fittings(parent){
  const kit=details(model,null);
  parent.add(kit.group);kit.group.matrix.identity();kit.group.name='Lift '+stop.id;
  return kit;
 }
 const {box,sign,finish}=fittings(group);
 box(0x938c80,-r,r,-d,-.086,-.035,.002);
 box(edge,-w,w,-.105,.055,-.017,.006);
 for(let i=0;i<5;i++)box(light,-w,w,-.099+.03*i,-.086+.03*i,.006,.009);
 // Recessed luminous ceiling, ventilation slots and perimeter trims.
 box(ink,-r,r,-d,-.083,top,top+.038);
 for(let j=0;j<4;j++)box(steel,-.066,.066,-.36-.035*j,-.34-.035*j,top-.012,top);
 for(const side of [-1,1]){
  const x=side*r/2;
  box(0xfaf7ea,x-r/2+.089,x+r/2-.089,-d+.07,-.18,top-.012,top);
 }
 for(const side of [-1,1]){
  const x=side*r,inner=x-side*.014,hand=x-side*.072;
  box(steel,x-.02,x+.02,-d-.035,-.08,0,top);
  box(edge,x-.026,x+.026,-d,-.08,0,.089);
  box(edge,x-.027,x+.027,-d,-.08,top-.06,top);
  box(edge,x-.022,x+.022,-d/2-.035,-d/2-.025,.089,top-.06);
  if(eight)for(const z of [-.093,-d/2-.044])
   print(group,x-side*.022,top/2,-d/4+z+.023,-side*front/2,d/2-.102,top-.18);
  box(light,hand-.021,hand+.021,-d+.117,-.266,.841,.881);
  for(const z of [-d+.2,-.339])
   box(edge,Math.min(hand,inner),Math.max(hand,inner),z-.018,z+.018,.844,.875);
  const X=side*(w+r)/2,b=(r-w)/2;
  // Existing door reveals run 65–165 mm into the car.
  box(steel,X-b,X+b,-.18,-.067,0,top);
  if(stop.frame!==false){
   const u=side*(w+.037);
   box(steel,u-.038,u+.038,-.07,.061,0,h+.081);
   box(edge,u-.015,u+.015,.061,.066,0,h+.081);
  }
 }
 box(edge,-w,w,-.18,-.062,h,top);
 if(stop.frame!==false)box(steel,-w,w,-.065,.061,h,h+.081);
 // V04 00:46: the lookout car has a view through the rear and front.
 if(panorama){
  glass(group,-r,r,-d,.08,top-.082);
  for(const y of [0,top-.085])box(steel,-r,r,-d-.017,-d+.02,y,y+.085);
 }else{
  box(steel,-r,r,-d-.039,-d,0,top);
  box(edge,-r,r,-d,-d+.021,0,.09);
  if(eight)for(const x of [-r/2,r/2])print(group,x,top/2,-d+.002,0,r-.013,top-.18);
  box(edge,-r*.69,r*.69,-d,-d+.031,.895,top-.31);
  box(0x9faeae,-r*.67,r*.67,-d+.031,-d+.037,.917,top-.333);
 }
 box(light,-r+.082,r-.082,-d+.045,-d+.085,.84,.882);
 for(const x of [-r*.68,r*.68])box(edge,x-.018,x+.018,-d,-d+.055,.848,.875);
 // The hall call station is omitted where the surveyed fixture remains.
 if(callSide){
  const x=callSide*(w+.185);
  box(edge,x-.066,x+.066,.008,.047,.952,1.507);
  box(steel,x-.058,x+.058,.047,.052,.962,1.249);
  sign(x,1.393,.054,0,.102,.173,arrow+'\n'+number,0xfa923c,ink);
  sign(x,1.116,.056,0,.066,.066,arrow,paper,edge);
 }
 // V11 00:01 and 00:07. When facing out, the floor controls are on
 // the right. The opposite panel carries the directory and a dark screen.
 const ctrl=-(w+r)/2,info=-ctrl;
 sign(ctrl,1.864,-.183,front,.111,.229,arrow+'\n'+number,0xff8a32,ink);
 if(eight)sign(ctrl,1.574,-.183,front,.125,.184,'OTIS\n1600 kg\n24 인승',ink,paper);
 box(ink,info-.11,info+.11,-.186,-.18,1.708,1.888);
 sign(info,1.633,-.187,front,.227,.046,'INFORMATION',paper,blue);
 const guide=eight?['3F   구내식당','2F   서점, 모닝글로리, 카페','1F   대강당, 국민은행','       CU편의점, 서브웨이','B1   주차장']:[stop.from,stop.to].filter(Boolean);
 if(guide.length)sign(info,1.509,-.187,front,.227,.198,guide.join('\n'),ink,paper);
 sign(info,1.389,-.187,front,.227,.04,'DONGYANG MIRAE',paper,blue);
 // The link between Hall 6 and Hall 8 has a 1F at both ends.
 const cross=target===number;
 const floors=cross?['6관','8관']:eight?['4','3','2','1','B1']:stop.glass?['6','5','4','3','2','1']:['4','3','2','1'];
 const next=cross?stop.to[0]+'관':target,here=cross?stop.from[0]+'관':number;
 const buttons=[];
 for(const [i,f] of floors.entries()){
  const y=1.331-i*.068,enabled=f===next||f===here;
  box(light,ctrl-.043,ctrl+.043,-.195,-.18,y-.031,y+.031);
  sign(ctrl,y,-.197,front,.078,.054,f,enabled?paper:0xa6a8aa,f===next?red:ink);
  if(enabled)buttons.push({y,command:f===next?'travel':'open'});
 }
 // Looking out of the car, cabin +X is to the left of the passenger.
 for(const dir of [1,-1]){
  const x=ctrl+dir*.058;
  box(light,x-.055,x+.055,-.195,-.18,.805,.918);
  sign(x,.862,-.197,front,.102,.101,dir>0?'◀│▶\n열림':'▶│◀\n닫힘',paper,dir>0?0x17604d:ink);
 }
 for(let i=0;i<5;i++)box(edge,ctrl-.033,ctrl+.033,-.184,-.18,.733+i*.012,.738+i*.012);
 finish();

 const leaves=[],moving=[];
 for(const side of [-1,1]){
  const leaf=new Group(),x=side*w/2;group.add(leaf);leaves.push(leaf);
  // Behind the lobby wall, forward of the control panel returns.
  leaf.position.z=-.05;
  const kit=fittings(leaf);
  if(panorama){
   glass(leaf,x-w/2,x+w/2,-.021,.06,h-.061);
   for(const u of [x-w/2+.015,x+w/2-.015])kit.box(edge,u-.015,u+.015,-.043,.004,0,h);
   for(const y of [0,h-.061])kit.box(edge,x-w/2,x+w/2,-.043,.004,y,y+.061);
  }else{
   kit.box(steel,x-w/2,x+w/2,-.043,.004,.01,h);
   kit.box(edge,side*.004-.005,side*.004+.005,-.046,.007,.01,h);
   if(eight){
    // V09 00:09. The same labels travel with the doors on both faces.
    for(const face of [-1,1]){
     const yaw=face>0?0:front,z=face>0?.009:-.048;
     print(leaf,x,h/2,z-face*.003,yaw,w-.014,h-.036);
     kit.sign(side*.083,1.748,z,yaw,.129,.032,'주  의',paper,red);
     kit.sign(side*.083,1.686,z,yaw,.129,.093,side>0?'':'⚠',ink,side>0?paper:0xf3d062);
     kit.sign(side*.083,1.625,z,yaw,.129,.032,side>0?'손대지 마세요':'기대면 추락 위험',paper,blue);
     if(side<0)continue;
     const mark=z+face*.0015;
     kit.box(ink,.061,.102,mark-.0003,mark+.0003,1.653,1.693);
     for(const [i,len] of [.019,.027,.031,.026].entries()){
      const u=.061+i*.011;
      kit.box(ink,u,u+.008,mark-.0003,mark+.0003,1.692,1.692+len);
     }
     kit.box(ink,.099,.112,mark-.0003,mark+.0003,1.668,1.698).rotation.z=-.57;
     kit.box(red,.016,.15,mark+face*.001-.0003,mark+face*.001+.0003,1.683,1.689).rotation.z=.56;
    }
   }
  }
  kit.finish();
  leaf.traverse(o=>{if(o.isMesh){
   o.userData.dmuMovingDoor=true;o.userData.dmuLiftLeaf=true;moving.push(o);
  }});
 }
 return {panelAt(u,y){
  if(Math.abs(u-ctrl)>.145)return;
  if(y>=.78&&y<=.943)return u>ctrl?'open':'close';
  if(Math.abs(u-ctrl)<.094)return buttons.find(b=>Math.abs(y-b.y)<=.034)?.command;
 },setOpen(t){
  for(const [i,leaf] of leaves.entries()){
   leaf.position.x=(i?1:-1)*w*t;
   // The glass tower has no opaque pocket beyond the outer jamb.
   // Clip its transparent span to the remaining opening.
   if(panorama)leaf.scale.x=Math.max(.0001,1-t);
  }
  return moving;
 }};
}
