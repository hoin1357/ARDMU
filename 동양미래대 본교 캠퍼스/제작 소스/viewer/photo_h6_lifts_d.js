// Hall 6 / first-floor lift-lobby review. Visible finish only, on existing
// closed geometry. Physical dimensions are image-based estimates.
const colors = Object.freeze({
  rail: '#626563', fin: '#777a77', finShade: '#6f7370', accessory: '#a1a39b',
  plate: '#e2e1d8', box: '#777b74', ring: '#b3b6ae', dark: '#585e59',
  access: '#395579', printed: '#53645d', serviceEdge: '#8b8b82',
});
export const westLiftD = 'EV#2-1';

// V26 48.079. The metal ribs run across the east lift lobby, parallel to
// the light bars; only the wall's slats are timber. Existing ceiling/fixture
// heights and camera clearances are retained.
export function addH6EastCeilingFins(b, lo, hi, near, far) {
  const left = lo+2.27, right = hi-.043, bottom = 2.693;
  const lights = Array.from({length:7},(_,i)=>13.04+i*1.03);
  for(let v=near+.067,i=0;v<Math.min(far,19.868);v+=.067,i++) {
    if(lights.some(y=>Math.abs(y-v)<.047)) continue;
    b.box(i%4===0?colors.finShade:colors.fin,(left+right)/2,v,bottom,right-left,.030,.029);
  }
  for(const u of [left,right])
    b.box(colors.rail,u,(near+19.868)/2,bottom,.023,19.868-near,.029);
  // A small ivory disc and nearby dark ring exist between the bars. Neither
  // is a functioning sensor; don't introduce a general light or duct there.
  b.cylinder('#bbbdb4',78.48,16.36,2.684,.045,.045,.014,12);
  b.cylinder('#898d86',78.52,16.53,2.685,.074,.074,.014,16);
}

function westDisk(b,color,x,v,z,r,n=10) {
  b.face(color,Array.from({length:n},(_,i)=>{
    const angle=i*Math.PI*2/n;
    return [x,v+Math.cos(angle)*r,z-Math.sin(angle)*r];
  }));
}

// A localized V07 54.000 close-up of the farther stainless leaf pair. No
// original public safety image/sticker, floor button logic or cabin change.
export function useH6WestLiftDoorD(b,cab,surface) {
  if(cab.label!==westLiftD)return false;
  const x=cab.x, yc=cab.y+cab.h/2, pier=yc-.735;
  // Gray pier on the viewer's right (south). Replace the one earlier
  // simplified call plate here, rather than rendering a second call panel.
  surface(colors.box,.088,pier,.887,.073,.228,.020);
  surface(colors.access,.100,pier,1.066,.052,.030,.003);
  // A simple accessibility glyph and three inert call elements.
  westDisk(b,colors.plate,x-.1019,pier+.002,1.086,.0055,7);
  westDisk(b,colors.plate,x-.1019,pier-.003,1.077,.0083,10);
  westDisk(b,colors.access,x-.1020,pier-.003,1.077,.0060,10);
  for(const z of [.926,.974,1.022]){
    westDisk(b,colors.ring,x-.1000,pier,z,.0145,12);
    westDisk(b,colors.dark,x-.1001,pier,z,.0091,12);
  }
  surface(colors.plate,.098,pier,1.831,.086,.151,.010);
  b.sign?.('1',x-.105,pier,1.853,.049,.104,180,null,colors.printed);
  // Stainless doors carry a faded speckle band. Model a quiet band with
  // small flat marks, but leave the shut-leaf seam and thresholds exact.
  const sheetX=x-.0306;
  for(let row=0;row<20;row++)for(let j=0;j<34;j++){
    const noise=(row*19+j*11)%31;
    const z=.46+.054*row+(noise%6-2.5)*.0024, v=yc+(j-16.5)*.033+(noise%11-5)*.0019;
    if(Math.abs(v-yc)<.031||((row<3||row>15)&&noise>row%6+14))continue;
    const radius=.0026+((row*5+j*7)%9)*.00057;
    westDisk(b,row<4||row>14?'#58605c':(j%3?'#46504b':'#535b56'),sheetX,v,z,radius,6);
  }
  for (const [off,color] of [[-.091,'#b7ae75'],[.073,'#a9ada1']]) {
    surface('#bfc2b8',.0306,yc+off,1.776,.071,.091,.002);
    surface('#86574a',.0320,yc+off,1.844,.057,.010,.001);
    surface(color,.0320,yc+off,1.796,.043,.042,.001);
  }
  return true;
}

// #52 and the accessory next to the V07 cabin: same closed covers, with a
// small metal return around their existing frames. No physical opening.
export function addH6WestCoverD(b,x,v,width) {
  const z0=.229,z1=2.191, edge=.013;
  for(const w of [v-width/2,v+width/2])
    b.box(colors.serviceEdge,x-.016,w,z0,.012,edge,z1-z0);
  for(const h of [z0,z1-edge])
    b.box(colors.serviceEdge,x-.016,v,h,.012,width+edge,edge);
}
