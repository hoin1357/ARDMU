// Nonamaru Cafe, library 4F: the black drum beside the charcoal L sofa
// (V15 31.500, 32.000, 32.267). Model the visible continuous support,
// not a new object nor a measured design. The registered obstacle stays put.
export function drawLibraryCafeDrum(sh,r,height){
  // The old navigation footprint is formed by two overlapping rectangles
  // extending .54*r along the short side. Keep every contact point inside it.
  const profile=[
    [.704,0], [.733,.009], [.746,.018], [.743,.037],
    [.700,height-.045], [.690,height-.022], [.670,height-.007], [.646,height],
  ];
  const n=40,body='#2a2b2c',rim='#2d2e30',top='#2e2f31';
  const sections=profile.map(([f,z])=>Array.from({length:n},(_,i)=>{
    const a=2*Math.PI*i/n; return [Math.cos(a)*r*f,Math.sin(a)*r*f,z];
  }));
  sh.face(body,sections[0].slice().reverse());
  sh.face(top,sections.at(-1));
  for(let k=0;k<sections.length-1;k++){
    const a=sections[k],c=sections[k+1];
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      sh.face(k>=sections.length-3?rim:body,[a[i],a[j],c[j],c[i]]);
    }
  }
}
