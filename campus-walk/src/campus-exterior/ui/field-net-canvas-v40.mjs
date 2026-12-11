// Four transparent pitch-edge triangles. Draw after regular opaque and glass
// compositing; never add a new opaque surface to the depth buffer.
import {Matrix4,Vector4} from 'three';
import {netMips} from './field-net-v40.mjs';
const blend=(a,b,t)=>a+(b-a)*t;
function sample(level,u,v){const {w,h,data}=level,xx=u*w-.5,yy=v*h-.5,x=Math.floor(xx),y=Math.floor(yy),fx=xx-x,fy=yy-y,mx=w-1,my=h-1,n0=(y&my)*w,n1=((y+1)&my)*w;
 return blend(blend(data[n0+(x&mx)],data[n0+((x+1)&mx)],fx),blend(data[n1+(x&mx)],data[n1+((x+1)&mx)],fx),fy);}
function raster(width,height,depth,px,glassZ,glassPx,A,B,C){
 const [ax,ay,da,ua,va]=A,[bx,by,db,ub,vb]=B,[cx,cy,dc,uc,vc]=C;
 const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<.12)return;
 const L=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),R=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)-.5)),T=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),Btm=Math.min(height-1,Math.floor(Math.max(ay,by,cy)-.5));if(L>R||T>Btm)return;
 const inv=1/det,ux=(by-cy)*inv,vx=(cy-ay)*inv,uy=(cx-bx)*inv,vy=(ax-cx)*inv,du=da-dc,dv=db-dc;
 const au=ua*da-uc*dc,bu=ub*db-uc*dc,av=va*da-vc*dc,bv=vb*db-vc*dc,dx=ux*du+vx*dv,dy=uy*du+vy*dv,nux=ux*au+vx*bu,nuy=uy*au+vy*bu,nvx=ux*av+vx*bv,nvy=uy*av+vy*bv,ls=netMips(),max=ls.length-1;
 for(let y=T;y<=Btm;y++){
  let s=ux*(L+.5-cx)+uy*(y+.5-cy),t=vx*(L+.5-cx)+vy*(y+.5-cy),i=y*width+L;
  for(let x=L;x<=R;x++,i++,s+=ux,t+=vx){
   if(s<0||t<0||s+t>=1)continue;
   const d=dc+s*du+t*dv;if(d<=depth[i]+.0000001)continue;
   const u=(uc*dc+s*au+t*bu)/d,v=(vc*dc+s*av+t*bv)/d;
   const foot=Math.max(Math.abs(nux-u*dx)*128,Math.abs(nuy-u*dy)*128,Math.abs(nvx-v*dx)*64,Math.abs(nvy-v*dy)*64)/d;
   const lod=Math.min(max,Math.max(0,Math.log2(foot||1))),k=Math.floor(lod);
   const coverage=k===max?ls[max].data[0]:blend(sample(ls[k],u,v),sample(ls[k+1],u,v),lod-k);
   let a=coverage/255;
   if(glassZ[i]>d&&glassZ[i]>depth[i]+1e-5)a*=1-(glassPx[i]>>>24)/255;
   if(a<.002)continue;const P=px[i],b=1-a;
   px[i]=(0xff000000|(Math.round(((P>>>16)&255)*b+45*a)<<16)|(Math.round(((P>>>8)&255)*b+49*a)<<8)|Math.round((P&255)*b+48*a))>>>0;
  }
 }
}
const localVP=new Matrix4,v4=new Vector4;
export function drawHall6FieldNet(meshes,camera,VP,depth,colors,glassZ,glassPx,w,h){if(!meshes?.length)return;
 const near=camera.near+1e-5;
 for(const mesh of meshes){if(!mesh.visible)continue;
  const g=mesh.geometry,p=g.attributes.position,uv=g.attributes.uv,idx=g.index.array,verts=[];
  localVP.multiplyMatrices(VP,mesh.matrixWorld);
  for(let i=0;i<p.count;i++){v4.set(p.getX(i),p.getY(i),p.getZ(i),1).applyMatrix4(localVP);verts.push([v4.x,v4.y,v4.w,uv.getX(i),uv.getY(i)]);}
  const project=v=>[w*.5*(1+v[0]/v[2]),h*.5*(1-v[1]/v[2]),1/v[2],v[3],v[4]];
  for(let i=0;i<idx.length;i+=3){const poly=[verts[idx[i]],verts[idx[i+1]],verts[idx[i+2]]],cl=[];let old=poly[2];
   for(const v of poly){if((old[2]>=near)!==(v[2]>=near)){const t=(near-old[2])/(v[2]-old[2]);cl.push(project(old.map((x,k)=>blend(x,v[k],t))));}if(v[2]>=near)cl.push(project(v));old=v;}
   for(let k=1;k+1<cl.length;k++)raster(w,h,depth,colors,glassZ,glassPx,cl[0],cl[k],cl[k+1]);
  }
 }
}
