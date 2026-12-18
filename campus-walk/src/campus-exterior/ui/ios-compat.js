// Safari / iOS compatibility helpers and lightweight polyfills for older iOS WebKit.
if(!Object.hasOwn){
 Object.hasOwn=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
}
if(!Array.prototype.at){
 const at=function(n){
  n=Math.trunc(n)||0;
  if(n<0)n+=this.length;
  return n<0||n>=this.length?undefined:this[n];
 };
 Object.defineProperty(Array.prototype,'at',{value:at,writable:true,configurable:true});
 if(!String.prototype.at){
  Object.defineProperty(String.prototype,'at',{value:at,writable:true,configurable:true});
 }
 const TypedArray=Object.getPrototypeOf(Uint8Array);
 if(TypedArray?.prototype&&!TypedArray.prototype.at){
  Object.defineProperty(TypedArray.prototype,'at',{value:at,writable:true,configurable:true});
 }
}
if(typeof CanvasRenderingContext2D!=='undefined'&&!CanvasRenderingContext2D.prototype.roundRect){
 CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,radii=0){
  const list=Array.isArray(radii)?radii:[radii];
  const r=i=>Math.max(0,Number(list[i]??list[0])||0);
  const [tl,tr,br,bl]=list.length===1?[r(0),r(0),r(0),r(0)]:list.length===2?[r(0),r(1),r(0),r(1)]:list.length===3?[r(0),r(1),r(2),r(1)]:[r(0),r(1),r(2),r(3)];
  const k=Math.min(1,w/(tl+tr||1),w/(bl+br||1),h/(tl+bl||1),h/(tr+br||1));
  const a=tl*k,b=tr*k,c=br*k,d=bl*k;
  this.moveTo(x+a,y);
  this.lineTo(x+w-b,y);this.quadraticCurveTo(x+w,y,x+w,y+b);
  this.lineTo(x+w,y+h-c);this.quadraticCurveTo(x+w,y+h,x+w-c,y+h);
  this.lineTo(x+d,y+h);this.quadraticCurveTo(x,y+h,x,y+h-d);
  this.lineTo(x,y+a);this.quadraticCurveTo(x,y,x+a,y);
  this.closePath();
  return this;
 };
}
export const isIOS=typeof navigator!=='undefined'&&(
 /iPad|iPhone|iPod/.test(navigator.userAgent)||
 (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
);
export function releaseCanvas(canvas){
 if(canvas){canvas.width=0;canvas.height=0;}
}
