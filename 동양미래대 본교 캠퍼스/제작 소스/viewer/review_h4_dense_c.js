// Existing H4 1F objects only; V05 06.267–07.500 + 22.267–24.000.
// No source images, new room, changed stair or additional fire extinguisher.
const F='4h-1f',A='h4-dense-c-north-checker-flight',B='h4-dense-c-52-silver-extinguisher';
export const hall4DenseCReviewItems=[
 [A,F,'북측 1층 좁은 계단 · 회색 무늬강판 디딤/챌판',[14.08,63.04,.62],[12.02,63.08,2],'V05 7.000초 확대: 짧은 대각 융기가 디딤과 수직 앞면에 반복된다. 첫 단 황색 띠, 계단 수·높이·난간·동선은 그대로.'],
 [B,F,'북측 서벽 · 은색 소화기와 굽은 호스',[9.56,52.50,.275],[10.67,52.91,199],'V05 23.500초: 붉은 몸통이 아닌 은색 몸통, 검은 옆 호스, 낮은 금속 받침. 원래 소화기 한 개의 표시만 교체.']
];
export const hall4DenseCReplacesExt=(d,q)=>d?.id===F&&q.kind==='appliance'&&q.name==='소화기 (북측 서벽)'&&Math.abs(q.x-9.55)<.015&&Math.abs(q.y-52.5)<.015;
const p=(u,v,h)=>[u,h,-v],tag=id=>({reviewId:id,estimate:true,campus_plan_floor:F});
function batch(T,g){
 const pools=new Map(),vec=q=>new T.Vector3(...q);
 function tri(k,a,b,c){let e=pools.get(k);if(!e){e={v:[],n:[],i:[]};pools.set(k,e);}const i=e.v.length/3,nn=vec(b).sub(vec(a)).cross(vec(c).sub(vec(a))).normalize().toArray();e.v.push(...a,...b,...c);e.n.push(...nn,...nn,...nn);e.i.push(i,i+1,i+2);}
 function from(k,geo,pos,quat){
  if(quat)geo.applyQuaternion(quat);geo.translate(...pos);const po=geo.attributes.position,no=geo.attributes.normal,idx=geo.index.array;
  let e=pools.get(k);if(!e){e={v:[],n:[],i:[]};pools.set(k,e);}const old=e.v.length/3;e.v.push(...po.array);e.n.push(...no.array);for(const s of idx)e.i.push(old+s);geo.dispose();
 }
 const quad=(k,a,b,c,d)=>{tri(k,a,b,c);tri(k,a,c,d);};
 const box=(k,u,v,z,w,d,h)=>from(k,new T.BoxGeometry(w,h,d),p(u,v,z+h/2));
 const cyl=(k,u,v,z,rb,rt,h,n=28)=>from(k,new T.CylinderGeometry(rt,rb,h,n),p(u,v,z+h*.5));
 const rod=(k,a,b,r1,r2=r1,steps=10)=>{const x=vec(p(...a)),y=vec(p(...b)),dir=y.clone().sub(x),len=dir.length();from(k,new T.CylinderGeometry(r2,r1,len,steps),x.add(y).multiplyScalar(.5).toArray(),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));};
 const color={
  plate:[0x999b99,.34,.61],emboss:[0xa0a29e,.36,.55],silver:[0xb9babe,.52,.26],
  skirt:[0x8e9090,.58,.34],edge:[0xc3c5c4,.48,.30],black:[0x292b2e,.12,.56],
  print:[0x31373b,.09,.53],paper:[0xdcddd5,.04,.65],muted:[0xa7aaa8,.06,.62]
 };
 function finish(){for(const [k,e] of pools){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(e.v,3));geo.setAttribute('normal',new T.Float32BufferAttribute(e.n,3));geo.setIndex(e.i);geo.computeBoundingBox();geo.computeBoundingSphere();const [c,m,r]=color[k],mat=new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,side:T.DoubleSide});mat.name='h4DenseC-'+k;const o=new T.Mesh(geo,mat);o.name=g.name+'/'+k;o.userData=tag(g.name);o.receiveShadow=true;g.add(o);}}
 return {tri,quad,box,cyl,rod,finish};
}
// A low, tapered lozenge has a spine and sloped sides, rather than a printed dark hatch.
// The camera can read it at close range; in the distance the whole run stays matte gray.
function diamond(b,k,u,v,z,riser){
 const L=.0117,w=.00200,dx=.73,dy=.683,proj=(i,j,relief)=>{
   const along=dx*i-dy*j,across=dy*i+dx*j;
   return riser?p(u-relief,v-along,z+across):p(u+across,v-along,z+relief);
 };
 const a=proj(-L,0,0),d=proj(0,w,0),c=proj(L,0,0),f=proj(0,-w,0),t=proj(-L*.31,0,.00125),s=proj(L*.31,0,.00125);
 const outward=(a,c,d)=>{const A=c.map((n,i)=>n-a[i]),B=d.map((n,i)=>n-a[i]),normal=riser?-(A[1]*B[2]-A[2]*B[1]):A[2]*B[0]-A[0]*B[2];if(normal<0)b.tri(k,a,d,c);else b.tri(k,a,c,d);};
 outward(a,d,t);outward(d,c,s);outward(d,s,t);outward(c,f,s);outward(f,a,t);outward(f,t,s);
}
function plateFlight(b,treads){
 let prev=0;
 treads.forEach(([x0,v0,x1,v1,h],i)=>{
  const inset=.006,front=x0-.0008,lo=v0+inset,hi=v1-inset,top=h+.0008;
  b.quad('plate',p(x0,lo,top),p(x1-.0005,lo,top),p(x1-.0005,hi,top),p(x0,hi,top));
  b.quad('plate',p(front,hi,prev+.001),p(front,lo,prev+.001),p(front,lo,h+.0004),p(front,hi,h+.0004));
  for(let rn=0,x=x0+.019;x<x1-.013;rn++,x+=.040){
   // The original yellow strip/pale wrap belongs to another review; leave its whole band clear.
   if(i===0&&x>x0+.018&&x<x0+.078)continue;
   for(let v=lo+.018+(rn%2)*.025;v<hi-.014;v+=.050)diamond(b,'emboss',x,v,top+.0001,false);
  }
  for(let rn=0,z=prev+.015;z<h-.011;rn++,z+=.039){
    for(let v=lo+.018+(rn%2)*.025;v<hi-.014;v+=.050)diamond(b,'emboss',front-.0001,v,z,true);
  }
  prev=h;
 });
}
function extinguisher(b,q){
 const U=q.x,V=q.y,xy=(x,y,z)=>[U+x,V+y,z],C=(k,x,y,z,ra,rb,h,n)=>b.cyl(k,U+x,V+y,z,ra,rb,h,n),R=(k,a,c,r1,r2,n)=>b.rod(k,xy(...a),xy(...c),r1,r2,n);
 const face=(k,...P)=>b.quad(k,...P.map(a=>p(...xy(...a))));
 // A low silver saddle sitting on the registered footprint. Two bent metal returns are visible.
 b.box('skirt',U+.003,V,.002,.218,.191,.009);
 C('skirt',0,0,.010,.086,.089,.024);
 C('edge',0,0,.034,.089,.082,.010);
 for(const s of [-1,1]){
  face('skirt',[.089,s*.085,.008],[.112,s*.082,.009],[.097,s*.050,.042],[.066,s*.057,.042]);
  R('edge',[.101,s*.083,.011],[.081,s*.054,.041],.0035,.0035,8);
 }
 C('silver',0,0,.043,.070,.080,.024);
 C('silver',0,0,.067,.080,.080,.303,40);
 C('silver',0,0,.370,.080,.077,.030);
 C('silver',0,0,.400,.077,.060,.030);
 C('silver',0,0,.430,.060,.033,.019);
 C('skirt',0,0,.449,.030,.023,.016);
 C('black',0,0,.465,.021,.017,.023,16);
 // Lever silhouette only; no working valve, fluid, or operating instructions.
 R('black',[-.003,-.015,.487],[-.016,.058,.508],.007,.006,10);
 R('skirt',[.001,-.008,.475],[-.008,.061,.485],.006,.005,10);
 const curve=[[.006,-.010,.480],[.013,-.043,.479],[.016,-.076,.464],[.021,-.095,.434],[.021,-.102,.395],[.020,-.104,.347],[.018,-.100,.301],[.016,-.095,.257],[.014,-.085,.208],[.012,-.079,.176]];
 for(let i=1;i<curve.length;i++)R('black',curve[i-1],curve[i],i===curve.length-1?.008:.0065,.0065,12);
 R('black',curve.at(-1),[.013,-.077,.152],.0090,.007,12);
 // Fold the plain white and dark labels around the cylinder, not a floating rectangular card.
 const arc=(k,ang0,ang1,z0,z1,rad)=>{for(let j=0;j<10;j++){const f=(t,z)=>p(...xy(Math.cos(t)*rad,Math.sin(t)*rad,z));const a=ang0+(ang1-ang0)*j/10,c=ang0+(ang1-ang0)*(j+1)/10;b.quad(k,f(a,z0),f(c,z0),f(c,z1),f(a,z1));}};
 arc('paper',-.50,.53,.078,.326,.0811);arc('print',-.48,.5,.275,.321,.0816);
 arc('muted',-.36,.32,.239,.244,.0819);arc('muted',-.36,.18,.219,.223,.0819);
}
export function buildHall4DenseC(T,l){
 const d=l?.drawing;if(d?.id!==F)return null;
 const root=new T.Group();root.name='photo-reviewed/hall4-dense-c-ground-only';root.userData={campus_plan_floor:F,estimate:true};
 const part=(id,fn)=>{const g=new T.Group();g.name=id;g.userData=tag(id);const b=batch(T,g);fn(b);b.finish();root.add(g);};
 const s=d.stairs.find(s=>s.dir==='E'&&Math.abs(s.x-12.8)<.015&&Math.abs(s.y-62.1)<.015);
 if(s){
   const t=l.plan.treads.filter(([x0,y0,x1,y1,h])=>Math.abs(y0-s.y)<.012&&Math.abs(y1-s.y-s.h)<.012&&x0>=s.x+.22&&x1-x0>.16&&x1-x0<.43&&h>.10).sort((a,b)=>a[0]-b[0]);
   if(t.length>=5 && t.every((r,i)=>!i||r[4]>t[i-1][4]+.1))part(A,b=>plateFlight(b,t));
 }
 const q=d.furniture.find(q=>hall4DenseCReplacesExt(d,q));if(q)part(B,b=>extinguisher(b,q));
 return root;
}
