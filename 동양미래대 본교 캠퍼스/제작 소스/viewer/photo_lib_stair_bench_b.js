import {createPlanShapes} from './plan_geometry_shapes.js';
import {libraryPhotoEastThresholds} from './plan_library_stair.js';

// Floor-local estimates, reversible and photo-only. No route, wall or stair
// geometry is opened. None of these finishes carries a reference texture.
const floor='lib-4f';
export const libraryPhotoBTerminalName='스탠드형 디지털 안내 키오스크';
export const libraryPhotoBIds=['lib4-photo-east-stair-strips','lib4-photo-bench-brochure-end','lib4-photo-tapered-terminal'];
export function isLibraryPhotoBTerminal(drawing,item){
  return drawing.id===floor && item.kind==='kiosk' && item.name===libraryPhotoBTerminalName &&
    item.x===16 && item.y===15.6 && item.w===.7 && item.d===.45;
}
export function retainLibraryPhotoBTerminalCollider(item,shape){
  // Kept bit-for-bit with the original generic kiosk(). The open rear
  // triangular void is visual, not navigable, and cannot create a new path.
  shape.block(0,0,item.w*.91,item.d*.85,1.67);
}
export function createLibraryPhotoB(T,drawing){
  if(drawing.id!==floor)return null;
  const bench=drawing.furniture.find(f=>f.kind==='bench' && f.name==='중앙계단 하부 목재 붙박이 벤치');
  const terminal=drawing.furniture.find(f=>isLibraryPhotoBTerminal(drawing,f));
  const root=new T.Group();root.name='photo-pass/lib-4f/b';root.userData={estimate:true,campus_plan_floor:floor};
  const palette={
    amber:[0xd4a02f,.83,.04], grit:[0xdcb448,.86,.05], edge:[0x979694,.57,.40],
    wood:[0x9a6c40,.74,.04], woodLip:[0xb88652,.68,.05], paper:[0xd1c9b1,.90,.01],
    charcoal:[0x2a302f,.86,.02],navy:[0x2f496b,.85,.015],leaf:[0x92a442,.89,.012],
    slate:[0x566b66,.89,.012],coral:[0xa58772,.89,.012],
    frame:[0x34373a,.58,.26],panel:[0x344762,.63,.16],joint:[0x272a2d,.67,.19],
    screen:[0x567085,.51,.08,0x24334d,.27],ui:[0x90a5b4,.61,.04,0x45566a,.12],
    uiLight:[0xa7b3ba,.75,.02,0x67797d,.09],uiDark:[0x425a70,.78,.02,0x242f3f,.1]
  };
  const material=new Map();
  function finish(key){
    if(!material.has(key)){
      const [color,roughness,metalness,emissive,emissiveIntensity]=palette[key];
      const m=new T.MeshStandardMaterial({color,roughness,metalness,...(emissive?{emissive,emissiveIntensity}:{})});
      m.name='Library photo B '+key;material.set(key,m);
    }return material.get(key);
  }
  function item(id,label,draw){
    const g=new T.Group();g.name='estimate/'+id;g.userData={estimate:true,reviewId:id,campus_plan_floor:floor,label};
    const b=createPlanShapes(T,g,finish,floor);draw(b);b.finish();
    for(const m of g.children){m.name=id+'/'+m.material.name.split(' ').at(-1);m.userData={estimate:true,reviewId:id,campus_plan_floor:floor};}
    root.add(g);
  }
  item(libraryPhotoBIds[0],'도서관 4층 중앙계단 · 동쪽 상행·하행 시작 안전띠',b=>{
    for(const p of libraryPhotoEastThresholds(drawing)){
      const depth=p.rising?.043:.048, width=p.highV-p.lowV;
      b.box('edge',p.u+.013,(p.lowV+p.highV)/2,p.h,depth+.013,width,.0023);
      b.box('amber',p.u-.002,(p.lowV+p.highV)/2,p.h+.0023,depth,width-.012,.0029);
      // Finger-sized contrast at close range, no colliders or raised tread.
      // This is a nonsurveyed anti-slip patterned inset, not a tactile-route claim.
      const n=Math.max(1,Math.floor((width-.036)/.033));
      for(let j=0;j<n;j++)for(const dx of [-.010,.010])
        b.cylinder('grit',p.u+dx,p.lowV+.018+(j+.5)*(width-.036)/n,p.h+.0052,.0038,.0038,.0007,6);
    }
  });
  function prism(b,key,P,dx,dy,dz=0){
    // P is counterclockwise from the public-facing side.
    const Q=P.map(([x,y,z])=>[x+dx,y+dy,z+dz]);
    b.face(key,P);b.face(key,[...Q].reverse());
    for(let i=0;i<P.length;i++){const j=(i+1)%P.length;b.face(key,[P[j],P[i],Q[i],Q[j]]);}
  }
  if(bench)item(libraryPhotoBIds[1],'도서관 4층 계단 옆 벤치 · 동쪽 간행물 얕은 2단 턱',b=>{
    const end=bench.x+bench.w*.5,front=bench.y-bench.d*.5+.055,center=end-.772,w=1.442;
    for(const [z,colors,dw] of [
        [.482,['charcoal','slate','paper','coral'],[.237,.292,.282,.255]],
        [.779,['charcoal','navy','paper','paper'],[.255,.286,.267,.241]],
      ]){
      b.box('wood',center,front+.068,z+.006,w,.151,.025);
      b.box('woodLip',center,front+.141,z+.023,w,.017,.028);
      for(let i=0;i<colors.length;i++){
        const x=center+(.436-i*.284), bw=dw[i], bottom=z+.032, h=.232+(i%3)*.008;
        const P=(dx,t,ofs=0)=>[x+dx,front+.122-t*.065+ofs,bottom+t*h];
        const outline=(lo,hi,y0,y1,ofs=0)=>[P(hi,y0,ofs),P(lo,y0,ofs),P(lo,y1,ofs),P(hi,y1,ofs)];
        prism(b,'paper',outline(-bw*.5,bw*.5,0,1),0,-.022);
        b.face(colors[i],outline(-bw*.482,bw*.482,.02,.984,.0009));
        if(z>.7&&i>=2){
          // Simplified pale face with a yellow-green print area, not the
          // source poster, logo, or person's image. Lower covers stay muted.
          b.face('leaf',outline(-bw*.39,bw*.40,.30,.80,.0018));
          for(let l=0;l<5;l++)b.face('charcoal',outline(-.082+(l%3)*.019,.069-(l%2)*.028,.38+l*.073,.408+l*.073,.0022));
        }else{
          const ink=colors[i]==='charcoal'?'slate':z>.7?'panel':'woodLip';
          for(let l=0;l<7;l++){const a=.105+l*.107,left=-bw*.39+(l%4)*.021;
            b.face(ink,outline(left,left+(l%3?.11:.17),a,a+.024,.0021));}
        }
      }
    }
  });
  if(terminal)item(libraryPhotoBIds[2],'도서관 4층 계단 옆 안내 단말 · 기울어진 화면과 열린 받침',b=>{
    const {x,y}=terminal,P=(s,v,z)=>[x+s,y+v,z];
    const front=(key,s0,s1,a,c,thick=.026)=>{
      const [av,az]=a,[cv,cz]=c;
      prism(b,key,[P(s1,av,az),P(s0,av,az),P(s0,cv,cz),P(s1,cv,cz)],0,-thick);
    };
    const below=[.171,.032],hinge=[-.038,.584],top=[-.153,1.194];
    prism(b,'panel',[
      P(.190,...below),P(-.190,...below),P(-.161,...hinge),P(.161,...hinge),
    ],0,-.027);
    front('frame',-.293,.293,hinge,top,.031);
    // The low, separate rear stand creates a visible triangular opening
    // between its brackets and the leaning navy face, as in the two views.
    for(const s of [-.145,.145]){
      const foot=-.158,brace=-.057;
      b.box('joint',x+s,y+foot,.004,.112,.057,.021);
      const outline=[P(s+.025,foot,.023),P(s-.025,foot,.023),P(s-.037,brace,.644),P(s+.037,brace,.644)];
      prism(b,'joint',outline,0,-.019);
    }
    b.box('joint',x,y-.159,.019,.351,.034,.029);
    b.box('frame',x,y+.147,.004,.385,.050,.032);
    // Use original geometry only, with an abstract inactive screen.
    const screen=(color,l,r,bottom,ceiling,offset)=>{
      const q=(s,t)=>P(s,hinge[0]+(top[0]-hinge[0])*t+offset,hinge[1]+(top[1]-hinge[1])*t);
      b.face(color,[q(r,bottom),q(l,bottom),q(l,ceiling),q(r,ceiling)]);
    };
    screen('screen',-.267,.267,.032,.976,.0015);
    screen('ui',-.233,.206,.12,.882,.0025);
    screen('uiDark',-.233,.206,.783,.882,.0035);
    screen('uiLight',-.208,.148,.685,.756,.0037);
    for(let i=0;i<4;i++){let v=.251+i*.089;screen('uiLight',-.207,.149-(i%2)*.057,v,v+.038,.0037);}
  });
  return root;
}

