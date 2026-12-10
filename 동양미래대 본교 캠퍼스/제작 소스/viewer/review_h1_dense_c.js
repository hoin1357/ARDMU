// Hall 1, ground floor. V14 01:22.500 and 01:24.500–25.500: three
// independent marks on the *west* wall opposite the lifts, not a red cabinet
// bearing a white numeral. Reading room names or fire functions is not justified.
// All measures are relative video estimates; floor ID, point and name together
// target the pre-existing furniture donor. The dual lift, directory, wall and
// all interaction/collision primitives are left as they were.
const donor="숫자 '1' 사인 & 적색 화재경보판 (EV 홀 맞은편 벽)";
export function isHall1DenseCSign(d,item){
 return d?.id==='1h-1f'&&item?.kind==='board'&&item.x===34&&item.y===26&&item.name===donor;
}
export const hall1DenseCSignAnchors={
 westFaceX:33.86, // wall[41]: x=33.8, .12 m wall; hall is toward +u.
 pale:{v:24.66,bottom:1.716,w:.304,h:.444},
 placard:{v:26.00,bottom:1.709,w:.466,h:.446},
 number:{v:28.04,bottom:2.548,w:.082,h:.252}
};
export function addHall1DenseCSign(b){
 const spec=hall1DenseCSignAnchors, x=spec.westFaceX;
 // All signs have material only on their observed, east-facing side.
 const rect=(mat,v,z,w,h,near=.008,thick=.0025)=>b.box(mat,x+near+thick/2,v,z,thick,w,h);
 const rim='#b2afa0',pale='#dfdccc',black='#343638',ink='#7b7c73';
 const a=spec.pale;
 rect(rim,a.v,a.bottom,a.w,a.h,.00035,.008);
 rect(pale,a.v,a.bottom+.004,a.w-.007,a.h-.008,.00835,.002);
 for(const up of [.027,.408])rect('#bcb9a8',a.v,a.bottom+up,a.w*.85,.0025,.01035,.0012);
 rect('#c8cdca',a.v+.001,a.bottom+.269,.202,.102,.0104,.0018);
 // Compact grey print as graphic strokes, not reconstructed writing.
 for(const [i,w] of [.165,.177,.135,.162].entries())rect('#949a9b',a.v-.087+w/2,a.bottom+.289+i*.017,w,.004,.0122,.001);
 rect('#a19e91',a.v-.087,a.bottom+.211,.029,.012,.0104,.0018);
 rect(black,a.v+.020,a.bottom+.109,.119,.069,.0104,.0018);
 const cx=x+.0131,cz=a.bottom+.143;
 const pts=Array.from({length:24},(_,i)=>{const q=2*Math.PI*i/24;return [cx,a.v+.020+.025*Math.cos(q),cz+.025*Math.sin(q)];});
 b.face('#ece9da',pts);
 const p=spec.placard;
 rect('#a6a491',p.v,p.bottom,p.w,p.h,.00035,.005);
 rect('#d8d8b9',p.v,p.bottom+.003,p.w-.004,p.h-.005,.00535,.0022);
 rect('#a63c46',p.v,p.bottom+p.h-.074,p.w-.004,.071,.00755,.0025);
 // Two pale header blocks, abstract two-column body and bottom baseline.
 rect('#d5a4a1',p.v-.137,p.bottom+p.h-.045,.134,.005,.01005,.001);
 rect('#d5a4a1',p.v+.155,p.bottom+p.h-.043,.064,.005,.01005,.001);
 for(let i=0;i<7;i++){
   const z=p.bottom+.037+i*.044, w=[.072,.091,.057,.080,.064,.071,.056][i];
   rect(ink,p.v-.181+w/2,z,w,.005,.00755,.0014);
   rect('#a5a58d',p.v-.181+w*.28,z-.009,w*.55,.0028,.00755,.0014);
 }
 for(const [s,z,w] of [[.041,.324,.077],[.085,.267,.092],[.064,.225,.057],[.089,.183,.089],[.116,.143,.071],[.096,.095,.107],[.035,.055,.13]]){
   rect('#969980',p.v+s,p.bottom+z,w,.0045,.00755,.0014);
 }
 // Number 1 is a slender raised, unfooted physical glyph. Two convex pieces
 // avoid risky fan triangulation on a concave font contour.
 const c=spec.number, vv=c.v, z=c.bottom,w=c.w,h=c.h,front=x+.0125,back=x+.00035;
 const extrude=(poly,cap='#393b3d')=>{
   const v=(arr,xx)=>arr.map(([s,a])=>[xx,vv+s,z+a]);
   b.face(cap,v(poly,front));b.face('#5a5c5b',v([...poly].reverse(),back));
   for(let i=0;i<poly.length;i++){
     const a=poly[i],e=poly[(i+1)%poly.length];
     b.face('#4d4e4d',[[back,vv+a[0],z+a[1]],[back,vv+e[0],z+e[1]],[front,vv+e[0],z+e[1]],[front,vv+a[0],z+a[1]]]);
   }
 };
 // In a photo facing west, +v (north) is right.
 extrude([[-.002,0],[w*.37,0],[w*.37,h],[-.002,h]]);
 extrude([[-.002,h],[-w*.63,h*.78],[-w*.46,h*.69],[-.002,h*.81]]);
}
export function replaceHall1DenseCSign(drawing,item,b){
 if(!isHall1DenseCSign(drawing,item))return false;
 addHall1DenseCSign(b);return true;
}
