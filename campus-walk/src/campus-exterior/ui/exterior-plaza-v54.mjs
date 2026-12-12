// Parking entrances on the plaza (161800) and by the field (P30, V06).
// Only the flights visible from outdoors are known. End at a closed landing.
const steel=0x697477,stone=0xb5b2a8;
function stair({box,cut,block,surface},ground,x,X,z,Z,h,n){
 const start=x+.66,run=.30,rise=.16,end=start+n*run,bottom=h-n*rise;
 cut(ground,[start,h-.6,z+.16,X-.16,h+.04,Z-.16]);
 box('Stair sill',stone,x,start,h-.28,h,z,Z);
 box('Lower landing',0x858681,end,X,bottom-.18,bottom,z,Z);
 box('Landing end',0xadaea8,X-.16,X,bottom,h,z,Z);
 for(let i=0;i<n;i++){
  const y=h-(i+1)*rise,a=start+i*run;
  box('Granite tread',0xbcbab2,a,a+run,y-.24,y,z+.16,Z-.16);
  box('Tread edge',i?0x8d8b83:0xcead54,a+run-.061,a+run-.012,y,y+.006,z+.16,Z-.16);
 }
 for(const w of [z+.08,Z-.08]){
  box('Stair side',0xbabbb2,x,X,bottom-.2,h+.12,w-.08,w+.08);
  block(x,X,w-.08,w+.08,bottom-.35,h+.44);
  for(const u of [x+.03,(x+X)/2,X-.05]){
   box('Canopy column',steel,u-.066,u+.066,h+.10,h+2.45,w-.066,w+.066);
   if(w<Z-.12)box('Roof beam',steel,u-.06,u+.06,h+2.34,h+2.43,z,Z);
  }
  for(let i=0;i<6;i++){
   const u=x+i*(X-x)/5;
   box('Rail upright',steel,u-.023,u+.023,h+.12,h+1.08,w-.023,w+.023);
  }
  for(const y of [.41,.74,1.06]){
   box('Stair guard',steel,x,X,h+y,h+y+.04,w-.022,w+.022);
   if(w<Z-.12)box('Landing guard',steel,X-.065,X-.025,h+y,h+y+.04,z,Z);
  }
 }
 block(X-.16,X,z,Z,bottom-.35,h+.45);
 // The same numbers drive the tread faces and the walking surface.
 surface(x,X,z,Z,bottom-.38,h+.4,u=>h-rise*Math.min(n,Math.max(0,Math.floor((u-start)/run)+1)));
}

export function fitPlaza(model,tools){
 const {box,cut,block,surface}=tools;
 const shell=model.getObjectByName('DMU_EXTERIOR');
 const part=id=>shell.getObjectByName('exterior_'+id+'@1');
 // Retain the 3 parking roof, remove the two thin posts within the new stairs.
 cut(part('120_132_132'),[-26.18,12.93,-63.12,-25.99,15.34,-60.40]);
 stair(tools,part('156_156_156'),-34.02,-26.17,-63.43,-59.66,12.924,18);
 // The old tilted frame was mostly embedded in Hall 4's end wall.
 const apron=part('168_168_156');
 const old=[-64.47,12.65,-88.5,-58.48,15.45,-82.58];
 cut(apron,old,[-63.23,12.42,-88.37,-63.09,12.66,-88.21],[-63.83,12.42,-85.94,-63.65,12.66,-85.79]);
 cut(part('168_180_180'),old);
 const x=-63.65,X=-59.03,z=-90.35,Z=-86.78,h=12.62;
 stair(tools,apron,x,X,z,Z,h,10);
 const glass=part('168_180_180').material;
 for(let i=0;i<4;i++){
  const u=x+i*(X-x)/4;
  box('Field roof pane',glass,u,u+(X-x)/4,h+2.45,h+2.49,z,Z);
  box('Field side pane',glass,u+.04,u+(X-x)/4-.04,h+1.1,h+2.36,Z-.10,Z-.06);
  box('Field mullion',steel,u-.034,u+.034,h+.12,h+2.44,Z-.11,Z-.05);
 }
 for(const w of [z+.08,Z-.08])box('Field roof edge',steel,x-.15,X+.15,h+2.38,h+2.53,w-.085,w+.085);

 // V24, 17.35 s. A metal grate spans the void between the west wall and deck.
 box('Library grate support',0x575f5f,-5.97,-.47,12.71,12.92,-30,-18.8);
 for(let i=0;i<48;i++){
  const u=-5.92+i*.114;
  box('Library grate',0x89928f,u,u+.045,12.92,12.948,-29.94,-18.8);
 }
 for(let i=0;i<12;i++){
  const w=-29.95+i;
  box('Grate crosspiece',steel,-5.97,-.47,12.92,12.955,w,w+.045);
 }
 box('Deck return',0x919697,-5.97,-5.78,12.88,14.68,-29.48,-18.79);
 box('Grate end wall',0xaa9e93,-5.97,-.47,12.68,14.05,-19.02,-18.79);
 box('Grate rail',steel,-5.97,-.47,14.05,14.1,-19.02,-18.79);
 box('Planter kerb',0x9b8579,-5.96,-.52,12.89,13.21,-30.51,-29.51);
 for(let i=0;i<12;i++){
  const u=-5.95+i*.45;
  box('Plaza hedge',i%2?0x646e39:0x606a35,u,u+.45,13.21,13.77+(i%3)*.025,-30.46,-29.55);
 }
 block(-5.97,-.5,-30.51,-18.79,12.1,14.75);

 // V24, 21.7 s. The ramp rises to the existing raised sill at the plaza doors.
 const a=9.28,b=13.84,delta=.118;
 const slope=(name,color,y,t,z,Z)=>{
  const p=box(name,color,a,b,y,y+t,z,Z);
  p.rotation.z=Math.atan2(delta,b-a);
 };
 slope('Library access ramp',0xbab4aa,12.875,.104,-29.51,-28.05);
 box('Ramp landing',stone,b,15.4,12.90,13.038,-29.51,-28.73);
 surface(a,15.4,-29.51,-28.05,12.6,13.35,u=>12.92+delta*Math.min(1,(u-a)/(b-a)));
 for(const w of [-29.58,-28.0]){
  slope('Ramp edge',0xaf978b,12.9,.24,w-.072,w+.072);
  for(const y of [13.60,13.87])slope('Ramp handrail',0x98a3a3,y,.044,w-.024,w+.024);
  for(let j=0;j<=4;j++){
   const u=a+(b-a)*j/4;
   box('Ramp stanchion',steel,u-.025,u+.025,13.05,13.84+delta*j/4,w-.025,w+.025);
  }
  block(a,b,w-.07,w+.07,12.6,13.48);
 }
 box('Library border',0xa88d80,.28,8.71,12.90,13.32,-30.03,-28.07);
 box('Library hedge',0x5e6d38,.42,8.57,13.32,13.89,-29.89,-28.21);
 block(.28,8.71,-30.03,-28.07,12.54,13.63);
}
