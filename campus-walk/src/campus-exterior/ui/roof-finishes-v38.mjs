// Illustrated roof material, not an aerial or street photograph. No modeled equipment.
// A six-metre repeat is anchored along each footprint's longest edge. Three processes
// keep the shape readable from above: sealed coating, laid membrane and folded sheet.
const SIZE=64, TAU=2*Math.PI, wrap=x=>x-Math.floor(x);
const smooth=(a,b,x)=>{const q=Math.max(0,Math.min(1,(x-a)/(b-a)));return q*q*(3-2*q);};
const seam=(p,w)=>1-smooth(.10*w,w,Math.min(wrap(p),1-wrap(p)));
const n2=(u,v)=>.44*Math.cos(TAU*(u*3+v))+.33*Math.sin(TAU*(u-v*2))+.23*Math.sin(TAU*(u*2+v*3));
const micro=(u,v)=>1.55*Math.sin(TAU*(11*u+13*v))+.95*Math.cos(TAU*(19*u-11*v))+.65*Math.sin(TAU*(23*u+8*v));
const byte=x=>Math.max(0,Math.min(255,Math.round(x)));
// All functions are periodic in both coordinates. Tile contains only material qualities;
// roof-to-window lineup, marks, river frontage, and equipment cannot be recovered from colour samples.
function value(k,u,v){
 const n=n2(u,v),grain=micro(u,v);
 if(k===0){ // sealed coating: wide roller passes with sparse expansion joints
   const pass=1.7*Math.cos(TAU*4*v)+.8*Math.cos(TAU*(2*u+4*v));
   return 246+5.8*n+pass+grain-22*seam(v*2,.031)-13*seam(u+.5*Math.floor(2*v),.019);
 }
 if(k===1){ // mineral/membrane: staggered laid strips; narrow joint and sunlit lap
   const course=v*6, stagger=.5*(Math.floor(course)%2), along=u*2+stagger;
   const joint=seam(course,.086), end=seam(along,.035)*(1-joint);
   const edge=seam(course+.071,.069)*(1-joint);
   const shade=.53*Math.sin(TAU*(v+u*2))+.47*Math.cos(TAU*(v*2-u));
   return 244+4.8*n+grain+2.3*Math.cos(TAU*course)+2.1*shade-38*joint+8*edge-22*end;
 }
 // Long narrow standing seams; shallow pan and two slopes catch opposite light.
 const rib=v*12, ribDark=seam(rib,.24),ribLight=seam(rib+.16,.11),
       soft=Math.sin(TAU*(v*2+u))*.8,pan=3.3*Math.cos(TAU*rib);
 return 245+4*n+pan+grain*.50+soft-42*ribDark+10*ribLight-3.1*seam(u,.035);
}
const lin8=Float64Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
const to8=v=>byte(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));
function mipGrey(bytes,n){
 const m=[];while(true){m.push({n,mask:n-1,bytes});if(n===1)return m;
 const k=n/2,next=new Uint8Array(k*k*4);
 for(let y=0;y<k;y++)for(let x=0;x<k;x++){const i=(y*2*n+x*2)*4,j=(y*k+x)*4,mix=(lin8[bytes[i]]+lin8[bytes[i+4]]+lin8[bytes[i+4*n]]+lin8[bytes[i+4*n+4]])*.25;
 const val=to8(mix);next[j]=next[j+1]=next[j+2]=val;next[j+3]=255;
 }bytes=next;n=k;}
}
export function makeRoofFinish(T,k,aniso=1){
 const bytes=new Uint8Array(SIZE*SIZE*4);
 for(let y=0,i=0;y<SIZE;y++)for(let x=0;x<SIZE;x++,i+=4){
   // Prefilter the thin metal ribs at base resolution as well as where physically distant.
   let s=0;for(const dy of [.25,.75])for(const dx of [.25,.75])s+=lin8[byte(value(k,(x+dx)/SIZE,(y+dy)/SIZE))];
   const v=to8(s/4);bytes[i]=bytes[i+1]=bytes[i+2]=v;bytes[i+3]=255;
 }
 const mips=mipGrey(bytes,SIZE),tex=new T.DataTexture(bytes,SIZE,SIZE,T.RGBAFormat);
 tex.name=['주변 지붕 · 도막 재현','주변 지붕 · 시트 재현','주변 지붕 · 접은 금속판 재현'][k];
 tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(8,Math.max(1,aniso));
 tex.mipmaps=mips.map(l=>({data:l.bytes,width:l.n,height:l.n}));tex.generateMipmaps=false;
 tex.userData.dmuContextMips=mips;tex.userData.dmuRoofFinishGain=1/lin8[mips[mips.length-1].bytes[0]];tex.needsUpdate=true;
 return tex;
}
// Software painter already implements perspective-correct, trilinear repeating UVs.
// Cache at most one lookup per distinct base tint. Original measured/model colour is
// carried through the texture rather than being replaced by a generic gray software roof.
const banks=new WeakMap();
export function tintRoofMips(mips,r,g,b){
 let bucket=banks.get(mips);if(!bucket)banks.set(mips,bucket=new Map());
 // Allow calibrated (slightly >1) vertex factors without throwing away the faint tone variation.
 const rr=Math.round(r*2048),gg=Math.round(g*2048),bb=Math.round(b*2048),key=rr+':'+gg+':'+bb;
 let found=bucket.get(key);if(found)return found;
 const palette=new Uint32Array(256);
 for(let i=0;i<256;i++)palette[i]=(0xff000000|to8(rr*lin8[i]/2048)|(to8(gg*lin8[i]/2048)<<8)|(to8(bb*lin8[i]/2048)<<16))>>>0;
 // Filtering before colouring is exact for the linear RGB multiplier until byte rounding.
 found=mips.map(({bytes,n,mask})=>{const p=new Uint32Array(n*n);for(let j=0;j<p.length;j++)p[j]=palette[bytes[4*j]];
 return {n,mask,bytes:new Uint8Array(p.buffer)};});
 bucket.set(key,found);return found;
}
