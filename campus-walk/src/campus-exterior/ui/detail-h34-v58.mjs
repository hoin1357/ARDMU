import {bulletins,details} from './detail-kit-v58.mjs';
import {CanvasTexture,Mesh,MeshBasicMaterial,PlaneGeometry,SRGBColorSpace} from 'three';
import {Float32BufferAttribute,SphereGeometry} from 'three';

const east=Math.PI/2,west=-east,ivory=0xf0ecdd,steel=0xb1babd,ink=0x303643;

// P01 and V03, 00:02. Both tactile maps are inclined, with a thin frame,
// raised room outlines and a row of marks along the lower edge.
function guide(box,x,y,z,yaw){
 const angle=.532,c=Math.cos(yaw),s=Math.sin(yaw);
 function mark(color,u,v,w,d,h,offset=0){
  const t=offset-h/2,l=v*Math.cos(angle)+t*Math.sin(angle);
  const a=u*c+l*s,b=l*c-u*s,r=y-v*Math.sin(angle)+t*Math.cos(angle);
  const m=box(color,x+a-w/2,x+a+w/2,z+b-d/2,z+b+d/2,r-h/2,r+h/2);
  m.rotation.set(angle,yaw,0,'YXZ');
 }
 mark(steel,0,0,.854,.506,.056);
 mark(0x25294c,0,0,.796,.459,.007,.008);
 for(const v of [-.147,-.078,.031,.103])mark(steel,0,v,.62,.005,.004,.012);
 for(const u of [-.31,-.227,-.153,-.093,.027,.121,.221,.31]){
  mark(steel,u,-.112,.005,.071,.004,.012);
  mark(steel,u,.067,.005,.071,.004,.012);
 }
 for(let i=0;i<8;i++)mark(steel,-.29+i*.079,.167,.046,.009,.005,.013);
}

// V05 41–44 s. The case has five bays, four levels and an exhibit card
// per piece. Only the general shapes of the exhibits can be resolved.
function hall4(model){
 const {box,sign,tileGrid,part,finish}=details(model,'4h-1f');
 const floor=model.getObjectByName('DMU_FLOOR_4h-1f');
 // V32 00:21–47 and V33 00:11–18. Both locker corridors have an
 // exposed dark soffit, with a cable tray east of the lighting track.
 for(const [start,end] of [[-84.46,-56.57],[-48.79,-25.78]]){
  box(0x505057,-58.29,-55.51,start,end,15.912,15.93);
  const stop=Math.min(-33.3,end);
  box(0x767678,-56.25,-56.09,start,stop,15.584,15.625);
  for(const x of [-56.25,-56.106])box(0x989792,x,x+.016,start,stop,15.625,15.68);
  for(const x of [-55.783,-55.72])box(0x878683,x,x+.036,start,stop,15.616,15.652);
  for(let z=start+.82;z<stop;z+=2.4){
   box(0x999a94,-56.285,-56.058,z-.026,z+.026,15.562,15.584);
   for(const x of [-56.28,-56.075])box(0x8b8d86,x,x+.014,z-.008,z+.008,15.584,15.912);
   box(0x636568,-55.81,-55.52,z-.022,z+.022,15.596,15.621);
  }
 }
 // V32 00:18, 00:48. Small escape lights above the two thresholds.
 for(const [z,y] of [[-84.42,15.253],[-56.626,15.644]]){
  box(steel,-57.033,-56.767,z-.032,z+.032,y-.134,y+.134);
  const green=0x239671,white=0xf4fff6;
  for(const yaw of [0,Math.PI]){
   const s=yaw===0?1:-1;
   sign(-56.9,y,z+s*.034,yaw,.223,.225,'',green,green);
   sign(-56.917,y+.068,z+s*.036,yaw,.044,.044,'●',white);
  }
  for(const [x,h,w,a] of [[-.004,.014,.073,-1.14],[-.043,.031,.051,.19],[-.07,.012,.04,1.09],
   [.036,.018,.049,-.77],[.063,.004,.033,.08],[-.009,-.033,.064,.68],[-.05,-.053,.049,-.14],
   [.04,-.032,.052,-.4],[.062,-.064,.057,-1.29]])
   box(white,-56.9+x-w/2,-56.9+x+w/2,z-.036,z+.036,y+h-.01,y+h+.01).rotation.z=a;
 }
 // V32 00:51–54. The stair lights are separate from the two rows
 // over the display case. Batch the five globes with the other fittings.
 box(0x454447,-61.44,-58.75,-53.01,-50.03,17.068,17.085);
 for(const [x,z,y,r] of [[-59.15,-52.73,15.30,.187],[-59.98,-52.25,15.53,.164],
  [-59.30,-51.77,15.51,.184],[-60.04,-51.25,15.69,.155],[-59.46,-50.73,16.04,.177]]){
  box(0xb5b1a2,x-.008,x+.008,z-.008,z+.008,y+r,17.07);
  box(0xd2cbbc,x-.03,x+.03,z-.03,z+.03,y+r-.015,y+r+.055);
  const globe=box(0xf4edda,x-r,x+r,z-r,z+r,y-r,y+r);
  const g=new SphereGeometry(r,12,8),rgb=globe.geometry.attributes.color.array.subarray(0,3);
  const colors=new Float32Array(g.attributes.position.count*3);
  for(let k=0;k<colors.length;k+=3)colors.set(rgb,k);
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  globe.geometry=g;
 }
 // V33 00:04–10. Narrow two-light end window, raised sill and lower
 // opening sash above the bench, opposite the blue locker bank.
 floor.getObjectByName('geometry_478').removeFromParent(); // Old midrail crossed the upper pane.
 const wall=0xe9e6df,sash=0xb9bcb7;
 box(wall,-58.29,-55.51,-25.84,-25.77,12.865,13.62);
 box(wall,-58.29,-55.51,-25.84,-25.77,15.30,15.91);
 box(0x747471,-58.29,-55.51,-25.85,-25.77,12.75,12.865);
 box(wall,-58.29,-57.74,-25.84,-25.77,13.62,15.30);
 box(wall,-56.41,-55.51,-25.84,-25.77,13.62,15.30);
 for(const x of [-57.74,-56.47])box(sash,x,x+.06,-25.86,-25.772,13.62,15.30);
 for(const y of [13.62,14.075,15.24])box(sash,-57.68,-56.47,-25.86,-25.772,y,y+.06);
 box(0xd5d6d0,-57.78,-56.37,-25.95,-25.79,13.596,13.64);
 for(const x of [-57.68,-56.513])box(steel,x,x+.043,-25.884,-25.841,13.68,14.075);
 for(const y of [13.68,14.032])box(steel,-57.637,-56.513,-25.884,-25.841,y,y+.043);
 // P82 and V05. The two grids share the same grout line at the hall.
 const pitch=2.90/3;
 tileGrid(-58.35,-55.45,-84.52,-25.74,12.752,pitch,pitch,0xb4b1a9,.005);
 tileGrid(-55.45,-46.33,-84.52+29*pitch,-48.85,12.752,pitch,pitch,0xb4b1a9,.005);
 // V32 41–57 s. Labels abut the door trim. Omit personal names.
 for(const [room,name,x,z,facing] of [
  ['105','열공학실험실',-55.52,-62.00,-1],
  ['104','',-55.52,-48.282,-1],
 ]){
  const X=x+facing*.018,yaw=facing*east;
  box(0x37393a,Math.min(x,X),Math.max(x,X),z-.166,z+.166,14.227,14.409);
  sign(X+facing*.003,14.346,z+facing*.118,yaw,.077,.056,room,ivory);
  sign(X+facing*.003,14.379,z-facing*.05,yaw,.22,.043,'DONGYANG MIRAE',ivory,0x182e62);
  if(name)sign(X+facing*.003,14.302,z-facing*.05,yaw,.22,.107,name,ink,ivory);
  else box(0xc1c0bd,X-.004,X+.004,z-.06,z+.16,14.248,14.354);
 }
 // P87. The room plate and orange timetable share a single holder on
 // the end of the turquoise lockers, not a second plate by the stairs.
 sign(-58.131,14.33,-59.18,0,.064,.095,'109',ivory,0x435161);
 sign(-58.029,14.32,-59.18,0,.14,.069,'전산응용설계실',ink,ivory);
 for(let j=1;j<12;j++){
  const y=14.082+j*.0154;
  box(0x987b6d,-58.151,-57.97,-59.188,-59.186,y,y+.0011);
 }
 for(let j=1;j<5;j++){
  const x=-58.131+j*.032;
  box(0x997264,x,x+.0011,-59.188,-59.186,14.082,14.267);
 }
 const turquoise=0x50aab8;
 box(turquoise,-58.285,-58.194,-59.228,-58.63,12.76,15.24);
 box(turquoise,-58.285,-58.194,-57.152,-56.598,12.76,15.24);
 box(turquoise,-58.285,-58.194,-59.19,-56.598,15.24,15.416);
 box(turquoise,-58.285,-58.194,-58.695,-57.152,15.052,15.24);
 // The existing lab signs have the room text and an unprinted navy band.
 for(const [x,yaw,z] of [[-55.54,west,-81.775],[-55.54,west,-80.177],[-58.260,east,-77.249],[-58.260,east,-69.631]])
  sign(x,14.357,z,yaw,.18,.021,'DONGYANG MIRAE UNIVERSITY',ivory);
 // P82. The printed layouts are visible in the marble wall reflection,
 // but the individual messages are too small to transcribe.
 const print=(x,y,w,h,c,d=0)=>part(new PlaneGeometry(w,h),c,x,y,-54.83+d*.002);
 for(const x of [-49.72,-48.75,-47.76,-46.84]){
  print(x,14.241,.491,.70,ivory);
  for(const s of [-1,1])for(const t of [-1,1])
   print(x+s*.225,14.241+t*.33,.013,.013,steel,4);
 }
 // Green and navy poster with a curved sweep at the foot.
 print(-49.72,14.241,.45,.659,0x273953,1);
 for(let i=0;i<10;i++){
  const h=.33+.14*Math.sin(i*.34);
  print(-49.9225+i*.045,14.57-h/2,.045,h,[0x577557,0x658265,0x748c68,0x92a777,0xabb885][i>>1],2);
 }
 print(-49.72,14.489,.31,.028,ivory,3);
 for(let i=0;i<4;i++)print(-49.785,14.062-i*.021,.18-i*.012,.006,ivory,3);
 print(-48.75,14.344,.41,.431,0x344c84,1);
 for(let i=0;i<5;i++)print(-48.75,14.508-i*.079,.34,.056,[0x5874a3,0x9cb7cf,0x748db6,0xabbdd7,0x48699e][i],2);
 for(let i=0;i<4;i++)print(-48.783,14.091-i*.029,.337-i*.026,.01,0x535b6b,2);
 // Gridded chart and a narrow sequence of coloured bands by the door.
 print(-47.76,14.535,.455,.068,0x6c7790,1);
 for(let i=0;i<11;i++){
  print(-47.76,14.47-i*.049,.455,.041,i===4?0xc9c891:i%2?0xdcdad0:0xb5b4ad,1);
  print(-47.93,14.47-i*.049,.09,.041,i<4?0x8493a0:0x9a9b86,2);
 }
 for(let i=0;i<6;i++)print(-47.895+.059*i,14.23,.004,.54,ivory,3);
 for(const [i,c] of [0x81567b,0x43825e,0xd6bd5a,0xc36588,0x609487,0x3b527b].entries()){
  const y=14.528-i*.086;
  print(-46.84,y,.424,.071,c,1);
  print(-46.897,y,.238,.009,ivory,2);
  print(-46.684,y,.063,.033,ivory,2);
 }
 // P84. Blue instruction sheet and three pictogram rows below the drinks.
 box(0xb2c4de,-60.93,-60.666,-48.094,-48.089,13.304,13.746);
 box(0x4266a0,-60.925,-60.671,-48.089,-48.085,13.581,13.635);
 box(0xd4b796,-60.912,-60.69,-48.089,-48.085,13.65,13.725);
 for(let i=0;i<3;i++){
  const y=13.532-i*.077;
  sign(-60.886,y,-48.082,0,.045,.051,'●',i===2?0x994d47:0x2a4974);
  for(const d of [0,.014])box(ink,-60.85,-60.702-d,-48.089,-48.085,y+d,y+d+.006);
 }
 box(0xd2b44c,-60.366,-60.258,-48.092,-48.085,13.44,13.506);
 box(0x478bb7,-60.366,-60.258,-48.092,-48.085,13.296,13.327);
 const entrance=model.getObjectByName('H4 pane').material;
 for(const id of [473,476])floor.getObjectByName('geometry_'+id).material=entrance;
 // V32 00:18–21. Keep the handles and both operating leaves intact.
 for(const suffix of ['L_part_21','R_part_25']){
  const glass=model.getObjectByName('Door_v35_h4_north_inner_'+suffix);
  glass.material=entrance;glass.userData.dmuGlass=true;
 }
 // P82 and V05 00:42–44. The five tall bays stand clear of the
 // floor and the timber wall. Keep the glass, objects and shelf cards
 // together when fitting the shallower case to the centre of the slats.
 const X=x=>-51.17+(x+50.7)*.86;
 const Y=y=>12.90+(y-13.01)*1.21;
 const Z=z=>-49.11+(z+48.97)*.66;
 const caseBox=(color,x,u,z,v,y,h)=>box(color,X(x),X(u),Z(z),Z(v),Y(y),Y(h));
 const p=floor.position.clone();
 for(let id=407;id<=476;id++){
  if(id>423&&id<466||id===470)continue;
  const item=floor.getObjectByName('geometry_'+id);
  const g=item.geometry,a=g.attributes.position,inv=item.matrixWorld.clone().invert();
  for(let k=0;k<a.count;k++){
   p.fromBufferAttribute(a,k).applyMatrix4(item.matrixWorld);
   p.set(X(p.x),Y(p.y),Z(p.z)).applyMatrix4(inv);
   a.setXYZ(k,p.x,p.y,p.z);
  }
  a.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
 }
 // Replace the full-height plinth and four corner pads with a thin
 // sill supported below each upright, as seen from the entry doors.
 for(const id of [470,477])floor.getObjectByName('geometry_'+id).removeFromParent();
 // Continue the wall skirting through the old plinth footprint.
 box(0x575650,-53.27,-48.13,-49.078,-48.996,12.762,12.796);
 box(0xdcdcd2,-53.26,-48.14,-49.0925,-48.9855,12.796,13.168);
 box(0xd9d9d1,X(-53.225),X(-48.175),Z(-49.665),Z(-48.975),12.899,Y(13.06));
 for(let i=0;i<=5;i++)for(const z of [-49.60,-49.06]){
  const u=X(-53.18+i*.992),v=Z(z);
  box(0xa39070,u-.016,u+.016,v-.014,v+.014,12.75,12.90);
 }
 const wood=0xa57e59;
 const colors=[0x516d89,0xc29c72,0x384757,0xab7155,0x889288];
 for(let i=0;i<5;i++){
  const x=-52.7+i;
  caseBox(steel,x-.04,x+.04,-49.719,-49.685,13.74,13.79);
  for(const [j,y] of [13.079,13.459,13.849,14.219].entries()){
   const n=i+2*j;
   const u=x+(i%2?.08:-.07);
   const color=colors[n%5];
   caseBox(0x786251,u-.31,u+.31,-49.554,-49.093,y,y+.024);
   if(n%3===0){
    // Staggered display blocks and the overhanging lid.
    caseBox(wood,u-.26,u-.12,-49.49,-49.18,y+.024,y+.23);
    caseBox(ink,u-.12,u+.18,-49.46,-49.17,y+.024,y+.157);
    caseBox(color,u-.14,u+.22,-49.51,-49.13,y+.157,y+.183);
    caseBox(ivory,u-.29,u+.06,-49.5,-49.13,y+.23,y+.249);
   }else if(n%3===1){
    for(let k=0;k<3;k++){
     const a=u-.225+.15*k;
     caseBox(colors[(k+n)%5],a,a+.13,-49.43,-49.19,y+.024,y+.16+.04*k);
     caseBox(ivory,a-.009,a+.139,-49.45,-49.17,y+.16+.04*k,y+.174+.04*k);
    }
   }else{
    caseBox(color,u-.24,u+.27,-49.33,-49.19,y+.024,y+.242);
    caseBox(0x313d45,u-.16,u+.23,-49.36,-49.33,y+.063,y+.175);
    caseBox(wood,u-.23,u+.02,-49.51,-49.3,y+.024,y+.076);
    caseBox(ivory,u-.18,u+.19,-49.385,-49.17,y+.242,y+.264);
   }
   caseBox(ivory,x+.208,x+.384,-49.627,-49.612,y+.008,y+.092).rotation.x=-.34;
   caseBox(ink,x+.241,x+.344,-49.628,-49.626,y+.058,y+.065);
  }
 }
 // The glass lettering and the notices are on the moving leaves (P01).
 for(const [door,z,Z] of [['h4-plaza',-54.44,-52.68],['h4-plaza-right',-52.54,-50.99]]){
  for(const i of [0,1]){
   const leaf=model.getObjectByName('Door_'+door+'_'+i);
   const u=z+(i?.75:.25)*(Z-z);
   sign(-46.277,13.979,u,east,.673,.144,'DONGYANG MIRAE\nUNIVERSITY',ivory,null,leaf);
   if(i)sign(-46.276,14.365,u,east,.286,.181,'안내\n────────\n──────',ink,ivory,leaf);
  }
 }
 sign(-46.24,14.26,-50.439,east,.832,.20,'장애인 화장실은\n2층에 있습니다.',ivory);
 sign(-46.24,14.10,-50.439,east,.892,.082,'우측 30M 승강기 이용바랍니다',ivory);
 sign(-46.24,13.976,-50.439,east,.81,.163,'DONGYANG MIRAE\nUNIVERSITY',ivory);
 guide(box,-45.53,14.095,-50.18,east);
 finish();
}

// The same navy print appears on the boards in P05, P15 and P16.
// Redraw the readable headline and diagram once. Omit codes and contacts.
function hall3Print(){
 const canvas=document.createElement('canvas');
 canvas.width=256;canvas.height=512;
 const c=canvas.getContext('2d');
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const glow=c.createRadialGradient(201,77,3,201,77,78);
 glow.addColorStop(0,'#608bd7');glow.addColorStop(.42,'#1d376f');glow.addColorStop(1,'#111629');
 rect(glow,0,0,256,512);
 const light='#d8e3f5',blue='#7dace1';
 c.strokeStyle='#82b3e9';c.lineWidth=1;
 for(let j=0;j<4;j++){
  c.beginPath();
  for(let i=0;i<=7;i++){
   const a=i*Math.PI*4/7+j*.22,x=205+Math.sin(a)*(19+4*j),y=81+Math.cos(a)*(26+7*j);
   c.lineTo(x,y);rect(light,x-1,y-1,2,2);
  }
  c.stroke();
 }
 c.fillStyle='#fff';c.font='bold 23px "Malgun Gothic",sans-serif';
 c.fillText('금융권 취업의 경쟁력',12,42,199);
 for(const [y,w,h] of [[52,132,8],[65,96,7],[85,82,3],[92,91,2],[116,225,1],[218,225,1],[311,225,1],[410,225,1]])
  rect(light,14,y,w,h);
 for(const [y,count] of [[140,3],[244,6],[337,4],[429,2]]){
  const w=225/count;
  for(let i=0;i<count;i++){
   const x=15+w*i;
   rect(y===337?blue:'#293455',x,y,w-5,17);
   rect(light,x+6,y+6,w*.44,4);
   for(let j=0;j<4;j++)rect(j===0?blue:'#8996ac',x+1,y+24+j*7,w*(j===3?.54:.82),j?2:4);
  }
 }
 rect(blue,15,493,226,2);
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const material=new MeshBasicMaterial({map}),sheet=new PlaneGeometry(1,1);
 return (group,x,y,z,d,w,h)=>{
  const print=new Mesh(sheet,material);
  print.name='3H · 금융권 취업의 경쟁력';print.userData.dmuLettering=true;
  print.position.set(x,y,z);print.rotation.y=d;print.scale.set(w,h,1);
  group.add(print);
 };
}

function hall3(model,print){
 const floor=model.getObjectByName('DMU_FLOOR_3h-1f');
 const {box,sign,tileGrid,finish,group}=details(model,'3h-1f');
 // P15: the middle board on each side of the rear passage. The outer
 // boards are empty in the photograph. Keep the existing window mat.
 for(const [wall,d] of [[-8.81,1],[-4.73,-1]]){
  for(const [z,w] of [[-81.93,.98],[-83.78,1.13],[-85.78,1.04]]){
   const x=wall+d*.014;
   box(0x303237,x-.015,x+.015,z-w/2,z+w/2,13.935,15.22);
   const u=wall+d*.031;
   box(0x8a8484,u-.002,u+.002,z-w/2+.023,z+w/2-.023,13.96,15.201);
   const v=wall+d*.034;
   box(0x292c30,v-.001,v+.001,z-w/2+.023,z+w/2-.023,15.016,15.2);
  }
 }
 print(group,-8.768,14.476,-83.685,east,.393,.654);
 print(group,-4.772,14.476,-83.875,west,.393,.654);
 for(const x of [-7.227,-6.31])
  sign(x,14.066,-88.747,0,.638,.13,'DONGYANG MIRAE\nUNIVERSITY',ivory);
 // P16: layer the student recruitment flyer and the two printed forms
 // behind the dark poster. The paper on the right is slightly curled.
 print(group,5.208,14.205,-70.282,east,.45,.656);
 bulletins(group,[
  ['recruit',5.205,14.625,-70.658,east,.302,.493],
  // Keep the original LAYERS header and the separate black caption.
  ['bands',5.185,14.432,-72.535,east,.995,.494]
 ]);
 for(const z of [-70.364,-70.158]){
  box(ivory,5.201,5.204,z-.091,z+.091,14.512,14.869);
  for(let i=0;i<9;i++){
   const y=14.82-i*.033;
   box(i?0x676d75:ink,5.204,5.206,z-.076,z+(i%3?.073:.041),y,y+(i?.005:.02));
  }
 }
 for(let i=0;i<5;i++){
  const y=14.602-i*.042;
  box(0x394e83,5.204,5.206,-70.706,-70.541+(i%2?.017:0),y,y+.006);
 }
 sign(5.199,15.112,-70.59,east,.469,.042,'DONGYANG MIRAE UNIVERSITY',ivory);
 // P18: the blue stand has a four-line heading and four illustrated cards.
 box(0x202643,15.91,15.917,-78.324,-77.796,13.966,14.542);
 sign(15.906,14.412,-78.06,west,.431,.205,'한울타리\n총학생회',0xfff9e9);
 sign(15.906,14.171,-78.06,west,.431,.218,'학생회비\n혜택 안내',0xf6bf43);
 for(let i=0;i<4;i++){
  const y=13.27+i*.18;
  box(0x45659a,15.912,15.919,-78.136,-77.984,y+.127,y+.161);
  box([0x7991ad,0xbe8e57,0xba9382,0x6b5560][i],15.912,15.919,-77.981,-77.839,y+.012,y+.133);
  box(0xd3c6af,15.908,15.912,-77.968,-77.854,y+.045,y+.092).rotation.x=.5-i*.33;
 }
 // P14–P16. Four modules across the corridor, continued through the lobby.
 tileGrid(-41.57,59.83,-78.48,-76.08,13.002);
 tileGrid(5.03,13.03,-76.08,-67.78,13.002);
 // The next bulletin board has overlapping sheets. The fine print is illegible.
 box(0x252740,5.163,5.168,-74.65,-74.23,13.989,14.61);
 for(const [z,Z,y,n] of [[-74.61,-74.27,14.516,8],[-74.87,-74.55,14.85,4]]){
  for(let i=0;i<n;i++){
   const a=y-i*.049;
   box(n===8?ivory:ink,5.168,5.17,z+(i%3===2?.088:0),Z,a,a+(i?.008:.024));
  }
 }
 // Replace the tall blue kiosk with the map stand on casters in V03.
 for(const id of ['66_2','67_2','68_1'])floor.getObjectByName('geometry_'+id).removeFromParent();
 for(const x of [8.815,9.445])for(const z of [-67.04,-66.72])
  box(ink,x-.028,x+.028,z-.026,z+.026,13.004,13.079);
 box(steel,8.754,9.506,-67.103,-66.656,13.076,13.11);
 box(steel,9.011,9.249,-66.992,-66.745,13.104,13.972);
 guide(box,9.13,14.071,-66.86,0);
 // V03 00:02. The wheelchair plate is on the stone pier behind the map.
 box(0xbc925e,8.971,9.269,-67.333,-67.308,14.407,14.82);
 sign(9.12,14.625,-67.305,0,.211,.211,'♿︎',ink);
 box(ivory,9.008,9.232,-67.333,-67.316,14.308,14.353);
 sign(9.884,14.43,-67.726,0,.316,.149,'장애인 화장실은\n1층에 있습니다',ivory);
 // The inner warning tiles precede the dark entrance mat (V03 00:04).
 for(let i=0;i<6;i++){
  const x=10.16+i*.298;
  box(0xbc8737,x,x+.291,-68.181,-67.903,13.001,13.008);
  for(let k=0;k<4;k++)for(let j=0;j<4;j++){
   const z=-68.161+k*.071,u=x+.022+j*.073;
   box(0xd3a653,u,u+.028,z,z+.028,13.008,13.012);
  }
 }
 // V03 6–12 s. The right banner faces the entrance. Lettering on the
 // left banner and the directional signs already exist in the source.
 box(0x626184,12.192,12.728,-77.781,-77.777,13.887,14.827);
 sign(12.46,14.571,-77.772,0,.496,.174,'100% 인턴십 기회\n놓치지 마세요!',0xfff7d7);
 box(0xd6a290,12.404,12.523,-77.777,-77.773,13.88,14.18);
 box(0x9b7d99,12.285,12.625,-77.775,-77.768,14.068,14.218).rotation.z=.18;
 for(let i=0;i<4;i++){
  const x=12.393+i*.037,y=14.18+i*.007;
  box(0xdba188,x,x+.034,-77.769,-77.763,y,y+.062).rotation.z=.18;
 }
 for(let i=0;i<3;i++){
  const y=13.665+i*.042;
  box(0x605464,12.254,12.465+.04*(i%2),-77.782,-77.779,y,y+.013);
 }
 for(const x of [12.546,12.606])for(const y of [13.683,13.74]){
  box(ink,x,x+.049,-77.782,-77.779,y,y+.048);
  box(ivory,x+.011,x+.037,-77.779,-77.776,y+.011,y+.037);
 }
 // V03 00:11, V31 00:26. Both plywood racks have a flat top shelf
 // above two stepped pockets. Keep each inside the original footprint.
 for(let i=152;i<=156;i++)floor.getObjectByName('geometry_'+i+'_2').removeFromParent();
 for(const [x,z,d] of [[5.165,-75.63,1],[12.846,-75.68,-1]]){
  const wood=0xbd905e,edge=0xd5aa74;
  function rack(color,a,b,u,v,y,Y){
   const l=x+d*a,r=x+d*b;
   return box(color,Math.min(l,r),Math.max(l,r),z+u,z+v,y+13,Y+13);
  }
  for(const u of [-.286,.286])for(const a of [.053,.372])
   rack(ink,a-.023,a+.023,u-.021,u+.021,.001,.065);
  rack(wood,0,.425,-.351,.351,.057,.428);
  rack(wood,0,.34,-.351,.351,.428,.668);
  rack(wood,0,.259,-.351,.351,.668,.865);
  rack(wood,0,.018,-.351,.351,.865,1.058);
  for(const [a,b,y,Y] of [[.258,.343,.662,.809],[.341,.426,.425,.557]]){
   rack(wood,b-.018,b,-.343,.343,y,Y-.054);
   for(const u of [-.34,-.024,.15,.34])
    rack(edge,a,b,u-.009,u+.009,y,Y+.041);
   for(const [i,u] of [-.306,.008,.177].entries()){
    if(y<.5&&i!==+(d<0)*2)continue;
    const w=i?.129:.248;
    rack([0x323240,ivory,0x486688][i],a+.013,b-.027,u,u+w,y+.002,Y+.082);
    rack(0xc7b59b,b-.027,b-.023,u+.011,u+w-.011,Y+.04,Y+.057);
   }
  }
  for(const u of [-.342,.342]){
   rack(wood,.011,.257,u-.011,u+.011,.862,1.058);
   rack(edge,.257,.269,u-.011,u+.011,.863,.991);
   rack(edge,.205,.279,u-.011,u+.011,1.017,1.032).rotation.z=-d*.85;
  }
  for(const u of [-.291,.026])for(let i=0;i<(u<0?4:2);i++){
   const y=.866+i*.018;
   rack(ivory,.033,.239,u,u+.257,y,y+.014);
   rack(i%2?0x344e69:0x95886d,.029,.242,u-.003,u+.259,y+.014,y+.018);
  }
  const yaw=d*east;
  sign(x+d*.428,13.283,z,yaw,.277,.289,'●',ink);
  sign(x+d*.431,13.283,z,yaw,.258,.269,'●',ivory);
  sign(x+d*.435,13.292,z,yaw,.158,.063,'DMU',0x234b8d);
 }
 hall3Corridor(model,box,sign);
 finish();
}

function hall3Corridor(model,box,sign){
 // V31 01:04–01:26. The exported western ceiling was bare after room
 // 104. Reuse the floor's existing lamp material and night circuit.
 const lamps=details(model,'3h-1f');
 for(let i=0;i<9;i++){
  const x=-11.36-i*3.38;
  box(0x898f8c,x-.077,x+.077,-77.933,-76.627,16.148,16.177);
  lamps.box(0xffffff,x-.06,x+.06,-77.897,-76.663,16.14,16.15);
 }
 lamps.finish();
 lamps.group.children[0].material=model.getObjectByName('DMU_FLOOR_3h-1f').getObjectByName('geometry_32_2').material;
 // V31 01:08–01:16, 01:23. Routed panels and vision slots on the
 // classroom leaves; grey steel at 102 and 114, blue at 110-2.
 const charcoal=0x26252a;
 for(const [x,d,paint] of [[-10.37,-1],[-16.17,1],[-25.32,1,0x777c83],[-28.87,-1,0x595b60],
  [-38.17,-1,0x33425b],[22.33,-1,0x363840],[25.23,1,0x323542],[29.88,1,0x1f3d70],[36.33,1,0x273457]]){
  const z=d>0?-78.463:-76.097;
  function panel(color,u,v,y,Y,a,b){
   const l=z+d*a,r=z+d*b;
   return box(color,x+u,x+v,Math.min(l,r),Math.max(l,r),y,Y);
  }
  for(const u of [-.554,.554])panel(charcoal,u-.074,u+.074,13.004,15.246,.025,.083);
  panel(charcoal,-.52,.52,15.159,15.246,.05,.083);
  panel(charcoal,-.595,.595,13.003,13.009,.004,.19);
  if(paint)panel(paint,-.487,.487,13.041,15.134,.002,.012);
  else{
   for(const y of [13.19,13.615,14.069,14.505,15.018])panel(0x513b30,-.391,.364,y,y+.009,.001,.007);
   panel(0x513b30,.36,.369,13.19,15.027,.001,.007);
  }
  if(x===-10.37||x===-25.32){
   panel(steel,.172,.297,14.137,14.923,.014,.024);
   panel(0x222a2f,.185,.284,14.149,14.912,.024,.028);
   panel(0x46535a,.19,.21,14.156,14.901,.028,.031);
  }
  panel(steel,.369,.449,13.903,13.984,.015,.076);
  panel(0x5c6261,.38,.428,13.921,13.966,.076,.122);
  panel(steel,.244,.431,13.927,13.959,.119,.145);
  panel(0x848785,-.461,-.168,14.989,15.071,.005,.086);
  panel(steel,-.398,-.067,15.088,15.104,.044,.059).rotation.y=d*.172;
  panel(0x63696b,-.278,-.063,15.074,15.086,.069,.084);
 }
 // V31 00:04–16. A pair of louvred service doors between the office
 // windows; notices and the timber pulls sit outside the frosted band.
 box(ink,20.457,21.817,-78.42,-78.382,13.006,15.156);
 for(const x of [20.815,21.46]){
  box(0x727984,x-.318,x+.318,-78.383,-78.367,13.03,15.118);
  box(0x363a3c,x-.246,x+.246,-78.367,-78.359,13.187,13.83);
  for(let i=0;i<12;i++){
   const y=13.19+i*.052;
   box(0x696f79,x-.243,x+.243,-78.359,-78.333,y,y+.036).rotation.x=-.31;
  }
  const u=x+(x<21?.244:-.244);
  box(steel,u-.021,u+.021,-78.369,-78.29,13.949,13.989);
 }
 sign(21.455,14.493,-78.361,0,.106,.116,'▲',ink,0xefc23a);
 for(const x of [19.89,20.03]){
  box(0x8d552e,x-.018,x+.018,-76.248,-76.211,13.692,14.754);
  for(const y of [13.801,14.641])box(steel,x-.016,x+.016,-76.212,-76.088,y,y+.034);
 }
 for(const [x,d] of [[18.99,-1],[24.03,-1],[23.67,1],[27.51,1],[32.21,1]]){
  const z=d>0?-78.46:-76.10;
  box(ivory,x-.112,x+.112,z-.005,z+.005,14.39,14.711);
  for(let i=0;i<6;i++){
   const y=14.66-i*.045;
   box(i?0x919395:0x353c62,x-.096,x+(i%2?.054:.093),z-.008,z+.008,y,y+(i?.006:.022));
  }
 }
 // The frosted sections obscure most of the furnishings. Only model
 // the worktops and files visible near the glass (V31 00:04, 00:19).
 for(const [x,z] of [[19.76,-75.29],[24.48,-75.29],[26.96,-79.44],[33.28,-79.44]]){
  box(0xc1b7a1,x-.724,x+.724,z-.31,z+.31,13.725,13.772);
  for(const dx of [-.649,.649])box(0x78847f,x+dx-.019,x+dx+.019,z-.254,z+.254,13.006,13.725);
  for(let i=0;i<4;i++){
   const u=x+.264+i*.074;
   box([0xb3baa9,0x677874,0x919eab,0xb3baa9][i],u,u+.071,z-.092,z+.124,13.772,14.074);
  }
 }
 // Projecting emergency cabinet, marker and low-level wayfinding.
 const x=-30.44;
 box(0x777775,x-.339,x+.339,-78.423,-78.384,13.246,14.653);
 box(0xa09d96,x-.313,x+.313,-78.386,-78.378,13.273,14.314);
 box(steel,x-.313,x+.313,-78.386,-78.378,14.327,14.628);
 box(ink,x-.278,x-.247,-78.378,-78.352,13.671,13.821);
 sign(x,13.86,-78.373,0,.107,.527,'소\n화\n전',0x292728);
 sign(x-.148,14.476,-78.371,0,.228,.239,'●',0xb42a24);
 box(0x9d2723,x+.086,x+.14,-78.38,-78.338,14.471,14.538);
 box(0x962828,x+.097,x+.187,-78.421,-78.339,15.062,15.207);
 for(const u of [-27.22,17.33,33.46]){
  box(ivory,u-.113,u+.113,-76.202,-76.139,13.263,13.387);
  sign(u,13.329,-76.207,Math.PI,.169,.089,'◀',0x297756);
 }
 box(charcoal,-41.429,-40.316,-82.603,-80.974,13.005,13.013);
}

// P05. Recessed pinboards face the passage, not the terracotta wall.
function passage(model,print){
 const {box,sign,finish,group}=details(model,null);
 print(group,-41.994,13.846,-86.004,west,.339,.493);
 for(const [z,Z] of [[-86.56,-83.81],[-76.69,-74.667]]){
  box(0x453f3d,-41.98,-41.946,z,Z,13.187,14.241);
  sign(-41.99,14.307,Z-.31,west,.48,.074,'INFORMATION',ivory);
  for(const [u,w,y,h,c] of [[z+.254,.163,13.91,.267,ivory],[z+.556,.328,13.869,.45,0x1c2646],[Z-.162,.202,13.914,.35,ivory]]){
   box(c,-41.986,-41.98,u-w/2,u+w/2,y-h/2,y+h/2);
   for(let i=0;i<4;i++)
    box(c===ivory?ink:ivory,-41.99,-41.986,u-w*.39,u+w*(i%2?.12:.37),y+h*(.32-.16*i),y+h*(.34-.16*i));
  }
 }
 // Rear court vending machine. Keep brand and pricing unspecified.
 for(let j=0;j<8;j++){
  const z=-92.228+j*.12;
  for(let i=0;i<3;i++){
   const y=13.62+i*.24;
   box(0xc8d6da,64.058,64.09,z+.008,z+.078,y+.19,y+.20);
   box(ivory,64.053,64.06,z+.01,z+.076,y+.108,y+.133);
   box(0x7abbca,64.045,64.055,z+.026,z+.061,y+.012,y+.032);
  }
 }
 box(0x40677e,64.072,64.075,-92.218,-92.044,13.394,13.477);
 box(steel,64.056,64.075,-92.2,-92.077,13.32,13.366);
 box(ink,64.048,64.056,-92.185,-92.092,13.337,13.35);
 box(0x878985,64.042,64.083,-92.098,-91.43,12.84,12.876);
 finish();
}
export function detailH34(model){
 hall4(model);
 const print=hall3Print();
 hall3(model,print);
 passage(model,print);
}
