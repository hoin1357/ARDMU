// Use the viewer's own context so the home page never needs to start WebGL.
export function initialQuality(gl){
  let saved=new URLSearchParams(location.search).get('quality');
  if(!saved)try{saved=localStorage.getItem('dmu-graphics');}catch{}
  if(saved==='pc'||saved==='low')return saved;
  if(!gl||matchMedia('(pointer:coarse)').matches||navigator.deviceMemory<=4)return 'low';
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  const gpu=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'';
  return /Intel.*(?:U?HD Graphics|Iris Plus)|SwiftShader|llvmpipe/i.test(gpu)?'low':'pc';
}

// Settled views get the larger pixel budget on integrated GPUs.
export function samplePlan(width,height,dpr=1,software=false,maxEdge=Infinity,low=false,detail=false){
  const w=Math.max(1,Math.floor(width)||1),h=Math.max(1,Math.floor(height)||1);
  const native=Number.isFinite(dpr)&&dpr>0?dpr:1;
  // The software rasterizer has no MSAA. Keep its supersampling on 1x displays.
  const pixels=detail?1920*1080:960*540;
  const scale=low?Math.min(native,detail?2:1.25,Math.sqrt(pixels/(w*h))):software?Math.max(1.3,native):native;
  const ratio=Math.min(scale,maxEdge/Math.max(w,h));
  return {ratio,width:Math.max(1,Math.floor(w*ratio)),height:Math.max(1,Math.floor(h*ratio))};
}
export function displayPlan(w,h,software=false,maxEdge=Infinity,low=false,detail=false){
  return samplePlan(w,h,globalThis.devicePixelRatio||1,software,maxEdge,low,detail);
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
