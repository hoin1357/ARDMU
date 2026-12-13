import {
 Bone,BufferGeometry,CanvasTexture,Color,DetachedBindMode,Float32BufferAttribute,Group,
 MathUtils,Matrix4,Mesh,MeshStandardMaterial,MirroredRepeatWrapping,Quaternion,
 Skeleton,SkinnedMesh,Uint16BufferAttribute,Vector3
} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Wrist space, millimetres. The distal end of each row is a knuckle or tip.
// The palm faces -Z, fingers extend up Y, the right thumb starts at -X.
const base=[[-30,87,0],[-10,92,0],[10,88,0],[28,79,0],[-19,19,-4]];
const shapes={
 book:[
  [[-32,126,-9],[-34,151,-11],[-36,171,-12]],
  [[-10,135,-9],[-10,162,-11],[-10,184,-12]],
  [[11,128,-8],[12,153,-11],[13,173,-12]],
  [[31,111,-8],[33,131,-10],[36,148,-12]],
  [[-41,32,-34],[-43,51,-65],[-36,90,-76]]
 ],
 can:[
  [[-30,119,-19],[-30,125,-49],[-29,112,-74]],
  [[-10,121,-20],[-10,122,-51],[-10,106,-78]],
  [[10,116,-19],[10,119,-48],[10,103,-75]],
  [[28,106,-14],[28,115,-40],[28,108,-63]],
  [[-29,34,-31],[-22,44,-56],[1,56,-77]]
 ],
 phone:[
  [[-39,124,-9],[-51,143,-26],[-37,138,-41]],
  [[-22,128,-9],[-25,137,-31],[-10,117,-42]],
  [[1,117,-11],[1,124,-32],[11,104,-42]],
  [[24,102,-9],[19,112,-29],[29,95,-42]],
  [[-47,36,-12],[-73,45,-24],[-82,67,-35]]
 ],
 pinch:[
  [[-33,123,-10],[-35,137,-34],[-36,119,-49]],
  [[-8,130,-9],[-8,145,-36],[-10,137,-57]],
  [[12,124,-12],[12,130,-39],[10,119,-57]],
  [[31,106,-12],[31,110,-32],[30,98,-45]],
  [[-44,48,-24],[-50,77,-43],[-36,107,-51]]
 ]
};
const curls={
 relax:[10,16,9],reach:[-3,4,4],point:[55,82,40],fist:[63,96,60],
 handle:[29,83,61]
};
const thumbs={
 relax:[[-40,44,-12],[-49,70,-22],[-51,92,-33]],
 reach:[[-43,42,-6],[-55,68,-8],[-64,92,-10]],
 point:[[-42,41,-15],[-37,61,-35],[-17,78,-45]],
 fist:[[-38,42,-18],[-36,67,-37],[-12,86,-55]],
 handle:[[-42,45,-21],[-43,64,-46],[-25,84,-57]]
};
shapes.card=[...shapes.book.slice(0,4),[[-43,30,-21],[-50,55,-32],[-31,85,-32]]];
for(const [name,curl] of Object.entries(curls)){
 shapes[name]=base.slice(0,4).map(([x,y,z],i)=>{
  const extended=name==='reach'||(name==='point'&&!i);
  let a=0;
  return [[39,43,40,32],[25,27,25,20],[20,22,20,17]].map((length,j)=>{
   a+=(extended?curl[j]*(name==='point'?0:1):curl[j]+(name==='relax'?i*2:0))*Math.PI/180;
   if(extended||name==='relax')x+=x*(extended?.125:.052);
   y+=length[i]*Math.cos(a);z-=length[i]*Math.sin(a);
   return [x,y,z];
  });
 });
 shapes[name].push(thumbs[name]);
}

// Frame each phalanx in its parent's space. Spherical interpolation bends
// the distal joints as a chain, rather than moving tips through the object.
const axes=new Matrix4(),up=new Vector3(0,1,0),smooth=(a,b,t)=>MathUtils.smoothstep(t,a,b);
function rig(name){
 return shapes[name].map((chain,i)=>{
  const prev=new Vector3(...base[i]),parent=new Quaternion();
  return chain.map((point,j)=>{
   const y=new Vector3(...point).sub(prev),length=y.length()*.001;
   y.normalize();
   const x=new Vector3(1,0,0),z=new Vector3();
   if(name==='phone'&&j===2){
    z.set(i===4?-.24:0,0,-1);x.crossVectors(y,z).normalize();
   }else if(i===4){
    z.set(-.7,-.2,name==='reach'||name==='relax'?.66:-1);
    x.crossVectors(y,z).normalize();
   }
   z.crossVectors(x,y).normalize();x.crossVectors(y,z);
   const rotation=new Quaternion().setFromRotationMatrix(axes.makeBasis(x,y,z));
   const local=parent.invert().multiply(rotation).clone();
   parent.copy(rotation);prev.set(...point);
   return {local,length};
  });
 });
}
const poses=Object.fromEntries(Object.keys(shapes).map(name=>[name,rig(name)]));
const sizes=[[39,25,20,10],[43,27,22,10],[40,25,20,9.5],[32,20,17,8.5],[33,27,27,12]];
const inverses=sizes.flatMap(([a,b])=>[0,a,a+b].map(d=>new Matrix4().makeTranslation(0,-d*.001,0)));

// The skin tile comes from the unoccluded thenar area of the phone photograph.
// Mirror at the boundaries so it continues around fingers and the wrist.
function skinTile(){
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d');ctx.fillStyle='#eee';ctx.fillRect(0,0,128,128);
 const tex=new CanvasTexture(c);tex.wrapS=tex.wrapT=MirroredRepeatWrapping;
 const src=new Image();
 const ready=new Promise(done=>{src.onerror=done;src.onload=()=>{
  ctx.drawImage(src,743,725,113,113,0,0,128,128);
  const patch=ctx.getImageData(0,0,128,128),pixels=patch.data;
  let average=0;
  for(let i=1;i<pixels.length;i+=4)average+=pixels[i]/16384;
  for(let i=0;i<pixels.length;i+=4){
   const level=223+(pixels[i+1]-average)*1.5;
   pixels[i]=pixels[i+1]=pixels[i+2]=level;pixels[i+3]=255;
  }
  ctx.putImageData(patch,0,0);tex.needsUpdate=true;done();
 };});
 src.src='./night-hand.png';
 return {tex,ready};
}
const skin=new Color(0xd7afa0),flush=new Color(0xba7e79),nail=new Color(0xe2bdba),edge=new Color(0xeee1d2);
const bell=x=>Math.exp(-x*x),mix=MathUtils.lerp;
function surface(n){
 const xyz=[],rgb=[],uv=[],index=[],joints=[],weights=[];
 function add(x,y,z,color,light,u,v,bone=0,next=0,w=0){
  const k=xyz.length/3;
  xyz.push(x*.001,y*.001,z*.001);uv.push(u,v);
  rgb.push(color.r*light,color.g*light,color.b*light);
  joints.push(bone,next,0,0);weights.push(1-w,w,0,0);
  if(k%(n+1)===0||k<=n)return;
  index.push(k-n-2,k-1,k,k-n-2,k,k-n-1);
 }
 function finish(bones=false){
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  if(bones){
   g.setAttribute('skinIndex',new Uint16BufferAttribute(joints,4));
   g.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
  }
  g.setIndex(index);g.computeVertexNormals();
  // Keep UVs split at the seam but share its normal on both sides.
  const normal=g.attributes.normal,v=new Vector3(),other=new Vector3();
  for(let i=0;i<normal.count;i+=n+1){
   v.fromBufferAttribute(normal,i).add(other.fromBufferAttribute(normal,i+n)).normalize();
   normal.setXYZ(i,v.x,v.y,v.z);normal.setXYZ(i+n,v.x,v.y,v.z);
  }
  return g;
 }
 return {add,finish,index};
}
function palm(){
 const n=80,g=surface(n),tone=new Color();
 for(let i=0;i<=61;i++){
  const y=-26+i*2,f=smooth(8,64,y);
  const wristEnd=Math.sqrt(1-Math.min(0,y/26)**2);
  const w=(27+13*f-3*smooth(76,94,y))*wristEnd;
  for(let k=0;k<=n;k++){
   const a=2*Math.PI*k/n,s=-Math.sin(a),c=Math.cos(a);
   const x=s*w-14*bell((y-33)/24)*smooth(.17,1,-s)*wristEnd;
   const lateral=bell((x+28)/22)*bell((y-32)/24);
   let z=Math.sign(c)*Math.abs(c)**.58*(19-4*f)*wristEnd+1.4*f;
   let light=.91+.09*Math.abs(c);
   if(c>0){
    // The tendons fan out from the wrist into four separate knuckles.
    for(const [u,h] of base.slice(0,4)){
     const d=x-mix(u*.57,u,smooth(0,84,y));
     z+=c*(1.1*bell(d/3.2)*bell((y-48)/32)+2.2*bell(d/6)*bell((y-h+7)/9));
    }
    z+=.52*bell((x-5*Math.sin(y*.08)-7)/1.5)*bell((y-34)/24);
   }else{
    const line=bell((y-50-.37*x+3*Math.sin(x/11))/1.3)+bell((y-69+.13*x)/1.3)+
     bell((x+4+.012*(y-36)**2)/1.6)*bell((y-40)/20);
    z+=c*wristEnd*(13*lateral+13*bell((x-16)/18)*bell((y-42)/25)-line);
    light*=1-.28*line;
   }
   const wrist=bell((y-5+.11*x)/1.1)+bell((y+.07*x)/1.1);
   const taper=smooth(76,96,y);
   z*=1-.026*wrist;
   const end=y-(1+Math.max(0,(x-5)*.32)+Math.abs(x)*.045)*taper;
   tone.copy(skin).lerp(flush,.23*smooth(46,80,y));
   g.add(x,end,z*(1-taper),tone,light*(1-.16*wrist)*(1-.28*taper)*(1-.36*smooth(10,28,-y)),x/21,y/21);
  }
 }
 return g.finish();
}
function digit(i){
 const [p,q,radiusLength,r]=sizes[i],n=56,g=surface(n),tone=new Color();
 const dip=p+q,len=dip+radiusLength;
 const rows=[[-16,.01],[-13,.72],[-9,1],[-4,1.08],[0,1.08],[6,1.04],[12,.98],[p-9,.94]];
 for(const joint of [p,dip]){
  const taper=joint===p?1:.89;
  for(const [d,w] of [[-6,.96],[-4,.99],[-2,1.03],[-1.3,1.01],[0,1.04],[1.4,1.02],[2.1,.99],[4,.986],[6,.95]])
   rows.push([joint+d,taper*w]);
  if(joint===p)rows.push([joint+.49*q,.895]);
 }
 for(let j=0;j<=21;j++){
  const h=mix(dip+6.3,len,Math.sin(Math.PI*j/42)),end=(len-h)/r;
  rows.push([h,.86*Math.sqrt(Math.max(.0001,1-Math.max(0,1-end/.96)**2))]);
 }
 for(const [y,w] of rows){
  const joint=y<p+q/2?p:dip,prev=3*i+(joint===p?0:1),blend=smooth(joint-7,joint+7,y);
  for(let k=0;k<=n;k++){
   const a=2*Math.PI*k/n+Math.PI,c=Math.cos(a),s=-Math.sin(a);
   const d=y-joint+.52*Math.cos(3*a)+.2*Math.sin(5*a+y);
   const crease=bell((d+1.66)/.68)+bell((d-1.9)/.69);
   const heel=i===4?(1-smooth(6,37,y))*smooth(-16,-2,y):0;
   const width=w*r+heel*7;
   const tip=(y-dip)/radiusLength;
   const bed=tip>.24&&c>.55?Math.pow((tip-.566)/.317,4)+Math.pow(s/.8,4):5;
   const plate=1-smooth(.68,1.25,bed);
   const nailbed=bell((bed-1.24)/.32);
   const z=width*mix(.96*c,.928-.32*s*s,plate)-.38*crease*c-.2*nailbed;
   tone.copy(skin).lerp(flush,.14+.23*bell(d/5)+.2*smooth(.25,.82,tip));
   tone.lerp(nail,plate).lerp(edge,plate*smooth(.787,.843,tip+.03*s*s));
   const shade=(.79+.21*c*c)*(1-.23*crease-.24*nailbed)*(1-.13*bell((y+1)/6));
   g.add(width*s,y,z,tone,shade,k/n*2,y/21,prev,prev+1,blend);
  }
 }
 return g.finish(true);
}
function arm(){
 const n=96,g=surface(n),tone=new Color();
 const rows=[[-385,74],[-340,68],[-292,67],[-238,61],[-207,64],[-188,58],[-163,61],[-137,52],[-117,56],[-98,47],[-86,53],[-73,44],[-68,46],[-63,39],[-61,35],[-60,37],[-57,38],[-53,37],[-47,36],[-39,35],[-31,34],[-24,33],[-20,32.5],[-18,32],[-17,30],[-17,23]];
 for(const [y,r] of rows){
  const rib=y>=-61;
  tone.set(rib?0x253555:0x192643);
  for(let k=0;k<=n;k++){
   const a=2*Math.PI*k/n,c=Math.cos(a),s=-Math.sin(a);
   const seam=Math.cos(a*36),fold=Math.sin(a*7+y*.041)+.7*Math.cos(a*11+y*.072);
   const w=r+(rib?seam*.51:fold*2.8);
   g.add(w*s,y+(rib?1.1:4)*Math.sin(a*3+y*.03),w*c*(rib?.86:.96),tone,rib?.76+.22*seam:.85+.09*fold,k/n,y/80);
  }
 }
 return g.finish();
}

let shared,users=0;
function assets(){
 if(!shared){
  const {tex:tile,ready}=skinTile();
  const material=new MeshStandardMaterial({map:tile,bumpMap:tile,bumpScale:.00045,
   vertexColors:true,roughness:.61,emissive:0x727e90});
  material.onBeforeCompile=s=>{
   // On both sides of the thumb joint, shade the underlying thenar muscle
   // in wrist space after skinning. The same light follows the bend.
   s.vertexShader=s.vertexShader.replace('#include <skinning_vertex>',`
    #include <skinning_vertex>
    vec3 heel=transformed-vec3(-.021,.027,-.005);
    float blend=1.-smoothstep(.018,.039,length(heel*vec3(.86,1.,.57)));
    vec3 pad=normalize(normalMatrix*(heel*vec3(.74,.61,1.22)));
    vNormal=normalize(mix(vNormal,pad,blend));
    vColor.rgb=mix(vColor.rgb,vec3(.63,.41,.34),blend);
    vMapUv=(transformed.xy+transformed.z*vec2(.37,.21))*46.;
   `);
   s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',
    'totalEmissiveRadiance *= diffuseColor.rgb * (0.72 + 0.28 * normal.y + 0.22 * normal.z);');
  };
  const cloth=new MeshStandardMaterial({vertexColors:true,roughness:.96,emissive:0x060b15});
  shared={ready,material,cloth,tile,palm:palm(),digits:mergeGeometries(sizes.map((_,i)=>digit(i))),arm:arm()};
 }
 users++;
 return shared;
}
export function createHand(parent,side='right'){
 const root=new Group(),hand=new Group();parent.add(root);root.add(hand);
 root.name=side==='left'?'왼손':'오른손';hand.scale.x=side==='left'?-1:1;
 const a=assets(),mat=a.material.clone(),sleeve=new Mesh(a.arm,a.cloth.clone());
 mat.onBeforeCompile=a.material.onBeforeCompile;
 const palm=new Mesh(a.palm,mat);
 root.add(sleeve);hand.add(palm);
 const fingers=new SkinnedMesh(a.digits,mat),bones=inverses.map(()=>new Bone());
 const skeleton=new Skeleton(bones,inverses);
 // Bone poses are in wrist space. The camera and campus trees both use
 // explicit matrix updates, so bind independently from their world transforms.
 fingers.bindMode=DetachedBindMode;
 fingers.bind(skeleton,new Matrix4());fingers.frustumCulled=false;hand.add(fingers);
 const point=new Vector3(),along=new Vector3(),q=new Quaternion(),local=new Quaternion();
 const down=new Vector3(0,-1,0);
 function elbow(x,y,z){
  point.set(x,y,z).sub(root.position).applyQuaternion(q.copy(root.quaternion).invert()).divide(root.scale);
  sleeve.scale.y=Math.max(.25,point.length()/.38);
  sleeve.quaternion.setFromUnitVectors(down,point.normalize());
  sleeve.position.copy(point).multiplyScalar(.008-.017*sleeve.scale.y);
 }
 let current=null,weight=0,disposed=false;
 function pose(name,t=1){
  const target=poses[name]||poses.relax;
  t=MathUtils.clamp(t,0,1);
  if(target===current&&weight===t)return;
  current=target;weight=t;
  for(let i=0;i<5;i++){
   point.set(...base[i]).multiplyScalar(.001);q.identity();
   for(let j=0;j<3;j++){
    const bone=bones[i*3+j],rest=poses.relax[i][j],goal=target[i][j];
    const len=mix(rest.length,goal.length,t);
    q.multiply(local.slerpQuaternions(rest.local,goal.local,t));
    bone.position.copy(point);bone.quaternion.copy(q);
    bone.scale.y=len*1000/sizes[i][j];bone.updateMatrixWorld();
    point.addScaledVector(along.copy(up).applyQuaternion(q),len);
   }
  }
 }
 pose('relax');
 function dispose(){
  if(disposed)return;
  disposed=true;root.removeFromParent();skeleton.dispose();mat.dispose();sleeve.material.dispose();
  if(--users===0){for(const value of Object.values(shared))value.dispose?.();shared=null;}
 }
 return {root,sleeve,pose,elbow,dispose,ready:a.ready};
}
