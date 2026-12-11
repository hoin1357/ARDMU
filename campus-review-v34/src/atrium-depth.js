// The Hall 1 atrium is visible almost edge-on. Paint-order triangles can
// show rooms through its opaque walls. Depth-test the phone fallback here.
export function drawAtriumDepth(view, polys) {
 const w=Math.min(660,view.w),h=Math.max(1,Math.round(w*view.h/view.w));
 const stage=view.depthCanvas??=document.createElement('canvas');
 if(stage.width!==w)stage.width=w;
 if(stage.height!==h)stage.height=h;
 const ctx=stage.getContext('2d'),img=ctx.createImageData(w,h),data=img.data;
 const depth=new Float32Array(w*h);
 const air=parseInt(view.air.slice(1),16), colors=new Uint32Array(data.buffer);
 const packed=(red,green,blue)=>(0xff000000|(blue<<16)|(green<<8)|red)>>>0;
 colors.fill(packed(air>>16,(air>>8)&255,air&255));
 const fx=w/view.w,fy=h/view.h;
 function draw(poly,transparent){
  const [v,,hex,opacity,d]=poly;
  if(!d)return;
  const rgb=parseInt(hex.slice(1),16), r=rgb>>16,g=(rgb>>8)&255,b=rgb&255;
  const color=packed(r,g,b), ax=v[0]*fx,ay=v[1]*fy, da=d[0];
  for(let j=1;j<d.length-1;j++){
   const bx=v[j*2]*fx,by=v[j*2+1]*fy, db=d[j],cx=v[(j+1)*2]*fx,cy=v[(j+1)*2+1]*fy, dc=d[j+1];
   const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
   if(!Number.isFinite(det)||Math.abs(det)<.01)continue;
   const left=Math.max(0,Math.floor(Math.min(ax,bx,cx))),right=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)));
   const top=Math.max(0,Math.floor(Math.min(ay,by,cy))),bottom=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
   const udx=(by-cy)/det,vdx=(cy-ay)/det,udy=(cx-bx)/det,vdy=(ax-cx)/det;
   for(let y=top;y<=bottom;y++){
    const a0=udx*(left+.5-cx)+udy*(y+.5-cy),b0=vdx*(left+.5-cx)+vdy*(y+.5-cy);
    for(let x=left,i=y*w+left,u=a0,v=b0;x<=right;x++,i++,u+=udx,v+=vdx){
     if(u<-.000001||v<-.000001||u+v>1.000001)continue;
     const z=dc+u*(da-dc)+v*(db-dc);
     if(z<=depth[i]+.00002)continue;
     if(!transparent){depth[i]=z;colors[i]=color;}
     else {
      const f=1-opacity,old=colors[i];
      colors[i]=packed(Math.round((old&255)*f+r*opacity),Math.round(((old>>>8)&255)*f+g*opacity),Math.round(((old>>>16)&255)*f+b*opacity));
     }
    }
   }
  }
 }
 for(const p of polys)if(p[3]===1)draw(p,false);
 const transparent=polys.filter(p=>p[3]<1).sort((a,b)=>b[1]-a[1]);
 for(const p of transparent)draw(p,true);
 ctx.putImageData(img,0,0);view.ctx.globalAlpha=1;
 view.ctx.drawImage(stage,0,0,view.w,view.h);
}
