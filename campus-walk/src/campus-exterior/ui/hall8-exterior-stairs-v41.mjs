// Collision only, against the existing H8 west stair. Never moves or duplicates visible geometry.
// Each sampled top is the height in metres of the exported mesh's tread face pair.
// Source: H8 exterior V12 18–82 s, stills 61–68 + fitted v16 stair. Do not replace this by a ramp.
const C=Math.cos(13*Math.PI/180),S=Math.sin(13*Math.PI/180),R=.22, EPS=.002;
const X0=-99.85,Z0=-31.10;
export const h8StairWorld=(u,v)=>[X0+C*u+S*v,Z0+S*u-C*v];
export const h8StairLocal=(x,z)=>[(x-X0)*C+(z-Z0)*S,(x-X0)*S-(z-Z0)*C];
const within=(p,a,b)=>p>=a-EPS&&p<=b+EPS;
const strip=(u,a,b,z)=>z[Math.min(z.length-1,Math.max(0,Math.floor((u-a)/(b-a)*z.length)))];
const lo=[-0.588,-0.428,-0.268,-0.108,0.052,0.204,0.364,0.524,0.684,0.844,1.004,1.164,1.324,1.484,1.644,1.796,1.956,2.116,2.276,2.436,2.596,2.756,2.916,3.076];
const sw1=[3.548,3.716,3.868,4.036,4.196,4.348,4.516,4.676,4.828,4.988,5.156,5.308,5.468,5.636];
const sw2=[7.868,7.716,7.556,7.388,7.236,7.076,6.908,6.756,6.596,6.428,6.268,6.116,5.948,5.788];
const hi1=[8.028,8.188,8.356,8.516,8.676,8.828,8.988,9.148,9.316,9.476,9.636,9.788,9.948,10.108];
const hi2=[10.276,10.436,10.596,10.756,10.908,11.068,11.228,11.396,11.556,11.716,11.868,12.028,12.188,12.356];
// Adjacent supported surfaces may occupy the same X/Z several storeys apart.
function heights(u,v){
 const out=[];
 const deck=(a,b,c,d,h)=>{if(within(u,a,b)&&within(v,c,d))out.push(h)};
 if(within(v,-3.65,-1.85)){
  if(within(u,-10.09,-2.65))out.push(strip(u,-10.09,-2.65,lo));
  deck(-2.65,-1.67,-3.65,-1.85,3.076);deck(-1.67,-1.373,-3.65,-1.85,3.236);deck(-1.373,-1.075,-3.65,-1.85,3.396);
  if(within(u,1.65,5.95))out.push(strip(u,1.65,5.95,sw1),strip(u,1.65,5.95,hi1));
  if(within(u,7.05,11.35))out.push(strip(u,7.05,11.35,hi2));
  deck(5.95,7.05,-3.65,-1.85,10.108);
 }
 if(within(v,-1.84,-.04)&&within(u,1.65,5.95))out.push(strip(u,1.65,5.95,sw2));
 deck(5.94,7.65,-3.65,-.04,5.636);
 deck(-1.075,1.65,-4.38,1.55,3.396);
 deck(-3.34,-1.075,-1.85,1.38,3.396);
 deck(-1.075,1.65,-3.65,1.55,7.868);deck(-3.34,-1.075,-3.65,-.025,7.868);
 // Existing balcony top exterior_132_132_120@1:2333–34 adjoins the 3F landing.
 // Stop before the fixed glazed facade rather than creating an unregistered indoor door.
 deck(-3.34,-1.075,-.025,1.38,7.866);
 deck(11.35,13.05,-3.65,-1.88,12.356);deck(11.35,18.65,-1.88,.18,12.356);
 return out;
}
const close=(hs,y,lim=.235)=>hs.reduce((p,h)=>Math.abs(h-y)<=lim&&(p===null||Math.abs(h-y)<Math.abs(p-y))?h:p,null);
const diskBox=(u,v,a,b,c,d)=>Math.hypot(u-Math.max(a,Math.min(b,u)),v-Math.max(c,Math.min(d,v)))<R+.029;
function blocked(u,v,y){
 // P64, V12 52 s: outer guard, pier pair and sign recess on the 2F landing.
 if(y>3.0&&y<3.65){
  if(diskBox(u,v,-3.295,-3.295,-1.86,1.38)||diskBox(u,v,-3.295,-1.075,-1.86,-1.86))return true;
  if(diskBox(u,v,-1.74,-1.43,-.80,-.49)||diskBox(u,v,1.265,1.665,-1.89,-.074))return true;
  if(diskBox(u,v,.98,1.65,-.11,1.08))return true;
 }
 if(y>3.15&&y<3.65&&(diskBox(u,v,-1.075,1.65,-4.38,-4.077)||diskBox(u,v,-1.05,-1.05,-4.07,-3.625)||diskBox(u,v,1.625,1.625,-4.07,-3.625)))return true;
 if(y>3.2&&y<8.2&&diskBox(u,v,1.65,5.95,-1.845,-1.845))return true; // divider between flights
 if(y>3.4&&y<8.12&&(diskBox(u,v,1.646,7.817,-.076,1.46)||diskBox(u,v,7.632,7.817,-1.91,.10)))return true;
 if(y>5.38&&y<5.87&&diskBox(u,v,5.97,6.19,-1.96,-1.75))return true;
 if(y>7.62&&y<8.12&&(diskBox(u,v,-3.21,-2.97,-.78,-.52)||diskBox(u,v,1.42,1.66,-1.98,-1.71)))return true;
 if(y>5.38&&y<5.87&&diskBox(u,v,7.625,7.625,-3.625,-1.91))return true;
 if(y>7.62&&y<8.12&&diskBox(u,v,-3.295,-3.295,-3.625,.03))return true;
 if(y>12.09&&(diskBox(u,v,13.025,13.025,-3.625,-1.88)||diskBox(u,v,13.025,18.50,-1.88,-1.88)||diskBox(u,v,11.35,11.35,-1.85,.16)))return true;
 return false;
}
function baseGate(u,v,y){
 // Only the open street end and open field porch may hand back to the native terrain sampler.
 return y<-.35&&u<-9.84&&within(v,-3.40,-2.10)||
        y>12.06&&y<12.65&&(u>18.38&&within(v,-1.58,-.09)||within(u,11.65,18.44)&&v>-.06);
}
const footprint=[[R,0],[-R,0],[0,R],[0,-R],[R*.707,R*.707],[-R*.707,R*.707],[R*.707,-R*.707],[-R*.707,-R*.707]];
const near=(u,v)=>u>=-10.7&&u<=19.25&&v>=-4.68&&v<=1.85;
export function withHall8ExteriorStairs(base){
 const keys={'h8-west-stair-lower':['8호관 서쪽 외부계단 · 거리에서 오르기',-10.52,-2.75,-.72,Math.atan2(C,-S),.11],
             'h8-west-stair-turn':['8호관 서쪽 외부계단 · 2~3층 사이 꺾이는 참',6.74,-.94,5.636,Math.atan2(-C,S),.13],
             'h8-west-stair-photo-down':['8호관 서문 · 사진처럼 계단 내려다보기',11.89,-2.73,12.356,Math.atan2(-C,S),-.47],
             'h8-west-stair-field':['8호관 서쪽 외부계단 · 운동장 쪽에서 내려가기',18.16,-1.02,12.356,Math.atan2(-C,S),-.11]};
 const starts={...base.starts};for(const [k,[name]] of Object.entries(keys))starts[k]={name,r:'base'};
 function sample(s,x,z,spawn){
  if(s.r!=='base'||s.y<-.97||s.y>12.9||x<-112||x> -80||z< -34||z> -22)return base.sample(s,x,z,spawn);
  const [u,v]=h8StairLocal(x,z);if(!near(u,v))return base.sample(s,x,z,spawn);
  if(blocked(u,v,s.y))return null;
  const h=close(heights(u,v),s.y);
  if(h!==null){
   if(blocked(u,v,h))return null;
   for(const [a,b] of footprint){const U=u+a,V=v+b;
    if(close(heights(U,V),h,.25)!==null)continue;
    if(baseGate(U,V,h)){const [X,Z]=h8StairWorld(U,V),f=base.sample({r:'base',y:h},X,Z);if(f!==null&&Math.abs(f-h)<.24)continue;}
    return null;
   }
   return h;
  }
  // A real staircase is allowed to meet the existing street/porch,
  // not a bygone surrogate flight, a vertical side or the terrain 4 m beneath it.
  if(Number.isFinite(s.x+s.z)){
   const [a,b]=h8StairLocal(s.x,s.z);
   if(close(heights(a,b),s.y,.09)!==null&&!baseGate(u,v,s.y))return null;
  }
  return base.sample(s,x,z,spawn);
 }
 function spawn(k){
  const a=keys[k];if(!a)return base.spawn(k);
  const [x,z]=h8StairWorld(a[1],a[2]);const s={x,z,y:a[3],yaw:a[4],pitch:a[5],key:k,r:'base'};
  const y=sample(s,x,z,true);return y===null?null:{...s,y};
 }
 return {...base,sample,starts,spawn};
}
