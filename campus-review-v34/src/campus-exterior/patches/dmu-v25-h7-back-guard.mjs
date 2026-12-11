// H7 courtyard reverse view: the straight guard behind the bench, in front
// of the Hall 6 windows. Not the silver rail on the curved stone planter.
// Based on 161252 at 00:53 and 161443 looking back from the paved side entry.
const x0=-150.65,x1=-146.07,z=-145.69,Y=22.214;
export function apply(T,scene){
 const id='h7BackGuardV27';
 if(scene.userData[id])return scene.userData[id];
 const terrace=scene.getObjectByName('7호관 · 위쪽 옆현관과 연결 마당');
 const old=terrace?.getObjectByName('7호관 · 테라스 외곽의 금속 난간');
 const parapet=terrace?.getObjectByName('7호관 · 테라스의 바깥벽과 난간받침');
 const cap=terrace?.getObjectByName('7호관 · 테라스 벽 윗 덮개');
 if(!old?.visible||!old.geometry||!parapet?.visible||!cap?.visible||!terrace)
  return {applied:false,reason:'H7 original combined rails and coping required'};
 scene.updateMatrixWorld(true);
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 const inside=(q)=>q.x>x0-.045&&q.x<x1+.045&&q.z>=z-.074&&q.z<=z+.032;
 // Remove only the three existing straight rail rows and their posts,
 // not the neighboring turned rail (including its first post/connection).
 function keepTurn(o){
   const geo=o.geometry,p=geo.getAttribute('position'), ix=geo.index, f=[], cx=new T.Vector3();
   let cut=0,keep=0;
   for(let j=0;j<(ix?.count??p.count);j+=3){
    const va=ix?ix.getX(j):j,vb=ix?ix.getX(j+1):j+1,vc=ix?ix.getX(j+2):j+2;
    const q=[a.fromBufferAttribute(p,va),b.fromBufferAttribute(p,vb),c.fromBufferAttribute(p,vc)];
    cx.copy(q[0]).add(q[1]).add(q[2]).multiplyScalar(1/3).applyMatrix4(o.matrixWorld);
    if(inside(cx))cut++;
    else{keep++;for(const m of q)f.push(...m.toArray());}
   }
   if(cut<20||keep<20)throw Error('rail segment failed registration '+[cut,keep]);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(f,3));g.computeVertexNormals();g.computeBoundingSphere();
   return {geometry:g,cut,keep};
 }
 const {geometry,cut,keep}=keepTurn(old);
 const group=new T.Group();group.name='7호관 · 6호관 창 앞 검은 직선 난간';
 group.matrix.copy(terrace.matrixWorld).invert();group.matrixAutoUpdate=false;
 group.userData={dmuExteriorPatch:true,reviewId:id,component_role:'survey_exterior'};
 const mat=(color,roughness=.72)=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide});
 const curb=mat('#3d3b34',.94),frame=mat('#505552'),silver=mat('#abb0ad',.43);
 const add=(g,m,name,x,y,z)=>{const ob=new T.Mesh(g,m);ob.position.set(x,y,z);ob.name=name;ob.userData=group.userData;group.add(ob);};
 function box(name,m,xl,xr,yl,yr,zl,zr){
  add(new T.BoxGeometry(xr-xl,yr-yl,zr-zl),m,name,(xl+xr)/2,(yl+yr)/2,(zl+zr)/2);
 }
 function rod(name,m,p1,p2,r){
  const v1=new T.Vector3(...p1),v2=new T.Vector3(...p2),mid=v1.clone().lerp(v2,.5),d=v2.clone().sub(v1);
  add(new T.CylinderGeometry(r,r,d.length(),14,1,false),m,name,...mid.toArray());
  group.children.at(-1).quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
 }
 // Dark coping/bottom band follows the straight existing step edge only.
 // It is above the path on the edge and does not cap or cover the passage.
 box('7호관 · 직선 난간 아래 낮은 회갈색 콘크리트 턱',curb,x0,x1,Y-.005,Y+.278,z-.106,z+.011);
 const line=z-.049,yLow=Y+.312,yHand=Y+.805;
 for(const [i,y,h] of [[0,yLow,.035],[1,Y+.464,.023],[2,Y+.627,.022]])box('7호관 · 검은 직선 가로대 '+i,frame,x0+.110,x1-.017,y-h/2,y+h/2,line-.014,line+.014);
 const n=16;
 for(let k=0;k<=n;k++){
  const x=x0+.145+(x1-x0-.180)*k/n,w=k%6===0?.043:.023;
  box('7호관 · 직선 난간 세로살 '+k,frame,x-w/2,x+w/2,Y+.274,yHand-.011,line-.013,line+.013);
 }
 const R=.079,left=x0+.116;
 rod('7호관 · 수평 은색 손잡이',silver,[left+R,yHand,line],[x1-.013,yHand,line],.024);
 let a0=[left+R,yHand,line];
 for(let k=1;k<=8;k++){
  const t=k*Math.PI/16,a1=[left+R*(1-Math.sin(t)),yHand-R*(1-Math.cos(t)),line];
  rod('7호관 · 옆벽 직전 손잡이 둥근 마감 '+k,silver,a0,a1,.024);a0=a1;
 }
 rod('7호관 · 은색 끝기둥',silver,a0,[left,Y+.276,line],.024);
 old.geometry=geometry;terrace.add(group);scene.updateMatrixWorld(true);
 return scene.userData[id]={applied:true,lengthM:x1-x0,straightGuardFacesReplaced:cut,sideTurnFacesPreserved:keep,
  clearPavedLane:true,adjacentSideDoorUnchanged:true,lowerSilverRailingUnchanged:true,
  estimates:'relative finish, elevations and thin bars estimated from the original footage'};
}
