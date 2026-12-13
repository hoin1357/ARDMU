import {Group,Matrix4,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {grid,h6,room} from './survey-fit-v49.mjs';
import {makePortal} from './walk-world.js';

// V34 00:08–13. The three double doors share the diagonal curtain wall.
// Its two ends are fixed by the upper glazing, not by the old floor plan.
const fall=.242,scale=Math.hypot(1,fall),face=v=>-.842-fall*v;
const sets=[['h6-main',1.05,'오른쪽'],['h6-main-centre',2.73,'가운데'],['h6-main-field',4.41,'왼쪽']];
const angle=-h6[3]*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
const point=(v,d=0)=>{
 const u=face(v)+d/scale,w=v+fall*d/scale;
 return [h6[0]+c*u+s*w,h6[1]+.017,h6[2]-s*u+c*w];
};
const leafName=(id,i)=>'Door_'+id+'_'+i;

function apron(x,z){
 x-=h6[0];z-=h6[2];
 const u=c*x-s*z,v=s*x+c*z;
 if(v< -1.61||v>7.38||u< -2.95||u>.68)return;
 if(u<face(v)+.21||v< -1.39&&u<.42||v>7.1||v>5.5&&Math.abs(u)<.35)return null;
 return h6[1]+.017;
}

export function registerH6Entrance(data){
 const nav=data.worldNav;
 for(const [id,v,label] of sets){
  const leaves=[1,-1].map((dir,i)=>({node:leafName(id,i),hinge:point(v+dir*.813),end:point(v),
   top:h6[1]+2.38,angle:-dir*1.48,thickness:.067}));
  const bank={id,label:'6호관 정문 '+label+' 문',floor:'6h-1f',leaves,outside:point(v,.78),inside:point(v,-.69)};
  const p={...makePortal(bank),standOutside:point(v,1.76)};
  if(id==='h6-main'){
   // From the default start, walking straight reaches the corresponding
   // inner doorway instead of its central post.
   p.standOutside=point(v-.39,2.1);
   Object.assign(data.doors.find(d=>d.id===id),bank);
   Object.assign(nav.portals.find(q=>q.id===id),p);
  }else{
   data.doors.push(bank);nav.portals.push(p);
  }
 }
 grid(data,'6h-1f',h6,[[-4.35,.12,-1.81,7.38,(u,v)=>u<face(v)-.23&&v> -1.55&&v<7.07 ? .019 : null]]);
 return (p,x,z)=>{if(p.y>12.22&&p.y<13.24)return apron(x,z);};
}

export function fitH6Entrance(model,tools){
 const {node,group,box,cut,part,remove}=room(model,'6h-1f',h6);
 const ext=model.getObjectByName('DMU_EXTERIOR');
 // Both the indoor mask and the outdoor batch held static copies of this
 // glass. Keep the upper storeys and the plaques on the flanking piers.
 ext.traverse(o=>{
  if(!o.isMesh||!/exterior_(108_132_144|168_168_156|60_60_60)@1/.test(o.name))return;
  cut(o,[-2.77,-.33,-.005,3.59,-1.699,7.39]);
 });
 for(const id of ['216_180_72','228_204_72','180_168_168'])
  cut(ext.getObjectByName('exterior_'+id+'@1'),[-2.78,.31,-.01,.05,-1.65,7.39]);
 // Slide the original raised 6호관 lettering along the lintel.
 const lettering=ext.getObjectByName('exterior_216_204_192@1');
 const pos=lettering.geometry.attributes.position,inv=lettering.matrixWorld.clone().invert(),p=new Vector3();
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i).applyMatrix4(lettering.matrixWorld);
  const x=p.x-h6[0],z=p.z-h6[2],u=x*c-z*s,v=x*s+z*c;
  if(u< -2.22||u> -1.8||v<4.27||v>5.55||p.y<15.34||p.y>15.9)continue;
  p.x+=2.18*(c*fall-s);p.z-=2.18*(s*fall+c);
  p.applyMatrix4(inv);pos.setXYZ(i,p.x,p.y,p.z);
 }
 pos.needsUpdate=true;lettering.geometry.computeBoundingBox();lettering.geometry.computeBoundingSphere();

 // Remove the white rectangle on the road, the projecting box, and the
 // partition across the vestibule. Leave the two inner door banks intact.
 remove('geometry_73_5','geometry_76_5','geometry_149_4','geometry_254_2','geometry_255_2');
 for(const i of [0,1])model.getObjectByName(leafName('h6-main',i)).removeFromParent();
 for(const id of ['82_4','86_4','84_4','85_4','80_5','83_4','169_4'])
  cut('geometry_'+id,[-4.35,.18,-.015,3.4,-1.83,7.36]);
 cut('overhead_77',[-4.35,.18,3.3,3.4,-1.83,7.36]);
 // V34 00:25–34. The numbered study rooms run along the inner edge
 // of the D screen. Their other wall carries the vestibule directory.
 // Keep only the booth numbers here. The lift and rear lettering share
 // this batch and are already set separately in detailH6.
 cut('geometry_72_5',[-91,-6,0,3.4,-9,9],[.21,1,0,1.6,2.8,3.8]);
 const glass=new MeshStandardMaterial({color:0x8eb0b9,transparent:true,opacity:.2,depthWrite:false,roughness:.3});
 const metal=node('geometry_82_4').material,wall=new MeshStandardMaterial({color:0xaaa79f});
 node('geometry_87_5').material=wall;
 const charcoal=new MeshStandardMaterial({color:0x4b4e50}),stone=new MeshStandardMaterial({color:0x918a80});
 const tactile=node('geometry_114_3').material;
 node('geometry_111_4').material=glass;
 const frost=new MeshStandardMaterial({color:0x88938c,transparent:true,opacity:.68,depthWrite:false,roughness:.65});
 for(const id of ['206_4','207_4'])node('geometry_'+id).material=frost;
 part(['72_5','203_3','204_4','205_4','206_4','207_4','208_4'].map(k=>'geometry_'+k),new Matrix4().makeTranslation(-2.6,0,0));
 box(wall,-4.48,-4.35,1.9,7.4,0,3.37);
 box(wall,-5.73,-4.48,1.94,6.98,2.88,3.36);
 for(const v of [3.2,4.452,5.705,6.96])box(wall,-5.68,-4.48,v-.019,v+.019,0,2.88);
 box(wall,-4.4,face(7.34),7.32,7.42,.01,3.36);
 // The diagonal curtain wall cut also clips the triangular end of the
 // pier. Close the gap visible through the blue six from the forecourt.
 box(wall,-2.68,.302,7.36,7.44,.01,3.62);

 // The paving edge and vestibule meet exactly on the sloped jamb line.
 function slab(material,v,V,inside,y,Y){
  const o=box(material,-4.4,.3,v,V,y,Y),a=o.geometry.attributes.position;
  for(let i=0;i<a.count;i++)if((a.getX(i)>0)===inside)
   a.setX(i,face(a.getZ(i)+o.position.z)-o.position.x);
  o.geometry.computeVertexNormals();
 }
 slab(charcoal,-1.84,7.34,true,-.01,.018);
 slab(stone,-1.63,7.34,false,-.02,.017);
 slab(charcoal,-1.84,7.34,true,3.33,3.4);
 const line=new MeshStandardMaterial({color:0x686b68});
 for(let v=-1.2;v<7.34;v+=.66){
  box(line,-4.4,face(v),v,v+.01,.018,.020);
  box(line,face(v),.3,v,v+.01,.017,.019);
 }
 for(let u=-3.6;u<=.2;u+=.94)box(line,u,u+.009,-1.6,7.31,.018,.021);
 for(const [v,V,u,U] of [[4.28,4.54,-2.58,-.43],[.72,4.54,-2.78,-2.52],[.72,.98,-4.34,-2.78],[.37,1.39,-4.2,-3.91],[3.82,5,-1.55,-1.26]])
  box(tactile,u,U,v,V,.021,.026);

 function combine(parent,mat){
  const pieces=parent.children.filter(o=>o.material===mat);
  if(pieces.length<2)return;
  const merged=mergeGeometries(pieces.map(o=>{
   o.updateMatrix();o.removeFromParent();return o.geometry.applyMatrix4(o.matrix);
  }));
  parent.add(new Mesh(merged,mat));
 }
 combine(group,line);combine(group,tactile);combine(group,wall);
 const facade=new Group();facade.position.x=face(0);facade.rotation.y=-Math.atan(fall);group.add(facade);
 function panel(mat,v,V,y,Y,d,D,parent=facade){
  parent.add(box(mat,d,D,v*scale,V*scale,y,Y));
 }
 for(const [v,V] of [[-1.66,.21],[5.25,7.36]])panel(glass,v,V,.035,2.4,-.01,.01);
 for(const v of [-1.64,.21,1.89,3.57,5.25,7.34])panel(metal,v-.024,v+.024,.01,3.62,-.048,.048);
 panel(metal,-1.65,7.36,2.38,2.45,-.057,.057);
 const transom=glass.clone();transom.opacity=.63;transom.color.setHex(0x54676a);
 panel(transom,-1.65,7.36,2.45,3.62,-.011,.011);
 combine(facade,metal);
 for(const [id,v] of sets)for(const [i,dir] of [1,-1].entries()){
  const leaf=new Group();leaf.name=leafName(id,i);facade.add(leaf);
  const l=dir>0?v+.005:v-.813,r=dir>0?v+.813:v-.005;
  panel(glass,l+.031,r-.031,.074,2.33,-.011,.011,leaf);
  for(const [a,b] of [[l,l+.032],[r-.032,r]])panel(metal,a,b,.035,2.375,-.03,.03,leaf);
  for(const y of [.035,2.33])panel(metal,l,r,y,y+.045,-.03,.03,leaf);
  const h=v+dir*.112;
  for(const d of [-.083,.083]){
   panel(metal,h-.014,h+.014,.63,1.61,d-.015,d+.015,leaf);
   for(const y of [.72,1.49])panel(metal,h-.013,h+.013,y,y+.024,Math.min(d,0),Math.max(d,0),leaf);
  }
  combine(leaf,metal);
 }
 tools.surface(-75,-67,-108,-96,12.22,13.24,apron);
}
