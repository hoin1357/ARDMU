import * as T from 'three';
import {drawAtriumDepth} from './atrium-depth.js';
// A self-contained Canvas viewport for phones or embedded browsers without WebGL.
// Uses the same model triangles and controls, with flat color instead of lighting.
export class SoftwareView {
 constructor(){
  this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha:false});
  if(!this.ctx)throw Error('Canvas 2D unavailable');
  this.w=1;this.h=1;this.ratio=1;this.last='';this.cache=new WeakMap();
  this.air='#c4c5bb';this.matrix=new T.Matrix4();
 }
 setPixelRatio(r){this.ratio=Math.min(r,1.20);}
 setSize(w,h){
  this.w=Math.floor(w*this.ratio);this.h=Math.floor(h*this.ratio);
  this.domElement.width=this.w;this.domElement.height=this.h;this.last='';
 }
 setAnimationLoop(next){const tick=()=>{requestAnimationFrame(tick);next();};requestAnimationFrame(tick);}
 prepare(model){
  if(this.cache.has(model))return this.cache.get(model);
  const list=[],p=new T.Vector3();model.updateMatrixWorld(true);
  model.traverse(o=>{
   if(!o.isMesh||!o.visible||!o.geometry?.attributes.position)return;
   const m=o.material;if(!m||Array.isArray(m)||m.opacity<.18)return;
   const a=o.geometry.attributes.position, n=a.count;
   const world=new Float32Array(n*3);for(let i=0;i<n;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);p.toArray(world,3*i);}
   const colors=[], c=m.color||new T.Color(.63,.64,.62);
   for(let i=0;i<8;i++) colors.push('#'+c.clone().multiplyScalar(.49+.081*i).getHexString(T.SRGBColorSpace));
   list.push({world,index:o.geometry.index?.array,n,colors,opacity:m.transparent ? Math.max(.27,Math.min(m.opacity,.82)):1,
    x:new Float32Array(n),y:new Float32Array(n),w:new Float32Array(n),cvx:new Float32Array(n),cvy:new Float32Array(n)});
  });
  this.cache.set(model,list);return list;
 }
 render(scene,camera){
  const model=scene.children.find(c=>!c.isLight&&c.isObject3D);if(!model)return;
  camera.updateMatrixWorld();const m=this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements;
  const key=model.id+';'+m.map(v=>Math.round(v*1e5)).join(',');
  if(key===this.last)return;this.last=key;
  const cx=this.w*.5,cy=this.h*.5,polys=[],near=.03,cut=this.overheadY;
  const {x:cxw,y:cyw,z:czw}=camera.position;
  const depthTest=cut===undefined&&((this.depthFloor==='1h-1f'&&cyw<2.2&&cxw>=43.73&&cxw<=53.35&&czw>=-17.1&&czw<=-7.15)||
   (this.depthFloor==='lib-1f'&&cyw<3.65&&cxw>=23.18&&cxw<=35.30&&czw>=-15.62&&czw<=-8.87));
  const project=(X,Y,Z)=>{const W=m[3]*X+m[7]*Y+m[11]*Z+m[15];return [cx*(1+(m[0]*X+m[4]*Y+m[8]*Z+m[12])/W),cy*(1-(m[1]*X+m[5]*Y+m[9]*Z+m[13])/W)];};
  for(const a of this.prepare(model)){
   const {world,index,n,cvx,cvy,x,y,w}=a;
   for(let i=0;i<n;i++){
    const k=3*i,X=world[k],Y=world[k+1],Z=world[k+2];
    const U=m[0]*X+m[4]*Y+m[8]*Z+m[12],V=m[1]*X+m[5]*Y+m[9]*Z+m[13],W=m[3]*X+m[7]*Y+m[11]*Z+m[15];
    cvx[i]=U;cvy[i]=V;w[i]=W;x[i]=cx*(1+U/W);y[i]=cy*(1-V/W);
   }
   for(let k=0,end=index?.length??n;k+2<end;k+=3){
    const ia=index?index[k]:k,ib=index?index[k+1]:k+1,ic=index?index[k+2]:k+2;
    const wa=w[ia],wb=w[ib],wc=w[ic];if(wa<=near&&wb<=near&&wc<=near)continue;
    let coords,depths;
    if(cut!==undefined&&Math.max(world[3*ia+1],world[3*ib+1],world[3*ic+1])>cut){
     const ids=[ia,ib,ic]; coords=[];
     for(let j=0;j<3;j++){
      const i=ids[j],k=ids[(j+1)%3],a=3*i,d=3*k,ay=world[a+1],dy=world[d+1];
      if(ay<=cut)coords.push(x[i],y[i]);
      if((ay<=cut)!==(dy<=cut)){const t=(cut-ay)/(dy-ay);coords.push(...project(world[a]+t*(world[d]-world[a]),cut,world[a+2]+t*(world[d+2]-world[a+2])));}
     }
     if(coords.length<6)continue;
     let seen=false;for(let z=0;z<coords.length;z+=2)if(coords[z]>=0&&coords[z]<=this.w&&coords[z+1]>=0&&coords[z+1]<=this.h){seen=true;break;}
     if(!seen&&(Math.max(x[ia],x[ib],x[ic])<0||Math.min(x[ia],x[ib],x[ic])>this.w||Math.max(y[ia],y[ib],y[ic])<0||Math.min(y[ia],y[ib],y[ic])>this.h))continue;
    } else if(wa>near&&wb>near&&wc>near){
     if(Math.max(x[ia],x[ib],x[ic])<0||Math.min(x[ia],x[ib],x[ic])>this.w||Math.max(y[ia],y[ib],y[ic])<0||Math.min(y[ia],y[ib],y[ic])>this.h)continue;
     const area=(x[ib]-x[ia])*(y[ic]-y[ia])-(x[ic]-x[ia])*(y[ib]-y[ia]);if(Math.abs(area)<.5)continue;
     coords=[x[ia],y[ia],x[ib],y[ib],x[ic],y[ic]];
     if(depthTest)depths=[1/wa,1/wb,1/wc];
    } else {
     coords=[];if(depthTest)depths=[];const all=[ia,ib,ic];for(let j=0;j<3;j++){
      const u=all[j],v=all[(j+1)%3],qu=w[u],qv=w[v];
      if(qu>near){coords.push(x[u],y[u]);depths?.push(1/qu);}
      if((qu>near)!==(qv>near)){const q=(near-qu)/(qv-qu);coords.push(cx*(1+(cvx[u]+q*(cvx[v]-cvx[u]))/near),cy*(1-(cvy[u]+q*(cvy[v]-cvy[u]))/near));depths?.push(1/near);}
     }
     if(coords.length<6)continue;
    }
    const A=3*ia,B=3*ib,C=3*ic,ux=world[B]-world[A],uy=world[B+1]-world[A+1],uz=world[B+2]-world[A+2],vx=world[C]-world[A],vy=world[C+1]-world[A+1],vz=world[C+2]-world[A+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx, den=Math.hypot(nx,ny,nz)||1;
    const shade=Math.round(2+5*Math.abs((.32*nx+.83*ny+.39*nz)/den));
    polys.push([coords,(wa+wb+wc)/3,a.colors[shade],a.opacity,depths]);
   }
  }
  if(depthTest){drawAtriumDepth(this,polys);return;}
  polys.sort((a,b)=>b[1]-a[1]);const c=this.ctx;c.globalAlpha=1;c.fillStyle=this.air;c.fillRect(0,0,this.w,this.h);
  for(const [v,,color,opacity] of polys){
   c.globalAlpha=opacity;c.fillStyle=color;c.beginPath();c.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.closePath();c.fill();
  }
  c.globalAlpha=1;
 }
}
