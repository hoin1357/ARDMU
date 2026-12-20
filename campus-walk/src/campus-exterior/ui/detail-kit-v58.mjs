import {BoxGeometry,CanvasTexture,Color,Float32BufferAttribute,Group,ImageLoader,Matrix4,Mesh,MeshBasicMaterial,MeshStandardMaterial,PlaneGeometry,SRGBColorSpace,Texture} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {streetLettering} from './street-lettering.mjs';
import {legacyIOS,staticPixels} from './ios-compat.js';

// On older iPhones, load indoor prints only when they first come into view.
// Keep the map bound from the start so loading a print needs no shader change.
export function printMaterial(url,options={},anisotropy=4){
 const map=new Texture();
 map.colorSpace=SRGBColorSpace;map.anisotropy=anisotropy;
 const material=new MeshBasicMaterial({...options,map});
 function load(scene){
  new ImageLoader().load(url,image=>{
   map.image=image;map.needsUpdate=true;
   scene?.dispatchEvent({type:'printready'});
  });
 }
 if(legacyIOS)material.onBeforeRender=(_renderer,scene)=>{
  delete material.onBeforeRender;
  load(scene);
 };
 else load();
 return material;
}

// The cases face local +X. Reuse the same print on the club door.
const posterSheet=new PlaneGeometry(.65,.65*1280/1019).rotateY(Math.PI/2);
let posterMaterial;
export function levelUpPoster(group,x,y,z){
 posterMaterial??=printMaterial('ccc-level-up.jpg');
 const print=new Mesh(posterSheet,posterMaterial);
 print.name='CCC · 너의 다음 레벨업';
 print.userData.dmuLettering=true;
 print.position.set(x,y,z);
 group.add(print);
 return print;
}

// V14, V09 and P16/P72/P75. One 1024px sheet for three halls. Coordinates
// refer to the artwork inside each gutter, measured from the top left.
const prints={
 valley:[0,0,320,448],layers:[328,0,320,448],recruit:[656,0,320,448],
 gifts:[0,456,320,236],light:[328,456,220,302],dark:[556,456,220,302],
 purple:[784,456,220,302],event:[0,768,320,246],guide:[328,768,166,236],
 note:[502,768,166,236],flags:[676,768,340,246],bands:[328,135,320,234]
};
let bulletinMaterial;
export function bulletins(group,items){
 bulletinMaterial??=printMaterial('bulletins-v70.webp');
 const sheets=items.map(([key,x,y,z,yaw,w,h])=>{
  const [u,v,W,H]=prints[key];
  const g=new PlaneGeometry(w,h??w*H/W).rotateY(yaw).translate(x,y,z);
  const uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)
   uv.setXY(i,(u+1+uv.getX(i)*(W-2))/1024,1-(v+1+(1-uv.getY(i))*(H-2))/1024);
  return g;
 });
 const board=new Mesh(mergeGeometries(sheets),bulletinMaterial);
 board.name='DMU · Campus bulletins';
 board.userData.dmuLettering=true;
 group.add(board);
}

// Group small fixed fittings by room, so they follow the existing floor culling.
// The room origin and yaw use the same metre frame as survey-fit.
export function details(model,id,[x,y,z,a=0]=[0,0,0]){
 const parent=id?model.getObjectByName('DMU_FLOOR_'+id):model;
 const group=new Group(),parts=[],labels=[],outside=id?null:streetLettering();
 group.name='Fittings '+(id||'outside');
 group.matrix.copy(parent.matrixWorld).invert().multiply(new Matrix4().makeRotationY(-a*Math.PI/180).setPosition(x,y,z));
 group.matrixAutoUpdate=false;parent.add(group);
 function part(g,color,x,y,z){
  const rgb=new Color(color);
  const colors=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  const piece=new Mesh(g,solid);
  piece.position.set(x,y,z);
  parts.push(piece);return piece;
 }
 function box(color,x,X,z,Z,y,Y){
  return part(new BoxGeometry(X-x,Y-y,Z-z),color,(x+X)/2,(y+Y)/2,(z+Z)/2);
 }
 // Flat joint strips keep the existing floor and its walk surface intact.
 function tileGrid(x,X,z,Z,y,pitchX=.6,pitchZ=pitchX,color=0xaba9a2,width=.004){
  if(pitchX<=0||pitchZ<=0)return;
  for(let u=x;u<X-width;u+=pitchX)
   part(new PlaneGeometry(width,Z-z).rotateX(-Math.PI/2),color,u,y,(z+Z)/2);
  for(let v=z;v<Z-width;v+=pitchZ)
   part(new PlaneGeometry(X-x,width).rotateX(-Math.PI/2),color,(x+X)/2,y,v);
 }
 // The face normal starts at +Z. Yaw in radians, just like a Three mesh.
 function sign(x,y,z,yaw,w,h,text,fg=0xffffff,bg,target=group,roll=0){
  if(outside&&target===group){
   const c=Math.cos(roll),s=Math.sin(roll);
   function corner(a,b){
    const u=(a*w*c-b*h*s)*.5;
    return [x+Math.cos(yaw)*u,y+(a*w*s+b*h*c)*.5,z-Math.sin(yaw)*u];
   }
   outside.draw(corner(-1,-1),corner(1,-1),corner(-1,1),String(text),fg,fg,bg);
   return;
  }
  const lines=String(text).split('\n');
  const scale=Math.min(52*lines.length/h,768/w,768/h)*(legacyIOS?.625:1);
  const W=Math.ceil(w*scale),H=Math.ceil(h*scale);
  labels.push({x,y,z,yaw,w,h,lines,fg,bg,W,H,target,roll});
 }
 function finish(){
  if(parts.length){
   const g=mergeGeometries(parts.map(o=>{o.updateMatrix();return o.geometry.applyMatrix4(o.matrix);}));
   const mesh=new Mesh(g,solid);mesh.name=group.name+' objects';group.add(mesh);
  }
  outside?.finish(group);
  // Pack interior and moving-door labels together.
  group.updateWorldMatrix(true,false);
  labels.sort((a,b)=>b.H-a.H);
  while(labels.length)printSheet(model,group,labels);
 }
 return {part,box,sign,tileGrid,finish,group};
}
const solid=new MeshStandardMaterial({vertexColors:true,roughness:.9});
const ink=n=>'#'+n.toString(16).padStart(6,'0');
const sheets=new WeakMap(),size=1024,gutter=5;
function newSheet(model){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const map=new CanvasTexture(canvas);
 map.colorSpace=SRGBColorSpace;map.flipY=false;map.anisotropy=4;
 const sheet={map,ctx:canvas.getContext('2d'),u:gutter,v:gutter,row:0};
 sheets.set(model,sheet);
 return sheet;
}
function printSheet(model,group,labels){
 const sheet=sheets.get(model)??newSheet(model),byTarget=new Map();
 let {map,ctx,u,v,row}=sheet,count=0;
 if(!ctx){labels.length=0;return;}
 for(const {x,y,z,yaw,w,h,lines,fg,bg,W,H,target,roll} of labels){
  if(u+W+gutter>size){v+=row+2*gutter;row=0;u=gutter;}
  if(v+Math.max(row,H)+gutter>size){
   sheets.delete(model);
   map.image=staticPixels(ctx);
   if(!count)return;
   break;
  }
  if(bg!=null){
   ctx.fillStyle=ink(bg);ctx.fillRect(u-gutter,v-gutter,W+2*gutter,H+2*gutter);
  }
  ctx.fillStyle=ink(fg);ctx.textBaseline='middle';ctx.textAlign='center';
  const lh=H/lines.length;
  ctx.font='bold '+lh*.77+'px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  const width=Math.max(...lines.map(t=>ctx.measureText(t).width));
  const font=lh*.77*Math.min(1,W*.92/Math.max(1,width));
  ctx.font='bold '+font+'px "Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  lines.forEach((t,i)=>ctx.fillText(t,u+W/2,v+lh*(i+.5),W*.95));
  const g=new PlaneGeometry(w,h),uv=g.attributes.uv;
  if(roll)g.rotateZ(roll);
  g.rotateY(yaw).translate(x,y,z);
  for(let i=0;i<uv.count;i++)uv.setXY(i,(u+uv.getX(i)*W)/size,(v+(1-uv.getY(i))*H)/size);
  if(!byTarget.has(target))byTarget.set(target,[]);
  byTarget.get(target).push(g);count++;
  u+=W+2*gutter;row=Math.max(row,H);
 }
 labels.splice(0,count);
 Object.assign(sheet,{u,v,row});
 map.needsUpdate=true;
 const material=new MeshBasicMaterial({map,alphaTest:.4});
 for(const [target,faces] of byTarget){
  const mesh=new Mesh(mergeGeometries(faces),material);
  mesh.name=group.name+' lettering';mesh.userData.dmuLettering=true;
  // Door graphics share the sheet, but must inherit the moving leaf's pose.
  if(target!==group){
   target.updateWorldMatrix(true,false);
   mesh.matrix.copy(target.matrixWorld).invert().multiply(group.matrixWorld);
   mesh.matrixAutoUpdate=false;
  }
  target.add(mesh);
 }
}
