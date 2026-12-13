import {BoxGeometry,CylinderGeometry,Group,Matrix4,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';
import {grid,h6,h8} from './survey-fit-v49.mjs';
import {makePortal} from './walk-world.js';
import {details} from './detail-kit-v58.mjs';
import {createWashroom} from './washroom-v60.mjs';

// Measured jambs from V27 (Hall 1), V14 (library) and V09/V12 (Hall 8).
// Beyond the visible returns the user's floor sketch is a fit, not a survey.
// +Z faces the approach. Halls 1, 3 and 6 turn left/right inside the recesses
// to look straight at the sinks along the shared centre wall.
const rooms=[];
function pair(wing,floor,title,origin,angle,depth,doors){
 const [x,y,z,bearing=0]=origin;
 const base=new Matrix4().makeRotationY(-bearing*Math.PI/180).setPosition(x,y,z);
 for(const [i,[u,v,width]] of doors.entries()){
  const id='wc-'+wing+(i?'-f':'-m'),label=title+' · '+(i?'여자':'남자')+' 화장실 (추정)';
  const side=wing==='h1'||wing==='h3'||wing==='h6',dir=Math.sign(width);
  const doorYaw=side?angle+i*Math.PI:angle;
  const pose=base.clone().multiply(new Matrix4().makeRotationY(-doorYaw).setPosition(u,0,v));
  const matrix=pose.clone();
  if(side)matrix.multiply(new Matrix4().makeRotationY(-dir*Math.PI/2).setPosition(-dir*.81,0,Math.abs(width)));
  matrix.scale(new Vector3(width,1,depth));
  const point=(a,d,h=0)=>new Vector3(a,h,d).applyMatrix4(pose).toArray();
  rooms.push({wing,floor,id,label,pose,matrix,point,y,side,male:i===0,hinge:side?-dir:dir,
   yaw:bearing*Math.PI/180+doorYaw,width,depth,passage:wing==='h8'?2.57:0});
 }
}
pair('h1','1h-1f','1호관 1층',[0,.03,0],0,1.03,[[77.81,-21.65,.77],[77.81,-25.30,-.77]]);
pair('lib','lib-1f','도서관 1층',[0,.03,0],0,1,[[10.46,-18.39,.82],[13.78,-18.39,.82]]);
pair('hall','inside8f1','8호관 1층 강당',h8,0,1,[[-7.10,-38.26,1],[-11.48,-38.26,1]]);
pair('h8','inside8f1','8호관 1층 계단',h8,Math.PI/2,.9,[[13.40,.46,1],[13.40,4.46,1]]);
// V31 01:17, 01:25. The hose cabinet separates two returns in Hall 3.
// V07 00:15, 00:43. Hall 6 has two independent bays 37 m apart.
const h3=[0,13,0];
const west=[[-30.31,-79.90,.81],[-34.55,-79.90,-.89]];
const court=[[-57.10,-2.50,1.08],[-18.40,-2.50,-.90]];
pair('h3','3h-1f','3호관 1층',h3,-Math.PI/2,1,west);
pair('h6','6h-1f','6호관 1층',h6,-Math.PI/2,.87,court);

// Use a separate 5 cm walk grid for the narrow stall doors. The original
// corridor layers still drive the approaches, lifts and existing door swings.
function walkGrid({matrix,depth,width,passage,male,label,side}){
 const step=.05,w=79,h=129+Math.ceil(passage/step),xPad=.24/Math.abs(width),zPad=.24/depth;
 let raw='';
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=i*step-3.3,z=j*step-6.4;
  const entry=side?Math.abs(z*depth+.81)<.21&&x>=-1.6&&x<=-1:Math.abs(x*width)<.21&&z>=-.6;
  const basins=x>=-2.68+xPad&&x<=(side?-1:.56)-xPad&&z>=-1.53+zPad&&z<=-.04-zPad&&
   !(x>=-1.37-xPad&&x<=-1.14+xPad&&z<-1.37+zPad);
  const aisle=x>=(male?-2.83:-3.26)+xPad&&x<=-1.17-xPad&&z<=-.04-zPad&&z>=-6.36+zPad&&
   !(x<-2.68+xPad&&z>-1.59-zPad)&&!(x>-1.37-xPad&&z>-1.68-zPad&&z<-1.37+zPad);
  const stall=x>=-1.23-xPad&&x<=-.22-xPad&&[-2.01,-3.93,-5.85].some(c=>Math.abs(z-c-.04)<.32-zPad*.68);
  raw+=entry||basins||aisle||stall?'\0\0':'\xff\xff';
 }
 return {label,matrix:matrix.toArray(),gr:[-3.3,-6.4,w,h,step],grid:btoa(raw),base:25};
}
export function registerWashrooms(data){
 const nav=data.worldNav;
 grid(data,'lib-1f',[0,.03,0],[[8.04,14.02,-17.96,-17.24,true],[11.96,14,-17.41,-16.4,true]]);
 // H3's baked navigation grid uses the pre-registration offset (walkH3Links).
 grid(data,'3h-1f',[.24,12.53,-.39],[[-36.24,-28.16,-85.58,-78.18,false],
  [-30.07,-29.30,-80.34,-77.93,true],
  [-35.66,-34.79,-80.34,-77.93,(x,z)=>Math.hypot(x+35.64,z+80.32)<.47?null:0]]);
 grid(data,'6h-1f',h6,[[-59.65,-55.25,-7.30,-1.10,false],[-20.07,-16.29,-7.30,-1.10,false],
  [-56.86,-55.68,-2.76,-.88,true],[-19.53,-18.64,-2.76,-.88,true]]);
 nav.washrooms=[];
 for(const r of rooms){
  const {floor,id,label,point,matrix,y,yaw,width,passage,wing,hinge:dir}=r;
  const leaf=r.side||wing==='h8',w=leaf?.433:.465;
  nav.floors[id]=walkGrid(r);
  nav.portals.push(makePortal({id,fromFloor:floor,floor:id,fixedOpen:!leaf,
   jambs:[point(-w,passage),point(w,passage)],outside:point(0,passage+.86),inside:point(0,passage-.39)}));
  if(leaf)data.doors.push({id,label,floor,interiorOnly:true,leaves:[{
   node:'Door_'+id,hinge:point(w*dir,passage+.14),end:point(-w*dir,passage+.14),top:y+2.13,angle:-dir*Math.PI/2,thickness:.045
  }]});
  // Stay on the entrance axis, clear of the open leaf in the narrower bays.
  const {x,z}=new Vector3(-2.09,0,wing==='h3'||wing==='h6'?-.81/r.depth:-.51).applyMatrix4(matrix);
  nav.washrooms.push([id,y,'floor-review-'+id,label,x,z,(wing==='h1'?Math.PI/2:yaw)+.12*Math.sign(width),-.2]);
 }
}

function cut(mesh,inv,cuts){
 const {geometry}=trimVolumes({geometry:mesh.geometry,matrixWorld:inv.clone().multiply(mesh.matrixWorld)},cuts);
 if(geometry)mesh.geometry=geometry;
}

function fitReturns(model){
 const hall=model.getObjectByName('DMU_FLOOR_3h-1f');
 const inv=new Matrix4().makeTranslation(0,-13,0);
 for(const key of ['33_1','34_2','36_1'])
  cut(hall.getObjectByName('geometry_'+key),inv,[[-36.28,-28.13,-.01,2.64,-80.36,-78.385]]);
 // Remove the former shared sign/paving and the blind backs of the two H6 niches.
 for(let i=235;i<=239;i++)hall.getObjectByName('geometry_'+i+'_1').removeFromParent();
 model.getObjectByName('DMU_FLOOR_6h-1f').getObjectByName('geometry_91_5').removeFromParent();
 for(const [floor,origin,doors,face,depth] of [
  ['3h-1f',h3,west,-78.42,1],['6h-1f',h6,court,-1.34,.87]
 ]){
  const {box,part,sign,finish,tileGrid}=details(model,floor,origin);
  const paint=0xe1dfd8,grey=0xb2b1ab,dark=0x303134;
  if(origin===h3)for(const [x,X] of [[-36.28,-35.91],[-34.55,-30.31],[-29.08,-28.13]]){
   box(paint,x,X,face-.12,face,1.158,2.64);
   box(grey,x,X,face-.12,face+.006,.113,1.158);
   box(0x555450,x,X,face-.12,face+.011,0,.113);
  }
  for(const [u,v,width] of doors){
   const d=Math.sign(width),w=1.6*Math.abs(width)-.06,back=v+.81-1.53*depth;
   const slab=(color,a,b,z,Z,y,Y)=>box(color,u+d*(d>0?a:b),u+d*(d>0?b:a),z,Z,y,Y);
   slab(0xbab7ad,0,w,back,face,0,.008);
   slab(paint,0,w,back,face,2.565,2.65);
   slab(paint,0,w,back,back+.028,0,2.57);
   slab(paint,w,w+.24,back,face-.002,0,2.65);
   slab(paint,-.08,.008,back,v-.45,0,2.58);
   slab(paint,-.08,.008,v+.45,face-.003,0,2.58);
   slab(paint,-.08,.008,v-.45,v+.45,2.18,2.58);
   slab(0x67655f,w-.012,w,back,face,0,.11);
   slab(0x67655f,0,w,back+.028,back+.04,0,.11);
   if(origin===h6){
    slab(paint,0,w+.2,face-.13,face-.002,2.63,3.36);
    continue;
   }
   const cx=u+d*w/2;
   tileGrid(cx-w/2,cx+w/2,back,face,.009,.5,.5,0x858277);
   part(new CylinderGeometry(.088,.088,.018,16),0xfffefa,cx,2.56,(face+back)/2);
   slab(grey,w-.01,w,back,face,.11,1.158);
   slab(grey,0,w,back+.028,back+.036,.11,1.158);
   const x=u-d*.147,label=d>0?'MEN':'WOMEN',symbol=d>0?'♂ ♿':'♀ ♿';
   box(dark,x-.022,x+.022,face,face+.297,1.99,2.29);
   box(dark,x-.115,x+.115,face,face+.022,1.31,1.54);
   sign(x,1.426,face+.025,0,.205,.153,symbol);
   for(const side of [-1,1]){
    sign(x+side*.026,2.06,face+.15,side*Math.PI/2,.25,.064,label);
    sign(x+side*.026,2.187,face+.15,side*Math.PI/2,.237,.153,symbol);
   }
   for(const [x,z,n,m] of [[w/2,face+.26,10,5],[.515,v,5,10]]){
    slab(0xe3b53c,x-.03*n,x+.03*n,z-.03*m,z+.03*m,.009,.015);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
     const a=x-.03*n+.06*i,b=z-.03*m+.06*j;
     slab(0xf4cb59,a+.017,a+.043,b+.017,b+.043,.015,.022);
    }
   }
   if(d<0){
    const bin=u-w+.27;
    part(new CylinderGeometry(.21,.178,.62,16),0x3156a1,bin,.356,back+.30);
    part(new CylinderGeometry(.224,.224,.051,16),0x24477c,bin,.68,back+.30);
    part(new CylinderGeometry(.19,.19,.013,16),0x456bc4,bin,.707,back+.30);
   }
  }
  finish();
 }
}

export function fitWashrooms(model){
 model.updateMatrixWorld(true);
 fitReturns(model);
 const lobby=model.getObjectByName('DMU_FLOOR_inside8f1');
 const corridor=lobby.children.find(o=>o.name==='Survey inside8f1');
 const metal=new MeshStandardMaterial({color:0x696c71,metalness:.38,roughness:.42});
 const chrome=new MeshStandardMaterial({color:0xd9dddf,metalness:.85,roughness:.23});
 // Move the extinguisher off the service panel to the solid wall between doors.
 for(const name of ['geometry_157_4','geometry_302_3']){
  const o=lobby.getObjectByName(name);
  o.matrix.premultiply(new Matrix4().makeTranslation(-1.141,0,-1.05));
  o.matrixWorldNeedsUpdate=true;
 }
 for(const r of rooms){
  const {wing,floor,id,pose,matrix,point,yaw,male,passage}=r;
  const parent=model.getObjectByName('DMU_FLOOR_'+floor);
  const inv=pose.clone().invert(),d=passage;
  const opening=[-.44,.44,-.01,2.15,d-.16,d+.2];
  if(wing==='lib'){
   for(const key of ['geometry_96_6','geometry_98_7'])cut(parent.getObjectByName(key),inv,[opening]);
  }else if(!r.side){
   for(const o of corridor.children)if(o.isMesh&&!o.name&&['white','metal','base'].includes(o.material.name))
    cut(o,inv,[o.material.name==='metal'&&d?[-.5,.5,.01,2.16,d-.01,d+.2]:opening]);
  }
  const room=createWashroom(male,Math.abs(r.width),r.depth,r.side);
  room.matrix.copy(parent.matrixWorld).invert().multiply(matrix);
  room.matrixAutoUpdate=false;
  parent.add(room);
  const [x,y,z]=point(0,0);
  const {box,sign,finish,group}=details(model,floor,[x,y,z,yaw*180/Math.PI]);
  group.userData.dmuWashroom=true;
  const steel=0x585d61,tile=0xcec8bd;
  for(const side of [-1,1]){
   const u=side*.445;
   box(steel,u-.02,u+.02,d-.045,d+.176,0,2.16);
   if(d)box(0xd8d6cd,u-.025,u+.025,-.05,d,.002,2.19);
  }
  box(steel,-.465,.465,d-.044,d+.176,2.12,2.195);
  box(tile,-.465,.465,-.03,d+.173,-.028,.002);
  if(d)box(0xe6e5dd,-.47,.47,-.05,d,2.13,2.20);
  const text=male?'남자 화장실':'여자 화장실',color=male?0x1e4168:0x873f4a;
  if(r.side||wing==='h8'){
   const door=new Group();door.name='Door_'+id;group.add(door);
   const add=(m,w,h,l,x,y,z)=>{
    const panel=new Mesh(new BoxGeometry(w,h,l),m);
    panel.position.set(x,y,d+z);door.add(panel);
   };
   add(metal,.852,2.095,.045,0,1.066,.14);
   for(const side of [-1,1]){
    add(chrome,.047,.154,.036,-.33*r.hinge,.94,.14+.034*side);
    add(chrome,.171,.028,.028,-.262*r.hinge,.94,.14+.06*side);
   }
   sign(0,1.54,d+.165,0,.37,.12,text,0xffffff,color,door);
  }else{
   if(wing==='hall'){
    // The surveyed doors stand 1.61 m in front of the inner openings.
    const door=lobby.getObjectByName('Door_h8_return_'+(male?0:1));
    sign(0,1.54,1.638,0,.37,.12,text,0xffffff,color,door);
    if(!male)box(0xf2f1eb,-.796,-.733,1.652,1.658,1.452,1.485);
   }
   sign(0,2.326,d+.205,0,.46,.139,text,0xffffff,color);
  }
  finish();
 }
 model.updateMatrixWorld(true);
}
