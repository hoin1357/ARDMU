import {createPlanShapes} from './plan_geometry_shapes.js';
import {createPlanMaterials} from './plan_geometry_materials.js';
import {createPlanSigns} from './plan_geometry_signs.js';

// D-Culture, seen on the walk from the headquarters street door to the library
// at 00:08–00:18. The long boards run parallel to the facade. The matte white
// tables stand on paving, with a separate line of small bistro tables by the wall.
const finishes={
  chair:'#e5e3d9', concrete:'#ddd9ca', ledge:'#d6d4cc', metal:'#586064',
  soil:'#6d6653', wood:['#665c54','#625950','#695e55','#5f554e','#685e55'],
};
export const isTerraceItem=item=>item.y<=6.8 && /목재 데크 2인|D-Culture|남측 담장변|곡면 다크메탈|남측 경인로변|부출입구 동측 소나무/.test(item.name);
export const isTerraceWall=w=>(w.kind==='ext'&&Math.abs(w.y1-6.6)<.001&&Math.abs(w.y2-7.5)<.001&&[25.5,28.2].includes(w.x1))||
  (w.kind==='low'&&Math.abs(w.y1-1.3)<.001&&((w.x1===6.5&&w.x2===33.2)||(w.x1===29.6&&w.y2===4.4)));

function ground(b,tread) {
  function walkBox(key,x,y,z,w,d,h){
    b.box(key,x,y,z,w,d,h);
    tread(x,y,w,d,z+h);
  }
  // Millimetre expansion gaps and alternating board ends keep close views
  // legible without stacking coincident floor surfaces.
  const west=7,east=33.2;
  b.box('#4d4943',(west+east)/2,5.6,0,east-west,2.4,.019);
  const boards=19, width=2.4/boards;
  const sillEdge=4.4+16*width;
  tread((west+east)/2,(4.4+sillEdge)/2,east-west,sillEdge-4.4,.037);
  tread((25.17+east)/2,(sillEdge+6.8)/2,east-25.17,6.8-sillEdge,.037);
  for(let row=0;row<boards;row++){
    const start=row>=16?25.17:west;
    let from=start, end=Math.min(east,start+(.82+row%3)*.83);
    for(let col=0;from<east-.001;col++){
      const len=end-from;
      b.box(finishes.wood[(row+col*2)%5],(end+from)/2,4.4+(row+.5)*width,.019,
        len-.006,width-.005,.018);
      from=end;end=Math.min(east,end+2.47);
    }
  }
  // In the 11.875–15.375 s approach two short runners are separated by exposed
  // boards. The inner runner meets the purple turn at the library entrance.
  // Beyond that entrance the small café tables overlook uninterrupted wood.
  for(const [from,to] of [[25.78,27.94],[30.40,33.12]])
    walkBox('#3e403f',(from+to)/2,5.36,.037,to-from,1.10,.007);
  function tiles(x0,y0,w,d,stepX,stepY,tints){
    const nx=Math.ceil(w/stepX),ny=Math.ceil(d/stepY);
    b.box('#87867e',x0+w/2,y0+d/2,.001,w,d,.014);
    tread(x0+w/2,y0+d/2,w,d,.030);
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
      const dx=w/nx,dy=d/ny;
      b.box(tints[(i+2*j)%tints.length],x0+(i+.5)*dx,y0+(j+.5)*dy,.015,dx-.009,dy-.008,.015);
    }
  }
  tiles(6.5,1.3,23.1,3.1,.68,.62,['#e0ddd1','#e4e0d5','#dcd9cd','#e2ded1']);
  // The inner legs of the café tables stand beside the pale sill paving
  // (13 s). Its edge and the last timber board share a straight joint.
  tiles(west,sillEdge,25.17-west,7.46-sillEdge,.70,.52,['#d8d7ce','#dcdad1','#d4d2c8']);
  tiles(33.2,0,3.3,7.5,.78,.53,['#97938d','#aaa49b','#b4afa4','#9c978e']);
  // At 8.8 s the path meets one shallow red stone lip. The ground and
  // timber run to opposite sides of the lip, through the walking opening.
  walkBox('#866b5c',33.205,4.05,.031,.14,5.50,.051);
  // The threshold mat meets the longer boardwalk mat at right angles.
  walkBox('#e4e2d7',26.8,6.66,.035,3.26,1.66,.035);
  walkBox('#473d42',26.8,6.61,.070,1.34,1.78,.013);
}

function chair(b,x,y,side,size=.43){
  const m=finishes.chair;
  b.box(m,x,y,.40,size,.40,.043);
  b.box(m,x,y+.158*side,.55,size-.014,.036,.28);
  for(const a of [-1,1])for(const f of [-1,1]){
    const xx=x+a*size*.39,yy=y+f*.15;
    b.beam(m,[xx+a*.058,yy+f*.075,.032],[xx,yy,.415],.014,6);
  }
  for(const a of [-1,1])b.beam(m,[x+a*size*.40,y+.14*side,.416],[x+a*size*.40,y+.16*side,.8],.012,6);
}

// One connected crown per plant, shared vertices and smooth normals. Keep
// the old planter/plant anchors and footprints, not the pointed little pads.
function foliage(b,x,y,z,rx,ry,height,seed){
  b.crown(x,y,z,rx,ry,height,seed);
}
export function terraceCrowns(T,group,style="Terrace crown"){
  const colors=['#546248','#707952','#616c50'];
  const batches=colors.map(()=>({positions:[],indices:[]}));
  const sides=20,rings=11;
  function crown(x,y,z,rx,ry,h,seed){
    const {positions:p,indices:i}=batches[seed%colors.length];
    const floor=z+h*.07, mid=z+h*.56, top=z+h*1.06;
    const center=p.length/3;
    p.push(x,floor,-y);
    for(let j=1;j<rings;j++){
      const lat=-Math.PI/2+Math.PI*j/rings,c=Math.cos(lat),s=Math.sin(lat);
      for(let k=0;k<sides;k++){
        const t=k*2*Math.PI/sides;
        const round=1+.080*Math.cos(t*3+.7*seed)*c+.035*Math.cos(t*2-lat*1.2+.2*seed)*c;
        const px=x+rx*.91*c*round*Math.cos(t),py=y+ry*.83*c*round*Math.sin(t);
        const hOffset=.035*h*Math.sin(2*t+seed*.38)*c*c;
        p.push(px,mid+(top-floor)*.5*s+hOffset,-py);
      }
    }
    const end=p.length/3;p.push(x,top,-y);
    const ring=(j,k)=>center+1+(j-1)*sides+k%sides;
    for(let k=0;k<sides;k++){
      i.push(center,ring(1,k+1),ring(1,k));
      for(let j=1;j<rings-1;j++){
        const a=ring(j,k),c=ring(j,k+1),b=ring(j+1,k),d=ring(j+1,k+1);
        i.push(a,c,b,c,d,b);
      }
      i.push(end,ring(rings-1,k),ring(rings-1,k+1));
    }
  }
  function finish(){
    for(const [n,{positions,indices}] of batches.entries()){
      if(!positions.length)continue;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setIndex(indices);
      g.computeVertexNormals();
      const m=new T.MeshStandardMaterial({color:colors[n],roughness:.91});
      m.name=style+' '+(n+1);
      const mesh=new T.Mesh(g,m);mesh.name=style.toLowerCase().replaceAll(' ','-')+'-'+(n+1);
      group.add(mesh);
    }
  }
  return {crown,finish};
}
function bistro(b,item,solid){
  const {x,y}=item;
  b.box(finishes.chair,x,y,.747,.84,.64,.040);
  for(const a of [-1,1])for(const s of [-1,1])
    b.beam(finishes.chair,[x+a*.34,y+s*.23,.038],[x+a*.36,y+s*.25,.75],.019,6);
  chair(b,x,y-.41,-1,.40);chair(b,x,y+.36,1,.40);
  solid(x,y,.86,1.34,.82);
}
function island(b,item,solid){
  const {x,y,w,d}=item;
  b.box(finishes.concrete,x,y,.756,w,d,.072);
  for(const s of [-1,1])b.box(finishes.concrete,x+s*(w/2-.055),y,.032,.11,d,.726);
  b.box('#787568',x,y,.827,w*.57,.29,.022);
  for(let j=0;j<7;j++)foliage(b,x+(j-3)*.30,y,.838,.13,.095,.14,j+1);
  // The white chairs have individual sloping legs and backs, not a continuous bench.
  for(const s of [-1,1])for(let j=0;j<4;j++)chair(b,x+(j-1.5)*.87,y+s*(d/2+.16),s,.41);
  b.box('#35383a',x+w*.3,y,.830,.145,.13,.175);
  b.box('#e3e1d8',x+w*.3,y-.068,.866,.117,.006,.11);
  solid(x,y,w,d+.65,.83);
}
function bar(b,item,solid){
  const {x,y,w,d}=item;
  b.box('#726651',x,y,.890,w,d,.07);
  for(const s of [-1,0,1])b.box('#625f52',x+s*(w/2-.17),y,.035,.13,d*.7,.855);
  for(let i=0;i<6;i++)chair(b,x+(i-2.5)*w/6,y+.34,1,.40);
  solid(x,y+.12,w,d+.5,.955);
}
function artwork(b,item,solid){
  const {x,y}=item, angle=(item.rot||0)*Math.PI/180;
  const c=Math.cos(angle),s=Math.sin(angle),halfLength=.75,halfDepth=.052;
  // At 8.8–10 s each piece has two solid sides and a continuous curved
  // edge. The lower edge reaches the soil; no boxes rise through the arc.
  const profile=[[-halfLength,.063],[halfLength,.063]];
  for(let i=0;i<=32;i++){
    const a=Math.PI*i/32;
    profile.push([halfLength*Math.cos(a),.063+.29+1.11*Math.sin(a)]);
  }
  function point(depth,[along,z]){return [x+c*depth-s*along,y+s*depth+c*along,z];}
  const front=profile.map(p=>point(halfDepth,p)),back=profile.map(p=>point(-halfDepth,p));
  b.face('#573e36',front);b.face('#503c36',back.slice().reverse());
  for(let i=0;i<profile.length;i++){
    const j=(i+1)%profile.length;
    b.face('#60463d',[front[i],back[i],back[j],front[j]]);
  }
  solid(x,y,2*(Math.abs(c)*halfDepth+Math.abs(s)*halfLength),
    2*(Math.abs(s)*halfDepth+Math.abs(c)*halfLength),1.47);
}

function plantedBoundary(b,solid){
  // At the southern planting strip the real deck ends at a warm brick wall.
  // Its trees are shared with the street model, including their trunks.
  const mortar='#857062',bricks=['#835e4f','#936b56','#805c50','#9b735e','#8b6653'];
  function brickFace(x0,y0,len,height,across){
    const w=.49,rowH=.119,r=Math.ceil(height/rowH);
    b.box(mortar,x0+(across?len/2:0),y0+(across?0:len/2),.021,
      across?len:.18,across?.18:len,height);
    for(let j=0;j<r;j++){
      let a=0,end=j%2?w*.5:w;
      for(let i=0;a<len-.001;i++){
        const next=Math.min(len,end),d=next-a-.012;
        const h=Math.min(rowH,height-j*rowH)-.009;
        if(d>0&&h>0)b.box(bricks[(j*3+i*7)%bricks.length],
          x0+(across?(a+next)*.5:.005),y0+(across?.005:(a+next)*.5),
          .021+j*rowH,across?d:.186,across?.186:d,h);
        a=next;end+=w;
      }
    }
  }
  // The long side behind the bar seats has warm masonry below an opaque,
  // dark screen (8.8–10.4 s). Both layers follow the same boundary.
  brickFace(6.43,.22,24.2,.98,true);
  b.box('#615c52',18.53,.22,1.001,24.20,.165,.641);
  b.box('#666155',18.53,.22,1.642,24.24,.19,.046);
  solid(18.53,.22,24.23,.18,1.70);
  brickFace(6.54,.32,6.81,1.52,false);
  b.box('#74695b',6.54,3.74,1.54,.24,6.92,.07);
  solid(6.54,3.72,.18,6.80,1.62);
  b.box('#686c52',18.58,.83,.012,23.8,.94,.065);
  for(const [x,y] of [[6.93,.87],[11.72,.84],[20.20,.85],[27.60,.89]]) {
    solid(x,y,.28,.28,2.1);
  }
  for(let n=0;n<19;n++)foliage(b,7.2+n*1.23,.88,.08,.65,.37,.64,n);
  // Along the west return are the shrubs that stop the long boardwalk view.
  for(let j=0;j<7;j++)foliage(b,6.77,.91+j*.83,.10,.38,.61,.98,j+3);
}

function portalAndWindow(b,sign,solid) {
  for(const x of [25.47,28.16]){
    b.box('#d9dbd7',x,7.04,.033,.20,.90,2.83);
    solid(x,7.04,.20,.90,2.86);
  }
  b.box('#d9dbd7',26.815,7.04,2.86,2.89,.90,.22);
  b.box('#efebe0',26.8,7.31,2.19,2.31,.16,.61);
  b.box('#f7dba3',26.8,7.23,2.80,2.24,.072,.025);
  sign('동양미래대학교 도서관',26.8,7.218,2.47,1.99,.147,270,null,'#383c3b');
  sign('DONGYANG MIRAE UNIVERSITY LIBRARY',26.8,7.215,2.36,1.99,.055,270,null,'#474b4b');
  // Opaque coating on the street glazing; the real black transoms and
  // projecting louvres carry the silhouette, including at glancing angles.
  const west=7.03, east=25.34,span=east-west;
  b.box('#56676b',(west+east)/2,7.438,.52,span,.034,1.92);
  b.box('#c9c9c1',(west+east)/2,7.421,2.47,span,.064,.64);
  b.box('#98a8a8',(west+east)/2,7.46,3.12,span,.044,2.43);
  b.box('#c5c2b9',(west+east)/2,7.45,5.55,span,.062,.47);
  b.box('#9eaeaf',(west+east)/2,7.46,6.02,span,.044,1.85);
  for(const h of [.53,1.37,2.42,3.11,4.34,5.53,6.02,7.16,7.86])b.box(finishes.metal,(west+east)/2,7.40,h,span,.062,.041);
  for(let x=west;x<=east+.03;x+=span/12)b.box(finishes.metal,x,7.399,.54,.040,.065,1.90);
  for(let x=west;x<=east+.03;x+=span/12){
    b.box(finishes.metal,x,7.424,3.12,.042,.060,2.43);
    b.box(finishes.metal,x,7.424,6.02,.042,.060,1.85);
  }
  for(const h of [2.40,5.52,7.85]){
    for(let n=0;n<6;n++)b.box(finishes.metal,(west+east)/2,7.32-n*.12,h,span,.044,.044);
    for(let i=0;i<=10;i++)b.box(finishes.metal,west+i*span/10,7.03,h-.054,.040,.72,.069);
  }
  const signX=28.58,signY=6.06;
  for(const s of [-1,1]){
    const y=signY+s*.105;
    b.face('#cabd40',[[signX-.137,y, .061],[signX+.137,y,.061],[signX+.114,signY,.64],[signX-.114,signY,.64]]);
    b.face('#c0ad3c',[[signX-.114,signY,.64],[signX+.114,signY,.64],[signX+.137,y,.061],[signX-.137,y,.061]]);
  }
  b.box('#574e39',signX,signY-.024,.53,.115,.014,.030);
}

export function addTerrace(T,levelGroup,drawing,registration,addBlock,addTread) {
  if(drawing.id!=='lib-1f')return null;
  const group=new T.Group();group.name='D-Culture · 경인로 테라스';
  const b=createPlanShapes(T,group,createPlanMaterials(T),drawing.id);
  const foliageLayer=terraceCrowns(T,group);b.crown=foliageLayer.crown;
  const sign=createPlanSigns(T,group),solids=[];
  function solid(x,y,w,d,h){
    addBlock(x,y,w,d,h);
    // lib-1f axes are east/north. Exterior collision consumes world X/Z footprints.
    const [ox,oy,oz]=registration.origin||[0,0,0],xx=ox+x,zz=-oy-y;
    solids.push([oz,oz+h,[[xx-w/2,zz-d/2],[xx+w/2,zz-d/2],[xx+w/2,zz+d/2],[xx-w/2,zz+d/2]]]);
  }
  const treads=[];
  ground(b,(x,y,w,d,h)=>{
    addTread(x,y,w,d,h);
    treads.push([x-w/2,y-d/2,x+w/2,y+d/2,h]);
  });
  group.userData.terrace_walk_surfaces=JSON.stringify(treads);
  for(const item of drawing.furniture.filter(isTerraceItem)){
    if(item.name.includes('2인 화이트 테이블'))bistro(b,item,solid);
    else if(item.name.includes('콘크리트 블록'))island(b,item,solid);
    else if(item.kind==='bar_table')bar(b,item,solid);
    else if(item.name.includes('반아치'))artwork(b,item,solid);
  }
  b.box('#deddd5',16.23,7.06,.035,18.42,.56,.34);
  b.box('#e9e6dc',16.23,7.04,.375,18.48,.63,.065);
  b.box('#787766',16.23,7.03,.44,18.30,.42,.019);
  solid(16.23,7.05,18.5,.58,.45);
  for(let i=0;i<9;i++)foliage(b,7.94+2.03*i,7.03,.448,.74,.18,.24,i);
  b.box(finishes.ledge,31.52,1.30,0,3.44,.12,.113);
  b.box('#928775',31.51,2.85,.01,3.36,3.03,.053);
  b.box('#787d60',30.69,6.60,.01,4.70,1.52,.064);
  for(let i=0;i<7;i++)foliage(b,28.74+i*.61,6.84,.08,.36,.37,.54,i);
  solid(30.7,6.86,4.45,.82,.60);
  plantedBoundary(b,solid);
  portalAndWindow(b,sign,solid);
  foliageLayer.finish();sign.finish();b.finish();levelGroup.add(group);
  return {group,solids};
}

// Outdoors and in the library the camera sees the same furniture, boards and
// signs at the same registered positions. Clones share geometry and materials.
export function showTerraceOutside(T,level,model){
  if(!level?.terrace)return;
  const source=level.terrace.group;source.updateWorldMatrix(true,false);
  model.updateWorldMatrix(true,false);
  // Keep the same branches and masked leaves when crossing the glass doors.
  const canopy=new T.Group(),worldToLocal=new T.Matrix4().copy(level.group.matrixWorld).invert();
  function collect(node,isLibraryTree){
    const zone=node.userData.campus_tree_zone;
    const libraryTree=isLibraryTree || zone==='library-terrace' || zone==='library-verge';
    if(libraryTree&&node.isMesh){
      const mesh=node.clone(false);
      mesh.matrix.multiplyMatrices(worldToLocal,node.matrixWorld);
      mesh.matrix.decompose(mesh.position,mesh.quaternion,mesh.scale);
      mesh.matrixAutoUpdate=false;canopy.add(mesh);
    }
    for(const child of node.children)collect(child,libraryTree);
  }
  collect(model,false);level.group.add(canopy);
  const outside=source.clone(true);
  const transform=new T.Matrix4().copy(model.matrixWorld).invert().multiply(source.matrixWorld);
  transform.decompose(outside.position,outside.quaternion,outside.scale);
  outside.userData.campus_id='LIB';
  outside.traverse(node=>{
    delete node.userData.campus_plan_floor;
    node.userData.component_role='street_terrace';
  });
  model.add(outside);
}
