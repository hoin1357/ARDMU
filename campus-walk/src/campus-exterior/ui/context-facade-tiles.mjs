/** ARDMU context materials. Measured in approximate building metres; not historical photos.
 *  Same pixels feed WebGL's native mipmaps and the software renderer's mip pyramid. */
import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RGBAFormat,RepeatWrapping,SRGBColorSpace} from 'three';
import {drawV38} from './wall-finishes-v38.mjs';
const SIZE=64;
const srgb=(v)=>v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055;
const linear=(v)=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
const linearBytes=Float32Array.from({length:256},(_,x)=>linear(x/255)), byte=(x)=>Math.round(Math.min(255,Math.max(0,x)));
const wrap=x=>x-Math.floor(x), clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const mix=(x,y,w)=>x+(y-x)*w;
const step=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const recipes=[
 // cladding, pane, opening bounds, sill/trim, joint treatment. Shared; no literal layout claim.
 {solid:[184,170,154],glass:[111,123,123],from:.19,to:.81,b:.34,t:.79,trim:9,k:0},
 {solid:[191,175,159],glass:[108,119,119],from:.23,to:.78,b:.28,t:.80,trim:10,k:1},
 {solid:[172,172,164],glass:[105,122,129],from:.15,to:.84,b:.26,t:.78,trim:7,k:2},
 {solid:[192,182,166],glass:[130,136,131],from:.23,to:.78,b:.34,t:.79,trim:7,k:3},
 {solid:[183,183,179],glass:[107,123,132],from:.10,to:.90,b:.27,t:.80,trim:7,k:4},
 {solid:[177,172,161],glass:[177,172,161],from:0,to:0,b:0,t:0,trim:0,k:5},
 {solid:[155,162,163],glass:[155,162,163],from:0,to:0,b:0,t:0,trim:0,k:6}
];
const shadeLUT=new Uint8Array(32*256);
for(let d=0;d<32;d++)for(let a=0;a<256;a++)shadeLUT[d*256+a]=byte(255*srgb(linearBytes[a]*(.73+d/31*.33)));
export const estimateShade=light=>Math.round(clamp((light-.73)/.33,0,1)*31)*256;
export const facadeStyles=31;
function surface(recipe,x,y){
 const {solid,glass,from,to,b,t,trim,k}=recipe;
 // Tile edges agree: board seams and plaster noise are periodic at full tile boundaries.
 const p=x*Math.PI*2,q=y*Math.PI*2,
  bands=Math.sin(2*p+3*q)*.7+Math.sin(4*p+5*q)*.55+Math.cos(3*p-3*q)*.7,
  grain=Math.sin(21*p+19*q)*.7+Math.sin(27*p-17*q)*.6;
 const row=y*(k===1?30:3), hJoint=1-step(Math.min(wrap(row),1-wrap(row)),.006,k===1?.16:.074);
 const col=x*(k===1?11:k===6?7:2)+(k===1?(Math.floor(row)%2)*.5:0);
 const vJoint=1-step(Math.min(wrap(col),1-wrap(col)),.016,.10);
 const fineMat=k===1?(hJoint*.5+vJoint*.30)*9-4:
  k===6?Math.cos(7*p)*5.4-1:
  k===3||k===4?(-(vJoint*.8+hJoint*.6)*8+1):k===5?(-hJoint*5+Math.cos(2*p+3*q)*1.9):(-hJoint*4+Math.sin(p-q)*1.1);
 const sill=(1-step(Math.abs(y-.016),.009,.029))*(k<5?4:1);
 const border=Math.min(x-from,to-x,y-b,t-y);
 const pane=k<5?step(border,.013,.034):0;
 const frame=k<5?step(border,-.015,.003)*(1-step(border,.018,.043)):0;
 const edge=k<5?step(Math.min(x-from+.022,to+.022-x),0,.02)*(1-step(Math.abs(y-b+.020),0,.035)):0;
 const beam=(1-step(Math.abs(x-.5),.008,.018))*(k===4?.8:.55);
 const glassTint=(y-b)/Math.max(t-b,.1)*8-2+2.4*Math.sin(4*p)+5*Math.cos(q*1.8)+beam*27;
 return solid.map((v,i)=>byte(mix(v+fineMat+bands+grain-sill,glass[i]+glassTint,pane)+(edge*.60-frame)*trim));
}
function pyramid(rgba){let n=Math.sqrt(rgba.length/4),src=rgba,mips=[];
 while(true){
  mips.push({n,mask:n-1,bytes:src});
  if(n===1)return mips;
  const nn=n>>1,dst=new Uint8Array(nn*nn*4);
  for(let y=0;y<nn;y++)for(let x=0;x<nn;x++){
   let i=(y*nn+x)*4,j=(y*2*n+x*2)*4;
   for(let c=0;c<3;c++)dst[i+c]=byte(255*srgb(.25*(linearBytes[src[j+c]]+linearBytes[src[j+c+4]]+linearBytes[src[j+c+n*4]]+linearBytes[src[j+c+n*4+4]])));
   dst[i+3]=255;
  }
  src=dst;n=nn;
 }
}
export function makeFacadeTile(kind,anisotropy=1){
 const n=kind===6?64:128,rgba=new Uint8Array(n*n*4),r=recipes[kind];
 if(kind!==6)drawV38(kind,n,rgba);else
 for(let y=0,i=0;y<SIZE;y++)for(let x=0;x<SIZE;x++,i+=4){let [a,b,c]=surface(r,(x+.5)/SIZE,(y+.5)/SIZE);rgba[i]=a;rgba[i+1]=b;rgba[i+2]=c;rgba[i+3]=255;}
 const mips=pyramid(rgba),map=new DataTexture(rgba,n,n,RGBAFormat);
 map.name='Illustrative off-campus wall texture '+kind;map.colorSpace=SRGBColorSpace;
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
 map.wrapS=map.wrapT=RepeatWrapping;map.anisotropy=clamp(anisotropy,1,4);
 // GPU and Canvas use the same explicitly prefiltered pixels, not artist-dependent mip generation.
 map.mipmaps=mips.map(({bytes,n})=>({data:bytes,width:n,height:n}));map.generateMipmaps=false;map.needsUpdate=true;
 map.userData.dmuContextMips=mips; return map;
}
function lerpS(a,b,w){return a+(b-a)*w;}
function tap4({bytes,n,mask},u,v,out){
 const x=u*n-.5,y=v*n-.5,xi=Math.floor(x),yi=Math.floor(y),tx=x-xi,ty=y-yi,s=xi&mask,t=yi&mask;
 const row=t*n,k0=(row+s)*4,k1=(row+((s+1)&mask))*4, row2=((t+1)&mask)*n,k2=(row2+s)*4,k3=(row2+((s+1)&mask))*4;
 for(let ch=0;ch<3;ch++)out[ch]=lerpS(lerpS(bytes[k0+ch],bytes[k1+ch],tx),lerpS(bytes[k2+ch],bytes[k3+ch],tx),ty);
}
/** Separate selected-wall raster; no texture branches for ordinary faces in the pixel loop.
 * base geometry has already been replaced, not overlapped. d is reciprocal camera-space depth. */
export function rasterFacade(zb,px,w,h,tex,shade,
  ax,ay,da,au,av,bx,by,db,bu,bv,cx,cy,dc,cu,cv){
 const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
 const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
 if(x0>x1||y0>y1)return;
 const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<.12)return;
 if(tex[0].letters&&!tex[0].doubleSided&&det>0)return;
 const inv=1/det,ux=(by-cy)*inv,vx=(cy-ay)*inv,uy=(cx-bx)*inv,vy=(ax-cx)*inv;
 au*=da;av*=da;bu*=db;bv*=db;cu*=dc;cv*=dc;
 const ad=da-dc,bd=db-dc,tu=au-cu,su=bu-cu,tv=av-cv,sv=bv-cv,duX=tu*ux+su*vx,duY=tu*uy+su*vy,dvX=tv*ux+sv*vx,dvY=tv*uy+sv*vy,ddX=ad*ux+bd*vx,ddY=ad*uy+bd*vy;
 let ur=ux*(x0+.5-cx)+uy*(y0+.5-cy),vr=vx*(x0+.5-cx)+vy*(y0+.5-cy);
 // Conservative derivatives analogous to GPU implicit LOD. Use continuous blend
 // of adjacent levels; only compute for visible pixels. Clamp last mip cleanly.
 const last=tex.length-1, baseSize=tex[0].n, rgb=[0,0,0],rgb2=[0,0,0];
 for(let y=y0;y<=y1;y++,ur+=uy,vr+=vy){let u0=ur,v0=vr;
  for(let x=x0,i=y*w+x0;x<=x1;x++,i++,u0+=ux,v0+=vx){
   if(u0<-.00001||v0<-.00001||u0+v0>1.00001)continue;
   const d=dc+u0*ad+v0*bd;if(d<zb[i])continue;
   // Perspective-correct UV and projected texel footprint.
   const r=1/d,u=(cu+u0*tu+v0*su)*r,v=(cv+u0*tv+v0*sv)*r;
   if(tex[0].letters){
    const {bytes,n}=tex[0],j=(Math.floor(v*n)*n+Math.floor(u*n))*4;
    if(bytes[j+3]<102)continue;
    px[i]=0xff000000|(bytes[j+2]<<16)|(bytes[j+1]<<8)|bytes[j];
    zb[i]=d;continue;
   }
   const size=baseSize*r*Math.max(Math.abs(duX-u*ddX),Math.abs(duY-u*ddY),Math.abs(dvX-v*ddX),Math.abs(dvY-v*ddY));
   if(size>=baseSize){const a=tex[last].bytes;px[i]=0xff000000|(shadeLUT[shade+a[2]]<<16)|(shadeLUT[shade+a[1]]<<8)|shadeLUT[shade+a[0]];}
   else{const l=size<1?0:Math.log2(size),m=Math.floor(l),f=l-m;
    tap4(tex[m],u,v,rgb);
    if(f>0){tap4(tex[m+1],u,v,rgb2);for(let j=0;j<3;j++)rgb[j]=lerpS(rgb[j],rgb2[j],f);}
    px[i]=0xff000000|(shadeLUT[shade+Math.round(rgb[2])]<<16)|(shadeLUT[shade+Math.round(rgb[1])]<<8)|shadeLUT[shade+Math.round(rgb[0])];
   }
   zb[i]=d;
  }
 }
}
