import {DataTexture,LinearFilter,LinearMipmapLinearFilter,Matrix4,MeshStandardMaterial,RepeatWrapping,SRGBColorSpace} from 'three';
import {grid,h6,room} from './survey-fit-v49.mjs';

// V07 00:08–11. Staggered stone tiles and narrower boards on the lounge
// side of the diagonal joint. Pitch estimated from the 80 cm door leaves.
function floorFinish(mesh,boards){
 const {position:p,uv}=mesh.geometry.attributes;
 for(let i=0;i<p.count;i++)uv.setXY(i,(p.getZ(i)+mesh.position.z)/1.92,(p.getX(i)+mesh.position.x)/1.92);
 if(mesh.material.map)return;
 const size=256,step=boards?16:64,pixels=new Uint8Array(size*size*4);
 let seed=57;
 for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++){
  const row=Math.floor(y/step),col=(x+row*64)%size;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const grain=(seed/4294967296-.5)*(boards?5:30);
  const joint=y%step===0||col%128===0;
  const tone=240+grain-(row*5+(col>>7)*3)%12-(joint?(boards?12:45):0);
  pixels[i++]=tone;pixels[i++]=tone;pixels[i++]=tone;pixels[i++]=255;
 }
 const map=new DataTexture(pixels,size,size);
 map.colorSpace=SRGBColorSpace;map.wrapS=map.wrapT=RepeatWrapping;
 map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;mesh.material.map=map;
}

// V07 00:02–11. The inner door bank ends flush with the stone return.
// Viewed from the vestibule, the D screen and lounge are on the left.
export function fitH6Lobby(model){
 const {node,box,cut,part,remove}=room(model,'6h-1f',h6);
 const id=k=>'geometry_'+k;
 const wall=new MeshStandardMaterial({color:0xb4b2a9,roughness:.88});
 const jamb=id('82_4');
 // The side wall projected 36 cm into the last leaf. Move the jamb return
 // out to the line of the vestibule wall and close its end at the lift.
 for(const k of ['84_4','85_4','89_5'])cut(id(k),[-7.501,-4.39,-.01,3.40,-1.48,-1.30]);
 box(wall,-7.5,-4.4,-1.96,-1.84,0,3.36);
 box(wall,-7.50,-7.38,-1.84,-1.34,0,3.36);
 box(id('85_4'),-7.5,-4.48,-1.84,-1.829,0,.105);
 box(id('85_4'),-7.502,-7.37,-1.83,-1.33,0,.105);

 // Retain the four surveyed moving leaves, their handles and their pivots.
 const pane=new MeshStandardMaterial({color:0xb8c7c8,transparent:true,opacity:.16,depthWrite:false,roughness:.32});
 for(const k of ['4_5','6_5','8_5','10_5'])node(id(k)).material=pane;
 cut(id('86_4'),[-4.42,-4.38,2.235,3.29,-1.70,1.70]);
 for(const z of [-1.70,.10])box(pane,-4.41,-4.39,z,z+1.60,2.24,3.27);
 // The lower part of the side screen carries the existing white D pattern.
 const frosting=new MeshStandardMaterial({color:0x737c79,roughness:.64});
 box(frosting,-5.67,-4.47,1.888,1.90,.113,2.04);
 box(jamb,-5.68,-4.46,1.876,1.916,2.04,2.08);

 // V34 00:30–36. The triangular seat faces two end-to-end tables.
 // Clear both the skewed desk and the row that ran through the glass,
 // leaving the PC and printer in their own recess.
 for(const k of ['128_4','130_4','82_4'])cut(id(k),[-8.65,-.92,-.008,.76,3.53,8.39]);
 remove(id('148_4'));
 part(['256_2','257_2','258_2','259_2','260_2','261_2','262_2'].map(id),new Matrix4().makeTranslation(-.79,0,0));
 node(id('129_4')).material=new MeshStandardMaterial({color:0xbda582});

 // The stone aisle and wood lounge floor meet at the screen tip.
 const wood=new MeshStandardMaterial({color:0xe3c499,roughness:.75});
 const stone=new MeshStandardMaterial({color:0xb7b6b4,roughness:.85});
 const edge=box(stone,-10.79,-4.40,-1.84,2.025,.001,.007);
 const p=edge.geometry.attributes.position;
 for(let i=0;i<p.count;i++)if(p.getX(i)<0&&p.getZ(i)>0)p.setZ(i,p.getZ(i)-.625);
 edge.geometry.computeVertexNormals();
 floorFinish(edge,false);
 // V07 00:11–14. Continue the same joints into the corridor without
 // covering the flush warning pads beside the classroom entrances.
 floorFinish(box(stone,-90.20,-10.79,-1.4,1.4,.0005,.002),false);
 floorFinish(box(wood,-10.80,-4.40,1.4,8.88,.001,.004),true);
 const yellow=new MeshStandardMaterial({color:0xd6a438,roughness:.9});
 box(yellow,-5.07,-4.8,.12,1.66,.007,.014);
}

export function fitH6LobbyWalk(data){
 grid(data,'6h-1f',h6,[
  [-7.04,-4.61,-1.52,-.25,true],
  [-7.45,-4.45,-1.95,-1.54,false],
  [-9.39,-5.94,1.67,8.46,true],
  [-9.68,-9.39,1.67,3.34,true],
  [-9.61,-9.39,4.62,8.37,true],
  [-9.06,-5.94,2.13,3.36,false],
  [-8.51,-6.65,3.48,7.08,false],
  [-8.04,-7.12,7.08,7.55,false],
  [-5.94,-4.46,1.62,7.22,false],
 ]);
}
