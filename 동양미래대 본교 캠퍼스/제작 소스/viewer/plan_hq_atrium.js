import outlines from './plan_geometry_sign_glyphs.js';

// V14 43.500 and 44.000: dark underside ends at the same corner as
// the raised wall carrying the letters. No fascia hangs below that lip.
export function addHqAtriumFaces(T, group, b, q) {
  const {x,y,w,h,top,soffit}=q;
  const lip=y+h, right=x+w, trimZ=soffit+.135, finish='#edede6';
  // Interior-to-exterior surfaces above the foyer only, not a top cover.
  b.box(finish,x,(y+lip)/2,b.ceilingHeight,.10,h,top-b.ceilingHeight);
  // The side along the main doors stays a light opening above their
  // sill line (the supplied photo does not show where its top ends).
  // Break up the backing into coplanar spans for the triangle-based
  // fallback view, without adding seams or layering duplicate faces.
  const pieces=Math.ceil(w/.30);
  for(let i=0;i<pieces;i++){
    const x0=x+w*i/pieces,x1=x+w*(i+1)/pieces;
    for(let j=0;j<6;j++){
      const z0=trimZ+(top-trimZ)*j/6,z1=trimZ+(top-trimZ)*(j+1)/6;
      b.face(finish,[[x0,lip,z0],[x1,lip,z0],[x1,lip,z1],[x0,lip,z1]]);
    }
    b.face(finish,[[x1,lip+.10,trimZ],[x0,lip+.10,trimZ],[x0,lip+.10,top],[x1,lip+.10,top]]);
  }
  b.face(finish,[[x,lip,trimZ],[x,lip,top],[x,lip+.10,top],[x,lip+.10,trimZ]]);
  b.face(finish,[[right,lip,trimZ],[right,lip+.10,trimZ],[right,lip+.10,top],[right,lip,top]]);
  b.box('#b5b4ab',(x+right)/2,lip-.016,trimZ-.018,w,.032,.022);
  // The real letters are raised and sit just above the trim. The
  // shapes and distance to the right wall are proportional estimates.
  const label='dmu', glyphs=[...label].map(c=>outlines[c]);
  const dims=glyphs.flatMap(g=>g[1]).flatMap(r=>r).flatMap(r=>r.filter((_,i)=>i%2===1));
  const scale=.78/(Math.max(...dims)-Math.min(...dims));
  let cursor=right-.86-glyphs.reduce((a,g)=>a+g[0]*scale,0);
  const base=trimZ+.032-Math.min(...dims)*scale;
  const material=new T.MeshStandardMaterial({color:'#8d9190',roughness:.82});
  material.name='DMU raised letters';
  for(const [i,[advance,islands]] of glyphs.entries()){
    const ring=(path,points)=>{
      path.moveTo(points[0]*scale,points[1]*scale);
      for(let j=2;j<points.length;j+=2)path.lineTo(points[j]*scale,points[j+1]*scale);
      path.closePath();return path;
    };
    for(const [outer,...holes] of islands){
      const s=ring(new T.Shape(),outer);
      s.holes=holes.map(p=>ring(new T.Path(),p));
      const letter=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.084,bevelEnabled:false}),material);
      letter.name='atrium-dmu-'+label[i];letter.position.set(cursor,base,-lip+.007);
      letter.userData.photoRole='hq-dmu-relief-letter';group.add(letter);
    }
    cursor+=advance*scale;
  }
}

// One continuous full-height white plane from the glazing to the passage
// jamb. Coplanar faces keep the phone fallback from sorting one giant
// triangle in front of the sign or allowing distant objects through it.
export function addHqAtriumWhiteReturn(b, wall) {
  const {x1,y1,y2,height,finish}=wall, near=x1-.06, far=x1+.06;
  const cols=Math.ceil((y2-y1)/.28), rows=Math.ceil(height/.26);
  for(let i=0;i<cols;i++){
    const a=y1+(y2-y1)*i/cols, c=y1+(y2-y1)*(i+1)/cols;
    for(let j=0;j<rows;j++){
      const p=height*j/rows, t=height*(j+1)/rows;
      b.face(finish,[[near,a,p],[near,a,t],[near,c,t],[near,c,p]]);
      b.face(finish,[[far,c,p],[far,c,t],[far,a,t],[far,a,p]]);
    }
  }
  b.face(finish,[[near,y1,0],[far,y1,0],[far,y1,height],[near,y1,height]]);
  b.face(finish,[[far,y2,0],[near,y2,0],[near,y2,height],[far,y2,height]]);
  b.face(finish,[[near,y1,height],[far,y1,height],[far,y2,height],[near,y2,height]]);
  b.centerBlock(x1,(y1+y2)/2,.12,y2-y1,height);
}
