import {Vector3} from 'three';
import {diffuse} from './plaza-paving-photo-v42.mjs';
import {details} from './detail-kit-v58.mjs';
import {glaze} from './glass-v59.mjs';

// The terracotta bands stop at the piers, with a narrow folded sill
// above and a recessed dark return below. Keep the stair bay clear.
function facadeTrim(model){
 const {box,finish}=details(model,null);
 for(const [x,X] of [[-41.026,-32.258],[-31.65,-22.882],[-22.274,-13.506],[-12.898,-4.138],
  [-3.53,5.238],[13.558,22.326],[22.934,31.702],[32.31,41.078],[41.686,50.454],[51.062,59.822]]){
  for(const [y,Y] of [[15.04,16.184],[17.952,19.24],[20.96,22.312],[23.944,25.272]]){
   box(0xb4b5ab,x,X,-67.951,-67.761,Y-.04,Y+.014);
   box(0x624c42,x,X,-67.943,-67.826,y-.041,y+.007);
  }
 }
 // P13. The two rear office runs and the stair lights are staggered in
 // height. Leave the projecting lower cladding and its windows intact.
 function pair(x,X,y,h){
  const m=(x+X)/2;
  box(0xa9afae,x-.092,X+.092,-89.461,-89.276,y-.061,y+.015);
  box(0x525c5f,x-.05,X+.05,-89.378,-89.277,y+h-.014,y+h+.049);
  box(0x8d989b,m-.029,m+.029,-89.383,-89.302,y+.015,y+h-.014);
  box(0x788689,x,X,-89.361,-89.299,y+.272,y+.31);
 }
 for(const X of [25.744,30.472,35.104,39.744,44.384,48.928,53.472,57.928])
  for(const y of [17.634,21.178,24.818])pair(X-2.032,X,y,1.128);
 for(const X of [-37.528,-33.256,-28.616,-24.072,-19.528,-14.896,-10.168,-5.528,-.984,3.656])
  pair(X-2.032,X,25.362,1.128);
 for(const X of [9.128,12.76])for(const y of [16.41,19.778,23.226,27.226])pair(X-2.612,X,y,1.032);
 finish();
}

// V31 00:01–00:18. The long office fronts continue past the four panes
// by the lobby. Stop each reveal at the existing door or cross-wall.
function officeWindows(model,hall,cut){
 const windows=[[18.36,21.55],[22.99,26.93],[27.34,30.83],
  [22.44,24.55,true],[25.96,28.01,true],[31.78,35.44,true]];
 const openings=windows.map(([x,X,north])=>{
  const z=north?-78.48:-76.08;
  return [x,13.103,z-.074,X,15.613,z+.074];
 });
 for(const id of ['33_1','36_1'])cut(hall.getObjectByName('geometry_'+id),...openings);
 const clear=details(model,'3h-1f'),frost=details(model,'3h-1f');
 const {box:trim,finish}=details(model,'3h-1f');
 for(const [x,X,north] of windows){
  const z=north?-78.48:-76.08,m=(x+X)/2;
  const rail=0x909894;
  for(const u of [x,m,X])trim(rail,u-.022,u+.022,z-.077,z+.077,13.084,15.633);
  for(const y of [13.093,15.582])trim(rail,x,X,z-.079,z+.079,y,y+.043);
  clear.box(0xffffff,x,X,z-.006,z+.006,13.135,15.582);
  const face=z+(north?.012:-.012);
  frost.box(0xffffff,x,X,face-.003,face+.003,13.784,14.532);
  for(const y of [13.73,13.754,14.561,14.585])
   trim(0xb3c3c0,x,X,face-.002,face+.002,y,y+.011);
 }
 finish();
 for(const [kit,opacity] of [[clear,.17],[frost,.46]]){
  kit.finish();
  glaze(kit.group.children[0],opacity,0xb0c6c5);
 }
}

// The west and east pairs move with the Hall 3 door rig. The rear service
// entrance remains a fixed part of the outdoor survey.
export function fitHall3(model,{box,cut,block,surface}){
 const shell=model.getObjectByName('DMU_EXTERIOR');
 const outside=rgb=>shell.getObjectByName('exterior_'+rgb+'@1');
 const hall=model.getObjectByName('DMU_FLOOR_3h-1f');
 officeWindows(model,hall,cut);
 facadeTrim(model);
 // P15 and V03 00:21. The west cases protruded through the three
 // black wall joints. Keep other rooms' cases in the same source meshes.
 for(const id of ['73_2','74_2','254','255','256','257','258'])
  cut(hall.getObjectByName('geometry_'+id),[-8.74,13.91,-86.5,-4.71,15.24,-79.48]);
 const stone=outside('204_204_192'),glass=outside('108_132_144').material;
 const metal=outside('156_156_144').material,clay=outside('204_156_108');
 const frame=0x717875,pane=0x3c5156;

 // P03 / V31. The west door is under the bridge. Move its three decks
 // and the two downpipes to the corridor axis, leaving Hall 4 intact.
 const shift=4.52;
 function slide(id,x,X,y,Y,z,Z,dz){
  const mesh=outside(id),g=mesh.geometry,p=g.attributes.position;
  const point=new Vector3(),inv=mesh.matrixWorld.clone().invert();
  for(let i=0;i<p.count;i++){
   point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
   if(point.x<x||point.x>X||point.y<y||point.y>Y||point.z<z||point.z>Z)continue;
   if(id==='108_132_144'&&point.z>-83&&point.z<-80.6)continue; // Hall 4 classroom windows.
   point.z+=dz;point.applyMatrix4(inv);
   p.setXYZ(i,point.x,point.y,point.z);
  }
  p.needsUpdate=true;
  g.computeBoundingBox();g.computeBoundingSphere();
 }
 const caps=[18.61,22.658,26.706];
 cut(stone,...caps.map(y=>[-46.65,y-.01,-83.23,-41.35,y+.2,-80.37]));
 for(const id of ['204_204_192','204_204_204','144_144_144','108_132_144','156_156_144'])
  slide(id,-46.65,id==='144_144_144'?-41.98:-41.35,16.07,26.78,-83.22,-80.37,shift);
 slide('180_180_180',-41.85,-41.66,12.8,20,-83.09,-80.41,shift);
 for(const id of ['24_72_156','144_144_132'])slide(id,-42.04,-41.74,12.65,14.4,-76.76,-74.43,1.2);
 for(const y of caps){
  const top=y+1.52;
  for(const z of [-83.132+shift,-80.472+shift]){
   box('H3 bridge upper panes',glass,-46.62,-41.376,y,top,z-.01,z+.01);
   for(let i=0;i<=8;i++){
    const x=-46.60+i*.65;
    box('H3 bridge mullion',metal,x-.026,x+.026,y+.04,top,z-.04,z+.04);
   }
  }
 }
 box('H3 bridge roof',stone.material,-46.638,-41.366,28.226,28.41,-83.214+shift,-80.382+shift);

 // Continue the terracotta over the redundant opening and up to the
 // new left jamb, carrying the original panel joints across both.
 for(const id of ['33_1','34_2','31_2'])
  cut(hall.getObjectByName('geometry_'+id),[-41.69,12.98,-88.8,-41.613,16.19,-67.78]);
 const backing=outside('144_144_144');
 for(const mesh of [backing,clay])cut(mesh,[-41.8,12.91,-78.21,-41.49,15.45,-76.35]);
 for(const mesh of [stone,outside('168_180_180'),outside('84_96_96')])
  cut(mesh,[-41.49,12.91,-78.67,-41.15,15.54,-76.14]);
 box('H3 west infill',backing.material,-41.612,-41.59,12.76,14.76,-78.59,-78.21);
 for(const y of [12.78,13.316,13.844,14.38]){
  for(const [z,Z] of [[-82.772,-82.18],[-82.164,-80.82],[-78.588,-78.21]])
   box('H3 west panel',clay.material,-41.62,-41.613,y,Math.min(y+.52,z>-79?14.756:14.9),z,Z);
 }
 for(const [z,Z] of [[-78.48,-78.21],[-76.35,-76.08]])
  box('H3 west return',metal,-41.666,-41.488,12.755,16.08,z,Z);
 box('H3 west sill',0xb6b1a5,-42.38,-41.47,12.74,12.93,-78.34,-76.22);
 for(const z of [-78.21,-76.35])
  box('H3 west stile',frame,-41.575,-41.52,12.93,15.44,z-.03,z+.03);
 for(const y of [15.11,15.39])
  box('H3 west rail',frame,-41.579,-41.52,y,y+.065,-78.21,-76.35);
 const blue=outside('24_72_156').material;
 box('H3 pinboard post',blue,-41.936,-41.848,12.68,14.318,-75.534,-75.43);
 box('H3 pinboard base',blue,-42.024,-41.752,12.678,12.766,-75.59,-75.374);
 surface(-42.38,-41.47,-78.34,-76.22,12,13.2,()=>12.93);
 block(-42.03,-41.75,-75.59,-73.24,12.6,14.4);
 block(-41.62,-41.49,-83.06,-78.21,12.6,15.3);

 // P13 / V18, 29–35 s. The new cladding buried the double doors 80 cm
 // behind its face. Recess the pair just behind the next window's reveal.
 const opening=[-7.52,12.68,-90.03,-5.54,15.31,-89.91];
 for(const rgb of ['168_168_168','108_108_108'])cut(outside(rgb),opening);
 for(const rgb of ['168_180_180','84_96_96'])cut(outside(rgb),[-7.52,12.49,-89.28,-5.54,14.92,-89.06]);
 box('H3 rear glazing',pane,-7.52,-5.54,12.69,15.31,-89.81,-89.78);
 for(const x of [-7.52,-5.60])box('H3 rear reveal',metal,x,x+.06,12.69,15.31,-90,-89.77);
 box('H3 rear stile',metal,-6.56,-6.50,12.69,15.31,-89.87,-89.80);
 box('H3 rear transom',metal,-7.46,-5.60,14.84,14.93,-89.875,-89.81);
 box('H3 rear lintel',metal,-7.52,-5.54,15.26,15.31,-90,-89.77);
 box('H3 rear sill',stone.material,-7.52,-5.54,12.67,12.706,-90,-89.77);
 // The pulls and their two stand-offs per leaf are fitted with the soffit.
 block(-7.52,-5.54,-89.81,-89.78,12,14.9);

 // Clear the buried curtain wall and the old fixed pulls inside the reveal.
 for(const rgb of ['168_180_180','168_168_168','84_96_96','204_204_192','168_108_84','204_156_108'])
  cut(outside(rgb),[59.81,12.79,-79.19,62.55,15.53,-76.12],
                   [62.53,12.79,-79.025,62.70,15.02,-77.175]);

 // P22–23. The side gallery meets the glazed link at a T. Its dark
 // panes and narrow transom used to pass through the link's roof.
 cut(outside('72_96_96'),[63.30,16.38,-87.69,63.41,18.24,-85.075]);
 cut(outside('168_180_180'),[63.37,17.19,-87.57,63.46,18.25,-85.21]);
 const cap=0x9da8ad;
 box('H3 gallery cap',cap,60.42,63.49,18.222,18.315,-88.984,-75.719);
 box('H3 gallery cap',cap,63.49,64.975,18.119,18.315,-87.69,-85.076);
 for(let i=1;i<=7;i++){
  const z=-75.8-i*1.86;
  box('H3 gallery seam',metal,60.48,63.49,18.315,18.337,z-.014,z+.014);
 }
 box('H3 gallery fascia',metal,63.45,63.506,18.134,18.323,-88.984,-87.69);
 box('H3 gallery fascia',metal,63.45,63.506,18.134,18.323,-85.076,-75.719);

 // P22. Leave the path alongside the east door clear of both stair cheeks.
 for(let i=0;i<2;i++){
  const x=63.22-i*.31,y=12.676+i*.136;
  box('H3 east step',0xa0907b,62.57,x,y-.136,y,-79.18,-77.02);
  box('H3 east nosing',0xf4bd36,x-.055,x-.018,y,y+.004,-79.16,-77.04);
 }
 surface(62.57,63.22,-79.18,-77.02,12.15,13.1,x=>x<62.91?12.812:12.676);
 block(62.50,62.65,-88.98,-79.04,11.9,15.2);
 block(62.50,62.65,-77.16,-76.95,11.9,15.2);

 // The ground mesh follows the slope below the walkway, dipping almost
 // a metre under the bridge. Span it from the stair head to the rear lane.
 const a=-78.84,b=-89.882,front=12.545,rear=12.664;
 const paving=diffuse([169,140,106]);
 function pavers(X,z,Z,y){
  const m=outside('168_144_108').material.clone();
  m.map=paving;m.color.set(0xffffff);
  const slab=box('H3 east walk',m,62.56,X,y-.28,y,z,Z);
  const {uv,position}=slab.geometry.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(position.getX(i)+(X-62.56)/2)/.8,(position.getZ(i)+(Z+z)/2-a)/.4);
  slab.userData.dmuPlazaPavers=true;
  return slab;
 }
 pavers(64.376,a,-70.18,front);
 const deck=pavers(64.958,b,a,(front+rear)/2);
 deck.rotation.x=Math.atan2(rear-front,a-b);
 surface(62.56,64.958,b,a,12,13.1,(_,z)=>front+(rear-front)*(a-z)/(a-b));
 box('H3 east guard base',stone.material,64.77,64.96,11.65,12.68,-84.60,-80.06);
 for(let i=0;i<=28;i++){
  const z=-84.58+4.5*i/28;
  box('H3 east baluster',frame,64.82,64.86,12.68,13.62,z-.014,z+.014);
 }
 box('H3 east handrail',metal,64.79,64.89,13.6,13.66,-84.59,-80.06);
 block(64.78,64.96,-84.58,-80.05,12,13.67);
 block(64.958,65.12,-94.8,-84.58,12,15);

 // The two fixed grilles in P22 flank a central opening. Keep its centre
 // on the through route, and leave the turn to the rear clear of the wall.
 for(const x of [62.56,64.43]){
  for(let i=0;i<=5;i++){
   const u=x+i*.106;
   box('H3 gate bar',frame,u-.015,u+.015,12.638,14.61,-88.66,-88.62);
  }
  for(const y of [12.675,13.54,14.57])box('H3 gate rail',frame,x,x+.53,y,y+.045,-88.67,-88.61);
  block(x,x+.53,-88.67,-88.61,12,14.62);
 }
 box('H3 gate header',frame,62.56,64.96,14.61,14.68,-88.67,-88.61);
 box('H3 side return',stone.material,59.996,62.56,12.31,rear,-89.882,-88.975);
 box('H3 rear support',0x8e8d82,59.996,64.958,5.4,12.48,-94.914,b);
 box('H3 rear apron',0x8a8982,59.996,64.958,12.48,rear,-94.914,b);
 surface(59.996,64.958,-94.914,b,12,13.1,()=>rear);
 surface(60.48,62.56,b,-88.975,12,13.1,()=>rear);
 block(60.38,60.482,-89.85,-88.975,12,15);
 block(60.48,62.56,-88.976,-88.91,12,15);
 block(59.91,64.96,-94.96,-94.77,12,14.5);
 box('H3 rear kerb',stone.material,60.94,64.958,12.63,12.825,-94.954,-94.771);
 for(const x of [60.96,62.96,64.92])
  box('H3 rear post',frame,x-.04,x+.04,rear,14.47,-94.904,-94.816);
 for(let i=0;i<11;i++){
  const y=12.89+i*.144;
  box('H3 rear rail',0x434948,60.94,64.958,y,y+.08,-94.89,-94.834);
 }

 // The vending machine and smoking area are reported, not surveyed.
 // Their positions are estimated within the recess against Hall 2.
 box('Drinks machine',0xa8312d,64.12,64.94,rear,14.49,-92.37,-91.19);
 box('Drinks display',0xe5e6dd,64.09,64.12,13.57,14.36,-92.29,-91.27);
 const cans=[0x336886,0xba4c41,0xd59843,0x618358];
 for(let row=0;row<3;row++){
  const y=13.62+row*.24;
  box('Drinks rack',0x37484a,64.055,64.09,y,y+.04,-92.26,-91.30);
  for(let j=0;j<8;j++){
   const z=-92.22+j*.12;
   box('Drinks',cans[(row+j)%4],64.06,64.09,y+.044,y+.193,z,z+.074);
  }
 }
 box('Payment panel',0x363e42,64.075,64.12,13.24,13.51,-92.25,-92.01);
 box('Pickup slot',0x2e3539,64.08,64.12,12.85,13.03,-92.08,-91.45);
 block(64.06,64.94,-92.37,-91.19,12,14.49);
 box('Smoking area bin',metal,62.11,62.45,rear,13.52,-94.46,-94.12);
 box('Ash tray',0x43494a,62.14,62.42,13.52,13.54,-94.43,-94.15);
 box('Smoking sign',0x21685c,61.99,62.57,13.94,14.29,-94.84,-94.80);
 box('Smoking sign pictogram',0xeaece9,62.09,62.39,14.045,14.094,-94.8,-94.79);
 for(const x of [62.407,62.444]){
  box('Smoking sign tip',0xeaece9,x,x+.021,14.045,14.094,-94.8,-94.79);
  box('Smoking sign smoke',0xeaece9,x,x+.014,14.12,14.21,-94.8,-94.79);
 }
 block(62.11,62.45,-94.46,-94.12,12,13.54);
}
