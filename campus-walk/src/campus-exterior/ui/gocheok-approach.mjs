import {BoxGeometry,CylinderGeometry,Vector3} from 'three';
import {details} from './detail-kit-v58.mjs';

// Walk on the new road triangles instead of the old, lower junction.
// Median boarding surfaces take priority over the asphalt underneath.
export function walkableQuad(surface,a,b,c,d,rail){
 function triangle(a,b,c){
  const u=b.clone().sub(a),v=c.clone().sub(a),det=u.x*v.z-u.z*v.x;
  return (x,z)=>{
   const r=((x-a.x)*v.z-(z-a.z)*v.x)/det,t=((z-a.z)*u.x-(x-a.x)*u.z)/det;
   if(r>=-1e-6&&t>=-1e-6&&r+t<=1.000001)return a.y+u.y*r+v.y*t;
  };
 }
 const one=triangle(a,b,c),two=triangle(a,c,d);
 surface(Math.min(a.x,b.x,c.x,d.x),Math.max(a.x,b.x,c.x,d.x),
  Math.min(a.z,b.z,c.z,d.z),Math.max(a.z,b.z,c.z,d.z),-1.8,2.35,(x,z)=>{
   const y=one(x,z)??two(x,z);
   if(y===undefined||!rail)return y;
   const [p,q]=rail;
   const cross=(x-p.x)*(q.z-p.z)-(z-p.z)*(q.x-p.x);
   return Math.abs(cross)<.41*Math.hypot(q.z-p.z,q.x-p.x)?null:y;
  });
}
function streetWalk({group,surface},rows,axes){
 const road=group.getObjectByName('Gyeongin-ro').geometry;
 const p=road.attributes.position,n=p.count/rows.length;
 const vertex=(i,j)=>new Vector3().fromBufferAttribute(p,i*n+j);
 for(let i=31;i<rows.length-1;i++){
  const divider=(i<46||i>=61)&&[vertex(i,3),vertex(i+1,3)];
  for(let j=0;j<n-1;j++)walkableQuad(surface,vertex(i,j),vertex(i+1,j),vertex(i+1,j+1),vertex(i,j+1),
   (j===2||j===3)&&divider);
  const a=axes[i],b=axes[i+1],fence=(i<49||i>54)&&i<=93;
  walkableQuad(surface,a(0,.024),b(0,.024),b(1,.143),a(1,.143),fence&&[a(.37),b(.37)]);
  walkableQuad(surface,a(1,.143),b(1,.143),b(4.94,.12),a(4.94,.12));
 }
}

// R36, looking back across Gyeongin-ro. Follow the actual outside
// vertices of the road through the curve and leave the crossing clear.
export function fitDomeApproach(model,rows,tools){
 const {box,part,sign,finish,group}=details(model);
 group.name='고척돔 방면 · 보도와 가로등';
 const steel=0x5b6262,cap=0xacaeaa,pole=0x484a49,black=0x222827;
 const kerb=i=>rows[i].kerb;
 const axes=rows.map(({kerb:k},i)=>{
  const t=kerb(Math.min(i+1,rows.length-1)).clone().sub(kerb(Math.max(0,i-1)));
  t.y=0;t.normalize();
  return (d,h=0)=>new Vector3(k.x-t.z*d,k.y+h,k.z+t.x*d);
 });
 const up=new Vector3(0,1,0);
 streetWalk(tools,rows,axes);
 const block=(p,r)=>tools.block(p.x-r,p.x+r,p.z-r,p.z+r,p.y-.2,p.y+2.4);
 function rod(a,b,r,col=steel,base=r){
  const d=b.clone().sub(a),m=a.clone().lerp(b,.5);
  const piece=part(new CylinderGeometry(r,base,d.length(),8),col,m.x,m.y,m.z);
  piece.quaternion.setFromUnitVectors(up,d.normalize());
 }
 function panel(i,d,D,y,Y,col,depth){
  const g=new BoxGeometry(),p=g.attributes.position;
  for(let k=0;k<p.count;k++){
   const j=p.getX(k)<0?i:i+1;
   const v=axes[j](p.getZ(k)<0?d:D,(p.getZ(k)<0?y:Y)+(p.getY(k)<0?-depth:0));
   p.setXYZ(k,v.x,v.y,v.z);
  }
  g.computeVertexNormals();
  part(g,col,0,0,0);
 }
 const rise=i=>i>=50&&i<=54?.018:.155;
 const last=rows.length-1;
 for(let i=31;i<last;i++){
  const crossing=i>=49&&i<=54;
  const paving=i%5===2?0x928f87:0xbab8ad;
  // Drop the kerb on both approaches to the tactile pads.
  const curb=new BoxGeometry(),p=curb.attributes.position;
  for(let k=0;k<p.count;k++){
   const j=p.getX(k)<0?i:i+1;
   const v=axes[j](p.getZ(k)<0?0:.24,p.getY(k)<0?-1.55:rise(j));
   p.setXYZ(k,v.x,v.y,v.z);
  }
  curb.computeVertexNormals();part(curb,0xa39e95,0,0,0);
  panel(i,.24,1.02,crossing ? .022:.145,.143,crossing?0xd1a440:paving,1.5);
  panel(i,1.02,4.94,.143,.12,paving,1.66);
  panel(i,4.94,8.1,.12,-.23,0x9b988d,1.74);
  if(crossing||i>93)continue;
  const a=axes[i](.37,.142),b=axes[i+1](.37,.142);
  const n=Math.max(1,Math.ceil(a.distanceTo(b)/2.1));
  for(let j=0;j<n;j++){
   const foot=a.clone().lerp(b,j/n);
   rod(foot,foot.clone().addScaledVector(up,1.04),.039,steel);
   rod(foot,foot.clone().addScaledVector(up,.101),.067,cap);
  }
  for(const h of [.21,.48,.77,1.02])rod(axes[i](.37,h+.142),axes[i+1](.37,h+.142),h===1.02 ? .037:.019);
 }
 // R36. Single-arm street lights with tapered shafts, inset luminaires
 // and a shorter fixture over the pedestrian approach.
 for(const i of [33,43,60,74,84,93,101,108]){
  const at=axes[i],p=at(1.48),q=at(0),yaw=Math.atan2(p.z-q.z,p.x-q.x);
  block(p,.16);
  rod(at(1.48,.14),at(1.48,1.06),.154,steel,.208);
  rod(at(1.48,.95),at(1.48,9.28),.064,steel,.113);
  for(const h of [.22,.92,5.2,8.27])rod(at(1.48,h),at(1.48,h+.056),h<1 ? .192:.108,cap);
  for(const [d,H] of [[-1,9.15],[3.03,5.59]]){
   rod(at(1.48,H-.94),at(d,H),.041,steel,.058);
   const lamp=at(d,H);
   box(pole,lamp.x-.563,lamp.x+.563,lamp.z-.194,lamp.z+.194,lamp.y-.076,lamp.y+.073).rotation.y=-yaw;
   box(0xeee8d4,lamp.x-.483,lamp.x+.483,lamp.z-.163,lamp.z+.163,lamp.y-.092,lamp.y-.075).rotation.y=-yaw;
  }
 }
 // The dome-side pedestrian signals face the school.
 for(const i of [49,55]){
  const at=axes[i],foot=at(.69),top=at(.69,3.84);
  block(foot,.12);
  rod(foot,top,.062,steel,.09);rod(foot,at(.69,.51),.14,pole);
  const face=at(.44,2.91),angle=Math.atan2(face.x-top.x,face.z-top.z);
  box(black,face.x-.235,face.x+.235,face.z-.125,face.z+.125,face.y-.53,face.y+.53).rotation.y=angle;
  const direction=new Vector3(Math.sin(angle),0,Math.cos(angle));
  for(const [offset,color] of [[.244,0xe94131],[-.244,0x244239]]){
   const p=face.clone().addScaledVector(up,offset);
   rod(p,p.clone().addScaledVector(direction,.167),.181,pole);
   rod(p.clone().addScaledVector(direction,.168),p.clone().addScaledVector(direction,.174),.14,color);
  }
 }
 const post=axes[58](1.31),yaw=Math.atan2(kerb(58).x-post.x,kerb(58).z-post.z);
 block(post,.35);
 box(0x27384a,post.x-.464,post.x+.464,post.z-.105,post.z+.105,post.y+.14,post.y+3.77).rotation.y=yaw;
 const at=axes[58](1.195);
 sign(at.x,at.y+3.21,at.z,yaw,.75,.27,'고척돔',0xffffff);
 sign(at.x,at.y+2.92,at.z,yaw,.744,.108,'GOCHEOK SKY DOME',0xa9c4da);
 sign(at.x,at.y+2.21,at.z,yaw,.63,.61,'↑',0xffffff);
 const reverse=axes[58](1.43);
 sign(reverse.x,reverse.y+3.18,reverse.z,yaw+Math.PI,.75,.18,'동양미래대',0xffffff);
 sign(reverse.x,reverse.y+2.21,reverse.z,yaw+Math.PI,.58,.56,'↑',0xffffff);
 finish();
}
