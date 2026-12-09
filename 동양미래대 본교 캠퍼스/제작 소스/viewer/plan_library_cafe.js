// The two signs straddle the east and west ends of Onbitmaru. Clip 16 shows
// the lettering standing proud of the glazed tiles on the wood-floor side.
const onbitStrokes = [
  [[.17,.76],[.16,.83],[.19,.87],[.22,.83],[.20,.75],[.17,.76]],
  [[.22,.70],[.22,.60],[.19,.51],[.15,.44]],
  [[.12,.42],[.19,.47],[.29,.50]],
  [[.27,.33],[.24,.24],[.26,.21],[.34,.29],[.40,.45],[.40,.54],[.37,.68],[.36,.88],[.38,.94]],
  [[.45,.90],[.46,.96],[.48,.97],[.48,.91]],
  [[.42,.81],[.46,.86],[.49,.88]], [[.46,.79],[.44,.72],[.45,.66],[.48,.67],[.49,.78]],
  [[.54,.96],[.54,.69]], [[.50,.64],[.54,.58],[.58,.60]],
  [[.44,.38],[.53,.46],[.56,.43],[.53,.30],[.46,.12]],
  [[.53,.35],[.58,.22],[.63,.20],[.65,.25],[.63,.51],[.63,.65]],
  [[.63,.54],[.68,.61],[.71,.59],[.69,.50],[.63,.42]],
  [[.74,.64],[.74,.46],[.73,.39],[.78,.49],[.84,.69],[.88,.78],[.92,.81],[.93,.76],[.89,.64],[.83,.60]],
  [[.84,.59],[.94,.61]], [[.88,.59],[.85,.49],[.89,.49],[.95,.54]],
  [[.82,.35],[.88,.40],[.97,.42]], [[.92,.35],[.91,.13]]
];
// Lower-case, single-stroke lettering on the two gallery shelves (clip 15,
// 30.9 and 33.1 s). Coordinates are em fractions with the baseline at 0.
const script = {
  N:[[0,0],[.25,.82],[.3,1],[.31,.66],[.45,.02],[.74,.98],[.69,.64]],
  o:[[0,.06],[.13,.41],[.30,.45],[.32,.31],[.19,.04],[.07,.02],[.08,.19],[.25,.35],[.40,.31]],
  n:[[0,.05],[.15,.44],[.16,.42],[.10,.17],[.28,.42],[.36,.43],[.33,.28],[.25,.03],[.44,.16]],
  a:[[0,.05],[.09,.31],[.23,.45],[.32,.42],[.25,.24],[.10,.05],[.06,.10],[.14,.30],[.33,.44],[.23,.06],[.43,.16]],
  m:[[0,.04],[.15,.44],[.1,.16],[.28,.41],[.34,.39],[.26,.12],[.46,.41],[.55,.40],[.46,.07],[.64,.16]],
  r:[[0,.04],[.14,.40],[.17,.49],[.18,.33],[.29,.39],[.35,.36]],
  u:[[0,.38],[.08,.43],[.03,.12],[.10,.05],[.29,.27],[.38,.46],[.26,.08],[.41,.15]],
  C:[[.68,.74],[.71,.86],[.59,.96],[.41,.94],[.23,.78],[.09,.48],[.06,.20],[.17,.08],[.36,.09],[.60,.28]],
  f:[[0,-.20],[.31,.78],[.44,.91],[.53,.87],[.47,.71],[.28,.53],[.12,.38],[.53,.41]],
  e:[[0,.13],[.17,.26],[.27,.42],[.22,.45],[.10,.36],[.04,.17],[.07,.08],[.18,.06],[.38,.19]]
};

function trace(b,material,points,place,r) {
  for(let i=1;i<points.length;i++)b.beam(material,place(...points[i-1]),place(...points[i]),r,7);
}

function tiledSign(b,cx,cy,width,depth,normal) {
  const h=b.ceilingHeight, x=cx+normal*(width/2+.009), tile=.128;
  // Grout only sits on the surface of the existing solid pier. The film shows
  // a brushed steel reveal beside the tile and two inspection panels on its return.
  const palette=['#698984','#6e908b','#668783','#6a8d87'];
  for(let row=0;row<Math.ceil(h/tile);row++){
    const height=Math.min(tile,h-row*tile);
    if(height<=.004)continue;
    const count=Math.max(1,Math.round(depth/tile)), countEnd=Math.max(1,Math.round(width/tile));
    for(let i=0;i<count;i++)b.box(palette[(row*7+i*3)%4],x,cy+(i+.5-count/2)*depth/count,row*tile,
      .012,depth/count-.003,height-.003);
    for(let i=0;i<countEnd;i++)b.box(palette[(row+i*3)%4],cx+(i+.5-countEnd/2)*width/countEnd,cy+depth/2+.008,row*tile,
      width/countEnd-.003,.012,height-.003);
  }
  b.box('frame',x,cy-depth/2,.015,.038,.044,h-.015);
  for(const z of [1.00,1.47]){
    b.box('#ccbfb3',cx,cy+depth/2+.024,z,.22,.018,.34);
    b.box('#323632',cx,cy+depth/2+.038,z+.078,.084,.01,.074);
    b.box('#aaa49b',cx,cy+depth/2+.038,z+.22,.13,.01,.024);
  }
  const w=depth*.86,signZ=1.72;
  const face=(offset)=>(u,v)=>[x+normal*offset,cy+normal*(u-.50)*w,signZ+v*w*.46];
  for(const line of onbitStrokes){
    trace(b,'#9292bd',line,face(.022),w*.015);
    trace(b,'libLogoWhite',line,face(.034),w*.008);
  }
  // The tiny dark inscription below the tube is not legible in the video.
  // Preserve the observed silhouette from the rectified 1.45 s frame.
  const inscription=[
    '.#.......##.........##.........#.......##...##.#.........##.##.......#....##..',
    '..##.##..##.#...##..##........#####.#.##....##......#....##.#####.##.#.####...',
    '..##.##..#..........#.........##.......#....##......#....##.#.......##........',
    '..##.##................................#....##......#....##.#..#..............',
    '..##.##.###.....#.#....#......####....##....##......#....##.####.##...##..#...',
    '..#####.###.#..#####.###.....####..#####.######.....#....##.#.#######.#####...',
    '.############...#########....##....##...###...#.....#.........................'
  ];
  const step=w*.74/inscription[0].length;
  inscription.forEach((line,row)=>{
    for(const run of line.matchAll(/#+/g)){
      const along=(run.index+run[0].length/2-line.length/2)*step;
      b.box('#4a5151',x+normal*.022,cy+normal*along,signZ-.078+(6-row)*.0041,.004,run[0].length*step,.0042);
    }
  });
}

function globe(b,x,y,r,z){
  const rings=9,sides=18;
  function p(j,i) {
    const latitude=(j/rings-.5)*Math.PI, azimuth=i*2*Math.PI/sides;
    return [x+r*Math.cos(latitude)*Math.cos(azimuth),y+r*Math.cos(latitude)*Math.sin(azimuth),z+r*Math.sin(latitude)];
  }
  for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){
    const quad=[p(j,i),p(j,i+1),p(j+1,i+1),p(j+1,i)];
    const finish=j>=rings-2?'libCafeGlobeCrown':'libCafeGlobe';
    b.face(finish,j===0?quad.slice(1):j===rings-1?quad.slice(0,3):quad);
  }
  const socket=z+r-.012,ceiling=b.ceilingHeight;
  b.cylinder('#a79d8e',x,y,socket,.038,.032,.046,10);
  b.cylinder('#514e46',x,y,socket+.046,.005,.005,ceiling-socket-.046,6);
  b.cylinder('#c3bbaf',x,y,ceiling-.025,.045,.045,.020,10);
}

// Face-out books in the filmed gallery have visible paper edges and printed
// covers. Draw the small graphics on the cover face rather than a coloured
// block whose face disappears at a glancing angle.
function displayBook(b,x,y,z,normal,variant,w=.16,h=.23){
  const a=normal*Math.PI/180,nx=Math.cos(a),ny=Math.sin(a),spine=-w/2;
  const cover=['#584875','#245260','#c95671','#e2dccb','#829981','#7a8a9a','#dda453'][variant%7];
  const ink=['#e8e0bc','#dae4d9','#f6ddbf','#39514d','#294b55','#f0ebda','#a83c4d'][variant%7];
  function rect(mat,u,v,offset,width,height,depth=.0018){
    b.box(mat,x+nx*offset-ny*u,y+ny*offset+nx*u,z+v,width,depth,height,normal+90);
  }
  rect('#ded5c4',0,.006,0,w-.009,h-.011,.026);
  rect(cover,0,0,.016,w,h,.005);
  rect(cover,0,0,-.016,w,h,.004);
  rect(ink,spine+.009,.006,.019,.008,h-.012);
  for(let i=0;i<2;i++)rect(ink,-w*.07,h*(.79-i*.08),.020,w*(i?.49:.65),h*.024);
  if(variant%3===0){
    rect(ink,w*.06,h*.20,.020,w*.47,h*.33);
    rect(cover,w*.11,h*.26,.022,w*.20,h*.11);
  }else if(variant%3===1){
    const u=w*.04,v=h*.36,r=w*.24;
    const vertices=Array.from({length:12},(_,i)=>{
      const t=2*Math.PI*i/12,along=u+r*Math.cos(t);
      return [x+nx*.022-ny*along,y+ny*.022+nx*along,z+v+r*Math.sin(t)];
    });
    b.face(ink,vertices);
  }else{
    for(let i=0;i<4;i++)rect(ink,w*(i*.085-.10),h*(.20+i*.04),.020,w*.049,h*.29);
  }
  rect(ink,-w*.13,h*.085,.020,w*.32,.005);
}

function lowDisplayCase(b,item) {
  const {x,y,w,d}=item,height=1.12,bays=5;
  const finish='#e4e0d7';
  for(const z of [.032,.53,height-.041])b.box(finish,x,y,z,w,d,.041);
  for(let i=0;i<=bays;i++)
    b.box(finish,x+w*(i/bays-.5),y,0,.044,d,height);
  for(let i=0;i<bays;i++)for(let row=0;row<2;row++){
    const center=x+w*((i+.5)/bays-.5),base=row?.571:.073;
    for(let j=0;j<2;j++)
      displayBook(b,center+(j-.5)*.21,y-.078,base,-90,i*2+row+j,.15+j*.015,.225+((i+row)%3)*.027);
  }
  b.sign('01',x+w/2+.026,y,height-.28,.28,.22,0,null,'#282d2b');
  b.centerBlock(x,y,w,d,height);
}

function cafeCase(b,item,east) {
  const x=item.x, y=item.y, w=item.d, d=item.w, normal=east?-1:1;
  const front=x+normal*d/2, back=x-normal*(d/2-.025), plane=(t,z,offset)=>[front+normal*offset,y+normal*(t-.5)*w,z];
  const h=2.52, base=.18;
  b.box('#d4d0c9',back,y,base,.05,w,h-base);
  for(const edge of [-1,1])b.box('#e5e2db',x,y+edge*(w/2-.027),0,d,.054,h);
  b.box('#ddd9d2',x,y,0,d,w,.18);
  const n=8, bay=w/n, shelfHeights=[.20,.65,1.09,1.52,1.96,2.38];
  for(let col=0;col<n;col++){
    const niche=col>=2&&col<=4, center=y+(col+.5-n/2)*bay;
    if(col>0)b.box('#eeeae2',x,center-bay/2,niche&&col>2?1.96:base,d,.045,niche&&col>2?.47:2.26);
    shelfHeights.forEach((z,row)=>{
      if(niche&&row>0&&row<4)return;
      b.box('#e4dfd6',x,center,z,d,bay,.043);
      if(row===shelfHeights.length-1||niche&&row===0)return;
      const qty=col%3===1?2:1;
      for(let i=0;i<qty;i++){
        const by=center+(i-(qty-1)/2)*.19+(row%2?.028:-.031);
        const bookx=front-normal*.11, bh=.19+((col+row)%3)*.029;
        displayBook(b,bookx,by,z+.044,east?180:0,col*3+row*4+i,.15,bh);
      }
    });
  }
  b.box('#d3ccc1',x,y,2.43,d,w,.40);
  const word='Nonamaru Cafe', width=1.72,em=.26;
  let shift=-width/2;
  for(const ch of word){
    if(ch===' '){shift+=em*.26;continue;}
    const pts=script[ch];
    if(!pts)continue;
    const place=(u,v)=>plane(.5+(shift+u*em)/w,2.53+v*em,.009);
    trace(b,'libCafeScript',pts,place,.009);
    shift+=em*(Math.max(...pts.map(p=>p[0]))+.014);
  }
  b.centerBlock(x,y,d,w,2.83);
}

function cafeCeiling(b,lamps){
  const h=b.ceilingHeight;
  // 31–33.75 s: a single recessed rectangular coffer over the seating. Long
  // ivory vertical baffles expose a dark cavity between adjacent blades.
  const x=28.62,y=23.51,w=8.45,d=5.18;
  b.box('#4f4b42',x,y,h-.045,w,d,.038);
  const bays=30;
  for(let i=0;i<bays;i++)b.box('#c3b6a3',x+(i+.5-bays/2)*w/bays,y,h-.205,.055,d-.05,.162);
  for(const side of [-1,1]){
    b.box('#ece6dc',x,y+side*d/2,h-.205,w+.09,.08,.202);
    b.box('#ece6dc',x+side*w/2,y,h-.205,.08,d,.202);
  }
  const layout=[[25.0,24.0,.20,.30],[25.9,22.8,.16,.45],[26.8,24.9,.23,.34],
    [27.8,22.5,.19,.50],[28.7,24.6,.27,.49],[29.6,23.2,.20,.30],
    [30.2,25.0,.18,.53],[31.2,22.6,.22,.40],[32.0,24.5,.17,.36]];
  for(const [u,v,r,drop] of layout){
    const z=h-.17-drop-r;
    globe(b,u,v,r,z);lamps.push([u,v,z-r-.014,0xffe7bd,9,7]);
  }
  for(const [u,v] of [[22.5,22.2],[22.5,24.1],[22.5,26],[25.2,19.5],[27.8,19.5],[30.4,19.5],[33,19.5],[34.5,22.2],[34.5,24.1],[34.5,26]]){
    b.cylinder('#9c978d',u,v,h-.041,.099,.099,.02,16);
    b.cylinder('lamp',u,v,h-.044,.077,.077,.01,16);
    lamps.push([u,v,h-.06,0xffefd9,11,8]);
  }
}

function onbitCeiling(b,lamps){
  // 4.125–12 s: the exposed slab, ducts and beams all have the same pale
  // mint paint. The light lines alternate in length instead of a panel grid.
  const h=b.ceilingHeight;
  b.box('#a6c7c2',22,4.85,h-.045,14.4,9.7,.038);
  for(let i=0;i<4;i++)b.box('#93b7b2',16.2+i*3.45,4.85,h-.205,.17,9.65,.17);
  for(const v of [2.0,6.88]){
    b.box('#a0bdb9',22,v,h-.14,14.1,.23,.105);
    for(let u=15.3;u<29;u+=1.25)b.box('#8baaa7',u,v,h-.145,.024,.242,.12);
  }
  for(let row=0;row<6;row++){
    const v=.92+row*1.53;
    for(let col=0;col<3;col++){
      const u=16.85+col*4.56+(row%2?.59:0),length=col===row%3?2.8:1.95;
      b.box('#839b98',u,v,h-.225,length+.09,.103,.092);
      b.box('lamp',u,v,h-.235,length,.055,.012);
      lamps.push([u,v,h-.26,0xf1f5ee,12,8]);
    }
  }
}

function circulationCeiling(b,lamps){
  // Clip 15, 15.0–27.25 and 35.0–40 s: visible runs of black
  // ductwork and short projecting track spots. The adjacent gate lobby
  // (41.125 s) and café keep their finished white ceiling.
  const h=b.ceilingHeight;
  const longitudinal=[
    [15.25,16.07,35.95,16.07],
    [30.37,.05,30.37,15.95],
    [31.78,.05,31.78,16.02],
    [15.25,17.16,32.10,17.16],
    [32.4,13.85,35.9,13.85]
  ];
  for(const [x1,y1,x2,y2] of longitudinal){
    const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy),ang=Math.atan2(dy,dx)*180/Math.PI;
    const cx=(x1+x2)/2,cy=(y1+y2)/2;
    b.box('#252729',cx,cy,h-.17,length,.14,.14,ang);
    b.box('#35373a',cx,cy,h-.19,length,.035,.022,ang);
    const count=Math.floor(length/2.1);
    for(let i=0;i<count;i++){
      const t=(i+.5)/count,u=x1+t*dx,v=y1+t*dy;
      b.cylinder('#333437',u,v,h-.265,.020,.020,.075,8);
      b.cylinder('#252729',u,v,h-.354,.057,.054,.094,12);
      b.cylinder('lamp',u,v,h-.359,.034,.034,.008,12);
      lamps.push([u,v,h-.38,0xfff2dc,11,6.6]);
    }
  }
  b.box('#323335',(15.35+32.10)/2,16.68,h-.15,32.10-15.35,.24,.12);
  b.box('#2f3031',31.13,8.1,h-.15,.23,16.1,.12);
  for(let u=16;u<36;u+=2.38){
    const end=u>32.10?16.75:17.48;
    b.box('#363638',u,(15.22+end)/2,h-.115,.10,end-15.22,.115);
  }
  for(let v=.75;v<15.2;v+=2.25)b.box('#3c3b3c',30.7,v,h-.12,2.94,.08,.09);
}

export function omitLibraryCafeItem(drawing,item){
  return drawing.id==='lib-4f'&&(/온빛마루 네온사인|Nonamaru Cafe 네온/.test(item.name)||item.short==='01'&&item.y>17.5);
}

export function addLibraryCafe(drawing,b,lamps) {
  if(drawing.id!=='lib-4f')return;
  tiledSign(b,14.8,5.8,.80,1.10,-1);
  tiledSign(b,29,9,.75,.75,1);
  for(const item of drawing.furniture.filter(f=>f.name.includes('Nonamaru Cafe 네온')))cafeCase(b,item,item.x>30);
  const display=drawing.furniture.find(f=>f.short==='01'&&f.y>17.5);
  if(display)lowDisplayCase(b,display);
  cafeCeiling(b,lamps);onbitCeiling(b,lamps);circulationCeiling(b,lamps);
}
