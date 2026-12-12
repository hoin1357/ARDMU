// Exterior-only H7 photo pass; no model file, navmesh, neighbouring tree or door is replaced.
// Anchors: survey 44 corner benches/detail, H7 161443 at 03.23 and 04.32, turn facing the wall.
import {BufferGeometry,Float32BufferAttribute,Mesh,Group,MeshStandardMaterial,Color,Vector3,DoubleSide} from 'three';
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
 function limb(a,b,width){
  const axis=b.clone().sub(a).normalize();
  const side=axis.clone().cross(V(1,0,0)).normalize().multiplyScalar(width);
  const face=axis.clone().cross(side);
  let low=a.clone().add(side),high=b.clone().addScaledVector(side,.66);
  for(let j=1;j<=6;j++){
   const angle=j*Math.PI/3,offset=side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(face,Math.sin(angle));
   const l=a.clone().add(offset),h=b.clone().addScaledVector(offset,.66);
   out.tri(l,low,high,0x514337);out.tri(high,h,l,0x4d4239);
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
 group.add(out.finish());return ts.length-1}
export function applyH67PhotoV42(model){if(!model)return{};const ex=model.getObjectByName('DMU_EXTERIOR');if(!ex)return{};let prev=ex.getObjectByName(q);if(prev)return prev.userData.photoV42;model.updateMatrixWorld(true);if(ex.matrixWorld.elements.some((n,i)=>Math.abs(n-(i%5===0?1:0))>1e-5))return{};let group=new Group;group.name=q;let report={barkSourceFaces:registerBark(ex,group),pierBricks:registerPier(ex,group),bedSegments:registerBed(ex,group)};group.userData.photoV42=report;if(group.children.length){ex.add(group);group.updateMatrixWorld(true)}return report}
