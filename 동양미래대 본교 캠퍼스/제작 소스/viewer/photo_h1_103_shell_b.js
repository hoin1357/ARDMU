// Hall 1 / 1F room 103, near communal table only. V14 00:57.767
// and the registered room still show the arched shell and splayed tubes.
// The exact shell profile and tube size are estimates, not measurements.
export function isHall1Room103ChairHost(sh,item) {
  return sh.floorId==='1h-1f' && item.kind==='table' &&
    item.name==='중앙 동서 대형 공동 테이블 (10석)' &&
    item.x===22.3 && item.y===16.8 && item.w===4.2 && item.d===1.1;
}

export function drawHall1Room103Shell(sh,x,y,w,d,turn,color,seat=.45) {
  const r=turn*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const pt=(u,v,h)=>[x+u*c-v*s,y+u*s+v*c,h];
  const material=color,legs='#444a4d';
  const face=points=>sh.face(material,points);
  const beam=(a,b,radius)=>sh.beam(legs,a,b,radius,9);

  // Two curved sides and a low front lip shape the one-piece-looking seat.
  // Both surfaces and perimeter are real geometry, not a mapped texture.
  const N=24, M=4;
  const pow=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e);
  function pan(t,i,gap=0) {
    const a=i*2*Math.PI/N, u=t*pow(Math.cos(a),.72);
    const v=t*pow(Math.sin(a),.72);
    return pt(w*.487*u,d*(-.018+.475*v),
      seat+.002+.014*u*u+.014*v*v+.012*Math.max(v,0)-gap);
  }
  for(let j=0;j<M;j++)for(let i=0;i<N;i++) {
    const k=(i+1)%N,a=j/M,b=(j+1)/M;
    for(const gap of [0,.021]) {
      // The triangle fan at the centre avoids duplicate quad vertices.
      const e=j===0 ? [pan(0,i,gap),pan(b,i,gap),pan(b,k,gap)] :
        [pan(a,i,gap),pan(b,i,gap),pan(b,k,gap),pan(a,k,gap)];
      face(gap ? e.reverse() : e);
    }
  }
  for(let i=0;i<N;i++){
    const k=(i+1)%N;
    face([pan(1,k),pan(1,i),pan(1,i,.021),pan(1,k,.021)]);
  }

  // Rearward lean, curve around the sides and a rounded crown. At the
  // base the back enters the rear of the pan, not a block above it.
  const C=16,H=9;
  function back(i,j,rear=false){
    const u=2*i/C-1,a=Math.abs(u),t=j/H;
    const half=.5*w*(.76+.21*Math.sin(t*Math.PI*.78));
    // Curve the shell across its width. The upper outside corners are
    // noticeably below the centre, even when viewed from the far row.
    const rise=t*(.352-.097*Math.pow(a,2.55));
    const depth=d*(.298+.149*t-.116*a*a)+(rear?.020:0);
    return pt(u*half,depth,seat+.006+rise-.005*a);
  }
  for(let i=0;i<C;i++)for(let j=0;j<H;j++){
    const f=back(i,j),g=back(i+1,j),h=back(i+1,j+1),k=back(i,j+1);
    const F=back(i,j,true),G=back(i+1,j,true),J=back(i+1,j+1,true),K=back(i,j+1,true);
    face([f,g,h,k]);face([F,K,J,G]);
    if(i===0)face([f,k,K,F]);
    if(i===C-1)face([g,G,J,h]);
    if(j===0)face([f,F,G,g]);
    if(j===H-1)face([k,h,J,K]);
  }

  const floor=.0017, high=seat-.016;
  function leg(u,v,z){
    const t=(z-floor)/(high-floor);
    return pt(u*w*(.432-.111*t),v*d*(.433-.104*t),z);
  }
  for(const u of [-1,1])for(const v of [-1,1])
    beam(leg(u,v,floor),leg(u,v,high),.0115);
  for(const u of [-1,1])beam(leg(u,-1,.257),leg(u,1,.257),.009);
  // Precisely the previous chair() collider; no position, count or nav edit.
  sh.block(x,y,w*.9,d*.87,seat+.25,0,turn);
}
