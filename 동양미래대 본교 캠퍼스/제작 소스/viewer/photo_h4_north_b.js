import {createPlanShapes} from './plan_geometry_shapes.js';
import signage from './plan_geometry_sign_glyphs.js';
import localSignage from './photo_h4_north_b_glyphs.js';

// Floor-local finishes, aligned to the drawing and retained baked 109 case,
// not to survey camera pins. Photo/footage itself is never a texture.
const floor='4h-1f';
export const hall4NorthBIds=[
  'h4-north-shutter-guide','h4-north-109-plate','h4-north-lavender-canopies',
  'h4-north-first-tread-strip','h4-north-stair-conduit'
];

export function hall4NorthStairDoorB(drawing,d) {
  return drawing.id===floor && d?.orient==='H' && d.kind==='double' &&
    d.x===10.80 && d.y===59.50 && d.w===2.20;
}

const tones={
  steel:[0xbac0c0,.54,.46], edge:[0x818786,.52,.54], seam:[0x26292c,.83,.05],
  paper:[0xe9e2d2,.88,0], ink:[0x30393a,.81,0],
  navy:[0x233853,.73,0], white:[0xe9ecdf,.80,0], number:[0x425864,.79,0],
  rowAmber:[0xca9a73,.92,0], rowSage:[0x7d9681,.92,0], rowCream:[0xd8c78c,.90,0],
  rowDark:[0x6e625b,.93,0],
  lavender:[0xaca2b7,.71,0], violetShade:[0x9288a0,.80,0],
  apron:[0x8a8193,.67,0],
  amber:[0xc79328,.83,.06], honey:[0xe4b64a,.86,.04],
  cable:[0xb6b4ac,.84,.06], cableJacket:[0x919895,.86,.07], junction:[0xa8aaa4,.79,.08],
  pillarOrange:[0xb45e36,.81,.02], pillarShadow:[0x9b4e2e,.86,.01],
};

// Only the clearly readable #87 place name and shutter warning are drawn.
// The sheet below the nameplate has a graphic grid, not actual posted entries.
function faceText(T,b,color,string,width,height,at){
  const glyphs=Array.from(string,c=>localSignage[c]||signage[c]||signage['□']);
  const advance=glyphs.reduce((sum,g)=>sum+g[0],0);
  let lo=Infinity,hi=-Infinity;
  for(const [,parts] of glyphs) for(const part of parts) for(const ring of part)
    for(let i=1;i<ring.length;i+=2){lo=Math.min(lo,ring[i]);hi=Math.max(hi,ring[i]);}
  if(hi<=lo||!advance)return;
  const s=Math.min(width/advance,height/(hi-lo)); let left=-advance*s/2;
  const base=-(lo+hi)*s/2;
  for(const [w,parts] of glyphs){
    for(const part of parts){
      const rings=part.map(r=>Array.from({length:r.length/2},(_,i)=>new T.Vector2(r[2*i],r[2*i+1])));
      const triangles=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)), vertices=rings.flat();
      for(const [ia,ib,ic] of triangles){
        const p=vertices[ia],q=vertices[ib],r=vertices[ic];
        const outward=(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x)>0;
        b.face(color,(outward?[p,q,r]:[p,r,q]).map(n=>at(left+s*n.x,base+s*n.y)));
      }
    }
    left+=w*s;
  }
}

function slab(b,key,outline,bottom,top){
  const low=outline.map(([x,y])=>[x,y,bottom]),high=outline.map(([x,y])=>[x,y,top]);
  b.face(key,[...low].reverse()); b.face(key,high);
  for(let i=0;i<low.length;i++){
    const j=(i+1)%low.length;b.face(key,[low[i],low[j],high[j],high[i]]);
  }
}

// Bevel only the two aisle-facing corners; leave the supporting wall flat.
function aisleEnd(aisle,wall,lo,hi,round) {
  const corners=[[wall,lo],[aisle+round,lo]];
  for(let i=1;i<=5;i++){
    const a=-Math.PI/2-i*Math.PI/10;
    corners.push([aisle+round+round*Math.cos(a),lo+round+round*Math.sin(a)]);
  }
  for(let i=0;i<=5;i++){
    const a=Math.PI-i*Math.PI/10;
    corners.push([aisle+round+round*Math.cos(a),hi-round+round*Math.sin(a)]);
  }
  corners.push([wall,hi]);return corners.reverse();
}

function shutter(T,b,w){
  const mid=(w.x1+w.x2)/2,y=w.y1,span=w.clearWidth,top=w.headHeight;
  for(const side of [-1,1]){
    const x=mid+side*span/2;
    // Narrow mirror-bright rails inset into the existing white reveals.
    const ys=y-.069;
    b.box('edge',x+side*.005,ys+.027,.016,.009,.073,top-.025);
    b.box('steel',x-side*.004,ys+.007,.016,.012,.034,top-.024);
    b.box('seam',x-side*.010,ys+.026,.016,.005,.019,top-.022);
    // Two separate nearly flush strips. Fine text is a vector, not a photo.
    const labelX=x-side*.333,labelY=y-.140;
    b.box('paper',labelX,labelY,.0008,.595,.048,.00065);
    faceText(T,b,'warmRed','방화셔터 내려오는 곳(물건적재금지)',.565,.031,
      (u,h)=>[labelX+u,labelY+h,.0018]);
  }
  b.box('edge',mid,y-.044,top-.010,span+.008,.079,.026);
  b.box('steel',mid,y-.068,top-.014,span,.029,.011);
  b.box('seam',mid,y-.044,top-.017,span,.019,.008);
  // The visible shallow metal plate on the opposite fixed east return, not
  // a claimed electrical installation or a duplicate of the 109 lab cabinet.
  const u=w.x2-.065, panelV=y+.636, h=1.045;
  b.box('steel',u,panelV,h,.021,.144,.361);
  b.box('edge',u-.012,panelV,h+.211,.005,.111,.108);
  for(let j=0;j<5;j++)b.box('seam',u-.015,panelV,h+.223+j*.017,.003,.083,.004);
  b.box('seam',u-.012,panelV,h+.065,.005,.043,.067);
}

function roomPlate(T,b,item){
  // Retained 3D survey body spans the hall-facing south end at v34.20.
  const x=item.x-.010,y=item.y-item.d/2-.008,z=1.285,w=.218,h=.354;
  b.box('edge',x,y,z,w,.021,h);
  b.box('paper',x,y-.014,z+.008,w-.012,.010,h-.016);
  b.box('number',x-w*.324,y-.021,z+h-.097,w*.312,.004,.088);
  b.box('navy',x+w*.157,y-.021,z+h-.033,w*.65,.004,.024);
  b.box('white',x+w*.157,y-.021,z+h-.097,w*.65,.004,.064);
  const line=(color,s,center,height,pitch,maxWidth)=>faceText(T,b,color,s,maxWidth,height,
    (u,h)=>[x+center+u,y-.024,z+pitch+h]);
  line('white','109',-w*.324,.038,h-.045,w*.284);
  line('ink','전산응용설계실',w*.158,.018,h-.058,w*.601);
  // A deliberately anonymous chart laid out in the seen color bands.
  const x0=x-.094,d=.184,col=8,rows=11,top=z+.233,r=.017;
  b.box('number',x,y-.021,top+.008,d,.004,.014);
  for(let i=0;i<rows;i++){
    const cz=top-(i+.5)*r;
    for(let j=0;j<col;j++){
      const k=(j+.5)*d/col, color=j===0?(i<8?'rowCream':'rowSage'):
        (i===3&&j<5)||(i===8&&j>2)||(i===9&&j>3)||(i===1&&j===5)?'white':'rowAmber';
      b.box(color,x0+k,y-.020,cz-r*.483,d/col-.0008,.004,r-.0008);
    }
  }
}

// Preserve the two independent carcasses, aprons and the lower column/gap.
function lavenderCap(b,aisle,wall,lo,hi){
  slab(b,'violetShade',aisleEnd(aisle-.116,wall,lo-.071,hi+.071,.101),2.423,2.452);
  slab(b,'lavender',aisleEnd(aisle-.116,wall,lo-.071,hi+.071,.101),2.452,2.575);
}
function lavender(b,item,individualCap=true){
  const aisle=item.x-item.w/2,wall=item.x+item.w/2+.014;
  const lo=item.y-item.d/2,hi=item.y+item.d/2,y=item.y;
  slab(b,'apron',aisleEnd(aisle-.178,wall,lo-.08,hi+.08,.18),.0007,.0016);
  b.box('lavender',(aisle+wall)/2,y,1.944,wall-aisle,item.d-.006,.511);
  for(const v of [lo-.006,hi+.006])b.box('violetShade',(aisle+wall)/2,v,.010,wall-aisle,.013,2.438);
  if(individualCap)lavenderCap(b,aisle,wall,lo,hi);
}

function firstTread(b,tread){
  const [x0,y0,x1,y1,h]=tread;
  const x=x0+.048,y=(y0+y1)/2,width=y1-y0-.143;
  // Slightly wider wrapper over the gray inset on this single nosing.
  b.box('amber',x,y,h+.0032,.035,width,.0018);
  for(const offset of [-.010,.003,.013]) b.box('honey',x+offset,y,h+.005,.0019,width-.010,.0005);
}

function upperConduit(b,d,roomHeight){
  // Northern side of the existing inner frame. No second portal or doorway.
  const x=d.x+d.w*.5, v=d.y+.114, high=Math.min(2.90,roomHeight-.199);
  // Visible orange edge on the existing east fixed wall beyond the sidelight.
  // A shallow face only, not a load-bearing post or a new stair obstruction.
  b.box('pillarShadow',x+.405,d.y+.009,0,.137,.016,high+.065);
  b.box('pillarOrange',x+.379,d.y+.024,0,.035,.024,high+.065);
  const from=[x+.173,v,2.348];
  b.box('junction',from[0],v-.018,2.310,.073,.046,.073);
  function bend(points,key,r){
    for(let i=1;i<points.length;i++){
      b.beam(key,points[i-1],points[i],r,9);
      if(i<points.length-1) b.cylinder(key,...points[i],r*.93,r*.7,.011,9);
    }
  }
  // Turn shown over the jamb. Exact attachment/ends behind the crop are unknown.
  for(let k=0;k<2;k++){
    const dx=k*.032,height=high-k*.043,forward=v+k*.008;
    const to=(u,h)=>[x+u+dx,forward,h];
    const P=[to(.165,2.379),to(.156,2.496),to(.151,2.649),
      to(.141,height-.089),to(.116,height-.044),to(.070,height-.010),
      to(.015,height),to(-.872,height)];
    bend(P,k?'cableJacket':'cable',k?.011:.016);
  }
  for(const dx of [.134,-.614])b.box('steel',x+dx,v-.002,high-.055,.029,.049,.081);
}

export function createHall4NorthB(T,level){
  const d=level.drawing;
  if(d.id!==floor)return null;
  const root=new T.Group();root.name='photo-pass/4h-1f/north-b';root.userData={estimate:true,campus_plan_floor:floor};
  const material=new Map();
  function finish(key){
    if(!material.has(key)){
      const [color,roughness,metalness]=key==='warmRed'?[0x912b26,.83,0]:tones[key];
      const m=new T.MeshStandardMaterial({color,roughness,metalness});
      m.name='Hall4 north photo B '+key; material.set(key,m);
    }
    return material.get(key);
  }
  function add(id,label,run){
    const group=new T.Group(); group.name='estimate/'+id;
    group.userData={estimate:true,reviewId:id,label,campus_plan_floor:floor};
    const b=createPlanShapes(T,group,finish,floor);
    run(b);b.finish();
    for(const m of group.children){
      m.name=id+'/'+m.material.name.split(' ').at(-1);
      m.userData={estimate:true,reviewId:id,campus_plan_floor:floor};
    }
    root.add(group);
  }
  const portal=d.walls.find(w=>w.photoRole==='lobby-corridor-portal'&&w.y1===31.49&&w.y2===31.49);
  const teal=d.furniture.find(x=>x.kind==='locker'&&x.name.includes('청록색 사물함')&&x.x===9.65&&x.y===36.8);
  const lilac=d.furniture.filter(x=>x.kind==='locker'&&x.name.startsWith('연보라색 사물함')&&x.x===11.95);
  const stair=d.stairs.find(s=>s.label==='북측 계단(상행)'&&s.dir==='E');
  const door=d.doors.find(x=>hall4NorthStairDoorB(d,x));
  if(portal)add(hall4NorthBIds[0],'4호관 1층 북쪽 복도 입구 · 방화 셔터 가이드와 바닥 안내',b=>shutter(T,b,portal));
  if(teal)add(hall4NorthBIds[1],'4호관 1층 북쪽 복도 · 109 전산응용설계실 표찰',b=>roomPlate(T,b,teal));
  if(lilac.length)add(hall4NorthBIds[2],'4호관 1층 북쪽 복도 · 연보라 사물함의 높은 처마와 바닥띠',b=>{
    // The oblique 1F corridor views show one uninterrupted projecting lip
    // above both banks. Keep the original bevels at the two outer ends only.
    const south=lilac.find(i=>i.y===48.2&&i.w===.55&&i.d===3.4&&i.count===5);
    const north=lilac.find(i=>i.y===52.2&&i.w===.55&&i.d===2.8&&i.count===4);
    const joined=lilac.length===2&&south&&north;
    for(const item of lilac)lavender(b,item,!joined);
    if(joined)lavenderCap(b,north.x-north.w/2,north.x+north.w/2+.014,
      south.y-south.d/2,north.y+north.d/2);
  });
  if(stair){
    const t=level.plan.treads.find(([x0,y0,x1,y1,h])=>x0>=stair.x+.20&&x0<=stair.x+.28&&
      y0>=stair.y-.01&&y1<=stair.y+stair.h+.01&&h>.12&&h<.19&&x1>x0+.15);
    if(t)add(hall4NorthBIds[3],'4호관 1층 북측 계단 · 첫 회색 디딤의 황색 띠',b=>firstTread(b,t));
  }
  if(door)add(hall4NorthBIds[4],'4호관 1층 북측 안쪽 문 · 굽은 노출 배관',b=>upperConduit(b,door,level.plan.height));
  return root;
}
