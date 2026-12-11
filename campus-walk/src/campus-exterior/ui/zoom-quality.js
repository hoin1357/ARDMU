// Native camera pixels, not CSS magnification. Use one stable budget for a viewport:
// do not resize/invalidate the static-door cache on every wheel or walking frame.
const budget={
  webgl:{pixels:3600000,low:2000000,edge:4096,min:1,ceil:3},
  canvas2d:{pixels:1450000,low:1050000,edge:2400,min:1.3,ceil:2.5}
};
export function samplePlan(width,height,dpr=1,software=false,memoryGB=0,maxEdge=Infinity){
  const w=Math.max(1,Math.floor(width)||1),h=Math.max(1,Math.floor(height)||1),b=budget[software?'canvas2d':'webgl'];
  const low=memoryGB>0&&memoryGB<=4;
  // Keep standard-density WebGL aligned to physical pixels: the default framebuffer
  // already has MSAA, and fractional supersampling softens narrow bars at 1x.
  // Within a 4K upper bound, do not replace an existing full-size display with
  // a lower-resolution bitmap solely because the screen is large.
  const baseline=Math.min(8300000,w*h*Math.pow(Math.min(dpr||1,1.65),2));
  const px=low?b.low:software?b.pixels:Math.max(b.pixels,baseline);
  // A small software supersample on a 1x canvas gives subpixel coverage too. Limits are
  // expressed in *pixels*, not CSS width alone, to work on ultrawide and phones.
  const r=Math.min(Math.max(b.min,Math.min(Number.isFinite(dpr)?dpr:1,b.ceil)),
    Math.sqrt(px/(w*h)),Math.min(maxEdge,b.edge)/Math.max(w,h));
  return {ratio:r,width:Math.max(1,Math.floor(w*r)),height:Math.max(1,Math.floor(h*r))};
}
export function displayPlan(w,h,software=false,maxEdge=Infinity){
  return samplePlan(w,h,globalThis.devicePixelRatio||1,software,globalThis.navigator?.deviceMemory||0,maxEdge);
}
// Device scale can change when dragging a window onto another monitor,
// even if the stage's CSS dimensions stay identical.
export function watchDisplayScale(onChange){
  if(!globalThis.matchMedia)return ()=>{};
  let media;
  const bind=()=>{media=matchMedia('(resolution: '+(globalThis.devicePixelRatio||1)+'dppx)');media.addEventListener?.('change',changed);};
  const changed=()=>{media.removeEventListener?.('change',changed);bind();onChange();};
  bind();return ()=>media.removeEventListener?.('change',changed);
}
