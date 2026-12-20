import {BufferAttribute,DataTexture,LinearFilter,LinearMipmapLinearFilter,Matrix3,RepeatWrapping,RGFormat,RGBAFormat,SRGBColorSpace,Vector3} from 'three';
import {legacyIOS} from './ios-compat.js';

// All repeats are in metres. Generate the swatches once, retaining the survey
// meshes, their face indices, and the second UV set used by the ceiling lights.
function swatches(){
 let seed=6018;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
 const field=Float32Array.from({length:65536},random);
 const sample=(x,y)=>field[(x&255)+((y&255)<<8)];
 function noise(u,v,w,h=w){
  const a=u*w,b=v*h,x=Math.floor(a),y=Math.floor(b);
  const tx=a-x,ty=b-y,s=tx*tx*(3-2*tx),t=ty*ty*(3-2*ty);
  const x0=x&(w-1),x1=(x+1)&(w-1),y0=y&(h-1),y1=(y+1)&(h-1);
  return (sample(x0,y0)*(1-s)+sample(x1,y0)*s)*(1-t)+(sample(x0,y1)*(1-s)+sample(x1,y1)*s)*t;
 }
 const maps=new Map(),edge=x=>Math.abs(x-Math.round(x));
 return kind=>{
  if(maps.has(kind))return maps.get(kind);
  const size=(/^(boards|formed|grit|slab|granite)$/.test(kind)?512:256)/(legacyIOS?2:1);
  const diffuse=new Uint8ClampedArray(size*size*4),relief=new Uint8ClampedArray(size*size*2);
  const wood=kind==='boards'||kind==='veneer';
  for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++,i++){
   const u=(x+.5)/size,v=(y+.5)/size,fine=random(),cloud=noise(u,v,8),pore=noise(u,v,64);
   let value=236,depth=130,rough=210,hue=0,joint=0;
   if(wood){
    // Sawn fibres bend around the larger growth rings. Offset the grain
    // independently on both sides of the staggered end joints.
    const row=Math.floor(v*8),shift=sample(row,7),board=u*2+shift;
    const offset=kind==='boards'?sample(Math.floor(board)&1,row+13):0;
    const ring=v+offset+.018*noise(u,v,4,8)+.006*noise(u,v,8,16);
    const grain=noise(u,ring,4,128),fibre=noise(u,ring,16,256);
    value=220+31*offset+24*grain+22*fibre+8*fine+7*cloud+6*Math.sin(402.124*ring);
    if(kind==='boards')joint=Math.max(0,1.3-Math.min(edge(v*8)/8,edge(board)/2)*size);
    hue=offset*10+grain*6;
    rough+=32*fibre+50*offset;
    depth+=27*fibre+11*grain;
   }else if(kind==='formed'){
    // P69, P72, P80: formwork joints and the small circular tie recesses
    // continue at the same height round the concrete piers and the long wall.
    const pin=Math.hypot(edge(u*4+.5),edge(v*4+.5));
    joint=Math.max(0,1.35-size*Math.min(edge(u),edge(v*2)/2));
    value=228+22*cloud+13*pore+14*fine+9*noise(u,v,128,8);
    if(pin<.047){value+=pin<.034?-118:18;depth-=96;}
    if(fine<-.489){value-=38;depth-=50;}
    depth+=12*pore+16*fine;
   }else if(kind==='grit'||kind==='granite'||kind==='terrazzo'){
    // The 4H corridors have larger white and dark stone chips, 6H has a
    // finer polished aggregate in staggered 48 × 96 cm slabs (P50–53).
    const coarse=kind!=='granite';
    const chip=noise(u,v,kind==='terrazzo'?128:256)+fine*.22;
    const speck=chip>.24?61:chip<-.25?-78:chip*46;
    value=(coarse?179:215)+speck*(coarse?1:.58)+fine*(coarse?48:56)+16*cloud;
    if(kind==='terrazzo'){
     // V04 00:07–13. Dark brown binder, small angular pale chips.
     // Keep the chips flush so they diffuse the light instead of glinting.
     const fleck=noise(u+.002*pore,v+.002*cloud,64)+.17*fine;
     // Soften the chip boundaries: a hard cutoff produces isolated bright
     // texels that flash as the camera travels along the corridor.
     const light=Math.max(0,Math.min(1,(chip-.245)/.17));
     const pale=Math.max(0,Math.min(1,(fleck-.25)/.16));
     value=82+chip*48+76*light*light+42*pale*pale+fine*10+10*cloud;
     rough=248;
    }
    if(!coarse){
     const row=Math.floor(v*4),col=u*2+row*.5;
     value+=15*sample(Math.floor(col)&1,row);
     joint=Math.max(0,1.6-Math.min(edge(col)/2,edge(v*4)/4)*size);
    }
    hue=chip*10;
    if(kind!=='terrazzo')rough+=speck*.24;
    depth+=10*fine;
   }else if(kind==='cloth'){
    const warp=Math.sin((x+.5)*Math.PI*.5),weft=Math.sin((y+.5)*Math.PI*.5);
    const thread=(warp*weft>0?warp:weft)*(.76+.46*pore);
    value=229+24*thread+15*cloud+32*fine;
    depth+=48*thread+15*fine;
    rough=244-13*thread;
   }else if(kind==='brush'){
    const line=noise(u,v,4,256);
    value=235+line*22+fine*8;
    depth+=line*43;
    rough+=line*60;
   }else if(kind==='paint'||kind==='ceiling'||kind==='ceramic'||kind==='mosaic'){
    value=246+5*cloud+5*fine+3*pore;
    if(kind==='ceiling')joint=Math.max(0,1.1-size*Math.min(edge(2*u),edge(2*v))/2);
    if(kind==='mosaic'){
     value+=24*sample(Math.floor(u*8),Math.floor(v*8));
     joint=Math.max(0,1.2-size*Math.min(edge(8*u),edge(8*v))/8);
    }
    depth+=fine*14;
   }else{
    // Calcite threads and honed patches. Most lobby joints already exist
    // as surveyed strips, so only draw new grooves on otherwise bare floors.
    const vein=edge(u*2+v*3+.74*cloud+.21*noise(u,v,16)+.1*pore);
    value=217+17*cloud+13*noise(u,v,16)+13*pore+14*fine;
    if(kind==='slab'||kind==='sand'){
     // Layer fine mineral seams over the broad colour changes of honed stone.
     const seam=Math.max(0,1-vein*36);
     const band=noise(u+.13*cloud,v+.08*pore,4,8);
     value+=band*17+seam*(kind==='slab'?23:10);
     rough+=band*39+seam*17;
    }
    if(kind==='sand')value+=5*cloud+10*noise(u,v,32);
    if(kind==='polished'){
     const tone=sample(Math.floor(u*2),Math.floor(v*2));
     value+=tone*10;
     rough+=tone*26;
     joint=Math.max(0,1.15-size*Math.min(edge(u*2),edge(v*2))/2);
    }
    depth+=16*cloud+7*pore;
    rough+=33*cloud+18*pore;
   }
   value-=joint*53;
   diffuse[4*i]=value+hue;diffuse[4*i+1]=value;diffuse[4*i+2]=value-hue;diffuse[4*i+3]=255;
   relief[2*i]=depth-95*joint;relief[2*i+1]=rough+18*fine+36*joint;
  }
  function texture(array,format){
   const t=new DataTexture(new Uint8Array(array.buffer),size,size,format);
   if(format===RGBAFormat)t.colorSpace=SRGBColorSpace;
   t.wrapS=t.wrapT=RepeatWrapping;t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;
   t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
   return t;
  }
  const map=texture(diffuse,RGBAFormat),surface=texture(relief,RGFormat);
  const set={map,roughnessMap:surface,bumpMap:surface};
  maps.set(kind,set);
  return set;
 };
}

// Swatch, colour, roughness, width, height, relief height, metalness.
// P14–16: glossy porcelain. V01/V28: darker tile reflecting the ring lights.
// P82/V04: different stone mixtures on the two floors of Hall 4.
const floors={
 '1h-1f':['sand',0xe8d9c8,.50,2.4],
 '1h-4f':['polished',0x827b75,.17,1.2],
 '3h-1f':['ceramic',0xeeeae3,.18,1.2],
 '4h-1f':['grit',0xc1b5a2,.34,1.25],
 '4h-6f':['terrazzo',0xe1c4ae,.95,.61,.61,.0002],
 '6h-1f':['granite',0xddd7c9,.29,1.92],
 'lib-1f':['slab',0xd9d4cc,.45,2.4],
 'lib-4f':['slab',0xb1aaa2,.39,2.4],
 inside8f1:['sand',0xc3bfb7,.36,2.4],
 inside8f4:['grit',0x9e8680,.29,.78]
};
const steel=['brush',null,.37,.86,.48,.0003,.62];
const walnut=['boards',0xab7956,.38,2.4,1.28];
const maple=['boards',0xe6c491,.40,2.4,1.28];
function finish(floor,mesh){
 const m=mesh.material,n=m.name;
 if(!m.isMeshStandardMaterial||m.transparent||m.vertexColors||mesh.userData.dmuLettering||mesh.userData.dmuGlass)return;
 // The 6H aisle is a thin survey overlay, as are the D-Study boards on
 // both sides of the planter. Their underlying geometry stays in place.
 if(floor==='6h-1f'&&!n){
  if(m.map&&/^Survey 6h-1f (8|9|10)$/.test(mesh.name))return mesh.name.endsWith('10')?maple:floors[floor];
  if(mesh.name==='Survey 6h-1f 10'&&m.color.getHex()===0x4b4e50)return ['sand',0x484c4f,.23,1.92];
  if(m.color.getHex()===0xaaa79f)return ['sand',0xb8b4ac,.62,1.6];
 }
 if(m.map&&n!=='Plan tile')return;
 if(n==='Plan veneer725443'&&mesh.name.startsWith('Survey lib-1f '))return walnut;
 if(n==='Plan tile'||n==='atrium_floor'||n==='floor'||n==='Plan hqPolishedFloor')return floors[floor];
 if(n==='Plan neutralFloor')return floor==='3h-1f'?floors[floor]:['slab',0xd0c9bd,.48,2.4];
 if(n==='Plan charcoalTile')return ['slab',0x646467,.44,1.8];
 if(n==='Plan cubeGreigeTile')return ['slab',0xbfbab3,.51,2.4];
 if(n==='Plan hall6Granite')return ['slab',0x888681,.59,1.7];
 if(n==='Plan outdoorTile'||n==='Plan plazaGranite')return ['polished',0xc2bbb0,.76,1.2];
 if(n==='Plan hall4LobbyGranite')return ['grit',0x69635f,.45,.92];
 if(n==='Plan hqStairStone')return ['slab',0x776257,.40,1.5];
 if(n==='Plan stone'||n==='stone'||n==='darkstone')return ['slab',n==='Plan stone'?0xbfb7ac:null,.48,1.5];
 if(/marble/i.test(n))return ['slab',0xe5ddd0,.29,1.75];
 if(/^(?:Plan fabric|lib-photo-afabric|HQ-review-seat|shop_seat)|upholstery$| (?:black|white)Seat$/.test(n))return ['cloth',null,.81,.36,.36,.00045];
 if(/^(?:HQ-review-wood|Library photo B wood(?:Lip)?|H8 public shell woodTrim|lib-photo-awoodSeat)$/.test(n))return ['veneer',null,.49,1.3,.68];
 if(n==='Plan readingOak'||n==='Plan oak')return floor.startsWith('lib')?walnut:maple;
 if(n==='Plan clubRoofBoards')return ['boards',0x9d846d,.73,2.4,1.28];
 if(n==='Plan hall6Wood')return ['veneer',0xeac896,.48,1.75,.72];
 if(floor==='inside8f1'&&n==='wood')return ['veneer',0xc49c85,.5,1.6,.68];
 if(/^Plan veneer|^wood$|^lib-photo-a(wood|shelf)$/.test(n))return ['veneer',null,.47,1.5,.67];
 if(n==='concrete')return ['formed',0xc3c0ba,.84,1.8,1.8,.003];
 if(n==='Plan wall'&&floor==='1h-4f')return ['slab',0xfffdf7,.45,2.6];
 if(n==='Plan wall')return ['paint',0xedeae3,.82,.8];
 if(n==='Plan ceiling'||n==='Plan hall3LobbyCeiling')return [floor==='3h-1f'||floor==='4h-6f'?'ceiling':'paint',0xf3f1ea,.89,1.2];
 if(/^Plan (hall6Plenum|darkCeiling|libOpenCeiling)$/.test(n))return ['paint',0x3a3b3a,.8,.8];
 if(n==='Plan baseboard'||n==='skirting')return ['brush',null,.55,.6,.35,.0002,.22];
 if(n==='Plan h4CoreCheckPlateB')return ['brush',0x939a9c,.56,.4,.4,.0004,.53];
 if(n==='Plan 84ad9f'&&floor==='lib-4f')return ['mosaic',0x91b3a9,.30,.8,.8,.0018];
 if(n==='Plan 313e52'||n==='Plan blueCubeMetal')return ['brush',null,.28,.85,.4,.0003,.38];
 if(/^(Plan frame|Plan .*Steel|Plan hqStairMetal|steel|metal|h8_lift_etched|shop_frame|h6_duct|Library  alloy)$/.test(n))return steel;
 if(n==='Plan hqSocialCarpet')return ['grit',0x82866f,.95,.25];
 if(n==='Plan rubber'||n==='Plan h3DenseEastMat')return ['grit',0x484747,.95,.25];
 if(/^(wall|white|chalk|h4_locker|h4_beam|Plan (b2b1ab|aec2a9|343536)|Campus Commons  brick)$/.test(n))return ['paint',null,.77,.8];
}

function project(mesh,floor,kind,w,h){
 const {geometry:g,matrixWorld:matrix}=mesh,{position,normal}=g.attributes;
 const coords=new BufferAttribute(new Float32Array(position.count*2),2);
 const p=new Vector3(),n=new Vector3(),mat=new Matrix3().getNormalMatrix(matrix);
 // Preserve the diagonal bays, including the staggered joints at the 6H lifts.
 const angle=(floor==='6h-1f'?12.787:floor.startsWith('inside8')?13:0)*Math.PI/180;
 const c=Math.cos(angle),s=Math.sin(angle);
 for(let i=0;i<position.count;i++){
  p.fromBufferAttribute(position,i).applyMatrix4(matrix);
  n.fromBufferAttribute(normal,i).applyNormalMatrix(mat);
  const x=p.x+(floor==='6h-1f'?69.623:0),z=p.z+(floor==='6h-1f'?104.911:0);
  const a=x*c+z*s,b=z*c-x*s;
  let u=a,v=b;
  if(Math.abs(n.y)<.7){
   const along=Math.abs(n.x*c+n.z*s)>Math.abs(n.z*c-n.x*s)?b:a;
   u=kind==='veneer'?p.y:along;
   v=kind==='veneer'?along:p.y;
  }else if(floor==='6h-1f'&&(kind==='boards'||kind==='granite')){
   u=b;v=a;
  }
  coords.setXY(i,u/w,v/h);
 }
 g.setAttribute('uv',coords);
}

// The original plan has flush metal jambs on the same plane as the wall.
// Give the trim a small depth priority without moving any door or collider.
function frameDepth(shader){
 shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
  #include <project_vertex>
  #ifdef USE_REVERSED_DEPTH_BUFFER
   gl_Position.z*=1.00003;
  #endif
 `);
 shader.fragmentShader=shader.fragmentShader.replace('#include <logdepthbuf_fragment>',`
  #include <logdepthbuf_fragment>
  #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
   gl_FragDepth=max(0.,gl_FragDepth-.000004);
  #endif
 `);
}

export async function finishInteriors(model,pause){
 const maps=swatches(),coatings=new Map(),mapped=new Set();
 const floors=[];
 model.traverse(node=>{
  if(node.userData.dmuFloor&&!node.userData.dmuWashroom)floors.push(node);
 });
 let count=0;
 for(const floor of floors){
  const id=floor.userData.dmuFloor;
  floor.traverse(mesh=>{
   if(!mesh.isMesh||!mesh.geometry.attributes.normal)return;
   for(let p=mesh;p&&p!==floor;p=p.parent)if(p.userData.dmuWashroom)return;
   const rule=finish(id,mesh);
   if(!rule)return;
   const [kind,color,rough,w,h=w,bumpScale=.00065,metalness=0]=rule;
   const base=mesh.material,key=base.id+'-'+kind+'-'+color+'-'+rough;
   let material=coatings.get(key);
   if(!material){
    material=base.clone();
    if(color!=null)material.color.setHex(color);
    Object.assign(material,maps(kind),{roughness:Math.min(1,rough*1.18),metalness,bumpScale});
    if(base.name==='Plan frame')material.onBeforeCompile=frameDepth;
    coatings.set(key,material);
   }
   if(!mapped.has(mesh.geometry)){
    project(mesh,id,kind,w,h);
    mapped.add(mesh.geometry);
   }
   mesh.material=material;
   count++;
  });
  // Let WebKit reclaim temporary projection and texture data between floors.
  if(legacyIOS)await pause();
 }
 return count;
}
