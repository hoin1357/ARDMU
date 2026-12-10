// Hall 1 local photo review: removable 1F Welcome Gallery and 4F sash fittings.
// (u,v,h) are existing floor-plan metres, not a survey/registered camera fit.
// No image textures or raw reference data. Add to the existing plan group.
export function isPhotoPassACurtain(drawing, it) {
  return drawing?.id==='1h-1f' && it?.kind==='display_wall' &&
    it.name?.includes('스트링') && Math.abs(it.x-25.8)<.001 && Math.abs(it.y-8.5)<.001;
}
export const hall1PhotoAItems=[
 ['hq-front-gallery-portal','1h-1f','웰컴갤러리 · 복도측 전시 프레임과 낮은 전시대',[20.53,8.81,1.36],[19.90,12.45,-84],'앞돌출 상부, 왼쪽 각기둥과 낮은 턱. 1965 후면벽과 다름. 단면·위치·타공 수는 추정.'],
 ['hq-gallery-strand-corner','1h-1f','웰컴갤러리 · 두 면이 만나는 그라데이션 설치미술',[25.80,8.50,1.45],[23.00,10.65,-36],'평평한 띠ㆍ모서리 레일ㆍ상하 색 변화ㆍ위아래 타원과 앞 차단줄. 가려진 뒷면은 생략, 수량·치수 추정.'],
 ['hq-high-sash-pulls','1h-4f','중앙계단 참 위 창 · 흰색 여닫이 손잡이',[33.79,1.42,4.67],[34.18,5.87,-94],'창틀 자체는 보존. 보이는 두 가로줄 일부의 작은 손잡이만 표시. 여닫이 방향과 기구 내부 미확인.'],
];
export function addPhotoPassACollision(drawing,b){
 if(drawing?.id!=='1h-1f')return;
 // Low plinth and upright only. The east open aisle is not closed. Ropes, thin
 // hanging ribbons, lights and tags are presentation-only (no invisible slab).
 b.centerBlock(20.54,8.90,3.18,.58,.44,0);
 b.centerBlock(22.05,8.81,.46,.76,2.42,0);
}
export function buildPhotoPass(T,floorId,drawing={}){
 const g=new T.Group();g.name='photo-pass-a/'+floorId;
 g.userData={estimate:true,campus_plan_floor:floorId};
 if(floorId!=='1h-1f'&&floorId!=='1h-4f')return g;
 const pal={
   front:[0x536474,.83,.02],side:[0x64737e,.81,.015],cap:[0xe1e0d2,.65,.03],
   nib:[0x46545f,.80,.05],ink:[0x29313a,.81,.02],fixture:[0x62625d,.55,.13],
   bulb:[0xffecc7,.56,.01],rail:[0x74777a,.55,.29],wire:[0x666769,.57,.28],
   cordon:[0x343638,.69,.17],cord:[0x303033,.90,.02],card:[0xadb2a6,.82,.02],
   frame:[0x817765,.68,.19],oval:[0xf4ce3b,.48,.12],sash:[0xd8dcd9,.59,.10],
 };
 const mats=new Map(),V=([x,y,z])=>new T.Vector3(x,z,-y),up=new T.Vector3(0,1,0);
 const Q=new T.Quaternion(),O=new T.Vector3(0,0,0),S=new T.Vector3(1,1,1);
 function mat(m){
  if(!mats.has(m)){
   let o;
   if(m==='fibres')o=new T.MeshStandardMaterial({color:0xffffff,roughness:.91,vertexColors:true,side:T.DoubleSide});
   else if(m==='illumination')o=new T.MeshBasicMaterial({color:0xeed354,transparent:true,opacity:.50,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
   else {const [color,roughness,metalness]=pal[m];o=new T.MeshStandardMaterial({color,roughness,metalness});if(m==='bulb'||m==='oval'){o.emissive.set(m==='bulb'?0xffdb99:0xcf9b24);o.emissiveIntensity=m==='bulb'?.55:.25;}}
   o.name='photo-h1-a/'+m;mats.set(m,o);
  }return mats.get(m);
 }
 let batches,id;
 function take(k,geo,pos=O,q=Q,scale=S){
  const tr=new T.Matrix4().compose(pos,q,scale),nr=new T.Matrix3().getNormalMatrix(tr),a=geo.attributes.position,n=geo.attributes.normal,c=geo.attributes.color;
  const s=batches.get(k)||{p:[],n:[],c:[],i:[]};batches.set(k,s);const off=s.p.length/3,pp=new T.Vector3();
  for(let i=0;i<a.count;i++){
   pp.fromBufferAttribute(a,i).applyMatrix4(tr);s.p.push(pp.x,pp.y,pp.z);pp.fromBufferAttribute(n,i).applyMatrix3(nr).normalize();s.n.push(pp.x,pp.y,pp.z);
   if(c)s.c.push(c.getX(i),c.getY(i),c.getZ(i));
  }
  const ii=geo.index;for(let i=0;i<(ii?ii.count:a.count);i++)s.i.push(off+(ii?ii.getX(i):i));geo.dispose();
 }
 const box=(k,x,y,base,w,d,h,q=Q)=>take(k,new T.BoxGeometry(w,h,d),V([x,y,base+h/2]),q);
 function bar(k,a,b,r,sides=8){const aa=V(a),bb=V(b),dir=bb.clone().sub(aa);take(k,new T.CylinderGeometry(r,r,dir.length(),sides),aa.addScaledVector(dir,.5),new T.Quaternion().setFromUnitVectors(up,dir.clone().normalize()));}
 function ellipse(k,x,y,z,w,d,h){take(k,new T.CylinderGeometry(1,1,h,48),V([x,y,z+h/2]),Q,new T.Vector3(w/2,1,d/2));}
 function item(k,fn){
  id=k;batches=new Map();fn();const it=new T.Group();it.name='estimate/'+id;
  const record=hall1PhotoAItems.find(r=>r[0]===id);
  it.userData={estimate:true,reviewId:id,label:record[2],floor:floorId};
  for(const [key,s] of batches){const ge=new T.BufferGeometry();
   for(const [name,arr] of [['position',s.p],['normal',s.n],['color',s.c]])if(arr.length)ge.setAttribute(name,new T.Float32BufferAttribute(arr,3));
   ge.setIndex(s.i);ge.computeBoundingBox();ge.computeBoundingSphere();const mesh=new T.Mesh(ge,mat(key));mesh.name=id+'/'+key;
   mesh.userData={estimate:true,reviewId:id,campus_plan_floor:floorId};mesh.receiveShadow=key!=='illumination';if(key==='illumination')mesh.renderOrder=1;it.add(mesh);
  }g.add(it);
 }
 // Custom small geometric letter strokes: this is a sign label, not a reproduced
 // photo/graphic. Readable heading, secondary line represented by the native
 // campus label where supplied; no attempt to invent the unreadable fine print.
 function letters(text,xLeft,y,z,size){
  const lmap={
   '미':[[[.04,.85],[.54,.85],[.54,.20],[.04,.20],[.04,.85]],[[.85,.98],[.85,.02]]],
   '래':[[[.02,.84],[.44,.84],[.44,.58],[.04,.58],[.04,.24],[.46,.24]],[[.61,.96],[.61,.04]],[[.89,.98],[.89,.02]],[[.61,.65],[.89,.65]]],
   '를':[[[.14,.94],[.82,.94],[.82,.82],[.16,.82],[.16,.68],[.84,.68]],[[.04,.53],[.94,.53]],[[.14,.39],[.82,.39],[.82,.26],[.16,.26],[.16,.10],[.85,.10]]],
   '그':[[[.12,.85],[.81,.85],[.81,.40]],[[.03,.20],[.95,.20]]],
   '리':[[[.04,.85],[.54,.85],[.54,.59],[.05,.59],[.05,.24],[.56,.24]],[[.85,.98],[.85,.02]]],
   '다':[[[.55,.83],[.06,.83],[.06,.25],[.55,.25]],[[.73,.98],[.73,.02]],[[.73,.61],[.97,.61]]],
   '동':[[[.78,.92],[.19,.92],[.19,.64],[.78,.64]],[[.48,.60],[.48,.48]],[[.05,.47],[.94,.47]],'o'],
   '양':['o1',[[.67,.96],[.67,.55]],[[.67,.89],[.93,.89]],[[.67,.69],[.92,.69]],'o'],
   '대':[[[.43,.85],[.06,.85],[.06,.25],[.43,.25]],[[.61,.97],[.61,.05]],[[.89,.97],[.89,.03]],[[.61,.63],[.89,.63]]],
   '학':[[[.12,.96],[.48,.96]],[[.03,.82],[.56,.82]],'o2',[[.72,.96],[.72,.43]],[[.72,.73],[.98,.73]],[[.18,.33],[.77,.33],[.77,.04]]],
   '교':[[[.11,.85],[.81,.85],[.81,.35]],[[.34,.57],[.34,.19]],[[.54,.57],[.54,.19]],[[.04,.18],[.95,.18]]],
  };
  let off=0;for(const ch of text){
   if(ch===' '){off+=.45;continue;}
   const strokes=lmap[ch]||[];
   for(let s of strokes){if(typeof s==='string'){const o=s==='o'?[.50,.22,.26,.14]:s==='o1'?[.30,.74,.20,.17]:[.30,.59,.17,.105];s=Array.from({length:13},(_,i)=>[o[0]+o[2]*Math.cos(2*Math.PI*i/12),o[1]+o[3]*Math.sin(2*Math.PI*i/12)]);}
    for(let i=1;i<s.length;i++)bar('ink',[xLeft-size*(off+s[i-1][0]),y,z+size*s[i-1][1]],[xLeft-size*(off+s[i][0]),y,z+size*s[i][1]],size*.052,5);}
   off+=1.12;
  }
 }
 if(floorId==='1h-1f'){
  item('hq-front-gallery-portal',()=>{
   // Seen from the north: the blue case is on camera-right, the upright is
   // camera-left. This front plinth does not continue beneath the rear timeline.
   box('side',22.05,8.81,0,.46,.76,2.51);
   box('side',20.54,8.90,.024,3.18,.58,.397);
   box('cap',20.54,8.90,.421,3.18,.58,.025);
   box('nib',20.54,9.194,.022,3.17,.012,.026);
   box('side',20.21,8.77,2.35,3.74,.69,.90);
   box('front',20.21,9.118,2.354,3.735,.018,.89);
   letters('미래를 그리다',19.48,9.137,2.64,.139);
   letters('동양미래대학교',19.27,9.138,2.568,.045);
   box('ink',18.968,9.137,2.552,.82,.010,.010);
   for(const x of [18.72,19.80,20.86,21.76]){ellipse('fixture',x,8.92,2.330,.074,.074,.020);ellipse('bulb',x,8.92,2.327,.049,.049,.006);}
  });
  item('hq-gallery-strand-corner',()=>{
   const x0=24.84,x1=26.74,y0=8.00,y1=8.92,top=2.385;
   // Two thin perpendicular rails instead of the old solid full-footprint lid.
   box('rail',(x0+x1)/2,y1,top,x1-x0+.04,.042,.043);
   box('rail',x0,(y0+y1)/2,top,.042,y1-y0+.04,.043);
   for(const [u,v] of [[x0,y0],[x0,y1],[x1,y1],[(x0+x1)/2,y1]])bar('wire',[u,v,top+.043],[u,v,3.47],.006,7);
   ellipse('oval',25.69,8.49,2.62,1.50,.68,.028);
   for(const [u,v] of [[25.26,8.49],[26.09,8.49]])bar('wire',[u,v,2.649],[u,v,3.47],.0045,7);
   // Tinted, lightly pleated two-sided ribbons. Each stops above the floor;
   // slight alternating hem lengths are a visual estimate, not a tape measure.
   const shades=[0xe7d369,0xeae0a7,0xdfc3a9,0xd6a7ad].map(c=>new T.Color(c));
   function strip(a,b,i,n,end){
    const xx=b[0]-a[0],yy=b[1]-a[1],len=Math.hypot(xx,yy),dir=[xx/len,yy/len],normal=[-dir[1],dir[0]];
    const k=(i+.5)/n,cx=a[0]+k*xx,cy=a[1]+k*yy,w=len/n*.88;
    const hbot=.19+.043*Math.sin(i*.72+end*1.6)+.024*Math.sin(i*1.97);
    const p=[],c=[],ii=[];
    for(let r=0;r<4;r++){const t=[0,.39,.67,1][r],h=top-.005+(hbot-top+.005)*t;
     const swing=.0055*t*Math.sin(i*.8+end);
     for(let j=0;j<3;j++){const delta=(j-1)*w/2,fold=(j===1?.006:0)+swing;
      p.push(cx+delta*dir[0]+fold*normal[0],h,-(cy+delta*dir[1]+fold*normal[1]));
      const tint=shades[r].clone().multiplyScalar(.967+.033*Math.sin(i*1.31+j*.7));c.push(tint.r,tint.g,tint.b);
     }
    }
    for(let r=0;r<3;r++)for(let j=0;j<2;j++){const v=r*3+j;ii.push(v,v+3,v+1,v+1,v+3,v+4);}
    const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(p,3));ge.setAttribute('color',new T.Float32BufferAttribute(c,3));ge.setIndex(ii);ge.computeVertexNormals();take('fibres',ge);
   }
   for(let i=0;i<44;i++)strip([x0,y1],[x1,y1],i,44,0);
   for(let i=0;i<22;i++)strip([x0,y1],[x0,y0],i,22,1);
   const posts=[[24.52,7.76],[24.43,8.66],[24.63,9.36],[26.72,9.34]];
   for(const [u,v] of posts){ellipse('cordon',u,v,.012,.180,.180,.034);bar('cordon',[u,v,.040],[u,v,.75],.014);ellipse('cordon',u,v,.733,.044,.044,.034);}
   for(let i=1;i<posts.length;i++){const [a,b]=[posts[i-1],posts[i]];const lp=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.72-.17*4*t*(1-t)];for(let j=0;j<12;j++)bar('cord',lp(j/12),lp((j+1)/12),.007,6);}
   const sx=24.68,sy=9.16;
   box('frame',sx,sy,.018,.16,.157,.025);box('frame',sx,sy,.043,.080,.072,.740);
   const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-.32);
   box('frame',sx,sy,.767,.235,.035,.289,q);box('card',sx,sy+.021,.788,.212,.012,.249,q);
   // Light patch only, not a floating disc or navigation obstacle.
   const pool=new T.CircleGeometry(1,48);pool.rotateX(-Math.PI/2);
   take('illumination',pool,V([25.63,8.50,.010]),Q,new T.Vector3(.71,1,.265));
  });
 }
 if(floorId==='1h-4f'){
  const atrium=drawing?.zones?.find(a=>a.name.startsWith('남동측 오픈 계단')),stair=drawing?.stairs?.find(a=>a.label==='상부 UP');
  if(atrium&&stair)item('hq-high-sash-pulls',()=>{
   const x0=atrium.x+.05,cell=(atrium.w-.10)/5,row=cell/2,y=stair.y-.13+.092;
   // These four match the little white handles in the clearly visible central
   // two upper/middle panes of the review view. No hidden flanks extrapolated.
   for(const i of [1,2])for(const j of [1,2]){
    const u=x0+(i+.56)*cell,h=4.02+j*row+.022;
    box('sash',u,y,h,.037,.027,.056);
    bar('sash',[u,y+.015,h+.035],[u+.049,y+.045,h+.080],.011,8);
   }
  });
 }
 return g;
}
