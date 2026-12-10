// 3호관 1층 서측 복도, 사진 14의 상인방 오른쪽 숫자. 새 출입구가 아닌 앞면 표지.
/*! Vector lettering from the project's Noto Sans KR artwork, © Adobe, SIL OFL 1.1. */
const glyphs={"0": [147,[[[74,-3,62,-2,51,1,41,7,33,16,25,27,20,40,15,56,13,75,12,95,13,116,15,134,20,149,25,163,33,173,41,182,51,187,62,191,74,192,86,191,97,187,106,181,115,173,122,162,128,149,132,134,135,116,136,95,135,75,132,56,128,40,122,27,115,16,106,7,97,1,86,-2],[74,22,83,24,90,29,96,38,101,52,103,64,105,78,105,95,105,112,103,126,101,138,96,151,90,161,83,166,74,167,65,166,58,161,51,151,46,138,44,126,43,112,42,95,43,78,44,64,46,52,51,38,58,29,65,24]]]],"1": [147,[[[22,0,22,26,63,26,63,154,29,154,29,174,42,177,52,180,71,189,95,189,95,26,131,26,131,0]]]],"4": [147,[[[87,0,87,121,87,130,87,140,88,150,88,158,87,158,80,144,72,129,37,75,140,75,140,50,5,50,5,72,79,189,116,189,116,0]]]]};
export function addH3Review104(T,level){
  const floor=level?.group, id=level?.plan?.id??level?.drawing?.id??floor?.userData?.campus_plan_root;
  if(!floor||id!=='3h-1f')return null;
  const door=(level.drawing?.doors||level.plan?.doors)?.[3];
  if(door&&(door.orient!=='V'||Math.abs(door.x-36.90)>.01||Math.abs(door.y-12.50)>.01))return null;
  const name='review-estimate/h3/104-sign',old=floor.children.find(o=>o.name===name);if(old)return old;
  const group=new T.Group();group.name=name;group.position.set(36.9,0,-12.5);
  const flags={estimate:true,reviewId:'h3-west-104',campus_plan_floor:id};
  Object.assign(group.userData,flags,{observed:'상단 띠 오른쪽의 104',
    estimated:'별개 복도 개구 3번에 대한 설치 위치, 띠 크기·색·두께'});
  const material=(color,name)=>{const m=new T.MeshStandardMaterial({color,roughness:.78});m.name='H3/104 review / '+name;return m;};
  function add(o,n){o.name=n;Object.assign(o.userData,flags);o.receiveShadow=true;group.add(o);}
  const panel=new T.Mesh(new T.BoxGeometry(.024,.181,2.013),material(0xbfc4bf,'판'));
  panel.position.set(.063,2.350,0);add(panel,'104 고정 앞판');
  const rim=new T.Mesh(new T.BoxGeometry(.004,.019,2.013),material(0x5d6060,'하부 조인트'));
  rim.position.set(.076,2.267,0);add(rim,'104 하단 테두리');
  const chars=Array.from('104',ch=>glyphs[ch]),total=chars.reduce((sum,[n])=>sum+n,0);
  let y0=Infinity,y1=-Infinity;
  for(const [,parts] of chars)for(const rings of parts)for(const r of rings)for(let i=1;i<r.length;i+=2){y0=Math.min(y0,r[i]);y1=Math.max(y1,r[i]);}
  const sc=Math.min(.218/total,.090/(y1-y0)),pos=[],idx=[];let cursor=-total/2;
  for(const [advance,parts] of chars){for(const rings of parts){
    const r=rings.map(poly=>{const path=[];for(let i=0;i<poly.length;i+=2)path.push(new T.Vector2(poly[i],poly[i+1]));return path;});
    const face=T.ShapeUtils.triangulateShape(r[0],r.slice(1)),off=pos.length/3;
    for(const p of r)for(const v of p)pos.push(.078,2.313+(v.y-y0)*sc,-(.753+(cursor+v.x)*sc));
    for(const [a,b,c] of face)idx.push(off+a,off+b,off+c);
  }cursor+=advance;}
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
  add(new T.Mesh(geo,material(0x3a3b3a,'글자')),'104');
  floor.add(group);return group;
}

