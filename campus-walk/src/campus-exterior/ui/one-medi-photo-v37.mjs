/* Original photo: © 서울특별시, 서울경관기록화 사업 2019/2020,
   서울연구데이터서비스(서울연구원), 06G00805Db32000, CC BY 4.0 / 공공누리 제1유형.
   Cropped and perspective-corrected gray upper cladding of 원메디타운 A동 only.
   No pixels from B동, street, people, logos, roof or campus. */
const imageUrl='data:image/webp;base64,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', colors='W15jbGtphn10loh3nI98nI9+nI+Am5CCmI6Dlo6DkoyBWV1hamhphX50lIh2mYx6hn5rdnNienpsY2JVY2NYfXtyWFxgaGZkg31ylId2mo57dHBdV11MWGRRTllGWmBWcnFpWFtbZ2ZihHtxk4d2mo57eHZkWF1ST1tNMDouV1xUenlxV1tZZWVhg3pwkYV0mYx6bGtaT1NNRFJHOkU7Vl1TdnRsWFpcZmVigXhxjoV1lop4ZmdXT1dQSldMN0E2VVxTdnVsV1dcZWJgfHVviYJ0kod3ZmlYRVBETVlPKjIoNT04a2xlVlZYYmBeeXRuh390jIN3ZWhaOUU7QEpDIiofXGBXc3RsVlVYYV5fc29ng3txiIF1Z2tdQE1ERVBJNTovSU1CbG1jUVNYVlhaZGVkbm5qc3JqWGFYR1RORVFLJSwmREtFYWdjO0RQPUhST1ZdYWNlbmloQ0hIHSwrM0I/JzQyKTUzU1lZOERMPUlRTVVbWl1iZWNnSE9OLzo6Ljo6HyspQE1LXGNlNUFLO0RQSE9XU1ldWl5kPUtJLDs6Lz09Hy0rNUA/VFtiLj1KN0BQQklVTVRcVFliOUhIKDc4NUREEx8fHicnSlNbKzpJLzxLPkVVRUxaS1NgOkRKIjAzJTIzICwsOkZISlVcKjhIKzpKOENUQEhaQkxdMTxEIiwzJTAzEyAiJjQ1RE9WJzVGKDlLMD5POEFUPEdYM0JKKTc+KjY4EBweIy8yPkhRHzRDIDdIKTxMMD9QNEJTKDQ/Ex4kHy0vFSAjIi0wNj9JGjBAHDRFIzhIKjxMLjxOLDhCHSouHScsEhwjKTI4N0BKFiw/GzFDHjRHJDdIJThLJTE8GywwHCguEhoiISgwLjhDEik7FCk/GC1EHjFEGzJFGyg1Dx0jGCMpCxEYDxQbIi47DSM1DiQ6ECg/Eiw/FitAGyc0DxkiExsgDRQbGCcuHSw5CB8xCiI1CCY6CiY5ESc7EiIwDxckEhohCxAXERwkGCcyBhwuBh8xBiE0ByE1CCE1CxoqCxIdDxgeAwYMDBEYEyAr';
const NX=11, NY=24;
const FIELD={id:'507974:0.0',a:[-105.13,354.99],b:[-101.68,339.55],lo:-1.23,hi:23.75,fractX:[.12,.60],fractY:[.22,.93]};
const stripName='교외 실사 · 원메디타운 A동 서측 상층';
function choose(theModel,T) {
 const x=theModel.getObjectByName('DMU_EXTERIOR');if(!x)return [];
 const scenePositions=[];
 const v=new T.Vector3(),f=FIELD;
 x.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||!(o.name||'').startsWith('exterior')||(o.name||'').replace(/[^0-9]/g,'')!=='1681681561')return;
  const p=o.geometry.attributes.position,j=o.geometry.index;
  if(!p||!j)return;
  for(let k=0;k<j.count;k+=3){
   const i=[j.getX(k),j.getX(k+1),j.getX(k+2)];
   if(i[0]===i[1]||i[0]===i[2]||i[1]===i[2])continue;
   let bits=0,pts={};
   for(const w of i){
    v.fromBufferAttribute(p,w).applyMatrix4(o.matrixWorld);
    const u=Math.hypot(v.x-f.a[0],v.z-f.a[1])<.026?0:Math.hypot(v.x-f.b[0],v.z-f.b[1])<.026?1:-1;
    const y=Math.abs(v.y-f.lo)<.026?0:Math.abs(v.y-f.hi)<.026?2:-1;
    if(u<0||y<0||bits&1<<(u+y)){bits=0;break;}
    bits|=1<<(u+y);pts[u+y]=v.clone();
   }
   if(bits)scenePositions.push({o,j,k,bits,pts});
  }
 });
 return [x,scenePositions];
}
const linear=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
export const oneMedPhotoSourceV37={id:FIELD.id,name:stripName,source:'https://data.si.re.kr/photo/06G00805Db32000',license:'https://creativecommons.org/licenses/by/4.0/'};
export async function applyOneMedPhotoV37(T,model,opts={}){
 if(model.userData.oneMedPhotoV37)return model.userData.oneMedPhotoV37;
 model.updateMatrixWorld(true);
 const [ex,matches]=choose(model,T);
 if(!ex||matches.length!==2||matches[0].o!==matches[1].o||matches[0].bits===matches[1].bits||(matches[0].bits|matches[1].bits)!==15)
  return {applied:0,buildings:[],photoBuildingIds:[],replacedTriangles:0,reason:'No unique registered 원메디타운 A동 wall'};
 const tx=opts.texture||await new T.TextureLoader().loadAsync(imageUrl);
 tx.colorSpace=T.SRGBColorSpace;tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipmapLinearFilter;tx.generateMipmaps=true;
 tx.anisotropy=Math.max(1,Math.min(8,opts.maxAnisotropy??4));tx.name=stripName;
 const group=new T.Group();group.name='ARDMU v37 · 원메디타운 사진';group.userData.dmuExternalOnly=true;
 const m=new T.MeshStandardMaterial({map:tx,color:0xffffff,roughness:.93,metalness:0,side:T.DoubleSide});m.name=stripName;
 const p={...matches[0].pts,...matches[1].pts},inv=ex.matrixWorld.clone().invert();
 const norm=new T.Vector3().crossVectors(p[2].clone().sub(p[0]),p[1].clone().sub(p[0])).normalize();
 const [u0,u1]=FIELD.fractX,[v0,v1]=FIELD.fractY,c=Uint8Array.from(atob(colors),v=>v.charCodeAt(0));
 const xyz=[],normals=[],uv=[],color=[],indices=[];
 const wp=new T.Vector3(),wq=new T.Vector3();
 function vert(u,v,rgb){
   wp.copy(p[0]).lerp(p[2],v);wq.copy(p[1]).lerp(p[3],v);wp.lerp(wq,u).applyMatrix4(inv);
   xyz.push(wp.x,wp.y,wp.z);normals.push(norm.x,norm.y,norm.z);
   uv.push(1-(u-u0)/(u1-u0),(v-v0)/(v1-v0));color.push(...rgb);
 }
 function quad(a,b,c,d,rgb){ 
   const x=xyz.length/3;vert(a,c,rgb);vert(a,d,rgb);vert(b,c,rgb);vert(b,d,rgb);
   indices.push(x,x+1,x+2,x+2,x+1,x+3); 
 }
 // Assemble an exact, non-overlapping split of the original two coplanar tris.
 // All four uncovered margins use the original material and normal.
 const base=[1,1,1];
 quad(0,1,0,v0,base);quad(0,1,v1,1,base);quad(0,u0,v0,v1,base);quad(u1,1,v0,v1,base);
 const baseIdx=indices.length;
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){
  const ofs=3*((NY-1-j)*NX+(NX-1-i)), rgb=[linear(c[ofs]/255),linear(c[ofs+1]/255),linear(c[ofs+2]/255)];
  quad(u0+(u1-u0)*i/NX,u0+(u1-u0)*(i+1)/NX,v0+(v1-v0)*j/NY,v0+(v1-v0)*(j+1)/NY,rgb);
 }
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geom.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setAttribute('softwareColor',new T.Float32BufferAttribute(color,3));
 geom.setIndex(indices);geom.addGroup(0,baseIdx,0);geom.addGroup(baseIdx,indices.length-baseIdx,1);geom.computeBoundingBox();geom.computeBoundingSphere();
 const obj=new T.Mesh(geom,[matches[0].o.material,m]);obj.name=stripName;obj.userData.publicFootprint=FIELD.id;obj.userData.dmuExternalOnly=true;
 obj.userData.surfaceClass='verified-photo';obj.userData.photoColor='softwareColor';group.add(obj);ex.add(group);
 for(const {j,k} of matches){const a=j.getX(k);j.setX(k+1,a);j.setX(k+2,a);j.needsUpdate=true;}
 const packed={applied:1,buildings:[FIELD.id],photoBuildingIds:[FIELD.id],replacedTriangles:2,softwareCells:NX*NY};
 return model.userData.oneMedPhotoV37=packed;
}
