import { addPlanFurniture } from './plan_geometry_furniture.js';

// In the 00:45–00:49 library sweep, the public counter and the office share a
// doorway in a full-height wall of display cubbies. The 401 office footprint
// is on the drawing. Its workstations beyond the filmed threshold are inferred.
const timber='veneer:#a7835d', recess='veneer:#826348';
const covers=['#b24640','#e2d6bb','#717e88','#71875c','#ceb259','#626d84','#d9d2c0','#a67469'];

export function replacesLibraryOfficeItem(item) {
  return /목재 정사각 격자 서가|목재 격자 서가 \(대출·반납 서측\)|목재 이동식 북카트|톡톡마루 화장실쪽 서벽 긴 목재 격자 책장/.test(item.name)
    || item.kind==='restroom'&&item.name==='남·여 화장실';
}

function displayRun(b,x,y,length,vertical,z0,z1,count,rows,spines=false,oldGrid=null) {
  const depth=.34, back=.026, thickness=.029;
  const cell=(length-thickness)/count, pitch=(z1-z0-thickness)/rows;
  // Along the rear wall the cases face south; on the west return they face east.
  function part(mat,u,v,z,w,d,h) {
    if(vertical)b.box(mat,x-v,y+u,z,d,w,h);
    else b.box(mat,x+u,y+v,z,w,d,h);
  }
  part(recess,0,(depth-back)/2,z0,length,back,z1-z0);
  for(let j=0;j<=rows;j++) {
    const z=z0+j*pitch;
    part(timber,0,-back/2,z,length,depth-back,thickness);
    if(j===rows)break;
    for(let i=0;i<=count;i++) {
      const u=(i-count/2)*cell;
      part(timber,u,-back/2,z+thickness,thickness,depth-back,pitch-thickness);
    }
  }
  // When only the cabinet grid changes, preserve the old 72 face-out
  // magazines (order, dimensions and palette). Map their old centers into
  // distinct new cells and seat them on the new boards, leaving 40 empty.
  const [nc,nr]=oldGrid||[count,rows];
  const oldCell=(length-thickness)/nc, oldPitch=(z1-z0-thickness)/nr;
  for(let j=0;j<nr;j++)for(let i=0;i<nc;i++) {
    const ix=oldGrid?Math.floor((i+.5)*count/nc):i;
    const iy=oldGrid?Math.floor((j+.5)*rows/nr):j;
    const u=(ix+.5-count/2)*cell;
    const z=z0+iy*pitch+thickness+.003;
    const width=oldCell*.48, h=Math.min(.31,oldPitch*.74);
    // 00:45.125 and 48.125. Magazines face out on the west return.
    // The case right of the staff opening holds books and dark bound volumes.
    if(spines) {
      const n=(i+2*j)%5;
      if(n===0)continue;
      const nBooks=n+2, dark=j>=rows-2;
      for(let k=0;k<nBooks;k++){
        const du=u-cell*.35+k*.048;
        const color=dark?'#373735':covers[(i+3*j+k)%covers.length];
        part(color,du,.026,z,.041,.195,h-.014*(k%3));
        part('#c4c3b9',du,-.073,z+.065,.030,.004,.021);
      }
      continue;
    }
    part('#e5e0d5',u,.050,z,width,.034,h);
    part(covers[(3*i+5*j+nc)%covers.length],u,.029,z+.003,width+.006,.006,h);
    part('#dfdcd3',u,.025,z+h*.72,width*.63,.003,.012);
  }
  b.centerBlock(x,y,vertical?depth:length,vertical?length:depth,z1-z0,z0);
}

function bookTrolley(b) {
  const x=8.91,y=18.86,w=.61,d=.38;
  for(const dx of [-.22,.22])for(const dy of [-.13,.13]) {
    b.cylinder('#454647',x+dx,y+dy,.008,.044,.044,.074,10);
  }
  for(const dx of [-1,1])b.box(timber,x+dx*(w-.030)/2,y,.085,.03,d,.98);
  for(const z of [.11,.51,.90]) {
    b.box(timber,x,y,z,w,d,.032);
    b.box(timber,x,y+d/2-.014,z,w,.028,.116);
  }
  b.centerBlock(x,y,w,d,1.07);
}

function plantedPartition(b,x,y) {
  // The film shows a dark-leaved plant in a white tapered pot at the pale
  // green screen inside the access opening. The through lane passes its east.
  b.cylinder('#e4e1d5',x,y,.005,.144,.202,.39,20);
  // Leave the rim visible and avoid sharing its top plane with the soil cap.
  b.cylinder('#514840',x,y,.392,.184,.184,.006,18);
  b.beam('#74694c',[x,y,.384],[x+.018,y,1.13],.016,7);
  for(let i=0;i<23;i++) {
    const t=i*2.399963, reach=.17+.19*(i%5)/4;
    const z=.65+.53*(i%8)/7, height=.27+.19*((i+2)%6)/5;
    const dx=Math.cos(t),dy=Math.sin(t),w=.028,mid=.64*reach;
    const start=[x,y,z], left=[x+dx*mid-dy*w,y+dy*mid+dx*w,z+height*.76];
    const right=[x+dx*mid+dy*w,y+dy*mid-dx*w,z+height*.76];
    const tip=[x+dx*reach,y+dy*reach,z+height];
    const mat=i%3===0?'#647b5a':'#455f4a';
    b.face(mat,[start,left,tip]);b.face(mat,[tip,right,start]);
    b.face(mat,[tip,left,start]);b.face(mat,[start,right,tip]);
  }
  b.centerBlock(x,y,.38,.38,.40);
}

function screen(b,x,y,w,h) {
  b.box('#87958a',x,y,.075,w,.051,h);
  b.box('frame',x,y,h+.075,w+.018,.059,.024);
  for(const dx of [-1,1])b.box('frame',x+dx*(w-.025)/2,y,.02,.025,.059,h+.064);
  b.centerBlock(x,y,w,.059,h+.10);
}

function filingCabinet(b,x,y,w) {
  b.box('#777d78',x,y,.015,w-.08,.49,.075);
  b.box('#d0d2c9',x,y,.09,w,.52,.92);
  for(let col=0;col<2;col++)for(let row=0;row<3;row++) {
    const u=x+(col-.5)*w/2,z=.10+row*.298;
    b.box('#e0e0d7',u,y-.268,z,w/2-.016,.020,.282);
    b.box('frame',u,y-.285,z+.21,.121,.026,.016);
  }
  b.centerBlock(x,y,w,.56,1.01);
}

// The front and the two returns are separate walking obstacles. Leave the
// east end open for staff on the entrance side rather than blocking the U.
export function addLibraryGateDesk(b,west,east,south,north){
  const counterDepth=.24, height=.99, thickness=.032;
  function side(x,y,w,d) {
    b.box('hqGateSteel',x,y,0,w-.03,d-.03,.039);
    b.box('#323434',x,y,.039,w-.018,d-.018,height-.039-thickness);
    b.box('#252929',x,y,height-thickness,w,d,thickness);
    b.centerBlock(x,y,w,d,height);
  }
  side(west+counterDepth/2,(south+north)/2,counterDepth,north-south);
  for(const y of [south+counterDepth/2,north-counterDepth/2]){
    side((west+counterDepth+east)/2,y,east-west-counterDepth,counterDepth);
  }
}

export function addLibraryOffice(drawing,b,lamps) {
  const west=7.28, left=10, right=11.4, east=14.53, rear=19.42;
  const top=2.81, head=2.25, h=b.ceilingHeight;
  displayRun(b,(west+left)/2,rear,left-west,false,.035,top,6,6);
  displayRun(b,(right+east)/2,rear,east-right,false,.035,top,7,6,true);
  displayRun(b,(left+right)/2,rear,right-left,false,head,top,3,1);
  // These are open arches cut through their plan walls. Carry the backing
  // above the timber heads up to the ceiling, including the office-facing side.
  b.box('wall',10.7,19.675,head,1.40,.17,h-head);
  b.centerBlock(10.7,19.675,1.40,.17,h-head,head);
  for(const x of [left+.012,right-.012]){
    b.box(timber,x,19.675,0,.024,.17,head);
    b.centerBlock(x,19.675,.024,.17,head);
  }
  b.box('wall',7.215,16.70,head,.15,1.20,h-head);
  b.centerBlock(7.215,16.70,.15,1.20,h-head,head);
  for(const y of [16.112,17.288]){
    b.box(timber,7.215,y,0,.15,.024,head);
    b.centerBlock(7.215,y,.15,.024,head);
  }
  // At 00:48.625–50.5 the display turns along the west wall. The cubbies
  // run above the restroom entrance. The throat underneath remains open.
  // Review estimate: the longer bank to the left of the west Restroom
  // portal reads as 16 by 7. Do not duplicate the covers or edit the portal.
  displayRun(b,7.46,13.20,5.80,true,.035,top,16,7,false,[12,6]);
  displayRun(b,7.46,16.70,1.20,true,head,top,3,1);
  displayRun(b,7.46,18.275,1.95,true,.035,top,4,6);
  b.sign('Restroom',7.642,17.53,1.97,.40,.102,0,'#e6e2d6','#363a37');
  bookTrolley(b);
  // 00:49.55 shows a pale entrance return and a dark surface beyond it.
  // Finish the unfilmed part at the back of this recess. Fixtures beyond
  // the turn are unverified and the public walkway ends here.
  const recessStart=6.05, recessEnd=7.14, recessLength=recessEnd-recessStart;
  for(const y of [16.04,17.36]) {
    b.box('wall',(recessStart+recessEnd)/2,y,0,recessLength,.12,h);
    b.centerBlock((recessStart+recessEnd)/2,y,recessLength,.12,h);
  }
  b.box('#535959',recessStart-.06,16.70,0,.12,1.44,h);
  b.centerBlock(recessStart-.06,16.70,.12,1.44,h);

  const items=[];
  for(const [x,w,seats] of [[6.90,3.08,2],[12.55,1.65,1]]) {
    items.push({name:'직원 PC 책상',kind:'desk',x,y:23.69,w,d:1.50,
      seats:[seats,seats],color:'light_wood',seat_color:'gray'});
    screen(b,x,23.69,w+.02,1.10);
  }
  items.push({name:'공용 복합기',kind:'printer',x:4.65,y:23.95,w:.72,d:.70,color:'white'});
  addPlanFurniture({...drawing,furniture:items},b);
  screen(b,9.15,21.40,2.24,.96);
  plantedPartition(b,10.42,20.32);
  for(const x of [5.10,6.64,8.18])filingCabinet(b,x,26.54,1.48);
  // Rows of upright office files can be seen through the portal at 00:45.125.
  // The rear-wall location is a sightline fit; its precise position is unmeasured.
  for(const x of [5.10,6.64,8.18])displayRun(b,x,26.54,1.48,false,1.01,1.90,3,2,true);

  for(const x of [7.90,11.08,14.16])b.box('#474643',x,14.65,h-.19,.105,9.58,.19);
  for(const y of [10.62,14.30,17.28,19.40])b.box('#434342',10.93,y,h-.17,7.34,.125,.168);
  const counter=drawing.furniture.find(item=>item.name.startsWith('Hello 안내'));
  if(counter)for(const dx of [-.86,.86]) {
    b.cylinder('#51524e',counter.x+dx,counter.y,2.61,.006,.006,h-2.61,8);
  }
  for(const [x,y] of [[9.36,11.7],[12.96,11.7],[8.97,15.66],[12.15,15.66],[10.57,18.77],[13.22,18.77]]) {
    b.cylinder('#4c4c47',x,y,h-.168,.187,.184,.075,20);
    b.cylinder('lamp',x,y,h-.175,.171,.171,.007,24);
    lamps.push([x,y,h-.20,0xffead0,14,7]);
  }
  for(const x of [6.90,12.55])for(const y of [21.28,24.58]) {
    b.box('#c9cbc3',x,y,h-.047,1.24,.34,.038);
    b.box('lamp',x,y,h-.052,1.17,.273,.008);
    lamps.push([x,y,h-.075,0xeaf3ee,16,8]);
  }
}
