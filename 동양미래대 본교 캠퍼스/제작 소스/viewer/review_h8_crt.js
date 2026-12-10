// 8호관 1층 CU 인근 전시물. 정면 윤곽은 사진, 깊이·크기·배치는 추정.
// 순수 3D 메시. 원본 사진, 실사 텍스처, 전시장 임시 홍보물은 포함하지 않는다.
export function createH8Crt(T) {
  const exhibit = new T.Group();
  exhibit.name = 'review-estimate/h8/crt-tree';
  Object.assign(exhibit.userData, {estimate:true, reviewId:'h8-crt-tree'});
  const material = (color, roughness=.65, metalness=0)=>
    new T.MeshStandardMaterial({color,roughness,metalness});
  const body=material(0x493027,.76), back=material(0x281e18), sand=material(0x997757,.72);
  const cabinet=material(0x222326,.7), frame=material(0x111214,.62);
  const muted=material(0x28303a,.30,.12), grille=material(0x231811);
  const plinth=material(0x171719,.72), rail=material(0xa9acb1,.27,.67);
  const rope=material(0xa02727,.78);
  const box=(g,n,w,h,d,x,y,z,m)=>{
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);
    o.name=n; o.position.set(x,y,z); g.add(o); return o;
  };
  function rounded(w,h,r,dx=0,dy=0) {
    const a=w/2,b=h/2,s=new T.Shape();
    const M=(x,y)=>s.moveTo(x+dx,y+dy),L=(x,y)=>s.lineTo(x+dx,y+dy);
    const Q=(u,v,x,y)=>s.quadraticCurveTo(u+dx,v+dy,x+dx,y+dy);
    M(-a+r,-b);L(a-r,-b);Q(a,-b,a,-b+r);
    L(a,b-r);Q(a,b,a-r,b);
    L(-a+r,b);Q(-a,b,-a,b-r);
    L(-a,-b+r);Q(-a,-b,-a+r,-b);
    return s;
  }
  function bezel(g,n,w,h,r,d,x,y,z,m,b=.008) {
    const o=new T.Mesh(new T.ExtrudeGeometry(rounded(w,h,r),{
      depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:5
    }),m);
    o.name=n;o.position.set(x,y,z);g.add(o);return o;
  }
  function screen(g,n,w,h,r,x,y,z,bulge) {
    // Deform the inset pane into a curved CRT, avoiding a flat sticker.
    const mesh = bezel(g,n,w,h,r,.012,x,y,z,muted,.007);
    const a=mesh.geometry.attributes.position;
    for(let i=0;i<a.count;i++) {
      const u=a.getX(i)/(w*.52), v=a.getY(i)/(h*.52);
      a.setZ(i,a.getZ(i)+bulge*Math.max(0,1-.5*u*u-.5*v*v));
    }
    a.needsUpdate=true;mesh.geometry.computeVertexNormals();
    return mesh;
  }
  const tube=(g,n,a,b,r,m)=>{
    const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p);
    const o=new T.Mesh(new T.CylinderGeometry(r,r,v.length(),8),m);
    o.position.copy(p.addScaledVector(v,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
    o.name=n;g.add(o);return o;
  };
  // The three user angles show pressed side and back panels, not solid unmarked wood blocks.
  // Preserve the original 16 cabinet placements, depths and front silhouettes.
  const sidePanel=material(0x3e332d,.74), recess=material(0x292525,.72);
  const probeBack=new Set([0,1,5,6,10,12,13,15]);
  function stampedCabinetFaces(g,w,h) {
    for(const sign of [-1,1]){
      const face=rounded(.204,h*.73,.010);
      for(let k=0;k<4;k++){
        const cut=rounded(.012,h*.069,.005,-sign*.076,(k-1.5)*h*.145);
        face.holes.push(cut);
      }
      const shell=new T.Mesh(new T.ExtrudeGeometry(face,{depth:.004,bevelEnabled:false,curveSegments:5}),sidePanel);
      shell.name='side service panel with recessed slits';
      shell.rotation.y=sign*Math.PI/2;
      shell.position.set(sign*(w*.44+.001),0,-.061);
      g.add(shell);
      for(const y of [-.335*h,.335*h]){
        tube(g,'side circular fastener',[sign*(w*.44+.005),y,-.126],[sign*(w*.44+.007),y,-.126],.006,grille);
      }
    }
    const p=new T.Shape();
    const xy=[[-.34,.29],[-.12,.29],[-.12,.12],[.27,.12],[.27,-.31],[-.32,-.31],[-.34,-.21]];
    for(let i=0;i<xy.length;i++)p[i?'lineTo':'moveTo'](w*xy[i][0],h*xy[i][1]);
    p.closePath();
    const panel=new T.Mesh(new T.ExtrudeGeometry(p,{depth:.002,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelSegments:2}),recess);
    panel.name='stepped rear pressed inset';panel.rotation.y=Math.PI;panel.position.z=-.177;
    g.add(panel);
  }
  box(exhibit,'2-tier plinth lower',1.12,.115,.71,0,.0575,0,plinth);
  box(exhibit,'2-tier plinth upper',1.02,.16,.60,0,.195,-.01,plinth);
  box(exhibit,'upright support',.37,1.46,.29,0,.98,-.058,cabinet);
  for(let i=0;i<4;i++){
    const y=.429+i*.316;
    const g=new T.Group();g.name=`black stacked CRT ${i+1}`;g.position.set(0,y,.017);exhibit.add(g);
    box(g,'black cabinet',.38,.298,.33,0,0,-.007,cabinet);
    bezel(g,'black front bezel',.345,.258,.031,.021,0,0,.155,frame);
    screen(g,'black curved tube',.28,.200,.035,0,.009,.180,.014);
    box(g,'lower controls lip',.28,.022,.020,0,-.112,.185,cabinet);
  }
  // 16 visible wood-cabinet faces plotted from the straight-on view, separate from 4 stack faces.
  // [centre x,y, screen x,y, apparent length correction]. Not survey coordinates.
  const faces=[
    [565,551,586,516,1.02],[453,640,426,607,1.01],[553,699,549,672,.99],
    [639,645,634,604,1.00],[737,656,721,616,1.02],[441,767,423,735,1.06],
    [285,808,250,779,1.10],[414,868,384,847,1.00],[541,839,551,808,.96],
    [673,763,698,740,1.02],[778,792,786,756,.99],[655,874,683,844,1.02],
    [756,926,795,910,1.01],[311,944,272,954,1.03],[391,1000,366,1023,1.01],
    [686,994,714,1016,1.06],
  ];
  for(let i=0;i<faces.length;i++){
    const [cx,cy,sx,sy,size]=faces[i], x=(cx-538)*.00338, y=(1459-cy)*.00311;
    const g=new T.Group();g.name=`wood cabinet CRT ${String(i+1).padStart(2,'0')}`;
    g.position.set(x,y,-.014+(i%3)*.008);
    g.rotation.z=Math.atan2(cx-sx,cy-sy);
    const w=.245*size,h=.449*size;
    const shell=bezel(g,'wood front frame',w,h,.012,.11,0,0,.064,body,.013);
    shell.castShadow=true;
    box(g,'tapered rear case',w*.88,h*.88,.24,0,0,-.055,back);
    if(probeBack.has(i))stampedCabinetFaces(g,w,h);
    bezel(g,'wood faceplate',w*.88,h*.91,.011,.014,0,0,.181,sand,.004);
    bezel(g,'wood CRT inset',w*.68,h*.342,.027,.006,0,h*.229,.197,grille,.004);
    screen(g,'wood curved tube',w*.578,h*.270,.027,0,h*.233,.208,.014);
    for(let j=0;j<5;j++)box(g,'speaker grille slot',.009,h*.31,.004,(j-2)*w*.12,-h*.199,.199,grille);
    for(let j=0;j<2;j++)tube(g,'round top fastener',
      [(-1+2*j)*w*.33,h*.427,.197],[(-1+2*j)*w*.33,h*.427,.202],.005,grille);
    exhibit.add(g);
    // The supporting dark branches are just an approximate backing structure.
    const y0=Math.min(Math.max(y-.43,1.5),2.42);
    tube(exhibit,'black back support',[0,y0,-.178],[x,y,-.153],.044,frame);
  }
  tube(exhibit,'upright back member',[0,1.35,-.18],[0,2.71,-.18],.064,frame);
  // The close side and frontal views both show the small object label on the display side.
  // Use neutral lines instead of a source image, logo or unaudited text.
  const label=new T.Group();label.name='small display label';label.position.set(.302,.62,.229);label.rotation.x=-.18;
  box(label,'dark display placard',.207,.111,.009,0,0,0,plinth);
  for(let i=0;i<4;i++)box(label,'plain light marking',i===0?.089:.131-(i%2)*.015,.003,.001,0,.033-i*.017,.005,rail);
  tube(exhibit,'narrow exhibit label stand',[.302,.135,.23],[.302,.568,.23],.009,rail);
  box(exhibit,'label foot',.102,.011,.055,.302,.14,.23,rail);exhibit.add(label);
  // The original stand-off border and all floor geometry remain unchanged.
  const p=[[-.50,.24],[-.50,.64],[.50,.64],[.50,.24]];
  for(const [x,z] of p) {
    tube(exhibit,'rope stand stem',[x,.027,z],[x,.77,z],.017,rail);
    const foot=new T.Mesh(new T.CylinderGeometry(.048,.104,.045,20),rail);
    foot.name='spun steel stand base';foot.position.set(x,.0225,z);exhibit.add(foot);
    const head=new T.Mesh(new T.SphereGeometry(.039,12,8),rail);
    head.name='steel stand finial';head.position.set(x,.782,z);exhibit.add(head);
  }
  for(let i=0;i<3;i++) {
    const [x,z]=p[i],[u,v]=p[i+1], drop=i===1?.267:.173;
    const c=new T.CatmullRomCurve3(Array.from({length:9},(_,j)=>{
      const t=j/8;return new T.Vector3(x+(u-x)*t,.694-drop*4*t*(1-t),z+(v-z)*t);
    }));
    const o=new T.Mesh(new T.TubeGeometry(c,16,.017,7,false),rope);
    o.name='sagging cord';exhibit.add(o);
  }
  return exhibit;
}

// +X is local u and +Z points toward the open lobby (-v).
export function addH8Crt(T, level) {
  if (level.plan.id !== 'inside8f1') return null;
  const exhibit=createH8Crt(T);
  const {x,y,z}=level.nav.position([7.16,3.92,0]);
  exhibit.position.set(x,y+.006,z);
  exhibit.rotation.y=level.plan.angle;
  exhibit.scale.setScalar(.91);
  level.group.add(exhibit);
  return exhibit;
}
