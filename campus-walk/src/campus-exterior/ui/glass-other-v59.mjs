import {BoxGeometry,CylinderGeometry,Group,Matrix4,Mesh,MeshStandardMaterial,PlaneGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';
import {glaze} from './glass-v59.mjs';
import {entrances} from './lobby-walk.mjs';

const stone=0x8a8883,metal=0x485459,plaster=0xada696,light=0xfdf6e0;
const diffuser=new MeshStandardMaterial({color:0xfffdf6,emissive:0xfff9e5,emissiveIntensity:1.2});
const brick5='Hall 5 · observed red-brown brick faces';

// These three halls only have surveyed shells. Each façade has several
// overlapping opaque batches. Cut the same openings in its backing layers,
// keeping the fixed jambs, side lights, mullions and upper windows.
function frontage(model,{box,group},x,y,z,degrees){
 const a=-degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 const frame=new Matrix4().makeRotationY(a).setPosition(x,y,z);
 const inv=frame.clone().invert(),shell=model.getObjectByName('DMU_EXTERIOR');
 const panes=[];
 function part(color,u,U,h,H,v,V){
  const m=(u+U)/2,n=(v+V)/2,dx=x+(c-1)*m+s*n,dz=z-s*m+(c-1)*n;
  return box('Ground floor reveal',color,u+dx,U+dx,y+h,y+H,v+dz,V+dz,a);
 }
 function open(ids,rects){
  for(const id of ids){
   const o=shell.getObjectByName(id===brick5?id:'exterior_'+id+(id.includes('@')?'':'@1'));
   const {geometry}=trimVolumes({geometry:o.geometry,matrixWorld:inv.clone().multiply(o.matrixWorld)},rects);
   if(geometry)o.geometry=geometry;
  }
 }
 function pane(u,U,h,H,v){
  panes.push(new PlaneGeometry(U-u,H-h).translate((u+U)/2,(h+H)/2,v).applyMatrix4(frame));
 }
 // Keep the fixed side lights and transom separate from the moving leaves.
 // The door rig works in world metres and applies the identical hinge to
 // the frame, two-sided glass, pulls, lettering and collision segment.
 function door(entry,color,fixed){
  const {id,u,v,h,height:H,span}=entry,w=span/2;
  if(fixed){
   const [l,r,top,d]=fixed;
   pane(l,u-w,h,top,d);pane(u+w,r,h,top,d);pane(u-w,u+w,h+H,top,d);
  }
  part(metal,u-w,u+w,h-.007,h+.008,v-.065,v+.065);
  const trim=new MeshStandardMaterial({color,metalness:.52,roughness:.33});
  for(const [i,side] of [-1,1].entries()){
   const leaf=new Group();
   leaf.name='Door_'+id+'_'+i;
   leaf.matrix.copy(frame).multiply(new Matrix4().makeTranslation(u+side*w/2,h,v));
   leaf.matrixAutoUpdate=false;
   const bits=[],edge=w/2-.022;
   for(const x of [-edge,edge])bits.push(new BoxGeometry(.036,H-.024,.046).translate(x,H/2,0));
   for(const y of [.043,H-.033])bits.push(new BoxGeometry(w-.079,.053,.046).translate(0,y,0));
   if(entry===entrances.H7)bits.push(new BoxGeometry(w-.079,.053,.046).translate(0,1.07,0));
   for(const d of [-1,1]){
    const x=-side*(w/2-.087);
    bits.push(new CylinderGeometry(.014,.014,1.11,12).translate(x,1.135,d*.092));
    for(const y of [.63,1.64])bits.push(new CylinderGeometry(.012,.012,.092,10).rotateX(Math.PI/2).translate(x,y,d*.046));
   }
   const rails=new Mesh(mergeGeometries(bits),trim);
   rails.name='Entrance frame and pulls';
   const glass=glaze(new Mesh(new PlaneGeometry(w-.069,H-.11),new MeshStandardMaterial({roughness:.11})),.21,0x91b5bb);
   glass.name='Entrance glazing';glass.position.y=H/2+.006;
   leaf.add(rails,glass);group.add(leaf);
  }
 }
 function vestibule(u,U,h,H,v,d){
  for(const x of [u,U-.024])part(metal,x,x+.024,h,h+.083,d,v);
  for(let x=u+.6;x<U;x+=.6)part(0x64635e,x,x+.005,h,h+.002,d,v);
  for(let z=d+.6;z<v;z+=.6)part(0x64635e,u,U,h,h+.002,z,z+.005);
  for(let x=u+.7;x<U-.24;x+=1.17)for(let z=d+.53;z<v;z+=1.25){
   const spot=part(diffuser,x-.07,x+.07,H-.018,H-.004,z-.07,z+.07);
   spot.geometry=new CylinderGeometry(.073,.073,.014,16);
  }
 }
 function finish(){
  const glass=new Mesh(mergeGeometries(panes),new MeshStandardMaterial());
  glass.name='Ground floor glazing';
  group.add(glaze(glass,.26,0x86b3bb));
 }
 // Stop at the first return visible from outside. Room depth is inferred.
 function room(u,U,h,H,v,d){
  part(stone,u,U,h-.09,h,d,v);
  part(plaster,u,U,H,H+.06,d,v);
  part(plaster,u,u+.075,h,H,d,v);
  part(plaster,U-.075,U,h,H,d,v);
  part(0x706f68,u,U,h,H,d-.08,d);
  part(metal,u,U,h,h+.095,d,d+.035);
  for(let j=u+.82;j<U-.38;j+=1.58)part(light,j-.19,j+.19,H-.04,H-.009,d+.64,d+.85);
 }
 function windowRow(spans,h,H,v,d,ids){
  const rects=spans.map(([u,U])=>[u,U,h,H,v-.56,v+.025]);
  open(['108_132_144','204_204_192',...ids],rects);
  const first=spans[0][0],last=spans.at(-1)[1];
  room(first-.17,last+.17,0,H+.29,v-.44,d);
  for(const [u,U] of spans){
   pane(u,U,h,H,v);
   part(metal,u,U,h-.018,h+.026,v-.52,v+.023);
   part(metal,u,U,H-.026,H+.018,v-.52,v+.023);
   for(const b of [u,U])part(metal,b-.014,b+.014,h,H,v-.52,v+.018);
   part(0x8b7763,u+.08,U-.08,.72,.79,d+.08,d+.63);
   part(0x777e81,u+.12,U-.12,.07,.72,d+.16,d+.52);
   if(U<last&&U-u>2.5)part(plaster,U+.04,U+.13,0,H+.29,d,v-.43);
  }
 }
 return {open,pane,part,room,windowRow,door,vestibule,finish};
}

// P23 / P24. The entrance has a second, hidden set of window panels
// behind the door. The large corner window meets the stair landing.
function court(model,tools){
 const front=frontage(model,tools,...entrances.H2.pose);
 const {open,pane,room,part}=front;
 front.windowRow([[-19.53,-17.14],[-16.26,-13.87],[-13,-10.73],[-9.91,-7.58],[-6.59,-4.32],[-3.50,-1.11]],.84,2.76,-.023,-3.31,['84_84_72','156_96_84']);
 open(['108_132_144','84_84_72','60_84_84','72_84_96','156_96_84','204_204_192'],[[0,5.416,0,2.816,-.25,.012]]);
 front.door(entrances.H2,0x666a69,[0,5.416,2.81,0]);
 room(-.13,5.54,.003,2.82,-.06,-5.32);
 front.vestibule(-.055,5.465,.003,2.82,-.06,-2.5);
 part(0x555955,.12,5.27,.004,.013,-2.02,-.56);
 for(let z=-2;z<-.58;z+=.037)part(0x424643,.13,5.26,.013,.015,z,z+.012);
 for(const u of [.22,1.43,2.69,3.95,5.16])part(metal,u,u+.064,0,2.82,-2.57,-2.5);
 part(metal,.22,5.22,2.24,2.31,-2.57,-2.5);
 pane(.22,5.22,.01,2.82,-2.54);
 front.finish();
 const side=frontage(model,tools,97.753,10.994,-84.268,78.75);
 side.open(['108_132_144','156_96_84','204_204_192'],[[.01,8.425,.01,3.07,-.21,.012]]);
 side.pane(.01,8.425,.01,3.07,.002);
 side.room(-.07,8.5,0,3.07,-.13,-3.42);
 for(let i=0;i<12;i++)side.part(stone,2.18+i*.3,2.48+i*.3,0,.155*(i+1),-2.95,-1.41);
 side.part(stone,5.78,7.86,0,1.86,-2.95,-1.41);
 for(let i=0;i<7;i++){
  const u=2.31+i*.9,h=Math.min(1.86,(1+3*i)*.155);
  side.part(metal,u,u+.036,h,h+.89,-1.47,-1.43);
 }
 const rail=side.part(metal,2.12,5.91,1.885,1.935,-1.48,-1.42);
 rail.rotation.z=Math.atan2(.155,.30);
 side.part(metal,5.65,7.79,2.73,2.78,-1.48,-1.42);
 side.windowRow([[9.22,11.57],[12.59,14.94],[15.85,18.26],[19.16,21.57],[22.47,24.95],[25.73,28.20],[29.16,31.51],[32.42,34.77]],.84,2.696,-.01,-3.64,['84_84_72','156_96_84']);
 side.finish();
}

// V23. The stair is on the right beyond the glass. Papers sit on the
// window facing the lane, over the short lower ventilation lights.
function fifth(model,tools){
 const {open,pane,room,part,windowRow,door,vestibule,finish}=frontage(model,tools,...entrances.H5.pose);
 open(['108_132_144','60_60_48',brick5,'204_204_192'],[[-2.21,1.61,0,2.948,-.32,-.07]]);
 open(['180_168_156'],[[-1.13,-.95,-.01,2.464,-.11,.06]]);
 door(entrances.H5,0xc4b7a6,[-2.21,1.61,2.948,-.09]);
 part(0xb2a798,-2.11,-2.07,.002,2.49,-.1,-.04);
 part(0xb2a798,-2.11,0,2.464,2.504,-.1,-.04);
 room(-2.34,1.74,.002,2.96,-.13,-5.37);
 vestibule(-2.265,1.665,.002,2.96,-.13,-4.27);
 // V23 00:08.7. Dark tile bands, a yellow strip below the stair and the
 // illuminated green machine against the return. Product labels are unreadable.
 for(const z of [-3.62,-1.93,-.51])part(0x5a5854,-2.26,1.66,.003,.007,z,z+.09);
 part(0x5a5854,-2.02,-1.93,.003,.007,-4.26,-.13);
 part(0xd7ab46,.18,1.64,.004,.011,-2.16,-1.94);
 part(0x34634e,1.04,1.655,.008,1.88,-1.55,-.61);
 part(0x292d2f,1.021,1.04,.212,.383,-1.39,-.76);
 part(0x4f5859,1.019,1.021,.237,.369,-1.362,-.788);
 part(0xb0b3aa,1.008,1.02,.226,.241,-1.37,-.78);
 part(diffuser,1.022,1.04,.89,1.815,-1.498,-.66);
 for(let j=0;j<3;j++){
  const y=.921+j*.286;
  part(0x4e5556,1.013,1.022,y,y+.026,-1.498,-.66);
  for(let i=0;i<8;i++){
   const z=-1.428+i*.098,top=y+((i+2*j)%3?.193:.213);
   const can=part([0x4177a9,0xd6af55,0x9cb6ba,0x427762,0xb54837][(i+j*2)%5],.967,1.021,y+.043,top,z-.027,z+.027);
   can.geometry=new CylinderGeometry(.027,.027,top-y-.043,10);
   part(0xced3ce,.965,.977,top-.012,top,z-.024,z+.024);
   part(0xd8ddd5,.962,.968,y+.09,y+.135,z-.017,z+.017);
   part(0x38485d,1.008,1.013,y+.005,y+.022,z-.028,z+.028);
  }
 }
 part(0xdbdcd4,1.026,1.04,.57,.781,-1.24,-.8);
 for(let j=0;j<4;j++)part(0x636b73,1.021,1.026,.735-j*.039,.743-j*.039,-1.206+j*.026,-.838);
 part(0x2f3637,.989,1.04,.53,.805,-1.471,-1.293);
 part(0x81c7ba,.987,.989,.71,.78,-1.451,-1.313);
 part(0x949a96,.98,.99,.615,.659,-1.446,-1.318);
 for(let i=0;i<10;i++){
  const h=.16*(i+1),v=-2.18-i*.29;
  part(stone,.21,1.64,0,h,v-.29,v);
  part(metal,.21,1.64,h-.036,h,v,v+.012);
  if(i%3===0)part(metal,.23,.27,h,h+.91,v-.14,v-.10);
 }
 const rail=part(metal,.22,.28,1.75,1.81,-5.05,-2.08);
 rail.rotation.order='YXZ';
 rail.rotation.x=Math.atan2(.16,.29);
 for(const u of [-2.16,-1.42,-.68,.06])part(0x373536,u,u+.052,0,2.97,-4.33,-4.27);
 for(const y of [.06,2.24])part(0x373536,-2.16,.11,y,y+.07,-4.33,-4.27);
 for(const u of [-2.10,-1.36,-.62])part(0xb5c8c4,u,u+.675,.965,1.405,-4.299,-4.295);
 for(const u of [-1.48,-1.32]){
  part(metal,u,u+.021,.785,1.472,-4.242,-4.217);
  for(const h of [.802,1.444])part(metal,u,u+.021,h,h+.017,-4.31,-4.238);
 }
 pane(-2.16,.11,0,2.97,-4.303);
 part(0x296344,-.68,-.18,2.5,2.72,-.072,-.031);
 part(light,-.53,-.34,2.54,2.68,-.031,-.024);
 // V23 00:00–08. The window ribbon runs up to the notice pier.
 open(['192_192_168'],[[-19.10,-5.76,2.63,3.13,-.166,-.017]]);
 open(['180_180_168','72_96_120'],[[-3.29,-2.60,1.35,2.03,-.169,-.09]]);
 part(0xcac3b4,-19.94,-3.04,2.625,2.805,-.17,.083);
 // Two banks of four large panes with pairs of sliding vents below.
 const sash=0xb8b5ae;
 for(const [u,U] of [[-19.73,-11.92],[-10.86,-3.06]]){
  windowRow([[u,U]],.83,2.58,-.12,-3.24,['192_192_180',brick5]);
  const w=(U-u)/4;
  for(let i=0;i<=4;i++)part(sash,u+i*w-.045,u+i*w+.045,.77,2.62,-.17,-.067);
  for(const h of [.816,1.23,2.53])part(sash,u,U,h,h+.087,-.16,-.071);
  for(let i=0;i<4;i++){
   const x=u+i*w;
   for(let j=0;j<2;j++){
    const a=x+j*w/2;
    part(sash,a+.045,a+w/2-.045,.89,.935,-.154,-.085);
    part(sash,a+.045,a+w/2-.045,1.19,1.23,-.154,-.085);
    part(0x243733,a+.045,a+w/2-.045,.929,1.193,-.32,-.29);
   }
   part(sash,x+w/2-.056,x+w/2+.056,.895,1.24,-.161,-.073);
   if(U> -5){
    if(!i)continue;
    const a=x+.28,b=x+w-.28;
    part(i===2?0xbaceb5:0xc8d9c9,a,b,1.47,2.404,-.207,-.201);
    part(0x567d69,a+.078,b-.078,2.19,2.27,-.2,-.193);
    for(let r=0;r<4;r++)part(0x809d89,a+.078,b-.09-((r+i)%3)*.14,2.06-r*.12,2.08-r*.12,-.2,-.193);
   }else{
    part(0x487974,x+.04,x+w-.04,1.316,2.55,-.24,-.23);
   }
  }
 }
 windowRow([[2.41,3.03],[3.09,4.14],[4.20,5.26]],1.78,3.42,.04,-2.83,['120_132_132',brick5]);
 finish();
}

// P09 / P10. The painted inner frame sits behind the studio's dark
// outer doors. The window has a blue sill and two sets of lower lights.
function studio(model,tools){
 const {open,pane,room,part,windowRow,finish}=frontage(model,tools,-27.76,12.83,-95.7,11.20);
 open(['84_108_108','96_96_72',brick5,'204_204_192'],[[.75,7.76,.004,2.535,-1.82,-.97]]);
 open(['48_60_60'],[[.75,7.76,.004,2.535,-1.74,-1.55]]);
 pane(.75,7.76,.004,2.536,-.991);
 room(.66,7.85,.003,2.55,-1.03,-4.8);
 for(let i=0;i<8;i++)part(metal,.75,7.76,.004,.009,-1.12-i*.44,-1.11-i*.44);
 part(0xc0a364,4.37,5.21,.01,2.55,-2.33,-1.42);
 for(const [u,U] of [[5.42,5.55],[6.60,6.73]])part(0xcfb846,u,U,0,2.31,-2.47,-2.39);
 part(0xd3bd5a,5.55,6.60,.01,.63,-2.47,-2.39);
 part(0xd3bd5a,5.42,6.73,2.17,2.31,-2.47,-2.39);
 pane(5.55,6.60,.63,2.17,-2.45);
 for(const u of [1.26,2.76,4.25])part(metal,u,u+.057,0,2.56,-2.80,-2.72);
 part(0x286042,2.35,2.81,2.06,2.34,-2.71,-2.68);
 pane(1.28,4.26,.01,2.55,-2.77);
 windowRow([[-6.45,-5.08],[-5,-3.63],[-3.10,-1.73],[-1.65,-.29]],1.316,2.59,-1.41,-4.3,['60_132_156',brick5]);
 finish();
}

// V13 01:00.7, P44, R09. The planter sits on the left and the chairs and
// pedestal table are visible through the inner glazing.
function seventh(model,tools){
 const {open,pane,part,room,windowRow,door,vestibule,finish}=frontage(model,tools,...entrances.H7.pose);
 const ext=model.getObjectByName('DMU_EXTERIOR');
 glaze(ext.getObjectByName('exterior_frontglass_132_144_144@05'),.20);
 open(['120_132_120','168_168_144','204_204_192'],[[-1.865,1.42,.11,2.31,-.67,-.06]]);
 open(['frontglass_144_156_144@04','168_168_156','84_84_72','192_192_180'],[[-1.049,.604,.115,2.247,-.08,.115]]);
 door(entrances.H7,0xb6b3a3);
 room(-1.97,1.52,.111,2.32,-.05,-4.9);
 vestibule(-1.895,1.445,.111,2.32,-.05,-2.585);
 part(0xbba891,-1.77,-1.135,.112,.513,-2.18,-1.795);
 part(0x705747,-1.788,-1.116,.51,.542,-2.192,-1.782);
 for(let j=0;j<12;j++){
  const u=-1.73+.049*j;
  const leaf=part(j%2?0x3e5536:0x687840,u,u+.048,.54,.63+.048*(j%3),-2.04,-1.939);
  leaf.rotation.z=Math.sin(j*4)*.6;
 }
 part(0xbda679,-.317,.684,.838,.893,-4.04,-3.45);
 part(0xaba998,.137,.23,.125,.838,-3.79,-3.7);
 part(0xaba998,-.066,.433,.112,.146,-3.972,-3.518);
 for(const [u,s] of [[-.533,-1],[.899,1]]){
  part(0x3e4341,u-.207,u+.207,.522,.593,-3.978,-3.52);
  part(0x444948,u+s*.183-.027,u+s*.183+.027,.591,1.02,-3.971,-3.531);
  for(const dx of [-.16,.16])for(const z of [-3.937,-3.573])part(metal,u+dx-.014,u+dx+.014,.112,.522,z,z+.028);
 }
 for(const u of [-1.83,-1.09,-.23,.634,1.36])part(metal,u,u+.05,.116,2.34,-2.65,-2.585);
 for(const h of [1.19,2.15])part(metal,-1.831,1.411,h,h+.054,-2.65,-2.585);
 pane(-1.82,1.41,.11,2.32,-2.62);
 // In P44 the four bays beyond the blue numeral continue to the benches.
 // Their jambs line up with the surviving second storey frames.
 const east=[[7.198,10.375],[11.696,14.873],[16.201,19.371],[20.699,23.876]];
 for(const windows of [[[-10.80,-7.63],[-6.30,-3.12]],[[2.70,5.876],...east]]){
  windowRow(windows,.744,2.14,.147,-3.28,['192_192_180','108_120_120']);
 }
 for(const [i,[u,U]] of east.entries()){
  for(const y of [.745,1.36,2.10])part(metal,u,U,y,y+.04,.134,.18);
  for(let k=1;k<4;k++){
   const b=u+k*(U-u)/4;
   part(metal,b-.022,b+.022,.745,2.14,.134,.18);
  }
  if(i<2)for(let k=1;k<21;k++){
   const b=u+k*(U-u)/21;
   part(0xafb5b2,b-.012,b+.012,.745,2.14,.185,.21);
  }
 }
 finish();
}

export function glassOther(model,tools){
 court(model,tools);
 fifth(model,tools);
 studio(model,tools);
 seventh(model,tools);
}
