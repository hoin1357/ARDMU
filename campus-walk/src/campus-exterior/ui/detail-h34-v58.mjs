import {details} from './detail-kit-v58.mjs';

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
 const {box,sign,tileGrid,finish}=details(model,'4h-1f');
 const floor=model.getObjectByName('DMU_FLOOR_4h-1f');
 // P82 and V05. The two grids share the same grout line at the hall.
 const pitch=2.90/3;
 tileGrid(-58.35,-55.45,-84.52,-25.74,12.752,pitch,pitch,0xb4b1a9,.005);
 tileGrid(-55.45,-46.33,-84.52+29*pitch,-48.85,12.752,pitch,pitch,0xb4b1a9,.005);
 // V32 41–57 s. Labels abut the door trim. Omit personal names.
 for(const [room,name,x,z,facing] of [
  ['109','전산응용설계실',-58.27,-56.93,1],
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
 // The existing lab signs have the room text and an unprinted navy band.
 for(const [x,yaw,z] of [[-55.54,west,-81.775],[-55.54,west,-80.177],[-58.260,east,-77.249],[-58.260,east,-69.631]])
  sign(x,14.357,z,yaw,.18,.021,'DONGYANG MIRAE UNIVERSITY',ivory);
 // P82. The wall opposite the display has four framed notices.
 for(const [i,x] of [-49.72,-48.75,-47.76,-46.84].entries()){
  const color=[0x794d30,0x30406e,0x3b7d7c,0x475571][i];
  const paper=i===1?0x2b3052:ivory;
  box(paper,x-.246,x+.246,-54.834,-54.831,13.891,14.592);
  box(i===1?ivory:color,x-.211,x+.127,-54.831,-54.829,14.453,14.518);
  for(let j=0;j<2;j++){
   const u=x-.211+j*.222;
   box(i===1?0xa1a2bd:color,u,u+.19,-54.831,-54.829,14.198,14.38);
   for(let k=0;k<6;k++){
    const y=14.15-k*.031;
    box(i===1?ivory:0x706d68,u,u+(k===5?.115:.19),-54.831,-54.829,y,y+.007);
   }
  }
 }
 const entrance=model.getObjectByName('H4 pane').material;
 for(const id of [473,476])floor.getObjectByName('geometry_'+id).material=entrance;
 const wood=0xa57e59;
 const colors=[0x516d89,0xc29c72,0x384757,0xab7155,0x889288];
 for(let i=0;i<5;i++){
  const x=-52.7+i;
  box(steel,x-.04,x+.04,-49.719,-49.685,13.74,13.79);
  for(const [j,y] of [13.079,13.459,13.849,14.219].entries()){
   const n=i+2*j;
   const u=x+(i%2?.08:-.07);
   const color=colors[n%5];
   box(0x786251,u-.31,u+.31,-49.554,-49.093,y,y+.024);
   if(n%3===0){
    // Staggered display blocks and the overhanging lid.
    box(wood,u-.26,u-.12,-49.49,-49.18,y+.024,y+.23);
    box(ink,u-.12,u+.18,-49.46,-49.17,y+.024,y+.157);
    box(color,u-.14,u+.22,-49.51,-49.13,y+.157,y+.183);
    box(ivory,u-.29,u+.06,-49.5,-49.13,y+.23,y+.249);
   }else if(n%3===1){
    for(let k=0;k<3;k++){
     const a=u-.225+.15*k;
     box(colors[(k+n)%5],a,a+.13,-49.43,-49.19,y+.024,y+.16+.04*k);
     box(ivory,a-.009,a+.139,-49.45,-49.17,y+.16+.04*k,y+.174+.04*k);
    }
   }else{
    box(color,u-.24,u+.27,-49.33,-49.19,y+.024,y+.242);
    box(0x313d45,u-.16,u+.23,-49.36,-49.33,y+.063,y+.175);
    box(wood,u-.23,u+.02,-49.51,-49.3,y+.024,y+.076);
    box(ivory,u-.18,u+.19,-49.385,-49.17,y+.242,y+.264);
   }
   box(ivory,x+.208,x+.384,-49.627,-49.612,y+.008,y+.092).rotation.x=-.34;
   box(ink,x+.241,x+.344,-49.628,-49.626,y+.058,y+.065);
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

function hall3(model){
 const floor=model.getObjectByName('DMU_FLOOR_3h-1f');
 const {box,sign,tileGrid,finish}=details(model,'3h-1f');
 // P14–P16. Four modules across the corridor, continued through the lobby.
 tileGrid(-41.57,59.83,-78.48,-76.08,13.002);
 tileGrid(5.03,13.03,-76.08,-67.78,13.002);
 // The LAYERS headline is already printed. Subdivide the broad colour bars.
 const stripes=[0x4a372d,0x252353,0x162854,0xa75255,0xe9a68e,0x5c8d6e,0x1c5f47,0x872442,0xab215e,0xed9547,0x89a045,0x397137];
 for(const [i,color] of stripes.entries()){
  const y=14.185+i*.0411;
  box(color,5.181,5.184,-73.033,-72.038,y,y+.0411);
  box(i%2?0x51444f:0xc7a696,5.184,5.185,-73.033,-72.038,y+.009,y+.012);
 }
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
 for(const [z,x] of [[-75.63,5.43],[-75.63,12.58]]){
  for(const dx of [-.155,.11])for(const dz of [-.283,.283])
   box(ink,x+dx-.024,x+dx+.024,z+dz-.024,z+dz+.024,13.005,13.064);
  for(let i=0;i<3;i++){
   const a=z+.095+i*.044;
   box([0x48383a,0xe6d7c1,0x432e35][i],x-.178,x-.134,a,a+.032,13.631,13.848+i*.016);
  }
 }
 finish();
}

// P05. Recessed pinboards face the passage, not the terracotta wall.
function passage(model){
 const {box,sign,finish}=details(model,null);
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
 hall3(model);
 passage(model);
}
