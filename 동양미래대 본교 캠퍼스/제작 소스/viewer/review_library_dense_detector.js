// Library 1F, V18 03.773–04.507: the tall decorative faces are separate
// from the four existing low speed-gate bodies. Only the two registered
// detector envelopes are redrawn. These are photo estimates, not hardware specs.
const clear='libDetectorClear', rim='#e7e7df', relief='#c4d1ce', ring='#d6e1df';

function contour(w, lo, hi, r) {
  const u=w/2;
  const centers=[[u-r,hi-r],[-u+r,hi-r],[-u+r,lo+r],[u-r,lo+r]];
  return centers.flatMap(([x,z],corner)=>Array.from({length:6},(_,i)=>{
    const a=(corner+i/5)*Math.PI/2;
    return [x+r*Math.cos(a),z+r*Math.sin(a)];
  }));
}

export function drawLibraryBookDetector(b,x,y) {
  const pt=(q,d)=>[x+q[0],y+d,q[1]];
  const plane=(mat,path,d)=>b.face(mat,path.map(q=>pt(q,d)));
  // A single transparent plane sits inside a thin clear edge, avoiding
  // layering two translucent faces and fogging the motifs behind them.
  const pane=[...contour(.460,.170,1.636,.051).slice(0,12),[-.230,.170],[.230,.170]];
  plane(clear,pane,0);
  const foot=[[-.186,.017],[.186,.017],[.230,.121],[.230,.170],[-.230,.170],[-.230,.121]];
  plane(clear,foot,0);
  for(let i=0;i<pane.length;i++){
    if(i===pane.length-2) continue; // The foot joins here without a seam.
    const a=pane[i],c=pane[(i+1)%pane.length];
    b.face(clear,[pt(a,-.013),pt(c,-.013),pt(c,.013),pt(a,.013)]);
  }

  const outer=contour(.438,.184,1.611,.044),inner=contour(.389,.213,1.582,.022);
  for(let i=0;i<outer.length;i++){
    const j=(i+1)%outer.length;
    for(const s of [-1,1]){
      const face=[outer[i],outer[j],inner[j],inner[i]];
      plane(rim,s<0?face:face.reverse(),s*.018);
    }
    b.face(relief,[pt(outer[j],-.018),pt(outer[i],-.018),pt(outer[i],.018),pt(outer[j],.018)]);
    b.face(rim,[pt(inner[i],-.018),pt(inner[j],-.018),pt(inner[j],.018),pt(inner[i],.018)]);
  }

  // Four rows of paired open rings. These depict only the visible inlay and
  // do not represent the sensor, its operation or the state of any gate.
  for(const h of [.542,.890,1.238]) b.box(rim,x,y,h-.009,.394,.028,.018);
  for(const h of [.368,.716,1.064,1.412]) for(const hand of [-1,1]){
    const start=hand<0?.17:Math.PI+.17, span=2*Math.PI-.34;
    const local=(a,r)=>[hand*.099+r*Math.cos(a),h+r*Math.sin(a)];
    for(let i=0;i<24;i++){
      const a=start+span*i/24,c=start+span*(i+1)/24;
      const quad=[local(a,.080),local(c,.080),local(c,.070),local(a,.070)];
      const mat=i>=14&&i<=19?relief:ring;
      plane(mat,quad,-.012);
      plane(mat,quad.slice().reverse(),.012);
    }
  }

  // Low grey plinth with a beveled cover; retained footprint is still the
  // old .46 × .068 m collision in bookGates(), not implied by this casing.
  const sections=[
    [.006,.349,.055,'#646e70'],[.017,.373,.065,'#7b8587'],
    [.117,.374,.065,'#8d9798'],[.125,.365,.061,'#666e70'],
    [.146,.361,.060,'#b0b9b7'],[.177,.315,.054,'#c2c8c3']
  ];
  const rings=sections.map(([z,w,d,m])=>({z,m,p:contour(w,-d/2,d/2,.009).map(([u,v])=>[x+u,y+v,z])}));
  b.face(rings[0].m,rings[0].p.slice().reverse());
  for(let k=1;k<rings.length;k++){
    const a=rings[k-1],c=rings[k];
    for(let i=0;i<c.p.length;i++){
      const j=(i+1)%c.p.length;
      b.face(c.m,[a.p[i],a.p[j],c.p[j],c.p[i]]);
    }
  }
  const cap=rings.at(-1);
  b.face(cap.m,cap.p);
}
