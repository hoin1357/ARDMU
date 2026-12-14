import {createWalkSurface} from './walk-surface.js';
const dd=(x,z,a,b)=>{
 const dx=b[0]-a[0],dz=b[2]-a[2],l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/l)):0;
 return (x-a[0]-t*dx)**2+(z-a[2]-t*dz)**2;
};
export function createReviewWalk(data,getStreet){
 if(data?.version!==2)throw Error('Invalid outdoor walk data');
 const base=createWalkSurface({collisionData:data.base}), disk=.22, starts=data.route.starts;
 const paths=data.route.network.flatMap(({w,p})=>p.slice(1).map((b,i)=>({a:p[i],b,r:w*w})));
 const cell=3,grid=new Map();
 const court=data.route.court, upperDoor=data.route.closedSideDoor;
 const contains=(x,z,[minX,minZ,maxX,maxZ],p=0)=>x>=minX-p&&x<=maxX+p&&z>=minZ-p&&z<=maxZ+p;
 let i=-1;
 for(const [x,y,z,xb,yb,zb,xc,yc,zc] of data.route.tris){
  ++i;
  const inCourt=!!court&&i>=court.triOffset;
  const bx=xb-x,bz=zb-z,cx=xc-x,cz=zc-z,det=bx*cz-bz*cx;
  if(Math.abs(det)<.000012)continue;
  const t={x,y,z,bx,bz,cx,cz,det,inCourt,sx:((yb-y)*cz-(yc-y)*bz)/det,sz:(bx*(yc-y)-cx*(yb-y))/det};
  for(let row=Math.floor((Math.min(z,zb,zc)-.01)/cell);row<=Math.floor((Math.max(z,zb,zc)+.01)/cell);row++)
   for(let col=Math.floor((Math.min(x,xb,xc)-.01)/cell);col<=Math.floor((Math.max(x,xb,xc)+.01)/cell);col++){
    const k=col+','+row,list=grid.get(k);
    if(list)list.push(t);else grid.set(k,[t]);
   }
 }
 const gateA=[-134.991,18.53,-138.28],gateB=[-134.256,18.55,-142.58];
 // The upper apron is one paved surface from the field stairs to the
 // shutter and both uphill lanes. Still require support on the survey.
 const near=(x,z)=>(x>=-157.82&&x<=-145.28&&z>=-140.45&&z<=-137.19)||
                   paths.some(p=>dd(x,z,p.a,p.b)<=p.r);
 const nearCourt=(x,z)=>court&&contains(x,z,court.bounds);
 function exact(x,z,floor,maxUp=.31,maxDown=.37,courtOnly=false){
  let h=null;
  for(const t of grid.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[]){
   if(t.inCourt!==courtOnly&&courtOnly)continue;
   const dx=x-t.x,dz=z-t.z,u=(dx*t.cz-dz*t.cx)/t.det,v=(t.bx*dz-t.bz*dx)/t.det;
   if(u<-.0006||v<-.0006||u+v>1.0006)continue;
   const y=t.y+dx*t.sx+dz*t.sz;
   if(y<=floor+maxUp&&y>=floor-maxDown&&(h===null||y>h))h=y;
  }
  return h;
 }
 function stepAt(state,x,z,spawn=false){
  const e=spawn ? .62 : .31,d=spawn ? .62 : .37;
  if(state.r==='route'){
   if(upperDoor&&state.y>21.15&&x<=upperDoor[0]&&z>=upperDoor[1]&&z<=upperDoor[2])return null;
   const onPath=near(x,z);
   const onCourt=state.y>21.05&&state.y<22.22&&nearCourt(x,z);
   if(!onPath&&!onCourt)return null;
   if((state.y>18.05&&state.y<19.85)&&dd(x,z,gateA,gateB)<.36**2)return null;
   if(onCourt&&court.blocks.some(b=>contains(x,z,b,court.clearance)))return null;
   if(onCourt&&!onPath){
    const y=exact(x,z,state.y,spawn?.4:.19,spawn?.4:.24,true);
    if(y===null)return null;
    if(!spawn&&[[.15,0],[-.15,0],[0,.15],[0,-.15]].some(([dx,dz])=>exact(x+dx,z+dz,y,.18,.23,true)===null))return null;
    return y;
   }
   let y=exact(x,z,state.y,e,d);
   if(y===null&&!spawn){
    // Join only centimetre seams that have real support on both sides.
    for(const [dx,dz] of [[.038,0],[0,.038],[.027,.027],[.027,-.027]]){
     const a=exact(x-dx,z-dz,state.y,e,d),b=exact(x+dx,z+dz,state.y,e,d);
     if(a!==null&&b!==null&&Math.abs(a-b)<.08){y=(a+b)*.5;break;}
    }
   }
   if(y===null)return null;
   if(!spawn){
    // Permit a stair nosing under the centre, but do not step into a drop or the well.
    let supported=0;
    for(const [dx,dz] of [[.14,0],[-.14,0],[0,.14],[0,-.14]]){
     const a=x+dx,b=z+dz;
     if([[0,0],[.035,0],[-.035,0],[0,.035],[0,-.035]].some(([u,v])=>exact(a+u,b+v,y,.35,.38)!==null))supported++;
    }
    // A foot can bridge the small grooves on the surveyed ramp. Keep the
    // centre and most of the foot supported, never a lone point at an edge.
    if(supported<3)return null;
   }
   return y;
  }
  if(near(x,z)||nearCourt(x,z))return null; // select the surveyed 6–7 path explicitly, not the obsolete baseline here
  const street=getStreet?.();
  let y=base.height(x,z,state.y+e);
  if(street&&(y===null||y<state.y-d))y=street.height(x,z,state.y+e);
  if(y===null||y<state.y-d||base.blocked(x,z,y,disk)||street?.blocked(x,z,y,disk))return null;
  return y;
 }
 function spawn(key){
  const s=starts[key];if(!s)return null;
  if(s.key){const p=base.spawn(s.key);return p?{...p,r:'base',key}:null;}
  const p={x:s.p[0],y:s.p[1],z:s.p[2],yaw:s.yaw,pitch:s.pitch,r:s.r,key};
  // The raised bus island replaces the lower asphalt in the base scan.
  if(key==='gocheok-bus')return p;
  const y=stepAt(p,p.x,p.z,true);
  if(y!==null)return {...p,y};
  const n=s.r==='base'&&base.nearestGround(p.x,p.z,p.y,2.2);
  if(n)return {...p,...n};
  return null;
 }
 function advance(state,dx,dz,slide=true){
  const tries=slide?[[dx,dz],[dx,0],[0,dz]]:[[dx,dz]];
  for(const [a,b] of tries){
   if(Math.abs(a)+Math.abs(b)<1e-5)continue;
   const x=state.x+a,z=state.z+b,y=stepAt(state,x,z);
   if(y!==null){Object.assign(state,{x,y,z});return true;}
  }
  return false;
 }
 return {starts,spawn,advance,sample:stepAt,near};
}
