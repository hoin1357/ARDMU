import {BufferGeometry,CanvasTexture,Float32BufferAttribute,Mesh,MeshStandardMaterial,SRGBColorSpace} from 'three';
import {buildings} from './context-wall-layout.mjs';

// Seoul Photo Archive 06G02104Dc20000 / 06G00808Db60000 (street)
// and 06G00803Db72000, R38 (roofs). Leave unreadable fascias unlettered.
// The west frontage already carries the surveyed frames in the export.
const boards=[
 ['IGA mart',0xf7f2ec,'#242056',0x922a63],
 ['',0xede9de,null,0x228d90],
 ['',0xc53319,null,0x812121],
 ['',0x201f20,null,0x323035],
 ['',0xffad26,null,0xe35422],
 ['',0x183031,null,0x133730],
 ['',0x852126,null,0x521f22],
 ['',0x126890,null,0x244372],
 ['',0xf5ece4,null,0x3074ac],
 ['',0x352b27,null,0xab321c],
 ['',0xefe1ce,null,0x876758],
 ['',0x422e26,null,0xb9915d],
 ['',0xe4ae37,null,0x275769],
 ['',0x36447c,null,0x274a70],
 ['',0xece0cc,null,0x9a3527],
 ['',0xedece3,null,0x188873],
 ['',0xece8db,null,0x24755b],
 ['',0xb65122,null,0x8d351c],
 ['미림빌딩',0x343f4b,'#e2dfd9',0x2f3841],
 ['구로성심병원',0xc7c9cc,'#1d3c51',0xc7c9cc],
 ['A TWOSOME PLACE',0x272429,'#f8f4ed',0x8d2c39],
 ['',0x9b211b,null,0x542523],
 ['',0xf7f4e9,null,0xf7f4e9],
 ['',0x1e1f1f,null,0x262523],
 ['',0x251d19,null,0x64261e]
];
const hex=n=>'#'+n.toString(16).padStart(6,'0');

function makeAtlas(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=1024;
 const ctx=canvas.getContext('2d');
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 boards.forEach(([text,bg,ink,band],i)=>{
  ctx.save();ctx.translate((i%2)*512,Math.floor(i/2)*44);ctx.scale(1,44/52);
  rect(0,0,512,52,hex(bg));rect(0,44,512,8,hex(band));
  rect(0,2,512,1,'#ffffff60');
  if(!text){
   for(let j=32;j<512;j+=56){
    rect(j,3,1,40,'#0000002a');rect(j+1,3,1,40,'#ffffff22');
   }
   ctx.restore();return;
  }
  if(i===0){
   rect(0,9,107,9,hex(band));rect(405,9,107,9,hex(band));
   for(const x of [98,389])rect(x,18,25,9,hex(band));
  }
  ctx.font=(i===0?'italic ':'')+'900 38px "Malgun Gothic",Arial,sans-serif';
  ctx.translate(256,0);ctx.scale((i===0?248:i===19?452:i===20?392:330)/ctx.measureText(text).width,1);
  ctx.fillStyle=ink;ctx.textAlign='center';ctx.lineWidth=.55;ctx.strokeStyle=ink;
  ctx.strokeText(text,0,37);ctx.fillText(text,0,37);ctx.restore();
 });
 // Four window displays behind the aluminium sashes. Keep a gutter for mipmaps.
 let seed=63;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 // The last strip is a running bond for the red brick return at No. 6.
 rect(512,528,512,44,'#9d8579');
 for(let row=0;row<10;row++){
  for(let x=512-(row%2)*5;x<1024;x+=10){
   rect(Math.max(512,x),528+row*4.4,9.5,3.8,'hsl(14,35%,'+(27+random()*18)+'%)');
  }
 }
 for(let i=0;i<4;i++){
  ctx.save();ctx.translate((i%2)*512,576+Math.floor(i/2)*224);
  ctx.beginPath();ctx.rect(0,0,512,224);ctx.clip();
  const gradient=ctx.createLinearGradient(0,0,0,224);
  gradient.addColorStop(0,'#14191c');gradient.addColorStop(.55,i%2?'#745544':'#465356');gradient.addColorStop(1,'#171a20');
  rect(0,0,512,224,gradient);
  for(let j=0;j<4;j++){
   const x=j*142+14;
   rect(x,19,95,2,'#bbb4a2');rect(x+3,21,89,4,'#f5f3dd');
   rect(x+30,47,70,108,'#14212abb');rect(x+34,54,63,63,'#748c86aa');
  }
  if(i===2){
   // Display plinths, digital panels and upright handsets.
   for(let x=8;x<492;x+=128){
    rect(x,42,110,80,'#d7d7cc');rect(x+4,46,102,72,'#7798af');
    rect(x+11,54,70,5,'#eaece5');rect(x+11,64,48,3,'#d6e8e4');
    rect(x+35,75,36,43,'#355268');
    rect(x+1,157,110,47,'#d9dcda');rect(x+1,157,110,6,'#b2aaa1');
    for(let j=0;j<4;j++){
     rect(x+9+j*25,138,10,19,'#ece8dc');
     rect(x+10+j*25,140,8,14,j%2?'#423d45':'#487da5');
    }
   }
  }else if(i===0){
   for(let y=94;y<212;y+=27){
    for(let x=0;x<510;x+=10){
     const h=9+random()*13;
     rect(x,y-h,8,h,'hsl('+Math.floor(random()*72)+',48%,'+(24+random()*48)+'%)');
     rect(x+1,y-h*.7,6,3,'#eceac774');
    }
    rect(0,y,512,5,'#c0b9a9');rect(0,y+5,512,4,'#15151499');
   }
  }else{
   for(let x=54;x<510;x+=151){
    rect(x,0,2,58,'#171617');rect(x-13,55,28,8,'#c58f5a');rect(x-8,63,18,3,'#ffe1ab');
    rect(x-46,142,104,7,'#af815c');rect(x,149,6,68,'#161718');rect(x+19,131,30,27,'#3f2721');
   }
  }
  for(let x=1;x<504;x+=54){
   rect(x,32+random()*35,52,83,'#9bceec16');rect(x,26,3,159,'#f1eacc18');
  }
  ctx.transform(1,0,-.47,1,116,0);
  for(const x of [42,120,365])rect(x,0,x===120?14:68,224,'#c0dcf615');
  ctx.restore();
  ctx.save();ctx.translate((i%2)*512,576+Math.floor(i/2)*224);
  const x=42+i*105;
  rect(x,90,57,81,i===2?'#d8aa53':'#ebe3cf');rect(x+4,96,49,10,'#b34333');
  for(let j=0;j<6;j++)rect(x+6,113+j*9,36+random()*8,3,'#463d33');
  ctx.restore();
 }
 const map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 return map;
}

export function fitShoppingStreet(ex,edge,night){
 const positions=[],uv=[],indices=[];
 function wall(x,z,X,Z,y){
  const {box,length:w,c,s}=edge(x,z,X,Z,y);
  function face(u,h,v,width,height,left,top,W,H){
   const i=positions.length/3;
   for(const [a,b] of [[0,1],[1,1],[1,0],[0,0]]){
    const d=u+(.5-a)*width;
    positions.push(x+d*c-v*s,y+h+(1-b)*height,z+d*s+v*c);
    uv.push((left+4+a*(W-8))/1024,1-(top+3+b*(H-6))/1024);
   }
   indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function sign(u,h,width,height,k){
   box(u,h,-.141,width,height,.284,boards[k][1]);
   face(u,h,-.295,width-.032,height-.022,k%2*512,Math.floor(k/2)*44,512,44);
   box(u,h+height,-.16,width+.04,.042,.355,0x797770);
  }
  function shops(keys,H=2.24){
   const width=w/keys.length;
   for(let j=0;j<keys.length;j++){
    const k=keys[j],u=width*(j+.5),trim=k%3===0?0xa79f93:0x423f3e;
    const display=k===22?2:[0,8,12,15].includes(k)?0:k%2?1:3,n=Math.max(3,Math.round(width/1.24)),pitch=(width-.24)/n;
    box(u,-.45,-.048,width-.04,.58,.19,0x6e6c64);
    face(u,.125,-.088,width-.18,H-.12,display%2*512,576+Math.floor(display/2)*224,512,224);
    for(let m=0;m<=n;m++){
     const pier=m===0||m===n;
     box(u+(m-n*.5)*pitch,.08,-.101,pier?.19:.055,H-.06,pier?.23:.089,pier?0x90877a:trim);
    }
    box(u,H-.32,-.125,width-.27,.049,.049,trim);
    box(u+(1-n*.5)*pitch+.088,.88,-.199,.034,.5,.057,0xd7d4c7);
    sign(u,H,width-.085,Math.min(.92,width*.145),k);
    if(k%3===0||k===4||k===5){
     const color=boards[k][3];
     box(u,H-.064,-.449,width-.15,.077,.895,color);
     box(u,H-.176,-.872,width-.15,.137,.055,color);
     box(u,H-.174,-.905,width-.17,.023,.017,0xe4deca);
    }
   }
  }
  return {box,sign,face,shops,w};
 }
 function front(index,side,y,keys,H){
  const ring=buildings[index][4][0],coords=[...ring[side],...ring[(side+1)%ring.length]];
  const f=wall(...coords.map(a=>a*.01),y);
  f.shops(keys,H);
  return f;
 }

 // The red-brick corner has one continuous fascia on three street faces.
 for(let i=0;i<3;i++)front(338,i,-.29,[0],2.11);
 front(200,1,-.55,[4,3,2],2.27);
 front(430,1,-.57,[5,6],2.32);
 front(328,1,-.6,[7,16,15],2.28);
 const pizza=front(111,4,-.015,[1,2]);
 pizza.box(pizza.w*.5,8.1,-.37,pizza.w-.41,.12,.76,0x247b7c);
 pizza.box(pizza.w*.5,7.9,-.72,pizza.w-.41,.21,.09,0x289896);
 // The setback blocks and the older shop shell intersect by 15 cm.
 // Carry the fascia forward and close the returns against both walls.
 const shops=wall(-3.25,15.13,-18.76,12.35,.058);
 shops.box(shops.w*.5,-.12,.29,shops.w,6.62,.61,0xaf9681);
 shops.shops([8,22]);
 for(let j=0;j<6;j++){
  const u=(j+.5)*shops.w/6;
  shops.box(u,3.79,-.048,2.36,1.76,.109,0xc5baab);
  shops.box(u,3.88,-.111,2.21,1.59,.045,0x36494c);
  shops.box(u,3.88,-.137,.038,1.59,.023,0xa9a8a0);
 }
 shops.box(shops.w*.5,6.32,-.064,shops.w+.08,.12,.26,0x75675a);
 // 2018 street view, 경인로47길 6.
 const corner=front(252,3,-.15,[23,10]);
 const {w,box,face}=corner;
 for(let i=0;i<4;i++)face(w/2,3.1+i*.91,-.049,w,.91,512,528,512,44);
 for(let i=0;i<5;i++){
  const u=w*(i+.5)/5;
  box(u,3.4,-.09,2.09,1.99,.135,0x892621);
  box(u,3.5,-.172,1.91,1.78,.043,i%2?0x485053:0x354048);
  box(u,3.5,-.204,.072,1.78,.05,0x963530);
  box(u,4.85,-.21,1.92,.069,.05,0x963530);
 }
 front(155,3,-.24,[12,14,11]);
 front(184,9,-.36,[8]);
 // Roadview 1212986291. Do not duplicate the storefronts in the export
 // or cover the alley entrances. Restore the missing café display between
 // the ground-floor jambs and the red coping above the second floor.
 const cafe=wall(-128.402,-13.118,-137.002,-15.078,-.286);
 cafe.face(cafe.w/2,.16,-.097,cafe.w-.19,2.41,512,576,512,224);
 cafe.sign(cafe.w/2,2.59,cafe.w-.07,1.14,20);
 for(let i=0;i<=6;i++)cafe.box(.11+i*(cafe.w-.22)/6,.13,-.119,.062,2.46,.067,0x262930);
 cafe.box(cafe.w*.5,.096,-.146,cafe.w,.128,.166,0x373636);
 cafe.box(cafe.w*.5,5.94,-.191,cafe.w+.059,.175,.247,0x932a39);
 const side=wall(-125.995,-23.457,-128.402,-13.118,-.286);
 side.sign(side.w*.5,5.02,side.w-.34,.858,20);

 front(219,0,-.53,[7,9,14]);
 front(221,0,-.84,[11]);
 front(148,0,-1.12,[6,16,13]);
 front(193,0,-1.53,[15,4]);
 front(357,0,-1.82,[17]);
 const mirim=front(153,3,-.82,[5,3,2]);
 mirim.sign(mirim.w*.5,16.94,5.96,.92,18);
 front(153,0,-.82,[12,13]);
 front(381,0,-.65,[10]);
 front(410,0,-.49,[14]);
 front(118,10,-.51,[4,11,7,5]);

 // Raised parapet and roof rail above the existing hospital wall photo.
 const medical=wall(-32.936,86.22,-32.936,102.22,28.796);
 medical.sign(7.8,-1.46,12.85,1.61,19);
 const end=wall(-50.728,86.22,-32.936,86.22,28.796);
 for(const {box,w} of [medical,end]){
  box(w*.5,.9,.131,w,.124,.24,0x456373);
  for(let i=0;i<8;i++)box((i+.5)*w/8,0,.131,.115,.93,.17,0x456373);
 }

 const geometry=new BufferGeometry();
 geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const map=makeAtlas();
 const material=new MeshStandardMaterial({map,roughness:.44,emissiveMap:map,emissive:0xffffff,emissiveIntensity:0});
 const mesh=new Mesh(geometry,material);
 mesh.onBeforeRender=()=>{material.emissiveIntensity=night.value*.61};
 mesh.name='경인로와 47길 · 상점과 옥상 간판';mesh.userData.dmuLettering=true;
 mesh.receiveShadow=true;ex.add(mesh);
}
