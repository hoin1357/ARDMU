// H6 east-lounge PC alcove. V26 36.273/37.007 (empty) and independent
// V07 10.500 (in use) both show the seat facing the left-hand wall / -u,
// its back toward the lounge, with the copier beside it, not underneath it.
// A movable chair has no surveyed station: use a partly tucked review pose.
export function drawH6PCChair(item,s,row,index,oldX,oldY,color){
  if(s.floorId!=='6h-1f'||item.kind!=='desk'||row!==1||index!==0||item.x!==80.1||item.y!==7.05||
     item.w!==1||item.d!==.85||(item.rot||0)!==0||item.name!=='매립형 PC 작업대 + 모니터 + 의자 (10.40s 확인)')return false;
  const steel='#444a4d'; // unchanged leg and shell finishes
  const cx=.297, len=.37, wid=.399, r=.043;
  const outline=[];
  for(const [a,b,q] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]]){
    for(let j=0;j<=3;j++){
      const t=(q+j/3)*Math.PI/2;
      outline.push([cx+a*(len/2-r)+r*Math.cos(t),b*(wid/2-r)+r*Math.sin(t)]);
    }
  }
  const ring=(h,k)=>outline.map(([x,y])=>[cx+(x-cx)*k,y*k,h]);
  const base=ring(.431,.963),edge=ring(.439,1),top=ring(.449,.986);
  s.face(color,base.slice().reverse());s.face(color,top);
  for(const [p,n] of [[base,edge],[edge,top]])for(let i=0;i<p.length;i++){
    const j=(i+1)%p.length;s.face(color,[p[i],p[j],n[j],n[i]]);
  }
  // The slim, slightly splayed legs remain inside the already blocked
  // desk footprint. Preserve the four separate feet instead of a pedestal.
  for(const a of [-1,1])for(const side of [-1,1]){
    const footX=cx+a*.175,footY=side*.183;
    s.beam(steel,[footX,footY,.005],[cx+a*.139,side*.151,.435],.013,10);
  }
  // The curved shell clears the board at height .700–.745: its whole
  // inner face is just east of the .500 front edge at these heights.
  // It is an estimate, not a claim that the seat was pulled out this far.
  const rows=[
    [.448,.421,.155,.010], [.481,.449,.170,.009],
    [.574,.480,.178,.007], [.666,.500,.180,.003],
    [.697,.504,.181,.0015], [.743,.505,.179,.0015],
    [.765,.506,.175,.0015], [.780,.507,.159,.0015],
  ];
  const slices=rows.map(([z,x,w,bow])=>[-1,-.68,0,.68,1].map(q=>[x-bow*q*q,w*q,z]));
  const out=slices.map(row=>row.map(([x,y,z])=>[x+.008,y,z]));
  for(let k=0;k<slices.length-1;k++){
    for(let j=0;j<4;j++){
      s.face(color,[slices[k][j],slices[k+1][j],slices[k+1][j+1],slices[k][j+1]]);
      s.face(color,[out[k][j],out[k][j+1],out[k+1][j+1],out[k+1][j]]);
    }
    s.face(color,[slices[k][0],out[k][0],out[k+1][0],slices[k+1][0]]);
    s.face(color,[slices[k][4],slices[k+1][4],out[k+1][4],out[k][4]]);
  }
  const hi=slices.length-1;
  for(let j=0;j<4;j++){
    s.face(color,[slices[0][j],slices[0][j+1],out[0][j+1],out[0][j]]);
    s.face(color,[slices[hi][j],out[hi][j],out[hi][j+1],slices[hi][j+1]]);
  }
  // Keep exactly the legacy (largely redundant) interaction proxy. The
  // tucked seat and feet need no second solid in the open lounge; the
  // desk's more conservative volume already contains their footprint.
  s.block(oldX,oldY,.415*.9,.40*.87,.45+.25,0,180);
  return true;
}
