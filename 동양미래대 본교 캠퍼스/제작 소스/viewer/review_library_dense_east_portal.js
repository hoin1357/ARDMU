// Library 4F east link only: V15 00:30.500–31.000, not the ground-floor
// detectors or the north public door. Approximate exterior envelope at the
// two registered anchors; this module deliberately has no collision or I/O.
const shell='#b3b7b1', bevel='#adb1ab', foot='#a2a6a0';
const edge='#838981', dark='#70796f', cap='#a03951';
const low=[-.437,1.425], high=[.437,1.697];
const sideRadius=.040, planeRadius=.043, sections=14;
const towards=(p,q,m)=>{
  const d=Math.hypot(q[0]-p[0],q[1]-p[1]);
  return p.map((s,k)=>s+(q[k]-s)*m/d);
};
const blend=(a,b,c,t)=>a.map((p,i)=>(1-t)**2*p+2*t*(1-t)*b[i]+t*t*c[i]);

function topFrame(b,u,v){
  const corners=[[-.437,.041],low,high,[.437,.041]];
  const path=[corners[0]];
  for(let j=1;j<=2;j++){
    const a=towards(corners[j],corners[j-1],.061);
    const c=towards(corners[j],corners[j+1],.061);
    for(let k=0;k<=6;k++)path.push(blend(a,corners[j],c,k/6));
  }
  path.push(corners[3]);
  const rings=path.map(([x,z],i)=>{
    const a=path[Math.max(0,i-1)], c=path[Math.min(path.length-1,i+1)];
    const dx=c[0]-a[0], dz=c[1]-a[1], d=Math.hypot(dx,dz);
    return Array.from({length:sections},(_,j)=>{
      const theta=j*2*Math.PI/sections, p=planeRadius*Math.cos(theta);
      return [u+x-dz*p/d,v+sideRadius*Math.sin(theta),z+dx*p/d];
    });
  });
  b.face(shell,rings[0]);b.face(shell,rings.at(-1).slice().reverse());
  for(let i=0;i+1<rings.length;i++)for(let j=0;j<sections;j++){
    const k=(j+1)%sections;
    b.face(shell,[rings[i][j],rings[i+1][j],rings[i+1][k],rings[i][k]]);
  }

  // The red inset wraps the near/top quadrant of the sloped rail. It is a
  // colored lens on the surface, not a luminous or functional sensor.
  const dx=high[0]-low[0], dz=high[1]-low[1], d=Math.hypot(dx,dz);
  const x0=low[0]+.675*dx, z0=low[1]+.675*dz;
  const at=(s,t)=>{
    const theta=-.56+t;
    const r=(planeRadius+.0025)*Math.cos(theta);
    return [u+x0+dx*s/d-dz*r/d,v+(sideRadius+.0025)*Math.sin(theta),z0+dz*s/d+dx*r/d];
  };
  const n=18, steps=4;
  const rings2=Array.from({length:steps},(_,i)=>Array.from({length:n},(_,j)=>{
    const a=j*2*Math.PI/n, w=(i+1)/steps;
    return at(.126*w*Math.cos(a),.94*w*Math.sin(a));
  }));
  // Winding follows the outside of the parent frame.
  for(let j=0;j<n;j++){
    const k=(j+1)%n;
    b.face(cap,[at(0,0),rings2[0][j],rings2[0][k]]);
    for(let i=1;i<steps;i++)b.face(cap,[rings2[i-1][j],rings2[i][j],rings2[i][k],rings2[i-1][k]]);
  }
}

const hoodProfile=[[-.440,.146],[-.407,.150],[-.322,.171],[-.195,.217],[-.030,.278],
  [.141,.342],[.305,.414],[.395,.461],[.424,.474],[.444,.469]];
function lowHood(b,u,v){
  // Each horizontal strip is paired with a bevel on the top and ends.
  // There is real empty space above the panel under the three visible rails.
  const front=(i,z,depth=.034)=>[u+hoodProfile[i][0],v-depth,z];
  const back=(i,z,depth=.034)=>[u+hoodProfile[i][0],v+depth,z];
  const base=.022;
  for(let i=0;i+1<hoodProfile.length;i++){
    const k=i+1,a=hoodProfile[i][1],c=hoodProfile[k][1];
    b.face(shell,[front(i,base),front(k,base),front(k,c-.013),front(i,a-.013)]);
    b.face(shell,[back(k,base),back(i,base),back(i,a-.013),back(k,c-.013)]);
    b.face(bevel,[front(i,a-.013),front(k,c-.013),front(k,c,.022),front(i,a,.022)]);
    b.face(bevel,[back(i,a,.022),back(k,c,.022),back(k,c-.013),back(i,a-.013)]);
    b.face(shell,[front(i,a,.022),front(k,c,.022),back(k,c,.022),back(i,a,.022)]);
    b.face(foot,[back(i,base),back(k,base),front(k,base),front(i,base)]);
  }
  const end=hoodProfile.length-1;
  for(const i of [0,end]){
    const h=hoodProfile[i][1], p=[front(i,base),front(i,h-.013),front(i,h,.022),back(i,h,.022),back(i,h-.013),back(i,base)];
    b.face(bevel,i===0?p:p.reverse());
  }

  // The seam and tiny dark relief on the photographed south face are
  // cosmetic only. The hidden service side stays plain.
  const angle=.34, cs=Math.cos(angle), sn=Math.sin(angle);
  const oval=(t)=>{
    const a=.256*Math.cos(t), h=.081*Math.sin(t);
    return [u+.130+a*cs-h*sn,v-.0348,.161+a*sn+h*cs];
  };
  for(let j=0;j<30;j++){
    b.beam(edge,oval(j*2*Math.PI/30),oval((j+1)*2*Math.PI/30),.0015,6);
  }
  for(let j=0;j<7;j++){
    const x=.223+j*.010,z=.248+j*.0016;
    b.box(dark,u+x,v-.0345,z,.0034,.002,.017-.0006*Math.abs(j-3));
  }
}

export function drawLibraryEastPortalDetector(b,u,v){
  for(const x of [-.434,.434])b.cylinder(foot,u+x,v,0,.054,.049,.022,16);
  b.box(foot,u,v,.003,.862,.082,.021);
  lowHood(b,u,v);
  // Existing centre lines, gap and slopes of the three cross-bars.
  for(const z of [.52,.72,.92])b.beam(shell,[u-.44,v,z],[u+.44,v,z+.135],.022,8);
  topFrame(b,u,v);
}
