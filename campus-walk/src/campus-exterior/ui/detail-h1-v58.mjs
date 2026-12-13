import {CircleGeometry,PlaneGeometry} from 'three';
import {bulletins,details,levelUpPoster} from './detail-kit-v58.mjs';
import {trimVolumes} from './h1-plaza-facing-v42.mjs';

const east=Math.PI/2,west=-east,north=Math.PI;
const navy=0x243f67,paper=0xf2f0eb,ink=0x34393e;

// V14 74–77 s shows three individual cases. Keep the readable titles,
// colour blocks and relative sizes, without guessing small print or QR codes.
function notices({box,sign,group}){
 for(const z of [-21.92,-23.85,-25.78]){
  box(0xa7a9a9,70.688,70.733,z-.95,z+.95,1.045,2.268);
  box(0xc0c6c4,70.733,70.741,z-.936,z+.936,1.061,2.194);
  sign(70.743,2.229,z-.681,east,.513,.073,'DONGYANG MIRAE UNIVERSITY',paper,navy);
 }
 bulletins(group,[
  ['guide',70.746,1.753,-21.38,east,.282],
  ['recruit',70.746,1.681,-21.803,east,.382],
  ['event',70.746,1.89,-22.439,east,.585],
  ['gifts',70.746,1.427,-22.439,east,.585],
  ['purple',70.746,1.667,-23.153,east,.349],
  ['valley',70.746,1.705,-23.666,east,.585],
  ['layers',70.746,1.655,-24.445,east,.58,.741],
  ['guide',70.746,1.806,-25.006,east,.163],
  ['light',70.746,1.743,-26.063,east,.392],
  ['dark',70.746,1.743,-26.478,east,.392]
 ]);
 box(0xe7bd37,70.741,70.746,-25.092,-24.92,1.346,1.602);
 for(let i=0;i<4;i++)box(ink,70.746,70.75,-25.066,-24.946,1.553-i*.033,1.562-i*.033);
 levelUpPoster(group,70.746,1.628,-25.481);
}

// I162145/151 and V14 58 s. The planting runs behind the pink cushion,
// between the mullions. Leave the chair and window-table footprints alone.
function windowGarden(floor,{box,part}){
 // This run of individual pots and topiary is separate from the bench.
 for(let id=59;id<=65;id++)floor.getObjectByName('geometry_'+id).removeFromParent();
 const coal=0x26272a,edge=0x424342;
 box(coal,54.901,62.358,-27.752,-27.306,.032,.65);
 box(edge,54.892,62.367,-27.757,-27.299,.649,.68);
 box(0x302b24,54.926,62.328,-27.713,-27.346,.68,.688);
 box(0x292928,54.927,61.396,-27.183,-27.158,.136,.447);
 for(let i=0;i<8;i++){
  const x=54.953+i*.806;
  box(0x1b1c1d,x,x+.796,-27.158,-27.147,.147,.389);
  box(0x393a3b,x,x+.796,-27.158,-27.142,.387,.409);
 }
 box(coal,53.694,62.397,-27.759,-27.198,2.546,3.486);
 for(const x of [54.78,62.4])box(coal,x-.067,x+.067,-27.753,-27.305,.146,2.562);
 box(coal,53.694,62.397,-27.745,-27.112,2.541,2.615);
 for(const x of [55.27,56.71,58.15,59.59,61.03]){
  const w=x===58.15?.151:.045;
  box(coal,x-w,x+w,-27.763,-27.652,.688,2.55);
  for(const d of [-.088,0,.088])
   part(new CircleGeometry(.031,10),0xfff6d7,x+d,2.538,-27.33).rotation.x=east;
 }
 box(coal,57.993,58.307,-27.655,-27.266,.68,2.542);
 box(paper,58.037,58.263,-27.266,-27.262,1.496,1.672);
 box(0x943f48,58.064,58.236,-27.262,-27.258,1.605,1.626);
 // A folded blade shares a centre vein. Vary the curve and tone in two
 // layers without adding textures or draw calls to the existing batch.
 const palette=[0x476537,0x668848,0x547c46,0x355531,0x91a85a,0x416540];
 function crown(x,y,z,h,count,seed){
  for(let i=0;i<count;i++){
   const a=seed+i*2.4,c=Math.cos(a),s=Math.sin(a);
   const length=h*(.75+.24*Math.cos(i*3.1+seed*.4));
   const blade=new PlaneGeometry(1,1,2,3);
   const p=blade.attributes.position;
   part(blade,palette[(i+seed)%palette.length],x,y,z);
   const rgb=blade.attributes.color;
   for(let k=0;k<p.count;k++){
    const row=Math.floor(k/3),u=k%3-1,t=1-row/3;
    const w=[.003,.073,.055,.003][row]*(.5+h*.6);
    const bend=Math.sin(t*Math.PI*.81),vein=u===0;
    p.setXYZ(k,u*w+c*h*t*.68,length*(t+.28*bend)-u*c*w,
     s*.137*t+(.042+(vein?.024:0))*bend);
    const shade=(.38+.63*t)*(vein?1.18:.88);
    rgb.setXYZ(k,rgb.getX(k)*shade,rgb.getY(k)*shade,rgb.getZ(k)*shade);
   }
   blade.rotateY(.57*Math.sin(a*2.7));
   // Curve the ends inward so the tips stay behind the seat and inside the glass.
   for(let k=0;k<p.count;k++)p.setZ(k,.177*Math.tanh(p.getZ(k)/.177));
   blade.computeVertexNormals();
  }
 }
 for(let i=0;i<24;i++){
  const x=55.047+i*.309;
  if(Math.abs(x-58.15)<.18)continue;
  const h=.37+.083*Math.sin(18*i);
  crown(x,.681,-27.505,h,9,i);
  if(i%3===1){
   box(0x4b5932,x-.013,x+.013,-27.563,-27.536,.688,.948);
   crown(x,.941,-27.547,.746+.16*Math.cos(i*3),9,i+33);
  }
 }
}

// I181337 shows a cool, split-format display. Reuse the campus graphics
// for a representative still, with the existing 1965 relief kept above.
function galleryScreen(floor,{box,group}){
 for(const id of [139,140,141,152])floor.getObjectByName('geometry_'+id).removeFromParent();
 box(0x919797,63.684,63.767,-15.084,-12.996,.146,3.539);
 box(0x1b222d,63.637,63.677,-14.922,-13.16,1.029,1.778);
 bulletins(group,[
  ['flags',63.631,1.404,-14.492,west,.816,.688],
  ['gifts',63.631,1.404,-13.635,west,.893,.688]
 ]);
}

// I181328, I162117–140 and V14 49–53 s. The opening belongs to
// the gallery wall. Its ceiling, counter and return all meet the same pier.
function blueCube(floor,{box,part,sign}){
 const blue=0x85929f,steel=0x737f8c;
 const g=id=>floor.getObjectByName('geometry_'+id);
 box(blue,53.32,63.766,-16.69,-12.06,3.277,3.55);
 box(steel,58.644,59.142,-16.255,-15.462,.031,3.282);
 box(steel,55.79,58.65,-16.254,-15.65,.031,.446);
 box(0x46515d,55.78,58.65,-16.258,-16.254,.043,.064);
 box(0xf4e9d4,55.775,58.651,-16.265,-15.649,.45,.482);
 box(blue,53.32,53.875,-16.242,-14.903,.03,3.279);
 box(blue,53.32,53.875,-13.73,-12.195,.03,3.279);
 box(blue,53.32,53.884,-14.914,-13.683,1.819,3.279);
 box(blue,53.32,53.884,-14.914,-13.683,.03,.49);
 box(blue,53.32,53.44,-14.915,-13.683,.485,1.823);
 box(steel,53.294,53.882,-16.27,-16.235,.029,3.28);
 box(0x9db3d4,53.368,53.827,-16.364,-16.26,1.457,1.892);
 sign(53.598,1.678,-16.366,north,.451,.427,'↑ 입시지원팀\n↑ 입시상담실\n← 웰컴갤러리',navy,0xe6efff);
 box(blue,60.285,63.706,-12.819,-12.26,1.818,3.279);
 box(blue,60.285,63.706,-12.819,-12.26,.03,.488);
 for(const [x,X] of [[60.288,60.412],[61.668,61.842],[63.108,63.694]])
  box(blue,x,X,-12.819,-12.26,.484,1.823);
 box(blue,59.173,60.29,-12.274,-12.10,.031,3.278);
 box(blue,53.874,54.21,-12.278,-12.14,.031,3.278);
 // A narrow clearance along the relief keeps its original print visible.
 for(let id=163;id<=168;id++)g(id).position.z-=.014;
 box(0xbabec2,55.795,59.19,-12.044,-11.996,.145,3.278);
 box(steel,55.781,55.802,-12.035,-11.354,.03,3.277);
 box(0x75858f,54.337,54.354,-12.12,-10.56,.034,3.275);
 sign(54.357,1.372,-11.477,east,.72,.229,'← 입시지원팀\n← 원서접수처',ink);
 for(const x of [54.468,55.99,57.55,59.17,60.434,61.888,63.234]){
  for(const z of [-13.175,-15.082]){
   part(new CircleGeometry(.055,10),ink,x,3.274,z).rotation.x=east;
   part(new CircleGeometry(.042,10),0xffefd2,x,3.271,z).rotation.x=east;
  }
 }
 // Set a flush luminous front and polished metal lid in the cut-out.
 for(const id of [214,215,216])g(id).removeFromParent();
 box(0x7b89bf,54.985,55.791,-16.267,-15.454,.035,1.014);
 box(0xa39686,54.981,55.797,-16.275,-15.448,1.014,1.037);
 box(0x596478,54.988,55.789,-16.271,-16.266,.032,.049);
 const marks=[[.232,.517,.035,.105],[.236,.303,.018,.173],[.406,.568,.032,.109],[.385,.399,.049,.109],[.547,.747,.064,.097],[.622,.657,.023,.089],[.603,.47,.022,.067]];
 const face=new PlaneGeometry(.806,.966,18,22);
 part(face,0x7b89bf,55.388,.531,-16.27).rotation.y=north;
 const {position:p,color:c}=face.attributes;
 for(let i=0;i<p.count;i++){
  let h=0;
  for(const [x,y] of marks)h+=Math.exp(-192*((p.getX(i)+.403-x)**2+(p.getY(i)+.531-y)**2));
  c.setXYZ(i,.188-.113*h,.25-.037*h,.48+.88*h);
 }
 for(const [u,y,w,h] of marks)box(0x389cff,55.791-u-w/2,55.791-u+w/2,-16.275,-16.27,y-h/2,y+h/2);
 for(const z of [-15.65,-15.77,-15.92])box(0xece3cd,55.144,55.556,z,z+.008,1.037,1.039);
 // Dark image panels along the base of the chronological display.
 for(const id of [169,170])g(id).removeFromParent();
 for(let i=0;i<9;i++){
  const x=58.874-.35*i;
  box(0x3c383f,x-.144,x+.144,-12.057,-12.056,.565,.768);
  for(let j=0;j<3;j++){
   const y=.59+.051*j;
   box(j===1?0xb0acad:0x757480,x-.134,x+.134,-12.059,-12.057,y,y+.024);
  }
  const u=x+(i%2?.086:-.086);
  box(0xddd9cf,u-.058,u+.058,-12.061,-12.059,.564,.77);
  box(ink,u-.047,u+.047,-12.062,-12.061,.626,.763);
 }
}

// One indexed strip per course. Keep the open upper bond and the
// tightly stacked lower rows on both walls without rendering hidden faces.
function loungeBrick({part},x,z,angle,width,rows){
 for(let row=0;row<rows;row++){
  const pitch=row<9?.186:.268,cols=Math.ceil(width/pitch)+1;
  const strip=new PlaneGeometry(1,.081,cols*2-1,1);
  part(strip,0xddcfbb,x,.085+row*.088,z).rotation.y=angle;
  const {position:p,color:c}=strip.attributes,indices=[];
  for(let i=0;i<cols;i++){
   const u=(i-(row%2)*.5)*pitch,lo=Math.max(0,u),hi=Math.min(width,u+.18);
   if(hi<=lo)continue;
   const a=2*i,b=a+2*cols;
   indices.push(a,b,a+1,b,b+1,a+1);
   const tint=.83+.145*Math.sin(i*23+row*7);
   for(const j of [a,b]){
    p.setX(j,lo);p.setX(j+1,hi);
    const shade=tint*(j===a?.93:1.07);
    for(const k of [j,j+1])c.setXYZ(k,.762*shade,.695*shade,.575*shade);
   }
  }
  strip.setIndex(indices);
 }
}

// I162151. Retain the two charcoal frames, with the terrace and avenue
// represented by bands of foliage and a converging blue path.
function loungePrints({part}){
 for(const [i,z] of [-25.7,-23.99].entries()){
  const panel=new PlaneGeometry(1.498,1.08,28,18);
  part(panel,0x87c3c6,64.991,1.96,z).rotation.y=west;
  const {uv,color}=panel.attributes;
  for(let k=0;k<uv.count;k++){
   const x=uv.getX(k),y=uv.getY(k),t=.84+.146*Math.sin(391*x+621*y);
   const road=y<.53&&Math.abs(x-.45)<.86*(.56-y);
   const rgb=road?(i?[.12,.5,.84]:[.51,.75,.39]):
    y>.81?[.65,.85,.94]:y>.58?[.53*t,.81,.23]:
    y>.48?[.86,.39,.38]:i?[.28,.52,.74]:[.24,.44,.27];
   color.setXYZ(k,rgb[0]*t,rgb[1]*t,rgb[2]*t);
  }
 }
}

// V14 55–58 s and I162145/151. The brick return, recessed machine
// and bar are on the left as you enter. Continue the glass to the black pier.
function lounge(floor,{box,part,sign}){
 const steel=0xa8a9a5,coal=0x222429,black=0x191b20;
 const g=id=>floor.getObjectByName('geometry_'+id);
 const pane=g(23),glass=pane.geometry,position=glass.attributes.position;
 for(let i=0;i<position.count;i++)if(position.getX(i)+pane.position.x<60)position.setX(i,position.getX(i)-1.11);
 glass.computeBoundingBox();glass.computeBoundingSphere();
 box(coal,57.732,58.139,-20.206,-19.739,.03,3.546);
 box(coal,58.1,59.08,-20.015,-19.94,.03,.106);
 box(coal,58.1,59.08,-20.015,-19.94,2.889,3.548);
 box(coal,53.632,56.019,-20.055,-19.653,.03,3.531);
 box(0x333436,53.692,55.937,-19.651,-19.639,.176,2.856);
 for(let i=0;i<10;i++){
  const x=53.7+i*.224;
  box(0x252729,x,x+.217,-19.639,-19.631,.175,2.854);
 }
 box(coal,53.69,54.137,-20.516,-20.012,.03,3.386);
 box(coal,53.68,53.722,-21.669,-20.478,.03,3.492);
 box(0x373738,53.722,53.752,-21.52,-20.596,.042,2.21);
 box(steel,53.752,53.817,-20.712,-20.681,.819,1.104);
 loungeBrick({part},56.017,-20.06,north,2.324,33);
 loungeBrick({part},65.14,-27.788,west,7.814,38);
 loungePrints({part});
 for(const [i,c] of [0xcf475f,0x97cace,0xe9dc46,0x63bfcb].entries()){
  const x=55.793-i*.426;
  box(ink,x-.197,x+.197,-20.165,-20.092,1.319,1.852);
  box(c,x-.19,x+.19,-20.173,-20.165,1.326,1.845);
  for(let a=0;a<3;a++){
   const disc=part(new CircleGeometry(.114-.018*a,14),[0xdf738a,0x4c555e,0xb3d1bf,0xeda74e][(a+i)%4],x+.026*(a-1),1.593-.049*(a-1),-20.175-a*.002);
   disc.rotation.y=north;
  }
  box(paper,x-.128,x+.104,-20.183,-20.181,1.539,1.554).rotation.z=i*.65-.95;
 }
 box(coal,54.126,54.63,-20.466,-20.16,.031,.089);
 box(0xd58874,54.152,54.61,-20.319,-20.298,.089,1.799);
 sign(54.38,1.496,-20.324,north,.456,.583,'아이스크림\n메뉴 안내',ink,0xf0e6d8);
 for(let i=0;i<6;i++){
  const x=54.272+.212*(i%2),y=.36+.284*Math.floor(i/2);
  box(paper,x-.063,x+.063,-20.326,-20.318,y-.077,y+.077);
  box([0x995937,0xe6af58,0x944a4d][i%3],x-.05,x+.05,-20.33,-20.327,y-.042,y+.057);
 }
 // Keep the same chairs and table, now parallel with the service counter.
 // Legs share the frame batch with the surrounding window and door frames.
 for(const id of [14,52,57]){
  const geom=g(id).geometry,{position:p,normal:n}=geom.attributes;
  const {x,z}=g(id).position;
  for(let i=0;i<p.count;i++){
   const u=x+p.getX(i),v=z+p.getZ(i);
   if(id===14&&(u<54.8||v> -20.3||p.getY(i)>.79))continue;
   if(u<54.71){
    if(v> -21.56)p.setZ(i,p.getZ(i)-1.03);
    else if(v> -22.3)p.setZ(i,p.getZ(i)-1);
   }else if(u<=57.24&&v> -22.5){
    p.setXYZ(i,55.926+v+21.55-x,p.getY(i),-23.8-u+56.13-z);
    n.setXYZ(i,n.getZ(i),n.getY(i),-n.getX(i));
   }
  }
  geom.computeBoundingBox();geom.computeBoundingSphere();
 }
 for(const id of [53,54,55,56,66,67,68,69,70,71,227,241,242,243,244,245,246])g(id).removeFromParent();
 // Expose the open courses between the pale stretchers on the end wall.
 box(0x353439,65.17,65.26,-27.798,-19.91,.03,3.465);
 box(coal,53.692,54.883,-27.638,-26.243,.034,2.863);
 box(coal,53.692,54.883,-26.244,-26.17,.927,2.863);
 box(coal,53.687,53.706,-26.53,-21.576,.141,2.863);
 box(0x393a3c,53.706,53.716,-26.21,-22.671,.935,1.995);
 for(const y of [1.34,1.67])box(steel,53.977,53.988,-26.217,-22.681,y,y+.035);
 box(black,54.568,54.635,-26.24,-22.647,.036,.931);
 box(0x43454a,54.579,54.652,-26.258,-22.633,.929,.943);
 box(steel,53.757,54.442,-23.646,-22.841,.935,.951);
 box(black,53.831,54.411,-23.612,-22.875,.951,.953);
 box(steel,53.773,53.805,-23.255,-23.223,.951,1.206);
 box(steel,53.773,54.023,-23.255,-23.223,1.2,1.231);
 box(steel,53.994,54.023,-23.255,-23.223,1.134,1.2);
 box(0xd3a64d,54.356,54.421,-23.913,-23.843,.945,1.111);
 box(paper,54.379,54.398,-23.89,-23.873,1.11,1.162);
 box(paper,54.377,54.427,-23.892,-23.87,1.161,1.174);
 for(const z of [-24.32,-25.05,-25.78]){
  box(0x16191a,53.716,53.732,z-.083,z+.083,1.055,1.134);
  for(const d of [-.04,.04])part(new CircleGeometry(.026,8),0x5d6163,53.733,1.095,z+d).rotation.y=east;
 }
 box(black,53.687,54.449,-22.473,-21.679,.032,.142);
 box(0x14151a,54.505,54.517,-22.486,-21.676,.159,1.865);
 box(0x30353d,54.517,54.538,-22.421,-21.732,.718,1.814);
 box(0x0e0f12,54.538,54.554,-22.177,-21.763,.841,1.662);
 sign(54.557,1.721,-22.005,east,.447,.067,'아이스크림',paper);
 box(0xb0d8f9,54.553,54.557,-22.157,-21.781,.89,1.62);
 sign(54.558,1.471,-21.969,east,.319,.17,'메뉴 선택',ink,paper);
 for(let i=0;i<5;i++){
  const h=1.333-i*.072;
  box(i%2?0x9dc2d0:0x7d99b1,54.558,54.563,-22.12,-21.823,h,h+.018);
 }
 box(0xefbe63,54.541,54.559,-22.399,-22.21,1.335,1.497);
 box(0x131720,54.541,54.592,-22.381,-22.213,1.107,1.302);
 box(0x527aee,54.592,54.6,-22.358,-22.24,1.216,1.268);
 box(0x07090a,54.539,54.55,-22.179,-21.915,.626,.856);
 box(steel,54.55,54.6,-22.182,-21.912,.621,.644);
 box(black,54.518,54.524,-22.415,-21.742,.24,.613);
 for(let i=0;i<3;i++)box(ink,54.524,54.53,-22.35,-21.807,.177+.019*i,.185+.019*i);
}

// V27 16 s and V01 25 s. Both steel doors rest open towards the corridor.
function stairDoor({box},x,y,z,width,angle){
 const cs=Math.cos(angle),sn=Math.sin(angle),steel=0xa7aaa7;
 function panel(c,u,U,v,V,b,B){
  const a=(u+U)/2,d=(v+V)/2;
  const X=x-a*cs+d*sn,Z=z+a*sn+d*cs;
  box(c,X-(U-u)/2,X+(U-u)/2,Z-(V-v)/2,Z+(V-v)/2,y+b,y+B).rotation.y=angle;
 }
 panel(0x606068,0,width,-.023,.023,.008,2.16);
 panel(steel,.044,width-.06,-.105,-.065,.91,.978);
 panel(0x8a8e90,.235,width-.06,-.11,-.095,.9,.988);
 for(const t of [.06,width-.11])panel(steel,t,t+.024,-.083,-.017,.924,.959);
 panel(steel,.093,.331,-.086,-.022,2.004,2.074);
 panel(steel,-.104,.214,-.066,-.047,2.074,2.099);
}

// V25 9–14 s and V27 12–22 s. Through the open grey fire door, the
// ascending flight is on the right. The left-hand run drops out of sight.
function stairLobby(floor,{box,sign}){
 const steel=0xa7aaa7,door=0x606068,rail=0x363d42;
 for(const id of [7,8])floor.getObjectByName('geometry_'+id).removeFromParent();
 // Keep the surveyed jamb, the right-hand stair, its nosings and headroom.
 for(const id of [14,26,27]){
  const o=floor.getObjectByName('geometry_'+id);
  const {geometry}=trimVolumes(o,[[80.1,81.75,-.21,3.9,-36.71,-30.002]]);
  if(geometry)o.geometry=geometry;
 }
 box(0xa7adae,80.04,81.75,-30.29,-30.04,.009,.03);
 box(0x444950,80.014,81.75,-36.71,-30.26,-.965,-.911);
 box(0x545964,80.005,81.747,-33.55,-33.49,-.935,3.54);
 box(0x444950,80.213,80.237,-33.51,-30.283,-.929,.029);
 box(0x444950,81.726,81.76,-33.516,-30.29,-.929,.029);
 for(let i=1;i<=5;i++){
  const z=-30.29-(i-1)*.315,y=.03-i*.165;
  box(0x818586,80.018,81.737,z-.315,z,y-.173,y);
  box(rail,80.06,81.69,z-.313,z-.276,y,y+.003);
 }
 box(0x2a3137,80.674,81.086,-33.493,-33.41,.747,.917);
 for(const x of [80.693,80.891])box(0xe0f4f8,x,x+.174,-33.409,-33.402,.766,.897);
 for(let i=0;i<=6;i++){
  const z=-30.29-i*.858,y=.03+i*.448;
  box(rail,81.741,81.773,z-.018,z+.018,y-.05,y+1.001);
 }
 for(const h of [.31,.63,.985]){
  box(rail,81.742,81.774,-35.79,-29.93,1.374+h,1.401+h).rotation.x=.481;
  box(rail,81.651,81.679,-32.302,-30.168,h-.486,h-.457).rotation.x=-.481;
 }
 for(let i=0;i<3;i++){
  const z=-30.29-i*.937,y=-.495*i;
  box(rail,81.653,81.678,z-.016,z+.016,y-.105,y+1.017);
 }
 stairDoor({box},82.28,.03,-29.47,1.09,2.39);
 // The closed utility doors flanking this junction don't open onto a
 // registered room. Add their faces without cutting holes into the lift.
 for(const [x,z] of [[78.174,-29.49],[67.14,-30.39]]){
  box(0x44464c,x-.52,x+.52,z,z+.047,.032,2.254);
  box(door,x-.465,x+.465,z+.047,z+.061,.04,2.186);
  box(steel,x+.324,x+.412,z+.061,z+.076,.843,1.137);
  box(steel,x+.218,x+.382,z+.076,z+.128,.965,.992);
  box(navy,x+.605,x+.849,z+.002,z+.018,1.616,1.67);
  box(0xcccac1,x+.605,x+.849,z+.002,z+.018,1.543,1.616);
 }
 box(door,65.669,65.701,-29.355,-28.343,.055,2.166);
 box(steel,65.703,65.738,-29.254,-29.113,.954,.996);
 box(steel,72.216,72.239,-28.432,-28.394,3.066,3.547);
 box(steel,72.198,72.253,-28.544,-28.282,2.814,3.066);
 sign(72.256,2.94,-28.413,east,.245,.247,'←',0x17755e,paper);
}

// I181300 and I162159. The seasonal display stands between the LED and
// the foot of the atrium stairs. Batch the irregular boughs with the lobby.
function atrium({box,part,sign}){
 const x=39.75,z=-17.59,gold=0xe8be68,iron=0x24292b;
 const cone=(radius,height,segments,color,X,y,Z)=>{
  const g=new CircleGeometry(radius,segments),p=g.attributes.position;
  p.setZ(0,height);
  g.computeVertexNormals();
  return part(g,color,X,y,Z);
 };
 box(0x584537,x-.048,x+.048,z-.048,z+.048,.032,1.975);
 for(let i=0;i<15;i++){
  const r=.633-i*.039,y=.372+i*.114;
  const bough=cone(r,Math.min(.57,r*1.9),48,[0x233c2a,0x385035,0x425437][i%3],x,y,z);
  const g=bough.geometry,p=g.attributes.position;
  for(let k=1;k<p.count;k++){
   const j=k%48,f=(k%2?.98:.74)+.063*Math.sin(17*j+i);
   p.setXYZ(k,p.getX(k)*f,p.getY(k)*f,.05*Math.cos(j*4+i));
  }
  g.computeVertexNormals();
  bough.rotation.set(-east,0,i*.37);
  for(let k=0;k<8;k++){
   const a=i*.76+k*Math.PI/4,R=r*.9;
   const light=k%2===0,size=light?.013:.035;
   const bauble=cone(size,size*.86,light?5:8,light?0xffedb8:(i+k)%3?gold:paper,
    x+R*Math.cos(a),y+.019,z+R*Math.sin(a));
   bauble.rotation.y=east-a;
  }
 }
 for(const side of [-1,1]){
  const u=z+side*.104;
  box(gold,x+.081,x+.118,u-.1,u+.1,1.987,2.08).rotation.x=side*.22;
  box(0xd4a349,x+.104,x+.126,u-.032,u+.032,1.865,2.038).rotation.x=-side*.43;
 }
 sign(x+.13,2.16,z,east,.366,.135,'DMU',gold);
 for(const [i,[u,v,w,h]] of [[.17,.19,.32,.205],[.263,-.149,.26,.15],[-.201,.095,.298,.231],[-.112,-.214,.244,.26]].entries()){
  const a=x+u,b=z+v;
  box(i%2?0xeee6d1:0x66574a,a-w/2,a+w/2,b-w/2,b+w/2,.033,.033+h);
  box(gold,a-.021,a+.021,b-w/2-.003,b+w/2+.003,.033,.038+h);
  box(gold,a-w/2-.003,a+w/2+.003,b-.019,b+.019,.033,.036+h);
 }
 part(new CircleGeometry(.136,18),iron,40.7,.04,-18.069).rotation.x=-east;
 box(0xbcb9ad,40.689,40.711,-18.08,-18.058,.04,1.161);
 box(paper,40.58,40.82,-18.078,-18.06,.84,1.196);
 for(let i=0;i<4;i++)box(0x52725b,40.621+i*.014,40.779-i*.014,-18.06,-18.056,.882+i*.037,.914+i*.037);
 for(const y of [1.077,1.104,1.147])box(ink,40.617,40.783,-18.06,-18.056,y,y+.009);
 box(0xc39547,41.041,44.536,-18.565,-18.475,.031,.037);
 for(let i=0;i<4;i++){
  const a=-18.486-i*1.487,h=.987+i*.776;
  box(iron,41.026,41.052,a-.014,a+.014,h-1,h+.021);
 }
 box(iron,41.023,41.055,-23.257,-18.179,2.137,2.178).rotation.x=.481;
}

function gallery(model){
 const floor=model.getObjectByName('DMU_FLOOR_1h-1f');
 const kit=details(model,'1h-1f');
 const {box,sign,tileGrid,finish}=kit;
 windowGarden(floor,kit);
 galleryScreen(floor,kit);
 atrium(kit);
 // The staircase is visible straight through the pair from outside.
 box(0x233645,41.79,43.79,-8.11,-8.064,2.392,2.855);
 sign(42.79,2.645,-8.059,0,1.52,.226,'1호관   정문',paper);
 // V14. The front of 103 continues along the right of the desk.
 // The existing lounge tables start further east, beyond this window.
 box(0x292a2b,48.51,53.6,-19.71,-19.65,2.76,3.55);
 for(let i=0;i<4;i++){
  const x=48.52+i*1.67;
  box(ink,x,x+.047,-19.71,-19.646,.03,2.78);
 }
 box(ink,49.01,52.97,-22.46,-22.04,.03,.684);
 box(0x302b26,49.06,52.93,-22.41,-22.09,.68,.704);
 for(let i=0;i<28;i++){
  const x=49.13+i*.135;
  box(i%2?0x576f38:0x729049,x-.07,x+.08,-22.24,-22.19,.7,1.03+.16*Math.sin(i)).rotation.z=.55*Math.cos(i);
 }
 for(const x of [49.75,51.52]){
  box(0xc49979,x-.72,x+.72,-21.32,-20.64,.74,.79);
  for(const u of [x-.55,x+.55])box(ink,u-.026,u+.026,-21.28,-20.67,.03,.743);
  for(const u of [x-.36,x+.36]){
   box(0x464748,u-.203,u+.203,-20.712,-20.29,.434,.473);
   box(0x424445,u-.216,u+.216,-20.32,-20.26,.461,.883).rotation.x=.12;
   for(const d of [-.171,.171])for(const z of [-20.67,-20.33])
    box(ink,u+d-.014,u+d+.014,z-.016,z+.016,.03,.439);
  }
 }
 // The framed display and slanted directory sit on the left, clear of the door.
 box(0xb9ac9c,36.76,36.976,-8.13,-3.18,.054,3.49);
 box(0x425161,36.975,37.052,-6.64,-5.12,.817,2.22);
 sign(37.058,2.091,-5.88,east,1.32,.137,'동양미래대학교',paper,navy);
 bulletins(kit.group,[['guide',37.056,1.46,-5.545,east,.546,.922],['event',37.056,1.688,-6.187,east,.613,.402],['bands',37.056,1.224,-6.187,east,.613,.428]]);
 box(ink,37.261,37.937,-7.544,-7.089,.064,.107);
 box(0xa6a3a1,37.521,37.677,-7.36,-7.281,.108,1.024);
 box(navy,37.156,38.042,-7.619,-7.022,.986,1.047).rotation.x=.41;
 for(let i=0;i<7;i++){
  const t=i*.069-.218,y=1.049-Math.sin(.41)*t,z=-7.307+Math.cos(.41)*t;
  box(i?0xb8c7cd:paper,37.239,37.964,z-.012,z+.012,y-.002,y+.002).rotation.x=.41;
 }
 // I162117: the two wall seats beside the campus map have dark side
 // returns, inset power outlets and small ivory marks below the lights.
 for(const x of [61.04,62.47]){
  for(const d of [-.658,.658])box(0x403834,x+d-.009,x+d+.009,-12.757,-12.391,.55,1.8);
  box(0x1b1917,x+.631,x+.649,-12.633,-12.558,.684,.84);
  for(const y of [.723,.8])kit.part(new CircleGeometry(.022,10),0x655e54,x+.629,y,-12.596).rotation.y=west;
  sign(x+.084,1.526,-12.397,north,.297,.108,'DMU',0xffedce);
  sign(x-.158,1.526,-12.397,north,.178,.059,'THE BEGINNING OF\nTHE FUTURE',0xffedce);
 }
 blueCube(floor,kit);
 lounge(floor,kit);
 stairLobby(floor,kit);
 // Tile counts from V14, I162151 and I162159, measured against door spans.
 tileGrid(38.59,48.19,-18.47,-8.14,.032,.8,.8,0xc3bcb4,.005);
 tileGrid(44.79,48.19,-19.03,-18.47,.032,.8,.56,0xc3bcb4,.005);
 tileGrid(48.19,73.63,-19.7,-16.7,.032,.6,.6,0xc0bcb4);
 tileGrid(53.23,63.83,-16.7,-12.04,.032,.6,.6,0xb8b7b1);
 tileGrid(54.28,55.73,-12.04,-10.39,.032,.6,.6,0xb8b7b1);
 tileGrid(53.63,65.33,-27.8,-19.7,.032,.6,.6,0xababaa);
 tileGrid(70.63,76.77,-37.1,-19.7,.032,.6,.6,0xbfbeb5);
 tileGrid(65.63,70.63,-30.45,-27.3,.032,.6,.6,0xbfbeb5);
 tileGrid(76.77,83.63,-29.55,-27.45,.032,.6,.6,0xbfbeb5);
 // I162159. Keep the displayed award but omit the personal names below it.
 for(const z of [-17.745,-16.74,-15.735]){
  for(const y of [.89,1.456])box(0xa0dafa,38.65,38.661,z-.497,z+.497,y,y+.554);
 }
 sign(38.665,1.793,-16.74,east,1.85,.18,'Congratulations!',0x34518a);
 sign(38.665,1.572,-16.74,east,2.82,.206,'2026 전국 대학생 UAM 올림피아드',navy);
 sign(38.665,1.32,-16.74,east,2.65,.313,'우수상 수상',0x20498d);
 sign(38.665,1.066,-16.74,east,1.79,.145,'동양미래대학교',paper,navy);
 sign(38.612,1.51,-14.79,east,.39,.175,'〈 디자인홍보실\n〈 도서관',paper);

 // I181328 and V14 50 s. The application banner is vertical and stands
 // beside the counter. Replace the placard and two blank notice cases.
 for(const id of [9,45,46]){
  const o=floor.getObjectByName('geometry_'+id);
  const {geometry}=trimVolumes(o,[[56.08,56.78,1.01,1.65,-15.74,-15.56],[70.7,70.96,1.06,2.28,-26.76,-20.94]]);
  if(geometry)o.geometry=geometry;
 }
 box(ink,54.94,55.23,-15.28,-14.61,.03,.056);
 box(ink,55.022,55.046,-15,-14.974,.056,1.89);
 box(paper,55.003,55.022,-15.266,-14.67,.116,1.88);
 for(const h of [.097,1.88])box(navy,54.994,55.031,-15.28,-14.656,h,h+.019);
 sign(54.999,1.715,-14.968,west,.596,.33,'입시지원팀',paper,navy);
 sign(54.999,1.005,-14.968,west,.46,1.068,'원\n서\n접\n수\n처',navy);
 sign(54.999,.363,-14.968,west,.544,.081,'대학본부(1호관) 1층 102호',0xa4424a);
 sign(54.999,.229,-14.968,west,.55,.091,'동양미래대학교',navy);
 for(const side of [-1,1]){
  const z=-14.969+side*.139;
  box(0xadaea5,55.046,55.059,z-.008,z+.008,1.254,1.91).rotation.x=side*.415;
 }
 // Office numbers are from the registered rooms, not the small video lettering.
 sign(55.726,1.73,-11.657,west,.329,.068,'102',paper,navy);
 sign(55.726,1.634,-11.657,west,.329,.124,'입시지원팀',ink,paper);
 sign(56.838,3.078,-19.664,0,1.643,.193,'103    웰컴라운지',paper);
 // Food restrictions appear on the lounge pier and the table cards.
 box(paper,58.139,58.152,-20.13,-19.86,1.33,1.695);
 sign(58.153,1.645,-19.995,east,.249,.053,'음식물 섭취 제한',0x863d3a);
 box(0x70a595,58.152,58.155,-19.983,-19.877,1.437,1.591);
 box(0xd49a83,58.152,58.155,-20.102,-19.996,1.437,1.591);
 sign(58.156,1.519,-20.05,east,.094,.108,'⊘',0x9f3035);

 // I162151: small folded notices on the long tables in the Welcome Lounge.
 for(const [x,z,y] of [[59.13,-23.85,.775],[63.42,-24.45,.8]]){
  box(ink,x-.068,x+.068,z-.094,z+.094,y,y+.015);
  box(paper,x-.013,x+.013,z-.084,z+.084,y+.015,y+.247);
  sign(x-.016,y+.223,z,west,.154,.035,'음식물 섭취 제한',0x8e3c36);
  box(navy,x-.014,x+.014,z-.075,z+.075,y+.183,y+.205);
  for(const a of [0,.02,.04])box(0x999b96,x-.015,x+.015,z-.066,z+.066,y+.139-a,y+.146-a);
 }
 notices(kit);
 sign(76.735,1.411,-21.78,west,.18,.038,'남자화장실',ink,paper);
 sign(76.735,1.411,-25.17,west,.18,.038,'여자화장실',ink,paper);
 // I155826: one plate at the right of the elevator call button.
 sign(76.927,1.901,-33.111,west,.562,.098,'대학본부               1F',paper,navy);
 const directory=['','법인사무국','총장실          부총장실\n학생처장실        부속실\n종합회의실      사무처장실','교무입학처     교무입학처장실\n감사장 / 대외평가실','기획혁신처        산학협력단\n기획혁신처장실   산업기술연구소장실','사무처           소강당','출구(잔디광장)      학생성공지원팀\n학생활동지원팀       교육지원팀\n학생서비스센터     학생서비스센터장실\n현장실습지원센터     취업지원센터\n국제교류센터         강의실','전산실습실      교수연구실\n예비군연대          교양과','강의실','웰컴라운지        웰컴갤러리\n강의실          입시지원팀\n입학상담센터      출구(고척돔 방면)'];
 let top=1.849;
 for(const [i,line] of directory.entries()){
  const h=.061*line.split('\n').length,y=top-h/2;
  sign(76.926,y,-33.437,west,.077,h-.003,(10-i)+'F',paper,0x626877);
  sign(76.925,y,-33.113,west,.565,h-.003,line,ink,0xebeae4);
  top-=h;
 }
 finish();
}

// V28 28–31 s. The runner stops short of the two rows of swinging doors.
function plazaDoors({box,part,sign}){
 box(0x302e2c,49.17,59.89,-26.06,-25.01,13.515,13.522);
 for(let i=0;i<13;i++){
  const z=-26.02+.08*i;
  part(new PlaneGeometry(10.63,.022),0x3c3936,54.53,13.523,z).rotation.x=-east;
 }
 for(const x of [51.16,54.73,57.9]){
  box(0x555755,x-.129,x+.129,-27.741,-27.69,16.003,16.266);
  sign(x,16.133,-27.683,0,.237,.239,'⇧',paper,0x18775d);
  for(const z of [-27.21,-29.94]){
   box(0xe5ac38,x-.759,x+.759,z-.146,z+.146,13.515,13.52);
   for(let i=-2;i<=2;i++){
    const u=x+i*.303;
    for(let k=-1;k<=1;k++){
     const a=u+k*.081;
     box(0xf3c65b,a-.02,a+.02,z-.111,z+.111,13.52,13.525);
    }
   }
  }
 }
}

// V28 41–50 s. The library door itself belongs to the connector.
function link({box,part,sign,tileGrid}){
 tileGrid(36.83,43.63,-19.7,-16.7,13.517,.6,.6,0xbdb6ae);
 // Paired one-way arrows at both flights, including the half landing.
 for(const x of [37.855,42.605]){
  box(0xe3aa35,x-.941,x+.941,-21.307,-21.231,13.515,13.52);
  for(const d of [-1,1]){
   const u=x+d*.454;
   for(const [y,z] of [[13.519,-21.086],[11.686,-24.846]]){
    part(new CircleGeometry(.119,18),navy,u,y,z).rotation.x=-east;
    box(paper,u-.012,u+.012,z-.069,z+.069,y,y+.0015);
    for(const side of [-1,1]){
     const a=u+side*.025,b=z-d*.031;
     box(paper,a-.01,a+.01,b-.036,b+.036,y,y+.002).rotation.y=side*d*.78;
    }
   }
  }
 }
 sign(40.24,13.497,-26.703,0,.097,.219,'4\n3',ink,paper);
 sign(42.924,15.101,-16.765,north,.574,.175,'〈 대학본부\n학생서비스센터',ink);
 box(0x444654,39.155,41.157,-16.78,-16.755,13.519,16.56);
 sign(40.653,15.025,-16.787,north,.932,2.693,'STU\nDENT\nSER\nVICE\nCEN\nTER',0xe1dfd8);
 for(let i=0;i<12;i++){
  const z=-16.751-i*.06;
  box(0xcac8bd,36.886,36.934,z-.026,z,13.53,15.695);
 }
 sign(36.94,15.177,-17.231,east,.415,.216,'도서관 〉\n미래나눔',ink,paper);
 box(ink,37.012,37.244,-17.374,-17.009,13.517,13.546);
 box(ink,37.114,37.14,-17.201,-17.177,13.546,14.652);
 box(ink,37.112,37.148,-17.425,-16.955,14.5,14.817);
 sign(37.153,14.658,-17.19,east,.422,.27,'△\n문이 천천히 열립니다\n조심해 주세요',0x27201e,0xeab435);
}

// V01 9–11 s and 19 s, V28 12 s. Low relief on the display closest
// to the lounge. The second top reflects the wall and reads as dark glass.
function exhibition(model,{box,sign}){
 const floor=model.getObjectByName('DMU_FLOOR_1h-4f');
 // The six plain rectangles on the west face are a placeholder for the map.
 const relief=floor.getObjectByName('geometry_107');
 const {geometry}=trimVolumes(relief,[[72.58,72.68,14.5,15.3,-21,-19.3]]);
 if(geometry)relief.geometry=geometry;
 const blocks=[
  [-.43,.21,.38,.18,0],[-.39,.006,.42,.083,0],[-.133,.125,.092,.36,0],
  [.18,.175,.48,.089,.19],[.471,.222,.196,.098,.19],[.558,.087,.091,.259,-.38],
  [.29,-.06,.427,.139,.22],[.008,-.132,.084,.174,-.45],[-.298,-.206,.23,.086,-.44],
  [.22,-.267,.365,.082,-.103],[.519,-.193,.187,.103,.638]
 ];
 for(const [u,v,w,h,a] of blocks){
  const z=-20.15+u,y=14.998+v;
  box(0xe8e5da,72.622,72.676,z-w/2,z+w/2,y-h/2,y+h/2).rotation.x=-a;
 }
 sign(72.667,15.448,-20.553,west,.529,.064,'CAMPUS MAP',ink);
 sign(72.666,14.205,-20.12,west,.975,.07,'동양미래대학교   캠퍼스 안내',ink);
}

function service(model){
 const kit=details(model,'1h-4f');
 const {box,sign,finish}=kit;
 link(kit);
 plazaDoors(kit);
 exhibition(model,kit);
 // V01 24–28 s: steel panic bar on the left, recessed dark panel at right.
 const floor=model.getObjectByName('DMU_FLOOR_1h-4f');
 for(const id of [24,25])floor.getObjectByName('geometry_'+id+'_1').removeFromParent();
 stairDoor(kit,74.83,13.515,-29.012,.984,2.445);
 box(0x24313c,73.975,75.086,-27.136,-27.12,13.562,15.663);
 box(0xb6afa3,74.929,74.953,-27.173,-27.136,14.315,14.641);
 sign(74.345,14.991,-27.141,north,.48,.096,'취업지원센터',paper);
 sign(74.345,14.899,-27.141,north,.48,.076,'CAREER',0xf9ce52);
 // V01 24 s. Keep the big hanging sign. Letter the smaller transom behind it.
 sign(75.889,15.862,-28.102,west,1.61,.132,'동양미래대학교   │   401  취업지원센터',navy,paper);
 // These two back offices are identified by their registered room names.
 for(const [x,n,label] of [[83.35,'401-1','학생성공지원팀'],[88.05,'401-2','현장실습·공학기술교육혁신센터']]){
  sign(x,15.182,-27.165,north,.516,.064,n,paper,navy);
  sign(x,15.086,-27.165,north,.516,.128,label,ink,paper);
 }
 // V28 33–36 s. Narrow vertical bands on the two leaves, long pulls
 // and a yellow threshold behind each freestanding directory.
 for(const x of [48.13,57.73]){
  const plate=x===48.13?49.3:56.57;
  sign(plate,15.182,-16.811,north,.344,.064,'402',paper,navy);
  sign(plate,15.086,-16.811,north,.344,.128,x===48.13?'학생활동지원팀':'교육지원팀',ink,paper);
  for(let i=-8;i<=8;i++){
   if(!i)continue;
   const u=x+i*.076;
   box(0xb5c0bb,u-.015,u+.015,-16.824,-16.796,13.625,15.665);
  }
  for(const side of [-1,1]){
   const u=x+side*.085;
   box(0x2a2e30,u-.014,u+.014,-16.926,-16.895,14.32,14.98);
   for(const y of [14.32,14.95])box(0x2a2e30,u-.014,u+.014,-16.908,-16.705,y,y+.03);
  }
  box(0xdcb442,x-.626,x+.626,-16.94,-16.836,13.517,13.524);
 }
 // V28 18–21 s, V01 5 s. Glass bays are numbered from the window.
 for(let i=0;i<3;i++){
  const z=-10.05-i*1.3;
  sign(67.438,13.979,z,east,.855,.875,String(i+1),paper);
 }
 const colors=[0xe8e3dc,navy,0x4f6e45,0x71444b,0xb2977d,0x617646];
 for(const [i,[x,y,w,h]] of [[66.69,15.495,.313,.351],[67.084,15.417,.367,.353],[66.671,15.08,.381,.68],[67.097,15.039,.412,.58],[66.745,14.347,.284,.365],[67.096,14.404,.377,.287]].entries()){
  box(paper,x-w/2,x+w/2,-13.217,-13.198,y-h,y);
  box(colors[i],x-w*.48,x+w*.48,-13.223,-13.217,y-h*.56,y-.008);
  for(let j=0;j<3;j++)box(0x626976,x-w*.37,x+w*.37,-13.223,-13.217,y-h*(.667+j*.103),y-h*(.643+j*.103));
  if(i===2||i===5)sign(x,y-.06,-13.227,north,.282,.064,'G-Valley',paper);
  if(i===2||i===3){
   for(let j=0;j<3;j++)box(0xc7bf99,-.08+x-j*.017,.08+x+j*.017,-13.227,-13.223,y-.157-j*.039,y-.135-j*.039);
  }
 }
 // Twin display terminals set into the wall behind the counter.
 box(0x948d80,62.68,62.82,-15.865,-13.321,13.53,15.671);
 box(0x393737,62.82,62.85,-15.843,-13.344,13.57,15.609);
 box(0xb9b4aa,62.734,62.903,-15.915,-13.27,15.61,15.798);
 for(const z of [-14.51,-15.362]){
  box(0xc8c7bb,62.85,63.198,z-.304,z+.304,13.536,15.512);
  box(ink,63.198,63.212,z-.27,z+.27,14.327,15.458);
  box(0xb4d4ee,63.212,63.22,z-.238,z+.238,14.679,15.407);
  sign(63.226,15.29,z,east,.474,.135,'증명서 발급',paper,navy);
  for(let k=0;k<4;k++){
   const y=15.12-k*.104;
   box(k===3?0x4d7299:paper,63.22,63.226,z-.18,z+.18,y,y+.059);
  }
  box(0x222627,63.198,63.227,z-.209,z+.209,14.04,14.123);
  box(0xa8a59e,63.198,63.312,z-.233,z+.233,14.015,14.04);
 }
 for(let i=0;i<4;i++){
  const z=-14.041-i*.323;
  box(0x9f9c96,64.917,65.035,z-.152,z+.152,14.004,14.302);
  box(0x4b504d,65.035,65.044,z-.149,z+.149,14.035,14.293);
  box(paper,65.044,65.067,z-.111,z+.111,14.036,14.087);
  box(colors[i],65.067,65.071,z-.111,z+.111,14.083,14.096);
 }
 // V28 frame 552. Stagger the six leaflets on three narrow uprights.
 for(const [i,z] of [-14.02,-14.23,-14.44].entries()){
  box(0xbbb7aa,64.702,64.729,z-.017,z+.017,14.448,15.094);
  for(let j=0;j<2;j++){
   const y=14.509+j*.29+(i===1?.121:0);
   box(0xd4cec1,64.699,64.839,z-.096,z+.096,y,y+.015);
   box(paper,64.729,64.766,z-.066,z+.066,y+.015,y+.218);
   box([0xa79e8f,0x893d4f,0xdf902e,0x7296b1,0x873442,0xc47385][j*3+i],64.766,64.77,z-.062,z+.062,y+.067,y+.213);
   box(paper,64.77,64.774,z-.048,z+.048,y+.144,y+.155);
  }
 }
 finish();
}

export function detailH1(model){
 gallery(model);
 service(model);
}
