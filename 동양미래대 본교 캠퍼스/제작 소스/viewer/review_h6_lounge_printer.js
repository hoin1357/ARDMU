// V26 30.006 / 36.273 / 37.007 and V07 10.500: the one copier to the
// left of the student-lounge PC has a high open delivery bay facing +u,
// a sloping control deck and a raised feeder. All lengths are estimates.
export function drawH6LoungePrinter(item,s){
  if(s.floorId!=='6h-1f'||item.kind!=='printer'||item.name!=='흰색 복합기/프린터 (10.40s 확인)'||
    item.x!==79.95||item.y!==6||item.w!==.7||item.d!==.7||(item.rot||0)!==0)return false;
  const shell='#deded8',lid='#edebe4',tray='#3c4241',panel='#464e4e',rim='#b9bcb8';
  // x follows depth (front +x), y follows width (PC on +y); bottom is z.
  const box=(m,x0,x1,y0,y1,z0,z1)=>
    s.box(m,(x0+x1)/2,(y0+y1)/2,z0,x1-x0,y1-y0,z1-z0);
  function wedge(m,x0,x1,y0,y1,base,back,front){
    const a=[[x0,y0,base],[x1,y0,base],[x1,y1,base],[x0,y1,base]];
    const b=[[x0,y0,back],[x1,y0,front],[x1,y1,front],[x0,y1,back]];
    s.face(m,a.slice().reverse());s.face(m,b);
    for(let i=0;i<4;i++){const j=(i+1)%4;s.face(m,[a[i],a[j],b[j],b[i]]);}
  }
  box(tray,-.318,.306,-.321,.321,.022,.055);
  box(shell,-.350,.321,-.350,.350,.055,.520);
  // Two long, shallow recessed handholds in the near drawer faces.
  for(const [bottom,top] of [[.055,.255],[.257,.460]]){
    const lo=top-.062,hi=top-.035;
    box(shell,.321,.344,-.346,.346,bottom,lo);
    box(shell,.321,.344,-.346,.346,hi,top);
    box(shell,.321,.344,-.346,-.232,lo,hi);
    box(shell,.321,.344,.232,.346,lo,hi);
    box(rim,.321,.326,-.232,.232,lo,hi);
  }
  box(shell,.321,.344,-.346,.346,.462,.520);
  // The dark opening is an actual void: its rear and narrow side spine
  // carry the scanner bridge. It is not a black rectangle on a solid box.
  box(tray,-.350,-.270,-.350,.350,.520,.816);
  box(shell,-.270,.339,-.350,-.303,.520,.816);
  box(tray,-.270,.329,-.303,.345,.520,.545);
  box(tray,-.270,-.120,.281,.348,.545,.816);
  // Scanner bridge with thinner front lip, control bezel and flush inset.
  box(shell,-.350,.168,-.350,.350,.816,.895);
  box(lid,-.350,.133,-.344,.344,.895,.912);
  wedge(lid,.168,.346,-.350,.113,.816,.894,.845);
  const z=x=>.894-(x-.168)*(.049/.178)+.001;
  const face=(m,x0,x1,y0,y1,offset)=>s.face(m,[[x0,y0,z(x0)+offset],[x1,y0,z(x1)+offset],
    [x1,y1,z(x1)+offset],[x0,y1,z(x0)+offset]]);
  face(rim,.190,.315,-.284,-.043,0);
  face(panel,.201,.305,-.268,-.060,.0006);
  // Low central feed mouth between the light outer shoulders, open at
  // the front; no guessed manufacturer lettering or loose paper.
  box(rim,-.302,.061,-.291,.274,.912,.932);
  box(tray,-.269,.034,-.244,.227,.932,.941);
  box(shell,-.302,.061,-.291,-.244,.932,.979);
  box(shell,-.302,.061,.227,.274,.932,.979);
  wedge(lid,-.302,.027,-.291,.274,.979,1.002,.989);
  s.block(0,0,item.w,item.d,.94); // exact original footprint/clearance
  return true;
}
