import {staticPixels} from './ios-compat.js';
import {AlwaysDepth,CanvasTexture,ImageLoader,MathUtils,Quaternion,Sprite,SpriteMaterial,SRGBColorSpace,Vector3} from 'three';

const width=836,height=1060,margin=(width-460)/2;

// Keep the thumb in front of the actual cover. The fingers wrapping around
// its edges are already behind it in the closed-book illustration.
function illustration(sheet,side,paper){
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const c=canvas.getContext('2d');
 if(!c)return null;
 c.translate(margin,0);
 if(side){
  c.save();
  c.clip(new Path2D(side<0?
   'M55 370 L58 316 L83 234 L147 198 L147 251 Q155 227 168 238 Q174 243 165 258 L155 282 L154 321 L148 340 L148 370 Z':
   'M312 212 L402 234 L413 369 L318 369 L311 322 L310 296 L289 266 Q283 252 295 250 Q302 250 312 262 Z'));
  c.drawImage(sheet,7*460,0,460,370,0,0,460,370);
  c.restore();
 }else{
  c.drawImage(sheet,460,6*460,460,388,0,0,460,388);
  c.save();c.translate(274,181);c.rotate(-.016);
  c.clip(new Path2D('M0 0 H78 V91 Q69 88 66 99 H0 Z'));
  c.drawImage(paper.image,0,0,78,99);
  c.restore();
 }
 // Continue the cuffs beyond the bottom of the view, including portrait.
 for(const sign of [-1,1]){
  if(side&&sign!==side)continue;
  c.save();
  c.translate(side?(sign<0?109:361):(sign<0?64:396),side?363:382);
  c.rotate(-sign*.3);
  const navy=c.createLinearGradient(-68,0,68,0);
  navy.addColorStop(0,'#10192d');navy.addColorStop(.43,'#253450');navy.addColorStop(1,'#0c1326');
  c.fillStyle=navy;c.beginPath();
  c.moveTo(-43,11);c.bezierCurveTo(-43,-20,43,-20,43,11);
  c.bezierCurveTo(50,88,63,201,80,770);c.lineTo(-80,770);
  c.bezierCurveTo(-63,200,-52,89,-43,11);c.fill();c.restore();
 }
 const map=new CanvasTexture(staticPixels(c));map.colorSpace=SRGBColorSpace;
 const art=new Sprite(new SpriteMaterial({map,color:0xbac7d6,transparent:true,alphaTest:.17,
  depthFunc:AlwaysDepth,toneMapped:false,fog:false}));
 art.center.set((margin+(side<0?149:side>0?310:230))/width,1-(side?270:230)/height);
 art.name=side?'표지 잡기':'야간 열람실 · 쪽지 읽기';
 art.visible=false;art.frustumCulled=false;art.renderOrder=63;
 return art;
}

export function createBookPickup(body,paper){
 const book=body.parent,rest=body.position.clone(),angle=body.quaternion.clone();
 const point=new Vector3(),offset=new Vector3(),facing=new Quaternion();
 let left,right,open,stowed=false,disposed=false;
 new ImageLoader().load('./night-diary-frames.webp',sheet=>{
  if(disposed)return;
  const a=illustration(sheet,-1),b=illustration(sheet,1),page=illustration(sheet,0,paper);
  if(!a||!b||!page)return;
  left=a;right=b;open=page;
  book.add(left,right,open);
 });
 function draw(camera,t){
  if(!left)return;
  if(!t)stowed=false;
  else if(t>=1.9)stowed=true;
  body.visible=!stowed&&t<.79;
  left.visible=right.visible=body.visible&&t>.06;
  open.visible=t>=.79;
  body.position.copy(rest);body.quaternion.copy(angle);
  if(!t)return;
  const unit=2*Math.tan(camera.fov*Math.PI/360)/camera.zoom;
  if(left.visible){
   const pull=MathUtils.smootherstep(t,.4,.68),down=MathUtils.smootherstep(t,.53,.79);
   const h=Math.max(.596,.45/camera.aspect);
   point.set(0,-.79*h*down,-h/unit).applyQuaternion(camera.quaternion).add(camera.position);
   body.position.lerp(book.worldToLocal(point),pull);
   book.getWorldQuaternion(facing).invert().multiply(camera.quaternion);
   body.quaternion.slerp(facing,pull);body.rotateZ(.06*pull);
   for(const side of [-1,1]){
    const hand=side<0?left:right;
    const away=1-MathUtils.smootherstep(t,side<0?.1:.06,side<0?.4:.36);
    body.localToWorld(point.set(side*.108,-.056,.027));
    offset.set(side*(.25*away+.036*Math.sin(away*Math.PI)),-.72*away,0).applyQuaternion(camera.quaternion);
    hand.position.copy(book.worldToLocal(point.add(offset)));
    const scale=.00134*(1+.21*away);
    hand.scale.set(width*scale,height*scale,1);
    hand.material.rotation=side*.22*away+.06*pull;
   }
  }
  // Both poses are completely below the view during the handoff. Closing
  // the reader retraces only the open pose, never returning a second book.
  if(open.visible){
   const away=1-MathUtils.smootherstep(t,.68,1.45);
   const h=.27*unit,scale=h*Math.min(1.035,1.19*camera.aspect)/460;
   point.set(.038*away*h,(-.043-.78*away)*h,-.27).applyQuaternion(camera.quaternion).add(camera.position);
   open.position.copy(book.worldToLocal(point));
   open.scale.set(width*scale,height*scale,1);open.material.rotation=.008-.155*away;
  }
 }
 return {draw,dispose(){
  disposed=true;paper.dispose();
  if(left)for(const art of [left,right,open]){
   art.removeFromParent();art.material.map.dispose();art.material.dispose();
  }
 }};
}
