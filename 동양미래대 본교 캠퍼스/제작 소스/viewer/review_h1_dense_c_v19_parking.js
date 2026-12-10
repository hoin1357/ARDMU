/*! Noto Sans CJK KR Bold outlines, © 2014–2021 Adobe; SIL OFL 1.1.
 * https://openfontlicense.org/open-font-license-official-text/
 * Only the characters on the photographed inscription have been subset. */
// Hall 1 ground floor, V19 00:10.526 / 00:11.259 / 00:23.027.
// P5 is printed directly on the south face of the existing return wall[40].
// The cream sign, red-headed list and digit [33] face east on another wall.
// Placement and dimensions are video-based estimates, not metric survey.
const glyphs={"P":[171,[[[23,0,61,0,61,67,87,67,106,69,124,74,138,82,150,95,157,110,160,130,157,150,150,165,138,177,123,184,106,188,86,190,23,190],[61,97,61,159,83,159,97,159,108,155,116,150,121,142,123,130,121,118,117,109,109,103,98,99,84,97]]]],"5":[151,[[[71,-4,88,-2,103,4,117,14,128,27,134,43,137,63,135,82,129,97,120,108,108,117,94,121,79,123,67,122,56,118,59,158,128,158,128,190,27,190,22,98,39,87,49,92,58,95,67,96,78,95,87,91,94,84,98,74,99,62,98,50,93,40,86,33,77,29,66,27,50,30,36,37,24,46,7,22,18,12,33,4,50,-2]]]],"주":[236,[[[29,202,29,175,98,175,94,164,87,153,76,143,61,135,43,128,21,124,33,97,57,102,77,109,94,119,108,131,118,145,128,131,142,119,159,109,179,102,202,97,215,124,193,128,174,135,160,143,149,153,142,164,138,175,205,175,205,202]],[[10,84,10,56,100,56,100,-23,134,-23,134,56,225,56,225,84]]]],"차":[236,[[[62,209,62,176,14,176,14,149,62,149,62,141,61,123,56,104,49,87,38,71,24,58,6,47,24,21,43,32,58,47,70,65,80,85,88,66,100,50,114,36,132,25,150,51,133,61,119,75,109,90,102,106,97,124,96,141,96,149,143,149,143,176,96,176,96,209]],[[162,214,162,-23,196,-23,196,94,230,94,230,122,196,122,196,214]]]],"장":[236,[[[120,70,97,68,77,64,61,57,49,48,42,37,39,24,42,10,49,-1,61,-11,77,-17,97,-21,120,-23,143,-21,162,-17,178,-11,190,-1,197,10,200,24,197,37,190,48,178,57,162,64,143,68],[120,43,136,42,149,40,158,36,164,31,166,24,164,16,158,11,149,7,136,4,120,4,103,4,90,7,81,11,75,16,73,24,75,31,81,36,90,40,103,42]],[[16,199,16,172,63,172,62,157,57,142,49,129,39,117,25,107,7,99,24,72,43,81,59,93,72,107,81,124,90,110,102,98,117,88,135,80,152,107,132,115,117,127,106,140,100,155,98,172,144,172,144,199]],[[163,214,163,74,197,74,197,132,228,132,228,160,197,160,197,214]]]]," ":[58,[]],"가":[236,[[[162,215,162,-22,196,-22,196,96,229,96,229,124,196,124,196,215]],[[21,190,21,163,98,163,93,138,84,115,72,94,55,76,33,59,8,44,27,18,54,34,77,52,95,71,110,93,120,115,128,139,132,164,133,190]]]],"는":[236,[[[10,99,10,72,225,72,225,99]],[[37,206,37,123,201,123,201,151,71,151,71,206]],[[35,53,35,-18,202,-18,202,10,69,10,69,53]]]],"길":[236,[[[173,215,173,95,207,95,207,215]],[[26,206,26,179,98,179,95,165,88,153,77,142,61,132,40,124,14,118,26,90,52,97,75,106,94,116,109,129,121,145,129,162,135,183,136,206]],[[50,6,50,-20,213,-20,213,6,84,6,84,21,207,21,207,86,49,86,49,60,173,60,173,46,50,46]]]]};
export const h1ParkingMarkCSpec=Object.freeze({
 id:'estimate/hq-ground-p5-return-waymark',floor:'1h-1f',expectedWall:40,
 left:33.09,right:33.656,southWallFaceV:23.340,faceV:23.3376,bottom:1.972,top:2.085,
 inscription:'P5 주차장 가는 길'
});
export function buildHall1ParkingMarkC(T,drawing){
 const s=h1ParkingMarkCSpec,w=drawing?.walls?.[s.expectedWall];
 if(drawing?.id!==s.floor||w?.kind!=='int'||w.x1!==28.8||w.x2!==33.8||w.y1!==23.4||w.y2!==23.4)return null;
 const group=new T.Group();group.name=s.id;
 group.userData={source:'Private V19 observations; no image or URL included',
   inscription:s.inscription,estimate:true,flatPrintedMark:true};
 const pos=[],norm=[],col=[],ix=[];
 function triangle(a,b,c,tint){
   const signed=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
   if(Math.abs(signed)<1e-12)return;
   if(signed<0)[b,c]=[c,b];
   const start=pos.length/3,color=new T.Color(tint);
   for(const [u,z] of [a,b,c]){pos.push(u,z,-s.faceV);norm.push(0,0,1);col.push(color.r,color.g,color.b);}
   ix.push(start,start+1,start+2);
 }
 function word(str,left,right,bottom,top){
   const islands=[];let pen=0,loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity;
   for(const ch of str){
     const [advance,parts]=glyphs[ch];
     for(const pp of parts){
       const rings=pp.map(flat=>{const ring=[];for(let i=0;i<flat.length;i+=2){
         const x=pen+flat[i],y=flat[i+1];loX=Math.min(loX,x);hiX=Math.max(hiX,x);loY=Math.min(loY,y);hiY=Math.max(hiY,y);
         ring.push(new T.Vector2(x,y));}return ring;});islands.push(rings);
     }
     pen+=advance;
   }
   const world=p=>[left+(right-left)*(p.x-loX)/(hiX-loX),bottom+(top-bottom)*(p.y-loY)/(hiY-loY)];
   for(const rings of islands){const tris=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1)),pts=rings.flat().map(world);
     for(const [a,b,c] of tris)triangle(pts[a],pts[b],pts[c],'#272727');}
 }
 // Looking north from the spur, +u reads right. P5 is visibly larger than the Korean line.
 word('P5',s.left,33.214,s.bottom,s.top);
 word('주차장 가는 길',33.227,s.right,2.010,s.top);
 // The original has a tiny secondary dark line below the Korean letters; its
 // wording is unreadable. Use short low-contrast ink strokes, not invented text.
 let cursor=33.229;
 const heights=[.006,.008,.005,.009,.006,.007,.004,.008,.006,.007];
 for(const [i,width] of [.010,.009,.007,.010,.005,.012,.009,.006,.008,.012,.010,.009,.008,.009,.008,.009,.006,.011,.009,.008,.010,.007,.010,.010,.006].entries()){
   if(i===7||i===15||i===21)cursor+=.006;
   const a=cursor,b=a+width,z=1.985+((i%5===3)?.002:0),t=heights[i%heights.length];
   triangle([a,z],[b,z],[b,z+t*.75],'#464742');
   triangle([a,z],[b,z+t*.75],[a,z+t],'#464742');
   cursor=b+.0023;
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
 geo.setIndex(ix);geo.computeBoundingSphere();const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});
 mat.name='P5 matte wall ink';const mesh=new T.Mesh(geo,mat);mesh.name='P5 주차장 가는 길';
 group.add(mesh);return group;
}
