import {BufferGeometry,Color,Float32BufferAttribute,Mesh,MeshBasicMaterial,ShapePath,ShapeUtils,Vector2,Vector3} from 'three';

// Trace the system font once per character. Only the outline triangles go
// to the GPU, so a large sign never magnifies a small bitmap of the text.
const glyphs=new Map(),size=112,em=56,padX=16,baseY=80;
let ctx;
function glyph(char){
 if(glyphs.has(char))return glyphs.get(char);
 if(!ctx){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)return {width:0,xy:[],indices:[]};
  ctx.font='bold '+em+'px Arial,"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
 }
 ctx.clearRect(0,0,size,size);ctx.fillText(char,padX,baseY);
 const width=ctx.measureText(char).width,mask=ctx.getImageData(0,0,size,size).data;
 const links=new Map(),points=new Map();
 // Treat the 1 px outer perimeter as transparent so large emoji/system glyphs
 // (for example U+26A0 on iOS) can never leave an open contour that loops forever.
 const alpha=(x,y)=>(x<=0||y<=0||x>=size-1||y>=size-1)?0:mask[(y*size+x)*4+3];
 // March the half-coverage contour. Shared grid edges have the same key.
 for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++){
  const k=y*size+x;
  const a=alpha(x,y),b=alpha(x+1,y),c=alpha(x+1,y+1),d=alpha(x,y+1);
  if(Math.min(a,b,c,d)>=128||Math.max(a,b,c,d)<128)continue;
  const levels=[a,b,c,d],edges=[2*k,2*k+3,2*(k+size),2*k+1];
  const incoming=[],outgoing=[];
  for(let j=0;j<4;j++){
   const u=levels[j],v=levels[(j+1)%4];
   if((u>=128)===(v>=128))continue;
   const t=(127.5-u)/(v-u);
   points.set(edges[j],new Vector2(x+[t,1,1-t,0][j]-padX,baseY-y-[0,t,1,1-t][j]));
   (u>=128?incoming:outgoing).push(edges[j]);
  }
  for(let j=0;j<incoming.length;j++)links.set(incoming[j],outgoing[j]);
 }
 const path=new ShapePath(),xy=[],indices=[];
 while(links.size){
  const first=links.keys().next().value,loop=[];
  let id=first,guard=links.size+1;
  do{
   const pt=points.get(id);
   if(!pt)break;
   loop.push(pt);
   const next=links.get(id);
   links.delete(id);
   id=next;
  }while(id!==undefined&&id!==first&&--guard>0);
  if(id!==first||loop.length<3)continue;
  // Collapse straight runs to one edge, retaining the corners and counters.
  const p=loop[0];path.moveTo(p.x,p.y);
  for(let i=1;i<loop.length;i++){
   const a=path.currentPath.currentPoint,b=loop[i],c=loop[(i+1)%loop.length];
   if(Math.abs((c.x-a.x)*(b.y-a.y)-(c.y-a.y)*(b.x-a.x))>.24*a.distanceTo(c))path.lineTo(b.x,b.y);
  }
  // Antialiasing can leave a tiny loop with fewer than three vertices
  // after simplification. Drop it before toShapes() treats it as a hole.
  if(path.currentPath.curves.length<2)path.subPaths.pop();
 }
 for(const shape of path.toShapes()){
  const {shape:outer,holes}=shape.extractPoints(1),start=xy.length;
  if(outer.length<3)continue;
  for(const tri of ShapeUtils.triangulateShape(outer,holes))indices.push(...tri.map(i=>start+i));
  xy.push(...outer,...holes.flat());
 }
 const result={width,xy,indices};
 glyphs.set(char,result);
 return result;
}

// One batch per frontage, including vertical blades and two-colour names.
export function streetLettering(){
 const positions=[],colors=[],indices=[],color=new Color(),pos=new Vector3();
 function draw(left,right,top,text,ink,accent=ink,background){
  const origin=new Vector3(...left),u=new Vector3(...right).sub(origin),v=new Vector3(...top).sub(origin);
  const w=u.length(),h=v.length(),normal=new Vector3().crossVectors(u,v).normalize();
  u.normalize();v.normalize();
  function vertex(x,y,depth){
   pos.copy(origin).addScaledVector(u,x).addScaledVector(v,y).addScaledVector(normal,depth);
   positions.push(pos.x,pos.y,pos.z);colors.push(color.r,color.g,color.b);
  }
  if(background!=null){
   color.set(background);
   const i=positions.length/3;
   vertex(0,0,0);vertex(w,0,0);vertex(w,h,0);vertex(0,h,0);
   indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const lines=text.split('\n'),lh=h/lines.length;
  for(const [row,line] of lines.entries()){
   const chars=Array.from(line.replace('|',''),glyph);
   const width=chars.reduce((n,g)=>n+g.width,0);
   if(!width)continue;
   const sy=Math.min(lh*.82/em,w*.98/width),sx=Math.min(sy*1.25,w*.9/width);
   let x=(w-width*sx)/2;
   color.set(ink);
   for(const [i,g] of chars.entries()){
    if(i===line.indexOf('|'))color.set(accent);
    const start=positions.length/3;
    for(const j of g.indices)indices.push(start+j);
    for(const p of g.xy)vertex(x+p.x*sx,h-lh*(row+.5)+(p.y-em*.36)*sy,Math.min(.009,h*.014));
    x+=g.width*sx;
   }
  }
 }
 function finish(group){
  if(!indices.length)return;
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(positions,3));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));g.setIndex(indices);
  const mesh=new Mesh(g,new MeshBasicMaterial({vertexColors:true}));
  mesh.name=group.name+' · 간판 윤곽';mesh.userData.dmuLettering=true;
  group.add(mesh);
 }
 return {draw,finish};
}
