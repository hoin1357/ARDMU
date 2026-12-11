import {BufferGeometry,BufferAttribute,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,SRGBColorSpace,RGBAFormat,DoubleSide,Vector3} from 'three';
const RUNS={"exterior_108_132_144@1":[[49623,54,"h2-middle",[67.432,22.914,-84.356]],[49785,54,"h2-divider",[67.432,22.53,-84.356]],[50091,62,"h2-middle",[97.864,22.914,-83.244]],[50277,62,"h2-divider",[97.864,22.53,-83.244]]],"exterior_84_108_108@1":[[1284,54,"h2-upper",[67.43,24.45,-84.358]],[1446,54,"h2-lower",[67.43,20.946,-84.358]],[1608,62,"h2-upper",[97.862,24.45,-83.246]],[1794,62,"h2-lower",[97.862,20.946,-83.246]]],"exterior_108_108_108@1":[[1650,2,"soffit",[-32.192,15.538,-91.302]],[1686,2,"soffit",[-21.096,15.538,-91.302]],[1722,2,"soffit",[-0.888,15.538,-91.302]]],"exterior_204_192_180@1":[[540,3,"pave",[-5.442,12.692,-90.22]],[582,2,"pave",[11.902,12.692,-89.908]],[603,3,"pave",[-37.002,12.692,-91.068]],[618,4,"pave",[-7.618,12.692,-90.22]]]};
// All supports are existing, owner-photo-registered faces. The rendered classroom/door
// geometry, navigation, hinges and GLB source remain unmodified. No fetched assets.
const pt=new Vector3();
const mats={'h2-upper':0x424d5c,'h2-middle':0x86aba8,'h2-divider':0x749796,'h2-lower':0x3e4953};
function skin(g){const n=new BufferGeometry();for(const [k,a] of Object.entries(g.attributes))n.setAttribute(k,a);for(const x of g.groups)n.addGroup(x.start,x.count,x.materialIndex);n.boundingBox=g.boundingBox?.clone();n.boundingSphere=g.boundingSphere?.clone();n.setIndex(g.index);return n;}
function tile(kind){
 const size=128,a=new Uint8Array(size*size*4),shade=kind==='pave';
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,xx=(x+.5)/size,yy=(y+.5)/size;
 const hash=(Math.imul(x+7,19937)^Math.imul(y+13,337))>>>0;
 let c;if(shade){const gx=(xx*4)%1,gy=(yy*4)%1,line=Math.min(gx,gy,1-gx,1-gy),f=Math.min(1,Math.max(0,(line-.018)/.021)),v=((Math.floor(xx*4)*7+Math.floor(yy*4)*5)%13)-6+(hash%9-4)*.45;
 c=[81+(183+v-81)*f,80+(177+v-80)*f,75+(166+v-75)*f];}
 else{const rib=(xx*4)%1,m=rib<.1?-10:rib<.20?3:0;c=[59+m,65+m,67+m];}
 for(let j=0;j<3;j++)a[i+j]=Math.round(c[j]);a[i+3]=255;}
 let src=a,n=size,mips=[];while(true){mips.push({n,mask:n-1,bytes:src});if(n===1)break;let d=new Uint8Array(n*n),nn=n/2;for(let y=0;y<nn;y++)for(let x=0;x<nn;x++){let i=(y*nn+x)*4,j=(2*y*n+2*x)*4;for(let h=0;h<3;h++)d[i+h]=Math.round((src[j+h]+src[j+4+h]+src[j+4*n+h]+src[j+4*n+4+h])/4);d[i+3]=255;}n=nn;src=d;}
 const t=new DataTexture(a,size,size,RGBAFormat);t.wrapS=t.wrapT=RepeatWrapping;t.colorSpace=SRGBColorSpace;t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;t.anisotropy=4;t.mipmaps=mips.map(({n,bytes})=>({data:bytes,width:n,height:n}));t.userData.dmuContextMips=mips;t.generateMipmaps=false;t.needsUpdate=true;return t;
}
export function refineH23PhotoExteriors(model){
 const prior=model.userData.h23PhotoV42;if(prior)return prior;
 model.updateMatrixWorld(true);const e=model.getObjectByName('DMU_EXTERIOR'),fl=model.getObjectByName('DMU_FLOOR_3h-1f'),wing=fl?.getObjectByName('geometry_33_1'),g=wing?.geometry,roof=e?.getObjectByName('exterior_192_192_180@1');
 if(!e||!g?.index||!roof?.geometry?.attributes.position)throw Error('H23 original groups unavailable');
 const world=(o,v,i)=>pt.fromBufferAttribute(v,i).applyMatrix4(o.matrixWorld);
 const eq=(v,p,t=.003)=>Math.max(...v.toArray().map((x,k)=>Math.abs(x-p[k])))<=t;
 for(const [off,xyz] of [[0,[-41.57,13,-67.87]],[36,[13.03,13,-67.87]],[51,[13.03,13,-67.69]]])if(!eq(world(wing,g.attributes.position,g.index.getX(off)),xyz))throw Error('H3 wing shell changed');
 const ri=[3,4,5,32,33,51];for(const id of ri)if(!eq(world(roof,roof.geometry.attributes.position,id),[99.16,id<6?26.032:30.176,-82.248],.007))throw Error('H2 roof return does not match original');
 for(const [name,runs] of Object.entries(RUNS)){const o=e.getObjectByName(name),gg=o?.geometry;if(!gg?.index)throw Error('Missing H23 native mesh: '+name);for(const [off,n,tag,abc] of runs)if(!eq(world(o,gg.attributes.position,gg.index.getX(off)),abc))throw Error('H23 guard: '+name+':'+off);}
 const group=new Group();group.name='현장 사진 대조 · 2호관 안마당 / 3호관 후면';e.add(group);
 // Only the concave outer cap's one existing plan corner was ahead of the native
 // upper glazing. Retuck it to the intersection of the setbacks, preserving cap,
 // column positions and height. All other corners of the roof are unchanged.
 const rg=skin(roof.geometry),rp=rg.attributes.position.clone();for(const id of ri){const q=world(roof,rg.attributes.position,id).clone();q.x=98.28;q.z=-84.80;roof.worldToLocal(q);rp.setXYZ(id,q.x,q.y,q.z);}rp.needsUpdate=true;rg.setAttribute('position',rp);rg.computeBoundingBox();rg.computeBoundingSphere();roof.geometry=rg;
 let piles={},tri=0;for(const [name,runs]of Object.entries(RUNS)){const o=e.getObjectByName(name),src=o.geometry,ix=src.index,ids=ix.array.slice();for(const [off,n,k]of runs){const pl=piles[k]??={p:[],uv:[]};for(let j=off;j<off+3*n;j+=3){for(let z=0;z<3;z++){const a=world(o,src.attributes.position,ix.getX(j+z)).clone();if(k==='pave'||k==='soffit')pl.uv.push((a.x+37)/(k==='pave'?.464:.50),(a.z+91.07)/(k==='pave'?.464:.50));e.worldToLocal(a).toArray(pl.p,pl.p.length);}ids[j+1]=ids[j+2]=ids[j];tri++;}}
 const out=skin(src);out.setIndex(new BufferAttribute(ids,1));o.geometry=out;}
 for(const [k,p]of Object.entries(piles)){const gg=new BufferGeometry();gg.setAttribute('position',new Float32BufferAttribute(p.p,3));if(p.uv.length)gg.setAttribute('uv',new Float32BufferAttribute(p.uv,2));gg.computeVertexNormals();const mm=new MeshStandardMaterial({color:mats[k]||0xffffff,roughness:p.uv.length?.86:.48,metalness:p.uv.length?.01:.09,side:DoubleSide,...(p.uv.length?{map:tile(k)}:{})});let mesh=new Mesh(gg,mm);mesh.name='H23 photo '+k;if(p.uv.length){mesh.userData.dmuPhotoFinishV42=true;mesh.userData.dmuContextWallsInferred=true;}// compatible Canvas per-pixel mip decoder flag
 group.add(mesh);}
 // The two archive indoor wall prisms stand 38cm in front of the restored plaza
 // facade. Split only these 24 triangles. All 72 index entries remain present in
 // the floor when inside it; a separate exterior view never masks a door leaf.
 const oldIx=g.index,base=oldIx.array.slice();for(let j=0;j<72;j+=3)base[j+1]=base[j+2]=base[j];
 const innerGeom=skin(g);innerGeom.setIndex(new BufferAttribute(oldIx.array.slice(0,72),1));const inner=new Mesh(innerGeom,wing.material);inner.name='H3 두 실내 벽 · 원본 실내 시야';inner.matrix.copy(wing.matrix);inner.matrixAutoUpdate=false;inner.userData.dmuViewVisibility=true;inner.layers.mask=wing.layers.mask;inner.renderOrder=wing.renderOrder;wing.parent.add(inner);
 const retained=skin(g);retained.setIndex(new BufferAttribute(base,1));wing.geometry=retained;model.updateMatrixWorld(true);
 const result={applied:true,exteriorFaces:tri,roofCorners:1,indoorShellFaces:24,reset(){inner.visible=true;},update(walk,zone){inner.visible=!!walk&&zone==='floor:3h-1f';return !inner.visible;}};model.userData.h23PhotoV42=result;return result;
}
