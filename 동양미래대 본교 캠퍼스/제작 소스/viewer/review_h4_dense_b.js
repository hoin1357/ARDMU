import {createPlanShapes} from './plan_geometry_shapes.js';

// Fixed visual work over registered floor 4h-6f. The earlier D guard,
// door/landing geometry, structural screen, nav/door/lift settings stay.
const floor='4h-6f';
export const h4DenseBPlate='h4CoreCheckPlateB';
export const h4DenseBIds=['h4-deck-u-perforated-inset','h4-core-yellow-edge-strips'];
export function h4DenseBCoreFloor(id,zone){
  return id===floor && (
    (zone.x===9.17 && zone.y===58.5 && zone.name.startsWith('북측 반원 아치 지붕 코어 홀'))||
    (zone.x===12.4 && zone.y===58.5 && zone.name.startsWith('북동측 계단실'))
  );
}

// Cold grey stamped sheet, entirely generated geometry/normal pattern.
// One small lozenge in each staggered cell. It tiles without an image seam.
// Heights are for shading only, not raised tread collision.
export function h4DenseBCheckSample(u,v,grain){
  let height=0,shade=0;
  const tiles=6, x=u*tiles, y=v*tiles, row=Math.floor(y);
  for(let j=-1;j<=1;j++){
    const r=row+j, shift=.5+.5*(r&1);
    const dx=x-Math.round(x-shift)-shift,dy=y-(r+.5);
    const along=(dx+dy)*Math.SQRT1_2,cross=(dx-dy)*Math.SQRT1_2;
    const d=Math.hypot(Math.max(0,Math.abs(along)-.19),cross);
    const level=Math.max(0,1-d/.096);
    if(level<=0)continue;
    const raised=Math.min(1,level*1.95);
    height=Math.max(height,.0016*raised);
    shade=Math.max(shade,5.0*level+(cross<0?2.0:0.35));
  }
  return [shade+grain*6.1+Math.sin((u*2+v*2)*Math.PI*2)*1.4,height];
}

// Seen in both A 23.267 and B 25.767: this closer screen is distinct
// from the outer rectangular safety mesh and the small oval near the door.
function insetContours(deck){
  const edge=deck.x+deck.w, end=deck.y+deck.h;
  return {x:edge+.085,v0:end-2.89,v1:end-1.17,bottom:.045,top:2.005,
    center:end-1.784,radius:.372,shoulder:1.378,drop:.438};
}
export function h4DenseBScreenBounds(deck){
  const s=insetContours(deck);return {min:[s.x-.050,s.v0-.028,.029],max:[s.x+.055,s.v1+.033,s.top+.032]};
}

function outsideOpening(s,v,z){
  const u=Math.abs((v-s.center)/s.radius);
  if(u>=1)return true;
  const sill=s.shoulder-s.drop*Math.sqrt(Math.max(0,1-u*u));
  return z<sill;
}

function perforatedInset(b,deck){
  const s=insetContours(deck);
  const near=s.x-.045,far=s.x+.048,sheet=s.x;
  const point=(x,v,z)=>[x,v,z];
  const v0=s.v0+.017,v1=s.v1-.017,z0=s.bottom+.005,z1=s.top-.01;
  for(const v of [s.v0,s.v1])b.box('white',s.x,v,.037,.079,.047,s.top-.012);
  b.box('white',s.x,(s.v0+s.v1)/2,s.bottom-.017,.076,s.v1-s.v0,.027);
  b.box('white',s.x,(s.v0+s.v1)/2,s.top-.014,.080,s.v1-s.v0,.046);
  // All elongated diamond apertures are actual holes. Each small angled
  // strip is clipped in the (v,z) plane, never painted opaque across the U.
  const slope=1.74,pitch=.033,width=.0072,t0=(v1-v0)/pitch;
  for(const dir of [-1,1]){
    for(let i=-Math.ceil((z1-z0)/(slope*pitch))-1;i<t0+2;i++){
      const offset=i*pitch;
      const zAt=v=>z0+slope*((dir===1?v-v0:v1-v)-offset);
      const a=dir===1?v0+offset:v1-offset-(z1-z0)/slope;
      const c=dir===1?v0+offset+(z1-z0)/slope:v1-offset;
      const start=Math.max(v0,a),end=Math.min(v1,c);
      if(end-start<.001)continue;
      const inside=q=>outsideOpening(s,q,zAt(q));
      const render=(u,v)=>{
        if(v-u<.001)return;
        const h1=zAt(u),h2=zAt(v),rr=width/2;
        b.face('mesh',[
          point(sheet,u,Math.max(z0,h1-rr)),point(sheet,v,Math.max(z0,h2-rr)),
          point(sheet,v,Math.min(z1,h2+rr)),point(sheet,u,Math.min(z1,h1+rr))
        ]);
      };
      const n=Math.ceil((end-start)/.017);
      let prev=start, paint=inside(start), begin=start;
      for(let k=1;k<=n;k++){
        const p=start+(end-start)*k/n, state=inside(p);
        if(state!==paint){
          let lo=prev,hi=p;
          for(let g=0;g<10;g++){const m=(lo+hi)/2;if(inside(m)===paint)lo=m;else hi=m;}
          const edge=(lo+hi)/2;
          if(paint)render(begin,edge);
          begin=edge;paint=state;
        }
        if(k===n&&paint)render(begin,p);
        prev=p;
      }
    }
  }
  // Continuous rounded white edge and visible return thickness. A shallow
  // solid sheet appears only around the perforations, not in the cutout.
  function rim(v,z,nv,nz){
    return {inner:[v,z],outer:[v+nv*.043,z+nz*.045]};
  }
  const outline=[rim(s.center-s.radius,s.top,-1,0)];
  for(let i=0;i<=24;i++){
    const a=Math.PI+Math.PI*i/24;
    outline.push(rim(s.center+s.radius*Math.cos(a),s.shoulder+s.drop*Math.sin(a),Math.cos(a),Math.sin(a)));
  }
  outline.push(rim(s.center+s.radius,s.top,1,0));
  const P=(x,p)=>point(x,p[0],p[1]);
  for(let i=1;i<outline.length;i++){
    const a=outline[i-1], c=outline[i];
    b.face('white',[P(near,a.inner),P(near,c.inner),P(near,c.outer),P(near,a.outer)]);
    b.face('back',[P(far,a.outer),P(far,c.outer),P(far,c.inner),P(far,a.inner)]);
    b.face('lip',[P(near,a.inner),P(far,a.inner),P(far,c.inner),P(near,c.inner)]);
    b.face('back',[P(near,c.outer),P(far,c.outer),P(far,a.outer),P(near,a.outer)]);
  }
}

const eps=.005;
function almost(a,b){return Math.abs(a-b)<eps;}
export function h4DenseBStairEdges(level){
  const a=level.drawing.stairs.find(s=>s.label==='북측 계단 6→5'&&s.dir==='E');
  const c=level.drawing.stairs.find(s=>s.label==='하부 계단'&&s.dir==='W');
  if(!a||!c)return [];
  const on=(s)=>level.plan.treads.filter(r=>almost(r[1],s.y)&&almost(r[3],s.y+s.h)&&
    r[0]>=s.x-eps&&r[2]<=s.x+s.w+eps);
  const A=on(a),C=on(c);
  const top=A.find(t=>almost(t[0],a.x)&&almost(t[4],0)),
    halfA=A.find(t=>almost(t[2],a.x+a.w)&&t[4]<-.6),
    halfC=C.find(t=>almost(t[2],c.x+c.w)&&halfA&&almost(t[4],halfA[4])),
    bottom=C.find(t=>almost(t[0],c.x)&&t[4]<-1.8);
  return [[top,'upper','east'],[halfA,'middle-a','west'],[halfC,'middle-b','west'],
    [bottom,'lower','east']].filter(q=>q[0]).map(([t,id,dir])=>({
      id,u:dir==='east'?t[2]-.030:t[0]+.030,va:t[1]+.068,vb:t[3]-.073,h:t[4],support:t
    }));
}
function yellowEdges(b,level){
  for(const q of h4DenseBStairEdges(level)){
    const y=(q.va+q.vb)/2,len=q.vb-q.va;
    b.box('backs',q.u,y,q.h+.0004,.056,len,.0021);
    b.box('yellow',q.u,y,q.h+.0024,.048,len-.007,.0019);
    // Small embossed appearance only; no tactile-route, step or obstacle.
    const n=Math.floor(len/.028);
    for(let i=0;i<n;i++)for(const du of [-.012,.012])
      b.box('nubs',q.u+du,q.va+.017+(i+.5)*(len-.034)/n,q.h+.0043,.009,.006,.0008,39);
  }
}

const colors={
  white:[0xe9e8df,.74,.08], back:[0xbec1bb,.77,.085], lip:[0xd5d6ce,.72,.10],
  mesh:[0xd9dbd4,.70,.20],
  backs:[0x8b7d52,.86,.08], yellow:[0xd1a147,.83,.07], nubs:[0xe7b751,.81,.06]
};
export function addH4DenseB(T,level){
  if(level?.plan?.id!==floor||!level.drawing)return null;
  const root=new T.Group();root.name='photo-pass/4h-6f/dense-b';
  root.userData={estimate:true,campus_plan_floor:floor};
  const mats=new Map(),material=(key)=>{
    if(!mats.has(key)){
      const [color,roughness,metalness]=colors[key];
      const m=new T.MeshStandardMaterial({color,roughness,metalness,
        ...(key==='mesh'||key==='lip'||key==='white'||key==='back'?{side:T.DoubleSide}:{})});
      m.name='Hall4 dense B '+key; mats.set(key,m);
    }
    return mats.get(key);
  };
  function add(id,label,draw){
    const g=new T.Group();g.name='estimate/'+id;g.userData={reviewId:id,label,campus_plan_floor:floor,estimate:true};
    const b=createPlanShapes(T,g,material,floor);draw(b);b.finish();
    for(const m of g.children){
      m.name=id+'/'+m.material.name.split(' ').at(-1);m.userData={reviewId:id,campus_plan_floor:floor,estimate:true};
    }
    root.add(g);
  }
  const deck=level.drawing.zones.find(z=>z.name.startsWith('옥상 목재 데크 브리지')&&z.x===9.95&&z.y===51.5);
  if(deck)add(h4DenseBIds[0],'4호관 6층 · 기존 데크 오른쪽의 U자 개구가 난 옅은 타공판',b=>perforatedInset(b,deck));
  add(h4DenseBIds[1],'4호관 6층 · 등록 경간과 참의 기존 높이에 붙는 황색 경계 띠',b=>yellowEdges(b,level));
  return root;
}
