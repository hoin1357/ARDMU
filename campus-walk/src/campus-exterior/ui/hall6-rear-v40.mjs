// 6호관 농구장쪽 후문, 현장 원본 #49 + V07 68–72s. Two adjacent double-door sets;
// only the independently traversed right-hand set is interactive. No second unknown route.
import {Matrix4,Vector3,Group,Mesh,BoxGeometry,MeshStandardMaterial,BufferAttribute} from 'three';
const C=[-144.1474,12.73,-112.6982], UX=.9752014577537952, UZ=.22131903848262297, NX=-UZ,NZ=UX, W=1.80, RC=.38, LC=RC-W, OUT=.13;
const world=(a,d,h=0)=>[C[0]+UX*a+NX*d,C[1]+h,C[2]+UZ*a+NZ*d];
const rounded=a=>a.map(x=>+x.toFixed(6)), oldWidth=2.25;
const nat=[['Door_v35_h6_court_L',-1],['Door_v35_h6_court_R',1]];
const CERT={"exterior_192_180_168@1":[[1323,[-1460559,147262,-1126242,-1460686,147262,-1125861,-1460306,147262,-1125735]],[1326,[-1460559,147262,-1126242,-1460306,147262,-1125735,-1460179,147262,-1126242]],[1329,[-1460179,127747,-1126242,-1460306,127747,-1125735,-1460686,127747,-1125861]],[1332,[-1460179,127747,-1126242,-1460686,127747,-1125861,-1460559,127747,-1126242]],[1335,[-1460559,127747,-1126242,-1460686,127747,-1125861,-1460686,147262,-1125861]],[1338,[-1460559,127747,-1126242,-1460686,147262,-1125861,-1460559,147262,-1126242]],[1341,[-1460686,127747,-1125861,-1460306,127747,-1125735,-1460306,147262,-1125735]],[1344,[-1460686,127747,-1125861,-1460306,147262,-1125735,-1460686,147262,-1125861]],[1347,[-1460306,127747,-1125735,-1460179,127747,-1126242,-1460179,147262,-1126242]],[1350,[-1460306,127747,-1125735,-1460179,147262,-1126242,-1460306,147262,-1125735]],[1353,[-1460179,127747,-1126242,-1460559,127747,-1126242,-1460559,147262,-1126242]],[1356,[-1460179,127747,-1126242,-1460559,147262,-1126242,-1460179,147262,-1126242]],[1359,[-1453970,147262,-1129917,-1454096,147262,-1129536,-1453716,147262,-1129410]],[1362,[-1453970,147262,-1129917,-1453716,147262,-1129410,-1453589,147262,-1129917]],[1365,[-1453589,127747,-1129917,-1453716,127747,-1129410,-1454096,127747,-1129536]],[1368,[-1453589,127747,-1129917,-1454096,127747,-1129536,-1453970,127747,-1129917]],[1371,[-1453970,127747,-1129917,-1454096,127747,-1129536,-1454096,147262,-1129536]],[1374,[-1453970,127747,-1129917,-1454096,147262,-1129536,-1453970,147262,-1129917]],[1377,[-1454096,127747,-1129536,-1453716,127747,-1129410,-1453716,147262,-1129410]],[1380,[-1454096,127747,-1129536,-1453716,147262,-1129410,-1454096,147262,-1129536]],[1383,[-1453716,127747,-1129410,-1453589,127747,-1129917,-1453589,147262,-1129917]],[1386,[-1453716,127747,-1129410,-1453589,147262,-1129917,-1453716,147262,-1129410]],[1389,[-1453589,127747,-1129917,-1453970,127747,-1129917,-1453970,147262,-1129917]],[1392,[-1453589,127747,-1129917,-1453970,147262,-1129917,-1453589,147262,-1129917]],[1395,[-1460432,139279,-1125608,-1460432,139279,-1125355,-1460179,139279,-1125355]],[1398,[-1460432,139279,-1125608,-1460179,139279,-1125355,-1460179,139279,-1125608]],[1401,[-1460179,134337,-1125608,-1460179,134337,-1125355,-1460432,134337,-1125355]],[1404,[-1460179,134337,-1125608,-1460432,134337,-1125355,-1460432,134337,-1125608]],[1407,[-1460432,134337,-1125608,-1460432,134337,-1125355,-1460432,139279,-1125355]],[1410,[-1460432,134337,-1125608,-1460432,139279,-1125355,-1460432,139279,-1125608]],[1413,[-1460432,134337,-1125355,-1460179,134337,-1125355,-1460179,139279,-1125355]],[1416,[-1460432,134337,-1125355,-1460179,139279,-1125355,-1460432,139279,-1125355]],[1419,[-1460179,134337,-1125355,-1460179,134337,-1125608,-1460179,139279,-1125608]],[1422,[-1460179,134337,-1125355,-1460179,139279,-1125608,-1460179,139279,-1125355]],[1425,[-1460179,134337,-1125608,-1460432,134337,-1125608,-1460432,139279,-1125608]],[1428,[-1460179,134337,-1125608,-1460432,139279,-1125608,-1460179,139279,-1125608]]],"exterior_108_132_144@1":[[61125,[-1460480,127860,-1126040,-1453840,127860,-1129720,-1453840,147140,-1129720]],[61128,[-1460480,127860,-1126040,-1453840,147140,-1129720,-1460480,147140,-1126040]]]};
function affine(center){
 const s=W/oldWidth-1,m=new Matrix4().set(1+s*UX*UX,0,s*UX*UZ,0,0,1,0,0,s*UZ*UX,0,1+s*UZ*UZ,0,0,0,0,1);
 return new Matrix4().makeTranslation(...world(center,OUT)).multiply(m).multiply(new Matrix4().makeTranslation(-C[0],-C[1],-C[2]));
}
function assignTransform(obj,rest,aff,parent){
 const m=new Matrix4().copy(parent.matrixWorld).invert().multiply(aff).multiply(rest);obj.matrixAutoUpdate=false;obj.matrix.copy(m);obj.matrixWorldNeedsUpdate=true;obj.updateMatrixWorld(true);
}
function metal(col,r=.56){return new MeshStandardMaterial({color:col,roughness:r,metalness:.15});}
function setMeshes(o,mt){
 o.traverse(p=>{if(p.isMesh){const n=p.material?.name?.trim().split(' ').at(-1);if(mt[n])p.material=mt[n];}});
}
export function restoreHall6Rear(model){
 if(model.getObjectByName('H6_rear_photo_v40'))return {applied:true,already:true};
 model.updateMatrixWorld(true);const outside=model.getObjectByName('DMU_EXTERIOR'), roots=nat.map(([k])=>model.getObjectByName(k));
 if(!outside||roots.some(x=>!x?.parent))throw Error('Missing specific 6h rear facade/pivots');
 const updates=[],point=new Vector3();let removed=0;
 for(const [name,cs] of Object.entries(CERT)){
  const obj=outside.getObjectByName(name),g=obj?.geometry,idx=g?.index,pos=g?.attributes?.position;
  if(!idx||!pos)throw Error('H6 rear exterior batch not found: '+name);
  for(const [off,arr] of cs){for(let j=0;j<3;j++){
   point.fromBufferAttribute(pos,idx.getX(off+j)).applyMatrix4(obj.matrixWorld);
   if([point.x,point.y,point.z].some((v,k)=>Math.abs(v-arr[j*3+k]/10000)>.00013))throw Error('H6 rear witness outside previous native triangle: '+name+'#'+off);
  }}updates.push([obj,g,idx,cs]);removed+=cs.length;
 }
 if(removed!==38)throw Error('H6 rear native source certificate incomplete');
 for(const [obj,g,idx,cs] of updates){const a=idx.array.slice();for(const [k] of cs)a[k+1]=a[k+2]=a[k];const out=g.clone();out.setIndex(new BufferAttribute(a,1));obj.geometry=out;}
 const mt={glass:metal(0x738a8d,.33),metal:metal(0xb8bab4,.42),steel:metal(0x545d5d,.37)}, cap=metal(0x56696a,.49),edge=metal(0x969e9f,.52);
 const frame=new Group();frame.name='H6_rear_photo_v40';model.add(frame);model.updateMatrixWorld(true);
 for(let i=0;i<2;i++){
  const original=roots[i],parent=original.parent,rest=original.matrixWorld.clone(),copy=original.clone(true);
  copy.traverse(c=>{c.name='H6_rear_closed_reference_'+c.name;delete c.userData.dmuRole;delete c.userData.dmuDoor;delete c.userData.dmuMovingDoor;});
  frame.add(copy);assignTransform(copy,rest,affine(LC),frame);setMeshes(copy,mt);
  assignTransform(original,rest,affine(RC),parent);setMeshes(original,mt);
 }
 // Lower fixed sidelights flank the two banks; opaque illustrated glazing (like other campus
 // glass) prevents spurious doors painted in the old photograph proxy from showing through.
 const leftEdge=LC-W/2,rightEdge=RC+W/2,min=-2.63,max=1.86,depth=OUT+.057;
 function panel(name,left,right,lo,hi,d,t,material){
  if(right<=left||hi<=lo)return;
  const m=new Mesh(new BoxGeometry(right-left,hi-lo,t),material);m.name='H6_rear_'+name;
  m.position.set(...world((left+right)/2,d,(lo+hi)/2));m.rotation.y=-Math.atan2(UZ,UX);frame.add(m);
 }
 // The old indoor overlay bleached the existing transom. Keep the photographed split above
 // the leaf pairs, plus narrow sidelights, inside the same exterior reveal, no collision.
 for(const [tag,l,r] of [['left',min,leftEdge],['right',rightEdge,max]]){
  panel('fixed_'+tag,l,r,.07,2.295,depth,.024,mt.glass);
  panel('fixed_'+tag+'_bottom',l,r,.035,.075,depth+.012,.035,edge);
 }
 panel('transom',min,max,2.30,3.52,depth,.032,cap);
 panel('transom_bottom',min,max,2.285,2.335,depth+.025,.044,edge);
 panel('transom_top',min,max,3.485,3.525,depth+.024,.045,edge);
 for(const [i,x] of [min,leftEdge,(LC+RC)/2,rightEdge,max].entries()){
  panel('transom_mullion'+i,x-.022,x+.022,2.315,3.505,depth+.023,.037,edge);
 }
 model.updateMatrixWorld(true);
 return {applied:true,nativeTrianglesRemoved:removed,outerDoorBanks:2,outerLeaves:4,workingBank:'h6-court',workingCenter:world(RC,OUT),closedReferenceCenter:world(LC,OUT)};
}
export function restoreHall6RearWalk(data){
 const spec=data?.doors?.find(b=>b.id==='h6-court'),p=data?.worldNav?.portals?.find(b=>b.id==='h6-court');
 if(!spec?.leaves||spec.leaves.length!==2||!p)throw Error('Missing H6 rear portal');
 if(spec.rearPhotoV40)return data;
 for(const [name,sign] of nat){const l=spec.leaves.find(k=>k.node===name);if(!l)throw Error('Missing H6 rear moving leaf');l.hinge=rounded(world(RC+sign*W/2,OUT));l.end=rounded(world(RC,OUT));}
 spec.rearPhotoV40=true;spec.width=W;
 const [x,_,z]=world(RC,OUT);p.x=x;p.z=z;
 // Short, measured route through the overlap of the new clear leaf range and the original
 // surveyed floor opening. Outside/inside stand positions remain on their original surfaces.
 p.half=.465;p.d0=(p.outside[0]-x)*p.nx+(p.outside[2]-z)*p.nz;p.d1=(p.inside[0]-x)*p.nx+(p.inside[2]-z)*p.nz;
 return data;
}
