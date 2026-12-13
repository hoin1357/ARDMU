import {BufferGeometry,CylinderGeometry,DodecahedronGeometry,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,SphereGeometry,Vector3} from 'three';
import {details} from './detail-kit-v58.mjs';
import {makePortal} from './walk-world.js';

// P01, V05 42–44 s. In the exterior export both pairs were baked into
// the stationary façade. Measurements here are the original jamb positions.
const entries=[
 ['h4-plaza','광장 정문 왼쪽',-46.30,12.94,15.26,-54.44,-52.68],
 ['h4-plaza-right','광장 정문 오른쪽',-46.30,12.94,15.26,-52.54,-50.99],
 ['h4-field','운동장 후문 왼쪽',-66.45,11.39,13.55,-56.417,-54.423],
 ['h4-field-right','운동장 후문 오른쪽',-66.45,11.39,13.55,-54.267,-52.273],
];

function pair([id,label,x,y,top,z,Z]){
 const end=[x,y,(z+Z)/2];
 return {id,label:'4호관 '+label,floor:'4h-1f',leaves:[z,Z].map((w,i)=>({
  node:'Door_'+id+'_'+i,hinge:[x,y,w],end,top,angle:(i?-1:1)*(x< -60?1:-1)*Math.PI/2,thickness:.075
 }))};
}

export function registerHall4Doors(data){
 data.route.starts['review-h4-field-ramp'].p[2]=-54.345;
 const floor=data.worldNav.floors['4h-1f'];
 // Keep the old collision mask on the two sidelights and the central post.
 const closed=floor.walkBlocks.find(b=>b.id==='h4-plaza-closed-facing');
 const spans=entries.slice(0,2).map(s=>[s[5]+.237,s[6]-.237]);
 const [x,z,X,Z]=closed.bounds;
 floor.walkBlocks=floor.walkBlocks.filter(b=>b!==closed);
 for(const [i,[a,b]] of [[z,spans[0][0]],[spans[0][1],spans[1][0]],[spans[1][1],Z]].entries())
  floor.walkBlocks.push({...closed,id:'h4-plaza-jamb-'+i,bounds:[x,a,X,b]});
 for(const spec of entries){
  const bank=pair(spec),[x,y,z]=bank.leaves[0].end;
  const portal=makePortal(x< -60?{...bank,outside:[x-.60,y,z],inside:[x+.74,y,z]}:
   {...bank,outside:[x+.72,y,z],inside:[x-.74,12.75,z]});
  if(x< -60)portal.standOutside=[x-1.45,11.55,z];
  data.doors.push(bank);
  data.worldNav.portals.push(portal);
 }
 // During the asynchronous model load the new apron has no scene mesh yet.
 return (s,x,z)=>{if(s.y>=11.05&&s.y<=12.95&&x>=x0&&x<=-66.59&&z>=z0&&z<=z3)return level(x,z);};
}

export function fitHall4Doors(model,tools){
 fitField(model,tools);
 fieldBed(model,tools);
 const {group,box,cut}=tools;
 const shell=model.getObjectByName('DMU_EXTERIOR');
 const opening=[-46.41,12.93,-54.49,-46.19,15.34,-50.94];
 for(const id of ['168_180_180','84_96_96'])cut(shell.getObjectByName('exterior_'+id+'@1'),opening);
 // P01 shows a single T-shaped strip by the door. Keep its tactile studs.
 for(const id of ['216_180_72','228_204_72'])cut(shell.getObjectByName('exterior_'+id+'@1'),[-46.25,12.938,-53.7,-43.33,12.96,-52.47]);
 const glass=new MeshStandardMaterial({color:0x93aaa9,transparent:true,opacity:.22,depthWrite:false,roughness:.38});
 const metal=0x394444;
 for(const spec of entries){
  const {leaves}=pair(spec),[,,x,y,top,z,Z]=spec;
  // P01 and P57. The plaza pulls span about two fifths of the leaf.
  // The field entrance uses a shorter, lower pair close to the seam.
  const [low,high,inset,radius]=x< -60?[.73,1.24,.078,.017]:[.72,1.67,.093,.026];
  box('H4 head',metal,x-.04,x+.04,top,top+.065,z-.03,Z+.03);
  for(const {node,hinge,end} of leaves){
   const a=hinge[2],b=end[2],side=Math.sign(b-a);
   box('H4 jamb',metal,x-.04,x+.04,y,top,a-.02,a+.02);
   const leaf=new Group();leaf.name=node;group.add(leaf);
   const grip=b-side*inset;
   leaf.add(
    box('H4 pane',glass,x-.014,x+.014,y+.02,top-.01,Math.min(a,b)+.01,Math.max(a,b)-.01),
    box('H4 stile',metal,x-.017,x+.017,y+.02,top-.01,b-.009,b+.009)
   );
   for(const r of [-1,1]){
    const u=x+.087*r;
    leaf.add(box('H4 pull',0x212829,u-radius,u+radius,y+low,y+high,grip-radius,grip+radius));
    for(const h of [low+.044,high-.068])leaf.add(box('H4 mount',metal,Math.min(x,u),Math.max(x,u),y+h,y+h+.024,grip-.012,grip+.012));
   }
  }
 }
}

// The retained crown forks at (-41.63,16.53,-45.19), above the paving.
function plazaTree({group,block},box){
 const x=-41.86,z=-45.356,y=12.916;
 const bark=new MeshStandardMaterial({color:0x615042,roughness:.96});
 const up=new Vector3(0,1,0);
 function limb(a,b,r,R){
  const dir=new Vector3().subVectors(b,a);
  const mesh=new Mesh(new CylinderGeometry(R,r,dir.length(),10),bark);
  mesh.name='H4 Edge tree trunk';
  mesh.position.lerpVectors(a,b,.5);
  mesh.quaternion.setFromUnitVectors(up,dir.normalize());
  group.add(mesh);
 }
 const foot=new Vector3(x,y,z),fork=new Vector3(-41.63,16.53,-45.19);
 limb(new Vector3(x,y-.03,z),new Vector3(x+.04,y+.49,z),.31,.213);
 limb(new Vector3(x+.035,y+.39,z),fork,.218,.135);
 limb(fork,new Vector3(-41.78,16.91,-45.025),.14,.105);
 limb(new Vector3(-41.69,15.49,-45.24),new Vector3(-42.69,15.73,-45.9),.107,.057);
 limb(new Vector3(-41.69,15.31,-45.24),new Vector3(-41.43,15.65,-44.37),.098,.052);
 block(x-.22,x+.22,z-.22,z+.22,y-.25,y+2.5);

 // Flush tree well. Batch the slats and kerb with the existing plaza fittings.
 box(0x44372c,x-.8,x+.8,z-.8,z+.8,y-.03,y+.008);
 for(let i=0;i<7;i++){
  const a=2.4*i;
  limb(new Vector3(x,y+.19,z),foot.clone().add(new Vector3(.45*Math.sin(a),0,.45*Math.cos(a))),.125,.018);
 }
 for(const s of [-1,1]){
  const u=x+s*.83,v=z+s*.83;
  box(0x96938a,u-.05,u+.05,z-.88,z+.88,y-.02,y+.031);
  box(0xa19f96,x-.78,x+.78,v-.05,v+.05,y-.02,y+.031);
  for(let i=-12;i<=12;i++){
   const a=x+i*.062,b=z+s*(Math.abs(i)<8?.47:0),c=z+s*.78;
   box(0x434441,a-.022,a+.022,Math.min(b,c),Math.max(b,c),y+.006,y+.024);
  }
 }
}

// P55–57. Layered clipped evergreens behind the bench, along the hall
// side of the hedge. Leave the two pale stripes and sloping apron free.
function fieldBed(model,tools){
 const {box,part,finish}=details(model,null),rim=0xaaa498;
 plazaTree(tools,box);
 tools.block(-70.26,-68.74,-68.48,-61.64,12.1,12.72);
 tools.box('Field bed',0x69513a,-70.25,-68.75,12.34,12.424,-68.47,-61.65);
 for(const x of [-70.28,-68.78])box(rim,x,x+.06,-68.51,-61.61,12.345,12.453);
 for(const z of [-68.51,-61.67])box(rim,-70.22,-68.78,z,z+.06,12.345,12.453);
 const crown=new DodecahedronGeometry(),leaf=new MeshStandardMaterial({color:0x566c37,flatShading:true});
 for(const [x,z,h] of [[-69.35,-67.47,2.62],[-69.29,-64.85,3.21],[-69.28,-62.54,2.32]]){
  part(new CylinderGeometry(.049,.105,h,7),0x514237,x,12.41+h/2,z);
  for(let i=0;i<4;i++){
   const tree=new Mesh(crown,leaf),w=.96-.16*i;
   tree.name='H4 field planting';
   tree.scale.set(w,.24+h*.04,w*1.12);
   tree.position.set(x+.074*Math.cos(i*4),12.41+h*(.36+.225*i),z+.15*Math.sin(i*4));
   tools.group.add(tree);
  }
 }
 // Orange grit sacks against the low wall, out of the path of both leaves.
 for(let i=0;i<3;i++){
  const bag=new SphereGeometry(.28,9,6).scale(1.21,.49,.77);
  const x=-69.24+.43*(i%2)+.18*(i>>1);
  part(bag,i===1?0xb35c31:0xca713d,x,level(x,-57.524)+.115+.17*(i>>1),-57.524).rotateY(i*.31);
 }
 finish();
}

// V05 38–39 s and P57. The hall descends nine steps to the field. Its
// landing sits north of, and lower than, the old copy in the outdoor model.
// Join the two surveyed elevations across the paved apron, leaving both
// the stair and the main path at their original levels.
const x0=-72.3,x1=-67.05,x2=-66.24,z0=-61.6,z1=-57.45,z2=-51.24,z3=-47.1;
const level=(x,z)=>12.367-.977*Math.min(1,Math.max(0,Math.min(
 (x-x0)/(x1-x0),(z-z0)/(z1-z0),(z3-z)/(z3-z2))));
function fitField(model,{box,block,cut,surface,group}){
 const shell=model.getObjectByName('DMU_EXTERIOR'),floor=model.getObjectByName('DMU_FLOOR_4h-1f');
 const skin=id=>shell.getObjectByName('exterior_'+id+'@1');
 const old=[-66.62,11.385,-56.42,-66.14,15.09,-49.085];
 for(const id of ['168_180_180','84_96_96','72_96_96','108_132_144','192_192_180','204_192_180','60_72_72','168_168_156']){
  cut(skin(id),old);
  const inside=shell.getObjectByName('v41 indoor visibility · exterior_'+id+'@1 · 4h-1f');
  if(inside)cut(inside,old);
 }
 for(const mesh of [skin('192_192_180'),shell.getObjectByName('v41 indoor visibility · exterior_192_192_180@1 · 4h-1f')])
  cut(mesh,[-66.26,12.57,-56.46,-58.78,12.58,-52.06]);
 const duplicate=[-67.05,11.391,-56.46,-66.34,13.81,-52.26];
 floor.traverse(o=>{
  if(o.isMesh&&/^(geometry_([4-9]|1[0-5])_|4h-1f rear registration fragment )/.test(o.name))cut(o,duplicate);
 });
 box('4H outer return',0xc0c0b4,-66.36,-66.23,11.39,15.09,-52.27,-49.08);
 box('4H transom',0xc0c0b4,-66.36,-66.23,13.58,15.09,-56.42,-52.27);
 box('4H threshold',0xaca79d,-66.60,-66.21,11.19,11.39,-56.43,-52.26);
 for(const [z,Z] of [[-56.46,-56.41],[-54.423,-54.267],[-52.28,-52.255]])
  box('4H post',0x394444,-66.46,-66.22,11.39,13.58,z,Z);

 cut(skin('120_120_108'),[x0,12.12,z0,x2,12.43,z3]);
 shell.getObjectByName('Hall 4 · field-side stone approach and landing').removeFromParent();
 const points=[],quad=(a,b,c,d)=>{for(const [x,z] of [a,d,c,c,b,a])points.push(x,level(x,z),z);};
 quad([x0,z0],[x1,z1],[x1,z2],[x0,z3]);
 quad([x0,z0],[x2,z0],[x2,z1],[x1,z1]);
 quad([x0,z3],[x1,z2],[x2,z2],[x2,z3]);
 quad([x1,z1],[x2,z1],[x2,z2],[x1,z2]);
 const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(points,3));geo.computeVertexNormals();
 const apron=new Mesh(geo,skin('120_120_108').material);apron.name='4H graded field paving';group.add(apron);
 surface(x0,-66.59,z0,z3,11.05,12.95,level);
 for(const z of [-57.05,-51.64]){
  box('4H retaining kerb',0xb1a493,-69.70,-66.36,11.38,12.30,z-.21,z+.21);
  block(-69.74,-66.37,z-.25,z+.25,11.05,13.4);
 }
 // Translate the photographed canopy, flanking rails and trees together.
 // The pavers follow the same surface used by walking and the sill.
 const p=new Vector3();
 function shift(id,f){
  const o=skin(id),pos=o.geometry.attributes.position,inv=o.matrixWorld.clone().invert();
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
   if(p.x< -74.5||p.x> -66.19||p.y<12.33||p.y>19.1||p.z< -56.5||p.z> -45.84)continue;
   if(!f(p,i))continue;
   p.applyMatrix4(inv);pos.setXYZ(i,p.x,p.y,p.z);
  }
  pos.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();
 }
 for(const id of ['192_192_192','72_72_72','240_240_228','228_228_228','180_192_192','168_168_156','180_168_156']){
  shift(id,p=>{
   if(p.y<12.5||p.z> -48.1||p.z< -54.1||p.x< -69.8)return false;
   p.z-=3.245;p.y-=p.y>15?1.32:.675;return true;
  });
 }
 for(const id of ['72_96_48','84_72_72','108_84_60','120_60_48'])shift(id,p=>{
  p.z-=3.245;
  if(p.z< -54.3){p.z-=.48;p.y-=.33;}else{p.z+=.45;p.y-=.57;}return true;
 });
 // Only the small entry pavers, not the two continuous path markings.
 const tiles=new Set(skin('204_204_192').geometry.index.array.subarray(9289*3,11737*3));
 shift('204_204_192',(p,i)=>{
  if(!tiles.has(i))return false;
  p.z-=3.245;p.y+=level(p.x,p.z)-12.367;return true;
 });
}
