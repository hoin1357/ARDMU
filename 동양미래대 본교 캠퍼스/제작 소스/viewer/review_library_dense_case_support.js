// Library 1F freestanding media-bay display, existing two opaque pedestal legs.
// V18 13.005, 15.505, 15.772; V14 31.267 and 34.500. Exterior estimate only.
export const libraryCaseSupportSize = Object.freeze({width:.142,depth:.47,height:.55});
export function drawLibraryCaseSupport(b,u,v) {
  const {width,depth,height} = libraryCaseSupportSize;
  const r=.010;
  function section(z,inset){
    const x=width/2-inset, y=depth/2-inset, round=r-inset;
    return [[x-round,y-round],[-x+round,y-round],[-x+round,-y+round],[x-round,-y+round]]
      .flatMap(([cx,cy],i)=>Array.from({length:4},(_,j)=>{
        const a=(i+j/3)*Math.PI/2;
        return [u+cx+round*Math.cos(a),v+cy+round*Math.sin(a),z];
      }));
  }
  // Soften touching the carpet; do not insert a third foot or bridge.
  const parts=[section(0,.007),section(.003,.004),section(.009,.001),
    section(.013,0),section(height,0)];
  const side='blueCubeMetal',face='frame';
  b.face(side,parts[0].slice().reverse());
  b.face(side,parts.at(-1));
  for(let k=0;k<parts.length-1;k++){
    const a=parts[k], c=parts[k+1];
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      // The south polished surface catches the lit wall; its recessed
      // long returns read darker against the carpet. Not painted bands.
      const finish=(c[i][1]+c[j][1])/2<v-depth/2+r*.90 ? face : side;
      b.face(finish,[a[i],a[j],c[j],c[i]]);
    }
  }
}
