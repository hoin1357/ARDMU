import {createPlanShapes} from './plan_geometry_shapes.js';
import {createPlanSigns} from './plan_geometry_signs.js';
import {createPlanMaterials} from './plan_geometry_materials.js';

// These are three independently registered locations. Only phase-local
// visual skins/hardware; no guessed stair runs, shaft, door width or routes.
const floor='6h-1f';
export const hall6StairPhotoBIds=[
  'h6-east-stair-window-light','h6-east-stair-descending-nosing',
  'h6-east-stair-front','h6-west-stair-guide','h6-south-inner-skirting',
  'h6-west-stair-plate','h6-south-stair-plate'
];

export function hall6StairDoorB(drawing,d){
  if(drawing.id!==floor||d?.orient!=='H'||d.access!=='stair')return null;
  if(d.y===12.50&&d.kind==='sliding'&&d.x===81.8)return 'east';
  if(d.y===12.50&&d.kind==='sliding'&&d.x===13.5)return 'west';
  if(d.y===9.70&&d.kind==='swing'&&d.x===28)return 'south';
  return null;
}

export const hall6EastStairLeafB={
  finish:'#babdbb', edge:'#a7acab'
};

// Faceted fine rolls in the 3D front of the moving leaf, rather than a
// decal or another fixed handle on the wall. The same pivots/proxies stay.
export function addHall6StairPullB(box,pull,side){
  function disk(key,front,r){
    for(let i=-6;i<=6;i++){
      const step=r/6.5,h=i*step;
      const half=Math.sqrt(Math.max(0,r*r-h*h));
      box(pull,side*front,.938+h-step/2,half*2,.0035,step,key);
    }
  }
  disk('#a9ada8',.0185,.037);
  disk('#777b78',.0205,.026);
  disk('#afb0aa',.0223,.016);
}
export function addHall6SouthCloserB(box,leaf,end,upper){
  const cx=end*(leaf/2-.212);
  // Silver closer case and slender pivot arm, moving with the observed
  // gray door; do not change the door angle or draw a second leaf.
  for(const side of [-1,1]){
    box(cx,side*.046,upper-.159,.291,.065,.067,'frame');
    box(cx,side*.079,upper-.151,.270,.008,.050,'#bbc0bb');
    box(cx-end*.073,side*.047,upper-.101,.055,.033,.049,'#777e7a');
    box(cx-end*.134,side*.051,upper-.049,.189,.023,.015,'#747b77');
    box(cx-end*.219,side*.047,upper-.049,.036,.046,.023,'frame');
  }
}

const finishColors={
  satin:[0xb2b7b6,.43,.44],silver:[0xd2d3ca,.49,.38],dark:[0x454b4d,.75,.10],
  straw:[0xf1ce5b,.75,.02], amber:[0xc8a034,.86,.04],white:[0xe7e6db,.80,0],
  teal:[0x2c6165,.76,0], toe:[0x343936,.87,.02],
  glassCase:[0xd8ddc7,.58,.04], lens:[0xf0f2d7,.62,.02,0xeffac8,.80],
  span:[0xa5a5a0,.83,.04], seam:[0x8b8d89,.86,0]
};

function sliderGuide(b,d,isEast){
  const x=d.x,y=d.y+d.trackOffset-.018,ath=2.18;
  // Rail is visible continuously with both leaves in their pockets. The
  // surrounding surface remains fixed and clear of the existing opening.
  const span=isEast?d.w+1.28:d.w+2.66;
  b.box('dark',x,y+.014,ath+.019,span,.037,.052);
  b.box('satin',x,y-.009,ath+.022,span,.024,.039);
  b.box('silver',x,y-.025,ath+.025,span,.008,.010);
  b.box(isEast?'satin':'silver',x,y-.009,ath+.003,d.w*.96,.018,.018);
  for(const sign of [-1,1]) b.box('satin',x+sign*(span/2-.018),y-.006,ath+.025,.037,.023,.035);
  if(!isEast)b.box('westTimber',x,d.y-.077,2.237,d.w,.014,.583);
}

function eastFront(b,sign,d){
  sliderGuide(b,d,true);
  const x=d.x,y=d.y-.076,w=d.w;
  // Gray fixed head spans the original opening's upper border, aligned
  // with the viewport-side gray cladding on the two short retained walls.
  for(const [lo,hi] of [[x-w/2,x-.348],[x-.344,x+.346],[x+.350,x+w/2]])
    b.box('span',(lo+hi)/2,y,2.237,hi-lo,.014,.583);
  b.box('seam',x,y-.007,2.657,w,.003,.003);
  stairPlaque(b,sign,x,y-.013,2.446,.231,.221,-1);
}

function stairPlaque(b,sign,x,y,base,w,h,face){
  b.box('white',x,y,base,w,.009,h);
  const front=y+face*.0054;
  const raw=[[-.36,.68],[-.22,.68],[-.22,.56],[-.065,.56],[-.065,.435],
    [.084,.435],[.084,.312],[.255,.312]];
  for(let i=1;i<raw.length;i++){
    const [a,c]=raw[i-1],[q,r]=raw[i], aX=x-face*a*w,qX=x-face*q*w;
    b.box('teal',(aX+qX)/2,front,base+Math.min(c,r)*h-.004,
      Math.abs(qX-aX)+.008,.002,Math.abs(r-c)*h+.008);
  }
  sign('Stairs',x,front+face*.002,base+h*.075,w*.52,h*.140,90*face,null,'#4b5651');
}

export function createHall6StairPhotoB(T,level){
  const d=level.drawing;if(d.id!==floor)return null;
  const root=new T.Group();root.name='photo-pass/6h-1f/stairs-b';root.userData={estimate:true,campus_plan_floor:floor};
  const cache=new Map(),finishPlan=createPlanMaterials(T);
  function mat(key){
    if(key==='westTimber')return finishPlan('hall6Wood');
    if(!cache.has(key)){
      const [color,roughness,metalness,emissive,emissiveIntensity]=finishColors[key];
      const m=new T.MeshStandardMaterial({color,roughness,metalness,...(emissive?{emissive,emissiveIntensity}:{})});
      m.name='Hall 6 stair review '+key;
      cache.set(key,m);
    }
    return cache.get(key);
  }
  function add(id,label,draw){
    const g=new T.Group();g.name='estimate/'+id;g.userData={estimate:true,reviewId:id,campus_plan_floor:floor,label};
    const geom=createPlanShapes(T,g,mat,floor),signs=createPlanSigns(T,g);
    draw(geom,signs);geom.finish();signs.finish();
    for(const m of g.children){
      m.name=id+'/'+m.material.name.split(' ').at(-1);Object.assign(m.userData,{estimate:true,reviewId:id,campus_plan_floor:floor});
    }
    root.add(g);
  }
  const upper=d.stairs.find(s=>s.label==='동측 복도 계단 상행'&&s.dir==='N');
  const lower=d.stairs.find(s=>s.label==='동측 복도 계단 하행'&&s.dir==='N');
  const east=d.doors.find(p=>hall6StairDoorB(d,p)==='east');
  const west=d.doors.find(p=>hall6StairDoorB(d,p)==='west');
  const south=d.doors.find(p=>hall6StairDoorB(d,p)==='south');
  if(upper)add(hall6StairPhotoBIds[0],'6호관 1층 동측 계단 상부참 · 벽의 정사각 발광면',b=>{
    const x=upper.x+upper.w-.038,y=upper.y+upper.h-.374;
    // The landing z is read from the unmodified nav tread, not a hard-coded
    // new stair flight. This has the look of a lit face, no added scene light.
    const h=level.plan.treads.filter(t=>t[0]>=upper.x-.01&&t[2]<=upper.x+upper.w+.01&&
      t[1]>=upper.y&&t[3]<=upper.y+upper.h+.01).reduce((h,t)=>Math.max(h,t[4]),0);
    b.box('dark',x,y,h+.377,.028,.140,.128);
    b.box('glassCase',x-.018,y,h+.388,.016,.118,.106);
    b.box('lens',x-.029,y,h+.396,.010,.100,.088);
  });
  if(lower)add(hall6StairPhotoBIds[1],'6호관 1층 동측 계단 · 하행 첫 디딤 경계 띠',b=>{
    // Find the floor-height approach adjoining the existing downhill train.
    const t=level.plan.treads.find(a=>Math.abs(a[0]-lower.x)<.01&&Math.abs(a[2]-lower.x-lower.w)<.01&&
      Math.abs(a[1]-lower.y)<.01&&a[3]<lower.y+.31&&Math.abs(a[4])<.001);
    if(!t)return;
    const [x0,,x1,end]=t, x=(x0+x1)/2, y=end-.029, w=x1-x0-.145;
    b.box('amber',x,y,.0012,w,.040,.0032);
    for(const dy of [-.012,.001,.013])b.box('straw',x,y+dy,.0045,w-.014,.0018,.0008);
  });
  if(east)add(hall6StairPhotoBIds[2],'6호관 1층 동측 계단 · 은회색 헤더, 금속 레일 및 Stairs 표찰',(b,s)=>eastFront(b,s,east));
  if(west)add(hall6StairPhotoBIds[3],'6호관 1층 서측 목재 계단문 · 고정 금속 상부 레일',b=>sliderGuide(b,west,false));
  // Photo overlays only the older text art within its fixed physical plaque
  // coordinates. There is no second sign visible or moved on either wall.
  if(west)add(hall6StairPhotoBIds[5],'6호관 1층 서측 계단문 · 기존 표찰 면의 계단 그림',(b,s)=>
    stairPlaque(b,s,13.5,12.379,2.419,.262,.253,-1));
  if(south)add(hall6StairPhotoBIds[6],'6호관 1층 남측 전실 · 기존 표찰 면의 계단 그림',(b,s)=>
    stairPlaque(b,s,27.18,9.812,1.580,.221,.292,1));

  if(south)add(hall6StairPhotoBIds[4],'6호관 1층 남측 별도 계단 전실 · 짙은 안쪽 하단 마감',b=>{
    // Cabinet, vented panel, matching wall and far opening are old assets.
    // Apply only a narrow surface band on the visible non-opening faces.
    b.box('toe',(26.058+28.542)/2,6.483,.008,28.542-26.058,.010,.108);
    b.box('toe',29.925,(6.469+9.631)/2,.008,.010,9.631-6.469,.108);
  });
  return root;
}
