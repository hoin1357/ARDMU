import {staticPixels} from './ios-compat.js';
import {AlwaysDepth,CanvasTexture,ImageLoader,MathUtils,Quaternion,Sprite,SpriteMaterial,SRGBColorSpace,Vector3} from 'three';

// Register each pair of drawings at the same wrist and cuff. Only the fingers
// change when the handle or tag is occluded, never the arm or the backpack.
function pose(sheet,left,closed){
 const canvas=document.createElement('canvas');
 canvas.width=620;canvas.height=880;
 const c=canvas.getContext('2d'),shift=left?328:-275;
 if(!c)return null;
 c.translate(shift,0);
 // Trace around the knuckles and the ribbed cuff, excluding the painted prop.
 const tile=left?(closed?49:10):(closed?36:33);
 const outline=left?(closed?
  'M80 169 L101 132 Q105 124 127 122 L150 58 Q150 52 162 41 L184 17 L254 11 L261 36 L249 48 Q249 56 240 61 Q264 59 256 79 Q250 91 244 104 Q236 126 217 123 L201 134 L179 155 Q183 168 160 203 Z':
  'M9 247 L33 199 L53 103 L110 38 L192 23 Q212 37 201 46 L189 61 L149 71 L170 73 Q178 80 168 90 L140 100 Q136 131 150 146 Q157 149 176 129 Q219 100 218 136 Q212 148 181 164 L151 211 L129 225 Q139 241 130 263 L109 284 Z'
 ):(closed?
  'M344 282 L364 269 L396 256 L444 274 L468 297 L468 345 L492 380 L392 438 Q376 421 392 391 Q380 381 366 338 Q363 327 347 318 Q317 287 344 282 M366 291 L378 288 L373 296 Z':
  'M359 297 L384 286 L420 282 L481 327 L486 387 L508 409 L508 439 L407 481 Q394 458 410 427 L370 367 Q343 344 345 330 Q353 314 377 331 L406 309 L365 311 Q352 306 359 297 M390 350 L400 339 L410 338 L399 353 Z'
 );
 c.save();
 if(!closed){
  c.translate(left?124:439,left?176:397);
  if(left)c.rotate(.115);
  const scale=left?.8:.935;
  c.scale(scale,scale);
  c.translate(left?-68:-455,left?-249:-444);
 }
 c.clip(new Path2D(outline),'evenodd');
 c.drawImage(sheet,tile%8*512,Math.floor(tile/8)*512,512,512,0,0,512,512);
 c.restore();

 // A continuous, tapered sleeve follows the wrist. Only the cross-section
 // changes the light on the cloth, with no repeated creases along the arm.
 c.translate(left?124:439,left?176:397);
 c.rotate(left?.39:-.57);
 c.beginPath();
 c.moveTo(-61,21);c.bezierCurveTo(-60,-29,60,-29,61,21);
 c.bezierCurveTo(84,126,92,284,114,965);
 c.lineTo(-114,965);c.bezierCurveTo(-139,420,-88,79,-61,21);
 const fabric=c.createLinearGradient(-100,0,96,0);
 const colors=['#0c1224','#232f51','#29395d','#1b2846','#0c1327'];
 colors.forEach((color,i)=>fabric.addColorStop(left?i/4:1-i/4,color));
 c.fillStyle=fabric;c.fill();
 const map=new CanvasTexture(staticPixels(c));map.colorSpace=SRGBColorSpace;
 return map;
}

function grip(sheet,left){
 const open=pose(sheet,left,false),closed=pose(sheet,left,true);
 if(!open||!closed)return null;
 const hand=new Sprite(new SpriteMaterial({map:open,color:0xaabed1,transparent:true,
  alphaTest:.2,depthFunc:AlwaysDepth,sizeAttenuation:false,toneMapped:false,fog:false}));
 hand.center.set((left?574:66)/620,1-(left?52:292)/880);
 hand.renderOrder=left?63:64;hand.frustumCulled=false;hand.visible=false;
 return {hand,open,closed};
}

export function createBackpackPickup(bag,key){
 const parent=bag.parent;
 let handle,tag,disposed=false;
 new ImageLoader().load('./night-backpack.webp',sheet=>{
  if(disposed)return;
  const a=grip(sheet,true),b=grip(sheet,false);
  if(!a||!b)return;
  handle=a;tag=b;
  parent.add(handle.hand,tag.hand);
 });
 const local=new Quaternion(),target=new Vector3(),center=new Vector3(),offset=new Vector3();
 const inverse=new Quaternion(),view=new Quaternion();
 const ease=MathUtils.smootherstep;
 function draw(camera,t){
  bag.position.set(0,0,0);bag.quaternion.identity();
  if(!handle)return;
  const left=handle.hand,right=tag.hand;
  left.visible=t>.12&&t<2.26;right.visible=t>.79&&t<2.1;
  if(!left.visible)return;
  const reach=ease(t,.12,.49),lift=ease(t,.49,.93),leave=ease(t,1.74,2.24);
  const grasp=ease(t,.79,1.19),release=ease(t,1.69,2.08);
  const tug=ease(t,1.2,1.47)-ease(t,1.65,1.86);
  parent.getWorldQuaternion(inverse).invert();
  view.multiplyQuaternions(inverse,camera.quaternion);
  const height=Math.max(.612,.413/camera.aspect);
  const unit=2*Math.tan(camera.fov*Math.PI/360),depth=height/unit;
  const pixel=unit*(.00149+.00022*lift+.00017*(1-reach))*Math.min(1,camera.aspect*1.45);
  left.scale.set(620*pixel,880*pixel,1);right.scale.copy(left.scale);
  if(lift){
   local.setFromAxisAngle(offset.set(0,0,1),-.04-.032*tug+.19*leave);
   bag.quaternion.slerp(local.premultiply(view),lift);
   target.set(-.012-.14*leave,-.028-1.2*height*leave,-depth).applyQuaternion(camera.quaternion).add(camera.position);
   parent.worldToLocal(target);
   center.set(0,.2,0);
   bag.position.copy(center).lerp(target,lift).sub(center.applyQuaternion(bag.quaternion));
  }
  // Move the hands in screen space until contact. Once held, derive their
  // positions from the handle and the tag, including rotation on release.
  const away=1-reach;
  left.material.map=reach<.96?handle.open:handle.closed;
  left.position.set(-.008,.394,-.058).applyQuaternion(bag.quaternion).add(bag.position);
  left.position.add(offset.set(-.29*away,-.79*away,0).multiplyScalar(height).applyQuaternion(view));
  left.material.rotation=.14*away-.065*lift+.16*leave;
  if(right.visible){
   const free=1-grasp+release;
   right.material.map=free>.04?tag.open:tag.closed;
   key.rotation.z=MathUtils.lerp(key.rotation.z,.54*tug,grasp*(1-release));
   key.rotation.y*=1-grasp;
   key.rotation.x=-.29-.43*tug;
   right.position.set(.005,-.09,.01).applyQuaternion(key.quaternion).add(key.position)
    .applyQuaternion(bag.quaternion).add(bag.position);
   right.position.add(offset.set(.26*free,-.68*free,0).multiplyScalar(height).applyQuaternion(view));
   right.material.rotation=-.25*free+.16*tug;
  }
 }
 return {draw,dispose(){
  disposed=true;
  if(handle)for(const {hand,open,closed} of [handle,tag]){
   hand.removeFromParent();open.dispose();closed.dispose();hand.material.dispose();
  }
 }};
}
