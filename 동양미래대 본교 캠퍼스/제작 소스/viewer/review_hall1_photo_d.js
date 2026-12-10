// Hall 1: two small, independently removable furnishings/ceiling details.
// Local axes: plan (u,v,h) -> Three (u,h,-v), metres. No change to plan/nav.
// Only the observed face is drawn; there is no reconstructed hidden room.
import {createPlanShapes} from './plan_geometry_shapes.js';

const glyphs={
 A:['01110','10001','11111','10001','10001'], C:['01111','10000','10000','10000','01111'],
 E:['11111','10000','11110','10000','11111'], F:['11111','10000','11110','10000','10000'],
 H:['10001','10001','11111','10001','10001'], I:['111','010','010','010','111'],
 L:['1000','1000','1000','1000','1111'], M:['10001','11011','10101','10001','10001'],
 O:['01110','10001','10001','10001','01110'], P:['11110','10001','11110','10000','10000'],
 R:['11110','10001','11110','10100','10010'], S:['01111','10000','01110','00001','11110'],
 T:['11111','00100','00100','00100','00100'], U:['10001','10001','10001','10001','01110'],
 Y:['10001','10001','01010','00100','00100']
};
const steel='#292b2d',lampFace='#dddcd0';

function cornerPlaque(b){
 // The secondary wide view shows the right end of the big timeline crossing
 // over the edge of THIS panel in the image. The big timeline itself is not
 // this plaque. Its western return is the approximate registration anchor.
 const x=16.525, v0=5.185, lower=.45, h=1.39, w=1.48;
 // Only the photographed sliver of the backing is introduced, attached to
 // the existing timeline-wall end, not an inferred wall closing the room.
 b.box('#8c9496',x-.012,v0+w/2,.012,.048,w+.10,2.17);
 b.box('#dcd9ca',x+.020,v0+w/2,lower,.015,w,h);
 // Local display coordinates: s increases rightward on the visible front.
 const front=x+.031;
 const print=(c,s,z,sw,sh,d=.001)=>{if(sw>0&&sh>0)b.face(c,[
    [front+d,v0+s,lower+z], [front+d,v0+s+sw,lower+z],
    [front+d,v0+s+sw,lower+z+sh], [front+d,v0+s,lower+z+sh]
 ]);};
 const line='#504e46', gray='#8c8980', pale='#e8e6dc', pads=.038;
 print(line,pads,pads,w-2*pads,.004);print(line,pads,h-pads-.004,w-2*pads,.004);
 print(line,pads,pads,.004,h-2*pads);print(line,w-pads-.004,pads,.004,h-2*pads);
 // The title is the building's display title. All small image and text cards
 // are geometric abstractions; no photographs, student or staff data embedded.
 let sx=.092;const text='CAMPUS LIFE HISTORY', width=.64, charUnits=[...text].map(c=>c===' '?3:(glyphs[c][0].length+1));
 const unit=width/charUnits.reduce((a,c)=>a+c,0);
 for(let ci=0;ci<text.length;ci++){const chars=glyphs[text[ci]];
   if(chars)for(let row=0;row<chars.length;row++){let start=-1;for(let col=0;col<=chars[row].length;col++){
    const ink=chars[row][col]==='1';if(ink&&start<0)start=col;
    if(!ink&&start>=0){print('#6b685d',sx+start*unit,1.093+(4-row)*.0105,(col-start)*unit,.0105,.0022);start=-1;}
   }}
   sx+=charUnits[ci]*unit;
 }
 for(let i=0;i<6;i++){const zz=h-.14-i*.045;print(line,.835,zz,.48,.034,.002);print(pale,.835+.026,zz+.014,.28+((i*5)%4)*.027,.004,.003);}
 const cw=.221,ch=.207,pitch=.247,vd=.232;
 const colors=['#666f79','#7e8678','#9c9890','#667b8c','#8a7565','#797f74','#92919b'];
 for(let row=0;row<3;row++)for(let col=0;col<5;col++){
   const s=.111+col*pitch,z=.208+(2-row)*vd;
   print(gray,s+.006,z-.006,cw,ch,.002);print(pale,s,z,cw,ch,.003);
   if((row+col)%2===1){
    const k=(row*5+col)%colors.length;
    print(colors[k],s+.012,z+.023,cw-.023,ch-.044,.004);
    print('#a29f93',s+.012,z+.10,cw-.023,.034,.005);
    print(colors[(k+3)%colors.length],s+.05,z+.043,.05,.039,.006);
   }else{
    print(line,s+.046,z+.146,cw-.090,.010,.004);print(gray,s+.072,z+.124,cw-.135,.005,.004);
    for(let k=0;k<3;k++)print('#aaa798',s+.023,z+.046+k*.016,cw-.051-(k===0?.045:0),.004,.004);
   }
 }
}
function loungeTrackReturns(b){
 // The existing three east-west rails (plan_film_hqground) and all their
 // lamps remain. In the still they form bays, suspended on fine stems rather
 // than three unrelated parallel bars. Only the transverse links are added.
 const low=3.17, h=.044, end1=14.01+.0225, end2=17.01-.0225;
 for(const u of [19.69,24.05]){
   b.box(steel,u,(end1+end2)/2,low,.046,end2-end1,h);
   for(const v of [14.50,16.50]) b.beam('#383b3b',[u,v,low+h],[u,v,3.475],.009,7);
 }
 // Two aiming heads occur off the return, not on top of any pre-existing lamp.
 for(const [u,v,sign] of [[19.69,15.25,1],[24.05,16.05,-1]]){
   b.beam('#3d4243',[u,v,3.17],[u,v,3.110],.013,7);
   const a=[u,v,3.119], c=[u+.057*sign,v-.021,3.002], t=[u+.060*sign,v-.022,2.996];
   b.beam(steel,a,c,.046,12);b.beam(lampFace,c,t,.038,12);
 }
}

export function addHall1PhotoD(T,level){
 if(level.plan.id!=='1h-1f')return null;
 const mount=new T.Group();mount.name='photoReview/Hall1/groupD';
 const cache=new Map(),mat=c=>{if(!cache.has(c))cache.set(c,new T.MeshStandardMaterial({
   name:'photo-d/'+c,color:c,roughness:.82,metalness:0}));return cache.get(c)};
 for(const [id,fn] of [['hq-history-corner-plaque',cornerPlaque],['hq-welcome-suspended-track-returns',loungeTrackReturns]]){
   const g=new T.Group();g.name='photo/'+id;
   g.userData={reviewId:id,campus_plan_floor:'1h-1f',registration:'estimated',metricSurvey:false};
   const b=createPlanShapes(T,g,mat,id);fn(b);b.finish();mount.add(g);
 }
 level.group.add(mount);return mount;
}

