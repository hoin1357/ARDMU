import {createPlanShapes} from './plan_geometry_shapes.js';
import {applyH8CentralWoodPulls} from './photo_h8_central_wood_pulls.js';

// Photo-supported surface details over existing inside8f1, in its
// established (u,v,h) survey frame. No new room, opening, nav or light point.
const floor='inside8f1';
export const h8FoyerShellBIds=[
  'h8-public-wood-doors-face','h8-public-air-port-rims','h8-public-auditorium-soffit',
  'h8-public-coffer-insets','h8-public-gallery-edge','h8-public-led-portal-signfaces'
];
const finishes={
  woodSeam:[0x7f7562,.88,.02], woodTrim:[0xb5a88c,.74,.04],
  brushed:[0xb9bbbb,.51,.39], pewter:[0x888b88,.57,.45], seal:[0x4c4e4a,.86,.045],
  strap:[0x826c49,.85,.03], ringSide:[0xaeb0ad,.72,.08], lip:[0xe1e1d9,.66,.08],
  rim:[0xb9bbb4,.75,.055], inlet:[0x383b3a,.86,.04], inletDepth:[0x222827,.92,.02],
  lens:[0xf0eee2,.62,.03,0xfff2dc,1.12], lensTrim:[0xc4c5bc,.61,.18],
  fascia:[0x6c6e71,.78,.09], upperFascia:[0x838588,.76,.10],fasciaJoin:[0x4b4d50,.84,.04],
  green:[0x67a390,.64,.04,0x61ae8e,.18], exitInk:[0xe7f7e9,.66,.03,0xdcf6df,.67],
  ductBand:[0xc7c7c1,.86,.02]
};

// Existing closed panels represent the stationary door bank. The visible
// divisions are a thin veneer gap, jamb edge and upper silver blocks only.
function woodenFace(b){
  for(const bay of [12.83,17.20,21.57,25.94])for(const s of [-1,1]){
    const u=bay+s*.76, v=3.885;
    b.box('woodSeam',u,v,.066,.010,.009,2.133);
    b.box('woodTrim',u-.010,v+.001,.064,.006,.008,2.142);
    for(const hand of [-1,1]){
      const outer=u+hand*.650;
      b.box('pewter',outer,v-.008,2.164,.188,.026,.055);
      b.box('brushed',outer,v-.026,2.176,.162,.012,.031);
      b.box('seal',u+hand*.706,v-.007,.077,.017,.019,.025);
    }
    // Short relaxed strap visible in front of the existing dark pull pair.
    // No hardware mechanics or interior are added.
    const central=bay===17.20;
    // A fine inset border around the four central leaves, not another door/frame.
    // Keep it shallow, inside the existing closed panel and jamb. No new texture.
    if(central)for(const side of [-1,1]){
      const mid=u+side*.375,w=.681,z=.108,h=2.048;
      for(const edge of [-1,1])b.box('woodSeam',mid+edge*w/2,3.889,z,.004,.007,h);
      for(const edgeZ of [z,z+h])b.box('woodSeam',mid,3.889,edgeZ,w+.004,.007,.004);
    }
    const points=central?[[u-.061,3.802,1.145],[u-.058,3.783,1.045],
      [u-.041,3.777,.935],[u-.005,3.775,.842],[u+.032,3.780,.865],
      [u+.055,3.786,.994],[u+.061,3.802,1.145]]:
      [[u-.052,3.787,1.166],[u-.046,3.780,1.089],
       [u-.031,3.776,1.042],[u-.004,3.775,1.015],[u+.024,3.778,1.031],
       [u+.050,3.789,1.084],[u+.052,3.792,1.171]];
    for(let i=1;i<points.length;i++)b.beam('strap',points[i-1],points[i],.006,8);
  }
}

function annuli(b,sections,point,segments=36) {
  const rings=sections.map(([radius,forward])=>Array.from({length:segments},(_,i)=>{
    const a=2*Math.PI*i/segments;
    return point(radius*Math.cos(a), radius*Math.sin(a), forward);
  }));
  for(let j=1;j<rings.length;j++)for(let i=0;i<segments;i++){
    const a=rings[j-1],c=rings[j],k=(i+1)%segments;
    b.face(sections[j][2],[a[i],a[k],c[k],c[i]]);
  }
}

function airPortRims(b){
  for(let i=0;i<22;i++){
    const u=10.76+i*.82,v=2.449,h=3.09;
    // Same existing centers and comparable perimeter. The throat casts its
    // own darker reveal instead of drawing another bright disk in the hall.
    annuli(b,[[.107,.001,'ringSide'],[.110,.019,'ringSide'],[.102,.037,'lip'],
      [.088,.039,'lip'],[.080,.027,'rim'],[.069,.040,'lip'],[.060,.035,'lip'],[.054,.024,'inlet']],
      (x,z,t)=>[u+x,v-t,h+z]);
    const ring=Array.from({length:32},(_,k)=>{
      const a=2*Math.PI*k/32;
      return [u+.060*Math.cos(a),v-.022,h+.060*Math.sin(a)];
    });
    b.face('inletDepth',ring);
  }
}

function lowSoffit(b){
  // In the footage the low fixed canopy is lit from below; the tall coffer
  // run has separate lights. Set matte trim and emissive *faces*, not lamps.
  for(const bay of [12.83,17.20,21.57,25.94])for(const du of [-.81,.81]){
    b.cylinder('lensTrim',bay+du,3.272,2.556,.066,.073,.022,24);
    b.cylinder('lens',bay+du,3.272,2.551,.055,.058,.008,24);
  }
  // Panel joins along the same low roof, not cuts in the architectural slab.
  for(const u of [15.015,19.385,23.755])
    b.box('ringSide',u,3.241,2.562,.008,1.524,.007);
}

function ceilingDiscs(b){
  // #71: occasional larger, dull circular return faces in the high ceilings,
  // separate from the existing lit pin spots. Their bay phase is estimated.
  for(const [u,v] of [[12.18,-1.86],[12.18,1.20],[15.03,-1.86],[17.83,1.22],
                      [20.51,-1.86],[23.23,1.22],[25.96,-1.86],[28.78,1.22]]){
    annuli(b,[[.107,.001,'ductBand'],[.110,.014,'ringSide'],[.091,.019,'lip'],
      [.071,.018,'lip']],(x,y,t)=>[u+x,v-y,5.90-t],28);
    b.cylinder('rim',u,v,5.881,.068,.071,.020,24);
    for(const d of [-.039,-.019,0,.019,.039])
      b.box('ringSide',u+d,v,5.879,.0036,2*Math.sqrt(.061**2-d**2),.004);
  }
}

function galleryEdge(b){
  // Model faces attach to existing elevated edges and do not reach ground,
  // introduce a walkway, fence extension or alter headroom metadata.
  const fascia=(u,v0,v1,top,depth)=>{
    const v=(v0+v1)/2,w=v1-v0;
    b.box('upperFascia',u,v,top-.139,.052,w,.127);
    b.box('fascia',u-.004,v,top-depth,.058,w,depth-.141);
    b.box('fasciaJoin',u-.040,v,top-.165,.015,w,.013);
    b.box('ringSide',u+.021,v,top-depth,.071,w,.017);
  };
  fascia(33.263,-3.70,.067,3.039,.353);
  fascia(34.823,-5.414,.069,3.362,.409);
}

function exitSignfaces(b) {
  // Both original signs are existing green rectangles above the two banks.
  // Look to the hall side of the LED; the back/foreground bank is not moved.
  for(const center of [-1.98,1.94]){
    const v=center,u=8.34;
    for(const front of [-1,1]){
      const face=u+front*.083,z=2.624;
      b.box('green',face,v,z-.069,.012,.207,.138);
      const at=(s,h,l=.012)=>[face+front*l,v+front*s,z+h];
      const stick=(a,h,c,j,t=.007)=>b.beam('exitInk',at(a,h),at(c,j),t,8);
      for(const y of [.051,-.052])stick(-.074,y,-.017,y,.004);
      stick(-.074,-.052,-.074,.051,.004);
      stick(-.017,-.052,-.017,-.033,.004);
      const c=(u=>{const P=at(u,.036,.010);return [P[0],P[1],P[2]-.006];})(.006);
      b.cylinder('exitInk',...c,.008,.008,.015,10);
      stick(.005,.020,.027,-.007,.008); stick(.026,-.007,.053,-.020);
      stick(.053,-.020,.064,-.047); stick(.024,-.007,.007,-.034);stick(.007,-.034,-.014,-.047);
      stick(.011,.014,-.014,.006);stick(-.014,.006,-.029,.023);
      stick(.014,.014,.043,.028);stick(.043,.028,.053,.014);
    }
  }
}

export function addH8FoyerShellB(T,level){
  if(level?.plan?.id!==floor||!level?.nav?.position||!level.group)return null;
  const name='photo-pass/inside8f1/public-shell-b',exists=level.group.getObjectByName(name);
  if(exists)return exists;
  const root=new T.Group(), at=level.nav.position([0,0,0]);
  root.name=name;root.position.set(at.x,level.plan.origin[2],at.z);root.rotation.y=level.plan.angle;
  Object.assign(root.userData,{estimate:true,campus_plan_floor:floor});
  const cache=new Map();
  const mat=key=>{
    if(!cache.has(key)){
      const [color,roughness,metalness,emissive,emissiveIntensity]=finishes[key];
      const m=new T.MeshStandardMaterial({color,roughness,metalness,...(emissive?{emissive,emissiveIntensity}:{})});
      m.name='H8 public shell '+key;cache.set(key,m);
    }
    return cache.get(key);
  };
  const methods=[
    [woodenFace,'8호관 1층 강당 앞 · 기존 닫힌 목재 문 표면'],
    [airPortRims,'8호관 1층 강당 앞 · 기존 둥근 구멍의 흰 턱'],
    [lowSoffit,'8호관 1층 강당 앞 · 낮은 고정 처마 매입등 면'],
    [ceilingDiscs,'8호관 1층 긴 홀 · 높은 천장 둥근 무광 환기면'],
    [galleryEdge,'8호관 1층 긴 홀 끝 · 기존 위층 가장자리 짙은 마감'],
    [exitSignfaces,'8호관 1층 전광판 아래 · 기존 두 유리문 출구 그림']
  ];
  methods.forEach(([draw,label],i)=>{
    const id=h8FoyerShellBIds[i],g=new T.Group();
    g.name='estimate/'+id;g.userData={estimate:true,reviewId:id,campus_plan_floor:floor,label};
    const b=createPlanShapes(T,g,mat,floor);draw(b);b.finish();
    for(const m of g.children){
      m.name=id+'/'+m.material.name.split(' ').at(-1);
      m.userData={estimate:true,reviewId:id,campus_plan_floor:floor};
    }
    root.add(g);
  });
  level.group.add(root);
  applyH8CentralWoodPulls(T,level);
  return root;
}
