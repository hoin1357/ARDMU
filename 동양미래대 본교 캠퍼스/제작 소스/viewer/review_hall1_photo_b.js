// Reversible geometry for three checked original stills, with the guide board
// independently seen in a second camera. All measures are floor-local estimates.
import {createPlanSigns} from './plan_geometry_signs.js';

export const hall1PhotoBays = [
  {id:'near-map',u:24.21,v:5.515,w:1.40,dir:90},
  {id:'near-screen',u:25.64,v:5.515,w:1.40,dir:90},
  {id:'west-return',u:16.80,v:7.24,w:1.25,dir:0},
];
export const hall1PhotoBReviewItems=[
  ['hq-gallery-c-tables','1h-1f','웰컴갤러리 · 매입석 앞 ㄷ자 보조탁자 3개',[25.64,5.938,.57],[25.40,7.22,-80],'ㄷ자 바닥 프레임과 얇은 갈색 상판. 좌석과 별개 물체, 절대 좌표와 치수 추정.'],
  ['hq-portrait-directory','1h-1f','대학본부 승강기 사이 · 세로 층별 안내판',[40.128,26.10,1.32],[38.48,25.83,9],'같은 벽의 기존 가로형 보드를 대체. 세로 화면비와 3열 색상은 사진 대조, 높이·간격 추정.'],
  ['hq-gallery-title','1h-1f','웰컴갤러리 · 끝 화면 위 1965 소개 벽면',[26.860,6.99,2.21],[24.86,6.99,0],'화면과 같은 폭의 제목과 작은 설명. 화면 자체, 영상과 전시 사진은 복제하지 않음.']
];
const rad=d=>d*Math.PI/180;
function xy(a,s,t) { // local s follows the wall; t points out into the aisle
  const co=Math.cos(rad(a.dir)),si=Math.sin(rad(a.dir));
  return [a.u+s*si+t*co,a.v-s*co+t*si];
}
export function hall1PhotoBDirectory(d,item) {
  return d.id==='1h-1f'&&item?.kind==='board'&&item.x===40.0&&item.y===26.1&&
    item.name==='대학본부 1F 전체 층별 안내판 (EV1·EV2 사이 서벽)';
}
// Keep the same dedicated three liner IDs/area. These are closed, solid-backed
// alcove fittings, not map openings and not doors through the structural wall.
export function drawHall1PhotoBays(box) {
  for(const a of hall1PhotoBays){
    const p=(m,s,t,z,w,d,h)=>box(m,...xy(a,s,t),z,w,d,h,a.dir-90);
    const w=a.w;
    p('wall',0,0,.012,w,.475,.438);
    p('seat',0,.005,.45,w-.085,.434,.072);
    p('dark',0,-.204,.522,w-.07,.065,1.275);
    p('seat',0,-.171,.532,w-.097,.014,.364);
    for(const k of [-1,1])p('wall',k*(w/2-.027),0,.45,.054,.475,1.422);
    p('wall',0,0,1.797,w,.475,.075);
    // A rim conceals the linear light, making a warm band underneath the hood.
    p('dark',0,-.005,1.770,w-.10,.374,.027);
    p('bayLight',0,-.136,1.759,w-.15,.033,.011);
    // Do not print new signs on the seats or place extra artificial lights in the whole room.
  }
}
export function addHall1PhotoBSeatCollision(b) {
  for(const a of hall1PhotoBays){
    b.centerBlock(a.u,a.v,a.w,.475,1.872,0,a.dir-90);
    const [x,y]=xy(a,0,.435);
    b.centerBlock(x,y,.615,.345,.637,0,a.dir-90);
  }
}
export function createHall1PhotoB(T) {
  const root=new T.Group();root.name='photo-pass/1h-1f/b';
  root.userData={campus_plan_floor:'1h-1f',estimate:true};
  const materials=new Map(), cache=new Map();
  const colors={
    cap:[0x614d43,.77,.025], leg:[0x302f2d,.44,.55],
    back:[0xb4b6b4,.65,.10],paper:[0xe4e3da,.91,.01],blue:[0x294778,.73,.08],
    grey:[0x787f84,.79,.10],line:[0xa6a7a3,.86,.03],small:[0x626767,.89,.015],wall:[0x929389,.90,.02],
  };
  const toV=(x,y,h)=>new T.Vector3(x,h,-y);
  function mat(k){if(!materials.has(k)){
    const [color,roughness,metalness]=colors[k];
    const m=new T.MeshStandardMaterial({color,roughness,metalness});m.name='Hall01 photo '+k;materials.set(k,m);
  }return materials.get(k);}
  let group,id,buckets;
  function geom(k,g,matrix=null) {
    if(matrix)g.applyMatrix4(matrix);
    const p=g.attributes.position,n=g.attributes.normal,index=g.index;
    const b=buckets.get(k)||{p:[],n:[],i:[]};buckets.set(k,b);const offset=b.p.length/3;
    for(let i=0;i<p.count;i++){b.p.push(p.getX(i),p.getY(i),p.getZ(i));b.n.push(n.getX(i),n.getY(i),n.getZ(i));}
    for(let i=0;i<(index?index.count:p.count);i++)b.i.push(offset+(index?index.getX(i):i));
    g.dispose();
  }
  function part(k,x,y,z,w,d,h){
    geom(k,new T.BoxGeometry(w,h,d),new T.Matrix4().makeTranslation(x,z+h*.5,-y));
  }
  function roundedTop(a){
    const w=.615,d=.314,r=.041,bottom=.615,thick=.018;
    // Build cap from a flat round-corner perimeter, rather than an arbitrary
    // rectangular box. Keep its long axis parallel to the actual seat wall.
    const poly=[];
    for(const [s,t,start] of [[w/2-r,d/2-r,0],[-w/2+r,d/2-r,90],[-w/2+r,-d/2+r,180],[w/2-r,-d/2+r,270]]){
      for(let j=0;j<=6;j++){const ang=rad(start+90*j/6);poly.push([s+r*Math.cos(ang),t+r*Math.sin(ang)]);}
    }
    const verts=[],idx=[];
    for(const z of [bottom,bottom+thick]){
      for(const [s,t] of poly)verts.push(...toV(...xy(a,s,t+.43),z).toArray());
    }
    const N=poly.length;
    for(let j=1;j<N-1;j++)idx.push(0,j+1,j,N,N+j,N+j+1);
    for(let j=0;j<N;j++){const e=(j+1)%N;idx.push(j,e,N+e,j,N+e,N+j);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);
    // Independent face normals: no dark fan across tabletop.
    const ng=g.toNonIndexed();ng.computeVertexNormals();g.dispose();geom('cap',ng);
  }
  function baseRail(a){
    const P=(s,t,h)=>toV(...xy(a,s,t+.43),h);
    // One continuous tube: down from each rear post to a U runner whose two
    // rounded corners and uninterrupted aisle-side crossbar are both visible.
    const path=new T.CurvePath();let curr=P(-.234,-.088,.616);
    const line=(s,t,z)=>{const dest=P(s,t,z);path.add(new T.LineCurve3(curr,dest));curr=dest;};
    const bend=(a,b)=>{const mid=P(...a),dest=P(...b);path.add(new T.QuadraticBezierCurve3(curr,mid,dest));curr=dest;};
    line(-.234,-.088,.084);bend([-.234,-.088,.029],[-.234,-.034,.029]);
    line(-.234,.114,.029);bend([-.234,.165,.029],[-.182,.165,.029]);
    line(.182,.165,.029);bend([.234,.165,.029],[.234,.114,.029]);
    line(.234,-.034,.029);bend([.234,-.088,.029],[.234,-.088,.084]);line(.234,-.088,.616);
    geom('leg',new T.TubeGeometry(path,128,.0135,8,false));
  }
  function build(i,fn){
    id=i; const rec=hall1PhotoBReviewItems.find(e=>e[0]===id);
    group=new T.Group();group.name='estimate/'+id;group.userData={estimate:true,reviewId:id,label:rec[2],floor:'1h-1f'};buckets=new Map();
    fn();
    for(const [k,b] of buckets){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setIndex(b.i);g.computeBoundingBox();g.computeBoundingSphere();
      const m=new T.Mesh(g,mat(k));m.name=id+'/'+k;m.receiveShadow=true;m.castShadow=true;group.add(m);}
    group.traverse(o=>{if(o.isMesh)Object.assign(o.userData,{estimate:true,reviewId:id,campus_plan_floor:'1h-1f'});});
    root.add(group);
  }
  build('hq-gallery-c-tables',()=>{for(const a of hall1PhotoBays){roundedTop(a);baseRail(a);}});
  build('hq-portrait-directory',()=>{
    const u=40.128,v=26.10,w=.650,h=1.403,z=.529;  // Wall 49's hall face is u40.14.
    const paperfront=u-.012;
    const band=(k,s,b,width,height,front=paperfront-.0015,d=.002)=>part(k,front,v-s,b,d,width,height);
    const text=createPlanSigns(T,group);
    const ink=(t,s,z,ww,hh,color)=>text(t,paperfront-.011,v-s,z,ww,hh,180,null,color);
    part('back',u,v,z,.023,w,h);band('paper',0,z+.004,w-.003,h-.007);
    const hz=.113,header=z+h-hz,strip=.076,inner=w-strip;
    band('grey',-w/2+strip/2,z+.004,strip,h-.008,paperfront-.005);
    band('blue',strip/2,header,inner,hz-.003,paperfront-.005);
    ink('대학본부',-.138,header+.032,.175,.044,'#f8f7ee');
    ink('1F',.257,header+.024,.072,.059,'#f8f7ee');
    const rows=[[10,1],[9,2],[8,3],[7,2],[6,2],[5,3],[4,5],[3,3],[2,1],[1,3]];
    const unit=(h-hz-.006)/rows.reduce((sum,r)=>sum+r[1],0);
    let yy=header;const divider=strip/2+inner*.015;
    // Actual left floor strip and two separate description columns.
    band('line',divider,z+.007,.0023,h-hz-.007,paperfront-.005);
    for(const [floor,n] of rows){
      const z0=yy-n*unit;
      band('line',0,yy-.0017,w,.0025,paperfront-.006);
      ink(String(floor)+'F',-w/2+strip/2,yy-unit*.78,.056,.029,'#f4f2ec');
      for(let j=0;j<n;j++){
        const b=yy-(j+1)*unit;
        if(j)band('line',strip/2,b,inner,.0013,paperfront-.005);
        if(floor===10||floor===5&&j===2)continue;
        for(let c=0;c<2;c++){
          // Stylised rows, not transcribed or invented room assignments.
          if(c===1&&(floor===9&&j===0||floor===3&&j===0))continue;
          const start=c===0?-w/2+strip+.011:divider+.009;
          const ww=[.087,.115,.101,.071,.092][(floor+3*c+j)%5];
          band('small',start+ww/2,b+unit*.42,ww,.0028,paperfront-.0064);
          band('line',start+.032,b+unit*.30,.064,.0017,paperfront-.0062);
        }
      }yy=z0;
    }
    text.finish();
  });
  build('hq-gallery-title',()=>{
    const u=26.862,v=6.99,z=1.777,w=1.31,h=.957;
    // The existing medium screen and bezel remain unchanged below this field.
    part('wall',u,v,z,.022,w,h);const text=createPlanSigns(T,group),front=u-.016;
    const label=(t,s,z,ww,hh,ink)=>text(t,front,v-s,z,ww,hh,180,null,ink);
    label('THE BEGINNING OF',-.112,2.512,.730,.049,'#32312f');
    label('THE FUTURE',-.238,2.451,.470,.049,'#32312f');
    label('DMU 1965-',-.048,2.253,.873,.114,'#47494a');
    for(const [i,width] of [.85,.91,.79,.87].entries()){
      const s=-.482+width/2;part('small',front-.0015,v-s,2.105-i*.021,.002,width,.0033);
    }
    text.finish();
  });
  return root;
}

