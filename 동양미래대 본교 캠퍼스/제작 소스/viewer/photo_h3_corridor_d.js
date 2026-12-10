// Hall 3 photo review: doorway hardware and safely visible facade finishes.
// Metric values are model-relative estimates, not a survey of adjoining rooms.
import {createPlanShapes} from './plan_geometry_shapes.js';
import {createPlanSigns} from './plan_geometry_signs.js';

const id='3h-1f';
const steel='#a7acac',shadow='#363d40',gasket='#383e3d';
const doorX=54.6,doorV=12.5;
const glazing=[
 // Mounted within existing solid spans, not on door openings. Coordinates
 // are a placement estimate anchored to the filmed numbered passage.
 [54.95,56.288,11.373,1], [57.46,59.72,11.373,1],
 [55.18,57.115,13.627,-1], [58.27,59.813,13.627,-1],
];
const obsFrames=[[83.2,85.91],[86.4,88.87]];
export const hall3PhotoDTargets={opening:{x:doorX,v:doorV},glazing,observation:obsFrames};

function bar(b,c,a,d,width,thickness){
 const du=d[0]-a[0],dv=d[1]-a[1];
 b.box(c,(a[0]+d[0])/2,(a[1]+d[1])/2,(a[2]+d[2])/2-thickness/2,
  Math.hypot(du,dv),width,thickness,Math.atan2(dv,du)*180/Math.PI);
}
function portal(T,b,g,d){
 // The current public pair is parked against the returns. The two barrel
 // bodies and handles already exist. Add only the pinned arms and head plates,
 // no change to the hinges, leaf pose or avatar collision.
 const top=d.headHeight??2.18;
 for(const side of [-1,1]){
   const v=d.y+side*(d.w/2-.065);
   const noz=[d.x+.224,v-side*.022,top-.052];
   const knuckle=[d.x+.081,v-side*.262,top-.037];
   const head=[d.x-.009,v-side*.399,top-.033];
   b.box(shadow,head[0],head[1],head[2]-.013,.056,.102,.019);
   b.box('#8b918f',head[0]+.008,head[1],head[2]+.002,.044,.075,.013);
   bar(b,steel,noz,knuckle,.027,.018);
   bar(b,'#858b8b',knuckle,head,.023,.016);
   for(const [u,y,h] of [noz,knuckle,head]){
    b.cylinder('#6b716e',u,y,h-.014,.021,.021,.030,12);
    b.cylinder('#b2b6b3',u,y,h+.008,.013,.013,.006,12);
   }
 }
 // Viewed from the east, 106 is on the viewer's left.
 const east=d.x+.072, sign=createPlanSigns(T,g);
 b.box('#d1d4d4',east,d.y,2.458,.012,1.94,.218);
 b.box('#90989a',east+.009,d.y,2.460,.008,1.94,.014);
 sign('106',east+.014,11.732,2.499,.270,.143,0,null,'#4a3030');
 sign('112',east+.014,13.264,2.499,.270,.143,0,null,'#4a3030');
 for(const row of [['DISABLED STUDENTS',12.113,2.588,.457,.035],['SUPPORT CENTER',12.113,2.559,.428,.029],['장애학생지원실',12.120,2.502,.445,.052],
                   ['STUDENTS COUNCIL OFFICE',12.850,2.590,.505,.035],['총학생회',12.914,2.518,.373,.051]]){
   const [label,y,z,w,h]=row;sign(label,east+.014,y,z,w,h,0,null,'#3d4748');
 }
 // The older tagged west plate lies 6 mm behind the viewer's wall surface.
 // Preserve it and use an outer face at the same visible aperture and height,
 // including the existing numbers, rather than displacing its survey mesh.
 const west=d.x-.073;
 b.box('#d1d4d4',west,d.y,2.458,.012,1.926,.236);
 b.box('#92999a',west-.010,d.y,2.458,.008,1.926,.012);
 sign('112',west-.015,13.271,2.493,.270,.158,180,null,'#4a3030');
 sign('106',west-.015,11.729,2.493,.270,.158,180,null,'#4a3030');
 sign('총학생회',west-.015,12.861,2.519,.350,.048,180,null,'#394448');
 sign('STUDENTS COUNCIL OFFICE',west-.015,12.848,2.585,.466,.033,180,null,'#394448');
 sign('장애학생지원실',west-.015,12.100,2.503,.438,.050,180,null,'#394448');
 sign('DISABLED STUDENTS SUPPORT CENTER',west-.015,12.166,2.572,.537,.034,180,null,'#394448');
 sign.finish();

 // Pair of rigid angle mounts and the small two-sided box in the center.
 // The illuminated pictogram faces the direction actually seen in V23.
 const z=top+.073,u=d.x+.008,v=d.y;
 for(const s of [-1,1])b.box(shadow,u,v+s*.080,z+.105,.064,.022,.038);
 b.box('#525c58',u,v,z,.108,.226,.128);
 b.box('exitGreen',u+.058,v,z+.007,.011,.200,.112);
 const face=(c,a,h,w,e)=>b.box(c,u+.065,v+a,z+h,.006,w,e);
 for(const s of [-1,1])face('#edfff0',s*.046,.025,.007,.063);
 face('#edfff0',0,.083,.098,.007);
 const line=(a,h,c,k,w=.008)=>{
  const u2=u+.070;
  b.beam('#effdf0',[u2,v+a,z+h],[u2,v+c,z+k],w/2,6);
 };
 b.beam('#effdf0',[u+.063,v-.014,z+.077],[u+.074,v-.014,z+.077],.009,12);
 line(-.015,.070,-.004,.049);
 line(-.004,.050,-.019,.037);
 line(-.015,.042,.012,.043);
 line(.012,.043,.026,.028);
 line(-.015,.063,.006,.070);
 line(-.014,.061,-.035,.054);
}

function privacyGlass(b){
 for(const [a,c,y,n] of glazing){
   const w=c-a,u=(a+c)/2,base=.077,top=2.61;
   b.box('fieldGlass',u,y,base,w,.012,top-base);
   for(const x of [a,c]){
     b.box('#9ba1a0',x,y+n*.009,base,.036,.027,top-base);
     b.box('#4c5a58',x+(x===a?1:-1)*.019,y+n*.014,base+.02,.008,.009,top-base-.04);
   }
   b.box('#9ba3a4',u,y+n*.013,base,w,.026,.032);
   b.box('#9ba3a4',u,y+n*.013,top-.026,w,.024,.032);
   // Thin horizontal translucent film stripes seen when the camera is level.
   // A soft glass finish in front of the current solid wall; never opens it.
   const z0=.832,z1=1.52,steps=31;
   b.box('privacyField',u,y+n*.015,z0,w-.055,.006,z1-z0);
   for(let i=0;i<steps;i++){
     const z=z0+.009+(z1-z0-.017)*i/steps;
     b.box(i%4===0?'privacyLight':'privacyLine',u,y+n*.020,z,w-.060,.003,i%4===0?.008:.0045);
   }
 }
}
function bevels(b){
 const zLow=.825,zHigh=1.975;const vOuter=13.547,vInner=13.568;
 // Explicit trapezoid/mitre at each corner; the old rectangular frame,
 // glass, equipment silhouettes and resulting openings are not replaced.
 for(const [a,c] of obsFrames){
   const m=.044;
   const front=(u,z)=>[u,vOuter,z], back=(u,z)=>[u,vInner,z];
   const L=a-.029,R=c+.029,B=zLow+.001,H=zHigh-.001;
   const outer=[front(L,B),front(R,B),front(R,H),front(L,H)];
   const inner=[back(L+m,B+m),back(R-m,B+m),back(R-m,H-m),back(L+m,H-m)];
   // Dark shallow rim sits in front of the transparent layer and behind the
   // brushed bevel. It doesn't cut or resize the existing observation bay.
   b.box(gasket,(L+R)/2,13.574,B+m-.003,R-L-.072,.024,.012);
   b.box(gasket,(L+R)/2,13.574,H-m-.008,R-L-.072,.024,.012);
   for(const x of [L+m,R-m])b.box(gasket,x,13.574,B+m,.010,.024,H-B-m*2);
   for(let i=0;i<4;i++){
     const j=(i+1)%4;
     b.face(['bevelLower','bevelRight','bevelTop','bevelLeft'][i],[outer[i],outer[j],inner[j],inner[i]]);
   }
 }
}

export function addH3PhotoD(T,level){
 if(level.plan.id!==id)return null;
 const g=new T.Group();g.name='photoReview/Hall3/groupD';
 const materialProps={
  fieldGlass:{color:'#546b68',roughness:.27,metalness:.31},
  privacyField:{color:'#78938f',roughness:.58,metalness:.09},
  privacyLight:{color:'#a6b5b1',roughness:.64},
  privacyLine:{color:'#92aaa3',roughness:.60},
  exitGreen:{color:'#5baa72',emissive:'#399650',emissiveIntensity:.55,roughness:.5},
  bevelLower:{color:'#b5b1a8',metalness:.32,roughness:.37},
  bevelRight:{color:'#95938b',metalness:.42,roughness:.36},
  bevelTop:{color:'#d1d0c5',metalness:.30,roughness:.37},
  bevelLeft:{color:'#b0aea4',metalness:.39,roughness:.37}
 };
 const cache=new Map(),mat=c=>{if(!cache.has(c))cache.set(c,new T.MeshStandardMaterial(
  {name:'h3-photo-d/'+c,...(materialProps[c]||{color:c,roughness:.62})}));return cache.get(c)};
 const d=level.drawing.doors.find(d=>d.orient==='V'&&d.kind==='double'&&Math.abs(d.x-doorX)<.007&&Math.abs(d.y-doorV)<.007);
 const items=[
  ['h3-106-112-portal-fittings',(b,n)=>{if(d)portal(T,b,n,d);}],
  ['h3-east-hall-glass-floor-facing-band',privacyGlass],
  ['h3-cleanroom-observation-near-mitres',bevels]
 ];
 for(const [name,fn] of items){
  const n=new T.Group();n.name='photo/'+name;n.userData={reviewId:name,campus_plan_floor:id,registration:'photo estimate',metricSurvey:false};
  const b=createPlanShapes(T,n,mat,id);fn(b,n);b.finish();if(n.children.length)g.add(n);
 }
 level.group.add(g);return g;
}

