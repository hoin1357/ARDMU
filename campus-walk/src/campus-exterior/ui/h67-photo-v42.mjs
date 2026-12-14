// Exterior-only H7 photo pass; no model file, navmesh, neighbouring tree or door is replaced.
// Anchors: survey 44 corner benches/detail, H7 161443 at 03.23 and 04.32, turn facing the wall.
import {BufferGeometry,CanvasTexture,Float32BufferAttribute,Mesh,Group,MeshStandardMaterial,Color,Vector3,DoubleSide} from 'three';
const q='DMU_H7_photo_detail_v42', nrmX=.6997,nrmZ=.7145;
const palette=new Map(), V=(x,y,z)=>new Vector3(x,y,z);
function col(hex){if(!palette.has(hex))palette.set(hex,new Color(hex));return palette.get(hex)}
function builder(name){let p=[],c=[];return {tri(a,b,d,ac,bc=ac,dc=ac){for(let [v,k]of [[a,ac],[b,bc],[d,dc]]){let color=typeof k==='number'?col(k):k;p.push(v.x,v.y,v.z);c.push(color.r,color.g,color.b)}},finish(){if(!p.length)return null;let g=new BufferGeometry;g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('color',new Float32BufferAttribute(c,3));g.computeVertexNormals();g.computeBoundingSphere();let mat=new MeshStandardMaterial({color:0xffffff,roughness:.96,vertexColors:true,side:DoubleSide});let o=new Mesh(g,mat);o.name=name;return o}}}
function near(a,b,t=.024){return a.distanceTo(b)<t}
function coords(mesh,i){return new Vector3().fromBufferAttribute(mesh.geometry.attributes.position,mesh.geometry.index.getX(i)).applyMatrix4(mesh.matrixWorld)}
// Keep original quantized positions, material, transform, bbox and indices outside one certified range.
// A new index view on a shallow attribute wrapper avoids copying/requantizing the large source mesh.
function cut(mesh,f0,f1){let g=mesh.geometry,src=g.index.array,rest=src.slice();for(let i=f0*3;i<(f1+1)*3;i+=3)rest[i+1]=rest[i+2]=rest[i];let edit=new BufferGeometry;edit.setIndex(new g.index.constructor(rest,1));for(let key in g.attributes)edit.setAttribute(key,g.attributes[key]);edit.boundingBox=g.boundingBox;edit.boundingSphere=g.boundingSphere;mesh.geometry=edit}
function registerBark(ex,group){let o=ex.getObjectByName('exterior_36_36_48@1');if(!o?.geometry.index||o.geometry.index.count!==11388||Array.isArray(o.material)||o.geometry.groups.length||!near(coords(o,324*3),V(-141.342,21.450,-157.408)))return 0;
 let out=builder('h7_v42_bench_tree_bark'),v1=new Vector3,v2=new Vector3, mix=new Color, selected=0;
 function shade(v,canopy){let a=Math.atan2(v.z+157.105,v.x+141.342),y=v.y;
 // soft, vertically elongated weathered streaks; no repeating pasted-on photograph.
 let s=.5+.19*Math.sin(10*a+.92*Math.sin(y*1.7))+.14*Math.sin(19*a+y*.72)+.09*Math.cos(y*5.7+a*13);let moss=Math.max(0,.48*Math.sin(y*4.2+a*4)+.47*Math.cos(y*3.1-a*6)-.48);
 return mix.copy(col(canopy?0x554f45:0x554e43)).lerp(col(canopy?0x807766:0x9b9481),s).lerp(col(0xa3a590),moss*.52).clone()}
 for(let face=324;face<800;face++){let p=[0,1,2].map(t=>coords(o,face*3+t));if(p.some(v=>v.x < -148||v.x > -134||v.y<21.39||v.y>30.6||v.z< -164||v.z > -149))return 0;
 let N=(face<338?10:1),P=(i,j)=>p[0].clone().addScaledVector(v1.subVectors(p[1],p[0]),i/N).addScaledVector(v2.subVectors(p[2],p[0]),j/N);
 let tri=(a,b,c)=>out.tri(a,b,c,shade(a,N===1),shade(b,N===1),shade(c,N===1));for(let i=0;i<N;i++)for(let j=0;j<N-i;j++){tri(P(i,j),P(i+1,j),P(i,j+1));if(i+j+1<N)tri(P(i+1,j),P(i+1,j+1),P(i,j+1));}selected++}
 let m=out.finish();cut(o,324,799);group.add(m);return selected}
function registerPier(ex,group){let o=ex.getObjectByName('exterior_180_132_120@1');if(!o?.geometry.index||Array.isArray(o.material)||o.geometry.groups.length)return 0;let a=coords(o,0),b=coords(o,1),c=coords(o,2),d=coords(o,5);if(!near(a,V(-147.096,22.448,-150.180))||!near(c,V(-147.112,28.504,-150.676))||!near(coords(o,3),a)||!near(coords(o,4),c))return 0;
 let W=a.distanceTo(b),H=a.distanceTo(d),U=b.clone().sub(a).normalize(),Y=d.clone().sub(a).normalize(),m=builder('h7_v42_side_turn_brick_pier'),colors=[0x9c685b,0x915e51,0xa16d5c,0x945e50,0x956556];let v=(x,y)=>a.clone().addScaledVector(U,x).addScaledVector(Y,y),quad=(x1,x2,y1,y2,cl)=>{if(x2-x1<1e-5||y2-y1<1e-5)return;let i=v(x1,y1),j=v(x2,y1),k=v(x2,y2),l=v(x1,y2);m.tri(i,j,k,cl);m.tri(i,k,l,cl)};
 let num=0;for(let row=0,y=0;y<H;row++,y=row*.078){let h=Math.min(H,y+.078),mid=Math.max(y,h-.006);quad(0,W,mid,h,0xaaa294);let start=row%2?-.101:0;for(let j=0,s=start;s<W;j++,s=start+j*.208){let x=Math.max(0,s),right=Math.min(W,s+.208),joint=Math.min(W,Math.max(x,s+.202));quad(x,joint,y,mid,colors[(row*5+j*3+Math.floor(row/3))%colors.length]);quad(joint,right,y,mid,0xaaa294);num++}}
 cut(o,0,1);group.add(m.finish());return num}
const ts=[.27,.36,.47,.59,.73,.87,.96,1], widths=[.073,.235,.335,.382,.350,.312,.21,.075];
function ground(t,d){const h=[21.958,21.964,22.005,22.036,22.057,22.079,22.095,22.103];let j=1;while(j<h.length-1&&ts[j]<t)j++;let a=Math.max(0,Math.min(1,(t-ts[j-1])/(ts[j]-ts[j-1])));return h[j-1]*(1-a)+h[j]*a+.059*d+.011}
function base(t,d,dy=0){return V(-147.310-1.56*t+nrmX*d,ground(t,d)+dy,-151.038+1.528*t+nrmZ*d)}
function registerBed(ex,group){let wall=ex.getObjectByName('exterior_204_204_192@1');if(!wall?.geometry.index||!near(coords(wall,17403*3),V(-148.870,21.570,-149.510)))return 0;let out=builder('h7_v42_wall_foot_stones_and_flowers'),soil=[0x5e5643,0x605342,0x655845],R=0x39d5,rand=()=>((R=(Math.imul(1664525,R)+1013904223)>>>0)/4294967296);
 let meshTri=(a,b,c,co)=>out.tri(a,b,c,co);for(let i=1;i<ts.length;i++){let t=ts[i],pre=ts[i-1],a=base(pre,.022),b=base(t,.022),c=base(t,widths[i]),d=base(pre,widths[i-1]);meshTri(a,b,c,soil[i%3]);meshTri(a,c,d,soil[i%3])}
 // A few partly buried pale stones make a broken, low row; nothing solid crosses the walk line.
 let stones=[0xadaaa0,0xbcb7a9,0xadaca7,0x9d9a8f];for(let n=1;n<ts.length-1;n++){let t=ts[n],p=base(t,widths[n]-.038),r=.061+rand()*.034,h=.055+rand()*.032,ring=[],upper=[];let off=rand()*.8;for(let j=0;j<7;j++){let a=off+j*Math.PI*2/7,k=r*(.78+.29*rand()),dx=Math.cos(a)*k,dz=Math.sin(a)*k*.82;ring.push(p.clone().add(V(dx,-.007,dz)));upper.push(p.clone().add(V(dx*.64,h*(.55+rand()*.28),dz*.64)))}for(let j=0;j<7;j++){let k=(j+1)%7,cl=stones[n%4];meshTri(ring[j],ring[k],upper[k],cl);meshTri(ring[j],upper[k],upper[j],cl);meshTri(upper[j],upper[k],p.clone().add(V(.012,h,0)),cl)}}
 let leaves=[0x525f37,0x768344,0x667840,0x7b854a,0x4e633a];for(let n=0;n<7;n++){let t=.365+n*.084,p=base(t,.09+.08*rand(),.005);for(let j=0;j<9;j++){let theta=j*.705+n*1.6+rand()*.5,len=.075+.095*rand(),w=.010+.012*rand(),dy=.055+.115*rand(),along=V(Math.cos(theta)*len,0,Math.sin(theta)*len),side=V(-Math.sin(theta)*w,0,Math.cos(theta)*w),end=p.clone().add(along).add(V(0,dy,0)),mid=p.clone().addScaledVector(along,.50).add(V(0,dy*.84,0)),L=mid.clone().add(side),r=mid.clone().sub(side),peak=mid.clone().add(V(0,.011,0));let cl=leaves[(j+2*n)%5];meshTri(p,L,peak,cl);meshTri(p,peak,r,cl);meshTri(L,end,peak,cl);meshTri(peak,end,r,cl)}
 if(n===1||n===4||n===5){for(let k=0;k<5;k++){let x=(rand()-.5)*.073,z=(rand()-.5)*.073,top=p.clone().add(V(x,.106+rand()*.063,z)),w=.012+rand()*.005;meshTri(p,p.clone().add(V(.005,0,.002)),top,0x53613c);for(let f=0;f<5;f++){let ang=f*1.257+k,u=V(Math.cos(ang)*w,0,Math.sin(ang)*w),s=V(-Math.sin(ang)*w*.45,0,Math.cos(ang)*w*.45),tip=top.clone().add(u).add(V(0,.004,0)),mid=top.clone().addScaledVector(u,.60);meshTri(top,mid.clone().add(s),tip,n===4?0xc49b9b:0xd9d1bc);meshTri(top,tip,mid.clone().sub(s),n===4?0xc49b9b:0xd9d1bc)}}}}
 // V13, looking up through the rail: yellow flowers among clumps of
 // narrow, arched leaves. Heights follow the original sloping planting bed.
 for(const [x,y,z] of [
  [-141.1,21.84,-142.42],[-140.42,21.87,-143.14],[-140.45,21.94,-145.01],[-140.61,21.95,-146.31],
  [-140.88,21.97,-147.9],[-141.17,22,-149.53],[-141.92,22.04,-150.9],[-142.78,22.05,-151.75],
  [-145.41,21.95,-148],[-145.21,21.89,-147.05],[-145.58,21.83,-146.58],[-144.72,21.76,-145.52]
 ]){
  const root=V(x,y-.025,z);
  for(let i=0;i<25;i++){
   const a=i*2.4,h=.17+rand()*.27,w=.017+.014*rand();
   const along=V(Math.cos(a),0,Math.sin(a)),side=V(-along.z*w,0,along.x*w);
   const mid=root.clone().addScaledVector(along,h*.41);mid.y+=h;
   const tip=root.clone().addScaledVector(along,h*1.05);tip.y+=h*(.35+.7*rand());
   const l=mid.clone().add(side),r=mid.clone().sub(side),shade=leaves[i%5];
   out.tri(root,l,r,0x303822,shade,shade);out.tri(l,tip,r,shade,0x9e9e5b,shade);
  }
  for(let i=0;i<12;i++){
   const top=root.clone().add(V(rand()*.43-.2,.35+rand()*.27,rand()*.44-.22));
   out.tri(root,top,top.clone().add(V(.007,0,-.006)),0x647043);
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4+i*3,dx=.047*Math.cos(a),dz=.047*Math.sin(a);
    out.tri(top,top.clone().add(V(dx-dz*.34,.012,dz+dx*.34)),top.clone().add(V(dx+dz*.34,.025,dz-dx*.34)),0xb66c16,0xffdf61,0xffc84c);
   }
  }
 }
 // P44. The maple grows alongside the far end of the pergola.
 function limb(a,b,width,bark=0x514337,shade=0x4d4239,taper=.66){
  const axis=b.clone().sub(a).normalize();
  const side=axis.clone().cross(V(1,0,0)).normalize().multiplyScalar(width);
  const face=axis.clone().cross(side);
  let low=a.clone().add(side),high=b.clone().addScaledVector(side,taper);
  for(let j=1;j<=6;j++){
   const angle=j*Math.PI/3,offset=side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(face,Math.sin(angle));
   const l=a.clone().add(offset),h=b.clone().addScaledVector(offset,taper);
   out.tri(l,low,high,bark);out.tri(high,h,l,shade);
   low=l;high=h;
  }
 }
 const fork=V(-143.7,22.68,-176.47);
 limb(V(-143.87,21.18,-176.42),fork,.185);
 for(let i=0;i<9;i++){
  const a=i*2.4,d=i*.24;
  const tip=V(fork.x+Math.cos(a)*d,25.4-d*.42,fork.z+Math.sin(a)*d);
  const mid=fork.clone().lerp(tip,.48).add(V(-.12,.35,.05));
  limb(fork,mid,.074);limb(mid,tip,.044);
 }
 // V20 00:15–00:18 and V21 looking back along the railing. Two cut-off
 // trunks in the source end at eye height. Fork from those exact tips.
 // A tiny shared needle mask breaks the silhouettes without adding
 // individual needles to the geometry. The planes follow the branches.
 const needles=document.createElement('canvas');needles.width=needles.height=64;
 const ctx=needles.getContext('2d');
 ctx.fillStyle='#fff';
 for(let i=0;i<145;i++){
  const a=rand()*6.283,r=Math.sqrt(rand())*23;
  ctx.beginPath();ctx.ellipse(32+r*Math.cos(a),32+r*Math.sin(a),4+rand()*5,.8+rand()*1.2,a+rand()-.5,0,6.2832);ctx.fill();
 }
 const tufts=builder('H7 needle sprays'),uv=[];
 function sprays(center,r,n){
  for(let k=0;k<n;k++){
   const a=rand()*6.283,d=Math.sqrt(rand())*r;
   const p=center.clone().add(V(d*Math.cos(a),(.4-d*.5)*rand(),d*Math.sin(a)));
   const w=.18+rand()*.124,tint=leaves[k%5];
   const axis=V(Math.cos(a)*w,.076*Math.cos(a*4),Math.sin(a)*w);
   const up=V(-Math.sin(a)*.124,w*.68,Math.cos(a)*.124);
   const l=p.clone().sub(axis),h=p.clone().add(axis);
   const a0=l.clone().sub(up),a1=h.clone().sub(up),a2=h.add(up),a3=l.add(up);
   tufts.tri(a0,a1,a2,0x354325,0x465634,tint);tufts.tri(a0,a2,a3,0x354325,tint,0x778453);
   uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
  }
 }
 // The old trunks include flat duplicated strips. Replace only the two
 // verified ranges, keeping the tall tree immediately beside them.
 const trunks=ex.getObjectByName('exterior_36_36_48@1');
 if(trunks?.geometry.index?.count===11388&&near(coords(trunks,0),V(-143.374,22.066,-153.536))&&near(coords(trunks,295*3),V(-142.63,23.706,-155.064))){
  cut(trunks,0,159);cut(trunks,240,295);
 }
 for(const p of [V(-143.41,23.51,-153.62),V(-142.69,23.49,-155.11)]){
  const foot=p.clone().add(V(-.34,-1.984,.255));
  limb(foot,p,.16);
  limb(foot.clone().lerp(p,.524),foot.clone().lerp(p,.716),.146,0xac895a,0xb59a6e,.952);
  for(let i=0;i<3;i++)sprays(foot.clone().add(V(.28,.584,.5-i*.53)),.243,18);
  for(let i=0;i<6;i++){
   const a=i*2.4,r=1.02-i*.09;
   const tip=p.clone().add(V(r*Math.cos(a),.22+i*.211,r*Math.sin(a)));
   const mid=p.clone().lerp(tip,.63).add(V(.18,.13,-.12));
   limb(p,mid,.093);limb(mid,tip,.053);
   sprays(tip,.544,33);
  }
 }
 // The rounded shrub just outside the shelter and the darker hedge below.
 const root=V(-135.22,21.27,-178.16);
 for(let i=0;i<7;i++){
  const b=V(.56*Math.cos(i*.9),.36,.49*Math.sin(i*.9));
  sprays(root.clone().add(b),.54,35);
  b.y=1.77+rand()*.23;
  const tip=root.clone().add(b);
  limb(root,tip,.056);sprays(tip,.6,40);
 }
 // V20 00:39–00:47. Follow the trellis to the roof edge. The woody vines
 // grow from the rear planting strip and turn over the slatted beams.
 for(const [x,z] of [[-142.85,-183.95],[-139.33,-184.08],[-136.21,-184.1],[-133.4,-183.93]]){
  let p=V(x,21.56,z);
  for(let j=1;j<=6;j++){
   const q=V(x+.084*Math.sin(j*2+x),21.56+j*.433,z+.04*j);
   limb(p,q,.062);p=q;
  }
  for(let j=1;j<=6;j++){
   const q=V(x+.29*Math.sin(j+x),24.156+rand()*.106,z+.65*j);
   limb(p,q,.045);p=q;
  }
 }
 for(let j=0;j<28;j++){
  const x=-144.45+j*.272,z=-180.19-j*.0095;
  const p=V(x,24.18,z-.35),q=V(x+rand()*.43,24.12+rand()*.162,z+.092);
  limb(p,q,.028);limb(q,V(x+.09,23.65+rand()*.38,z+.166),.012);
  if(j%3===0)sprays(q,.23,6);
 }
 // P42–43. The striped sack is by the ramp, the red ones lean against
 // each other on the tree grate. Form the gathered neck and the creases
 // in the existing vertex-coloured mesh, without a new material or atlas.
 function sack(x,y,z,w,h,lean,angle,cloth,stripe){
  const rings=[[-.04,.83],[.026,1.06],[.09,1],[.18,1.02],[.29,.97],[.32,1.01],[.43,.975],[.51,.985],[.59,.943],[.62,.987],[.71,.964],[.82,1],[.91,.91],[.966,.68],[1,.2],[1.022,.115],[1.08,.248]];
  const count=20;
  let prev;
  for(const [f,r] of rings){
   const ring=[];
   for(let i=0;i<count;i++){
    const u=i%10;
    const a=(i+(u===0 ? .32 : u===1 ? -.32 : 0))*Math.PI/10+angle+.11*Math.sin(4*f);
    const fold=.043*Math.cos(6*a+f)+.059*Math.sin(3*a+f*5);
    const tuck=f>.81&&i%2===0?-.127:0;
    const corner=f<.08&&u===8 ? .351 : 0;
    const k=w*r*(1+corner+tuck+fold+(rand()-.5)*.059);
    const dy=f<.04?0:h*(.027*Math.sin(a*2+5*f)+.008*Math.sin(a*4+9*f));
    ring.push(V(x+lean*f+k*Math.cos(a),y+h*f+dy,z+k*.866*Math.sin(a)));
   }
   if(prev)for(let i=0;i<count;i++){
    const j=(i+1)%count;
    const base=stripe&&i%10===0?stripe:cloth;
    const color=col(base).clone().multiplyScalar((f<.1 ? .56 : .85)+rand()*.25);
    const high=color.clone().multiplyScalar(f===.32||f===.62||f===1 ? .67 : 1.08);
    out.tri(prev[i],ring[i],ring[j],color,high,high);
    out.tri(prev[i],ring[j],prev[j],color,high,color);
   }
   prev=ring;
  }
  const knot=V(x+lean,y+h,z);
  for(let i=0;i<count;i++)out.tri(prev[i],prev[(i+1)%count],knot,cloth,cloth,0x513e2d);
 }
 sack(-137.68,21.483,-158.68,.328,.792,-.067,.77,0xd4b949,0xbb743a);
 sack(-137.68,21.467,-164.42,.24,.739,.121,-.23,0xa25250);
 sack(-137.32,21.445,-163.69,.219,.614,.051,2.45,0xba5540,0xd79867);
 sack(-137.55,21.455,-164.9,.25,.582,-.086,2.62,0xac483d,0xd68059);
 sack(-137.2,21.449,-165.18,.225,.54,-.066,.41,0x9f493b);
 sack(-137.12,21.447,-164.79,.206,.614,-.034,1.9,0xb75242);

 // Keep the fork positions for the shared foliage pass. The ground litter
 // and remaining individual leaves use their own seeded sequence.
 const shoots=group.userData.courtShoots=[];
 const litter=[0x988055,0xb09150,0xd0b567,0xb8905c,0xd0c1a1];
 function leaf(p,r,tilt){
  const a=rand()*6.283,u=V(r*Math.cos(a),r*tilt,r*Math.sin(a)),v=V(-u.z*.47,.004,u.x*.47);
  const l=p.clone().sub(v),m=p.clone().add(v),tone=litter[Math.floor(rand()*5)];
  out.tri(p.clone().sub(u),l,m,tone);out.tri(p.clone().add(u),m,l,tone);
 }
 // P42–43 / V20 00:23–00:37. Three deciduous trees stand between
 // the dirt court and the benches. Each has a tall, tapering leader
 // and upward sprays. Replace both tiers of the old interlocking forks.
 const branches=ex.getObjectByName('exterior_72_60_48@1');
 if(trunks?.geometry.index?.count===11388&&branches?.geometry.index?.count===141036&&
    near(coords(trunks,2400),V(-137.35,21.314,-164.56))&&near(coords(branches,28896),V(-135.724,26.876,-162.524))){
  for(const [mesh,start,end] of [[trunks,2400,7692],[branches,28896,51072]]){
   const g=mesh.geometry,src=g.index.array,keep=new src.constructor(src.length-end+start);
   keep.set(src.subarray(0,start));keep.set(src.subarray(end),start);
   g.setIndex(new g.index.constructor(keep,1));
  }
  const bark=builder('h7_v42_court_tree_bark');
  // Shared rings at every bend keep the undersides of the forks closed.
  function stem(points,widths,sides){
   let prev;
   const dir=points.at(-1).clone().sub(points[0]).normalize();
   const u=dir.clone().cross(V(1,0,0)).normalize(),v=dir.clone().cross(u);
   for(let j=0;j<points.length;j++){
    const ring=[];
    for(let i=0;i<sides;i++){
     const a=i*Math.PI*2/sides,r=widths[j]*(1+.065*Math.sin(5*a+j*.3));
     ring.push(points[j].clone().addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a)));
    }
    if(prev)for(let i=0;i<sides;i++){
     const k=(i+1)%sides,tone=[0x51483e,0x665849,0x544d42,0x62574b][i%4];
     bark.tri(prev[i],prev[k],ring[k],tone);bark.tri(prev[i],ring[k],ring[i],tone);
    }
    prev=ring;
   }
  }
  for(const [x,z,height,w] of [[-137.35,-164.24,9.21,.21],[-136.086,-171.21,8.69,.188],[-135.526,-176.59,7.33,.153]]){
   const axis=t=>V(x+t*.13+.055*Math.sin(t*7),21.277+t*height,z+t*.13+.042*Math.sin(t*13));
   stem([0,.034,.195,.415,.65,.85,1].map(axis),[1.34,1,.81,.6,.4,.18,.025].map(s=>s*w),10);
   for(let i=0;i<20;i++){
    const a=i*2.4+z+.58*rand(),t=.256+i*.032+.04*rand(),base=axis(t);
    const spread=height*(.229+.116*rand())*(1-.78*t*t);
    const reach=height*(.19+.224*rand())*(1-t*t);
    const tip=base.clone().add(V(spread*Math.cos(a),reach,spread*Math.sin(a)));
    const mid=base.clone().lerp(tip,.49).add(V(.275*Math.sin(a),-.15-.22*rand(),.237*Math.cos(a)));
    const r=w*(.51-.43*t);
    stem([base,mid,tip],[r,r*.61,r*.17],6);
    for(let j=0;j<6;j++){
     const b=a+(j%2?1:-1)*(.33+rand()),p=mid.clone().lerp(tip,j/5);
     const d=.33+.61*rand(),end=p.clone().add(V(d*Math.cos(b),.62+rand()*.72,d*Math.sin(b)));
     shoots.push(end);
     const bend=p.clone().lerp(end,.42).add(V(.11*Math.sin(b),-.08,.08*Math.cos(b)));
     stem([p,bend,end],[r*.37,.011,.0035],3);
     for(let k=0;k<5;k++){
      const f=b+k*2.4,start=bend.clone().lerp(end,k/4),l=.19+.33*rand();
      const point=start.clone().add(V(Math.cos(f)*l,.25+.34*rand(),Math.sin(f)*l));
      const edge=start.clone().add(V(.012*Math.sin(f),0,-.012*Math.cos(f)));
      bark.tri(start,edge,point,0x5c5344);
      if(rand()<.27)leaf(point,.045,.36);
     }
    }
   }
  }
  group.add(bark.finish());
 }
 for(const s of [158.15,162.28,164.76,167.69,171.06]){
  const root=V(-136.57+(s-147.5)*.171,21.566,-s);
  for(let j=0;j<13;j++){
   const a=2.4*j,r=.25+rand()*.341;
   const tip=root.clone().add(V(Math.cos(a)*r,1.1+.39*rand(),Math.sin(a)*r));
   const fork=root.clone().lerp(tip,.7).add(V(.068,0,.04));
   limb(root,fork,.019);limb(fork,tip,.011);
   const side=tip.clone().add(V(-.22+rand()*.39,.046,.24-rand()*.44));
   limb(fork,side,.008);
   for(let k=0;k<4;k++)leaf(fork.clone().lerp(k%2?tip:side,rand()),.038,rand()-.22);
  }
 }
 // Match the small crossfall and the shallow step down at the tree.
 for(let i=0;i<218;i++){
  const z=-158.17-rand()*8.18,x=-135.82-rand()*3.39;
  const y=21.468-(x+136.85)*.016+.031*Math.min(1,Math.max(0,z+161.8));
  leaf(V(x,y,z),.023+.039*rand(),.17);
 }
 for(let i=0;i<15;i++)leaf(V(-135.59+.25*rand(),21.779,-168.67+1.37*rand()),.04,.18);
 // V20 00:51. Evergreen and deciduous crowns alternate in the bed
 // behind the two seats. Keep the broadest branches parallel to the wall.
 for(const [z,h,pine] of [[-169.61,3.83,0],[-171.12,5.92,1],[-173.48,3.15,0],
                           [-176.24,6.37,1],[-178.64,3.54,0],[-181.52,5.72,1]]){
  const x=-146.72+.0278*(z+173),root=V(x,21.54,z);
  limb(root,V(x,21.54+h*.94,z),pine?.13:.064,0x544437,0x4a3e34,.18);
  for(let i=0;i<(pine?16:8);i++){
   const a=i*2.4+z,t=i/(pine?16:8),r=pine?.94-.74*t:.76+.36*rand();
   const p=V(x,21.54+h*(pine?.31+.6*t:.39+.37*t),z);
   const q=p.clone().add(V(.68*r*Math.cos(a),pine?.49+.22*rand():.74,r*Math.sin(a)));
   limb(p,q,pine?.042:.024);
   if(pine)sprays(q,.55-.22*t,29);
   else for(const side of [-1,1]){
    const tip=q.clone().add(V(side*.23,.3+rand()*.46,side*.29));
    limb(q,tip,.013);
    shoots.push(tip);
   }
  }
 }
 // P46, 16:11:13 and P39. The taller pruned trees stand near the
 // landings, clear of both flights of steps.
 for(const [x,y,z,h] of [[-164.68,13.32,-127.12,1.38],[-164.31,14.49,-129.11,1.83],
                         [-164.04,15.77,-131.44,3.11],[-135.45,18.66,-135.86,2.82]]){
  const top=V(x+.13,y+h,z);
  limb(V(x,y,z),top,.091);
  for(let i=0;i<8;i++){
   const a=i*2.4,tip=top.clone().add(V(.38*Math.cos(a),-.142*(i%4),.42*Math.sin(a)));
   limb(V(x+.08,y+h*.53,z),tip,.031);
   sprays(tip,.48,25);
  }
 }
 const foliage=tufts.finish();
 foliage.geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
 foliage.material.alphaMap=new CanvasTexture(needles);
 foliage.material.alphaTest=.37;
 group.add(foliage);
 group.add(out.finish());return ts.length-1}
export function applyH67PhotoV42(model){if(!model)return{};const ex=model.getObjectByName('DMU_EXTERIOR');if(!ex)return{};let prev=ex.getObjectByName(q);if(prev)return prev.userData.photoV42;model.updateMatrixWorld(true);if(ex.matrixWorld.elements.some((n,i)=>Math.abs(n-(i%5===0?1:0))>1e-5))return{};let group=new Group;group.name=q;let report={barkSourceFaces:registerBark(ex,group),pierBricks:registerPier(ex,group),bedSegments:registerBed(ex,group)};group.userData.photoV42=report;if(group.children.length){ex.add(group);group.updateMatrixWorld(true)}return report}
