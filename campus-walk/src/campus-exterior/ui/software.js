import {drawHall6FieldNet} from './field-net-canvas-v40.mjs';
// Software orbit view: use actual model triangles, normals and vertex colors.
// Reuses the mobile interior viewer's projection / reciprocal depth-buffer approach,
// adapted to a whole exterior: precompute face colors, frustum-cull meshes, render on change.
import {Color, DoubleSide, Matrix4, Sphere, Vector3, Frustum} from 'three';
import {estimateShade,rasterFacade} from './context-facade-tiles.mjs';
import {displayPlan} from './zoom-quality.js';
import {tintRoofMips} from './roof-finishes-v38.mjs';
const pack=(r,g,b)=>(0xff000000|(b<<16)|(g<<8)|r)>>>0;
const byte=v=>Math.min(255,Math.max(0,Math.round(255*(v<.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055))));
const sky=pack(231,238,235);
export class SoftwareOrbit{
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d',{alpha:false});if(!this.ctx)throw Error('Canvas 2D unavailable');this.mv=new Matrix4;this.fr=new Frustum;this.parts=[];}
 setSize(w,h,low=false){const p=displayPlan(w,h,true,Infinity,low);if(this.w===p.width&&this.h===p.height)return;this.w=p.width;this.h=p.height;this.domElement.width=this.w;this.domElement.height=this.h;this.img=this.ctx.createImageData(this.w,this.h);this.px=new Uint32Array(this.img.data.buffer);this.saved=null;this.depth=new Float32Array(this.w*this.h);this.glassDepth=new Float32Array(this.w*this.h);this.glassColor=new Uint32Array(this.w*this.h);}
 prepare(model){
  model.updateMatrixWorld(true);this.fieldNets=[];this.parts=[];this.moving=[];this.saved=null;this.doorParts=new Map();this.vec=new Vector3();let max=0;
  model.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;
    if(o.userData.dmuTrunkRange)return; // Parent already supplies the full index in software mode.
   if(o.userData.dmuVerifiedFieldNet){this.fieldNets.push(o);return;}
   const count=o.isInstancedMesh?o.count:1;
   for(let ii=0;ii<count;ii++){
    const a=o.geometry.attributes.position, baked=o.geometry.attributes.softwareColor,col=baked||o.geometry.attributes.color, idx=o.geometry.index?.array, faceN=Math.floor((idx?.length??a.count)/3);if(!faceN)continue;
    let mw=o.matrixWorld;if(o.isInstancedMesh){const iM=new Matrix4();o.getMatrixAt(ii,iM);mw=iM.premultiply(o.matrixWorld);}
    const geom=o.geometry, wpos=new Float32Array(a.count*3), faceColor=new Uint32Array(faceN),v=new Vector3(), mats=Array.isArray(o.material)?o.material:[o.material], matDefault=mats[0];if(!matDefault)continue;
    for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(mw);v.toArray(wpos,3*i);}
    let tex=(o.userData.dmuContextWallsInferred||o.userData.dmuRoofPhotoAtlas||o.userData.dmuRoofIllustratedV38||o.userData.dmuRiverAtlas||o.userData.dmuPlazaPavers||o.userData.dmuCampusMasonryV42)?matDefault.map?.userData.dmuContextMips:null;
    if(o.userData.dmuLettering&&(matDefault.map?.image?.getContext||matDefault.map?.image instanceof ImageData)){
     const image=matDefault.map.image,n=image.width;
     const bytes=matDefault.map.userData.dmuInkPixels??=image.data??image.getContext('2d').getImageData(0,0,n,n).data;
     tex=[{n,bytes,letters:true,doubleSided:matDefault.side===DoubleSide}];
    }
    const tile=tex&&geom.attributes.uv?{tex,uv:geom.attributes.uv.array,light:new Uint16Array(faceN),perFace:o.userData.dmuRoofIllustratedV38?new Array(faceN):null}:null;
    const ranges=Array.isArray(o.material)?geom.groups:[{start:0,count:faceN*3,materialIndex:0}];
    for(const rg of ranges){
     const mat=mats[rg.materialIndex]||matDefault;if(mat.visible===false||mat.opacity<.08)continue;
     const mc=mat.color||new Color(.65,.65,.65);
     for(let k=Math.floor(rg.start/3),end=Math.min(faceN,Math.floor((rg.start+rg.count)/3));k<end;k++){
      const ix=k*3,A=idx?idx[ix]:ix,B=idx?idx[ix+1]:ix+1,C=idx?idx[ix+2]:ix+2;
      if(A===B||B===C||A===C)continue;
      const
       i=A*3,j=B*3,l=C*3,ux=wpos[j]-wpos[i],uy=wpos[j+1]-wpos[i+1],uz=wpos[j+2]-wpos[i+2],vx=wpos[l]-wpos[i],vy=wpos[l+1]-wpos[i+1],vz=wpos[l+2]-wpos[i+2],
       nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,n=Math.sqrt(nx*nx+ny*ny+nz*nz)||1,
       light=.73+.33*Math.max(0,(-.32*nx+.83*ny+.45*nz)/n);
      let r=mc.r,g=mc.g,b=mc.b;
      if(col&&(baked||mat.vertexColors)){r*=(col.getX(A)+col.getX(B)+col.getX(C))/3;g*=(col.getY(A)+col.getY(B)+col.getY(C))/3;b*=(col.getZ(A)+col.getZ(B)+col.getZ(C))/3;}
      if(tile){tile.light[k]=estimateShade(light);if(tile.perFace)tile.perFace[k]=tintRoofMips(tex,r,g,b);}
      faceColor[k]=pack(byte(r*light),byte(g*light),byte(b*light));
     }
    }
    if(!geom.boundingSphere)geom.computeBoundingSphere();const sphere=new Sphere().copy(geom.boundingSphere).applyMatrix4(mw);
    let owner=o;
    while(owner&&!owner.userData.dmuMovingDoor&&!owner.userData.dmuLiftCar)owner=owner.parent;
    let floor=o;while(floor&&!floor.userData.dmuFloor&&!floor.name.startsWith('DMU_FLOOR_'))floor=floor.parent;
    const part={floor,dynamicVisibility:o.userData.dmuViewVisibility?o:null,p:wpos,idx,tile,faceColor,sphere,n:a.count,alpha:((owner||floor?.userData?.dmuFloor||o.userData.dmuGlass)&&matDefault.transparent||/(?:sideglass|frontglass)/.test(o.name))?Math.round((matDefault.opacity??1)*255):255};(owner?this.moving:this.parts).push(part);max=Math.max(max,a.count);
    if(owner){
     const car=owner.userData.dmuLiftLeaf?owner.parent.parent:owner;
     if(car?.userData.dmuLiftCar){part.dynamicVisibility=car;part.floor=null;}
     const records=this.doorParts.get(owner)||[];this.doorParts.set(owner,records);
     const extra=o.isInstancedMesh?new Matrix4():null;if(extra)o.getMatrixAt(ii,extra);
     records.push({part,mesh:o,points:a,instance:extra,world:new Matrix4()});
    }
   }
  });
  this.sx=new Float32Array(max);this.sy=new Float32Array(max);this.si=new Float32Array(max);
 }
 // Only the moving leaf's vertices get updated, never rebake the campus.
 updateDoors(nodes){
  for(const node of nodes)for(const {part,mesh,points,instance,world} of this.doorParts?.get(node)||[]){
   world.copy(mesh.matrixWorld);if(instance)world.multiply(instance);
   for(let i=0;i<points.count;i++)this.vec.fromBufferAttribute(points,i).applyMatrix4(world).toArray(part.p,i*3);
   part.sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(world);
  }
 }
 render(scene,cam,eligible=false){
  if(!this.px)return;const w=this.w,h=this.h,hw=w*.5,hh=h*.5,px=this.px,zb=this.depth,xx=this.sx,yy=this.sy,ii=this.si;
  cam.updateMatrixWorld();this.mv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);const m=this.mv.elements;this.fr.setFromProjectionMatrix(this.mv);
  const glassZ=this.glassDepth,glassPixels=this.glassColor;let alpha=255,usedGlass=false;
  const hit=eligible&&this.saved?.valid&&this.saved.vp.equals(this.mv)&&this.saved.walk===!!cam.userData.walk;
  if(hit){const s=this.saved;px.set(s.px);zb.set(s.z);usedGlass=s.hasGlass;if(usedGlass){glassZ.set(s.gz);glassPixels.set(s.gc);}else glassZ.fill(0);}
  else{px.fill(sky);zb.fill(0);glassZ.fill(0);if(this.saved)this.saved.valid=false;}
  function draw(c,ax,ay,da,bx,by,db,cx,cy,dc){
   const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),right=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5)),top=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),bottom=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
   if(left>right||top>bottom)return;
   const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<.12)return;
   const inv=1/det,ux=(by-cy)*inv,vx=(cy-ay)*inv,uy=(cx-bx)*inv,vy=(ax-cx)*inv;
   let ur=ux*(left+.5-cx)+uy*(top+.5-cy),vr=vx*(left+.5-cx)+vy*(top+.5-cy);
   if((right-left+1)*(bottom-top+1)>700){
    // Solve the 3 edge inequalities once per scanline. Very large oblique walls
    // otherwise visit thousands of edge-box pixels that cannot hit the face.
    const wx=-(ux+vx),iu=ux?1/ux:0,iv=vx?1/vx:0,iw=wx?1/wx:0,du=da-dc,dv=db-dc,dd=ux*du+vx*dv,e=-.00001;
    for(let y=top;y<=bottom;y++,ur+=uy,vr+=vy){
     let l=0,r=right-left,wr=1-ur-vr;
     if(ux>0)l=Math.max(l,Math.ceil((e-ur)*iu));else if(ux<0)r=Math.min(r,Math.floor((e-ur)*iu));else if(ur<e)continue;
     if(vx>0)l=Math.max(l,Math.ceil((e-vr)*iv));else if(vx<0)r=Math.min(r,Math.floor((e-vr)*iv));else if(vr<e)continue;
     if(wx>0)l=Math.max(l,Math.ceil((e-wr)*iw));else if(wx<0)r=Math.min(r,Math.floor((e-wr)*iw));else if(wr<e)continue;
     if(l>r)continue;
     let d=dc+(ur+ux*l)*du+(vr+vx*l)*dv,i=y*w+left+l,end=i+r-l;
     if(alpha===255){for(;i<=end;i++,d+=dd)if(d>=zb[i]){zb[i]=d;px[i]=c;}}
     else{const fg=(c&0xffffff)|(alpha<<24);for(;i<=end;i++,d+=dd)if(d>=glassZ[i]){glassZ[i]=d;glassPixels[i]=fg;}}
    }
    return;
   }
   for(let y=top;y<=bottom;y++,ur+=uy,vr+=vy){let u=ur,v=vr;
    for(let x=left,i=y*w+left;x<=right;x++,i++,u+=ux,v+=vx){if(u<-.00001||v<-.00001||u+v>1.00001)continue;const d=dc+u*(da-dc)+v*(db-dc);if(alpha===255){if(d>=zb[i]){zb[i]=d;px[i]=c;}}else if(d>=glassZ[i]){glassZ[i]=d;glassPixels[i]=(c&0xffffff)|(alpha<<24);}}
   }
  }
  const near=cam.near+1e-5;
  const pass=parts=>{for(const part of parts){if(part.floor?.visible===false||part.dynamicVisibility?.visible===false||!this.fr.intersectsSphere(part.sphere))continue;
   const {p,idx,faceColor,n,tile}=part;alpha=part.alpha;usedGlass=usedGlass||alpha<255;
   // The campus plan has constant W and linear depth. Its clip range encloses the whole model.
   if(cam.isOrthographicCamera){
    for(let j=0,k=0;j<n;j++,k+=3){
     const X=p[k],Y=p[k+1],Z=p[k+2];
     ii[j]=1-(m[2]*X+m[6]*Y+m[10]*Z+m[14]);
     xx[j]=hw*(1+m[0]*X+m[4]*Y+m[8]*Z+m[12]);
     yy[j]=hh*(1-m[1]*X-m[5]*Y-m[9]*Z-m[13]);
    }
   }else for(let j=0,k=0;j<n;j++,k+=3){const X=p[k],Y=p[k+1],Z=p[k+2],W=m[3]*X+m[7]*Y+m[11]*Z+m[15];if(W<=near){ii[j]=0;continue;}const q=1/W;ii[j]=q;xx[j]=hw*(1+(m[0]*X+m[4]*Y+m[8]*Z+m[12])*q);yy[j]=hh*(1-(m[1]*X+m[5]*Y+m[9]*Z+m[13])*q);}
   const hom=i=>{const k=i*3,X=p[k],Y=p[k+1],Z=p[k+2],v=[m[0]*X+m[4]*Y+m[8]*Z+m[12],m[1]*X+m[5]*Y+m[9]*Z+m[13],m[3]*X+m[7]*Y+m[11]*Z+m[15]];if(tile)v.push(tile.uv[2*i],tile.uv[2*i+1]);return v;};
   const pxpt=v=>{const p=[hw*(1+v[0]/v[2]),hh*(1-v[1]/v[2]),1/v[2]];if(tile)p.push(v[3],v[4]);return p;};
   for(let k=0;k<faceColor.length;k++){
    const c=faceColor[k];if(c===0)continue;const t=k*3,a=idx?idx[t]:t,b=idx?idx[t+1]:t+1,j=idx?idx[t+2]:t+2;
    const da=ii[a],db=ii[b],dc=ii[j];
    if(da&&db&&dc){
     if(tile){const uv=tile.uv;rasterFacade(zb,px,w,h,tile.perFace?.[k]||tile.tex,tile.light[k],
       xx[a],yy[a],da,uv[a*2],uv[a*2+1],xx[b],yy[b],db,uv[b*2],uv[b*2+1],xx[j],yy[j],dc,uv[j*2],uv[j*2+1]);}
     else draw(c,xx[a],yy[a],da,xx[b],yy[b],db,xx[j],yy[j],dc);
     continue;
    }
    // Close orbit and first-person cameras both straddle walls or paving.
    // Clip through the near plane instead of dropping the whole face.
    if(!(da||db||dc))continue;
    const src=[hom(a),hom(b),hom(j)],clipped=[];
    let old=src[2];
    for(const v of src){
     if((old[2]>=near)!==(v[2]>=near)){const u=(near-old[2])/(v[2]-old[2]);const p=[old[0]+u*(v[0]-old[0]),old[1]+u*(v[1]-old[1]),near];if(tile)p.push(old[3]+u*(v[3]-old[3]),old[4]+u*(v[4]-old[4]));clipped.push(pxpt(p));}
     if(v[2]>=near)clipped.push(pxpt(v));old=v;
    }
    for(let q=1;q+1<clipped.length;q++){
     if(tile)rasterFacade(zb,px,w,h,tile.perFace?.[k]||tile.tex,tile.light[k],...clipped[0],...clipped[q],...clipped[q+1]);
     else draw(c,...clipped[0],...clipped[q],...clipped[q+1]);
    }
   }
  }
  };
  if(!hit){
   pass(this.parts);
   if(eligible){
    const s=this.saved||(this.saved={vp:new Matrix4(),px:new Uint32Array(px.length),z:new Float32Array(zb.length),gz:new Float32Array(zb.length),gc:new Uint32Array(zb.length)});
    s.px.set(px);s.z.set(zb);s.hasGlass=usedGlass;if(usedGlass){s.gz.set(glassZ);s.gc.set(glassPixels);}
    s.vp.copy(this.mv);s.walk=!!cam.userData.walk;s.valid=true;
   }
  }
  pass(this.moving);
  // Blend the nearest verified 7H entry pane in front of the opaque frame
  // and dark reveal. Other campus batches retain their previous appearance.
  if(usedGlass)for(let i=0;i<px.length;i++)if(glassZ[i]>zb[i]+1e-5){
   const bg=px[i],fg=glassPixels[i],a=(fg>>>24)/255,b=1-a;
   px[i]=pack(Math.round((bg&255)*b+(fg&255)*a),Math.round(((bg>>>8)&255)*b+((fg>>>8)&255)*a),Math.round(((bg>>>16)&255)*b+((fg>>>16)&255)*a));
  }
  drawHall6FieldNet(this.fieldNets,cam,this.mv,zb,px,glassZ,glassPixels,w,h);
  this.ctx.putImageData(this.img,0,0);
 }
}
