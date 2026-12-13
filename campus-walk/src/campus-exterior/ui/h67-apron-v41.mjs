// The rear lane and the field stairs each meet the route survey at a
// shared landing. Only allow a change where the ground agrees.
export function createH67ApronV41(exterior, data) {
  const line=data?.route?.network?.[0], a=line?.p?.[0], b=line?.p?.[1];
  if(!a || !b || Math.abs(line.w-.89)>.001 || Math.hypot(a[0]+71.47135,a[2]+117.95279)>.03 ||
     Math.hypot(b[0]+96.02113,b[2]+123.64039)>.03)return null;
  const length=Math.hypot(b[0]-a[0],b[2]-a[2]);
  const ix=(b[0]-a[0])/length, iz=(b[2]-a[2])/length, px=-iz,pz=ix, edge=line.w;
  const local=(x,z)=>[(x-a[0])*ix+(z-a[2])*iz,(x-a[0])*px+(z-a[2])*pz];
  const point=(t,u)=>[a[0]+ix*t+px*u,a[2]+iz*t+pz*u];
  const startKey='review-h67-approach', [x,z]=point(.50,2.55), [aheadX,aheadZ]=point(4.95,0);
  const sy=exterior.sample({r:'base',y:a[1]},x,z);
  const start=Number.isFinite(sy)?{x,y:sy,z,yaw:Math.atan2(aheadX-x,z-aheadZ),pitch:-.035,r:'base',key:startKey}:null;
  function transfer(s,x,z){
    if(s.r!=='base'&&s.r!=='route'||Math.hypot(x-s.x,z-s.z)>.10001)return null;
    const enter=s.r==='base',v=enter?'route':'base';
    // V13, 00:16–00:28. The route used to end in mid-paving here.
    if(x>=-158.3&&x<=-156.42&&z>=-140.25&&z<=-136.28&&s.y>16.27&&s.y<16.96){
      if(exterior.near(x,z)!==enter)return null;
      const y=exterior.sample({r:v,y:s.y},x,z);
      if(!Number.isFinite(y)||Math.abs(y-s.y)>.09)return null;
      return {...s,r:v,x,y,z};
    }
    if(x < -78||x > -71||z < -121||z > -117||Math.abs(s.y-a[1])>.23)return null;
    const [t,u]=local(x,z), [st,su]=local(s.x,s.z);
    if(!((enter&&su>=edge-1e-7&&u<=edge+1e-7&&u<su)||
         (!enter&&su<=edge+1e-7&&u>=edge-1e-7&&u>su)))return null;
    // 2.10 m CAD-tested apron strip (not a measured doorway); inset by the avatar radius.
    const cross=st+(t-st)*(edge-su)/(u-su);
    if(cross<2.35+.22||cross>4.45-.22||t<2.35||t>4.45)return null;
    const old=exterior.sample(s,s.x,s.z), y=exterior.sample({r:v,y:s.y},x,z);
    if(!Number.isFinite(old)||!Number.isFinite(y)||Math.abs(old-s.y)>.025||Math.abs(y-old)>.035)return null;
    const q={...s,r:v,x,y,z};delete q.portal;return q;
  }
  return {startKey,start,name:'6호관 뒤 · 일반 길에서 7호관으로',transfer};
}
