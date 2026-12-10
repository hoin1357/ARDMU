// Removable Onbitmaru / adjacent wood-floor furniture from the owner's footage.
// Local metres in the established library registration. Sizes and the number of
// places outside frame are inherited estimates; no photos, logos or book covers.
export const libraryPhotoAItems=[
 ['lib-onbit-periodical-case','lib-4f','온빛마루 · 중앙 서가 4열×4단',[25.25,4.60,.78],[21.5,4.70,-2],'두 시점에서 16칸. 기존 폭·높이·정면·센터를 유지하고 3단에서 4단으로 바꿈. 서체·표지는 추상화.'],
 ['lib-onbit-mint-bar','lib-4f','온빛마루 · 서쪽 입구 민트 하이바와 금속 프레임 4석',[16.70,4.20,.83],[14.23,3.75,8],'서가 정면과 함께 보이는 긴 옆면, 양 끝의 판 다리. 기존 4석 중심 부근, 길이 방향·치수 추정.'],
 ['lib-west-reading-bar','lib-4f','오픈 미팅바 · 목재 바와 나무 등판 하이체어',[11.95,4.50,.80],[9.74,6.90,-49],'목재 판 다리와 얇은 흑색 프레임·등판. 기존 바 폭/길이, 기존 의자 다섯 자리 보존. 화면에 안 들어온 끝자리는 추정.'],
 ['lib-onbit-south-window-bay','lib-4f','온빛마루 · 남동 창가 3석, 블라인드·독서등·전원판',[26,.55,.93],[24.45,2.84,-51],'사진 오른쪽 창 2구간과 왼쪽 민트 기둥으로 구역 한정. 개방된 블라인드 하단, 탁상등 둘·흰 의자 하부. 다른 창은 안 바꿈.'],
];
const library=d=>d?.id==='lib-4f';
const lowShelf=it=>it?.kind==='bookshelf'&&it.name?.startsWith('낮은 전면 진열 서가')&&Math.abs(it.x-25.25)<.02&&Math.abs(it.y-4.6)<.02;
const mint=it=>it?.kind==='bar_table'&&it.name?.startsWith('민트 하이 바테이블')&&Math.abs(it.x-16.7)<.02;
const wood=it=>it?.name==='목재 하이 바테이블'&&Math.abs(it.x-11.95)<.02;
const stool=it=>it?.kind==='stool'&&it.name==='바테이블 하이 스툴'&&Math.abs(it.x-11.1)<.02&&it.y>=2.69&&it.y<=6.31;
const win=it=>it?.kind==='study_table'&&it.name?.startsWith('남동 창가 열람대 별도 베이')&&Math.abs(it.x-26)<.02;
export function isLibraryPhotoAFurniture(d,it){return library(d)&&(lowShelf(it)||mint(it)||wood(it)||stool(it)||win(it));}
export function isLibraryPhotoAShelfSet(s){return s?.to?.[0]===25.25&&s?.to?.[1]===4.6&&s?.from?.[1]===2.95&&s?.turn===-90;}
const V0=[0,0,0],U='lib-4f';
export function addLibraryPhotoACollision(d,b){
 if(!library(d))return;
 for(const it of d.furniture){
  if(lowShelf(it))b.centerBlock(it.x,it.y,it.w,it.d,1.35);
  if(mint(it)){b.centerBlock(it.x,it.y,it.d*.97,it.w*.97,.98);for(const s of [-1,1])for(const v of [-.55,.55])b.centerBlock(it.x+s*(it.d/2+.23),it.y+v,.385,.406,.92);}
  if(wood(it))b.centerBlock(it.x,it.y,it.w*.97,it.d*.96,.98);
  if(stool(it))b.centerBlock(it.x,it.y,it.r*1.82,it.r*1.74,.98);
  if(win(it)){b.centerBlock(it.x,it.y,it.w*.97,it.d*.96,.745);for(let i=0;i<3;i++)b.centerBlock(it.x+(i-1)*it.w/3,it.y+it.d/2+.23,.374,.353,.70);}
 }
}
export function createLibraryPhotoA(T,floorId,d){
 const root=new T.Group();root.name='library-individual-photo-a/'+floorId;
 root.userData={estimate:true,campus_plan_floor:floorId};if(floorId!==U||!d)return root;
 const up=new T.Vector3(0,1,0),I=new T.Quaternion(),one=new T.Vector3(1,1,1),O=new T.Vector3();
 const P=([u,v,h])=>new T.Vector3(u,h,-v),mats=new Map();let sets;
 const palette={shelf:0xe2e4d8,paper:0xece5d5,rail:0xa6aba3,text:0x535760,green:0x7f9e83,blue:0x7999b8,rose:0xb48089,ochre:0xc9a564,purple:0x948aab,sea:0x8ab7af,red:0xb17474,
    mint:0xa0c4ba,mintEdge:0x92b3a9,white:0xe5e5dc,fabric:0x828684,black:0x333839,wood:0xb3875d,edge:0x9d7554,woodSeat:0xb98659,chrome:0xa6acac,shade:0xadaa9e,roller:0x8b8d89,ivory:0xf2ead8};
 function mat(k){if(!mats.has(k)){const metallic=['chrome','rail','black','roller'].includes(k);const m=new T.MeshStandardMaterial({color:palette[k],roughness:metallic?.53:.79,metalness:metallic?.22:.015});m.name='lib-photo-a/'+k;mats.set(k,m);}return mats.get(k);}
 function part(k,ge,c=O,q=I,s=one){const m=new T.Matrix4().compose(c,q,s),normalM=new T.Matrix3().getNormalMatrix(m);
   const z=sets.get(k)||{p:[],n:[],i:[]};sets.set(k,z);const off=z.p.length/3,unit=new T.Vector3(),pos=ge.attributes.position,n=ge.attributes.normal;
   for(let i=0;i<pos.count;i++){unit.fromBufferAttribute(pos,i).applyMatrix4(m);z.p.push(...unit.toArray());unit.fromBufferAttribute(n,i).applyMatrix3(normalM).normalize();z.n.push(...unit.toArray());}
   const idx=ge.index;for(let i=0;i<(idx?idx.count:pos.count);i++)z.i.push(off+(idx?idx.getX(i):i));ge.dispose();
 }
 const box=(m,u,v,z,w,depth,h)=>part(m,new T.BoxGeometry(w,h,depth),P([u,v,z+h/2]));
 const cyl=(k,u,v,z,rb,rt,h,ns=12)=>part(k,new T.CylinderGeometry(rt,rb,h,ns),P([u,v,z+h/2]));
 function rod(k,a,c,r,n=8){const p=P(a),dir=P(c).sub(p);part(k,new T.CylinderGeometry(r,r,dir.length(),n),p.addScaledVector(dir,.5),new T.Quaternion().setFromUnitVectors(up,dir.clone().normalize()));}
 // Closed, slightly bowed shell: a stack of ruled strips, with front/back and
 // edges. Different sections implement plywood backs and two-part seat pads.
 function back(k,u,v,dir,width,base,height,depth,thickness,bend){
  const axes=[[-1,0],[0,-1],[1,0],[0,1]],f=axes[dir],r=[-f[1],f[0]],N=8;
  const pts=[],ids=[];
  for(let i=0;i<=N;i++){
   const s=2*i/N-1;for(let j=0;j<4;j++){
    const top=j>=2,face=j%2,along=-depth+bend*s*s+(top?-.042:0)+face*thickness;
    pts.push(u+r[0]*s*width/2+f[0]*along,base+(top?height:0)-.019*s*s,-(v+r[1]*s*width/2+f[1]*along));
   }
   if(i){const a=(i-1)*4,b=i*4;for(const [j,t] of [[0,1],[1,3],[3,2],[2,0]])ids.push(a+j,b+j,a+t,a+t,b+j,b+t);}
  }
  for(const [a,sgn] of [[0,false],[4*N,true]]){const q=[a,a+1,a+2,a+2,a+1,a+3];ids.push(...(sgn?q:q.reverse()));}
  const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(pts,3));ge.setIndex(ids);ge.computeVertexNormals();part(k,ge);
 }
 function add(id,fn){sets=new Map();fn();const group=new T.Group();group.name='estimate/'+id;const def=libraryPhotoAItems.find(x=>x[0]===id);group.userData={estimate:true,reviewId:id,label:def[2],floor:floorId};for(const [k,s] of sets){
  const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(s.p,3));ge.setAttribute('normal',new T.Float32BufferAttribute(s.n,3));ge.setIndex(s.i);ge.computeBoundingBox();ge.computeBoundingSphere();const mesh=new T.Mesh(ge,mat(k));mesh.name=id+'/'+k;mesh.userData={estimate:true,reviewId:id,campus_plan_floor:floorId};mesh.receiveShadow=true;group.add(mesh);
 }root.add(group);}
 const data=d.furniture;
 const shelf=data.find(lowShelf);
 if(shelf)add('lib-onbit-periodical-case',()=>{
  const {x,y}=shelf,len=shelf.d,dep=.43,t=.039,step=.315,front=x-dep/2;
  box('shelf',x+dep/2-.019,y,.055,.038,len,1.285);
  for(let c=0;c<=4;c++)box('shelf',x,y+(c/4-.5)*len,.055,dep,.042,1.296);
  for(let j=0;j<=4;j++)box('shelf',x,y,.055+j*step,dep,len,.035);
  const covers=['purple','blue','paper','rose','green','sea','ochre','red'];
  for(let j=0;j<4;j++)for(let c=0;c<4;c++)for(let k=0;k<2;k++){
   const yy=y+len/2-(c+.5)*len/4+(k-.5)*.269,z=.094+j*step;
   const col=covers[(j*3+c*5+k*2)%covers.length],height=.232+((j+c+k)%3)*.014;
   box('paper',front+.090,yy,z,.033,.213,height);box(col,front+.069,yy,z+.004,.009,.210,height-.006);
   box('text',front+.062,yy+.013,z+height*.68,.003,.133,.012);
   for(let l=0;l<2;l++)box('paper',front+.060,yy+.006,z+height*(.47-l*.080),.003,.082-l*.012,.008);
   box(covers[(j+c+k+4)%8],front+.059,yy-.017,z+.035,.003,.088,.044);
   box('shelf',front+.017,yy,z-.005,.038,.218,.023);
  }
 });
 // Directions: 0 west, 1 south, 2 east, 3 north. Backs always point away from the table.
 function seat(u,v,dir,h,kind){
  const fv=[[-1,0],[0,-1],[1,0],[0,1]][dir],right=[-fv[1],fv[0]],m=kind==='wood'?'black':'white',fab=kind==='wood'?'woodSeat':'fabric';
  const point=(xr,fr,z)=>[u+right[0]*xr+fv[0]*fr,v+right[1]*xr+fv[1]*fr,z];
  for(const dx of [-1,1])for(const dy of [-1,1]){
   const a=point(.204*dx,.187*dy,.012),b=point(.153*dx,.128*dy,h-.035);
   rod(m,a,b,kind==='wood'?.010:.012,8);
  }
  for(const dx of [-1,1]){rod(m,point(.151*dx,-.135,h-.019),point(.151*dx,-.183,h+.18),.011,8);}
  if(h>.6){
   for(const dx of [-1,1])rod(m,point(dx*.18,-.157,.295),point(dx*.18,.159,.295),.009,8);
   rod(m,point(-.18,.159,.295),point(.18,.159,.295),.011,8);
  }
  const k=kind==='wood'?0:1;
  // Rounded cushion / bent-ply seat; revolved ovals would misrepresent the squared seating plan.
  const shape=new T.Shape();const w=.420,hp=.389,rr=kind==='wood'?.056:.066,x=-w/2,z=-hp/2;
  shape.moveTo(x+rr,z);shape.lineTo(-x-rr,z);shape.quadraticCurveTo(-x,z,-x,z+rr);shape.lineTo(-x,-z-rr);shape.quadraticCurveTo(-x,-z,-x-rr,-z);
  shape.lineTo(x+rr,-z);shape.quadraticCurveTo(x,-z,x,-z-rr);shape.lineTo(x,z+rr);shape.quadraticCurveTo(x,z,x+rr,z);
  const g=new T.ExtrudeGeometry(shape,{depth:k?.067:.030,bevelEnabled:false,curveSegments:4});
  g.rotateX(-Math.PI/2);if(dir===0||dir===2)g.rotateY(Math.PI/2);
  part(fab,g,P([u,v,h-(k?.057:.025)]));
  back(fab,u,v,dir,.409,h+(kind==='wood'?.086:.105),kind==='wood'?.253:.195,.167,kind==='wood'?.021:.047,.039);
 }
 const mb=data.find(mint);
 if(mb)add('lib-onbit-mint-bar',()=>{
  const {x,y,w,d:dep}=mb;
  box('mint',x,y,.916,dep,w,.064);
  for(const end of [-1,1])box('mint',x,y+end*(w/2-.038),.012,dep,.076,.904);
  box('mintEdge',x,y,.860,.085,w-.15,.060);
  for(const s of [-1,1])for(const along of [-.55,.55])seat(x+s*(dep/2+.23),y+along,s>0?0:2,.685,'pad');
 });
 const wb=data.find(wood);
 if(wb)add('lib-west-reading-bar',()=>{
  const {x,y,w,d:len}=wb;box('wood',x,y,.907,w,len,.073);
  for(const s of [-1,1])box('wood',x,y+s*(len/2-.048),.010,w,.096,.897);
  // The return in the middle of the filmed length reads as a panel, not a thin tubular leg.
  box('wood',x,y,.010,w,.081,.897);
  box('edge',x+w/2-.065,y,.837,.072,len-.12,.080);
  for(const s of data.filter(stool))seat(s.x,s.y,2,.704,'wood');
 });
 const wbay=data.find(win);
 if(wbay)add('lib-onbit-south-window-bay',()=>{
  const {x,y,w,d:dep}=wbay; // southeast three-seat bay, beside the pictured mint pier
  box('white',x,y,.712,w,dep,.033);
  for(const off of [-w/2+.07,0,w/2-.07]){
   for(const dy of [-dep/2+.045,dep/2-.045])box('black',x+off,y+dy,.022,.026,.027,.69);
   box('black',x+off,y,.025,.027,dep-.064,.024);
  }
  box('white',x,y-dep/2+.020,.745,w,.036,.208);
  for(let i=0;i<3;i++)seat(x+(i-1)*w/3,y+dep/2+.23,1,.45,'pad');
  for(const off of [-.57,.56]){
    const u=x+off,v=y-dep*.19; cyl('chrome',u,v,.746,.088,.084,.017,22);
    cyl('chrome',u,v,.760,.009,.009,.232,10);
    cyl('ivory',u,v,.992,.143,.067,.173,26);
    box('white',u,y-dep/2+.044,.765,.118,.016,.081);
    for(const s of [-1,1]){const p=P([u+s*.025,y-dep/2+.056,.807]);const gg=new T.CircleGeometry(.016,12);gg.rotateY(Math.PI);part('black',gg,p);}
  }
  const panelWidth=1.207,coverY=.084;
  for(let i=0;i<2;i++){const u=x+(i-.5)*1.221;
    box('roller',u,coverY+.02,2.668,panelWidth+.024,.074,.050);
    box('shade',u,coverY+.024,1.526,panelWidth,.024,1.155);
    box('roller',u,coverY+.031,1.499,panelWidth+.008,.033,.031);
  }
 });
 return root;
}
