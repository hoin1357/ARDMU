// Building 3 west corridor: the same existing 104 plate from both ends of
// the passage. #14 and V03 (18 s) read its opposite faces. No new opening.
/*! Vector letter forms from project Noto Sans KR artwork © Adobe, SIL OFL 1.1. */
import glyphs from './plan_geometry_sign_glyphs.js';
const uiGlyph=[256,[[[105,193,120,188,132,180,142,169,148,155,150,140,148,125,142,112,132,101,120,93,105,87,88,86,71,87,56,93,43,101,34,112,28,125,26,140,28,155,34,169,43,180,56,188,71,193,88,195],[77,175,67,172,58,166,52,159,48,150,47,140,48,130,52,122,58,114,67,109,77,105,88,104,99,105,109,109,117,114,124,122,128,130,129,140,128,150,124,159,117,166,109,172,99,175,88,176]],[[201,212,201,-20,180,-20,180,212]],[[14,48,36,48,61,49,113,51,139,53,165,56,167,41,141,36,114,34,63,31,39,31,17,30]]]];
export function addH3Review104(T,level){
  const floor=level?.group, id=level?.plan?.id??level?.drawing?.id??floor?.userData?.campus_plan_root;
  if(!floor||id!=='3h-1f')return null;
  const door=(level.drawing?.doors||level.plan?.doors)?.[3];
  if(door&&(door.orient!=='V'||Math.abs(door.x-36.90)>.01||Math.abs(door.y-12.50)>.01))return null;
  const name='review-estimate/h3/104-sign',old=floor.children.find(o=>o.name===name);if(old)return old;
  const group=new T.Group();group.name=name;group.position.set(36.9,0,-12.5);
  const flags={estimate:true,reviewId:'h3-west-104',campus_plan_floor:id};
  Object.assign(group.userData,flags,{observed:'원본 #14 및 영상 V03 18초: 양면 같은 104 고정 상부판의 반대쪽 글씨 배치',
    estimated:'기존 좌표·두께 보존. 레터링 크기와 간격 추정.'});
  const material=(color,name)=>{const m=new T.MeshStandardMaterial({color,roughness:.78});m.name='H3/104 review / '+name;return m;};
  function add(o,n){o.name=n;Object.assign(o.userData,flags);o.receiveShadow=true;group.add(o);}
  const metal=material(0xbfc4bf,'판');
  const panel=new T.Mesh(new T.BoxGeometry(.024,.181,2.013),metal);
  panel.position.set(.063,2.350,0);add(panel,'104 고정 앞판');
  // A thin return panel sits outboard of the *same* lintel's west wall face,
  // opposite the original east-side plate. The generic lintel spans x±.055.
  // Placing the new glyphs behind that face would completely hide them.
  const reverse=new T.Mesh(new T.BoxGeometry(.012,.181,2.013),metal);
  reverse.position.set(-.061,2.350,0);add(reverse,'104 서측 앞면');
  const rim=new T.Mesh(new T.BoxGeometry(.004,.019,2.013),material(0x5d6060,'하부 조인트'));
  rim.position.set(.076,2.267,0);add(rim,'104 하단 테두리');
  const ink=material(0x343534,'글자');
  function print(txt,side,v,base,maxW,maxH,n){
    const chars=Array.from(txt,ch=>ch==='의'?uiGlyph:glyphs[ch]);
    const total=chars.reduce((sum,[w])=>sum+w,0);
    let y0=Infinity,y1=-Infinity;
    for(const [,parts] of chars)for(const rings of parts)for(const r of rings)for(let i=1;i<r.length;i+=2){y0=Math.min(y0,r[i]);y1=Math.max(y1,r[i]);}
    const sc=Math.min(maxW/total,maxH/(y1-y0)),pos=[],idx=[];let cursor=-total/2;
    for(const [advance,parts] of chars){for(const rings of parts){
      const r=rings.map(poly=>{const path=[];for(let i=0;i<poly.length;i+=2)path.push(new T.Vector2(poly[i],poly[i+1]));return path;});
      const face=T.ShapeUtils.triangulateShape(r[0],r.slice(1)),off=pos.length/3;
      for(const contour of r)for(const p of contour)pos.push(side>0?.078:-.069,base+(p.y-y0)*sc,-(v-12.5+side*(cursor+p.x)*sc));
      for(const [a,b,c] of face)idx.push(off+a,off+b,off+c);
    }cursor+=advance;}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
    const m=new T.Mesh(geo,ink);
    m.userData={displayText:txt,face:side>0?'+u':'-u'}; // Uses a local glyph; not a shared sign inscription.
    add(m,n+'/'+txt);
  }
  for(const side of [-1,1]){
    const n=side>0?'+u':'-u';
    print('104',side,11.747,2.313,.218,.090,n);
    print('강의실',side,11.992,2.323,.183,.049,n);
    print('LECTURE HALL',side,12.004,2.382,.236,.026,n);
  }
  floor.add(group);return group;
}

