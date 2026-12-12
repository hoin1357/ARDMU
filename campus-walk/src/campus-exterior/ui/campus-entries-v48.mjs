import {Group,Matrix4,Vector3} from 'three';
import {makePortal} from './walk-world.js';

// V02, V07, V12 and 160918. Reuse the surveyed leaves with
// their own frames and pulls. Each row runs from the left jamb to the right
// jamb looking into the room. Distances are in the unified campus frame.
const pairs=[
 ['h8-hall-left','inside8f1','8호관 1층 홀 왼쪽',-.75,1.61,[-105.61,-49.27],[-103.49,-48.81],
  [['33_5','34_6','35_6'],['36_5','37_6','38_4']]],
 ['h8-hall-right','inside8f1','8호관 1층 홀 오른쪽',-.75,1.61,[-101.79,-48.39],[-99.68,-47.93],
  [['25_6','26_6','27_5'],['28_6','29_5','30_6']]],
 ['h8-second','inside8f2','8호관 2층 계단참',3.39,5.8,[-100.397,-32.785],[-98.616,-32.374],
  [['5_7','4_7','3_7'],['0_7','1_7','2_7']],3.396],
 ['h8-lift-inner','inside8f4','8호관 4층 승강기 앞 안쪽',12.54,14.76,[-88.55,-34.51],[-88.28,-36.05],
  [['10_8','11_8','12_9'],['7_9','8_9','9_9']]],
 ['lib-terrace','lib-1f','도서관 1층 테라스',.03,2.21,[33.333,1.24],[35.527,1.24],
  [['7_10','8_10'],['9_10','10_9']],.06],
 ['h6-main','6h-1f','6호관 정문',12.73,14.91,[-69.84333,-103.93909],[-69.40202,-105.88365],
  [['0_5','1_5'],['2_5','3_5']],12.68],
 ['h6-main-left','6h-1f','6호관 전실 왼쪽',12.73,14.91,[-74.28914,-104.23026],[-73.93635,-105.78473],
  [['8_5','9_5'],['10_5','11_4']],null],
 ['h6-main-right','6h-1f','6호관 전실 오른쪽',12.73,14.91,[-73.89076,-105.98562],[-73.53798,-107.54009],
  [['4_5','5_5'],['6_5','7_5']],null]
];
const node=(id,i)=>'Door_'+id+'_'+i;
export function registerCampusEntries(data){
 const {portals}=data.worldNav;
 for(const [id,floor,label,y,top,a,b,,outsideY] of pairs){
  const end=[(a[0]+b[0])/2,y,(a[1]+b[1])/2];
  const bank={id,label:label.endsWith('문') ? label : label+' 문',floor,interiorOnly:outsideY==null,
   leaves:[a,b].map(([x,z],i)=>({node:node(id,i),hinge:[x,y,z],end,top,angle:(i?-1:1)*(floor==='lib-1f'?-1:1)*Math.PI/2,thickness:.07}))};
  data.doors.push(bank);
  // The 1F hall and 4F elevator already have continuous interior ground.
  // The two inner doors in Hall 6 span a closed-door gap in the floor grid.
  if(outsideY!==undefined)portals.push(landing(bank,a,b,outsideY??y,y));
 }
 // Still 66 shows both leaves parked against the inside of the jambs.
 const left=[-100.397,-32.785],right=[-98.616,-32.374],y=7.87;
 const bank={id:'h8-third',floor:'inside8f3',fixedOpen:true,jambs:[left,right].map(([x,z])=>[x,y,z])};
 portals.push(landing(bank,left,right,7.868,y));
 data.doors.push({id:'h8-third-fixed',floor:bank.floor,enabled:false,leaves:[
  {node:'geometry_2_8',hinge:bank.jambs[0],end:[-100.191,y,-33.679],angle:0,top:10.28},
  {node:'geometry_13_8',hinge:[...bank.jambs[1]],end:[-98.42,y,-33.25],angle:0,top:10.28}
 ]});
}

function landing(bank,a,b,h,y){
 const cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2;
 const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
 const point=(d,level)=>[cx+(b[1]-a[1])*d/span,level,cz-(b[0]-a[0])*d/span];
 const portal=makePortal({...bank,outside:point(-.76,h),inside:point(bank.id==='lib-terrace' ? .38 : .65,y)});
 if(!bank.interiorOnly)portal.standOutside=point(-1.9,h);
 return portal;
}

function alignRestaurant(room){
 // Tangent along the landing and normal into the restaurant vestibule.
 const u=new Vector3(.97437,0,.22495),v=new Vector3(.22495,0,-.97437);
 const at=(s,d)=>new Vector3(-99.51,0,-32.58).addScaledVector(u,s).addScaledVector(v,d);
 const part=k=>room.getObjectByName('geometry_'+k);
 function turn(keys,from,to){
  const m=new Matrix4().makeTranslation(to).multiply(new Matrix4().makeRotationY(Math.PI/2))
   .multiply(new Matrix4().makeTranslation(from.clone().negate()));
  for(const key of keys)part(key).applyMatrix4(m);
 }
 turn(['0_8','1_8','2_8'],at(-.893,0),at(-.893,0));
 // The jamb and transom ended at the centre of the opening.
 const frame=part('3_8'),g=frame.geometry.clone(),pos=g.attributes.position,p=new Vector3(),origin=at(0,0);
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i);
  if(p.dot(u)-origin.dot(u)>-.45){
   p.addScaledVector(u,.895);pos.setXYZ(i,p.x,p.y,p.z);
  }
 }
 g.computeBoundingBox();g.computeBoundingSphere();frame.geometry=g;
 // The restaurant sign is mounted lengthwise on the left return.
 turn(['5_8','28_8'],at(-.425,1.88),at(-1.377,.955));
}

export function bindCampusEntries(model){
 const ext=model.getObjectByName('DMU_EXTERIOR');
 // The merged outdoor model also contains copies of the landing frames.
 // Verify each duplicate against the actual moving part before removing it.
 const point=new Vector3(),copies=[];
 for(const [color,start,name] of [
  ['168_180_180',9865,'1_7'],['168_180_180',9973,'4_7'],
  ['84_96_96',2038,'2_7'],['84_96_96',2062,'3_7'],
  ['168_180_180',10279,'1_8'],['168_180_180',10399,'3_8'],['84_96_96',2086,'0_8']
 ]){
  const outer=ext.getObjectByName('exterior_'+color+'@1'),g=outer.geometry;
  const leaf=model.getObjectByName('geometry_'+name),pos=leaf.geometry.attributes.position;
  const vertices=Array.from({length:pos.count},(_,i)=>new Vector3().fromBufferAttribute(pos,i).applyMatrix4(leaf.matrixWorld));
  const end=3*start+leaf.geometry.index.count;
  for(let i=3*start;i<end;i++){
   point.fromBufferAttribute(g.attributes.position,g.index.getX(i)).applyMatrix4(outer.matrixWorld);
   if(!vertices.some(v=>v.distanceToSquared(point)<.0001))throw Error('8H entrance geometry mismatch '+name);
  }
  copies.push([g.index,start*3,end]);
 }
 for(const [idx,start,end] of copies)for(let k=start;k<end;k+=3){
  idx.setX(k+1,idx.getX(k));idx.setX(k+2,idx.getX(k));
 }
 alignRestaurant(model.getObjectByName('DMU_FLOOR_inside8f3'));
 for(const [id,floor,,,,,,leaves] of pairs){
  const room=model.getObjectByName('DMU_FLOOR_'+floor);
  leaves.forEach((names,i)=>{
   const parts=names.map(k=>room.getObjectByName('geometry_'+k));
   const group=new Group();group.name=node(id,i);
   parts[0].parent.add(group);group.add(...parts);
  });
 }
 model.updateMatrixWorld(true);
}
