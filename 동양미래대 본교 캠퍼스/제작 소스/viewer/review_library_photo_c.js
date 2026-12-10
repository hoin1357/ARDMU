// Toktokmaru (NOT the Onbitmaru sofa room). Freestanding objects estimated from
// two different actual camera views; no photographs, written forms or floor routes embedded.
const floor='lib-4f';
const cluster={cx:12.00,cy:14.40,along:.576,side:.451,tableR:.281,stoolW:.473,stoolD:.352};
export const libraryPhotoCReviewItems=[
 ['lib4-toktok-wire-tables',floor,'톡톡마루 · 검은 철망 원탁 2개와 연두 스툴 4개',[cluster.cx,cluster.cy,.32],[14.40,14.44,180],'계단 위와 서가 정면 두 사진의 동일한 가구군. 2개·4개는 보이며 외곽 치수와 배치는 기존 회색 좌석줄 사이에서 추정.'],
 ['lib4-hello-counter-holders',floor,'대출·반납 Hello 데스크 · 상판 안내물 거치대',[12.92,17.51,1.063],[13.52,16.75,128],'상판 앞에 기울어진 안내물 세 장과 낮은 받침. 기존 카운터·모니터·중앙 안내판은 유지. 문구와 정확한 크기·각도는 재현하지 않음.']
];
const isClusterDummy=i=>i?.kind==='round_table'&&i.name==='톡톡마루 중앙 원형 라운지 테이블 + 암체어'&&Math.abs(i.x-11.4)<.015&&Math.abs(i.y-13.2)<.015;
const deskOf=d=>d?.furniture?.find(i=>i.kind==='counter'&&i.name==='Hello 안내·대출·반납 데스크'&&Math.abs(i.x-11.95)<.02&&Math.abs(i.y-17.8)<.02);
function eachGroup(t,seat){
 for(const sg of [-1,1]){const x=cluster.cx+sg*cluster.along/2;t(x,cluster.cy);
  for(const sy of [-1,1])seat(x,cluster.cy+sy*cluster.side,sy);}
}
export function replaceLibraryPhotoCFurniture(drawing,i,b){
 if(drawing?.id!==floor||!isClusterDummy(i))return false;
 // Replace only the old all-in-one generic wood/lounging-chair symbol. The surrounding
 // public sofa and lamp rows, the separate Onbitmaru tables and all gates stay in place.
 eachGroup((x,y)=>{b.centerBlock(x,y,.522,.265,.41);b.centerBlock(x,y,.337,.485,.41);},
  (x,y)=>{b.centerBlock(x,y,.435,.273,.437);b.centerBlock(x,y,.337,.324,.437);});
 return true;
}
export function buildLibraryPhotoC(T,drawing){
 if(drawing?.id!==floor||!drawing.furniture?.some(isClusterDummy)||!deskOf(drawing))return null;
 const root=new T.Group();root.name='photo-reviewed/library4-toktok';root.userData={estimate:true,campus_plan_floor:floor};
 const palette={graphite:[0x2b2928,.46,.56],wire:[0x3a3732,.46,.54],lime:[0xb5b875,.96,0],seam:[0xa4a66f,.97,0],foot:[0x373733,.77,.21], top:[0x37332f,.61,.29],
   acrylic:[0xc6c9c2,.43,.18],paper:[0xf1eee4,.88,0],dull:[0xa9aba0,.62,.12],blue:[0x8aa5b2,.8,0],dark:[0x777a71,.82,.02]};
 const up=new T.Vector3(0,1,0),p=(u,v,h)=>new T.Vector3(u,h,-v); let g,bins;
 const local=(id)=>{const item=libraryPhotoCReviewItems.find(r=>r[0]===id);g=new T.Group();g.name='estimate/'+id;g.userData={estimate:true,reviewId:id,floor,label:item[2]};root.add(g);bins=new Map();};
 const push=(mat,geo,ctr=new T.Vector3(),q=new T.Quaternion())=>{const m=new T.Matrix4().compose(ctr,q,new T.Vector3(1,1,1));const nm=new T.Matrix3().getNormalMatrix(m);if(!geo.attributes.normal)geo.computeVertexNormals();const pos=geo.attributes.position,norm=geo.attributes.normal,ind=geo.index;
   const o=bins.get(mat)||{P:[],N:[],I:[]};bins.set(mat,o);const base=o.P.length/3,a=new T.Vector3();for(let i=0;i<pos.count;i++){a.fromBufferAttribute(pos,i).applyMatrix4(m);o.P.push(a.x,a.y,a.z);a.fromBufferAttribute(norm,i).applyMatrix3(nm).normalize();o.N.push(a.x,a.y,a.z);}
   for(let j=0;j<(ind?ind.count:pos.count);j++)o.I.push(base+(ind?ind.getX(j):j));geo.dispose();};
 function end(){for(const [key,o] of bins){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(o.P,3));geo.setAttribute('normal',new T.Float32BufferAttribute(o.N,3));geo.setIndex(o.I);geo.computeBoundingBox();geo.computeBoundingSphere();
  const [color,roughness,metalness]=palette[key],mat=new T.MeshStandardMaterial({color,roughness,metalness});mat.name='Library-photo-'+key;
  const m=new T.Mesh(geo,mat);m.name=g.userData.reviewId+'/'+key;m.castShadow=true;m.receiveShadow=true;m.userData={estimate:true,reviewId:g.userData.reviewId,campus_plan_floor:floor};g.add(m);}}
 const cyl=(m,x,y,z,r0,r1,h,n=28)=>push(m,new T.CylinderGeometry(r1,r0,h,n),p(x,y,z+h/2));
 const bar=(m,a,b,r,n=7)=>{const lo=p(...a),hi=p(...b),v=hi.clone().sub(lo),l=v.length();push(m,new T.CylinderGeometry(r,r,l,n),lo.addScaledVector(v,.5),new T.Quaternion().setFromUnitVectors(up,v.normalize()));};
 const box=(m,x,y,z,w,d,h,tilt=0)=>push(m,new T.BoxGeometry(w,h,d),p(x,y,z+h/2),new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),tilt));
 function ring(m,x,y,z,rad,t){push(m,new T.TorusGeometry(rad,t,7,48),p(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2));}
 function table(x,y){
  const {tableR:r}=cluster;
  cyl('top',x,y,.388,r,r,.016,48);ring('graphite',x,y,.395,r-.002,.006);ring('wire',x,y,.034,r-.012,.008);ring('wire',x,y,.382,r-.004,.007);
  // Open-sided basket. Every rod goes between actual rims. Do not fill the open lower cage with a cylinder.
  for(let i=0;i<32;i++){const a=2*Math.PI*i/32,cs=Math.cos(a),sn=Math.sin(a);bar('wire',[x+cs*(r-.012),y+sn*(r-.012),.034],[x+cs*(r-.004),y+sn*(r-.004),.382],.0045,6);}
  // A low wire grate is visible through the front rods; the detailed wire count is estimated.
  for(const k of [-3,-2,-1,0,1,2,3]){const off=k*.060,extent=Math.sqrt((r-.019)**2-off*off);bar('wire',[x-extent,y+off,.036],[x+extent,y+off,.036],.0034,5);}
 }
 function roundRect(w,d,r){
  const xy=[];for(const [cx,cy,start] of [[w/2-r,d/2-r,0],[-w/2+r,d/2-r,90],[-w/2+r,-d/2+r,180],[w/2-r,-d/2+r,270]]){
   for(let j=0;j<=5;j++){const a=(start+j*90/5)*Math.PI/180;xy.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);}}
  return xy;
 }
 function seat(x,y,side){const w=cluster.stoolW,d=cluster.stoolD,rr=roundRect(w,d,.133);
  const layers=[[.085,.895],[.104,.965],[.135,.998],[.334,1],[.386,.986],[.424,.935],[.436,.805],[.441,.60]];
  const verts=[],ix=[];for(const [z,s]of layers){for(const [a,b]of rr)verts.push(x+a*s,z,-(y+b*s));}
  const n=rr.length;for(let k=1;k<layers.length;k++)for(let j=0;j<n;j++){const a=(k-1)*n+j,b=(k-1)*n+(j+1)%n,c=k*n+(j+1)%n,e=k*n+j;ix.push(a,b,e,b,c,e);}
  const center=verts.length/3;verts.push(x,.443,-y);for(let i=0;i<n;i++)ix.push((layers.length-1)*n+i,(layers.length-1)*n+(i+1)%n,center);
  const bottom=verts.length/3;verts.push(x,.085,-y);for(let i=0;i<n;i++)ix.push(i,bottom,(i+1)%n);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(ix);geo.computeVertexNormals();push('lime',geo);
  // Welts just above the base, then the narrow exposed black support and four feet (not a solid black plinth).
  for(let j=0;j<n;j++){const [a,b]=rr[j],[c,e]=rr[(j+1)%n];bar('foot',[x+a*.94,y+b*.94,.082],[x+c*.94,y+e*.94,.082],.011,6);}
  for(const dx of [-1,1])for(const dy of [-1,1]){const X=x+dx*w*.386,Y=y+dy*d*.348;bar('foot',[X,Y,.003],[X,Y,.12],.010,7);}
 }
 local('lib4-toktok-wire-tables');eachGroup(table,seat);end();
 local('lib4-hello-counter-holders');
 const desk=deskOf(drawing);const z=.924; // verified top of existing retained native counter, not a generic proxy.
 function tent(x,y,w,h,tilt,key){
  const thick=.008,a=tilt*Math.PI/180,topY=y+Math.sin(a)*h,topZ=z+Math.cos(a)*h;
  const bx=(y+topY)/2,hh=topZ-z,ctz=(z+topZ)/2;
  box('acrylic',x,y+.037,z,w+.013,.123,.009);
  // Tilt about east; the inscription and backing lean toward staff (+v).
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-a);
  const halfW=w*.46,publicNormal=[-Math.cos(a),Math.sin(a)];
  const panel=(m,along,side,ww,hh,d)=>{const yy=bx+Math.sin(a)*along+publicNormal[0]*side,zz=ctz+Math.cos(a)*along+publicNormal[1]*side;
   push(m,new T.BoxGeometry(ww,hh,d),p(x,yy,zz),q);};
  panel('acrylic',0,0,w,h,.010);panel('paper',-.001,.006,w-.018,h-.023,.002);
  panel(key,h*.285,.008,w-.044,.017,.002);
  for(let i=0;i<3;i++)panel('dull',h*(.07-.11*i),.008,w*(.61+.07*(i%2)),.005,.0015);
  panel(key,-h*.32,.008,w*.66,.014,.002);
  for(const dir of [-1,1])bar('dull',[x+dir*halfW,y+.087,z+.009],[x+dir*halfW,topY-.018,topZ-.055],.0026,5);
 }
 // The retained two monitors are at u11.31/12.79, v17.88; the retained one upright
 // notice is at u12.14,v17.79. These sloping props occupy the separate front edge.
 for(const [dx,dy,w,h,tilt,color] of [[.62,-.234,.190,.184,46,'dull'],[.90,-.245,.178,.268,22,'blue'],[1.126,-.264,.200,.273,26,'dark'],[1.40,-.269,.228,.303,25,'blue']]){
   tent(desk.x+dx,desk.y+dy,w,h,tilt,color);}
 end();return root;
}
