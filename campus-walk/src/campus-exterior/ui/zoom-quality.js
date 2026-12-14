// Keep the drawing buffer stable across camera updates and door animation.
export function samplePlan(width,height,dpr=1,software=false,maxEdge=Infinity){
  const w=Math.max(1,Math.floor(width)||1),h=Math.max(1,Math.floor(height)||1);
  const native=Number.isFinite(dpr)&&dpr>0?dpr:1;
  // The software rasterizer has no MSAA. Keep its supersampling on 1x displays.
  const ratio=Math.min(software?Math.max(1.3,native):native,maxEdge/Math.max(w,h));
  return {ratio,width:Math.max(1,Math.floor(w*ratio)),height:Math.max(1,Math.floor(h*ratio))};
}
export function displayPlan(w,h,software=false,maxEdge=Infinity){
  return samplePlan(w,h,globalThis.devicePixelRatio||1,software,maxEdge);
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
export function renderLimit(renderer){
  const gl=renderer.getContext();
  return Math.min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
}
