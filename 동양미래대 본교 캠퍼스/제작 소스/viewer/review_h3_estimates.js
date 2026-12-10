// Dongyang Mirae ARDMU: detachable, floor-local visual estimates; not collision geometry.
// Input local coordinates are plan metres (east u, north v, height h), converted to Three (u,h,-v).
/*! Vector sign glyphs: Noto Sans KR / Noto Sans CJK, © Adobe, SIL OFL 1.1. Derived from the same project's sign artwork. */
const glyphs={" ":[58,[]],"0":[147,[[[74,-3,62,-2,51,1,41,7,33,16,25,27,20,40,15,56,13,75,12,95,13,116,15,134,20,149,25,163,33,173,41,182,51,187,62,191,74,192,86,191,97,187,106,181,115,173,122,162,128,149,132,134,135,116,136,95,135,75,132,56,128,40,122,27,115,16,106,7,97,1,86,-2],[74,22,83,24,90,29,96,38,101,52,103,64,105,78,105,95,105,112,103,126,101,138,96,151,90,161,83,166,74,167,65,166,58,161,51,151,46,138,44,126,43,112,42,95,43,78,44,64,46,52,51,38,58,29,65,24]]]],"1":[147,[[[22,0,22,26,63,26,63,154,29,154,29,174,42,177,52,180,71,189,95,189,95,26,131,26,131,0]]]],"5":[147,[[[69,-3,55,-3,43,0,32,4,23,9,7,22,22,43,34,33,48,26,56,23,65,23,75,24,84,27,91,33,97,41,100,50,101,61,100,72,97,82,92,89,85,95,77,98,67,99,59,98,52,97,45,93,37,89,22,99,27,189,125,189,125,162,55,162,51,116,63,121,76,122,91,121,105,116,117,108,126,96,130,87,133,75,134,62,133,49,130,37,124,27,114,14,101,4,86,-2]]]],"A":[161,[[[0,0,62,189,99,189,161,0,127,0,98,101,89,132,80,164,79,164,71,132,62,101,32,0]],[[36,52,36,77,124,77,124,52]]]],"C":[166,[[[99,-3,82,-2,66,3,51,11,39,22,28,36,21,53,16,72,14,94,16,116,21,135,29,152,39,166,52,177,67,186,83,191,100,192,117,190,132,185,144,177,154,168,137,148,130,154,121,160,112,163,101,164,86,162,73,156,62,146,54,132,49,115,47,95,49,75,54,57,62,43,72,33,85,27,100,25,112,26,123,30,132,36,141,44,158,24,146,12,132,4,116,-2]]]],"E":[155,[[[24,0,24,189,137,189,137,162,57,162,57,112,125,112,125,85,57,85,57,27,140,27,140,0]]]],"H":[191,[[[24,0,24,189,57,189,57,113,134,113,134,189,167,189,167,0,134,0,134,85,57,85,57,0]]]],"L":[144,[[[24,0,24,189,57,189,57,27,136,27,136,0]]]],"R":[170,[[[24,0,24,189,87,189,106,188,123,184,137,177,147,166,152,157,155,146,156,133,155,121,152,110,147,100,137,89,123,81,106,76,87,75,57,75,57,0],[57,100,84,100,96,101,106,104,114,109,120,115,123,123,125,133,123,143,120,151,114,156,106,160,96,162,84,163,57,163]],[[127,0,81,83,105,102,163,0]]]],"T":[157,[[[62,0,62,162,8,162,8,189,150,189,150,162,95,162,95,0]]]],"U":[189,[[[95,-3,79,-2,65,1,53,7,43,16,35,28,28,43,25,61,23,82,23,189,56,189,56,80,57,61,61,47,66,37,74,30,84,26,95,25,106,26,115,30,123,37,129,47,133,61,134,80,134,189,165,189,165,82,164,61,161,43,155,28,146,16,136,7,124,1,110,-2]]]],"강":[236,[[[166,213,195,213,195,76,166,76]],[[187,156,228,156,228,132,187,132]],[[100,197,131,197,130,177,125,159,118,142,108,126,96,112,81,99,64,88,44,79,22,72,10,95,29,101,45,108,59,116,71,126,82,136,90,147,95,158,99,170,100,183]],[[21,197,117,197,117,174,21,174]],[[120,73,142,71,161,67,177,60,188,51,194,43,197,35,198,26,197,16,194,8,188,1,177,-9,161,-16,142,-20,120,-21,98,-20,79,-16,63,-9,52,1,46,8,43,16,42,26,43,35,46,43,52,51,63,60,79,67,98,71],[120,50,106,49,94,47,84,44,77,39,72,33,71,26,72,18,77,12,84,8,94,4,106,2,120,1,134,2,146,4,156,8,163,12,168,18,169,26,168,33,163,39,156,44,146,47,134,49]]]],"실":[236,[[[176,213,205,213,205,94,176,94]],[[51,83,205,83,205,22,80,22,80,-5,51,-5,51,43,177,43,177,60,51,60]],[[51,3,212,3,212,-20,51,-20]],[[69,207,93,207,93,190,91,169,85,149,75,131,62,115,46,103,25,94,11,117,25,122,36,129,46,137,54,146,61,156,65,167,68,178,69,190]],[[74,207,98,207,98,190,99,179,102,168,106,158,113,148,121,139,130,132,142,126,155,121,141,98,126,104,112,112,101,122,91,133,84,146,79,159,76,174,74,190]]]],"의":[256,[[[105,193,120,188,132,180,142,169,148,155,150,140,148,125,142,112,132,101,120,93,105,87,88,86,71,87,56,93,43,101,34,112,28,125,26,140,28,155,34,169,43,180,56,188,71,193,88,195],[77,175,67,172,58,166,52,159,48,150,47,140,48,130,52,122,58,114,67,109,77,105,88,104,99,105,109,109,117,114,124,122,128,130,129,140,128,150,124,159,117,166,109,172,99,175,88,176]],[[201,212,201,-20,180,-20,180,212]],[[14,48,36,48,61,49,113,51,139,53,165,56,167,41,141,36,114,34,63,31,39,31,17,30]]]]};

export function addH3ReviewDetails(T,level){
  const root=level?.group, id=level?.plan?.id??level?.drawing?.id??root?.userData?.campus_plan_root;
  if(!root||id!=='3h-1f')return null;
  const lid='review-estimate/h3/1f';for(const c of root.children)if(c.name===lid)return c;
  const layer=new T.Group();layer.name=lid;
  Object.assign(layer.userData,{estimate:true,campus_plan_floor:id,reviewId:'h3-1f-review',space:'registered plan (u,h,-v) metres'});
  const mat=(color,name,roughness=.76,metalness=0)=>{
    const m=new T.MeshStandardMaterial({color,roughness,metalness});m.name='H3 review / '+name;return m;};
  const tile=mat(0xa57528,'tile'),stud=mat(0xb7842c,'rounded studs'),
    silver=mat(0xb7b8b5,'edge',.55,.15),ice=mat(0xb9ced0,'sign'),
    ink=mat(0x353c42,'sign ink'),black=mat(0x2f3031,'jamb'),
    pale=mat(0xabc2c1,'bulletin front'),blue=mat(0x2d4777,'header');
  function part(reviewId,name,observed,estimated){
    const g=new T.Group();g.name='ESTIMATE / '+name;Object.assign(g.userData,{estimate:true,reviewId,campus_plan_floor:id,observed,estimated});layer.add(g);return g;}
  function box(g,name,u,v,z,w,d,h,m){
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.name=name;o.position.set(u,z+h/2,-v);g.add(o);return o;}
  const band=part('h3-tactile','중앙계단 아래 점형블록',
    '첫 단 위의 노란 선과 떨어진 바닥 띠. 첫 단과 거의 같은 폭.',
    '설치 위치·폭·깊이·두께·돌기의 수 및 모양');
  const width=3.10*.99,depth=.30,gap=.24,yFront=14.54-gap-depth,left=48.15-width/2;
  const p=[],ix=[],cols=10,sub=6,rows=6,sides=8,mod=width/cols,surface=.006;
  for(let i=0;i<cols;i++){
    const x0=left+i*mod;
    box(band,'점형 타일 '+(i+1),x0+mod/2,yFront+depth/2,.0007,mod-.0018,depth-.0015,surface-.0007,tile);
    for(let a=0;a<sub;a++)for(let b=0;b<rows;b++){
      const u=x0+(a+.5)*mod/sub,v=yFront+(b+.5)*depth/rows,j=p.length/3;
      for(const [r,z] of [[.0135,surface],[.010,.0104]])for(let k=0;k<sides;k++){
        const t=2*Math.PI*k/sides;p.push(u+r*Math.cos(t),z,-v-r*Math.sin(t));}
      for(let k=0;k<sides;k++){const n=(k+1)%sides;ix.push(j+k,j+n,j+sides+k,j+n,j+sides+n,j+sides+k);}
      for(let k=1;k<sides-1;k++)ix.push(j+sides,j+sides+k,j+sides+k+1);
    }
  }
  const dg=new T.BufferGeometry();dg.setAttribute('position',new T.Float32BufferAttribute(p,3));dg.setIndex(ix);dg.computeVertexNormals();
  const dots=new T.Mesh(dg,stud);dots.name='낮은 원형 돌기';band.add(dots);
  const sign=part('h3-west-105','서측 복도 105 상부 표지',
    '105 고정 표지. 열려 있는 회색 문짝·관찰창과 별개.',
    '띠의 폭·설치 높이·두께와 글자 위치');
  // Front of registered west corridor door[2], normal +u. The farther opening is a different bank.
  box(sign,'상인방 앞 고정판',46.664,12.50,2.268,.023,2.017,.206,silver);
  box(sign,'옅은 청색 앞면',46.679,12.50,2.277,.009,2.003,.189,ice);
  // Existing lobby-facing plate only: V23 46.270 / 46.504 / 46.771.
  // Four confirmed shallow head marks; no duplicated sign, casing or closer.
  const cap=mat(0x525959,'105 shallow fixing impressions',.61,.22);
  const head=new T.CylinderGeometry(.0059,.0065,.0018,16,1,false).rotateZ(-Math.PI/2);
  const fixedPanelLeft=12.50-2.003/2;
  for(const [i,[fraction,z]] of [[.017,2.294],[.400,2.296],[.400,2.447],[.819,2.294]].entries()){
    const o=new T.Mesh(head,cap);o.name='105 체결점 '+(i+1);
    o.position.set(46.6842,z,-(fixedPanelLeft+fraction*2.003));sign.add(o);
  }
  function label(name,txt,vc,zBottom,maxW,maxH,finish=ink){
    const g=Array.from(txt,ch=>glyphs[ch]);const advance=g.reduce((a,[w])=>a+w,0);
    let ymin=Infinity,ymax=-Infinity;
    for(const [,islands] of g)for(const rings of islands)for(const q of rings)for(let j=1;j<q.length;j+=2){ymin=Math.min(ymin,q[j]);ymax=Math.max(ymax,q[j]);}
    const s=Math.min(maxW/advance,maxH/(ymax-ymin)),verts=[],indices=[];let x=-advance/2;
    for(const [w,islands] of g){for(const path of islands){
      const rings=path.map(poly=>{const v=[];for(let i=0;i<poly.length;i+=2)v.push(new T.Vector2(poly[i],poly[i+1]));return v;});
      const tri=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)),off=verts.length/3;
      for(const ring of rings)for(const pt of ring)verts.push(46.6846,zBottom+(pt.y-ymin)*s,-(vc+(x+pt.x)*s));
      for(const [a,b,c] of tri)indices.push(off+a,off+b,off+c);
    }x+=w;}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
    const obj=new T.Mesh(geo,finish);obj.name=name;sign.add(obj);
  }
  label('호수','105',11.718,2.307,.256,.110,mat(0x643b46,'105 burgundy numeral ink'));
  label('강의실 표기','강의실',12.030,2.310,.230,.064);
  label('영문 표기','LECTURE HALL',12.047,2.381,.260,.028);
  const board=part('h3-lobby-board','서측 전시벽 끝 게시판',
    '세 게시판 가운데 계단 쪽 끝 판과 그 위쪽 남색 띠.',
    '기존 두 판은 보존. 추가 판의 크기·위치·높이·색.');
  // Mount onto the registered wall face rather than echo the archived pair's offset from the wall.
  box(board,'얇은 가장자리',46.679,9.65,.882,.043,1.30,1.350,silver);
  box(board,'게시판 앞면',46.703,9.65,.893,.010,1.276,1.326,pale);
  box(board,'남색 머리띠',46.710,9.65,2.144,.004,1.273,.071,blue);
  const jamb=part('h3-lobby-jamb','전시벽 끝 세로 띠',
    '마지막 밝은 벽과 개구 사이 검은 문선이 바닥·천장 띠에 이어짐.',
    '앞면의 두께·폭·위치. 뒤쪽 깊이나 새 통로는 만들지 않음.');
  const ceil=Number(level.plan?.height)>2.5?level.plan.height:3.18;
  box(jamb,'끝 세로 문선 앞면',46.673,11.15,.005,.028,.141,ceil-.032,black);
  layer.traverse(o=>{if(o.isMesh){
    Object.assign(o.userData,{estimate:true,reviewId:o.parent.userData.reviewId,campus_plan_floor:id});
    o.castShadow=false;o.receiveShadow=true;}});
  root.add(layer);return layer;
}

