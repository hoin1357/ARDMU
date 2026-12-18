/** ARDMU · Anyangcheon river reach near the real Gocheok Bridge.
 * Only registered exterior terrain triangles are re-tessellated; no new plane
 * covers the campus or water. Do not treat water level or small fixtures as survey.
 * Vector positions © OpenStreetMap contributors ODbL; details in source manifest.
 */
import {BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, Float32BufferAttribute, Group, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshStandardMaterial, RGBAFormat, SRGBColorSpace, ShapeUtils, TextureLoader, Vector2, Vector3} from 'three';
import {riverPlan as P,riverAtlas} from './anyangcheon-layout-v38.mjs';
import {isIOS,releaseCanvas} from './ios-compat.js';
const N=1024, clamp=(t,a,b)=>Math.max(a,Math.min(b,t));
function sampler(bytes,anisotropy){
 const data=new Uint8Array(bytes),map=new DataTexture(data,N,N,RGBAFormat);map.name='Anyangcheon · mapped water, banks and paths';map.colorSpace=SRGBColorSpace;map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;map.anisotropy=clamp(anisotropy,1,6);
 if(isIOS){map.generateMipmaps=true;map.needsUpdate=true;return map;}
 const mips=[];let n=N,src=data;while(n>0){mips.push({n,mask:n-1,bytes:src});if(n===1)break;const w=n>>1,a=new Uint8Array(w*w*4);for(let y=0;y<w;y++)for(let x=0;x<w;x++){
   const d=(w*y+x)*4,k=(2*y*n+2*x)*4;for(let c=0;c<3;c++)a[d+c]=(src[k+c]+src[k+c+4]+src[k+c+n*4]+src[k+c+n*4+4]+2)>>2;a[d+3]=255;
 }src=a;n=w;}
 map.mipmaps=mips.map(({n,bytes})=>({data:bytes,width:n,height:n}));map.generateMipmaps=false;map.needsUpdate=true;map.userData.dmuContextMips=mips;return map;
}
async function loadAtlas(renderer,pixels){
 if(!pixels){if(!globalThis.document)return null;const decoded=await new TextureLoader().loadAsync(riverAtlas);const canvas=document.createElement('canvas');try{if(decoded.image.width!==N||decoded.image.height!==N)throw Error('Bad river atlas');
 canvas.width=N;canvas.height=N;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('River atlas reader unavailable');ctx.drawImage(decoded.image,0,0);pixels=ctx.getImageData(0,0,N,N).data;}finally{releaseCanvas(canvas);decoded.dispose();}}
 if(pixels.length!==N*N*4)throw Error('Bad river atlas data');return sampler(pixels,renderer?.capabilities?.getMaxAnisotropy?.()||1);
}
function renderBridge(group){
 const layout=P.bridge, U=layout.u,V=layout.v,A=layout.start;let pos=[],col=[];const color=new Color(),pal=new Map();
 const rgb=(hex)=>{if(!pal.has(hex))pal.set(hex,new Color(hex).toArray());return pal.get(hex);};
 const seenFaces=new Set(),walkFaces=[];
 function tri(a,b,c,k,walk=false){
  const u=b.map((v,i)=>v-a[i]),v0=c.map((v,i)=>v-a[i]),n=[u[1]*v0[2]-u[2]*v0[1],u[2]*v0[0]-u[0]*v0[2],u[0]*v0[1]-u[1]*v0[0]];
  if(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]<1e-14)return;
  const faceKey=[a,b,c].map(p=>p.map(v=>Math.round(v*1000)).join(',')).sort().join('|');
  if(seenFaces.has(faceKey))return;seenFaces.add(faceKey);
  if(walk)walkFaces.push(pos.length/3);
  pos.push(...a,...b,...c);let v=rgb(k);col.push(...v,...v,...v);}
 function quad(a,b,c,d,k,walk=false){tri(a,b,c,k,walk);tri(a,c,d,k,walk);}
 const h=s=>1.16+.17*s/203+.41*Math.sin(s/203*Math.PI);
 const pt=(s,v,d)=>[A[0]+U[0]*s+V[0]*v,h(s)+d,A[1]+U[1]*s+V[1]*v];
 const edge=v=>{const x=clamp(v-layout.edgeStart,0,layout.edgeLength.length-1),i=Math.floor(x),d=x-i;return layout.edgeLength[i]*(1-d)+layout.edgeLength[Math.min(i+1,layout.edgeLength.length-1)]*d;};
 const lim=(s,v)=>Math.min(Math.max(0,s),edge(v));
 function strip(s0,s1,v0,v1,y0,y1,k,paving=false){if(s0>=edge(v0)&&s0>=edge(v1))return;quad(pt(lim(s0,v0),v0,y0),pt(lim(s0,v1),v1,y1),pt(lim(s1,v1),v1,y1),pt(lim(s1,v0),v0,y0),k,paving);}
 const asphalt='#798080', curb='#c0b9a7',walk='#aaa99a',dark='#566266',fascia='#a3aaa4',post='#727d78', metal='#566865';
 // Mark road paint in the same mesh as the asphalt. No coplanar decal triangles.
 const widths=[-23.2,-18.35,-18.15,-17.72,-17.54,17.54,17.72,18.15,18.35,29.3];
 for(const side of [-1,1])for(let i=1;i<5;i++){const v=side*(.61+i*(17.05-.61)/5);widths.push(v-.075,v+.075);}
 widths.push(-.54,-.42,.42,.54);widths.sort((a,b)=>a-b);
 function typ(v,dash){const av=Math.abs(v);if(v<-18.35||v>18.35)return [.17,walk];if(av>18.15)return [.17,curb];if(av<.42)return [.19,'#9b9c90'];if(av<.54)return [.014,'#c4b377'];if(av>17.54&&av<17.72)return [0,'#c4c5ae'];
   let white=false;for(let i=1;i<5;i++)if(Math.abs(av-(.61+i*(17.05-.61)/5))<.08)white=true;return [0,white&&dash?'#b8bab2':asphalt];}
 const sm=[0];for(let s=0;s<204;s+=11)sm.push(s+4.6,s+11);sm.sort((a,b)=>a-b);
 for(let j=1;j<sm.length;j++){const a=sm[j-1],b=sm[j];if(b===a)continue;const dash=(a+b)*.5%11<4.61;
  let prev=null;for(let i=1;i<widths.length;i++){const v=widths[i-1],v1=widths[i],t=typ((v+v1)/2,dash);strip(a,b,v,v1,t[0],t[0],t[1],true);if(prev!==null&&t[0]!==prev)strip(a,b,v,v,prev,t[0],curb);prev=t[0];}
  strip(a,b,29.3,29.3,.17,-.94,fascia);strip(a,b,-23.2,-23.2,-.94,.17,fascia);strip(a,b,-23.2,29.3,-.94,-.94,dark);
 }
 function beam(s0,s1,v0,v1,d0,d1,k){strip(s0,s1,v0,v1,d1,d1,k);strip(s0,s1,v0,v1,d0,d0,k);strip(s0,s1,v0,v0,d0,d1,k);strip(s0,s1,v1,v1,d1,d0,k);
  for(const s of [s0,s1])if(s<edge(v0)&&s<edge(v1))quad(pt(s,v0,d0),pt(s,v1,d0),pt(s,v1,d1),pt(s,v0,d1),k);}
 // Distinct guardrails and supporting steel trim are visible from the river, per city archive ground photo.
 for(let v of [-22.99,29.09]){for(let s=0;s<edge(v);s+=9){beam(s,s+9,v-.11,v+.11,1.16,1.28,metal);beam(s,s+9,v-.065,v+.065,.68,.76,metal);}
  for(let s=.4;s<edge(v)-.1;s+=3.1)beam(s-.09,s+.09,v-.09,v+.09,.17,1.25,post);}
 const Q=(v,i)=>[v[0],i,v[1]];
 function column(x,z,ry,rx,base,top,hex){
  const ca=[], cb=[],steps=10;for(let j=0;j<steps;j++){const t=2*Math.PI*j/steps,xx=x+U[0]*Math.cos(t)*rx+V[0]*Math.sin(t)*ry,zz=z+U[1]*Math.cos(t)*rx+V[1]*Math.sin(t)*ry;ca.push([xx,base,zz]);cb.push([xx,top,zz]);}
  for(let j=0;j<steps;j++){const n=(j+1)%steps;quad(ca[j],ca[n],cb[n],cb[j],hex);}
 }
 for(const s of [23,52,84,116,148,178]){
  const yt=h(s)-.96;for(const v of [-14.8,-1.2,13.9,23.6]){const q=pt(s,v,0);if(s<edge(v)-1.5)column(q[0],q[2],.96,1.03,-7.1,yt-.48,'#9aa29d');}
  beam(s-1.4,s+1.4,-17.7,26.1,-1.65,-.96,'#8e9893');
 }
 // Battered stone sides and bevelled, light flat tops. Route comes from OSM way 566310660;
 // individual stones' spacing/scale are a depiction rather than counted stones.
 for(const [x,z,y,ux,uz] of layout.stone){const vx=-uz,vz=ux;const corners=[[-.51,-.48],[-.36,-.64],[.38,-.62],[.53,-.43],[.54,.41],[.39,.59],[-.40,.61],[-.53,.43]];
  function ring(s,h){return corners.map(([u,v])=>[x+s*(u*ux+v*vx),y+h,z+s*(u*uz+v*vz)]);}
  const lo=ring(1.05,-.22),md=ring(1,.31),hi=ring(.91,.39);
  for(let j=0;j<hi.length;j++){let n=(j+1)%hi.length;quad(lo[j],lo[n],md[n],md[j],'#91958a');quad(md[j],md[n],hi[n],hi[j],'#b6b7aa');tri([x,y+.39,z],hi[n],hi[j],'#c4c4b6');}
 }
 // The stadium's publicly mapped elevated pedestrian plaza is a separate exterior
 // structure between two mapped ramps. It stays outside the native dome shell.
 const pg=layout.plaza;const deckY=z=>6.55+(z-21)*.0055;
 const topPg=pg.map(([x,z])=>[x,deckY(z),z]);
 const rectWall=(a,b,bottomA,bottomB,topA,topB,k)=>quad([a[0],bottomA,a[1]],[b[0],bottomB,b[1]],[b[0],topB,b[1]],[a[0],topA,a[1]],k);
 const fs=ShapeUtils.triangulateShape(pg.map(p=>new Vector2(...p)),[]);
 for(const [aa,bb,cc]of fs){const a=topPg[aa],b=topPg[bb],c=topPg[cc];tri(a,c,b,'#c0b8a7',true);tri([a[0],a[1]-.58,a[2]],[b[0],b[1]-.58,b[2]],[c[0],c[1]-.58,c[2]],'#85857b');}
 for(let i=0;i<pg.length;i++){
  const a=pg[i],b=pg[(i+1)%pg.length],ay=deckY(a[1]),by=deckY(b[1]);rectWall(a,b,ay-.58,by-.58,ay,by,'#a6a396');
  // Archive east-bank view shows repeated open semicircular bays below the plaza.
  if(i===8){
   const length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(length/7.7)),pd=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
   for(let j=0;j<n;j++){const left=.15,right=.85;const footT=j/n,A=pd(footT),B=pd((j+1)/n),ya=deckY(A[1])-.58,yb=deckY(B[1])-.58;
    const la=pd((j+left)/n),rb=pd((j+right)/n);rectWall(A,la,-6.64,-6.64,ya,deckY(la[1])-.58,'#aaa797');rectWall(rb,B,-6.64,-6.64,deckY(rb[1])-.58,yb,'#aaa797');
    let prevp=la,prevh=deckY(la[1])-3.75;
    for(let k=1;k<=9;k++){const q=k/9,t=left+(right-left)*q,Bp=pd((j+t)/n),ht=deckY(Bp[1])-3.75+2.02*Math.sqrt(Math.max(0,1-(2*q-1)**2));rectWall(prevp,Bp,prevh,ht,deckY(prevp[1])-.58,deckY(Bp[1])-.58,'#bcb7a6');prevp=Bp;prevh=ht;}
   }
  }else if(i!==9&&i!==0){const length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length>8){const n=Math.ceil(length/15);for(let j=0;j<n;j++){const t=(j+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;column(x,z,.5,.63,-6.7,deckY(z)-.55,'#a1a196');}}}
  if(i===8||i===5||i===6||i===7)rectWall(a,b,ay,by,ay+.66,by+.66,'#89918a');
 }
 function ramp(points,yStart,yEnd,w){
  let lengths=[0],ss=0;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];ss+=Math.hypot(b[0]-a[0],b[1]-a[1]);lengths.push(ss);}
  const yy=lengths.map(l=>yStart+(yEnd-yStart)*l/ss),offsets=points.map((p,i)=>{
   const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],h=Math.hypot(dx,dz);return [-dz/h,dx/h];});
  const aa=(i,sgn,dy)=>[points[i][0]+sgn*offsets[i][0],yy[i]+dy,points[i][1]+sgn*offsets[i][1]];
  for(let i=1;i<points.length;i++){const j=i-1;quad(aa(j,-w/2,0),aa(j,w/2,0),aa(i,w/2,0),aa(i,-w/2,0),'#b3b0a1',true);quad(aa(j,-w/2,-.50),aa(i,-w/2,-.50),aa(i,w/2,-.50),aa(j,w/2,-.50),'#79817e');
   for(const sign of [-1,1]){const w0=sign*w/2;quad(aa(j,w0,-.50),aa(i,w0,-.50),aa(i,w0,0),aa(j,w0,0),'#969e98');quad(aa(j,w0,.76),aa(i,w0,.76),aa(i,w0,.92),aa(j,w0,.92),'#6e817b');quad(aa(j,w0,.39),aa(i,w0,.39),aa(i,w0,.47),aa(j,w0,.47),'#768580');
    const n=Math.ceil((lengths[i]-lengths[j])/3.8),lo=aa(j,w0,0),hi=aa(i,w0,0);for(let l=0;l<n;l++){const f=(l+.35)/n,x=lo[0]+(hi[0]-lo[0])*f,z=lo[2]+(hi[2]-lo[2])*f,y=lo[1]+(hi[1]-lo[1])*f;column(x,z,.066,.066,y,y+.9,'#7f8c84');}}
   const count=Math.floor((lengths[i]-lengths[j])/21);for(let l=0;l<count;l++){const f=(l+.5)/count,x=points[j][0]+(points[i][0]-points[j][0])*f,z=points[j][1]+(points[i][1]-points[j][1])*f,y=yy[j]+(yy[i]-yy[j])*f;if(y>2.0)column(x,z,.48,.57,-6.48,y-.47,'#9da79f');}
  }
 }
 ramp(layout.skywalk,deckY(layout.skywalk[0][1])+.035,h(layout.rampConnectionS)+.21,3.45);
 ramp(layout.stadiumRamp,-.45,deckY(layout.stadiumRamp.at(-1)[1])+.025,3.45);

 function baked(name){if(!pos.length)return;const g=new BufferGeometry();g.userData.walkFaces=walkFaces;g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('color',new Float32BufferAttribute(col,3));g.computeVertexNormals();g.computeBoundingSphere();const m=new Mesh(g,new MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.9,side:DoubleSide}));m.name=name;group.add(m);const ct=pos.length/9;pos=[];col=[];return ct;}
 return baked('고척교 · 차도·보도와 난간, 교각 / 하천 징검다리');
}
export async function applyAnyangcheonV38(model,renderer,{testPixels}={}){
 const ex=model.getObjectByName('DMU_EXTERIOR');if(!ex)return {applied:false};if(ex.userData.dmuAnyangcheonV38)return ex.userData.dmuAnyangcheonV38;
 const atlas=await loadAtlas(renderer,testPixels).catch(()=>null),group=new Group();group.name='안양천 · 제방과 고척교';group.userData.license='OSM ODbL 1.0 / NGII CAS500 KOGL type 1';
 const ix=[], terrain=[],skirt=[],uv=[],swc=[],changed={},C=new Color(),mp=atlas?.image?.data, mm=new Matrix4(),inv=new Matrix4().copy(ex.matrixWorld).invert();ex.updateWorldMatrix(true,true);
 for(const [k,[kind,expected,runs,heightSet,sig]] of Object.entries(P.groups)){
  const o=ex.getObjectByName('exterior_'+k+'@1'),g=o?.geometry,ii=g?.index?.array;if(!o||!ii||ii.length!==expected)return {applied:false,reason:'terrain source changed '+k};const old=ii.slice(),p=g.attributes.position,cache=new Map(),hmap=new Map(heightSet);let hash=2166136261,count=0;mm.multiplyMatrices(inv,o.matrixWorld);
  function vertex(j){if(!cache.has(j))cache.set(j,new Vector3().fromBufferAttribute(p,j).applyMatrix4(mm).toArray());return cache.get(j);}
  for(const [first,n]of runs)for(let f=first;f<first+n;f++){const j=f*3,a=ii[j],b=ii[j+1],c=ii[j+2];if(a===b||b===c||c===a)return {applied:false,reason:'registered river terrain already occupied '+k};
   for(const v of [a,b,c]){const q=vertex(v);for(const n of q){const t=Math.floor(Math.round(n*1e3)/1e3*10+.500001);hash=Math.imul(hash^t,16777619)>>>0;}
    const [x,_,z]=q,y=hmap.has(v)?hmap.get(v)/100:q[1];(kind==='skirt'?skirt:terrain).push(x,y,z);
    if(kind!=='skirt'){const R=P.atlas.rot,E=P.atlas.extent,uu=clamp((x*R[0][0]+z*R[0][1]-E[0])/(E[2]-E[0]),.0005,.9995),vv=clamp((x*R[1][0]+z*R[1][1]-E[1])/(E[3]-E[1]),.0005,.9995);uv.push(uu,vv);
      if(mp){let i=4*(clamp(Math.floor(uu*N),0,N-1)+N*clamp(Math.floor(vv*N),0,N-1));C.setRGB(mp[i]/255,mp[i+1]/255,mp[i+2]/255,SRGBColorSpace);}
      else C.set(kind==='water'?0x547b80:kind==='road'?0x717c79:0x8d9f7f);swc.push(C.r,C.g,C.b);}
   }
   old[j+1]=old[j+2]=a;count++;
  }
  if(hash!==sig)return {applied:false,reason:'registered river surface fingerprint mismatch '+k,hash,expected:sig};changed[kind]=count;ix.push([o,old]);
 }
 function geom(pos){const g=new BufferGeometry;g.setAttribute('position',new Float32BufferAttribute(pos,3));g.computeVertexNormals();g.computeBoundingSphere();return g;}
 const t=geom(terrain);t.setAttribute('uv',new Float32BufferAttribute(uv,2));t.setAttribute('softwareColor',new Float32BufferAttribute(swc,3));if(!atlas)t.setAttribute('color',t.getAttribute('softwareColor'));
 const m=new Mesh(t,new MeshStandardMaterial({color:0xffffff,roughness:.96,map:atlas||null,vertexColors:!atlas,side:DoubleSide}));m.name='안양천 수면 · 제방 · 자전거길과 산책로';m.userData={dmuRiverAtlas:true,source:'OSM registered landforms, satellite-derived colour, recreated paths'};group.add(m);
 const s=new Mesh(geom(skirt),new MeshStandardMaterial({color:0x78786c,roughness:1,side:DoubleSide}));s.name='안양천 모형 가장자리 지형 단면';group.add(s);
 const featureTriangles=renderBridge(group);
 // Nothing is touched until all source meshes, ordered faces and winding have passed.
 for(const [o,indices]of ix){const g=o.geometry.clone();g.setIndex(new BufferAttribute(indices,1));o.geometry=g;}
 ex.add(group);group.updateMatrixWorld(true);
 return ex.userData.dmuAnyangcheonV38={applied:true,atlas:!!atlas,registeredTriangles:changed,surfaceM2:P.waterAreaM2,westCyclewayM:803,eastFootwayM:507,steppingStones:42,bridgeWidthM:52.5,bridgeRenderedM:Math.round(P.bridge.edgeLength[24]),additionalTriangles:featureTriangles,bridgeNominalLengthM:203,waterLevel:P.waterLevel};
}
