import {Group,Matrix4} from 'three';
import {details} from './detail-kit-v58.mjs';
import {glaze} from './glass-v59.mjs';
import {grid,room} from './survey-fit-v49.mjs';
import {makePortal} from './walk-world.js';

const floor='3h-1f',east=Math.PI/2,wall='geometry_33_1';
const pairs=[
 // id, destination, hinge plane, sill, centre, half width, export pair
 ['h3-west','4호관 연결교 쪽',-41.54,12.93,-81.8,.9,12],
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
 // P05 puts the west door under the bridge, beside the stair. Preserve
 // the classroom side of the stair and expose the lane along its left.
 for(const n of ['33_1','34_2','36_1','31_2','35_2','52_2','55_2'])
  cut('geometry_'+n,[-41.71,-39.47,12.92,16.16,-82.86,-78.39],
                    [-41.67,-41.42,12.93,16.17,-78.50,-76.08]);
 box(wall,-41.57,-41.48,-80.88,-76.115,12.92,16.18);
 box(wall,-39.53,-39.43,-82.83,-78.42,13,16.18);
 box(wall,-41.51,-39.48,-82.92,-82.79,13,16.18);
 box(wall,-41.56,-41.43,-82.79,-82.72,12.93,16.18);
 box(wall,-41.56,-41.45,-82.76,-80.86,15.42,16.18);
 box(glass,-41.555,-41.535,-82.71,-80.89,15.17,15.40);
 box(wall,-41.55,-39.51,-82.83,-78.39,12.88,13);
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

 // The glass, stiles and both handles on a leaf share one world-space
 // hinge. Reuse the west pair for the second doorway in its return.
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
 tileGrid(-41.45,-39.5,-82.79,-78.48,13.002);
 tileGrid(59.83,62.29,-79.16,-76.15,13.002);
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
 // The outer door is around the corner from the end of the hall.
 sign(-41.476,14.905,-77.28,east,.88,.224,'출구  ▶',0xffffff,0x236854);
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
  [-41.51,-39.45,-83,-78,false],
  [-41.18,-39.86,-82.5,-77.14,true],
  [-41.16,-38.9,-77.92,-76.65,true],
  [54.70,55.60,-78.06,-76.50,true],
  [59.55,60.3,-77.89,-76.67,true],
  [60.22,62.38,-78.84,-76.46,true]
 ]);
 for(const [id,name,x,y,z,w] of pairs){
  const side=x<0?-1:1,inside=id.endsWith('-inner');
  // Leave the narrow west turn clear when both pairs are open.
  const swing=id==='h3-west'?-side:side;
  const bank={id,label:'3호관 '+name,floor,interiorOnly:inside,
   leaves:[1,-1].map((s,i)=>({node:leaf(id,i),hinge:[x,y,z+w*s],end:[x,y,z],top:y+2.18,angle:s*swing*east}))};
  if(!inside){
   bank.outside=[x+side*.30,y,z];bank.inside=[x-side*.64,13,z];
   nav.portals.push({...makePortal(bank),reviewRiserAt:x<0?0:.27,standOutside:[x+side*1.74,x<0?12.76:12.545,z]});
  }
  data.doors.push(bank);
 }
}
