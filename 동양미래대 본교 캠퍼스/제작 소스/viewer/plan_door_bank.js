import {createPlanShapes} from './plan_geometry_shapes.js';
import {createPlanSigns} from './plan_geometry_signs.js';
import {addLibraryDoorNoteC} from './review_library_dense_c_door_note.js';

// Door vertices use the same metre scale as the drawing. The hinge is an
// actual glTF node so handles, opaque glazing and steelwork move together.
export function createPlanDoorBank(T,group,materialFor,obstacles,id,index,d,layout,top) {
  const horizontal=d.orient==='H';
  const base=d.thresholdZ??0;
  const key=`plan:${id}:${index}`, members=[], leaves=[];
  let fraction=0;

  function pose(member,t) {
    const {hx,hy,cx,cy,motion}=member, angle=motion.angle*t;
    const c=Math.cos(angle),s=Math.sin(angle);
    return {
      x:hx+motion.dx*t+(cx-hx)*c-(cy-hy)*s,
      y:hy+motion.dy*t+(cx-hx)*s+(cy-hy)*c,
      cs:horizontal?c:-s, sn:horizontal?s:c,
    };
  }

  function beginLeaf({cx,cy,end,side,slide,length,bottom,upper,slideTravel}) {
    const hx=cx+(horizontal?end*length/2:0),hy=cy+(horizontal?0:end*length/2);
    // A slider moves into its pocket on the same track. A swing door turns
    // 90 degrees at its own jamb toward the side shown on the floor plan.
    const travel=slide?(slideTravel ?? end*(length+.025)):0;
    const motion={dx:horizontal?travel:0,dy:horizontal?0:travel,
      angle:slide?0:(horizontal?-1:1)*end*side*Math.PI/2};
    const pivot=new T.Group();
    pivot.position.set(hx,base,-hy);
    pivot.name=`${key} ${end<0?'A':'B'}`;
    Object.assign(pivot.userData,{planDoorKey:key,planDoorIndex:index,
      planDoorCategory:layout.category,planDoorMotion:motion});
    group.add(pivot);leaves.push(pivot);
    const shapes=createPlanShapes(T,pivot,materialFor,id);
    let lettering;
    // Reserve the swept envelope in the spatial index; its oriented narrow-
    // phase box follows the physical leaf at every animation fraction.
    const r=length+.13;
    const obstacle={x:cx,y:cy,cs:horizontal?1:0,sn:horizontal?0:1,
      hw:length/2,hd:.027,bottom:base+bottom,top:base+upper,bounds:[hx-r,hy-r,hx+r,hy+r]};
    if(slide){
      obstacle.bounds=[Math.min(cx,cx+motion.dx)-(horizontal?r/2:.1),Math.min(cy,cy+motion.dy)-(horizontal?.1:r/2),
        Math.max(cx,cx+motion.dx)+(horizontal?r/2:.1),Math.max(cy,cy+motion.dy)+(horizontal?.1:r/2)];
    }
    obstacles.push(obstacle);
    members.push({pivot,hx,hy,cx,cy,motion,obstacle});
    return {
      box(material,x,y,z,w,depth,h,angle) {shapes.box(material,x-hx,y-hy,z,w,depth,h,angle);},
      sign(text,x,y,...style) {
        lettering??=createPlanSigns(T,pivot);
        lettering(text,x-hx,y-hy,...style);
      },
      finish() {
        shapes.finish();lettering?.finish();
        addLibraryDoorNoteC(T,pivot,id,index,d,end);
        for(const mesh of pivot.children)mesh.userData.planDoorKey=key;
      },
    };
  }

  function setFraction(value) {
    const t=Math.max(0,Math.min(1,value));
    if(t===fraction)return;
    fraction=t;
    for(const m of members){
      m.pivot.position.set(m.hx+m.motion.dx*t,base,-m.hy-m.motion.dy*t);
      m.pivot.rotation.y=m.motion.angle*t;
      Object.assign(m.obstacle,pose(m,t));
    }
  }

  function intersectsLocal(u,v,foot,r,t=fraction) {
    for(const m of members){
      const q=m.obstacle;
      if(foot+.06>=q.top||foot+1.50<=q.bottom)continue;
      const p=t===fraction?q:pose(m,t),dx=u-p.x,dy=v-p.y;
      const a=Math.max(0,Math.abs(dx*p.cs+dy*p.sn)-q.hw);
      const b=Math.max(0,Math.abs(-dx*p.sn+dy*p.cs)-q.hd);
      if(a*a+b*b<r*r)return true;
    }
    return false;
  }
  return {key,floor:id,index,x:d.x,y:d.y,width:layout.width,height:top,orient:d.orient,
    category:layout.category,leaves,beginLeaf,setFraction,intersectsLocal,get fraction(){return fraction;}};
}
