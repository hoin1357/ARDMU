// Photographed surfaces of the Building 3 north vestibule. No wall/collision,
// latch, aisle, exterior fence, or view trigger is changed here.
import {createPlanShapes} from './plan_geometry_shapes.js';
export const h3RearFrameYs=[16.30,18.00,20.00,22.00];
export const h3RearLightRows=[16.275,21.425];
export const isH3RearLight=(u,v)=>u>=32.70&&u<=36.90&&v>13.7&&v<24.0;
export const h3RearPhotoBIds=['h3-rear-ceiling-cassettes','h3-rear-boards','h3-rear-lower-finish','h3-rear-exit-face'];
export function createH3RearPhotoB(T,level){
  const d=level.drawing, h=level.plan.height;
  if(d.id!=='3h-1f')return null;
  const zone=d.zones.find(z=>z.name.startsWith('북측 후면 출입 통로'));
  const door=d.doors.find(x=>x.x===34.8&&x.y===24&&x.kind==='double'&&x.access==='entrance');
  if(!zone||!door||zone.x!==32.7||zone.y!==13.7||zone.w!==4.2||zone.h!==10.3)return null;
  const u0=zone.x, u1=u0+zone.w, middle=(u0+u1)/2, rear=door.y;
  const root=new T.Group();root.name='photo-pass/3h-1f/rear-b';root.userData={estimate:true,campus_plan_floor:d.id};
  const palette={
    case:[0x25282b,.57,.22], recess:[0x383c40,.45,.21], bezel:[0x9f9f9d,.48,.42],
    bulb:[0xc9c9bc,.45,.17,0xdfddce,.22], paint:[0xb7b7af,.89,.005],
    frame:[0x303237,.73,.12], pinboard:[0x837e7e,.92,.01], print:[0x354049,.77,.03],
    printDark:[0x273036,.84,.03], printPale:[0x9c9590,.83,.02],
    exitRim:[0xd3d9ce,.53,.10], exitGreen:[0x38a174,.58,.025,0x29a86a,.53],
    exitInk:[0xe9f4e4,.67,.03,0xd7efc9,.13]
  };
  const materials=new Map();
  function mat(key){
    if(!materials.has(key)){
      const [color,roughness,metalness,emissive,emissiveIntensity]=palette[key];
      const m=new T.MeshStandardMaterial({color,roughness,metalness,...(emissive?{emissive,emissiveIntensity}:{})});
      m.name='H3 rear photo '+key;materials.set(key,m);
    }
    return materials.get(key);
  }
  const add=(i,label,fn)=>{
    const id=h3RearPhotoBIds[i],g=new T.Group();g.name='estimate/'+id;
    g.userData={estimate:true,reviewId:id,campus_plan_floor:d.id,label};
    const b=createPlanShapes(T,g,mat,d.id);fn(b);b.finish();
    for(const m of g.children){m.name=id+'/'+m.material.name.split(' ').at(-1);m.userData={...g.userData};}
    root.add(g);
  };
  add(0,'북쪽 후면 통로 · 검정 프레임의 쌍등과 작은 매입등',b=>{
    for(const v of h3RearFrameYs)for(const u of [33.65,35.57]){
      // Trim and beads under the existing frame; no cut or new light emitter.
      b.box('bezel',u,v,h-.035,.233,.083,.012);
      b.box('case',u,v,h-.037,.212,.069,.007);
      for(const shift of [-.048,.048]){
        b.cylinder('recess',u+shift,v,h-.041,.038,.038,.007,18);
        b.cylinder('bezel',u+shift,v,h-.0418,.0245,.0245,.0035,18);
        b.cylinder('bulb',u+shift,v,h-.0424,.018,.018,.0014,18);
      }
    }
    // Both original light-source points stay put in plan_film_finishes. Only
    // their generic long housing is replaced with the visible round fittings.
    for(const v of [15.390,17.160,19.176,21.425])for(const u of [33.84,35.76]){
      b.cylinder('bezel',u,v,h-.022,.068,.065,.021,24);
      b.cylinder('recess',u,v,h-.024,.055,.055,.006,24);
      b.cylinder('bulb',u,v,h-.025,.044,.043,.003,24);
    }
  });
  add(1,'북쪽 후면 통로 · 양벽 게시판',b=>{
    // Preserve all three original west-side board dimensions/locations, add
    // only their missing thin black mastheads. No extra body behind those.
    for(const item of d.furniture.filter(f=>f.kind==='board'&&f.name.startsWith('북측 통로 대형 회색 게시판'))){
      b.box('frame',item.x+.067,item.y,2.001,.010,item.d-.040,.194);
    }
    // Two fully visible east-side boards, one in each interval between the
    // existing 18/20 and 20/22 frames. The cropped foreground board is held.
    for(const [v,w,post] of [[19.04,1.13,true],[21.00,1.04,false]]){
      const x=u1-.073, z=.935, tall=1.285;
      b.box('frame',x,v,z,.029,w,tall);
      b.box('pinboard',x-.016,v,z+.025,.006,w-.048,tall-.044);
      b.box('frame',x-.020,v,z+tall-.204,.004,w-.048,.180);
      if(post){
        b.box('printDark',x-.0225,v+.055,z+.217,.002,.391,.650);
        b.box('printPale',x-.024,v+.035,z+.771,.0014,.256,.044);
        for(let k=0;k<7;k++)b.box(k%2?'print':'printPale',x-.024,v+.047,z+.682-k*.060,.0015,.178+((k*7)%5)*.026,.0085);
      }
    }
  });
  add(2,'북쪽 후면 통로 · 낮은 회색 도장',b=>{
    const v0=zone.y+.055,v1=rear-.069;
    for(const u of [u0+.063,u1-.063])b.box('paint',u,(v0+v1)/2,.112,.004,v1-v0,1.026);
  });
  add(3,'북쪽 후면 유리문 · 실내면 피난 방향표지',b=>{
    // A separate shallow sign, aligned to the existing transom but not part
    // of its glass or door bank. No copied signs or photographs.
    const y=rear-.114,z=2.304, w=.272, height=.247;
    b.box('exitRim',middle,y,z-height/2,w,.061,height);
    b.box('exitGreen',middle,y-.033,z-height/2+.013,w-.027,.007,height-.026);
    const X=middle,Y=y-.0375;
    b.box('exitInk',X+.059,Y,z-.084,.012,.004,.168);
    b.box('exitInk',X+.020,Y,z+.074,.090,.004,.011);
    b.box('exitInk',X-.021,Y,z+.022,.011,.004,.057);
    const limb=(a,c,r)=>b.beam('exitInk',[X+a[0],Y-.005,z+a[1]],[X+c[0],Y-.005,z+c[1]],r,8);
    limb([-.025,-.025],[.013,.036],.012);
    limb([.012,.031],[.046,.005],.009);
    limb([.003,.028],[-.036,.014],.0085);
    limb([-.025,-.025],[-.058,-.069],.010);
    limb([-.025,-.023],[.014,-.040],.010);
    limb([.014,-.040],[.027,-.072],.0085);
    const circle=[];for(let i=0;i<14;i++){const t=i*Math.PI/7;circle.push([X+.015+.015*Math.cos(t),Y-.010,z+.058+.015*Math.sin(t)]);}
    b.face('exitInk',circle);
  });
  return root;
}

