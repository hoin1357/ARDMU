import {Group,Matrix4} from 'three';
import {details} from './detail-kit-v58.mjs';
import {glaze} from './glass-v59.mjs';
import {grid,room} from './survey-fit-v49.mjs';
import {makePortal} from './walk-world.js';

const floor='3h-1f',east=Math.PI/2,wall='geometry_33_1';
const pairs=[
 // id, destination, hinge plane, sill, centre, half width, export pair
 ['h3-west','4호관 연결교 쪽',-41.54,12.93,-77.28,.9,12],
 ['h3-west-inner','4호관 방면 복도',-39.51,13,-77.28,.9,12],
 ['h3-east','2호관 쪽',62.56,12.812,-78.10,.9,16],
 ['h3-east-inner','반도체클린룸 앞',55.13,13,-77.28,1.1,20]
];
const leaf=(id,i)=>'Door_'+id+'_'+i;

export function fitH3Links(model){
 const {box,node,cut,group}=room(model,floor,[0,0,0]);
 const mesh=n=>node('geometry_'+n+'_2');
 // Keep the plain backing (88), lettering and both directories. These three
 // meshes contain only the 24 horizontal strips on the entrance panel.
 for(const n of [89,90,91])mesh(n).removeFromParent();
 const glass=glaze(mesh(35),.14).material,metal=mesh(31).material;
 // V31 01:24–01:35. Both exits line up with the corridor. Keep the
 // original stair enclosure intact and open only the end of the hall.
 for(const n of ['33_1','34_2','36_1','31_2','35_2'])
  cut('geometry_'+n,[-41.67,-41.42,12.93,15.45,-78.21,-76.35]);
 box(glass,-41.555,-41.535,-78.18,-76.38,15.17,15.40);
 for(const z of [-78.395,-76.165])box(metal,-39.55,-39.47,z-.024,z+.024,13,16.18);
 for(const z of [-78.205,-76.355])box(metal,-39.55,-39.47,z-.025,z+.025,13,16.18);
 box(glass,-39.52,-39.50,-78.41,-78.18,13,16.17);
 box(glass,-39.52,-39.50,-76.38,-76.15,13,16.17);
 box(glass,-39.52,-39.50,-78.18,-76.38,15.18,16.17);
 box(metal,-39.55,-39.47,-78.18,-76.38,15.18,15.23);

 // P20–22. Continue the cleanroom corridor through the second aperture
 // to the stepped outside edge. Keep the exported inner transom.
 box(wall,59.82,62.29,-79.205,-76.08,12.75,13);
 box(wall,62.29,62.57,-79.205,-76.08,12.69,12.812);
 box(wall,59.82,62.56,-79.28,-79.165,12.77,15.64);
 box(wall,59.82,62.56,-76.15,-76.05,12.77,15.64);
 box(wall,59.81,59.92,-79.17,-78.45,13,15.66);
 box(wall,59.84,62.56,-79.25,-76.12,15.52,15.65);
 box(wall,62.46,62.55,-79.17,-76.10,15,15.61);
 for(const [z,Z] of [[-79.17,-79.0],[-77.20,-76.12]])box(wall,62.45,62.55,z,Z,12.81,15);
 for(const z of [-79.025,-77.175])box(metal,62.49,62.612,z-.03,z+.03,12.812,15.03);
 box(metal,62.49,62.612,-79.04,-77.16,14.993,15.048);

 // P20–22. The inner doorway opens beside the cleanroom stair. Its
 // original 12 treads, landing and handrails are behind a corridor wall.
 for(const n of ['33_1','34_2','36_1'])
  cut('geometry_'+n,[55.03,59.43,12.98,15.66,-78.56,-78.39]);
 for(const x of [55.03,59.43])
  box(wall,x-.0275,x+.0275,-83.88,-78.409,13,16.18);
 box(wall,55.03,59.43,-83.908,-83.853,13,16.18);
 box(wall,55.03,59.43,-78.54,-78.42,15.64,15.66);

 // The glass, stiles and both handles on a leaf share one world-space
 // hinge. Both west pairs use the same frame and glass.
 for(const [id,,x,y,z,,first] of pairs){
  const offset=new Matrix4().makeTranslation(x-({12:-41.57,16:59.83,20:55.13})[first],y-13,z+77.28);
  for(let i=0;i<2;i++){
   const n=first+i*2,g=new Group();
   g.name=leaf(id,i);group.add(g);
   for(const k of [n,n+1]){
    const o=mesh(k),m=id==='h3-west'?o.clone():o;
    if(m!==o)m.name=g.name+'_'+k;
    if(k===n)glaze(m,.15);
    m.matrix.copy(offset).multiply(o.matrixWorld);m.matrixAutoUpdate=false;
    g.add(m);
   }
  }
 }
 signs(model);
}

function signs(model){
 const {box,sign,tileGrid,finish}=details(model,floor);
 const white=0xe5e4de,ink=0x303033,wine=0x7a3944;
 tileGrid(59.83,62.29,-79.16,-76.15,13.002);
 // Match the dark risers, contrasting edges and timber handrail of P17
 // to the east flight's surveyed 3.76 m run and 1.98 m rise.
 for(let i=0;i<12;i++){
  const z=-79.12-i*3.76/12,y=13.165+i*.165;
  box(0x373639,55.06,59.40,z,z+.004,y-.165,y-.023);
  box(0x79726a,55.06,59.40,z,z+.013,y-.023,y);
  if(i===0||i===11)box(0xe3ae33,55.10,59.36,z-.078,z-.018,y+.004,y+.008);
 }
 const length=Math.hypot(3.76,1.98);
 box(0xb67840,59.342,59.401,-81-length/2,-81+length/2,14.94,14.986).rotation.x=Math.atan2(1.98,3.76);
 box(0xb67840,59.342,59.401,-83.827,-82.87,15.93,15.976);
 box(0xb67840,59.342,59.401,-79.13,-78.80,13.95,13.996);
 box(0x3e4040,60.51,62.24,-78.94,-77.20,13.003,13.013);
 for(const [x,z,d] of [[62.42,-78.1,-east],[55.06,-77.28,-east],[55.20,-77.28,east]]){
  box(0x939999,x-.025,x+.025,z-.187,z+.187,15.215,15.405);
  sign(x+Math.sign(d)*.027,15.31,z,d,.346,.156,'비상구',0xffffff,0x226856);
 }
 // V03 00:05.6, 00:09.6 and P15. The entrance pier separates the
 // headers over the main stair and the information board.
 box(white,5.09,8.15,-78.458,-78.386,15.627,15.973);
 box(white,9.81,12.95,-78.45,-78.36,15.627,15.973);
 sign(5.285,15.799,-78.38,0,.14,.163,'◀',wine);
 sign(5.71,15.8,-78.38,0,.631,.296,'101 ~ 105\n113 ~ 114',ink);
 for(const [x,color] of [[6.13,wine],[6.267,0x25385c]]){
  sign(x,15.878,-78.38,0,.068,.076,'●',color);
  box(color,x-.014,x+.014,-78.383,-78.38,15.701,15.837);
  if(color===wine)sign(x,15.792,-78.378,0,.124,.14,'▲',color);
  else box(color,x-.04,x+.04,-78.383,-78.38,15.757,15.837);
 }
 sign(7.169,15.80,-78.38,0,.152,.176,'▲',wine);
 sign(7.715,15.801,-78.38,0,.738,.179,'201 ~ 219',ink);
 sign(10.04,15.8,-78.354,0,.152,.176,'▲',wine);
 sign(10.57,15.801,-78.354,0,.738,.179,'201 ~ 219',ink);
 sign(12.24,15.801,-78.354,0,.738,.179,'106 ~ 112',ink);
 sign(12.76,15.8,-78.354,0,.14,.163,'▶',wine);
 for(const x of [5.135,6.714,8.106,9.855,11.38,12.902])for(const y of [15.67,15.935]){
  const z=x<9?-78.386:-78.36;
  box(0x898988,x-.013,x+.013,z,z+.009,y-.013,y+.013);
 }
 for(const x of [-41.46,-39.46])
  sign(x,15.297,-77.28,east,.44,.194,'출구',0xffffff,0x236854);
 // V31 00:01–10 and 01:13–23. Match each crossbeam to its black tile
 // inlay. The numbers are on the ends nearest the respective rooms.
 for(const [x,left,right] of [
  [36.33,null,['110-1','통합공동훈련센터']],
  [29.88,null,['110-2','컴퓨터공학부 학회실']],
  [23.71,['107','상담실'],['111','대의원회']],
  [-25.32,null,['114','세미나실']],
  [-28.87,['102','전산실습실']]
 ]){
  box(white,x-.075,x+.075,-78.42,-76.14,15.31,16.18);
  box(ink,x-.08,x+.08,-78.42,-76.14,15.27,15.31);
  box(ink,x-.08,x+.08,-78.42,-76.14,13.002,13.006);
  for(const side of [1,-1]){
   const z=-77.28+side*1.124;
   const label=side>0?left:right;
   box(ink,x-.079,x+.079,z-.019,z+.019,label&&x!==23.71?15.17:13.003,15.278);
   if(!label)continue;
   const [number,title]=label,w=number.length>3?.494:.285;
   for(const dir of [1,-1]){
    const X=x+dir*.079;
    sign(X,15.438,z-side*(.046+w/2),dir*east,w,.203,number,wine);
    sign(X,15.425,z-side*(w+.313),dir*east,.497,.079,title,ink);
   }
  }
 }
 finish();
}

export function walkH3Links(data){
 const nav=data.worldNav,f=nav.floors[floor];
 // The export stopped at the old east plane. Extend it only as far as
 // the two-step landing, and keep all cells outside the vestibule closed.
 const [,,w,d]=f.gr,extended=w+11,bytes=atob(f.grid),pad='\xff'.repeat((extended-w)*2);
 let rows='';
 for(let j=0;j<d;j++)rows+=bytes.slice(j*w*2,(j+1)*w*2)+pad;
 f.grid=btoa(rows);f.gr[2]=extended;
 // Registered floor offset is (-.24, .47, .39). Grid expects coordinates
 // in the source frame, while the doorway survey uses world metres.
 grid(data,floor,[.24,12.53,-.39],[
  [-41.16,-38.9,-77.92,-76.65,true],
  [54.70,55.60,-78.06,-76.50,true],
  // Open only the two blocked rows before the surveyed stair heights.
  [55.31,59.15,-78.70,-78.19,true],
  [59.55,60.3,-77.89,-76.67,true],
  [60.22,62.38,-78.84,-76.46,true]
 ]);
 for(const [id,name,x,y,z,w] of pairs){
  const side=x<0?-1:1,inside=id.endsWith('-inner');
  const bank={id,label:'3호관 '+name,floor,interiorOnly:inside,
   leaves:[1,-1].map((s,i)=>({node:leaf(id,i),hinge:[x,y,z+w*s],end:[x,y,z],top:y+2.18,angle:s*side*east}))};
  if(!inside){
   bank.outside=[x+side*.30,y,z];bank.inside=[x-side*.64,13,z];
   nav.portals.push({...makePortal(bank),reviewRiserAt:x<0?0:.27,standOutside:[x+side*1.74,x<0?12.76:12.545,z]});
  }
  data.doors.push(bank);
 }
}
