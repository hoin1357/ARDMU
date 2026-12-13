import {BoxGeometry,Color,Float32BufferAttribute,Group,Matrix4,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// V14 / V26 (1F), V15 (plaza) and the passage to Hall 1 (4F).
// Post centres are expressed along the row, not along the walking direction.
export const lobbyPosts=[-15.10,-13.935,-12.585,-11.42],lawnPosts=[16.04,17.58,19.14,20.68];
const terracePosts=[33.69,35.17],linkPosts=[-20.393,-19.153,-17.913];
const ground=.03,upper=13.03754;

// The export groups all the pedestals by material. Translate each complete
// scanner, its plinth and its displays without stretching adjacent fixtures.
function positionPosts(first,fourth){
 const point=new Vector3();
 function adjust(floor,ids,move){
  for(const id of ids){
   const mesh=floor.getObjectByName('geometry_'+id),g=mesh.geometry,a=g.attributes.position;
   const inv=mesh.matrixWorld.clone().invert();
   for(let i=0;i<a.count;i++){
    point.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
    move(point);
    point.applyMatrix4(inv);a.setXYZ(i,point.x,point.y,point.z);
   }
   g.computeBoundingBox();g.computeBoundingSphere();
  }
 }
 // Keep the counter and its metal feet clear of the outer channel.
 function desk(p){p.x-=5.13;p.z=-11.25+(p.z+11.25)*.56;}
 adjust(first,['205_6','206_6','207_6'],p=>{
  if(p.x>41.3){
   const i=Math.round((p.z+14.52)/.84);
   p.x-=5.04;
   p.z+=lobbyPosts[i]-(-14.52+.84*i);
  }else if(p.x>40)desk(p);
  else p.x+=p.x<34.43?-.265:.265;
 });
 adjust(first,['208_6','209_6','210_6','211_6','212_6','213_6','214_5','215_6','216_6','217_6'],p=>{
  p.x-=5.04;
  p.z+=p.z< -13.26?-.075:.075;
 });
 adjust(first,['225_6','226_6'],desk);
 adjust(fourth,['113_5','114_5','115_6','116_6','117_5','118_6','119_5','120_6','121_6','122_6',
  '126_7','127_7','128_7','129_7','130_7','131_7','132_6'],p=>{
  if(p.x<21&&p.z< -22){
   const i=Math.round((p.x-16.12)/(4.48/3));
   p.x+=lawnPosts[i]-16.12-i*4.48/3;
  }else if(p.x>33&&p.z< -17.7){
   const i=Math.round((p.z+20.273)/1.12);
   p.z=linkPosts[i]+(p.z+20.273-i*1.12)*(p.x>35?.76:1);
  }
 });
}

// Replace the narrow, quantised cells only within each refitted bank.
// Keep the actual steps up to the Hall 1 doors and the nearby furniture.
function fitWalk(nav){
 const occupied=(posts,u,r)=>posts.some(post=>Math.abs(u-post)<r);
 const first=nav.floors.get('lib-1f'),fourth=nav.floors.get('lib-4f');
 const lowerSample=first.sample,upperSample=fourth.sample;
 first.sample=(x,z)=>{
  if(x>34.35&&x<37.86&&z> -15.79&&z< -11.24){
   if(x>34.9&&x<36.34&&z> -12.21)return null;
   if(x>35.2&&x<36.1&&occupied(lobbyPosts.slice(1,3),z,.242))return null;
   if(x>36.11&&x<37.67&&occupied(lobbyPosts,z,.28))return null;
   return ground;
  }
  if(x>33.31&&x<35.32&&z>-.99&&z<.75){
   if(z>-.93&&z<.61&&occupied(terracePosts,x,.28))return null;
   return ground;
  }
  return lowerSample(x,z);
 };
 fourth.sample=(x,z)=>{
  // Match the existing bay 01 desk clearance at the two newly furnished bays.
  if(x>8.08&&x<9.96&&(Math.abs(z+5.543)<.64||Math.abs(z+3.243)<.64))return null;
  if(z> -24.58&&z< -21.74&&x>15.84&&x<20.47){
   if(z< -22.65&&z> -24.40&&occupied(lawnPosts,x,.29))return null;
   if(z> -22.86&&z< -21.84&&x<19.55&&occupied(lawnPosts,x,.27))return null;
   return upper;
  }
  if(x>33.56&&x<36.53&&z> -20.55&&z< -17.58){
   if(x<35.09&&x>33.69&&z> -19.48&&occupied(linkPosts,z,.25))return null;
   if(x>34.82&&x<36.40&&occupied(linkPosts,z,.304))return null;
   if(x>=36.02&&(z< -19.47||z> -17.71))return null;
   return x>=36.21?upper+.159:upper;
  }
  return upperSample(x,z);
 };
}

// One shared, tinted acrylic wing. Vertex alpha keeps its brushed hinge,
// polished edges and coloured band in the same draw as the transparent panel.
function wingGeometry(){
 function strip(x,X,y,Y,depth,color,alpha){
  const g=new BoxGeometry(X-x,Y-y,depth).translate((x+X)/2,(y+Y)/2,0);
  const rgba=[...new Color(color).toArray(),alpha],values=[];
  for(let i=0;i<g.attributes.position.count;i++)values.push(...rgba);
  g.setAttribute('color',new Float32BufferAttribute(values,4));
  return g;
 }
 return mergeGeometries([
  strip(0,1,.326,.862,.014,0xc6e0ef,.25),
  strip(0,.092,.298,.884,.05,0x646d6e,1),
  strip(.092,1,.646,.758,.017,0xbd384b,.83),
  strip(.092,1,.85,.865,.018,0xa9cfd6,.94),
  strip(.979,1,.323,.85,.018,0x88a9b2,.83),
  strip(.092,1,.323,.335,.018,0x88a9b2,.79)
 ]);
}

export function createLibraryGates(model,nav,moved){
 const first=model.getObjectByName('DMU_FLOOR_lib-1f'),fourth=model.getObjectByName('DMU_FLOOR_lib-4f');
 positionPosts(first,fourth);
 fitWalk(nav);
 const geometry=wingGeometry(),lanes=[];
 const material=new MeshStandardMaterial({transparent:true,vertexColors:true,metalness:.13,roughness:.31,depthWrite:false});
 function row(parent,posts,alongX,centre,offset){
  const y=parent===first?ground:upper;
  for(let i=1;i<posts.length;i++){
   const middle=(posts[i]+posts[i-1])*.5,half=(posts[i]-posts[i-1])*.5;
   const frame=new Group(),pivot=half-offset;
   const pose=new Matrix4().makeRotationY(alongX?-Math.PI/2:0);
   pose.setPosition(alongX?centre:middle,y,alongX?middle:centre);
   frame.matrix.copy(parent.matrixWorld).invert().multiply(pose);
   frame.matrixAutoUpdate=false;frame.name='Library gate '+(lanes.length+1);parent.add(frame);
   for(const side of [-1,1]){
    const wing=new Mesh(geometry,material);
    wing.name='Library wing';wing.userData.dmuMovingDoor=wing.userData.dmuGlass=true;
    wing.position.x=side*pivot;wing.scale.x=-side*(pivot-.017);
    frame.add(wing);
   }
   lanes.push({frame,y,alongX,centre,middle,half,pivot,dir:1,t:0,open:false});
  }
 }
 row(first,lobbyPosts,true,36.89,.102);
 row(first,terracePosts,false,-.16,.102);
 row(fourth,lawnPosts,false,-23.523,.112);
 row(fourth,linkPosts,true,35.61,.129);

 const lateral=(l,p)=>(l.alongX?p.z:p.x)-l.middle;
 const depth=(l,p)=>l.alongX?l.centre-p.x:p.z-l.centre;
 // Intersect the actual step with the opening between the two wing pivots.
 function crossing(a,b){
  for(const l of lanes){
   const d=depth(l,a),e=depth(l,b);
   if(d===e||d*e>0)continue;
   const t=d/(d-e),y=a.y+(b.y-a.y)*t;
   if(y<l.y-.75||y>=l.y+.99)continue;
   if(Math.abs(lateral(l,a)*(1-t)+lateral(l,b)*t)>=l.pivot)continue;
   return {x:l.alongX?l.centre:l.middle,y:l.y,z:l.alongX?l.middle:l.centre};
  }
  return null;
 }
 function approach(p){
  let active=false;
  for(const l of lanes){
   const d=depth(l,p);
   const near=p.y>=l.y-.75&&p.y<l.y+.99&&Math.abs(lateral(l,p))<l.half&&Math.abs(d)<1.76;
   if(near&&!l.t)l.dir=d>0?-1:1;
   l.open=near;
   if(near?l.t<1:l.t>0)active=true;
  }
  return active;
 }
 // Collide with the moving blades until their inner tips clear the path.
 function blocks(a,b){
  for(const l of lanes){
   if(l.t===1||Math.min(a.y,b.y)>l.y+.86||Math.max(a.y,b.y)+1.6<l.y+.32)continue;
   const d=depth(l,a),e=depth(l,b);
   if(Math.min(d,e)>.84||Math.max(d,e)<-.84)continue;
   const angle=l.t*Math.PI/2,reach=Math.sin(angle)*l.pivot*l.dir;
   if(Math.min(d,e)>Math.max(0,reach)+.16||Math.max(d,e)<Math.min(0,reach)-.16)continue;
   const u=Math.abs(lateral(l,b));
   if(u<=l.pivot+.13&&u>=l.pivot*(1-Math.cos(angle))-.16)return true;
  }
  return false;
 }
 function pose(l,t){
  l.t=t;
  l.frame.children[0].rotation.y=-l.dir*t*Math.PI/2;
  l.frame.children[1].rotation.y=l.dir*t*Math.PI/2;
  l.frame.updateMatrixWorld(true);moved?.(l.frame.children);
 }
 function step(dt){
  let active=false,changed=false;
  for(const l of lanes){
   const t=l.open?Math.min(1,l.t+dt*2.85):Math.max(0,l.t-dt*1.88);
   if(l.t!==t){pose(l,t);changed=true;}
   if(t>0&&t<1)active=true;
  }
  return {changed,active};
 }
 function reset(){
  for(const l of lanes){l.open=false;if(l.t)pose(l,0);}
 }
 return {approach,blocks,crossing,step,reset};
}
